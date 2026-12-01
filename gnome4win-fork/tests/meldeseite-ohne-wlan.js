// Änderung 34: Runde melden ohne Verbindung – Meldung wird vorgemerkt, überlebt Neuladen und wird automatisch nachgesendet (Demo)
const { standAn } = require('./stand-hilfe.js');
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 1180, height: 820 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __R + '/src-tauri/src/schiri.html?disc=skeet&st=2&rd=4&sq=3&o=0#pin=1234'); await p.waitForTimeout(500);
  await standAn(p, 'A'); await p.click('[data-sq="s0"]'); await p.waitForTimeout(200);
  const st = () => p.evaluate(() => `Rotte ${SQ ? sqOf().number : '-'} · Runde ${RD == null ? '-' : RD + 1} · Warteschlange ${OUTBOX.length} · Knopf Runde 1 „${[...document.querySelectorAll('[data-rd="0"]')].map(x => x.className.replace(/\s+/g, ' ').trim()).join('')}“`);
  for (const r of await p.$$('[data-m]')) await r.$eval('.pill', e => e.click());
  await p.click('[data-net="0"]');                                   // WLAN aus
  await p.click('#send'); await p.click('.modal [data-r="1"]'); await p.waitForTimeout(800);
  console.log('WLAN aus, melden →', await p.evaluate(() => (document.querySelector('.dlg') || {}).innerText?.replace(/\n+/g, ' | ') || 'kein Dialog'));
  await p.click('.modal [data-r="1"]'); await p.waitForTimeout(200);
  console.log('danach:', await st());
  console.log('Hinweis:', await p.evaluate(() => (document.querySelector('.warn.blue') || {}).innerText?.replace(/\n+/g, ' | ') || 'keiner'));
  await p.mouse.move(1, 700); await p.screenshot({ path: __O + '/ohne-wlan.png' });
  await p.click('[data-rd="0"]'); await p.waitForTimeout(150); console.log('Runde 1 antippen →', await p.evaluate(() => (document.querySelector('.dlg p') || {}).textContent || 'kein Dialog'));
  await p.click('.modal [data-r="1"]');
  await p.reload(); await p.waitForTimeout(900); console.log('nach Neuladen ohne WLAN:', await st(), '·', await p.evaluate(() => document.querySelector('.status h1')?.textContent));
  await p.click('[data-net="1"]');                                   // WLAN wieder an
  await p.waitForFunction(() => !OUTBOX.length, null, { timeout: 15000 }); await p.waitForTimeout(400);
  console.log('WLAN an →', await st(), '· beim Turnier-PC gemeldet:', await p.evaluate(() => !!ST.squads[0].reported[0]));
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
