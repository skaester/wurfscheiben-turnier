# Wurfscheiben-Turnier-Manager

Turnierauswertung für Wurfscheibenturniere (Skeet & Trap) – sportlich nach DSB-Sportordnung,
jagdlich nach DJV-Schießvorschrift. Läuft komplett offline im Browser oder als Desktop-Programm.

**Funktionen:** Teilnehmerverwaltung mit automatischen Altersklassen (DSB Flinte) und Startnummern ·
Rotten per Drag & Drop · Ergebnisse für 1–8 Runden mit Zwischenergebnis · Leistungsklassen A–Z mit Stechen ·
Altersklassen- und frei zusammenstellbare Gesamtwertungen · Druck als kompakte ASCII-Tabelle (A4 quer) ·
Export/Import (JSON, CSV) · Hell-/Dunkelmodus.

## Varianten

| Datei / Ordner | Design | Plattform |
|---|---|---|
| `index_plasma.html` (= `index.html`) | KDE Plasma | Browser |
| `index_gnome.html` | GNOME (libadwaita) | Browser |
| `index_ios.html` | iOS | Browser |
| `desktop/` – Plasma4Win | KDE Plasma | Windows (Electron) |
| `desktop-gnome/` – Gnome4Win | GNOME | Windows (Electron) |
| `desktop-mac/` | iOS | macOS (Electron) |
| `tauri/` | Plasma / GNOME / iOS | Windows, Linux, macOS (Tauri, System-WebView) |

Die HTML-Dateien sind eigenständig (keine Abhängigkeiten) – einfach im Browser öffnen.
Die fertigen Programme liegen unter **Releases**.

## Bauen

```bash
./build-all.sh            # Electron: Windows (Plasma4Win, Gnome4Win), macOS, HTML-ZIP -> programme/
./tauri/build-tauri.sh    # Tauri: Windows + Linux -> programme/tauri/
./tauri/build-tauri-mac.sh  # Tauri: macOS (nur auf einem Mac)
```

Voraussetzungen: Node.js/npm (`npm install` in `desktop/`, `desktop-mac/`, `tauri/`; `desktop-gnome/node_modules`
ist ein Verweis auf `desktop/node_modules`), `zip`, für Mac-Signaturen `rcodesign`; für Tauri Rust,
`mingw-w64`, `nsis` und `libwebkit2gtk-4.1-dev`. Details: `tauri/LIES-MICH-Entwickler.txt`.

Installationsanleitung für Windows und Mac: `anleitung/Installationsanleitung.pdf`.
