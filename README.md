# Athlete OS 2027

Webapp voor een jaar hardlopen: elke maand één loop, een bergtrail in augustus en Eindhoven in oktober. Werkt offline en bewaart alles op je eigen toestel.

## Op je telefoon zetten

De app heeft een https-adres nodig. Alleen dan kun je hem installeren en offline gebruiken.

1. Elke push naar `main` test de app en zet hem online via GitHub Pages (`.github/workflows/pages.yml`). Zet dit één keer aan bij *Settings → Pages → Source: GitHub Actions*.
2. Liever een andere host? Draai `npm install` en `npm run build` en zet de map `dist` online.
3. Open het adres op je telefoon:
   - **iPhone (Safari of Chrome):** deelknop, dan *Zet op beginscherm*.
   - **Android (Chrome):** menu, dan *App installeren*.
4. Open de app voortaan via het icoon.

**Houd steeds hetzelfde adres.** Je gegevens horen bij dat adres. Een nieuwe versie zet je dus op dezelfde site. Verhuis je toch, exporteer dan eerst en importeer op het nieuwe adres. Op iPhone hebben de browser en het icoon elk hun eigen opslag: log dus alleen via het icoon.

Wie het adres kent, ziet een lege app met het schema. Je trainingen en dagchecks staan er niet bij.

## Stappen uit Apple Gezondheid

Een webapp mag Gezondheid niet lezen. Met de app *Opdrachten* gaat het bijna vanzelf. Maak een opdracht met deze acties (namen kunnen per iOS-versie iets verschillen):

1. *Zoek gezondheidsmetingen*: type **Stappen**, startdatum **is vandaag**. Heb je ook een Apple Watch, filter dan op één bron, anders tel je dubbel.
2. *Bereken statistieken*: **Som**.
3. *Kopieer naar klembord*.

Start de opdracht, open de app en tik op *Plak stappen uit Gezondheid*.

## Back-up

Instellingen (rechtsboven) → *Exporteren*. Je krijgt een JSON-bestand met je trainings- en gezondheidsgegevens. Bewaar het privé. *Importeren* vervangt alles op het toestel. Doe dit af en toe: wis je de browsergegevens, dan is de app leeg.

Exports, `.env` en bestanden van sporthorloges staan in `.gitignore`.

## Aanpassen

| Wat | Waar |
|---|---|
| Wedstrijden | `src/data/wedstrijden.ts` |
| Schema, minuten, keuzemomenten, doelen | `src/data/schema.ts` |
| Trends in je dagboek | `src/data/themas.ts` |
| Voedingstips | `src/data/voeding.ts` |
| Rekenregels voor het schema | `src/lib/plan.ts` |
| Regels voor te veel en te weinig | `src/lib/belasting.ts` |
| Regels voor het advies | `src/lib/advies.ts` |

## Vragen en score

Vandaag stelt één vraag tegelijk, passend bij het tijdstip (`src/lib/vragen.ts`). De weekscore (`src/lib/score.ts`) is het deel van je ingevulde doelen dat je haalde. Kcal, gewicht en gemiste trainingen tellen niet mee. Vandaag telt alleen mee wat al gelukt is.

## Hardlopen

Het tabblad Hardlopen toont de huidige week, met per training de opbouw, het tempo en de hartslag. De tempo's komen uit de laatste meting die je in de app invult (`src/lib/tempo.ts`, formule van Riegel). Metingen staan alleen op je toestel en in je back-up. De trainingen met een doel staan in `WORKOUTS` in `src/data/schema.ts` en de uitleg in `src/lib/looptraining.ts`. Ze komen pas na zes weken lopen en vervallen in een lichtere week.

## Bijstellen na elke training

Na een training vraagt de app alleen wat bij die training past: tijd, km, hartslag, gevoel, pijn, gelukte blokken, en eten bij een lange loop. `src/lib/bijstellen.ts` past daarna de komende week aan en laat zien wat er verandert en waarom. Overslaan kan met een reden. Alles wordt steeds opnieuw berekend uit je updates, dus een gewijzigde update werkt meteen door.

## Badges en weekreeks

Badges staan in `src/lib/badges.ts`. Een week telt voor je reeks bij 4 ingevulde dagen. Een week met pijn of ziekte breekt hem niet. Afstandsbadges tellen alleen lopen die bij je schema passen, en er zijn geen badges voor gewicht of kcal.

