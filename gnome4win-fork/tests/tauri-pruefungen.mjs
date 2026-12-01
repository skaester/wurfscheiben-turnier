// End-to-End: Tauri-Fork (Linux) mit Schiedsrichter-Server; Meldungen per HTTP und über die Meldeseite (Chromium)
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
const DEMO = fs.readFileSync(__R + '/../tests/testdaten.js', 'utf8');
const out = [];
try {
  await req('POST', `/session/${sid}/execute/sync`, { script: DEMO, args: [] });
  await js(() => { window.__errs = []; addEventListener('error', e => __errs.push(e.message)); loadDemo(); S.scores = {}; S.scores2 = {}; S.rounds = 3; S.netRep = {}; S.tab = 'ergebnisse'; save(); render(); });
  // Server über das Setup einschalten
  const st = await jsA(`openSettings(); await new Promise(r=>setTimeout(r,500)); const sw=document.getElementById('sNet'); sw.checked=true; sw.dispatchEvent(new Event('change'));
    await new Promise(r=>setTimeout(r,1500)); return {on:NET.on, port:NET.port, addrs:NET.addrs, pin:NET.pin, info:document.getElementById('sNetInfo').innerText, pinShown:document.getElementById('sNetPin').innerText};`);
  out.push('Server: ' + JSON.stringify(st));
  await js(() => document.querySelector('.sheet [data-a=done]').click()); await sleep(500);
  out.push('Statuszeile Ergebnisse: ' + await js(() => document.querySelector('.netbar')?.innerText.replace(/\s+/g, ' ') || '–'));
  const base = `http://127.0.0.1:${st.port}`, H = p => ({ 'X-Pin': p, 'Content-Type': 'application/json' });
  const page = await fetch(base + '/'); out.push(`GET / → ${page.status}, ${(await page.text()).length} Zeichen`);
  out.push('GET /api/tr → ' + JSON.stringify(Object.keys(await (await fetch(base + '/api/tr')).json())));
  out.push('GET /api/state falsche PIN → ' + (await fetch(base + '/api/state', { headers: H('0000') })).status);
  const state = await (await fetch(base + '/api/state', { headers: H(st.pin) })).json();
  out.push(`GET /api/state → ${state.squads.length} Rotten, ${state.rounds} Runden, Mitglieder Rotte 1: ${state.squads[0].members.map(m => m.nr).join(',')} | Felder: ${Object.keys(state.squads[0].members[0]).join(',')}`);
  const sq = state.squads[0], ids = sq.members.map(m => m.id);
  const submit = async (body, pin = st.pin) => { const r = await fetch(base + '/api/submit', { method: 'POST', headers: H(pin), body: JSON.stringify(body) }); return r.status + ' ' + JSON.stringify(await r.json()); };
  // Runde 1: einer krank
  out.push('Meldung R1 (1 abgewählt) → ' + await submit({ squad: sq.id, round: 0, by: 'Test', results: ids.slice(1).map((pid, i) => ({ pid, t1: 20 + i, t2: null })), skipped: [ids[0]] }));
  out.push('  im Programm: ' + await js((ids) => ids.map(pid => t1(pid, 0)).join(',') + ' | gesperrt: ' + JSON.stringify(S.netRep), ids));
  out.push('Nochmal R1 → ' + await submit({ squad: sq.id, round: 0, results: ids.map(pid => ({ pid, t1: 1, t2: null })), skipped: [] }));
  out.push('Falsche PIN → ' + await submit({ squad: sq.id, round: 1, results: [], skipped: [] }, '9999'));
  out.push('Unvollständig → ' + await submit({ squad: sq.id, round: 1, results: ids.slice(2).map(pid => ({ pid, t1: 5, t2: null })), skipped: [] }));
  out.push('Zu viele Treffer → ' + await submit({ squad: sq.id, round: 1, results: ids.map(pid => ({ pid, t1: 26, t2: null })), skipped: [] }));
  await js((pid) => { (S.scores[pid] || (S.scores[pid] = []))[1] = 17; save(); }, ids[0]);
  out.push('Konflikt mit PC-Eingabe → ' + await submit({ squad: sq.id, round: 1, results: ids.map(pid => ({ pid, t1: 18, t2: null })), skipped: [] }));
  out.push('gleiche Werte wie PC → ' + await submit({ squad: sq.id, round: 1, results: ids.map((pid, i) => ({ pid, t1: i === 0 ? 17 : 19, t2: null })), skipped: [] }));
  out.push('Stand neu: Rotte 1 gemeldet ' + JSON.stringify((await (await fetch(base + '/api/state', { headers: H(st.pin) })).json()).squads[0].reported));
  out.push('Markierte Felder im Tab Ergebnisse: ' + await js(() => { render(); return document.querySelectorAll('.sc.netrep').length; }));
  // Meldeseite im Browser (Chromium, Handy-Format)
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await pg.goto(base + '/'); await pg.waitForTimeout(500);
  await pg.screenshot({ path: shotDir + '/s1-login.png' });
  await pg.fill('#pin', st.pin); await pg.fill('#ref', 'Schiri Müller'); await pg.click('#login'); await pg.waitForTimeout(800);
  out.push('Tablet am Stand A angemeldet: ' + await standAn(pg, 'A'));
  await pg.click('[data-sq]:nth-child(2)'); await pg.waitForTimeout(200); await pg.click('[data-rd="0"]'); await pg.waitForTimeout(200);
  const rows = await pg.$$('[data-m]'); for (let i = 0; i < rows.length; i++) { if (i === 2) { await rows[i].$eval('.chk', c => { c.checked = false; c.dispatchEvent(new Event('change')); }); continue; } await (await rows[i].$('.pill')).click(); const f = await rows[i].$$('.tf'); for (let k = 0; k < 10 - i; k++) await f[k].click(); }
  await pg.screenshot({ path: shotDir + '/s2-eingabe.png' });
  await pg.click('#send'); await pg.waitForTimeout(300); await pg.screenshot({ path: shotDir + '/s3-frage.png' });
  await pg.click('.modal [data-r="1"]'); await pg.waitForTimeout(1800);
  out.push('Meldeseite: ' + await pg.evaluate(() => document.querySelector('.toast')?.innerText));
  await pg.screenshot({ path: shotDir + '/s4-gemeldet.png' });
  await pg.click('[data-sq]:nth-child(2)').catch(() => {}); await pg.waitForTimeout(300);
  out.push('Runde 1 von Rotte 2 jetzt gesperrt: ' + await pg.evaluate(() => document.querySelector('[data-rd="0"]').classList.contains('done')));
  await b.close();
  out.push('  im Programm Rotte 2/R1: ' + await js(() => { const s = S.squads[1]; return s.members.map(pid => t1(pid, 0) ?? '–').join(',') + ' | von ' + S.netRep[s.id][0].by + ' | abgewählt ' + S.netRep[s.id][0].skipped.length; }));
  // jagdlich
  await js(() => { S.mode = 'jagdlich'; S.targets = 15; save(); }); await sleep(800);
  const st2 = await (await fetch(base + '/api/state', { headers: H(st.pin) })).json(); const sq3 = st2.squads[2];
  out.push('jagdlich: ' + st2.jagd + ', ' + st2.targets + ' Scheiben | T1+T2 zu hoch → ' + await submit({ squad: sq3.id, round: 0, results: sq3.members.map(m => ({ pid: m.id, t1: 10, t2: 6 })), skipped: [] }));
  out.push('  gültig → ' + await submit({ squad: sq3.id, round: 0, results: sq3.members.map(m => ({ pid: m.id, t1: 10, t2: 4 })), skipped: [] }) + ' | ' + await js((p) => `T1 ${t1(p, 0)} T2 ${t2(p, 0)}`, sq3.members[0].id));
  // Server aus
  await jsA(`await netStop(); return 1;`); await sleep(600);
  let off = 'erreichbar'; try { await fetch(base + '/api/tr', { signal: AbortSignal.timeout(1500) }); } catch (e) { off = 'nicht mehr erreichbar'; }
  out.push('Server aus: ' + off);
  out.push('Seitenfehler: ' + ((await js(() => __errs)).join(' | ') || 'keine'));
  await req('DELETE', `/session/${sid}`);
} catch (e) { out.push('FEHLER ' + e.message); }
drv.kill(); console.log(out.join('\n')); fs.rmSync(home, { recursive: true, force: true });
