const { standAn } = require('./stand-hilfe.js');   // Tablet am Stand anmelden
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [n, vp] of [['viel-quer', { width: 1180, height: 820 }], ['viel-hoch', { width: 820, height: 1180 }]]) {
    const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + __R + '/src-tauri/src/schiri.html?disc=mixed&mode=sport&st=8&rd=12&sq=12&o=0'); await p.waitForTimeout(400);
    await standAn(p, 'G'); await p.waitForTimeout(100);
    for (let i = 0; i < 9; i++) { await p.click('.seg.sq > .arr:last-child'); await p.waitForTimeout(60); }   // per Pfeil bis Rotte 10
    await p.click('.seg.rd > .arr:last-child'); await p.click('.seg.rd > .arr:last-child'); await p.click('.seg.rd > .arr:last-child'); await p.waitForTimeout(150);
    const r = await p.evaluate(() => [...document.querySelectorAll('.toolbox .seg')].map(sg => { const sc = sg.querySelector('.sc'), on = sc.querySelector('.on'), cell = sg.closest('.cell').getBoundingClientRect(), g = sg.getBoundingClientRect(), a = [...sg.querySelectorAll(':scope > .arr')].map(x => x.getBoundingClientRect()), o = on && on.getBoundingClientRect(), s = sc.getBoundingClientRect();
      return `${sg.classList[1]}: gewählt „${on ? on.textContent : '-'}“ sichtbar ${!!o && o.left >= s.left - 1 && o.right <= s.right + 1} · wischbar ${sc.scrollWidth > sc.clientWidth} · Pfeile im Feld ${a.every(x => x.left >= cell.left && x.right <= cell.right + 1)}`; }).join('\n  '));
    console.log(n + ':\n  ' + r + '\n  Tafel: ' + await p.$eval('.sign', e => e.innerText.replace(/\n/g, ' ')) + ' · Seite breiter als Fenster: ' + await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
    await p.mouse.move(1, 900); await p.screenshot({ path: __O + `/${n}.png`, clip: { x: 0, y: 0, width: vp.width, height: 340 } }); }
  console.log('Fehler:', errs.join() || 'keine'); await b.close(); })();
