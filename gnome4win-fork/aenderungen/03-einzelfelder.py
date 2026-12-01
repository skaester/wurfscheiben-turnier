"""Änderung 03 – Eingabe je Taube auf dem Client (Tablet): Freigabe um Disziplin je Runde und Schülerkennzeichen erweitert,
Meldungen dürfen die Einzelfelder mitschicken (`detail: {pid: "1102…"}`: 1 = Treffer bzw. Treffer 1, 2 = Treffer 2, 0 = Fehler).
Sie werden geprüft (Länge = Scheiben je Runde, Summen passen) und in S.netRep[rotte][runde].detail aufbewahrt. Setzt 01/02 voraus."""
import sys

NEW_REF = ['Stand', 'St.', 'Fehler', 'alle ✓', 'Die übrigen Felder als Treffer markieren',
  'Feld antippen: Treffer → Fehler → leer', 'Feld antippen: Treffer 1. Schuss → Treffer 2. Schuss → Fehler → leer',
  'H = Hochhaus · N = Niederhaus', 'Schülerprogramm']

for f in sys.argv[1:]:
    s = open(f).read()
    if 'detail:' in s and 'netDetailOk' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    # Texte der Meldeseite
    rep("'zurückgesetzt – wieder offen']", "'zurückgesetzt – wieder offen'," + ",".join(repr(x) for x in NEW_REF) + "]")
    # Freigabe: Disziplin je Runde (immer), Schülerkennzeichen (Schülerprogramm Skeet)
    rep("    discs: allRounds().map(i=>isMixed()?roundDisc(i):''),",
        "    discs: allRounds().map(i=>isMixed()?roundDisc(i):''),\n    disc: allRounds().map(i=>isMixed()?roundDisc(i):S.discipline),")
    rep("return p && {id:p.id, nr:p.startNo, name:fullName(p), ak:I18N.t(akLabel(p))}; }).filter(Boolean) })) };",
        "return p && {id:p.id, nr:p.startNo, name:fullName(p), ak:I18N.t(akLabel(p)), sch:akKey(p)==='S'}; }).filter(Boolean) })) };")
    # Einzelfelder prüfen und aufbewahren
    rep("  const diff=res.filter(x=>{",
        "  const det=(m.detail && typeof m.detail==='object') ? m.detail : null;\n"
        "  if(det && !netDetailOk(det, res, M, J)) return no('Die Einzelergebnisse passen nicht zur Summe – bitte die Seite neu laden');\n"
        "  const diff=res.filter(x=>{")
    rep("  (S.netRep[sq.id]||(S.netRep[sq.id]={}))[r]={at:Date.now(), by:String(m.by||'').slice(0,60), skipped:skip};",
        "  (S.netRep[sq.id]||(S.netRep[sq.id]={}))[r]={at:Date.now(), by:String(m.by||'').slice(0,60), skipped:skip, ...(det?{detail:Object.fromEntries(res.map(x=>[x.pid, String(det[x.pid])]))}:{})};")
    rep("function netApply(m){\n",
        "/* Einzelfelder: je Schütze genau M Zeichen 0/1(/2 jagdlich), Summen = gemeldete Treffer */\n"
        "function netDetailOk(det, res, M, J){\n"
        "  return res.every(x=>{ const d=det[x.pid]; if(typeof d!=='string' || d.length!==M || !(J?/^[012]+$/:/^[01]+$/).test(d)) return false;\n"
        "    const c=k=>d.split('').filter(ch=>ch===k).length; return c('1')===x.t1 && (!J || c('2')===x.t2); });\n}\n"
        "function netApply(m){\n")
    open(f, 'w').write(s); print(f, 'ok')
