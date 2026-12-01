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
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(dirname "$HERE")"
OUT="$ROOT/programme/tauri-fork"; mkdir -p "$OUT"
cd "$HERE"
# Dummy der Meldeseite zum Ausprobieren im Browser (Datei öffnen → Beispieldaten, Demo-Leiste) = dieselbe Seite wie im Programm
cp src-tauri/src/schiri.html Meldeseite-Demo.html
TGT=src-tauri/target
N="Wurfscheiben-Turnier-Manager"
ZIELE=("$@"); [ ${#ZIELE[@]} -eq 0 ] && ZIELE=(windows)
for ziel in "${ZIELE[@]}"; do
  case "$ziel" in
    windows|linux)          NAME="Gnome4Win-Fork";  IDENT="de.wurfscheiben.gnome4win.tauri";  DESIGN="GNOME";       WEB="../web" ;;
    plasma|plasma-linux)    NAME="Plasma4Win-Fork"; IDENT="de.wurfscheiben.plasma4win.tauri"; DESIGN="KDE Plasma";  WEB="../build/plasma-web"
                            python3 aenderungen/43-plasma-variante.py web/index.html build/plasma-web/index.html ;;
    *) echo "Unbekanntes Ziel: $ziel (windows | plasma | linux | plasma-linux)"; exit 1 ;;
  esac
  # gleiche Kennung wie die Variante des Ursprungsprojekts → gleicher Datenordner, ersetzt deren Installation
  printf '{"productName":"%s","mainBinaryName":"%s","identifier":"%s","build":{"frontendDist":"%s"}}' "$N" "$N" "$IDENT" "$WEB" > build/variant.json
  tmp="$HERE/build/pkg"; rm -rf "$tmp"; mkdir -p "$tmp"
  if [ "$ziel" = windows ] || [ "$ziel" = plasma ]; then
    echo "== $NAME (Windows)"
    npx tauri build --config build/variant.json --target x86_64-pc-windows-gnu --bundles nsis > build/windows.log 2>&1
    rel="$TGT/x86_64-pc-windows-gnu/release"; d="$tmp/$N-$NAME-Tauri-Windows-x64"; mkdir -p "$d/$N-$NAME-portable"
    cp "$rel/bundle/nsis/${N}_1.0.0_x64-setup.exe" "$d/$N-${NAME}_1.0.0_x64-setup.exe"
    cp "$rel/$N.exe" "$rel/WebView2Loader.dll" "$d/$N-$NAME-portable/"
    sed "s/@N@/$N/g; s/@NAME@/$NAME/g; s/@DESIGN@/$DESIGN/g; s/@IDENT@/$IDENT/g" build/LIES-MICH-Windows.txt > "$d/LIES-MICH.txt"
    rm -f "$OUT/$N-$NAME-Tauri-Windows-x64.zip"; (cd "$tmp" && zip -qr -9 "$OUT/$N-$NAME-Tauri-Windows-x64.zip" "$N-$NAME-Tauri-Windows-x64")
  else
    echo "== $NAME (Linux, zum Testen)"
    npx tauri build --config build/variant.json --bundles deb > build/linux.log 2>&1
    cp "$TGT/release/bundle/deb/${N}_1.0.0_amd64.deb" "$OUT/$N-${NAME}-Test_1.0.0_amd64.deb"
  fi
  rm -rf "$tmp"
done
rm -rf build/variant.json build/*.log build/plasma-web
cd "$OUT"; for f in *.zip; do [ -e "$f" ] && unzip -tq "$f" > /dev/null && echo "OK  $f"; done
sha256sum ./*.zip ./*.deb 2>/dev/null > SHA256SUMS.txt || true
echo "fertig: $OUT"
