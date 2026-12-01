"""Änderung 39 – Tab „Statistik“: „CSV exportieren“ (gilt für die gewählte Ansicht / Runde / Stand).
Je Schütze: Startnr., Name, Altersklasse, Rotte, Tauben, Treffer (jagdlich: davon 2. Schuss), Fehler, Trefferquote,
dazu die Fehlerquote je Platte (Skeet 1–8, Trap 1–5); letzte Zeile: das ganze Feld. Trennzeichen „;“, UTF-8 mit BOM (Excel).
statCsv(reps) wird auch von „Turnier abschließen“ (Änderung 40) benutzt.
Aufruf: python3 39-statistik-csv.py <html> [...]   (danach i18n/build.py)"""
import sys
JS = r"""
/* ----- Änderung 39: Statistik als CSV ----- */
function statCsv(all){
  const J=isJagd(), discs=[...new Set(all.map(e=>e.disc))].sort(), keysOf=d=>d==='Skeet'?[1,2,3,4,5,6,7,8]:[1,2,3,4,5];
  const num=x=>x==null||x===''?'':Number(x).toLocaleString(I18N.locale,{maximumFractionDigits:1, useGrouping:false});
  const plates=pid=>discs.flatMap(d=>{ const P=stPlates(all.filter(e=>e.disc===d),pid); return keysOf(d).map(k=>P[k]&&P[k].n?num(stPct(P[k].x,P[k].n)):''); });
  const head=['Startnr','Name','Altersklasse','Rotte','Tauben','Treffer',...(J?['davon 2. Schuss']:[]),'Fehler','Trefferquote %',
    ...discs.flatMap(d=>keysOf(d).map(k=>`${d} ${I18N.t('Platte')} ${k} – ${I18N.t('Fehler')} %`))].map(h=>I18N.t(h));
  const line=(c,a,b,c2,d)=>[a,b,c2,d,c.n,c.h,...(J?[c.h2]:[]),c.n-c.h,num(c.q)];
  const rows=stMembers(all).map(m=>({m, c:stCount(all,m.p.id)})).filter(x=>x.c.n).sort((a,b)=>b.c.q-a.c.q)
    .map(({m,c})=>[...line(c,m.p.startNo,fullName(m.p),I18N.t(akLabel(m.p)),m.sq?m.sq.number:''),...plates(m.p.id)]);
  const tot=stCount(all); rows.push([...line(tot,'',I18N.t('Feld (alle Schützen)'),'',''),...plates(null)]);
  return '﻿'+[head,...rows].map(l=>l.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(';')).join('\r\n');
}
"""
for f in sys.argv[1:]:
    s = open(f).read()
    if 'function statCsv' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:100]); s = s.replace(a, b)
    # Knopf rechts in der Filterzeile
    rep("""  h+=`<div><span class="lbl">${esc(standWord())}</span>${seg('stand',[['alle','Alle'],...Array.from({length:netStands()},(_,i)=>[standLetter(i),standLetter(i)])],STV.stand)}</div></div>`;""",
        """  h+=`<div><span class="lbl">${esc(standWord())}</span>${seg('stand',[['alle','Alle'],...Array.from({length:netStands()},(_,i)=>[standLetter(i),standLetter(i)])],STV.stand)}</div><div style="margin-left:auto;align-self:flex-end"><button type="button" class="btn small" id="stCsv" title="${esc(I18N.t('Statistik der gewählten Ansicht als CSV-Datei (Excel)'))}">${esc(I18N.t('CSV exportieren'))}</button></div></div>`;""")
    rep("  const s=$('#stPid',v); if(s) s.onchange=()=>{ STV.pid=s.value; go(); };",
        "  const s=$('#stPid',v); if(s) s.onchange=()=>{ STV.pid=s.value; go(); };\n  { const c=$('#stCsv',v); if(c) c.onclick=()=>download(`${I18N.t('statistik')}-${(S.name||'turnier').replace(/\\W+/g,'_')}.csv`, statCsv(stScope(statReps())), 'text/csv'); }")
    a = "/* ----- Änderung 13: aktive Tablets"
    assert s.count(a) == 1, f
    s = s.replace(a, JS.lstrip('\n') + a)
    open(f, 'w').write(s); print(f, 'ok')
