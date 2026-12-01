"""Änderung 43 – Plasma-Variante des Forks („Plasma4Win-Fork“, Tauri): die Oberfläche wird beim Bauen aus web/index.html (GNOME)
erzeugt. Dazu werden die Unterschiede GNOME → Plasma des Ursprungsprojekts (index_gnome.html → index_plasma.html, als Patch in
plasma/gnome-zu-plasma.patch) angewendet, die Knöpfe im Abschnitt „Daten“ angepasst und das Aussehen der Meldeseite auf
„plasma“ gestellt (Änderung 42). Alle Funktionen des Forks bleiben so in beiden Varianten gleich.
Patch neu erzeugen (nur wenn sich index_gnome.html / index_plasma.html im Ursprungsprojekt ändern):
  python3 43-plasma-variante.py --patch
Aufruf (build-fork.sh macht das selbst):  python3 43-plasma-variante.py <web/index.html> <ziel/index.html>"""
import os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); FORK = os.path.dirname(HERE); ROOT = os.path.dirname(FORK)
PATCH = os.path.join(FORK, 'plasma', 'gnome-zu-plasma.patch')

if sys.argv[1:] == ['--patch']:
    d = subprocess.run(['diff', '-u', os.path.join(ROOT, 'index_gnome.html'), os.path.join(ROOT, 'index_plasma.html')], capture_output=True, text=True).stdout
    # Abschnitte, die im Fork anders aussehen, übernimmt dieses Skript selbst (Knöpfe im Abschnitt „Daten“)
    kopf, *hunks = re.split(r'(?m)^(?=@@ )', d)
    hunks = [h for h in hunks if 'id="sCsv"' not in h]
    os.makedirs(os.path.dirname(PATCH), exist_ok=True)
    open(PATCH, 'w').write(kopf + ''.join(hunks)); print(PATCH, len(hunks), 'Abschnitte'); sys.exit()

src, dst = sys.argv[1], sys.argv[2]
os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
r = subprocess.run(['patch', '-F3', '-o', dst, src, PATCH], capture_output=True, text=True)
if r.returncode != 0:
    sys.exit('Plasma-Patch passt nicht:\n' + r.stdout + r.stderr)
s = open(dst).read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:100]); s = s.replace(a, b)
rep('<button type="button" class="btn small destr-fill" id="sReset">', '<button type="button" class="btn danger small destr-fill" id="sReset">')
rep("const UI_STYLE = 'gnome';", "const UI_STYLE = 'plasma';")
# Schiebeschalter: die Plasma-Oberfläche des Ursprungsprojekts kennt ihn nicht (Altersklassen dort als Häkchen), der Fork nutzt ihn
# für „Meldungen über das Netzwerk annehmen“ und „Bearbeiten“ (Tab Meldungen) – im Breeze-Stil ergänzt
if 'const switchHTML' not in s:
    rep("const segHTML = ", "const switchHTML = (attr, on) => `<label class=\"switch\"><input type=\"checkbox\" ${attr} ${on?'checked':''}><span></span></label>`;\nconst segHTML = ")
    i = s.index('</style>')
    s = s[:i] + '''/* Schiebeschalter im Breeze-Stil (Plasma-Variante des Forks) */
.switch{position:relative;flex:none;width:36px;height:20px;display:inline-block}
.switch input{opacity:0;width:0;height:0;position:absolute}
.switch span{position:absolute;inset:0;border-radius:10px;background:var(--fill2);border:1px solid var(--frame);transition:.2s;cursor:pointer}
.switch span::after{content:"";position:absolute;width:14px;height:14px;left:2px;top:2px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.3);transition:.2s}
.switch input:checked+span{background:var(--accent);border-color:var(--accent-ink,var(--accent))}
.switch input:checked+span::after{transform:translateX(16px)}
.switch input:focus-visible+span{outline:2px solid var(--accent);outline-offset:1px}
.switch input:disabled+span{opacity:.45;cursor:not-allowed}
''' + s[i:]
open(dst, 'w').write(s); print(dst, 'ok (Plasma)')
