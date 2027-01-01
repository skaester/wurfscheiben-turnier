"""Änderung 54 – Durchsicht: sicheres Update, Angaben der Tablets.
1. Vor dem Update: Turnier sofort speichern, Sicherung schreiben und den Server für die Tablets anhalten (Meldungen merken sich
   die Tablets vor und senden sie nach). Erst dann herunterladen – der Installer beendet das Programm ohne Rückfrage.
   Schlägt das Update fehl, läuft der Server wieder wie vorher.
2. Die Rundennummer eines Tablets wird am Turnier-PC nur als Zahl angezeigt (zusätzlich zur Prüfung im Server, netz.rs).
Aufruf: python3 54-durchsicht.py web/index.html"""
import sys
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if 'Änderung 54' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:90]); s = s.replace(a, b)
    rep("""  updBusy = true; save(); toast(I18N.t('Update wird heruntergeladen …'));
  try{ await tauri('update_install'); }
  catch(e){ toast(`${I18N.t('Update fehlgeschlagen')}: ${e}`, true); }
""", """  updBusy = true; toast(I18N.t('Update wird heruntergeladen …'));
  const srv = NET.on;   /* Änderung 54: erst alles sichern – der Installer beendet das Programm ohne Rückfrage */
  try{
    if(srv) await netStop();   // Tablets merken Meldungen vor und senden sie nach dem Neustart
    while(NET.busy) await new Promise(r=>setTimeout(r,50));
    clearTimeout(saveTimer); try{ localStorage.setItem(STORE_KEY, JSON.stringify(S)); }catch(e){}
    while(BK.busy) await new Promise(r=>setTimeout(r,50));
    clearTimeout(BK.timer); await backupNow();
    await new Promise(r=>setTimeout(r,6000));   // WebView schreibt den Speicher bis zu 5 s verzögert auf die Platte
    await tauri('update_install');
  }catch(e){ toast(`${I18N.t('Update fehlgeschlagen')}: ${e}`, true); if(srv && await netStart()) render(); }
""")
    rep("esc(I18N.t('Runde'))+' '+(d.round+1):''}${d.started?' ✎':''}${d.by?' ('", "esc(I18N.t('Runde'))+' '+(Number(d.round)+1):''}${d.started?' ✎':''}${d.by?' ('")
    open(f, 'w', encoding='utf-8').write(s)
    print(f, 'umgestellt')
