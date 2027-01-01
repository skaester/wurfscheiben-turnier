// Wurfscheiben-Turnier-Manager – Tauri-Hülle: lädt die eingebettete index.html in der System-WebView
// (Windows: WebView2, macOS: WKWebView, Linux: WebKitGTK). Turnierdaten = localStorage der WebView.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_dialog::DialogExt;

mod update;
mod netz;
mod sicherung;
mod datenordner;

const INIT_JS: &str = include_str!("init.js");

/// Export speichern: nativer „Speichern unter“-Dialog, Startordner „Dokumente“.
/// Rückgabe: gespeicherter Pfad oder None (abgebrochen).
#[tauri::command]
/// `title` / `filter`: Dialogtitel und Dateityp in der Sprache der Oberfläche (von init.js übergeben).
async fn save_file(app: tauri::AppHandle, name: String, data: Vec<u8>, title: Option<String>, filter: Option<String>) -> Result<Option<String>, String> {
    // Automatischer Test: Zielordner per Umgebungsvariable, ohne Dialog
    if let Ok(dir) = std::env::var("TURNIER_EXPORT_DIR") {
        let path = std::path::Path::new(&dir).join(&name);
        std::fs::write(&path, data).map_err(|e| e.to_string())?;
        return Ok(Some(path.display().to_string()));
    }
    let csv = name.to_lowercase().ends_with(".csv");
    let zip = name.to_lowercase().ends_with(".zip");   // „Turnier abschließen“ (Änderung 40)
    let mut dlg = app
        .dialog()
        .file()
        .set_title(title.unwrap_or_else(|| (if csv { "Ergebnis als CSV speichern" } else { "Turnier speichern" }).into()))
        .set_file_name(&name);
    let filter = filter.unwrap_or_else(|| (if csv { "CSV-Datei" } else { "Turnierdatei" }).into());
    dlg = if zip { dlg.add_filter(filter, &["zip"]) } else if csv { dlg.add_filter(filter, &["csv"]) } else { dlg.add_filter(filter, &["json"]) };
    {   // Speicherort der Programmdaten vorschlagen (Einstellungen)
        let dir = datenordner::basis(&app);
        if std::fs::create_dir_all(&dir).is_ok() {
            dlg = dlg.set_directory(dir);
        }
    }
    match dlg.blocking_save_file() {
        Some(p) => {
            let path = p.into_path().map_err(|e| e.to_string())?;
            std::fs::write(&path, data).map_err(|e| e.to_string())?;
            Ok(Some(path.display().to_string()))
        }
        None => Ok(None),
    }
}

fn main() {
    tauri::Builder::default()
        // Nur eine Instanz: ein zweiter Start holt das vorhandene Fenster nach vorne
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(netz::Netz::default())
        .invoke_handler(tauri::generate_handler![save_file, netz::srv_start, netz::srv_stop, netz::srv_publish, netz::srv_take, netz::srv_done, netz::srv_qr, netz::srv_presence, netz::srv_kick, netz::srv_release, netz::srv_protocol, netz::srv_protocol_dir, netz::srv_protocol_append, netz::srv_protocol_read, sicherung::backup_write, sicherung::backup_latest, sicherung::backup_dir, sicherung::backup_list, sicherung::backup_read, datenordner::data_dir_get, datenordner::data_dir_set, datenordner::data_dir_pick, update::app_version, update::update_check, update::update_install])
        .setup(|app| {
            let title = app.config().product_name.clone().unwrap_or_else(|| "Wurfscheiben-Turnier-Manager".into());
            WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
                .title(title)
                .inner_size(1360.0, 900.0)
                .min_inner_size(400.0, 500.0)
                .initialization_script(INIT_JS)
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Fehler beim Start der Anwendung");
}
