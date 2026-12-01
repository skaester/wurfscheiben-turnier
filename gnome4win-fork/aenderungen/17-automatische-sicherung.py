"""Änderung 17 – automatische Sicherung des Turniers (nur im Programm / Tauri).
 · Nach jeder Änderung (3 s später) wird das Turnier als Turnierdatei nach Dokumente/Wurfscheiben-Turnier-Manager/Sicherungen/<Turnier>/aktuell.json
   geschrieben; höchstens alle 5 Minuten zusätzlich eine Sicherung mit Zeitstempel (die neuesten 30 bleiben).
 · Start ohne Turnierdaten: Angebot, die neueste Sicherung wiederherzustellen.
 · Setup (Abschnitt Daten): Ordner und Zeitpunkt der letzten Sicherung; Laden einer älteren Sicherung über „Turnier laden“.
Tauri: src/sicherung.rs (backup_write, backup_latest, backup_dir), src/main.rs. Setzt 01 voraus (hasTauri/tauri).
Aufruf: python3 17-automatische-sicherung.py <html> [...]"""
import sys

JS = r"""
/* ----- Änderung 17: automatische Sicherung des Turniers ----- */
const BK = { timer:null, lastSnap:0, last:0, path:'', busy:false };
const BK_SNAP_MS = 5*60*1000, BK_KEEP = 30;
async function backupNow(){
  if(!hasTauri() || BK.busy || !S.participants.length) return;
  BK.busy=true;
  try{
    const now=Date.now(), p2=n=>String(n).padStart(2,'0'), d=new Date(now);
    const snap = now-BK.lastSnap >= BK_SNAP_MS ? `${d.getFullYear()}${p2(d.getMonth()+1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}` : null;
    BK.path = await tauri('backup_write', {folder:S.name||'', json:JSON.stringify(S,null,1), snapshot:snap, keep:BK_KEEP});
    BK.last=now; if(snap) BK.lastSnap=now; BK.err=false;
    const el=document.getElementById('sBkLast'); if(el) el.textContent=backupInfo();
  }catch(e){ if(!BK.err) toast(`${I18N.t('Automatische Sicherung fehlgeschlagen')}: ${e}`, true); BK.err=true; }
  finally{ BK.busy=false; }
}
const backupSoon = () => { if(!hasTauri()) return; clearTimeout(BK.timer); BK.timer=setTimeout(backupNow, 3000); };
const backupInfo = () => BK.last ? `${I18N.t('zuletzt gesichert')}: ${new Date(BK.last).toLocaleTimeString(I18N.locale)}` : I18N.t('noch keine Sicherung in dieser Sitzung');
{ const _s=save; save=function(){ _s(); backupSoon(); }; }
/* Start ohne Turnierdaten: neueste Sicherung anbieten */
setTimeout(async ()=>{
  if(!hasTauri() || S.participants.length) return;
  let b=null; try{ b=await tauri('backup_latest'); }catch(e){ return; }
  if(!b || !b.json) return;
  let d; try{ d=JSON.parse(b.json); }catch(e){ return; }
  if(!Array.isArray(d.participants) || !d.participants.length || S.participants.length) return;
  const when=new Date(b.modified*1000).toLocaleString(I18N.locale,{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
  if(!await ask(`${I18N.t('Es gibt eine automatische Sicherung')}:\n„${d.name||b.folder}“ · ${d.participants.length} ${I18N.t('Teilnehmer')} · ${when}\n\n${I18N.t('Jetzt wiederherstellen?')}`, I18N.t('Wiederherstellen'), false)) return;
  delete d._siegel; S=Object.assign(defaultState(), migrate(d)); save(); applyTheme(); render();
  toast(I18N.t('Turnier aus der automatischen Sicherung wiederhergestellt'));
}, 800);
"""

for f in sys.argv[1:]:
    s = open(f).read()
    if 'backupNow' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    rep("""    <div class="section-h">Daten</div>
    <div class="card">
""", """    <div class="section-h">Daten</div>
    <div class="card">
      <div class="row" id="sBkRow" style="display:none"><span class="grow">Automatische Sicherung<div class="muted" style="font-size:13px;word-break:break-all" id="sBkDir">–</div><div class="muted" style="font-size:12px"><span id="sBkLast"></span> · Nach jeder Änderung; ältere Stände alle 5 Minuten. Laden über „Turnier laden“.</div></span></div>
""")
    rep("""    $('#sNetNewPin',sh.el).onclick=""", """    if(hasTauri()){ $('#sBkRow',sh.el).style.display=''; $('#sBkLast',sh.el).textContent=backupInfo(); tauri('backup_dir').then(d=>{ const el=$('#sBkDir',sh.el); if(el) el.textContent=d; }).catch(()=>{}); }
    $('#sNetNewPin',sh.el).onclick=""")
    rep("/* ----- Änderung 13: aktive Tablets,", JS.lstrip('\n') + "/* ----- Änderung 13: aktive Tablets,")
    open(f, 'w').write(s); print(f, 'ok')
