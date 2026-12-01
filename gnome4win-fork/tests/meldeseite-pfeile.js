const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await (await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __R + '/src-tauri/src/schiri.html?demo&o=0#pin=1234'); await p.waitForTimeout(300);
  const st = async l => console.log(l.padEnd(30), await p.evaluate(() => `Stand ${STAND}${SLOCK ? ' (angemeldet)' : ''} · Rotte ${SQ ? sqOf().number : '-'} · Runde ${RD == null ? '-' : RD + 1} · Pfeile Rotte ${[...document.querySelectorAll('[data-gosq]')].map(x => x.disabled ? '–' : x.dataset.gosq).join('/')}`));
  await st('Anfang');
  await p.click('#stile'); await st('Stand antippen');
  await p.click('#stile'); await st('Stand antippen');
  await p.click('#stile'); await st('Stand antippen (wieder A)');
  await p.click('.seg.sq .arr:last-child'); await st('Rotte → ohne Anmeldung'); console.log('Toast:', await p.$eval('.toast', e => e.textContent));
  await p.click('#lock'); await p.waitForTimeout(300); await st('Schloss');
  await p.click('.seg.sq .arr:last-child'); await st('Rotte →');
  await p.click('.seg.sq .arr:last-child'); await st('Rotte → (Runde 1 gemeldet)');
  await p.click('.seg.sq .arr:first-child'); await st('Rotte ←');
  await p.click('[data-m] .tf[data-i="0"]'); await p.click('.seg.sq .arr:last-child');
  await st('nach 1. Schuss, Pfeil Rotte'); console.log('Toast:', await p.$eval('.toast', e => e.textContent));
  await p.click('#stile'); await st('nach 1. Schuss, Stand'); console.log('Toast:', await p.$eval('.toast', e => e.textContent));
  await p.mouse.move(1, 500); await p.screenshot({ path: __O + '/pfeile.png', clip: { x: 0, y: 0, width: 1180, height: 260 } });
  console.log('Fehler:', errs.join() || 'keine'); await b.close();
})();
