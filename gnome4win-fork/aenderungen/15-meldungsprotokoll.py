"""Änderung 15 – Meldungsprotokoll als Textdatei.
Nach jeder angenommenen Meldung schreibt der Turnier-PC ein Protokoll (Text, UTF-8, Windows-Zeilenenden) mit allen Angaben:
Turnier, Disziplin/Wertung, Stand, Rotte, Runde, Schiedsrichter, Zeit; je Schütze jede Taube (Wurffolge mit H/N und Doubletten
wie am Tablet), Summe; Übersicht. Beim Zurücksetzen einer gemeldeten Runde zusätzlich ein Protokoll „zurückgesetzt“ mit den
gelöschten Werten. Ablage: Dokumente/Wurfscheiben-Turnier-Manager/Meldungen/<Turnier>/. Setup zeigt den Ordner.
Tauri: src/netz.rs (srv_protocol, srv_protocol_dir), src/main.rs. Client: src/schiri.html sendet `layout` je Schütze.
Setzt 01–14 voraus. Aufruf: python3 15-meldungsprotokoll.py <html> [...]"""
import sys

NEW_UI = ['Meldungsprotokolle', 'Nach jeder Meldung wird hier ein Protokoll als Textdatei abgelegt.', 'Protokoll konnte nicht gespeichert werden']

JS = r"""
/* ----- Änderung 15: Meldungsprotokoll als Textdatei ----- */
/* Wurffolge vom Tablet prüfen: [{l:'St. 1', u:['H','HN']}, …] mit genau n Tauben – sonst Gruppen zu 5 ohne Buchstaben */
function netProtLayout(lay, n){
  const ok = Array.isArray(lay) && lay.length && lay.length<=40 && lay.every(g=>g && typeof g.l==='string' && g.l.length<=14 && Array.isArray(g.u) && g.u.length && g.u.every(u=>typeof u==='string' && /^([HN]{1,4}|#{1,4})$/.test(u)));
  if(ok && lay.reduce((a,g)=>a+g.u.reduce((b,u)=>b+u.length,0),0)===n) return lay.map(g=>({l:g.l, u:g.u.slice()}));
  const g=[]; for(let i=0;i<n;i+=5){ const k=Math.min(n,i+5); g.push({l:`${i+1}-${k}`, u:Array.from({length:k-i},()=>'·')}); } return g;
}
const PROT_W = 78;
function netProtocol(sq, r, e, kind){
  const T=x=>I18N.t(x), J=isJagd(), M=maxT(), disc=isMixed()?roundDisc(r):S.discipline;
  const dt=ms=>new Date(ms).toLocaleString(I18N.locale,{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const line=c=>c.repeat(PROT_W), L=[];
  const kv=(k,v)=>L.push(` ${(T(k)+' ').padEnd(19,'.')}: ${v}`);
  L.push(line('='), ' '+(kind==='reset'?T('RUNDE ZURÜCKGESETZT'):T('SCHIEDSRICHTER-MELDUNG')), line('='));
  kv('Turnier', S.name||'–');
  kv('Disziplin', `${disc}, ${T(J?'jagdlich':'sportlich')}, ${M} ${T('Scheiben je Runde')}${J?`, ${T(ptsTxt())} ${T('je Taube')}`:''}`);
  if(e.stand) kv(standWord(), e.stand);
  kv('Rotte', String(sq.number)); kv('Runde', String(r+1));
  kv('Schiedsrichter', e.by||'–');
  kv('Gemeldet am', dt(e.at||Date.now()));
  if(kind==='reset'){ kv('Zurückgesetzt am', dt(e.resetAt||Date.now())); kv('Zurückgesetzt von', e.resetBy||'–'); }
  L.push(line('-'), ` ${T('Zeichen')}: X = ${T('Treffer')}${J?`   2 = ${T('Treffer 2. Schuss')}`:''}   O = ${T('Fehler')}`,
         ...(disc==='Skeet'?[`          ${T('H = Hochhaus · N = Niederhaus')} · ${T('zusammengeschrieben = Doublette')}`]:[]), line('-'), '');
  const sym={'1':'X','2':'2','0':'O'}, skip=new Set(e.skipped||[]);
  const sums=[];
  sq.members.forEach(pid=>{ const p=pById(pid); if(!p) return;
    const name=`${p.startNo}`.padStart(3)+'  '+fullName(p)+`  (${T(akLabel(p))})`;
    if(skip.has(pid)){ L.push(name, '      '+T('nicht angetreten'), ''); sums.push({p, skip:true}); return; }
    const a=t1(pid,r), b=J?t2(pid,r):null, d=(e.detail||{})[pid];
    const tot = J ? `${T('Treffer 1. Schuss')} ${a??'–'} · ${T('Treffer 2. Schuss')} ${b??'–'} · ${T('Punkte')} ${a==null&&b==null?'–':((a||0)+(b||0))*ptsT()}` : `${T('Treffer')} ${a??'–'} / ${M}`;
    L.push(name, '      '+tot);
    if(typeof d==='string' && d.length){
      const lay=netProtLayout((e.layout||{})[pid], d.length); let k=0;
      const cols=lay.map(g=>{ const hd=g.u.map(u=>u.replace(/[·#]/g,' ')).join(' '), val=g.u.map(u=>u.split('').map(()=>sym[d[k++]]||'.').join('')).join(' ');
        const w=Math.max(g.l.length, hd.length, val.length); return [g.l.padEnd(w), hd.padEnd(w), val.padEnd(w)]; });
      // Gruppen nebeneinander, bei Bedarf umbrechen
      for(let i=0;i<cols.length;){ let w=6, j=i; while(j<cols.length && (j===i || w+cols[j][0].length+2<=PROT_W)){ w+=cols[j][0].length+2; j++; }
        const part=cols.slice(i,j); [0,1,2].forEach(x=>{ const s='      '+part.map(c=>c[x]).join('  '); if(s.trim()) L.push(s.replace(/\s+$/,'')); }); i=j; }
    }
    L.push(''); sums.push({p, a, b});
  });
  L.push(line('-'), ' '+T('Übersicht'), line('-'));
  L.push(' '+'Nr'.padStart(3)+'  '+T('Name').padEnd(30)+T('Klasse').padEnd(18)+(J?[T('T1'),T('T2'),T('Punkte')].map(x=>x.padStart(7)).join(''):T('Treffer').padStart(9)));
  sums.forEach(x=>{ const head=' '+String(x.p.startNo).padStart(3)+'  '+fullName(x.p).slice(0,29).padEnd(30)+T(akLabel(x.p)).slice(0,17).padEnd(18);
    if(x.skip) return L.push(head+T('nicht angetreten'));
    L.push(head+(J?[x.a??'–', x.b??'–', x.a==null&&x.b==null?'–':((x.a||0)+(x.b||0))*ptsT()].map(v=>String(v).padStart(7)).join(''):String(x.a??'–').padStart(9))); });
  L.push(line('='), ` ${T('Protokoll erstellt')}: ${dt(Date.now())} · ${T('Turnier-PC')}`, '');
  return L.join('\n');
}
async function netProtocolSave(sq, r, e, kind){
  if(!hasTauri()) return null;
  const text=netProtocol(sq, r, e, kind);   // sofort erzeugen (beim Zurücksetzen vor dem Löschen der Werte)
  const p2=n=>String(n).padStart(2,'0'), d=new Date(), stamp=`${d.getFullYear()}${p2(d.getMonth()+1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
  const name=`Runde${p2(r+1)}_Rotte${p2(sq.number)}${e.stand?'_Stand'+e.stand:''}_${stamp}${kind==='reset'?'_zurueckgesetzt':''}.txt`;
  try{ return await tauri('srv_protocol',{folder:S.name||'Turnier', name, text}); }
  catch(err){ toast(`${I18N.t('Protokoll konnte nicht gespeichert werden')}: ${err}`, true); return null; }
}
"""

