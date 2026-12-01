"""Änderung 32 – PIN der Schiedsrichter bleibt über einen Neustart des Turnier-PCs erhalten (Programmeinstellung, nicht in der
Turnierdatei). Eine neue PIN gibt es nur über „Alle Tablets trennen“. Nach einem Neustart melden sich die Tablets so ohne neue PIN
wieder an; ihre Anmeldung am Stand stellen sie beim nächsten Abgleich selbst wieder her (Änderung 23).
Aufruf: python3 32-pin-behalten.py <html> [...]"""
import sys
for f in sys.argv[1:]:
    s = open(f).read()
    if 'wurfscheiben-net-pin' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:90]); s = s.replace(a, b)
    rep("const netNewPin = () => String(Math.floor(1000+Math.random()*9000));",
        "const NET_PIN_KEY = 'wurfscheiben-net-pin';   /* PIN bleibt über einen Neustart erhalten (Änderung 32) */\n"
        "const netNewPin = () => { const p=String(Math.floor(1000+Math.random()*9000)); try{ localStorage.setItem(NET_PIN_KEY,p); }catch(e){} return p; };\n"
        "const netSavedPin = () => { try{ const p=localStorage.getItem(NET_PIN_KEY); return /^\\d{4}$/.test(p||'') ? p : ''; }catch(e){ return ''; } };")
    rep("if(!NET.pin) NET.pin=netNewPin();", "if(!NET.pin) NET.pin=netSavedPin()||netNewPin();")
    open(f, 'w').write(s); print(f, 'ok')
