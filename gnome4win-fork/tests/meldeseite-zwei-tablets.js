const { standAn } = require('./stand-hilfe.js');   // Tablet am Stand anmelden
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = [];
  const p = await (await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __R + '/src-tauri/src/schiri.html?disc=skeet&mode=sport&st=3&rd=4&sq=3&o=1'); await p.waitForTimeout(800);
  const dlg = () => p.evaluate(() => { const d = document.querySelector('.dlg'); return d ? d.innerText.replace(/\n+/g, ' | ') : 'kein Dialog'; });
  const st = () => p.evaluate(() => `Stand ${STAND} · Rotte ${SQ ? sqOf().number : '-'} · Runde ${RD == null ? '-' : RD + 1}`);
  const warn = async () => (await p.evaluate(() => (document.querySelector('.warn') || {}).innerText || 'keiner')).replace(/\n/g, ' | ');
  await p.click('#stile'); await p.waitForTimeout(150);
  console.log('Kachel Stand B:', await p.$eval('#stile', e => e.className.replace(/\s+/g, ' ').trim() + ' | ' + e.innerText.replace(/\n/g, ' ')));
  console.log('Schloss an Stand B →', await standAn(p, 'B'), '·', await dlg());
  await p.click('.modal [data-r="1"]'); await p.waitForTimeout(150); console.log('  danach:', await st(), '· angemeldet', await p.evaluate(() => SLOCK));
  console.log('Schloss an Stand A →', await standAn(p, 'A'), '·', await st());
  await p.click('[data-sq="s2"]'); await p.waitForTimeout(200); console.log('Rotte 3 (Runde 1 woanders in Arbeit) →', await dlg());
  await p.click('.modal [data-r="1"]'); await p.waitForTimeout(200); console.log('  Trotzdem →', await st(), '· Hinweis:', await warn());
  await p.mouse.move(1, 700); await p.screenshot({ path: __O + '/dup-warn.png' });
  await p.evaluate(() => { SQ = 's0'; RD = 0; loadDraft(); draw(); }); await p.waitForTimeout(200);
  for (const r of await p.$$('[data-m]')) await r.$eval('.pill', e => e.click());
  await p.click('#demoElse'); await p.waitForTimeout(6000);
  console.log('2. Tablet meldet meine Runde →', await dlg());
  await p.click('.modal [data-r="1"]'); await p.waitForTimeout(200);
  console.log('  Liste:', await p.evaluate(() => `nur lesen ${!!document.querySelector('.list.ro')} · Eingaben noch da ${Object.values(F).flat().filter(x => x).length} · „Runde melden“ sichtbar ${!document.querySelector('#send').classList.contains('hide')}`), '· Hinweis:', await warn());
  await p.mouse.move(1, 700); await p.screenshot({ path: __O + '/dup-gemeldet.png' });
  await p.reload(); await p.waitForTimeout(800); console.log('  nach Neuladen:', await st(), '· nur lesen', await p.evaluate(() => !!document.querySelector('.list.ro')), '· Dialog:', await dlg());
  await p.click('#discard'); await p.waitForTimeout(150); await p.click('.modal [data-r="1"]'); await p.waitForTimeout(200);
  console.log('  Verwerfen →', await st(), '· gesperrt', await p.evaluate(() => started()), '· nur lesen', await p.evaluate(() => !!document.querySelector('.list.ro')));
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close(); })();
