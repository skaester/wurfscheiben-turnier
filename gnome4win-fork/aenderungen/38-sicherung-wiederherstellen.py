"""Änderung 38 – Einstellungen → Daten → Automatische Sicherung: „Wiederherstellen…“ zeigt die Sicherungen des Turniers
(neueste zuerst, „aktuell“ und die Stände mit Zeitstempel). Vor dem Wiederherstellen wird der jetzige Stand zusätzlich gesichert,
danach schließen die Einstellungen ohne Übernahme (sonst würden sie den wiederhergestellten Stand überschreiben).
Braucht backup_list / backup_read aus sicherung.rs.
Aufruf: python3 38-sicherung-wiederherstellen.py <html> [...]   (danach i18n/build.py)"""
import sys
JS = r"""
/* ----- Änderung 38: ältere Sicherung wiederherstellen ----- */
async function backupRestoreDialog(settingsBd){
  if(!hasTauri()) return;
  let list=[]; try{ list=await tauri('backup_list',{folder:S.name||''}); }catch(e){}
  if(!list.length){ toast(I18N.t('Für dieses Turnier gibt es noch keine Sicherung'), true); return; }
  const dt=s=>new Date(s*1000).toLocaleString(I18N.locale,{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const bd=document.createElement('div'); bd.className='alert-bd';
  bd.innerHTML=`<div class="alert bkdlg" role="dialog"><div class="m"><b>${esc(I18N.t('Sicherung wiederherstellen'))}</b><br>${esc(I18N.t('Der jetzige Stand wird vorher zusätzlich gesichert.'))}</div>
    <div class="bklist">${list.map((x,i)=>`<button type="button" class="bkitem" data-bk="${i}"><span><b>${esc(dt(x.modified))}</b><small>${esc(x.name==='aktuell.json'?I18N.t('aktueller Stand'):x.name.replace(/^Sicherung_|\.json$/g,''))} · ${Math.max(1,Math.round(x.size/1024))} KB</small></span><span class="go">${esc(I18N.t('Wiederherstellen'))}</span></button>`).join('')}</div>
    <div class="b"><button data-r="0">${esc(I18N.t('Abbrechen'))}</button></div></div>`;
  document.body.appendChild(bd); requestAnimationFrame(()=>bd.classList.add('show'));
  const close=()=>{ bd.classList.remove('show'); setTimeout(()=>bd.remove(),200); };
  bd.querySelector('[data-r="0"]').onclick=close;
  bd.querySelectorAll('[data-bk]').forEach(b=>b.onclick=async()=>{ const x=list[+b.dataset.bk];
    let d; try{ d=JSON.parse(await tauri('backup_read',{folder:S.name||'', name:x.name})); }catch(e){ toast(`${I18N.t('Sicherung konnte nicht gelesen werden')}: ${e}`, true); return; }
    if(!Array.isArray(d.participants)){ toast(I18N.t('Sicherung konnte nicht gelesen werden'), true); return; }
    if(!await ask(`${I18N.t('Turnier auf diesen Stand zurücksetzen?')}\n${dt(x.modified)} · ${d.participants.length} ${I18N.t('Teilnehmer')}\n\n${I18N.t('Der jetzige Stand wird vorher zusätzlich gesichert.')}`, I18N.t('Wiederherstellen'), false)) return;
    BK.lastSnap=0; await backupNow();   // jetzigen Stand als eigene Sicherung festhalten
    close(); if(settingsBd){ const c=settingsBd.querySelector('[data-a=cancel]'); if(c) c.click(); }   // Einstellungen ohne Übernahme schließen
    delete d._siegel; S=Object.assign(defaultState(), migrate(d)); save(); applyTheme(); render();
    toast(`${I18N.t('Sicherung wiederhergestellt')}: ${dt(x.modified)}`); });
}
"""
CSS = r"""
/* ----- Sicherung wiederherstellen (Änderung 38) ----- */
.alert.bkdlg{max-width:440px;width:calc(100% - 32px)}
.bklist{max-height:50vh;overflow:auto;margin:4px 0 0;border-top:1px solid var(--sep)}
.bkitem{display:flex;align-items:center;gap:10px;width:100%;border:0;border-bottom:1px solid var(--sep);background:none;color:var(--label);font:inherit;text-align:left;padding:9px 16px;cursor:pointer}
.bkitem:hover{background:var(--fill)}
.bkitem > span:first-child{flex:1;min-width:0}
.bkitem b{display:block;font-size:14px}.bkitem small{display:block;font-size:12px;color:var(--label2)}
.bkitem .go{font-size:13px;font-weight:700;color:var(--accent);white-space:nowrap}
"""
for f in sys.argv[1:]:
    s = open(f).read()
    if 'backupRestoreDialog' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:100]); s = s.replace(a, b)
    i = s.index('id="sBkRow"'); j = s.index('Laden über „Turnier laden“.</div></span></div>', i) + len('Laden über „Turnier laden“.</div></span>')
    s = s[:j] + '<button type="button" class="btn small" id="sBkList">Wiederherstellen…</button>' + s[j:]
    rep("    if(hasTauri()){ $('#sBkRow',sh.el).style.display='';", "    { const b=$('#sBkList',sh.el); if(b) b.onclick=()=>backupRestoreDialog(sh.el); }   /* Änderung 38 */\n    if(hasTauri()){ $('#sBkRow',sh.el).style.display='';")
    i = s.index('</style>'); s = s[:i] + CSS + s[i:]
    a = "/* ----- Änderung 13: aktive Tablets"
    assert s.count(a) == 1, f
    s = s.replace(a, JS.lstrip('\n') + a)
    open(f, 'w').write(s); print(f, 'ok')
