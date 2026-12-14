# Liburdi Schedule Suite v3.6

Die Suite fasst den **Schedule Editor**, den **WDR Converter** (Welddata Converter) und den **Pendant Layout Editor** in einer Datei zusammen: `Lib_Schedule_Editor_v3_6.html`.

## Neu in Version 3.6

- **Weld Cross-Section** ist nicht mehr in Entwicklung: eigene grosse Karte bei den Hauptwerkzeugen, kein Hinweis mehr beim Oeffnen.
- **Comparison:** Filter `Section` (ein Abschnitt oder ein Segment) und Schalter `Show hidden parameters`.
- **WPS-Daten (141-m):** Beim Einlesen der WPS werden auch Grundwerkstoff, Rohr-Ø, Wand-/Nahtdicke, Schweisszusatz mit Ø, Schutzgas, Wurzelschutz, Vorwaerm- und Zwischenlagentemperatur, Schweissposition und Revision gelesen, nur fuer den mechanisierten Prozess. Die Felder sind editierbar und stehen in der Programmuebersicht (siehe „WPS-Import und -Pruefung“).
- **Hinweise aus der WPS als Notes:** Die „General Mechanised Welding Notes“ (bzw. im Formular die „Bemerkungen / Remarks“) werden gelesen und erscheinen in der Programmuebersicht unter „Notes“. Jeder Hinweis laesst sich abwaehlen oder aendern.
- **WDR Converter:** Raupen wie `L3-B4.3` (Lage 3, Raupe 4, Teil 3 nach Unterbrechung) werden erkannt und nach Teil sortiert; neue Summary-Spalte **Layer diameter** (vorletzte Zahl im Dateinamen); Knopf „?“ in Panel 1 erklaert das Dateinamen-Schema.

## Neu in Version 3.5

- **Heat Input & WPS auf einer Seite** (siehe „Heat Input & WPS“): Schritt-Leiste (Load WPS → Check ranges → Assign schedules → Apply → Check and fit), Bereichskarten je Lage, feste Apply-Leiste; nach Apply zugeklappt.
  - Diagramm umschaltbar: Heat input, Current, Voltage, Travel speed, Wire feed, Dwell, Excursion (gegen die WPS-Bereiche).
  - WPS-Zuordnung je Schedule; WPS-Zielbereiche nur unter „WPS ranges“, Kurznamen der Lagen.
  - Neuer Knopf `Remove WPS`: entfernt die uebernommene WPS samt ihren Zielbereichen (eigene bleiben).
  - `Fit Overrides` setzt `travel_max` wie `dwell_max`/`excursion_max` auf 0 %.
- **Programmuebersicht (PDF)** ueberarbeitet:
  - Segmenttabelle mit einer Zeile je Schedule, Werte als gruppierte Spalten (P = primary, B = background).
  - Einheitliche Tabellen: Zebra-Zeilen, Spaltenlinien, Einheiten nur im Kopf, immer schwarze Schrift; Farben werden auch beim Drucken/PDF mitgedruckt.
  - Head und Track diameter als erste Notes (Files-Tabelle entfaellt), Safety Margin bei der Heat-Grafik, kuerzere Heat-Tabelle, WPS nur noch als Pruef-Tabelle.
  - Weld Cross-Section nur mit Farbzuordnung Lage → Schedule.
- **Weld Cross-Section:** drei und mehr Raupen je Lage wie die Skizze; DXF-Import mit Radien; weitere Fugen, Orbital-Fugen mit Steg, Handwurzel abschaltbar; `Hide all`.
- **Segment `mode`:** Bei `mode = 2` (manual stop) steht ∞ statt `segment_time` (Ring, Segmenttabelle, Eingabefeld, Uebersicht); Schweisszeit fuer eine Umdrehung; Nahtlaenge und Split evenly ohne diese Segmente.
- **Dateinamen-Hilfe:** Knopf `?` neben „Files“ erklaert Index (vier Ziffern) und Lagen-Schluesselwoerter und prueft die geladenen Dateien. „Hot“ wird als Hot pass erkannt.
- **WDR Converter / Chainset:** Schutzgas im Converter, Meldung ohne Rueckfahrprogramm, Chainset-Notiz bleibt leer, Suite-Leiste neu geordnet.

## Neu in Version 3.4

- **Chainset Editor** (neue App auf der Startseite, siehe „Chainset Editor“): die im Schedule Editor geladenen Schedules zu einem Chainset aneinanderreihen.
  - Reihenfolge, `isEnabled`, Autorun, Loop to / Loop count; Pfadformat einstellbar.
  - Ablauf-Grafik: Rueckfahr-Schedules (`reverse_travel` = 1) blau mit ◀; bei vielen Schedules seitlich scrollbar.
  - Speichern und Laden im Format der Maschine.
- **Weld Cross-Section** (neue App, siehe „Weld Cross-Section“): Fuge und Lagenaufbau im Querschnitt.
  - Fuge aus der Original-DXF, per DXF-Import oder parametrisch; Wanddicke einstellbar; Schrumpfung der Fuge (Breite oben nach dem Schweissen).
  - Wurzel, Hot Pass 1/2, Fuellung, Ausgleichslage und Decklage in eigenen Farben; Flaeche je Raupe aus Drahtvorschub und Schweissgeschwindigkeit der Schedules.
  - Raupen je Lage einstellbar, geschichtet dargestellt; Decklage mit Breite, Raupenbreite, Versatz und Richtung.
  - **Chainset erstellen:** aus dem Lagenaufbau, mit Rueckfahr-Programm nach jeder Raupe (auch nur fuer die Decklage).
  - Optional in der Programmuebersicht (Zeichnung und Tabelle).
- **Kontrolle Laufring-Durchmesser:** Schedules ohne `outer_diameter` (z. B. Rueckfahr-Programme) werden nicht mehr verglichen.
- **Schweisszeit:** bei einem Segment ohne `layer_diameter` aus der Segmentlaenge berechnet.

## Neu in Version 3.3

- **Weniger Hilfetexte in der Oberflaeche:** Erklaerungen stehen als Tooltip am jeweiligen Feld oder Button und in der Hilfe (`?`); sichtbar bleiben Beschriftungen, Einheiten, Status- und Fehlermeldungen.
- **Kontrolle Laufring-Durchmesser:** Warnung, wenn die geladenen Schedules unterschiedliche `outer_diameter` haben (Warnleiste, Dateiliste, Batch Save, Programmuebersicht); die Programmuebersicht zeigt den Track diameter, z. B. `666 (G24)`.
- **Neues Logo:** Segment-Ring mit Brenner-Punkt als Favicon, auf der Startseite, im Kopf des Schedule Editors und in der Programmuebersicht; Dateien fuer Dokumente in `docs/pics/` (`logo-dark.svg`, `logo-light.svg`, `logo-app-icon.svg`).
- **Heat Input bei `sync_mode` 0 oder ohne Pendelung:** gewichtet nach `pulse_width` statt nach Dwell/Excursion; vorher falsche Werte bzw. „Total cycle time must be > 0“. Auch die Schweisszeit ist dann berechenbar.

## Neu in Version 3.2

- **Sprache English | Deutsch:** Umschalter oben rechts auf der Startseite. Er gilt fuer die ganze Suite (Startseite, Schedule Editor, WDR Converter, Pendant Layout) inklusive Meldungen, Hilfe und Programmuebersicht (siehe „Sprache“).
- **Safety Margin (gelbe Linien)** beim Heat Input: verengt die Target Ranges und die WPS-Heat-Input-Bereiche, prozentual oder absolut (kJ/mm), an beiden Grenzen, nur unten oder nur oben. Pruefung, Batch-Save-Warnung und Fit Overrides beachten die gelben Linien.
- **Heat Input mit 2 Excursions je Pendelperiode:** Die Prognose rechnet die Pendelperiode jetzt als In-Dwell + 2 × Excursion + Out-Dwell. Abgleich mit allen Maschinen-Logs (0404, 0408, 0409): Abweichung zum gemessenen Heat Input meist unter 0,5 % (vorher 3–5 % zu hoch). Die Werte sinken dadurch etwas; Fit Overrides erlaubt entsprechend etwas groessere Overrides. Mittlere Schweissgeschwindigkeit/Schweisszeit und der WPS-Mittelwert-Modus rechnen ebenso.
- **Settings › Backup:** Der Export funktioniert auch mit gespeichertem Nahtnamen; WPS-Bereiche, Safety Margin, Nahtname, „Prepared by“ und Sprache werden mit gesichert und wieder importiert.

## Neu in Version 3.1

- **Heat Input & WPS** (ein Werkzeug auf einer Seite, siehe „WPS-Import und -Pruefung“):
  - WPS als digitale PDF einlesen, auch Formulare mit den Lagen als Spalten. Uebernommen werden nur mechanisierte Prozesse (m-141); mehrere WPS in einer PDF sind waehlbar.
  - Die Heat-Input-Bereiche der WPS werden zu Target Ranges.
  - Pruefung aller Schedules gegen die WPS, mit Tabelle je Lage: Puls und Grund getrennt, Status OK / Override / Outside.
  - **Fit Overrides:** groesstmoeglicher Override-Bereich bis zum Hoechstwert (Feld „Max. override“ neben dem Knopf, Standard 10 %), ohne dass die WPS verletzt werden kann, auch beim Heat Input.
  - **Fit Values** (mit Sicherheitsabfrage): Werte auf die WPS-Grenze setzen. Die Schweissgeschwindigkeit wird nie veraendert.
- **Anzeige:**
  - Alle Zahlen mit hoechstens 2 Nachkommastellen; die Datei behaelt ihre Genauigkeit.
  - Der Drahtvorschub in der WPS-Pruefung wird in cm/min angezeigt.
  - Staerkere Rahmen der Eingabefelder (Kontrast mindestens 3:1).
- **Programmuebersicht (PDF):**
  - Ein Dialog fragt nach dem Nahtnamen (wird zur Ueberschrift) und nach „Prepared by“.
  - WPS-Bereiche und WPS-Pruefung stehen am Ende.
  - Segmentwerte gruppiert, Overrides in %.
  - Saubere Seitenumbrueche ohne zerschnittene Tabellen.
- **WDR Converter:**
  - Heat-Input-Auswertung je CSV und Sammeltabelle aller Raupen, mit Schweisszeit und Drahtverbrauch (kg).
- **Intern:**
  - Die Datei wird aus Modulen in `src/` gebaut (siehe „Entwicklung“).
  - Die Arbeitsordner sind aufgeraeumt: Daten in `data/`, Notizen in `docs/`, Altes in `/_archiv`.

## Start

`Lib_Schedule_Editor_v3_6.html` in einem aktuellen Browser oeffnen. Es erscheint eine **Startseite** mit den Hauptwerkzeugen (Schedule Editor, Weld Cross-Section, WDR Converter, Pendant Layout) und darunter, kompakt und gekennzeichnet, dem Werkzeug in Entwicklung (Chainset Editor):

- **Schedule Editor:** Liburdi-Schedule-XML-Dateien bearbeiten, vergleichen und speichern (Beschreibung ab „Aufbau der Oberflaeche“).
- **WDR Converter:** Schweissdaten-Aufzeichnungen (Liburdi Data Logs, CSV) auswerten: je CSV eine Heat-Input-Auswertung als Excel-Datei plus eine Sammeltabelle aller Raupen (siehe „WDR Converter: Heat-Input-Auswertung“), oder wie bisher nur die Rohdaten als .xlsx. Chrome/Edge fragen beim Start nach einem Zielordner und schreiben die Dateien direkt dorthin; andere Browser laden ein ZIP herunter. XML-Dateien werden unveraendert kopiert.

- **Pendant Layout:** Tastenbelegung des Handbediengeraets (Pendant) bearbeiten und als `key_layout_<Suffix>.xml` oder PDF-Vorschau ausgeben (siehe „Pendant Layout“ unten).
- **Chainset Editor:** die im Schedule Editor geladenen Schedules zu einem Chainset aneinanderreihen; Vor- und Rueckfahrt farblich unterschieden (siehe „Chainset Editor“ unten).
- **Weld Cross-Section:** Fuge und Lagenaufbau (Wurzel, Hot Passes, Fuellung, Ausgleichslage, Decklage) aus den geladenen Schedules zeichnen (siehe „Weld Cross-Section“ unten).

Nach der Auswahl wird die Anwendung geoeffnet. Oben erscheint eine schmale Leiste:

- `⌂ Start` fuehrt zur Startseite zurueck.
- `Schedule Editor` / `Chainset Editor` / `Weld Cross-Section` / `WDR Converter` / `Pendant Layout` (in dieser Reihenfolge) wechseln direkt zwischen den Anwendungen.

Einmal geoeffnete Anwendungen laufen weiter: Geladene XML-Dateien, Undo-Verlauf und Auswahl bleiben beim Wechsel erhalten, auf der Startseite sind sie mit `Open` markiert. Erst beim Schliessen oder Neuladen des Browser-Tabs gehen sie verloren (der Editor warnt bei ungespeicherten Aenderungen). Die Adresse merkt sich die gewaehlte Anwendung (`…v3_6.html#editor` bzw. `#wdr`); solche Links und die Zurueck-Taste des Browsers funktionieren.

Beide Anwendungen sind eigenstaendig und brauchen **kein Internet**: Der Schedule Editor enthaelt CSS, JavaScript und JSZip, der WDR Converter enthaelt SheetJS 0.18.5 und JSZip 3.10.1.

Empfohlen wird der Start ueber einen lokalen Webserver, damit `segments_sorting.json` geladen wird und der XML Viewer auf die Schemas der Schedule Database zugreifen kann:

