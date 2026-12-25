# Änderungen

## 0.15.2
- **Behoben: Das Etikett „Fehler“ blieb an einem Ablauf stehen, obwohl die Wiederholung geklappt hatte** (bei „Nachprüfen und wiederholen“). Klappt der 2. oder 3. Versuch, steht das jetzt im Protokoll („Rollladen Küche im 2. Versuch geöffnet“) und das Etikett verschwindet.
- **„wird wiederholt“ statt „Fehler“**, solange HomeRhythm es noch versucht. Rot wird es erst, wenn es aufgibt oder ein Gerät nicht erreichbar ist.
- **UI v3: Der Grund steht direkt in der Zeile**, auch zugeklappt. Ein Gerät, das nur nicht reagiert hat, erscheint dort und in den Ablauf-Karten nicht mehr als „von Hand“. Fehler im Protokoll sind rot.

## 0.15.1
- **Behoben: Regionale Feiertage fehlten in der Vorschau unter Home Assistant 2026.12.** Die Workday-Integration speichert das Bundesland dort an anderer Stelle; HomeRhythm kannte im Voraus nur noch bundesweite Feiertage (z. B. ohne Fronleichnam). Betraf Heizung und Abläufe. Am Feiertag selbst war es richtig, dann entscheidet der Workday-Sensor.

## 0.15.0
- **Heizung: eigene Zeilen für Feiertag und Urlaub zu Hause** – wie bei den Abläufen (UI v3/v2: Raum bearbeiten → Plan → „An besonderen Tagen“).
  - **Feiertag** und **Urlaub Mo–Fr:** Haus-Standard (wie bisher), wie Mo–Fr / Samstag / Sonntag oder **eigener Plan**.
  - **Urlaub Sa/So:** unverändert (Samstag wie Samstag, Sonntag wie Sonntag), wie ein anderer Tag oder eigener Plan.
- **Aufgeklappter Raum in UI v3: „Wochenplan“ oder „Nächste 7 Tage“.** Der Wochenplan zeigt Mo–So und darunter die besonderen Tage; der rote Strich steht in der Zeile, die heute gilt. „Nächste 7 Tage“ zeigt mit Datum, was wirklich geheizt wird (Feiertag, Urlaub, Ausnahmen, Raumregeln).
- **Heizplan und Verlauf einklappbar**; zugeklappt bleibt eine Kurzzeile. Anfangs offen, gemerkt je Gerät.
- **Einrichtung → Hausmodi: „Heizplan an Feiertagen und im Urlaub“** – hausweiter Standard direkt in der Karte. Neu: **Heiligabend** und **Silvester** heizen auf Wunsch wie ein Feiertag (Standard aus, nur Heizung).
- **Behoben: Die Heizung kannte Feiertage erst am Tag selbst.** Die Woche zeigte deshalb am Vortag noch den Werktagsplan, und „bis …, dann …“ sowie Hand-Änderungen „bis zum nächsten Wechsel“ rechneten am Vorabend mit dem falschen Plan. Jetzt zählt die Feiertagsliste der Workday-Integration im Voraus. In Workday selbst eingetragene Zusatz-Feiertage gelten weiter erst am Tag selbst.
- **Geändertes Verhalten:**
  - **Urlaub zu Hause am Samstag** heizt nach dem Samstagsplan (vorher wie der Urlaub an Werktagen, meist Sonntagsplan).
  - **Feiertag im Urlaub zu Hause:** Der Feiertag hat Vorrang (vorher der Urlaub) – wie bei den Abläufen.

## 0.14.2
- **Behoben: Drehen am Thermostat wurde nach einem Funk-Aussetzer ignoriert** und nach etwa 10 Minuten wieder auf den vorherigen Wert gestellt (z. B. vormittags 20 °, abends zurück auf 18 ° → sprang auf 20 °).
  - War das Thermostat kurz nicht erreichbar, galt danach 3 Minuten lang jede Änderung als Echo eines eigenen Befehls – auch wenn gar keiner gesendet war. Dasselbe konnte nach dem Speichern eines Raums passieren. Jetzt zählt sie sofort als Hand-Änderung.
  - Kommt das Thermostat mit einem **anderen Sollwert** zurück als vor dem Aussetzer, gilt das als Hand-Änderung. Ausnahmen (der Plan bzw. die laufende Hand-Änderung gilt weiter): „auto“, „aus“, Höchstwert, noch laufender Befehl von HomeRhythm, die ersten 5 Minuten nach dem Start von Home Assistant.
- **„Zuletzt von außen geändert“** zeigt jetzt auch Meldungen, die HomeRhythm bewusst nicht übernommen hat („alter Wert nach eigenem Befehl“), höchstens eine je Befehl.

## 0.14.1
- **Tagesband auch bei Räumen – ein- und abwählbar** (Stufen in ihren Farben 0–24 Uhr, Strich für „jetzt“; wie bei den Abläufen). Von selbst ändert sich nichts:
  - **Karten:** im Editor „Tagesband zeigen“ an/aus (YAML `timeline: true|false`). Ohne Angabe wie bisher: Raumkarten Kompakt/Standard ohne Band, Groß (Tablet) und Ablauf-Karten mit Band.
  - **UI v3 Liste:** „⚙ Ansicht“ → Tagesband „bei Räumen“ (Standard aus) und „bei Abläufen“ (Standard an), je Gerät gemerkt.
- **Sammelkarte „Mehrere“: Räume (Heizung) und Abläufe gemischt** – z. B. eine Karte „Wohnzimmer“ mit Heizung, Rollladen und Fernseher. Im Editor „Was zeigt die Karte?“ → **Mehrere** → Häkchen bei Räumen und Abläufen (YAML `rooms: [...]` und `flows: [...]`). Erst die Räume, dann die Abläufe; alle vier Größen, als Knopf ein Raster. −/+ und Schnellwahl wirken auf den Raum, bei dem getippt wurde.
- **Neu: Zeitleisten-Karte** („Was zeigt die Karte?“ → **Zeitleiste**; YAML `timeline_card: list | bands | both`):
  - **Liste „Heute“** wie die Spalte in UI v3 – Uhrzeit, Symbol, was passiert, Strich „jetzt“, Erledigtes aufklappbar; Eintrag antippen öffnet das Bedien-Fenster. **Bänder**: je Raum/Ablauf ein Tagesband übereinander, antippen zeigt, was um diese Zeit gilt. **Beides** kombiniert.
  - **Auswahl:** Ein **Raum** bringt seine Heizung und alle Abläufe mit Geräten in seinem Bereich mit; im Baum lassen sich Heizung, einzelne Abläufe und einzelne Geräte **abwählen** (gemerkt wird nur Abgewähltes – neue Geräte im Raum erscheinen von selbst). **Weitere Abläufe** zusätzlich ankreuzen. Nichts gewählt = alles. Teilmengen stehen dabei („nur Stehlampe · 1 von 3“).
  - **Zeitraum:** heute oder heute + morgen früh (bis 12 Uhr). YAML: `rooms`, `flows`, `exclude` (`room:<id>` = Heizung, `flow:<id>`, `dev:<ablauf>|<entität>`), `range: morning`.
- UI v3 Liste: „✋ von Hand bis …“ bei Räumen mit Tag, wenn es nicht heute ist („bis morgen 17:21“).

## 0.14.0
- **Neu: Ablauf-Karte fürs Dashboard** – ohne YAML einzurichten (Karte hinzufügen → „HomeRhythm“ → „Was zeigt die Karte?“ → **Ablauf** oder **Mehrere Abläufe**).
  - Vier Größen wie bei Räumen: **Knopf (Kachel)**, **Kompakt** (eine Zeile), **Standard**, **Groß (Tablet)**.
  - Zeigt wie UI v3 **Ist | Soll** mit Symbol, Ring (Anteil an/offen) und ✋ von Hand / 🤖 Automation / ⚠️ nicht erreichbar, dazu nächsten Schaltpunkt und Tagesband.
  - **Standard und Groß:** „Alle an/aus“ bzw. „Alle öffnen/schließen“, „Jetzt wie geplant“, **„Gilt bis …“** (öffnet das Bedien-Fenster mit „Gilt bis“), „Nächsten überspringen“; bei Abweichung der Hinweis „nach Plan wäre jetzt …“.
  - **Mehrere Abläufe** in einer Karte (Häkchen im Editor, optional mit Titel); als Knopf ein Raster aus Kacheln.
  - Symbol antippen öffnet das Bedien-Fenster; beim Knopf öffnet die Fläche den eingetragenen Pfad („Antippen öffnet“), sonst ebenfalls das Bedien-Fenster.
  - Bedienen dürfen alle Benutzer (wie bisher im Bedien-Fenster), Einstellungen nur Administratoren. YAML: `flow: <id>` bzw. `flows: [<id>, …]`, `layout: knopf | compact | tablet`.
- **Raumkarten im Aussehen von UI v3** (bei UI v2/v3; mit `ui: v1` bleibt die bisherige Karte):
  - **Kompakt:** Raumzeile mit Heizzustand-Symbol, **Ist | Soll**, Stufe als Etikett und „bis …, dann …“.
  - **Standard:** dazu −/+, Schnellwahl, **„Gilt bis …“** (Bedien-Fenster des Raums) und „Zurück zum Plan“.
  - **Groß (Tablet):** große Ziffern Ist | Soll, große −/+, Schnellwahl, „Gilt bis …“, Tagesband.
  - **Knopf** bleibt in Form und Größe unverändert (HomeCockpit).
  - Zeiten an einem anderen Tag mit Tag („bis morgen 17:21“).
- **Karten-Editor:** „Was zeigt die Karte?“ (Ganze Ansicht · Raum · Ablauf · Mehrere Abläufe); bei „Ganze Ansicht“ Auswahl **UI v1 / v2 / v3** und Start-Reiter passend zur Oberfläche (für v3: Haus · Einrichtung).
- Entwürfe: „Ablauf-Karte, Entwurf 1“ und „Dashboard-Karten, Entwurf 2“.

## 0.13.2
- **UI v3: Abläufe zeigen ihren echten Zustand – Ist | Soll wie bei den Räumen.** Bisher stand in der Ablauf-Zeile nur, was der Plan gerade will. Wurde ein Gerät von außen geschaltet (Fernbedienung, Taster, HA-App, Automation), sah man das nicht.
  - **Ist** = was die Geräte gerade sind: „an“, „aus“, „2/5 an“, „offen“, „3/4 offen“, „40 %“ (alle Rollläden auf derselben Position), „⚠“ (keins erreichbar). **Soll** = was der Plan jetzt will („–“ bei pausierten oder ruhenden Abläufen; Reaktionen zeigen „wartet“ / „läuft“).
  - **Weicht Ist vom Plan ab**, ist Ist orange (✋ von Hand) bzw. lila (🤖 Automation oder Skript – erkannt an der Herkunft, die Home Assistant zu jeder Änderung mitliefert). Rechts steht dann „✋ von Hand seit 15:02 · nächster: …“.
  - **Symbol vorne:** Das eigene Symbol bleibt. Grau = aus, farbiger Ring = an/offen (teilweise gefüllt = nur ein Teil an), kleines ✋ / 🤖 = weicht vom Plan ab, ⚠️ = ein Gerät nicht erreichbar.
  - **Aufgeklappt:** Geräte mit ihrem Zustand (antippen = Gerät öffnen) und der Hinweis „nach Plan wäre jetzt …“ mit „Jetzt wie geplant“.
  - **Nur Anzeige:** Schaltlogik, Heizung und Einstellungen bleiben unverändert. Der Plan schaltet weiter nur zu seinen Schaltpunkten; die Markierung verschwindet, sobald Ist wieder Soll entspricht. „Position“ als Soll wird nicht gewertet.
