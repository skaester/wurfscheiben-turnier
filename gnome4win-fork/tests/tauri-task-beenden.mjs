// Änderung 19 mit echtem Server: Tablet hart beenden, Gerätespeicher löschen → Stand kommt vom Turnier-PC zurück; Melden löscht ihn dort
import { spawn, execSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); const { standAn } = require('./stand-hilfe.js');   // Tablet am Stand anmelden
const __R = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');   // Ordner gnome4win-fork
const { chromium } = require('playwright');
const bin = process.argv[2];
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'tauri-home-'));
const drv = spawn('tauri-driver', [], { env: { ...process.env, HOME: home, XDG_DATA_HOME: path.join(home, '.local/share'), XDG_CONFIG_HOME: path.join(home, '.config') }, stdio: 'ignore' });
const W = 'http://127.0.0.1:4444', sleep = ms => new Promise(r => setTimeout(r, ms));
const req = async (m, u, b) => { const r = await fetch(W + u, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); const j = await r.json(); if (j.value && j.value.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value; };
let sid; for (let i = 0; i < 50 && !sid; i++) { try { sid = (await req('POST', '/session', { capabilities: { alwaysMatch: { 'tauri:options': { application: bin } } } })).sessionId; } catch (e) { await sleep(300); } } await sleep(1500);
const js = (f, ...a) => req('POST', `/session/${sid}/execute/sync`, { script: `return (${f}).apply(null, arguments)`, args: a });
const jsA = (body, ...a) => req('POST', `/session/${sid}/execute/async`, { script: `const done=arguments[arguments.length-1]; (async()=>{ ${body} })().then(done, e=>done('FEHLER '+e));`, args: a });
const out = [];
try {
  await req('POST', `/session/${sid}/execute/sync`, { script: fs.readFileSync(__R + '/../tests/testdaten.js', 'utf8'), args: [] });
  await js(() => { window.__errs = []; addEventListener('error', e => __errs.push(e.message)); loadDemo(); S.scores = {}; S.scores2 = {}; S.rounds = 3; S.netRep = {}; S.discipline = 'Skeet'; S.mode = 'sportlich'; S.netStands = 2; save(); render(); });
  const st = await jsA(`openSettings(); await new Promise(r=>setTimeout(r,500)); const sw=document.getElementById('sNet'); sw.checked=true; sw.dispatchEvent(new Event('change'));
    await new Promise(r=>setTimeout(r,1800)); return {port:NET.port, qrUrl:netQrUrl()};`);
  await js(() => document.querySelector('.sheet [data-a=done]').click()); await sleep(400);
  const qr = st.qrUrl.replace(/^http:\/\/[^/]+/, `http://127.0.0.1:${st.port}`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tablet-'));
  let ctx = await chromium.launchPersistentContext(dir, { viewport: { width: 1180, height: 820 } }); let p = ctx.pages()[0] || await ctx.newPage();
  await p.goto(qr); await p.waitForTimeout(900);
  await standAn(p, 'B'); await p.click('.seg.sq [data-sq]:nth-child(2)'); await p.waitForTimeout(900);
  for (const r of await p.$$('[data-m]')) { await r.$eval('.pill', e => e.click()); await p.waitForTimeout(50); }
  await (await p.$$('[data-m]'))[4].$eval('.tf[data-i="3"]', e => e.click()); await p.waitForTimeout(1200);
  const vor = await p.evaluate(() => Object.values(F).map(x => x.filter(y => y === '1').length).join('/'));
  execSync(`pgrep -f "${dir}" || true`).toString().trim().split(/\s+/).filter(Boolean).forEach(x => { try { process.kill(+x, 'SIGKILL'); } catch (e) {} });
  await sleep(800); try { await ctx.close(); } catch (e) {}
  /* Gerätespeicher bleibt */
  ctx = await chromium.launchPersistentContext(dir, { viewport: { width: 1180, height: 820 } }); p = ctx.pages()[0] || await ctx.newPage();
  await p.goto(qr); await p.waitForTimeout(2500);
  out.push(`Treffer je Schütze vorher ${vor} → nach Abschuss, mit Gerätespeicher: ` + await p.evaluate(() => Object.values(F).map(x => x.filter(y => y === '1').length).join('/') + ` · Stand ${STAND} · Rotte ${SQ ? sqOf().number : '-'} · „${(document.querySelector('.toast') || {}).textContent || '–'}“`));
  out.push('nach Neustart am Stand angemeldet: ' + await p.evaluate(() => SLOCK) + (await p.evaluate(() => SLOCK) ? '' : ' → Schloss: ' + await standAn(p, await p.evaluate(() => STAND))));
  await p.click('#send'); await p.click('.modal [data-r="1"]'); await sleep(2500);
  out.push('Meldung: ' + await p.evaluate(() => (document.querySelector('.toast') || {}).textContent) + ' · Programm Rotte 2/R1: ' + await js(() => S.squads[1].members.map(x => t1(x, 0)).join(',')));
  await sleep(5500);   // nächster Abgleich schickt „Zwischenstand löschen“
  const dev = await p.evaluate(() => DEV);
  const back = await (await fetch(`http://127.0.0.1:${st.port}/api/hello`, { method: 'POST', headers: { 'X-Pin': await js(() => NET.pin), 'Content-Type': 'application/json' }, body: JSON.stringify({ id: dev }) })).json();
  out.push('Zwischenstand beim Turnier-PC nach dem Melden: ' + (back.mine ? 'noch da' : 'gelöscht'));
  out.push('Seitenfehler Programm: ' + ((await js(() => __errs.join(' | '))) || 'keine'));
  await ctx.close();
} catch (e) { out.push('FEHLER ' + e.stack); }
console.log(out.join('\n'));
try { await req('DELETE', `/session/${sid}`); } catch (e) {} drv.kill(); process.exit(0);
