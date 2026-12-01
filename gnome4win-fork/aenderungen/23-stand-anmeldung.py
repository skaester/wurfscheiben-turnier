"""Änderung 23 – Tablet am Stand anmelden (Schloss), immer nur ein Tablet je Stand, „Alle Tablets trennen“ am Turnier-PC.
 · Einstellungen → Schiedsrichter-Meldungen: „Neue PIN“ wird zu „Alle Tablets trennen…“ (neue PIN, alle Anmeldungen an den Ständen gelöst;
   Zwischenstände der Tablets bleiben erhalten). Braucht den Befehl `srv_kick` aus netz.rs.
 · Tab Meldungen: Feld „Tablets“ – angemeldete Stände wie die Stand-Kachel am Tablet (Name, Rotte/Runde, nicht erreichbar), mit „Alle Tablets trennen“;
   Klick auf einen belegten Stand gibt nur diesen frei (z. B. Tablet ausgefallen; Befehl `srv_release`).
 · Freigabe an die Meldeseite (REF_STR): Texte der neuen Anmeldung am Stand, entfallene Texte (Abmelden, Stand wählen …) entfernt.
Aufruf: python3 23-stand-anmeldung.py <html> [...]   (danach i18n/build.py)"""
import sys, re

REF = ['Nicht gemeldete Eingaben gefunden', 'Tauben', 'zuletzt vor', 'Diese Eingaben stammen von einem Tablet, das nicht mehr verbunden ist. Hier übernehmen?', 'Übernehmen',
 'Eingaben wiederhergestellt', 'vom Turnier-PC', 'aus dem Gerätespeicher', 'am Turnier-PC schon Ergebnisse eingetragen', 'Am Turnier-PC sind für diese Runde schon Ergebnisse eingetragen',
 'Beim Melden müssen die Werte übereinstimmen, sonst wird die Meldung abgelehnt.', 'wird gerade an einem anderen Tablet eingegeben', 'Trotzdem hier eingeben',
 'Von einem anderen Tablet gemeldet', 'Diese Runde wurde gerade von einem anderen Tablet gemeldet. Deine Eingaben stehen nur noch zum Vergleich da – Korrekturen nur am Turnier-PC.',
 'auch an einem anderen Tablet', 'Achtung', 'anderes Tablet', 'Disziplin geändert', 'Disziplin am Turnier-PC geändert',
 'Am Turnier-PC wurde die Disziplin dieser Runde geändert. Die Eingaben bleiben erhalten – bitte prüfen, ob sie zur neuen Wurffolge passen.',
 'Vorherige Rotte', 'Nächste Rotte', 'Stand', 'gesperrt', 'gesperrt, bis gemeldet', 'Die Runde läuft – Rotte und Runde sind gesperrt, bis die Runde gemeldet ist.',
 'Eingaben verwerfen', 'Eingaben verwerfen?', 'Alle Eingaben dieser Runde werden gelöscht. Danach können Rotte und Runde wieder gewählt werden.', 'Verwerfen',
 'Oben die eigene Rotte antippen.', 'Alle Runden gemeldet', 'Korrekturen nur am Turnier-PC.', 'Rote Runden sind schon gemeldet und können nicht erneut geschossen werden.',
 'Vorherige Runde', 'Nächste Runde', 'bereits gemeldet', 'Schützen', 'sportlich', 'Treffer', 'Treffer 1. Schuss', 'Treffer 2. Schuss', 'Fehler', 'Doublette', 'kein 2. Schuss',
 'Antippen schaltet weiter, bis wieder leer.', 'nicht angetreten',
 'Gemeldet wird erst, wenn die Runde für alle Schützen vorbei ist – bis dahin kann hier alles geändert werden. Nicht angetretene Schützen abwählen (Haken entfernen).',
 'Schützen vollständig', 'Die Runde ist noch nicht für alle Schützen vorbei – bitte alle Felder setzen', 'melden?', 'Nach dem Melden kann diese Runde nur noch am Turnier-PC geändert werden.',
 'Diese Runde ist bereits gemeldet und kann nicht erneut geschossen werden. Korrekturen am Turnier-PC – oder mit dem Passwort zurücksetzen (die Ergebnisse dieser Runde werden für die Rotte gelöscht).',
 'Zurücksetzen', 'Passwort', 'Die PIN steht am Turnier-PC unter Einstellungen → Schiedsrichter-Meldungen – oder den QR-Code scannen.',
 'Darstellung: System', 'Darstellung: Hell', 'Darstellung: Dunkel', 'antippen zum Umschalten', 'Die übrigen Felder als Treffer markieren', 'Schiedsrichter-Meldung',
 'Keine Verbindung zum Turnier-PC', 'jagdlich', 'Scheiben je Runde', 'Falsche PIN', 'Name des Schiedsrichters (optional)', 'Anmelden', 'Keine Rotten eingeteilt', 'Rotte wählen', 'Rotte',
 'Runde wählen', 'Runde', 'gemeldet', 'Angetreten', 'Runde melden', 'Abbrechen', 'Mindestens ein Schütze muss angetreten sein', 'Turnier-PC antwortet nicht – bitte erneut versuchen',
 'Meldung abgelehnt', 'zurückgesetzt – wieder offen', 'St.', 'alle ✓', 'H = Hochhaus · N = Niederhaus', 'Schülerprogramm',
 # Anmeldung am Stand (Änderung 23)
 'Erst den Stand anmelden: Stand antippen, bis er stimmt – dann das Schloss oben links.', 'Tablet angemeldet', 'Stand belegt', 'ist schon an einem anderen Tablet angemeldet',
 'Es kann immer nur ein Tablet an einem Stand angemeldet sein. Dort zuerst das Schloss öffnen – oder am Turnier-PC alle Tablets trennen.',
 'Die Runde läuft – der Stand bleibt angemeldet, bis die Runde gemeldet oder verworfen ist.', 'freigeben?',
 'Das Tablet wird vom Stand abgemeldet. Danach kann ein anderes Tablet diesen Stand anmelden.', 'Freigeben', 'freigegeben', 'Vom Turnier-PC getrennt',
 'Der Turnier-PC hat alle Tablets getrennt. Bitte mit der neuen PIN (QR-Code am Turnier-PC) neu anmelden. Nicht gemeldete Eingaben bleiben auf diesem Gerät gespeichert.',
 'Stand nicht mehr angemeldet', 'ist inzwischen an einem anderen Tablet angemeldet. Bitte den Stand prüfen und neu anmelden.', 'Nicht verbunden',
 'Tablet angemeldet – zum Freigeben antippen', 'antippen, um das Tablet an diesem Stand anzumelden', 'angemeldet', 'belegt',
 'Zum Wechseln des Stands erst das Schloss oben links öffnen.', 'Antippen schaltet zum nächsten Stand', 'Tablet am Stand anmelden',
 'Links auf den Stand tippen, bis der richtige Stand angezeigt wird – dann auf das Schloss oben links. Das Tablet bleibt an diesem Stand angemeldet, auch nach dem Melden einer Runde, bis das Schloss wieder geöffnet wird.',
 'Laufende Runde', 'nach dem Anmelden geht es mit den gespeicherten Eingaben weiter.', 'anmelden','abgemeldet']

