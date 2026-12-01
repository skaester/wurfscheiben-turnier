"""Änderung 02 – QR-Code, abgeschlossene Runden farbig, Zurücksetzen mit dem Siegel-Passwort (setzt 01 voraus; Rust: srv_qr, /api/reset).
- QR-Code mit Adresse + PIN (http://…/#pin=1234): Setup-Abschnitt „Schiedsrichter-Meldungen“ und groß über die Statuszeile im Tab Ergebnisse.
- Abgeschlossene (vom Client übertragene) Runden: Felder der Rotte grün hinterlegt, Legende in der Statuszeile.
- Zurücksetzen (Server: „Runde zurücksetzen…“; Client: Passwort bei der abgeschlossenen Runde): Siegel-Passwort,
  löscht die Werte dieser Runde für die Rotte und öffnet sie wieder.
Aufruf: python3 02-qr-zuruecksetzen.py <html> [...]"""
import sys

NEW_REF = ['Diese Runde ist abgeschlossen.', 'Korrekturen nur am Turnier-PC – oder mit dem Passwort zurücksetzen. Dabei werden die Ergebnisse dieser Runde für die Rotte gelöscht.',
  'Passwort', 'Runde zurücksetzen', 'Bitte die Runde wählen. Abgeschlossene Runden sind gesperrt.', 'Bitte das Passwort eingeben',
  'Runde wirklich zurücksetzen? Die Ergebnisse dieser Runde werden für die Rotte gelöscht.', 'zurückgesetzt – wieder offen']

