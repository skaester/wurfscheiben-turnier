"""Änderung 29 – Einstellungen → Daten: „Speicherort der Programmdaten“ (Ordner wählen / Standard).
Darin liegen die Unterordner „Sicherungen“ (automatische Sicherung) und „Meldungen“ (Meldungsprotokolle); „Turnier speichern“
schlägt den Ordner vor. Beim Wechsel werden die vorhandenen Daten in den neuen Ordner verschoben (Pfade der Meldungsprotokolle im Turnier werden angepasst). Programmeinstellung (nicht in der Turnierdatei). Braucht datenordner.rs (data_dir_get/_set/_pick).
Aufruf: python3 29-speicherort.py <html> [...]   (danach i18n/build.py)"""
import sys
ROW = """      <div class="row" id="sDataRow"><span class="grow">Speicherort der Programmdaten<div class="muted" style="font-size:13px;word-break:break-all" id="sDataDir">–</div><div class="muted" style="font-size:12px" id="sDataHint">Hier liegen die Unterordner „Sicherungen“ und „Meldungen“; „Turnier speichern“ schlägt diesen Ordner vor.</div></span><span style="display:flex;gap:6px;flex:none"><button type="button" class="btn small" id="sDataPick">Ändern…</button><button type="button" class="btn small" id="sDataStd">Standard</button></span></div>
"""
JS = """    /* Speicherort der Programmdaten (Änderung 29) */
    { const show=d=>{ const el=$('#sDataDir',sh.el); if(!el) return; el.textContent=d.path+(d.eigen?'':' ('+I18N.t('Standard')+')'); $('#sDataStd',sh.el).disabled=!d.eigen;
        $('#sBkDir',sh.el) && tauri('backup_dir').then(x=>{ const e=$('#sBkDir',sh.el); if(e) e.textContent=x; }).catch(()=>{});
        $('#sProtDir',sh.el) && tauri('srv_protocol_dir').then(x=>{ const e=$('#sProtDir',sh.el); if(e) e.textContent=x; }).catch(()=>{}); };
      const set=async p=>{ try{ const d=await tauri('data_dir_set',{path:p}); show(d);
          // Pfade der Meldungsprotokolle im Turnier auf den neuen Ordner umstellen
          if(d.alt && d.alt!==d.path){ let n=0; Object.values(S.netRep||{}).forEach(rs=>Object.values(rs).forEach(e=>{ if(e && typeof e.file==='string' && e.file.startsWith(d.alt)){ e.file=d.path+e.file.slice(d.alt.length); n++; } })); if(n) save(); }
          toast(`${I18N.t('Speicherort der Programmdaten')}: ${d.path}`+(d.verschoben?` · ${d.verschoben} ${I18N.t('Dateien verschoben')}`:'')); backupSoon(); }
        catch(e){ toast(`${I18N.t('Speicherort konnte nicht geändert werden')}: ${e}`, true); } };
      if(hasTauri()){
        tauri('data_dir_get').then(show).catch(()=>{});
        $('#sDataPick',sh.el).onclick=async()=>{ let p=null; try{ p=await tauri('data_dir_pick'); }catch(e){ toast(String(e), true); return; } if(!p) return;
          if(!await ask(`${I18N.t('Neuer Speicherort der Programmdaten')}:\\n${p}\\n\\n${I18N.t('Die vorhandenen Sicherungen und Meldungsprotokolle werden in den neuen Ordner verschoben; neue Daten werden dort abgelegt.')}`, I18N.t('Übernehmen'), false)) return;
          set(p); };
        $('#sDataStd',sh.el).onclick=async()=>{ if(!await ask(`${I18N.t('Zurück zum Standard-Speicherort?')}\\n\\n${I18N.t('Die vorhandenen Sicherungen und Meldungsprotokolle werden mit verschoben.')}`, I18N.t('Standard'), false)) return; set(null); };
      } else { $('#sDataDir',sh.el).textContent=I18N.t('nur im Programm (Tauri)'); $('#sDataPick',sh.el).disabled=true; $('#sDataStd',sh.el).disabled=true; } }
"""
for f in sys.argv[1:]:
    s = open(f).read()
    if 'id="sDataRow"' in s:
        print(f, 'schon umgestellt'); continue
    a = '      <div class="row" id="sBkRow"'
    assert s.count(a) == 1, f
    s = s.replace(a, ROW + a)
    a = "    if(hasTauri()){ $('#sBkRow',sh.el).style.display='';"
    assert s.count(a) == 1, f
    s = s.replace(a, JS + a)
    open(f, 'w').write(s); print(f, 'ok')