```bash
cd /workspaces/work
python3 -m http.server 8000
```

Danach `http://localhost:8000/Schedule_editor/Lib_Schedule_Editor_v3_6.html` oeffnen.

### Sprache

Oben rechts auf der Startseite schaltet **English | Deutsch** die ganze Suite um: Startseite, Schedule Editor, WDR Converter und Pendant Layout, einschliesslich Meldungen, Tooltips, Hilfe, Programmuebersicht und XML Viewer. Bereits geoeffnete Anwendungen wechseln sofort, ohne Neuladen; geladene Dateien bleiben erhalten. Die Wahl wird im Browser gespeichert (`scheduleSuiteLanguage`) und gilt beim naechsten Start wieder.

Nicht uebersetzt werden: Parameternamen (XML-Schluessel wie `pri_amp`), Produktnamen, „Overrides“, „WPS“, „Head“ und „Schedule“, die Inhalte der Dateien sowie die erzeugten Excel- und XML-Dateien. Diese Anleitung nennt die Bedienelemente mit ihren englischen Namen; im deutschen Modus heissen sie z. B. „Wärmeeinbringung & WPS“ (Heat Input & WPS), „Zielbereich“ (Target range), „Sicherheitsabstand“ (Safety margin), „Overrides anpassen“ / „Werte anpassen“ (Fit Overrides / Fit Values), „Batch-Speichern“ (Batch Save), „Einstellungen“ (Settings).

**Aufbau der Datei:** Startseite und Umschaltung stehen am Anfang und Ende der Datei. Die beiden Anwendungen liegen unveraendert in `<template id="app-editor">` bzw. `<template id="app-wdr">` und werden beim Oeffnen jeweils als eigenes Dokument (iframe) gestartet, damit sich CSS und JavaScript nicht gegenseitig stoeren. Aenderungen am Editor oder Converter werden direkt im jeweiligen Template vorgenommen. Einstellungen im `localStorage` (ausgeblendete/gesperrte Parameter, Reihenfolge usw.) sind dieselben wie bei der Einzeldatei, solange sie ueber dieselbe Adresse geoeffnet wird.

## WPS-Import und -Pruefung (Tools › Heat Input & WPS)

Heat Input und WPS stehen auf **einer Seite**, von oben nach unten im Ablauf: Schritt-Leiste, **WPS document** (laden), **Ranges** (Bereiche je Lage mit Zuordnung der Schedules), **Heat input** (Dateiauswahl, Zielbereiche, Diagramm, Tabelle) und zuletzt die **WPS-Pruefung** mit Fit Overrides / Fit Values.

**Zuklappen:** Sobald eine WPS uebernommen ist (`Apply`), sind „WPS document“ und „WPS ranges in use“ zugeklappt; rechts im Titel steht eine Kurzinfo (z. B. „WPS HIC-O01-1P · 4 passes“). Ein Klick auf den Titel oder auf einen Schritt der Leiste klappt sie wieder auf. Waehrend ein Entwurf offen ist, bleiben sie offen. Beim Bearbeiten bleibt die Seite an ihrer Scroll-Position.

**WPS entfernen:** Ist eine WPS uebernommen, steht in „WPS document“ rechts der Knopf `Remove WPS`. Nach einer Rueckfrage werden die gespeicherte WPS (Bereiche, Zuordnung der Schedules, Pruefmodus) und die Zielbereiche aus der WPS geloescht; WPS-Pruefung und die WPS-Bloecke der Programmuebersicht entfallen. Eigene Zielbereiche (Own target ranges) und die Schedules selbst bleiben unveraendert. Danach kann eine andere WPS geladen werden.

**Schritt-Leiste:** Oben zeigt eine Leiste die fuenf Schritte `Load WPS` → `Check ranges` → `Assign schedules` → `Apply` → `Check and fit`. Gruen = erledigt, orange = offen, gelb = Hinweis (z. B. „2 not assigned“, „3 outside“). Ein Klick auf einen Schritt springt zum passenden Bereich. Eine leere Lage ohne zugeordnete Schedules (z. B. die Hand-Wurzel) zaehlt nicht als offener Punkt.

Liest die Parametertabelle einer **WPS als digitale PDF** ein (Text markierbar; eingescannte Dokumente enthalten keinen Text, dann die Werte von Hand eintragen). Alles laeuft offline im Browser (pdf.js eingebettet).

1. **Load WPS (PDF)…** (oder PDF auf das Feld ziehen):
   - Die Tabelle mit Lage/Raupe, Strom, Spannung, Schweissgeschwindigkeit, Drahtvorschub und Waermeeinbringung wird erkannt (deutsche und englische Bezeichnungen).
   - Bereiche wie `120 – 150`, `0,5 – 0,9`, `max. 1,2` oder `9 ± 2` werden gelesen.
   - Die Einheiten werden umgerechnet (Strom A, Spannung V, Vorschub mm/min, Draht cm/min, Heat Input kJ/mm).
   - Zwei Tabellenformen werden erkannt: eine Zeile je Lage, oder Formulare mit den **Lagen als Spalten** und je einer `min.`/`max.`-Zeile pro Parameter (Bilfinger-Vordruck, z. B. Seite 24 im WDP-3).
   - Bei Formularen werden nur **mechanisierte Prozesse (m-141)** uebernommen; Spalten mit Handschweissen (141, z. B. Wurzel-/Stuetzlage) werden mit Hinweis uebersprungen.
   - Lauf-Tabellen wie „Mechanised Orbital Parameters“ (RCC-M-WPS, z. B. BPT-0000131115): eine Zeile je Lauf („Run 3+“, „Run 4+“), auch wenn ein Lauf ueber mehrere Textzeilen geht oder die Zahlen in der PDF Zeichen fuer Zeichen stehen. Tabellen mit Handschweissen (141, z. B. „Manual Parameters“) werden uebersprungen.
   - **Getrennte Bereiche fuer Puls (P) und Grund (B)** (z. B. Strom B 140–250 / P 180–290 A, Drahtvorschub B=110–250 / P=150–270 cm/min) werden uebernommen: geprueft wird `pri_…` gegen P und `bkg_…` gegen B; in der Tabelle sind beide Bereiche einzeln editierbar, Fit Overrides/Fit Values richten sich ebenfalls danach.
   - Enthaelt die PDF mehrere WPS (z. B. HIC-O01-1P auf Seite 24 und HIC-O01-2P auf Seite 27), kann die WPS ausgewaehlt werden; die WPS-Nummer wird aus dem Kopf gelesen.
   - **WPS details (141-m):** Aus dem Kopf der WPS werden zusaetzlich Revision, Grundwerkstoff, Rohr-Ø, Wand-/Nahtdicke, Schweisszusatz, Zusatz-Ø, Schutzgas, Wurzelschutz (Spuelgas), Vorwaerm- und Zwischenlagentemperatur und Schweissposition gelesen.
     - Bei Formularen zaehlen nur die m-141-Spalten. Steht beim Spuelgas nur „./.“, wird „none“ eingetragen.
     - Bei RCC-M-WPS gilt fuer den Zusatz die Angabe „(Fill/Cap)“; der Draht-Ø kommt aus der 141-m-Zeile. Fussnoten wie „(*6)“ werden eingesetzt, wenn sie das Orbitalschweissen betreffen (z. B. Schutzgas).
     - Die Felder stehen ueber den Karten und lassen sich aendern; nicht gefundene Felder bleiben leer. Gespeichert wird mit `Apply`.
     - In der Programmuebersicht stehen sie im Block „WPS – key data (141-m)“ vor der WPS-Pruefung.
   - **Welding notes from the WPS:** Der Abschnitt „General Mechanised Welding Notes“ wird gelesen, ein Hinweis je Nummer; Hinweise ueber zwei Zeilen werden zusammengefasst. Bei Formularen gelten die Zeilen unter „Bemerkungen / Remarks“; Zeilen nur fuer das Handschweissen („141: …“) entfallen.
     - Die Hinweise stehen unter den WPS details. Das Haekchen bestimmt, ob ein Hinweis in die Programmuebersicht kommt; der Text laesst sich aendern. Gespeichert wird mit `Apply`.
     - In der Programmuebersicht stehen sie unter „Notes“ nach Head und Track diameter und vor den eigenen Notes. Der Dialog „Program overview“ zeigt an, wie viele Hinweise aus der WPS dazukommen.
2. **Pruefen und korrigieren:**
   - Die erkannten Werte stehen unter „Ranges per pass“ als **Karten**, eine Karte je Lage: oben Name, Lagentyp, ✕ (Lage entfernen) und die zugeordneten Schedules, darunter je Parameter eine Zeile mit Min, Max und Einheit (bei getrennten Bereichen je eine Zeile fuer P/B bzw. In/Out). Mit **Split** neben einer Zeile (Strom, Spannung, Vorschub, Draht: P/B; Dwell: In/Out) lassen sich Puls- und Grundwert auch von Hand getrennt eintragen: Beide Zeilen starten mit dem bisherigen Bereich. **Join** fasst sie wieder zu einem Bereich zusammen, der beide umfasst. Die Pruefung und Fit Overrides / Fit Values messen Puls- und Grundwerte dann jeweils an ihrem eigenen Bereich. Die Karten passen sich der Fensterbreite an, nichts muss quer gescrollt werden. Der gelesene Text ist zum Vergleich aufklappbar.
   - Die Leiste mit `+ Add row`, `Apply` und `Discard` bleibt beim Scrollen unten sichtbar. Solange Aenderungen nicht uebernommen sind, steht dort „Changes not applied yet“.
   - **Zuordnung der Schedules** (Liste ueber der Tabelle): Jeder geladene Schedule hat eine Zeile mit einer Auswahlliste der WPS-Lagen. Ein Schedule gehoert zu genau einer Lage; „— none —“ hebt die Zuordnung auf. Nicht zugeordnete Schedules sind gelb markiert, die Ueberschrift zaehlt sie. Rueckfahr-Programme brauchen keine Lage. Zugeordnete, aber nicht geladene Nummern bleiben grau gestrichelt stehen.
   - Die Vorbelegung ordnet jeden Schedule genau einer WPS-Zeile zu:
     - Es entscheidet der Lagentyp aus dem Dateinamen (Root, Hot pass, Fill, Comp ohne eigene Zeile = Fill, Cap). Eine WPS-Zeile kann mehrere Lagen haben, z. B. „Wurzel-/Stuetzlage“ fuer Root und Hot pass.
     - Passen mehrere Zeilen, oder steht im Namen keine Lage, entscheiden die Werte: Der Schedule kommt in die Zeile, in deren Bereiche Strom, Spannung, Draht und Heat Input am besten passen. Passt gar nichts, bleibt er frei.
     - Hinter der Auswahl steht der Grund, z. B. „by name“ oder „by name + values (8/8 ok)“.
   - `Assign automatically` ordnet alle Schedules neu zu und entfernt dabei Schedules, die nicht geladen sind.
   - Neu geladene Schedules: Ist eine WPS gespeichert, werden Schedules ohne Zeile beim Oeffnen der Seite automatisch zugeordnet. Das ist ein Entwurf; der Hinweis „… assigned automatically – check and Apply“ erscheint und gespeichert wird erst mit `Apply`. Eine von Hand gewaehlte Zuordnung (auch „— none —“) bleibt.
   - Alte Schedules, die zugeordnet, aber nicht geladen sind, stehen gesammelt in einer Zeile. `Remove` entfernt sie aus der Zuordnung. Sie stoeren die automatische Zuordnung nicht mehr.
   - Die Spalte „Schedules“ der Tabelle zeigt die Zuordnung nur an. Gespeichert wird mit `Apply`.
   - **Bitte immer mit dem Dokument vergleichen.**
3. **Apply:**
   - Speichert die Bereiche im Browser.
   - Uebernimmt den Heat-Input-Bereich jeder Lage als **Target Range** (Bereich „Heat input“). Ein erneuter Import ersetzt nur diese WPS-Bereiche; eigene Bereiche bleiben.
**Safety Margin (gelbe Linien):** Weil die gemessenen Heat-Input-Werte vom berechneten abweichen, kann im Bereich „Heat input“ eine Safety Margin eingestellt werden – wahlweise in **%** (bezogen auf die jeweilige Grenze, z. B. 10 %: min 0,46 → 0,51, max 1,52 → 1,37) oder **absolut in kJ/mm**. Waehlbar ist, wo sie wirkt: an **beiden Grenzen** (Standard), **nur unten** (min) oder **nur oben** (max). Sie verengt jeden Zielbereich an diesen Grenzen; die engeren Grenzen erscheinen als gelbe gestrichelte Linien neben den roten und **duerfen nicht ueberschritten werden**: Heat-Input-Status, Batch-Save-Warnung, WPS-Pruefung, Fit Overrides (Overrides werden entsprechend kleiner) und Fit Values rechnen damit. Leer oder 0 schaltet die Margin aus.

4. **Pruefung** der geladenen Schedules je Segment:
   - Strom (pri/bkg_amp), Spannung (pri/bkg_ahc), Vorschub und Draht (umgerechnet aus in/min), **Dwell** (`indwell`/`outdwell`, Spalten In/Out), **Excursion** (`excursion`) sowie Heat Input.
   - Dwell- und Excursion-Bereiche werden gelesen aus „Haltez. in / geschw. Rate / Haltez. Außen“ (dwell in / weave rate / dwell out) bzw. aus den Spalten „Dwell (s)“ und „Oscillation (s)“.
   - **Rot:** Wert ausserhalb der WPS.
   - **Gelb:** Wert innerhalb, aber der Override-Bereich (pri/bkg_amp_max, avc_override_max, travel_max, wire_max, dwell_max, excursion_max bzw. Heat-Input min/max) reicht hinaus.
   - Waehlbar: Puls- und Grundwert einzeln (Standard) oder zeitgewichteter Mittelwert (Dwell gegen 2 × Excursion).
   - Tabelle: je WPS-Lage eine Zeile mit den Bereichen („WPS range“), darunter je Schedule eine Zeile. Puls (P) und Grund (B) stehen in eigenen Spalten, rechts die Spalte **Status** (OK / Override / Outside).
   - Ein Klick oeffnet das Segment; beim Ueberfahren eines Werts stehen die Details im Tooltip.
