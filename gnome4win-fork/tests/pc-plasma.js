// Änderungen 42/43: Plasma-Variante – Oberfläche aus web/index.html erzeugt; alle Tabs, Einstellungen in Tabs, Meldeseite im Plasma-Aussehen
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');
require('fs').mkdirSync(__O, { recursive: true });
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
(async () => {
  const html = __O + '/plasma-web/index.html';
  console.log(execFileSync('python3', [__R + '/aenderungen/43-plasma-variante.py', __R + '/web/index.html', html]).toString().trim().replace(__O, 'tests/out'));
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + html); await p.waitForTimeout(400);
  await p.evaluate(() => { loadDemo(); S.discipline = 'Skeet'; S.rounds = 2; S.netRep = {};
    const lay = [[1,'H HN'],[2,'H HN'],[3,'H HN'],[4,'H N'],[5,'N NH'],[6,'N NH'],[7,'NH'],[4,'HN NH'],[8,'H N']].map(([s,u]) => ({ l: 'St. ' + s, u: u.split(' ') }));
    S.squads.filter(s => s.members.length).forEach(sq => { const detail = {}, layout = {}; sq.members.forEach((pid, j) => { detail[pid] = Array.from({ length: 25 }, (_, i) => (i + j) % 5 ? '1' : '0').join(''); layout[pid] = lay; });
      (S.netRep[sq.id] = {})[0] = { at: 1, by: 'T', stand: 'A', skipped: [], detail, layout }; });
    save(); render(); });
  console.log('Aussehen für die Meldeseite:', await p.evaluate(() => `${UI_STYLE} · Freigabe style=${netSnapshot().style}`));
  const tabs = []; for (const t of ['teilnehmer', 'rotten', 'ergebnisse', 'meldungen', 'statistik', 'leistung', 'klassen', 'gesamt']) {
    await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(150); tabs.push(t + ':' + (await p.evaluate(() => document.querySelector('#view h1')?.innerText.trim() || '?'))); }
  console.log('Tabs:', tabs.join(' · '));
  await p.click('#btnSettings'); await p.waitForTimeout(500);
  console.log('Einstellungen:', await p.evaluate(() => [...document.querySelectorAll('[data-stab]')].map(b => b.textContent.trim()).join(' · ')), '· Schalter Netzwerk:', await p.evaluate(() => !!document.querySelector('#sNet') && getComputedStyle(document.querySelector('#sNet').nextElementSibling).width));
  await p.screenshot({ path: __O + '/plasma-einstellungen.png' });
  const q = await b.newPage({ viewport: { width: 1180, height: 820 } }); q.on('pageerror', e => errs.push(e.message));
  await q.goto('file://' + __R + '/src-tauri/src/schiri.html?style=plasma&o=0#pin=1234'); await q.waitForTimeout(500);
  console.log('Meldeseite:', await q.evaluate(() => `style=${document.documentElement.dataset.style} · Hintergrund ${getComputedStyle(document.body).backgroundColor} · Akzent ${getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()}`));
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
