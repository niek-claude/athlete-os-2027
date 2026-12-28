# Athlete OS 2027

Persoonlijke webapp (PWA) voor een jaar hardlopen. React, TypeScript en Vite, zonder server. `README.md` beschrijft wat de app doet en welke regel in welk bestand staat: lees die eerst en werk hem bij als gedrag verandert.

## Controleren

```
npm ci
npm test         # vitest, alleen tests/**/*.test.ts
npm run build    # typecontrole en productieversie
```

Draai na elke wijziging `npm test` en `npm run build`. Een push naar `main` zet de app meteen online.

## Privacy

- Gegevens blijven op het toestel, in IndexedDB. Geen server, account, analytics of externe verzoeken.
- Zet nooit exports, metingen of andere persoonlijke gegevens in git, ook niet in tests.

## Opslag

- Gebruikers hebben al gegevens op hun toestel. Oude gegevens en oude back-ups moeten leesbaar blijven.
- Een nieuw veld hoort in `src/lib/types.ts` én in de leesfuncties van `src/lib/backup.ts`. Vergeet je die, dan verdwijnt het veld bij het importeren, en een instelling ook bij elke start.
- Een nieuwe instelling krijgt een standaardwaarde in `defaultSettings`. Test dat een back-up het veld bewaart en onzin weigert.
- Verander geen bestaande id's (wedstrijden, badges, klachten, keuzemomenten): opgeslagen gegevens verwijzen ernaar.

## Taal

- Code-commentaar, tests, commits en README zijn in het Nederlands. Schrijf kort en gewoon.
- Elke zichtbare tekst staat in twee talen: `t('Opslaan', 'Save')`. Gebruik in vaste lijsten een getter, anders wisselt de tekst niet mee.
- Getallen en datums gaan via `num`, `locale` en de hulpfuncties in `src/lib/`.

## Code

- Rekenregels staan in `src/lib/` als gewone functies, los van React, met tests. Vaste gegevens staan in `src/data/`, schermen in `src/screens/`.
- Geef datum en uur mee als parameter (`now`, `hour`). Gebruik voor vandaag `today()` uit `src/lib/dates.ts`: die rekent in Amsterdamse tijd.
- Het schema wordt steeds opnieuw berekend uit instellingen en logs. Sla geen berekend schema op.
- Opslaan loopt via `src/store.tsx`, niet rechtstreeks vanuit een component naar `db.ts`.
- `plan.ts`, `belasting.ts`, `bijstellen.ts` en `schema.ts` hangen samen. Wijzig ze niet in parallelle sessies.

## Regels die blijven gelden

Verander deze alleen als daar uitdrukkelijk om gevraagd is:

- Meer lopen verhoogt het schema nooit, en gemiste trainingen worden niet ingehaald.
- Te veel lopen levert nooit een beloning op. Pijn of ziekte breekt de weekreeks niet.
- Geen badges voor gewicht of voor hoeveel kcal je eet. Beide tellen niet mee in de weekscore.
- Voedingstips noemen geen kcal, gewicht of scores en raden nooit gluten aan.
- De dag voor en na een wedstrijd blijft vrij, ook van kracht.

Faalt een test op zo'n regel, pas dan de code aan en niet de test.
