# Balance 2.1

480×480 blue topographic watchface for Amazfit Balance 2, version 1.0.11. Registered Zepp app ID **1138581** on November 27, 2026. All six Balance 2 device sources are declared (classic 9568512, 9568513, 9568515 and latest firmware 9572608, 9572609, 9572611); the original Active Max sources remain declared. No store submission was performed.

Version 1.0.11 adds one native face-editor setting, **AOD: Time / Full** (long-press the face, open the pencil/edit screen, then tap or swipe the AOD row). Time is the default and retains the existing grey clock. Full adds the normal-position tick ring and all six edge texts in the same #858B8C grey, on pure black. It excludes panels, height lines, diagonals, weather, HR and graph artwork. The normal face matches 1.0.10 pixel for pixel. Orange is unchanged.

Full edge data is a last-wake snapshot, including date and world time; only central time advances in AOD. This avoids AOD complication/sensor polling. Native edit ID 501 stores Time (100900) or Full (100901), read only at build/normal resume. In Full mode, changed edge snapshots are saved on normal pause to a bounded 512-byte app-data file, balance21-aod.bin, for cold AOD restoration. Invalid/missing files fall back to labelled -- values until the next normal wake. Time mode does not save/load that snapshot. There is no AOD minute file I/O or settings read. Both modes stop normal sensor listeners and keep the same time-only minute path.

Validation passed: existing runtime checks, 1,440 minutes in each AOD style, cold Full restore, missing/corrupt snapshot and invalid-choice fallback, Full-to-Time visibility cleanup, 100 Full sleep/wake cycles, shared Neo harness regression, normal-face pixel equality, compilation, packaged edit-mode/AOD-resource checks and manifest hashes. The Full sample lights 21,950 of 180,960 circular-dial pixels (12.13%), versus 11,255 (6.22%) for Time. Full is experimental: it exceeds Zepp's recommended 10% AOD lit-pixel coverage and needs hardware validation for native editing, display acceptance, snapshot persistence, brightness and battery use. No battery-life claim is made.

Version 1.0.10 adds fixed HR graph limits **50 / 130 bpm**, using the first approved HR-limit mockup (`mockups/balance-2.1/hr-limits.png`). Their centres are (125,318) and (355,318), mirrored from the existing weather limits at (125,162) and (355,162). The labels use the same native TEXT widget, 18px font, alignment and #F5F6F5 colour as the weather limits. Both are created once for normal display, without additional refresh work or AOD changes. The later 10px-offset mockup was rejected; weather label positions remain unchanged. These are fixed scale bounds, not daily measured extrema. Runtime/AOD tests, label geometry/style checks, visual review, compilation and final package hashes/app identity passed. Orange was not rebuilt.

Version 1.0.9 matches Infocal Classic's current default teal contour artwork exactly: #4F6E71 at full opacity, with identical alpha/geometry and original line width. Previously Balance 2.1 used #496567 at 0.9348235 opacity. The main backdrop is now pure black #000000, matching Classic, rather than #030506. Native weather frames and marker border assets use the corresponding background. Text, bands, graphs, ticks, layout, AOD and runtime logic are unchanged. The parked Orange variant retains its former backdrop and contour treatment through explicit generator overrides. Byte-for-byte Classic contour comparison, backdrop checks, visual review, runtime/AOD tests, compilation and package hash/app-identity verification passed.

Version 1.0.8 restores the top/bottom plain dots to 13px diameter. The blue edge values, blue-to-grey graphs, white hours/edge labels, 83% grey minutes, height lines and other geometry retain 1.0.7. A separate Balance 2.1 Orange project is registered as app ID 1138765; the shared asset, preview and test scripts select it with `--orange`. Runtime and geometry are identical across the two variants; only the orange edge values and panel-to-orange graph gradients differ. Both variants passed runtime/AOD checks, artwork comparison, compilation and bundle/installed-identity verification.

Version 1.0.7 installs the approved November 28 mockup: hours and white edge labels use pure white #FFFFFF; minutes use #D4D4D4 (212/255, approximately 83%). Blue edge values keep their colour. The top/bottom ticks are plain 15px dots, without the trial date/power icons. Other colours, height lines, fonts/sizes, layout, AOD and runtime behaviour are unchanged. Dedicated hour/edge colours preserve the existing weather/HR marker colours. All 101 native weather frames include the current background. Runtime tests, generated glyph RGB checks (61 assets), visual review, compilation and final bundle hashes passed.

Version 1.0.6 installs the approved 25.3px edge font (26.5% above the original 20px), retaining the 2.35px tracking and band geometry from the reviewed mockup. Rim glyph stroke weight scales proportionally to 0.4048px; metric advances are generated at the new size. Height-line RGB increases another 10%, from #425c5e to #496567, retaining opacity 0.9348235 and the exact original alpha/width. RGB is increased instead of exceeding full opacity. All 101 weather frames include the brighter contours. Runtime checks, glyph-border checks, unchanged contour-alpha verification, visual review, compilation and final bundle hashes passed. The larger font is mockup-approved; long values approach the rounded band ends.

