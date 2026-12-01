"""Änderung 14 – Tablet erfährt, wenn am Turnier-PC für eine Rotte/Runde schon Ergebnisse eingetragen sind.
Oberfläche: Freigabe je Rotte `pc: {runde: anzahl}` (nur Runden, die noch nicht per Tablet gemeldet sind) + Texte in REF_STR.
Client (src/schiri.html): Runde markiert, Hinweis über der Liste, Rückfrage beim ersten Feld. Setzt 05 voraus.
Aufruf: python3 14-pc-ergebnisse-am-tablet.py <html> [...]"""
import sys

NEW = ['am Turnier-PC schon Ergebnisse eingetragen', 'Am Turnier-PC sind für diese Runde schon Ergebnisse eingetragen',
       'Beim Melden müssen die Werte übereinstimmen, sonst wird die Meldung abgelehnt.']

for f in sys.argv[1:]:
    s = open(f).read()
    if 'pcEntered' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    rep("function netSnapshot(){", """/* je Runde: wie viele Schützen der Rotte haben am PC schon ein Ergebnis (nur Runden, die nicht per Tablet gemeldet sind) */
function pcEntered(sq){
  const o={}, rep=(S.netRep||{})[sq.id]||{}, v=(a,r)=>Array.isArray(a) && a[r]!=null && a[r]!=='';
  allRounds().forEach(r=>{ if(rep[r]) return; const n=sq.members.filter(pid=>v((S.scores||{})[pid],r) || (isJagd() && v((S.scores2||{})[pid],r))).length; /* 2. Schuss nur jagdlich */ if(n) o[r]=n; });
  return o;
}
function netSnapshot(){""")
    rep("reported: Object.fromEntries(Object.entries((S.netRep||{})[s.id]||{})", "pc: pcEntered(s), reported: Object.fromEntries(Object.entries((S.netRep||{})[s.id]||{})")
    rep("const REF_STR = [", "const REF_STR = [" + ','.join(repr(x) for x in NEW) + ',')
    open(f, 'w').write(s); print(f, 'ok')
