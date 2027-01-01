// Automatisches Update (Änderung 48)
// Das Programm fragt bei GitHub (Releases des Repositorys) nach einer neueren Version. Die Adresse der
// Versionsdatei steht je Variante in build/variant.json (plugins.updater.endpoints, nur bei den Windows-Bauten);
// jedes Update ist mit dem privaten Update-Schlüssel signiert und wird nur mit passender Signatur installiert
// (öffentlicher Schlüssel: tauri.conf.json → plugins.updater.pubkey).
use tauri_plugin_updater::UpdaterExt;

#[derive(serde::Serialize)]
pub struct UpdateInfo {
    version: String,
    current: String,
    notes: Option<String>,
    date: Option<String>,
}

/// Die portable Fassung (ohne Installer) aktualisiert sich nicht: Der Installer würde daneben eine zweite
/// Installation anlegen. Erkennung: Nur die installierte Fassung hat „uninstall.exe“ neben dem Programm (NSIS).
fn portabel_pruefen() -> Result<(), String> {
    if cfg!(windows) {
        let installiert = std::env::current_exe().ok()
            .and_then(|p| p.parent().map(|d| d.join("uninstall.exe").exists()))
            .unwrap_or(false);
        if !installiert { return Err("portabel".into()); }
    }
    Ok(())
}

/// Installierte Programmversion (für die Anzeige in den Einstellungen).
#[tauri::command]
pub fn app_version(app: tauri::AppHandle) -> String {
    app.package_info().version.to_string()
}

/// Neuere Version vorhanden? Ok(None) = aktuell; Err = keine Verbindung, keine Update-Adresse (Test-Bau) o. Ä.
#[tauri::command]
pub async fn update_check(app: tauri::AppHandle) -> Result<Option<UpdateInfo>, String> {
    portabel_pruefen()?;
    let updater = app.updater().map_err(|e| e.to_string())?;
    match updater.check().await.map_err(|e| e.to_string())? {
        Some(u) => Ok(Some(UpdateInfo {
            version: u.version.clone(),
            current: u.current_version.clone(),
            notes: u.body.clone(),
            date: u.date.map(|d| d.to_string()),
        })),
        None => Ok(None),
    }
}

/// Update herunterladen, Signatur prüfen und installieren; danach startet das Programm neu
/// (unter Windows beendet der Installer das Programm selbst und startet es wieder).
#[tauri::command]
pub async fn update_install(app: tauri::AppHandle) -> Result<(), String> {
    portabel_pruefen()?;
    let updater = app.updater().map_err(|e| e.to_string())?;
    let Some(u) = updater.check().await.map_err(|e| e.to_string())? else {
        return Err("Keine neuere Version gefunden".into());
    };
    u.download_and_install(|_, _| {}, || {}).await.map_err(|e| e.to_string())?;
    app.restart();
}
