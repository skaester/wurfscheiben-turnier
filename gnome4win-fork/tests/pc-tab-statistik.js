// Änderung 28: Tab „Statistik“ – erscheint nur mit Meldungen mit Einzeltauben; Lageplan je Platte (Skeet/Trap), Einzelheiten,
// Ansichten (Turnier / Runde / Schütze), Stand-Filter, jagdlich mit 2. Schuss, Drucktext
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 1000 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __R + '/web/index.html'); await p.waitForTimeout(400);
  const setup = (jagd, q = p) => q.evaluate(jagd => {
    loadDemo(); S.mode = jagd ? 'jagdlich' : 'sportlich'; S.discipline = 'Mixed'; S.rounds = 4; S.roundDisc = ['Skeet', 'Trap', 'Skeet', 'Trap']; S.netStands = 3;
    S.targets = jagd ? 15 : 25; S.scores = {}; S.scores2 = {}; S.netRep = {}; S.tab = 'ergebnisse'; save(); render(); return jagd; }, jagd);
  const fill = (q = p) => q.evaluate(() => {
    const J = isJagd(), M = maxT();
    const skeet = J ? [[1, 'H N'], [2, 'HN'], [3, 'H N'], [4, 'H N'], [5, 'H N'], [6, 'NH'], [7, 'NH N']] : [[1, 'H HN'], [2, 'H HN'], [3, 'H HN'], [4, 'H N'], [5, 'N NH'], [6, 'N NH'], [7, 'NH'], [4, 'HN NH'], [8, 'H N']];
    const layS = skeet.map(([s, u]) => ({ l: 'St. ' + s, u: u.split(' ') })), layT = Array.from({ length: M / 5 }, (_, g) => ({ l: `${g * 5 + 1}-${g * 5 + 5}`, u: ['#', '#', '#', '#', '#'] }));
    let seed = 3; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    S.squads.filter(s => s.members.length).forEach((sq, si) => [0, 1, 2].forEach(r => {
      const disc = roundDisc(r), lay = disc === 'Skeet' ? layS : layT, flat = lay.flatMap(g => g.u.flatMap(u => u.split('')));
      const detail = {}, layout = {};
      sq.members.forEach((pid, j) => { detail[pid] = flat.map((ch, i) => { let q = .75 - (disc === 'Skeet' ? (/^[48]/.test(posOf(lay, i)) ? .25 : 0) : ((j + i) % 5 === 3 ? .3 : 0));
        const x = R(); return x < q ? '1' : J && x < q + .12 ? '2' : '0'; }).join(''); layout[pid] = lay;
        const c = k => [...detail[pid]].filter(y => y === k).length; (S.scores[pid] = S.scores[pid] || [])[r] = c('1'); if (J) (S.scores2[pid] = S.scores2[pid] || [])[r] = c('2'); });
      (S.netRep[sq.id] = S.netRep[sq.id] || {})[r] = { at: Date.now(), by: 'Test', stand: 'ABC'[(si + r) % 3], skipped: [], detail, layout };
    }));
    function posOf(lay, i) { let k = 0; for (const g of lay) for (const u of g.u) { if (i < k + u.length) return g.l.replace(/\D+/, ''); k += u.length; } return ''; }
    save(); render(); });
  for (const jagd of [false, true]) {
    const tag = jagd ? 'jagdlich' : 'sportlich';
    await setup(jagd);
    console.log(`${tag}: Tab ohne Einzeltauben sichtbar:`, await p.evaluate(() => getComputedStyle(document.getElementById('tabStat')).display !== 'none'));
    await fill();
    console.log(`${tag}: Tab mit Meldungen sichtbar:`, await p.evaluate(() => getComputedStyle(document.getElementById('tabStat')).display !== 'none'));
    await p.click('#tabStat'); await p.waitForTimeout(300);
    const info = () => p.evaluate(() => { const k = [...document.querySelectorAll('.sx .kpi')].map(x => x.innerText.replace(/\n+/g, ' ')).join(' | ');
      const pl = [...document.querySelectorAll('.sx [data-stplate]')].map(g => g.dataset.stplate + ':' + g.querySelectorAll('text')[1].textContent).join(' ');
      const d = (document.querySelector('.sx .det') || {}).innerText?.replace(/\n+/g, ' | ') || ''; return `Kennzahlen: ${k}\n    Platten: ${pl}\n    Einzelheiten: ${d.slice(0, 330)}`; });
    console.log(`${tag}, ganzes Turnier, Skeet:\n   `, await info());
    await p.screenshot({ path: `${__O}/statistik-${tag}.png`, fullPage: true });
    await p.click('[data-stdisc="Trap"]'); await p.waitForTimeout(200);
    console.log(`${tag}, Trap:\n   `, await info());
    await p.click('[data-stplate="1"]'); await p.waitForTimeout(150);
    console.log(`${tag}, Trap Platte 1 angetippt:`, await p.evaluate(() => document.querySelector('.sx .det h3').textContent));
    await p.click('[data-stview="runde"]'); await p.click('[data-stround="1"]'); await p.waitForTimeout(150);
    console.log(`${tag}, Runde 2:`, await p.evaluate(() => document.querySelector('.sx .kpi.hero').innerText.replace(/\n+/g, ' ')), '· Disziplin', await p.evaluate(() => STV.disc));
    await p.click('[data-stview="turnier"]'); await p.click('[data-ststand="B"]'); await p.waitForTimeout(150);
    console.log(`${tag}, Stand B:`, await p.evaluate(() => document.querySelector('.sx .kpis .kpi:nth-child(2)').innerText.replace(/\n+/g, ' ')));
    await p.click('[data-ststand="alle"]'); await p.click('.sx tr[data-stpid]:nth-child(2)'); await p.waitForTimeout(200);
    console.log(`${tag}, Schütze (Tabellenzeile 2):`, await p.evaluate(() => `${STV.view} · ` + document.querySelector('.sx .kpi.hero').innerText.replace(/\n+/g, ' ') + ' · Feld-Striche ' + document.querySelectorAll('.sx .det .bar b').length));
    await p.hover('.sx [data-stplate]'); await p.waitForTimeout(100);
    console.log(`${tag}, Tooltip:`, await p.evaluate(() => document.querySelector('.sxtip').innerText.replace(/\n+/g, ' | ')));
    await p.screenshot({ path: `${__O}/statistik-${tag}-schuetze.png`, fullPage: true });
    const txt = await p.evaluate(() => { const B = []; statPrint((t, x) => B.push(t + '\n' + x)); return B.join('\n\n'); });
    console.log(`${tag}, Drucktext:\n` + txt.split('\n').slice(0, 14).map(l => '    ' + l).join('\n'));
    await p.evaluate(() => { STV.view = 'turnier'; STV.pid = null; STV.disc = null; STV.plate = {}; });
  }
  // Änderungen 31/36: Trap mit Turbulenzautomat und „Platte wechseln: nach allen Tauben einer Platte“
  await setup(false); await fill(); await p.click('#tabStat'); await p.waitForTimeout(200); await p.click('[data-stdisc="Trap"]'); await p.waitForTimeout(150);
  const trap = () => p.evaluate(() => [...document.querySelectorAll('.sx [data-stplate]')].map(g => g.dataset.stplate + ':' + g.querySelectorAll('text')[1].textContent).join(' ') + ` · Automaten ${document.querySelectorAll('.sx .mach').length} · „${document.querySelector('.sx .hlab').textContent}“ · Durchgänge ${document.querySelectorAll('.sx .det .sxrow').length}`);
  console.log('Trap, nach jeder Taube:      ', await trap());
  await p.click('.sx [data-stbunker]'); await p.waitForTimeout(150);   // Änderung 45: Graben anklicken schaltet die Anlage um
  console.log('Graben angeklickt:           ', await trap(), '· gespeichert', await p.evaluate(() => S.trapBunker));
  await p.evaluate(() => { S.trapRotation = 'block'; save(); renderStat(); }); await p.waitForTimeout(150);
  console.log('Trap, Block je Platte, Turbo:', await trap());
  await p.click('.sx [data-stbunker]'); await p.waitForTimeout(150);
  console.log('Graben erneut angeklickt:    ', await p.evaluate(() => `Automaten ${document.querySelectorAll('.sx .mach').length} · ${S.trapBunker}`));
  await p.evaluate(() => { S.trapRotation = 'taube'; S.trapBunker = '15'; STV.disc = null; STV.plate = {}; save(); });
  // Englisch: keine deutschen Texte im Tab
  const e = await b.newPage({ viewport: { width: 1280, height: 1000 } }); e.on('pageerror', x => errs.push(x.message));
  await e.addInitScript(() => localStorage.setItem('wurfscheiben-turnier-v1-lang', 'en'));
  await e.goto('file://' + __R + '/web/index.html'); await e.waitForTimeout(400);
  await setup(true, e); await fill(e); await e.click('#tabStat'); await e.waitForTimeout(300);
  const DE = /\b(Platte|Fehler|Runde|Schütze|Schützen|Tauben|Treffer|Stand|Stände|alle|Je|von|Feld|Quote|Hochhaus|Niederhaus|Durchgang|gemeldet|Meldungen?|Ansicht|Ganzes|Einzeln|davon|über|Graben)\b/g;
  const texts = [];
  const grab = async l => { const t = await e.evaluate(() => document.querySelector('#view').innerText + ' ' + (document.querySelector('.sxtip') || {}).innerText); texts.push([l, t]); };
  await grab('Turnier'); await e.click('[data-stdisc="Trap"]'); await e.waitForTimeout(150); await grab('Trap');
  await e.click('.sx tr[data-stpid]:nth-child(1)'); await e.waitForTimeout(200); await e.hover('.sx [data-stplate]'); await e.waitForTimeout(100); await grab('Schütze');
  await e.click('[data-stview="runde"]'); await e.waitForTimeout(150); await grab('Runde');
  for (const [l, t] of texts) { const left = [...new Set(t.match(DE) || [])]; console.log(`englisch (${l}): ${left.length ? 'noch deutsch: ' + left.join(', ') : 'alles übersetzt'}`); }
  console.log('englisch Beispiel:', texts[2][1].replace(/\s+/g, ' ').slice(0, 420));
  await e.screenshot({ path: `${__O}/statistik-englisch.png`, fullPage: true });
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
