"""Änderung 50 – Hinweis nach einem Update (Version 1.2.0).
Beim Start merkt sich das Programm die Versionsnummer (localStorage „wurfscheiben-version“). Hat sie sich seit dem letzten
Start geändert, erscheint „Programm aktualisiert: 1.2.0 → 1.3.0“. Version 1.1.0 merkt sich die Nummer noch nicht – fehlt sie,
aber es gibt schon Turnierdaten, heißt der Hinweis „Programm aktualisiert auf Version 1.2.0“. Bei einer Neuinstallation
ohne Daten erscheint nichts. Nur im Tauri-Programm.
Aufruf: python3 50-hinweis-nach-update.py <html> [...]   (danach i18n/build.py)"""
import sys
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if "'wurfscheiben-version'" in s:
        print(f, 'schon umgestellt'); continue
    a = "if(typeof hasTauri==='function' && hasTauri() && updAuto()) setTimeout(()=>updCheck(false), 5000);   /* Änderung 48 */"
    assert s.count(a) == 1, f
    s = s.replace(a, a + """
/* Änderung 50: nach einem Update beim ersten Start die neue Version melden */
if(typeof hasTauri==='function' && hasTauri()) tauri('app_version').then(v=>{
  let alt=null, daten=false;
  try{ alt=localStorage.getItem('wurfscheiben-version'); daten=!!localStorage.getItem(STORE_KEY); localStorage.setItem('wurfscheiben-version', v); }catch(e){}
  if(alt && alt!==v) toast(`${I18N.t('Programm aktualisiert')}: ${alt} → ${v}`);
  else if(!alt && daten) toast(`${I18N.t('Programm aktualisiert auf Version')} ${v}`);
}).catch(()=>{});""")
    open(f, 'w', encoding='utf-8').write(s)
    print(f, 'umgestellt')
