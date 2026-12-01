// Funktionstest der Tauri-App über WebDriver (tauri-driver + WebKitWebDriver, Linux).
// Aufruf: xvfb-run -a node test-webdriver.mjs <Pfad zur Binärdatei> [Screenshot.png]
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const bin = process.argv[2]; let shot = process.argv[3];
if (shot && fs.existsSync(shot) && fs.statSync(shot).isDirectory()) shot = path.join(shot, 'grundfunktion.png');   // Ordner → Bild darin
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'tauri-home-'));
const exp = fs.mkdtempSync(path.join(os.tmpdir(), 'tauri-exp-'));
const env = { ...process.env, HOME: home, XDG_DATA_HOME: path.join(home, '.local/share'), XDG_CONFIG_HOME: path.join(home, '.config'), TURNIER_EXPORT_DIR: exp };
const drv = spawn('tauri-driver', [], { env, stdio: 'ignore' });
const W = 'http://127.0.0.1:4444';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const req = async (m, u, b) => { const r = await fetch(W + u, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); const j = await r.json(); if (j.value && j.value.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value; };
const out = []; let sid;
const start = async () => { for (let i = 0; i < 50; i++) { try { sid = (await req('POST', '/session', { capabilities: { alwaysMatch: { 'tauri:options': { application: bin } } } })).sessionId; break; } catch (e) { await sleep(300); } } await sleep(1500); };
const DEMO = fs.readFileSync(new URL('../../tests/testdaten.js', import.meta.url), 'utf8');   // Testdaten (loadDemo)
const demo = () => req('POST', `/session/${sid}/execute/sync`, { script: DEMO, args: [] });
const js = (f, ...a) => req('POST', `/session/${sid}/execute/sync`, { script: `return (${f}).apply(null, arguments)`, args: a });
const jsAsync = (f) => req('POST', `/session/${sid}/execute/async`, { script: `const done=arguments[arguments.length-1]; (${f})().then(done, e=>done('FEHLER '+e))`, args: [] });
try {
  await start();
  out.push('Titel/Version: ' + await js(() => document.title) + ' | WebKit: ' + await js(() => navigator.userAgent.match(/AppleWebKit\/[\d.]+/)[0]));
  out.push('Tauri-Brücke: ' + await js(() => typeof window.__TAURI_INTERNALS__));
  out.push('Design: ' + await js(() => { const h = document.documentElement.innerHTML; return h.includes('libadwaita') ? 'GNOME' : h.includes('Breeze') ? 'KDE Plasma' : 'iOS'; }) + ' | Fenstertitel-Name: ' + await js(() => window.__TAURI_INTERNALS__.metadata?.currentWindow?.label || '-'));
  await demo();
  await js(() => { window.__errs = []; addEventListener('error', e => __errs.push(e.message)); localStorage.clear(); S = defaultState(); loadDemo(); S.participants.forEach((p, i) => S.scores[p.id] = [20 + i % 5, 21, 22, 23, 24]); save(); render(); });
  for (const tab of ['teilnehmer', 'rotten', 'ergebnisse', 'leistung', 'klassen', 'gesamt']) {
    const r = await js(t => { S.tab = t; render(); return document.querySelector('h1').textContent + ' (' + document.querySelectorAll('tr,.chip,.row').length + ' Elemente)'; }, tab);
    out.push('Tab ' + tab + ': ' + r);
  }
  out.push('Klasseneinteilung: ' + await js(() => { S.selRounds = [0, 1]; computeGroups(); save(); return Object.keys(S.groups).length + ' Schützen eingeteilt'; }));
  // Export über den Tauri-Befehl (Testmodus: ohne Dialog in TURNIER_EXPORT_DIR)
  out.push('Export JSON: ' + await jsAsync(() => new Promise(res => { const o = window.toast; window.toast = m => { window.toast = o; res(m); }; download('turnier-test.json', JSON.stringify(S), 'application/json'); setTimeout(() => res('kein Rückruf'), 5000); })));
  out.push('Export CSV:  ' + await jsAsync(() => new Promise(res => { const o = window.toast; window.toast = m => { window.toast = o; res(m); }; download('ergebnis.csv', '﻿A;B\r\n1;2', 'text/csv'); setTimeout(() => res('kein Rückruf'), 5000); })));
  const j = JSON.parse(fs.readFileSync(path.join(exp, 'turnier-test.json'), 'utf8'));
  const c = fs.readFileSync(path.join(exp, 'ergebnis.csv'));
  out.push(`Dateien: JSON ${j.participants.length} Teilnehmer | CSV mit BOM: ${c[0] === 0xEF && c[1] === 0xBB && c[2] === 0xBF}`);
  out.push('ASCII-Druck: ' + await js(() => { S.tab = 'gesamt'; render(); buildPrint(); return document.getElementById('printText').textContent.split('\n').length + ' Zeilen'; }));
  out.push('Drucken-Funktion vorhanden: ' + await js(() => typeof window.print));
  out.push('Seitenfehler: ' + ((await js(() => __errs)).join(' | ') || 'keine'));
  if (shot) { await js(() => { S.tab = 'ergebnisse'; render(); }); await sleep(400); fs.writeFileSync(shot, Buffer.from(await req('GET', `/session/${sid}/screenshot`), 'base64')); }
  await sleep(800); await req('DELETE', `/session/${sid}`); await sleep(1500);
  // Neustart: Daten müssen erhalten sein
  await start();
  out.push('Nach Neustart: ' + await js(() => S.participants.length + ' Teilnehmer, ' + Object.keys(S.groups).length + ' eingeteilt'));
  await req('DELETE', `/session/${sid}`);
} catch (e) { out.push('FEHLER ' + e.message); }
drv.kill(); console.log(out.join('\n'));
await new Promise(r => setTimeout(r, 1500));   // Programm beenden lassen, sonst schreibt es noch in den Ordner
for (const d of [home, exp]) try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); } catch {}
