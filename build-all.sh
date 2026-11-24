#!/usr/bin/env bash
# Baut alle Electron-Programme des „Wurfscheiben-Turnier-Manager“ neu (inkl. Installationsanleitung.pdf in jeder ZIP)
# aus den aktuellen HTML-Dateien und legt die ZIPs in programme/ ab. Variante nur im Download-Namen:
#   Plasma4Win: index_plasma.html -> desktop/       -> Wurfscheiben-Turnier-Manager-Plasma4Win-Windows-x64.zip
#   Gnome4Win:  index_gnome.html  -> desktop-gnome/ -> Wurfscheiben-Turnier-Manager-Gnome4Win-Windows-x64.zip
#   macOS:      index_ios.html    -> desktop-mac/   -> Wurfscheiben-Turnier-Manager-Mac-AppleSilicon.zip / -Intel.zip
#   HTML:       alle index*.html + SHA256SUMS.txt   -> Wurfscheiben-Turnier-Manager-HTML.zip
# Tauri-Varianten: tauri/build-tauri.sh
# Voraussetzungen: Node/npm, zip; für die Mac-Signatur rcodesign (cargo install apple-codesign).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="$ROOT/programme"; mkdir -p "$OUT"
N="Wurfscheiben-Turnier-Manager"

windows() {  # Projektordner Variante HTML
  local dir=$1 var=$2 html=$3
  echo "== $var (Windows)"
  cp "$ROOT/$html" "$ROOT/$dir/app/index.html"
  cd "$ROOT/$dir"
  npm run -s build:win
  local pkg="dist/$N-$var"
  rm -rf "$pkg"; cp -a "dist/$N-win32-x64" "$pkg"
  cp build/LIES-MICH.txt "$ROOT/anleitung/Installationsanleitung.pdf" "$pkg/"
  rm -f "$OUT/$N-$var-Windows-x64.zip"
  (cd dist && zip -qr -9 "$OUT/$N-$var-Windows-x64.zip" "$N-$var")
  rm -rf "$pkg"
}
windows desktop       Plasma4Win index_plasma.html
windows desktop-gnome Gnome4Win  index_gnome.html

echo "== macOS"
cp "$ROOT/index_ios.html" "$ROOT/desktop-mac/app/index.html"
cd "$ROOT/desktop-mac"
for pair in "arm64:AppleSilicon" "x64:Intel"; do
  arch=${pair%%:*}; name=${pair##*:}
  npm run -s "build:mac-$arch"
  app="dist/$N-darwin-$arch/$N.app"
  rcodesign sign "$app" > "dist/sign-$arch.log" 2>&1     # Ad-hoc-Signatur (nötig für Apple Silicon)
  pkg="dist/$N-Mac-$name"
  rm -rf "$pkg" "$OUT/$N-Mac-$name.zip"; mkdir "$pkg"
  cp -a "$app" "$pkg/"; cp build/LIES-MICH.txt "$pkg/"; cp "$ROOT/anleitung/Installationsanleitung.pdf" "$pkg/"
  (cd dist && zip -qry -9 "$OUT/$N-Mac-$name.zip" "$N-Mac-$name")
  rm -rf "$pkg"
done

cp "$ROOT/anleitung/Installationsanleitung.pdf" "$OUT/"
echo "== HTML-Varianten"
rm -rf "$ROOT/.html-zip"; mkdir -p "$ROOT/.html-zip/$N-HTML"
cp "$ROOT"/index.html "$ROOT"/index_plasma.html "$ROOT"/index_ios.html "$ROOT"/index_gnome.html "$ROOT/.html-zip/$N-HTML/"
(cd "$ROOT/.html-zip/$N-HTML" && sha256sum index*.html > SHA256SUMS.txt)
rm -f "$OUT/$N-HTML.zip"
(cd "$ROOT/.html-zip" && zip -qr -9 "$OUT/$N-HTML.zip" "$N-HTML")
rm -rf "$ROOT/.html-zip"
cd "$OUT"
for f in *.zip; do unzip -tq "$f" > /dev/null && echo "OK  $f"; done
sha256sum *.zip > SHA256SUMS.txt
echo "fertig: $OUT"
