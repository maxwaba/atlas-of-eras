# Plus Ultra: Interactive 3D Maritime & Colonial Atlas (1402–1853)

A cinematic, interactive 3D historical atlas built with **React, TypeScript, Tailwind CSS, and MapLibre GL JS v5** (no paid API keys required).

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

## What's Included
- **Live Sailing Treasure Fleets & Character Voyages (`src/components/AtlasGlobe.tsx`):** Custom directional tall ships, river steamboats, and overland caravans continuously sail and march along historical routes as time progresses—carrying documented cargoes (Potosí silver *pieces of eight*, Moluccan cloves, Drake's captured *Cacafuego* treasure, Humboldt's 60,000 specimens, Baring Brothers' $15M Louisiana Purchase bonds, and German emigrant packets) alongside cumulative era sea lanes.
- **25 Multi-Empire Chapters (`src/data/timelineData.ts`):** Chronologically weaves **Spanish**, **German**, **British**, **French**, and **U.S.** expansion and Indigenous resistance:
  - *Spanish Empire:* Canary Islands, Columbus, Tordesillas, Balboa & Ponce de León's Gulf Stream, the *Asiento* & Middle Passage, Magellan–Elcano (*Nao Victoria*), Cortés & Tenochtitlan, Cabeza de Vaca, Coronado, Potosí / *Flota de Indias* / Manila Galleons, Vilcabamba, Oñate & Acoma, Santa Fe, 1680 Pueblo Revolt, Alta California (*San Carlos*), and Wars of Independence.
  - *German Activity:* **Klein-Venedig** (1528–1546 Welser Augsburg colony in Venezuela), **Alexander von Humboldt's** 1799–1804 scientific expedition (*Pizarro*), and **German Transatlantic Migration** (Bremerhaven packets, *Adelsverein*, Forty-Eighters, and the unbroken 1847 Meusebach–Comanche Treaty).
  - *British Activity:* **Sir Francis Drake's *Golden Hind*** silver heist & circumnavigation (1577–1580), **Jamestown (*Susan Constant*) & *Mayflower*** Atlantic colonies, Seven Years' War, and the **1763 Havana–Florida swap**.
  - *French Activity:* **Marquette, Jolliet & La Salle's** Mississippi claim (*La Louisiane*, 1682), ***La Belle*** Gulf voyage, New Orleans, Haitian Revolution, and Napoleon's **1803 Louisiana Purchase ($15M)**.
  - *Purchases & Forced Removals:* **1803 Louisiana Purchase ($15M)**, **1819 Adams–Onís Florida Purchase ($5M)**, **1830–1839 Trail of Tears** (Cherokee Northern overland march & Mississippi/Arkansas steamboat removals), **1848 Mexican Cession ($15M)**, and **1853 Gadsden Purchase ($10M)**.
- **Multi-Power HUD & Granular Layer Controls (`src/components/CompassHUD.tsx`):** Filter by Empire/Power (*Spain, Britain, France, Germany, U.S.*), route category, live sailing ships/sea lanes, and 3D AWS Terrarium DEM terrain relief.
- **4-Tab Story Drawer (`src/components/StoryDrawer.tsx`):** Overview with live *Documented Voyages & Cargo Manifest*, dual primary-source *Sources* (Imperial/Federal vs. Indigenous/Counter), live *Wikipedia* REST API summaries, and lazy-loaded *Video* documentaries.
