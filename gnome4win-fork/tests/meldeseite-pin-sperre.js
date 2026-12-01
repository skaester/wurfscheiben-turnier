// Änderung 33: Sperre nach falscher PIN – ab dem 3. Fehlversuch 2 s, dann jeweils doppelt so lange; richtige PIN hebt sie auf (Demo)
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 1180, height: 820 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __R + '/src-tauri/src/schiri.html?disc=skeet&st=2&o=0'); await p.waitForTimeout(500);
  await p.click('#demoKick'); await p.waitForTimeout(600); await p.click('.modal [data-r="1"]');   // neue PIN → Anmeldeseite
  const pin = await p.innerText('#demoPin');
  const state = () => p.evaluate(() => { const b = document.getElementById('login'); return `Knopf ${b.disabled ? 'gesperrt' : 'frei'} „${b.textContent}“ · Hinweis „${(document.querySelector('.toast') || {}).textContent || '–'}“`; });
  for (let i = 1; i <= 4; i++) {
    await p.waitForFunction(() => !document.getElementById('login').disabled, null, { timeout: 20000 });
    await p.fill('#pin', '0000'); await p.click('#login'); await p.waitForTimeout(300);
    console.log(`Fehlversuch ${i}:`, await state());
  }
  const t0 = Date.now(); await p.waitForFunction(() => !document.getElementById('login').disabled, null, { timeout: 20000 });
  console.log(`nach dem 4. Fehlversuch wieder frei nach ≈ ${Math.round((Date.now() - t0) / 1000)} s`);
  await p.fill('#pin', pin); await p.click('#login'); await p.waitForTimeout(600);
  console.log('richtige PIN:', await p.evaluate(() => ST ? 'angemeldet' : 'nicht angemeldet'));
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
