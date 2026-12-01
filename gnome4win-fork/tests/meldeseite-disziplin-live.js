const { standAn } = require('./stand-hilfe.js');   // Tablet am Stand anmelden
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
// Echte Oberfläche (Mixed) + Meldeseite über einen Test-Server; am „Turnier-PC“ die Disziplin umschalten
const http = require('http'), fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const app = await b.newPage(); await app.goto('file://' + __R + '/web/index.html');
  await app.evaluate(() => { loadDemo(); S.discipline = 'Mixed'; S.mode = 'sportlich'; S.targets = 25; S.rounds = 4; S.roundDisc = ['Skeet', 'Trap', 'Skeet', 'Trap']; S.netRep = {}; S.scores = {}; S.netStands = 2; save(); S.tab = 'ergebnisse'; render(); });
  let state = await app.evaluate(() => JSON.stringify(netSnapshot()));
  const srv = http.createServer((q, r) => {
    if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(fs.readFileSync(__R + '/src-tauri/src/schiri.html')); }
    if (q.url === '/api/tr') { r.writeHead(200); return r.end('{"lang":"de","tr":{}}'); }
    if (q.url === '/api/state') { r.writeHead(200); return r.end(state); }
    if (q.url === '/api/stand') { r.writeHead(200); return r.end('{"ok":true}'); }   // Tablet am Stand anmelden
    r.writeHead(404); r.end(); }).listen(0);
  const p = await (await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/#pin=1234`); await p.waitForTimeout(500);
  await standAn(p, 'A'); await p.click('.seg.sq [data-sq]:first-child'); await p.click('[data-rd="1"]'); await p.waitForTimeout(200);
  const info = () => p.evaluate(() => `${document.querySelector('h2').textContent} · Gruppen ${[...document.querySelector('.tg').querySelectorAll('.gl')].map(x => x.textContent).slice(0, 3).join(',')}… · Tafel „${document.querySelector('.sign').innerText.replace(/\n/g, ' ')}“`);
  console.log('vorher:          ', await info());
  // Turnier-PC: Runde 2 im Tab Ergebnisse auf Skeet umschalten (Klick auf die Runde wie am PC)
  const flip = async i => { await app.evaluate(i => { const b = document.querySelector(`[data-rd="${i}"]`); b.click(); }, i); state = await app.evaluate(() => JSON.stringify(netSnapshot())); };
  await flip(1); await p.waitForTimeout(5800);
  console.log('PC: R2 → Skeet:  ', await info(), '· Hinweis:', await p.evaluate(() => (document.querySelector('.toast') || {}).textContent));
  if (!/Skeet/.test(await info())) console.log('FEHLER: Umschalten auf Skeet kam nicht an');
  // Runde begonnen, dann erneut umschalten
  await p.click('[data-m] .tf[data-i="0"]'); await p.click('[data-m] .tf[data-i="1"]'); await p.click('[data-m] .tf[data-i="1"]');
  await flip(1); await p.waitForTimeout(5800);
  console.log('begonnen, → Trap:', await info(), '· Dialog:', await p.evaluate(() => (document.querySelector('.dlg') || {}).innerText?.replace(/\n+/g, ' | ')));
  console.log('  Eingaben erhalten:', await p.evaluate(() => Object.values(F)[0].slice(0, 3).join(',')), '· gesperrt:', await p.evaluate(() => started()));
  await p.screenshot({ path: __O + '/disc-geaendert.png' });
  const ist = await p.evaluate(() => discOf(RD) + ' / Eingabe ' + Object.values(F)[0][0]);
  if (ist !== 'Trap / Eingabe 1') console.log('FEHLER: Disziplin bzw. Eingabe nicht wie erwartet –', ist);
  console.log('Fehler:', errs.join(' | ') || 'keine'); srv.close(); await b.close();
})();
