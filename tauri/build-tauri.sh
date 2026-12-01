#!/usr/bin/env bash
# Baut die Tauri-Varianten des „Wurfscheiben-Turnier-Manager“ (System-WebView statt Electron) -> ../programme/tauri/
# Programmname überall „Wurfscheiben-Turnier-Manager“; die Variante steht nur im Download-Namen.
#   Plasma4Win / Gnome4Win / iOS4Win         : Windows x64 (Cross-Build mit MinGW): Installer (NSIS) + portable ZIP
#   Plasma4Linux / Gnome4Linux / iOS4Linux   : Linux x64: AppImage + .deb
# Mac lässt sich nur auf einem Mac bauen: siehe build-tauri-mac.sh.
# Standard: Gnome4Win + iOS4Win (Windows). Andere Varianten auf Anfrage, z. B. ./build-tauri.sh Plasma4Win. Alle sechs Varianten: ./build-tauri.sh alle
#   oder einzelne nennen, z. B.: ./build-tauri.sh Gnome4Win iOS4Linux
# Voraussetzungen: Rust (rustup target add x86_64-pc-windows-gnu), mingw-w64, nsis, libwebkit2gtk-4.1-dev, npm install
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(dirname "$HERE")"
OUT="$ROOT/programme/tauri"; mkdir -p "$OUT"
cd "$HERE"
TGT=src-tauri/target
N="Wurfscheiben-Turnier-Manager"

variant() {  # name html design os
  local name=$1 html=$2 design=$3 os=$4
  local ident="de.wurfscheiben.$(echo "$name" | tr 'A-Z' 'a-z').tauri"
  local pkg
  echo "== $name ($design, $os)"
  cp "$ROOT/$html" web/index.html
  # Kennung (= Datenordner) bleibt variantenspezifisch, Programmname ist für alle gleich
  printf '{"productName":"%s","mainBinaryName":"%s","identifier":"%s"}' "$N" "$N" "$ident" > build/variant.json
  local tmp="$HERE/build/pkg"; rm -rf "$tmp"; mkdir -p "$tmp"
  if [ "$os" = windows ]; then
    npx tauri build --config build/variant.json --target x86_64-pc-windows-gnu --bundles nsis > "build/$name.log" 2>&1
    local rel="$TGT/x86_64-pc-windows-gnu/release"
    local d="$tmp/$N-$name-Tauri-Windows-x64"; mkdir -p "$d/$N-$name-portable"
    cp "$rel/bundle/nsis/${N}_1.0.0_x64-setup.exe" "$d/$N-${name}_1.0.0_x64-setup.exe"
    cp "$rel/$N.exe" "$rel/WebView2Loader.dll" "$d/$N-$name-portable/"
    sed "s/@N@/$N/g; s/@NAME@/$name/g; s/@DESIGN@/$design/g; s/@IDENT@/$ident/g" build/LIES-MICH-Windows.txt > "$d/LIES-MICH.txt"
    rm -f "$OUT/$N-$name-Tauri-Windows-x64.zip"; (cd "$tmp" && zip -qr -9 "$OUT/$N-$name-Tauri-Windows-x64.zip" "$N-$name-Tauri-Windows-x64")
  else
    npx tauri build --config build/variant.json --bundles deb,appimage > "build/$name.log" 2>&1
    local b="$TGT/release/bundle"
    local d="$tmp/$N-$name-Tauri-Linux-x64"; mkdir -p "$d"
    cp "$b/deb/${N}_1.0.0_amd64.deb" "$d/$N-${name}_1.0.0_amd64.deb"
    cp "$b/appimage/${N}_1.0.0_amd64.AppImage" "$d/$N-${name}_1.0.0_amd64.AppImage"
    pkg="$(dpkg-deb -f "$d/$N-${name}_1.0.0_amd64.deb" Package)"
    sed "s/@N@/$N/g; s/@NAME@/$name/g; s/@DESIGN@/$design/g; s/@IDENT@/$ident/g; s/@PKG@/$pkg/g" build/LIES-MICH-Linux.txt > "$d/LIES-MICH.txt"
    rm -f "$OUT/$N-$name-Tauri-Linux-x64.zip"; (cd "$tmp" && zip -qr -9 "$OUT/$N-$name-Tauri-Linux-x64.zip" "$N-$name-Tauri-Linux-x64")
  fi
  rm -rf "$tmp"
}

ALLE=(Plasma4Win Gnome4Win iOS4Win Plasma4Linux Gnome4Linux iOS4Linux)
declare -A DEF=(
  [Plasma4Win]='index_plasma.html KDE-Plasma windows'   [Plasma4Linux]='index_plasma.html KDE-Plasma linux'
  [Gnome4Win]='index_gnome.html GNOME windows'          [Gnome4Linux]='index_gnome.html GNOME linux'
  [iOS4Win]='index_ios.html iOS windows'                [iOS4Linux]='index_ios.html iOS linux'
)
if [ $# -eq 0 ]; then WAHL=(Gnome4Win iOS4Win)
elif [ "$1" = alle ]; then WAHL=("${ALLE[@]}")
else WAHL=("$@"); fi
for v in "${WAHL[@]}"; do
  [ -n "${DEF[$v]:-}" ] || { echo "Unbekannte Variante: $v (möglich: ${ALLE[*]})"; exit 1; }
  # shellcheck disable=SC2086
  variant "$v" ${DEF[$v]}
done
rm -f build/variant.json

cd "$OUT"
for f in *.zip; do unzip -tq "$f" > /dev/null && echo "OK  $f"; done
sha256sum *.zip > SHA256SUMS.txt
rm -f "$HERE"/build/*.log
echo "fertig: $OUT"
