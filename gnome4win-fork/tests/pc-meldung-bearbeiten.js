const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const p = await b.newPage({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2 }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __R + '/web/index.html');
  await p.evaluate((mode) => {
    loadDemo(); S.name = 'Vereinsmeisterschaft'; S.discipline = 'Skeet'; S.mode = mode; S.targets = mode === 'jagdlich' ? 15 : 25; S.rounds = 3; S.scores = {}; S.scores2 = {}; S.netRep = {}; S.netStands = 3;
    const lay = [[1, 'H HN'], [2, 'H HN'], [3, 'H HN'], [4, 'H N'], [5, 'N NH'], [6, 'N NH'], [7, 'NH'], [4, 'HN NH'], [8, 'H N']].map(([st, u]) => ({ l: 'St. ' + st, u: u.split(' ') }));
    const sq = S.squads[0], res = [], detail = {}, layout = {};
    sq.members.forEach((pid, i) => { const d = Array.from({ length: 25 }, (_, k) => (k * 7 + i * 3) % 11 === 0 ? '0' : '1').join(''); detail[pid] = d; layout[pid] = lay; res.push({ pid, t1: d.split('').filter(c => c === '1').length, t2: null }); });
    netApply({ kind: 'submit', squad: sq.id, round: 0, stand: 'A', by: 'Schiri Eins', results: res, skipped: [], detail, layout });
    NET.pin = '4711'; S.meld = { sq: sq.id, r: 0 }; S.tab = 'meldungen'; save(); render();
  }, 'sportlich');
  const pid = await p.evaluate(() => S.squads[0].members[0]);
  const info = () => p.evaluate(pid => `T1 ${t1(pid, 0)} · Detail ${S.netRep[S.squads[0].id][0].detail[pid].slice(0, 6)}… · Bearbeiten ${!!MELD_EDIT} · Summe angezeigt ${document.querySelector('.mrow .tot b').textContent}`, pid);
  console.log('vorher:', await info(), '· Leiste:', await p.$eval('.medit', e => e.innerText.replace(/\n/g, ' | ')));
  // falsche PIN
  await p.click('.medit .switch'); await p.waitForTimeout(300); await p.fill('#pw1', '1234'); await p.click('.alert-bd [data-r="1"]'); await p.waitForTimeout(300);
  console.log('falsche PIN:', await p.evaluate(() => (document.querySelector('.toast') || {}).textContent), '· Bearbeiten', await p.evaluate(() => !!MELD_EDIT));
  // richtige PIN
  await p.click('.medit .switch'); await p.waitForTimeout(300); await p.fill('#pw1', '4711'); await p.click('.alert-bd [data-r="1"]'); await p.waitForTimeout(300);
  console.log('richtige PIN:', await p.$eval('.medit', e => e.innerText.replace(/\n/g, ' | ')));
  // Felder ändern: Feld 2 (Treffer → Fehler), Feld 1 (Fehler → Treffer) beim 1. Schützen
  await p.click(`.mf.ed[data-p="${pid}"][data-i="1"]`); await p.waitForTimeout(100);
  await p.click(`.mf.ed[data-p="${pid}"][data-i="0"]`); await p.waitForTimeout(100);
  await p.click(`.mf.ed[data-p="${pid}"][data-i="2"]`); await p.waitForTimeout(100);
  console.log('nach 3 Klicks:', await info(), '· markiert', await p.$$eval('.mf.chg', x => x.length));
  // Wechsel gesperrt
  await p.click('.msc [data-ms]:not(.on)'); await p.waitForTimeout(200); console.log('Rottenwechsel:', await p.evaluate(() => (document.querySelector('.toast') || {}).textContent));
  await p.click('[data-tab="ergebnisse"]'); await p.waitForTimeout(200); console.log('Tabwechsel → Tab', await p.evaluate(() => S.tab));
  await p.mouse.move(1, 880); await p.screenshot({ path: __O + '/edit-modus.png' });
  // ausschalten → übernehmen
  await p.click('.medit .switch'); await p.waitForTimeout(300); console.log('Rückfrage:', await p.evaluate(() => document.querySelector('.alert-bd .alert').innerText.replace(/\n+/g, ' | ')));
  await p.click('.alert-bd [data-r="1"]'); await p.waitForTimeout(400);
  console.log('übernommen:', await info(), '· edits', await p.evaluate(() => JSON.stringify(S.netRep[S.squads[0].id][0].edits.map(x => x.pids.length))));
  console.log('Leiste danach:', await p.$eval('.medit', e => e.innerText.replace(/\n/g, ' | ')));
  // Protokoll-Text
  const prot = await p.evaluate(() => { const sq = S.squads[0], e = S.netRep[sq.id][0]; return netProtocol(sq, 0, { ...e, _edit: { at: Date.now(), changes: ['  1  Becker, Lukas: 23 → 22  (Tauben 1, 2, 3)'] } }, 'edit'); });
  fs.writeFileSync(__O + '/protokoll-edit.txt', prot); console.log(prot.split('\n').slice(0, 22).join('\n'));
  // verwerfen
  await p.click('.medit .switch'); await p.waitForTimeout(300); await p.fill('#pw1', '4711'); await p.click('.alert-bd [data-r="1"]'); await p.waitForTimeout(300);
  await p.click(`.mf.ed[data-p="${pid}"][data-i="5"]`); await p.click('.medit .switch'); await p.waitForTimeout(300);
  await p.click('.alert-bd [data-r="0"]'); await p.waitForTimeout(300); console.log('2. Rückfrage:', await p.evaluate(() => document.querySelector('.alert-bd .alert').innerText.replace(/\n+/g, ' | ')));
  await p.click('.alert-bd [data-r="1"]'); await p.waitForTimeout(300); console.log('verworfen:', await info());
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
