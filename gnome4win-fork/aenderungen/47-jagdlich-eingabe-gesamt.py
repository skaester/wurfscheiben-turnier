"""Änderung 47 – Jagdlich: Eingabe wahlweise als „Treffer gesamt / davon 2. Schuss“.
Bisher werden je Runde „Treffer 1“ (1. Schuss) und „Treffer 2“ (2. Schuss) eingetragen. Neu gibt es in den Einstellungen
(Tab Turnier, nur jagdlich) die Wahl „Eingabe: Treffer 1 / Treffer 2“ oder „Treffer gesamt / davon 2. Schuss“
(z. B. 15 Treffer, davon 4 mit dem 2. Schuss). Gespeichert wird weiter Treffer 1 / Treffer 2 (S.scores / S.scores2),
Wertung, Gleichstand (DJV IV.8), Statistik, CSV und Tablet-Meldungen bleiben damit unverändert.
Die Einstellung steht in S.jagdEntry ('t12' = bisher, 'sum' = gesamt/davon) und gilt für das Tab Ergebnisse,
die kleinen Zahlen in den Ranglisten und den Druck.
Aufruf: python3 47-jagdlich-eingabe-gesamt.py <html> [...]   (danach i18n/build.py)"""
import sys
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if 'const jSum = ' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)

    # --- Hilfsfunktionen ---------------------------------------------------------------------------------
    rep("const t2 = (pid,i) => rawScore(S.scores2||{},pid,i);\n",
        """const t2 = (pid,i) => rawScore(S.scores2||{},pid,i);
/* Änderung 47: jagdliche Eingabe „Treffer gesamt / davon 2. Schuss“ (S.jagdEntry='sum') statt „Treffer 1 / Treffer 2“ */
const jSum = () => S.jagdEntry==='sum';
const tSum = (pid,i) => { const a=t1(pid,i), b=t2(pid,i); return a===null && b===null ? null : (a||0)+(b||0); };
/* kleine Zahlen unter dem Rundenwert / im Druck: „T1 / T2“ bzw. „gesamt / davon 2.“ */
const jPair = (pid,i,sep) => jSum() ? `${tSum(pid,i)??0}${sep}${t2(pid,i)??0}` : `${t1(pid,i)??0}${sep}${t2(pid,i)??0}`;
const jPairLbl = () => jSum() ? 'Treffer gesamt / davon 2. Schuss' : 'Treffer 1 / Treffer 2';
""")
    # Markierung zu hoher Werte: Feld „gesamt“ wie Treffer 1, Feld „davon“ wie Treffer 2
    rep("function overMsg(pid,i,k){\n", "function overMsg(pid,i,k){\n  k = k==='s' ? '1' : k==='d' ? '2' : k;   /* Änderung 47 */\n")

    # --- Tab Ergebnisse: Eingabefelder -------------------------------------------------------------------
    a = s.index('? `<div class="dual"><label title="Treffer 1 (1. Schuss)">T1')
    e = s.index('</label></div>`', a) + len('</label></div>`')
    old = s[a:e]
    new = ('? (jSum() ? `<div class="dual"><label title="Treffer gesamt">Σ <input class="sc${overMsg(p.id,i,\'s\')?\' over\':\'\'}" type="number" min="0" max="${maxT()}" inputmode="numeric" data-p="${p.id}" data-r="${i}" data-k="s" value="${tSum(p.id,i)??\'\'}" aria-label="Runde ${i+1} Treffer gesamt">${ovHTML(p.id,i,\'s\')}</label>'
           '<label title="davon mit dem 2. Schuss">2. <input class="sc t2${overMsg(p.id,i,\'d\')?\' over\':\'\'}" type="number" min="0" max="${maxT()}" inputmode="numeric" data-p="${p.id}" data-r="${i}" data-k="d" value="${t2(p.id,i)??\'\'}" aria-label="Runde ${i+1} davon mit dem 2. Schuss">${ovHTML(p.id,i,\'d\')}</label></div>`\n          : '
           + old[2:] + ')')
    s = s[:a] + new + s[e:]

    rep("""      if(isJagd()){
        const other = k==='2' ? t1(pid,r) : t2(pid,r);""",
        """      if(isJagd() && (k==='s' || k==='d')){   /* Änderung 47: gesamt / davon 2. Schuss → Treffer 1 / Treffer 2 */
        const pair=$$(`.sc[data-p="${pid}"][data-r="${r}"]`, v), A=S.scores[pid]||(S.scores[pid]=[]), B=S.scores2[pid]||(S.scores2[pid]=[]);
        const sum=tSum(pid,r), b0=t2(pid,r);
        let na, nb;
        if(k==='s'){ nb=b0; na = n===null ? null : n-(nb||0); if(n===null) nb=null; }
        else { nb=n; na = sum===null ? null : sum-(n||0); }
        if(na!==null && na<0){ pair.forEach(x=>x.classList.add('bad')); return; }   /* davon > gesamt: erst beim Verlassen melden (Tippen von „15“ geht über „1“) */
        pair.forEach(x=>x.classList.remove('bad'));
        A[r]=na; B[r]=nb;
        if(k==='s' && n===null){ const d=pair.find(x=>x.dataset.k==='d'); if(d) d.value=''; }
        save(); updateDerived(); markOver(pid,r); return;
      }
      if(isJagd()){
        const other = k==='2' ? t1(pid,r) : t2(pid,r);""")
    rep("""    inp.onchange=()=>{ if(!inp.classList.contains('bad')) return;
      const pid=inp.dataset.p, r=+inp.dataset.r; const v=inp.dataset.k==='2'?t2(pid,r):t1(pid,r);
      inp.value = v??'';""",
        """    inp.onchange=()=>{ if(!inp.classList.contains('bad')) return;
      const pid=inp.dataset.p, r=+inp.dataset.r, kk=inp.dataset.k; const v=kk==='2'||kk==='d'?t2(pid,r):kk==='s'?tSum(pid,r):t1(pid,r);
      if((kk==='s'||kk==='d') && inp.value.trim()!=='' && +inp.value<=maxT()) toast(I18N.t('„davon 2. Schuss“ darf nicht größer sein als „Treffer gesamt“'),true);
      inp.value = v??'';""")

    rep("""Je Runde: <b>T1</b> = Treffer mit dem 1. Schuss, <b>T2</b> = Treffer mit dem 2. Schuss (zusammen max. ${maxT()}).""",
        """Je Runde: ${jSum()?`<b>Σ</b> = alle Treffer (max. ${maxT()}), <b>2.</b> = davon mit dem 2. Schuss.`:`<b>T1</b> = Treffer mit dem 1. Schuss, <b>T2</b> = Treffer mit dem 2. Schuss (zusammen max. ${maxT()}).`}""")

    # --- Ranglisten und Druck ----------------------------------------------------------------------------
    rep("<span class=\"rsub\">${t1(r.p.id,ri)??0} / ${t2(r.p.id,ri)??0}</span>", "<span class=\"rsub\">${jPair(r.p.id,ri,' / ')}</span>")
    rep("J ? `${v} (${t1(r.p.id,k)??0}/${t2(r.p.id,k)??0})` : v", "J ? `${v} (${jPair(r.p.id,k,'/')})` : v")
    rep("return J ? (a==null&&b==null?'-':`${a??'-'}/${b??'-'}${bad}`)", "return J ? (a==null&&b==null?'-':jSum()?`${tSum(p.id,i)}/${b??'-'}${bad}`:`${a??'-'}/${b??'-'}${bad}`)")
    rep("je Taube (klein: Treffer 1 / Treffer 2)", "je Taube (klein: ${jPairLbl()})", 3)

    # --- Einstellungen (Tab Turnier, nur jagdlich) -------------------------------------------------------
    rep("""<div class="row jagdopt" style="${S.mode==='jagdlich'?'':'display:none'}"><span class="grow muted" style="font-size:14px;color:var(--label2)" id="sPtsInfo"></span></div>""",
        """<div class="row jagdopt" style="${S.mode==='jagdlich'?'':'display:none'}"><span class="grow muted" style="font-size:14px;color:var(--label2)" id="sPtsInfo"></span></div>
      <div class="row jagdopt" style="${S.mode==='jagdlich'?'':'display:none'}"><span class="grow">Eingabe<div class="muted" style="font-size:13px">Tab Ergebnisse · die Wertung bleibt gleich</div></span>${segHTML('sjentry',[['t12','Treffer 1 / Treffer 2'],['sum','gesamt / davon 2. Schuss']],jSum()?'sum':'t12')}</div>""")
    rep("S.djvPts = ptsSel==='1' ? 1 : 5;", "S.djvPts = ptsSel==='1' ? 1 : 5; S.jagdEntry = entrySel;")
    rep("  let ptsSel=String(ptsT());\n", "  let ptsSel=String(ptsT());\n  let entrySel=jSum()?'sum':'t12'; bindSeg(sh.el,'sjentry',v=>entrySel=v);   /* Änderung 47 */\n")
    rep("Jagdlich: Pro Runde werden zusätzlich die Treffer mit dem 2. Schuss („Treffer 2“) erfasst;",
        "Jagdlich: Pro Runde werden zusätzlich die Treffer mit dem 2. Schuss erfasst – als „Treffer 1 / Treffer 2“ oder als „Treffer gesamt / davon 2. Schuss“;")

    open(f, 'w', encoding='utf-8').write(s)
    print(f, 'umgestellt')