- Entwurf: „Ablauf-Zustand, Entwurf 3“.

## 0.13.1
- **UI v3: Abläufe pausieren und wieder aktivieren.** Der Schalter „aktiv / pausiert“ fehlte bisher in UI v3 (es gab ihn nur in UI v1/v2). Jetzt steht er
  - in der **aufgeklappten Ablauf-Zeile** neben „Bedienen“ und „Bearbeiten“ und
  - im **Bearbeiten-Modus → Reiter „Mehr“ → Ablauf → Zustand**.
  Er wirkt sofort, ohne Speichern. Nur für Administratoren.
- Aus Home Assistant übernommene, noch ruhende Abläufe zeigen dort wie in UI v2 **„Übernehmen …“** (Bestätigung im Assistenten). Pausieren eines übernommenen, laufenden Ablaufs fragt wie bisher „Zurück zu Home Assistant?“.
- Fix (UI v2 und v3): **Speichern im Ablauf-Editor setzt „aktiv / pausiert“ nicht mehr zurück**, wenn der Zustand geändert wurde, während der Editor offen war.
- Entwurf: „v3 Pausieren, Entwurf 1“.

## 0.13.0
- **Neu: Fenster & Türen je Raum** (Raum bearbeiten → Geräte → „Fenster & Türen“). Fenster- und Türkontakte des Bereichs ankreuzen (andere Bereiche einblendbar). Ist einer offen, heizt der Raum nicht:
  - **Verzögerung:** Heizung aus nach 0 s / 30 s / 1 / 2 / 5 min (Standard 1 min – kurz Lüften zählt nicht), wieder heizen 0 s / 30 s / 1 / 2 min nach dem Schließen (Standard 30 s). Die Zeitpunkte werden genau getroffen, nicht erst im Minutentakt.
  - **Was passiert:** Thermostat aus (Frostschutz des Geräts bleibt) oder auf 5 / 7 / 10 / 12 °C für Thermostate ohne „aus“. Gilt auch für Klimaanlagen im Raum.
  - **Danach gilt der Plan – so, wie er dann ist.** Das „aus“ ist keine Hand-Änderung; eine Hand-Änderung von vorher bleibt erhalten. Wird bei offenem Fenster am Thermostat gedreht, setzt HomeRhythm es wieder zurück (Fenster hat Vorrang).
  - **Ausfall:** Ist ein Kontakt nicht erreichbar, wird geheizt (nie wegen eines Ausfalls kalt) – mit Hinweis unter Meldungen.
  - **Anzeige:** Etikett „🪟 Fenster“ am Raum („offen seit 11:52 · Heizung aus“, „aus ab …“, „heizt wieder ab …“), Grund in der Raumzeile; optional Meldung, wenn länger als 30 min offen.
  - **Hinweise:** Better Thermostat mit eigenen Fensterkontakten wird angezeigt (nicht doppelt eintragen); eigene Fenstererkennung von Thermostaten darf an bleiben.

## 0.12.7
- **Karte springt nicht mehr nach oben** (vor allem am iPad/iPhone in Einstellungen von Räumen und Abläufen). Bisher ersetzte jede Aktualisierung (etwa alle 30 s und bei jeder Änderung) den ganzen Inhalt: Grafiken verschwanden kurz, die Karte wurde kürzer, Safari verlor die Scrollposition. Jetzt gleicht die Karte nur ab, was sich geändert hat – Scrollposition, Eingaben, offene Auswahlen und Grafiken bleiben stehen; ohne Änderung passiert gar nichts. Gilt auch für die Fenster „Bedienen“ und „Funk“.
- Raumsensoren: interne Gerätewerte (Chip-, CPU- und Gerätetemperaturen, z. B. eines Zigbee-Sticks; Diagnose-Entitäten) werden nicht mehr als Raumtemperatur angeboten.
- Text im Raum-Editor: Der Raumwert wird spätestens alle 30 min gesendet (seit 0.12.6).

## 0.12.6
- **Thermostat regelt nach dem eigenen Fühler, obwohl „extern“ eingestellt ist – wird jetzt erkannt und behoben** (Thermostat direkt mit Raumsensor). Typischer Fall: Ein Thermostat fällt auf seinen Fühler am Heizkörper zurück (z. B. 23,6 ° statt Raumwert 19,9 °), Zigbee2MQTT zeigt weiter „remote_temperature“ – das Ventil bleibt zu, der Raum kalt, obwohl HomeRhythm den Raumwert regelmäßig sendet. Den Wert erneut zu senden reicht dann nicht; die Quelle muss neu gesetzt werden.
  - Maßgeblich ist jetzt, was das Thermostat als **Ist** meldet, nicht die Anzeige der Quelle: weicht es ≥ 1 °C vom Raumwert ab (10 Min. lang), stellt HomeRhythm die Quelle erneut auf „extern“ (auch wenn HA das schon anzeigt) und sendet den Raumwert sofort; höchstens alle 15 Min.
  - Meldet das Thermostat selbst „Raumwert fehlt“ (`remote_source_offline`) oder steht es auf `local_temperature`, sofort.
  - Gewertet wird die Abweichung nur bei Thermostaten, die den Raumwert als Ist anzeigen: Sonoff von vornherein, andere, sobald sie es einmal getan haben (kein Fehlalarm bei Geräten, die immer ihren eigenen Fühler anzeigen).
  - Anzeige: rotes Etikett **„misst selbst“** am Raum (UI v2/v3) und unter „Meldungen → Jetzt handeln“, ⚠ in UI v1, Hinweis in der Raumtemperatur-Prüfung mit Anzahl der Zurückstellungen in 24 Std.; Eintrag im HA-Protokoll einmal je Vorfall.
- **Unveränderter Raumwert wird alle 30 statt alle 10 Min. erneut gesendet** – schont Funk und Batterie (ein Befehl brauchte bei schwachem Empfang bis zu 5 Anläufe). Sonoff verwirft den Wert erst nach 2 Std.; Änderungen ab 0,1 °C gehen weiterhin sofort raus.
- Raumwert wird auch gesendet, wenn der Eingang am Thermostat „unbekannt“ ist (z. B. nach Neustart von Zigbee2MQTT) – bisher blieb er dann ungesendet.

## 0.12.5 – Funk: Zeitraum wählbar, Grafik, Werte in Worten, Marken
- **Reiter „Funk“ neu (UI v2 und v3, Einrichtung → Geräte & Funk):**
  - **Zeitraum wählbar:** seit Marke · heute · 24 Std. · 3 Tage · 7 Tage · 30 Tage · eigener (von/bis). Alle Zahlen, Grafik und Tabelle richten sich danach.
  - **Ein Satz statt Rätselzahlen**, z. B. „6 von 6 Sollwerten kamen rechtzeitig an. 2 von 50 Raumtemperaturen fehlten (…). Funk weg bei 5 Thermostaten, zusammen 95 Min.“, dazu vier Kennzahlen.
  - **Grafik:** Standard „Streifen je Thermostat“ (ein Kästchen je Stunde bzw. 3/6 Std. oder Tag: grün alles angekommen, gelb verspätet oder Raumtemperatur fehlte, rot nie angekommen, grau Funk weg); umschaltbar auf „Säulen gesamt“ (Sollwerte je Zeitabschnitt, Linie = Anteil angekommener Raumtemperaturen).
  - **Tabelle in Worten:** Urteil (gut · auffällig · Problem · nichts gesendet), „Sollwerte angekommen: 2 von 2“, „Raumtemperatur übermittelt“, „Langsamste Übernahme“, „Funk weg“, „Zuletzt gehört“; statt „–“ steht der Grund („nichts gesendet“, „kein Raumsensor“). „Was bedeuten die Spalten?“ erklärt jede Spalte.
  - **Einzelheiten** zum gewählten Thermostat mit den Aussetzern im Zeitraum.
- **Marken statt „Zählung neu beginnen“** (UI v2/v3, nur Administratoren): benannte Zeitpunkte wie „Stick gewechselt“. In der Grafik steht dort eine blaue Linie, „seit Marke“ zeigt nur die Zeit danach; es wird nichts gelöscht. Die neueste Marke setzt auch die 24-h-Wertung für das gelbe Zeichen neu an. UI v1 behält „Zählung neu beginnen“.
- **Länger gespeichert:** Stundenwerte 30 Tage (bisher 8), einzelne Ereignisse 7 Tage (bisher 26 Std.). Weiterhin nur Zeiten und Anzahlen.
- Neue Websocket-Befehle `home_rhythm/radio/range` (lesen) und `home_rhythm/radio/mark` (nur Admin).
- Entwurf: „Funk, Entwurf 2“.

## 0.12.4 – UI v3: Spalte „Heute“ zuklappbar, Filter „aktiv“, Grenzen nur bei Bedarf
- **UI v3, rechte Spalte „Heute“ zuklappbar** wie in UI v2: › klappt sie zu einer schmalen Leiste „‹ Heute (Anzahl offener Schaltungen)“ zusammen, die Liste wird breiter; Tippen holt sie zurück. Wird je Gerät gemerkt. Inhalt der Spalte unverändert.
- **UI v3, Filter „Zustand“:** **„aktiv“** zeigt alles, was nach Plan läuft – ausgeblendet werden nur pausierte Räume und pausierte bzw. ruhende Abläufe. Räume mit geschlossenem Ventil, Räume mit Heizung aus und ausgeschaltete Geräte bleiben sichtbar. Der bisherige Filter „aktiv jetzt“ (Gerät heizt / ist offen oder an) heißt jetzt **„heizt / an jetzt“** (in der Vorschau „… dann“). „ohne pausierte“ entfällt (= „aktiv“). Gespeicherte Filter werden umgedeutet. Standard bleibt „alle“.
- **Grenzen „frühestens / spätestens“ nur bei Bedarf** (Ablauf-Editor in UI v2 und v3): ohne Grenze steht unter einer Sonnenzeit nur „+ Grenze“, mit Grenze eine Textzeile „frühestens 16:00 · spätestens 20:00“ mit „ändern“; aufgeklappt die Felder wie bisher mit „fertig“. Bei einem Fehler („frühestens“ nach „spätestens“) bleiben die Felder offen. UI v1 unverändert.
- Entwurf: „UI v3 Feinschliff, Entwurf 1“.

## 0.12.3 – Schaltungen in einer Zeile
- Einfacher Modus: **Einschalten und Ausschalten einer Schaltung stehen nebeneinander** (wie im Entwurf „Mehrfach schalten“ 2); bei schmaler Ansicht (Handy) automatisch untereinander. Gilt auch, wenn das Ausschalten je Tagesart unterschiedlich ist.

