#!/usr/bin/env bash
# Baut den Fork „Gnome4Win“ (Tauri, GNOME-Design) aus der eigenen web/index.html -> ../programme/tauri-fork/
# Standard: Windows x64 (Installer + portabel).   Zusätzlich Linux zum Testen:  ./build-fork.sh linux   (oder: ./build-fork.sh windows linux)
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
NAME="Gnome4Win-Fork"
IDENT="de.wurfscheiben.gnome4win.tauri"     # gleiche Kennung wie Gnome4Win → gleicher Datenordner, ersetzt eine Gnome4Win-Installation
printf '{"productName":"%s","mainBinaryName":"%s","identifier":"%s"}' "$N" "$N" "$IDENT" > build/variant.json
ZIELE=("$@"); [ ${#ZIELE[@]} -eq 0 ] && ZIELE=(windows)
for os in "${ZIELE[@]}"; do
  tmp="$HERE/build/pkg"; rm -rf "$tmp"; mkdir -p "$tmp"
  if [ "$os" = windows ]; then
    echo "== $NAME (Windows)"
    npx tauri build --config build/variant.json --target x86_64-pc-windows-gnu --bundles nsis > build/windows.log 2>&1
    rel="$TGT/x86_64-pc-windows-gnu/release"; d="$tmp/$N-$NAME-Tauri-Windows-x64"; mkdir -p "$d/$N-$NAME-portable"
    cp "$rel/bundle/nsis/${N}_1.0.0_x64-setup.exe" "$d/$N-${NAME}_1.0.0_x64-setup.exe"
    cp "$rel/$N.exe" "$rel/WebView2Loader.dll" "$d/$N-$NAME-portable/"
    sed "s/@N@/$N/g; s/@NAME@/$NAME/g; s/@DESIGN@/GNOME/g; s/@IDENT@/$IDENT/g" build/LIES-MICH-Windows.txt > "$d/LIES-MICH.txt"
    rm -f "$OUT/$N-$NAME-Tauri-Windows-x64.zip"; (cd "$tmp" && zip -qr -9 "$OUT/$N-$NAME-Tauri-Windows-x64.zip" "$N-$NAME-Tauri-Windows-x64")
  elif [ "$os" = linux ]; then
    echo "== $NAME (Linux, zum Testen)"
    npx tauri build --config build/variant.json --bundles deb > build/linux.log 2>&1
    cp "$TGT/release/bundle/deb/${N}_1.0.0_amd64.deb" "$OUT/$N-${NAME}-Test_1.0.0_amd64.deb"
  else echo "Unbekanntes Ziel: $os (windows | linux)"; exit 1; fi
  rm -rf "$tmp"
done
rm -f build/variant.json build/*.log
cd "$OUT"; for f in *.zip; do [ -e "$f" ] && unzip -tq "$f" > /dev/null && echo "OK  $f"; done
sha256sum ./*.zip ./*.deb 2>/dev/null > SHA256SUMS.txt || true
echo "fertig: $OUT"
