// Automatischer Test der Desktop-App (Linux-Electron, gleiche main.js / index.html wie unter Windows)
const { _electron: electron } = require('playwright');
const path = require('path');
const os = require('os');
const fs = require('fs');

const DEMO = fs.readFileSync(path.join(__dirname, '..', '..', 'tests', 'testdaten.js'), 'utf8');   // Testdaten (loadDemo)
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'turnier-ud-'));
const launch = () => electron.launch({
  executablePath: require('electron'),
  args: ['--no-sandbox', `--user-data-dir=${userData}`, path.join(__dirname, '..')],
});

(async () => {
  const out = [];
  let app = await launch();
  let win = await app.firstWindow();
  const errs = []; win.on('pageerror', e => errs.push(e.message));
  await win.waitForSelector('#tabbar');
  out.push('Fenstertitel: ' + await win.title());
  out.push('Menü: ' + (await app.evaluate(({ Menu }) => Menu.getApplicationMenu().items.map(i => i.label))).join(', '));

  await win.evaluate(DEMO); await win.evaluate(() => loadDemo());
  for (const tab of ['teilnehmer', 'rotten', 'ergebnisse', 'leistung', 'klassen', 'gesamt']) {
    await win.click(`[data-tab=${tab}]`);
    out.push(`Tab ${tab}: ` + (await win.$eval('h1.large', e => e.textContent)));
  }
  await win.click('[data-tab=ergebnisse]');
  await win.click('[data-rh="0"]');   // Runde 1 = Zwischenergebnis
  await win.click('[data-tab=leistung]'); await win.click('#pCompute');   // Leistungsklassen berechnen
  out.push('Klasseneinteilung: ' + await win.evaluate(() => Object.keys(S.groups).length) + ' Schützen eingeteilt');
  await win.screenshot({ path: path.join(__dirname, 'shot-electron.png') });

  // Externe Fenster werden blockiert
  out.push('window.open blockiert: ' + await win.evaluate(() => window.open('https://example.org') === null));

  // Datenhaltung über Neustart
  const n = await win.evaluate(() => { save(); return S.participants.length; });
  await win.waitForTimeout(400);
  await app.close();
  app = await launch(); win = await app.firstWindow(); await win.waitForSelector('#tabbar');
  const n2 = await win.evaluate(() => S.participants.length);
  out.push(`Daten nach Neustart: ${n2} von ${n} Teilnehmern`);
  await app.close();
  out.push('Seitenfehler: ' + (errs.length ? errs.join(' | ') : 'keine'));
  console.log(out.join('\n'));
})().catch(e => { console.error(e); process.exit(1); });
