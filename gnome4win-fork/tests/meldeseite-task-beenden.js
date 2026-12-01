const { standAn } = require('./stand-hilfe.js');   // Tablet am Stand anmelden
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
// Browser hart beenden: Wiederherstellung aus IndexedDB bzw. vom Turnier-PC (Test-Server verhält sich wie netz.rs)
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { chromium } = require('playwright');
(async () => {
  const b0 = require(__dirname + '/demo-hook.js')(await chromium.launch());
  const app = await b0.newPage(); await app.goto('file://' + __R + '/web/index.html');
  await app.evaluate(() => { loadDemo(); S.discipline = 'Skeet'; S.mode = 'sportlich'; S.targets = 25; S.rounds = 3; S.netRep = {}; S.scores = {}; S.scores2 = {}; S.netStands = 2; save(); });
  const state = await app.evaluate(() => JSON.stringify(netSnapshot())); await b0.close();
  let MODE = 'beide'; const drafts = {};
  const srv = http.createServer((q, r) => {
    if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(fs.readFileSync(__R + '/src-tauri/src/schiri.html')); }
    if (q.url === '/api/tr') { r.writeHead(200); return r.end('{"lang":"de","tr":{}}'); }
    if (q.url === '/api/state') { r.writeHead(200); return r.end(state); }
    if (q.url === '/api/hello') { let body = ''; q.on('data', c => body += c); q.on('end', () => { const v = JSON.parse(body); const mine = drafts[v.id] || null;
      if (MODE !== 'idb') { if (v.draft === null) delete drafts[v.id]; else if (v.draft) drafts[v.id] = v.draft; }
      r.writeHead(200); r.end(JSON.stringify({ ok: true, others: [], mine })); }); return; }
    if (q.url === '/api/stand') { r.writeHead(200); return r.end('{"ok":true}'); }   // Tablet am Stand anmelden
    r.writeHead(404); r.end(); }).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const kill = dir => { cp.execSync(`pgrep -f "${dir}" || true`).toString().trim().split(/\s+/).filter(Boolean).forEach(x => { try { process.kill(+x, 'SIGKILL'); } catch (e) {} }); };
  for (const mode of ['idb', 'server', 'beide']) {
    MODE = mode; Object.keys(drafts).forEach(k => delete drafts[k]);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tab-'));
    let ctx = await chromium.launchPersistentContext(dir, { viewport: { width: 1180, height: 820 } });
    let p = ctx.pages()[0] || await ctx.newPage();
    await p.goto(base + '#pin=1234'); await p.waitForTimeout(700);
    await standAn(p, 'A'); await p.click('.seg.sq [data-sq]:first-child'); await p.waitForTimeout(800);
    let rows = await p.$$('[data-m]'); await rows[0].$eval('.pill', e => e.click()); await p.waitForTimeout(7000);
    rows = await p.$$('[data-m]'); await rows[1].$eval('.pill', e => e.click()); await rows[2].$eval('.tf[data-i="0"]', e => e.click());
    await p.waitForTimeout(600);   // ~0,6 s nach dem letzten Tipp
    const vor = await p.evaluate(() => Object.values(F).map(x => x.filter(y => y).length).slice(0, 3).join('/'));
    kill(dir); await new Promise(r => setTimeout(r, 800)); try { await ctx.close(); } catch (e) {}
    if (mode === 'server') { const idb = path.join(dir, 'Default', 'IndexedDB'); fs.rmSync(idb, { recursive: true, force: true }); }   // Gerätespeicher weg
    ctx = await chromium.launchPersistentContext(dir, { viewport: { width: 1180, height: 820 } });
    p = ctx.pages()[0] || await ctx.newPage(); await p.goto(base + '#pin=1234'); await p.waitForTimeout(2500);
    const nach = await p.evaluate(() => Object.values(F).map(x => x.filter(y => y).length).slice(0, 3).join('/') + ` · Rotte ${SQ ? sqOf().number : '-'} · Runde ${RD == null ? '-' : RD + 1} · Stand ${STAND} · Hinweis „${(document.querySelector('.toast') || {}).textContent || '–'}“`);
    console.log(`${mode.padEnd(7)}: vorher ${vor} → nach Abschuss + Neustart ${nach}`);
    // melden löscht den Zwischenstand beim Turnier-PC
    if (mode === 'beide') { const id = await p.evaluate(() => DEV); await p.click('#discard'); await p.click('.modal [data-r="1"]'); await p.waitForTimeout(1200);
      console.log('        nach „Eingaben verwerfen“ – Zwischenstand beim Turnier-PC:', drafts[id] ? 'noch da' : 'gelöscht', '· IndexedDB:', await p.evaluate(() => idbGet('draft').then(x => x ? 'noch da' : 'gelöscht'))); }
    await ctx.close();
  }
  srv.close();
})();