5. **An die WPS anpassen** (fuer die markierten Dateien mit WPS-Zeile; Rueckgaengig mit Strg+Z, jede Aenderung steht im Change Log und darunter in einer Liste):
   - **Fit Overrides** (Ziel: dem Schweisser einen moeglichst grossen Bereich lassen, ohne dass er die WPS verletzen kann):
     - Die Overrides fuer Strom und Spannung (`pri_amp_max`, `bkg_amp_max`, `avc_override_max`) werden auf den **groesstmoeglichen Bereich bis zum Hoechstwert** gesetzt, also auch vergroessert. Den Hoechstwert stellt das Feld „Max. override“ links neben `Fit Overrides` ein (Standard 10 %, 0–100 %, Komma erlaubt). Er gilt fuer alle Dateien, bleibt im Browser gespeichert und ist im JSON-Backup enthalten.
     - `dwell_max` und `excursion_max` werden **immer auf 0 %** gesetzt (Pendelzeiten ohne Spielraum fuer den Schweisser).
     - Jeder Wert ± Override muss in der WPS liegen. Nahe der Grenze wird der Override kleiner (z. B. 10,9 V bei max. 11,77 V → 7,9 %). Abgerundet wird auf 0,1 %.
     - Der Heat Input muss auch im ungunstigsten Fall (alle Overrides gleichzeitig) in der WPS bleiben. Sonst werden diese Overrides gemeinsam so wenig wie noetig reduziert (z. B. Decklage mit 0,47–0,70 kJ/mm → alle 3,9 %).
     - `wire_max` nach derselben Logik: groesstmoeglich bis zum Hoechstwert, sodass Draht ± Override in der WPS bleibt (kein Einfluss auf den Heat Input). `travel_max` wird – wie `dwell_max` und `excursion_max` – auf 0 % gesetzt, falls es groesser als 0 ist.
     - **Die Werte selbst werden nie geaendert.** Liegt ein Wert schon ausserhalb, wird er als „Not solved“ gemeldet (dann Fit Values).
   - **Fit Values:**
     - Da hier die Programmwerte selbst geaendert werden, erscheint vorher eine **Sicherheitsabfrage** mit den betroffenen Programmen („Cancel“ ist vorausgewaehlt).
     - Strom, Spannung, Draht, Dwell und Excursion ausserhalb der WPS werden auf die naechste WPS-Grenze gesetzt (nach innen gerundet, mit den Nachkommastellen der Datei).
     - Liegt der Heat Input danach noch ausserhalb, wird der Strom (Puls- und Grundstrom mit demselben Faktor) angepasst, soweit der WPS-Strombereich es erlaubt.
     - Ein Wert auf der Grenze laesst den Override gelb; dann zusaetzlich **Fit Overrides**.
   - Werte genau auf der WPS-Grenze gelten als innerhalb und werden nicht veraendert.
   - **Die Schweissgeschwindigkeit (`pri_travel`, `bkg_travel`) wird nie veraendert.** Liegt sie ausserhalb der WPS, wird das nur gemeldet. Nur der Override `travel_max` wird von Fit Overrides auf 0 % gesetzt.
6. **Batch Save** warnt, wenn Werte ausserhalb der WPS liegen.

## WDR Converter: Heat-Input-Auswertung

Ersetzt die Excel-Vorlage `template_metric_Short.xlsx` (gleiche Kennwerte, aber ohne deren Fehler; Befunde in `docs/PLAN_Excel_Vorlage.md`). Ausgabeformat „Heat input evaluation“ (Standard):

- **Je CSV `<Name>_heat-input.xlsx`:**
  - `Data`: Spalten A–P wie in der Vorlage, **immer metrisch** (cm/min, mm/min, kJ/mm; imperiale Logs werden umgerechnet) und mit zwei Nachkommastellen angezeigt (gerechnet wird mit voller Genauigkeit). A–G sind die Logwerte, H ist Methode C (Maschine), I der Vorschub in mm/min, J/K die Zeit in s/min (K = J/60, die Vorlage rechnete die Zeit doppelt), L Methode A je Messpunkt (U·I/v·0,06·k), M/N nach Grund-/Pulsstrom getrennt, O/P gleitende Mittel „per period“ bzw. „per 10 periods“.
  - Zeile 4 enthaelt die Kennwerte Q–AB (Min/Max/Mittel) als **Formeln ueber den tatsaechlichen Bereich**. Dazu kommen AC (Verhaeltnis A/C), AD (Energie/Weg k·ΣU·I·Δt / Σv·Δt), AE (Segment-Mittel der Maschine) und AF (Heat Input laut Log). Die Ueberschriften sind korrigiert.
  - `Charts`: 5 Diagramme mit der Zeit in Minuten auf der x-Achse. Sie verweisen auf das ausgeduennte Blatt `Chart data` (Minimum und Maximum je Abschnitt). Bei bekanntem Zielbereich sind Grenzlinien eingezeichnet.
  - `Factors and limits`: verwendete Einstellungen, Log-Kopf, Zielbereich mit Ergebnis, Maschinengrenzen (LIMITS).
  - `Machine averages`: Segment-Mittelwerte und Sollwerte aus dem Log, metrisch umgerechnet.
  - Optional `Raw data` mit allen Logspalten (etwa doppelte Dateigroesse).
- **`Heat_input_summary_<Datum>.xlsx`:** je Raupe eine Zeile, Spalten wie die WPQ-Sammeltabelle.
  - Die Lage (Root/Hot pass/Fill/Cap) kommt aus dem Schedule-Namen, die Raupe aus dem Dateinamen.
  - **Dateiname**, z. B. `DL_2026-11-25_16-34-52_Test 2-L3-B4.3_764.000_694.000_0.csv`:
    - Name, Lage und Raupe werden mit Bindestrich getrennt: `Test 2-L3-B4.3`. `L3-B4.3` = Lage 3, Raupe 4, Teil 3. Wird eine Raupe unterbrochen, zaehlt der Teil weiter (`B4.1`, `B4.2`, …). Ebenfalls erkannt: `L3 B4`, `L21_B42` und `Layer 7 Bead 12`. Ohne erkannte Raupe steht „–“. Die Kennbuchstaben und die Woerter der Lagen lassen sich im Schedule Editor unter `Tools > Settings` › „Naming schema“ aendern.
    - Die **vorletzte Zahl** (`694.000`) ist der gewaehlte **Layer diameter** in mm; er steht in der Spalte „Layer diameter“ (Spalte C), sonst „–“.
    - Sortiert wird nach Lage, Raupe und Teil (`B4.2` vor `B4.10`).
    - Die erste der drei Zahlen am Ende (`764.000`) ist der Rohrdurchmesser in mm.
  - Der Knopf **„?“** rechts im Kopf von Panel 1 öffnet ein kleines Fenster, das das Schema beschreibt.
  - Dazu kommen Zielbereich und Status sowie je Lage MIN/MAX/AVERAGE als Formeln.
  - **Schweisszeit** (Dauer des Logs, h:mm:ss) und **Drahtverbrauch** (Laenge in m und Masse in kg, Drahtvorschub ueber die ganze Schweissung aufsummiert) je Raupe, mit Summenzeile und Summen je Lage. Drahtdurchmesser (Standard 0,8 mm) und Dichte (Standard Stahl 7,85 g/cm³) sind im Panel einstellbar.
  - **Schutzgas** je Raupe in Litern = Durchfluss (l/min) × Schweisszeit (Dauer des Logs, ohne Vor- und Nachstroemen), mit Summenzeile und Summen je Lage. Durchfluss (Standard 12 l/min) und Gasart (Ar 4.6 oder Ar/He 50/50) stehen im Panel unter „Shielding gas“; die Gasart steht in der Spaltenueberschrift und im Blatt „Factors and limits“ jeder Auswertung.
- **Einstellungen** (Panel 2, im Browser gespeichert):
  - **Process factor k:** Standard 0,6 wie Maschine und Editor; 1 = Lichtbogenenergie.
  - **Auswertebereich:** immer der Dauerbetrieb laut Sollwerten des Logs (ohne Up- und Downslope); ohne Sollwerte das ganze Log. Die festen Zeilen 1000–121000 der Vorlage gibt es nicht mehr.
  - **Fenster der gleitenden Mittel:** immer die Pendelperiode aus dem Log (In-Dwell + Out-Dwell + 2 × Excursion) bzw. das Zehnfache; enthaelt das Log keine Pendelzeiten (Version 2), gilt der eingestellte Wert (Standard 1,0 s). Die festen 104/996 Zeilen der Vorlage gibt es nicht mehr.
  - **Pruefung:** gegen die Heat-Input-Zielbereiche des Schedule Editors, zugeordnet ueber die 4-stellige Schedule-Nummer. Geprueft wird per period MIN/MAX; Abweichungen erscheinen rot und in der Abschlussmeldung.
- Log-Versionen 2 (metrisch) und 3 (imperial: IPM, J/in) werden erkannt und umgerechnet, ebenso `;` als Trennzeichen mit Dezimalkomma. CSVs, die keine Liburdi-Logs sind, werden als Rohdaten geschrieben.

## Pendant Layout

Bearbeitet die Tastenbelegung des Pendants (Datei `key_layout_*.xml`). Urspruengliche Quelle: `_archiv/Pendant_layout_original/Pendant_Layout_Generator_Simplified_v2_offline.html`; in der Suite im Farbschema des Editors.

- **Dateiformat:**
  - Root `<termkeys>` (neu) oder `<infinitykeys>` (alt, wird beim Laden akzeptiert).
  - Darunter `metadata` (u. a. Autor, Datum) und neun Modi `<mode index name>`: NUMPAD, JOG, AUXJOG, MENU, INPUT, VIEW, EDIT, WELD, WELD2.
  - Jeder Modus hat 7 Zeilen × 4 Tasten (`<row index>` / `<key index>`); der Tasteninhalt ist der Funktionsname (z. B. `trav_fwd`), leer bedeutet unbelegt.
  - Beispiel: `data/samples/key_layout.xml`.
- **Bearbeiten:**
  - Datei laden (`Choose File`) oder mit den Werkseinstellungen beginnen; Autor und Dateinamen-Suffix eintragen.
  - Die Modi **JOG, WELD, WELD2** in Tabs bearbeiten: je Taste eine Auswahlliste, `--- CUSTOM ---` fuer freie Namen.
  - `Copy page` / `Paste page` kopiert eine Seite, `Fill page with blank_black` leert sie.
- **Ausgabe:**
  - `Generate XML` laedt `key_layout_<Suffix>.xml` herunter, immer mit Root `<termkeys>` und allen neun Modi. Die nicht bearbeitbaren Modi stammen aus der geladenen Datei oder den Werkseinstellungen.
  - `Preview PDF` oeffnet eine helle Druckansicht (A4) zum Drucken bzw. Speichern als PDF.
- **Hinweis:** Beim Laden wird das Suffix aus dem Dateinamen nach `key_layout_` uebernommen. Heisst die Datei nur `key_layout.xml`, lautet der Vorschlag `key_layout_modified`; das Suffix laesst sich vor dem Erzeugen frei aendern.

## Chainset Editor

**Hinweis:** Der Chainset Editor ist noch in der Entwicklungsphase. Beim Oeffnen erscheint ein entsprechender Hinweis; die Ergebnisse vor dem Einsatz an der Maschine pruefen.

Reiht die im Schedule Editor geladenen Schedules zu einem **Chainset** aneinander (Datei `Chainsets/NNNN-Name.xml` der Maschine, Schema `CHAINSET.XDR` 1.5.0.0).

- **Schedules:** Die linke Liste zeigt die im Schedule Editor geladenen Schedules mit Fahrtrichtung und geschaetzter Schweisszeit. `+` haengt eines an, `All →` alle. Ist der Editor noch nicht geoeffnet oder leer, fuehrt ein Button dorthin.
- **Chainset:** rechts die Reihenfolge (Nummer = Index ab 0, wie `loopto`).
  - Reihenfolge per Ziehen am Griff `⠿` oder mit ↑/↓, Entfernen mit ×.
  - Die Checkbox schaltet `isEnabled`.
  - Ein Schedule darf mehrmals vorkommen.
- **Fahrtrichtung (nur Anzeige):** Die Richtung kommt aus `reverse_travel` der Segmente (1 = Rueckfahrt). Der Chainset Editor aendert die Schedules nie.
  - Rueckfahr-Schedules (alle Segmente `reverse_travel` = 1) erscheinen **blau mit ◀**, normale orange mit ▶.
  - Schedules mit Segmenten in beiden Richtungen sind „gemischt“ (▶◀) und zeigen je Segment einen farbigen Streifen.
  - Programme ohne Strom (`pri_amp`/`bkg_amp` 0, z. B. das Ruecklaufprogramm) sind mit „no arc“ gekennzeichnet.