## 0.12.2 – Abläufe: mehrere Schaltungen am Tag im einfachen Modus
- **Einfacher Modus, „+ weitere Schaltung (an … aus …)“** je Tagesart: beliebig viele Paare Einschalten + Ausschalten (bei Rollläden „auf … zu …“), z. B. Mo–Fr 07:00 an – 09:00 aus und Sonnenuntergang − 1 Std., frühestens 16:00, an – 23:00 aus. × entfernt eine Schaltung. „wie Mo–Fr“ übernimmt alle Schaltungen. Sobald es mehrere Schaltungen gibt, hat jede Tagesart ihr eigenes Ausschalten.
- Hinweis im Editor, wenn sich Schaltungen heute überschneiden (z. B. im Winter); die Vorschau zeigt, was gilt.
- **Grenzen „frühestens / spätestens“** stehen bei Sonnenzeiten jetzt immer als Felder da (leer = keine Grenze) – der Knopf „+ Grenzen“ entfällt.
- Absicherung berücksichtigt alle Schaltungen einer Tagesart.
- „Erweitert → Einfach“ und **Aus HA übernehmen** erkennen mehrere Ein-/Ausschaltungen am Tag jetzt als Paare und bleiben dadurch öfter „Einfach“.
- Entwurf: „Mehrfach schalten im einfachen Modus, Entwurf 2“.

## 0.12.1 – UI v3: „Heute“ zeigt den Eintrag in der Liste
- **UI v3, „Heute“ rechts:** Antippen eines Eintrags zeigt den Ablauf bzw. Raum links in der Liste – ein Eintrag wird aufgeklappt, bei „Heizung · n Räume“ werden alle betroffenen Räume kurz markiert; zugeklappte Gruppen gehen dafür auf. Bisher stellte das Antippen den Vorschau-Regler auf diese Zeit (in UI v1 bleibt das so).
- **Absicherungen** („… falls nötig“) stehen in UI v3 nicht mehr in „Heute“ und zählen nicht mit.
- Fix UI v3: Wochenansicht eines aufgeklappten Ablaufs zeigt die Wochentage Mo–So (statt der Tagesart in jeder Zeile), heute hervorgehoben.
- Zeitleiste liefert dafür je Heizungs-Eintrag die Räume (`rooms`) und je Schaltpunkt `guard`.

## 0.12.0 – UI v3 (eine Oberfläche) und „Gilt bis“
- **UI v3** neu neben UI v1 und v2 (Umschalter oben): die Liste aus UI v1 (Räume und Abläufe in Zeilen, rechts „Heute“ als Zeitleiste mit Filtern, Tagesinfo und grauen Karten), mit Etiketten aus UI v2 (Funk, Batterie, pausiert, fremd gesteuert …).
  - **⚙ Ansicht ▾**: eingeklappt eine Zeile mit Zusammenfassung und Schnellfilter; aufgeklappt Gruppieren in **3 Ebenen** (keine · Räume/Abläufe · Etage · Art), Filter Art und Zustand (aktiv, von Hand, mit Meldung, ohne pausierte). Abläufe bekommen die Etage ihrer Geräte („mehrere Etagen“ / „ohne Etage“).
  - **Symbol = bedienen**, **Zeile = aufklappen** (Raum: Heute anders, Woche Mo–So, Verlauf 24 h / 3 / 7 Tage; Ablauf: Woche, letzte Einträge).
  - **✎ Bearbeiten** als eigener Modus mit blauer Leiste, Abbrechen und Speichern; darin die Reiter aus UI v2 (Raum: Plan · Regeln · Geräte · Klima · Mehr; Ablauf: Wann · Geräte · Mehr). Neuer Raum / neuer Ablauf öffnen ebenfalls diesen Modus.
  - Reiter **Haus · Einrichtung** (Einrichtung wie UI v2); „+ Raum“, „+ Ablauf“, „Aus HA übernehmen“ unter der Liste.
  - **Gas** als kleiner Knopf „🔥 Gas … m³“ neben „⚙ Ansicht“; antippen = Fenster mit heute (m³ · kWh · €), gestern, Warmwasser, Wärmepreis, 2-Stunden-Balken und Anteil je Raum; **Vergleich über 7 Tage, 30 Tage (je Tag) und 12 Monate (je Monat)** mit dem Zeitraum davor bzw. dem Vorjahr (Summe, Ø, ± %) aus der Langzeit-Statistik. Im aufgeklappten Raum: Gas-Anteil heute.
  - **Einrichtung → Anzeige & Raumkarten → „Oberfläche für alle“** (Admin): welche Oberflächen im Umschalter stehen und welche Standard ist (`home_rhythm/ui/set`). Raumkarten zeigen bei UI v3 die Ansicht von UI v2.
- **„Gilt bis“ beim Bedienen:** Heizung zusätzlich „… Std.“ und „bis Uhrzeit“. Abläufe: nächster / **übernächster** Schaltpunkt (ersetzt „nächsten Schaltpunkt überspringen“), 1 / 2 Std., „… Std.“, „bis Uhrzeit“ – Schaltpunkte bis dahin werden ausgelassen, danach stellt HomeRhythm den Plan wieder her; übersteht Neustarts (`home_rhythm/flow/hold`, ohne Admin wie das Bedienen).
- Entwürfe: „Eine Oberfläche (UI v3), Entwurf 4“, „Haus zeigt alles, Entwurf 2“.

## 0.11.4 – Haus zeigt wieder alles: Räume und Abläufe, Vorschau für alles
- **UI v2, Haus:** Neben den Räumen stehen jetzt auch alle **Abläufe** – wie früher in der Übersicht von UI v1. Je Ablauf: Symbol (= von Hand schalten), Zustand (offen/zu, an/aus), nächster Schritt und Tagesband. Pausierte und ruhende Abläufe blass.
- **Nach Art gruppiert** (Heizung · Rollläden · Licht & Steckdosen · Reaktionen), abschaltbar mit „nach Art gruppieren“ – dann eine Liste. In der Gruppe Heizung bleiben die Etagen als kleine Überschrift.
- **Filter:** Arten (mehrere wählbar) und Zustand: alle · aktiv jetzt · von Hand · mit Meldung · ohne pausierte. Alles je Gerät gemerkt.
- **Vorschau für alles:** In 🕐 Vorschau (Tag, Datum, Uhrzeit, „Angenommen“) zeigen auch die Abläufe den Plan zu diesem Zeitpunkt; Kacheln, die dann anders sind als jetzt, sind blau umrandet („anders als jetzt“). Die Liste rechts zeigt den gewählten Tag mit blauer Linie. Im Kopf: wie viele Rollläden offen bzw. Lichter/Steckdosen an.
- Entwurf: „Haus zeigt alles, Entwurf 2“.

## 0.11.3 – Geteilte Automationen: Hinweis, „In HA öffnen“, zusammen umschalten
- **Hinweis „Home Assistant schaltet noch mit“:** Eine alte Automation, die sich ein umgeschalteter Ablauf mit anderen Geräten teilt, bleibt an, bis alle betroffenen Abläufe umgestellt sind. Wurde der Ablauf in HomeRhythm inzwischen geändert, schaltet HA trotzdem wie bisher – das steht jetzt deutlich beim Vorschlag und unter Meldungen.
- **„In HA öffnen ›“:** Jede alte Automation im Assistenten (auch unter „Bleiben in HA“, „Abschalten empfohlen“, „In HA schon aus“) öffnet mit einem Klick den Automationseditor von Home Assistant. Automationen ohne eigene id führen zur Automationsliste.
- **„Zusammen umschalten“:** Teilt sich ein Vorschlag alte Automationen mit anderen, bietet die Bestätigung an, diese gleich mit umzustellen (fehlende werden dabei angelegt). Dann gehen alle betroffenen alten Automationen sofort aus. Vorschläge auf „später“ oder „bleibt in HA“ bleiben außen vor.

## 0.11.2 – Schalter „aktiv“ statt „an/aus“, sicher bei übernommenen Abläufen
- **UI v2, Abläufe:** Der Schalter an Kachel, Zeile und Ablauf-Seite heißt jetzt **„aktiv“ / „pausiert“** (vorher „an/aus“ – klang nach dem Gerät, gemeint ist der Zeitplan). Das Etikett eines ausgeschalteten Ablaufs heißt „pausiert“.
- **Aus HA übernommen, noch ruhend:** statt des Kästchens der Knopf **„Übernehmen …“** – öffnet die Bestätigung im Assistenten (HomeRhythm aktiv, alte HA-Automationen aus). Etikett „HA schaltet noch“.
- **Aus HA übernommen und live:** Pausieren fragt zuerst **„Zurück zu Home Assistant?“** (alte Automation wieder an). Nur wer ausdrücklich „nur pausieren“ bestätigt, pausiert ohne HA – dann schaltet niemand diese Geräte. So können HomeRhythm und Home Assistant nicht mehr versehentlich beide aus sein.

## 0.11.1 – Einfacher Zeitplan als Standard
- **Einfacher Zeitplan: Ausschalten am selben Vormittag.** Bisher galt jede Aus-/Schließzeit vor 12:00 als „nach Mitternacht“ (Vorabend). Wird in der Zeile vorher am selben Vormittag eingeschaltet (z. B. 06:45 an, 09:00 aus), gilt sie jetzt für denselben Tag. „18:00 an, 00:30 aus“ bleibt Vorabend.
- **„Erweitert → Einfach“ rechnet um,** wenn die Schaltpunkte genau in den einfachen Modus passen – nichts muss neu eingegeben werden. Passt es nicht, steht der Grund in der Rückfrage.
- **Import: einfacher Zeitplan, wo immer es geht.**
  - „Sonnenzeit oder Uhrzeit“ zum Schließen (zwei Auslöser, z. B. „nach Sonnenuntergang, spätestens 23 Uhr“) wird „spätestens 23:00“ mit Absicherung um 23:00 (mit Hinweis).
  - Schaltpunkte mit eigener Bedingung (z. B. nur in der Heißphase) werden ein eigener einfacher Zeitplan mit „Zeitplan gilt nur, wenn …“ („Rollläden OG · Heißphase“), wenn der Rest für sich ein- und ausschaltet.
  - Hinweise stehen nur noch bei dem Vorschlag, zu dem sie gehören.
- Schon angelegte oder umgestellte Vorschläge aus 0.11.0 werden über Typ, Geräte und Bedingung wiedererkannt.

