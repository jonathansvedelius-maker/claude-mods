# taskdeck

En levande översikt över det som kör i bakgrunden: subagenter, bakgrunds-shell, dev-servrar och bevakare (Monitor).

## Vad den visar

**Panelen** öppnas och stängs med `/taskdeck`, eller med knappen ▣ Bakgrundsjobb i bandet ovanför prompten, som alltid syns. Den innehåller:

- **Statistikrad**: antal aktiva agenter och servrar, och shell/bevakare om sådana har körts i sessionen.
- **Tidslinje**: upp till sex jobb som staplar, från första start fram till "nu".
- **Aktiva kort**: spinner, titel, hur länge jobbet kört, typ och status, en `localhost:PORT ↗`-länk om en port hittats, sista raden jobbet skrev ut, och en **Stoppa**-knapp (kör `TaskStop`). Hovra så syns hela kommandot.
- **Klara**: de 12 senast avslutade jobben (✓ klar, ✕ misslyckades, ■ stoppad) med körtid. **Rensa** tar bort dem för gott, även agenter som agentlistan fortfarande rapporterar.

**Mer än den inbyggda listan:**

- **Vad agenten gör just nu**: varje verktygsanrop i agentens loop blir en rad på kortet ("› Läser register.tsx", "› Kör npm test") plus antal verktygsanrop.
- **Agentens svar och kostnad**: när en agent är klar visas första raden av svaret, körtid, antal verktyg och tokens under Klara.
- **Lever servern?** Varje server med port pingas var 5:e sekund: "● svarar 200 · 12 ms" eller "○ svarar inte", så en död server syns direkt.
- **Schemalagt**: `/loop`, ScheduleWakeup och CronCreate visas med nedräkning ("om 4m 12s") eller schema, och städas när de har körts eller tagits bort.

**Kontext och kostnad** (idé från savvy-progress): varje agentkort har en liten stapel för hur full kontexten är (lila, gul från 50 %, röd från 80 %) och en uppskattad kostnad. Överst står summan för sessionens agenter: ≈kostnad, tokens och tid. Kostnaden räknas från tokens och en pristabell (`PRICES` i `hooks/register.tsx`), så den är en uppskattning och ingen faktura.

**SVG-look på skärmar som ritar `Svg`** (appen, VS Code, mobilen): kontextstapeln på agentkorten är en rundad stapel med en gradient lila → gul → orange → röd som växer från det gamla värdet när det just ändrats, och spinnern i bandet ovanför prompten är en liten SMIL-ring i jobbets färg. Terminalen ritar samma Box-staplar och braille-spinner som förut. Tidslinjen och Clawd ligger kvar i sin `Client`, som tickar live; en `Client` kan inte rita `Svg`.

**Maskoter och modell:** varje aktivt kort har en Clawd (Claude Codes egen figur) med en hatt efter jobbet: hjälm för general-purpose och shell, safarihatt för Explore, cylinder för Plan och analys, detektivhatt för granskare, riddarhjälm för säkerhet, studentmössa för dokumentation och skrivande, keps för setup, config och CI, propellerkeps för test och debug, trollkarlshatt för guider, kockmössa för servrar, hörlurar för bevakare, tofsmössa för onboarding och init och krona för teammates och forks. Han går när jobbet kör, blinkar ibland, får kryssögon vid fel och står still när det är klart. Agentkorten visar också modell och effort ("Sonnet 5.5 · high"), läst från spawnen och agentens egna modellanrop.

**Responsiv:** Clawd är liten (6×4 pixlar ritade med halvblock, sex tecken brett och två rader högt) och syns ner till 30 kolumner, under det blir det en spinner. Under 52 kolumner försvinner tidslinjen, korten blir kompakta och kommandot syns alltid. Från 100 kolumner står korten två och två. Maskoter och tidslinje ritas med färgade boxar, inte tecken, så de ser rätt ut även i appens proportionella font.

**Säkra knappar:** Stoppa och Rensa vill ha två tryck ("Säker?"). Klara visar 5 jobb, "Visa fler" visar resten.

**Bandet ovanför prompten** visar en kort rad (spinner, antal per typ, portar, **Visa**-knapp) så länge något kör. Raden läggs under det andra mods ritar i bandet, så inget döljs. Under en enkät syns inget.

**Panelen öppnas direkt** när en chatt startar, en gång per chatt. Stänger du den förblir den stängd tills nästa chatt eller `/taskdeck`.

## Vad den följer och hur

- **Agenter**: `$.agent.list()` pollas varje sekund. Agenter som försvinner ur en lista som inte är tom markeras som klara, men en tom lista räknas inte som bevis för det.
- **Bakgrunds-Bash**: anrop som ger tillbaka ett `backgroundTaskId` blir ett shell-kort. Output-filen läses var tredje sekund för sista raden.
- **Monitor**: anrop som ger ett `taskId` blir ett bevakarkort.
- **TaskStop**: ett lyckat stopp markerar jobbet som stoppat.
- **Task notifications**: `<task-notification>` i användarmeddelanden avslutar kortet med rätt status.
- **Stop-hooken**: vid varje stopp skickar motorn med listan över bakgrundsjobb som fortfarande kör. Shell och bevakare som inte finns med räknas som klara.

Max 60 jobb sparas. De äldsta avslutade försvinner först, aktiva rörs aldrig.

## Hur portar hittas

1. **Från kommandot**: `--port N`, `PORT=N`, `http.server N`, en `localhost:N`-URL i server-liknande kommandon (dev/serve/start/preview …), annars standardportar (vite 5173, next dev 3000, astro dev 4321, http.server 8000). Klientkommandon som curl, git, ssh och psql ignoreras.
2. **Från outputen**: rader som "Local: http://localhost:5173" eller "listening on …" i början av output-filen.

Shell med port visas som **Server**.

## Installation

```bash
claude plugin marketplace add jonathansvedelius-maker/claude-mods
claude plugin install taskdeck@claude-mods
```

Starta om Claude Code eller öppna en ny session. Se [huvud-README](../README.md) för skrivbordsappen.

## Säkerhet

Shell-utskrift läses bara från Claude Codes egen uppgiftsmapp (`/tmp/claude-*/…/tasks/*.output`), efter att länkar lösts upp. En sökväg någon annanstans i ett verktygsresultat läses aldrig. Utskriftsrader rensas från terminalstyrning (CSI och OSC, även 8-bitars C1, och kontrolltecken) innan de ritas.

## Kända begränsningar

- Portarna hittas heuristiskt och kan bli fel, eller saknas helt.
- Tidslinjen och spinnrarna ritas med text (`━`, `·`, braille-tecken), inte riktig grafik.
- Panelen öppnas vid start även om en annan mods panel redan är öppen. En mod kan inte se andra mods paneler.
