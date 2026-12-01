"""Änderung 19 – Zwischenstand der Tablets doppelt sichern (gegen hartes Beenden des Browsers).
Chrome schreibt den normalen Speicher (localStorage) nur verzögert auf die Platte – nach „Task beenden“ fehlten im Test die letzten Eingaben.
Tablet: jede Änderung zusätzlich in IndexedDB und (~0,3 s später) an den Turnier-PC; beim Start wird ein neuerer Stand aus IndexedDB
bzw. vom Turnier-PC übernommen („Eingaben wiederhergestellt …“). Melden/Verwerfen löscht beide.
Tauri: src/netz.rs – /api/hello nimmt `draft` an (Objekt speichern, null löschen), Antwort `mine` = letzter Stand dieses Tablets (12 h),
`orphans` = Zwischenstände nicht mehr verbundener Tablets (Angebot „hier übernehmen?“, `claim` gibt sie frei).
Oberfläche: nur die Texte in REF_STR. Client: src/schiri.html. Setzt 13 voraus.
Aufruf: python3 19-zwischenstand-doppelt.py <html> [...]"""
import sys
NEW = ['Eingaben wiederhergestellt', 'vom Turnier-PC', 'aus dem Gerätespeicher', 'Nicht gemeldete Eingaben gefunden', 'Tauben', 'zuletzt vor',
       'Diese Eingaben stammen von einem Tablet, das nicht mehr verbunden ist. Hier übernehmen?', 'Übernehmen']
for f in sys.argv[1:]:
    s = open(f).read()
    fehlt = [x for x in NEW if repr(x) + ',' not in s.split('const REF_STR = [', 1)[1].split('];', 1)[0] + ',']
    if not fehlt:
        print(f, 'schon umgestellt'); continue
    a = "const REF_STR = ["; assert s.count(a) == 1
    s = s.replace(a, a + ','.join(repr(x) for x in fehlt) + ','); open(f, 'w').write(s); print(f, 'ok', len(fehlt))