- **Ablauf-Grafik:**
  - Die Schedules erscheinen als Kacheln in Reihenfolge, die Breite entspricht der Schweisszeit.
  - Darstellung: deaktiviert grau gestrichelt, nicht geladen grau mit „?“.
  - Pfeile verbinden die Kacheln, ohne Autorun gestrichelt (manueller Start).
  - Bei `loopcount` > 0 fuehrt ein gelber Bogen zurueck zum Schedule `loopto` („× n“).
  - Oben steht die gesamte Schweisszeit inklusive Schleifen.
  - Bei vielen Schedules (z. B. ein Chainset aus dem Nahtquerschnitt mit ~80 Eintraegen) behalten die Kacheln ihre Groesse; die Grafik laesst sich mit der Scrollleiste darunter seitlich verschieben.
- **Einstellungen:**
  - Autorun, Loop to, Loop count, Autor und Notiz.
  - Format des Schedule-Pfads: `Ordner\Datei.xml` mit frei eingebbarem Ordner oder nur `Datei.xml`.
- **Speichern/Laden:**
  - `Save chainset…` laedt `Name.xml` herunter, im Format der Maschine (Tabs, Datum `JJJJ/MM/TT hh:mm:ss`).
  - Vorher warnt der Editor bei:
    - leerem Chainset;
    - Loop to ausserhalb;
    - nicht geladenen Schedules;
    - Schedules, die im Editor noch nicht heruntergeladen sind;
    - unterschiedlichem Laufring-Durchmesser.
  - `Open chainset…` liest ein vorhandenes Chainset. Die Eintraege werden den geladenen Schedules ueber den Dateinamen zugeordnet; nicht geladene bleiben mit ihrem Pfad unveraendert erhalten.
- **Offen:** Das Pfadformat echter Maschinen-Chainsets ist noch nicht bestaetigt (das Beispiel aus dem Backup ist leer).

## Weld Cross-Section

Zeigt die Fuge und den Lagenaufbau im Querschnitt. Die Lagengroessen kommen aus den im Schedule Editor geladenen Schedules; an den Schedules wird nichts geaendert.

- **Fuge:**
  - Eingebaut sind fuenf Fugen aus `data/weld_crosssection/`: „N1° (Hand)“ (Spalt 5 mm, 30° je Seite bis 10 mm, dann ca. 1° je Seite; 41 mm), „J10° (Hand)“ (41 mm), „J6° (Hand)“ (25 mm), „J6° Orbital WHP“ (41 mm) und „Original Orbital“ (14 mm). Beim Wechsel der Fuge wird ihre Wanddicke uebernommen.
  - **Orbital-Fugen mit Steg:** Die Fugen ohne „(Hand)“ haben keinen Spalt, sondern einen Steg von 1,5 mm (die Bleche stossen unten aneinander, darueber der U-Boden). Beim Schweissen wird die Wurzel durch den Steg gedrueckt: Mit Orbital-Wurzel (oder Handwurzel) ist der Steg in der Mitte als aufgeschmolzen gezeichnet, darunter die Wurzelueberhoehung. Die von der Wurzel ueberdeckte Fugenlinie (Steg-Stoss, U-Boden, Flanken bis zur Oberkante der Wurzel) ist gestrichelt eingezeichnet. Unter der Grafik steht „Spalt 0 mm · Steg 1,5 mm“. Beim DXF-Import wird ein Steg erkannt, wenn die Fugenflanken oberhalb der Blechunterkante beginnen.
  - **Wurzelspalt je Fuge:** „Root gap (mm)“ gilt fuer die gewaehlte Fuge und wird je Fuge gespeichert. Leer = Spalt aus der Zeichnung (steht grau im Feld; bei den Orbital-Fugen 0). Beide Flanken werden dazu um die halbe Differenz nach aussen bzw. innen verschoben; die ganze Fuge wird also breiter bzw. schmaler.
  - **Ohne Schedules** (im Schedule Editor nichts geladen) wird nur die Fuge gezeichnet, ohne Lagen und ohne Hinweise.
  - Weitere Fugen ueber `Import DXF…` (Linien, Polylinien und Radien/Boegen; die Fugenflanken sind die inneren, nicht waagerechten Kanten) oder als „Parametric“ (Spalt, unterer Winkel und Hoehe, oberer Winkel). Importierte Fugen bleiben im Browser gespeichert, `Delete bevel` entfernt sie.
  - Die **Wanddicke** ist frei einstellbar; die obere Flanke wird dazu verlaengert bzw. gekuerzt.
  - **Schrumpfung:** Die Fuge wird beim Schweissen oben schmaler (gemessen 17,5 → 12 mm). „Top width after welding“ gibt die Breite oben nach dem Schweissen an (je Fuge gespeichert, fuer die Original-Fuge 12 mm; leer = keine Schrumpfung).
    - Die Verengung waechst linear mit der Hoehe: 0 an der Wurzel, voll bei der Wanddicke.
    - Die Lagen werden in der geschrumpften Fuge berechnet, die Fuellflaeche wird dadurch kleiner.
    - Die urspruengliche Fuge ist gelb gestrichelt eingezeichnet, die Tabelle nennt die Verkleinerung des Querschnitts.
- **Lagen und Farben:**

  | Lage | Farbe | Groesse |
  |---|---|---|
  | Wurzel (Hand) | grau-violett | feste Hoehe, Wurzelueberhoehung einstellbar |
  | Hot Pass 1 | tuerkis | Flaeche aus dem Schedule |
  | Hot Pass 2 | blau | Flaeche aus dem Schedule |
  | Fuellung | orange, im Wechsel zwei Toene | Flaeche aus dem Schedule |
  | Ausgleichslage | gelb | teilt den Rest bis zur Wanddicke |
  | Decklage | rotbraun | Raupen ueber der Fuge |

- **Flaeche je Lage:** Drahtvorschub / Schweissgeschwindigkeit × Drahtquerschnitt (π·d²/4; Drahtdurchmesser einstellbar, Standard 0,8 mm).
  - Vorschub und Geschwindigkeit sind zeitgewichtet ueber Puls/Grund.
  - Die Nahtlaenge kuerzt sich heraus.
  - Daraus folgen Hoehe und **Anzahl der Fuelllagen**. Mehrere Fuell-Schedules (z. B. Fill-OUT/IN/MID) werden der Reihe nach verwendet, die Reihenfolge laesst sich mit ↑/↓ aendern.
- **Raupen je Lage:** einstellbar fuer Hot Pass 1, Hot Pass 2, Fuellung und Ausgleichslage (Standard: Hot Passes 1, Fuellung und Ausgleichslage 2). Bei 3 oder mehr Raupen liegt Raupe 1 an der linken, Raupe 2 an der rechten Flanke; beide laufen zur Mitte hin aus. Die weiteren Raupen liegen als Linsen in der Mitte darueber.
  - Jede Raupe hat die Flaeche ihres Schedules.
  - Bei der Fuellung werden die Fuell-Schedules Raupe fuer Raupe abwechselnd verwendet, z. B. Fill-OUT und Fill-IN in einer Lage.
  - Die Tabelle zeigt Lagen und Raupen getrennt.
  - **Darstellung:** Die Raupen einer Lage sind geschichtet. Jede Raupe beginnt dick an ihrer Flanke und laeuft mit hohler Oberseite ueber einen Teil der Fugenbreite aus („Bead width (% of groove width)“, Standard 75 %). Die naechste Raupe liegt in der Mitte auf der vorigen. Das ist reine Darstellung; die Flaechen bleiben unveraendert.
- **Alle ausblenden:** Der Button „Hide all“ neben „Schedules and pass types“ blendet alle Lagen in der Grafik aus, nur die Fuge bleibt sichtbar. „Show all“ zeigt sie wieder. Tabelle, Legende, SVG-Download und Programmuebersicht bleiben unveraendert; die Einstellung wird nicht gespeichert.
- **Wurzel orbital oder von Hand:** Ist einem Schedule der Lagentyp „Root (orbital)“ zugeordnet (oder heisst es „Root“/„Wurzel“), wird die Wurzel aus diesem Schedule berechnet und ist die erste Raupe im Chainset. Sonst gibt es eine Handwurzel mit fester Hoehe nur, wenn das Haekchen „Hand root“ gesetzt ist (Standard: aus); sie steht nicht im Chainset. Ohne Haekchen beginnt der Aufbau direkt mit Hot Pass 1 am Fugengrund.
- **Ausgleichslage:** fuellt bis zur Wanddicke. Weicht die noetige Flaeche um mehr als 5 % vom Schedule ab, steht ein Hinweis unter der Grafik.
- **Decklage:**
  - Gesamtbreite einstellbar (leer = Fugenbreite oben + 10 mm).
  - Raupenbreite 10 mm und Versatz 5 mm (beides einstellbar).
  - Anzahl = (Breite − Raupenbreite) / Versatz + 1.
  - **Wing Cap:** optionale zweite Decklage ueber der ersten (Haekchen „Wing cap“) mit denselben Einstellungen wie die Decklage: Gesamtbreite (leer = Decklagenbreite + 10 mm), Raupenbreite, Versatz und Richtung. Sie verwendet ein Schedule mit Lagentyp „Wing cap“ (Name mit „Wing“) oder sonst das Decklagen-Schedule, ist magenta dargestellt und steht im Chainset nach der ersten Decklage (in ihrer eigenen Richtung).
  - **Richtung („Cap direction“):** Die Decklage wird von einer Seite aufgebaut, links → rechts (Standard) oder rechts → links. Jede Raupe liegt teilweise auf der vorigen.
- **Zuordnung:** Die Lagentypen werden aus dem Dateinamen erkannt (Hotpass1, Hotpass2, Fill, Comp, Cap) und lassen sich je Schedule aendern („Not used“ blendet eines aus).
- **Chainset erstellen:**
  - `Create chainset` erzeugt aus dem Lagenaufbau ein Chainset: alle Raupen von Hot Pass 1 bis zur Decklage in Schweissreihenfolge (Lage fuer Lage, Raupe fuer Raupe, die Decklage in der eingestellten Richtung). Nach **jeder** Raupe, auch der letzten, steht das Rueckfahr-Programm. Die Handwurzel ist kein Schedule und kommt nicht vor. Ist kein Rueckfahr-Programm geladen (oder steht es nicht auf „Return travel“), erscheint eine Meldung und es wird kein Chainset erstellt. Die Notiz (`note`) des Chainsets bleibt leer.
  - **Umfang** (Auswahl neben dem Button): „Hot pass 1 → cap“ (alles), „Hot pass 1 → fill“ (ohne Ausgleichslage und Decklage, weil die Ausgleichslage meist von Hand geschweisst wird) oder „Cap only“ (nur Decklage). Auch hier steht nach jeder Raupe eine Rueckfahrt.
  - **Schleife** (Haekchen „Loop“, Standard an): Die Maschine kann nur das Ende eines Chainsets wiederholen (nach dem letzten Schedule zurueck zu „Loop to“, „Loop count“-mal). Wiederholt sich am Ende dieselbe Folge, wird sie nur einmal geschrieben, z. B. die Decklage mit 4 Raupen als `Cap, Rueckfahrt` mit Loop to 0 und Loop count 3. Der Chainset Editor zeigt die Schleife als Bogen.
  - **Rueckfahr-Programm:** Schedule mit dem Lagentyp „Return travel“. Er wird automatisch erkannt, wenn alle Segmente `reverse_travel` = 1 haben (z. B. `0009-Ruecklauf_Rev1.xml`) oder der Name „Rueck…“/„Return“ enthaelt; sonst in der Liste auswaehlen. Ohne Rueckfahr-Programm erscheint eine Meldung.
  - Das Chainset oeffnet sich im **Chainset Editor** (vorhandene Eintraege werden nach Rueckfrage ersetzt). Dort Namen eintragen, pruefen und mit `Save chainset…` speichern.
- **Ausgabe:**
  - Tabelle mit Anzahl, Flaeche je Lage, Gesamtflaeche und Hoehe je Lagentyp.
  - Tooltip je Lage.
  - `Download SVG` speichert die Zeichnung.
  - **Schweisszeit der Naht:** Die Tabelle unter der Zeichnung hat die Spalte „Weld time“. Sie zaehlt fuer jede Raupe die Schweisszeit ihres Schedules (eine Umdrehung, wie im Editor) und summiert je Lage. Darunter stehen drei Zahlen: die Schweisszeit aller Raupen (Orbital-Wurzel, Hot passes, Fuellung, Ausgleich, Decklage und Wing cap; die Handwurzel zaehlt nicht), die Rueckfahrzeit (eine Rueckfahrt je Raupe mit dem Schedule „Return travel“) und die Gesamtzeit. Schedules mit `mode = 2` (manual stop) werden mit einer Umdrehung gezaehlt und darunter genannt. Ohne Rueckfahrprogramm steht „no return travel program“.
  - **In der Programmuebersicht anzeigen:** Ist das Haekchen „Show in program overview“ gesetzt, enthaelt die Programmuebersicht des Schedule Editors nach „Heat input“ den Abschnitt „Weld cross-section“ mit Zeichnung (helle Druckfarben) und Tabelle. Der Nahtquerschnitt muss dafuer nicht geoeffnet sein. Die Tabelle dort zeigt je Lage auch die Schweisszeit und darunter die Zeiten der ganzen Naht.

## Aufbau der Oberflaeche

- **Kopfzeile links:** `Open XML…`, Zurueck (↩), Wiederholen (↪), Hilfe (?)
- **Kopfzeile Mitte:** Suche mit Trefferzahl
- **Kopfzeile rechts:** Anzeige ungespeicherter bzw. noch nicht heruntergeladener Dateien, `Revert`, `Save`, `Batch Save`
- **Sidebar:** Dateiliste mit `Select all` / `Clear` / `Invert`, Bereiche (`Description` … `Segments`) und Tools

