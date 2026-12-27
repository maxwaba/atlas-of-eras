# Atlas of Eras: an interactive 3D atlas of human history

Atlas of Eras is a 3D globe that covers human history from 3.3 million BCE to 2026 CE. It is built with React, TypeScript, Tailwind CSS, MapLibre GL JS 5, and Three.js, and it needs no paid API keys.

## Quick start

```bash
npm install
npm run dev
```

Open the local URL that Vite prints, usually `http://localhost:5173`.

To check types and create a production build in `dist/`, run `npm run build`.

## What's included

- **210 chapters**, from 3.3 million BCE to 2026 CE, with primary-source quotes from two perspectives, image galleries, scale comparisons, and videos. They run from the first stone tools and the invention of writing through Rome, the Iberian empires, New Mexico, the World Wars, the USSR, the Space Race, the internet, and AI.
- **Search** across chapters, map pins, overlays, and migration routes. To open it, press `⌘K`, `Ctrl+K`, or `/`.
- **Meanwhile Across Earth**, a panel in each chapter that lists what else was happening at the same time.
- **Science Labs** that simulate orbital mechanics, internet packet switching, and Transformer attention.
- **Writing & Prehistory Lab** that morphs an ox head into the letter A, writes your name in ancient scripts, turns clay tokens into cuneiform, and knaps stone tools.
- **Earth perspectives**: High Orbit, Regional, and Terrain Close-Up set how far the camera sits above each chapter. High Orbit is the default and keeps the curved horizon in view, except in a few chapters about a single site.
- **Animated routes** for ships, caravans, aircraft, spacecraft, and undersea cables. To pin a card with the vessel, crew, and cargo, select a route.
- **Timeline** with 10 thematic pathways, 17 campaign sub-timelines, and a documentary tour. The globe turns toward where history is happening as the year changes.
- **Photo pins** that place 313 historical images on the 3D terrain in 95 chapters.
- **Genealogy explorer** with ancient humans, archaic genes, migration routes, regional ancestry profiles, and a side-by-side region comparator. You can plot any route on the globe.
- **Maps and overlays** with 4 basemap styles, 13 historical overlays that can follow the timeline, an opacity slider, and 20 archival maps. Borders redraw to match the selected year.
- **Ice age geography**: before about 6200 BCE, the globe shows ice sheets and the land that lower seas exposed, such as Beringia and Sundaland.
- **Read-aloud narration** for each chapter, in browsers that support speech synthesis.
- **Wikipedia reader** that opens articles inside the atlas from linked text, map dots, and an archive of 749 geo-plotted entries.
- **Performance modes** (Auto, High, and Saver) that adjust map resolution, terrain, and animation to the device.
- **Phone layout** with a story sheet that rests at three heights, a timeline ruler that you flick through the years, and an Explore sheet within thumb reach. To change chapters, swipe the story's title bar left or right.
- **Offline support**: you can install the atlas as an app. After the first visit, it opens without a connection and shows the map tiles and photos that it already stored.

## Where things are

| Path | Contents |
| --- | --- |
| `src/App.tsx` | App state and the wiring between panels |
| `src/components/AtlasGlobe.tsx` | Globe, routes, fleets, map dots, and overlays |
| `src/components/` | Story drawer, timeline, top bar, and the lazy-loaded panels |
| `src/data/timelineData.ts` | Legacy chapters, plus the merged and numbered chapter list |
| `src/data/chapters*.ts`, `galleries*.ts`, `subTimelines*.ts`, `geoPhotoPins*.ts` | Chapter modules by topic |
| `src/data/historicalMapOverlays.ts`, `humanGenealogyData.ts`, `paleogeographyData.ts` | Overlay, migration, and ice age geometry, loaded on demand |
| `src/hooks/` | Overlays, phone sheets, search shortcut, narration, image prefetch, and performance budgets |
| `src/utils/cameraVantage.ts` | Camera height presets and the year-driven globe motion |
| `src/utils/timelineScale.ts` | Mapping between years and timeline positions |
| `public/sw.js`, `public/manifest.webmanifest` | Offline worker and app manifest |
