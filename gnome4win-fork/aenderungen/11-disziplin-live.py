"""Änderung 11 – Meldeseite übernimmt Änderungen vom Turnier-PC laufend (alle 5 s, nur neu zeichnen bei Änderung),
auch während eine Runde gewählt ist; Mixed: Disziplin der Runde am PC umgestellt → Hinweis (begonnene Runde: Eingaben bleiben).
Oberfläche: nur die neuen Texte in REF_STR. Client: src/schiri.html (`load(quiet)`). Setzt 05 voraus.
Aufruf: python3 11-disziplin-live.py <html> [...]"""
import sys
NEW = ['Disziplin geändert', 'Disziplin am Turnier-PC geändert',
       'Am Turnier-PC wurde die Disziplin dieser Runde geändert. Die Eingaben bleiben erhalten – bitte prüfen, ob sie zur neuen Wurffolge passen.']
for f in sys.argv[1:]:
    s = open(f).read()
    if repr(NEW[0]) + ',' in s:
        print(f, 'schon umgestellt'); continue
    a = "const REF_STR = ["; assert s.count(a) == 1
    s = s.replace(a, a + ','.join(repr(x) for x in NEW) + ','); open(f, 'w').write(s); print(f, 'ok')
