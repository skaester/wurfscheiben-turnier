// Änderungen 29/33/38/40 mit dem echten Programm: Speicherort wechseln (Daten werden verschoben, Pfade angepasst),
// ältere Sicherung auflisten/lesen, Meldungsprotokoll lesen, PIN-Sperre am Server (ab dem 3. Fehlversuch 2 s, dann doppelt)
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const __R = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');   // Ordner gnome4win-fork
const bin = process.argv[2], out_dir = process.argv[3];
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'tauri-home-'));
const drv = spawn('tauri-driver', [], { env: { ...process.env, TURNIER_EXPORT_DIR: out_dir, HOME: home, XDG_DATA_HOME: path.join(home, '.local/share'), XDG_CONFIG_HOME: path.join(home, '.config') }, stdio: 'ignore' });
const W = 'http://127.0.0.1:4444', sleep = ms => new Promise(r => setTimeout(r, ms));
const req = async (m, u, b) => { const r = await fetch(W + u, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); const j = await r.json(); if (j.value && j.value.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value; };
let sid; for (let i = 0; i < 50 && !sid; i++) { try { sid = (await req('POST', '/session', { capabilities: { alwaysMatch: { 'tauri:options': { application: bin } } } })).sessionId; } catch (e) { await sleep(300); } } await sleep(1500);
const js = (f, ...a) => req('POST', `/session/${sid}/execute/sync`, { script: `return (${f}).apply(null, arguments)`, args: a });
const jsA = (body, ...a) => req('POST', `/session/${sid}/execute/async`, { script: `const done=arguments[arguments.length-1]; (async()=>{ ${body} })().then(done, e=>done('FEHLER '+e));`, args: a });
const tree = d => { const r = []; const walk = (p, pre) => { if (!fs.existsSync(p)) return; for (const n of fs.readdirSync(p).sort()) { const q = path.join(p, n); if (fs.statSync(q).isDirectory()) walk(q, pre + n + '/'); else r.push(pre + n); } }; walk(d, ''); return r; };
const out = [];
try {
  await req('POST', `/session/${sid}/execute/sync`, { script: fs.readFileSync(__R + '/../tests/testdaten.js', 'utf8'), args: [] });
  await js(() => { window.__errs = []; addEventListener('error', e => __errs.push(e.message)); loadDemo(); S.name = 'Pokal 2026'; S.discipline = 'Trap'; S.rounds = 2; S.scores = {}; S.netRep = {}; save(); render(); });
  // Server an, eine Runde per HTTP melden (erzeugt ein Meldungsprotokoll)
  const st = await jsA(`openSettings(); await new Promise(r=>setTimeout(r,500)); const sw=document.getElementById('sNet'); sw.checked=true; sw.dispatchEvent(new Event('change'));
    await new Promise(r=>setTimeout(r,1800)); document.querySelector('.sheet [data-a=done]').click(); return {port:NET.port, pin:NET.pin};`);
  const base = `http://127.0.0.1:${st.port}`;
  const sq = await js(() => { const s = S.squads.find(x => x.members.length); return { id: s.id, m: s.members }; });
  const detail = Object.fromEntries(sq.m.map(p => [p, '1111011111111111111111110']));
  const sub = await (await fetch(base + '/api/submit', { method: 'POST', headers: { 'X-Pin': st.pin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'submit', squad: sq.id, round: 0, stand: 'A', by: 'Test', results: sq.m.map(p => ({ pid: p, t1: 23, t2: null })), skipped: [], detail }) })).json();
  await sleep(5000);
  out.push('Meldung: ' + JSON.stringify(sub) + ' · Protokoll-Datei: ' + await js(() => Object.values(S.netRep)[0][0].file));
  out.push('vorher in TURNIER_EXPORT_DIR: ' + tree(out_dir).join(', '));
  out.push('Protokoll lesen: ' + await jsA(`const t=await tauri('srv_protocol_read',{path:Object.values(S.netRep)[0][0].file}); return t.split('\\n').length+' Zeilen';`));
  out.push('Protokoll außerhalb lesen: ' + await jsA(`try{ await tauri('srv_protocol_read',{path:'/etc/hostname'}); return 'gelesen (FALSCH)'; }catch(e){ return 'abgelehnt: '+e; }`));
  // Sicherungen auflisten / lesen
  await js(() => { BK.lastSnap = 0; backupNow(); }); await sleep(1500);
  out.push('Sicherungen: ' + await jsA(`const l=await tauri('backup_list',{folder:S.name}); return l.map(x=>x.name).join(', ');`));
  out.push('Sicherung lesen: ' + await jsA(`const t=await tauri('backup_read',{folder:S.name, name:'aktuell.json'}); return JSON.parse(t).participants.length+' Teilnehmer';`));
  out.push('Sicherung mit Pfad lesen: ' + await jsA(`try{ await tauri('backup_read',{folder:S.name, name:'../x.json'}); return 'gelesen (FALSCH)'; }catch(e){ return 'abgelehnt: '+e; }`));
  // Speicherort wechseln – über die Einstellungen (Ordnerdialog übersprungen: Befehl direkt, dann Pfade wie die Oberfläche anpassen)
  const neu = fs.mkdtempSync(path.join(os.tmpdir(), 'datenordner-'));
  const r = await jsA(`const d=await tauri('data_dir_set',{path:${JSON.stringify(neu)}});
    if(d.alt && d.alt!==d.path){ Object.values(S.netRep||{}).forEach(rs=>Object.values(rs).forEach(e=>{ if(e && typeof e.file==='string' && e.file.startsWith(d.alt)) e.file=d.path+e.file.slice(d.alt.length); })); save(); }
    return d;`);
  out.push(`Speicherort gewechselt: verschoben ${r.verschoben} Dateien · eigen ${r.eigen}`);
  out.push('  neuer Ordner: ' + tree(neu).join(', '));
  out.push('  alter Ordner danach: ' + (tree(out_dir).filter(x => /^(Sicherungen|Meldungen)\//.test(x)).join(', ') || 'leer'));
  out.push('  Protokollpfad im Turnier: ' + (await js(() => Object.values(S.netRep)[0][0].file)).replace(neu, '<neu>') + ' · lesbar: ' + await jsA(`try{ await tauri('srv_protocol_read',{path:Object.values(S.netRep)[0][0].file}); return 'ja'; }catch(e){ return 'nein: '+e; }`));
  await js(() => { S.participants[0].first = 'Neu'; save(); }); await sleep(4500);
  out.push('  neue Sicherung im neuen Ordner: ' + fs.existsSync(path.join(neu, 'Sicherungen', 'Pokal 2026', 'aktuell.json')));
  out.push('  Einstellungen: ' + await jsA(`openSettings(); await new Promise(r=>setTimeout(r,800)); const t=document.getElementById('sDataDir').textContent; document.querySelector('.sheet [data-a=cancel]').click(); return t;`).then(t => t.replace(neu, '<neu>')));
  const z = await jsA(`const d=await tauri('data_dir_set',{path:null}); return d;`);
  out.push(`zurück zum Standard: verschoben ${z.verschoben} · eigen ${z.eigen} · neuer Ordner jetzt: ${tree(neu).join(', ') || 'leer'}`);
  // PIN-Sperre am Server
  const tryPin = async p => { const x = await fetch(base + '/api/state', { headers: { 'X-Pin': p } }); let j = {}; try { j = await x.json(); } catch (e) {} return x.status + (j.wait != null ? ' wait ' + j.wait : ''); };
  const seq = []; for (let i = 0; i < 4; i++) seq.push(await tryPin('0000'));
  seq.push('richtig sofort: ' + await tryPin(st.pin));
  await sleep(4300); seq.push('richtig nach 4 s: ' + await tryPin(st.pin)); seq.push('danach falsch: ' + await tryPin('0000'));
  out.push('PIN-Sperre: ' + seq.join(' · '));
  out.push('Seitenfehler: ' + ((await js(() => (window.__errs || []).join(' | '))) || 'keine'));
} catch (e) { out.push('FEHLER ' + e.stack); }
console.log(out.join('\n'));
try { await req('DELETE', `/session/${sid}`); } catch (e) {} drv.kill(); process.exit(0);
