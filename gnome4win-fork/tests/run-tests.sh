#!/usr/bin/env bash
# Funktionstests des Forks Gnome4Win.
#   tests/run-tests.sh                 → nur Browser-Tests (Playwright/Chromium): Meldeseite und Oberfläche des Turnier-PCs
#   tests/run-tests.sh <deb|binärdatei> → zusätzlich Tests mit dem echten Programm (tauri-driver, xvfb-run; Linux-Build:
#                                          ./build-fork.sh linux legt ../programme/tauri-fork/*-Test_<Version>_amd64.deb an)
# Ausgaben (Protokolle, Bilder) in tests/out/. Ergebnis: je Test OK/FEHLER, Rückgabewert = Anzahl Fehler.
set -u
ARG=""; [ $# -ge 1 ] && ARG="$(realpath "$1")"   # Pfad vor dem Ordnerwechsel auflösen
cd "$(dirname "$0")"; OUT="$PWD/out"; mkdir -p "$OUT"
fehler=0; gesamt=0
pruefen() {   # $1 Name, $2 Log-Datei, $3 Rückgabewert
  local bad
  bad=$(grep -E "FEHLER|TimeoutError|Error" "$2"; grep -E "Seitenfehler|^Fehler:" "$2" | grep -vE "^(Fehler|Seitenfehler[^:]*): keine( · Programm: keine)?$")
  gesamt=$((gesamt+1))
  if [ "$3" -eq 0 ] && [ -z "$bad" ]; then echo "OK      $1"; else echo "FEHLER  $1"; echo "$bad" | head -5 | sed 's/^/        /'; fehler=$((fehler+1)); fi
}
echo "== Browser-Tests"
for t in meldeseite-*.js pc-*.js; do
  log="$OUT/${t%.js}.log"; timeout 400 node "$t" > "$log" 2>&1; pruefen "$t" "$log" $?
done
if [ -n "$ARG" ]; then
  bin="$ARG"
  [ -e "$bin" ] || { echo "Programm nicht gefunden: $1"; exit 1; }
  if [[ "$bin" == *.deb ]]; then rm -rf "$OUT/app"; mkdir -p "$OUT/app"; dpkg-deb -x "$bin" "$OUT/app"; bin="$OUT/app/usr/bin/Wurfscheiben-Turnier-Manager"; fi
  echo "== Tests mit dem Programm ($bin)"
  for t in tauri-*.mjs; do
    pkill -x tauri-driver; pkill -x WebKitWebDriver; sleep 1   # Reste früherer Läufe belegen sonst den Treiber-Port
    log="$OUT/${t%.mjs}.log"; d=$(mktemp -d)
    timeout 700 xvfb-run -a node "$t" "$bin" "$d" "$d" > "$log" 2>&1; pruefen "$t" "$log" $?
  done
fi
echo "== $((gesamt-fehler)) von $gesamt Tests in Ordnung"
exit $fehler
