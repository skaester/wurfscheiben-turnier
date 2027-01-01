// Änderung 53: Tab „Meldungen“ bei jagdlicher Wertung – kein falsches „korrigiert“ bei T2 „–“ gegen gemeldet 0; Anzeige je Eingabeart
const __R = require('path').resolve(__dirname, '..');
const { chromium } = require('playwright');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = []; let bad = 0;
  const check = (n, ist, soll) => { const ok = JSON.stringify(ist) === JSON.stringify(soll); if (!ok) bad++; console.log(ok ? 'ok     ' : 'FEHLER ', n + ':', JSON.stringify(ist), ok ? '' : '≠ ' + JSON.stringify(soll)); };
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __R + '/web/index.html'); await p.waitForTimeout(400);
  const zeig = (entry, t1, t2, det) => p.evaluate(([entry, t1, t2, det]) => { loadDemo(); S.discipline = 'Trap'; S.mode = 'jagdlich'; S.targets = 15; S.rounds = 2; S.jagdEntry = entry;
    const sq = S.squads.find(s => s.members.length), pid = sq.members[0]; S.scores = { [pid]: [t1, null] }; S.scores2 = t2 == null ? {} : { [pid]: [t2, null] };
    S.netRep = { [sq.id]: { 0: { at: Date.now(), by: 'Test', stand: 'A', skipped: [], detail: { [pid]: det } } } };
    S.meld = { sq: sq.id, r: 0 }; S.tab = 'meldungen'; save(); render();
    const row = document.querySelector('.mrow'); return [row.querySelector('.tot b').textContent + row.querySelector('.tot small').textContent, (row.querySelector('.corr') || {}).textContent || ''];
  }, [entry, t1, t2, det]);
  const d15 = '1'.repeat(15);                    // 15 × Treffer 1. Schuss (wie eine sportlich gemeldete Runde)
  const d = '1'.repeat(11) + '222' + '0';        // 11 / 3
  check('T2 am PC leer, gemeldet 0 → nicht korrigiert', await zeig('t12', 15, null, d15), ['15/ –', '']);
  check('gleich, Eingabe gesamt', await zeig('sum', 15, null, d15), ['15/ davon 0', '']);
  check('11/3 gemeldet, gleich', await zeig('sum', 11, 3, d), ['14/ davon 3', '']);
  check('am PC geändert (t12)', await zeig('t12', 12, 2, d), ['12/ 2', 'am Turnier-PC korrigiert: 12 / 2 (gemeldet 11 / 3)']);
  check('am PC geändert (gesamt)', await zeig('sum', 12, 2, d), ['14/ davon 2', 'am Turnier-PC korrigiert: 14 / davon 2 (gemeldet 14 / davon 3)']);
  console.log(bad ? 'FEHLER in ' + bad + ' Prüfungen' : 'alle Prüfungen ok');
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
