// Stand-Kachel + Schloss: Tablet am Stand anmelden, belegter Stand abgelehnt, bleibt nach Melden/Neuladen angemeldet, Freigeben, Turnier-PC trennt alle Tablets (Demo)
const { chromium } = require('playwright');
const __O = require('path').join(__dirname, 'out'); require('fs').mkdirSync(__O, { recursive: true });
const O = __O + '/stand';
require('fs').mkdirSync(O, { recursive: true });
const URL = 'file://' + require('path').resolve(__dirname, '..') + '/src-tauri/src/schiri.html?disc=mixed&mode=sport&st=3&rd=8&sq=8&o=1';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const shot = async n => p.screenshot({ path: `${O}/${n}.png` });
  const lockTitle = () => p.$eval('#lock', e => e.title);
  const dlg = async () => { const d = await p.$('.modal'); if (!d) return null; const tx = await d.innerText(); return tx.replace(/\s+/g, ' '); };
  await p.goto(URL); await p.waitForTimeout(600);
  console.log('Start:', await lockTitle(), '| Kachel:', (await p.innerText('#stile')).replace(/\s+/g, ' '));
  await shot('1-start');
  await p.click('[data-sq="s1"]'); await p.waitForTimeout(200); console.log('Rotte vor Anmeldung:', await p.innerText('.toast'));
  await p.click('#stile'); await p.waitForTimeout(300);
  console.log('nach 1x antippen:', (await p.innerText('#stile')).replace(/\s+/g, ' ')); await shot('2-stand-b-belegt');
  await p.click('#lock'); await p.waitForTimeout(300); console.log('Schloss an B:', await dlg()); await shot('3-abgelehnt');
  await p.click('.modal [data-r="1"]');
  await p.click('#stile'); await p.waitForTimeout(200); await p.click('#stile'); await p.click('#stile'); await p.waitForTimeout(200);
  console.log('3x weiter (C→A→B?):', await p.$eval('#stile .num', e => e.textContent));
  await p.click('#stile'); await p.waitForTimeout(200);
  console.log('jetzt:', await p.$eval('#stile .num', e => e.textContent));
  await p.click('#lock'); await p.waitForTimeout(400); console.log('Schloss an C:', await lockTitle(), '| Kachel:', (await p.innerText('#stile')).replace(/\s+/g, ' '));
  await p.click('#stile'); await p.waitForTimeout(200); console.log('Kachel bei Schloss zu:', await p.innerText('.toast'));
  await p.click('[data-sq="s1"]'); await p.waitForTimeout(300); await shot('4-angemeldet-rotte2');
  // Runde füllen und melden
  for (const row of await p.$$('[data-m]')) { await (await row.$('.pill')).click(); }
  await p.click('#send'); await p.waitForTimeout(200); await p.click('.modal [data-r="1"]'); await p.waitForTimeout(800);
  if (await p.$('.modal')) await p.click('.modal [data-r="1"]');
  console.log('nach Melden:', await lockTitle()); await shot('5-nach-melden');
  // Neuladen: bleibt angemeldet
  await p.reload(); await p.waitForTimeout(800); console.log('nach Neuladen:', await lockTitle());
  // laufende Runde: Freigeben verweigert
  await p.click('[data-sq="s3"]'); await p.waitForTimeout(300); const row = await p.$('[data-m]'); await (await row.$('.tf')).click(); await p.waitForTimeout(200);
  await p.click('#lock'); await p.waitForTimeout(200); console.log('Freigeben bei laufender Runde:', await p.innerText('.toast'));
  await p.click('#discard'); await p.click('.modal [data-r="1"]'); await p.waitForTimeout(200);
  await p.click('#lock'); await p.waitForTimeout(200); console.log('Freigeben:', await dlg()); await p.click('.modal [data-r="1"]'); await p.waitForTimeout(300);
  console.log('nach Freigeben:', await lockTitle());
  await p.click('#lock'); await p.waitForTimeout(300); console.log('wieder angemeldet:', await lockTitle());
  // Turnier-PC trennt alle Tablets
  await p.click('#demoKick'); await p.waitForTimeout(600); console.log('getrennt:', await dlg()); await shot('6-getrennt');
  await p.click('.modal [data-r="1"]');
  const np = await p.innerText('#demoPin');
  await p.fill('#pin', '1234'); await p.click('#login'); await p.waitForTimeout(400); console.log('alte/falsche PIN:', await p.innerText('.toast'));
  await p.fill('#pin', np); await p.click('#login'); await p.waitForTimeout(600); console.log('neue PIN:', await lockTitle());
  await p.click('#stile'); await p.waitForTimeout(200); console.log('Stand jetzt', await p.$eval('#stile .num', e => e.textContent), (await p.innerText('#stile')).replace(/\s+/g, ' '));
  // angemeldet an C, dann trennt der Turnier-PC erneut – das Tablet öffnet die Seite neu über den neuen QR-Code (Seite wird neu geladen)
  await p.click('#stile'); await p.click('#lock'); await p.waitForTimeout(400); console.log('vor 2. Trennen:', await lockTitle());
  await p.click('#demoKick'); await p.waitForTimeout(600); await p.click('.modal [data-r="1"]');
  const np2 = await p.innerText('#demoPin');
  await p.goto('about:blank'); await p.goto(URL + '#pin=' + np2);   // neuer Aufruf (nur das #… zu ändern lädt die Seite nicht neu) await p.waitForTimeout(900);
  console.log('per QR mit neuer PIN neu geöffnet:', await lockTitle(), '| Kachel:', (await p.innerText('#stile')).replace(/\s+/g, ' '));
  await p.click('#stile'); await p.waitForTimeout(200); console.log('  Stand antippen →', await p.$eval('#stile .num', e => e.textContent));
  await p.reload(); await p.waitForTimeout(900); console.log('  Neuladen (gleiche PIN, nicht angemeldet):', await lockTitle());
  await p.click('#lock'); await p.waitForTimeout(400); await p.reload(); await p.waitForTimeout(900); console.log('  angemeldet + Neuladen:', await lockTitle());
  await shot('7-neu-angemeldet');
  // Hochformat Tablet / Handy
  for (const [w, h, n] of [[800, 1280, '8-hochformat'], [390, 844, '9-handy']]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300); await shot(n); }
  await p.setViewportSize({ width: 1280, height: 800 }); await p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await shot('10-dunkel');
  console.log('Seitenfehler:', errs.length ? errs : 'keine');
  await b.close();
})();
