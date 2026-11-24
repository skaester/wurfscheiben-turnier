'use strict';
/* Wurfscheiben-Turnier-Manager – Mac-App (Electron), iOS-Design
   Lädt die lokale index.html in einem eigenen Fenster. Die Turnierdaten (localStorage)
   liegen unter ~/Library/Application Support/Wurfscheiben-Turnier */
const { app, BrowserWindow, Menu, shell, nativeTheme, dialog } = require('electron');
const path = require('path');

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
    title: 'Wurfscheiben-Turnier-Manager',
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

  // Externe Links im Standardbrowser öffnen, keine weiteren Fenster
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); }
  });

  // Export (CSV / JSON): "Sichern unter"-Dialog, Startordner "Dokumente"
  win.webContents.session.on('will-download', (_e, item) => {
    const isCsv = /\.csv$/i.test(item.getFilename());
    item.setSaveDialogOptions({
      title: isCsv ? 'Ergebnis als CSV sichern' : 'Turnier exportieren',
      defaultPath: path.join(app.getPath('documents'), item.getFilename()),
      filters: isCsv ? [{ name: 'CSV-Datei', extensions: ['csv'] }] : [{ name: 'Turnierdatei', extensions: ['json'] }],
    });
  });

  win.on('closed', () => { win = null; });
}

function showAbout() {
  dialog.showMessageBox(win, {
    type: 'info', title: 'Über Wurfscheiben-Turnier-Manager', message: 'Wurfscheiben-Turnier-Manager',
    detail: `Version ${app.getVersion()}\nTurnierauswertung Skeet & Trap\n\nDaten: ${app.getPath('userData')}`,
  });
}

const menuTemplate = [
  ...(isMac ? [{ label: 'Wurfscheiben-Turnier-Manager', submenu: [
      { label: 'Über Wurfscheiben-Turnier-Manager', click: showAbout },
      { type: 'separator' },
      { role: 'services', label: 'Dienste' },
      { type: 'separator' },
      { role: 'hide', label: 'Wurfscheiben-Turnier-Manager ausblenden' },
      { role: 'hideOthers', label: 'Andere ausblenden' },
      { role: 'unhide', label: 'Alle einblenden' },
      { type: 'separator' },
      { role: 'quit', label: 'Wurfscheiben-Turnier-Manager beenden' },
  ]}] : []),
  { label: 'Ablage', submenu: [
      { label: 'Drucken …', accelerator: 'CmdOrCtrl+P', click: () => win && win.webContents.executeJavaScript('window.print()') },
      { type: 'separator' },
      isMac ? { role: 'close', label: 'Fenster schließen' } : { role: 'quit', label: 'Beenden' },
  ]},
  { label: 'Bearbeiten', submenu: [
      { role: 'undo', label: 'Widerrufen' }, { role: 'redo', label: 'Wiederholen' }, { type: 'separator' },
      { role: 'cut', label: 'Ausschneiden' }, { role: 'copy', label: 'Kopieren' }, { role: 'paste', label: 'Einsetzen' },
      { role: 'selectAll', label: 'Alles auswählen' },
  ]},
  { label: 'Darstellung', submenu: [
      { role: 'reload', label: 'Neu laden' },
      { type: 'separator' },
      { role: 'resetZoom', label: 'Originalgröße' }, { role: 'zoomIn', label: 'Vergrößern' }, { role: 'zoomOut', label: 'Verkleinern' },
      { type: 'separator' },
      { role: 'togglefullscreen', label: 'Vollbild' },
      { role: 'toggleDevTools', label: 'Entwicklerwerkzeuge' },
  ]},
  { role: 'window', label: 'Fenster', submenu: [
      { role: 'minimize', label: 'Im Dock ablegen' }, { role: 'zoom', label: 'Zoomen' },
      ...(isMac ? [{ type: 'separator' }, { role: 'front', label: 'Alle nach vorne bringen' }] : []),
  ]},
  { role: 'help', label: 'Hilfe', submenu: [
      { label: 'Speicherort der Daten im Finder zeigen', click: () => shell.openPath(app.getPath('userData')) },
      ...(isMac ? [] : [{ label: 'Über Wurfscheiben-Turnier-Manager', click: showAbout }]),
  ]},
];

app.on('second-instance', () => {
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(Menu.buildFromTemplate(menuTemplate));
  createWindow();
  // macOS: Klick aufs Dock-Symbol öffnet das Fenster wieder
  app.on('activate', () => { if (!win) createWindow(); });
});

// macOS-typisch: App bleibt nach dem Schließen des Fensters im Dock aktiv
app.on('window-all-closed', () => { if (!isMac) app.quit(); });
