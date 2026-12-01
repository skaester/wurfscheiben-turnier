#!/usr/bin/env bash
# Baut die HTML-ZIP (und auf Wunsch die Mac-App) aus den aktuellen HTML-Dateien und legt sie in programme/ ab.
# Standard: nur die HTML-ZIP.  Mit Mac-App (Electron):  ./build-all.sh mac
#   macOS:      index_ios.html    -> desktop-mac/   -> Wurfscheiben-Turnier-Manager-Mac-AppleSilicon.zip / -Intel.zip
#   HTML:       alle index*.html + SHA256SUMS.txt   -> Wurfscheiben-Turnier-Manager-HTML.zip
# Windows- und Linux-Programme (Plasma4Win, Gnome4Win, iOS4Win, Plasma4Linux, Gnome4Linux, iOS4Linux): tauri/build-tauri.sh
# Voraussetzungen: Node/npm, zip; für die Mac-Signatur rcodesign (cargo install apple-codesign).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="$ROOT/programme"; mkdir -p "$OUT"
N="Wurfscheiben-Turnier-Manager"

if [ "${1:-}" = mac ]; then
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
  cp -a "$app" "$pkg/"; cp build/LIES-MICH.txt "$pkg/"
  (cd dist && zip -qry -9 "$OUT/$N-Mac-$name.zip" "$N-Mac-$name")
  rm -rf "$pkg"
done

fi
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
