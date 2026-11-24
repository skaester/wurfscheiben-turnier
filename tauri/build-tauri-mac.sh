#!/usr/bin/env bash
# Baut die Mac-Variante des „Wurfscheiben-Turnier-Manager“ (iOS-Design) mit Tauri – NUR auf einem Mac ausführbar (Apple-SDK nötig).
# Einmalig: Xcode-Befehlszeilentools (xcode-select --install), Rust (https://rustup.rs), Node.js
#           rustup target add aarch64-apple-darwin x86_64-apple-darwin && npm install
# Ergebnis: ../programme/tauri/Wurfscheiben-Turnier-Manager-Tauri-Mac-Universal.zip (.app für Apple-Chip und Intel)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(dirname "$HERE")"; OUT="$ROOT/programme/tauri"; mkdir -p "$OUT"
cd "$HERE"
cp "$ROOT/index_ios.html" web/index.html
printf '{"productName":"Wurfscheiben-Turnier-Manager","mainBinaryName":"Wurfscheiben-Turnier-Manager","identifier":"de.wurfscheiben.turnier.mac.tauri"}' > build/variant.json
npx tauri build --config build/variant.json --target universal-apple-darwin --bundles app,dmg
rm -f build/variant.json
B=src-tauri/target/universal-apple-darwin/release/bundle
codesign --force --deep -s - "$B/macos/Wurfscheiben-Turnier-Manager.app"        # Ad-hoc-Signatur
(cd "$B/macos" && ditto -c -k --keepParent Wurfscheiben-Turnier-Manager.app "$OUT/Wurfscheiben-Turnier-Manager-Tauri-Mac-Universal.zip")
cp "$B"/dmg/*.dmg "$OUT/" 2>/dev/null || true
echo "fertig: $OUT"
