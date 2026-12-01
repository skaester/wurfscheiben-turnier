"""Änderung 16 – Tab „Meldungen“ am Turnier-PC: Ergebnisse jeder vom Tablet gemeldeten Runde mit allen Tauben (wie auf dem Tablet).
 · Tab erscheint, sobald der Server an ist oder Meldungen vorliegen.
 · Auswahl Runde / Rotte mit Pfeilen; gemeldete Runden/Rotten grün markiert.
 · Kopf: Stand, Schiedsrichter, Zeit, Disziplin, Protokolldatei; je Schütze Felder (Treffer / Treffer 2 / Fehler, H/N, Doubletten), Summe,
   Hinweis „am Turnier-PC korrigiert“. Nicht gemeldete Rotte: Summen vom PC („direkt am Turnier-PC eingegeben“) bzw. „noch nicht gemeldet“.
 · Doppelklick auf ein grünes (gemeldetes) Feld im Tab Ergebnisse öffnet die Meldung. Drucken: Protokoll der gewählten Meldung.
Reine Oberfläche, setzt 01–15 voraus. Aufruf: python3 16-tab-meldungen.py <html> [...]"""
import sys

ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3.5" width="14" height="18" rx="2"/><path d="M9 3.5h6v3H9z"/><path d="M8.5 11l1.3 1.3L12 10"/><path d="M8.5 16l1.3 1.3L12 15"/><path d="M14 11.5h2.5M14 16.5h2.5"/></svg>'

CSS = """
/* Änderung 16: Tab Meldungen */
.mbox{background:var(--card);border-radius:var(--radius,12px);box-shadow:var(--shadow);display:flex;flex-wrap:wrap;gap:12px 28px;padding:10px 14px 12px;margin:12px 0}
.mbox > div{display:flex;flex-direction:column;gap:5px;min-width:0}
.mbox .lbl{font-size:13px;color:var(--label2)}
.mseg{display:inline-flex;background:var(--btn);border-radius:6px;overflow:hidden;max-width:100%}
.mseg .msc{display:flex;overflow-x:auto;scrollbar-width:none;box-shadow:inset 1px 0 0 var(--sep)}
.mseg button{border:0;background:none;min-width:34px;height:34px;padding:0 12px;font-weight:700;font-size:14px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;flex:none;color:var(--label)}
.mseg button+button{box-shadow:inset 1px 0 0 var(--sep)}
.mseg .msc + button{box-shadow:inset 1px 0 0 var(--sep)}
.mseg button.on{background:var(--fill2)}
.mseg button:disabled{opacity:.35;cursor:default}
.mseg button.rep{color:var(--green)}
.mseg .dot{width:9px;height:9px;border-radius:50%}
.minfo{display:flex;flex-wrap:wrap;gap:4px 22px;margin:4px 2px 10px;font-size:14px;color:var(--label2)}
.minfo b{color:var(--label);font-weight:600}
.mlist{background:var(--card);border-radius:var(--radius,12px);box-shadow:var(--shadow);overflow:hidden}
.mrow{padding:10px 14px 12px;border-top:1px solid var(--sep)}
.mrow:first-child{border-top:0}
.mhead{display:flex;align-items:center;gap:10px;margin-bottom:8px}
.mhead .nr{min-width:34px;text-align:center;background:var(--fill);border-radius:6px;padding:2px 6px;font-weight:700;font-variant-numeric:tabular-nums}
.mhead .who{flex:1;min-width:0}.mhead .who b{display:block}.mhead .who small{color:var(--label2);font-size:13px}
.mhead .tot{font-variant-numeric:tabular-nums;text-align:right}.mhead .tot b{font-size:20px}.mhead .tot small{color:var(--label2);margin-left:2px}
.mhead .corr{color:var(--orange);font-size:13px;font-weight:600}
.mtg{display:flex;flex-wrap:wrap;gap:6px 12px}
.mgrp{display:flex;flex-direction:column;gap:3px}
.mgl{font-size:11px;color:var(--label2);text-align:center;line-height:1}
.mgf{display:flex;gap:3px}
.munit{display:flex;gap:2px}.munit.dbl{padding:2px;margin:-2px 0;border-radius:8px;background:var(--fill)}
.mf{width:34px;height:34px;border-radius:7px;border:1.5px solid var(--sep);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;color:var(--label2)}
.mf.hit{background:#26a269;border-color:#26a269;color:#fff}
.mf.hit2{background:#c88800;border-color:#c88800;color:#fff}
.mf.miss{background:color-mix(in srgb,var(--red) 18%,var(--card));border-color:var(--red);color:var(--red);text-decoration:line-through}
.mrow.off .mtg,.mrow.off .tot{display:none}
.mempty{padding:28px 14px;text-align:center;color:var(--label2)}
"""

