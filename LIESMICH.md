# Skat lernen – Browser-Spiel (PWA)

Lern-App für Skat: Regeln Schritt für Schritt, Übungen und Spielen gegen zwei Computer (Lena und Max) mit Lernhilfe, die jeden Zug erklärt. Läuft im Browser auf Handy und Rechner, ohne Server, ohne Konto, offline nach dem ersten Besuch.

## Benutzen
- **Online (Handy):** https://vibedl.github.io/skat-lernen/ (seit 22.10.2026). Auf dem iPhone: Teilen → „Zum Home-Bildschirm“; Android: „App installieren“.
- **Lokal:** Die Seite braucht einen kleinen Webserver (ES-Module laden nicht über `file://`):
  `python3 -m http.server 8921 --directory projects/skat-lernen` → http://127.0.0.1:8921 (in `.claude/launch.json` als `skat-lernen` eingetragen, serviert seit 13.11.2026 direkt aus diesem Ordner).

## Bereiche
1. **Lernen** – acht Kapitel: Karten und Augen · **Was ist Trumpf? Die drei Spielarten** (ausführlich und ganz einfach: Chef-Farbe, Buben wandern zum Trumpf, Farbspiel/Grand/Null Schritt für Schritt, „Tippe alle Trümpfe an“, Abschlusstest) · Tisch und Rollen · Bedienen und Stechen · Reizen (Spitzen, Grundwerte, Stufen) · Gewinnen und Abrechnen · Taktik-Tipps · Wörterbuch. Mit Mitmach-Beispielen (Augen tippen, Stichgewinner finden, Bedienen, Spitzen-Rechner).
2. **Üben** – Quiz à 10 Aufgaben je Thema (Augen, Trumpf, Stich, Bedienen, Spitzen, Reizwert, Spielwert, gemischt) mit Erklärung bei jeder Antwort; Bestleistung wird gespeichert.
3. **Spielen** – echtes Skat nach Skatordnung: Reizen, Skat aufnehmen oder Hand, Drücken, Farbe/Grand/Null (auch ouvert, Schneider/Schwarz ansagen), Bedienpflicht, Überreizen, Abrechnung mit Stufen-Rechnung. Lernhilfe (voll/wenig/keine): Rollen erklären, Reiz-Empfehlung, Spielwahl-Tabelle, erlaubte Karten markieren, Tipp mit Begründung, Zug zurück, Stich-Erklärung, Lehre nach dem Spiel. Gegnerstärke Leicht/Mittel/Stark/Meister (siehe v8 unten). Hausregeln Ramsch und Kontra/Re zuschaltbar.
4. **Erfolge** – Rang (Kiebitz → Anfänger → Skatfreund → Vereinsspieler → Skatmeister → Altmeister, über Erfahrungspunkte aus Kapiteln, Übungen und Spielen), fünfzehn Abzeichen (erster Sieg, Schneider, Grand, Null, Hand, Verteidiger, 10/10, Lauf, alles gelesen, Stammgast, „Der Alte“), Punkteliste als Kreidetafel mit Bilanz.

**Optik und Spielgefühl (22.10.2026, zweite Fassung – bis v8, längst abgelöst; gültig ist v10, siehe unten):** Skatabend in der Kneipe – grüner Filz mit Lichtkegel, Holzleiste, Messing-Knöpfe, Notizzettel für die Lernhilfe, Kreidetafel für Abrechnung und Liste; Schriften Fraunces/Nunito/Caveat (Google Fonts, mit Rückfall). Lena und Max als gezeichnete Gesichter (SVG in `js/spass.js`) mit Stimmung und Sprechblasen; Karten werden ausgeteilt, fliegen in den Stich und werden eingesammelt; Hand als Fächer; Konfetti bei Sieg und 10/10; Töne per WebAudio (abschaltbar).

