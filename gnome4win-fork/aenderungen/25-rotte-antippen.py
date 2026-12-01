"""Änderung 25 – Meldeseite: Rottentafel antippen schaltet zur nächsten Rotte (Rotten, die an einem anderen Tablet geschossen werden, werden übersprungen); Vorschlag der nächsten noch nicht geschossenen Runde.
Am Turnier-PC nur der neue Text für die Freigabe an die Meldeseite (REF_STR). Die Funktion selbst steckt in src/schiri.html.
Aufruf: python3 25-rotte-antippen.py <html> [...]   (danach i18n/build.py)"""
import sys
NEU = ['Antippen schaltet zur nächsten Rotte', 'Alle anderen Rotten werden gerade an anderen Tablets geschossen.']
for f in sys.argv[1:]:
    s = open(f).read()
    neu = [x for x in NEU if f"'{x}'" not in s]
    if not neu:
        print(f, 'schon umgestellt'); continue
    a = "const REF_STR = ["
    assert s.count(a) == 1, f
    s = s.replace(a, a + ''.join(f"'{x}'," for x in neu))
    open(f, 'w').write(s); print(f, 'ok')
