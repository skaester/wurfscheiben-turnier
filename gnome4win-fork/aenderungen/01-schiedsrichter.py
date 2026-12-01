"""Änderung 01 – Schiedsrichter-Meldungen über das lokale Netzwerk (nur Tauri; braucht src-tauri/src/netz.rs + schiri.html).
Oberfläche:
- Einstellungen → „Schiedsrichter-Meldungen“: Server ein/aus (sofort), Adresse(n), PIN (neu erzeugbar), Port.
- Freigabe für die Meldeseite (srv_publish): Turniername, Wertung, Scheiben, Runden, Rotten mit Startnr./Name/Altersklasse,
  bereits gemeldete Runden, Texte der Meldeseite in der Sprache der Oberfläche.
- Eingang (srv_take alle 0,5 s): ganze Rotte je Runde; abgewählte Schützen bleiben leer. Prüfung: Rotte/Runde vorhanden,
  noch nicht gemeldet, alle Mitglieder enthalten, Werte gültig, keine abweichenden Ergebnisse am PC. Dann sofort übernommen,
  Runde für diese Rotte gesperrt (S.netRep) – ändern nur noch am Turnier-PC.
- Tab Ergebnisse: Statuszeile (Adresse + PIN) und gemeldete Felder markiert.
Aufruf: python3 01-schiedsrichter.py <html> [...]"""
import sys

REF_STR = ['Schiedsrichter-Meldung', 'Keine Verbindung zum Turnier-PC', 'jagdlich', 'Scheiben je Runde', 'Abmelden', 'Falsche PIN',
  'PIN eingeben', 'Name des Schiedsrichters (optional)', 'Anmelden', 'Die PIN steht am Turnier-PC unter Einstellungen → Schiedsrichter-Meldungen.',
  'Keine Rotten eingeteilt', 'Rotte wählen', 'Rotte', 'Runde wählen', 'Runde', 'gemeldet', 'Angetreten', 'Treffer 1', 'Treffer 2', 'Treffer',
  'Nicht angetretene Schützen abwählen (Haken entfernen). Nach dem Melden kann die Runde nur noch am Turnier-PC geändert werden.',
  'Runde melden', 'Bitte die Runde wählen. Gemeldete Runden sind gesperrt.', 'Abbrechen',
  'Bitte für alle angetretenen Schützen ein gültiges Ergebnis eintragen', 'Treffer 1 + Treffer 2', 'Mindestens ein Schütze muss angetreten sein',
  'Nach dem Melden kann diese Runde nur noch am Turnier-PC geändert werden. Jetzt melden?',
  'Turnier-PC antwortet nicht – bitte erneut versuchen', 'Meldung abgelehnt']