## Weekterugblik en back-upherinnering

Zondag vanaf 17 uur (en nog op maandag en dinsdag) staat de weekterugblik op Vandaag (`src/lib/terugblik.ts`). Je kiest één ding om op te letten. Eens per 30 dagen vraagt de app om een back-up (`src/lib/export.ts`).

## Geschiedenis

In *Logboek* staat een maandkalender (`src/components/History.tsx`). Tik op een dag om alles van die dag te bekijken of aan te vullen. Op iPhone hebben de browser en het icoon elk hun eigen opslag: een lege app wijst je daarop en kan een back-up terugzetten.

## Taal

Nederlands of Engels kies je bovenaan *Instellingen*. In de code staat elke tekst in beide talen naast elkaar: `t('Opslaan', 'Save')` (`src/lib/taal.ts`). Vaste lijsten gebruiken een getter, zodat ze meewisselen.

## Stappen

Een webapp kan geen stappen tellen als hij dicht is en mag Gezondheid niet lezen. Laat de opdracht daarom elke avond vanzelf lopen (Opdrachten → Automatisering → Tijdstip → Voer direct uit). Hij kopieert je stappen, daarna is het één tik op *Plak uit Gezondheid*.

## Instellingen

Doelen, wat je bijhoudt, supplementen, loop-, kracht- en fietsdagen, hoe snel het schema opbouwt en of je tips krijgt, pas je aan in de app. Standaardwaarden staan in `src/data/schema.ts` en `src/lib/backup.ts`.

Voor week 1 staat er een aanloop met rustige loops, vanaf `RUN_UP_START`.

## Analyse

Het tabblad Analyse (`src/lib/analyse.ts`) bekijkt de laatste vier weken: wat goed gaat, wat je eerst aanpakt, trends ten opzichte van de periode ervoor, en wat vaak samen voorkomt. Pijn staat altijd bovenaan. Een leeg veld telt nooit als fout, en over gewicht en kcal geeft de trendtabel geen oordeel. Een gewoonte telt vanaf vier ingevulde dagen, een verband vanaf drie dagen in beide groepen. Het is rekenwerk op je toestel, geen AI. Wedstrijden open je vanuit Plan.

## Dagboek en trends

In *Logboek* schrijf je elke dag vrije tekst. Komt een thema (`src/data/themas.ts`) in twee weken op minstens drie dagen terug, dan zie je een voorstel. Dit is woordherkenning op je eigen toestel, geen AI. *Kopieer overzicht voor Claude* zet vier weken op je klembord; er gaat niets vanzelf het toestel af.

## Ontwikkelen

```
npm run dev      # lokaal draaien
npm test         # tests
npm run build    # typecontrole en productieversie
```

## Zo rekent het schema

- Zeg je "nee" bij een keuzemoment, dan begint de lange loop lager en groeit hij per week hooguit 15%, met een maximum van 2 km. Hij komt nooit boven het gewone schema. De afstand van een wedstrijd ligt vast en kan dus een iets grotere stap zijn.
- Het schema volgt je logs:
  - **Te veel** is een lange loop die minstens 20% en 2 km langer is dan gepland, veel extra loopminuten, of twee zware lopen in een week. De rest van de week en de week erna worden dan lichter.
  - **Te weinig** is minder dan 90% van de geplande lange loop in de laatste vier weken, of twee weken met hooguit één loop. Je bouwt dan verder vanaf wat je echt liep. Na weken zonder loop begin je lager.
  - Gemiste trainingen komen nooit terug en meer lopen verhoogt het schema nooit. Wedstrijdafstanden blijven staan; bij een grote sprong waarschuwt de app.
  - Alleen lopen en rugzak tellen voor deze regels. Kracht, fietsen, wandelen en krav maga niet.
- Een vraag zonder antwoord rekent voorlopig met "ja", behalve als je schema die afstand bij lange na niet haalt.
- Het schema bestaat uit blokken (`PHASES`): wennen, basis, halve marathon, herstel, heuvels, marathon en afbouwen. Elk blok heeft één soort training die steeds een stap groeit. Na hooguit vier weken opbouwen volgt een lichtere week.
- De dag voor en na een wedstrijd blijft vrij, ook van kracht.
- Eten, water, gewicht, supplementen, stappen en woon-werkfietsen staan los van het trainingsschema.
