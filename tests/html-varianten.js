// HTML-Varianten (ohne Webserver) mit den Fork-Änderungen 12, 30, 40: Warnung vor dem Umschalten, Einstellungen in Tabs,
// „Turnier abschließen“ (ZIP mit Turnierdatei, Gesamtergebnis, Ranglisten). Aufruf: node tests/html-varianten.js
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); let fehler = 0;
  for (const v of ['index_gnome.html', 'index_plasma.html', 'index_ios.html', 'index.html']) {
    const errs = [];
    const ctx = await b.newContext({ viewport: { width: 1180, height: 900 }, acceptDownloads: true }); await ctx.addInitScript({ path: path.join(__dirname, 'testdaten.js') });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + path.join(ROOT, v)); await p.waitForTimeout(400);
    await p.evaluate(() => { loadDemo(); S.discipline = 'Mixed'; S.rounds = 4; S.roundDisc = ['Skeet', 'Trap', 'Skeet', 'Trap']; S.tab = 'ergebnisse'; save(); render(); });
    const tabs = []; for (const t of await p.$$eval('[data-tab]', a => a.filter(x => getComputedStyle(x).display !== 'none').map(x => x.dataset.tab))) { await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(100); tabs.push(t); }
    // Warnung vor dem Umschalten der Runden-Disziplin (Ergebnisse vorhanden)
    await p.evaluate(() => { S.tab = 'ergebnisse'; S.participants.forEach(x => { (S.scores[x.id] = S.scores[x.id] || [])[0] = 20; }); save(); render(); });
    await p.evaluate(() => document.querySelector('[data-rd="0"]').click()); await p.waitForTimeout(300);
    const warn = await p.evaluate(() => (document.querySelector('.alert .m') || {}).innerText?.split('\n')[0] || 'keine Rückfrage');
    await p.evaluate(() => document.querySelector('.alert [data-r="0"]')?.click()); await p.waitForTimeout(300);
    const disc = await p.evaluate(() => roundDisc(0));
    // Einstellungen in Tabs
    await p.click('#btnSettings'); await p.waitForTimeout(500);
    const st = await p.evaluate(() => [...document.querySelectorAll('[data-stab]')].map(x => x.textContent.trim()).join('/'));
    await p.click('[data-stab="daten"]'); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, `einstellungen-${v.replace('.html', '')}.png`) });
    // Turnier abschließen → ZIP
    await p.evaluate(() => { sealPw = 'test'; });
    const dl = p.waitForEvent('download'); await p.click('#sFinish'); await p.waitForTimeout(300); await p.click('.alert [data-r="1"]');
    const d = await dl; const zip = path.join(OUT, v.replace('.html', '') + '-' + d.suggestedFilename()); await d.saveAs(zip);
    const inhalt = execFileSync('python3', ['-c', 'import zipfile,sys; z=zipfile.ZipFile(sys.argv[1]); print(("ok" if z.testzip() is None else "DEFEKT")+": "+", ".join(z.namelist()))', zip]).toString().trim();
    const ok = !errs.length && warn !== 'keine Rückfrage' && disc === 'Skeet' && !/Meldungen/.test(st) && /^ok: .*\.json, Gesamtergebnis\.csv, Ranglisten\//.test(inhalt);
    if (!ok) fehler++;
    console.log(`${ok ? 'OK    ' : 'FEHLER'} ${v}\n  Tabs: ${tabs.join(' ')}\n  Umschalten R1 Skeet→Trap: „${warn}“ · nach Abbrechen ${disc}\n  Einstellungen: ${st}\n  ${d.suggestedFilename()} → ${inhalt}\n  Seitenfehler: ${errs.join(' | ') || 'keine'}`);
    await ctx.close();
  }
  // Englisch (eine Variante reicht – alle nutzen dasselbe Wörterbuch)
  const ctx = await b.newContext({ viewport: { width: 1180, height: 900 } }); await ctx.addInitScript({ path: path.join(__dirname, 'testdaten.js') });
  await ctx.addInitScript(() => localStorage.setItem('wurfscheiben-turnier-v1-lang', 'en'));
  const p = await ctx.newPage(); await p.goto('file://' + path.join(ROOT, 'index_gnome.html')); await p.waitForTimeout(400);
  await p.evaluate(() => { loadDemo(); save(); render(); }); await p.click('#btnSettings'); await p.waitForTimeout(500); await p.click('[data-stab="daten"]'); await p.waitForTimeout(300);
  console.log('Englisch:', await p.evaluate(() => [...document.querySelectorAll('[data-stab]')].map(x => x.textContent.trim()).join('/') + ' · ' + document.getElementById('sFinish').closest('.row').innerText.replace(/\n+/g, ' | ')));
  await b.close(); process.exit(fehler);
})();
