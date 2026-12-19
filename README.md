# Balance 2.1

Version **1.2.0**, app ID **1138581**. Original blue topographic Balance 2.1 watch face for round-screen Amazfit watches: 480×480 (Balance 2 family, Balance 3, Balance, Active Max, Cheetah Pro, T-Rex 3 family and others), 466×466 (Active 3 Premium, Cheetah 2 Pro, T-Rex 3 Pro 44 mm, T-Rex Dual Solar) and 454×454 (T-Rex 2, Cheetah Round, T-Rex Ultra). Each target ships native-resolution artwork under `assets/r480`, `assets/r466` and `assets/r454`; widget geometry is written in a 480-pixel reference space and scaled at runtime from the device width.

## Face and editor settings

Layered artwork keeps the original Balance 2.1 look as the default: pure black backdrop, topographic contours, blue-grey curved edge panels, height lines, diagonals, ticks, graphs, dashed weather/heart arcs, native weather frames, battery and heart-rate indicators.

Long-press the face and open the pencil/edit screen. The compact 24px Infocal-Classic-style editor has 10 rows:

- **Top, Top right, Bottom right, Bottom, Bottom left, Top left** — six independent edge complication slots. Each opens a native full-screen list with the 12 Infocal Classic fields: Date, World time, Distance, Battery, Steps, Next sun event, Calories, Heart rate, Temperature, Sunrise, Sunset, Empty. Defaults are the original face: Date, World time, Distance, Battery, Steps, Next sun event.
- **Main** — 21 colours. Index 0 is the original blue; recolours the edge panels (derived dark shade), ticks, diagonals, graphs, heart label and rim values through pre-generated layers (`layers/base-{main}.png`, `rim/value/{main}/*`).
- **Accent** — 21 colours (original teal first). Recolours the height-line contours (`layers/contours-{accent}.png`).
- **Height lines** — Off / On (On by default) shows or hides the contour layer.
- **AOD** — Time (default, grey clock on black) or Full (tick ring and all six edge texts in grey from the last awake snapshot, restored cold from `balance21-aod.bin`).

Edge fields render with a white label and a main-colour value, e.g. `FRI 27 NOV`, `EST. 04:09`, `DIST 6.4 KM`, `BATT 78%`, `STEPS 8496`, `SET 15:42`, `CAL 1234`, `HR 56`, `TEMP 21C`, `RISE 07:12`.

## Balance Timer, Health Overview and Weather

Companion apps: **Balance Timer**, app ID **1139772**, and **Health Overview**, app ID **1139582**. Any edge slot set to **World time** shows the first world clock normally (`EST.` label with the New York/Washington DST-aware fallback) and switches to a curved `TMR MM:SS` / `TMR H:MM:SS` countdown while Balance Timer runs. Tapping that slot opens Balance Timer when installed. Tapping the heart-rate area opens Health Overview when installed. Launches are checked with `getAppIdByName`, so nothing happens if the companion app is absent. Tapping the weather area opens the watch's built-in Weather app.

## Runtime notes

The face uses the modern API 2.0 bridge in `modern-adapter.txt` (`@zos/ui`, `@zos/sensor`, `@zos/router`, `@zos/fs`, `@zos/device` and guarded `@zos/share-storage`). API 2.0 keeps T-Rex 2 (API 2.1) compatibility; on firmware without share-storage or `getAppIdByName` the World time slot shows world time only and the companion shortcuts stay inactive. Only an active countdown gets a one-second interval; intervals stop in AOD, on pause/destroy and when the countdown ends. Weather uses native `WEATHER_CURRENT` text and a 101-frame `IMG_LEVEL` binding; invalid or missing forecast bounds hide the marker. Heart rate reads passive `HEART.last` only, updates on LAST events and minute fallback, and maps 50–130 bpm to the lower arc. Sensor listeners detach on pause/AOD. Both AOD modes keep a time-only minute path with no polling timers, network requests or settings reads.

Full AOD is a last-wake snapshot, saved on normal pause to a bounded 512-byte app-data file (`balance21-aod.bin`); invalid or missing files fall back to labelled `--` values until the next normal wake. Time mode does not save or load that snapshot.

## Build

```powershell
npm install
npm run generate
npm test
npm run build
npm run verify
npm run preview
```

`npm run generate` rebuilds `watchface/index.js` from `baseline-runtime.txt` and `modern-adapter.txt` via `scripts/balance21-timer-runtime.cjs`. `npm run artwork` regenerates `assets/r480` with `scripts/artwork.cjs` and rescales `assets/r466`/`assets/r454`; committed assets mean normal builds do not need the generator. `npm run build` builds every declared target with the full device catalogue from `scripts/device-catalogue.cjs`; `npm run preview` uploads a Balance 2 developer preview and regenerates the QR files. `npm run verify [zab]` checks packaged assets, device sources and editor rows.

## History

- 1.0.1–1.0.11: original Balance 2.1 work (brightness and contour tuning, edge font enlargement, HR scale 50/130, pure white hours / grey minutes, restored dot ticks, matching Classic contour artwork, AOD Time/Full option).
- 1.1.0: configurable six-slot edge complications with native field lists, Main/Accent colour variants, Height lines setting, three native resolutions (480/466/454) and compact 10-row editor. The default settings reproduce the original colour and layout.
- **1.2.0**: modern API 2.0 runtime bridge; Balance Timer countdown in any World time slot with a tap zone opening Balance Timer; heart-rate area opens Health Overview; guarded share-storage and installed-app checks keep older firmware working (world clock only).
