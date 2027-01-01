# Wurfscheiben-Turnier-Manager

Turnierauswertung für Wurfscheibenturniere (Skeet & Trap) – sportlich nach DSB-Sportordnung,
jagdlich nach DJV-Schießvorschrift. Läuft komplett offline im Browser oder als Desktop-Programm.

**Funktionen:** Teilnehmerverwaltung mit automatischen Altersklassen (DSB Flinte) und Startnummern ·
Rotten per Drag & Drop · Ergebnisse für 2–12 Runden mit Zwischenergebnis · Leistungsklassen A–Z mit Stechen (sportlich auch in der gemeinsamen Gesamtwertung) ·
Altersklassen- und frei zusammenstellbare Gesamtwertungen · Druck als kompakte ASCII-Tabelle (A4 quer) ·
Export/Import (JSON mit Siegel gegen nachträgliche Änderungen, CSV) · Hell-/Dunkelmodus.

> **Weiterentwickelt wird nur noch der Fork in `gnome4win-fork/`** (Windows-Programm in zwei Designs: Gnome4Win-Fork und Plasma4Win-Fork).
> Die übrigen Varianten weiter unten bleiben auf ihrem Stand; nur die HTML-Dateien bekommen bei Bedarf noch Neuerungen, die ohne Webserver funktionieren.

## Aktuelle Fassung: Fork Gnome4Win / Plasma4Win (Tauri, Windows)

Eigene Oberfläche (`gnome4win-fork/web/index.html`) und eigene Tauri-Hülle (Rust).
Jede Änderung steht in `gnome4win-fork/ÄNDERUNGEN.md` (mit Skripten in `aenderungen/`), damit andere Varianten nachgezogen werden können.

Neu im Fork: **Schiedsrichter-Meldungen über das lokale Netz** – der Turnier-PC ist Server, Schiedsrichter melden ihre Runde mit dem Tablet
im Browser (Meldeseite `src-tauri/src/schiri.html`, Anmeldung per QR-Code/PIN, Tablet per Schloss am Stand A, B, C … angemeldet – ein Tablet je Stand, jede Taube einzeln, H/N und Doubletten).
Dazu: Tab „Meldungen“ (angemeldete Tablets, „Alle Tablets trennen“, Bearbeiten per PIN), Tab „Statistik“ (Fehler je Platte, je Schütze, je Stand), Meldungsprotokolle als Textdatei, automatische Sicherung des Turniers,
Schutz gegen doppelte Stände und gegen Datenverlust auf dem Tablet. `gnome4win-fork/Meldeseite-Demo.html` zeigt die Meldeseite mit Beispieldaten.

Den Fork gibt es in zwei Designs mit denselben Funktionen: **Gnome4Win-Fork** und **Plasma4Win-Fork** (die Plasma-Oberfläche wird beim Bauen
aus der GNOME-Fassung erzeugt; auch die Meldeseite der Tablets erscheint dann im Plasma-Design).

```bash
./gnome4win-fork/build-fork.sh windows plasma   # Windows GNOME + Plasma -> programme/tauri-fork/   (Linux zum Testen: linux, plasma-linux)
./gnome4win-fork/tests/run-tests.sh     # Funktionstests (Browser); mit Linux-.deb als Argument auch mit dem echten Programm
```

Fertige Programme liegen nicht im Repository; die Bauskripte legen sie im Ordner `programme/` ab.

**Automatisches Update:** Das installierte Programm sucht beim Start nach einer neueren Version im neuesten GitHub-Release
(nur bei öffentlichem Repository) und bietet sie zur Installation an. Neue Version veröffentlichen:
Versionsnummer in `gnome4win-fork/src-tauri/tauri.conf.json` und `Cargo.toml` erhöhen, den Text zum Update (erscheint im Programm)
in `gnome4win-fork/UPDATE-HINWEIS.txt` schreiben, committen und auf `main` pushen. Alternativ einen Tag `v<Version>` pushen
(Text des Tags = Update-Hinweis) oder unter Actions → „Release bauen“ → „Run workflow“ starten.

