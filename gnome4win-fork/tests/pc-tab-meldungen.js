const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const p = await b.newPage({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2 }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __R + '/web/index.html');
  console.log('ohne Meldungen – Tab sichtbar:', await p.evaluate(() => { loadDemo(); S.netRep = {}; S.tab = 'ergebnisse'; save(); render(); return getComputedStyle(document.getElementById('tabMeld')).display !== 'none'; }));
  const mk = (mode) => p.evaluate(mode => {
    S.name = 'Vereinsmeisterschaft'; S.discipline = 'Skeet'; S.mode = mode; S.targets = mode === 'jagdlich' ? 15 : 25; S.rounds = 3; S.scores = {}; S.scores2 = {}; S.netRep = {}; S.netStands = 3;
    const seqs = { dsb: [[1, 'H HN'], [2, 'H HN'], [3, 'H HN'], [4, 'H N'], [5, 'N NH'], [6, 'N NH'], [7, 'NH'], [4, 'HN NH'], [8, 'H N']], djv: [[1, 'H N'], [2, 'HN'], [3, 'H N'], [4, 'H N'], [5, 'H N'], [6, 'NH'], [7, 'NH N']] };
    const lay = seqs[mode === 'jagdlich' ? 'djv' : 'dsb'].map(([st, u]) => ({ l: 'St. ' + st, u: u.split(' ') })), M = maxT();
    [[1, 0, 'A', 'Schiri Eins'], [0, 0, 'B', 'Schiri Zwei'], [1, 1, 'A', 'Schiri Eins']].forEach(([si, r, st, by]) => { const sq = S.squads[si];
      const res = [], detail = {}, layout = {}, skipped = si === 1 && r === 0 ? [sq.members[2]] : [];
      sq.members.forEach((pid, i) => { if (skipped.includes(pid)) return; const d = Array.from({ length: M }, (_, k) => (k * 7 + i * 3 + r) % 11 === 0 ? '0' : (mode === 'jagdlich' && k % 6 === 1 && ![2, 3, 10, 11, 12, 13].includes(k) ? '2' : '1')).join('');
        detail[pid] = d; layout[pid] = lay; res.push({ pid, t1: d.split('').filter(c => c === '1').length, t2: mode === 'jagdlich' ? d.split('').filter(c => c === '2').length : null }); });
      netApply({ kind: 'submit', squad: sq.id, round: r, stand: st, by, results: res, skipped, detail, layout }); });
    // Korrektur am PC
    const pid = S.squads[1].members[0]; S.scores[pid][0] -= 1; S.meld = null; S.tab = 'ergebnisse'; save(); render();
  }, mode);
  await mk('sportlich');
  console.log('mit Meldungen – Tab sichtbar:', await p.evaluate(() => getComputedStyle(document.getElementById('tabMeld')).display !== 'none'));
  await p.click('[data-tab="meldungen"]'); await p.waitForTimeout(300);
  console.log('Vorgabe:', await p.evaluate(() => document.querySelector('.minfo').innerText.replace(/\n/g, ' ')));
  console.log('Korrektur-Hinweis:', await p.evaluate(() => (document.querySelector('.corr') || {}).innerText || 'keiner'));
  console.log('Felder Schütze 1:', await p.evaluate(() => [...document.querySelector('.mrow .mtg').querySelectorAll('.mf')].map(x => x.textContent + (x.classList.contains('hit') ? '✓' : x.classList.contains('miss') ? '✗' : '')).join(' ')));
  await p.mouse.move(1, 880); await p.screenshot({ path: __O + '/meld-tab.png' });
  await p.click('[data-ms]:not(.on)'); await p.waitForTimeout(200);
  console.log('andere Rotte:', await p.evaluate(() => document.querySelector('.minfo').innerText.replace(/\n/g, ' ')));
  await p.click('.mseg [data-mr="2"]'); await p.waitForTimeout(200);
  console.log('Runde 3:', await p.evaluate(() => document.querySelector('.minfo').innerText.replace(/\n/g, ' ')));
  // Doppelklick im Tab Ergebnisse
  await p.click('[data-tab="ergebnisse"]'); await p.waitForTimeout(300);
  const pid0 = await p.evaluate(() => S.squads[0].members[1]);
  await p.dblclick(`.sc.netrep[data-p="${pid0}"][data-r="0"]`); await p.waitForTimeout(300);
  console.log('Doppelklick → Tab', await p.evaluate(() => S.tab), '·', await p.evaluate(() => document.querySelector('.minfo').innerText.replace(/\n/g, ' ')));
  console.log('Drucken (Anfang):', await p.evaluate(() => printBlocks ? 'ok' : '-'));
  // jagdlich
  await mk('jagdlich'); await p.click('[data-tab="meldungen"]'); await p.waitForTimeout(300);
  console.log('jagdlich Felder:', await p.evaluate(() => [...document.querySelector('.mrow .mtg').querySelectorAll('.mf')].map(x => x.textContent + (x.classList.contains('hit2') ? '²' : x.classList.contains('miss') ? '✗' : '')).join(' ')), '· Summe', await p.evaluate(() => document.querySelector('.mrow .tot').innerText.replace(/\n/g, ' ')));
  await p.mouse.move(1, 880); await p.screenshot({ path: __O + '/meld-tab-jagd.png' });
  // Dunkel
  await p.evaluate(() => { S.theme = 'dark'; applyTheme(); render(); }); await p.waitForTimeout(200); await p.screenshot({ path: __O + '/meld-tab-dunkel.png' });
  await p.evaluate(() => { S.theme = 'auto'; applyTheme(); });
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
