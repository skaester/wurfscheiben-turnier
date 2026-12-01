"""Änderung 41 – Texte der Meldeseite für die Freigabe (REF_STR) ergänzen: PIN-Sperre (Änderung 33), Meldung ohne Verbindung
vormerken und nachsenden (Änderung 34), Sonnen-Modus (Änderung 35). Die Funktionen selbst stecken in src/schiri.html bzw. netz.rs.
Aufruf: python3 41-meldeseite-texte.py <html> [...]   (danach i18n/build.py)"""
import sys
NEU = ['Bitte warten', 'Zu viele Fehlversuche – bitte warten',
 'Die Verbindung wird automatisch wieder aufgenommen. Eingaben und vorgemerkte Meldungen bleiben auf diesem Gerät gespeichert.',
 'Meldungen warten auf die Verbindung zum Turnier-PC', '1 Meldung wartet auf die Verbindung zum Turnier-PC',
 'Sie werden automatisch gesendet, sobald der Turnier-PC erreichbar ist. Die Daten bleiben bis dahin auf diesem Gerät gespeichert.',
 'Diese Meldung wartet auf die Verbindung zum Turnier-PC und wird automatisch gesendet.', 'Meldung vorgemerkt',
 'Der Turnier-PC ist gerade nicht erreichbar. Die Meldung bleibt auf diesem Gerät gespeichert und wird automatisch gesendet, sobald die Verbindung wieder da ist. Es kann weitergeschossen werden.',
 'nachgesendet', 'Nachgesendete Meldung abgelehnt', 'Die Eingaben sind wieder offen und können geprüft und erneut gemeldet werden.',
 'Darstellung: Sonne (hoher Kontrast)']
for f in sys.argv[1:]:
    s = open(f).read()
    neu = [x for x in NEU if f"'{x}'" not in s]
    if not neu:
        print(f, 'schon umgestellt'); continue
    a = "const REF_STR = ["
    assert s.count(a) == 1, f
    s = s.replace(a, a + ''.join(f"'{x}'," for x in neu))
    open(f, 'w').write(s); print(f, 'ok')