## Aufbau
```
index.html, style.css          Oberfläche (mobil zuerst, dunkler Tisch)
js/app.js                      Navigation, Üben-Quiz, Liste, Einstellungen, Service-Worker-Registrierung
js/spiel.js                    Spieltisch mit Lernhilfe (Klasse SkatSpiel)
js/buehne.js                   Symbole, Blatt von unten (Menü, Einstellungen), Erklär-Popups (v10)
js/glossar.js                  Skat-Wörter für Wörterbuch und Popups (v9)
js/lernen.js                   Kapitel-Inhalte und Mitmach-Beispiele
js/aufgaben.js                 Übungsaufgaben (ohne DOM)
js/zeichen.js                  Icons (ein Satz, 24 × 24) und Porträts (v11)
js/flug.js                     Kartenbewegungen, Zahlen hochzählen (v11)
js/spass.js                    Töne, Ränge/Erfahrung, Abzeichen
js/skatregeln.js, js/skatki.js Regeln und Computerspieler – übernommen aus projects/hirntraining (Kopf-Fit), unverändert
js/loeser.js                   exakter Löser: bestes Spiel aller bei offenen Karten
js/blatt.js, js/gewichte.js    Blattbewertung (Gewinnchance je Spiel); gewichte.js ist erzeugt, nicht von Hand ändern
js/meister.js                  Computerspieler ab „Mittel“ und Zugbewertung
js/denker*.js                  dieselben Rechnungen im Hintergrund (Web Worker, sonst direkt)
js/raetsel.js                  Endspiel-Rätsel
werkzeug/                      Tests, Lernen, Turnier, Tischmessung (nicht Teil der App)
js/engine.js, js/deck.js, js/ui.js  Karten, Zufall, DOM-Helfer
manifest.webmanifest, sw.js, icon*.png  PWA (offline, Home-Bildschirm)
```
Regeln/KI sind dieselben Module wie in Kopf-Fit (Regel „beste bestehende Fassung als Basis“). Änderungen an den Regeln bitte in beiden Projekten nachziehen oder hier zurückkopieren.

## Veröffentlichen (nur auf Auftrag)
Dieser Ordner ist der Klon des öffentlichen Repos `vibedl/skat-lernen` (GitHub Pages baut aus `main`). Vorher `VERSION` in `sw.js` erhöhen **und dieselbe Nummer in `index.html` bei allen `?v=…` eintragen** (Import-Map, Stil, `app.js`), dann hier im Ordner:
```
git add -A && git commit -m "Was sich geändert hat" && git push
```
Ziel: https://vibedl.github.io/skat-lernen/

## Prüfen
- `node scratch/smoke.mjs`-Äquivalent: 300 simulierte Partien (Augen immer 120) und 600 Aufgaben – siehe Journal 22.10.2026.
- Im Browser (375 px): Kapitel, Spieltisch (Reizen, Drücken, Spiel, Abrechnung) per Auto-Durchlauf, Übungen.

## Stand
22.10.2026: v4 – Abrechnung mit „Warum verloren?“ (überreizt, Schneider/Schwarz angesagt, Ouvert = Schwarz angesagt), Ansage-Knöpfe mit Folgen beschriftet, Überreiz-Warnung schärfer; Anlass: Nutzer verlor mit 93 Augen und verstand nicht warum (Engine geprüft: 1942 Simulationen, kein Verlust mit ≥ 61 Augen ohne Überreizen/Ansage). Davor v3 – Kapitel „Spielarten“ neu geschrieben (Nutzer: „für dumme Menschen erklärt“, an zweiter Stelle) und veröffentlicht; davor v2 (neue Optik, Belohnungen) veröffentlicht; davor v1 gebaut, lokal geprüft und veröffentlicht: öffentliches Repo https://github.com/vibedl/skat-lernen, App unter https://vibedl.github.io/skat-lernen/ (Pages aus `main`, Wurzel).

## Spieltisch am Handy (13.11.2026, v6 – veröffentlicht)
Der Spieltisch füllt genau den Bildschirm; die Seite selbst rollt beim Spielen nicht mehr, und kein Teil liegt über einem anderen:
- **oben fest:** Gegner (Sprechblase bleibt im eigenen Kästchen), Ansage-Zeile (`.spielinfo`), Status
- **Mitte (`.mitte`, rollt nur in sich):** Stich, Augen, Fragen (`.aktionen`), Lernhilfe, „Schon gespielt“, Abrechnung. Ist mehr da, als passt, erscheint darunter in eigener Zeile „▾ weiter unten steht noch mehr“.
- **unten fest:** Knopfleiste (`.leiste`: Karte spielen · Tipp · Zurück · Nächstes Spiel) und die Hand.
- `SkatSpiel.phase("reizen"|"spiel"|"ende")` setzt `data-phase` am Tisch: Vor dem ersten Stich ist der Stichplatz ausgeblendet (nur der aufgedeckte Skat wird gezeigt), in der Abrechnung auch.
- Am Spieltisch gibt es keine schwebenden Einblendungen mehr: Abzeichen und Rang-Aufstieg stehen in der Abrechnung, „Karte geht nicht“ in der Statuszeile.
- Größen über `--kw` (Hand) und `--skw` (Stich) an `.tisch`; Stufen für ≤ 360 px Breite, ≤ 700 px und ≤ 620 px Höhe. Unter 480 px Höhe (Handy quer) normales Rollen der Seite, nichts klebt.
- Geprüft im Browser mit automatischem Durchspielen und Messung der Bereiche: 375×812, 360×640, 320×568, 375×553, 667×375, Desktop – keine Überdeckung, kein abgeschnittener Text. **Nicht** auf einem echten Handy geprüft.
- Veröffentlichen (nur auf Auftrag): Das frühere `veroeffentlichen.sh` liegt nicht im Repo. Der Ordner ist seit 13.11.2026 direkt der Klon von `vibedl/skat-lernen` – also hier `git add -A && git commit -m "…" && git push` (Pages baut aus `main`). `VERSION` in `sw.js` steht schon auf v6.

