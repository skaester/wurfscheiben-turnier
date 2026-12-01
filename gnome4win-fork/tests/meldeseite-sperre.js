const { standAn } = require('./stand-hilfe.js');   // Tablet am Stand anmelden
const __R = require('path').resolve(__dirname, '..'), __O = require('path').join(__dirname, 'out');   // Ordner gnome4win-fork / Ausgaben
require('fs').mkdirSync(__O, { recursive: true });
const { chromium } = require('playwright');
const U = 'file://' + __R + '/src-tauri/src/schiri.html?demo&o=0';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await (await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(U + '#pin=1234'); await p.waitForTimeout(300);
  const st = async l => console.log(l.padEnd(38), await p.evaluate(() => `Rotte ${SQ} Runde ${RD == null ? '-' : RD + 1} · gesperrt: ${started()} · Verwerfen sichtbar: ${!document.querySelector('#discard').classList.contains('hide')} · Toast: ${(document.querySelector('.toast') || {}).textContent || '–'}`));
  await standAn(p, 'B'); await p.click('[data-sq="s1"]'); await st('Rotte 2 gewählt');
  await p.click('[data-rd="2"]'); await st('Runde 3 gewählt (noch frei)');
  await p.click('[data-m] .tf[data-i="0"]'); await st('erstes Feld gesetzt');
  await p.click('[data-rd="3"]'); await st('Runde 4 antippen');
  await p.click('[data-sq="s0"]'); await st('Rotte 1 antippen');
  await p.screenshot({ path: __O + '/8-gesperrt.png' });
  await p.reload(); await p.waitForTimeout(300); await st('nach Neuladen');
  await p.click('[data-rd="0"]'); await p.fill('.dlg input', 'falsch'); await p.click('.dlg [data-r="1"]'); await p.waitForTimeout(100); await st('rote Runde 1, falsches Passwort');
  await p.click('[data-rd="0"]'); await p.fill('.dlg input', 'demo'); await p.click('.dlg [data-r="1"]'); await p.waitForTimeout(100);
  await st('rote Runde 1, Passwort demo'); console.log('Runde 1 jetzt rot:', await p.$eval('[data-rd="0"]', e => e.classList.contains('done')));
  await p.click('#discard'); await p.click('.dlg [data-r="1"]'); await p.waitForTimeout(100); await st('Eingaben verworfen');
  await p.click('[data-rd="3"]'); await st('Runde 4 antippen');
  console.log('Fehler:', errs.join() || 'keine'); await b.close();
})();
