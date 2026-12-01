// Änderung 17: automatische Sicherung – Datei, Zeitstempel-Sicherung, Setup, Wiederherstellen nach Neustart ohne Daten
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const __R = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');   // Ordner gnome4win-fork
const bin = process.argv[2], out_dir = process.argv[3];
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'tauri-home-'));
const drv = spawn('tauri-driver', [], { env: { ...process.env, TURNIER_EXPORT_DIR: out_dir, HOME: home, XDG_DATA_HOME: path.join(home, '.local/share'), XDG_CONFIG_HOME: path.join(home, '.config') }, stdio: 'ignore' });
const W = 'http://127.0.0.1:4444', sleep = ms => new Promise(r => setTimeout(r, ms));
const req = async (m, u, b) => { const r = await fetch(W + u, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); const j = await r.json(); if (j.value && j.value.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value; };
let sid; for (let i = 0; i < 50 && !sid; i++) { try { sid = (await req('POST', '/session', { capabilities: { alwaysMatch: { 'tauri:options': { application: bin } } } })).sessionId; } catch (e) { await sleep(300); } } await sleep(1500);
const js = (f, ...a) => req('POST', `/session/${sid}/execute/sync`, { script: `return (${f}).apply(null, arguments)`, args: a });
const out = [];
const files = () => { const d = path.join(out_dir, 'Sicherungen'); if (!fs.existsSync(d)) return '(kein Ordner)'; return fs.readdirSync(d).map(t => t + ': ' + fs.readdirSync(path.join(d, t)).sort().join(', ')).join(' | '); };
try {
  out.push('Start (leer) – Dateien: ' + files());
  await req('POST', `/session/${sid}/execute/sync`, { script: fs.readFileSync(__R + '/../tests/testdaten.js', 'utf8'), args: [] });
  await js(() => { window.__errs = []; addEventListener('error', e => __errs.push(e.message)); loadDemo(); S.name = 'Kreismeisterschaft 2026'; save(); render(); });
  await sleep(4500);
  out.push('nach loadDemo – Dateien: ' + files());
  const akt = path.join(out_dir, 'Sicherungen', 'Kreismeisterschaft 2026', 'aktuell.json');
  out.push('aktuell.json: ' + (fs.existsSync(akt) ? JSON.parse(fs.readFileSync(akt, 'utf8')).participants.length + ' Teilnehmer' : 'fehlt'));
  await js(() => { S.participants[0].first = 'Geändert'; save(); }); await sleep(4500);
  out.push('nach Änderung – Vorname in aktuell.json: ' + JSON.parse(fs.readFileSync(akt, 'utf8')).participants[0].first + ' · Dateien: ' + files());
  out.push('Setup: ' + await req('POST', `/session/${sid}/execute/async`, { script: `const done=arguments[0]; openSettings(); setTimeout(()=>{ const r=document.getElementById('sBkRow'); done(getComputedStyle(r).display+' · '+r.innerText.replace(/\\n+/g,' | ')); document.querySelector('.sheet [data-a=cancel]').click(); }, 900);`, args: [] }));
  // Daten verlieren (wie gelöschter Browser-Speicher) und neu starten
  await js(() => { localStorage.clear(); }); await req('POST', `/session/${sid}/refresh`, {}); await sleep(2500);
  out.push('nach Neustart ohne Daten – Teilnehmer: ' + await js(() => S.participants.length) + ' · Dialog: ' + await js(() => { const a = document.querySelector('.alert-bd .alert'); return a ? a.innerText.replace(/\n+/g, ' | ') : 'kein Dialog'; }));
  await js(() => document.querySelector('.alert-bd [data-r="1"]').click()); await sleep(800);
  out.push('Wiederhergestellt: ' + await js(() => `${S.name} · ${S.participants.length} Teilnehmer · ${S.participants[0].first}`) + ' · ' + await js(() => (document.querySelector('.toast') || {}).textContent));
  out.push('Seitenfehler: ' + ((await js(() => (window.__errs || []).join(' | '))) || 'keine'));
} catch (e) { out.push('FEHLER ' + e.stack); }
console.log(out.join('\n'));
try { await req('DELETE', `/session/${sid}`); } catch (e) {} drv.kill(); process.exit(0);
