// Änderung 27: Tab Meldungen – nach dem Zurücksetzen einer Runde ist sie in der Rundenleiste wieder weiß (für die gewählte Rotte),
// auch wenn eine andere Rotte dieselbe Runde gemeldet hat
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __R + '/web/index.html'); await p.waitForTimeout(400);
  await p.evaluate(() => { loadDemo(); S.rounds = 4; S.scores = {}; S.scores2 = {}; const [a, b2] = S.squads.filter(s => s.members.length);
    const rep = sq => ({ at: Date.now(), by: 'Test', stand: 'A', skipped: [] });
    S.netRep = { [a.id]: { 0: rep(a), 1: rep(a), 2: rep(a) }, [b2.id]: { 0: rep(b2), 1: rep(b2) } };
    S.meld = { sq: a.id, r: 0 }; S.tab = 'meldungen'; save(); render(); });
  const bar = () => p.evaluate(() => { const rd = [...document.querySelectorAll('[data-mr]')].filter(x => x.textContent.trim()).map(x => x.textContent.trim() + (x.classList.contains('rep') ? '✓' : '·')).join(' ');
    const sq = [...document.querySelectorAll('[data-ms]')].filter(x => x.textContent.trim()).map(x => x.textContent.trim() + (x.classList.contains('rep') ? '✓' : '·')).join(' ');
    return `Runden (Rotte ${S.squads.find(s => s.id === S.meld.sq).number}): ${rd} | Rotten (Runde ${S.meld.r + 1}): ${sq} | ${document.querySelector('.sub, .hsub, header p, #view p')?.textContent || ''}`; });
  console.log('vorher:            ', await bar());
  await p.evaluate(() => { const a = S.squads.filter(s => s.members.length)[0]; netClearRound(a, 1); netClearRound(a, 2); });
  await p.waitForTimeout(200);
  console.log('Rotte 1 R2+R3 zurück:', await bar());
  await p.evaluate(() => { S.meld = { sq: S.squads.filter(s => s.members.length)[1].id, r: 1 }; save(); render(); });
  console.log('Rotte 2 gewählt:   ', await bar());
  await p.screenshot({ path: __O + '/meldungen-zurueckgesetzt.png', clip: { x: 0, y: 0, width: 1280, height: 330 } });
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
