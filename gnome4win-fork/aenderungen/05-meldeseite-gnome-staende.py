"""Änderung 05 – neue Meldeseite im GNOME-Stil + Stände (A, B, C …).
Server (Oberfläche): Setup „Anzahl Stände“ (1–26) im Abschnitt Schiedsrichter-Meldungen, wird mit der Freigabe verteilt;
die Meldung trägt den Stand mit (geprüft, in S.netRep[rotte][runde].stand gespeichert, im Tooltip und in der Einblendung angezeigt);
Texte der neuen Meldeseite in REF_STR. Client: src/schiri.html komplett ersetzt. Setzt 01–04 voraus.
Aufruf: python3 05-meldeseite-gnome-staende.py <html> [...]"""
import sys

NEW_STR = ['Stand', 'Stand wählen', 'Oben den Stand antippen, an dem dieses Gerät steht.', 'gesperrt', 'gesperrt, bis gemeldet',
  'Die Runde läuft – Stand, Rotte und Runde sind gesperrt, bis die Runde gemeldet ist.', 'Eingaben verwerfen', 'Eingaben verwerfen?',
  'Alle Eingaben dieser Runde werden gelöscht. Danach können Rotte und Runde wieder gewählt werden.', 'Verwerfen',
  'Rechts die eigene Rotte antippen.', 'Alle Runden gemeldet', 'Korrekturen nur am Turnier-PC.',
  'Rote Runden sind schon gemeldet und können nicht erneut geschossen werden.', 'Vorherige Runde', 'Nächste Runde', 'bereits gemeldet',
  'Schützen', 'sportlich', 'Treffer 1. Schuss', 'Treffer 2. Schuss', 'Fehler', 'Doublette', 'kein 2. Schuss', 'Antippen schaltet weiter, bis wieder leer.',
  'nicht angetreten', 'Gemeldet wird erst, wenn die Runde für alle Schützen vorbei ist – bis dahin kann hier alles geändert werden. Nicht angetretene Schützen abwählen (Haken entfernen).',
  'Schützen vollständig', 'Die Runde ist noch nicht für alle Schützen vorbei – bitte alle Felder setzen', 'melden?',
  'Nach dem Melden kann diese Runde nur noch am Turnier-PC geändert werden.',
  'Diese Runde ist bereits gemeldet und kann nicht erneut geschossen werden. Korrekturen am Turnier-PC – oder mit dem Passwort zurücksetzen (die Ergebnisse dieser Runde werden für die Rotte gelöscht).',
  'Zurücksetzen', 'Passwort', 'Abmelden?', 'Nicht gemeldete Eingaben bleiben auf diesem Gerät gespeichert.', 'Angemeldet – zum Abmelden antippen', 'Abgemeldet',
  'Die PIN steht am Turnier-PC unter Einstellungen → Schiedsrichter-Meldungen – oder den QR-Code scannen.',
  'Darstellung: System', 'Darstellung: Hell', 'Darstellung: Dunkel', 'antippen zum Umschalten', 'Die übrigen Felder als Treffer markieren']

for f in sys.argv[1:]:
    s = open(f).read()
    if 'S.netStands' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    # Setup: Anzahl Stände (wirkt sofort, wird verteilt)
    rep("""      <div class="row"><span style="width:120px">Port</span><input class="field r" id="sNetPort" """,
        """      <div class="row"><span class="grow">Anzahl Stände<div class="muted" style="font-size:13px" id="sStandPrev"></div></span>
        <div class="stepper"><button type="button" data-ststep="-1" aria-label="weniger">−</button><input id="sStands" inputmode="numeric" value="${netStands()}" aria-label="Anzahl Stände"><button type="button" data-ststep="1" aria-label="mehr">+</button></div></div>
      <div class="row"><span style="width:120px">Port</span><input class="field r" id="sNetPort" """)
    rep("""    $('#sNetNewPin',sh.el).onclick=""",
        """    { const si=$('#sStands',sh.el), prev=()=>{ const n=netStands(); $('#sStandPrev',sh.el).textContent=(n>1?I18N.t('Stände')+' A–'+standLetter(n-1):I18N.t('Stand')+' A')+' · '+I18N.t('der Stand wird am Tablet gewählt'); };
      const set=v=>{ S.netStands=Math.min(26,Math.max(1,parseInt(v,10)||1)); si.value=S.netStands; prev(); save(); };
      $$('[data-ststep]',sh.el).forEach(b=>b.onclick=()=>set(netStands()+(+b.dataset.ststep))); si.onchange=()=>set(si.value); prev(); }
    $('#sNetNewPin',sh.el).onclick=""")
    # Freigabe: Anzahl Stände + Texte der neuen Meldeseite
    rep("""function netSnapshot(){
  return { v:1, name:S.name||'', lang:I18N.lang, jagd:isJagd(), targets:maxT(), rounds:S.rounds,""",
        """const netStands = () => Math.min(26, Math.max(1, parseInt(S.netStands,10)||1));
const standLetter = i => String.fromCharCode(65+i);
function netSnapshot(){
  return { v:2, name:S.name||'', lang:I18N.lang, jagd:isJagd(), targets:maxT(), rounds:S.rounds, stands:netStands(),""")
    rep("""const REF_STR = [""", """const REF_STR = [""" + ','.join(repr(x) for x in NEW_STR) + ',')
    # Meldung: Stand prüfen und speichern
    rep("""  const res=Array.isArray(m.results)?m.results:[], skip=Array.isArray(m.skipped)?m.skipped:[];""",
        """  const stand = m.stand==null ? '' : String(m.stand);
  if(stand && !(stand.length===1 && stand.charCodeAt(0)>=65 && stand.charCodeAt(0)<65+netStands())) return no('Diesen Stand gibt es nicht – bitte die Seite neu laden');
  const res=Array.isArray(m.results)?m.results:[], skip=Array.isArray(m.skipped)?m.skipped:[];""")
    rep("""[r]={at:Date.now(), by:String(m.by||'').slice(0,60), skipped:skip,""", """[r]={at:Date.now(), by:String(m.by||'').slice(0,60), ...(stand?{stand}:{}), skipped:skip,""")
    rep("""  toast(`Meldung von Rotte ${sq.number}, Runde ${r+1}`+(m.by?""", """  toast(`Meldung von Rotte ${sq.number}, Runde ${r+1}`+(stand?` · ${I18N.t('Stand')} ${stand}`:'')+(m.by?""")
    rep("""+(info.by?` (${info.by})`:''); }); }); }); });""", """+(info.stand?` · ${I18N.t('Stand')} ${info.stand}`:'')+(info.by?` (${info.by})`:''); }); }); }); });""")
    open(f, 'w').write(s); print(f, 'ok')
