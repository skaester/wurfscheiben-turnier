"""Änderung 07 – eigener Begriff für den Stand A, B, C … (englisch „Range“), getrennt von „Stand 1–5“ (Trap, englisch „Station“).
Wörterbuch-Schlüssel „Stand (Anlage)“; auf Deutsch bleibt es „Stand“. Freigabe liefert ihn der Meldeseite als tr['Stand (Anlage)'].
Client (src/schiri.html): t('Stand') → tS() für den Stand A, B, C. Setzt 05 voraus.
Aufruf: python3 07-stand-range.py <html> [...]"""
import sys

for f in sys.argv[1:]:
    s = open(f).read()
    if 'standWord' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    rep("""const standLetter = i => String.fromCharCode(65+i);""",
        """const standLetter = i => String.fromCharCode(65+i);
const standWord = () => I18N.lang==='de' ? 'Stand' : I18N.t('Stand (Anlage)');   // Stand A, B, C (nicht „Stand 1–5“ beim Trap)""")
    rep("""I18N.t('Stand')+' A')+""", """standWord()+' A')+""")
    rep("""(stand?` · ${I18N.t('Stand')} ${stand}`:'')""", """(stand?` · ${standWord()} ${stand}`:'')""")
    rep("""(info.stand?` · ${I18N.t('Stand')} ${info.stand}`:'')""", """(info.stand?` · ${standWord()} ${info.stand}`:'')""")
    rep("""    tr: Object.fromEntries(REF_STR.map(s=>[s, I18N.t(s)])),""",
        """    tr: { ...Object.fromEntries(REF_STR.map(s=>[s, I18N.t(s)])), 'Stand (Anlage)': standWord() },""")
    open(f, 'w').write(s); print(f, 'ok')

CLIENT = [  # src/schiri.html
  ("const standL = i => String.fromCharCode(65 + i);",
   "const standL = i => String.fromCharCode(65 + i);\nconst tS = () => { const v = t('Stand (Anlage)'); return v === 'Stand (Anlage)' ? 'Stand' : v; };   // Stand A, B, C (englisch „Range“)"),
  ("""<span class="lbl">${esc(t('Stand'))}<span class="lkn">""", """<span class="lbl">${esc(tS())}<span class="lkn">"""),
  ("""title="${esc(t('Stand') + ' ' + L)}">""", """title="${esc(tS() + ' ' + L)}">"""),
  ("""h += `<h2>${esc(t('Stand'))} ${STAND} ·""", """h += `<h2>${esc(tS())} ${STAND} ·"""),
]
