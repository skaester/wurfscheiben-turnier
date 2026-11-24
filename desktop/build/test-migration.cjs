// Test: Turnierdaten aus dem alten Profil „Wurfscheiben-Turnier“ werden beim ersten Start von Plasma4Win übernommen.
// Simuliert das alte Programm mit gleicher Electron-Version und altem Namen (eigenes HOME, damit nichts Echtes berührt wird).
const { _electron: electron } = require('playwright');
const path = require('path'); const os = require('os'); const fs = require('fs');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'migr-home-'));
const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config') };
const appDir = path.join(__dirname, '..');
(async () => {
  // 1) „altes“ Programm: dieselbe App, aber mit dem früheren Namen
  const oldDir = fs.mkdtempSync(path.join(os.tmpdir(), 'migr-old-'));
  fs.cpSync(path.join(appDir, 'app'), path.join(oldDir, 'app'), { recursive: true });
  fs.writeFileSync(path.join(oldDir, 'package.json'), JSON.stringify({ name: 'wurfscheiben-turnier', productName: 'Wurfscheiben-Turnier', main: 'main.js' }));
  fs.writeFileSync(path.join(oldDir, 'main.js'), `const {app,BrowserWindow}=require('electron');const path=require('path');
    app.whenReady().then(()=>new BrowserWindow({show:false}).loadFile(path.join(__dirname,'app','index.html')));`);
  let a = await electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', oldDir], env });
  let w = await a.firstWindow(); await w.waitForLoadState();
  await w.evaluate(() => { loadDemo(); S.name = 'Altes Turnier'; save(); });
  console.log('alt  :', a.evaluate ? await a.evaluate(({ app }) => app.getPath('userData')) : '');
  await w.waitForTimeout(1500); await a.close();
  // 2) Plasma4Win zum ersten Mal starten
  a = await electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', appDir], env });
  w = await a.firstWindow(); await w.waitForLoadState();
  console.log('neu  :', await a.evaluate(({ app }) => app.getPath('userData')));
  const r = await w.evaluate(() => ({ name: S.name, n: S.participants.length, title: document.title }));
  console.log('übernommen:', r.name, '|', r.n, 'Teilnehmer');
  await w.evaluate(() => { S.name = 'Neu geändert'; save(); }); await w.waitForTimeout(1500); await a.close();
  // 3) zweiter Start: darf NICHT erneut überschreiben
  a = await electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', appDir], env });
  w = await a.firstWindow(); await w.waitForLoadState();
  console.log('2. Start:', await w.evaluate(() => S.name), '(muss „Neu geändert“ sein)');
  await w.waitForTimeout(1500); await a.close(); fs.rmSync(home, { recursive: true, force: true }); fs.rmSync(oldDir, { recursive: true, force: true });
})().catch(e => { console.error('FEHLER', e); process.exit(1); });
