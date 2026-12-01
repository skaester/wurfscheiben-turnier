"""Änderung 08 – Meldeseite: Pfeile neben Stand und Rotte (wie bei den Runden). Oberfläche: nur die Tooltip-Texte in REF_STR.
Client: src/schiri.html (Pfeile `data-gost` / `data-gosq`, gesperrt wie die übrige Auswahl). Setzt 05 voraus.
Aufruf: python3 08-pfeile-stand-rotte.py <html> [...]"""
import sys
NEW = ['Vorheriger Stand', 'Nächster Stand', 'Vorherige Rotte', 'Nächste Rotte']
for f in sys.argv[1:]:
    s = open(f).read()
    if "'Vorheriger Stand'" in s:
        print(f, 'schon umgestellt'); continue
    a = "const REF_STR = ["; assert s.count(a) == 1
    s = s.replace(a, a + ','.join(repr(x) for x in NEW) + ','); open(f, 'w').write(s); print(f, 'ok')
