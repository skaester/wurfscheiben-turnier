#!/usr/bin/env bash
# Veröffentlicht die Windows-Bauten als GitHub-Release v<Version> (Änderung 48: automatisches Update).
# Vorher: ./build-fork.sh windows plasma  (mit Update-Schlüssel) – legt ../programme/tauri-fork/update/ an:
#   Installer (*_x64-setup.exe) und Versionsdateien latest-gnome4win.json / latest-plasma4win.json.
# Die installierten Programme lesen https://github.com/<Repo>/releases/latest/download/latest-<variante>.json;
# das funktioniert nur, wenn das Repository öffentlich ist.
# Zugang zu GitHub: Umgebungsvariable GITHUB_TOKEN (Recht „Contents: write“) – in einer Claude-Code-Sitzung
# ergänzt die Sitzung den Zugang selbst.
# Text des Releases (optional): Umgebungsvariable UPDATE_NOTES.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(dirname "$HERE")"
OUT="$ROOT/programme/tauri-fork"; UPD="$OUT/update"
VERSION="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["version"])' "$HERE/src-tauri/tauri.conf.json")"
REPO="skaester/wurfscheiben-turnier"; API="https://api.github.com/repos/$REPO"; TAG="v$VERSION"
AUTH=(); [ -n "${GITHUB_TOKEN:-}" ] && AUTH=(-H "Authorization: Bearer $GITHUB_TOKEN")
gh_api() { curl -sS "${AUTH[@]}" -H "Accept: application/vnd.github+json" "$@"; }

DATEIEN=("$UPD"/latest-gnome4win.json "$UPD"/latest-plasma4win.json)
for s in gnome4win plasma4win; do
  v="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["version"])' "$UPD/latest-$s.json")"
  [ "$v" = "$VERSION" ] || { echo "latest-$s.json hat Version $v, erwartet $VERSION – bitte neu bauen"; exit 1; }
  u="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["platforms"]["windows-x86_64"]["url"].rsplit("/",1)[1])' "$UPD/latest-$s.json")"
  [ -f "$UPD/$u" ] || { echo "Installer fehlt: $UPD/$u"; exit 1; }
  DATEIEN+=("$UPD/$u")
done
for z in "$OUT"/*-Tauri-Windows-x64.zip; do [ -f "$z" ] && DATEIEN+=("$z"); done

code="$(curl -sS -o /dev/null -w '%{http_code}' "${AUTH[@]}" "$API/releases/tags/$TAG")"
[ "$code" = 404 ] || { echo "Release $TAG gibt es schon (HTTP $code) – Versionsnummer erhöhen"; exit 1; }
git -C "$ROOT" fetch -q origin main
[ "$(git -C "$ROOT" rev-parse HEAD)" = "$(git -C "$ROOT" rev-parse origin/main)" ] || { echo "Stand ist nicht auf GitHub (main) – erst committen und pushen"; exit 1; }

BODY="${UPDATE_NOTES:-Version $VERSION – Änderungen siehe gnome4win-fork/ÄNDERUNGEN.md}"
json="$(python3 -c 'import json,sys;print(json.dumps({"tag_name":sys.argv[1],"target_commitish":sys.argv[2],"name":"Version "+sys.argv[3],"body":sys.argv[4],"draft":False,"prerelease":False,"make_latest":"true"}))' "$TAG" "$(git -C "$ROOT" rev-parse HEAD)" "$VERSION" "$BODY")"
antwort="$(gh_api -X POST -H "Content-Type: application/json" "$API/releases" -d "$json")"
up="$(printf '%s' "$antwort" | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d.get("upload_url","").split("{")[0])')"
[ -n "$up" ] || { echo "Release konnte nicht angelegt werden: $antwort"; exit 1; }
echo "Release $TAG angelegt"
for f in "${DATEIEN[@]}"; do
  n="$(basename "$f")"
  r="$(gh_api -X POST -H "Content-Type: application/octet-stream" --data-binary @"$f" "$up?name=$(python3 -c 'import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))' "$n")")"
  printf '%s' "$r" | python3 -c 'import json,sys;d=json.load(sys.stdin);print("  hochgeladen:",d["name"],d["size"],"Bytes") if "name" in d else (print("  FEHLER:",d),sys.exit(1))'
done
echo "fertig: https://github.com/$REPO/releases/tag/$TAG"