## Tastenkuerzel

| Kuerzel | Funktion |
|---|---|
| Strg+S | Aktive Datei speichern |
| Strg+Z | Zurueck |
| Strg+Y / Strg+Umschalt+Z | Wiederholen |
| Strg+F oder `/` | Suche fokussieren |
| Esc | Dialog schliessen bzw. Suche leeren |
| Enter | Im Dialog bestaetigen; in der Sidebar Eintrag oeffnen |

Steht der Cursor in einem Eingabefeld, gilt fuer Strg+Z/Strg+Y das normale Rueckgaengig des Browsers. Alle Sidebar-Eintraege sind per Tab-Taste erreichbar.

## XML-Dateien laden

1. Eine oder mehrere `.xml`-Dateien ueber `Open XML…` laden.
2. Alternativ XML-Dateien in den Bereich `Drop XML files here` ziehen.
3. Eine Datei in der linken Dateiliste anklicken (oder per Tab + Enter waehlen), um sie als aktive Datei auszuwaehlen. Der Status zeigt `Saved` oder `Unsaved`.
4. Mehrere Dateien koennen ueber die Kontrollkaestchen fuer Batch-Aktionen markiert werden.

Geladene Dateien werden nach den ersten vier Zeichen ihres Namens sortiert: Dateien mit vierstelliger Nummer (z. B. `0303-…`) stehen zuerst und aufsteigend, alle anderen danach in Ladereihenfolge. Aktiv wird die erste neu geladene Datei in dieser Reihenfolge. Per Ziehen in der Dateiliste kann weiterhin von Hand umsortiert werden.

### Dateinamen (Index und Lage)

Der Knopf `?` neben der Ueberschrift **Files** in der Sidebar oeffnet ein Fenster mit diesen Regeln und prueft die geladenen Dateien (Spalten Index und Lage; „missing“ = keine vierstellige Nummer, „not recognised“ = keine Lage erkannt).

- **Index (Maschine):** Jeder Name beginnt mit einer **vierstelligen Nummer** `xxyy` (`xx` = Naht, `yy` = Lage), z. B. `0402-Hotpass1.xml`. Ueber diesen Index liest die Maschine den Schedule.
- **Lage (Suite):** Heat Input & WPS, Weld Cross-Section, Chainset und WDR Converter erkennen die Lage an einem Wort im Namen. Welche Woerter gelten, zeigt das Fenster als Tabelle. In der Standard-Einstellung sind es:
  - Rueckfahrt: `rueck*`, `return*` (z. B. `0009-Ruecklauf`)
  - Root: `root*`, `wurzel*`
  - Hot pass 2: `hot pass 2`, `hot 2`, `hp 2` (z. B. `Hotpass2`, `Hot2`, `Hot-2`)
  - Hot pass 1: `hot pass*`, `hot`, `hp` (z. B. `Hotpass1`, `Hot`, `Hot1`)
  - Compensation: `comp*`, `ausgleich*`; Wing cap: `wing*`; Cap: `cap*`, `deck*`
  - Fill: `fill*`, `fuell*`, `f out`, `f in`, `f mid`
- **Regeln fuer die Woerter:** Gross-/Kleinschreibung ist egal, `ü` zaehlt wie `ue`. Das Wort muss im Namen am Wortanfang stehen (`hot` passt nicht auf `Shot`) und dort auch enden (`hot` passt nicht auf `Hotwire`). Ein `*` am Ende erlaubt weitere Buchstaben (`rueck*` passt auf `Ruecklauf`). Ein Leerzeichen im Wort und der Wechsel zwischen Buchstabe und Ziffer erlauben im Namen `-`, `_`, ein Leerzeichen oder nichts (`hot 2` passt auf `Hot2` und `Hot-2`). Die Reihenfolge zaehlt: Die erste passende Zeile gewinnt, deshalb steht Hot pass 2 vor Hot pass 1 und Wing vor Cap.
- **Fehlersymbol in der Dateiliste:** Passt ein Name nicht, steht neben der Datei ein `⚠`. Rot: keine vierstellige Nummer am Anfang, die Maschine kann den Schedule nicht lesen. Gelb: keine Lage erkannt. Der Tooltip nennt den Grund, ein Klick oeffnet das Fenster mit der Pruefung.
- Schedules werden nie geteilt: Eine Teilnummer nach einer Unterbrechung (`.2`) haengt nur die Maschine an ihre Data Logs an (siehe WDR Converter). Ein Revisions-Tag am Ende (`_Rev11`) stoert nicht. Nicht erkannte Lagen lassen sich von Hand setzen.

Die Dateien werden im Browser geladen und dort bearbeitet. Es wird keine Datei automatisch auf einen Server hochgeladen.

Angenommen werden nur gueltige XML-Dateien mit dem Wurzelelement `<sched>` und mindestens einem `<segment>`. Abgewiesene Dateien werden in der Statusleiste mit Grund aufgefuehrt. Nach dem Laden sind alle neuen Dateien markiert. Das Laden ist ein eigener Schritt im Zurueck-Verlauf.

## Bearbeiten

**Textfelder:** Felder, die laut Schema Text sind (z. B. `arc_type` mit `TOUCH`), werden als Text angezeigt und unveraendert gespeichert; Aenderungen gehen wie bei Zahlen auf markierte Dateien.

**Ungueltige Werte:** Steht in der Datei in einem Zahlenfeld kein gueltiger Wert (z. B. `abc`), zeigt der Editor den Originaltext rot an und veraendert ihn nicht, auch nicht beim Anklicken. Erst eine gueltige Eingabe wird geschrieben, bei Kommazahlen mit sechs Nachkommastellen, bei Ganzzahl- und Ja/Nein-Feldern ohne.

Die XML-Daten sind in folgende Bereiche gegliedert:

- `Description`
- `Global`
- `Limits`
- `Overrides`
- `Segments`

Werte koennen direkt in den Eingabefeldern geaendert werden. Dezimalzahlen duerfen mit Punkt oder Komma eingegeben werden (`12,5` = `12.5`); Eingaben wie `12abc` werden nicht uebernommen. Gespeichert wird immer mit der Anzahl Nachkommastellen, die der Wert in der Datei hat. Wird dabei gerundet, erscheint ein Hinweis in der Statusleiste.

**Anzeige mit 2 Nachkommastellen:** Alle Zahlen werden im Editor mit hoechstens zwei Nachkommastellen angezeigt (z. B. `10.00` statt `10.000000`), auch im Vergleich, beim Heat Input und in der WPS-Pruefung. In der Datei bleibt die volle Genauigkeit erhalten: Nur Anklicken und Verlassen eines Feldes aendert nichts, auch nicht in den umgerechneten Einheiten (mm, cm/min). Eine eingetippte Zahl wird mit der Stellenzahl der Datei gespeichert (`3,1234567` → `3.123457`, angezeigt `3.12`).

Ist die aktive Datei markiert, werden Aenderungen in `Description`, `Global`, `Limits` und `Overrides` auch in alle anderen markierten Dateien uebernommen. Diese Aenderungen erscheinen im Change Log und lassen sich gemeinsam rueckgaengig machen. Segmentwerte gelten immer nur fuer die aktive Datei.

Werte, die vom zuletzt gespeicherten (bzw. geladenen) Stand abweichen, bleiben gruen markiert, auch nach einem Bereichswechsel. Beim Ueberfahren mit der Maus zeigt ein Tooltip den gespeicherten Wert (`Last saved: …`).

Beim Ueberfahren einer Parameterzeile erscheinen drei Knoepfe: ★ markiert den Parameter als wichtig (farbig hervorgehoben), 🔒 sperrt ihn gegen Aenderungen, ⊘ blendet ihn aus.

**Reihenfolge:** Die Parameterzeilen werden nicht mehr automatisch sortiert. Am Parameternamen oder am Griff ⠿ links davon laesst sich eine Zeile per Drag & Drop verschieben; mit `Alt+↑` / `Alt+↓` auf dem Griff rueckt sie um eine Position. Die Reihenfolge gilt je Bereich (`Description`, `Global`, `Limits`, `Overrides`; alle Segmente teilen sich eine Reihenfolge) fuer alle Dateien, laesst sich mit Undo zuruecknehmen und wird im `localStorage` gespeichert (Schluessel `scheduleEditorParameterOrder`, auch im Local Storage Backup enthalten). `Reset order` im Panel-Kopf stellt die Standardreihenfolge wieder her: XML-Reihenfolge bzw. bei Segmenten die Vorgabe aus `segments_sorting.json`. Neue Felder, die in der gespeicherten Reihenfolge fehlen, erscheinen am Ende. Gesperrte Parameter (🔒) lassen sich nicht verschieben und bleiben an ihrer Position stehen, wenn andere Zeilen verschoben werden.

**Sperren:** Ein gesperrter Parameter (🔒 bleibt sichtbar, Feld gestrichelt und schreibgeschuetzt) kann nicht versehentlich geaendert werden. Die Sperre gilt je Parametername fuer alle Dateien und bleibt im Browser gespeichert (auch im Settings). Sie schuetzt auch vor indirekten Aenderungen: Uebertragung auf markierte Dateien, Comparison (Bearbeiten und `Apply to all`), Kopf-Presets beim Wechsel des Heads sowie – bei gesperrtem `segment_time` – Nahtlaenge, editierbare Segment-Tabelle und die Neuverteilung beim Hinzufuegen/Duplizieren/Loeschen. Zurueck (Undo) und `Revert` bleiben moeglich. Ein erneuter Klick auf 🔒 entsperrt. Doppelklick bzw. Rechtsklick auf den Namen funktionieren weiterhin. Ausgeblendete Parameter werden unter `Tools > Hidden Parameters` wiederhergestellt.

Die Suche filtert die Tabellen nach Parametername und angezeigtem Wert und zeigt die Trefferzahl. Mit × oder Esc wird sie geleert.

Ueber die Einheiten-Taste neben einem Feld wird die Anzeige umgeschaltet (z. B. `in`/`mm` fuer Durchmesser, `cm/min` fuer Vorschub und Draht, Grad fuer `tungsten_width`). In der Datei bleibt der Wert immer in der XML-Einheit gespeichert.

Die Parameter werden platzsparend in mehreren Spalten angezeigt (je nach Fensterbreite eine bis drei); `note` und `custom_search_tag` nutzen die volle Breite.

Im Bereich `Segments` zeigt die Uebersicht links einen Ring (ein Umlauf = gesamte Schweisslaenge, jedes Segment als anteiliger Bogen; in der Mitte Durchmesser, Umdrehungen und Gesamtwinkel) und rechts eine Tabelle mit Laenge, Winkel, Umdrehungen und Schweisszeit je Segment sowie einer Summenzeile. Ein Klick auf eine Tabellenzeile oder einen Bogen oeffnet das Segment; die Knoepfe ⧉ ↑ ↓ × in der Zeile duplizieren, verschieben bzw. loeschen es. Die geschaetzte Gesamt-Schweisszeit steht in der Kopfzeile der Uebersicht.

Neben dem Ring steht das Feld **Weld seam length (mm)**. Die eingegebene Schweissnahtlaenge wird gleichmaessig auf alle Segmente verteilt und (in Zoll umgerechnet) in `segment_time` eingetragen, z. B. 2400 mm bei 3 Segmenten → je 800 mm. Enter oder Verlassen des Feldes uebernimmt den Wert, Esc verwirft ihn; Dezimal-Komma ist erlaubt. Beim Hinzufuegen, Duplizieren und Loeschen eines Segments bleibt die Nahtlaenge gleich und wird automatisch neu auf alle Segmente verteilt. Alle Aenderungen erscheinen im Change Log und lassen sich rueckgaengig machen.

Die eingegebene Nahtlaenge bleibt fest, auch wenn `segment_time` eines Segments von Hand geaendert wird. In diesem Fall gilt die gleichmaessige Aufteilung nicht mehr:

- Das geaenderte Segment wird als `manual` markiert und bleibt fest.
- Die uebrigen (nicht manuellen) Segmente teilen sich die Restlaenge gleichmaessig, z. B. 2400 mm, Segment 1 auf 1000 mm → Segment 2 und 3 je 700 mm. Wird danach Segment 2 auf 500 mm gesetzt, bleibt Segment 1 bei 1000 mm und Segment 3 erhaelt 900 mm.
- Sind alle anderen Segmente bereits manuell, werden sie wieder freigegeben und gleichen die Aenderung aus.
- Erreichen die festen Segmente die Nahtlaenge oder ueberschreiten sie sie, werden die anderen nicht angepasst; unter dem Feld erscheint eine Warnung.
- `Split evenly` stellt die gleichmaessige Aufteilung wieder her (ebenso eine neue Eingabe im Feld sowie Hinzufuegen, Duplizieren oder Loeschen).
- Manuelle Aenderung und Ausgleich bilden einen gemeinsamen Zurueck-Schritt.

Die Werte in der Segment-Tabelle sind direkt editierbar (Klick in die Zahl, Enter uebernimmt, Esc verwirft). Jede Eingabe wird in `segment_time` umgerechnet und wirkt wie eine manuelle Aenderung (Segment wird `manual`, die anderen gleichen aus):

- **Length (mm):** Laenge des Segments
- **Angle (°):** Laenge = Winkel / 360 × π × `layer_diameter`
- **Turns:** Laenge = Umdrehungen × π × `layer_diameter`
- **Weld time:** Laenge = Zeit × mittlerer Vorschub des Segments; Eingabe als `320`, `5:20`, `1:05:20` oder `5 min 20 s`. Nur bei zwei oder mehr Segmenten mit gueltigen Vorschub-/Dwell-Werten editierbar.
- **Total – Length:** entspricht dem Feld `Weld seam length` und verteilt gleichmaessig auf alle Segmente.

