"""Änderung 46 – Teilnehmerliste importieren: Spalte „Altersklasse“ (z. B. aus der Vereinsverwaltung vereinfacht).
Weicht die Klasse vom Jahrgang ab, wird sie beim Teilnehmer fest eingetragen (akOverride) – er ist dann Hochstarter.
Passt sie zum Jahrgang, bleibt „Automatisch“. Nicht übernommen (mit Hinweis) werden unbekannte und deaktivierte Klassen
sowie Schüler-, Jugend- und Juniorenklassen, für die jemand schon zu alt ist.
Aufruf: python3 46-import-altersklasse.py <html> [...]   (danach i18n/build.py)"""
import sys
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if 'function impClass(' in s:
        print(f, 'schon umgestellt'); continue
    def rep(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:100]); s = s.replace(a, b)
    rep("Geburtsdatum (→ nur Jahrgang) und Verein. Alle anderen", "Geburtsdatum (→ nur Jahrgang), Verein und Altersklasse (→ Hochstarter). Alle anderen")
    rep("'club','clubname','vereniging','sociedad','association','société','societe']],\n];",
        "'club','clubname','vereniging','sociedad','association','société','societe']],\n"
        "  ['ak',   'Altersklasse', ['altersklasse','ageclass','agecategory','categoríadeedad','categoriadeedad','leeftijdsklasse','catégoriedâge','catégoried’âge','categoriedage']],\n];")
    rep("/* Geburtsdatum → Jahrgang (Excel-Datum",
        """/* Altersklasse als Text (z. B. „Damen II“, „Juniorinnen I“, „Herren/Damen 3“) → Schlüssel | '' (leer) | null (unbekannt) */
function impClass(v){
  const s=String(v??'').toLowerCase().replace(/hochstarter|[\\^↑()·]/g,' ').replace(/\\s+/g,' ').trim(); if(!s || s==='-' || s==='–') return '';
  const m=s.match(/^(.*?)\\s*(iv|v|i{1,3}|[1-5])?$/), n={i:1,ii:2,iii:3,iv:4,v:5}[m[2]] || +m[2] || 0, t=m[1];
  if(/^sch(ü|u|ue)ler/.test(t)) return n<=1 ? 'S' : null;
  if(/^jugend/.test(t)) return n===0 ? 'J' : null;
  if(/^junior/.test(t)) return n===1||n===2 ? 'JUN'+n : null;
  if(/^(herren|damen|männer|frauen)/.test(t)) return n ? 'HD'+n : null;
  return null;
}
/* Geburtsdatum → Jahrgang (Excel-Datum""")
    rep("club:String(get(r,'club')??'').trim()}))", "club:String(get(r,'club')??'').trim(), ak:impClass(get(r,'ak'))}))")
    rep("let added=0, dup=0, noYear=0, noGender=0;", "let added=0, dup=0, noYear=0, noGender=0, hoch=0, akBad=0;")
    rep("    if(x.club) p.club=x.club;\n",
        """    if(x.club) p.club=x.club;
    if(x.ak!=='' && x.ak!==akNatural(p)){   // Änderung 46: nur abweichende Klassen fest eintragen
      const i=k=>AK_DEFAULT.findIndex(a=>a.key===k), young=x.ak && akDef(x.ak).youth && i(x.ak)<i(akNatural(p)) && x.by;
      if(!x.ak || !akOn(x.ak) || young) akBad++; else { p.akOverride=x.ak; hoch++; }
    }
""")
    rep("(noGender?` · ${noGender} ohne Anrede (männlich)`:'')", "(noGender?` · ${noGender} ohne Anrede (männlich)`:'')+(hoch?` · ${hoch} Hochstarter`:'')+(akBad?` · ${akBad} Altersklassen nicht übernommen`:'')")
    rep("Excel (.xlsx) oder CSV: Pos., Anrede, Vorname, Name, Geburtsdatum, Verein</div>", "Excel (.xlsx) oder CSV: Pos., Anrede, Vorname, Name, Geburtsdatum, Verein, Altersklasse</div>")
    open(f, 'w', encoding='utf-8').write(s); print(f, 'ok')