Version 1.0.5 is the final visual adjustment for now: height lines are 15% brighter than 1.0.4 (opacity 0.81289 to 0.9348235), retaining their original approximately 2.19px average width. The original contour PNG still matches byte for byte. All other appearance and runtime behaviour are unchanged. Runtime checks, brightness/width checks, visual review, compilation and final bundle hashes passed.

Version 1.0.4 restores the original height-line width (about 2.19px average) and retains 1.0.3 brightness (opacity 0.81289). The requested brightness reduction was withdrawn before delivery. The original Classic contour PNG is reused byte for byte; all native weather background frames are regenerated. Ticks, diagonals, fonts, layout, sensors and AOD remain unchanged. Original contour pixels, brightness, runtime checks, compilation and final bundle hashes validate.

Version 1.0.3 doubles the height-line width and increases their brightness another 30% (opacity 0.6253 to 0.81289). The original filled vector contours receive a round outline equal to the previous measured mean line width, then render at high resolution. Raster measurement changes from approximately 2.19px to 4.21px average width. Ticks, diagonal strokes and layout remain as in 1.0.2. Mockup and production share the contour renderer; native weather frames include the revised contours. Runtime checks, visual review, line-width measurement, compilation and bundle hashes passed.

Version 1.0.2 brightens only the diagonals and height lines by another 30% for readability on the Balance 2. Contour opacity increases from 0.481 to 0.6253. Diagonal RGB changes from #727b80 to #94a0a6 at the same 0.78 opacity, avoiding opacity saturation. Tick colours and geometry remain as in 1.0.1. The 101 native weather frames include the updated background. Runtime checks, pixel checks (brighter background, identical tick colours), compilation and bundle hashes passed.

Version 1.0.1 makes the ticks (including the circular top/bottom markers), diagonal lines and height lines 30% brighter. Major/minor tick RGB channels are multiplied by 1.3; diagonal opacity changes from 0.6 to 0.78 and contour opacity from 0.37 to 0.481. Shared drawing parameters keep the mockup and production assets consistent, including all 101 weather-marker background frames. Geometry, field text, graph colours and runtime behaviour are unchanged. Pixel comparison confirms no background channels became darker; runtime checks and compact package manifest hashes pass.

The artwork follows the approved layout and subsequent colour/dot mockups: recreated Balance 2 numerals, white hours and grey minutes, blue-grey curved edge bands, Classic topographic contours, four diagonal lines, 13px circular top/bottom ticks, and matching dashed weather/heart arcs with circular current-value markers. Clock digits use the measured reference geometry and fixed 92px advances; every possible time has been checked for overlap and bounds. The only editable choice is AOD style; normal-face fields and appearance are fixed.

Clockwise fields are weekday/day/month, first world clock, distance in km, battery, steps, and the next sunrise or sunset. The world field retains Classic's EST. label and Washington DST fallback when firmware provides no valid first clock. Weather opens the native Weather app when tapped.

Weather uses native WEATHER_CURRENT text and a 101-frame native IMG_LEVEL binding, inherited from the hardware-tested Classic approach. The curved frames include the underlying artwork, so positive progress removes the static low-end fallback cleanly. No guessed current reading drives the marker. Invalid or missing forecast bounds hide the marker. Trimmed proportional temperature glyphs fix the padded-digit spacing; the optional native text getter centres the icon/value pair when available. If the getter is absent, the genuine native temperature remains live with the approved two-digit layout as its positioning fallback. Negative min/max labels have room clear of the diagonals. Temperature and HR use the same 41px bitmap font.

Heart rate reads passive HEART.last only, updates on LAST events and minute fallback, and maps 50–130 bpm to the lower arc. It never requests continuous measurements. Missing HR hides its marker. Normal sensor listeners detach on pause/AOD and reconnect on resume. Both AOD styles use four grey three-line time digits on black; the AOD minute callback reads hour/minute and updates changed digits only. There are no polling timers, custom network requests, or settings reads on that minute path.

## Build

From this directory:

```powershell
npm install
npm test
npm run build
npm run preview
```

`npm run build` compiles the standalone package into `dist/*.zab` with Zeus CLI. The original artwork generator depends on local workspace mockups and Classic source assets and is not included here; the committed `assets/active-max/` and `watchface/index.js` are the current 1.0.11 output. `npm run preview` uploads a developer preview and regenerates the QR files.

Validation passed: six fields and sensor changes, distance conversion/fallback, native weather binding and app shortcut, negative temperatures, missing/degenerate forecasts, passive HR and clamped marker, sun-event rollover, world-clock DST, 1,440 normal numeral layouts, 1,440 AOD minutes, cold AOD, resume and listener cleanup. Zepp JS/resource compilation passed; bundle manifest MD5 hashes validate. Runtime previews are software renders with sample data, not hardware screenshots. Actual device rendering, native weather progress, app navigation and battery usage still need confirmation on the watch.

Runtime previews include aod-preview.png, aod-full-preview.png and aod-editor-preview.png; they are software renders with sample data, not hardware screenshots.

## License

MIT. See [LICENSE](LICENSE).
