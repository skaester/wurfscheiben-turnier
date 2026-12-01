"""Änderung 36 – Einstellungen → Turnier: „Trap: Platte wechseln“ – nach jeder Taube (Standard: Schütze auf Platz j der Rotte beginnt
auf Platte j und rückt nach jeder Taube eine Platte weiter) oder nach allen Tauben einer Platte (je Platte ein Block, z. B. 5 Tauben).
Der Tab „Statistik“ ordnet die Trap-Tauben danach den Platten und Durchgängen zu. Gespeichert im Turnier (S.trapRotation).
Aufruf: python3 36-trap-wechsel.py <html> [...]   (danach i18n/build.py)"""
import sys
for f in sys.argv[1:]:
    s = open(f).read()
    if 'S.trapRotation' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:100]); s = s.replace(a, b)
    rep("""${segHTML('strap',[['15','15 Maschinen'],['turbo','Turbulenzautomat']],S.trapBunker==='turbo'?'turbo':'15')}</div>\n""",
        """${segHTML('strap',[['15','15 Maschinen'],['turbo','Turbulenzautomat']],S.trapBunker==='turbo'?'turbo':'15')}</div>
      <div class="row" id="sTrapRotRow" style="${S.discipline==='Skeet'?'display:none':''}"><span class="grow">Trap: Platte wechseln<div class="muted" style="font-size:13px">Schütze auf Platz 1 der Rotte beginnt auf Platte 1 · für den Tab „Statistik“</div></span>${segHTML('strot',[['taube','nach jeder Taube'],['block','nach allen Tauben einer Platte']],S.trapRotation==='block'?'block':'taube')}</div>\n""")
    rep("  bindSeg(sh.el,'strap',v=>trapSel=v);",
        "  bindSeg(sh.el,'strap',v=>trapSel=v);\n  let rotSel=S.trapRotation==='block'?'block':'taube'; bindSeg(sh.el,'strot',v=>rotSel=v);   /* Änderung 36 */")
    rep("const r=$('#sTrapRow',sh.el); if(r) r.style.display=b.dataset.v==='Skeet'?'none':'';",
        "['#sTrapRow','#sTrapRotRow'].forEach(id=>{ const r=$(id,sh.el); if(r) r.style.display=b.dataset.v==='Skeet'?'none':''; });")
    rep("S.trapBunker = trapSel;", "S.trapBunker = trapSel; S.trapRotation = rotSel;")
    # Statistik: Platte und Durchgang je nach Einstellung
    rep("""else { const j=e.sq.members.indexOf(id); if(j<0) continue; [...d].forEach((x,i)=>add(get((j+i)%5+1),'p'+(Math.floor(i/5)+1),id,x==='0')); } }""",
        """else { const j=e.sq.members.indexOf(id); if(j<0) continue; const per=Math.max(1,Math.ceil(d.length/5)), blk=S.trapRotation==='block';
      [...d].forEach((x,i)=>add(get((j+(blk?Math.floor(i/per):i))%5+1),'p'+(blk?i%per+1:Math.floor(i/5)+1),id,x==='0')); } }""")
    rep("""${skeet?'':`<p class="cs" style="margin-top:12px">${esc(I18N.t('Platte aus der Reihenfolge: Schütze auf Platz 1 der Rotte beginnt auf Platte 1 und rückt nach jeder Taube eine Platte weiter.'))}</p>`}""",
        """${skeet?'':`<p class="cs" style="margin-top:12px">${esc(I18N.t(S.trapRotation==='block'?'Platte aus der Reihenfolge: Schütze auf Platz 1 der Rotte beginnt auf Platte 1 und wechselt nach allen Tauben einer Platte zur nächsten.':'Platte aus der Reihenfolge: Schütze auf Platz 1 der Rotte beginnt auf Platte 1 und rückt nach jeder Taube eine Platte weiter.'))}</p>`}""")
    open(f, 'w').write(s); print(f, 'ok')