for f in sys.argv[1:]:
    s = open(f).read()
    if 'netProtocolSave' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    # Wurffolge mit der Meldung speichern und Protokoll schreiben
    rep("...(stand?{stand}:{}), skipped:skip,", "...(stand?{stand}:{}), ...(m.layout && typeof m.layout==='object' && det?{layout:Object.fromEntries(res.map(x=>[x.pid, netProtLayout(m.layout[x.pid], String(det[x.pid]).length)]))}:{}), skipped:skip,")
    rep("  NET.n++; save();", "  NET.n++; save();\n  { const e=S.netRep[sq.id][r]; netProtocolSave(sq, r, e, 'report').then(p=>{ if(p && S.netRep[sq.id] && S.netRep[sq.id][r]===e){ e.file=p; save(); } }); }")
    # Zurücksetzen: Protokoll mit den gelöschten Werten
    rep("function netClearRound(sq, r){\n", "function netClearRound(sq, r, by){\n  { const e=((S.netRep||{})[sq.id]||{})[r]; if(e) netProtocolSave(sq, r, {...e, resetAt:Date.now(), resetBy:by||I18N.t('Turnier-PC')}, 'reset'); }\n")
    rep("  netClearRound(sq, r);\n  toast(`Rotte ${sq.number}, Runde ${r+1} zurückgesetzt`+(m.by",
        "  netClearRound(sq, r, (m.by?String(m.by).slice(0,60)+' – ':'')+I18N.t('Tablet'));\n  toast(`Rotte ${sq.number}, Runde ${r+1} zurückgesetzt`+(m.by")
    rep("/* ----- Änderung 13: aktive Tablets,", JS.lstrip('\n') + "/* ----- Änderung 13: aktive Tablets,")
    # Setup: Ordner der Protokolle
    rep("""      <div class="row"><span style="width:120px">Port</span><input class="field r" id="sNetPort" """,
        """      <div class="row"><span class="grow">Meldungsprotokolle<div class="muted" style="font-size:13px;word-break:break-all" id="sProtDir">–</div><div class="muted" style="font-size:12px">Nach jeder Meldung wird hier ein Protokoll als Textdatei abgelegt.</div></span></div>
      <div class="row"><span style="width:120px">Port</span><input class="field r" id="sNetPort" """)
    rep("""    $('#sNetNewPin',sh.el).onclick=""", """    if(hasTauri()) tauri('srv_protocol_dir').then(d=>{ const el=$('#sProtDir',sh.el); if(el) el.textContent=d; }).catch(()=>{});
    $('#sNetNewPin',sh.el).onclick=""")
    open(f, 'w').write(s); print(f, 'ok')
