# Atlas of Eras: an interactive 3D atlas of human history

Atlas of Eras is a 3D globe that covers human history from 300,000 BCE to 2026 CE. It is built with React, TypeScript, Tailwind CSS, MapLibre GL JS 5, and Three.js, and it needs no paid API keys.

## Quick start

```bash
npm install
npm run dev
```

Open the local URL that Vite prints, usually `http://localhost:5173`.

To check types and create a production build in `dist/`, run `npm run build`.

## What's included

- **144 chapters** with primary-source quotes from two perspectives, image galleries, scale comparisons, and videos. They run from the first *Homo sapiens* through Rome, the Iberian empires, New Mexico, the World Wars, the USSR, the Space Race, the internet, and AI.
- **Animated routes** for ships, caravans, aircraft, spacecraft, and undersea cables.
- **Timeline** with 10 thematic pathways, campaign sub-timelines, and a documentary tour.
- **Genealogy explorer** with ancient humans, migration routes, and the ancestry of Spanish-speaking and world populations. You can plot any route on the globe.
- **Maps and overlays** with 4 basemap styles, historical borders that can follow the timeline, and a vault of archival maps.
- **Wikipedia reader** that opens articles inside the atlas from linked text, map dots, and an archive of 630 geo-plotted entries.
- **Performance modes** (Auto, High, and Saver) that adjust map resolution, terrain, and animation to the device.

## Where things are

| Path | Contents |
| --- | --- |
| `src/App.tsx` | App state and the wiring between panels |
| `src/components/AtlasGlobe.tsx` | Globe, routes, fleets, map dots, and overlays |
| `src/components/` | Story drawer, timeline, top bar, and the lazy-loaded panels |
| `src/data/timelineData.ts` | Legacy chapters, plus the merged and numbered chapter list |
| `src/data/chapters*.ts`, `galleries*.ts`, `subTimelines*.ts` | Chapter modules by topic |
| `src/data/historicalMapOverlays.ts`, `humanGenealogyData.ts` | Overlay and migration geometry, loaded on demand |
| `src/utils/timelineScale.ts` | Mapping between years and timeline positions |
