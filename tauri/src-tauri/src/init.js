// Läuft vor der Seite: Exporte (CSV / JSON) gehen in der System-WebView nicht über einen Browser-Download,
// sondern über einen nativen „Speichern unter“-Dialog (Rust-Befehl save_file).
(function () {
  const orig = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download && /^blob:/.test(this.href) && window.__TAURI_INTERNALS__) {
      const name = this.download;
      fetch(this.href)
        .then(r => r.arrayBuffer())
        .then(buf => window.__TAURI_INTERNALS__.invoke('save_file', { name, data: Array.from(new Uint8Array(buf)) }))
        .then(path => { if (path && typeof toast === 'function') toast('Gespeichert: ' + path); })
        .catch(e => alert('Speichern fehlgeschlagen: ' + e));
      return;
    }
    return orig.call(this);
  };
})();