## 0.11.0 – Aus Automationen übernehmen
- **Neuer Assistent „Aus Automationen übernehmen“** (UI v2, nur Administratoren): liest die vorhandenen Home-Assistant-Automationen und schlägt HomeRhythm-Abläufe vor. Start über **Abläufe → „📥 Aus HA übernehmen · n offen“** oder **Einrichtung → Sichern & Aufräumen**.
- **Nach Geräten statt nach Automationen:** Alle Schaltungen eines Geräts (Zeit, Tage, Bedingung, Aktion) bilden einen Vorschlag – aus „06:45 / 08:30 / 10:30 / abends“ für dieselben Rollläden wird ein Zeitplan, eine Sammel-Automation „alles um 23 Uhr aus“ verteilt sich auf die passenden Abläufe. Einfacher Zeitplan, wo er genau gleich schaltet, sonst „Erweitert“.
- **Übernommen werden:** Uhrzeit- und Sonnen-Auslöser, Zustands-/Messwert-/Geräte-Auslöser (→ Reaktion), Rollläden auf/zu/Position, Licht/Schalter/Helfer an/aus/umschalten, Warten, Blinken (→ Warnblinken), Bedingungen Arbeitstag (Workday), Wochentag, Urlaub, Jahreszeit, Sonne, Zustand/Messwert, verschachtelt mit und/oder; eine Automation, die eine andere startet, und Hilfsschalter-Ketten. „Workday an“ wird exakt in Tagesarten umgerechnet (HA kennt keinen „Urlaub zu Hause“), „nach Sonnenuntergang, vor Sonnenaufgang“ richtig als ODER (dunkel).
- **Bleibt in HA – mit Grund:** Templates, Wenn/Dann, Auswahl, Skripte, MQTT, Benachrichtigungen, Szenen, Blueprints. Automationen, die die Heizung steuern, stehen unter „Abschalten empfohlen“.
- **Einzeln und nach und nach:** je Vorschlag *Anlegen (ruht)* → *Umschalten* (HomeRhythm an, alte Automationen aus) → *Zurück zu HA* jederzeit; dazu *Später* und *Bleibt in HA*. Alte Automationen werden **ausgeschaltet, nie gelöscht**; die automations.yaml wird nicht verändert. Sammel-Automationen gehen erst aus, wenn alle betroffenen Abläufe live sind („wartet auf …“).
- **Wird HomeRhythm entfernt,** gehen die vom Assistenten ausgeschalteten Automationen automatisch wieder an.
- **7-Tage-Vergleich** HA ↔ HomeRhythm vor dem Umschalten (Reaktionen: Vergleich des Aufbaus), **Hinweise** (z. B. Zeit nach Mitternacht mit Wochentag = Vorabend, Zwischenwert wird sofort überschrieben, Rollladen wird nie geschlossen), **Zusammenlegen?** (gleiche Reaktionen, doppelte Blueprints, ähnliche Auslöser) und **„gibt es schon“**, wenn ein vorhandener Ablauf dieselben Geräte schaltet.
- **Meldungen** nach dem Umschalten: 2 Tage ohne Fehler bzw. sofort bei einem Fehler (mit „Zurück zu HA“). **„Heute“** in Haus und Abläufe zeigt, was Home Assistant noch selbst schaltet (Etikett „aus HA“, Filter „🏠 HA“ zum Ausblenden).
- **UI v2, Zeilen:** Raum- und Ablauf-Zeilen richten sich nach der Breite der Liste (mit HA-Menü und „Heute“ offen auf dem iPad): ab mittlerer Breite zweizeilig, der Name hat Vorrang, das Etikett steht unter dem Namen; „Heute“ rechts bei mittlerer Kartenbreite 260 statt 300 px.

## 0.10.2 – Hinweise mit Augenmaß, Verlauf 3/7 Tage, neuer Raum als Seite
- **Hinweis „fremd gesteuert“ unterscheidet jetzt Zeitplan und Hand:** Stellt sich ein Thermostat an mindestens 3 Tagen etwa zur gleichen Zeit auf **denselben Wert**, ohne dass Home Assistant es war, bleibt es ein Hinweis („vermutlich ein Zeitplan …“, jetzt mit dem Wert). Wird dagegen mit **wechselnden Werten** am Gerät gedreht, ist das normales Bedienen von Hand – dann gibt es nur noch einen leisen **Tipp** unter „Ansehen“ („wird gegen 14:30 von Hand verstellt – passt der Plan?“), kein Etikett „fremd gesteuert“ mehr. Wechsel auf „auto“ zählen hier nicht mit (dafür gibt es seit 0.10.0 die eigene Meldung).
- **Text passend zur Art:** Die Fritz!Box wird nur noch bei FRITZ!DECT-Thermostaten genannt; sonst „im Thermostat (Wochenplan) oder in einem System außerhalb von Home Assistant“.
- **Lange Hand-Änderung:** Liegt eine Hand-Änderung seit mindestens 3 Stunden über dem Plan (wärmer oder heizt statt aus), zeigt UI v2 das unter „Ansehen“ und auf der Raum-Seite – mit Knopf „Zurück zum Plan“. HomeRhythm schaltet dabei nichts selbst.
- **UI v2 – Raum:** Umschalter **gestern–morgen · 3 Tage · 7 Tage** am Zeitband (Ist, Soll und Heizzeiten aus dem HA-Verlauf, mit geheizten Stunden; Wahl je Gerät gemerkt). Im Reiter Geräte wieder der **Ventil-Zustand** je Thermostat (heizt/zu, % der letzten Stunde).
- **UI v2 – Abläufe:** ⧉ „auch in …“ auf Kachel und Zeile, wenn Geräte auch in einem anderen Ablauf stecken. Die blaue **Vorschau-Linie** erscheint jetzt auch im Zeitband eines Ablaufs.
- **UI v2 – Haus:** „Wärme aus Gas ≈ … ct/kWh“ in der Gas-Zeile (Gaspreis ÷ Wirkungsgrad).
- **UI v2 – Neuer Raum als Seite:** „+ Raum“ (Raumliste und Einrichtung → Räume anlegen) öffnet eine Seite mit Name, Bereich und Thermostaten statt des Fensters aus UI v1; „Anlegen“ öffnet danach die Raum-Seite mit allen Reitern.

## 0.10.1 – „Heute“ im Haus
- **UI v2 – Haus:** Rechts statt „Als Nächstes“ jetzt **„Heute“** mit allen Schaltungen des Tages – Heizung, Rollläden, Licht und Reaktionen zusammen, Linie „jetzt“, erledigte abgehakt (✓, Fehler ✗). **Erledigtes ausblendbar** („▸ 12 heute schon erledigt“ / „▾ ausblenden“), Filter Alle · Heizung · Rollläden · Licht · Reaktionen – beides je Gerät gemerkt. Eintrag antippen öffnet den Raum bzw. Ablauf. In der 🕐 Vorschau zeigt die Liste den gewählten Tag mit blauer Linie.
- **Rechte Spalte zusammenklappbar** im Haus und in den Abläufen (› oben rechts; eingeklappt ein schmaler Streifen „‹ Heute“) – mehr Platz für Kacheln oder Zeilen. Je Ansicht und Gerät gemerkt.

## 0.10.0 – UI v1 | UI v2
- **Neu: Umschalter „UI v1 | UI v2“** oben in der Karte. Die Wahl merkt sich jedes Gerät/jeder Browser; Karten-Option `ui: v1` oder `ui: v2`. Standard: UI v2.
- **UI v1** ist die bisherige Karte, unverändert.
- **UI v2** (eigene Datei `www/home-rhythm-v2.js`, wird bei Bedarf nachgeladen): gegliedert nach Raum und Zeit – Haus · Räume · Abläufe · Einrichtung. **Haus** mit Kacheln oder Zeilen, Tagesband je Raum, „Meldungen“ (Jetzt handeln · Ansehen · Aufräumen), ein Wort-Etikett je Raum, Filter, Etagen zuklappbar, „Als Nächstes“, Hand-Etikett mit ✕, Symbol = Bedien-Fenster. Nicht-Administratoren sehen alles und können bedienen, aber keine Einstellungen ändern.
- **UI v2 – Räume:** Raumliste links (Etagen, 🔥, Etikett, Ist), rechts der Raum mit „Bedienen“, Ist/Soll/Stufe und Grund. **Zeitband gestern bis morgen** (Handy: ±12 Stunden): Soll-Stufen aus dem Plan, Ist-Linie und „heizt“ aus dem HA-Verlauf, Punkte für Änderungen von außen und von Hand; Abschnitt oder Punkt antippen erklärt ihn. Darunter die geheizten Stunden (24 h, heute). **Reiter Plan:** Stufen-Temperaturen mit −/+, Wochenbalken Mo–Fr · Samstag · So/Feiertag, Abschnitt antippen zum Ändern (von, bis, Stufe, löschen; im Zeitband gestrichelt), Lücke antippen für einen neuen Abschnitt, „= Mo–Fr“, Stufe außerhalb der Zeiten. **Gesammelt speichern** (Leiste „Geändert · Verwerfen · Speichern“). **Reiter Regeln** (Raumregeln, Hand-Änderung, Party-Raum), **Geräte** (Art, Thermostate mit Rolle und ±, Raumtemperatur und Korrektur, Bedienteile, Luftfeuchte), **Klima** (bei Klimaanlage: Wärmequelle, COP, Kühlen) und **Mehr** (Funk je Thermostat, Name, Bereich, steuern an/aus, Raum entfernen, „Von außen geändert“) – dieselben Felder wie im Raum-Editor von UI v1, alles zusammen mit dem Plan über eine Leiste speichern. Während einer Eingabe wartet die Karte mit dem Neuzeichnen, bis das Feld verlassen wird.
- **UI v2 – Haus:** „Modi ▾“ (Jahreszeit, Urlaub, Ereignis, Anlass – wie in UI v1) und „🕐 Vorschau“ (Tag, Uhrzeit, Angenommen): Kacheln, Zeilen, Symbole (voraussichtlich heizen), „Als Nächstes“ und alle Zeitbänder zeigen den gewählten Zeitpunkt mit blauer Linie, der Titel die angenommenen Modi; zuklappen = zurück auf jetzt. Kalender-Symbol als HA-Symbol (das Emoji zeigt auf Apple/Android ein festes Datum). Im Zeitband der Raum-Seite gilt für den gewählten Plan-Abschnitt die Tagesart wie im Plan (Feiertag = So/Feiertag).
- **UI v2 – Abläufe:** Übersicht mit Zeitplänen und Reaktionen (Kacheln/Zeilen, Symbol = von Hand schalten, Schalter an/aus, Tagesband mit Schaltpunkten, „zuletzt ✓/✗“), „↕ Reihenfolge“, „+ Ablauf“ (Vorlagen), Seitenleiste „Heute“ mit allen Schaltpunkten. Ablauf-Seite: Liste links, Kopf mit Bedienen, „Jetzt wie geplant“, „Nächsten überspringen“ bzw. „Jetzt testen“; **Zeitband je Gerät** gestern bis morgen (Vergangenheit aus dem HA-Verlauf, Zukunft aus dem Plan, Schaltpunkte mit ✓/✗); Reiter **Wann** (einfach/erweitert, bestimmte Tage, gilt nur wenn, Vorschau) bzw. **Auslöser & Schritte**, **Geräte**, **Mehr** (Symbol, Name, Art, Taster & HA-Schalter, als HA-Automation, Kopieren, Löschen, Protokoll) – dieselben Felder wie im Ablauf-Editor von UI v1, gesammelt speichern. Neue Abläufe öffnen in UI v2 als Seite statt als Fenster.
- **UI v2 – Einrichtung:** Bereiche Räume anlegen · Hausmodi & Voraussetzungen · Stufen · Energie & Gas · Geräte & Funk · Anzeige & Raumkarten · Sichern & Aufräumen (Inhalte wie in UI v1: Voraussetzungen anlegen/übernehmen, Stufen, Geräteliste, Funk, Export/Import, ausgeblendete Hinweise). **Energie & Gas direkt in der Karte** (Gas-Sensoren, kWh je m³, Preise, Wirkungsgrad, Außentemperatur, Jahreszeit-Grenzen) mit gesammeltem Speichern – neuer Befehl `home_rhythm/energy/save` (nur Admins, gleiches Schema wie der Optionen-Dialog). Start-Reiter je Gerät wählbar. Meldungen führen direkt in den passenden Bereich; „Voraussetzungen fehlen“ mit deutschen Namen.
- **UI v2 – Raumkarten und Knöpfe:** Standard und Kompakt zeigen die Kachel aus UI v2 (Ist → Soll, Stufe, „bis … dann …“, Tagesband; Kompakt ohne Band), darunter −/+ und die Schnellwahl. Der Knopf (`layout: knopf`) behält Form und Größe, zeigt aber „Ist → Soll · bis … → Stufe“ und ein Wort-Etikett statt Zeichen. Symbol = Bedien-Fenster, Fläche = `navigation_path` oder Bedien-Fenster. Raumkarten folgen der Wahl UI v1/v2 auf dem Gerät; die Karten-Option `ui: v1` oder `ui: v2` hat Vorrang (z. B. für HomeCockpit).
- **Behoben: „[object Object]“ nach kurzer Unterbrechung** (z. B. HA-App aus dem Hintergrund, WLAN-Wechsel, HA-Neustart). Die Karte behält bei einem Ausfall die letzten Daten, lädt nach 5 s/15 s/30 s/jede Minute, sobald die Verbindung wieder steht und sobald die Seite wieder sichtbar ist, selbst neu. Abfragen haben eine Zeitgrenze (vorher konnte eine nie beantwortete Abfrage das Nachladen dauerhaft blockieren). Fehlermeldungen sind überall lesbar; der Raumknopf zeigt kurz „keine Verbindung …“. Betrifft UI v1 und UI v2.
- **Gas (neu):** In den Optionen (Energie) „Gasverbrauch Heizung“, „Gasverbrauch Warmwasser“ (freiwillig) und „kWh je m³“. UI v2 zeigt im Haus „Gas heute · ≈ kWh · €“ und „gestern“, unter „Als Nächstes“ Balken je 2 Stunden, im Raum den geschätzten Anteil nach Heizzeit. Die Werte kommen aus der Langzeit-Statistik von HA – Tageszähler, die (auch verspätet) auf 0 springen, werden richtig weitergezählt. Sensor ohne Zustandsklasse total/total_increasing oder mit falscher Einheit: „Sensor prüfen ⚠“.
- **Thermostat auf „auto“ (eigener Wochenplan im Gerät):** Bei der Art „Thermostat direkt“ ist ein Sollwert-Wechsel im Gerätemodus „auto“ keine Hand-Änderung mehr. HomeRhythm stellt das Thermostat einmal zurück auf „Heizen“ und sendet seinen Sollwert (vermerkt unter „Von außen geändert“). Nach dem 3. Mal in 24 h hört es auf (kein Hin und Her mit App/Automation) und meldet es. Je Raum abschaltbar: Geräte → „Thermostat-Modus nicht ändern“. FRITZ!DECT, Better Thermostat und andere Regel-Integrationen unverändert.
- **Verknüpfte Tage im Plan:** Samstag „wie Mo–Fr“, Sonntag/Feiertag „wie Mo–Fr“ oder „wie Samstag“ – ändert sich die Vorlage, ziehen die verknüpften Tage mit. Gespeichert wird zusätzlich die Kopie (läuft auch nach einem Zurückspielen auf 0.9.x). Wird ein verknüpfter Tag selbst geändert (z. B. in UI v1), löst sich die Verknüpfung.
- `home_rhythm/state`: Hand-Änderung mit Beginn (`manual.since`).
- Raumkarten und Knöpfe im Dashboard zeigen vorerst UI v1.