Der Ablauf `.github/workflows/release.yml` (GitHub Actions) baut dann beide Windows-Programme, signiert die Updates und legt das Release
samt Tag an – nur wenn es für die Version noch keines gibt. Einmalig nötig: Repository-Secret `TAURI_SIGNING_PRIVATE_KEY` mit dem Inhalt
des privaten Update-Schlüssels (`wurfscheiben-update.key`, nicht im Repository – sicher aufbewahren; ohne ihn nehmen die installierten
Programme keine Updates mehr an). Von Hand geht es auch: `UPDATE_NOTES="…" ./gnome4win-fork/build-fork.sh windows plasma` und
`GITHUB_TOKEN=… ./gnome4win-fork/release.sh`.
Die Windows-Programme sind nicht signiert – Windows SmartScreen warnt deshalb beim ersten Start („Weitere Informationen“ → „Trotzdem ausführen“).

## Ältere Varianten (Stand eingefroren)

| Datei / Ordner | Design | Plattform |
|---|---|---|
| `index_plasma.html` (= `index.html`) | KDE Plasma | Browser |
| `index_gnome.html` | GNOME (libadwaita) | Browser |
| `index_ios.html` | iOS | Browser |
| `desktop-mac/` | iOS | macOS (Electron) |
| `tauri/` – Plasma4Win, Gnome4Win, iOS4Win | KDE Plasma / GNOME / iOS | Windows (Tauri, WebView2) |
| `tauri/` – Plasma4Linux, Gnome4Linux, iOS4Linux | KDE Plasma / GNOME / iOS | Linux (Tauri, WebKitGTK) |

Die HTML-Dateien sind eigenständig (keine Abhängigkeiten) – einfach im Browser öffnen.
Sie enthalten auch die Neuerungen des Forks, die ohne Webserver funktionieren: Warnung vor dem Umschalten bei vorhandenen Ergebnissen,
Einstellungen in Tabs, „Turnier abschließen“ (ZIP mit Turnierdatei, Gesamtergebnis und Ranglisten) und jagdlich die Eingabe „Treffer gesamt / davon 2. Schuss“. Schiedsrichter-Meldungen per
Tablet, Statistik und automatische Sicherung gibt es nur im Fork.
Die Programme in `desktop-mac/` und `tauri/` werden mit den Skripten unter „Bauen“ erzeugt.

## Bauen (ältere Varianten)

```bash
./build-all.sh            # HTML-ZIP -> programme/            (mit Mac-App: ./build-all.sh mac)
./tauri/build-tauri.sh    # Tauri Windows: Gnome4Win + iOS4Win -> programme/tauri/  (andere auf Anfrage, z. B. Plasma4Win)
                          #   alle sechs Tauri-Varianten: ./tauri/build-tauri.sh alle
./tauri/build-tauri-mac.sh  # Tauri: macOS (nur auf einem Mac)
```

Voraussetzungen: Node.js/npm (`npm install` in `desktop-mac/` und `tauri/`), `zip`, für Mac-Signaturen `rcodesign`; für Tauri Rust,
`mingw-w64`, `nsis` und `libwebkit2gtk-4.1-dev`. Details: `tauri/LIES-MICH-Entwickler.txt`.

## Sprachen

Deutsch, Englisch, Spanisch, Französisch, Niederländisch – Auswahl per Flagge unter Einstellungen → Darstellung → Sprache.
Wörterbuch: `i18n/woerterbuch.py`; nach Änderungen `python3 i18n/build.py` ausführen (baut den Sprachblock in die drei HTML-Dateien ein).

## Tests

`tests/html-varianten.js` (alle HTML-Varianten im Browser) · `desktop-mac/build/test-electron.cjs` (Electron) · `tauri/test-webdriver.mjs` und `tauri/test-sprache.mjs` (Tauri unter Linux, mit `xvfb-run`).

## Lizenz

MIT-Lizenz, siehe [`LICENSE`](LICENSE). Das Programm wird ohne jede Gewährleistung bereitgestellt.

Nicht verbunden mit GNOME, KDE oder Apple; das Aussehen der Varianten ist nur nachempfunden.
„GNOME“, „KDE Plasma“ und „iOS“ sind Marken ihrer jeweiligen Inhaber. DSB-Sportordnung und
DJV-Schießvorschrift werden nur als Regelgrundlage genannt; das Programm ist kein Angebot der Verbände.
