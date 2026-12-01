// Prüft, dass der Export (CSV / JSON) in der Desktop-App als Download ankommt.
const { _electron: electron } = require('playwright');
const path = require('path'); const os = require('os'); const fs = require('fs');
const DEMO = fs.readFileSync(path.join(__dirname, '..', '..', 'tests', 'testdaten.js'), 'utf8');   // Testdaten (loadDemo)
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'turnier-ud-'));
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'turnier-dl-'));
(async () => {
  const app = await electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', `--user-data-dir=${userData}`, path.join(__dirname, '..')] });
  const win = await app.firstWindow(); await win.waitForSelector('#tabbar');
  // Statt des Speichern-Dialogs direkt in einen Testordner speichern
  await app.evaluate(({ BrowserWindow }, dir) => {
    BrowserWindow.getAllWindows()[0].webContents.session.on('will-download', (_e, item) => {
      item.setSavePath(dir + '/' + item.getFilename());
    });
  }, outDir);
  await win.evaluate(DEMO); await win.evaluate(() => loadDemo());
  await win.click('#btnSettings'); await win.waitForTimeout(400);
  await win.evaluate(() => document.querySelector('#sCsv').click()); await win.waitForTimeout(1500);
  await win.evaluate(() => document.querySelector('#btnSave').click()); await win.waitForTimeout(500);
  // Siegel: Passwort beim ersten Speichern zweimal eingeben
  await win.fill('#pw1', 'Test1234'); await win.fill('#pw2', 'Test1234'); await win.click('.pwdlg [data-r="1"]'); await win.waitForTimeout(2500);
  await app.close();
  for (const f of fs.readdirSync(outDir)) {
    const txt = fs.readFileSync(path.join(outDir, f), 'utf8');
    console.log(`${f}: ${txt.length} Zeichen – ${txt.replace(/^﻿/, '').split(/\r?\n/)[0].slice(0, 90)}`);
  }
})().catch(e => { console.error(e); process.exit(1); });