## 0.9.17 – Funk-Zuverlässigkeit
- **Neuer Reiter „Funk“:** alle Thermostate in einer Liste, auffällige oben – wie viele Befehle (Sollwert/Modus)
  rechtzeitig ankamen, wie viele Raumwerte ankamen, längste Verzögerung, wie oft und wie lange „nicht erreichbar“,
  zuletzt gemeldet. Zeile antippen öffnet das Fenster „Funk“ des Thermostats.
- **Fenster „Funk“ je Thermostat** (auch über „📶 Funk …“ im aufgeklappten Raum): Urteil (zuverlässig / auffällig /
  hängt), Zahlen, ein Band über 24 Stunden (ok, verspätet, nicht übernommen, nicht erreichbar), Ereignisse mit
  Uhrzeit, „Warum gelb/rot?“ und eine 7-Tage-Ansicht (Anteil je Tag) – damit sieht man z. B. nach einem Umbau des
  Zigbee-Netzes, ob es besser wird.
- **Gelbes ⚠ am Raum**, wenn der Funk in den letzten 24 Stunden auffällig war: ein Befehl kam erst nach über
  5 Minuten (FRITZ!DECT 20 Minuten) oder gar nicht an, das Gerät war 3× oder öfter nicht erreichbar oder weniger als
  80 % der Raumwerte kamen an. Das rote ⚠ „übernimmt den Sollwert nicht“ aus 0.9.16 bleibt unverändert und hat Vorrang.
  Ohne Auffälligkeit zeigt die Standardansicht nichts Neues.
- **Zähler 📶 in der Übersicht** (z. B. „📶 5/7“ = 5 von 7 Thermostaten zuverlässig); antippen zeigt die auffälligen.
  Über ⚙ ausblendbar.
- **„Zählung neu beginnen“** (nur Administratoren), z. B. nach dem Wechsel des Zigbee-Sticks: danach zählt nur, was
  ab der vollen Stunde passiert; „Wieder alles zeigen“ hebt das auf. Die 7-Tage-Ansicht behält die alten Tage.
- **Lücken aus 0.9.16 geschlossen:** War ein Gerät zwischendurch kurz „nicht erreichbar“, begann die Zählung „seit“
  von vorn – jetzt bleibt es derselbe Vorfall, und der Wert wird sofort erneut gesendet. Kommt ein eigener, schon
  überholter Befehl verspätet an (Zigbee2MQTT liefert gescheiterte Befehle teils bis zu einer Stunde später), gilt
  das nicht mehr als Hand-Änderung; der Plan wird erneut gesendet. Echte Änderungen am Gerät bleiben Hand-Änderungen.
- Die Zählung übersteht Neustarts (gespeichert je Stunde, 7 Tage). In den ersten 5 Minuten nach dem Start von Home
  Assistant zählt „nicht erreichbar“ nicht (dann sind alle Geräte kurz weg).
- `home_rhythm/state` liefert je Thermostat `radio`, `home_rhythm/rooms` zusätzlich `radio_warn`; neuer Befehl
  `home_rhythm/radio/reset`. „Funk“ ist als Start-Reiter wählbar.
- Release-Titel heißt jetzt „HomeRhythm <Version>“ (bisher „Home Rhythm“).

## 0.9.16 – Thermostat übernimmt nicht
- **Rotes ⚠ am Raum, wenn ein Thermostat den gesendeten Sollwert nicht übernimmt** – erst nach 5 Minuten
  (FRITZ!DECT: 20 Minuten, die wachen nur alle paar Minuten auf), sonst ist nichts zu sehen. Typische Ursache ist
  Funk: Reichweite zum nächsten Zigbee-Router, Batterie, überlastetes Netz. Bisher zeigte die Karte in diesem Fall
  einfach den Plan-Wert, und man merkte nicht, dass das Gerät weiter mit dem alten Wert heizte.
- Antippen klappt den Raum auf: „… übernimmt den Sollwert nicht – seit 23:01, 3 Versuche. Gesendet 19,0 °C, das
  Gerät meldet 21,0 °C.“ Das ⚠ steht in der Heizungsliste, in der Raumkarte und im Raumknopf; die Kopfzeile zählt
  den Raum unter „auffällig“ (dann rot). Wechselt der Plan, während das Gerät noch nicht reagiert, zählt „seit“ weiter.
- Einmal pro Vorfall eine Warnung im Home-Assistant-Protokoll, eine Info, sobald das Gerät den Wert übernommen hat.
- `home_rhythm/rooms` (leichte Raumliste, z. B. für HomeCockpit) liefert dazu `not_taken`.
- **Raumsymbol zeigt immer den Heizzustand** (🔥 heizt, 💤 Leerlauf, ⏻ aus) – auch bei einer Hand-Änderung. Die Hand
  steht weiter im Text daneben („Hand ✕“, „✋ bis …“). Bisher verdeckte ✋ das 🔥.

## 0.9.15 – Grenzen an Sonnenzeiten
- **„frühestens“ und „spätestens“ an jeder Sonnenzeit** im einfachen Zeitplan – beim Öffnen/Einschalten und beim
  Schließen/Ausschalten, für Rollläden, Licht und Steckdosen und an bestimmten Tagen. Beispiel: „Sonnenuntergang
  + 1 Std., nicht vor 18:00, spätestens 23:00“. Liegt die Sonnenzeit vor „frühestens“, wird zu dieser Uhrzeit
  geschaltet (nicht gar nicht). Bisher bot der Editor beim Öffnen nur „frühestens“ und beim Schließen nur
  „spätestens“; die Ausführung konnte beides schon.
- Knopf **„+ Grenzen“** neben dem Versatz; sind Grenzen gesetzt, zeigt er sie („18:00 – 23:00 ✎“). „heute ≈ …“
  nennt, welche Grenze heute greift.
- **Jahresband** unter einer Sonnenzeit mit Grenzen: an welchen Tagen welche Grenze greift („frühestens 18:00 greift
  ca. 27.10.–27.1.“, „spätestens 23:00 greift nie“), aufklappbar zum Jahresverlauf. Die Sonnenzeiten fürs ganze Jahr
  kommen mit der Editor-Vorschau (`sun_year`, Standort von Home Assistant).
- Zusammenfassung des Zeitplans nennt die Grenzen („zu: Sonnenuntergang +1 Std. (18:00–23:00)“).
- **Absicherung** sagt, ob sie gilt – und wenn nicht, warum (z. B. „ohne ‚spätestens‘ kann die Sonnenzeit später sein“).
- **Hinweis „Art passt nicht zu den Thermostaten“** – z. B. Art „FRITZ!DECT“, aber das Thermostat ist ein
  Zigbee-Gerät (typisch nach einem Tausch). Im Raum mit Knopf „Auf … umstellen“ und „ist gewollt“; im Raum-Editor
  als Hinweis. Neuer WebSocket `home_rhythm/room/kind` (nur Admins). Nur eindeutige Fälle, „andere
  Regel-Integration“ wird nicht beanstandet.
- Anzeigename **HomeRhythm** (Integration, HACS, Karte, Texte). Domain `home_rhythm`, Entitäts-IDs, Gerätename
  und die Namen bereits angelegter HA-Automationen bleiben. Links in `manifest.json` auf `think-now-ideas/HomeRhythm`.
- Prüf-Action „Prüfen“ führt jetzt auch alle Tests aus (pytest, Karte in Chromium).

## 0.9.14 – neutraler Beispielpfad
- README und Test nennen als Beispiel für `navigation_path` den neutralen Pfad `/mein-dashboard/kueche`. Keine Funktionsänderung.

