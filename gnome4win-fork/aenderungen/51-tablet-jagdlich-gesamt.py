"""Änderung 51 – Tablets übernehmen die jagdliche Eingabeart (zu Änderung 47).
Der Turnier-PC gibt im Zustand für die Tablets `jsum` mit (jagdlich und Einstellung „gesamt / davon 2. Schuss“).
Die Meldeseite zeigt dann als Summe je Schütze „15 / davon 4“ statt „11 / 4“ (Treffer 1. / 2. Schuss).
Die Eingabe je Taube (grün = 1. Schuss, orange = 2. Schuss, rot = Fehler) und die Meldung an den PC bleiben gleich.
Demo-Leiste der Meldeseite: Wertung „jagdlich (gesamt)“.
Aufruf: python3 51-tablet-jagdlich-gesamt.py web/index.html src-tauri/src/schiri.html   (danach i18n/build.py für index.html)"""
import sys
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if 'jsum' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:100]); s = s.replace(a, b)
    if 'function netSnapshot(' in s:   # Turnier-PC
        rep("jagd:isJagd(), targets:maxT(),", "jagd:isJagd(), jsum:isJagd() && jSum(), targets:maxT(),")
        rep("const REF_STR = [", "const REF_STR = ['davon','Treffer gesamt / davon 2. Schuss',")
    else:                              # Meldeseite
        rep("row.querySelector('.tot').innerHTML = ST.jagd ? `<b>${c('1')}</b><small>/ ${c('2')}</small>` : `<b>${c('1')}</b><small>/ ${f.length}</small>`;",
            "const tot = row.querySelector('.tot');   /* Änderung 51: jagdlich wahlweise „gesamt / davon 2. Schuss“ wie am Turnier-PC */\n"
            "  tot.innerHTML = ST.jagd ? (ST.jsum ? `<b>${c('1') + c('2')}</b><small>/ ${esc(t('davon'))} ${c('2')}</small>` : `<b>${c('1')}</b><small>/ ${c('2')}</small>`) : `<b>${c('1')}</b><small>/ ${f.length}</small>`;\n"
            "  tot.title = ST.jagd && ST.jsum ? t('Treffer gesamt / davon 2. Schuss') : '';")
        rep("mode: q.get('mode') === 'jagd' || q.has('jagd') ? 'jagd' : 'sport'",
            "mode: q.get('mode') === 'jagds' ? 'jagds' : q.get('mode') === 'jagd' || q.has('jagd') ? 'jagd' : 'sport'")
        rep("jagd: cfg.mode === 'jagd', targets: cfg.mode === 'jagd' ? 15 : 25,",
            "jagd: cfg.mode !== 'sport', jsum: cfg.mode === 'jagds', targets: cfg.mode !== 'sport' ? 15 : 25,")
        rep("${D.jagd ? '/' + x.t2 : ''}", "${D.jagd ? (D.jsum ? ` (${x.t1 + x.t2}, davon ${x.t2})` : '/' + x.t2) : ''}")
        rep("${seg('mode', [['sport', 'sportlich'], ['jagd', 'jagdlich']])}",
            "${seg('mode', [['sport', 'sportlich'], ['jagd', 'jagdlich'], ['jagds', 'jagdlich (gesamt)']])}")
    open(f, 'w', encoding='utf-8').write(s)
    print(f, 'umgestellt')
