// Automatische Sicherung des Turniers (Änderung 17).
// Ordner: <Speicherort der Programmdaten>/Sicherungen/<Turnier>/  (Standard: Dokumente/Wurfscheiben-Turnier-Manager)
//   aktuell.json                  – nach jeder Änderung (wenige Sekunden später) überschrieben
//   Sicherung_JJJJMMTT-hhmmss.json – höchstens alle paar Minuten; die neuesten `keep` bleiben erhalten
// Die Dateien sind normale Turnierdateien (ohne Siegel) und lassen sich über „Turnier laden“ öffnen.
use serde::Serialize;
use std::path::PathBuf;

fn basis(app: &tauri::AppHandle) -> PathBuf {
    crate::datenordner::basis(app).join("Sicherungen")
}

fn ordnername(s: &str) -> String {
    let t: String = s.chars().map(|c| if c.is_alphanumeric() || " -_.()".contains(c) { c } else { '_' }).collect();
    let t = t.trim().trim_matches('.').chars().take(80).collect::<String>();
    if t.is_empty() { "Ohne Namen".to_string() } else { t }
}

/// Sicherung schreiben (erst in eine Hilfsdatei, dann umbenennen – so bleibt bei einem Absturz die alte Datei heil).
/// `snapshot`: zusätzlich eine Sicherung mit Zeitstempel anlegen und nur die neuesten `keep` behalten.
#[tauri::command]
pub fn backup_write(app: tauri::AppHandle, folder: String, json: String, snapshot: Option<String>, keep: Option<usize>) -> Result<String, String> {
    let dir = basis(&app).join(ordnername(&folder));
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let ziel = dir.join("aktuell.json");
    let tmp = dir.join("aktuell.json.tmp");
    std::fs::write(&tmp, json.as_bytes()).map_err(|e| e.to_string())?;
    std::fs::rename(&tmp, &ziel).map_err(|e| e.to_string())?;
    if let Some(stamp) = snapshot {
        let stamp: String = stamp.chars().filter(|c| c.is_ascii_digit() || *c == '-').take(20).collect();
        std::fs::write(dir.join(format!("Sicherung_{stamp}.json")), json.as_bytes()).map_err(|e| e.to_string())?;
        let mut alle: Vec<PathBuf> = std::fs::read_dir(&dir)
            .map_err(|e| e.to_string())?
            .filter_map(|e| e.ok().map(|e| e.path()))
            .filter(|p| p.file_name().and_then(|n| n.to_str()).map_or(false, |n| n.starts_with("Sicherung_") && n.ends_with(".json")))
            .collect();
        alle.sort();
        let keep = keep.unwrap_or(30).max(1);
        if alle.len() > keep {
            for p in &alle[..alle.len() - keep] {
                let _ = std::fs::remove_file(p);
            }
        }
    }
    Ok(ziel.display().to_string())
}

#[derive(Serialize)]
pub struct Letzte {
    path: String,
    folder: String,
    modified: u64,
    json: String,
}

/// neueste aktuell.json über alle Turniere (für „Wiederherstellen?“ beim Start)
#[tauri::command]
pub fn backup_latest(app: tauri::AppHandle) -> Option<Letzte> {
    let mut best: Option<(std::time::SystemTime, PathBuf, String)> = None;
    for e in std::fs::read_dir(basis(&app)).ok()?.flatten() {
        let p = e.path().join("aktuell.json");
        if let Ok(m) = std::fs::metadata(&p).and_then(|m| m.modified()) {
            if best.as_ref().map_or(true, |(t, _, _)| m > *t) {
                best = Some((m, p, e.file_name().to_string_lossy().to_string()));
            }
        }
    }
    let (t, p, folder) = best?;
    let json = std::fs::read_to_string(&p).ok()?;
    let modified = t.duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
    Some(Letzte { path: p.display().to_string(), folder, modified, json })
}

/// Ordner der Sicherungen (für die Anzeige im Setup)
#[tauri::command]
pub fn backup_dir(app: tauri::AppHandle) -> String {
    basis(&app).display().to_string()
}

#[derive(Serialize)]
pub struct Eintrag {
    name: String,
    modified: u64,
    size: u64,
}

/// Sicherungen eines Turniers, neueste zuerst (Änderung 38: ältere Sicherung wiederherstellen)
#[tauri::command]
pub fn backup_list(app: tauri::AppHandle, folder: String) -> Vec<Eintrag> {
    let dir = basis(&app).join(ordnername(&folder));
    let mut v: Vec<Eintrag> = std::fs::read_dir(&dir)
        .map(|rd| {
            rd.flatten()
                .filter_map(|e| {
                    let name = e.file_name().to_string_lossy().to_string();
                    if !(name == "aktuell.json" || (name.starts_with("Sicherung_") && name.ends_with(".json"))) {
                        return None;
                    }
                    let m = e.metadata().ok()?;
                    let modified = m.modified().ok()?.duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
                    Some(Eintrag { name, modified, size: m.len() })
                })
                .collect()
        })
        .unwrap_or_default();
    v.sort_by(|a, b| b.modified.cmp(&a.modified).then(b.name.cmp(&a.name)));
    v
}

/// eine Sicherung lesen (nur Dateien aus dem Sicherungsordner dieses Turniers)
#[tauri::command]
pub fn backup_read(app: tauri::AppHandle, folder: String, name: String) -> Result<String, String> {
    if name.contains('/') || name.contains('\\') || name.contains("..") || !name.ends_with(".json") {
        return Err("Ungültiger Dateiname".into());
    }
    std::fs::read_to_string(basis(&app).join(ordnername(&folder)).join(&name)).map_err(|e| e.to_string())
}
