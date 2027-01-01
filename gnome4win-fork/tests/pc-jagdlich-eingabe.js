// Änderung 47: jagdliche Eingabe „Treffer gesamt / davon 2. Schuss“ – gespeichert wird weiter Treffer 1 / Treffer 2
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }); p.on('pageerror', e => errs.push(e.message));
  let bad = 0;
  const check = (name, ist, soll) => { const ok = JSON.stringify(ist) === JSON.stringify(soll); if (!ok) bad++; console.log(`${ok ? 'ok     ' : 'FEHLER '} ${name}: ${JSON.stringify(ist)}${ok ? '' : ' (erwartet ' + JSON.stringify(soll) + ')'}`); };
  await p.goto('file://' + (process.argv[2] ? require('path').resolve(process.argv[2]) : __R + '/web/index.html'));   // optional: andere HTML-Datei (z. B. ../index_gnome.html)
  await p.evaluate(() => { localStorage.setItem('wurfscheiben-turnier-v1-lang', 'de'); loadDemo(); S.discipline = 'Trap'; S.mode = 'jagdlich'; S.targets = 15; S.djvPts = 5; S.rounds = 2; S.scores = {}; S.scores2 = {}; S.netRep = {}; S.jagdEntry = 't12';
    const [a] = S.participants; S.scores[a.id] = [11]; S.scores2[a.id] = [4]; S.tab = 'ergebnisse'; save(); render(); });
  const ids = await p.evaluate(() => S.participants.slice(0, 2).map(x => x.id));
  const st = (pid, r = 0) => p.evaluate(([pid, r]) => [t1(pid, r), t2(pid, r), score(pid, r)], [pid, r]);
  const fld = (pid, k, r = 0) => `.sc[data-p="${pid}"][data-r="${r}"][data-k="${k}"]`;
  check('bisherige Eingabe: Felder T1/T2', await p.$$eval(`.sc[data-p="${ids[0]}"][data-r="0"]`, e => e.map(x => x.dataset.k + '=' + x.value)), ['1=11', '2=4']);

  // Umschalten in den Einstellungen (Tab Turnier)
  await p.evaluate(() => openSettings()); await p.waitForTimeout(400);
  check('Schalter sichtbar (jagdlich)', await p.$eval('[data-seg="sjentry"]', e => e.closest('.row').style.display !== 'none'), true);
  await p.click('[data-seg="sjentry"] [data-v="sum"]'); await p.waitForTimeout(200);
  await p.screenshot({ path: __O + '/jagd-eingabe-einstellung.png' });
  await p.click('.sheet [data-a=done]'); await p.waitForTimeout(400);
  check('S.jagdEntry', await p.evaluate(() => S.jagdEntry), 'sum');
  check('vorhandene Runde als gesamt/davon', await p.$$eval(`.sc[data-p="${ids[0]}"][data-r="0"]`, e => e.map(x => x.dataset.k + '=' + x.value)), ['s=15', 'd=4']);
  check('Wertung unverändert (T1, T2, Punkte)', await st(ids[0]), [11, 4, 75]);

  // neue Eingabe: 15 Treffer, davon 4 mit dem 2. Schuss
  await p.click(fld(ids[1], 's')); await p.keyboard.type('15'); await p.waitForTimeout(100);
  check('Σ 15 eingetippt', await st(ids[1]), [15, null, 75]);
  await p.click(fld(ids[1], 'd')); await p.keyboard.type('4'); await p.waitForTimeout(100);
  check('davon 4', await st(ids[1]), [11, 4, 75]);
  await p.click(fld(ids[1], 's')); await p.keyboard.type('14'); await p.waitForTimeout(100);
  check('Σ auf 14 geändert', await st(ids[1]), [10, 4, 70]);
  await p.click(fld(ids[1], 'd')); await p.keyboard.type('0'); await p.waitForTimeout(100);
  check('davon 0', await st(ids[1]), [14, 0, 70]);
  await p.click(fld(ids[1], 'd')); await p.keyboard.type('4'); await p.waitForTimeout(100);
  // davon > gesamt: abgelehnt, beim Verlassen Hinweis und alter Wert
  await p.click(fld(ids[1], 's')); await p.keyboard.type('3'); await p.waitForTimeout(100);
  check('Σ 3 bei davon 4 → rot', await p.$eval(fld(ids[1], 's'), e => e.classList.contains('bad')), true);
  await p.keyboard.press('Tab'); await p.waitForTimeout(300);
  check('  Hinweis', await p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ').includes('darf nicht größer sein')), true);
  check('  Wert wiederhergestellt', [await p.$eval(fld(ids[1], 's'), e => e.value), await st(ids[1])], ['14', [10, 4, 70]]);
  // über der Scheibenzahl
  await p.click(fld(ids[1], 's')); await p.keyboard.type('16'); await p.waitForTimeout(100);
  check('Σ 16 > 15 abgelehnt', await st(ids[1]), [10, 4, 70]);
  await p.keyboard.press('Tab'); await p.waitForTimeout(200);
  // Σ leeren → ganze Runde leer
  await p.fill(fld(ids[1], 's'), ''); await p.waitForTimeout(100);
  check('Σ geleert', [await st(ids[1]), await p.$eval(fld(ids[1], 'd'), e => e.value)], [[null, null, null], '']);
  // davon zuerst, dann gesamt
  await p.click(fld(ids[1], 'd', 1)); await p.keyboard.type('2'); await p.click(fld(ids[1], 's', 1)); await p.keyboard.type('12'); await p.waitForTimeout(100);
  check('erst davon 2, dann Σ 12', await st(ids[1], 1), [10, 2, 60]);
  await p.screenshot({ path: __O + '/jagd-eingabe-ergebnisse.png', clip: { x: 0, y: 0, width: 1280, height: 900 } });

  // Ranglisten und Druck zeigen gesamt / davon
  check('kleine Zahlen Rangliste', await p.evaluate(id => jPair(id, 0, ' / '), ids[0]), '15 / 4');
  check('Kopfzeile Rangliste', await p.evaluate(() => { S.tab = 'gesamt'; render(); return document.querySelector('#view').innerText.includes('Treffer gesamt / davon 2. Schuss'); }), true);
  // zurück auf Treffer 1 / Treffer 2: dieselben Daten
  await p.evaluate(() => { S.jagdEntry = 't12'; S.tab = 'ergebnisse'; save(); render(); });
  check('zurück auf T1/T2', await p.$$eval(`.sc[data-p="${ids[1]}"][data-r="1"]`, e => e.map(x => x.dataset.k + '=' + x.value)), ['1=10', '2=2']);
  // sportlich: kein Schalter
  await p.evaluate(() => { S.mode = 'sportlich'; save(); openSettings(); }); await p.waitForTimeout(400);
  check('sportlich: Schalter ausgeblendet', await p.$eval('[data-seg="sjentry"]', e => e.closest('.row').style.display), 'none');
  await p.click('.sheet [data-a=cancel]'); await p.waitForTimeout(200);
  // Englisch
  await p.evaluate(() => { localStorage.setItem('wurfscheiben-turnier-v1-lang', 'en'); S.mode = 'jagdlich'; save(); }); await p.reload(); await p.waitForTimeout(400);
  await p.evaluate(() => openSettings()); await p.waitForTimeout(400);
  console.log('EN Schalter:', await p.$eval('[data-seg="sjentry"]', e => e.closest('.row').innerText.replace(/\n+/g, ' | ')));
  await p.evaluate(() => localStorage.setItem('wurfscheiben-turnier-v1-lang', 'de'));
  console.log(bad ? `FEHLER: ${bad} Prüfungen` : 'alle Prüfungen ok');
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
