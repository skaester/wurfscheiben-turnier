const { standAn } = require('./stand-hilfe.js');   // Tablet am Stand anmelden
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
const http = require('http'), fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const app = await b.newPage(); await app.goto('file://' + __R + '/web/index.html');
  const snap = async (lang, disc) => {
    await app.evaluate(l => localStorage.setItem('wurfscheiben-turnier-v1-lang', l), lang); await app.reload(); await app.waitForTimeout(300);
    return app.evaluate(d => { loadDemo(); S.mode = 'sportlich'; S.discipline = d; S.targets = 25; S.rounds = 3; S.netRep = {}; S.netStands = 3; S.scores = {}; return JSON.stringify(netSnapshot()); }, disc);
  };
  const srvText = async lang => { await app.evaluate(l => localStorage.setItem('wurfscheiben-turnier-v1-lang', l), lang); await app.reload(); await app.waitForTimeout(300);
    return app.evaluate(() => { loadDemo(); S.netStands = 3; openSettings(); return new Promise(r => setTimeout(() => r(document.getElementById('sStandPrev').textContent + ' | ' + standWord()), 300)); }); };
  console.log('Setup DE:', await srvText('de')); console.log('Setup EN:', await srvText('en'));
  let state = '';
  const srv = http.createServer((q, r) => {
    if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(fs.readFileSync(__R + '/src-tauri/src/schiri.html')); }
    if (q.url === '/api/tr') { r.writeHead(200); const j = JSON.parse(state); return r.end(JSON.stringify({ lang: j.lang, tr: j.tr })); }
    if (q.url === '/api/state') { r.writeHead(200); return r.end(state); }
    if (q.url === '/api/stand') { r.writeHead(200); return r.end('{"ok":true}'); }   // Tablet am Stand anmelden
    r.writeHead(404); r.end();
  }).listen(0);
  for (const [lang, disc] of [['en', 'Skeet'], ['en', 'Trap'], ['de', 'Trap']]) {
    state = await snap(lang, disc);
    const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${srv.address().port}/#pin=1234`); await p.waitForTimeout(500);
    const pre = await p.$eval('.status h1', e => e.textContent);
    await standAn(p, 'B'); await p.click('[data-sq]:nth-child(1)'); await p.waitForTimeout(200);
    const r = await p.evaluate(() => ({ labels: [...document.querySelectorAll('.lbl')].map(x => x.firstChild.textContent).join(' / '), h2: document.querySelector('h2').textContent, group1: document.querySelector('.gl').textContent, theme: document.querySelector('#theme button').title, bar: document.querySelector('#prog').textContent, discard: document.querySelector('#send').textContent }));
    console.log(`${lang} ${disc}: Hinweis „${pre}“ · ${r.labels} · ${r.h2} · erste Gruppe „${r.group1}“ · ${r.theme} · ${r.bar} · ${r.discard}`);
    if (lang === 'en' && disc === 'Skeet') await p.screenshot({ path: __O + '/englisch.png' });
    await ctx.close();
  }
  console.log('Fehler:', errs.join() || 'keine'); srv.close(); await b.close();
})();