JS = r"""
/* ----- Änderung 16: Tab „Meldungen“ – gemeldete Runden mit allen Tauben ----- */
const meldShow = () => (typeof NET!=='undefined' && NET.on) || Object.keys(S.netRep||{}).length>0;
const meldRep = (sq, r) => ((S.netRep||{})[sq.id]||{})[r];
function meldSel(){
  const sqs=S.squads.filter(s=>s.members.length);
  let m=S.meld||{};
  if(!sqs.some(s=>s.id===m.sq) || !(m.r>=0 && m.r<S.rounds)){   // Vorgabe: zuletzt gemeldete Rotte/Runde
    let best=null; sqs.forEach(s=>Object.entries((S.netRep||{})[s.id]||{}).forEach(([r,e])=>{ if(+r<S.rounds && (!best || (e.at||0)>best.at)) best={sq:s.id, r:+r, at:e.at||0}; }));
    m = best ? {sq:best.sq, r:best.r} : {sq:(sqs[0]||{}).id, r:0};
    S.meld=m;
  }
  const sq=sqs.find(s=>s.id===m.sq); return {sqs, sq, r:m.r, e:sq?meldRep(sq,m.r):null};
}
function renderMeld(){
  const v=$('#view'), {sqs, sq, r, e}=meldSel(), J=isJagd(), M=maxT(), disc=isMixed()?roundDisc(r):S.discipline;
  const nRep=Object.values(S.netRep||{}).reduce((a,x)=>a+Object.keys(x).length,0);
  const arr=(k,val,dir,t)=>`<button type="button" data-${k}="${val??''}" ${val==null?'disabled':''} title="${t}" aria-label="${t}">${gIcon(dir<0?'<path d="M15 6l-6 6 6 6"/>':'<path d="M9 6l6 6-6 6"/>')}</button>`;
  const rRep=i=>sqs.some(s=>meldRep(s,i)), si=sqs.findIndex(s=>s===sq);
  let h=header('Meldungen', nRep ? `${nRep} ${nRep===1?'Meldung':'Meldungen'} von Tablets · Ergebnisse mit allen Tauben, wie am Tablet eingegeben` : 'Noch keine Meldungen von Tablets.');
  if(!sqs.length){ v.innerHTML=h+'<div class="mempty">Keine Rotten eingeteilt</div>'; return; }
  h+=`<div class="mbox"><div><span class="lbl">Runde</span><span class="mseg">${arr('mr', r>0?r-1:null,-1,'Vorherige Runde')}<span class="msc">${allRounds().map(i=>`<button type="button" data-mr="${i}" class="${i===r?'on':''} ${rRep(i)?'rep':''}">${i+1}</button>`).join('')}</span>${arr('mr', r<S.rounds-1?r+1:null,1,'Nächste Runde')}</span></div>
    <div><span class="lbl">Rotte</span><span class="mseg">${arr('ms', si>0?sqs[si-1].id:null,-1,'Vorherige Rotte')}<span class="msc">${sqs.map(s=>`<button type="button" data-ms="${s.id}" class="${s===sq?'on':''} ${meldRep(s,r)?'rep':''}"><span class="dot" style="background:${esc(s.color)}"></span>${s.number}</button>`).join('')}</span>${arr('ms', si<sqs.length-1?sqs[si+1].id:null,1,'Nächste Rotte')}</span></div></div>`;
  const dt=ms=>new Date(ms).toLocaleString(I18N.locale,{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
  if(e){
    h+=`<div class="minfo"><span>${esc(I18N.t('Rotte'))} <b>${sq.number}</b></span><span>${esc(I18N.t('Runde'))} <b>${r+1}</b> · ${esc(disc)}</span>${e.stand?`<span>${esc(standWord())} <b>${esc(e.stand)}</b></span>`:''}<span>${esc(I18N.t('Schiedsrichter'))}: <b>${esc(e.by||'–')}</b></span><span>${esc(I18N.t('Gemeldet am'))}: <b>${esc(dt(e.at))}</b></span>${e.file?`<span title="${esc(e.file)}">${esc(I18N.t('Datei'))}: <b>${esc(e.file.split(/[\\/]/).pop())}</b></span>`:''}</div>`;
  } else {
    const pc=sq.members.some(pid=>t1(pid,r)!=null || (J && t2(pid,r)!=null));
    h+=`<div class="minfo"><span>${esc(I18N.t('Rotte'))} <b>${sq.number}</b></span><span>${esc(I18N.t('Runde'))} <b>${r+1}</b> · ${esc(disc)}</span><span><b>${esc(I18N.t(pc?'direkt am Turnier-PC eingegeben':'noch nicht gemeldet'))}</b></span></div>`;
  }
  const sym={'1':'hit','2':'hit2','0':'miss'}, skip=new Set((e&&e.skipped)||[]);
  h+='<div class="mlist">'+sq.members.map(pid=>{ const p=pById(pid); if(!p) return '';
    const a=t1(pid,r), b=J?t2(pid,r):null, d=e&&e.detail?e.detail[pid]:null;
    const who=`<span class="nr">${p.startNo}</span><span class="who"><b>${esc(fullName(p))}</b><small>${esc(I18N.t(akLabel(p)))}${skip.has(pid)?' · '+esc(I18N.t('nicht angetreten')):''}</small></span>`;
    if(skip.has(pid)) return `<div class="mrow off"><div class="mhead">${who}</div></div>`;
    let corr='', grid='';
    if(typeof d==='string' && d.length){
      const c=k=>d.split('').filter(x=>x===k).length;
      if(a!==c('1') || (J && b!==c('2'))) corr=`<div class="corr">${esc(I18N.t('am Turnier-PC korrigiert'))}: ${J?`${a??'–'} / ${b??'–'}`:a??'–'} (${esc(I18N.t('gemeldet'))} ${J?`${c('1')} / ${c('2')}`:c('1')})</div>`;
      const lay=netProtLayout((e.layout||{})[pid], d.length); let k=0;
      grid=`<div class="mtg">${lay.map(g=>`<div class="mgrp"><div class="mgl">${esc(g.l)}</div><div class="mgf">${g.u.map(u=>`<span class="munit ${u.length>1?'dbl':''}">${u.split('').map(ch=>{ const i=k++, v=d[i]; return `<span class="mf ${sym[v]||''}">${v==='2'?'2':(ch==='#'||ch==='·'?i+1:ch)}</span>`; }).join('')}</span>`).join('')}</div></div>`).join('')}</div>`;
    }
    const tot = J ? `<b>${a??'–'}</b><small>/ ${b??'–'}</small>` : `<b>${a??'–'}</b><small>/ ${M}</small>`;
    return `<div class="mrow"><div class="mhead">${who}<div class="tot">${tot}${corr}</div></div>${grid}</div>`;
  }).join('')+'</div>';
  v.innerHTML=h;
  const go=(sqId, rr)=>{ S.meld={sq:sqId, r:rr}; save(); renderMeld(); };
  $$('[data-mr]',v).forEach(b=>b.onclick=()=>{ if(b.dataset.mr!=='') go(sq.id, +b.dataset.mr); });
  $$('[data-ms]',v).forEach(b=>b.onclick=()=>{ if(b.dataset.ms) go(b.dataset.ms, r); });
  $$('.mseg .msc',v).forEach(sc=>{ const on=sc.querySelector('.on'); if(on && sc.scrollWidth>sc.clientWidth) sc.scrollLeft=on.offsetLeft-sc.offsetLeft-(sc.clientWidth-on.offsetWidth)/2; });
}
/* Tab nur zeigen, wenn es etwas zu sehen gibt */
{ const _r=render; render=function(){ const t=$('#tabMeld'), show=meldShow(); if(t) t.style.display=show?'':'none'; if(S.tab==='meldungen' && !show) S.tab='ergebnisse'; _r(); }; }
/* Doppelklick auf ein gemeldetes Feld im Tab Ergebnisse → Meldung ansehen */
document.addEventListener('dblclick', ev=>{ const f=ev.target.closest && ev.target.closest('.sc.netrep'); if(!f) return;
  const sq=squadOf(f.dataset.p); if(!sq) return; S.meld={sq:sq.id, r:+f.dataset.r}; S.tab='meldungen'; save(); render(); window.scrollTo({top:0}); });
"""

