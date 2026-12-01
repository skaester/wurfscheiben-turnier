// Änderung 05: neue Meldeseite (GNOME-Stil) + Stände – echter Server im Tauri-Programm, zwei Tablets
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); const { standAn } = require('./stand-hilfe.js');   // Tablet am Stand anmelden
const __R = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');   // Ordner gnome4win-fork
const { chromium } = require('playwright');
const bin = process.argv[2], shotDir = process.argv[3];
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'tauri-home-'));
const drv = spawn('tauri-driver', [], { env: { ...process.env, TURNIER_EXPORT_DIR: process.argv[4], HOME: home, XDG_DATA_HOME: path.join(home, '.local/share'), XDG_CONFIG_HOME: path.join(home, '.config') }, stdio: 'ignore' });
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
  // Tablet 1: Stand A, Rotte 1; Tablet 2: Stand B, Rotte 2 – beide Runde 1
  const play = async (p, st, sqn, misses) => { await standAn(p, st); await p.click(`[data-sq]:nth-child(${sqn})`); await p.waitForTimeout(150);
    const rows = await p.$$('[data-m]'); for (let i = 0; i < rows.length; i++) { await rows[i].$eval('.pill', e => e.click()); for (let k = 0; k < misses + i; k++) await rows[i].$eval(`.tf[data-i="${k}"]`, e => e.click()); } };
  await play(c1, 'A', 1, 2); await play(c2, 'B', 2, 4);
  // gesperrt nach dem ersten Schuss
  await c1.click('#stile'); await c1.click('[data-rd="1"]'); await c1.click('[data-sq]:nth-child(2)');
  out.push('Tablet 1 nach Wechselversuch: ' + await c1.evaluate(() => `Stand ${STAND}, Rotte ${sqOf().number}, Runde ${RD + 1}`) + ' · ' + await c1.$eval('.toast', e => e.textContent));
  await c1.screenshot({ path: shotDir + '/t1-laufend.png' });
  // Neuladen: laufende Runde kommt wieder
  await c1.reload(); await c1.waitForTimeout(900);
  out.push('nach Neuladen: ' + await c1.evaluate(() => `Stand ${STAND}, Rotte ${sqOf().number}, Runde ${RD + 1}, Felder gesetzt ${Object.values(F).flat().filter(x => x).length}`));
  // beide melden gleichzeitig
  await c1.click('#send'); await c2.click('#send'); await c1.waitForTimeout(200);
  await Promise.all([c1.click('.modal [data-r="1"]'), c2.click('.modal [data-r="1"]')]); await sleep(2200);
  out.push('Meldungen: T1 „' + await c1.evaluate(() => (document.querySelector('.toast') || {}).textContent) + '“ · T2 „' + await c2.evaluate(() => (document.querySelector('.toast') || {}).textContent) + '“');
  out.push('  Programm: ' + await js(() => S.squads.slice(0, 2).map(s => `Rotte ${s.number}: ${s.members.map(p => t1(p, 0)).join(',')} · Stand ${S.netRep[s.id][0].stand}`).join(' | ')));
  out.push('  Tooltip: ' + await js(() => { render(); return document.querySelector('.sc.netrep').title; }));
  out.push('  Tablet 1 danach: ' + await c1.evaluate(() => `Runde ${RD + 1} gewählt, Runde 1 rot: ${document.querySelector('[data-rd="0"]').classList.contains('done')}, gesperrt: ${started()}`));
  await c1.screenshot({ path: shotDir + '/t1-nach-meldung.png' });
  // rote Runde am Tablet zurücksetzen – Siegel-Passwort am Server setzen
  await js(() => { sealPw = 'geheim1'; });
  await c1.click('[data-rd="0"]'); await c1.fill('.dlg input', 'falsch'); await c1.click('.dlg [data-r="1"]'); await sleep(1500);
  out.push('Zurücksetzen falsches Passwort: ' + await c1.evaluate(() => document.querySelector('.toast').textContent));
  await c1.click('[data-rd="0"]'); await c1.fill('.dlg input', 'geheim1'); await c1.click('.dlg [data-r="1"]'); await sleep(1500);
  out.push('Zurücksetzen richtiges Passwort: ' + await c1.evaluate(() => document.querySelector('.toast').textContent) + ' · Programm Rotte 1 Runde 1: ' + await js(() => S.squads[0].members.map(p => t1(p, 0)).join(',') + ' gemeldet: ' + !!(S.netRep[S.squads[0].id] || {})[0]));
  // Stände am Server auf 1 → Tablet zeigt nur A
  await js(() => { S.netStands = 1; save(); }); await sleep(800); await c2.reload(); await c2.waitForTimeout(900);
  out.push('Server 1 Stand → Tablet 2: ' + await c2.evaluate(() => Array.from({ length: nStands() }, (_, i) => standL(i)).join(',')) + ', gewählt ' + await c2.evaluate(() => STAND));
  /* Sprache: im Browser geprüft (Programm startet beim Wechsel neu) */ if (0) {
  await js(() => { I18N.setLang('en'); save(); }); await sleep(800); await c2.reload(); await c2.waitForTimeout(900);
  out.push('Englisch: ' + await c2.evaluate(() => [...document.querySelectorAll('.lbl')].map(x => x.firstChild.textContent).join(' / ') + ' · ' + document.querySelector('#theme button').title));
  }
  await sleep(1500);
  out.push('Protokollordner im Setup: ' + await jsA(`openSettings(); await new Promise(r=>setTimeout(r,700)); const t=document.getElementById('sProtDir').textContent; document.querySelector('.sheet [data-a=cancel]').click(); return t;`));
  out.push('gespeicherte Pfade: ' + await js(() => Object.values(S.netRep).flatMap(x => Object.values(x)).map(e => e.file || '–').join(' | ')));
  // Änderung 21: Meldung Rotte 2 / Runde 1 am Turnier-PC bearbeiten
  out.push('Bearbeiten: ' + await jsA(`S.meld={sq:S.squads[1].id, r:0}; S.tab='meldungen'; render(); await new Promise(r=>setTimeout(r,300));
    const sw=document.querySelector('#mEdit'); sw.checked=true; sw.dispatchEvent(new Event('change')); await new Promise(r=>setTimeout(r,400));
    document.querySelector('#pw1').value=NET.pin; document.querySelector('.alert-bd [data-r="1"]').click(); await new Promise(r=>setTimeout(r,400));
    const pid=S.squads[1].members[0], before=t1(pid,0);
    document.querySelector('.mf.ed[data-p="'+pid+'"][data-i="0"]').click(); await new Promise(r=>setTimeout(r,200));
    const sw2=document.querySelector('#mEdit'); sw2.checked=false; sw2.dispatchEvent(new Event('change')); await new Promise(r=>setTimeout(r,400));
    document.querySelector('.alert-bd [data-r="1"]').click(); await new Promise(r=>setTimeout(r,1500));
    const e=S.netRep[S.squads[1].id][0]; return 'T1 '+before+' → '+t1(pid,0)+' · Datei '+(e.file||'').split('/').pop()+' · '+((document.querySelector('.toast')||{}).textContent||'');`));
  await sleep(500);
  { const f = await js(() => S.netRep[S.squads[1].id][0].file); const t = fs.readFileSync(f, 'utf8');
    out.push('Protokolldatei: ' + (t.match(/SCHIEDSRICHTER-MELDUNG/g) || []).length + '× Meldung, ' + (t.match(/RUNDE AM TURNIER-PC GEÄNDERT/g) || []).length + '× geändert · Änderungszeile: ' + ((t.match(/Änderungen:\r?\n(.*)/) || [])[1] || '–').trim());
    fs.writeFileSync(path.join(process.argv[4], 'geaendert-beispiel.txt'), t); }
  out.push('Seitenfehler Tablets: ' + (errs.join(' | ') || 'keine') + ' · Programm: ' + (await js(() => __errs.join(' | ')) || 'keine'));
} catch (e) { out.push('FEHLER ' + e.stack); }
console.log(out.join('\n'));
try { await req('DELETE', `/session/${sid}`); } catch (e) {} if (b) await b.close(); drv.kill(); process.exit(0);
