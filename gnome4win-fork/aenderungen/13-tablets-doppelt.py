"""Änderung 13 – doppelte Stände / Rotten erkennen.
Oberfläche (Turnier-PC):
 · Freigabe: gemeldete Runden tragen Stand und Schiri mit ({stand, by} statt 1), damit ein anderes Tablet sagen kann, wer gemeldet hat.
 · Unter der Statuszeile im Tab Ergebnisse: aktive Tablets (Stand · Rotte · Runde · Name); doppelter Stand bzw. doppelte Rotte/Runde rot.
 · Texte der Meldeseite in REF_STR.
Tauri: src/netz.rs (Route /api/hello, Befehl srv_presence), src/main.rs, Cargo.toml (serde_json). Client: src/schiri.html.
Setzt 05 voraus. Aufruf: python3 13-tablets-doppelt.py <html> [...]"""
import sys

NEW = ['wird schon von einem anderen Tablet benutzt', 'Trotzdem wählen', 'wird gerade an einem anderen Tablet eingegeben', 'Trotzdem hier eingeben',
       'Von einem anderen Tablet gemeldet', 'Diese Runde wurde gerade von einem anderen Tablet gemeldet. Deine Eingaben stehen nur noch zum Vergleich da – Korrekturen nur am Turnier-PC.',
       'auch an einem anderen Tablet', 'Achtung', 'anderes Tablet', 'Eingaben zum Vergleich']

for f in sys.argv[1:]:
    s = open(f).read()
    if 'netDevices' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:100]); s = s.replace(a, b)
    rep("reported: Object.fromEntries(Object.keys((S.netRep||{})[s.id]||{}).map(r=>[r,1])),",
        "reported: Object.fromEntries(Object.entries((S.netRep||{})[s.id]||{}).map(([r,x])=>[r,{stand:x.stand||'', by:x.by||''}])),")
    rep("const REF_STR = [", "const REF_STR = [" + ','.join(repr(x) for x in NEW) + ',')
    rep(".netbar{display:flex;", """.netdev{font-size:13px;color:var(--label2);margin:2px 4px 6px;display:flex;flex-wrap:wrap;gap:2px 14px}
.netdev .bad{color:var(--red);font-weight:700}
.netbar{display:flex;""")
    # Liste der aktiven Tablets unter der Statuszeile, alle 3 s aktualisiert
    rep("""    { const qb=$('#netQrBtn',v); if(qb) qb.onclick=netQrDialog;""",
        """    { const nb=$('.netbar',v); if(nb) nb.insertAdjacentHTML('afterend','<div class="netdev" id="netDev"></div>'); netDevices(); }
    { const qb=$('#netQrBtn',v); if(qb) qb.onclick=netQrDialog;""")
    rep("""/* ----- Änderung 02: QR-Code,""", """/* ----- Änderung 13: aktive Tablets, doppelter Stand / doppelte Rotte+Runde ----- */
let NET_DEV = [];
async function netDevices(){
  if(!NET.on) return; try{ NET_DEV = await tauri('srv_presence'); }catch(e){ NET_DEV = []; }
  const el=document.getElementById('netDev'); if(!el) return;
  const cnt=(k)=>NET_DEV.reduce((m,d)=>{ const x=k(d); if(x) m[x]=(m[x]||0)+1; return m; },{});
  const st=cnt(d=>d.stand), sr=cnt(d=>d.squad && d.round!=null ? d.squad+'|'+d.round : '');
  el.innerHTML = NET_DEV.length ? `<span>${esc(I18N.t('Tablets'))}:</span>` + NET_DEV.map(d=>{ const sq=S.squads.find(s=>s.id===d.squad);
      const dupS=d.stand && st[d.stand]>1, dupR=d.squad && d.round!=null && sr[d.squad+'|'+d.round]>1;
      return `<span class="${dupS||dupR?'bad':''}" title="${esc(dupS?I18N.t('Stand doppelt'):dupR?I18N.t('Rotte und Runde doppelt'):'')}">${d.stand?esc(standWord()+' '+d.stand):'–'}${sq?' · '+esc(I18N.t('Rotte'))+' '+sq.number:''}${d.round!=null&&sq?' · '+esc(I18N.t('Runde'))+' '+(d.round+1):''}${d.started?' ✎':''}${d.by?' ('+esc(d.by)+')':''}${dupS||dupR?' ⚠':''}</span>`; }).join('')
    : `<span>${esc(I18N.t('Keine Tablets angemeldet'))}</span>`;
}
setInterval(netDevices, 3000);
/* ----- Änderung 02: QR-Code,""")
    open(f, 'w').write(s); print(f, 'ok')
