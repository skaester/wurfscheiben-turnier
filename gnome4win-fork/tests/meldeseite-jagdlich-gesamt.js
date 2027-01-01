const { standAn } = require('./stand-hilfe.js');   // Tablet am Stand anmelden
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');
require('fs').mkdirSync(__O, { recursive: true });
// Änderung 51: Meldeseite übernimmt die jagdliche Eingabeart des Turnier-PCs („Treffer 1 / Treffer 2“ oder „gesamt / davon 2. Schuss“)
const http = require('http'), fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = []; let bad = 0;
  const check = (n, ist, soll) => { const ok = JSON.stringify(ist) === JSON.stringify(soll); if (!ok) bad++; console.log(ok ? 'ok     ' : 'FEHLER ', n + ':', JSON.stringify(ist), ok ? '' : '≠ ' + JSON.stringify(soll)); };
  const app = await b.newPage(); await app.goto('file://' + __R + '/web/index.html');
  let state, sent = null;
  const snap = async entry => { state = await app.evaluate(e => { loadDemo(); S.discipline = 'Trap'; S.mode = 'jagdlich'; S.targets = 15; S.rounds = 4; S.jagdEntry = e; S.netRep = {}; S.scores = {}; S.scores2 = {}; S.netStands = 2; save(); return JSON.stringify(netSnapshot()); }, entry); };
  const srv = http.createServer((q, r) => { let body = ''; q.on('data', d => body += d); q.on('end', () => {
    if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(fs.readFileSync(__R + '/src-tauri/src/schiri.html')); }
    if (q.url === '/api/tr') { r.writeHead(200); return r.end('{"lang":"de","tr":{}}'); }
    if (q.url === '/api/state') { r.writeHead(200); return r.end(state); }
    if (q.url === '/api/submit') { sent = JSON.parse(body); r.writeHead(200); return r.end('{"ok":true}'); }
    if (q.url === '/api/stand' || q.url === '/api/hello') { r.writeHead(200); return r.end('{"ok":true,"others":[],"locks":[]}'); }
    r.writeHead(404); r.end(); }); }).listen(0);
  const lauf = async entry => {
    await snap(entry); check(`Zustand jsum (${entry})`, JSON.parse(state).jsum, entry === 'sum');
    const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${srv.address().port}/#pin=1234`); await p.waitForTimeout(500);
    await standAn(p, 'A'); await p.click('.seg.sq [data-sq]:first-child'); await p.click('[data-rd="0"]'); await p.waitForTimeout(200);
    // 1. Schütze: 11 × Treffer 1. Schuss, 3 × Treffer 2. Schuss, 1 × Fehler  (Antippen: 1× = 1., 2× = 2., 3× = Fehler)
    const row = p.locator('[data-m]').first();
    for (let i = 0; i < 15; i++) { const n = i < 11 ? 1 : i < 14 ? 2 : 3; for (let k = 0; k < n; k++) await row.locator(`.tf[data-i="${i}"]`).click(); }
    const tot = await row.locator('.tot').innerText();
    await p.screenshot({ path: `${__O}/jagdlich-${entry}.png` }); await ctx.close(); return tot.replace(/\s+/g, ' ').trim();
  };
  check('Treffer 1 / Treffer 2', await lauf('t12'), '11/ 3');
  check('gesamt / davon 2. Schuss', await lauf('sum'), '14/ davon 3');
  console.log(bad ? 'FEHLER in ' + bad + ' Prüfungen' : 'alle Prüfungen ok');
  console.log('Fehler:', errs.join(' | ') || 'keine'); srv.close(); await b.close();
})();