JS = r'''/* ----- Änderung 02: QR-Code, Zurücksetzen abgeschlossener Runden (Siegel-Passwort) ----- */
const netQrUrl = () => `${netUrls()[0]}/#pin=${NET.pin}`;
async function netQrSvg(){ try{ return await tauri('srv_qr',{text:netQrUrl()}); }catch(e){ return ''; } }
/* Werte einer Rotte in einer Runde löschen und die Runde wieder öffnen */
function netClearRound(sq, r){
  sq.members.forEach(pid=>{ if(S.scores[pid]) S.scores[pid][r]=null; if(S.scores2 && S.scores2[pid]) S.scores2[pid][r]=null; });
  if(S.netRep && S.netRep[sq.id]){ delete S.netRep[sq.id][r]; if(!Object.keys(S.netRep[sq.id]).length) delete S.netRep[sq.id]; }
  save();
  const ae=document.activeElement; if(ae && ae.matches && ae.matches('input,select,textarea')) NET.redraw=true; else render();
}
/* Zurücksetzen vom Client: {kind:'reset', squad, round, pw, by} */
function netResetRemote(m){
  const no = msg => ({ok:false, error:I18N.t(msg)});
  const sq=S.squads.find(s=>s.id===m.squad); if(!sq) return no('Rotte nicht gefunden – bitte die Seite neu laden');
  const r=m.round; if(!((S.netRep||{})[sq.id]||{})[r]) return no('Diese Runde ist nicht abgeschlossen');
  if(!sealPw) return no('Am Turnier-PC ist noch kein Siegel-Passwort festgelegt');
  if(String(m.pw||'')!==sealPw) return no('Falsches Passwort');
  netClearRound(sq, r);
  toast(`Rotte ${sq.number}, Runde ${r+1} zurückgesetzt`+(m.by?` · ${String(m.by).slice(0,60)}`:''));
  return {ok:true};
}
/* Zurücksetzen am Server: abgeschlossene Rotte/Runde wählen + Siegel-Passwort */
async function netResetDialog(){
  const list=[]; Object.entries(S.netRep||{}).forEach(([sid,rs])=>{ const sq=S.squads.find(s=>s.id===sid); if(sq) Object.keys(rs).forEach(r=>list.push({sq, r:+r})); });
  list.sort((a,b)=>a.sq.number-b.sq.number || a.r-b.r);
  if(!list.length){ toast('Keine abgeschlossenen Runden'); return; }
  if(!sealPw){ const pw=await pwDialog('Zum Zurücksetzen wird das Siegel-Passwort gebraucht. Bitte jetzt festlegen – es gilt auch für das Siegel der Turnierdatei.', true); if(!pw) return; sealPw=pw; }
  const bd=document.createElement('div'); bd.className='alert-bd';
  bd.innerHTML=`<div class="alert pwdlg" role="dialog"><div class="m"><b>Runde zurücksetzen</b><br>Die Ergebnisse dieser Runde werden für die Rotte gelöscht; danach kann sie wieder übertragen werden.</div>
    <div class="pwf"><select id="nrSel">${list.map((x,i)=>`<option value="${i}">Rotte ${x.sq.number} · Runde ${x.r+1}</option>`).join('')}</select>
    <input type="password" id="nrPw" placeholder="Siegel-Passwort" autocomplete="off"><div class="pwerr" id="nrErr"></div></div>
    <div class="b"><button data-r="0">Abbrechen</button><button data-r="1" class="destr">Zurücksetzen</button></div></div>`;
  document.body.appendChild(bd); requestAnimationFrame(()=>bd.classList.add('show'));
  const close=()=>{ bd.classList.remove('show'); setTimeout(()=>bd.remove(),200); };
  bd.querySelector('[data-r="0"]').onclick=close;
  const ok=()=>{ if($('#nrPw',bd).value!==sealPw){ $('#nrErr',bd).textContent=I18N.t('Falsches Passwort'); $('#nrPw',bd).select(); return; }
    const x=list[+$('#nrSel',bd).value]; close(); netClearRound(x.sq, x.r); netPublish(); toast(`Rotte ${x.sq.number}, Runde ${x.r+1} zurückgesetzt`); };
  bd.querySelector('[data-r="1"]').onclick=ok; $('#nrPw',bd).onkeydown=e=>{ if(e.key==='Enter') ok(); else if(e.key==='Escape') close(); };
  setTimeout(()=>$('#nrPw',bd).focus(),50);
}
/* QR-Code groß zum Scannen */
async function netQrDialog(){
  const svg=await netQrSvg();
  const bd=document.createElement('div'); bd.className='alert-bd';
  bd.innerHTML=`<div class="alert qrdlg" role="dialog"><div class="m"><b>Schiedsrichter-Meldungen</b><br>Mit dem Handy scannen – öffnet die Seite und meldet direkt an.</div>
    <div class="qrbox big">${svg}</div><div class="qrtxt"><b>${esc(netUrls()[0])}</b><br><span>PIN</span> <b style="letter-spacing:2px">${esc(NET.pin)}</b></div>
    <div class="b"><button data-r="1">OK</button></div></div>`;
  document.body.appendChild(bd); requestAnimationFrame(()=>bd.classList.add('show'));
  const close=()=>{ bd.classList.remove('show'); setTimeout(()=>bd.remove(),200); };
  bd.querySelector('[data-r="1"]').onclick=close; bd.addEventListener('click',e=>{ if(e.target===bd) close(); });
}
'''

CSS = (".sc.netrep{background:color-mix(in srgb,var(--green) 22%,var(--card,transparent))!important;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--green) 60%,transparent)!important}\n"
       ".netleg{display:inline-block;width:14px;height:14px;border-radius:4px;vertical-align:-2px;background:color-mix(in srgb,var(--green) 22%,var(--card,transparent));box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--green) 60%,transparent)}\n"
       ".netbar .btn{margin-left:4px}\n.netbar .grow{flex:1}\n"
       ".qrbox{background:#fff;border-radius:10px;padding:6px;display:inline-flex;line-height:0}.qrbox svg{width:150px;height:150px}\n"
       ".qrbox.big svg{width:min(300px,70vw);height:min(300px,70vw)}\n.qrdlg{width:min(420px,calc(100vw - 32px))}.qrdlg .qrbox{margin:4px auto 10px}\n"
       ".qrtxt{font-size:14px;padding:0 20px 14px;text-align:center}\n.qrrow{align-items:flex-start}\n"
       ".pwdlg select{font:inherit;font-size:15px;padding:9px 12px;border-radius:10px;border:1px solid var(--sep);background:var(--bg,transparent);color:var(--label)}\n")

