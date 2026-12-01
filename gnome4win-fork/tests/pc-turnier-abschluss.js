// Änderung 40: „Turnier abschließen“ – ZIP mit Turnierdatei (Siegel), Gesamtergebnis.csv, Ranglisten, Statistik und Meldungsprotokollen
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __R + '/web/index.html'); await p.waitForTimeout(400);
  await p.evaluate(() => { loadDemo(); S.discipline = 'Skeet'; S.rounds = 2; S.netRep = {};
    const lay = [[1,'H HN'],[2,'H HN'],[3,'H HN'],[4,'H N'],[5,'N NH'],[6,'N NH'],[7,'NH'],[4,'HN NH'],[8,'H N']].map(([s,u]) => ({ l: 'St. ' + s, u: u.split(' ') }));
    S.squads.filter(s => s.members.length).forEach((sq, si) => { const detail = {}, layout = {};
      sq.members.forEach((pid, j) => { detail[pid] = Array.from({ length: 25 }, (_, i) => (i + j) % 4 ? '1' : '0').join(''); layout[pid] = lay;
        (S.scores[pid] = S.scores[pid] || [])[0] = [...detail[pid]].filter(x => x === '1').length; });
      (S.netRep[sq.id] = {})[0] = { at: Date.now(), by: 'Schiri ' + (si + 1), stand: 'A', skipped: [], detail, layout }; });
    sealPw = 'geheim'; save(); render(); });
  await p.click('#btnSettings'); await p.waitForTimeout(500); await p.click('[data-stab="daten"]'); await p.waitForTimeout(200);
  console.log('Zeile:', await p.evaluate(() => document.getElementById('sFinish').closest('.row').innerText.replace(/\n+/g, ' | ')));
  const dl = p.waitForEvent('download');
  await p.click('#sFinish'); await p.waitForTimeout(300); await p.click('.alert [data-r="1"]');
  const d = await dl; const zip = __O + '/' + d.suggestedFilename(); await d.saveAs(zip);
  console.log('Datei:', d.suggestedFilename());
  const list = execFileSync('python3', ['-c', `import zipfile,sys,json
z=zipfile.ZipFile(sys.argv[1]); print('Prüfung:', z.testzip() or 'in Ordnung')
for i in z.infolist(): print('  ', i.filename, i.file_size)
j=[n for n in z.namelist() if n.endswith('.json')][0]; d=json.loads(z.read(j)); print('Turnierdatei:', len(d['participants']), 'Teilnehmer · Siegel', 'ja' if '_siegel' in d else 'nein')
c=z.read('Gesamtergebnis.csv').decode('utf-8-sig').splitlines(); print('Gesamtergebnis.csv:', len(c), 'Zeilen ·', c[0][:70])
s=z.read('Statistik/Statistik.csv').decode('utf-8-sig').splitlines(); print('Statistik.csv:', len(s), 'Zeilen ·', s[0][:90])`, zip]).toString();
  console.log(list.trimEnd());
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
