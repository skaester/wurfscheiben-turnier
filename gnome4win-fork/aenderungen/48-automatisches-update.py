"""Änderung 48 – Automatisches Update (nur Tauri-Programm, Windows-Installer).
Beim Start (nach 5 s, nur mit Internet) fragt das Programm über die Tauri-Hülle (update.rs) bei GitHub nach einer
neueren Version und bietet sie an: „Jetzt installieren“ lädt das signierte Update, installiert es und startet neu;
„Später“ fragt beim nächsten Start wieder. Einstellungen → Daten: „Programm-Version“ mit Schalter „beim Start suchen“
(Programmeinstellung im localStorage, nicht in der Turnierdatei) und Knopf „Nach Updates suchen“.
Ohne Tauri (Browser, HTML-Fassungen) bleibt die Zeile ausgeblendet.
Aufruf: python3 48-automatisches-update.py <html> [...]   (danach i18n/build.py)"""
import sys
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if 'function updCheck(' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:100]); s = s.replace(a, b)

    # Einstellungen → Daten: erste Zeile „Programm-Version“
    rep('      <div class="row" id="sDataRow">',
        '''      <div class="row" id="sUpdRow" style="display:none"><span class="grow">Programm-Version <b id="sVer">–</b><div class="muted" style="font-size:13px" id="sUpdInfo">Beim Start nach Updates suchen (nur mit Internet)</div></span>${switchHTML('id="sUpdAuto" aria-label="Beim Start nach Updates suchen"', updAuto())}<button type="button" class="btn small" id="sUpdCheck">Nach Updates suchen</button></div>
      <div class="row" id="sDataRow">''')
    rep("    { const b=$('#sBkList',sh.el); if(b) b.onclick=()=>backupRestoreDialog(sh.el); }   /* Änderung 38 */",
        """    /* Programm-Version und Updates (Änderung 48) */
    if(hasTauri()){ const r=$('#sUpdRow',sh.el); if(r){ r.style.display=''; tauri('app_version').then(v=>{ const e=$('#sVer',sh.el); if(e) e.textContent=v; }).catch(()=>{});
      $('#sUpdAuto',sh.el).onchange=e=>{ try{ localStorage.setItem(UPD_KEY, e.target.checked?'1':'0'); }catch(x){} };
      $('#sUpdCheck',sh.el).onclick=()=>updCheck(true); } }
    { const b=$('#sBkList',sh.el); if(b) b.onclick=()=>backupRestoreDialog(sh.el); }   /* Änderung 38 */""")

    # Funktionen + Prüfung beim Start
    rep("/* ================= Start ================= */\napplyTheme(); render();",
        """/* ===== Automatisches Update (Änderung 48) – Prüfung und Installation in der Tauri-Hülle (update.rs) ===== */
const UPD_KEY = 'wurfscheiben-update-auto';
const updAuto = () => { try{ return localStorage.getItem(UPD_KEY)!=='0'; }catch(e){ return true; } };
let updBusy = false;
async function updCheck(manual){
  if(typeof hasTauri!=='function' || !hasTauri() || updBusy) return;
  let info;
  try{ info = await tauri('update_check'); }
  catch(e){ if(manual) toast(String(e)==='portabel' ? I18N.t('Die portable Fassung aktualisiert sich nicht – bitte die installierte Fassung verwenden.') : `${I18N.t('Keine Verbindung zum Update-Server')}: ${e}`, true); return; }
  if(!info){ if(manual) toast(I18N.t('Das Programm ist auf dem neuesten Stand')); return; }
  const notes = info.notes && info.notes!==`Version ${info.version}` ? `\\n\\n${info.notes}` : '';
  if(!await ask(`${I18N.t('Eine neue Programmversion ist verfügbar')}: ${info.version}\\n${I18N.t('Installiert')}: ${info.current}${notes}\\n\\n${I18N.t('Das Programm wird dafür beendet und neu gestartet. Die Turnierdaten bleiben erhalten.')}`, I18N.t('Jetzt installieren'), false)) return;
  updBusy = true; save(); toast(I18N.t('Update wird heruntergeladen …'));
  try{ await tauri('update_install'); }
  catch(e){ toast(`${I18N.t('Update fehlgeschlagen')}: ${e}`, true); }
  updBusy = false;
}
/* ================= Start ================= */
applyTheme(); render();
if(typeof hasTauri==='function' && hasTauri() && updAuto()) setTimeout(()=>updCheck(false), 5000);   /* Änderung 48 */""")

    open(f, 'w', encoding='utf-8').write(s)
    print(f, 'umgestellt')
