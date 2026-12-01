"""Änderung 21 – gemeldete Runde im Tab „Meldungen“ bearbeiten.
 · Schalter „Bearbeiten“ (nur bei Meldungen mit Einzeltauben) → PIN der Schiedsrichter abfragen.
 · Danach Felder anklicken: sportlich Treffer ↔ Fehler; jagdlich Treffer 1 → Treffer 2 → Fehler (Doubletten im jagdlichen Skeet ohne Treffer 2).
   Geänderte Felder sind markiert, Summen laufen mit. Runde/Rotte/Tab sind während des Bearbeitens gesperrt.
 · Schalter aus → „Änderungen übernehmen?“ (sonst „verwerfen?“). Übernehmen: Ergebnisse (T1/T2) und Einzeltauben werden gesetzt,
   die Änderung wird bei der Meldung vermerkt (`edits`) und im SELBEN Protokoll als neue Tabelle „RUNDE AM TURNIER-PC GEÄNDERT“ angehängt.
Tauri: src/netz.rs (srv_protocol_append), src/main.rs. Setzt 15 und 16 voraus.
Aufruf: python3 21-meldung-bearbeiten.py <html> [...]"""
import sys

CSS = """
.medit{display:flex;align-items:center;gap:12px;margin:0 0 10px;padding:8px 14px;border-radius:var(--radius,12px);background:var(--card);box-shadow:var(--shadow)}
.medit .grow{flex:1}.medit small{display:block;color:var(--label2);font-size:13px}
.medit.on{background:color-mix(in srgb,var(--orange) 16%,var(--card))}
.mf.ed{cursor:pointer}.mf.ed:hover{filter:brightness(1.1);box-shadow:0 0 0 2px var(--accent)}
.mf.chg{outline:3px solid var(--accent);outline-offset:1px}
"""

JS = r"""
/* ----- Änderung 21: gemeldete Runde im Tab Meldungen bearbeiten (PIN der Schiedsrichter) ----- */
let MELD_EDIT = null;   // {sq, r, d:{pid:'1101…'}, orig:{…}}
const meldEditing = (sq, r) => MELD_EDIT && MELD_EDIT.sq===sq.id && MELD_EDIT.r===r ? MELD_EDIT : null;
async function meldEditToggle(sq, r, e, on){
  if(on){
    if(!NET.pin){ toast(I18N.t('Zum Bearbeiten wird die PIN der Schiedsrichter gebraucht – bitte die Schiedsrichter-Meldungen einschalten.'), true); return renderMeld(); }
    const pin=await pwDialog(I18N.t('Bitte die PIN der Schiedsrichter eingeben, um diese Runde zu bearbeiten.'), false);
    if(pin===null) return renderMeld();
    if(String(pin).trim()!==NET.pin){ toast(I18N.t('Falsche PIN'), true); return renderMeld(); }
    MELD_EDIT={sq:sq.id, r, d:{...e.detail}, orig:{...e.detail}}; return renderMeld();
  }
  const ch=Object.keys(MELD_EDIT.d).filter(pid=>MELD_EDIT.d[pid]!==MELD_EDIT.orig[pid]);
  if(!ch.length){ MELD_EDIT=null; return renderMeld(); }
  if(await ask(`${ch.length} ${I18N.t(ch.length===1?'Schütze geändert':'Schützen geändert')}.\n\n${I18N.t('Änderungen übernehmen? Die Ergebnisse werden gesetzt und im Protokoll dieser Meldung als neue Tabelle angehängt.')}`, I18N.t('Übernehmen'), false)) return meldEditCommit(sq, r, e, ch);
  if(await ask(I18N.t('Änderungen verwerfen?'), I18N.t('Verwerfen'))){ MELD_EDIT=null; }
  renderMeld();
}
async function meldEditCommit(sq, r, e, ch){
  const J=isJagd(), at=Date.now(), changes=[];
  if(!S.scores2) S.scores2={};
  ch.forEach(pid=>{ const p=pById(pid), d=MELD_EDIT.d[pid], c=k=>d.split('').filter(x=>x===k).length;
    const a0=t1(pid,r), b0=J?t2(pid,r):null, a=c('1'), b=J?c('2'):null;
    (S.scores[pid]||(S.scores[pid]=[]))[r]=a; if(J) (S.scores2[pid]||(S.scores2[pid]=[]))[r]=b;
    const dt=[...d].map((x,i)=>x!==MELD_EDIT.orig[pid][i]?i+1:0).filter(Boolean);
    changes.push(`${String(p.startNo).padStart(3)}  ${fullName(p)}: ${J?`${a0??'–'}/${b0??'–'} → ${a}/${b}`:`${a0??'–'} → ${a}`}  (${I18N.t('Tauben')} ${dt.join(', ')})`);
    e.detail[pid]=d; });
  (e.edits||(e.edits=[])).push({at, by:I18N.t('Turnier-PC'), pids:ch});
  MELD_EDIT=null; save(); renderMeld();
  if(!hasTauri()) return;
  const text=netProtocol(sq, r, {...e, _edit:{at, changes}}, 'edit');
  try{
    if(e.file) e.file=await tauri('srv_protocol_append', {path:e.file, text});
    else { const p=await netProtocolSave(sq, r, {...e, _edit:{at, changes}}, 'edit'); if(p) e.file=p; }
    save(); toast(I18N.t('Änderungen übernommen – Protokoll ergänzt'));
  }catch(err){ toast(`${I18N.t('Protokoll konnte nicht gespeichert werden')}: ${err}`, true); }
}
/* während des Bearbeitens im Tab Meldungen bleiben */
{ const _r=render; render=function(){ if(MELD_EDIT && S.tab!=='meldungen'){ S.tab='meldungen'; toast(I18N.t('Erst das Bearbeiten beenden (Schalter „Bearbeiten“)'), true); } _r(); }; }
"""

