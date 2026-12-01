// Läuft vor der Seite: Exporte (CSV / JSON) gehen in der System-WebView nicht über einen Browser-Download,
// sondern über einen nativen „Speichern unter“-Dialog (Rust-Befehl save_file).
(function () {
  const orig = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download && /^blob:/.test(this.href) && window.__TAURI_INTERNALS__) {
      const name = this.download, csv = /\.csv$/i.test(name), zip = /\.zip$/i.test(name);
      const L = s => (typeof I18N !== 'undefined' ? I18N.t(s) : s);   // Texte in der Sprache der Oberfläche
      fetch(this.href)
        .then(r => r.arrayBuffer())
        .then(buf => window.__TAURI_INTERNALS__.invoke('save_file', { name, data: Array.from(new Uint8Array(buf)),
          title: L(zip ? 'Turnierabschluss speichern' : csv ? 'Ergebnis als CSV speichern' : 'Turnier speichern'), filter: L(zip ? 'ZIP-Archiv' : csv ? 'CSV-Datei' : 'Turnierdatei') }))
        .then(path => { if (path && typeof toast === 'function') toast(L('Gespeichert: ' + path)); })
        .catch(e => alert(L('Speichern fehlgeschlagen: ' + e)));
      return;
    }
    return orig.call(this);
  };
})();
