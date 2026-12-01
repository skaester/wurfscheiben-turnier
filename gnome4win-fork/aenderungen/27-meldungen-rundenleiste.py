"""Änderung 27 – Tab Meldungen: Die Rundenleiste zeigt die Meldungen der gewählten Rotte (wie am Tablet).
Vorher war eine Runde grün, sobald irgendeine Rotte sie gemeldet hatte – nach dem Zurücksetzen einer Runde blieb sie deshalb grün.
Aufruf: python3 27-meldungen-rundenleiste.py <html> [...]"""
import sys
for f in sys.argv[1:]:
    s = open(f).read()
    a = "const rRep=i=>sqs.some(s=>meldRep(s,i)), si=sqs.findIndex(s=>s===sq);"
    b = "const rRep=i=>!!(sq && meldRep(sq,i)), si=sqs.findIndex(s=>s===sq);   /* Runde gemeldet – für die gewählte Rotte (wie am Tablet) */"
    if b in s:
        print(f, 'schon umgestellt'); continue
    assert s.count(a) == 1, f
    s = s.replace(a, b)
    open(f, 'w').write(s); print(f, 'ok')
