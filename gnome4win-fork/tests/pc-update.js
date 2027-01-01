// Änderung 48: automatisches Update – Programmbefehle (update.rs) nachgebildet
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  // über HTTP statt file://: bei file:// verliert Chromium den localStorage beim Neuladen manchmal, wenn ein Init-Skript ihn benutzt
  const srv = require('http').createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(require('fs').readFileSync(__R + '/web/index.html')); }).listen(0);
  const URL0 = `http://127.0.0.1:${srv.address().port}/`;
  const b = require(__dirname + '/demo-hook.js')(await chromium.launch()); const errs = [];
  let bad = 0;
  const check = (name, ist, soll) => { const ok = JSON.stringify(ist) === JSON.stringify(soll); if (!ok) bad++; console.log(`${ok ? 'ok     ' : 'FEHLER '} ${name}: ${JSON.stringify(ist)}${ok ? '' : ' (erwartet ' + JSON.stringify(soll) + ')'}`); };
  const page = async (mode, lang = 'de') => {
    const p = await b.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 2 }); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([mode, lang]) => { localStorage.setItem('wurfscheiben-turnier-v1-lang', lang); window.__calls = []; window.__mode = mode;
      if (mode === 'browser') return;
      window.__TAURI_INTERNALS__ = { invoke: async (cmd) => { __calls.push(cmd);
        if (cmd === 'app_version') return '1.1.0';
        if (cmd === 'update_check') { if (__mode === 'neu') return { version: '1.2.0', current: '1.1.0', notes: 'Neu: Beispiel', date: null }; if (__mode === 'portabel') throw 'portabel'; if (__mode === 'offline') throw 'error sending request'; return null; }
        if (cmd === 'update_install') { if (window.__fail) throw 'Abbruch'; return null; }
        if (cmd === 'srv_start') return { port: 8080, addrs: ['10.0.0.1'] }; if (/^srv_(stop|publish)$/.test(cmd)) return null; if (/^srv_(take|presence)$/.test(cmd)) return [];
        if (/^(backup_|srv_protocol_dir|data_dir_get)/.test(cmd)) return cmd === 'data_dir_get' ? { path: '/x', standard: '/x', eigen: false } : null;
        throw 'nicht nachgebildet: ' + cmd; } }; }, [mode, lang]);
    await p.goto(URL0); return p;
  };
  const alertTxt = p => p.evaluate(() => { const a = document.querySelector('.alert-bd .alert'); return a ? a.innerText.replace(/\n+/g, ' | ') : 'kein Dialog'; });
  const toasts = p => p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '));

  // 1. neue Version vorhanden: Frage nach 5 s beim Start, „Später“ installiert nichts
  let p = await page('neu');
  await p.waitForTimeout(1500); check('vor 5 s noch keine Frage', await alertTxt(p), 'kein Dialog');
  await p.waitForTimeout(4500);
  const t = await alertTxt(p); console.log('Frage:', t);
  check('Frage nennt Versionen und Text', ['1.2.0', '1.1.0', 'Neu: Beispiel', 'Jetzt installieren'].every(x => t.includes(x)), true);
  await p.screenshot({ path: __O + '/update-frage.png' });
  await p.click('.alert-bd [data-r="0"]'); await p.waitForTimeout(300);
  check('Später → kein update_install', await p.evaluate(() => __calls.includes('update_install')), false);
  // Einstellungen → Daten: Version, Schalter, Knopf
  await p.evaluate(() => openSettings()); await p.waitForTimeout(400); await p.click('[data-stab="daten"]'); await p.waitForTimeout(300);
  check('Zeile Programm-Version sichtbar', await p.$eval('#sUpdRow', e => e.style.display !== 'none'), true);
  check('Version angezeigt', await p.$eval('#sVer', e => e.textContent), '1.1.0');
  await p.screenshot({ path: __O + '/update-einstellungen.png' });
  await p.click('#sUpdCheck'); await p.waitForTimeout(500);
  check('Knopf → Frage erneut', (await alertTxt(p)).includes('1.2.0'), true);
  await p.click('.alert-bd [data-r="1"]'); await p.waitForTimeout(6800);
  check('Jetzt installieren → update_install', await p.evaluate(() => __calls.filter(c => c === 'update_install').length), 1);
  check('Hinweis Herunterladen', (await toasts(p)).includes('Update wird heruntergeladen'), true);
  // Schalter aus → beim nächsten Start keine Prüfung
  await p.click('#sUpdAuto + span').catch(() => p.click('#sUpdAuto', { force: true })); await p.waitForTimeout(200);
  check('Schalter aus gespeichert', await p.evaluate(() => localStorage.getItem('wurfscheiben-update-auto')), '0');
  await p.reload(); await p.waitForTimeout(6000);
  check('Schalter aus: keine Prüfung beim Start', [await alertTxt(p), await p.evaluate(() => __calls.includes('update_check'))], ['kein Dialog', false]);
  await p.evaluate(() => localStorage.removeItem('wurfscheiben-update-auto')); await p.close();

  // 2. aktuell / portabel / offline: beim Start still, von Hand mit Hinweis
  for (const [m, soll] of [['aktuell', 'auf dem neuesten Stand'], ['portabel', 'portable Fassung'], ['offline', 'Keine Verbindung zum Update-Server']]) {
    p = await page(m); await p.waitForTimeout(6000);
    const still = await alertTxt(p) === 'kein Dialog' && !(await toasts(p));
    await p.evaluate(() => openSettings()); await p.waitForTimeout(400); await p.click('[data-stab="daten"]'); await p.click('#sUpdCheck'); await p.waitForTimeout(500);
    check(`${m}: Start still, von Hand Hinweis`, [still, (await toasts(p)).includes(soll)], [true, true]); await p.close();
  }
  // 3. ohne Programm (Browser): Zeile ausgeblendet, keine Prüfung
  p = await page('browser'); await p.waitForTimeout(500);
  await p.evaluate(() => openSettings()); await p.waitForTimeout(400);
  check('Browser: Zeile ausgeblendet', await p.$eval('#sUpdRow', e => e.style.display), 'none'); await p.close();
  // 6. Änderung 54: vor dem Installieren Server anhalten und Turnier sichern; nach einem Fehler läuft der Server wieder
  { const q = await page('neu'); await q.waitForTimeout(300);
    const r = await q.evaluate(async () => { loadDemo(); S.name = 'Vor dem Update'; await netStart(); __fail = true; __calls.length = 0;
      const u = updCheck(true); await new Promise(r => setTimeout(r, 300)); document.querySelector('.alert-bd [data-r="1"]').click(); await u;
      return [__calls.filter(c => /^(srv_stop|backup_write|update_install|srv_start)$/.test(c)), JSON.parse(localStorage.getItem(STORE_KEY)).name, NET.on]; });
    check('Update: Reihenfolge, gespeichert, Server wieder an', r, [['srv_stop', 'backup_write', 'update_install', 'srv_start'], 'Vor dem Update', true]); await q.close(); }
  // 5. Änderung 50: Hinweis nach einem Update
  const hinweis = async (vorher, daten) => { const q = await b.newPage({ viewport: { width: 1100, height: 900 } }); q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(([vorher, daten]) => { if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', '1');
      localStorage.clear(); localStorage.setItem('wurfscheiben-turnier-v1-lang', 'de'); localStorage.setItem('wurfscheiben-update-auto', '0');
      if (vorher) localStorage.setItem('wurfscheiben-version', vorher); if (daten) localStorage.setItem('wurfscheiben-turnier-v1', JSON.stringify({ name: 'X', participants: [], squads: [] }));
      window.__TAURI_INTERNALS__ = { invoke: async cmd => { if (cmd === 'app_version') return '1.2.0'; return null; } }; }, [vorher, daten]);
    await q.goto(URL0); await q.waitForTimeout(800);
    const r = [await toasts(q), await q.evaluate(() => localStorage.getItem('wurfscheiben-version'))]; await q.close(); return r; };
  check('Neuinstallation ohne Daten: kein Hinweis', await hinweis(null, false), ['', '1.2.0']);
  check('von 1.1.0 (ohne gemerkte Nummer), mit Daten', await hinweis(null, true), ['Programm aktualisiert auf Version 1.2.0', '1.2.0']);
  check('gemerkte 1.1.0 → 1.2.0', await hinweis('1.1.0', true), ['Programm aktualisiert: 1.1.0 → 1.2.0', '1.2.0']);
  check('gleiche Version: kein Hinweis', await hinweis('1.2.0', true), ['', '1.2.0']);
  // 4. Englisch
  p = await page('neu', 'en'); await p.waitForTimeout(6000); console.log('EN Frage:', await alertTxt(p));
  await p.click('.alert-bd [data-r="0"]'); await p.evaluate(() => openSettings()); await p.waitForTimeout(400); await p.click('[data-stab="daten"]');
  console.log('EN Zeile:', await p.$eval('#sUpdRow', e => e.innerText.replace(/\n+/g, ' | '))); await p.close();
  console.log(bad ? `FEHLER: ${bad} Prüfungen` : 'alle Prüfungen ok');
  console.log('Fehler:', errs.join(' | ') || 'keine'); srv.close(); await b.close();
})();
