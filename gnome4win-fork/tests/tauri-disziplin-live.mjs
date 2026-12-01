// Änderung 05: neue Meldeseite (GNOME-Stil) + Stände – echter Server im Tauri-Programm, zwei Tablets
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
  await js(() => { window.__errs = []; addEventListener('error', e => __errs.push(e.message)); loadDemo(); S.scores = {}; S.scores2 = {}; S.rounds = 3; S.netRep = {}; S.discipline = 'Skeet'; S.tab = 'ergebnisse'; save(); render(); });
  // Setup: 2 Stände, Server an
  const st = await jsA(`openSettings(); await new Promise(r=>setTimeout(r,500)); document.querySelector('[data-ststep="1"]').click();
    const sw=document.getElementById('sNet'); sw.checked=true; sw.dispatchEvent(new Event('change')); await new Promise(r=>setTimeout(r,1800));
    return {port:NET.port, pin:NET.pin, qrUrl:netQrUrl(), stands:S.netStands, prev:document.getElementById('sStandPrev').textContent};`);
  out.push('Setup: ' + JSON.stringify(st));
  fs.writeFileSync(shotDir + '/srv-setup.png', Buffer.from(await req('GET', `/session/${sid}/screenshot`), 'base64'));
  await js(() => document.querySelector('.sheet [data-a=done]').click()); await sleep(400);
  const base = `http://127.0.0.1:${st.port}`, qr = st.qrUrl.replace(/^http:\/\/[^/]+/, base);
  b = await chromium.launch(); const errs = [];
  const tab = async () => { const p = await (await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(qr); await p.waitForTimeout(900); return p; };
  const c1 = await tab(), c2 = await tab();
  out.push('Tablet 1 per QR angemeldet: ' + await c1.evaluate(() => !!ST && !location.hash) + ' · Stände: ' + await c1.evaluate(() => Array.from({ length: nStands() }, (_, i) => standL(i)).join(',')) + ' · Hinweis: ' + await c1.$eval('.status h1', e => e.textContent));
  await js(() => { S.discipline = 'Mixed'; S.roundDisc = ['Skeet', 'Trap', 'Skeet', 'Trap']; save(); render(); }); await sleep(800);
  await c1.reload(); await c1.waitForTimeout(900);
  await standAn(c1, 'A'); await c1.click('.seg.sq [data-sq]:first-child'); await c1.click('[data-rd="1"]'); await c1.waitForTimeout(200);
  const info = () => c1.evaluate(() => `${document.querySelector('h2').textContent} · Tafel „${document.querySelector('.sign').innerText.replace(/\n/g, ' ')}“`);
  out.push('Mixed, Tablet auf Runde 2: ' + await info());
  await js(() => document.querySelector('.ctrl [data-rd="1"], [data-seg] [data-rd="1"], [data-rd="1"]').click()); await sleep(6000);
  out.push('PC schaltet Runde 2 um → Tablet nach 6 s: ' + await info() + ' · ' + await c1.evaluate(() => (document.querySelector('.toast') || {}).textContent));
  await c1.click('[data-m] .tf[data-i="0"]');
  await js(() => document.querySelector('[data-rd="1"]').click()); await sleep(6000);
  out.push('begonnen, PC schaltet zurück → ' + await info() + ' · Dialog: ' + await c1.evaluate(() => (document.querySelector('.dlg h3') || {}).textContent) + ' · Eingabe erhalten: ' + await c1.evaluate(() => Object.values(F)[0][0]));
  out.push('PC: Runde 2 jetzt ' + await js(() => roundDisc(1)));
  out.push('Seitenfehler Tablets: ' + (errs.join(' | ') || 'keine') + ' · Programm: ' + (await js(() => __errs.join(' | ')) || 'keine'));
} catch (e) { out.push('FEHLER ' + e.stack); }
console.log(out.join('\n'));
try { await req('DELETE', `/session/${sid}`); } catch (e) {} if (b) await b.close(); drv.kill(); process.exit(0);
