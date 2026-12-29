# Europe Trip — Elternzeit-Journal

Ein datengetriebenes Elternzeit-Journal mit interaktiver Karte. Vom 8. Februar bis 25. April 2027 reisen wir mit dem eigenen Auto; Unterkünfte sind Airbnbs oder ähnliche Ferienwohnungen.

Die Seite besteht aus zwei Teilen:

- **Journal** (`index.html`): die Startseite mit allen Blogeinträgen und der Karte besuchter Orte.
- **Reiseplan** (`plan.html`): die Karte des geplanten Roadtrips 2027. Sie ist über den Link „Route plan“ in der Leiste oben im Journal erreichbar; der Button „← Journal“ führt zurück.

Beide Seiten gibt es auf **Deutsch, Englisch und Spanisch**. Das Sprachmenü oben rechts schaltet um; die Auswahl wird im Browser gespeichert. Beim ersten Besuch entscheidet die Browsersprache.

## Inhalte pflegen

Alle sichtbaren Blogeinträge stehen in [`data/entries.json`](data/entries.json). Jeder Eintrag enthält:

- `location.lat` und `location.lng` für den Kartenmarker
- `route_order` für die Reihenfolge der Route
- `status`: `idee`, `geplant`, `unterwegs` oder `besucht`
- `published`: Entwürfe mit `false` bleiben unsichtbar
- Text, Highlights, Tags sowie optionale Bilder und Links
- `en` und `es`: die vollständige englische und spanische Fassung von Titel, Ort, Zusammenfassung, Text, Highlights und Tags. Fehlt eine davon, schlägt die Inhaltsprüfung fehl. Links brauchen dazu `label`, `label_en` und `label_es`.

Das vollständige Format ist in [`data/entries.schema.json`](data/entries.schema.json) beschrieben. Hinweise für künftige ChatGPT-/Codex-Bearbeitungen stehen in [`AGENTS.md`](AGENTS.md).

## Neuen Elternzeit-Eintrag mit ChatGPT ergänzen

Das Repo in ChatGPT verbinden und zum Beispiel schreiben:

> Ergänze einen veröffentlichten Blogeintrag für Bologna am 12. Februar. Wir haben die Altstadt besucht und in der Nähe des Mercato delle Erbe gewohnt. Verwende ein Bild aus `assets/posts/bologna/`.

ChatGPT soll anschließend `data/entries.json` auf Deutsch, Englisch und Spanisch ergänzen (es genügt, den Tag einmal in einer beliebigen Sprache zu beschreiben), verlässliche Koordinaten verwenden und die Inhaltsprüfung ausführen. Da Repo und Webseite öffentlich sind, gehören exakte Unterkunftsadressen, Buchungsnummern und Zugangscodes niemals in die Daten.

## Reiseplan 2027

Aktueller **Routenentwurf V4**, 8. Februar bis 25. April 2027 ab und bis München, mit dem Hyundai und Ferienwohnungen. Bis zum genannten Elternzeitende am 27. April bleiben zwei Tage Puffer. **Die Stationen sind Vorschläge, keine bestätigten Buchungen.**

Prioritäten: möglichst sonnige, regenarme Küstenorte, lange Basen zum Kochen/Lesen/Filmschneiden, Wandern und Stadtbesuche sowie eine Kite-Woche. V4 nimmt die gespeicherten Orte Valencia, Guadix, Granada mit Alhambra, Sevilla, Arcos de la Frontera, Grazalema, Tarifa, Córdoba, Mérida, Cáceres und Andorra la Vella auf. **Ostern am 28. März ist in Spanien** (Cádiz) eingeplant. Portugal folgt erst im April.