**Total – Angle / Turns:** Gesamtwinkel (°) und Umdrehungen sind ebenfalls editierbar, auch bei mehreren Segmenten. Der Wert wird ueber den Lagendurchmesser (`layer_diameter`) in die Nahtlaenge umgerechnet und gleichmaessig auf alle Segmente verteilt (z. B. 720° bei zwei Segmenten = je 360°). Ohne Lagendurchmesser oder bei gesperrtem `segment_time` sind die Felder nur Anzeige.

Bei nur einem Segment uebernimmt eine geaenderte Laenge direkt die Nahtlaenge.

**Segment-`mode` (manual stop):** `mode = 1` heisst, `segment_time` ist aktiv; alles wird wie oben angezeigt. `mode = 2` heisst manual stop: Das Segment laeuft, bis der Schweisser es stoppt (unendliche Zeit), `segment_time` wird nicht verwendet. Dann gilt:
- In der Segment-Tabelle stehen bei Length, Angle und Turns **∞**, das Abzeichen „manual stop“ steht beim Namen. Die Werte sind dort nicht editierbar.
- Die Weld time zeigt die Zeit fuer **eine Umdrehung** (z. B. „32 min 0 s / turn“), berechnet aus `layer_diameter` und dem mittleren Vorschub. Mit dieser einen Umdrehung zaehlt das Segment auch in „Estimated weld time“ (Zusatz „manual stop: 1 turn“) und im Chainset.
- Im Ring bekommt das Segment einen Bogen wie eine Umdrehung; in der Mitte stehen „∞ turns“ und „Σ ∞“.
- Nahtlaenge, Summenzeile (Length / Angle / Turns), „Split evenly“ und das Nachziehen nach einer Handaenderung rechnen nur mit den mode-1-Segmenten; `segment_time` eines manual-stop-Segments wird nie ueberschrieben. Sind alle Segmente manual stop, stehen Nahtlaenge und Summen auf ∞ und sind gesperrt.
- Das Eingabefeld `segment_time` zeigt ∞ und ist gesperrt; mit `mode = 1` erscheint sofort wieder der Wert.
- In der Programmuebersicht (PDF) steht in der Spalte `segment_time` ∞.

Segmente werden im Editor ab 1 nummeriert (Segment 1, 2, …). Im XML bleibt das Attribut `index` wie von der Maschine erwartet bei 0 beginnend.

Die aktive Datei kann ausserdem umbenannt werden. Der Bereich `Segments` erlaubt das Bearbeiten, Duplizieren, Verschieben und Loeschen von Segmenten. Das geoeffnete Segment ist in der Liste hervorgehoben und bleibt nach Duplizieren, Verschieben, Undo/Redo und Bereichswechsel ausgewaehlt; nach dem Duplizieren ist die Kopie gewaehlt.

**Segment-Anordnung:** Ohne eigene Reihenfolge stehen die wichtigsten Segmentfelder in Gruppen untereinander:

- Spalte 1: `pri_amp`, `bkg_amp`, `pri_ahc`, `bkg_ahc`, `pri_travel`, `bkg_travel`
- Spalte 2: `pri_wire`, `bkg_wire`, `indwell`, `excursion`, `outdwell`, `tungsten_width`
- Spalte 3: `layer_diameter`, `segment_time`, `sync_mode`, `slope`, `osc_width`, `wire_manipulator_in_out_width`

Bei schmalem Fenster rueckt eine Gruppe unter die vorige, bleibt aber zusammen. Alle uebrigen Felder folgen darunter. Die Gruppen stehen in `segments_sorting.json` (`segmentColumns`) und sind eingebaut, falls die Datei nicht geladen werden kann. Wer die Felder per Ziehen selbst anordnet, bekommt diese Reihenfolge; `Reset order` stellt die Gruppenanordnung wieder her.

Aenderungen werden direkt im geladenen XML-DOM gespeichert. Die urspruengliche Datei auf der Festplatte bleibt bis zum Download unveraendert.

**Laufring:** Neben `outer_diameter` (Bereich `Description`) gibt es ein Auswahlfeld mit den Laufringen (Track) G10 bis G38 (330, 381, 514, 565, 615, 666, 717, 768, 819, 920, 971, 1022 mm, wie im `batch_editor`). Die Auswahl schreibt den Durchmesser in Zoll (mm / 25,4, sechs Nachkommastellen) ins XML. Passt der aktuelle Wert zu einem Laufring (±0,5 mm), ist sie vorausgewaehlt, sonst steht dort `Custom`. Die Aenderung laesst sich rueckgaengig machen, wird wie andere Description-Werte auf markierte Dateien uebertragen und ist bei gesperrtem `outer_diameter` (🔒) deaktiviert.

**Kontrolle Laufring-Durchmesser:** Alle geladenen Schedules mit `outer_diameter` muessen denselben Wert haben; Programme ohne Durchmesser (0, z. B. ein Ruecklaufprogramm) werden nicht verglichen. Weicht eine Datei ab, erscheint oben eine gelbe Warnleiste („Track diameter differs: … in most files; …“), die Datei bekommt in der Dateiliste das Zeichen `Ø`, Batch Save fragt vor dem Download nach (Trotzdem speichern / Abbrechen) und die Programmuebersicht nennt den abweichenden Wert in einer roten Zeile unter dem Kopf. Referenz ist der Wert, den die meisten Dateien haben.

Beim Wechsel des Heads werden die Jog-Parameter fuer `NGRT + H-HEAD` (auch `NGRT-Head`) oder `H2-FV-100S` automatisch auf die jeweiligen Standardwerte gesetzt. Andere Head-Namen veraendern diese Parameter nicht.

## XML Viewer

Unter `Tools > XML Viewer` wird die aktuell aktive Datei in einem separaten Browserfenster angezeigt.

Der Viewer zeigt:

- den aktuellen XML-Stand inklusive noch nicht gespeicherter Aenderungen;
- den Dateinamen der aktiven Datei;
- den XML-Inhalt schreibgeschuetzt;
- nach Auswahl eines XDR-Schemas (im Editor gespeichert oder aus der Schedule Database; das im Editor aktive ist vorausgewaehlt) fehlende erforderliche Elemente, Werte und Attribute als rote, rein visuelle Platzhalter an der passenden XML-Position.

**Aenderungen anzeigen:** Mit `Highlight changes since last save` (standardmaessig an) zeigt der Viewer farbig, was sich gegenueber dem zuletzt gespeicherten bzw. geladenen Stand der Datei geaendert hat. Das ist z. B. nach einem Version-Upgrade praktisch:

- **gruen `+`:** neu hinzugekommene Elemente, z. B. ergaenzte Felder oder neue Namen umbenannter Felder wie `pri_amp_max`.
- **rot `−`, durchgestrichen:** entfernte Elemente mit ihrem alten Wert, an ihrer frueheren Position, z. B. `ahc_retract` oder `amp_max`.
- **gelb `~`:** geaenderte Werte bzw. Attribute, dahinter der alte Wert (`was: …`), z. B. `config_version` 1.7.4.1 → 1.8.3.7.
- **Nicht markiert:** Elemente, die nur ihre Position gewechselt haben.

Ueber dem XML steht die Zusammenfassung (`+ n added · − n removed · ~ n changed`). `Changes only` blendet unveraenderte Werte aus, damit nur die Aenderungen und ihre Bereiche sichtbar bleiben. Nach dem Speichern gilt der gespeicherte Stand als neuer Vergleichsstand.

Die Schemas werden aus derselben IndexedDB-Datenbank wie die Schedule Database gelesen. Beide Seiten muessen dazu im selben Browserprofil und unter demselben Ursprung (zum Beispiel demselben lokalen Webserver und Port) geoeffnet sein. Wenn kein Schema gespeichert ist, laden Sie es zuerst in der Schedule Database und oeffnen den Viewer erneut. Die Platzhalter aendern weder das XML im Editor noch gespeicherte Dateien.

Wenn kein separates Fenster erscheint, muss der Popup-Blocker des Browsers fuer die HTML-Datei deaktiviert bzw. eine Ausnahme hinzugefuegt werden. Der Viewer aendert die XML-Datei nicht.

## Schema-Pruefung (XDR)

Jede geladene Datei wird automatisch gegen das **aktive XDR-Schema** geprueft – beim Laden, nach jeder Aenderung und nach Undo/Redo. Eingebaut ist `WELDSCHEDULE.XDR` in Version 1.8.3.7; sie steht auch ohne Webserver und offline zur Verfuegung.

Geprueft werden:

- fehlende Pflichtelemente (`minOccurs`) und zu haeufige Elemente (`maxOccurs`),
- unbekannte Elemente (das Schema ist geschlossen, `model="closed"`),
- die Reihenfolge der Elemente (`order="seq"`),
- Pflichtattribute wie `head` an `<sched>` oder `index` an `<segment>`,
- Datentypen von Werten und Attributen: `float` (Zahl), `int`, `ui1` (0–255), `ui2`, `ui4`, `boolean` (0 oder 1). Leere Zahlenfelder gelten als Warnung.

**Anzeige:**

- In der Dateiliste markiert ein rotes `! n` Dateien mit Schemafehlern; der Tooltip zeigt den ersten Fehler.
- Nach dem Laden nennt die Statuszeile die Anzahl abweichender Dateien.
- `Tools > Schema Check` zeigt je Datei den Status (`✓ Valid`, `! n errors`, `△ n warnings`), die Version der Datei im Vergleich zur Schema-Version und die Liste der Befunde mit Pfad. `Show` springt zum betroffenen Bereich bzw. Segment und hebt die Zeile kurz hervor.

**Speichern:** Hat eine zu speichernde Datei Schemafehler, fragt der Editor bei `Batch Save` (Herunterladen) nach (`Save anyway`, `Cancel` oder `Show details`). Warnungen allein loesen keine Rueckfrage aus.

**Versionskontrolle:** Die Version einer Datei wird aus `metadata/schema_version` gelesen, wenn gefuellt, sonst aus `metadata/config_version`, und mit der Version des aktiven Schemas (`xmlns:version` in der XDR) verglichen.

- `= schema ✓`: Die Versionen stimmen ueberein.
- `older than schema`: Die Datei stammt aus einer aelteren Version. Abweichungen sind dann zu erwarten; z. B. hat eine 1.8.3.5-Datei gegenueber 1.8.3.7 vier Unterschiede in `<global>`.
- `newer than schema – load a newer XDR`: Das geladene Schema ist aelter als die Datei.

Ist eine passende Version gespeichert, bietet `Use v…` an, sie zu aktivieren.

**Auf die neueste Version bringen (Upgrade):** Aeltere Schedules lassen sich direkt im Editor auf die Version des aktiven Schemas bringen, damit die Maschine sie ohne Fehlermeldung liest. Werden solche Dateien geladen, erscheint oben ein Hinweis („n file(s) do not match schema v… Upgrade them?“) mit `Review & upgrade…` (oeffnet den Upgrade-Dialog) und `Dismiss`. Geaendert wird erst nach Bestaetigung.

- `Tools > Schema Check` zeigt bei jeder Datei mit Schemafehlern oder aelterer Version `Upgrade to v…`.
- Oben gibt es `Upgrade all to v… (n)` fuer alle betroffenen Dateien.
- Ein Dialog zeigt vorher je Datei: Version alt → neu, Anzahl ergaenzter, entfernter und umbenannter Felder sowie das verwendete Muster.

Regeln (wie `_archiv/Schedule_Org/batch_editor1.6.py`: Layout von der neuesten Version, nicht die Werte):

1. **Werte bleiben erhalten:** Alle vorhandenen Felder behalten ihren Wert, auch gesperrte (🔒). Alle Segmente bleiben erhalten.
2. **Fehlende Pflichtfelder ergaenzen:** Sie werden mit dem Wert aus dem Layout-Muster ergaenzt. Das Muster richtet sich nach dem Head:
   - Head mit `NGRT` → `8888-layout new NGRT.xml`
   - sonst → `7777-layout new NG.xml`

   Beide sind eingebaut. Eigene Muster laedt man unter `Tools > Settings` (`Load template XML…`); sie werden ueber ihren Head zugeordnet.
3. **Umbenennungen:** `amp_max` → `pri_amp_max` und `bkg_amp_max`, `amp_rate` → `pri_amp_rate` und `bkg_amp_rate` (Wert wird uebernommen).
4. **Felder ohne Gegenstueck im Schema werden entfernt**, z. B. `ahc_retract`, `blast_time`, `mig_pulse_*`.
5. **Reihenfolge:** Die Felder werden in die Reihenfolge des Schemas gebracht. Der Python-Batch-Editor haengt neue Felder dagegen hinten an.
6. **Feste Werte:** `config_version` wird auf die Schema-Version gesetzt, `jog_speed_edit_mode` auf `1`.

Nach dem Upgrade:

- Die Dateien sind `Unsaved` und werden wie gewohnt gespeichert.
- Der Vorgang laesst sich mit Undo komplett zuruecknehmen und steht im Change Log.
- Unter `Last upgrade` listet der Editor alle ergaenzten, entfernten (mit altem Wert) und umbenannten Felder auf.

Geprueft mit `schedule_beispiel.xml` (1.7.4.1), `5555-layout old NG.xml` (1.8.3.3) und `Test 2 Segmente.xml` (1.8.3.5): Danach sind alle schema-konform, und ihr Aufbau entspricht genau den 1.8.3.7-Programmen in `04_HIC_PK_764_CS_NGRT_Rev1/`.

