// Änderung 25: Rottentafel antippen schaltet die Rotte weiter (nur angemeldet, vor dem ersten Schuss);
// Vorschlag der nächsten noch nicht geschossenen Runde (Demo: Rotte 2 hat Runde 1 gemeldet, Rotte 1 hat Runde 3 am Turnier-PC)
const { standAn } = require('./stand-hilfe.js');
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await (await b.newContext({ viewport: { width: 1180, height: 820 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __R + '/src-tauri/src/schiri.html?disc=skeet&mode=sport&st=2&rd=4&sq=3&o=0#pin=1234'); await p.waitForTimeout(600);
  const st = () => p.evaluate(() => `Rotte ${SQ ? sqOf().number : '-'} · Runde ${RD == null ? '-' : RD + 1} · Tafel „${document.getElementById('sgtile').innerText.replace(/\n/g, ' ')}“`);
  const toast = () => p.evaluate(() => (document.querySelector('.toast') || {}).textContent || '–');
  await p.click('#sgtile'); await p.waitForTimeout(150); console.log('ohne Anmeldung antippen:', await st(), '· Toast:', await toast());
  await standAn(p, 'A');
  for (let i = 0; i < 4; i++) { await p.click('#sgtile'); await p.waitForTimeout(200); console.log(`Tafel antippen ${i + 1}:`.padEnd(22), await st()); }
  // Rotte 1: Runde 1 und 2 schießen und melden → Vorschlag danach
  for (let k = 0; k < 2; k++) {
    for (const r of await p.$$('[data-m]')) await r.$eval('.pill', e => e.click());
    await p.click('#send'); await p.click('.modal [data-r="1"]'); await p.waitForTimeout(700);
    if (await p.$('.modal')) await p.click('.modal [data-r="1"]');   // Demo: „beim Turnier-PC angekommen“
    await p.waitForTimeout(300); console.log(`nach Melden ${k + 1}:`.padEnd(22), await st());
  }
  for (let i = 0; i < 3; i++) { await p.click('#sgtile'); await p.waitForTimeout(200); }
  console.log('3× weiter (wieder 1):'.padEnd(22), await st());
  await p.click('[data-m] .tf[data-i="0"]'); await p.waitForTimeout(150);
  await p.click('#sgtile'); await p.waitForTimeout(150); console.log('nach 1. Schuss:'.padEnd(22), await st(), '· Toast:', await toast());
  await p.mouse.move(1, 700); await p.screenshot({ path: __O + '/rotte-antippen.png', clip: { x: 0, y: 0, width: 1180, height: 420 } });
  // zweites Tablet (Demo: Stand B, Rotte 3 in Arbeit) → Rotte 3 wird beim Durchschalten übersprungen
  const q = await (await b.newContext({ viewport: { width: 1180, height: 820 } })).newPage(); q.on('pageerror', e => errs.push(e.message));
  await q.goto('file://' + __R + '/src-tauri/src/schiri.html?disc=skeet&mode=sport&st=2&rd=4&sq=3&o=1#pin=1234'); await q.waitForTimeout(600);
  await standAn(q, 'A'); await q.waitForTimeout(5500);   // Abgleich mit dem „Turnier-PC“ (andere Tablets)
  const sq = () => q.evaluate(() => `Rotte ${SQ ? sqOf().number : '-'}` + (document.querySelector('.modal') ? ' · Dialog offen' : ''));
  const seq = []; for (let i = 0; i < 4; i++) { await q.click('#sgtile'); await q.waitForTimeout(200); seq.push(await sq()); }
  console.log('mit 2. Tablet an Rotte 3:', seq.join(' → '));
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