for f in sys.argv[1:]:
    s = open(f).read()
    if 'meldEditToggle' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    rep("/* Änderung 16: Tab Meldungen */", "/* Änderung 16: Tab Meldungen */" + CSS)
    # Protokoll: Variante „am Turnier-PC geändert“
    rep("L.push(line('='), ' '+(kind==='reset'?T('RUNDE ZURÜCKGESETZT'):T('SCHIEDSRICHTER-MELDUNG')), line('='));",
        "L.push(line('='), ' '+(kind==='reset'?T('RUNDE ZURÜCKGESETZT'):kind==='edit'?T('RUNDE AM TURNIER-PC GEÄNDERT'):T('SCHIEDSRICHTER-MELDUNG')), line('='));")
    rep("  if(kind==='reset'){ kv('Zurückgesetzt am', dt(e.resetAt||Date.now())); kv('Zurückgesetzt von', e.resetBy||'–'); }",
        "  if(kind==='reset'){ kv('Zurückgesetzt am', dt(e.resetAt||Date.now())); kv('Zurückgesetzt von', e.resetBy||'–'); }\n  if(kind==='edit' && e._edit){ kv('Geändert am', dt(e._edit.at)); kv('Geändert von', T('Turnier-PC')); }")
    rep("...(disc==='Skeet'?[`          ${T('H = Hochhaus · N = Niederhaus')} · ${T('zusammengeschrieben = Doublette')}`]:[]), line('-'), '');",
        "...(disc==='Skeet'?[`          ${T('H = Hochhaus · N = Niederhaus')} · ${T('zusammengeschrieben = Doublette')}`]:[]), line('-'), '');\n  if(kind==='edit' && e._edit){ L.push(' '+T('Änderungen')+':', ...e._edit.changes.map(c=>'  '+c), '', line('-'), ''); }")
    # Darstellung im Tab Meldungen
    rep("  const sym={'1':'hit','2':'hit2','0':'miss'}, skip=new Set((e&&e.skipped)||[]);",
        """  const ME=meldEditing(sq, r), dblOK=J && maxT()===15 && disc==='Skeet';
  if(e && e.detail && Object.keys(e.detail).length){
    const ndiff=ME?Object.keys(ME.d).filter(pid=>ME.d[pid]!==ME.orig[pid]).length:0;
    h+=`<div class="medit ${ME?'on':''}"><span class="grow"><b>${esc(I18N.t('Bearbeiten'))}</b><small>${esc(ME?I18N.t('Felder anklicken zum Ändern – Schalter aus: übernehmen oder verwerfen')+(ndiff?` · ${ndiff} ${I18N.t(ndiff===1?'Schütze geändert':'Schützen geändert')}`:''):I18N.t('Ergebnisse dieser Meldung ändern – mit der PIN der Schiedsrichter'))}${!ME&&e.edits&&e.edits.length?` · ${esc(I18N.t('zuletzt geändert'))} ${esc(dt(e.edits[e.edits.length-1].at))}`:''}</small></span>${switchHTML('id="mEdit"', !!ME)}</div>`;
  }
  const sym={'1':'hit','2':'hit2','0':'miss'}, skip=new Set((e&&e.skipped)||[]);""")
    rep("    const a=t1(pid,r), b=J?t2(pid,r):null, d=e&&e.detail?e.detail[pid]:null;",
        "    const d=ME?ME.d[pid]:(e&&e.detail?e.detail[pid]:null), cnt=k=>d.split('').filter(x=>x===k).length;\n    const a=ME&&typeof d==='string'?cnt('1'):t1(pid,r), b=J?(ME&&typeof d==='string'?cnt('2'):t2(pid,r)):null;")
    rep("      if(a!==c('1') || (J && b!==c('2'))) corr=", "      if(!ME && (a!==c('1') || (J && b!==c('2')))) corr=")
    rep("""return `<span class="mf ${sym[v]||''}">${v==='2'?'2':(ch==='#'||ch==='·'?i+1:ch)}</span>`;""",
        """return `<span class="mf ${sym[v]||''}${ME?' ed':''}${ME&&ME.orig[pid]&&ME.orig[pid][i]!==v?' chg':''}" data-p="${pid}" data-i="${i}" data-dbl="${u.length>1&&dblOK?1:''}">${v==='2'?'2':(ch==='#'||ch==='·'?i+1:ch)}</span>`;""")
    rep("  const go=(sqId, rr)=>{ S.meld={sq:sqId, r:rr}; save(); renderMeld(); };",
        """  const go=(sqId, rr)=>{ if(MELD_EDIT){ toast(I18N.t('Erst das Bearbeiten beenden (Schalter „Bearbeiten“)'), true); return; } S.meld={sq:sqId, r:rr}; save(); renderMeld(); };
  { const sw=$('#mEdit',v); if(sw) sw.onchange=()=>meldEditToggle(sq, r, e, sw.checked); }
  if(ME) $$('.mf.ed',v).forEach(f=>f.onclick=()=>{ const pid=f.dataset.p, i=+f.dataset.i, d=ME.d[pid];
    const cyc = J && !f.dataset.dbl ? ['1','2','0'] : ['1','0'];   // jagdlich: Doubletten ohne Treffer 2
    const nv = cyc[(cyc.indexOf(d[i])+1) % cyc.length]; ME.d[pid]=d.slice(0,i)+nv+d.slice(i+1);
    const y=window.scrollY; renderMeld(); window.scrollTo(0,y); });""")
    rep("/* ----- Änderung 13: aktive Tablets,", JS.lstrip('\n') + "/* ----- Änderung 13: aktive Tablets,")
    open(f, 'w').write(s); print(f, 'ok')
