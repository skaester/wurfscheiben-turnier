// Änderungen 29–32, 36, 38: Einstellungen in Tabs, Speicherort (mit Verschieben), Trap-Anlage / Platte wechseln,
// ältere Sicherung wiederherstellen, PIN bleibt gespeichert – Programmbefehle nachgebildet
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  const p = await b.newPage({ viewport: { width: 1100, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { let eigen = null; const STD = '/home/schiri/Dokumente/Wurfscheiben-Turnier-Manager'; const base = () => eigen || STD; window.__calls = [];
    const snap = JSON.stringify({ name: 'Alt', participants: [{ id: 'x', first: 'Erika', last: 'Alt', startNo: 1, gender: 'w' }], squads: [] });
    window.__TAURI_INTERNALS__ = { invoke: async (cmd, a) => { __calls.push(cmd);
      if (cmd === 'data_dir_get') return { path: base(), standard: STD, eigen: !!eigen };
      if (cmd === 'data_dir_set') { const alt = base(); eigen = a.path || null; return { path: base(), standard: STD, eigen: !!eigen, alt, verschoben: 7 }; }
      if (cmd === 'data_dir_pick') return '/media/usb/Turniere';
      if (cmd === 'backup_dir') return base() + '/Sicherungen';
      if (cmd === 'srv_protocol_dir') return base() + '/Meldungen';
      if (cmd === 'backup_write') return base() + '/Sicherungen/x/aktuell.json';
      if (cmd === 'backup_latest') return null;
      if (cmd === 'backup_list') return [{ name: 'aktuell.json', modified: 1796108000, size: 31000 }, { name: 'Sicherung_20261201-101500.json', modified: 1796100900, size: 30000 }];
      if (cmd === 'backup_read') return snap;
      throw 'nicht nachgebildet: ' + cmd; } }; });
  await p.goto('file://' + __R + '/web/index.html'); await p.waitForTimeout(400);
  await p.evaluate(() => { loadDemo(); S.discipline = 'Trap'; S.netRep = { [S.squads[0].id]: { 0: { at: 1, by: 'T', file: '/home/schiri/Dokumente/Wurfscheiben-Turnier-Manager/Meldungen/Pokal/R1.txt', detail: {} } } }; save(); render(); });
  await p.waitForTimeout(300);
  await p.click('#btnSettings'); await p.waitForTimeout(500);
  console.log('Tabs:', await p.evaluate(() => [...document.querySelectorAll('[data-stab]')].map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')).join(' · ')));
  // Turnier: Platte wechseln (die Trap-Anlage wird seit Änderung 45 in der Statistik umgeschaltet)
  await p.click('[data-stab="turnier"]');
  console.log('Schalter Trap-Anlage in den Einstellungen:', await p.evaluate(() => document.querySelector('[data-seg="strap"]') ? 'vorhanden (FALSCH)' : 'entfernt'));
  await p.click('[data-seg="strot"] [data-v="block"]');
  await p.click('[data-seg="sdisc"] [data-v="Skeet"]'); console.log('bei Skeet ausgeblendet:', await p.evaluate(() => document.getElementById('sTrapRotRow').style.display === 'none'));
  await p.click('[data-seg="sdisc"] [data-v="Trap"]');
  // Daten: Speicherort
  await p.click('[data-stab="daten"]'); await p.waitForTimeout(200);
  console.log('Speicherort:', await p.evaluate(() => document.getElementById('sDataDir').textContent), '· Standard-Knopf aktiv:', await p.evaluate(() => !document.getElementById('sDataStd').disabled));
  await p.click('#sDataPick'); await p.waitForTimeout(300);
  console.log('Rückfrage:', await p.evaluate(() => document.querySelector('.alert .m').innerText.replace(/\n+/g, ' | ')));
  await p.click('.alert [data-r="1"]'); await p.waitForTimeout(400);
  console.log('neu:', await p.evaluate(() => document.getElementById('sDataDir').textContent), '·', await p.evaluate(() => (document.querySelector('.toast') || {}).textContent));
  console.log('Protokollpfad angepasst:', await p.evaluate(() => Object.values(S.netRep)[0][0].file));
  console.log('Sicherung/Protokolle:', await p.evaluate(() => document.getElementById('sBkDir').textContent + ' · ' + document.getElementById('sProtDir').textContent));
  // „Fertig“ übernimmt die Trap-Einstellungen
  await p.click('[data-a=done]'); await p.waitForTimeout(400);
  console.log('gespeichert:', await p.evaluate(() => `trapRotation=${S.trapRotation}`));
  // Sicherung wiederherstellen
  await p.click('#btnSettings'); await p.waitForTimeout(500);
  console.log('wieder geöffnet im Tab:', await p.evaluate(() => document.querySelector('.stabs .on').dataset.stab));
  await p.click('#sBkList'); await p.waitForTimeout(400);
  console.log('Liste:', await p.evaluate(() => [...document.querySelectorAll('.bkitem')].map(x => x.innerText.replace(/\n+/g, ' ')).join(' || ')));
  await p.click('.bkitem[data-bk="1"]'); await p.waitForTimeout(300);
  console.log('Rückfrage:', await p.evaluate(() => [...document.querySelectorAll('.alert .m')].pop().innerText.replace(/\n+/g, ' | ')));
  await p.evaluate(() => [...document.querySelectorAll('.alert [data-r="1"]')].pop().click()); await p.waitForTimeout(1200);
  console.log('wiederhergestellt:', await p.evaluate(() => `${S.name} · ${S.participants.length} Teilnehmer · Einstellungen offen: ${!!document.querySelector('.sheet')}`), '· vorher gesichert:', await p.evaluate(() => __calls.filter(c => c === 'backup_write').length > 0));
  // PIN bleibt gespeichert
  console.log('PIN:', await p.evaluate(() => { const a = netNewPin(); return `neu ${a} · gespeichert ${netSavedPin()} · gleich ${a === netSavedPin()}`; }));
  console.log('Fehler:', errs.join(' | ') || 'keine'); await b.close();
})();
