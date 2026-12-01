"""Änderung 40 – Einstellungen → Daten: „Gesamtergebnis als CSV · Exportieren“ wird zu „Turnier abschließen · Abschließen…“:
eine ZIP-Datei mit allen Daten des Turniers –
  Turnier.json (mit Siegel, wie „Turnier speichern“), Gesamtergebnis.csv, Ranglisten als Text (Ergebnisse, Altersklassen,
  Leistungsklassen, Gesamtwertung), Statistik (Text + CSV, wenn Tablet-Meldungen vorliegen) und alle Meldungsprotokolle (Meldungen/…).
„Turnier speichern“ / „Turnier laden“ bleiben bei der JSON-Datei. In den HTML-Varianten (ohne Webserver) enthält die ZIP-Datei
Turnierdatei, Gesamtergebnis und Ranglisten; die ZIP-Datei wird dort als normaler Download gespeichert. Braucht srv_protocol_read (netz.rs) und ZIP im Speicherdialog
(main.rs, init.js). Die ZIP-Datei wird ohne Kompression geschrieben (kleine Textdateien, keine Zusatzbibliothek nötig).
Aufruf: python3 40-turnier-abschliessen.py <html> [...]   (danach i18n/build.py)"""
import sys
JS = r"""
/* ----- Änderung 40: Turnier abschließen – alle Daten in einer ZIP-Datei ----- */
/* ZIP ohne Kompression (Verfahren „stored“), Dateinamen in UTF-8 */
function zipStore(files){
  const enc=new TextEncoder(), T=new Uint32Array(256);
  for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; T[n]=c>>>0; }
  const crc=b=>{ let c=0xFFFFFFFF; for(let i=0;i<b.length;i++) c=T[(c^b[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; };
  const d=new Date(), time=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1), date=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
  const parts=[], central=[]; let off=0;
  for(const f of files){ const name=enc.encode(f.name), data=typeof f.data==='string'?enc.encode(f.data):f.data, c=crc(data);
    const h=new DataView(new ArrayBuffer(30));
    [[0,0x04034b50,4],[4,20,2],[6,0x0800,2],[8,0,2],[10,time,2],[12,date,2],[14,c,4],[18,data.length,4],[22,data.length,4],[26,name.length,2],[28,0,2]].forEach(([o,v,n])=>n===4?h.setUint32(o,v,true):h.setUint16(o,v,true));
    parts.push(new Uint8Array(h.buffer),name,data);
    const ch=new DataView(new ArrayBuffer(46));
    [[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x0800,2],[10,0,2],[12,time,2],[14,date,2],[16,c,4],[20,data.length,4],[24,data.length,4],[28,name.length,2],[30,0,2],[32,0,2],[34,0,2],[36,0,2],[38,0,4],[42,off,4]].forEach(([o,v,n])=>n===4?ch.setUint32(o,v,true):ch.setUint16(o,v,true));
    central.push(new Uint8Array(ch.buffer),name); off+=30+name.length+data.length; }
  const cs=central.reduce((a,x)=>a+x.length,0), e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true); e.setUint16(8,files.length,true); e.setUint16(10,files.length,true); e.setUint32(12,cs,true); e.setUint32(16,off,true);
  return new Blob([...parts,...central,new Uint8Array(e.buffer)],{type:'application/zip'});
}
/* Ranglisten eines Tabs als Text (wie „Drucken“) */
function tabText(tab){
  const keep=S.tab; S.tab=tab; let blocks=[]; try{ blocks=printBlocks(); } finally{ S.tab=keep; }
  if(!blocks.length) return '';
  const titles={ergebnisse:'Ergebnisse',klassen:'Altersklassen',leistung:'Leistungsklassen',gesamt:'Gesamtwertung',statistik:'Statistik'};
  const head=`${S.name||'Wurfscheiben-Turnier-Manager'} · ${I18N.t(titles[tab])} · ${S.discipline} ${I18N.t(modeLabel())} · ${S.rounds} ${I18N.t('Runden')} · ${I18N.t('Sportjahr')} ${S.sportYear} · ${new Date().toLocaleString(I18N.locale)}`;
  return head+'\r\n\r\n'+blocks.map(b=>I18N.t(b.title)+'\r\n'+b.text.replace(/\r?\n/g,'\r\n')).join('\r\n\r\n')+'\r\n';
}
async function turnierAbschluss(){
  if(!S.participants.length){ toast(I18N.t('Keine Teilnehmer – nichts abzuschließen'), true); return; }
  if(!await ask(`${I18N.t('Turnier abschließen?')}\n\n${I18N.t(typeof netProtocol==='function'?'Alle Daten des Turniers werden in einer ZIP-Datei gespeichert: Turnierdatei (mit Siegel), Gesamtergebnis (CSV), Ranglisten, Statistik und alle Meldungsprotokolle.':'Alle Daten des Turniers werden in einer ZIP-Datei gespeichert: Turnierdatei (mit Siegel), Gesamtergebnis (CSV) und Ranglisten.')}`, I18N.t('Abschließen'), false)) return;
  const files=[], base=(S.name||'Turnier').replace(/[\\/:*?"<>|]+/g,'_').trim()||'Turnier';
  // Turnierdatei mit Siegel (wie „Turnier speichern“)
  let json=JSON.stringify(S,null,2);
  if(window.crypto && crypto.subtle){
    if(!sealPw){ const pw=await pwDialog(I18N.t('Passwort für das Siegel der Turnierdatei festlegen. Damit lässt sich beim Laden erkennen, ob die Datei nachträglich verändert wurde.'), true); if(!pw) return; sealPw=pw; }
    const text=JSON.stringify(S), salt=crypto.getRandomValues(new Uint8Array(16)), mac=await sealMac(sealPw, salt, text);
    json=JSON.stringify(Object.assign(JSON.parse(text), {_siegel:{v:1, alg:'PBKDF2-SHA256/HMAC-SHA256', iter:SEAL_ITER, salt:b64(salt), mac}}),null,2);
  }
  files.push({name:`${base}.json`, data:json});
  files.push({name:`${I18N.t('Gesamtergebnis')}.csv`, data:resultCsv()});
  [['ergebnisse','Ergebnisse'],['klassen','Altersklassen'],['leistung','Leistungsklassen'],['gesamt','Gesamtwertung']].forEach(([tab,t])=>{ const x=tabText(tab); if(x) files.push({name:`${I18N.t('Ranglisten')}/${I18N.t(t)}.txt`, data:x}); });
  const reps=typeof statReps==='function'?statReps():[];   // Statistik nur mit Tablet-Meldungen (nicht in den HTML-Varianten)
  if(reps.length){ const keep={...STV}; Object.assign(STV,{view:'turnier', stand:'alle'});
    try{ files.push({name:`${I18N.t('Statistik')}/${I18N.t('Statistik')}.csv`, data:statCsv(reps)}); const x=tabText('statistik'); if(x) files.push({name:`${I18N.t('Statistik')}/${I18N.t('Statistik')}.txt`, data:x}); }
    finally{ Object.assign(STV,keep); } }
  // Meldungsprotokolle: die Dateien vom Datenträger, sonst neu erzeugt
  const pad=n=>String(n).padStart(2,'0'), seen=new Set();
  for(const [sid,rs] of Object.entries(S.netRep||{})){ const sq=S.squads.find(s=>s.id===sid); if(!sq) continue;
    for(const [r,e] of Object.entries(rs)){ if(!e) continue; let text=null, name=`${I18N.t('Runde')}${pad(+r+1)}_${I18N.t('Rotte')}${pad(sq.number)}.txt`;
      if(e.file && typeof hasTauri==='function' && hasTauri()){ try{ text=await tauri('srv_protocol_read',{path:e.file}); name=e.file.split(/[\\/]/).pop(); }catch(err){} }
      if(text==null && typeof netProtocol==='function') text=netProtocol(sq, +r, e, 'report');
      if(text==null) continue;
      while(seen.has(name)) name=name.replace(/(\.txt)$/,'_$1'); seen.add(name);
      files.push({name:`${I18N.t('Meldungen')}/${name}`, data:text}); } }
  const d=new Date(), stamp=`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  download(`${I18N.t('Turnierabschluss')}_${base.replace(/\s+/g,'_')}_${stamp}.zip`, zipStore(files), 'application/zip');
  toast(`${I18N.t('Turnier abgeschlossen')}: ${files.length} ${I18N.t('Dateien')}`);
}
"""
for f in sys.argv[1:]:
    s = open(f).read()
    if 'function turnierAbschluss' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:100]); s = s.replace(a, b)
    rep("""<div class="row"><span class="grow">Gesamtergebnis als CSV</span><button type="button" class="btn small" id="sCsv">Exportieren</button></div>""",
        """<div class="row"><span class="grow">Turnier abschließen<div class="muted" style="font-size:13px">${typeof netProtocol==='function'?'Alle Daten in einer ZIP-Datei: Turnierdatei (mit Siegel), Gesamtergebnis (CSV), Ranglisten, Statistik und alle Meldungsprotokolle':'Alle Daten in einer ZIP-Datei: Turnierdatei (mit Siegel), Gesamtergebnis (CSV) und Ranglisten'}</div></span><button type="button" class="btn small" id="sFinish">Abschließen…</button></div>""")
    # bisherigen CSV-Export als Funktion resultCsv() herauslösen, Knopf → turnierAbschluss()
    a = "  $('#sCsv',sh.el).onclick=()=>{\n"; i = s.index(a); j = s.index("\n  };\n", i)
    body = s[i + len(a):j]
    k = body.rindex("    download(")
    dl = body[k:]
    assert dl.startswith("    download(I18N.t('ergebnis.csv'),") and dl.rstrip().endswith(",'text/csv');"), dl[:120]
    content = dl[len("    download(I18N.t('ergebnis.csv'),"):].rstrip()[:-len(",'text/csv');")]
    fn = "/* Gesamtergebnis als CSV (vorher Knopf „Exportieren“; jetzt Teil von „Turnier abschließen“) */\nfunction resultCsv(){\n" + body[:k] + "    return " + content + ";\n}\n"
    s = s[:i] + "  $('#sFinish',sh.el).onclick=()=>turnierAbschluss();" + s[j + len("\n  };"):]
    a = "/* ----- Änderung 13: aktive Tablets" if "/* ----- Änderung 13: aktive Tablets" in s else "/* ================= Start ================= */"
    assert s.count(a) == 1, f
    s = s.replace(a, fn + JS.lstrip('\n') + a)
    open(f, 'w').write(s); print(f, 'ok')
