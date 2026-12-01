// Schiedsrichter-Meldungen über das lokale Netzwerk.
// Ein kleiner HTTP-Server (tiny_http) liefert die Meldeseite aus und nimmt Rundenmeldungen an.
// Geprüft und übernommen wird in der Turnier-Oberfläche (JavaScript): Sie holt die Meldungen mit `srv_take`
// ab und antwortet mit `srv_done`. Die Seite für die Schiedsrichter bekommt nur, was die Oberfläche mit
// `srv_publish` freigibt (Rotten, Startnummern, Namen, Altersklassen) – und nur mit der richtigen PIN.
use serde::Serialize;
use std::collections::{HashMap, VecDeque};
use std::io::Read;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

const SEITE: &str = include_str!("schiri.html");
const MAX_BODY: usize = 256 * 1024;
/// Tablets gelten als aktiv, solange sie sich innerhalb dieser Zeit gemeldet haben (sie melden sich alle 5 s)
const AKTIV: Duration = Duration::from_secs(20);
/// Zwischenstände der Tablets (nicht gemeldete Eingaben) werden so lange aufbewahrt
const ENTWURF_HALTEN: Duration = Duration::from_secs(12 * 3600);

#[derive(Default)]
struct Inner {
    pin: String,
    snapshot: String,
    publ: String,
    queue: VecDeque<(u64, String)>,
    results: HashMap<u64, String>,
    next: u64,
    stop: Option<Arc<AtomicBool>>,
    port: u16,
    /// aktive Tablets: Geräte-Kennung → (Stand, Rotte, Runde, Name …, zuletzt gemeldet)
    geraete: HashMap<String, (serde_json::Value, Instant)>,
    /// Zwischenstand je Tablet (Eingaben der laufenden Runde) – geht nach einem Absturz des Tablets nicht verloren
    entwuerfe: HashMap<String, (serde_json::Value, Instant)>,
}

#[derive(Default, Clone)]
pub struct Netz(Arc<Mutex<Inner>>);

#[derive(Serialize)]
pub struct Start {
    port: u16,
    addrs: Vec<String>,
}

/// IPv4-Adressen der Netzwerkkarten (ohne Loopback) – für die Anzeige „http://…“
fn adressen() -> Vec<String> {
    let mut v: Vec<String> = if_addrs::get_if_addrs()
        .unwrap_or_default()
        .into_iter()
        .filter(|i| !i.is_loopback())
        .filter_map(|i| match i.ip() {
            std::net::IpAddr::V4(a) if !a.is_link_local() => Some(a.to_string()),
            _ => None,
        })
        .collect();
    v.sort();
    v.dedup();
    v
}

fn antwort(req: tiny_http::Request, code: u16, typ: &str, body: String) {
    let mut r = tiny_http::Response::from_string(body).with_status_code(code);
    for (k, v) in [("Content-Type", typ), ("Cache-Control", "no-store"), ("X-Content-Type-Options", "nosniff")] {
        if let Ok(h) = tiny_http::Header::from_bytes(k.as_bytes(), v.as_bytes()) {
            r = r.with_header(h);
        }
    }
    let _ = req.respond(r);
}

