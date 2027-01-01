"""Änderung 53 – Tab „Meldungen“ bei jagdlicher Wertung.
1. Kein falsches „am Turnier-PC korrigiert“ mehr, wenn für den 2. Schuss am PC nichts eingetragen ist (–) und die Meldung
   0 Treffer mit dem 2. Schuss enthält – z. B. bei Runden, die noch mit sportlicher Wertung gemeldet wurden.
2. Die Summe je Schütze und der Hinweis „korrigiert“ folgen der Eingabeart: „14 / davon 3“ bei „gesamt / davon 2. Schuss“.
Aufruf: python3 53-meldungen-jagdlich.py web/index.html"""
import sys
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if 'Änderung 53' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:90]); s = s.replace(a, b)
    rep("if(!ME && (a!==c('1') || (J && b!==c('2')))) corr=`<div class=\"corr\">${esc(I18N.t('am Turnier-PC korrigiert'))}: ${J?`${a??'–'} / ${b??'–'}`:a??'–'} (${esc(I18N.t('gemeldet'))} ${J?`${c('1')} / ${c('2')}`:c('1')})</div>`;",
        "if(!ME && (a!==c('1') || (J && (b??0)!==c('2')))) corr=`<div class=\"corr\">${esc(I18N.t('am Turnier-PC korrigiert'))}: ${J?mPair(a,b):a??'–'} (${esc(I18N.t('gemeldet'))} ${J?mPair(c('1'),c('2')):c('1')})</div>`;   /* Änderung 53 */")
    rep("const tot = J ? `<b>${a??'–'}</b><small>/ ${b??'–'}</small>` : `<b>${a??'–'}</b><small>/ ${M}</small>`;",
        "const tot = J ? (jSum() ? `<b>${a==null&&b==null?'–':(a||0)+(b||0)}</b><small>/ ${esc(I18N.t('davon'))} ${b??0}</small>` : `<b>${a??'–'}</b><small>/ ${b??'–'}</small>`) : `<b>${a??'–'}</b><small>/ ${M}</small>`;")
    rep("const jPairLbl = () =>",
        "/* Änderung 53: Paar für den Tab „Meldungen“ aus T1/T2 – je nach Eingabeart „T1 / T2“ oder „gesamt / davon T2“ */\n"
        "const mPair = (a,b) => a==null && b==null ? '–' : jSum() ? `${(a||0)+(b||0)} / ${I18N.t('davon')} ${b||0}` : `${a??'–'} / ${b??'–'}`;\n"
        "const jPairLbl = () =>")
    open(f, 'w', encoding='utf-8').write(s)
    print(f, 'umgestellt')