JS = r'''/* ================= Schiedsrichter-Meldungen über das lokale Netzwerk (Tauri) =================
   Der Server läuft in der Tauri-Hülle (netz.rs). Diese Oberfläche gibt frei, was die Meldeseite zeigen darf
   (srv_publish), holt Meldungen ab (srv_take), prüft und übernimmt sie und antwortet (srv_done).
   Eine gemeldete Runde ist für diese Rotte gesperrt (S.netRep) – ändern nur noch hier am Turnier-PC. */
const NET = { on:false, port:0, addrs:[], pin:'', timer:null, pubTimer:null, n:0, busy:false, redraw:false };
const hasTauri = () => !!(window.__TAURI_INTERNALS__ && window.__TAURI_INTERNALS__.invoke);
const tauri = (cmd, args) => window.__TAURI_INTERNALS__.invoke(cmd, args||{});
const REF_STR = @@REF@@;
const netUrls = () => NET.addrs.length ? NET.addrs.map(a=>`http://${a}:${NET.port}`) : [`http://localhost:${NET.port}`];
function netSnapshot(){
  return { v:1, name:S.name||'', lang:I18N.lang, jagd:isJagd(), targets:maxT(), rounds:S.rounds,
    discs: allRounds().map(i=>isMixed()?roundDisc(i):''),
    tr: Object.fromEntries(REF_STR.map(s=>[s, I18N.t(s)])),
    squads: S.squads.filter(s=>s.members.length).map(s=>({ id:s.id, number:s.number, color:s.color,
      reported: Object.fromEntries(Object.keys((S.netRep||{})[s.id]||{}).map(r=>[r,1])),
      members: s.members.map(pid=>{ const p=pById(pid); return p && {id:p.id, nr:p.startNo, name:fullName(p), ak:I18N.t(akLabel(p))}; }).filter(Boolean) })) };
}
function netPublish(){
  if(!NET.on) return Promise.resolve();
  const snap=netSnapshot(), publ={lang:snap.lang, tr:snap.tr};
  return tauri('srv_publish',{pin:NET.pin, json:JSON.stringify(snap), publ:JSON.stringify(publ)}).catch(()=>{});
}
function netPublishSoon(){ if(!NET.on) return; clearTimeout(NET.pubTimer); NET.pubTimer=setTimeout(netPublish,300); }
const netNewPin = () => String(Math.floor(1000+Math.random()*9000));
async function netStart(){
  if(!hasTauri()){ toast('Schiedsrichter-Meldungen gibt es nur im Programm (Tauri)',true); return false; }
  try{
    const r=await tauri('srv_start',{port: parseInt(S.netPort,10)||8080});
    NET.on=true; NET.port=r.port; NET.addrs=r.addrs||[]; if(!NET.pin) NET.pin=netNewPin();
    netPublish(); clearInterval(NET.timer); NET.timer=setInterval(netPoll,500);
    return true;
  }catch(e){ toast(`Server konnte nicht gestartet werden: ${e}`,true); return false; }
}
async function netStop(){ clearInterval(NET.timer); NET.on=false; try{ await tauri('srv_stop'); }catch(e){} }
async function netPoll(){
  if(NET.busy || !NET.on) return; NET.busy=true;
  try{
    const items=await tauri('srv_take');
    for(const [id,body] of items){
      let res; try{ res=netApply(JSON.parse(body)); }catch(e){ res={ok:false, error:I18N.t('Meldung abgelehnt')}; }
      if(res.ok){ clearTimeout(NET.pubTimer); await netPublish(); }   // gesperrte Runde sofort freigeben, bevor das Gerät die Bestätigung bekommt
      await tauri('srv_done',{id, result:JSON.stringify(res)});
    }
  }catch(e){} finally{ NET.busy=false; }
}
/* Meldung prüfen und übernehmen: {squad, round, by, results:[{pid,t1,t2}], skipped:[pid]} */
function netApply(m){
  const no = msg => ({ok:false, error:I18N.t(msg)});
  const sq=S.squads.find(s=>s.id===m.squad); if(!sq) return no('Rotte nicht gefunden – bitte die Seite neu laden');
  const r=m.round; if(!Number.isInteger(r) || r<0 || r>=S.rounds) return no('Diese Runde gibt es nicht – bitte die Seite neu laden');
  if(!S.netRep) S.netRep={};
  if((S.netRep[sq.id]||{})[r]) return no(`Rotte ${sq.number}, Runde ${r+1} ist bereits gemeldet – Änderungen nur noch am Turnier-PC`);
  const res=Array.isArray(m.results)?m.results:[], skip=Array.isArray(m.skipped)?m.skipped:[];
  const ids=new Set([...res.map(x=>x.pid), ...skip]);
  if(ids.size!==sq.members.length || !sq.members.every(pid=>ids.has(pid)) || res.length+skip.length!==ids.size) return no('Die Meldung passt nicht zur Rotte – bitte die Seite neu laden');
  if(!res.length) return no('Mindestens ein Schütze muss angetreten sein');
  const M=maxT(), J=isJagd(), int=v=>Number.isInteger(v) && v>=0 && v<=M;
  for(const x of res){ const p=pById(x.pid);
    if(!int(x.t1) || (J && (!int(x.t2) || x.t1+x.t2>M))) return no(`Ungültiges Ergebnis bei ${fullName(p)}`); }
  const diff=res.filter(x=>{ const a=t1(x.pid,r), b=J?t2(x.pid,r):null; return (a!=null && a!==x.t1) || (J && b!=null && b!==x.t2); });
  if(diff.length) return no(`Am Turnier-PC sind schon andere Ergebnisse eingetragen: ${diff.map(x=>fullName(pById(x.pid))).join(', ')}. Bitte mit der Turnierleitung klären.`);
  if(!S.scores2) S.scores2={};
  res.forEach(x=>{ (S.scores[x.pid]||(S.scores[x.pid]=[]))[r]=x.t1; if(J) (S.scores2[x.pid]||(S.scores2[x.pid]=[]))[r]=x.t2; });
  (S.netRep[sq.id]||(S.netRep[sq.id]={}))[r]={at:Date.now(), by:String(m.by||'').slice(0,60), skipped:skip};
  NET.n++; save();
  // nicht mitten in eine Eingabe hinein neu zeichnen
  const ae=document.activeElement; if(ae && ae.matches && ae.matches('input,select,textarea')) NET.redraw=true; else render();
  toast(`Meldung von Rotte ${sq.number}, Runde ${r+1}`+(m.by?` · ${String(m.by).slice(0,60)}`:''));
  return {ok:true};
}
document.addEventListener('focusout',()=>setTimeout(()=>{ if(NET.redraw && !(document.activeElement && document.activeElement.matches && document.activeElement.matches('input,select,textarea'))){ NET.redraw=false; render(); } },50));
/* Speichern → Freigabe aktualisieren; Tab Ergebnisse: Statuszeile + gemeldete Felder markieren */
{ const _save=save; save=function(){ _save(); netPublishSoon(); }; }
{ const _rr=renderResults; renderResults=function(){ _rr(); netMarkResults(); }; }
function netMarkResults(){
  const v=$('#view'); if(!v) return;
  if(NET.on){ const sb=$('.sub',v); if(sb) sb.insertAdjacentHTML('afterend', `<div class="netbar"><span class="netdot"></span><span>Schiedsrichter-Meldungen an</span> · <b>${esc(netUrls()[0])}</b> · <span>PIN</span> <b>${esc(NET.pin)}</b></div>`); }
  Object.entries(S.netRep||{}).forEach(([sid,rounds])=>{ const sq=S.squads.find(s=>s.id===sid); if(!sq) return;
    Object.entries(rounds).forEach(([r,info])=>{ sq.members.forEach(pid=>{ if((info.skipped||[]).includes(pid)) return;
      $$(`.sc[data-p="${pid}"][data-r="${r}"]`,v).forEach(i=>{ i.classList.add('netrep'); i.title=I18N.t('Vom Schiedsrichter gemeldet')+(info.by?` (${info.by})`:''); }); }); }); });
}
'''

