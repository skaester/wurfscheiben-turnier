const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __R + '/web/index.html');
  const run = (cfg) => p.evaluate(cfg => {
    loadDemo(); S.name = 'Vereinsmeisterschaft 2026'; S.discipline = cfg.disc; S.mode = cfg.mode; S.targets = cfg.mode === 'jagdlich' ? 15 : 25; S.rounds = 3; S.scores = {}; S.scores2 = {}; S.netRep = {}; S.netStands = 3;
    const sq = S.squads[1], M = maxT();
    const seqs = { dsb: [[1, 'H HN'], [2, 'H HN'], [3, 'H HN'], [4, 'H N'], [5, 'N NH'], [6, 'N NH'], [7, 'NH'], [4, 'HN NH'], [8, 'H N']], djv: [[1, 'H N'], [2, 'HN'], [3, 'H N'], [4, 'H N'], [5, 'H N'], [6, 'NH'], [7, 'NH N']] };
    const lay = cfg.disc === 'Skeet' ? seqs[cfg.mode === 'jagdlich' ? 'djv' : 'dsb'].map(([st, u]) => ({ l: 'St. ' + st, u: u.split(' ') })) : Array.from({ length: 5 }, (_, s) => ({ l: 'Stand ' + (s + 1), u: ['#', '#', '#', '#', '#'] }));
    const res = [], detail = {}, layout = {}, skipped = [sq.members[2]];
    sq.members.forEach((pid, i) => { if (i === 2) return; const d = Array.from({ length: M }, (_, k) => (k * 7 + i * 3) % 11 === 0 ? '0' : (cfg.mode === 'jagdlich' && k % 6 === 1 && ![2, 3, 10, 11, 12, 13].includes(k) ? '2' : '1')).join('');
      detail[pid] = d; layout[pid] = lay; res.push({ pid, t1: d.split('').filter(c => c === '1').length, t2: cfg.mode === 'jagdlich' ? d.split('').filter(c => c === '2').length : null }); });
    const r = netApply({ kind: 'submit', squad: sq.id, round: 0, stand: 'B', by: 'Schiri Müller', results: res, skipped, detail, layout });
    const e = S.netRep[sq.id] && S.netRep[sq.id][0];
    return JSON.stringify(r) + '\n' + (e ? netProtocol(sq, 0, e, 'report') : '') + (cfg.reset && e ? '\n\n' + netProtocol(sq, 0, { ...e, resetAt: Date.now(), resetBy: 'Schiri Müller – Tablet' }, 'reset') : '');
  }, cfg);
  let all = '';
  for (const cfg of [{ disc: 'Skeet', mode: 'sportlich' }, { disc: 'Skeet', mode: 'jagdlich' }, { disc: 'Trap', mode: 'sportlich', reset: true }]) all += `\n######## ${cfg.disc} ${cfg.mode} ########\n` + await run(cfg) + '\n';
  fs.writeFileSync(__O + '/protokolle.txt', all); console.log(all);
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
