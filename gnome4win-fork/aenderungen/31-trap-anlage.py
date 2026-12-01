"""Änderung 31 – Einstellungen → Turnier: Schalter „Trap-Anlage“ (15 Maschinen · Turbulenzautomat), gespeichert im Turnier (S.trapBunker).
Tab „Statistik“, Lageplan Trap: „Graben · 15 Maschinen (3 je Platte)“ bzw. „Graben · 1 Turbulenzautomat“ mit nur einem Automaten in der Mitte.
Die Zeile ist bei Disziplin „Skeet“ ausgeblendet.
Aufruf: python3 31-trap-anlage.py <html> [...]   (danach i18n/build.py)"""
import sys
for f in sys.argv[1:]:
    s = open(f).read()
    if 'S.trapBunker' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    # Zeile in den Einstellungen (unter „Disziplin“)
    a = """      <div class="row"><span class="grow">Disziplin</span>${segHTML('sdisc',[['Trap','Trap'],['Skeet','Skeet'],['Mixed','Mixed']],S.discipline)}</div>\n"""
    rep(a, a + """      <div class="row" id="sTrapRow" style="${S.discipline==='Skeet'?'display:none':''}"><span class="grow">Trap-Anlage<div class="muted" style="font-size:13px">Darstellung im Tab „Statistik“</div></span>${segHTML('strap',[['15','15 Maschinen'],['turbo','Turbulenzautomat']],S.trapBunker==='turbo'?'turbo':'15')}</div>\n""")
    # Auswahl merken, bei „Skeet“ ausblenden, mit „Fertig“ übernehmen
    rep("  let ptsSel=String(ptsT());", """  let ptsSel=String(ptsT());
  let trapSel=S.trapBunker==='turbo'?'turbo':'15';   /* Trap-Anlage (Änderung 31) */
  bindSeg(sh.el,'strap',v=>trapSel=v);
  $$('[data-seg="sdisc"] button',sh.el).forEach(b=>b.addEventListener('click',()=>{ const r=$('#sTrapRow',sh.el); if(r) r.style.display=b.dataset.v==='Skeet'?'none':''; }));""")
    rep("    S.targets=tg; S.djvPts = ptsSel==='1' ? 1 : 5;", "    S.targets=tg; S.djvPts = ptsSel==='1' ? 1 : 5; S.trapBunker = trapSel;")
    # Lageplan Trap im Tab „Statistik“
    rep("""<text class="hlab" x="330" y="88" text-anchor="middle">${esc(I18N.t('Graben · 15 Maschinen (3 je Platte)'))}</text>
      ${keys.map(k=>[0,1,2].map(i=>`<rect class="mach" x="${108+(k-1)*111+i*16}" y="46" width="12" height="12" rx="2"/>`).join('')).join('')}""",
        """<text class="hlab" x="330" y="88" text-anchor="middle">${esc(I18N.t(S.trapBunker==='turbo'?'Graben · 1 Turbulenzautomat':'Graben · 15 Maschinen (3 je Platte)'))}</text>
      ${S.trapBunker==='turbo'?`<rect class="mach" x="321" y="45" width="18" height="18" rx="3"/>`   /* ein Automat in der Mitte */
        :keys.map(k=>[0,1,2].map(i=>`<rect class="mach" x="${108+(k-1)*111+i*16}" y="46" width="12" height="12" rx="2"/>`).join('')).join('')}""")
    open(f, 'w').write(s); print(f, 'ok')