| Ankunft | Weiterfahrt | Basis | Nächte |
| --- | --- | --- | ---: |
| 2027-02-08 | 2027-02-08 | München | 0 |
| 2027-02-08 | 2027-02-09 | Bern | 1 |
| 2027-02-09 | 2027-02-10 | Lyon | 1 |
| 2027-02-10 | 2027-02-11 | Montpellier | 1 |
| 2027-02-11 | 2027-02-12 | Girona / Costa Brava | 1 |
| 2027-02-12 | 2027-02-14 | Peñíscola | 2 |
| 2027-02-14 | 2027-02-18 | Valencia / Umgebung | 4 |
| 2027-02-18 | 2027-02-21 | Alicante / Playa de San Juan | 3 |
| 2027-02-21 | 2027-03-04 | Almería / Cabo de Gata | 11 |
| 2027-03-04 | 2027-03-04 | Guadix | 0 |
| 2027-03-04 | 2027-03-07 | Granada / Alhambra | 3 |
| 2027-03-07 | 2027-03-15 | Torrox Costa / Nerja | 8 |
| 2027-03-15 | 2027-03-18 | Sevilla | 3 |
| 2027-03-18 | 2027-03-18 | Arcos de la Frontera | 0 |
| 2027-03-18 | 2027-03-20 | Grazalema | 2 |
| 2027-03-20 | 2027-03-27 | Tarifa | 7 |
| 2027-03-27 | 2027-04-03 | Cádiz / El Puerto de Santa María | 7 |
| 2027-04-03 | 2027-04-10 | Tavira / östliche Algarve | 7 |
| 2027-04-10 | 2027-04-12 | Córdoba | 2 |
| 2027-04-12 | 2027-04-13 | Mérida | 1 |
| 2027-04-13 | 2027-04-16 | Cáceres | 3 |
| 2027-04-16 | 2027-04-17 | Toledo | 1 |
| 2027-04-17 | 2027-04-18 | Zaragoza | 1 |
| 2027-04-18 | 2027-04-21 | Andorra la Vella | 3 |
| 2027-04-21 | 2027-04-23 | Montpellier | 2 |
| 2027-04-23 | 2027-04-24 | Lyon | 1 |
| 2027-04-24 | 2027-04-25 | Bern | 1 |
| 2027-04-25 | 2027-04-25 | München | 0 |

**28 Stationen, 76 Nächte, sechs Länder.** Start und Rückkehr München sowie die Tagesstopps Guadix und Arcos de la Frontera (`type: "visit"`) sind Stationen ohne Übernachtung. Der Teil 20.–27. März in Tarifa dient Wind- und Kitesurfen; vom 27. März bis 3. April verbringen wir Ostern in Cádiz bzw. der Umgebung. Der Aufenthalt in Tavira folgt vom 3. bis 10. April. Mérida und Cáceres liegen danach auf dem Weg nach Norden, Andorra wegen der Pässe erst in der zweiten Aprilhälfte.

Die reine Fahrzeit beträgt laut OSRM rund 77 Stunden auf etwa 6.460 km (V3: 69 Stunden, 6.030 km), ohne Pausen und Verkehr. Der längste Fahrtag bleibt München–Bern mit knapp fünf Stunden.

### Kartenansicht und überlappende Orte

Die Leaflet-Karte zeichnet Verbindungen zwischen den tatsächlichen Gemeinde-/Stadtkoordinaten. Sie zeigt keine berechnete Fahrstrecke. Beim Herauszoomen liegen sowohl wiederholte Orte (München, Bern, Lyon, Montpellier) als auch nahe Stationen übereinander. Statt Marker zu verdecken, **gruppiert die Karte überlappende Marker bei der jeweils aktuellen Zoomstufe** zu einem Marker mit „2×“ (oder mehr). Durch Anklicken lässt sich jede Fahrt/Station mitsamt Datum einzeln wählen; beim Hineinzoomen werden räumlich getrennte Marker wieder aufgelöst. Linien und Routenfolge behalten die echten Referenzkoordinaten.

