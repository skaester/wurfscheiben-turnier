// Änderung 13: zwei Tablets – gleicher Stand, gleiche Rotte/Runde, Meldung des anderen Tablets; Anzeige am Turnier-PC
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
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
  const tab = async name => { const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 }); await ctx.addInitScript(n => localStorage.setItem('ref', n), name);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(qr); await p.waitForTimeout(900); return p; };
  const c1 = await tab('Schiri Eins'), c2 = await tab('Schiri Zwei');
  const dlg = p => p.evaluate(() => { const d = document.querySelector('.dlg'); return d ? d.innerText.replace(/\n+/g, ' | ') : 'kein Dialog'; });
  await c1.click('[data-st="A"]'); await sleep(6500);
  out.push('Tablet 2 sieht Stand A belegt: ' + await c2.$eval('[data-st="A"]', e => e.classList.contains('busy') + ' · ' + e.title));
  await c2.click('[data-st="A"]'); await c2.waitForTimeout(200); out.push('Tablet 2 wählt A → ' + await dlg(c2));
  await c2.click('.modal [data-r="1"]'); await sleep(6500);
  await js(() => render()); await sleep(800);
  out.push('Turnier-PC: ' + await js(() => { const e = document.getElementById('netDev'); return e.innerText.replace(/\n+/g, ' | ') + ' · rot markiert: ' + e.querySelectorAll('.bad').length; }));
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
  // Abmelden → verschwindet beim Turnier-PC
  await c2.click('#lock'); await c2.click('.modal [data-r="1"]'); await sleep(3500);
  out.push('nach Abmelden Tablet 2, Turnier-PC: ' + await js(() => document.getElementById('netDev').innerText));
  out.push('Seitenfehler Tablets: ' + (errs.join(' | ') || 'keine') + ' · Programm: ' + ((await js(() => __errs.join(' | '))) || 'keine'));
} catch (e) { out.push('FEHLER ' + e.stack); }
console.log(out.join('\n'));
try { await req('DELETE', `/session/${sid}`); } catch (e) {} if (b) await b.close(); drv.kill(); process.exit(0);