fn bearbeiten(netz: Netz, mut req: tiny_http::Request) {
    let pfad = req.url().split('?').next().unwrap_or("/").to_string();
    let pin = req
        .headers()
        .iter()
        .find(|h| h.field.equiv("X-Pin"))
        .map(|h| h.value.as_str().trim().to_string())
        .unwrap_or_default();
    let pin_ok = {
        let g = netz.0.lock().unwrap();
        !g.pin.is_empty() && pin == g.pin
    };
    const JSON: &str = "application/json; charset=utf-8";
    match (req.method(), pfad.as_str()) {
        (tiny_http::Method::Get, "/") | (tiny_http::Method::Get, "/index.html") => {
            antwort(req, 200, "text/html; charset=utf-8", SEITE.to_string())
        }
        // Sprache + Texte der Meldeseite (ohne PIN – enthält keine Teilnehmerdaten)
        (tiny_http::Method::Get, "/api/tr") => {
            let s = netz.0.lock().unwrap().publ.clone();
            antwort(req, 200, JSON, if s.is_empty() { "{}".into() } else { s })
        }
        (tiny_http::Method::Get, "/api/state") => {
            if !pin_ok {
                return antwort(req, 401, JSON, r#"{"error":"pin"}"#.into());
            }
            let s = netz.0.lock().unwrap().snapshot.clone();
            antwort(req, 200, JSON, if s.is_empty() { "{}".into() } else { s })
        }
        // Meldung (Rotte/Runde übertragen) bzw. Zurücksetzen mit Passwort – geprüft wird in der Oberfläche
        (tiny_http::Method::Post, "/api/submit") | (tiny_http::Method::Post, "/api/reset") => {
            if !pin_ok {
                return antwort(req, 401, JSON, r#"{"ok":false,"error":"pin"}"#.into());
            }
            let mut body = String::new();
            if req.as_reader().take(MAX_BODY as u64 + 1).read_to_string(&mut body).is_err() || body.len() > MAX_BODY {
                return antwort(req, 400, JSON, r#"{"ok":false,"error":"body"}"#.into());
            }
            let id = {
                let mut g = netz.0.lock().unwrap();
                g.next += 1;
                let id = g.next;
                g.queue.push_back((id, body));
                id
            };
            // auf die Antwort der Oberfläche warten (sie fragt alle 0,5 s nach)
            let bis = Instant::now() + Duration::from_secs(10);
            loop {
                if let Some(r) = netz.0.lock().unwrap().results.remove(&id) {
                    return antwort(req, 200, JSON, r);
                }
                if Instant::now() > bis {
                    let mut g = netz.0.lock().unwrap();
                    g.queue.retain(|(i, _)| *i != id);
                    return antwort(req, 503, JSON, r#"{"ok":false,"error":"timeout"}"#.into());
                }
                std::thread::sleep(Duration::from_millis(100));
            }
        }
        // Tablet meldet sich (alle 5 s): {id, stand, squad, round, started, by} → Antwort: die anderen aktiven Tablets
        (tiny_http::Method::Post, "/api/hello") => {
            if !pin_ok {
                return antwort(req, 401, JSON, r#"{"ok":false,"error":"pin"}"#.into());
            }
            let mut body = String::new();
            if req.as_reader().take(65537).read_to_string(&mut body).is_err() || body.len() > 65536 {
                return antwort(req, 400, JSON, r#"{"ok":false,"error":"body"}"#.into());
            }
            let mut v: serde_json::Value = match serde_json::from_str(&body) {
                Ok(v @ serde_json::Value::Object(_)) => v,
                _ => return antwort(req, 400, JSON, r#"{"ok":false,"error":"json"}"#.into()),
            };
            let id = match v.get("id").and_then(|x| x.as_str()) {
                Some(i) if !i.is_empty() && i.len() <= 64 => i.to_string(),
                _ => return antwort(req, 400, JSON, r#"{"ok":false,"error":"id"}"#.into()),
            };
            // Zwischenstand: Objekt = speichern, null = löschen (gemeldet/verworfen), fehlt = unverändert
            let entwurf = v.as_object_mut().and_then(|o| o.remove("draft"));
            let (andere, mein, verwaist) = {
                let mut g = netz.0.lock().unwrap();
                let jetzt = Instant::now();
                g.geraete.retain(|_, (_, t)| jetzt.duration_since(*t) < AKTIV);
                g.entwuerfe.retain(|_, (_, t)| jetzt.duration_since(*t) < ENTWURF_HALTEN);
                let mein = g.entwuerfe.get(&id).map(|(d, _)| d.clone());   // Stand vor dieser Meldung
                // Zwischenstand eines anderen, nicht mehr verbundenen Tablets übernommen → dort freigeben
                if let Some(c) = v.get("claim").and_then(|x| x.as_str()) {
                    if c != id && !g.geraete.contains_key(c) { g.entwuerfe.remove(c); }
                }
                match entwurf {
                    Some(d @ serde_json::Value::Object(_)) => { g.entwuerfe.insert(id.clone(), (d, jetzt)); }
                    Some(serde_json::Value::Null) => { g.entwuerfe.remove(&id); }
                    _ => {}
                }
                if v.get("bye").and_then(|x| x.as_bool()).unwrap_or(false) {
                    g.geraete.remove(&id);
                } else {
                    g.geraete.insert(id.clone(), (v, jetzt));
                }
                // Zwischenstände von Tablets, die nicht mehr verbunden sind (z. B. Absturz, Gerät ausgefallen)
                let verwaist: Vec<serde_json::Value> = g
                    .entwuerfe
                    .iter()
                    .filter(|(k, _)| k.as_str() != id && !g.geraete.contains_key(k.as_str()))
                    .map(|(k, (d, t))| serde_json::json!({ "id": k, "draft": d, "age": jetzt.duration_since(*t).as_secs() }))
                    .collect();
                (liste(&g, Some(&id)), mein, verwaist)
            };
            antwort(req, 200, JSON, serde_json::json!({ "ok": true, "others": andere, "mine": mein, "orphans": verwaist }).to_string())
        }
        _ => antwort(req, 404, "text/plain; charset=utf-8", "Nicht gefunden".into()),
    }
}

/// aktive Tablets (ohne `ohne`), je mit Alter in Sekunden
fn liste(g: &Inner, ohne: Option<&str>) -> Vec<serde_json::Value> {
    let jetzt = Instant::now();
    let mut v: Vec<serde_json::Value> = g
        .geraete
        .iter()
        .filter(|(k, (_, t))| Some(k.as_str()) != ohne && jetzt.duration_since(*t) < AKTIV)
        .map(|(_, (d, t))| {
            let mut d = d.clone();
            d["age"] = serde_json::json!(jetzt.duration_since(*t).as_secs());
            d
        })
        .collect();
    v.sort_by(|a, b| a["stand"].as_str().unwrap_or("").cmp(b["stand"].as_str().unwrap_or("")));
    v
}

/// Server starten (bzw. neu starten). Belegter Port → die nächsten 10 Ports probieren.
#[tauri::command]
pub fn srv_start(netz: tauri::State<Netz>, port: u16) -> Result<Start, String> {
    srv_stop(netz.clone());
    let mut letzter = String::new();
    for p in port..port.saturating_add(10) {
        match tiny_http::Server::http(("0.0.0.0", p)) {
            Ok(server) => {
                let stop = Arc::new(AtomicBool::new(false));
                {
                    let mut g = netz.0.lock().unwrap();
                    g.stop = Some(stop.clone());
                    g.port = p;
                    g.queue.clear();
                    g.results.clear();
                    g.geraete.clear();
                }
                let n: Netz = (*netz).clone();
                std::thread::spawn(move || {
                    while !stop.load(Ordering::Relaxed) {
                        match server.recv_timeout(Duration::from_millis(400)) {
                            Ok(Some(req)) => {
                                let n2 = n.clone();
                                std::thread::spawn(move || bearbeiten(n2, req));
                            }
                            Ok(None) => {}
                            Err(_) => break,
                        }
                    }
                });
                return Ok(Start { port: p, addrs: adressen() });
            }
            Err(e) => letzter = e.to_string(),
        }
    }
    Err(letzter)
}

#[tauri::command]
pub fn srv_stop(netz: tauri::State<Netz>) {
    let mut g = netz.0.lock().unwrap();
    if let Some(s) = g.stop.take() {
        s.store(true, Ordering::Relaxed);
    }
    g.port = 0;
}

/// Freigegebener Stand für die Meldeseite (nur mit PIN) + öffentliche Texte (Sprache) + PIN
#[tauri::command]
pub fn srv_publish(netz: tauri::State<Netz>, pin: String, json: String, publ: String) {
    let mut g = netz.0.lock().unwrap();
    g.pin = pin;
    g.snapshot = json;
    g.publ = publ;
}

/// Eingegangene Meldungen abholen
#[tauri::command]
pub fn srv_take(netz: tauri::State<Netz>) -> Vec<(u64, String)> {
    netz.0.lock().unwrap().queue.drain(..).collect()
}

/// Antwort der Oberfläche auf eine Meldung (JSON) – geht an das wartende Gerät zurück
#[tauri::command]
pub fn srv_done(netz: tauri::State<Netz>, id: u64, result: String) {
    netz.0.lock().unwrap().results.insert(id, result);
}

/// QR-Code als SVG (z. B. Adresse + PIN für die Clients)
#[tauri::command]
pub fn srv_qr(text: String) -> Result<String, String> {
    let code = qrcode::QrCode::with_error_correction_level(text.as_bytes(), qrcode::EcLevel::M).map_err(|e| e.to_string())?;
    Ok(code
        .render::<qrcode::render::svg::Color>()
        .min_dimensions(220, 220)
        .quiet_zone(true)
        .build())
}

/// Ordner für die Meldungsprotokolle: Dokumente/Wurfscheiben-Turnier-Manager/Meldungen
/// (automatischer Test: TURNIER_EXPORT_DIR)
fn protokoll_basis(app: &tauri::AppHandle) -> std::path::PathBuf {
    use tauri::Manager;
    if let Ok(d) = std::env::var("TURNIER_EXPORT_DIR") {
        return std::path::PathBuf::from(d).join("Meldungen");
    }
    let d = app.path().document_dir().or_else(|_| app.path().app_data_dir()).unwrap_or_else(|_| std::env::temp_dir());
    d.join("Wurfscheiben-Turnier-Manager").join("Meldungen")
}

/// nur unbedenkliche Zeichen in Datei- und Ordnernamen
fn dateiname(s: &str, ersatz: &str) -> String {
    let t: String = s.chars().map(|c| if c.is_alphanumeric() || " -_.()".contains(c) { c } else { '_' }).collect();
    let t = t.trim().trim_matches('.').chars().take(80).collect::<String>();
    if t.is_empty() { ersatz.to_string() } else { t }
}

/// Meldungsprotokoll (Text) speichern – Rückgabe: vollständiger Pfad
#[tauri::command]
pub fn srv_protocol(app: tauri::AppHandle, folder: String, name: String, text: String) -> Result<String, String> {
    let dir = protokoll_basis(&app).join(dateiname(&folder, "Turnier"));
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let mut name = dateiname(&name, "Meldung");
    if !name.to_lowercase().ends_with(".txt") {
        name.push_str(".txt");
    }
    let path = dir.join(name);
    // UTF-8 mit BOM und Windows-Zeilenenden – öffnet überall richtig (auch im alten Editor)
    let mut data = vec![0xEF, 0xBB, 0xBF];
    data.extend_from_slice(text.replace("\r\n", "\n").replace('\n', "\r\n").as_bytes());
    std::fs::write(&path, data).map_err(|e| e.to_string())?;
    Ok(path.display().to_string())
}

/// Text an ein vorhandenes Meldungsprotokoll anhängen (z. B. nach einer Änderung am Turnier-PC).
/// Nur Dateien im Protokollordner; fehlt die Datei, wird sie neu angelegt.
#[tauri::command]
pub fn srv_protocol_append(app: tauri::AppHandle, path: String, text: String) -> Result<String, String> {
    use std::io::Write;
    let basis = protokoll_basis(&app);
    let p = std::path::PathBuf::from(&path);
    let dir = p.parent().ok_or("Pfad")?;
    let ok = std::fs::canonicalize(dir).ok().zip(std::fs::canonicalize(&basis).ok()).map_or(false, |(d, b)| d.starts_with(b));
    if !ok || p.extension().and_then(|e| e.to_str()) != Some("txt") {
        return Err("Datei liegt nicht im Protokollordner".into());
    }
    let neu = !p.exists();
    let mut f = std::fs::OpenOptions::new().create(true).append(true).open(&p).map_err(|e| e.to_string())?;
    let mut data: Vec<u8> = if neu { vec![0xEF, 0xBB, 0xBF] } else { b"\r\n".to_vec() };
    data.extend_from_slice(text.replace("\r\n", "\n").replace('\n', "\r\n").as_bytes());
    f.write_all(&data).map_err(|e| e.to_string())?;
    Ok(p.display().to_string())
}

/// Ordner der Meldungsprotokolle (für die Anzeige im Setup)
#[tauri::command]
pub fn srv_protocol_dir(app: tauri::AppHandle) -> String {
    protokoll_basis(&app).display().to_string()
}

/// aktive Tablets für die Anzeige am Turnier-PC
#[tauri::command]
pub fn srv_presence(netz: tauri::State<Netz>) -> Vec<serde_json::Value> {
    liste(&netz.0.lock().unwrap(), None)
}
