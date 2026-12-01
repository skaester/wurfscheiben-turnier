"""Setzt Wörterbuch + Übersetzungs-Motor in die HTML-Varianten ein (als <script id="i18n"> im <head>).
Aufruf (aus dem Projektordner):  python3 i18n/build.py
Bei Änderungen am Wörterbuch einfach erneut ausführen; ein vorhandener Block wird ersetzt."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from woerterbuch import W

seen = set()
for row in W:
    assert len(row) == 5, row
    assert row[0] not in seen, ('doppelt', row[0]); seen.add(row[0])
    ph = sorted(re.findall(r'\{[nmk012]\}', row[0]))
    for tx in row[1:]:
        assert sorted(re.findall(r'\{[nmk012]\}', tx)) == ph, ('Platzhalter passen nicht', row)
d = {lang: [[r[0], r[i]] for r in W] for i, lang in ((1, 'en'), (2, 'es'), (3, 'nl'), (4, 'fr'))}
js = 'const I18N_DICT = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n' + open(os.path.join(HERE, 'engine.js')).read()
block = '<script id="i18n">\n' + js + '</script>\n'
files = sys.argv[1:] or ['index_plasma.html', 'index_gnome.html', 'index_ios.html']
for f in files:
    p = os.path.join(ROOT, f); s = open(p).read()
    if '<script id="i18n">' in s:
        s = re.sub(r'<script id="i18n">\n.*?</script>\n', lambda m: block, s, count=1, flags=re.S)
    else:
        s = s.replace('</head>', block + '</head>', 1)
    open(p, 'w').write(s)
    print('ok', f, f'{len(W)} Einträge')
