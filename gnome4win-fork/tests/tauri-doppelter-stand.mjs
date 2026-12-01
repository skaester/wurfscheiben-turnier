// Änderung 13/23: zwei Tablets – nur ein Tablet je Stand, gleiche Rotte/Runde, Meldung des anderen Tablets; Anzeige am Turnier-PC; alle Tablets trennen
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); const { standAn } = require('./stand-hilfe.js');   // Tablet am Stand anmelden
const __R = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');   // Ordner gnome4win-fork
const { chromium } = require('playwright');
const bin = process.argv[2], shotDir = process.argv[3];
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'tauri-home-'));
const drv = spawn('tauri-driver', [], { env: { ...process.env, HOME: home, XDG_DATA_HOME: path.join(home, '.local/share'), XDG_CONFIG_HOME: path.join(home, '.config') }, stdio: 'ignore' });
const W = 'http://127.0.0.1:4444', sleep = ms => new Promise(r => setTimeout(r, ms));
const req = async (m, u, b) => { const r = await fetch(W + u, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); const j = await r.json(); if (j.value && j.value.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value; };
let sid; for (let i = 0; i < 50 && !sid; i++) { try { sid = (await req('POST', '/session', { capabilities: { alwaysMatch: { 'tauri:options': { application: bin } } } })).sessionId; } catch (e) { await sleep(300); } } await sleep(1500);
const js = (f, ...a) => req('POST', `/session/${sid}/execute/sync`, { script: `return (${f}).apply(null, arguments)`, args: a });
const jsA = (body, ...a) => req('POST', `/session/${sid}/execute/async`, { script: `const done=arguments[arguments.length-1]; (async()=>{ ${body} })().then(done, e=>done('FEHLER '+e));`, args: a });
const out = []; let b;
try {
  await req('POST', `/session/${sid}/execute/sync`, { script: fs.readFileSync(__R + '/../tests/testdaten.js', 'utf8'), args: [] });
  await js(() => { window.__errs = []; addEventListener('error', e => __errs.push(e.message)); loadDemo(); S.scores = {}; S.scores2 = {}; S.rounds = 3; S.netRep = {}; S.discipline = 'Skeet'; S.netStands = 3; S.tab = 'ergebnisse'; save(); render(); });
  const st = await jsA(`openSettings(); await new Promise(r=>setTimeout(r,500)); const sw=document.getElementById('sNet'); sw.checked=true; sw.dispatchEvent(new Event('change'));
    await new Promise(r=>setTimeout(r,1800)); return {port:NET.port, pin:NET.pin, qrUrl:netQrUrl()};`);
  await js(() => document.querySelector('.sheet [data-a=done]').click()); await sleep(400);
  const qr = st.qrUrl.replace(/^http:\/\/[^/]+/, `http://127.0.0.1:${st.port}`);
  b = await chromium.launch(); const errs = [];
  const tab = async name => { const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 }); await ctx.addInitScript(n => { try { localStorage.setItem('ref', n); } catch (e) {} }, name);   // auf about:blank gibt es keinen Speicher
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(qr); await p.waitForTimeout(900); return p; };
  const c1 = await tab('Schiri Eins'), c2 = await tab('Schiri Zwei');
  const dlg = p => p.evaluate(() => { const d = document.querySelector('.dlg'); return d ? d.innerText.replace(/\n+/g, ' | ') : 'kein Dialog'; });
  const tile = p => p.$eval('#stile', e => e.className.replace(/\s+/g, ' ').trim() + ' | ' + e.innerText.replace(/\n+/g, ' '));
  out.push('Tablet 1 meldet Stand A an: ' + await standAn(c1, 'A')); await sleep(6000);
  await c2.evaluate(() => { STAND = 'A'; draw(); }); await sleep(300);
  out.push('Tablet 2 sieht Stand A: ' + await tile(c2));
  out.push('Tablet 2 meldet Stand A an: ' + await standAn(c2, 'A') + ' → ' + await dlg(c2));
  await c2.click('.modal [data-r="1"]');
  out.push('Tablet 2 meldet Stand B an: ' + await standAn(c2, 'B')); await sleep(4000);
  await js(() => { S.tab = 'meldungen'; render(); }); await sleep(3500);
  out.push('Turnier-PC, Tab Meldungen: ' + await js(() => { const e = document.getElementById('mTabs'); return e ? e.innerText.replace(/\n+/g, ' | ') : 'kein Feld'; }));
  fs.writeFileSync(shotDir + '/pc-meldungen-tablets.png', Buffer.from(await req('GET', `/session/${sid}/screenshot`), 'base64'));
  await js(() => { S.tab = 'ergebnisse'; render(); }); await sleep(3500);
  out.push('Turnier-PC, Ergebnisse: ' + await js(() => { const e = document.getElementById('netDev'); return e.innerText.replace(/\n+/g, ' | ') + ' · rot markiert: ' + e.querySelectorAll('.bad').length; }));
  fs.writeFileSync(shotDir + '/pc-tablets.png', Buffer.from(await req('GET', `/session/${sid}/screenshot`), 'base64'));
  // gleiche Rotte und Runde
  await c1.click('.seg.sq [data-sq]:nth-child(1)'); await sleep(6500);
  await c2.click('.seg.sq [data-sq]:nth-child(1)'); await c2.waitForTimeout(200); out.push('Tablet 2 wählt Rotte 1 (Runde 1 auf Tablet 1) → ' + await dlg(c2));
  await c2.click('.modal [data-r="1"]'); await c2.waitForTimeout(300);
  // beide geben ein, Tablet 2 meldet
  for (const p of [c1, c2]) for (const r of await p.$$('[data-m]')) await r.$eval('.pill', e => e.click());
  await c2.click('#send'); await c2.click('.modal [data-r="1"]'); await sleep(2500);
  out.push('Tablet 2 meldet: ' + await c2.evaluate(() => (document.querySelector('.toast') || {}).textContent));
  await sleep(6000);
  out.push('Tablet 1 → ' + await dlg(c1));
  out.push('  Tablet 1 Liste nur lesen: ' + await c1.evaluate(() => !!document.querySelector('.list.ro')) + ' · Eingaben noch da: ' + await c1.evaluate(() => Object.values(F).flat().filter(x => x).length) + ' · Melden-Knopf sichtbar: ' + await c1.evaluate(() => !document.querySelector('#send').classList.contains('hide')));
  await c1.click('.modal [data-r="1"]'); await c1.screenshot({ path: shotDir + '/t1-anderes-tablet.png' });
  out.push('  Programm: Rotte 1 Runde 1 gemeldet von ' + await js(() => { const x = S.netRep[S.squads[0].id][0]; return x.by + ', Stand ' + x.stand; }));
  // Stand freigeben → Turnier-PC zeigt Stand B frei
  await c2.click('#lock'); await c2.click('.modal [data-r="1"]'); await sleep(3500);
  out.push('Tablet 2 gibt Stand B frei, Turnier-PC: ' + await js(() => document.getElementById('netDev').innerText.replace(/\n+/g, ' | ')));
  // Turnier-PC: alle Tablets trennen → neue PIN, Tablets müssen sich neu anmelden
  const pin0 = await js(() => NET.pin);
  await jsA(`S.tab='meldungen'; render(); await new Promise(r=>setTimeout(r,3500)); document.getElementById('mKick').click(); await new Promise(r=>setTimeout(r,400));
    document.querySelector('.alert [data-r="1"]').click(); await new Promise(r=>setTimeout(r,800)); return 1;`);
  const pin1 = await js(() => NET.pin);
  out.push('alle Tablets trennen: neue PIN ' + (pin1 !== pin0) + ' · Tab Meldungen: ' + await js(() => document.getElementById('mTabs').innerText.replace(/\n+/g, ' | ')));
  await sleep(6000);
  for (const [n, p] of [['Tablet 1', c1], ['Tablet 2', c2]]) out.push(n + ' → ' + await dlg(p) + ' · Anmeldeseite: ' + await p.evaluate(() => !!document.getElementById('pin')));
  for (const p of [c1, c2]) await p.click('.modal [data-r="1"]');
  await c2.fill('#pin', pin0); await c2.click('#login'); await sleep(600); out.push('Tablet 2 mit alter PIN: ' + await c2.evaluate(() => (document.querySelector('.toast') || {}).textContent));
  await c2.fill('#pin', pin1); await c2.click('#login'); await sleep(900);
  out.push('Tablet 2 mit neuer PIN, Stand A anmelden (vorher Tablet 1): ' + await standAn(c2, 'A'));
  // Tablet 1 öffnet die Seite neu über den neuen QR-Code: Schloss offen, Stand frei wählbar
  const qr1 = (await js(() => netQrUrl())).replace(/^http:\/\/[^/]+/, `http://127.0.0.1:${st.port}`);
  await c1.goto('about:blank'); await c1.goto(qr1); await c1.waitForTimeout(1500);
  out.push('Tablet 1 per neuem QR-Code: angemeldet ' + await c1.evaluate(() => SLOCK) + ' · Stand ' + await c1.$eval('#stile .num', e => e.textContent) + ' · Kachel „' + (await c1.innerText('#stile')).replace(/\s+/g, ' ') + '“');
  out.push('  noch laufende (gemeldete) Runde von vorhin: ' + await c1.evaluate(() => started()) + ' → Stand antippen: ' + await c1.evaluate(() => { document.getElementById('stile').click(); return STAND; }));
  out.push('  Stand C anmelden → ' + await standAn(c1, 'C') + ' · laufende Runde weiter: ' + await c1.evaluate(() => `Rotte ${sqOf().number} · Runde ${RD + 1} · Felder ${Object.values(F).flat().filter(x => x).length} · Stand ${STAND}`));
  out.push('Seitenfehler Tablets: ' + (errs.join(' | ') || 'keine') + ' · Programm: ' + ((await js(() => __errs.join(' | '))) || 'keine'));
} catch (e) { out.push('FEHLER ' + e.stack); }
console.log(out.join('\n'));
try { await req('DELETE', `/session/${sid}`); } catch (e) {} if (b) await b.close(); drv.kill(); process.exit(0);
