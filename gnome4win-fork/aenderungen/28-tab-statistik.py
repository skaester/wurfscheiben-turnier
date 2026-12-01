"""Änderung 28 – Tab „Statistik“ (hinter „Meldungen“): Trefferquote aus den Einzeltauben der Tablet-Meldungen.
 · Ansicht: ganzes Turnier / je Runde / je Schütze; Filter Stand (A, B, C …). Kennzahlen (Quote, Tauben, Treffer, beste Quote bzw. Platz).
 · Lageplan „Fehler je Platte“: Skeet (Halbkreis, Platte 1–8, Hoch-/Niederhaus) bzw. Trap (Graben, Platte 1–5); Farbe = Fehlerquote.
   Platte antippen: Einzelheiten – Skeet: einzeln Hochhaus/Niederhaus, Doublette (gesamt, Hoch-/Niederhaus-Taube);
   Trap: je Durchgang; dazu die Schützen mit den meisten Fehlern. Ansicht „Je Schütze“: Vergleich mit dem Feld (grauer Strich).
 · Trap: Platte aus der Reihenfolge – Schütze auf Platz j der Rotte beginnt auf Platte j und rückt nach jeder Taube eine weiter.
 · Jagdlich: Treffer mit dem 2. Schuss zählen als Treffer, „davon 2. Schuss“ wird ausgewiesen.
 · Je Stand, je Runde, Tabelle aller Schützen (sortierbar, Klick → Ansicht „Je Schütze“); Drucken als Text.
 · Der Tab erscheint nur, wenn Meldungen mit Einzeltauben vorliegen.
Aufruf: python3 28-tab-statistik.py <html> [...]   (danach i18n/build.py)"""
import sys

