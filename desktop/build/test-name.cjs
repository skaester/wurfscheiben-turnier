// Prüft Programmname (Fenstertitel, App-Name) und dass der Datenordner der Variante unverändert bleibt.
// Aufruf: xvfb-run -a node test-name.cjs <Projektordner> <erwarteter Datenordner-Name>
const { _electron: electron } = require('playwright');
const path = require('path'); const os = require('os'); const fs = require('fs');
const [dir, dataName] = process.argv.slice(2);
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'name-home-'));
const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config') };
(async () => {
  // vorhandene Daten im bisherigen Ordner simulieren: erst mit dem alten Namen speichern
  let a = await electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', path.resolve(dir)], env });
  let w = await a.firstWindow(); await w.waitForSelector('#tabbar');
  const info = await a.evaluate(({ app, BrowserWindow }) => ({ name: app.getName(), userData: app.getPath('userData'), title: BrowserWindow.getAllWindows()[0].getTitle() }));
  await w.evaluate(() => { loadDemo(); S.name = 'Bestehendes Turnier'; save(); }); await w.waitForTimeout(1500);
  const title2 = await a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getTitle());
  await a.close();
  a = await electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', path.resolve(dir)], env });
  w = await a.firstWindow(); await w.waitForSelector('#tabbar');
  const again = await w.evaluate(() => S.name + ' / ' + S.participants.length + ' Teilnehmer');
  await a.close();
  console.log(`App-Name: ${info.name} | Fenstertitel: ${info.title} (nach Laden: ${title2})`);
  console.log(`Datenordner: ${path.basename(info.userData)} ${path.basename(info.userData) === dataName ? '(unverändert ✓)' : '(FALSCH, erwartet ' + dataName + ')'} | nach Neustart: ${again}`);
  fs.rmSync(home, { recursive: true, force: true });
})().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
