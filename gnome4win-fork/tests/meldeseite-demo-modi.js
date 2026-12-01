const { standAn } = require('./stand-hilfe.js');   // Tablet am Stand anmelden
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
const U = 'file://' + __R + '/src-tauri/src/schiri.html';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await (await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(U + '?o=0'); await p.waitForTimeout(400);
  console.log('Start:', await p.evaluate(() => `angemeldet ${!!ST} · ${document.querySelector('.demo').innerText.replace(/\s+/g, ' ')}`));
  for (const disc of ['trap', 'skeet', 'mixed']) for (const mode of ['sport', 'jagd']) {
    await p.click(`[data-dk="disc"][data-dv="${disc}"]`); await p.waitForTimeout(400); await p.click(`[data-dk="mode"][data-dv="${mode}"]`); await p.waitForTimeout(400);
    await standAn(p, 'A'); await p.click('[data-sq="s0"]'); await p.waitForTimeout(150);
    const info = async () => p.evaluate(() => `${document.querySelector('h2').textContent} · Gruppen ${[...document.querySelector('.tg').querySelectorAll('.gl')].map(x => x.textContent).join(',')} · Felder ${document.querySelector('.tg').dataset.cnt} · Tafel „${document.querySelector('.sign').innerText.replace(/\n/g, ' ')}“`);
    console.log(`${disc}/${mode} R1:`, await info());
    if (disc === 'mixed') { await p.click('[data-rd="1"]'); await p.waitForTimeout(150); console.log(`${disc}/${mode} R2:`, await info()); }
    if (disc === 'mixed' && mode === 'jagd') {
      // ganze Runde spielen und melden
      for (const r of await p.$$('[data-m]')) { await r.$eval('.pill', e => e.click()); await r.$eval('.tf[data-i="0"]', e => e.click()); }
      await p.click('#send'); await p.click('.modal [data-r="1"]'); await p.waitForTimeout(700);
      console.log('Meldung:', await p.evaluate(() => document.querySelector('.dlg p').textContent));
      await p.screenshot({ path: __O + '/demo-gemeldet.png' }); await p.click('.modal [data-r="1"]'); await p.waitForTimeout(200);
      await p.reload(); await p.waitForTimeout(400); await p.click('[data-sq="s0"]').catch(() => {}); await p.waitForTimeout(150);
      console.log('nach Neuladen Runde 2 rot:', await p.$eval('[data-rd="1"]', e => e.classList.contains('done')));
    }
    if (disc === 'trap' && mode === 'sport') { await p.mouse.move(1, 700); await p.screenshot({ path: __O + '/demo-trap-sport.png' }); }
    if (disc === 'mixed' && mode === 'sport') { await p.mouse.move(1, 700); await p.screenshot({ path: __O + '/demo-mixed.png' }); }
  }
  await p.click('#demoReset'); await p.waitForTimeout(400);
  console.log('neu gestartet:', await p.evaluate(() => `Stand ${STAND} · Rotte 1 gemeldet ${JSON.stringify(ST.squads[0].reported)} · Rotte 2 gemeldet ${JSON.stringify(ST.squads[1].reported).slice(0, 12)}`));
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