Neue, öffentlich verifizierbare Stadtreferenzpunkte:
- [Almería](https://en.wikipedia.org/wiki/Almer%C3%ADa): 36.8417, -2.4639.
- [Tarifa](https://en.wikipedia.org/wiki/Tarifa): 36.014, -5.606.
- [Cádiz](https://en.wikipedia.org/wiki/C%C3%A1diz): 36.535, -6.2975.
- [Guadix](https://en.wikipedia.org/wiki/Guadix): 37.3006, -3.135.
- [Granada](https://en.wikipedia.org/wiki/Granada): 37.175, -3.6.
- [Arcos de la Frontera](https://es.wikipedia.org/wiki/Arcos_de_la_Frontera): 36.7483, -5.8063.
- [Grazalema](https://es.wikipedia.org/wiki/Grazalema): 36.7586, -5.3692.
- [Córdoba](https://en.wikipedia.org/wiki/C%C3%B3rdoba,_Spain): 37.89, -4.78.
- [Mérida](https://en.wikipedia.org/wiki/M%C3%A9rida,_Spain): 38.9, -6.3333.
- [Cáceres](https://en.wikipedia.org/wiki/C%C3%A1ceres,_Spain): 39.4833, -6.3667.
- [Toledo](https://en.wikipedia.org/wiki/Toledo,_Spain): 39.8567, -4.0244.
- [Zaragoza](https://en.wikipedia.org/wiki/Zaragoza): 41.65, -0.8833.
- [Andorra la Vella](https://en.wikipedia.org/wiki/Andorra_la_Vella): 42.5, 1.5.

Andere Gemeindereferenzkoordinaten stammen unverändert aus der vorherigen Version. **Keine privaten Unterkunftskoordinaten**. Die Karte zeigt bei Alternativen (z. B. „Cádiz / El Puerto de Santa María“) ausdrücklich nur die zuerst genannte Referenzstadt. Kitesurfverleih und Winterinfrastruktur sind vor Ort zu prüfen. Die Euro-5-Zufahrtsberechtigung des Hyundai in städtischen Umweltzonen sowie Werkstattkontrolle vor Fahrtantritt bleiben offen.

Die Routendaten stehen direkt in [`plan.html`](plan.html) (`const ROUTE`), die englischen und spanischen Texte jeder Station in den Blöcken `en` und `es`.

## Lokal ansehen

```bash
python3 -m http.server 8000
```

Dann `http://localhost:8000` öffnen (Journal) bzw. `http://localhost:8000/plan.html` (Reiseplan). Die Inhalte lassen sich prüfen mit:

```bash
node scripts/validate-content.mjs
node scripts/validate-plan.mjs
node --test scripts/seo.test.mjs
node --test scripts/journal.test.mjs
node --test scripts/language.test.mjs
```

Die SEO-Checkliste, RED/GREEN-Nachweise und offenen Punkte stehen in [`docs/seo.tdd.md`](docs/seo.tdd.md).

`validate-plan.mjs` überprüft lückenlose Übernachtungen, das Osterfenster in Spanien, die Kite-Woche, die Marker-Gruppierungslogik und die gegenseitige Verlinkung von Journal und Reiseplan.

## Veröffentlichung

Pushes auf `master` werden nach erfolgreicher Prüfung beider Skripte automatisch über GitHub Pages veröffentlicht. Dabei erscheint das Journal als Startseite und der Reiseplan unter `plan.html`. Der frühere Branch `vacation-plan` ist in `master` aufgegangen und wird nicht mehr separat veröffentlicht.

## Gestaltung

Die Seite nutzt statisches HTML, CSS und Leaflet. Die Schriftarten Bricolage Grotesque (Überschriften) und Figtree (Fließtext) werden lokal aus `assets/fonts/` geladen; die jeweiligen SIL-OFL-Lizenzen liegen daneben. Gemeinsame Farben, Schriftgrößen und Abstände stehen in `tokens.css`, das Journal nutzt `design-system.css`, der Reiseplan `plan.css`. Die Fotos unter `assets/found/` stammen von Wikimedia Commons (zwei davon zeigt das Journal); Urheber und Lizenz stehen in `assets/found/credits.json`.

Das Farbschema folgt auf beiden Seiten zunächst der Systemeinstellung. Der Mond-/Sonnen-Schalter oben rechts speichert die eigene Auswahl lokal im Browser. Die Kartendarstellung wechselt passend zwischen CARTO Voyager und Dark Matter.

Das Journal zeigt den neuesten Eintrag (höchste `route_order`) zuerst. Suche und Statusfilter erscheinen ab sechs veröffentlichten Einträgen (`TOOLS_FROM` in `index.html`).

Die gestalterischen Entscheidungen und Prüfgrenzen sind in [`docs/design-review.md`](docs/design-review.md) dokumentiert.