## Laufendes Spiel wird gemerkt (13.11.2026, v7 – veröffentlicht)
- Gespeichert wird im Browser des Geräts unter `skat-lernen:laufend` (`{ v, phase, sp }`), zusammen mit Punkteliste und Fortschritt – kein Server.
- **Beim Geben** wird der Stand mit Phase `reizen` gemerkt, **vor jedem Zug** in den Stichen mit Phase `spiel` (`SkatSpiel.sichere`).
- Nach Schließen, Neuladen oder Bereichswechsel: Phase `spiel` geht genau an der Stelle weiter (auch mitten im Stich); Phase `reizen` beginnt **mit denselben Karten noch einmal beim Reizen** (Reizen, Skat und Ansage selbst werden nicht zwischengespeichert).
- Mit der Abrechnung wird der Stand gelöscht und der nächste Geber festgehalten – ein gewertetes Spiel zählt nach Neuladen nicht doppelt.
- Einstellungen → „Dieses Spiel abbrechen und neu geben“ verwirft das laufende Spiel ohne Wertung. „Zug zurück“ steht nach dem Fortsetzen erst nach dem nächsten eigenen Zug wieder bereit.
- Geprüft im Browser (375×812): Neuladen im Reizen (gleiche Karten), Neuladen mitten im Stich (Hand, Augen, liegende Karte gleich), Bereichswechsel, Abrechnung → Neuladen (Liste +1, neues Spiel), Abbrechen.


## Neues Level: Gegner, Rückblick, Rätsel, Design (25.12.2026, v8 – veröffentlicht)
**Gegner.** Vor jedem Zug werden viele mögliche Kartenverteilungen gezogen, die zu Fehlfarben, Reizen und Ansage passen; jede wird mit dem Löser durchgerechnet. Die Gegner sehen nur, was am Tisch sichtbar ist. Das Reizen stützt sich auf eine aus 19 681 selbst gespielten Partien gelernte Gewinnchance. Leicht = bisherige leichte Stufe; Mittel/Stark/Meister = 6/24/90 Verteilungen. Lena reizt mutiger, Max vorsichtiger. Ramsch spielt weiter der alte Computerspieler.
- Gemessen (gleiche Blätter, Platz getauscht) gegen den alten „Profi“: Stark **+6,1 ±1,3 Punkte je Spiel** (946 Blätter), Mittel +3,6 ±2,5 (262), Meister +6,2 ±5,8 (61, sehr ungenau). Meister gegen Mittel: +3,8 ±1,7 (423). Ob Meister stärker ist als Stark, ist nicht gemessen.

**Neu am Tisch.** Reizleiste mit der Grenze des eigenen Blatts · Gewinnchance je Spiel bei der Ansage · Tipp mit Siegchance je Karte · Zuggüte in der Abrechnung · **Rückblick** (alle Hände offen, Stich für Stich, eigener Zug gegen den besten, was bei bestem Spiel aller möglich war) · **Nochmal** (gleiche Karten, zählt nicht).
**Sonst neu.** Endspiel-Rätsel in „Üben“ (3–5 Karten) · Bilanz je Spielart und Anteil starker Züge · Stand sichern/einlesen als Datei (Einstellungen) · drei Abzeichen. `laufend` enthält zusätzlich `protokoll`; Stände aus v7 laufen weiter.
**Design.** Gezeichnete Kartenbilder und Porträts, gezeichnete Symbole statt Emoji, größerer Stich im Dreieck, Lernen/Üben als Papierkarte. **Handy quer:** Bereiche links als Leiste, Stich links, Hilfe rechts.