CSS = r"""
/* ----- Tab Statistik (Änderung 28) ----- */
.sx{--sx-series:#257de0;--sx-track:#cce3fd;--sx-miss:#de2d26;--sx-mtrack:#fde0dd;--sx-avg:#8a8a8a;--sx-axis:#c2c2c2;--sx-tip:#191919;--sx-tipink:#fff}
:root[data-theme="dark"] .sx{--sx-series:#338ced;--sx-track:#1f3550;--sx-miss:#ef6548;--sx-mtrack:#4a2a28;--sx-avg:#8a8a8e;--sx-axis:#5a5a60;--sx-tip:#efefef;--sx-tipink:#191919}
.sx .card{background:var(--card);border-radius:var(--radius,12px);box-shadow:var(--shadow)}
.sx .filters{display:flex;flex-wrap:wrap;gap:12px 28px;padding:10px 14px 12px;margin:12px 0 14px}
.sx .filters > div{display:flex;flex-direction:column;gap:5px;min-width:0}
.sx .lbl{font-size:13px;color:var(--label2);padding-left:2px}
.sx select.dd{height:34px;border:0;border-radius:6px;background:var(--btn);color:var(--label);padding:0 30px 0 12px;font:inherit;font-size:14px;font-weight:700;max-width:300px;cursor:pointer}
.sx .kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:14px}
.sx .kpi{padding:12px 16px 14px;min-width:0}
.sx .kpi .k{font-size:13px;color:var(--label2)}
.sx .kpi .v{font-size:30px;font-weight:600;line-height:1.15;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sx .kpi .v small{font-size:15px;font-weight:600;color:var(--label2);margin-left:4px}
.sx .kpi .v.nm{font-size:22px;margin-top:6px}
.sx .kpi .d{font-size:13px;color:var(--label2);margin-top:2px}
.sx .kpi.hero .v{font-size:48px}
.sx .meter{height:8px;border-radius:99px;background:var(--sx-track);margin-top:8px;overflow:hidden}
.sx .meter i{display:block;height:100%;border-radius:99px;background:var(--sx-series)}
.sx .field{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:8px 22px;padding:12px 16px 14px;margin-bottom:14px}
.sx h2{font-size:15px;margin:0}
.sx .cs{font-size:13px;color:var(--label2);margin:1px 0 6px}
.sx .field svg{width:100%;height:auto;display:block}
.sx .pl{cursor:pointer}.sx .pl:focus{outline:none}
.sx .pl rect.t{stroke:var(--card);stroke-width:2}
.sx .pl:hover rect.t,.sx .pl:focus rect.t{filter:brightness(1.08)}
.sx .pl rect.ring{fill:none;stroke:none}
.sx .pl.sel rect.ring{stroke:var(--label);stroke-width:3}
.sx .pl text{font-family:inherit;pointer-events:none}
.sx .ar{fill:none;stroke:var(--sx-axis);stroke-width:3}
.sx .hl{stroke:var(--sx-axis);stroke-width:1.5;stroke-dasharray:4 4}
.sx .house{fill:var(--fill2);stroke:var(--label2);stroke-width:1.5}
.sx .hlab{font-size:12px;font-weight:700;fill:var(--label2)}
.sx .mach{fill:#e66100}
.sx .scale{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--label2);margin-top:4px;flex-wrap:wrap}
.sx .scale i{display:inline-block;width:26px;height:12px;border-radius:3px}
.sx .det h3{font-size:17px;margin:2px 0 0}
.sx .det .big{font-size:34px;font-weight:600;line-height:1.1;margin-top:6px}
.sx .det .big small{font-size:14px;color:var(--label2);font-weight:600;margin-left:6px}
.sx .det .sec{font-size:12px;font-weight:700;color:var(--label2);text-transform:uppercase;letter-spacing:.05em;margin:14px 0 6px}
.sx .det .who{display:flex;justify-content:space-between;gap:10px;font-size:14px;padding:3px 0;border-top:1px solid var(--sep)}
.sx .det .who span:last-child{color:var(--label2);font-variant-numeric:tabular-nums;white-space:nowrap}
.sx .sxlist{display:flex;flex-direction:column;gap:9px}
.sx .sxrow{display:grid;grid-template-columns:96px minmax(0,1fr) 64px;align-items:center;gap:10px}
.sx .det .sxrow{grid-template-columns:150px minmax(0,1fr) 112px}
.sx .sxrow .n{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sx .sxrow .n small{display:block;font-weight:400;font-size:12px;color:var(--label2)}
.sx .bar{position:relative;height:10px;border-radius:99px;background:var(--sx-track)}
.sx .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:var(--sx-series)}
.sx .bar b{position:absolute;top:-4px;bottom:-4px;width:0;border-left:2px solid var(--sx-avg)}
.sx .det .bar{background:var(--sx-mtrack)}.sx .det .bar i{background:var(--sx-miss)}
.sx .sxrow .p{text-align:right;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.sx .det .sxrow .p{font-weight:600;font-size:13px}
.sx .grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px}
.sx .chart{padding:12px 16px 14px;min-width:0}
.sx .tbl{padding:4px 0 6px;margin-bottom:14px}
.sx .tbl h2{margin:10px 16px 0}.sx .tbl .cs{margin:1px 16px 6px}
.sx table{width:100%;border-collapse:collapse;font-size:14px}
.sx th{font-size:12px;color:var(--label2);font-weight:600;text-align:left;padding:6px 10px;border-bottom:1px solid var(--sep);cursor:pointer;white-space:nowrap;user-select:none}
.sx th.r,.sx td.r{text-align:right}
.sx td{padding:7px 10px;border-top:1px solid var(--sep);font-variant-numeric:tabular-nums;white-space:nowrap}
.sx tbody tr:first-child td{border-top:0}
.sx tbody tr{cursor:pointer}.sx tbody tr:hover td{background:var(--fill)}
.sx tbody tr.sel td{background:color-mix(in srgb,var(--accent) 12%,transparent)}
.sx td .nr{display:inline-block;min-width:30px;text-align:center;background:var(--fill);border-radius:6px;padding:1px 6px;font-weight:700}
.sx td.q{width:32%}.sx td.q .bar{min-width:120px}
.sx td .dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}
.sx .empty{padding:40px 20px;text-align:center;color:var(--label2)}
.sxtip{position:fixed;z-index:50;pointer-events:none;background:#191919;color:#fff;border-radius:8px;padding:7px 10px;font-size:13px;line-height:1.35;box-shadow:0 4px 14px rgba(0,0,0,.25);max-width:280px}
:root[data-theme="dark"] .sxtip{background:#efefef;color:#191919}
.sxtip .k{opacity:.75}.sxtip b{font-size:15px}
.sxtip .ln{display:inline-block;width:12px;border-top:2px solid #8a8a8a;vertical-align:middle;margin-right:5px}
@media (max-width:980px){ .sx .kpis{grid-template-columns:repeat(2,minmax(0,1fr))} .sx .grid2,.sx .field{grid-template-columns:1fr} }
"""

NAV = """  <button data-tab="statistik" id="tabStat" style="display:none"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V11M10 20V4M16 20v-6M21 20H3"/></svg>Statistik</button>
"""