for f in sys.argv[1:]:
    s = open(f).read()
    if 'function netResetRemote' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    # Texte der Meldeseite
    rep("'Turnier-PC antwortet nicht – bitte erneut versuchen','Meldung abgelehnt']",
        "'Turnier-PC antwortet nicht – bitte erneut versuchen','Meldung abgelehnt'," + ",".join(repr(x) for x in NEW_REF) + "]")
    # Eingang: Zurücksetzen vom Client
    rep("function netApply(m){\n", "function netApply(m){\n  if(m && m.kind==='reset') return netResetRemote(m);\n")
    i = s.index("/* ================= Siegel der Turnierdatei"); s = s[:i] + JS + s[i:]
    # Statuszeile: Legende, QR-Code, Zurücksetzen
    rep("""<span>PIN</span> <b>${esc(NET.pin)}</b></div>`); }""",
        """<span>PIN</span> <b>${esc(NET.pin)}</b><span class="grow"></span><span class="netleg"></span> <span>abgeschlossen</span><button type="button" class="btn small" id="netQrBtn">QR-Code</button><button type="button" class="btn small" id="netResetBtn">Runde zurücksetzen…</button></div>`);
    { const qb=$('#netQrBtn',v); if(qb) qb.onclick=netQrDialog; const rb=$('#netResetBtn',v); if(rb) rb.onclick=netResetDialog; } }""")
    # abgeschlossene Runden: auch abgewählte Schützen der Rotte als abgeschlossen kennzeichnen
    rep("""    Object.entries(rounds).forEach(([r,info])=>{ sq.members.forEach(pid=>{ if((info.skipped||[]).includes(pid)) return;
      $$(`.sc[data-p="${pid}"][data-r="${r}"]`,v).forEach(i=>{ i.classList.add('netrep'); i.title=I18N.t('Vom Schiedsrichter gemeldet')+(info.by?` (${info.by})`:''); }); }); }); });""",
        """    Object.entries(rounds).forEach(([r,info])=>{ sq.members.forEach(pid=>{ const skip=(info.skipped||[]).includes(pid);
      $$(`.sc[data-p="${pid}"][data-r="${r}"]`,v).forEach(i=>{ i.classList.add('netrep'); i.title=I18N.t(skip?'Abgeschlossen – nicht angetreten':'Abgeschlossen – vom Schiedsrichter gemeldet')+(info.by?` (${info.by})`:''); }); }); }); });""")
    # Setup: QR-Code-Zeile
    rep("""      <div class="row"><span class="grow">PIN für die Schiedsrichter</span>""",
        """      <div class="row qrrow" id="sNetQrRow" style="display:none"><span class="grow">QR-Code für die Schiedsrichter<div class="muted" style="font-size:13px">Mit dem Handy scannen – öffnet die Seite und meldet direkt an.</div></span><span class="qrbox" id="sNetQr"></span></div>
      <div class="row"><span class="grow">PIN für die Schiedsrichter</span>""")
    rep("""$('#sNetPin',sh.el).textContent = NET.on ? NET.pin : '–'; };""",
        """$('#sNetPin',sh.el).textContent = NET.on ? NET.pin : '–';
      $('#sNetQrRow',sh.el).style.display = NET.on ? '' : 'none'; if(NET.on) netQrSvg().then(svg=>{ const q=$('#sNetQr',sh.el); if(q) q.innerHTML=svg; }); };""")
    rep(".sobtn{", CSS + ".sobtn{", 1)
    open(f, 'w').write(s); print(f, 'ok')
