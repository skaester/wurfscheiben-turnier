const { standAn } = require('./stand-hilfe.js');   // Tablet am Stand anmelden
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
// Echte Oberfläche + Meldeseite über einen Test-Server: am „Turnier-PC“ Ergebnisse eintragen, Tablet reagiert
const http = require('http'), fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const app = await b.newPage(); await app.goto('file://' + __R + '/web/index.html');
  await app.evaluate(() => { loadDemo(); S.discipline = 'Skeet'; S.mode = 'sportlich'; S.targets = 25; S.rounds = 3; S.netRep = {}; S.scores = {}; S.scores2 = {}; S.netStands = 2; save(); });
  let state = await app.evaluate(() => JSON.stringify(netSnapshot()));
  const srv = http.createServer((q, r) => {
    if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(fs.readFileSync(__R + '/src-tauri/src/schiri.html')); }
    if (q.url === '/api/tr') { r.writeHead(200); return r.end('{"lang":"de","tr":{}}'); }
    if (q.url === '/api/state') { r.writeHead(200); return r.end(state); }
    if (q.url === '/api/hello') { r.writeHead(200); return r.end('{"ok":true,"others":[]}'); }
    if (q.url === '/api/stand') { r.writeHead(200); return r.end('{"ok":true}'); }   // Tablet am Stand anmelden
    r.writeHead(404); r.end(); }).listen(0);
  const p = await (await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/#pin=1234`); await p.waitForTimeout(500);
  await standAn(p, 'A'); await p.click('.seg.sq [data-sq]:first-child'); await p.waitForTimeout(200);
  // Turnier-PC trägt für Rotte 1, Runde 2 drei Schützen ein
  await app.evaluate(() => { S.squads[0].members.slice(0, 3).forEach(id => (S.scores[id] = [])[1] = 22); save(); });
  state = await app.evaluate(() => JSON.stringify(netSnapshot()));
  console.log('Freigabe Rotte 1 pc:', JSON.stringify(JSON.parse(state).squads[0].pc));
  await p.waitForTimeout(5800);
  console.log('Runde 2 markiert:', await p.$eval('[data-rd="1"]', e => e.classList.contains('pc') + ' · ' + e.title));
  await p.click('[data-rd="1"]'); await p.waitForTimeout(200);
  console.log('Hinweis:', (await p.$eval('.warn', e => e.innerText)).replace(/\n/g, ' | '));
  const dlg = () => p.evaluate(() => { const d = document.querySelector('.dlg'); return d ? d.innerText.replace(/\n+/g, ' | ') : 'kein Dialog'; });
  await p.click('[data-m] .tf[data-i="0"]'); await p.waitForTimeout(200); console.log('erstes Feld →', await dlg());
  await p.click('.modal [data-r="0"]'); await p.waitForTimeout(150); console.log('  Abbrechen → Feld gesetzt:', await p.evaluate(() => Object.values(F)[0][0] !== ''), '· gesperrt:', await p.evaluate(() => started()));
  await p.click('[data-m] .tf[data-i="0"]'); await p.waitForTimeout(150); await p.click('.modal [data-r="1"]'); await p.waitForTimeout(150);
  console.log('  Trotzdem → Feld:', await p.evaluate(() => Object.values(F)[0][0]), '· gesperrt:', await p.evaluate(() => started()));
  await p.click('[data-m] .tf[data-i="1"]'); await p.waitForTimeout(150); console.log('zweites Feld →', await dlg());
  await p.screenshot({ path: __O + '/pc-hinweis.png' });
  // Runde 1 ohne PC-Ergebnisse: keine Rückfrage (über „alle ✓“ in neuer Seite)
  console.log('Runde 1 markiert:', await p.$eval('[data-rd="0"]', e => e.classList.contains('pc')));
  console.log('Fehler:', errs.join(' | ') || 'keine'); srv.close(); await b.close();
})();
