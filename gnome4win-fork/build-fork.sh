#!/usr/bin/env bash
# Baut den Fork (Tauri) aus der eigenen web/index.html -> ../programme/tauri-fork/
#   windows        Gnome4Win-Fork  (GNOME-Design)  – Standard
#   plasma         Plasma4Win-Fork (KDE-Plasma-Design, Änderung 43: Oberfläche aus web/index.html erzeugt)
#   linux          Gnome4Win-Fork  als Linux-.deb zum Testen
#   plasma-linux   Plasma4Win-Fork als Linux-.deb zum Testen
# Beispiel: ./build-fork.sh windows plasma linux
# Die Oberfläche ist hier eigenständig: web/index.html wird NICHT aus index_gnome.html kopiert.
# Wörterbuch einspielen (nach Änderungen an ../i18n/woerterbuch.py):  python3 ../i18n/build.py gnome4win-fork/web/index.html
# Voraussetzungen wie tauri/: Rust (rustup target add x86_64-pc-windows-gnu), mingw-w64, nsis, libwebkit2gtk-4.1-dev, npm install
# Automatisches Update (Änderung 48): Die Windows-Bauten werden mit dem privaten Update-Schlüssel signiert –
#   Datei ~/.tauri/wurfscheiben-update.key (oder Umgebungsvariable TAURI_SIGNING_PRIVATE_KEY). Ohne Schlüssel bricht der Bau ab.
#   Zusätzlich entstehen latest-gnome4win.json / latest-plasma4win.json; ./release.sh lädt alles als GitHub-Release hoch.
#   Versionsnummer: src-tauri/tauri.conf.json und src-tauri/Cargo.toml ("version") – für jedes Update erhöhen.
#   Text des Updates (optional): Umgebungsvariable UPDATE_NOTES.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(dirname "$HERE")"
OUT="$ROOT/programme/tauri-fork"; mkdir -p "$OUT"
cd "$HERE"
# Dummy der Meldeseite zum Ausprobieren im Browser (Datei öffnen → Beispieldaten, Demo-Leiste) = dieselbe Seite wie im Programm
cp src-tauri/src/schiri.html Meldeseite-Demo.html
TGT=src-tauri/target
N="Wurfscheiben-Turnier-Manager"
VERSION="$(python3 -c 'import json;print(json.load(open("src-tauri/tauri.conf.json"))["version"])')"
REPO="skaester/wurfscheiben-turnier"
KEYFILE="${HOME}/.tauri/wurfscheiben-update.key"
ZIELE=("$@"); [ ${#ZIELE[@]} -eq 0 ] && ZIELE=(windows)
for ziel in "${ZIELE[@]}"; do
  case "$ziel" in
    windows|linux)          NAME="Gnome4Win-Fork";  IDENT="de.wurfscheiben.gnome4win.tauri";  DESIGN="GNOME";       WEB="../web"; SLUG=gnome4win ;;
    plasma|plasma-linux)    NAME="Plasma4Win-Fork"; IDENT="de.wurfscheiben.plasma4win.tauri"; DESIGN="KDE Plasma";  WEB="../build/plasma-web"; SLUG=plasma4win
                            python3 aenderungen/43-plasma-variante.py web/index.html build/plasma-web/index.html ;;
    *) echo "Unbekanntes Ziel: $ziel (windows | plasma | linux | plasma-linux)"; exit 1 ;;
  esac
  # gleiche Kennung wie die Variante des Ursprungsprojekts → gleicher Datenordner, ersetzt deren Installation
  if [ "$ziel" = windows ] || [ "$ziel" = plasma ]; then
    # Windows: signierte Update-Dateien und Update-Adresse (Versionsdatei im jeweils neuesten GitHub-Release)
    if [ -z "${TAURI_SIGNING_PRIVATE_KEY:-}" ]; then
      [ -f "$KEYFILE" ] || { echo "Update-Schlüssel fehlt: $KEYFILE (oder TAURI_SIGNING_PRIVATE_KEY setzen)"; exit 1; }
      export TAURI_SIGNING_PRIVATE_KEY="$(cat "$KEYFILE")"
    fi
    # Leerzeichen/Zeilenumbrüche entfernen (z. B. beim Einfügen ins GitHub-Secret mitkopiert) – der Schlüssel ist Base64 ohne Leerraum
    export TAURI_SIGNING_PRIVATE_KEY="$(printf '%s' "$TAURI_SIGNING_PRIVATE_KEY" | tr -d '[:space:]')"
    export TAURI_SIGNING_PRIVATE_KEY_PASSWORD="${TAURI_SIGNING_PRIVATE_KEY_PASSWORD:-}"
    printf '{"productName":"%s","mainBinaryName":"%s","identifier":"%s","build":{"frontendDist":"%s"},"bundle":{"createUpdaterArtifacts":true},"plugins":{"updater":{"endpoints":["https://github.com/%s/releases/latest/download/latest-%s.json"]}}}' "$N" "$N" "$IDENT" "$WEB" "$REPO" "$SLUG" > build/variant.json
  else
    printf '{"productName":"%s","mainBinaryName":"%s","identifier":"%s","build":{"frontendDist":"%s"}}' "$N" "$N" "$IDENT" "$WEB" > build/variant.json
  fi
  tmp="$HERE/build/pkg"; rm -rf "$tmp"; mkdir -p "$tmp"
  if [ "$ziel" = windows ] || [ "$ziel" = plasma ]; then
    echo "== $NAME (Windows)"
    npx tauri build --config build/variant.json --target x86_64-pc-windows-gnu --bundles nsis > build/windows.log 2>&1 || { echo "Bau fehlgeschlagen – Ende von build/windows.log:"; tail -40 build/windows.log; exit 1; }
    rel="$TGT/x86_64-pc-windows-gnu/release"; d="$tmp/$N-$NAME-Tauri-Windows-x64"; mkdir -p "$d/$N-$NAME-portable"
    SETUP="$N-${NAME}_${VERSION}_x64-setup.exe"
    cp "$rel/bundle/nsis/${N}_${VERSION}_x64-setup.exe" "$d/$SETUP"
    # Update: Installer + Versionsdatei mit Signatur (lädt ./release.sh in das Release v$VERSION)
    mkdir -p "$OUT/update"; cp "$rel/bundle/nsis/${N}_${VERSION}_x64-setup.exe" "$OUT/update/$SETUP"
    python3 - "$OUT/update/latest-$SLUG.json" "$VERSION" "$(cat "$rel/bundle/nsis/${N}_${VERSION}_x64-setup.exe.sig")" "https://github.com/$REPO/releases/download/v$VERSION/$SETUP" "${UPDATE_NOTES:-Version $VERSION}" <<'PY'
