const { standAn } = require('./stand-hilfe.js');   // Tablet am Stand anmelden
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
// Seite schließen und wieder öffnen: bleiben die Eingaben erhalten?
const http = require('http'), fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const app = await b.newPage(); await app.goto('file://' + __R + '/web/index.html');
  await app.evaluate(() => { loadDemo(); S.discipline = 'Skeet'; S.mode = 'sportlich'; S.targets = 25; S.rounds = 3; S.netRep = {}; S.scores = {}; S.netStands = 2; save(); });
  const state = await app.evaluate(() => JSON.stringify(netSnapshot())), pin = '4711';
  const srv = http.createServer((q, r) => {
    if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(fs.readFileSync(__R + '/src-tauri/src/schiri.html')); }
    if (q.url === '/api/tr') { r.writeHead(200); return r.end('{"lang":"de","tr":{}}'); }
    if (q.headers['x-pin'] !== pin) { r.writeHead(401); return r.end('{"error":"pin"}'); }
    if (q.url === '/api/state') { r.writeHead(200); return r.end(state); }
    if (q.url === '/api/hello') { r.writeHead(200); return r.end('{"ok":true,"others":[]}'); }
    if (q.url === '/api/stand') { r.writeHead(200); return r.end('{"ok":true}'); }   // Tablet am Stand anmelden
    r.writeHead(404); r.end(); }).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });   // derselbe Browser auf dem Tablet
  let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(base + '#pin=' + pin); await p.waitForTimeout(600);
  await standAn(p, 'A'); await p.click('.seg.sq [data-sq]:first-child'); await p.waitForTimeout(800);
  console.log('Handler:', await p.evaluate(() => String(document.querySelector('[data-m] .pill').onclick).slice(0, 120)));
  await p.click('[data-m] .pill'); await p.waitForTimeout(300); console.log('nach echtem Klick:', await p.evaluate(() => Object.values(F)[0].join('')), '· Dialog', await p.evaluate(() => (document.querySelector('.dlg') || {}).innerText));
  console.log('Auswahl:', await p.evaluate(() => `SQ ${SQ} RD ${RD} Liste ${document.querySelectorAll('[data-m]').length} Dialog ${!!document.querySelector('.modal')}`));
  const rows = await p.$$('[data-m]'); for (const r of rows.slice(0, 3)) { await r.$eval('.pill', e => e.click()); await p.waitForTimeout(80); }
  await rows[3].$eval('.tf[data-i="0"]', e => e.click());
  await p.waitForTimeout(300); console.log('debug:', await p.evaluate(() => JSON.stringify(Object.values(F).map(a => a.join('')).slice(0, 4)) + ' · Zeile0 Klasse ' + document.querySelector('[data-m]').className + ' · tot ' + document.querySelector('[data-m] .tot').innerText));
  const before = await p.evaluate(() => Object.values(F).flat().filter(x => x).length);
  console.log('eingegeben:', before, 'Felder · Rotte 1, Runde 1, Stand A');
  await p.close();                                           // Seite (Tab) schließen
  p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(base); await p.waitForTimeout(600);           // Adresse ohne PIN neu öffnen
  console.log('neu geöffnet:', await p.evaluate(() => ST ? 'angemeldet' : 'Anmeldeseite (PIN nötig)'));
  await p.fill('#pin', pin); await p.click('#login'); await p.waitForTimeout(600);
  console.log('nach Anmeldung:', await p.evaluate(() => `Stand ${STAND} · Rotte ${sqOf() ? sqOf().number : '-'} · Runde ${RD == null ? '-' : RD + 1} · Felder ${Object.values(F).flat().filter(x => x).length} · gesperrt ${started()} · Schiri-Name „${localStorage.getItem('ref') || ''}“`));
  await p.close();
  // QR-Code erneut scannen
  p = await ctx.newPage(); await p.goto(base + '#pin=' + pin); await p.waitForTimeout(600);
  console.log('per QR neu geöffnet:', await p.evaluate(() => `${ST ? 'angemeldet' : 'nicht angemeldet'} · Felder ${Object.values(F).flat().filter(x => x).length}`));
  // Privater Modus / anderes Gerät = neuer, leerer Browser-Speicher
  const ctx2 = await b.newContext(); const q = await ctx2.newPage(); await q.goto(base + '#pin=' + pin); await q.waitForTimeout(600);
  console.log('anderes Gerät / privater Modus:', await q.evaluate(() => `Felder ${Object.values(F).flat().filter(x => x).length} · Stand ${STAND}`));
  console.log('Fehler:', errs.join(' | ') || 'keine'); srv.close(); await b.close();
})();
