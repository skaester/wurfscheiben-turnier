'use strict';
/* Wurfscheiben-Turnier-Manager – Mac-App (Electron), iOS-Design
   Lädt die lokale index.html in einem eigenen Fenster. Die Turnierdaten (localStorage)
   liegen unter ~/Library/Application Support/Wurfscheiben-Turnier */
const { app, BrowserWindow, Menu, shell, nativeTheme, dialog } = require('electron');
const path = require('path');
const L = require('./menu-i18n'), t = L.t;   // Menüs/Dialoge in der Sprache der Oberfläche

const isMac = process.platform === 'darwin';
app.setName('Wurfscheiben-Turnier-Manager');
// Datenordner bleibt wie bisher (~/Library/Application Support/Wurfscheiben-Turnier) – vorhandene Turniere bleiben erhalten
if (!app.commandLine.hasSwitch('user-data-dir')) app.setPath('userData', path.join(app.getPath('appData'), 'Wurfscheiben-Turnier'));

// Nur eine Instanz zulassen
if (!app.requestSingleInstanceLock()) { app.quit(); }

let win = null;

/* macOS: Fensterknöpfe (Ampel) sitzen in der iOS-Navigationsleiste,
   die Leiste dient als Titelleiste zum Verschieben des Fensters. */
const MAC_CSS = `
  .nav{ -webkit-app-region: drag; padding-left: 84px !important; padding-top: 10px !important; min-height: 52px; }
  .nav button, .nav input, .nav a { -webkit-app-region: no-drag; }
  .toast{ top: 64px; }
`;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 420,
    minHeight: 520,
    title: t('Wurfscheiben-Turnier-Manager'),
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#000000' : '#f2f2f7',
    titleBarStyle: isMac ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 16, y: 18 },
    show: false,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });

  win.once('ready-to-show', () => win.show());
  win.on('page-title-updated', e => e.preventDefault());
  if (isMac) win.webContents.on('did-finish-load', () => win.webContents.insertCSS(MAC_CSS));
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  // Sprache der Oberfläche übernehmen (auch nach einem Sprachwechsel, der die Seite neu lädt)
  win.webContents.on('did-finish-load', () => {
    win.webContents.executeJavaScript("typeof I18N !== 'undefined' ? I18N.lang : 'de'").then(l => {
      if (l !== L.lang) { L.setLang(l); Menu.setApplicationMenu(Menu.buildFromTemplate(menuTemplate())); }
    }).catch(() => {});
  });

  // Externe Links im Standardbrowser öffnen, keine weiteren Fenster
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); }
  });

  // Export (CSV / JSON / ZIP „Turnier abschließen“): "Sichern unter"-Dialog, Startordner "Dokumente"
  win.webContents.session.on('will-download', (_e, item) => {
    const isCsv = /\.csv$/i.test(item.getFilename()), isZip = /\.zip$/i.test(item.getFilename());
    item.setSaveDialogOptions({
      title: isZip ? t('Turnierabschluss speichern') : isCsv ? t('Ergebnis als CSV sichern') : t('Turnier exportieren'),
      defaultPath: path.join(app.getPath('documents'), item.getFilename()),
      filters: isZip ? [{ name: t('ZIP-Archiv'), extensions: ['zip'] }] : isCsv ? [{ name: t('CSV-Datei'), extensions: ['csv'] }] : [{ name: t('Turnierdatei'), extensions: ['json'] }],
    });
  });

  win.on('closed', () => { win = null; });
}

function showAbout() {
  dialog.showMessageBox(win, {
    type: 'info', title: t('Über Wurfscheiben-Turnier-Manager'), message: 'Wurfscheiben-Turnier-Manager',
    detail: `Version ${app.getVersion()}\n${t('Turnierauswertung Skeet & Trap')}\n\n${t('Daten')}: ${app.getPath('userData')}`,
  });
}

const menuTemplate = () => [
  ...(isMac ? [{ label: t('Wurfscheiben-Turnier-Manager'), submenu: [
      { label: t('Über Wurfscheiben-Turnier-Manager'), click: showAbout },
      { type: 'separator' },
      { role: 'services', label: t('Dienste') },
      { type: 'separator' },
      { role: 'hide', label: t('Wurfscheiben-Turnier-Manager ausblenden') },
      { role: 'hideOthers', label: t('Andere ausblenden') },
      { role: 'unhide', label: t('Alle einblenden') },
      { type: 'separator' },
      { role: 'quit', label: t('Wurfscheiben-Turnier-Manager beenden') },
  ]}] : []),
  { label: t('Ablage'), submenu: [
      { label: t('Drucken …'), accelerator: 'CmdOrCtrl+P', click: () => win && win.webContents.executeJavaScript('window.print()') },
      { type: 'separator' },
      isMac ? { role: 'close', label: t('Fenster schließen') } : { role: 'quit', label: t('Beenden') },
  ]},
  { label: t('Bearbeiten'), submenu: [
      { role: 'undo', label: t('Widerrufen') }, { role: 'redo', label: t('Wiederholen') }, { type: 'separator' },
      { role: 'cut', label: t('Ausschneiden') }, { role: 'copy', label: t('Kopieren') }, { role: 'paste', label: t('Einsetzen') },
      { role: 'selectAll', label: t('Alles auswählen') },
  ]},
  { label: t('Darstellung'), submenu: [
      { role: 'reload', label: t('Neu laden') },
      { type: 'separator' },
      { role: 'resetZoom', label: t('Originalgröße') }, { role: 'zoomIn', label: t('Vergrößern') }, { role: 'zoomOut', label: t('Verkleinern') },
      { type: 'separator' },
      { role: 'togglefullscreen', label: t('Vollbild') },
      { role: 'toggleDevTools', label: t('Entwicklerwerkzeuge') },
  ]},
  { role: 'window', label: t('Fenster'), submenu: [
      { role: 'minimize', label: t('Im Dock ablegen') }, { role: 'zoom', label: t('Zoomen') },
      ...(isMac ? [{ type: 'separator' }, { role: 'front', label: t('Alle nach vorne bringen') }] : []),
  ]},
  { role: 'help', label: t('Hilfe'), submenu: [
      { label: t('Speicherort der Daten im Finder zeigen'), click: () => shell.openPath(app.getPath('userData')) },
      ...(isMac ? [] : [{ label: t('Über Wurfscheiben-Turnier-Manager'), click: showAbout }]),
  ]},
];

app.on('second-instance', () => {
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(Menu.buildFromTemplate(menuTemplate()));
  createWindow();
  // macOS: Klick aufs Dock-Symbol öffnet das Fenster wieder
  app.on('activate', () => { if (!win) createWindow(); });
});

// macOS-typisch: App bleibt nach dem Schließen des Fensters im Dock aktiv
app.on('window-all-closed', () => { if (!isMac) app.quit(); });
