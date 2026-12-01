// Lädt die Beispieldaten (window.loadDemo aus ../../tests/testdaten.js) in jede neue Seite – nur für die Tests
const DEMO = require('path').resolve(__dirname, '..', '..', 'tests', 'testdaten.js');
module.exports = b => { const np = b.newPage.bind(b);
  b.newPage = async (...a) => { const p = await np(...a); await p.addInitScript({ path: DEMO }); return p; }; return b; };