**Geprüft (Browser, kein echtes Handy):** `werkzeug/tischtest.js` spielt automatisch und misst Überlagerung und abgeschnittenen Text: 390×844, 375×812, 360×640, 320×568, 375×553, 844×390, 667×375, 1280×800 ohne Fund. Dazu Neuladen mitten im Spiel, Ramsch, Nochmal, Sichern/Einlesen. Löser: 4035 Züge gegen stumpfes Durchprobieren, 0 Abweichungen. Rätsel: 120 von 120 Gegenproben. Nicht geprüft: Kontra gezielt, Rechenzeit auf langsamen Handys.
Nachmessen: `node werkzeug/loeser_test.mjs`, `node werkzeug/raetsel_test.mjs`, `node werkzeug/turnier.mjs neu3 alt3 60 3`.

## Neuer Look „Farbfeld“ und Tipps als Pop-ups (25.12.2026, v9 – veröffentlicht)
Anlass: „Der style ist noch immer sehr altbacken, und die Tips könnten aufpoppen.“ Der Kneipen-Look ist ganz weg.
- **Tisch in Spielfarbe:** Beim Reizen Pflaume, danach flutet die Farbe des Spiels vom Ansager aus über den Tisch (Kreuz grün, Pik blauviolett, Herz rot, Karo blau, Grand gelb, Null hell, Ramsch orange), dazu ein großer Stempel.
- **„Der Alte“ (Kreuz-Bube) als Trainer:** Tipps poppen als Sprechblase auf, der angeforderte Tipp mit Siegchance je Karte. Punktiert unterstrichene Skat-Wörter antippen → Erklär-Popup (`js/glossar.js`), auch in den Kapiteln.
- **Neu gezeichnet:** Karten, Lena und Max, App-Symbol. Eine Schrift: Gabarito (Google Fonts; nach dem ersten Besuch auch ohne Netz da).
- **Am Tisch:** Augen-Waage mit Zielstrich, Ansage-Kacheln mit Siegchance und Wert, „Was ist noch im Spiel?“ (gespielte Karten), Augenzahl am Stich, Konfetti in Kartenfarben-Formen.
- **Platz:** `SkatSpiel.passeAn()` verkleinert die Stichkarten nur so weit, dass der Tipp ganz zu sehen ist; auf sehr kleinen Handys weicht dafür die Augen-Waage.
- **Update-Sicherheit:** Alle Module tragen `?v=9`, der Service Worker fragt immer beim Server nach – alte und neue Dateien mischen sich nicht.

**Geprüft (Chrome, kein echtes Handy):** automatisch durchgespielt in 390×844, 375×812, 412×915, 360×640, 320×568, 375×553, 844×390, 667×375, 768×1024, 1280×800: keine Überlagerung, kein abgeschnittener Text, Tipp immer ganz sichtbar. Dazu Lernhilfe wenig/keine und „Sofort spielen“, Update von v8 auf v9 mitten im Spiel (Spiel läuft weiter), Neuladen, Weiterspielen ohne Netz, Kontrast der Texte auf Lernen, Üben, Erfolge und auf allen acht Tischfarben beim Reizen (mindestens 4,5:1, große Schrift 3:1; ohne Zierbuchstaben und gesperrte Knöpfe). Ramsch (vier Größen) und Kontra (zwei Größen) gezielt gesucht und je eine Partie durchgespielt. Regeln und Gegner sind unverändert.
Dabei drei falsche oder schwache Hinweise aus früheren Fassungen berichtigt: Im Ramsch gibt es keinen Partner mehr, beim eigenen Null heißt es nicht mehr „Trumpf ziehen“, und „Schmieren“ wird nur noch empfohlen, wenn der Stich dem Partner sicher ist.
Nachmessen: `node werkzeug/groessen_test.mjs 45` (alle Größen gleichzeitig, knapp eine Minute).

## Ruhiger grüner Tisch (25.12.2026, v10 – veröffentlicht)
Anlass: v9 war dem Nutzer „total billig … zu überladen und kindisch“. Aus drei Entwürfen (`projects/skat-lernen-entwuerfe/`) gewählt: **C, grüner Tisch**.
- **Weg:** Figuren, „Der Alte“, Sprechblasen, Stempel, Farbflut, Konfetti, Kacheln, Google-Schrift.
- **Tisch:** einfarbig `#1d4a3a`, Kopf mit Pfeil/Titel/Menü, eine Standleiste, Stich, eine Hinweiszeile, Hand, darunter nur „Tipp“. Der Tipp ist eine weiße Karte über der Hand (ein Satz, „Karte spielen“, „Warum?“). Beim Spielen keine Tab-Leiste. Menü: Zug zurück, gespielte Karten, Einstellungen, Spiel abbrechen.
- **Übrige Seiten:** weiß, Listen mit feinen Linien, Systemschrift. Einstellungen stehen unter „Erfolge“ und im Tischmenü.
- **Größen:** Stichkarten richten sich per Container-Abfrage nach dem freien Platz (`--kw` in `.mitte`), `passeAn()` entfällt.
- **Berichtigt (`js/meister.js`, `js/spiel.js`):** Über 23 gereizt zählt Null nur noch offen (46). Bisher galt Null dann beim Drücken als sicher überreizt, die Ansage-Tabelle zeigte „zu niedrig“ statt „nur offen“, und bei Null Hand standen falsche Werte (richtig 59 statt 35). Die Siegchance für Null offen ist geschätzt (Chance verdeckt im Quadrat), nicht gemessen.
- Speicherformat unverändert; ein Spiel aus v9 läuft weiter.