**Benennungs-Schema (Woerter fuer Lagen und WDR):** Unter `Tools > Settings` (Bereich „Naming schema“) laesst sich festlegen, an welchen Woertern die Lage im Schedule-Namen erkannt wird und wie Lage und Raupe im WDR-Log-Namen heissen. Bearbeitet wird die Datei, nicht das Fenster:

- `Export schema` laedt `naming_schema.json` herunter (das aktive Schema, beim ersten Mal die Standard-Einstellung). Oben in der Datei steht unter `_help` eine kurze Erklaerung.
- Die Datei im Texteditor aendern. Unter `passes` steht je Lage eine Zeile mit `type` und der Liste `words`; die Reihenfolge ist die Prioritaet. Erlaubte Typen: `return`, `root`, `hotpass2`, `hotpass1`, `compensation`, `wingcap`, `cap`, `fill`. Unter `wdr` stehen die Woerter fuer Lage (`layer`, Standard `Layer`, `L`) und Raupe (`bead`, Standard `Bead`, `B`) sowie das Zeichen vor der Teilnummer (`partSeparator`, Standard `.`).
- `Import schema…` liest die Datei wieder ein. Ist sie fehlerhaft, nennt die Statuszeile den Fehler und das bisherige Schema bleibt aktiv. Die Statuszeile im Bereich zeigt „default“ oder „custom“ mit dem Importdatum.
- `Reset to default` stellt die Standard-Einstellung wieder her.

Beispiel: Heissen die Hot-pass-Programme im Betrieb `0402-Zwischen`, ergaenzt man bei `hotpass1` das Wort `"zwischen"`. Stehen im WDR-Log `Lage 3 Raupe 4.2`, setzt man `"layer": ["Lage"]` und `"bead": ["Raupe"]`.

Das Schema gilt fuer Editor, Chainset, Weld Cross-Section und WDR Converter. Es liegt im `localStorage` (`scheduleNamingSchema`) und ist im JSON-Backup enthalten. Die vierstellige Nummer am Anfang und die Position des Layer diameter im WDR-Dateinamen sind fest.

**Schema-Versionen verwalten:** Unter `Tools > Settings` (Bereich „XDR schema“):

- Liste aller gespeicherten Versionen mit Version, Dateiname und Ladedatum.
- `Use` aktiviert eine Version.
- `Delete` loescht eine geladene Version; die eingebaute laesst sich nicht loeschen.
- Neue Versionen werden ueber `Load XDR…` oder per Ablegen einer `.XDR`-Datei aufgenommen und sofort aktiviert. Eine bereits gespeicherte Version kann ersetzt werden.

Die Versionen und eigene Layout-Muster liegen im `localStorage` (`scheduleEditorXdrSchemas`, `scheduleEditorLayoutTemplates`) und sind im JSON-Backup enthalten.

## Speichern

### Save

`Save` (Strg+S) laedt **nichts herunter**. Gespeichert werden **alle geladenen Dateien mit Aenderungen**, nicht nur die aktive. Jede gespeicherte Datei bekommt im Change Log eine gruen hervorgehobene Zeile `Saved` mit der Anzahl ihrer Aenderungen seit dem letzten Speichern. Die einzelnen Feldaenderungen stehen wie bisher darunter.

Nach dem Speichern gilt der gespeicherte Stand als neue Vergleichsbasis:

- Die gruenen Markierungen verschwinden.
- `Revert` und der XML Viewer vergleichen ab jetzt mit diesem Stand.

Status einer Datei in der Dateiliste:

- `Unsaved`: Aenderungen seit dem letzten Speichern.
- `Saved ↓` (gelb): gespeichert, aber noch nicht heruntergeladen.
- `Saved`: heruntergeladen bzw. unveraendert seit dem Laden.

Die Kopfzeile zeigt z. B. `2 not downloaded`. Beim Schliessen des Tabs oder beim Entfernen einer Datei warnt der Editor, solange Aenderungen nicht heruntergeladen wurden.

Umbenennen geht ueber das Dateinamen-Feld oben in der Dateikarte. `Save As…` gibt es nicht mehr.

### Batch Save

**Einziger Weg zum Herunterladen.** Speichert und laedt die markierten Dateien herunter; im Change Log entsteht je Datei eine Zeile `Downloaded`. Danach stehen die Dateien auf `Saved`. Wenn keine Datei markiert ist, werden alle geladenen Dateien verwendet.

**Heat-Input-Pruefung beim Herunterladen:** Liegt der Heat Input eines Segments (Bereich Min – Max) ausserhalb der Grenzen, erscheint vor dem Download die Fehlermeldung „Heat input outside the limits“. Geprueft wird gegen:

- die Grenzen in der Datei (`heat_input_fault_low` / `heat_input_fault_high` in `<limits>`, sofern gesetzt, also groesser als 0 und kleiner als 9999),
- den Ziel-Bereich unter `Tools > Heat Input & WPS` (Bereich „Heat input“) (Felder Min/Max, rote Linien).

Die Meldung nennt jedes betroffene Segment mit Wertebereich und der ueberschrittenen Grenze. Zur Wahl stehen `Cancel` (nichts wird heruntergeladen), `Show heat input` (oeffnet die Heat-Input-Ansicht) und `Save anyway`. Danach folgt gegebenenfalls noch die Schema-Rueckfrage.

Vor dem Speichern oeffnet sich ein Dialog fuer einen optionalen **Revisions-Tag** (z. B. `Rev1`). Der Tag wird an jeden Dateinamen angehaengt:

- `Naht_A.xml` + `Rev1` → `Naht_A_Rev1.xml`
- Ein vorhandenes Suffix `_Rev…` wird ersetzt: `Naht_A_Rev1.xml` + `Rev2` → `Naht_A_Rev2.xml` (gilt fuer Tags, die mit `Rev` beginnen; andere Tags werden nur angehaengt)
- Leerzeichen und in Dateinamen unzulaessige Zeichen (`\ / : * ? " < > |`) werden aus dem Tag entfernt
- Leeres Feld: Dateinamen bleiben unveraendert
- Die Dateien werden auch im Editor umbenannt; Zurueck (Strg+Z) stellt die alten Namen wieder her
- Der Dialog zeigt eine Vorschau der neuen Namen und schlaegt den zuletzt verwendeten Tag vor
- Ergeben zwei Dateien denselben Namen, wird das Speichern mit einer Meldung abgebrochen
- Checkbox `Download files` (standardmaessig an): Ist sie aus, werden die Dateien nur mit dem Tag umbenannt und nicht heruntergeladen; sie bleiben dann `Unsaved`

- Bei mehreren Dateien wird ein ZIP-Archiv erstellt.
- Bei nur einer Zieldatei wird eine einzelne XML-Datei heruntergeladen.

## Tools

- `Comparison`: Vergleicht die geladenen Dateien und kann Werte auf andere Dateien uebertragen. Nur die Tabelle scrollt (waagerecht und senkrecht); Kopfzeile sowie die Spalten Status und Parameter bleiben dabei stehen. `Show differences only` blendet gleiche Parameter aus; Zellen, die vom haeufigsten Wert der Zeile abweichen, sind rot markiert. Eine Zusammenfassung zeigt, wie viele Parameter sich unterscheiden. Ueber der Tabelle waehlt `Section` einen Abschnitt (Description, Global, Limits, Overrides, alle Segmente oder ein einzelnes Segment); `Show hidden parameters` zeigt auch die unter `Hidden Parameters` ausgeblendeten Parameter, markiert mit „hidden“. Beide Einstellungen gelten bis zum Schliessen der Seite.
- `Heat Input`: Zeigt nominalen Heat Input, Min und Max je aktivem Segment mit TIG-Wirkungsgrad η = 0,6 in kJ/mm. Gewichtung von Puls- (pri) und Grundwerten (bkg): Bei `sync_mode` ≠ 0 mit Pendelung ist eine Pendelperiode `indwell + excursion + outdwell + excursion` (der Brenner quert die Naht zweimal): Grundwerte gelten waehrend **2 × `excursion`**, Hauptwerte waehrend `indwell + outdwell`. Bei `sync_mode` 0 (Pulsen unabhaengig von der Pendelung) oder ohne Pendelung (alle Zeiten 0) gelten die Hauptwerte fuer `pulse_width` % und die Grundwerte fuer den Rest; `dwell_max`/`excursion_max` wirken dann nicht, Tabelle und Tooltip zeigen „pulse_width … %“. Zeiten in Sekunden und IPM wird fuer die Wegberechnung in mm/s umgerechnet. Min/Max beruecksichtigen die in `<overrides>` angegebenen Grenzen als symmetrische ±%-Abweichungen: `avc_override_max` fuer beide Spannungen, `bkg_amp_max`/`pri_amp_max` fuer die Stroeme, `travel_max` fuer beide Vorschuebe, `dwell_max` fuer `indwell`/`outdwell` und `excursion_max` fuer `excursion`. Alle Grenzen werden gleichzeitig kombiniert; fehlende Werte gelten als 0%. `pulse_freq`, `pulse_width` und `*_rate` werden nicht zusaetzlich gewichtet. Alle geladenen XML-Dateien werden in **einem** Diagramm gezeigt: das Diagramm ist waagerecht angeordnet: Heat Input (kJ/mm) auf der x-Achse, je Segment eine Zeile, nach Datei gruppiert (Dateiname ueber der Gruppe). Ein waagerechter Balken zeigt die Bandbreite Min–Max, ein Punkt den Nominalwert. Jede Zeile ist mit Farbpunkt und Segmentname beschriftet; die Farben entsprechen dem Ring der Segment-Uebersicht. Die Hoehe waechst mit der Anzahl Segmente. Plausible Grenzwerte aus `<limits>` (`heat_input_fault_low`/`heat_input_fault_high` groesser 0 und kleiner 9999) erscheinen je Datei als senkrechte gestrichelte Linien ueber deren Gruppe; die Grenzwerte werden in kJ/mm angenommen. Ueberschreitungen sind rot umrandet und mit „! outside limit“ beschriftet. Die x-Achse hat ein Raster in 0,1-kJ/mm-Schritten (bei schmalem Fenster wird nur jeder zweite bzw. fuenfte Strich beschriftet).

**Target ranges (mehrere Ziel-Bereiche):** Ueber dem Diagramm lassen sich mit `+ Add target range` beliebig viele Ziel-Bereiche anlegen, z. B. „Hot pass“ 0,6–0,9 fuer 0402/0403, „Fill“ 1,0–1,3 fuer 0404–0407 und „Cap“ 0,55–0,75 fuer 0408/0409. Jeder Bereich hat:

- **Name, Min, Max** in kJ/mm. Enter oder Verlassen des Feldes uebernimmt den Wert, Dezimal-Komma ist erlaubt, ein leeres Feld laesst diese Grenze weg. Min muss kleiner als Max sein.
- **Dateizuordnung:** `All files` oder einzelne Dateien ueber ihre 4-stellige Nummer. Die Zuordnung bleibt gespeichert; zugeordnete, aber gerade nicht geladene Nummern bleiben gestrichelt sichtbar.
- `Remove` entfernt den Bereich.

Im Diagramm erscheinen die Bereiche als rote Linien nur ueber den zugeordneten Dateien, beschriftet mit Name und Wert. Geprueft wird jede Datei gegen alle ihr zugeordneten Bereiche:

- Liegt die Bandbreite eines Segments (Min–Max) unter einem Ziel-Min oder ueber einem Ziel-Max, wird das Segment rot umrandet und als „! outside target“ markiert. Der Tooltip der Statusspalte nennt den Bereich.
- Dateien ohne Bereich werden nur gegen die Grenzen aus der Datei geprueft.

Zwischen Min und Max eines Bereichs liegt im Diagramm ein blasses Band: dort sollen die Werte liegen. Die Tabelle hat die Spalte **Target range** (Name und Min–Max, Kennzeichen „WPS“ fuer Bereiche aus der WPS). Dateien mit nur einem Segment stehen in Diagramm und Tabelle in **einer** Zeile („0402 · Segment 1“), ohne eigene Kopfzeile. **Bereiche aus der WPS** stehen im Heat-Input-Teil als kurze Liste „From WPS ‹Nr.›“ (Lage, Min–Max, Schedules) und sind dort **nicht** bearbeitbar: geaendert werden sie nur unter „WPS ranges in use“ (Knopf `Edit in WPS ranges`), damit Heat-Input-Status und WPS-Pruefung immer dieselben Grenzen verwenden. Darunter stehen die eigenen Bereiche („Own target ranges“) zum Bearbeiten. Diagramm und Tabelle zeigen fuer WPS-Bereiche den kurzen Lagennamen (z. B. „Hot pass max 1“); WDR Converter, Batch Save und Programmuebersicht nennen den vollen Namen („WPS HIC-O01-1P Hot pass“).

**Diagramm umschalten:** Ueber dem Diagramm waehlt eine Knopfreihe den Wert: `Heat input` (Standard), `Current`, `Voltage`, `Travel speed`, `Wire feed`, `Dwell`, `Excursion`. Bei den WPS-Werten zeigt jede Datei eine Zeile je Teil (P/B, bei Dwell In/Out): Punkt = Sollwert, Balken = Wert ± Override, Band und rote Linien = WPS-Bereich der zugeordneten Lage; „! outside the WPS“ bzw. „! override outside the WPS“ markiert Abweichungen (wie in der Pruefungstabelle). Die x-Achse beginnt knapp unter dem kleinsten Wert. Safety Margin und `<limits>`-Linien gibt es nur beim Heat Input. Beim erneuten Oeffnen des Werkzeugs ist wieder `Heat input` gewaehlt; die Programmuebersicht (PDF) zeigt immer nur das Heat-Input-Diagramm.

