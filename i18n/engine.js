/* ===== Mehrsprachigkeit (Deutsch, English, Español, Nederlands) =====
   Die Oberfläche wird auf Deutsch erzeugt und beim Anzeigen übersetzt: Ein MutationObserver übersetzt
   Textknoten sowie title/placeholder/aria-label anhand des Wörterbuchs (I18N_DICT, aus i18n/woerterbuch.py).
   Druck und CSV übersetzen ihre Texte selbst über I18N.t(), damit die Spaltenbreiten stimmen.
   Reihenfolge: exakter Eintrag → Muster mit Platzhaltern → zeilen-/„ · “-weise → „Text (Zahl)“ / „Text ^“. */
const I18N = (() => {
  const KEY = 'wurfscheiben-turnier-v1-lang';
  const LANGS = [['de', 'Deutsch'], ['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['nl', 'Nederlands']];
  const LOCALE = { de: 'de-DE', en: 'en-GB', es: 'es-ES', fr: 'fr-FR', nl: 'nl-NL' };
  // Kurzformen für schmale Tabellenköpfe (Bildschirm und Druck)
  const SHORT = { es: { 'Rotte': 'Esc.' } };
  let lang = 'de';
  try { const l = localStorage.getItem(KEY); if (LOCALE[l]) lang = l; } catch (e) {}
  const EX = new Map(), PAT = [];
  if (lang !== 'de') {
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const [de, tx] of I18N_DICT[lang]) {
      if (!/\{[nmk012]\}/.test(de)) { EX.set(de, tx); continue; }
      // Zwei Fassungen: „eng“ – Text-Platzhalter reichen nicht über „ · “ (Regelfall, zusammengesetzte Zeilen
      // werden danach abschnittsweise übersetzt); „weit“ – nur für Muster mit viel festem Text, z. B. „Eingeteilt: {0} – …“.
      const names = [], mk = wide => '^' + esc(de).replace(/\\\{([nmk012])\\\}/g, (_, k) => { if (!wide) names.push(k);
        return /[nmk]/.test(k) ? '(\\d+(?:[.,:–/-]\\d+)*)' : wide ? '(.+?)' : '((?:(?! · ).)+?)'; }) + '$';
      const w = de.replace(/\{.\}/g, '').length;
      PAT.push({ re: new RegExp(mk(false)), wide: w >= 12 ? new RegExp(mk(true)) : null, names, tx, w });
    }
    PAT.sort((a, b) => b.w - a.w);
  }
  const fill = (p, m) => { const v = {}; p.names.forEach((k, i) => { v[k] = /[nmk]/.test(k) ? m[i + 1] : T(m[i + 1]); });
    return p.tx.replace(/\{([nmk012])\}/g, (_, k) => v[k]); };
  // an „ · “ teilen – aber nicht innerhalb von Klammern
  function parts(s) { const r = []; let d = 0, st = 0;
    for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '(') d++; else if (c === ')') d = Math.max(0, d - 1);
      else if (!d && s.startsWith(' · ', i)) { r.push(s.slice(st, i)); st = i + 3; i += 2; } }
    r.push(s.slice(st)); return r; }
  function T(s) {
    if (!s || lang === 'de') return s;
    const hit = EX.get(s); if (hit !== undefined) return hit;
    if (s.includes('\n')) return s.split('\n').map(T).join('\n');
    for (const p of PAT) { const m = s.match(p.re); if (m) return fill(p, m); }
    for (const p of PAT) { if (!p.wide) continue; const m = s.match(p.wide); if (m) return fill(p, m); }
    if (s.startsWith('· ')) return '· ' + T(s.slice(2));
    const ps = parts(s); if (ps.length > 1) return ps.map(T).join(' · ');
    let m;
    if ((m = s.match(/^(.+) \((\d+(?:\/\d+)?)\)$/))) { const x = T(m[1]); if (x !== m[1]) return `${x} (${m[2]})`; }
    if ((m = s.match(/^(.+) \^$/))) { const x = T(m[1]); if (x !== m[1]) return `${x} ^`; }
    return s;
  }
  const TH = s => (SHORT[lang] && SHORT[lang][s]) || T(s);
  // ---------- Oberfläche übersetzen
  const ATTRS = ['title', 'placeholder', 'aria-label'];
  const skip = el => el && el.closest && el.closest('#printText,script,style,[data-noi18n]');
  function text(n) {
    const v = n.nodeValue, core = v.trim(); if (!core || skip(n.parentElement)) return;
    const t = n.parentElement && n.parentElement.closest('th') ? TH(core) : T(core); if (t !== core) n.nodeValue = v.replace(core, t);
  }
  function attrs(el) {
    for (const a of ATTRS) { const v = el.getAttribute(a); if (!v) continue; const t = T(v.trim()); if (t !== v.trim()) el.setAttribute(a, t); }
  }
  function walk(root) {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1 || skip(root)) return;
    attrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: n => n.nodeType === 1 && skip(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = w.nextNode())) n.nodeType === 3 ? text(n) : attrs(n);
  }
  if (lang !== 'de') {
    document.documentElement.lang = lang;
    new MutationObserver(ms => { for (const m of ms) {
      if (m.type === 'childList') m.addedNodes.forEach(walk);
      else if (m.type === 'characterData') text(m.target);
      else if (m.type === 'attributes') attrs(m.target);
    } }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    document.addEventListener('DOMContentLoaded', () => { walk(document.body); document.title = T(document.title); });
  }
  return {
    get lang() { return lang; }, get locale() { return LOCALE[lang]; }, LANGS, t: T, th: TH,
    // Sprache wechseln: speichern und neu laden (die Oberfläche wird dann direkt in der neuen Sprache aufgebaut)
    setLang(l) { if (!LOCALE[l] || l === lang) return; try { localStorage.setItem(KEY, l); } catch (e) {} location.reload(); },
  };
})();
