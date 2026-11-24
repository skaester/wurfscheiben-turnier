// Erzeugt die Bilder der Installationsanleitung (vereinfachte Darstellungen + echte App-Screenshots).
// Aufruf: node anleitung/build/bilder.js   (aus /home/user/turnier)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'anleitung', 'bilder');
fs.mkdirSync(OUT, { recursive: true });
const WIN_ICON = 'file://' + path.join(ROOT, 'desktop', 'icon.png');
const MAC_ICON = 'file://' + path.join(ROOT, 'desktop-mac', 'build', 'icon-512.png');

const BASE = `
*{box-sizing:border-box} body{margin:0;padding:24px;background:#fff;font-family:Inter,"Liberation Sans",sans-serif;color:#1b1b1b}
#shot{display:inline-block;padding:18px;background:linear-gradient(135deg,#eef3f8,#e6ecf3);border-radius:14px}
.mark{outline:3px solid #e5322d;outline-offset:3px;border-radius:6px;position:relative}
.n{position:absolute;width:26px;height:26px;border-radius:50%;background:#e5322d;color:#fff;font:700 14px Inter;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.25);z-index:5}
/* Windows 11 */
.w{background:#fff;border:1px solid #d7d7d7;border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,.18);overflow:hidden;font-size:13px}
.wt{height:34px;display:flex;align-items:center;gap:8px;padding:0 0 0 12px;background:#f3f3f3;border-bottom:1px solid #e5e5e5;font-size:12px}
.wt .sp{flex:1}.wt .b{width:44px;height:34px;display:flex;align-items:center;justify-content:center;color:#333}
.menu{background:#fbfbfb;border:1px solid #d9d9d9;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.18);padding:4px;font-size:13px;min-width:250px}
.menu div{padding:7px 12px;border-radius:4px;display:flex;justify-content:space-between;gap:24px}
.menu .sep{height:1px;background:#e3e3e3;padding:0;margin:4px 0}
.menu .hi{background:#e5f1fb}
/* macOS */
.m{background:#f6f6f6;border-radius:12px;box-shadow:0 0 0 .5px rgba(0,0,0,.25),0 14px 40px rgba(0,0,0,.22);overflow:hidden;font-size:13px}
.mt{height:38px;display:flex;align-items:center;gap:8px;padding:0 14px;background:#ececec;border-bottom:1px solid #dcdcdc}
.tl{display:flex;gap:8px}.tl i{width:12px;height:12px;border-radius:50%;display:block}
.mb{border-radius:6px;padding:5px 16px;font-size:13px;border:0}
`;

async function shot(page, name, html, extraCss = '') {
  // als Datei öffnen (nicht setContent), damit lokale Bilder (file://) geladen werden dürfen
  const tmp = path.join(OUT, '_tmp.html');
  fs.writeFileSync(tmp, `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${BASE}${extraCss}</style></head><body><div id="shot">${html}</div></body></html>`);
  await page.goto('file://' + tmp);
  await page.waitForLoadState('load');
  await page.waitForTimeout(150);
  fs.unlinkSync(tmp);
  await (await page.$('#shot')).screenshot({ path: path.join(OUT, name + '.png') });
  console.log('Bild:', name);
}

