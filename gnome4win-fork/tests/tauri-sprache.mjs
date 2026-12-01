// Tauri (Linux): Sprachwechsel über das Setup, Neustart, Export in der gewählten Sprache.
// Aufruf: xvfb-run -a node test-sprache.mjs <Binärdatei>
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const bin = process.argv[2]; const home = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-')); const exp = fs.mkdtempSync(path.join(os.tmpdir(), 'tle-'));
const drv = spawn('tauri-driver', [], { env: { ...process.env, HOME: home, XDG_DATA_HOME: path.join(home, '.local/share'), TURNIER_EXPORT_DIR: exp }, stdio: 'ignore' });
const W = 'http://127.0.0.1:4444', sleep = ms => new Promise(r => setTimeout(r, ms));
const req = async (m, u, b) => { const r = await fetch(W + u, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); const j = await r.json(); if (j.value && j.value.error) throw new Error(j.value.message); return j.value; };
let sid; const start = async () => { sid = null; for (let i = 0; i < 50 && !sid; i++) { try { sid = (await req('POST', '/session', { capabilities: { alwaysMatch: { 'tauri:options': { application: bin } } } })).sessionId; } catch (e) { await sleep(300); } } await sleep(1500); };
const DEMO = fs.readFileSync(new URL('../../tests/testdaten.js', import.meta.url), 'utf8');   // Testdaten (loadDemo)
const demo = () => req('POST', `/session/${sid}/execute/sync`, { script: DEMO, args: [] });
const js = (f, ...a) => req('POST', `/session/${sid}/execute/sync`, { script: `return (${f}).apply(null, arguments)`, args: a });
const click = async sel => { await js(s => { const x = document.querySelector(s); if (x) x.scrollIntoView({ block: 'center' }); }, sel); await sleep(150);
  const e = await req('POST', `/session/${sid}/element`, { using: 'css selector', value: sel }); await req('POST', `/session/${sid}/element/${Object.values(e)[0]}/click`, {}); };
const out = [];
try {
  await start();
  await demo();
  await js(() => { loadDemo(); S.tab = 'ergebnisse'; save(); render(); });
  for (const l of ['en', 'es', 'fr', 'nl']) {
    await click('#btnSettings'); await sleep(1100); await click('[data-stab="darstellung"]'); await click(`[data-seg=slang] [data-v="${l}"]`); await click('.sheet [data-a=done]'); await sleep(2000);
    const r = await js(() => ({ lang: I18N.lang, tab: document.querySelector('[data-tab=ergebnisse]').textContent.trim(), n: S.participants.length }));
    // „Turnier abschließen“ (ersetzt den CSV-Export, Änderung 40): ZIP über den Speicherdialog, Name in der Sprache der Oberfläche
    await js(() => { sealPw = 'test'; });
    await click('#btnSettings'); await sleep(1100); await click('[data-stab="daten"]'); await click('#sFinish'); await sleep(500); await click('.alert [data-r="1"]'); await sleep(2000);
    const toast = await js(() => document.getElementById('toast').textContent);
    await js(() => document.querySelectorAll('.backdrop').forEach(b => b.remove()));
    out.push(`${l}: Seite=${r.lang} | Tab „${r.tab}“ | ${r.n} Teilnehmer | Dateien: ${fs.readdirSync(exp).join(', ')} | Meldung: ${toast.replace(exp, '…')}`);
  }
  await sleep(800); await req('DELETE', `/session/${sid}`); await sleep(1500); await start();
  out.push('Neustart: Sprache ' + await js(() => I18N.lang) + ' | Tab „' + await js(() => document.querySelector('[data-tab=gesamt]').textContent.trim()) + '“');
  await req('DELETE', `/session/${sid}`);
} catch (e) { out.push('FEHLER ' + e.message); }
drv.kill(); console.log(out.join('\n'));
try { fs.rmSync(home, { recursive: true, force: true }); fs.rmSync(exp, { recursive: true, force: true }); } catch (e) {}
