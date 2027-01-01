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
    /// Anmeldung am Stand (Schloss am Tablet): Stand → (Geräte-Kennung, Name) – immer nur ein Tablet je Stand
    staende: HashMap<String, (String, String)>,
    /// Sperre nach falscher PIN je Gerät (IP): (Fehlversuche, gesperrt bis)
    sperre: HashMap<std::net::IpAddr, (u32, Instant)>,
    /// zuletzt abgelöste PIN – Anfragen damit (Tablet hat das Trennen noch nicht bemerkt) zählen nicht als Fehlversuch
    alte_pin: String,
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
    // Sperre gegen Durchprobieren der PIN (Änderung 33): ab dem 3. Fehlversuch 2 s, danach je Fehlversuch doppelt so lange
    if pfad.starts_with("/api/") && pfad != "/api/tr" {
        let ip = req.remote_addr().map(|a| a.ip());
        if let Some(ip) = ip {
            let jetzt = Instant::now();
            let mut g = netz.0.lock().unwrap();
            g.sperre.retain(|_, (_, bis)| jetzt.duration_since(*bis) < Duration::from_secs(3600));   // alte Einträge vergessen
            if let Some((_, bis)) = g.sperre.get(&ip) {
                if *bis > jetzt {
                    let s = (*bis - jetzt).as_secs() + 1;
                    drop(g);
                    return antwort(req, 429, JSON, serde_json::json!({ "ok": false, "error": "wait", "wait": s }).to_string());
                }
            }
            if pin_ok {
                g.sperre.remove(&ip);
            } else if !pin.is_empty() && pin == g.alte_pin {
                drop(g);
                return antwort(req, 401, JSON, r#"{"ok":false,"error":"pin","wait":0}"#.into());
            } else {
                let e = g.sperre.entry(ip).or_insert((0, jetzt));
                e.0 += 1;
                let warten = if e.0 >= 3 { 2u64.saturating_mul(1u64 << (e.0 - 3).min(16)) } else { 0 };
                e.1 = jetzt + Duration::from_secs(warten);
                drop(g);
                return antwort(req, 401, JSON, serde_json::json!({ "ok": false, "error": "pin", "wait": warten }).to_string());
            }
        }
    }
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
        // Tablet am Stand anmelden / freigeben: {id, stand, lock, by} – belegt → {ok:false, error:"busy", by}
        (tiny_http::Method::Post, "/api/stand") => {
            if !pin_ok {
                return antwort(req, 401, JSON, r#"{"ok":false,"error":"pin"}"#.into());
            }
            let mut body = String::new();
            if req.as_reader().take(4097).read_to_string(&mut body).is_err() || body.len() > 4096 {
                return antwort(req, 400, JSON, r#"{"ok":false,"error":"body"}"#.into());
            }
            let v: serde_json::Value = serde_json::from_str(&body).unwrap_or(serde_json::Value::Null);
            let id = v.get("id").and_then(|x| x.as_str()).unwrap_or("").to_string();
            let stand = v.get("stand").and_then(|x| x.as_str()).unwrap_or("").to_string();
            if id.is_empty() || id.len() > 64 || stand.len() != 1 || !stand.chars().all(|c| c.is_ascii_uppercase()) {
                return antwort(req, 400, JSON, r#"{"ok":false,"error":"stand"}"#.into());
            }
            let by: String = v.get("by").and_then(|x| x.as_str()).unwrap_or("").chars().take(60).collect();
            let mut g = netz.0.lock().unwrap();
            if v.get("lock").and_then(|x| x.as_bool()).unwrap_or(false) {
                let belegt = g.staende.get(&stand).filter(|(o, _)| *o != id).map(|(_, b)| b.clone());
                if let Some(oby) = belegt {
                    drop(g);
                    return antwort(req, 200, JSON, serde_json::json!({ "ok": false, "error": "busy", "by": oby }).to_string());
                }
                g.staende.retain(|_, (o, _)| *o != id);   // ein Tablet ist nur an einem Stand angemeldet
                g.staende.insert(stand, (id, by));
            } else if g.staende.get(&stand).map(|(o, _)| *o == id).unwrap_or(false) {
                g.staende.remove(&stand);
            }
            drop(g);
            antwort(req, 200, JSON, r#"{"ok":true}"#.into())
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
            let v = angaben(&v, &id);
            let (andere, mein, verwaist, sperren, verloren) = {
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
                // Anmeldung am Stand abgleichen: Tablet hält sich für angemeldet → nach Neustart des Servers wieder eintragen,
                // es sei denn, ein anderes Tablet hat den Stand inzwischen (dann „verloren“); sonst eigene Anmeldung lösen
                let mut verloren = false;
                if v.get("bye").is_none() {
                    let st = v.get("stand").and_then(|x| x.as_str()).unwrap_or("").to_string();
                    let by: String = v.get("by").and_then(|x| x.as_str()).unwrap_or("").chars().take(60).collect();
                    if v.get("lock").and_then(|x| x.as_bool()).unwrap_or(false) && st.len() == 1 {
                        let fremd = g.staende.get(&st).map(|(o, _)| *o != id).unwrap_or(false);
                        if fremd {
                            verloren = true;
                        } else {
                            g.staende.retain(|k, (o, _)| *o != id || *k == st);
                            g.staende.insert(st, (id.clone(), by));
                        }
                    } else {
                        g.staende.retain(|_, (o, _)| *o != id);
                    }
                }
                let sperren: Vec<serde_json::Value> = g
                    .staende
                    .iter()
                    .filter(|(_, (o, _))| *o != id)
                    .map(|(k, (_, b))| serde_json::json!({ "stand": k, "by": b }))
                    .collect();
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
                (liste(&g, Some(&id)), mein, verwaist, sperren, verloren)
            };
            antwort(req, 200, JSON, serde_json::json!({ "ok": true, "others": andere, "mine": mein, "orphans": verwaist, "locks": sperren, "lost": verloren }).to_string())
        }
        _ => antwort(req, 404, "text/plain; charset=utf-8", "Nicht gefunden".into()),
    }
}

/// Nur die erwarteten Angaben eines Tablets übernehmen, mit geprüftem Typ und begrenzter Länge (Änderung 54) –
/// sie werden am Turnier-PC und auf den anderen Tablets angezeigt.
fn angaben(v: &serde_json::Value, id: &str) -> serde_json::Value {
    let text = |k: &str, n: usize| v.get(k).and_then(|x| x.as_str()).map(|s| s.chars().take(n).collect::<String>());
    let ja = |k: &str| v.get(k).and_then(|x| x.as_bool()).unwrap_or(false);
    let stand = text("stand", 2).filter(|s| s.len() == 1 && s.chars().all(|c| c.is_ascii_uppercase())).unwrap_or_default();
    let mut o = serde_json::json!({
        "id": id, "stand": stand, "lock": ja("lock"), "squad": text("squad", 64),
        "round": v.get("round").and_then(|x| x.as_u64()).filter(|r| *r < 100),
        "started": ja("started"), "by": text("by", 60).unwrap_or_default(),
    });
    if ja("bye") {
        o["bye"] = true.into();
    }
    if let Some(c) = text("claim", 64) {
        o["claim"] = c.into();
    }
    o
}

/// aktive Tablets (ohne `ohne`), je mit Alter in Sekunden
fn liste(g: &Inner, ohne: Option<&str>) -> Vec<serde_json::Value> {
    let jetzt = Instant::now();
    let mut v: Vec<serde_json::Value> = g
        .geraete
        .iter()
        .filter(|(k, (_, t))| Some(k.as_str()) != ohne && jetzt.duration_since(*t) < AKTIV)
        .map(|(k, (d, t))| {
            let mut d = d.clone();
            d["age"] = serde_json::json!(jetzt.duration_since(*t).as_secs());
            let st = d["stand"].as_str().unwrap_or("").to_string();
            d["lock"] = serde_json::json!(g.staende.get(&st).map(|(o, _)| o == k).unwrap_or(false));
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
    if g.pin != pin && !g.pin.is_empty() {
        g.alte_pin = std::mem::take(&mut g.pin);
    }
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
    crate::datenordner::basis(app).join("Meldungen")   // Speicherort der Programmdaten (Einstellungen)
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

/// Meldungsprotokoll lesen (für „Turnier abschließen“) – nur Dateien im Ordner der Meldungsprotokolle
#[tauri::command]
pub fn srv_protocol_read(app: tauri::AppHandle, path: String) -> Result<String, String> {
    let basis = protokoll_basis(&app).canonicalize().map_err(|e| e.to_string())?;
    let p = std::path::PathBuf::from(&path).canonicalize().map_err(|e| e.to_string())?;
    if !p.starts_with(&basis) {
        return Err("nur Meldungsprotokolle".into());
    }
    std::fs::read_to_string(p).map_err(|e| e.to_string())
}

/// aktive Tablets für die Anzeige am Turnier-PC
#[tauri::command]
pub fn srv_presence(netz: tauri::State<Netz>) -> Vec<serde_json::Value> {
    let g = netz.0.lock().unwrap();
    let mut v = liste(&g, None);
    // angemeldete Stände, deren Tablet sich gerade nicht meldet (Bildschirm aus, außer Reichweite …)
    let jetzt = Instant::now();
    for (st, (id, by)) in &g.staende {
        if !g.geraete.get(id).map(|(_, t)| jetzt.duration_since(*t) < AKTIV).unwrap_or(false) {
            v.push(serde_json::json!({ "stand": st, "by": by, "lock": true, "offline": true }));
        }
    }
    v.sort_by(|a, b| a["stand"].as_str().unwrap_or("").cmp(b["stand"].as_str().unwrap_or("")));
    v
}

/// Einen Stand am Turnier-PC freigeben (z. B. Tablet ausgefallen) – ohne neue PIN; die übrigen Tablets bleiben angemeldet
#[tauri::command]
pub fn srv_release(netz: tauri::State<Netz>, stand: String) {
    netz.0.lock().unwrap().staende.remove(&stand);
}

/// Alle Tablets trennen: neue PIN, alle Anmeldungen an den Ständen lösen (Zwischenstände bleiben erhalten)
#[tauri::command]
pub fn srv_kick(netz: tauri::State<Netz>, pin: String) {
    let mut g = netz.0.lock().unwrap();
    g.alte_pin = std::mem::take(&mut g.pin);
    g.pin = pin;
    g.staende.clear();
    g.geraete.clear();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn angaben_nur_gepruefte_werte() {
        let v = serde_json::json!({ "stand": "<b>", "lock": "ja", "squad": 7, "round": "<img src=x>", "by": "x".repeat(200), "fremd": 1 });
        let a = angaben(&v, "t1");
        assert_eq!(a["stand"], "");
        assert_eq!(a["lock"], false);
        assert!(a["squad"].is_null() && a["round"].is_null() && a.get("fremd").is_none() && a.get("bye").is_none());
        assert_eq!(a["by"].as_str().unwrap().len(), 60);
        let a = angaben(&serde_json::json!({ "stand": "B", "lock": true, "squad": "s1", "round": 2, "started": true, "claim": "t0", "bye": true }), "t1");
        assert_eq!((a["stand"].as_str(), a["round"].as_u64(), a["claim"].as_str()), (Some("B"), Some(2), Some("t0")));
        assert!(a["lock"] == true && a["started"] == true && a["bye"] == true);
    }

    /// RUSTSEC-2026-0650: tief verschachtelte Nachricht darf das Programm nicht beenden
    #[test]
    fn verschachteltes_json_ergibt_fehler() {
        let mut n = "1".to_string();
        for _ in 0..8 {
            let text = format!("{}{n}{}", "[".repeat(120), "]".repeat(120)).replace('\\', "\\u005c").replace('"', "\\u0022");
            n = format!("{{\"$serde_json::private::RawValue\":\"{text}\"}}");
            if n.len() > MAX_BODY { break; }
        }
        let _ = serde_json::from_str::<serde_json::Value>(&n);
        assert!(serde_json::from_str::<serde_json::Value>(&"[".repeat(5000)).is_err());
    }
}