Die Bereiche werden im Browser gespeichert und sind im Settings-Backup enthalten. Ein frueher gespeicherter einzelner Ziel-Bereich wird als „Target“ fuer alle Dateien uebernommen. Auch die Fehlermeldung beim Batch Save und die Programmuebersicht nennen den jeweiligen Bereich.

In Heat Input und Comparison werden Dateien mit ihrer Kurzbezeichnung angezeigt: den vier Ziffern am Anfang des Dateinamens (z. B. `0303` fuer `0303-HOT PASS 2 ….xml`). Der volle Name erscheint im Tooltip. Fehlen die vier Ziffern oder haben mehrere geladene Dateien dieselben, wird fuer diese der volle Name verwendet. Im Heat-Input-Diagramm steht die Kurzbezeichnung direkt in der Zeile (`0303 · Segment 1`), sodass keine eigene Kopfzeile je Datei noetig ist.

Sind mehrere Dateien geladen, kann jede Datei ueber eine Checkbox oberhalb des Diagramms ein- oder ausgeblendet werden; ausgeblendete Dateien fehlen in Diagramm und Tabelle. `Show all` blendet alle Dateien auf einmal ein, `Hide all` alle aus. Die Auswahl gilt nur fuer die laufende Sitzung. Hover zeigt die Werte, ein Klick oeffnet das Segment.

Darunter steht eine gemeinsame Tabelle: je Datei eine Kopfzeile mit Name und Grenzwerten, darunter je Segment Heat Input (fett), Bereich Min – Max, Mittelstrom, Vorschub und ein Status (`✓ within limits`, `! outside limit`, `disabled` oder `! not calculable` mit Grund im Tooltip). Ein Klick auf eine Zeile oeffnet das Segment.
- `Hidden Parameters`: Verwaltet ausgeblendete Parameter.
- `Change Log`: Zeigt protokollierte Aenderungen. Jedes `Saved` (bzw. `Downloaded`) laesst sich per Klick aufklappen und zeigt die einzelnen Aenderungen dieses Speicherns: `~ changed` mit altem und neuem Wert, `+ added` und `− removed` (z. B. nach einem Upgrade). Gespeicherte Feldaenderungen stehen nur noch dort; oben erscheinen ungespeicherte Aenderungen und die Speicher-Eintraege. `Clear log` loescht alle Eintraege nach Rueckfrage; mit Undo lassen sie sich wiederherstellen.
- `XML Viewer`: Oeffnet den schreibgeschuetzten XML-Inhalt der aktiven Datei.
- `Program Overview (PDF)`: Fragt zuerst nach dem **Nahtnamen** und **„Prepared by“** (Ersteller; erscheint oben rechts im Kopf, beide werden beim naechsten Mal vorgeschlagen). Der Nahtname wird als Ueberschrift und Fenstertitel – damit auch als PDF-Dateiname – verwendet; bleibt er leer, erscheint die Standard-Ueberschrift „Program overview“. Oeffnet dann eine Druckansicht (A4 quer), die alle geladenen Dateien zusammenfasst. Mit `Print / Save as PDF` wird daraus ueber den Druckdialog eine PDF-Datei („Als PDF speichern“). Die Seiten enthalten:
  Im **Kopf** (rechts) stehen „Prepared by“, Datum, Schema- und Dateiversion und die WPS-Nummer. **Head und Track diameter** (Laufring-Durchmesser in mm aus `outer_diameter`, mit Laufring-Bezeichnung, z. B. `666 mm (G24)`) stehen als erste Zeilen unter „Notes“. Eine eigene Dateitabelle gibt es nicht mehr. Haben die Schedules unterschiedliche Head- oder Laufring-Werte, steht unter dem Kopf eine rote Zeile mit den abweichenden Schedules (z. B. „Track diameter differs: 717 (G26) in 0403-Hotpass2 – 666 (G24) in most files.“).

  1. die Hauptwerte der Segmente als Tabelle mit **einer Zeile je Schedule und Segment** (Name wie in allen Tabellen: Dateiname ohne `.xml`, z. B. „0402-Hotpass1“; bei mehreren Segmenten mit „ · S2“) und den Werten als Spalten.
     - Spaltengruppen: Strom, Spannung, Vorschub, Draht (je P = primary / B = background), Pendeln (In / Exc / Out), danach weitere mit ★ markierte Segmentwerte. Eine eigene, per Ziehen festgelegte Reihenfolge gilt hier nicht.
     - Bei vielen Werten wird an Gruppengrenzen in eine zweite Tabelle geteilt (hoechstens 14 Wertespalten je Tabelle).
     - **Notes** direkt unter der Segmenttabelle: im Dialog unter „Notes“ mit `+ Note` beliebig viele Hinweise eintragen (je Note ein Textfeld, Haekchen „red“ = rot hervorgehoben, `✕` entfernt). Sie erscheinen nummeriert als Tabelle „Notes“, nach Head und Track diameter (Zeilen 1 und 2); leere Notes entfallen. Die Liste gilt fuer alle Naehte und wird beim naechsten Mal wieder vorgeschlagen (Local Storage `scheduleEditorOverviewNotes`, auch im JSON-Backup unter Settings enthalten).
  2. die hervorgehobenen (★) Werte aus `Global`, nur wenn welche markiert sind;
  3. die Overrides in Prozent (Ueberschrift „Overrides (%)“, Zellen ohne %-Zeichen; `pri_amp_max`, `bkg_amp_max`, `avc_override_max`, `travel_max`, `dwell_max`, `excursion_max`, `wire_max`);
  4. das Heat-Input-Diagramm (inklusive Ziel-Bereich und Grenzen; eine gesetzte **Safety Margin** steht fett in der Zeile ueber dem Diagramm, nicht im Kopf) mit kurzer Tabelle (Schedule, Nominal, Bereich mit Overrides, Zielbereich nur als „min – max“, Status). Mittelstrom und Vorschub stehen in der Segmenttabelle;
  5. falls „Show in program overview“ in der Weld Cross-Section gesetzt ist: die Zeichnung mit einer schlanken Tabelle nur aus Lage (Farbfeld) und zugeordneten Schedules, ohne Flaechen und Hinweise.
  6. zum Schluss, falls eine WPS uebernommen ist: **WPS – ranges and check**
     - eine Tabelle: die Pruefung wie im Editor (Puls/Grund getrennt, Status OK / Override / Outside). Die WPS-Bereiche stehen in der Gruppenzeile jeder Lage, darunter die zugeordneten Schedules (keine eigene Bereichstabelle mehr).

  Seitenumbrueche: Jeder Abschnitt wird nach Moeglichkeit zusammen auf einer Seite gedruckt; Tabellen werden nicht zerschnitten (nur wenn eine Tabelle laenger als eine Seite ist, wird sie geteilt und der Tabellenkopf wiederholt).

  Alle Tabellen haben dasselbe Aussehen: Zeilen abwechselnd weiss / hellgrau (nach jeder Gruppenzeile neu), duenne Spaltenlinien, kraeftigere Linien an Gruppengrenzen. **Einheiten stehen nur im Tabellenkopf** (bzw. bei Global hinter dem Parameternamen), die Zellen zeigen nur Zahlen. Lange Erklaerzeilen entfallen; unter den Tabellen steht hoechstens eine kurze Legende (z. B. „P = primary, B = background“). Die Schrift in den Tabellen ist immer schwarz (auch gleiche Werte und 0); farbig sind nur Abweichungen (rot = ausserhalb, gelb = Override). Die Farben (Zebra-Zeilen, Tabellenkopf, Farbfelder der Cross-Section) werden auch beim Drucken bzw. „Als PDF speichern“ mitgedruckt, ohne dass im Druckdialog „Hintergrundgrafiken“ gesetzt werden muss.

  Welche Global-Werte und zusaetzlichen Segmentwerte erscheinen, steuert die Markierung mit ★; Einheiten werden wie im Editor eingestellt angezeigt. Bei vielen Dateien werden die Tabellen Global und Overrides in Bloecke zu acht (Overrides: zehn) Spalten aufgeteilt.
- `Schema Check`: Prueft alle geladenen Dateien gegen das aktive XDR-Schema (siehe „Schema-Pruefung (XDR)“).
- `Settings` (frueher `Local Storage Backup`): Verwaltet die XDR-Schema-Versionen und exportiert die lokalen Editor-Einstellungen als JSON-Datei oder importiert ein zuvor erstelltes JSON-Backup. Beim Import wird bestaetigt, dass die aktuellen Editor-Einstellungen ersetzt werden; anschliessend wird die Seite neu geladen. Nicht zum Schedule Editor gehoerende Local-Storage-Eintraege bleiben unberuehrt.

## Auswahl und Verlauf

- `Select all` (Sidebar) markiert alle geladenen Dateien.
- `Clear` hebt die Auswahl auf.
- `Invert` kehrt die Auswahl um.
- Der Zurueck- und Wiederholen-Verlauf steht fuer Bearbeitungen zur Verfuegung (siehe Tastenkuerzel).
- `Revert` setzt alle geladenen Dateien auf den zuletzt gespeicherten (bzw. geladenen) Stand zurueck. Auch das laesst sich rueckgaengig machen.

Die Anzeige in der Kopfzeile nennt die Zahl ungespeicherter Dateien. Beim Schliessen des Browsers warnt der Editor, solange eine Datei ungespeichert ist.

## Lokale Einstellungen

Ausgeblendete, wichtige und gesperrte Parameter, die Parameter-Reihenfolge, die XDR-Schemas, eigene Head-Werte, Einheiten, Aenderungsprotokoll und Sidebar-Ausklappzustaende werden im `localStorage` des Browsers gespeichert. Diese Einstellungen sind browser- und profilbezogen. Beschaedigte Eintraege werden beim Start ignoriert und durch Standardwerte ersetzt. Das Aenderungsprotokoll (`Tools > Change Log`) bleibt ueber Sitzungen erhalten. Die XDR-Schema-Versionen liegen ebenfalls dort (`scheduleEditorXdrSchemas`, aktive Version in `scheduleEditorActiveXdr`). Mit `Tools > Settings` koennen diese Daten als JSON exportiert und spaeter wieder importiert werden (auch Sprache, WPS-Bereiche, Safety Margin, Nahtname und „Prepared by“).

**Local Storage leeren:** Unter `Settings › Reset` loescht „Clear local storage…“ nach einer Sicherheitsabfrage alle im Browser gespeicherten Einstellungen der ganzen Suite (alle Apps, auch Sprache, Zielbereiche, WPS, Nahtquerschnitt, Chainset) und laedt die Suite neu. Vorher bei Bedarf mit „Export JSON“ sichern.

Der Editor erwartet Schedule-XML-Dateien mit den bekannten Liburdi-Bereichen. Nicht passende oder fehlerhafte XML-Dateien werden beim Laden abgewiesen.

## Dateien

- `Lib_Schedule_Editor_v3_6.html`: Liburdi Schedule Suite 3.6 (Startseite, Schedule Editor, WDR Converter, Pendant Layout, Chainset Editor, Weld Cross-Section) in einer Datei; alle Bibliotheken eingebettet.
- `segments_sorting.json`: Reihenfolge der Segmentfelder (muss neben der HTML liegen).
- `README_v3_6.md`: Diese Anleitung.
- `data/samples/`: Beispiel-Schedules (`schedule_beispiel.xml`, `Test 2 Segmente.xml`), Referenzprogramme `04_HIC_PK_764_CS_NGRT_Rev1/` (1.8.3.7), Layout-Muster NG/NGRT (`layouts/`), Pendant-Beispiel `key_layout.xml`.
- `data/schema/WELDSCHEDULE.XDR`: Liburdi-Schema 1.8.3.7 (auch im Editor eingebaut).
- `data/wdr/`: Beispiel-Datalog (CSV), alte Excel-Vorlage und WPQ-Sammeltabelle als Referenz.
- `data/machine_backup/`: Sicherung der Maschinensoftware 1.8.3.87 (Datalogs mit Schedule-Snapshots, Schedules, XDR, XSL-Upgrades).
- `docs/`: Notizen, offene Punkte (`to_do`), Befunde zur Excel-Vorlage.
- `src/`, `build.js`: Quelltext der Suite in Modulen. Die HTML-Datei wird daraus erzeugt (siehe „Entwicklung“).
- `tests/`: Browser-Tests (`npm test`).
- Fruehere Versionen (v2 bis v2.9) und nicht mehr benoetigte Werkzeuge liegen in `/_archiv` (nur zum Nachschlagen).

## Entwicklung

Die Datei `Lib_Schedule_Editor_v3_6.html` wird **erzeugt** und nicht direkt bearbeitet. Quellen liegen in `src/`:
- `suite/`: Startseite und Umschaltung.
- `editor/`: Markup, CSS und 12 JS-Dateien nach Bereichen.
- `wdr/`: Auswertung, Excel-Writer und Oberflaeche.
- `pendant/`: Pendant Layout.
- `vendor/`: Bibliotheken.

Welche Datei fuer welches Thema zustaendig ist, steht in `src/MAP.md`. Jedes Modul hat eine kurze `README.md`.

Nach einer Aenderung im Ordner `Schedule_editor` ausfuehren:

```bash
node build.js            # erzeugt Lib_Schedule_Editor_v3_6.html
cd tests && npm test     # prueft zuerst, ob der Build aktuell ist, dann alle Browser-Tests
```

`build.js` braucht nur Node.js, keine weiteren Pakete. Das Ergebnis bleibt eine einzelne, offline lauffaehige Datei.
