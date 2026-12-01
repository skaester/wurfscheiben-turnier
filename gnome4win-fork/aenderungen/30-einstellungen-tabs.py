"""Änderung 30 – Einstellungen in Tabs: Turnier (Turnier, Rotten, Runden) · Klassen (Leistungsklassen, Altersklassen) ·
Darstellung · Meldungen (Schiedsrichter-Meldungen) · Daten. Umschalter oben im Dialog (bleibt beim Blättern stehen),
feste Dialoghöhe (kein Springen), der zuletzt gewählte Tab wird beim nächsten Öffnen wieder gezeigt.
Rein in der Oberfläche: die vorhandenen Abschnitte werden nach dem Öffnen den Tabs zugeordnet (leere Tabs entfallen – in den
HTML-Varianten ohne Webserver gibt es den Tab „Meldungen“ nicht).
Aufruf: python3 30-einstellungen-tabs.py <html> [...]   (danach i18n/build.py)"""
import sys
CSS = r"""
/* ----- Einstellungen in Tabs (Änderung 30) ----- */
.sheet.tabbed{height:85vh}
.stabs{position:sticky;top:54px;z-index:2;background:var(--bg);padding:2px 0 10px;margin-bottom:2px}
.stabs .sw{display:flex;background:var(--btn);border-radius:8px;overflow:hidden}
.stabs button{flex:1;min-width:0;border:0;background:none;color:var(--label);font:inherit;font-size:13px;font-weight:700;padding:6px 4px 5px;cursor:pointer;
  display:flex;flex-direction:column;align-items:center;gap:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stabs button + button{box-shadow:inset 1px 0 0 var(--sep)}
.stabs button svg{width:19px;height:19px;flex:none}
.stabs button span{max-width:100%;overflow:hidden;text-overflow:ellipsis}
.stabs button:hover:not(.on){background:var(--fill)}
.stabs button.on{background:var(--fill2);color:var(--accent)}
.stab-pane > .section-h:first-child{margin-top:6px}
"""
JS = r"""
/* ----- Änderung 30: Einstellungen in Tabs ----- */
let SET_TAB = 'turnier';
const SET_TABS = [
  ['turnier', 'Turnier', '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>', ['Turnier', 'Rotten', 'Runden']],
  ['klassen', 'Klassen', '<path d="M4 6h16M4 12h10M4 18h6"/><circle cx="18" cy="16" r="3"/>', ['Leistungsklassen', 'Altersklassen Flinte']],
  ['darstellung', 'Darstellung', '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" stroke="none"/>', ['Darstellung']],
  ['meldungen', 'Meldungen', '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M10.5 18.5h3"/>', ['Schiedsrichter-Meldungen']],
  ['daten', 'Daten', '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>', ['Daten']]];
function settingsTabs(){
  const sheet=[...document.querySelectorAll('.backdrop .sheet')].reverse().find(s=>s.querySelector('#sName')); if(!sheet || sheet.querySelector('.stabs')) return;
  // Abschnitte (Überschrift + folgende Karten/Hinweise) den Tabs zuordnen – Zuordnung nach dem deutschen Titel, sonst nach der Reihenfolge
  const heads=[...sheet.children].filter(e=>e.classList.contains('section-h'));
  const order=SET_TABS.flatMap(t=>t[3].map(()=>t[0]));
  const panes={}; SET_TABS.forEach(([k])=>{ const d=document.createElement('div'); d.className='stab-pane'; d.dataset.pane=k; panes[k]=d; });
  heads.forEach((h,i)=>{ const title=h.textContent.trim(), t=SET_TABS.find(x=>x[3].includes(title)), k=t?t[0]:(order[i]||'daten');
    const part=[h]; let n=h.nextElementSibling; while(n && !n.classList.contains('section-h')){ part.push(n); n=n.nextElementSibling; }
    part.forEach(e=>panes[k].appendChild(e)); });
  const bar=document.createElement('div'); bar.className='stabs'; bar.setAttribute('role','tablist');
  bar.innerHTML=`<div class="sw">${SET_TABS.filter(([k])=>panes[k].children.length).map(([k,l,ic])=>`<button type="button" role="tab" data-stab="${k}" title="${l}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic}</svg><span>${l}</span></button>`).join('')}</div>`;
  const head=sheet.querySelector('.shead'); head.after(bar);
  let last=bar; SET_TABS.forEach(([k])=>{ if(panes[k].children.length){ last.after(panes[k]); last=panes[k]; } });
  sheet.classList.add('tabbed');
  const show=k=>{ if(!panes[k] || !panes[k].children.length) k='turnier'; SET_TAB=k;
    Object.entries(panes).forEach(([pk,p])=>p.style.display=pk===k?'':'none');
    bar.querySelectorAll('[data-stab]').forEach(b=>{ const on=b.dataset.stab===k; b.classList.toggle('on',on); b.setAttribute('aria-selected',on); });
    sheet.scrollTop=0; };
  bar.querySelectorAll('[data-stab]').forEach(b=>b.onclick=()=>show(b.dataset.stab));
  show(SET_TAB);
}
{ const _o=openSettings; openSettings=function(){ const r=_o.apply(this,arguments); settingsTabs(); return r; }; $('#btnSettings').onclick=()=>openSettings(); }
"""
for f in sys.argv[1:]:
    s = open(f).read()
    if 'function settingsTabs' in s:
        print(f, 'schon umgestellt'); continue
    i = s.index('</style>'); s = s[:i] + CSS + s[i:]
    # Programmteil vor „Änderung 13“ (Fork) bzw. vor dem Start-Abschnitt (HTML-Varianten ohne Webserver)
    a = "/* ----- Änderung 13: aktive Tablets" if "/* ----- Änderung 13: aktive Tablets" in s else "/* ================= Start ================= */"
    assert s.count(a) == 1, f
    s = s.replace(a, JS.lstrip('\n') + a)
    open(f, 'w').write(s); print(f, 'ok')