JS = r"""
/* ----- Änderung 28: Tab Statistik – Trefferquote aus den Einzeltauben der Tablet-Meldungen ----- */
const STV = { view:'turnier', round:0, pid:null, stand:'alle', disc:null, plate:{}, sort:{k:'q', dir:-1} };
/* alle Meldungen mit Einzeltauben: {sq, r, stand, disc, detail:{pid:'1102…'}, layout:{pid:[{l,u}]}} */
function statReps(){
  const out=[];
  Object.entries(S.netRep||{}).forEach(([sid,rs])=>{ const sq=S.squads.find(s=>s.id===sid); if(!sq) return;
    Object.entries(rs).forEach(([r,e])=>{ r=+r; if(!e || !e.detail || !Object.keys(e.detail).length || r>=S.rounds) return;
      out.push({sq, r, stand:e.stand||'', disc:isMixed()?roundDisc(r):S.discipline, detail:e.detail, layout:e.layout||{}}); }); });
  return out;
}
const statShow = () => statReps().length>0;
const stPct = (a,n) => n ? Math.round(a/n*1000)/10 : 0;
const stP = x => x.toLocaleString(I18N.locale,{minimumFractionDigits:1, maximumFractionDigits:1})+' %';
const stN = x => x.toLocaleString(I18N.locale);
function stScope(all, noRound){ return all.filter(e=>(STV.stand==='alle' || e.stand===STV.stand) && (noRound || STV.view!=='runde' || e.r===STV.round)); }
function stCount(reps, pid){ let n=0, h=0, h2=0;
  for(const e of reps) for(const [id,d] of Object.entries(e.detail)){ if(pid && id!==pid) continue; n+=d.length; for(const x of d){ if(x!=='0') h++; if(x==='2') h2++; } }
  return {n, h, h2, q:stPct(h,n)}; }
function stMembers(all){ const seen=new Set(); all.forEach(e=>Object.keys(e.detail).forEach(id=>seen.add(id)));
  return S.participants.filter(p=>seen.has(p.id)).map(p=>({p, sq:squadOf(p.id)})).sort((a,b)=>a.p.startNo-b.p.startNo); }
/* Platten: Skeet aus der Wurffolge der Meldung (Gruppe „St. 4“, Einheit „H“/„HN“), Trap aus der Reihenfolge (Platz j der Rotte → Platte j, je Taube eine weiter) */
function stPlates(reps, pid){
  const P={}, get=k=>P[k]||(P[k]={n:0, x:0, cat:{}, who:{}});
  const add=(st,cat,id,miss)=>{ st.n++; if(miss) st.x++; const c=st.cat[cat]||(st.cat[cat]={n:0,x:0}); c.n++; if(miss) c.x++; const w=st.who[id]||(st.who[id]={n:0,x:0}); w.n++; if(miss) w.x++; };
  for(const e of reps) for(const [id,d] of Object.entries(e.detail)){ if(pid && id!==pid) continue;
    if(e.disc==='Skeet'){ const lay=e.layout[id];
      if(!Array.isArray(lay) || !lay.every(g=>g && /\d/.test(g.l) && Array.isArray(g.u) && g.u.every(u=>/^[HN]+$/.test(u)))) continue;   // ohne Wurffolge nicht zuzuordnen
      let i=0; for(const g of lay){ const st=get(+g.l.match(/\d+/)[0]); for(const u of g.u) for(const ch of u){ if(i<d.length) add(st,(u.length>1?'d':'s')+ch,id,d[i]==='0'); i++; } } }
    else { const j=e.sq.members.indexOf(id); if(j<0) continue; [...d].forEach((x,i)=>add(get((j+i)%5+1),'p'+(Math.floor(i/5)+1),id,x==='0')); } }
  return P;
}
const ST_RAMP=[[10,'#fee5d9','#191919'],[20,'#fcbba1','#191919'],[30,'#fc9272','#191919'],[40,'#fb6a4a','#fff'],[50,'#de2d26','#fff'],[101,'#a50f15','#fff']];
const stTipData = o => esc(JSON.stringify(o));
const stCap = x => x.charAt(0).toUpperCase()+x.slice(1);   // Überschriften: erstes Zeichen groß (Wörterbuch hat „shooters“ für den Fließtext)
function renderStat(){
  const v=$('#view'), all0=statReps();
  if(STV.view==='schuetze' && !STV.pid){ const m=stMembers(all0)[0]; STV.pid=m?m.p.id:null; }
  const all=stScope(all0), pid=STV.view==='schuetze'?STV.pid:null;
  const T=stCount(all0);
  let h=header('Statistik', `${I18N.t('Trefferquote aus den Meldungen von Tablets')} · ${stN(T.n)} ${I18N.t('Tauben einzeln erfasst')}`);
  const seg=(k,opts,cur)=>`<span class="mseg">${opts.map(([val,l])=>`<button type="button" data-st${k}="${val}" class="${String(cur)===String(val)?'on':''}">${l}</button>`).join('')}</span>`;
  h+=`<div class="sx"><div class="card filters"><div><span class="lbl">Ansicht</span>${seg('view',[['turnier','Ganzes Turnier'],['runde','Je Runde'],['schuetze','Je Schütze']],STV.view)}</div>`;
  if(STV.view==='runde') h+=`<div><span class="lbl">Runde</span>${seg('round',allRounds().map(r=>[r,r+1]),STV.round)}</div>`;
  if(STV.view==='schuetze'){ const ms=stMembers(all0), bySq=[...new Set(ms.map(m=>m.sq))];
    h+=`<div><span class="lbl">Schütze</span><select class="dd" id="stPid">${bySq.map(sq=>`<optgroup label="${esc(I18N.t('Rotte'))} ${sq?sq.number:'–'}">${ms.filter(m=>m.sq===sq).map(m=>`<option value="${m.p.id}" ${m.p.id===STV.pid?'selected':''}>${m.p.startNo} · ${esc(fullName(m.p))}</option>`).join('')}</optgroup>`).join('')}</select></div>`; }
  h+=`<div><span class="lbl">${esc(standWord())}</span>${seg('stand',[['alle','Alle'],...Array.from({length:netStands()},(_,i)=>[standLetter(i),standLetter(i)])],STV.stand)}</div></div>`;
  const tot=stCount(all,pid), field=stCount(all);
  if(!tot.n){ v.innerHTML=h+`<div class="card empty">${esc(I18N.t('Für diese Auswahl liegen keine Meldungen mit Einzeltauben vor.'))}</div></div>`; stBind(v); return; }
  const J=isJagd(), who=pid?pById(pid):null, scopeTxt=stScopeText();
  const ms=stMembers(all).map(m=>({...m, ...stCount(all,m.p.id)})).filter(x=>x.n).sort((a,b)=>b.q-a.q);
  const best=pid?null:ms[0], rank=pid?ms.findIndex(x=>x.p.id===pid)+1:0;
  h+=`<div class="kpis"><div class="card kpi hero"><div class="k">${esc(I18N.t('Trefferquote'))}${who?' · '+esc(fullName(who)):''}</div><div class="v">${stP(tot.q)}</div><div class="meter"><i style="width:${tot.q}%"></i></div>
      ${who?`<div class="d">${esc(I18N.t('Feld'))}: ${stP(field.q)} (${tot.q>=field.q?'+':'−'}${stP(Math.abs(tot.q-field.q))})</div>`:''}</div>
    <div class="card kpi"><div class="k">${esc(I18N.t('Tauben gemeldet'))}</div><div class="v">${stN(tot.n)}</div><div class="d">${esc(scopeTxt)}</div></div>
    <div class="card kpi"><div class="k">${esc(stCap(I18N.t('Treffer')))}</div><div class="v">${stN(tot.h)}</div><div class="d">${esc(I18N.t('Fehler'))}: ${stN(tot.n-tot.h)}${J?` · ${esc(I18N.t('davon 2. Schuss'))}: ${stN(tot.h2)}`:''}</div></div>
    ${best?`<div class="card kpi"><div class="k">${esc(I18N.t('Beste Quote'))}</div><div class="v nm">${esc(fullName(best.p))}</div><div class="d">${stP(best.q)} · ${best.h} / ${best.n} ${esc(I18N.t('Tauben'))}</div></div>`
      :`<div class="card kpi"><div class="k">${esc(I18N.t('Platz nach Quote'))}</div><div class="v">${rank}<small>${esc(I18N.t('von'))} ${ms.length}</small></div><div class="d">${esc(I18N.t('im gewählten Filter'))}</div></div>`}</div>`;
  const discs=[...new Set(all.filter(e=>!pid || e.detail[pid]).map(e=>e.disc))];
  if(!STV.disc || !discs.includes(STV.disc)) STV.disc=discs[0]||'Skeet';
  h+=stFieldHTML(all,pid,discs);
  h+=`<div class="grid2">${stSideCards(all0,all,pid)}</div>`;
  h+=stTableHTML(all,ms);
  v.innerHTML=h+'</div>'; stBind(v);
}
const stScopeText = () => [STV.view==='runde'?`${I18N.t('Runde')} ${STV.round+1}`:I18N.t('alle Runden'), STV.stand==='alle'?I18N.t('alle Stände'):`${standWord()} ${STV.stand}`].join(' · ');
function stFieldHTML(all,pid,discs){
  const reps=all.filter(e=>e.disc===STV.disc); if(!reps.length) return '';
  const P=stPlates(reps,pid), F=pid?stPlates(reps,null):null, skeet=STV.disc==='Skeet', keys=skeet?[1,2,3,4,5,6,7,8]:[1,2,3,4,5];
  const withData=keys.filter(k=>P[k] && P[k].n);
  if(!withData.length) return '';
  if(!withData.includes(STV.plate[STV.disc])) STV.plate[STV.disc]=withData.slice().sort((a,b)=>P[b].x/P[b].n-P[a].x/P[a].n)[0];   // Vorgabe: meiste Fehler
  const tile=(k,x,y)=>{ const st=P[k], has=st&&st.n, m=has?stPct(st.x,st.n):0, r=has?ST_RAMP.find(z=>m<z[0]):null, bg=r?r[1]:'var(--fill)', ink=r?r[2]:'var(--label2)';
    const f=F&&F[k]&&F[k].n?stPct(F[k].x,F[k].n):null;
    return `<g class="pl ${STV.plate[STV.disc]===k?'sel':''}" ${has?`tabindex="0" data-stplate="${k}" data-sttip="${stTipData({t:I18N.t('Platte')+' '+k, m, x:st.x, n:st.n, f})}"`:''} transform="translate(${(x-33).toFixed(1)},${(y-33).toFixed(1)})">
      <rect class="ring" x="-4" y="-4" width="74" height="74" rx="13"/><rect class="t" width="66" height="66" rx="10" fill="${bg}"/>
      <text x="8" y="17" font-size="12" font-weight="700" fill="${ink}" opacity=".8">${k}</text><text x="33" y="46" text-anchor="middle" font-size="${has?19:16}" font-weight="700" fill="${ink}">${has?Math.round(m)+'%':'–'}</text></g>`; };
  let svg;
  if(skeet){ const cx=330, cy=92, r=212, pos=k=>k===8?[cx,cy]:[cx+r*Math.cos(Math.PI-(k-1)*Math.PI/6), cy+r*Math.sin(Math.PI-(k-1)*Math.PI/6)];
    svg=`<svg viewBox="0 0 660 350" role="img" aria-label="Skeet"><path class="ar" d="M ${cx-r} ${cy} A ${r} ${r} 0 0 0 ${cx+r} ${cy}"/><line class="hl" x1="${cx-r}" y1="${cy}" x2="${cx+r}" y2="${cy}"/><line class="hl" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy+r}"/>
      <rect class="house" x="${cx-r-95}" y="${cy-70}" width="46" height="46" rx="4"/><text class="hlab" x="${cx-r-72}" y="${cy-78}" text-anchor="middle">${esc(I18N.t('Hochhaus'))}</text>
      <rect class="house" x="${cx+r+49}" y="${cy-70}" width="46" height="46" rx="4"/><text class="hlab" x="${cx+r+72}" y="${cy-78}" text-anchor="middle">${esc(I18N.t('Niederhaus'))}</text>
      ${keys.map(k=>tile(k,...pos(k))).join('')}</svg>`; }
  else svg=`<svg viewBox="0 0 660 300" role="img" aria-label="Trap"><rect class="house" x="40" y="30" width="580" height="70" rx="6"/><text class="hlab" x="330" y="88" text-anchor="middle">${esc(I18N.t('Graben · 15 Maschinen (3 je Platte)'))}</text>
      ${keys.map(k=>[0,1,2].map(i=>`<rect class="mach" x="${108+(k-1)*111+i*16}" y="46" width="12" height="12" rx="2"/>`).join('')).join('')}${keys.map(k=>tile(k,128+(k-1)*111,200)).join('')}</svg>`;
  const scale=`<div class="scale"><span>${esc(I18N.t('Fehlerquote'))}</span>${ST_RAMP.map((z,i)=>`<i style="background:${z[1]}" title="${i?ST_RAMP[i-1][0]:0}–${Math.min(100,z[0])} %"></i>`).join('')}<span>0 % → ${esc(I18N.t('über'))} 50 %</span></div>`;
  const dsel=discs.length>1?`<span class="mseg" style="float:right;margin-top:-2px">${discs.map(d=>`<button type="button" data-stdisc="${d}" class="${d===STV.disc?'on':''}">${d}</button>`).join('')}</span>`:'';
  return `<div class="card field"><div>${dsel}<h2>${esc(I18N.t('Fehler je Platte'))} · ${STV.disc}</h2><p class="cs">${esc(pid?fullName(pById(pid)):I18N.t('alle Schützen'))} · ${esc(stScopeText())} · ${esc(I18N.t('Platte antippen für Einzelheiten'))}</p>${svg}${scale}</div>
    <div class="det">${stPlateDetail(STV.plate[STV.disc],P,F,skeet,pid)}</div></div>`;
}
function stPlateDetail(k,P,F,skeet,pid){
  const st=P[k]; if(!st) return '';
  const row=(label,c,fc)=>{ if(!c||!c.n) return ''; const m=stPct(c.x,c.n), f=fc&&fc.n?stPct(fc.x,fc.n):null;
    return `<div class="sxrow" tabindex="0" data-sttip="${stTipData({t:I18N.t('Platte')+' '+k+' · '+I18N.t(label), m, x:c.x, n:c.n, f})}"><span class="n">${esc(I18N.t(label))}</span><span class="bar"><i style="width:${m}%"></i>${f!=null?`<b style="left:${f}%"></b>`:''}</span><span class="p"><b>${stP(m)}</b> · ${c.x}/${c.n}</span></div>`; };
  const cat=c=>st.cat[c], fcat=c=>F&&F[k]?F[k].cat[c]:null, merge=(...cs)=>cs.filter(Boolean).reduce((a,c)=>({n:a.n+c.n, x:a.x+c.x}),{n:0,x:0});
  let rows;
  if(skeet) rows=`<div class="sec">${esc(I18N.t('Einzeln'))}</div>${row('Hochhaus',cat('sH'),fcat('sH'))}${row('Niederhaus',cat('sN'),fcat('sN'))}`
    +(cat('dH')||cat('dN')?`<div class="sec">${esc(I18N.t('Doublette'))}</div>${row('Doublette gesamt',merge(cat('dH'),cat('dN')),F?merge(fcat('dH'),fcat('dN')):null)}${row('Hochhaus-Taube',cat('dH'),fcat('dH'))}${row('Niederhaus-Taube',cat('dN'),fcat('dN'))}`:'');
  else { const passes=Object.keys(st.cat).map(x=>+x.slice(1)).sort((a,b)=>a-b);
    rows=`<div class="sec">${esc(I18N.t('Je Durchgang'))}</div>`+passes.map(i=>row(`${i}. Durchgang`,cat('p'+i),fcat('p'+i))).join(''); }
  const f=F&&F[k]&&F[k].n?stPct(F[k].x,F[k].n):null;
  const top=pid?[]:Object.entries(st.who).map(([id,w])=>({p:pById(id),...w})).filter(w=>w.p&&w.x).sort((a,b)=>b.x/b.n-a.x/a.n||b.x-a.x).slice(0,3);
  const where=skeet?(k===8?'Mitte zwischen den Häusern':k===1?'am Hochhaus':k===7?'am Niederhaus':'auf dem Halbkreis'):'Trap';
  return `<h3>${esc(I18N.t('Platte'))} ${k}</h3><p class="cs">${esc(I18N.t(where))}${pid?' · '+esc(fullName(pById(pid)))+' · '+esc(I18N.t('grauer Strich = Feld')):''}</p>
    <div class="big">${stP(stPct(st.x,st.n))}<small>${esc(I18N.t('Fehler'))} · ${st.x} ${esc(I18N.t('von'))} ${st.n} ${esc(I18N.t('Tauben'))}${f!=null?` · ${esc(I18N.t('Feld'))} ${stP(f)}`:''}</small></div>
    <div class="sxlist">${rows}</div>
    ${top.length?`<div class="sec">${esc(I18N.t('Am häufigsten gefehlt'))}</div>${top.map(w=>`<div class="who"><span>${w.p.startNo} · ${esc(fullName(w.p))}</span><span>${w.x} ${esc(I18N.t('von'))} ${w.n} · ${stP(stPct(w.x,w.n))}</span></div>`).join('')}`:''}
    ${skeet?'':`<p class="cs" style="margin-top:12px">${esc(I18N.t('Platte aus der Reihenfolge: Schütze auf Platz 1 der Rotte beginnt auf Platte 1 und rückt nach jeder Taube eine Platte weiter.'))}</p>`}`;
}
function stSideCards(all0,all,pid){
  const rows=(title,sub,items)=>`<div class="card chart"><h2>${esc(I18N.t(title))}</h2><p class="cs">${esc(sub)}</p><div class="sxlist">${items.map(x=>
    `<div class="sxrow" tabindex="0" data-sttip="${stTipData({t:x.name, q:x.q, h:x.h, n:x.n, f:x.f})}"><span class="n">${esc(x.name)}${x.small?`<small>${esc(x.small)}</small>`:''}</span><span class="bar"><i style="width:${x.q}%"></i>${x.f!=null?`<b style="left:${x.f}%"></b>`:''}</span><span class="p">${x.n?stP(x.q):'–'}</span></div>`).join('')}</div></div>`;
  const byRound=(p,withField)=>allRounds().map(r=>{ const reps=stScope(all0,true).filter(e=>e.r===r), c=stCount(reps,p), f=withField?stCount(reps).q:null;
    return {name:`${I18N.t('Runde')} ${r+1}`, small:[...new Set(reps.map(e=>e.disc))].join(' / ')||I18N.t('nicht gemeldet'), ...c, f:c.n?f:null}; });
  if(pid) return rows('Je Runde', `${fullName(pById(pid))} · ${I18N.t('grauer Strich = Feld')}`, byRound(pid,true));
  const byStand=Array.from({length:netStands()},(_,i)=>{ const L=standLetter(i), reps=all0.filter(e=>e.stand===L && (STV.view!=='runde'||e.r===STV.round)), c=stCount(reps);
    return {name:`${standWord()} ${L}`, small:`${reps.length} ${I18N.t(reps.length===1?'Meldung':'Meldungen')}`, ...c, f:null}; });
  return rows('Je Stand', (STV.view==='runde'?`${I18N.t('Runde')} ${STV.round+1} · `:'')+I18N.t('Vergleich der Stände (ohne Stand-Filter)'), byStand)
    +(STV.view==='turnier'?rows('Je Runde', STV.stand==='alle'?I18N.t('alle Schützen'):`${standWord()} ${STV.stand}`, byRound(null,false)):'');
}
function stTableHTML(all,ms){
  const field=stCount(all).q, J=isJagd(), k=STV.sort.k, dir=STV.sort.dir;
  const val=x=>k==='name'?fullName(x.p):k==='nr'?x.p.startNo:k==='rotte'?(x.sq?x.sq.number:0):x[k];
  const list=ms.slice().sort((a,b)=>(val(a)>val(b)?1:val(a)<val(b)?-1:0)*dir || b.q-a.q);
  const th=(key,l,cls='')=>`<th class="${cls}" data-stsort="${key}">${esc(stCap(I18N.t(l)))}${k===key?` ${dir>0?'▲':'▼'}`:''}</th>`;
  return `<div class="card tbl"><h2>${esc(stCap(I18N.t('Schützen')))}</h2><p class="cs">${esc(stScopeText())} · ${esc(I18N.t('grauer Strich = Quote des Feldes'))} (${stP(field)}) · ${esc(I18N.t('Zeile anklicken: Ansicht „Je Schütze“'))}</p>
    <table><thead><tr>${th('nr','Nr.')}${th('name','Name')}${th('rotte','Rotte')}${th('n','Tauben','r')}${th('h','Treffer','r')}${J?th('h2','2. Schuss','r'):''}${th('q','Quote','r')}<th>${esc(I18N.t('Trefferquote'))}</th></tr></thead>
    <tbody>${list.map(x=>`<tr data-stpid="${x.p.id}" class="${STV.view==='schuetze'&&x.p.id===STV.pid?'sel':''}"><td><span class="nr">${x.p.startNo}</span></td><td><b>${esc(fullName(x.p))}</b> <span style="color:var(--label2);font-size:13px">${esc(I18N.t(akLabel(x.p)))}</span></td>
      <td>${x.sq?`<span class="dot" style="background:${esc(x.sq.color)}"></span>${x.sq.number}`:'–'}</td><td class="r">${x.n}</td><td class="r">${x.h}</td>${J?`<td class="r">${x.h2}</td>`:''}<td class="r"><b>${stP(x.q)}</b></td>
      <td class="q"><div class="bar"><i style="width:${x.q}%"></i><b style="left:${field}%"></b></div></td></tr>`).join('')}</tbody></table></div>`;
}
function stBind(v){
  const go=()=>{ const y=window.scrollY; renderStat(); window.scrollTo(0,y); };
  $$('[data-stview]',v).forEach(b=>b.onclick=()=>{ STV.view=b.dataset.stview; go(); });
  $$('[data-stround]',v).forEach(b=>b.onclick=()=>{ STV.round=+b.dataset.stround; go(); });
  $$('[data-ststand]',v).forEach(b=>b.onclick=()=>{ STV.stand=b.dataset.ststand; go(); });
  $$('[data-stdisc]',v).forEach(b=>b.onclick=()=>{ STV.disc=b.dataset.stdisc; go(); });
  $$('[data-stsort]',v).forEach(b=>b.onclick=()=>{ const k=b.dataset.stsort; STV.sort={k, dir:STV.sort.k===k?-STV.sort.dir:(['name','nr','rotte'].includes(k)?1:-1)}; go(); });
  $$('tr[data-stpid]',v).forEach(r=>r.onclick=()=>{ STV.view='schuetze'; STV.pid=r.dataset.stpid; renderStat(); window.scrollTo({top:0, behavior:'smooth'}); });
  $$('[data-stplate]',v).forEach(g=>{ const sel=()=>{ STV.plate[STV.disc]=+g.dataset.stplate; go(); const n=document.querySelector(`[data-stplate="${g.dataset.stplate}"]`); if(n) n.focus({preventScroll:true}); };
    g.onclick=sel; g.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); sel(); } }; });
  const s=$('#stPid',v); if(s) s.onchange=()=>{ STV.pid=s.value; go(); };
  let tip=document.querySelector('.sxtip'); if(!tip){ tip=document.createElement('div'); tip.className='sxtip'; tip.hidden=true; document.body.appendChild(tip); }
  tip.hidden=true;
  const show=(el,x,y)=>{ const d=JSON.parse(el.dataset.sttip); tip.replaceChildren();
    const line=(txt,cls)=>{ const div=document.createElement('div'); if(cls) div.className=cls; div.textContent=txt; tip.appendChild(div); return div; };
    line(d.t,'k');
    if(d.m!=null){ const l=line(` ${I18N.t('Fehler')} · ${d.x} ${I18N.t('von')} ${d.n} ${I18N.t('Tauben')}`); const b=document.createElement('b'); b.textContent=stP(d.m); l.prepend(b); }
    else if(d.n){ const l=line(` · ${d.h} ${I18N.t('von')} ${d.n} ${I18N.t('getroffen')}`); const b=document.createElement('b'); b.textContent=stP(d.q); l.prepend(b); }
    else line(I18N.t('keine Meldung'));
    if(d.f!=null){ const l=line(`${I18N.t('Feld')} ${stP(d.f)}`); const i=document.createElement('span'); i.className='ln'; l.prepend(i); }
    tip.hidden=false; const w=tip.offsetWidth, hh=tip.offsetHeight; tip.style.left=Math.min(innerWidth-w-8,x+14)+'px'; tip.style.top=Math.max(8,y-hh-12)+'px'; };
  $$('[data-sttip]',v).forEach(el=>{ el.onpointermove=e=>show(el,e.clientX,e.clientY); el.onpointerleave=()=>tip.hidden=true;
    el.onfocus=()=>{ const r=el.getBoundingClientRect(); show(el,r.left+r.width/2,r.top); }; el.onblur=()=>tip.hidden=true; });
}
/* Druck (Text): Fehler je Platte und alle Schützen im gewählten Filter */
function statPrint(add){
  const all=stScope(statReps()), J=isJagd(); if(!all.length){ add('Statistik', I18N.t('Für diese Auswahl liegen keine Meldungen mit Einzeltauben vor.')); return; }
  const pad=(s,n,r)=>{ s=String(s); return r?s.padStart(n):s.padEnd(n); };
  [...new Set(all.map(e=>e.disc))].forEach(d=>{ const P=stPlates(all.filter(e=>e.disc===d),null), keys=Object.keys(P).map(Number).sort((a,b)=>a-b);
    add(`${I18N.t('Fehler je Platte')} · ${d} · ${stScopeText()}`, [`${pad(I18N.t('Platte'),8)}${pad(I18N.t('Tauben'),8,1)}${pad(I18N.t('Fehler'),8,1)}${pad('%',9,1)}`,
      ...keys.map(k=>`${pad(k,8)}${pad(P[k].n,8,1)}${pad(P[k].x,8,1)}${pad(stP(stPct(P[k].x,P[k].n)),9,1)}`)].join('\n')); });
  const ms=stMembers(all).map(m=>({...m,...stCount(all,m.p.id)})).filter(x=>x.n).sort((a,b)=>b.q-a.q);
  add(`${I18N.t('Schützen')} · ${stScopeText()}`, [`${pad('Nr.',5)}${pad(I18N.t('Name'),28)}${pad(I18N.t('Tauben'),8,1)}${pad(I18N.t('Treffer'),9,1)}${J?pad('2.',5,1):''}${pad(I18N.t('Quote'),10,1)}`,
    ...ms.map(x=>`${pad(x.p.startNo,5)}${pad(fullName(x.p).slice(0,27),28)}${pad(x.n,8,1)}${pad(x.h,9,1)}${J?pad(x.h2,5,1):''}${pad(stP(x.q),10,1)}`)].join('\n'));
}
/* Tab nur zeigen, wenn Meldungen mit Einzeltauben vorliegen */
{ const _r=render; render=function(){ const t=$('#tabStat'), show=statShow(); if(t) t.style.display=show?'':'none'; if(S.tab==='statistik' && !show) S.tab='ergebnisse'; _r(); }; }
"""

for f in sys.argv[1:]:
    s = open(f).read()
    if 'function renderStat' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    # CSS vor das Ende des ersten Style-Blocks
    i = s.index('</style>'); s = s[:i] + CSS + s[i:]
    # Tab-Knopf hinter „Meldungen“
    i = s.index('<button data-tab="meldungen" id="tabMeld"'); j = s.index('\n', i) + 1; s = s[:j] + NAV + s[j:]
    # Anzeige
    rep("meldungen:renderMeld, ", "meldungen:renderMeld, statistik:renderStat, ")
    # Drucken
    rep("  } else if(S.tab==='leistung'){\n    if(hg) pcList()", "  } else if(S.tab==='statistik'){\n    statPrint(add);\n  } else if(S.tab==='leistung'){\n    if(hg) pcList()")
    # Programmteil hinter Änderung 21 (Bearbeiten im Tab Meldungen)
    a = "/* ----- Änderung 13: aktive Tablets"
    assert s.count(a) == 1, f
    s = s.replace(a, JS.lstrip('\n') + a)
    open(f, 'w').write(s); print(f, 'ok')