**Geprüft (Chrome, kein echtes Handy):** automatisch durchgespielt in 320×568, 360×640, 375×553, 375×812, 390×844, 412×915, 667×375, 844×390, 768×1024, 1280×800: keine Überlagerung, kein abgeschnittener Text. Auf kleinen Handys und quer rollt der Text hinter „Warum?“ in sich. Dazu Lernhilfe „Wenig“ mit „Sofort“, Ramsch, Update v9→v10 mitten im Spiel, Neuladen, ohne Netz, Textkontrast, Löser- und Rätseltest, Null offen bei Reizwert 35. Turnier Stark gegen alten Profi nach der Berichtigung: +5,0 ±3,7 (132 Blätter). Auch Lernhilfe „Keine“, „Zug zurück“ und „Gespielte Karten“ im Menü. Nicht gezielt geprüft: Kontra (war nur eingeschaltet).

## Mitspieler, Icons, Bewegung (25.12.2026, v11 – veröffentlicht)
Anlass: „jetzt sehe ich nicht wirklich wer die Gegenspieler sind und Animationen und coole Icons wären schon cool“. Der ruhige Tisch aus v10 bleibt.
- **Mitspieler:** Band oben am Tisch (`.stand`): links Lena, rechts Max mit Porträt (ohne Gesichtszüge) und Rolle „Gegner“, „Partner“ oder „spielt allein“ (dazu Krone). Gold = deine Seite, Koralle = Gegner, auch bei Punkten und Namen am Stich. Zehn Striche zeigen, welche Seite welchen Stich hat. Wer überlegt, hat einen drehenden Ring. Beim Reizen große Porträts.
- **Icons:** ein selbst gezeichneter Satz (`js/zeichen.js`) für Kapitel, Übungen, Abzeichen, Menü, Einstellungen, Tab-Leiste, Tipp; Trumpfzeichen neben dem Spielnamen.
- **Bewegung (`js/flug.js`):** austeilen, ausspielen, Karten der Mitspieler wenden sich im Flug, Skat deckt sich auf, Stich geht zum Gewinner, Punkte zählen hoch, Seiten und Blätter gleiten. Es fliegen Kopien über dem Tisch, das Spiel wartet nicht darauf. „Bewegung reduzieren“ im System schaltet alles ab.
- **Speichern:** jetzt auch direkt nach jeder gespielten Karte.

**Geprüft (Chrome, kein echtes Handy):** zehn Größen automatisch durchgespielt ohne Fund, dazu „Wenig“ mit „Sofort“, Ramsch und Kontra eingeschaltet; Bewegungen in Einzelbildern angesehen, keine hängenden Karten; reduzierte Bewegung; Update v10→v11 mitten im Spiel, Neuladen, ohne Netz; Textkontrast.

## Gesichter (25.12.2026, v12 – veröffentlicht)
Anlass: „wenn die Spieler Gesichter hätten. Wäre das cool. Der Style ist super so“. Nur die Porträts sind anders, der übrige Look bleibt.
- `gesicht()` in `js/zeichen.js`: Augen, Brauen, Nase, drei Münder. Die Klassen `.froh` / `.traurig` außen wählen die Miene (`style.css`), dazu Blinzeln und ein gesenkter Blick beim Überlegen.
- `mienen()` in `js/spiel.js`: Lena und Max freuen sich über Stiche ihrer Seite und ärgern sich ab 10 verlorenen Augen; im Null und Ramsch umgekehrt, wo ein Stich schadet. Grundlage ist nur der offene Stich, nie verdeckte Karten. Am Spielende zeigen sie Sieg oder Niederlage.
- Geprüft in Chrome: zehn Größen ohne Fund, Mienen im Farbspiel gegen die Stiche abgeglichen, Update v11→v12 mitten im Spiel, Neuladen, ohne Netz. Mienen in Null und Ramsch nicht eigens angesehen.
