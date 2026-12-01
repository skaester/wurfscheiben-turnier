// Speicherort der Programmdaten (Änderung 29): Sicherungen und Meldungsprotokolle liegen in Unterordnern davon.
// Standard: Dokumente/Wurfscheiben-Turnier-Manager. Ein eigener Ordner steht in <Konfiguration>/einstellungen.json
// (Programmeinstellung – nicht in der Turnierdatei, gilt für alle Turniere).
use serde::Serialize;
use std::path::PathBuf;
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

fn konfig(app: &tauri::AppHandle) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|d| d.join("einstellungen.json"))
}

fn lesen(app: &tauri::AppHandle) -> serde_json::Map<String, serde_json::Value> {
    konfig(app)
        .and_then(|f| std::fs::read_to_string(f).ok())
        .and_then(|s| serde_json::from_str::<serde_json::Value>(&s).ok())
        .and_then(|v| v.as_object().cloned())
        .unwrap_or_default()
}

/// Standardordner: Dokumente/Wurfscheiben-Turnier-Manager
pub fn standard(app: &tauri::AppHandle) -> PathBuf {
    let d = app.path().document_dir().or_else(|_| app.path().app_data_dir()).unwrap_or_else(|_| std::env::temp_dir());
    d.join("Wurfscheiben-Turnier-Manager")
}

fn eigener(app: &tauri::AppHandle) -> Option<PathBuf> {
    lesen(app).get("datenordner").and_then(|v| v.as_str()).filter(|s| !s.trim().is_empty()).map(PathBuf::from)
}

/// Ordner der Programmdaten: eigener Ordner, sonst (automatische Tests) TURNIER_EXPORT_DIR, sonst der Standard
pub fn basis(app: &tauri::AppHandle) -> PathBuf {
    if let Some(d) = eigener(app) {
        return d;
    }
    if let Ok(d) = std::env::var("TURNIER_EXPORT_DIR") {
        return PathBuf::from(d);
    }
    standard(app)
}

#[derive(Serialize)]
pub struct Info {
    path: String,
    standard: String,
    eigen: bool,
    /// nur nach dem Ändern: bisheriger Ordner und Anzahl verschobener Dateien
    alt: Option<String>,
    verschoben: usize,
}

fn info(app: &tauri::AppHandle) -> Info {
    Info { path: basis(app).display().to_string(), standard: standard(app).display().to_string(), eigen: eigener(app).is_some(), alt: None, verschoben: 0 }
}

/// Inhalt von `von` nach `nach` verschieben (Unterordner rekursiv). Gibt es eine Datei schon, bleibt sie und die verschobene
/// bekommt „ (vorher)“ im Namen. Leere Ordner bleiben nicht zurück. Rückgabe: Anzahl verschobener Dateien.
fn verschieben(von: &std::path::Path, nach: &std::path::Path) -> std::io::Result<usize> {
    if !von.is_dir() {
        return Ok(0);
    }
    std::fs::create_dir_all(nach)?;
    let mut n = 0;
    for e in std::fs::read_dir(von)? {
        let e = e?;
        let quelle = e.path();
        let mut ziel = nach.join(e.file_name());
        if quelle.is_dir() {
            n += verschieben(&quelle, &ziel)?;
            continue;
        }
        if ziel.exists() {
            let stamm = ziel.file_stem().map(|x| x.to_string_lossy().to_string()).unwrap_or_default();
            let endung = ziel.extension().map(|x| format!(".{}", x.to_string_lossy())).unwrap_or_default();
            let mut k = 1;
            loop {
                ziel = nach.join(if k == 1 { format!("{stamm} (vorher){endung}") } else { format!("{stamm} (vorher {k}){endung}") });
                if !ziel.exists() { break; }
                k += 1;
            }
        }
        // gleiches Laufwerk: umbenennen; sonst kopieren und das Original löschen
        if std::fs::rename(&quelle, &ziel).is_err() {
            std::fs::copy(&quelle, &ziel)?;
            std::fs::remove_file(&quelle)?;
        }
        n += 1;
    }
    let _ = std::fs::remove_dir(von);   // nur wenn leer
    Ok(n)
}

/// aktueller Speicherort (für die Einstellungen)
#[tauri::command]
pub fn data_dir_get(app: tauri::AppHandle) -> Info {
    info(&app)
}

/// Speicherort festlegen (None = zurück zum Standard). Der Ordner wird angelegt und muss beschreibbar sein.
/// Die vorhandenen Programmdaten (Unterordner „Sicherungen“ und „Meldungen“) werden in den neuen Ordner verschoben.
#[tauri::command]
pub fn data_dir_set(app: tauri::AppHandle, path: Option<String>) -> Result<Info, String> {
    let alt = basis(&app);
    let mut m = lesen(&app);
    match path.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        Some(p) => {
            let d = PathBuf::from(p);
            if !d.is_absolute() {
                return Err("Bitte einen vollständigen Pfad angeben".into());
            }
            if d.starts_with(alt.join("Sicherungen")) || d.starts_with(alt.join("Meldungen")) {
                return Err("Der neue Ordner darf nicht in „Sicherungen“ oder „Meldungen“ liegen".into());
            }
            std::fs::create_dir_all(&d).map_err(|e| format!("Ordner kann nicht angelegt werden: {e}"))?;
            let probe = d.join(".schreibtest.tmp");
            std::fs::write(&probe, b"ok").map_err(|e| format!("In diesen Ordner kann nicht geschrieben werden: {e}"))?;
            let _ = std::fs::remove_file(&probe);
            m.insert("datenordner".into(), serde_json::Value::String(d.display().to_string()));
        }
        None => {
            m.remove("datenordner");
        }
    }
    let f = konfig(&app).ok_or("Kein Ordner für die Einstellungen gefunden")?;
    if let Some(p) = f.parent() {
        std::fs::create_dir_all(p).map_err(|e| e.to_string())?;
    }
    std::fs::write(&f, serde_json::Value::Object(m).to_string()).map_err(|e| e.to_string())?;
    let neu = basis(&app);
    let mut n = 0;
    if neu != alt {
        for teil in ["Sicherungen", "Meldungen"] {
            n += verschieben(&alt.join(teil), &neu.join(teil)).map_err(|e| format!("Daten konnten nicht vollständig verschoben werden: {e}"))?;
        }
    }
    let mut i = info(&app);
    i.alt = Some(alt.display().to_string());
    i.verschoben = n;
    Ok(i)
}

/// Ordner auswählen (Dialog des Systems); None = abgebrochen
#[tauri::command]
pub async fn data_dir_pick(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let mut dlg = app.dialog().file().set_title("Speicherort der Programmdaten wählen");
    let cur = basis(&app);
    if cur.is_dir() {
        dlg = dlg.set_directory(cur);
    }
    match dlg.blocking_pick_folder() {
        Some(p) => Ok(Some(p.into_path().map_err(|e| e.to_string())?.display().to_string())),
        None => Ok(None),
    }
}
