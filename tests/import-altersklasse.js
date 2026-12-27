// Teilnehmerliste mit Spalte „Altersklasse“ importieren (Änderung 46), alle Oberflächen. Aufruf: node tests/import-altersklasse.js [Datei.xlsx]
const path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const CSV = ['Anrede;Vorname;Name;Jahrgang;Verein;Altersklasse', 'Herr;Alt;Eins;1950;TSV;Herren I', 'Frau;Normal;Zwei;1980;TSV;Damen II', 'Herr;Jung;Drei;2011;TSV;Junioren I (Hochstarter)',
  'Herr;Leer;Vier;1980;TSV;', 'Herr;Fremd;Fünf;1980;TSV;Leistungsklasse 7', 'Herr;Zualt;Sechs;1990;TSV;Junioren I', 'Frau;Aus;Sieben;1950;TSV;Damen III', 'Frau;Schüler;Acht;2010;TSV;Schülerinnen I'].join('\n');
const SOLL = { Alt: 'HD1', Normal: null, Jung: 'JUN1', Leer: null, Fremd: null, Zualt: null, Aus: null, Schüler: null };
(async () => {
  const b = await chromium.launch(); let fehler = 0; const own = process.argv[2];
  for (const v of ['index_gnome.html', 'index_plasma.html', 'index_ios.html', 'index.html', 'gnome4win-fork/web/index.html']) {
    const p = await (await b.newContext()).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + path.join(ROOT, v)); await p.waitForTimeout(300);
    await p.evaluate(() => { S.sportYear = 2027; S.akOn.HD3 = false; save(); render(); const t = toast; window.gemeldet = ''; toast = (m, x) => { window.gemeldet = m; t(m, x); }; });
    await p.setInputFiles('#fileParts', own || { name: 'liste.csv', mimeType: 'text/csv', buffer: Buffer.from(CSV) }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ dialog: !!document.querySelector('.impdlg'), text: window.gemeldet, liste: S.participants.map(x => [x.first, x.birthYear, x.akOverride, akLabel(x), isHoch(x)]) }));
    const ok = !errs.length && !r.dialog && (own ? r.liste.length > 0 : r.liste.length === 8 && r.liste.every(x => x[2] === SOLL[x[0]]) && r.text.includes('2 Hochstarter') && r.text.includes('4 Altersklassen nicht übernommen'));
    if (!ok) fehler++; console.log(ok ? 'OK' : 'FEHLER', v, r.text, ok && !own ? '' : JSON.stringify(r.liste), errs.join('; '));
    // Liste ohne die Spalte wie bisher
    if (!own) { await p.evaluate(() => { S.participants = []; save(); render(); }); await p.setInputFiles('#fileParts', { name: 'alt.csv', mimeType: 'text/csv', buffer: Buffer.from('Anrede;Vorname;Name;Geburtsdatum;Verein\nFrau;Kim;Muster;01.02.1980;TSV') }); await p.waitForTimeout(400);
      const a = await p.evaluate(() => [window.gemeldet, S.participants.length, S.participants[0]?.akOverride]); if (a[1] !== 1 || a[2] || /nicht|Hoch/.test(a[0])) { fehler++; console.log('FEHLER ohne Spalte', a); } }
  }
  await b.close(); process.exit(fehler ? 1 : 0);
})();
