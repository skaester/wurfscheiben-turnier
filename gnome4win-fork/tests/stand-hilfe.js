// Testhilfe: Tablet am Stand L anmelden – Stand-Kachel antippen, bis L angezeigt wird, dann das Schloss (Änderung 23).
// Gibt true zurück, wenn das Tablet danach angemeldet ist (false: Stand belegt, Hinweis bleibt offen).
async function standAn(p, L) {
  await p.waitForSelector('#stile');
  const cur = () => p.$eval('#stile .num', e => e.textContent);
  const locked = () => p.$eval('#stile', e => e.classList.contains('locked'));
  if (await locked()) {
    if (await cur() === L) return true;
    await p.click('#lock'); await p.click('.modal [data-r="1"]'); await p.waitForSelector('#stile:not(.locked)');
  }
  for (let i = 0; i < 27 && await cur() !== L; i++) { await p.click('#stile'); await p.waitForTimeout(30); }
  if (await cur() !== L) throw new Error('Stand ' + L + ' nicht gefunden');
  await p.click('#lock'); await p.waitForTimeout(400);
  return locked();
}
module.exports = { standAn };
