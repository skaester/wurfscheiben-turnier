// Erzeugt Installationsanleitung.pdf aus Installationsanleitung.html (A4, mit Seitenzahlen)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const dir = path.resolve(__dirname, '..');
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto('file://' + path.join(dir, 'Installationsanleitung.html')); await pg.waitForLoadState('networkidle');
  const broken = await pg.$$eval('img', i => i.filter(x => !x.complete || x.naturalWidth === 0).map(x => x.getAttribute('src')));
  if (broken.length) { console.error('Fehlende Bilder:', broken); process.exit(1); }
  await pg.pdf({ path: path.join(dir, 'Installationsanleitung.pdf'), format: 'A4', printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="font:8px Inter,sans-serif;color:#7a858f;width:100%;text-align:center">Wurfscheiben-Turnier-Manager · Installationsanleitung · Seite <span class="pageNumber"></span> von <span class="totalPages"></span></div>',
    margin: { top: '16mm', bottom: '18mm', left: '16mm', right: '16mm' } });
  await b.close(); console.log('PDF erstellt');
})();