import json, sys, datetime
f, v, sig, url, notes = sys.argv[1:]
json.dump({"version": v, "notes": notes, "pub_date": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
           "platforms": {"windows-x86_64": {"signature": sig, "url": url}}}, open(f, "w"), indent=2, ensure_ascii=False)
PY
    cp "$rel/$N.exe" "$rel/WebView2Loader.dll" "$d/$N-$NAME-portable/"
    sed "s/@N@/$N/g; s/@NAME@/$NAME/g; s/@DESIGN@/$DESIGN/g; s/@IDENT@/$IDENT/g; s/@VERSION@/$VERSION/g" build/LIES-MICH-Windows.txt > "$d/LIES-MICH.txt"
    rm -f "$OUT/$N-$NAME-Tauri-Windows-x64.zip"; (cd "$tmp" && zip -qr -9 "$OUT/$N-$NAME-Tauri-Windows-x64.zip" "$N-$NAME-Tauri-Windows-x64")
  else
    echo "== $NAME (Linux, zum Testen)"
    npx tauri build --config build/variant.json --bundles deb > build/linux.log 2>&1 || { echo "Bau fehlgeschlagen – Ende von build/linux.log:"; tail -40 build/linux.log; exit 1; }
    cp "$TGT/release/bundle/deb/${N}_${VERSION}_amd64.deb" "$OUT/$N-${NAME}-Test_${VERSION}_amd64.deb"
  fi
  rm -rf "$tmp"
done
rm -rf build/variant.json build/*.log build/plasma-web
cd "$OUT"; for f in *.zip; do [ -e "$f" ] && unzip -tq "$f" > /dev/null && echo "OK  $f"; done
sha256sum ./*.zip ./*.deb 2>/dev/null > SHA256SUMS.txt || true
echo "fertig: $OUT"
