// Prüft das gebaute Windows-Paket: Inhalt der app.asar sowie Icon und Versionsinfo der EXE.
import fs from 'node:fs';
import path from 'node:path';
import * as asar from '@electron/asar';
import * as ResEdit from 'resedit';

const dir = process.argv[2];
console.log('app.asar:', asar.listPackage(path.join(dir, 'resources', 'app.asar')));
const exe = ResEdit.NtExecutable.from(fs.readFileSync(path.join(dir, process.argv[3] || 'Wurfscheiben-Turnier.exe')), { ignoreCert: true });
const res = ResEdit.NtExecutableResource.from(exe);
const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
const lang = vi.getAvailableLanguages()[0];
console.log('Versionsinfo:', vi.getStringValues(lang));
console.log('Icon-Größen:', ResEdit.Resource.IconGroupEntry.fromEntries(res.entries).map(g => g.icons.map(i => i.width || 256)));
