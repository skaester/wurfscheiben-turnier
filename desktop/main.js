'use strict';
/* Wurfscheiben-Turnier-Manager (Plasma4Win, KDE-Plasma-Design) – Desktop-Hülle (Electron) für Windows 11
   Lädt die lokale index.html in einem eigenen Fenster. Die Turnierdaten (localStorage)
   liegen im Benutzerprofil: %APPDATA%\Plasma4Win */
const { app, BrowserWindow, Menu, shell, nativeTheme, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

/* Programmname „Wurfscheiben-Turnier-Manager“ für alle Varianten. Der Datenordner bleibt variantenspezifisch
   (%APPDATA%\Plasma4Win), damit vorhandene Turnierdaten erhalten bleiben und sich die Designs nicht
   gegenseitig in die Quere kommen. Tests übergeben eigene --user-data-dir. */
if (!app.commandLine.hasSwitch('user-data-dir')) app.setPath('userData', path.join(app.getPath('appData'), 'Plasma4Win'));

/* Frühere Version „Wurfscheiben-Turnier“ (Windows): beim ersten Start die gespeicherten
   Turnierdaten (localStorage) aus dem alten Profilordner übernehmen. */
try {
  const neu = app.getPath('userData');
  const alt = path.join(app.getPath('appData'), 'Wurfscheiben-Turnier', 'Local Storage');
  if (!fs.existsSync(path.join(neu, 'Local Storage')) && fs.existsSync(alt)) {
    fs.mkdirSync(neu, { recursive: true });
    fs.cpSync(alt, path.join(neu, 'Local Storage'), { recursive: true });
  }
} catch (e) { /* Übernahme ist optional – Programm startet trotzdem */ }

app.setAppUserModelId('de.wurfscheiben.plasma4win');

// Nur eine Instanz zulassen – ein zweiter Start holt das vorhandene Fenster nach vorne
if (!app.requestSingleInstanceLock()) { app.quit(); }

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 400,
    minHeight: 500,
    title: 'Wurfscheiben-Turnier-Manager',
    icon: path.join(__dirname, 'icon.png'),
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#202326' : '#eff0f1',
    autoHideMenuBar: true,           // Menü mit Alt einblenden
    show: false,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });

  win.once('ready-to-show', () => win.show());
  // Fenstertitel = Programmname (nicht der Seitentitel)
  win.on('page-title-updated', e => e.preventDefault());
  win.loadFile(path.join(__dirname, 'app', 'index.html'));

  // Externe Links im Standardbrowser öffnen, keine weiteren Fenster
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  // Die App-Seite nie verlassen
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); }
  });

  // Export (CSV / JSON): Speichern-unter-Dialog mit sinnvollem Startordner
  win.webContents.session.on('will-download', (_e, item) => {
    const isCsv = /\.csv$/i.test(item.getFilename());
    item.setSaveDialogOptions({
      title: isCsv ? 'Ergebnis als CSV speichern' : 'Turnier exportieren',
      defaultPath: path.join(app.getPath('documents'), item.getFilename()),
      filters: isCsv ? [{ name: 'CSV-Datei', extensions: ['csv'] }] : [{ name: 'Turnierdatei', extensions: ['json'] }],
    });
  });

  win.on('closed', () => { win = null; });
}

app.on('second-instance', () => {
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
});

const menuTemplate = [
  { label: 'Datei', submenu: [
      { label: 'Drucken …', accelerator: 'CmdOrCtrl+P', click: () => win && win.webContents.executeJavaScript('window.print()') },
      { type: 'separator' },
      { role: 'quit', label: 'Beenden' },
  ]},
  { label: 'Bearbeiten', submenu: [
      { role: 'undo', label: 'Rückgängig' }, { role: 'redo', label: 'Wiederholen' }, { type: 'separator' },
      { role: 'cut', label: 'Ausschneiden' }, { role: 'copy', label: 'Kopieren' }, { role: 'paste', label: 'Einfügen' },
      { role: 'selectAll', label: 'Alles auswählen' },
  ]},
  { label: 'Ansicht', submenu: [
      { role: 'reload', label: 'Neu laden' },
      { type: 'separator' },
      { role: 'resetZoom', label: 'Originalgröße' }, { role: 'zoomIn', label: 'Vergrößern' }, { role: 'zoomOut', label: 'Verkleinern' },
      { type: 'separator' },
      { role: 'togglefullscreen', label: 'Vollbild' },
      { role: 'toggleDevTools', label: 'Entwicklerwerkzeuge' },
  ]},
  { label: 'Hilfe', submenu: [
      { label: 'Speicherort der Daten anzeigen', click: () => shell.openPath(app.getPath('userData')) },
      { label: 'Über Wurfscheiben-Turnier-Manager', click: () => dialog.showMessageBox(win, {
          type: 'info', title: 'Über', message: 'Wurfscheiben-Turnier-Manager',
          detail: `Version ${app.getVersion()}\nTurnierauswertung Skeet & Trap\n\nDaten: ${app.getPath('userData')}`,
      }) },
  ]},
];

app.whenReady().then(() => {
  Menu.setApplicationMenu(Menu.buildFromTemplate(menuTemplate));
  createWindow();
});

app.on('window-all-closed', () => app.quit());
