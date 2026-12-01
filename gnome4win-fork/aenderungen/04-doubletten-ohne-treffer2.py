"""Änderung 04 – jagdlich: kein „Treffer 2“ auf Doubletten-Tauben (Skeet-Stände 2, 6, 7 nach DJV IV.7).
Server: Einzelfelder einer jagdlichen Skeet-Runde (15 Tauben) dürfen an den Doubletten-Positionen keine „2“ enthalten.
Client (src/schiri.html): Doubletten-Felder schalten nur Treffer → Fehler → leer; Hinweistext. Setzt 01–03 voraus.
Aufruf: python3 04-doubletten-ohne-treffer2.py <html> [...]"""
import sys

for f in sys.argv[1:]:
    s = open(f).read()
    if 'DJV_DBL' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    rep("'H = Hochhaus · N = Niederhaus','Schülerprogramm']",
        "'H = Hochhaus · N = Niederhaus','Schülerprogramm','Doubletten: Treffer → Fehler → leer']")
    rep("function netDetailOk(det, res, M, J){\n  return res.every(x=>{ const d=det[x.pid]; if(typeof d!=='string' || d.length!==M || !(J?/^[012]+$/:/^[01]+$/).test(d)) return false;",
        "/* jagdliches Skeet (15 Tauben, DJV IV.7): Doubletten auf Stand 2, 6, 7 = Tauben 3–4, 11–14 → dort kein Treffer 2 */\n"
        "const DJV_DBL = [2,3,10,11,12,13];\n"
        "function netDetailOk(det, res, M, J, r){\n"
        "  const dbl = J && M===15 && (isMixed()?roundDisc(r):S.discipline)==='Skeet' ? DJV_DBL : [];\n"
        "  return res.every(x=>{ const d=det[x.pid]; if(typeof d!=='string' || d.length!==M || !(J?/^[012]+$/:/^[01]+$/).test(d)) return false;\n"
        "    if(dbl.some(i=>d[i]==='2')) return false;")
    rep("if(det && !netDetailOk(det, res, M, J))", "if(det && !netDetailOk(det, res, M, J, r))")
    open(f, 'w').write(s); print(f, 'ok')

# Client (Meldeseite) – nur wenn die Datei mitgegeben wird
CLIENT = [
  ("""return `<button type="button" class="tf" data-i="${i}" data-l="${ch}"></button>`;""",
   """return `<button type="button" class="tf" data-i="${i}" data-l="${ch}"${u.length > 1 ? ' data-dbl="1"' : ''}></button>`;"""),
  ("""cyc = ST.jagd ? ['', '1', '2', '0'] : ['', '1', '0'];""",
   """cyc = ST.jagd && !b.dataset.dbl ? ['', '1', '2', '0'] : ['', '1', '0'];   // Doublette: kein zweiter Schuss auf dieselbe Taube"""),
  ("""${discOf(RD) === 'Skeet' ? ' · ' + esc(t('H = Hochhaus · N = Niederhaus')) : ''}</p>""",
   """${ST.jagd && discOf(RD) === 'Skeet' ? ' · ' + esc(t('Doubletten: Treffer → Fehler → leer')) : ''}${discOf(RD) === 'Skeet' ? ' · ' + esc(t('H = Hochhaus · N = Niederhaus')) : ''}</p>"""),
]