SETTINGS = '''    <div class="section-h">Schiedsrichter-Meldungen</div>
    <div class="card">
      <div class="row"><span class="grow">Meldungen über das Netzwerk annehmen<div class="muted" style="font-size:13px" id="sNetInfo"></div></span>${switchHTML('id="sNet"', NET.on)}</div>
      <div class="row"><span class="grow">PIN für die Schiedsrichter</span><b id="sNetPin" style="font-size:18px;letter-spacing:2px;font-variant-numeric:tabular-nums"></b><button type="button" class="btn small" id="sNetNewPin">Neue PIN</button></div>
      <div class="row"><span style="width:120px">Port</span><input class="field r" id="sNetPort" inputmode="numeric" maxlength="5" value="${parseInt(S.netPort,10)||8080}"></div>
    </div>
    <div class="section-f">Die Schiedsrichter öffnen die Adresse im Browser (Handy oder Tablet im selben Netzwerk), melden sich mit der PIN an und melden nach jeder Runde die ganze Rotte – nicht angetretene Schützen werden abgewählt. Danach ist die Runde für diese Rotte gesperrt; ändern lässt sie sich nur noch hier. Beim ersten Einschalten fragt Windows, ob das Programm im Netzwerk erreichbar sein darf – für private Netzwerke erlauben.</div>
'''

BIND = '''  /* Schiedsrichter-Meldungen: wirkt sofort (nicht erst mit „Fertig“) */
  { const info=()=>{ const el=$('#sNetInfo',sh.el); if(!el) return; el.innerHTML = NET.on ? netUrls().map(u=>`<b>${esc(u)}</b>`).join(' · ')+(NET.addrs.length?'':' – '+esc(I18N.t('kein Netzwerk gefunden, nur auf diesem PC erreichbar'))) : esc(I18N.t('aus')); $('#sNetPin',sh.el).textContent = NET.on ? NET.pin : '–'; };
    const sw=$('#sNet',sh.el);
    if(sw) sw.onchange=async()=>{ const p=parseInt($('#sNetPort',sh.el).value,10); if(p>=1024 && p<=65535) S.netPort=p;
      if(sw.checked){ if(!await netStart()) sw.checked=false; } else await netStop(); info(); render(); };
    $('#sNetNewPin',sh.el).onclick=()=>{ NET.pin=netNewPin(); netPublish(); info(); if(NET.on) toast('Neue PIN – bitte den Schiedsrichtern mitteilen'); };
    info(); }
'''

CSS = (".netbar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0 2px;padding:8px 12px;border-radius:10px;font-size:14px;"
       "background:color-mix(in srgb,var(--accent) 12%,transparent)}\n"
       ".netdot{width:9px;height:9px;border-radius:50%;background:var(--green);box-shadow:0 0 0 3px color-mix(in srgb,var(--green) 30%,transparent)}\n"
       ".sc.netrep{box-shadow:inset 0 -3px 0 var(--accent)}\n")

for f in sys.argv[1:]:
    s = open(f).read()
    if 'function netApply' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    rep("rounds:5, roundsMax:8, squadMax:6,", "rounds:5, roundsMax:8, squadMax:6, netRep:{}, netPort:8080,")
    i = s.index("/* ================= Siegel der Turnierdatei")
    s = s[:i] + JS.replace('@@REF@@', repr(REF_STR).replace("', '", "','")) + s[i:]
    rep('    <div class="section-h">Daten</div>', SETTINGS + '    <div class="section-h">Daten</div>')
    rep("  $('#sImport',sh.el).onclick=", BIND + "  $('#sImport',sh.el).onclick=")
    rep(".sobtn{", CSS + ".sobtn{", 1)
    open(f, 'w').write(s); print(f, 'ok')
