"""Änderung 12 – Warnung vor dem Umschalten, wenn schon Ergebnisse eingetragen sind (nicht verhindern, Abbrechen möglich):
 · Disziplin einer Runde (Mixed, Tab Ergebnisse: Skeet ↔ Trap) – Ergebnisse in dieser Runde (PC oder Tablet)
 · Wertung sportlich ↔ jagdlich (Einstellungen) – Ergebnisse in irgendeiner Runde; Abbrechen setzt den Schalter zurück.
Die Ergebnisse bleiben stehen. Gilt für alle Varianten (reine Oberfläche).
Aufruf: python3 12-warnung-umschalten.py <html> [...]"""
import sys

for f in sys.argv[1:]:
    s = open(f).read()
    if 'resultCount' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    # Hilfsfunktion: wie viele Schützen haben in Runde r (oder in irgendeiner Runde) schon ein Ergebnis
    rep("const pById = id => S.participants.find(p=>p.id===id);",
        """const pById = id => S.participants.find(p=>p.id===id);
/* Anzahl Schützen mit eingetragenem Ergebnis – in Runde r bzw. (r==null) in irgendeiner Runde */
function resultCount(r){
  const has = a => Array.isArray(a) && (r==null ? a.some(v=>v!=null && v!=='') : (a[r]!=null && a[r]!==''));
  return S.participants.filter(p=>has((S.scores||{})[p.id]) || (isJagd() && has((S.scores2||{})[p.id]))).length;   // 2. Schuss nur jagdlich
}
/* Rotten, die Runde r schon über ein Tablet gemeldet haben */
const reportedSquads = r => S.squads.filter(sq=>((S.netRep||{})[sq.id]||{})[r]).map(sq=>sq.number);""")
    # Disziplin einer Runde umschalten (Mixed)
    rep("""  $$('[data-rd]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.rd; if(!S.roundDisc) S.roundDisc=[];""",
        """  $$('[data-rd]').forEach(b=>b.onclick=async()=>{ const i=+b.dataset.rd;
    { const n=resultCount(i), rs=reportedSquads(i), to=roundDisc(i)==='Trap'?'Skeet':'Trap';
      if(n && !await ask(`${I18N.t('Runde')} ${i+1}: ${roundDisc(i)} → ${to}\\n\\n${I18N.t('Für diese Runde sind schon Ergebnisse eingetragen')}: ${n} ${I18N.t('Schützen')}`
        + (rs.length?` (${I18N.t('von Tablets gemeldet')}: ${I18N.t('Rotte')} ${rs.join(', ')})`:'') + `.\\n${I18N.t('Die Ergebnisse bleiben stehen – bitte prüfen, ob sie zur neuen Disziplin passen.')}`, I18N.t('Umstellen'), false)) return; }
    if(!S.roundDisc) S.roundDisc=[];""")
    # Wertung sportlich / jagdlich in den Einstellungen
    rep("""  bindSeg(sh.el,'smode',v=>{ mode=v;""",
        """  bindSeg(sh.el,'smode',async v=>{ if(v===mode) return;
    { const n=resultCount(null);
      if(n && !await ask(`${I18N.t('Wertung')}: ${I18N.t(mode)} → ${I18N.t(v)}\\n\\n${I18N.t('Es sind schon Ergebnisse eingetragen')}: ${n} ${I18N.t('Schützen')}.\\n${I18N.t('Die Ergebnisse bleiben stehen – bitte prüfen, ob sie zur neuen Wertung passen (z. B. Scheiben je Runde, Treffer mit dem 2. Schuss).')}`, I18N.t('Umstellen'), false)){
        $$('[data-seg="smode"] button',sh.el).forEach(x=>x.classList.toggle('on', x.dataset.v===mode)); return; } }
    mode=v;""")
    open(f, 'w').write(s); print(f, 'ok')