## 0.9.13 – Raumkarte für HomeCockpit
- **`area:` statt `room:`** – die Karte sucht den Home-Rhythm-Raum mit diesem Bereich (bei mehreren den ersten);
  `room:` hat Vorrang. Ohne passenden Raum nur eine kleine Zeile „kein Home-Rhythm-Raum“ statt Fehlerkasten.
  Grafischer Editor: „Raum wählen über“ Raum oder Bereich (beim Umschalten wird umgerechnet).
- **`layout: knopf`** – Raumknopf für Etagenseiten, eine Zeile wie eine HA-Kachel: rundes Symbol, eingefärbt nach
  Zustand (gleiche Logik wie in der Übersicht), Name mit ★ ⚠ 🔋, darunter „Ist · Soll“ / „· aus“ / „· ✋ bis …“.
  Symbol → Bedien-Fenster; Fläche → `navigation_path` (pushState + `location-changed`), ohne Pfad ebenfalls das
  Fenster. Optionen `name:`, `icon:` (mdi). Nicht erreichbar: Ist/Soll bleiben, dazu ⚠. Im Fenster entfällt
  „Raum öffnen ›“ beim Knopf ohne Pfad (mit Pfad führt es dorthin).
- **Größen für Abschnitts-Ansichten:** `getGridOptions()` – Knopf 6×1 (min. 3 Spalten); Kompakt, Standard und
  Tablet 12 Spalten (wie bisher, min. 6) mit automatischer Höhe; ganze Ansicht volle Breite.
- **Fenster liegen sicher oben:** Bedien-Fenster, „Heute anders“ und die Editoren sind jetzt `<dialog>` mit
  `showModal()` (Browser-„Top Layer“) – über der HA-Kopfleiste, nicht mehr von Abschnitten oder dem Bearbeiten-Modus
  abgeschnitten. Inhalt unverändert. Esc schließt das Bedien-Fenster (verwirft wie ✕), die Editoren nicht.
  „Gerät ⤴“ schließt das Bedien-Fenster, bevor sich das HA-Fenster öffnet (es läge sonst dahinter).
- **Ein gemeinsamer Speicher je Seite:** alle Karten teilen eine Abfrage `home_rhythm/state` und ein Abo; mehrere
  Meldungen kurz hintereinander lösen eine Abfrage aus. Die letzte Karte, die verschwindet, beendet das Abo.
- **Neu: `home_rhythm/subscribe`** (auch ohne Admin) – Nicht-Admins sehen Änderungen jetzt sofort statt erst nach
  30 Sekunden.
- **Neu: `home_rhythm/rooms`** (auch ohne Admin) – leichte Raumliste für andere Karten: id, name, area_id, enabled,
  climate_entities, ac_entities, room_temp_entities + room_temp_source, ist, soll, hvac_mode, level, level_name,
  manual_until, unavailable.
- Erste Veröffentlichung auf GitHub: Beispielnamen neutral; die feste Vorgabe alter Helfer-Entitäten für Einrichtungen
  bis 0.8.2 ist entfernt (bestehende Einrichtungen haben die Werte längst gespeichert).
- Unverändert: Übersicht, Heizung & Klima, Abläufe, Inhalt des Bedien-Fensters, Heizungslogik (engine.py).
- Tests: `test_rooms_0913.py` (Abfrage, Hand, Nicht-Admin, Abo), `test_card_0913.py` (area-Auflösung, Knopf,
  Klicks, Fenster über der Kopfleiste, gemeinsamer Speicher – mit Playwright).

## 0.9.12 – Kompakter Kopf, Bedien-Fenster
- **Übersicht, Kopf in einer Zeile:** Plan, Hausmodi als Pillen (brechen nicht um, „mehr ⌄“ wie bisher) und rechts
  Zähler 🔥 heizen · ❄ Klima · ✋ Hand · ★ Sondertag · 🔋 · 📡 · ⚠. Antippen öffnet eine kleine Liste darunter; jede
  Zeile führt zum Raum, Ablauf oder Gerät, oben „In Geräte zeigen“ bzw. „Zur Heizung“. ⚙ sammelt die Schalter, welche
  Hinweise angezeigt werden.
- **„🕐 Vorschau“** klappt Tag, Uhrzeit und „Angenommen“ auf und zu. Ob sie offen ist, wird gemerkt; die Zeit startet
  immer bei „jetzt“, Zuklappen setzt alles auf jetzt zurück.
- **Zeilen wie in den Reitern:** Räume mit Symbol · Name (★ ⚠ 🔋) · Ist · Soll · Stufe + Grund; Abläufe mit Symbol ·
  Name + Geräte · Zustand · nächster Schaltpunkt + Tagesbalken mit Markierung. Zeile antippen öffnet den Raum bzw.
  Ablauf im passenden Reiter und klappt ihn auf.
- **Bedien-Fenster** über das Symbol am Zeilenanfang – gleich in Übersicht, Heizung & Klima und Abläufe:
  - Raum: Temperatur −/+ (0,5°), Stufen inkl. Booster und aus, „gilt bis“ (nächster Wechsel, 1 Std., 2 Std., heute
    ganztägig, morgen 06:00), „Zurück zum Plan“, „Raum öffnen ›“. Links „Gerät ⤴“ öffnen das Fenster von Home
    Assistant; nicht erreichbare Geräte stehen oben. Läuft über dieselbe Funktion wie die Raumkarte, geht also auch
    ohne Admin-Rechte.
  - Ablauf: alle an/aus bzw. öffnen/schließen oder jedes Gerät einzeln, Gerätenamen öffnen das HA-Fenster,
    „nächsten Schaltpunkt überspringen“, „Jetzt wie geplant setzen“. Ersetzt die Leiste unter der Zeile.
  - **Alles im Fenster ist ein Entwurf:** „Übernehmen“ schaltet, ✕, „Abbrechen“ oder ein Tipp daneben verwirft.
  - Auf dem Handy bildschirmfüllend.
- Alle Einstellungen in Heizung & Klima und Abläufe bleiben unverändert; nur das Symbol öffnet jetzt das neue Fenster.

## 0.9.11.1 – Regler reagiert sofort, Symbole
- Übersicht: Der ganze Tag wird einmal in Viertelstunden geladen (`home_rhythm/day_states`) – beim Ziehen des Reglers
  ändern sich Räume, Abläufe und die Linie „gewählt“ sofort, ohne Rückfrage an Home Assistant.
- Symbole je Raum wie früher: jetzt 🔥 heizt · 💤 Leerlauf · ⏻ aus · ✋ Hand · ⚠ nicht erreichbar; zu anderen Zeiten
  laut Plan 🔥 warm · 💤 Absenkung · 🌙 Nacht · 🧳 Urlaub. Abläufe: 💡 an, 🔼 offen, 🔽 zu. Kurze Legende darunter.

## 0.9.11 – Übersicht mit Zeitregler, Geräteliste
- **Übersicht:** Tag wählen (wie bisher) und neu einen **Uhrzeit-Regler** (Viertelstunden, ±1 Std., „jetzt“). Links stehen die
  Räume nach Etagen (zuklappbar, gemerkt) mit Stufe, Soll und „bis … dann …“ zu dieser Zeit sowie die Abläufe
  („inaktive zeigen“ an/aus, gemerkt). Rechts der Tagesablauf wie bisher (erledigt ✓, „jetzt“) plus gestrichelte
  Linie „gewählt“; antippen stellt den Regler.
- **„Angenommen“** für Heizung und Abläufe zusammen, frei kombinierbar: Jahreszeit, Urlaub, Anwesenheit, Ereignis,
  Weihnachten, Feiertag. Die Tagesart ergibt sich aus dem gewählten Tag. Gelber Rahmen + „Vorschau – es wird nichts
  geschaltet“. Ersetzt die Leiste „Simulieren“ im Reiter Abläufe.
- Kopfzeile: Hinweise „🔋 Batterie schwach“ und neu „📡 nicht erreichbar“ einzeln abschaltbar; Antippen öffnet die
  Geräteliste schon gefiltert.
- **Geräte:** Suche; Filter nach Zustand (Probleme, Batterie, nicht erreichbar), Art (Thermostate, Sensoren,
  Bedienteile & Taster, Geräte der Abläufe) und Verwendung; unter jedem Gerät Schilder, **wofür** Home Rhythm es
  benutzt (Heizung: Raum + Rolle wie Thermostat, Raumsensor, Bedienteil; Abläufe inkl. Taster und Reaktionen;
  Außentemperatur) – antippen öffnet die Stelle. Etagen und Räume zuklappbar (zugeklappt mit Zählern und ⚠),
  Spalten Batterie / Erreichbarkeit / Luftfeuchte an/aus, **„nicht verwendete ausblenden“**. Alles wird gemerkt.
  Gewählte Raumsensoren aus anderen Bereichen und Taster der Zeitpläne erscheinen jetzt auch in der Liste.
- Korrektur: „von Hand … – bis 23:00 (nächster Schaltpunkt)“ erschien auch, wenn der Zeitplan gerade nicht gilt.
  „Nächster Schaltpunkt“ berücksichtigt jetzt überall „Zeitplan gilt“.

## 0.9.10 – Editor aufklappbar, Wochenwahl
- **Abschnitte zum Aufklappen** im Zeitplan-Editor: Geräte, Zeiten je Tagesart (bzw. Schaltpunkte), Bestimmte Tage,
  Zeitplan gilt, Taster & HA-Schalter. Zugeklappt zeigt jeder Abschnitt eine Zeile Zusammenfassung; „alle auf-/zuklappen“.
  Der Browser merkt sich, was zugeklappt ist (gilt für alle Zeitpläne).
- **Wochenvorschau mit Wochenwahl:** ‹ › wochenweise, „diese Woche“, Datum wählen; „Springen zu“ Beginn/Ende des
  Zeitraums und die bestimmten Tage (z. B. Heiligabend). Der rote „jetzt“-Strich nur in der aktuellen Woche.

## 0.9.9.1 – Darstellung
- Editor in zwei Spalten wie im Entwurf: rechts Taster, „In HA anlegen“ und die Wochenvorschau.
- Ausgeschaltete Abläufe (Haken „aktiv“ weg) sind in der Liste deutlich zurückgenommen (blass, grau, „· aus“).

## 0.9.9 – Zeitraum, bestimmte Tage, Taster
- **Zeitplan gilt: „nur von … bis …“** – jedes Jahr, von 0:00 am ersten bis 23:59 am letzten Tag, auch über den
  Jahreswechsel (z. B. 28.11.–6.1.). Dasselbe als Bedingung **„Datum zwischen …“** in eigenen Bedingungen.
- **Schaltzeiten nach Mitternacht** zählen jetzt auch bei „Zeitplan gilt“ zum Vortag: „aus um 01:00“ läuft nach dem
  letzten Tag eines Zeitraums noch (gilt auch für Jahreszeit, Weihnachten usw.).
- **Bestimmte Tage** im einfachen Modus: jedes Jahr am selben Datum eigene Zeiten (Ein-/Ausschalten „wie sonst“,
  Uhrzeit, Sonne, gar nicht), z. B. Heiligabend 15:00–02:00, Silvester bis 03:00. Gehen allen Tagesarten vor;
  die normale Zeit und die Absicherung fallen an diesen Tagen weg. Warnung, wenn ein Tag außerhalb des Zeitraums liegt.
  Im erweiterten Modus: Tage „bestimmte Tage“ (TT.MM.) und „außer …“.
