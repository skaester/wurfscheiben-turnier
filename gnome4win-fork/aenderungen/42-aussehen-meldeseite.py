"""Änderung 42 – Die Meldeseite übernimmt das Aussehen der Programmvariante: der Turnier-PC gibt `style` mit
(`UI_STYLE` = 'gnome' bzw. 'plasma', in der Freigabe /api/state und in den Texten /api/tr). Die Meldeseite (src/schiri.html)
hat dafür ein Plasma-Aussehen (Breeze-Farben, kleine Rundungen, Rahmen). Die Plasma-Variante setzt UI_STYLE auf 'plasma'.
Aufruf: python3 42-aussehen-meldeseite.py <html> [gnome|plasma]"""
import sys
f = sys.argv[1]; style = sys.argv[2] if len(sys.argv) > 2 else 'gnome'
s = open(f).read()
if 'const UI_STYLE' in s:
    s = s.replace("const UI_STYLE = 'gnome';", f"const UI_STYLE = '{style}';").replace("const UI_STYLE = 'plasma';", f"const UI_STYLE = '{style}';")
    open(f, 'w').write(s); print(f, 'Aussehen', style); sys.exit()
def rep(a, b):
    global s
    assert s.count(a) == 1, (f, s.count(a), a[:100]); s = s.replace(a, b)
rep("function netSnapshot(){", f"const UI_STYLE = '{style}';   /* Aussehen der Meldeseite (Änderung 42) */\nfunction netSnapshot(){{")
rep("  return { v:2, name:S.name||'', lang:I18N.lang,", "  return { v:2, style:UI_STYLE, name:S.name||'', lang:I18N.lang,")
rep("const snap=netSnapshot(), publ={lang:snap.lang, tr:snap.tr};", "const snap=netSnapshot(), publ={lang:snap.lang, tr:snap.tr, style:UI_STYLE};")
open(f, 'w').write(s); print(f, 'ok')
