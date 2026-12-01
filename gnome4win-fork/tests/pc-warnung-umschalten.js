const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __R + '/web/index.html');
  const setup = () => p.evaluate(() => { loadDemo(); S.discipline = 'Mixed'; S.mode = 'sportlich'; S.targets = 25; S.rounds = 4; S.roundDisc = ['Skeet', 'Trap', 'Skeet', 'Trap']; S.scores = {}; S.scores2 = {}; S.netRep = {}; S.tab = 'ergebnisse'; save(); render(); });
  await setup();
  const alertTxt = () => p.evaluate(() => { const a = document.querySelector('.alert-bd .alert'); return a ? a.innerText.replace(/\n+/g, ' | ') : 'kein Dialog'; });
  const disc = i => p.evaluate(i => roundDisc(i), i);
  // 1. ohne Ergebnisse
  await p.click('[data-rd="1"]'); await p.waitForTimeout(300);
  console.log('ohne Ergebnisse:', await alertTxt(), '→ Runde 2 jetzt', await disc(1));
  // 2. mit Ergebnissen (PC) + Tablet-Meldung
  await p.evaluate(() => { const ps = S.participants.slice(0, 3); ps.forEach(x => (S.scores[x.id] = [])[1] = 20); S.netRep[S.squads[0].id] = { 1: { at: 1, by: 'T' } }; save(); render(); });
  await p.click('[data-rd="1"]'); await p.waitForTimeout(400);
  console.log('mit Ergebnissen:', await alertTxt());
  await p.screenshot({ path: __O + '/warn-runde.png' });
  await p.click('.alert-bd [data-r="0"]'); await p.waitForTimeout(300); console.log('  Abbrechen → Runde 2 bleibt', await disc(1));
  await p.click('[data-rd="1"]'); await p.waitForTimeout(300); await p.click('.alert-bd [data-r="1"]'); await p.waitForTimeout(300); console.log('  Umstellen → Runde 2 jetzt', await disc(1), '· Ergebnisse erhalten:', await p.evaluate(() => S.participants.slice(0, 3).map(x => S.scores[x.id][1]).join(',')));
  // Runde ohne Ergebnisse (Runde 3) → keine Warnung
  await p.click('[data-rd="2"]'); await p.waitForTimeout(300); console.log('Runde 3 (leer):', await alertTxt(), '→', await disc(2));
  // 3. Wertung in den Einstellungen
  await p.evaluate(() => openSettings()); await p.waitForTimeout(400);
  await p.click('[data-seg="smode"] [data-v="jagdlich"]'); await p.waitForTimeout(400);
  console.log('Wertung → jagdlich:', await alertTxt());
  await p.screenshot({ path: __O + '/warn-wertung.png' });
  await p.click('.alert-bd [data-r="0"]'); await p.waitForTimeout(300);
  console.log('  Abbrechen → Schalter:', await p.$eval('[data-seg="smode"] .on', e => e.dataset.v), '· Scheiben:', await p.$eval('#sTargets', e => e.value));
  await p.click('[data-seg="smode"] [data-v="jagdlich"]'); await p.waitForTimeout(300); await p.click('.alert-bd [data-r="1"]'); await p.waitForTimeout(300);
  console.log('  Umstellen → Schalter:', await p.$eval('[data-seg="smode"] .on', e => e.dataset.v), '· Scheiben:', await p.$eval('#sTargets', e => e.value));
  await p.click('.sheet [data-a=done]'); await p.waitForTimeout(300); console.log('  nach Fertig: S.mode =', await p.evaluate(() => S.mode));
  // 4. ohne Ergebnisse: keine Warnung
  await p.evaluate(() => { S.scores = {}; S.scores2 = {}; save(); openSettings(); }); await p.waitForTimeout(400);
  await p.click('[data-seg="smode"] [data-v="sportlich"]'); await p.waitForTimeout(300); console.log('Wertung ohne Ergebnisse:', await alertTxt());
  await p.click('.sheet [data-a=cancel]'); await p.waitForTimeout(300);
  // 5. Englisch
  await p.evaluate(() => localStorage.setItem('wurfscheiben-turnier-v1-lang', 'en')); await p.reload(); await p.waitForTimeout(400); await setup();
  await p.evaluate(() => { S.participants.slice(0, 2).forEach(x => (S.scores[x.id] = [])[1] = 20); save(); render(); });
  await p.click('[data-rd="1"]'); await p.waitForTimeout(400); console.log('EN Runde:', await alertTxt()); await p.click('.alert-bd [data-r="0"]'); await p.waitForTimeout(300);
  await p.evaluate(() => openSettings()); await p.waitForTimeout(400); await p.click('[data-seg="smode"] [data-v="jagdlich"]'); await p.waitForTimeout(400); console.log('EN Wertung:', await alertTxt());
  await p.evaluate(() => localStorage.setItem('wurfscheiben-turnier-v1-lang', 'de'));
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