for f in sys.argv[1:]:
    s = open(f).read()
    if 'renderMeld' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    # Tab-Knopf nach „Ergebnisse“
    i = s.index('  <button data-tab="ergebnisse">'); j = s.index('</button>', i) + len('</button>')
    s = s[:j] + f'\n  <button data-tab="meldungen" id="tabMeld" style="display:none">{ICON}Meldungen</button>' + s[j:]
    rep("({teilnehmer:renderParticipants, rotten:renderSquads, ergebnisse:renderResults,", "({teilnehmer:renderParticipants, rotten:renderSquads, ergebnisse:renderResults, meldungen:renderMeld,")
    rep(".netdev{font-size:13px;", CSS.strip() + "\n.netdev{font-size:13px;")
    # Drucken: Protokoll der gewählten Meldung
    rep("  } else if(S.tab==='leistung'){\n    if(hg) pcList()", """  } else if(S.tab==='meldungen'){
    const x=meldSel(); if(x.e) add(`Meldung – Rotte ${x.sq.number} · Runde ${x.r+1}`, netProtocol(x.sq, x.r, x.e, 'report')); else add('Meldungen', 'Für diese Rotte und Runde liegt keine Meldung von einem Tablet vor.');
  } else if(S.tab==='leistung'){
    if(hg) pcList()""")
    # Tooltip der gemeldeten Felder: Hinweis auf Doppelklick
    rep("+(info.stand?` · ${standWord()} ${info.stand}`:'')+(info.by?` (${info.by})`:''); }); }); }); });",
        "+(info.stand?` · ${standWord()} ${info.stand}`:'')+(info.by?` (${info.by})`:'')+' · '+I18N.t('Doppelklick: Meldung ansehen'); }); }); }); });")
    rep("/* ----- Änderung 13: aktive Tablets,", JS.lstrip('\n') + "/* ----- Änderung 13: aktive Tablets,")
    open(f, 'w').write(s); print(f, 'ok')
