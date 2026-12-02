"""Änderung 45 – Trap-Anlage nicht mehr in den Einstellungen (Änderung 31 zurückgenommen), sondern direkt in der Statistik:
Klick auf den Graben im Lageplan schaltet um zwischen „15 Maschinen (3 je Platte)“ und „1 Turbulenzautomat“.
Die Wahl wird weiter mit dem Turnier gespeichert (S.trapBunker). „Trap: Platte wechseln“ (Änderung 36) bleibt in den Einstellungen.
Aufruf: python3 45-trap-anlage-in-statistik.py <html> [...]   (danach i18n/build.py)"""
import re, sys
for f in sys.argv[1:]:
    s = open(f).read()
    if 'data-stbunker' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:100]); s = s.replace(a, b)
    # Einstellungen: Zeile, Auswahl und Übernahme entfernen
    s, n = re.subn(r'      <div class="row" id="sTrapRow"[^\n]*\n', '', s); assert n == 1, f
    rep("  let trapSel=S.trapBunker==='turbo'?'turbo':'15';   /* Trap-Anlage (Änderung 31) */\n  bindSeg(sh.el,'strap',v=>trapSel=v);\n", "")
    rep(" S.trapBunker = trapSel;", "")
    rep("['#sTrapRow','#sTrapRotRow'].forEach(", "['#sTrapRotRow'].forEach(")
    # Statistik: Graben (mit Maschinen) als Schaltfläche
    rep("""<svg viewBox="0 0 660 300" role="img" aria-label="Trap"><rect class="house" x="40" y="30" width="580" height="70" rx="6"/>""",
        """<svg viewBox="0 0 660 300" role="img" aria-label="Trap"><g class="bunker" data-stbunker tabindex="0" role="button" aria-label="${esc(I18N.t('Graben antippen: Anlage umschalten'))}"><title>${esc(I18N.t('Graben antippen: Anlage umschalten'))}</title><rect class="house" x="40" y="30" width="580" height="70" rx="6"/>""")
    rep(""":keys.map(k=>[0,1,2].map(i=>`<rect class="mach" x="${108+(k-1)*111+i*16}" y="46" width="12" height="12" rx="2"/>`).join('')).join('')}${keys.map(k=>tile(k,128+(k-1)*111,200)).join('')}</svg>`;""",
        """:keys.map(k=>[0,1,2].map(i=>`<rect class="mach" x="${108+(k-1)*111+i*16}" y="46" width="12" height="12" rx="2"/>`).join('')).join('')}</g>${keys.map(k=>tile(k,128+(k-1)*111,200)).join('')}</svg>`;""")
    rep("""${esc(I18N.t('Platte antippen für Einzelheiten'))}</p>${svg}""",
        """${esc(I18N.t('Platte antippen für Einzelheiten'))}${skeet?'':' · '+esc(I18N.t('Graben antippen: Anlage umschalten'))}</p>${svg}""")
    rep("""  $$('[data-stdisc]',v).forEach(b=>b.onclick=()=>{ STV.disc=b.dataset.stdisc; go(); });""",
        """  $$('[data-stdisc]',v).forEach(b=>b.onclick=()=>{ STV.disc=b.dataset.stdisc; go(); });
  $$('[data-stbunker]',v).forEach(g=>{ const sw=()=>{ S.trapBunker=S.trapBunker==='turbo'?'15':'turbo'; save(); go(); const n=document.querySelector('[data-stbunker]'); if(n) n.focus({preventScroll:true}); };   /* Änderung 45 */
    g.onclick=sw; g.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); sw(); } }; });""")
    i = s.index('</style>')
    s = s[:i] + """/* Trap-Graben in der Statistik: anklicken schaltet die Anlage um (Änderung 45) */
.sx .bunker{cursor:pointer}.sx .bunker:focus{outline:none}
.sx .bunker:hover .house,.sx .bunker:focus .house{stroke:var(--accent);stroke-width:2;fill:color-mix(in srgb,var(--accent) 12%,var(--fill2))}
""" + s[i:]
    open(f, 'w').write(s); print(f, 'ok')