(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1200, height: 900 } });

  // ---------- WINDOWS ----------
  await shot(page, 'win-1-entpacken', `
  <div style="position:relative;width:760px">
    <div class="w"><div class="wt"><span>📁 Downloads</span><span class="sp"></span><span class="b">─</span><span class="b">☐</span><span class="b">✕</span></div>
      <div style="display:flex;height:300px">
        <div style="width:170px;border-right:1px solid #eee;padding:10px;color:#444;line-height:2">🏠 Start<br>🖥️ Desktop<br><b>⬇️ Downloads</b><br>📄 Dokumente</div>
        <div style="flex:1;padding:10px">
          <div style="display:grid;grid-template-columns:1fr 120px 90px;color:#666;font-size:12px;padding:4px 8px">Name<span>Typ</span><span>Größe</span></div>
          <div style="display:grid;grid-template-columns:1fr 120px 90px;padding:6px 8px;background:#cce8ff;border-radius:4px">🗜️ Wurfscheiben-Turnier-Manager-Plasma4Win-Windows-x64.zip<span>ZIP-Archiv</span><span>154.088 KB</span></div>
        </div></div></div>
    <div class="menu" style="position:absolute;left:300px;top:105px">
      <div>Öffnen</div><div class="hi mark">Alle extrahieren …</div><div class="sep"></div><div>Kopieren</div><div>Umbenennen</div><div>Löschen</div><div class="sep"></div><div>Eigenschaften</div>
    </div>
    <span class="n" style="left:278px;top:135px">1</span>
  </div>`);

  await shot(page, 'win-2-zielordner', `
  <div style="position:relative;width:640px">
    <div class="w"><div class="wt"><span>ZIP-komprimierte Ordner extrahieren</span><span class="sp"></span><span class="b">✕</span></div>
      <div style="padding:22px 26px 18px">
        <div style="font-size:17px;color:#1a3a73;margin-bottom:14px">Ziel auswählen und Dateien extrahieren</div>
        <div style="margin-bottom:6px">Dateien werden in diesen Ordner extrahiert:</div>
        <div style="display:flex;gap:8px"><div class="mark" style="flex:1;border:1px solid #bbb;border-radius:4px;padding:7px 9px;background:#fff">C:\\Users\\<i>Name</i>\\Wurfscheiben-Turnier-Manager</div><div style="border:1px solid #ccc;border-radius:4px;padding:7px 12px;background:#fdfdfd">Durchsuchen …</div></div>
        <div style="margin-top:12px;color:#444">☑ Dateien nach Extrahierung anzeigen</div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:22px">
          <div class="mark" style="background:#0067c0;color:#fff;border-radius:4px;padding:7px 22px">Extrahieren</div><div style="border:1px solid #ccc;border-radius:4px;padding:7px 18px">Abbrechen</div></div>
      </div></div>
    <span class="n" style="left:12px;top:112px">2</span><span class="n" style="left:430px;top:226px">3</span>
  </div>`);

  await shot(page, 'win-3-programmordner', `
  <div style="position:relative;width:720px">
    <div class="w"><div class="wt"><span>📁 Wurfscheiben-Turnier-Manager-Plasma4Win</span><span class="sp"></span><span class="b">─</span><span class="b">☐</span><span class="b">✕</span></div>
      <div style="padding:10px 12px;line-height:1">
        <div style="display:grid;grid-template-columns:1fr 150px;color:#666;font-size:12px;padding:4px 8px">Name<span>Typ</span></div>
        ${[['📁','locales','Dateiordner'],['📁','resources','Dateiordner'],['📄','LIES-MICH.txt','Textdokument'],['📄','chrome_100_percent.pak','PAK-Datei'],['⚙️','ffmpeg.dll','Anwendungserweiterung']].map(([i,n,t])=>`<div style="display:grid;grid-template-columns:1fr 150px;padding:7px 8px">${i} ${n}<span style="color:#555">${t}</span></div>`).join('')}
        <div class="mark" style="display:grid;grid-template-columns:1fr 150px;padding:6px 8px;background:#cce8ff;align-items:center"><span style="display:flex;align-items:center;gap:8px"><img src="${WIN_ICON}" width="20" height="20"><b>Wurfscheiben-Turnier-Manager.exe</b></span><span>Anwendung</span></div>
        <div style="padding:7px 8px;color:#999">… weitere Dateien</div>
      </div></div>
    <span class="n" style="left:-6px;top:232px">4</span>
  </div>`);

  const smart = (step2) => `
  <div style="position:relative;width:560px">
    <div style="background:#0078d4;color:#fff;border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,.25);padding:26px 30px 22px;font-size:14px;min-height:330px;display:flex;flex-direction:column">
      <div style="text-align:right;margin:-12px -14px 0 0">✕</div>
      <div style="font-size:24px;font-weight:300;margin:4px 0 16px">Der Computer wurde durch Windows geschützt</div>
      <div style="line-height:1.5">Von Microsoft Defender SmartScreen wurde der Start einer unbekannten App verhindert. Die Ausführung dieser App stellt eventuell ein Risiko für den PC dar.</div>
      ${step2 ? `<div style="margin-top:16px;line-height:1.7">App: Wurfscheiben-Turnier-Manager.exe<br>Herausgeber: Unbekannter Herausgeber</div>`
               : `<div class="mark" style="margin-top:14px;text-decoration:underline;display:inline-block;width:max-content;padding:1px 3px">Weitere Informationen</div>`}
      <div style="flex:1"></div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:18px">
        ${step2 ? `<div class="mark" style="border:2px solid #fff;padding:7px 18px">Trotzdem ausführen</div>` : ''}
        <div style="border:2px solid rgba(255,255,255,.7);padding:7px 18px">Nicht ausführen</div></div>
    </div>
    ${step2 ? `<span class="n" style="left:260px;top:300px">6</span>` : `<span class="n" style="left:-8px;top:170px">5</span>`}
  </div>`;
  await shot(page, 'win-4-smartscreen-1', smart(false));
  await shot(page, 'win-5-smartscreen-2', smart(true));

  await shot(page, 'win-6-verknuepfung', `
  <div style="position:relative;width:820px;height:345px">
    <div style="position:absolute;left:0;top:20px;display:flex;align-items:center;gap:8px;background:#cce8ff;padding:6px 10px;border-radius:4px;font-size:13px"><img src="${WIN_ICON}" width="20">Wurfscheiben-Turnier-Manager.exe</div>
    <div class="menu" style="position:absolute;left:150px;top:40px">
      <div>Öffnen</div><div>Als Administrator ausführen</div><div class="sep"></div><div class="hi mark">Senden an <span>›</span></div><div class="sep"></div><div>Ausschneiden</div><div>Kopieren</div><div class="sep"></div><div>Verknüpfung erstellen</div><div>Eigenschaften</div></div>
    <div class="menu" style="position:absolute;left:410px;top:120px">
      <div>Bluetooth-Gerät</div><div class="hi mark">Desktop (Verknüpfung erstellen)</div><div>Dokumente</div><div>ZIP-komprimierter Ordner</div></div>
    <span class="n" style="left:130px;top:132px">1</span><span class="n" style="left:390px;top:150px">2</span>
  </div>`);

  // ---------- macOS ----------
  const macWin = (title, body, w = 640) => `<div class="m" style="width:${w}px"><div class="mt"><span class="tl"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></span><span style="flex:1;text-align:center;font-weight:600;color:#333;margin-right:52px">${title}</span></div>${body}</div>`;

  await shot(page, 'mac-1-chip', `
  <div style="position:relative;display:flex;gap:26px">
    ${macWin('', `<div style="padding:22px 34px 26px;text-align:center;background:#fff">
      <div style="width:110px;height:72px;margin:6px auto 12px;border-radius:8px;background:linear-gradient(#9fb3c8,#6e86a0);border:5px solid #2b2b2b"></div>
      <div style="font-size:20px;font-weight:700">MacBook Air</div><div style="color:#777;margin-bottom:14px">13 Zoll, 2023</div>
      <div style="display:grid;grid-template-columns:110px 1fr;gap:6px 12px;text-align:left;font-size:13px">
        <span style="color:#777;text-align:right">Chip</span><span class="mark" style="font-weight:600;padding:0 4px">Apple M2</span>
        <span style="color:#777;text-align:right">Speicher</span><span>8 GB</span><span style="color:#777;text-align:right">macOS</span><span>Sequoia 15</span></div></div>`, 330)}
    ${macWin('', `<div style="padding:22px 34px 26px;text-align:center;background:#fff">
      <div style="width:110px;height:72px;margin:6px auto 12px;border-radius:8px;background:linear-gradient(#c8b59f,#a0866e);border:5px solid #2b2b2b"></div>
      <div style="font-size:20px;font-weight:700">MacBook Pro</div><div style="color:#777;margin-bottom:14px">13 Zoll, 2019</div>
      <div style="display:grid;grid-template-columns:110px 1fr;gap:6px 12px;text-align:left;font-size:13px">
        <span style="color:#777;text-align:right">Prozessor</span><span class="mark" style="font-weight:600;padding:0 4px">Intel Core i5</span>
        <span style="color:#777;text-align:right">Speicher</span><span>8 GB</span><span style="color:#777;text-align:right">macOS</span><span>Ventura 13</span></div></div>`, 330)}
    <div style="position:absolute;left:96px;bottom:-22px;font-weight:700;color:#1d6f2f">→ Apple-Silicon-Version</div>
    <div style="position:absolute;left:452px;bottom:-22px;font-weight:700;color:#1d6f2f">→ Intel-Version</div>
  </div>`, '#shot{padding-bottom:40px}');

  await shot(page, 'mac-2-programme', `
  <div style="position:relative;width:760px">
    ${macWin('Downloads', `<div style="display:flex;height:290px;background:#fff">
      <div style="width:170px;background:#ececec;padding:12px 14px;color:#444;line-height:2.1;font-size:13px">
        <div style="color:#999;font-size:11px;font-weight:600">Favoriten</div>🕘 Zuletzt benutzt<div class="mark" style="padding:0 4px;background:#dcdcdc">🅰️ Programme</div>🖥️ Schreibtisch<br>📄 Dokumente<br><b>⬇️ Downloads</b></div>
      <div style="flex:1;display:flex;gap:40px;padding:30px 36px;align-items:flex-start">
        <div style="text-align:center;width:120px;font-size:12px"><div style="font-size:54px;line-height:64px">🗜️</div>Wurfscheiben-Turnier-Manager-Mac-AppleSilicon.zip</div>
        <div style="text-align:center;width:120px;font-size:12px"><div style="font-size:54px;line-height:64px">📁</div>Wurfscheiben-Turnier-Manager-Mac-AppleSilicon</div>
        <div class="mark" style="text-align:center;width:120px;font-size:12px;padding:4px"><img src="${MAC_ICON}" width="72" height="72"><br>Wurfscheiben-Turnier-Manager</div>
      </div></div>`, 760)}
    <svg style="position:absolute;left:150px;top:0;overflow:visible" width="500" height="140"><path d="M430 84 C 360 34, 110 30, 36 106" fill="none" stroke="#e5322d" stroke-width="4" stroke-dasharray="10 7"/><path d="M36 106 l 2 -22 M36 106 l 19 -10" stroke="#e5322d" stroke-width="4" fill="none" stroke-linecap="round"/></svg>
    <span class="n" style="left:652px;top:66px">1</span><span class="n" style="left:166px;top:100px">2</span>
  </div>`);

  await shot(page, 'mac-3-gatekeeper', `
  <div style="position:relative;width:300px">
    <div style="background:#efefef;border-radius:14px;box-shadow:0 0 0 .5px rgba(0,0,0,.25),0 14px 40px rgba(0,0,0,.25);padding:22px 20px 16px;text-align:center;font-size:12.5px">
      <img src="${MAC_ICON}" width="64" height="64">
      <div style="font-weight:700;font-size:13.5px;margin:8px 0">„Wurfscheiben-Turnier-Manager“ nicht geöffnet</div>
      <div style="line-height:1.45;color:#333">Apple konnte nicht überprüfen, ob „Wurfscheiben-Turnier-Manager“ frei von Schadsoftware ist, die deinem Mac schaden oder deine Privatsphäre gefährden könnte.</div>
      <div class="mark mb" style="background:#0a7aff;color:#fff;margin:16px 0 8px;padding:6px">Fertig</div>
      <div class="mb" style="background:#e2e2e2;padding:6px">In den Papierkorb legen</div>
    </div>
    <span class="n" style="left:-8px;top:262px">3</span>
  </div>`);

  await shot(page, 'mac-4-dennoch-oeffnen', `
  <div style="position:relative;width:760px">
    ${macWin('Datenschutz & Sicherheit', `<div style="display:flex;height:330px">
      <div style="width:236px;background:#e9e9e9;padding:12px;line-height:2.05;font-size:13px;color:#333;white-space:nowrap">🔎 Suchen<br>🌐 WLAN<br>🔵 Bluetooth<br>⚙️ Allgemein<br>🎨 Erscheinungsbild<br><div class="mark" style="background:#0a7aff;color:#fff;border-radius:6px;padding:0 6px">✋ Datenschutz & Sicherheit</div>🔒 Touch ID & Passwort</div>
      <div style="flex:1;background:#f6f6f6;padding:18px 22px;font-size:13px">
        <div style="color:#888;margin-bottom:8px">… nach unten scrollen …</div>
        <div style="font-weight:700;margin:6px 0 8px">Sicherheit</div>
        <div style="background:#fff;border-radius:10px;padding:12px 14px;line-height:1.5">Apps erlauben von: <b>App Store &amp; bekannten Entwicklern</b>
          <div style="height:1px;background:#e5e5e5;margin:10px -14px"></div>
          <div style="display:flex;align-items:center;gap:14px">„Wurfscheiben-Turnier-Manager“ wurde blockiert, um deinen Mac zu schützen.<span class="mark mb" style="background:#e4e4e4;white-space:nowrap">Dennoch öffnen</span></div></div>
      </div></div>`, 760)}
    <span class="n" style="left:-6px;top:200px">4</span><span class="n" style="left:557px;top:161px">5</span>
  </div>`);

  await shot(page, 'mac-5-bestaetigen', `
  <div style="position:relative;width:300px">
    <div style="background:#efefef;border-radius:14px;box-shadow:0 0 0 .5px rgba(0,0,0,.25),0 14px 40px rgba(0,0,0,.25);padding:22px 20px 16px;text-align:center;font-size:12.5px">
      <img src="${MAC_ICON}" width="64" height="64">
      <div style="font-weight:700;font-size:13.5px;margin:8px 0">„Wurfscheiben-Turnier-Manager“ öffnen?</div>
      <div style="line-height:1.45;color:#333">Apple kann nicht überprüfen, ob die App frei von Schadsoftware ist. Öffne sie nur, wenn du der Quelle vertraust.</div>
      <div class="mark mb" style="background:#0a7aff;color:#fff;margin:16px 0 8px;padding:6px">Dennoch öffnen</div>
      <div class="mb" style="background:#e2e2e2;padding:6px">Abbrechen</div>
      <div style="color:#666;font-size:11.5px;margin-top:10px">Danach mit Mac-Passwort oder Touch ID bestätigen.</div>
    </div>
    <span class="n" style="left:-8px;top:225px">6</span>
  </div>`);

  await shot(page, 'mac-6-rechtsklick', `
  <div style="position:relative;width:520px;height:260px">
    <div style="position:absolute;left:10px;top:20px;text-align:center;width:120px;font-size:12px"><img src="${MAC_ICON}" width="72"><br><span style="background:#0a64d6;color:#fff;border-radius:4px;padding:1px 5px">Wurfscheiben-Turnier-Manager</span></div>
    <div class="menu" style="position:absolute;left:150px;top:40px;background:rgba(240,240,240,.98);border-radius:8px;min-width:230px">
      <div class="hi mark" style="background:#0a64d6;color:#fff">Öffnen</div><div>Paketinhalt zeigen</div><div class="sep"></div><div>In den Papierkorb legen</div><div class="sep"></div><div>Informationen</div><div>Umbenennen</div></div>
    <span class="n" style="left:128px;top:44px">1</span>
  </div>`);

  // ---------- echte App-Screenshots ----------
  const appShot = async (file, name, mac) => {
    const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1180, height: 700 } });
    await p.goto('file://' + path.join(ROOT, file));
    await p.evaluate(() => { localStorage.clear(); });
    await p.reload();
    await p.evaluate(() => { loadDemo(); S.tab = 'rotten'; save(); render(); });
    if (mac) {
      const src = fs.readFileSync(path.join(ROOT, 'desktop-mac', 'main.js'), 'utf8');
      await p.addStyleTag({ content: src.match(/const MAC_CSS = `([\s\S]*?)`;/)[1] + '.toast{display:none!important}' });
    } else await p.addStyleTag({ content: '.toast{display:none!important}' });
    await p.waitForTimeout(300);
    const png = path.join(OUT, '_raw_' + name + '.png');
    await p.screenshot({ path: png });
    await p.close();
    const raw = 'file://' + png;
    const frame = mac
      ? `<div class="m" style="width:1000px;position:relative"><img src="${raw}" style="display:block;width:1000px"><span class="tl" style="position:absolute;left:14px;top:15px"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></span></div>`
      : `<div class="w" style="width:1000px"><div class="wt"><img src="${WIN_ICON}" width="16"><span>Wurfscheiben-Turnier-Manager</span><span class="sp"></span><span class="b">─</span><span class="b">☐</span><span class="b">✕</span></div><img src="${raw}" style="display:block;width:1000px"></div>`;
    await shot(page, name, frame);
    fs.unlinkSync(png);
  };
  await appShot('index_plasma.html', 'win-7-app', false);
  await appShot('index_ios.html', 'mac-7-app', true);

  await b.close();
})();