- **Taster je Zeitplan:** Gerät wählen oder „Taste drücken zum Erkennen“ (20 s auf alle Taster hören), eine Taste
  (mind. eins an → alle aus, sonst alle an) oder eigene Tasten für an/aus. Schaltet alle Geräte gemeinsam wie von
  Hand; der Plan läuft danach weiter. Optional „nach 30 min … 4 Std. wieder aus“ (übersteht einen Neustart; entfällt,
  wenn der Plan vorher selbst schaltet) und „nur wenn der Zeitplan gilt“.
- **Schalter in Home Assistant je Zeitplan** (optional): `switch.home_rhythm_<name>`, an = mindestens ein Gerät an;
  Schalten wirkt wie der Taster.
- In der Liste: Chip „✋ Taster … – bis …“, solange von Hand geschaltet ist (auch nach der Schnellbedienung).
- „In HA anlegen“: Zeitraum und bestimmte Tage werden als Template-Bedingung übertragen.

## 0.9.8.1 – gelöschte Thermostate
- Fehler: Ein in Home Assistant gelöschtes Thermostat (z. B. Better Thermostat nach dem Umstieg auf Sonoff) blieb im
  Raum eingetragen und war im Raum-Editor unsichtbar – man konnte es nicht abwählen. Jetzt steht es dort als
  „… (in Home Assistant gelöscht)“ und lässt sich abhaken. Hinweis im Raum: „gibt es nicht mehr – Haken entfernen“;
  keine irreführende Meldung „kein Eingang für externe Temperatur“ und kein veralteter Ventil-Zustand mehr.

## 0.9.8 – Raumkarte fürs Dashboard
- Die Karte kann jetzt **einen einzelnen Raum** zeigen: `room: <raum-id>` (oder im visuellen Editor „Raum“ wählen).
  Ohne `room` bleibt alles wie bisher.
- Drei Größen (`layout`): **Kompakt** (eine Zeile), **Standard**, **Groß (Tablet)** mit großen Tasten und Tagesverlauf.
- **+ / −** (0,5 oder 1 °C, `step`): Hand-Änderung für den Raum; mehrere Tipper hintereinander werden zu einem Befehl.
- **Symbol antippen** öffnet wie bisher die Thermostat-Steuerung (Auswahl bei mehreren Thermostaten),
  **Name antippen** klappt den Raum wie in der vollen Ansicht auf.
- **Schnellwahl einstellbar** (`quick`, Reihenfolge im Editor): jede Stufe „… bis wann?“ (nächster Wechsel, 1 / 2 Std.,
  heute ganztägig, morgen früh, Uhrzeit), Booster 1 Std., Heute … (Ausnahme-Fenster), Aus … bis wann.
- **Bedienen dürfen alle Benutzer** (neuer Websocket `home_rhythm/room/manual`, nur Hand-Änderungen eines Raums);
  Einstellungen bleiben Administratoren vorbehalten.
- **Visueller Karten-Editor**: Raum, Titel, Größe, Schritt, Schnellwahl – bzw. Start-Reiter für die ganze Ansicht.

## 0.9.7 – Bedienteile anlernen, W100 schneller
- **Bedienteile = Gerät + angelernte Tasten** (für alle Taster und Bedienteile gleich): Gerät wählen, je Funktion
  „anlernen“ und die Taste drücken. Erkannt wird genau das, was das Gerät dabei meldet (Ereignis, Aktion,
  Sollwert + / −, Ein/Aus, Meldung ohne Wert). Eine Taste gehört immer nur zu einer Funktion.
- **W100 Mitteltaste** funktioniert: Sie meldet nur einen Zeitstempel ohne Anhang – das lässt sich jetzt anlernen
  (z. B. „zurück zum Plan“). Antworten auf eigene Befehle (bis 5 s danach) zählen nicht.
- **W100 +/− nicht mehr träge:** Nach jedem erkannten Tastendruck wird der Sollwert sofort ans Gerät zurückgeschrieben,
  auch wenn Home Assistant den Wert schon hat – erst dann aktualisiert das W100 sein Display.
- Vorhandene Bedienteile werden übernommen: W100 + / − bleiben wärmer / kälter, Taster behalten ihre Zuordnung.
  **Die Mitteltaste des W100 bitte einmal neu anlernen.**
- Websocket `home_rhythm/control/learn` (start / result / cancel, nur Admins) ersetzt `control/last_action`.

## 0.9.6.2 – W100: Tastendrücke zuverlässig und sofort
- Fehler 0.9.6: Ein Tastendruck um 0,5 °C kurz nach einem eigenen Befehl galt als „gerundete Rückmeldung“ und wurde
  ignoriert (Anzeige sprang zurück). Jetzt ist nur der exakt gleiche Wert ein Echo.
- Geräte mit Tastendruck-Meldung (Aqara W100 `PMTSD_from_W100_Data`): Tastendruck nur, wenn die Meldung einen Anhang
  mit dem neuen Wert hat (`…_TW21`); dann wird er sofort übernommen, ohne 3 s Wartezeit. Meldungen ohne Anhang zählen nicht.

## 0.9.6.1 – W100 als Bedienteil und Raumsensor
- Bedienteile wie das Aqara W100 (Thermostat-Entität mit „thermostat_mode“ am Gerät oder als Bedienteil eingetragen)
  erscheinen nicht mehr in der Thermostat-Liste des Raums, stehen bei „+ Bedienteil mit Anzeige“ oben, und ihre
  Temperatur ist wieder als Raumsensor wählbar (wurde in 0.9.5.1 versehentlich mit ausgefiltert).

## 0.9.6 – Bedienteile und Ventil-Zustand
- **Bedienteile je Raum** (Raum bearbeiten → Schritt 4, mehrere möglich). Sie lösen eine Hand-Änderung für den Raum
  aus – Home Rhythm gibt sie an jede Art von Thermostat weiter (FRITZ!DECT, Better Thermostat, Integration, direkt).
  - **Mit Anzeige** (Thermostat-Entität ohne Ventil, z. B. Aqara W100 im Thermostat-Modus): zeigt den Sollwert des
    Raums (Schrittweite vom Gerät). Sollwert am Gerät geändert = Hand-Änderung. Kein Tastendruck sind: nur neue
    Messwerte, eigene Befehle, gerundete Rückmeldungen (60 s), Werte beim Wiedererreichen des Geräts; meldet das Gerät
    einen Tastendruck-Zeitpunkt (W100: PMTSD), muss der sich mit ändern. Ein/Aus am Gerät = Mitteltaste: zurück zum
    Plan · aus bis zum nächsten Wechsel · nichts.
  - **Taster** (Ereignis-Entität, z. B. SNZB-01/01M, Hue Dimmer, IKEA): Zuordnung Tastendruck → wärmer · kälter (0,5/1 °C)
    · zurück zum Plan · Booster 1 Std. · Komfort · aus bis zum nächsten Wechsel. „Taste drücken zum Zuordnen“ im Editor.
- **Ventil-Zustand** in der Thermostat-Zeile: „heizt – Ventil auf“ / „Ventil zu“, seit wann, Anteil der letzten
  Stunde (vom Gerät, z. B. Sonoff `heat_percentage_hour`, sonst selbst gezählt). Hinweis, wenn über 1 Std. geheizt wird
  und der Raum kaum wärmer wird.
- Dienst: neue Websocket-Funktion `home_rhythm/control/last_action` (nur Admins).

## 0.9.5.1 – Raumsensor nicht mehr fälschlich „ohne Wert“
- Sensoren, die sich nur bei Änderungen melden, galten nach 2 Std. gleicher Temperatur als ausgefallen – dann wurde
  nichts mehr ans Thermostat gesendet. Jetzt zählt ein Sensor nur nicht, wenn er „nicht verfügbar“ ist oder seit
  12 Std. nichts gemeldet hat. Neu nur als Hinweis: „seit über 3 Std. derselbe Wert, obwohl geheizt wird“.
- Sensorauswahl im Raum zeigt nur noch echte Raumsensoren: keine Werte von Thermostat-Geräten (Fühler, Komfort-/
  Eco-/nächste geplante Temperatur) und keine Rechenwerte von Better/Versatile Thermostat.

## 0.9.5 – Raum einrichten Schritt für Schritt: Art, Raumsensoren, Korrektur
Bestehende Räume verhalten sich unverändert: Sie bekommen automatisch ihre Art (Better Thermostat, Versatile
Thermostat → andere Regel-Integration, FRITZ!DECT, sonst Thermostat direkt), „Fühler am Thermostat“ und keine Korrektur.
- **1 · Art je Raum:** FRITZ!DECT · Better Thermostat · andere Regel-Integration · Thermostat direkt (Sonoff & Co.).
  Die Liste zeigt die Thermostate dieser Art im Bereich (Klimaanlagen immer).
- **2 · Sensoren:** Fühler am Thermostat · Sensoren im Raum (mehrere = Durchschnitt; ohne Meldung seit 2 Std. zählen
  sie nicht) · bei FRITZ!DECT „in der Fritz!Box eingestellt“ (z. B. FRITZ!DECT 440, nur Anzeige). Bei BT/Integration
  zeigt Home Rhythm den dort eingetragenen Sensor.
- **3 · Korrektur:** keine · fest ± °C (wie der Versatz in der Fritz!Box; Hand-Änderung am Gerät wird zurückgerechnet)
  · beobachten (FRITZ!DECT mit Raumsensor: misst die Abweichung Fühler ↔ Raum bei geschlossenem Ventil, ändert nichts;
  Export als CSV). **Thermostat direkt mit Raumsensor:** Home Rhythm schickt den Raumwert an den Eingang für externe
  Temperatur (z. B. Sonoff TRVZB / TRV Gen2 über Zigbee2MQTT, bei Änderung und spätestens alle 10 min) und stellt die
  Quelle auf „remote“.
- **Raumansicht:** Art / misst mit / Korrektur und Hinweise ⚠: Sensor aus anderem Bereich (auch der Sensor von BT),
  Sensoren liegen > 2 °C auseinander, Sensor meldet nichts, Thermostat auf eigenen Fühler zurückgefallen, steht auf „auto“.
- Ist-Temperatur des Raums = Raumsensor(en) bzw. Fritz!Box-Sensor, wenn eingestellt.

## 0.9.4 – „Heute“ als Auswahlfenster, Ausnahme mit Beginn und Ende
- **„Heute: … ▾“** öffnet ein Fenster statt fünf Knöpfen: alle wählbaren Stufen (auch eigene, z. B. Homeoffice) mit
  Zeitraum **von** jetzt / Uhrzeit / anderer Tag **bis** Tagesende / Uhrzeit / späterer Tag – z. B. Homeoffice 14:00–21:23.
  Außerhalb gilt der Plan. Balken und Satz zeigen sofort, wie der Tag aussieht.
- Neu „wie Mo–Fr“; „wie Sonntag“, „wie Mo–Fr“ und „niemand im Raum“ gelten nur heute, heute und morgen oder bis
  einschließlich Datum. „Komfort den ganzen Tag“ ist jetzt die Stufe Komfort (Auswahl-Entität kennt ihn weiter).
- Je Raum genau eine Ausnahme. Geplante Ausnahmen: ⏱ in der Raumzeile, Woche zeigt sie schon; mit ihrem Beginn endet
  eine laufende Hand-Änderung. Hand-Änderung während der Ausnahme gilt bis zu deren Ende. Kühlen nach „Raum belegt“.