for f in sys.argv[1:]:
    s = open(f).read()
    if 'netKickAll' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    # Texte für die Meldeseite
    s, k = re.subn(r"const REF_STR = \[.*?\];", lambda m: 'const REF_STR = ' + repr(REF).replace("', '", "','") + ';', s, count=1)
    assert k == 1
    # CSS: Feld „Tablets“ im Tab Meldungen (wie die Stand-Kachel am Tablet)
    rep(".minfo{", """.mtabs{background:var(--card);border-radius:var(--radius,12px);box-shadow:var(--shadow);display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px;padding:10px 14px 12px;margin:12px 0}
.mtabs .mtc{display:flex;flex-direction:column;align-items:center;min-width:96px;padding-right:16px;border-right:1px solid var(--sep);line-height:1.15}
.mtabs .mtc b{font-size:32px;font-weight:600;font-variant-numeric:tabular-nums}.mtabs .mtc small{font-size:12px;color:var(--label2);text-align:center}
.mtabs .mts{display:flex;flex-wrap:wrap;gap:8px;flex:1;min-width:0}
.mtabs .mt{width:124px;border:2px solid var(--label3);border-radius:8px;overflow:hidden;text-align:center;line-height:1.2;background:var(--card)}
.mtabs .mt .l{font-size:30px;font-weight:500;padding:2px 0 1px}
.mtabs .mt .s{font-size:12px;padding:3px 5px;border-top:1px solid var(--sep);background:var(--card);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--label2)}
.mtabs .mt.on{border-color:var(--label);background:color-mix(in srgb,var(--accent) 30%,var(--card))}
.mtabs .mt.on .s{color:var(--label)}
.mtabs .mt[data-mst]{cursor:pointer}.mtabs .mt[data-mst]:hover{filter:brightness(.96)}
.mtabs .mt.away{border-color:var(--label);background:color-mix(in srgb,var(--orange) 30%,var(--card))}
.minfo{""")
    # Einstellungen: „Neue PIN“ → „Alle Tablets trennen…“
    rep("""<button type="button" class="btn small" id="sNetNewPin">Neue PIN</button>""",
        """<button type="button" class="btn small" id="sNetNewPin" title="Neue PIN – alle Tablets müssen sich neu anmelden">Alle Tablets trennen…</button>""")
    rep("""    $('#sNetNewPin',sh.el).onclick=()=>{ NET.pin=netNewPin(); netPublish(); info(); if(NET.on) toast('Neue PIN – bitte den Schiedsrichtern mitteilen'); };""",
        """    $('#sNetNewPin',sh.el).onclick=async()=>{ if(await netKickAll()) info(); };""")
    rep("'der Stand wird am Tablet gewählt'", "'je Stand ein Tablet – angemeldet wird am Tablet'")
    # Funktionen: alle Tablets trennen, Feld „Tablets“
    rep("setInterval(netDevices, 3000);", """setInterval(netDevices, 3000);
/* ----- Änderung 23: Tablet am Stand angemeldet (nur eines je Stand), alle Tablets trennen ----- */
async function netKickAll(){
  if(!NET.on){ NET.pin=netNewPin(); return true; }
  if(!await ask(`${I18N.t('Alle Tablets trennen?')}\\n\\n${I18N.t('Alle Tablets werden getrennt und von ihren Ständen abgemeldet. Es gibt eine neue PIN – die Schiedsrichter melden sich damit neu an (QR-Code). Nicht gemeldete Eingaben bleiben auf den Tablets erhalten.')}`, I18N.t('Trennen'))) return false;
  NET.pin=netNewPin();
  try{ await tauri('srv_kick',{pin:NET.pin}); }catch(e){}
  await netPublish(); NET_DEV=[]; netDevices();
  if(S.tab==='meldungen') renderMeld(); else render();
  toast(`${I18N.t('Alle Tablets getrennt – neue PIN')}: ${NET.pin}`);
  return true;
}
/* Feld „Tablets“ im Tab Meldungen: je Stand eine Kachel – blau = Tablet angemeldet, orange = angemeldet, aber gerade nicht erreichbar */
function meldTabletsHTML(){
  if(!NET.on) return '';
  const n=netStands(), by={}; NET_DEV.forEach(d=>{ if(d.lock && d.stand && !by[d.stand]) by[d.stand]=d; });
  const on=Object.keys(by).filter(k=>k.charCodeAt(0)-65<n).length;
  return `<div class="mtc"><b>${on}</b><small>${esc(I18N.t('Tablets angemeldet'))}<br>${esc(I18N.t('von'))} ${n} ${esc(n===1?standWord():I18N.t('Ständen'))}</small></div><div class="mts">${Array.from({length:n},(_,i)=>{ const L=standLetter(i), d=by[L];
      const sq=d && S.squads.find(s=>s.id===d.squad);
      const s1=d ? (d.by || I18N.t('angemeldet')) : I18N.t('frei');
      const s2=!d ? '' : d.offline ? I18N.t('nicht erreichbar') : sq ? `${I18N.t('Rotte')} ${sq.number}${d.round!=null?' · '+I18N.t('Runde')+' '+(d.round+1):''}${d.started?' ✎':''}` : '';
      return `<div class="mt ${d?(d.offline?'away':'on'):''}" ${d?`data-mst="${L}"`:''} title="${esc(standWord()+' '+L+': '+s1+(s2?' · '+s2:'')+(d?' – '+I18N.t('anklicken zum Freigeben'):''))}"><div class="l">${L}</div><div class="s">${esc(s1)}</div><div class="s">${esc(s2)||'&nbsp;'}</div></div>`; }).join('')}</div>
    <button type="button" class="btn small" id="mKick">${esc(I18N.t('Alle Tablets trennen…'))}</button>`;
}
function meldTabletsUpdate(){ const el=document.getElementById('mTabs'); if(!el) return; el.innerHTML=meldTabletsHTML(); const b=el.querySelector('#mKick'); if(b) b.onclick=netKickAll;
  el.querySelectorAll('[data-mst]').forEach(t=>t.onclick=()=>netReleaseStand(t.dataset.mst)); }
/* einen Stand freigeben (Tablet ausgefallen oder verloren) – die anderen Tablets bleiben angemeldet, die PIN bleibt */
async function netReleaseStand(L){
  const d=NET_DEV.find(x=>x.lock && x.stand===L);
  if(!await ask(`${standWord()} ${L} ${I18N.t('freigeben?')}\n\n${d&&d.by?d.by+': ':''}${I18N.t('Das Tablet wird von diesem Stand abgemeldet – z. B. wenn es ausgefallen ist. Danach kann ein anderes Tablet den Stand anmelden; nicht gemeldete Eingaben werden ihm angeboten.')}`, I18N.t('Freigeben'))) return;
  try{ await tauri('srv_release',{stand:L}); }catch(e){}
  await netDevices(); toast(`${standWord()} ${L}: ${I18N.t('freigegeben')}`);
}""")
    rep("""  if(!sqs.length){ v.innerHTML=h+'<div class="mempty">Keine Rotten eingeteilt</div>'; return; }""",
        """  if(NET.on) h+='<div class="mtabs" id="mTabs"></div>';
  if(!sqs.length){ v.innerHTML=h+'<div class="mempty">Keine Rotten eingeteilt</div>'; meldTabletsUpdate(); return; }""")
    rep("""  v.innerHTML=h;
  const go=(sqId, rr)=>{""", """  v.innerHTML=h; meldTabletsUpdate();
  const go=(sqId, rr)=>{""")
    rep("""  const el=document.getElementById('netDev'); if(!el) return;
  const cnt=""", """  meldTabletsUpdate();
  const el=document.getElementById('netDev'); if(!el) return;
  const cnt=""")
    rep("const st=cnt(d=>d.stand), sr=", "const st=cnt(d=>d.lock?d.stand:''), sr=")   # doppelt nur unter angemeldeten Tablets
    # Zeile „Tablets“ im Tab Ergebnisse: gerade nicht erreichbare Stände kennzeichnen
    rep("""${d.started?' ✎':''}${d.by?' ('+esc(d.by)+')':''}${dupS||dupR?' ⚠':''}</span>`; }).join('')""",
        """${d.started?' ✎':''}${d.by?' ('+esc(d.by)+')':''}${d.offline?' · '+esc(I18N.t('nicht erreichbar')):d.lock?'':' · '+esc(I18N.t('nicht angemeldet'))}${dupS||dupR?' ⚠':''}</span>`; }).join('')""")
    open(f, 'w').write(s); print(f, 'ok')
