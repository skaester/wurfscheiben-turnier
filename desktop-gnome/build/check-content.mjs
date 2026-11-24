// Prüft, ob die app.asar eines Pakets die übergebene index.html unverändert enthält.
import fs from 'node:fs';
import * as asar from '@electron/asar';
const [asarFile, html] = process.argv.slice(2);
const inside = asar.extractFile(asarFile, 'app/index.html').toString();
const same = inside === fs.readFileSync(html, 'utf8');
console.log(`${same ? 'OK ' : 'ABWEICHUNG'} ${asarFile} ${inside.includes('grpCount') ? '(mit Leistungsklassen-Einstellung)' : '(ALTE Version)'}`);