- Dienste `home_rhythm.set_exception` (Raum, Stufe, Beginn, Ende – Namen genügen) und `home_rhythm.clear_exception`.
- Enthält alles aus 0.9.3.

## 0.9.3 – Fritz!DECT: keine 28 °C mehr durch Werte von außen, Start-Reiter
- **Höchstwert ohne HA-Ursache wird nicht mehr als Hand-Änderung übernommen**: Meldet ein Thermostat von sich aus
  seinen Höchstwert oder „dauerhaft an“ (HA zeigt bei Fritz!DECT dann 30 °C), wird das weder als Hand-Änderung
  gemerkt noch an die anderen Thermostate des Raums weitergegeben (vorher: alle auf 28 °C). Nach 10 min setzt
  Home Rhythm den Plan wieder. Wer den Wert in HA bewusst einstellt, bekommt weiterhin eine Hand-Änderung.
- **Träge Fritz!DECT**: Meldet ein Gerät bis zu 15 min nach einem Befehl noch einmal den alten Wert, gilt das als
  Rückmeldung, nicht als Hand-Änderung „am Gerät / extern“ (vorher nur 3 min).
- Liste „Zuletzt von außen geändert“: „dauerhaft an“ statt „30 °C“, Vermerk „nicht übernommen (Höchstwert)“.
- **Start-Reiter** einstellbar (Einrichtung → Weiteres): Übersicht, Heizung & Klima, Abläufe, Geräte oder Einrichtung.
  `view:` in der Kartenkonfiguration hat weiterhin Vorrang.
- Hinweis Better Thermostat mit Fritz!DECT: Kalibrierungsmodus „KI zeitbasiert“ dreht das Thermostat bis 28 °C auf.
  Mit externem Sensor „Nur externer Sensorversatz“, ohne externen Sensor „Keine Kalibrierung“ wählen.

## 0.9.2 – Zeitplan-Editor wie im Entwurf
- **Tage, an denen „Zeitplan gilt“ nicht zutrifft, sind in der Woche schraffiert** und mit „ruht“ beschriftet
  (vorher zeigten die Balken z. B. bei Weihnachten im November trotzdem Schaltzeiten).
- Farbpunkte je Tagesart in den Zeilen und neben jedem Tag der Woche (wie im Entwurf).
- „▲ Öffnen“ / „▼ Schließen“ in einer Zeile mit den Feldern; bei „alle Tage“ keine doppelte Beschriftung mehr;
  Absicherung sauber in einer Zeile.
- „Zeitplan gilt“: neue Kurzauswahl „nur zu Weihnachten (1. Advent – 6. Januar)“.
- Hinweis bei Rollläden: Hitzeschutz nach Temperatur ist eine Reaktion, zeitgesteuerter Hitzeschutz ein eigener Zeitplan.
- Gleich benannte Geräte im Editor zeigen zusätzlich ihre Entitäts-ID.

## 0.9.1
- **Behoben:** In 0.9.0 fehlten die Wochenbalken der Heizung (Raum-Editor und Raumdetails). Ursache: eine neue Funktion
  für die Ablauf-Vorschau hatte denselben Namen wie die der Heizung und hat sie überschrieben. Die Heizungsregeln selbst
  waren nicht betroffen. Ein Test prüft jetzt, dass es keine doppelten Funktionsnamen in der Karte gibt.
- Legende der Heizungswoche: „*“ = anderer Plan als sonst (Feiertag, Urlaub zu Hause, „wie Sonntag“).

## 0.9.0 – Zeitpläne „Einfach“ und Voraussetzungen
- **Zeitpläne im einfachen Modus (Standard), wie bei der Heizung:** Zeiten je Tagesart – Mo–Fr, Samstag
  (wie Mo–Fr / eigene), Sonntag (wie Mo–Fr / wie Samstag / eigene), Feiertag (wie Mo–Fr / Sa / So / eigene),
  Urlaub zu Hause an Werktagen und am Wochenende (je mit „wie …“), mit Erklärsatz. Vorrang fest:
  Feiertag vor Urlaub zu Hause vor Wochentag.
  - Öffnen: Uhrzeit oder Sonne ± (mit „frühestens“), ganz auf oder auf Position %; Licht: einschalten (mit Helligkeit).
  - Schließen: eine Zeit für alle Tage oder je Tagesart; eine Schließzeit vor der Öffnungszeit (z. B. 00:30)
    gilt als „nach Mitternacht“ und gehört zum Vorabend.
  - Absicherung („um 23:00 nochmal schließen, falls nötig“), „nur falls nötig“, „nachprüfen“ für den ganzen Plan.
  - „Zeitplan gilt“: immer / nicht bei „Urlaub unterwegs“ / nur in Jahreszeit … / eigene Bedingungen, mit Anzeige
    „gilt gerade / ruht gerade“.
- **Erweitert** = der bisherige Schaltpunkt-Editor. Umschalten übernimmt die Schaltpunkte; zurück zu „Einfach“ geht,
  solange sie nicht verändert wurden. Bestehende Zeitpläne bleiben im erweiterten Modus.
  Neu dort: Tage „Tagesarten“ (auch „zählt zum Vorabend“).
- **Wochenvorschau richtig:** Die Woche wird als Kreis gerechnet (Montag früh beginnt mit dem letzten Befehl, nicht
  mit „offen“); bei jedem Tag steht, was gilt („Feiertag → wie Sonntag“); Uhrzeiten ▲/▼ unter jedem Balken;
  ☀ = nach Sonne, grauer Strich = Absicherung, roter Strich = jetzt; „schaltet nie“ schraffiert.
  Woche simulieren: Feiertag am Mittwoch, Urlaub zu Hause, Urlaub unterwegs, Heißphase.
- **Versatz immer mit Einheit** (min / Std.) und „heute ≈ 18:32“ daneben – „+1“ heißt nicht mehr heimlich 1 Minute.
- **Heizung:** Feiertag und „Urlaub zu Hause“ heizen wählbar wie Mo–Fr, Samstag oder Sonntag
  (Einstellungen → Hausmodi; Standard wie bisher Sonntag).
- **Neue Kachel „Voraussetzungen“** (Einrichtung): Jahreszeit, Urlaub, Workday, Anwesenheit, Außentemperatur –
  vorhanden / fehlt / bewusst ohne. Helfer per Klick anlegen (normaler HA-Helfer), Vorhandenes übernehmen,
  Workday über den HA-Dialog einrichten (wird danach automatisch übernommen) oder „ohne“. Fehlt etwas, steht oben in
  der Übersicht ein Hinweis. „Jahreszeit automatisch“ ist dort mit erklärt.
- **Neuinstallation ohne fest eingebaute Entitätsnamen:** Die Einrichtung schlägt nur vor, was es wirklich gibt.
- Doppelte Gerätenamen („Rollladen Arbeitszimmer EG Arbeitszimmer EG Rollladen“) werden gekürzt; Schaltpunkt-Zeilen überlappen auf
  dem Tablet nicht mehr.

## 0.8.2
- **Schnellbedienung in der Ablauf-Liste:** Klick auf das Symbol am Zeilenanfang – bei einem Gerät öffnet sich der
  Gerätedialog, bei mehreren eine Leiste mit „alle öffnen/schließen“ bzw. „alle an/aus“ und den einzelnen Geräten.
  Gilt wie eine Hand-Änderung bis zum nächsten Schaltpunkt; steht im Protokoll. Auch für Nicht-Admins.
- **Neuer Schritt „umschalten“** in Reaktionen (an↔aus bzw. Rollladen auf↔zu).
- **Warnblinken einstellbar:** 1–10 Durchgänge, Tempo 0,3 / 0,5 / 1 / 2 s; jetzt auch in der HA-Automation identisch.
- **Warten in Sekunden oder Minuten** (z. B. 0,3 min = 18 s).
- **Suche nach Geräteart:** „Bewegung“ findet auch Melder mit englischem Namen („… occupancy“); auch Tür/Fenster,
  Leistung, Helligkeit u. a. Entitäten ohne Registry-Eintrag werden angeboten.
- Feld „Hell. %“ nur noch, wenn Lampen im Zeitplan sind; Aktion bleibt lesbar. „nur falls nötig“ und
  „nachprüfen & wiederholen“ mit Erklärung direkt im Editor (auch auf dem Handy).

## 0.8.1
- **Gerätesuche im Ablauf-Editor:** Statt exakter Entitäts-IDs reicht ein Teil von Name, Raum oder Art
  (z. B. „bad roll“). Die Trefferliste zeigt Symbol, Name, Raum und ID; Pfeiltasten + Enter oder Klick übernehmen.
  Gilt für Geräte, Auslöser, Bedingungen und „warten bis …“. Für Zustände gibt es Vorschläge (an/aus, offen/zu …).

## 0.8.0 – Abläufe
- **Neu: Abläufe.** Zeitpläne für frei zusammengestellte Rollläden, Lampen und Steckdosen (Uhrzeit oder Sonne ± Minuten,
  frühestens/spätestens, Arbeitstag/freier Tag/Wochentage, „nur falls nötig“, „nachprüfen & wiederholen“,
  Urlaubssimulation, Überspringen) und Reaktionen (Wenn → Dann mit Warten, Nachlauf, Warnblinken, Nachricht).
- Bedingungen mit **UND/ODER-Gruppen**, auch mit beliebigen Entitäten und dem Zustand anderer Zeitpläne.
- Optional **als Home-Assistant-Automation** anlegen (automations.yaml, mit Sicherung).
- **Neue Aufteilung der Karte:** Übersicht mit Zeitleiste und Vorschau auf ein Datum, Heizung & Klima, Abläufe,
  Geräte, Einrichtung; ⚙️ öffnet die Integration; Kacheldarstellung.
- ✕ am „Hand“-Schild setzt eine Hand-Änderung sofort zurück.
- Simulation der Hausmodi für Zeitpläne; Sicherung (Export/Import).
- Datenschutz: Beim Löschen der Integration werden gespeicherte Daten und angelegte Automationen entfernt.
- Die Rollläden-/Licht-Einstellungen in Räumen aus 0.7.0 entfallen (jetzt als Abläufe).

## 0.7.0
- Rollläden, Licht und Steckdosen pro Raum (ersetzt durch Abläufe in 0.8.0), Ansicht „Bereiche“.
- Luftfeuchte: BT/VT-Sensor → Thermostat (FRITZ!DECT) → Raumsensor. Großes Logo.

## 0.6.x
- Logo, Thermostat-Dialog aus der Raumzeile, Verlauf, eigene Stufen, „Booster“, Luftfeuchte, Reiter „Geräte“,
  zusammenklappbare Hausmodi.

## 0.5.0 / 0.6.0
- Kühlen, fremde Steuerung erkennen, Hausmodi automatisch (Jahreszeit), Ereignis, Anlass, „Heute anders“, Raumregeln.

## 0.4.x
- Klimaanlage als zweite Wärmequelle (Gas oder Strom – was ist billiger?), Versatile Thermostat.

## 0.1.0 – 0.3.0
- Heizung nach Hausmodi und Wochenplan, mehrere Thermostate pro Raum, Better Thermostat.
