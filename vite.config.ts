import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    chunkSizeWarningLimit: 1150,
    rollupOptions: {
      output: {
        // Keeps libraries and atlas text in their own cacheable files. Everything that loads on
        // demand stays out of this list: the genealogy, map-overlay, and ice age geometry, the
        // Wikidata and ancient DNA trees, the GEDCOM parser, the Time-Machine, and the episodes.
        manualChunks(id) {
          if (/node_modules\/maplibre-gl\//.test(id)) return 'maplibre';
          if (/node_modules\/three\//.test(id)) return 'three';
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
          if (/src\/data\/(historicalImagery|galleries|geoPhotoPins)/.test(id)) return 'atlas-galleries';
          if (/src\/data\/(spanishAmericasWikiArchive|worldWikiArchive|prehistoryWritingWikiArchive)/.test(id)) return 'atlas-wiki';
          if (/src\/data\/(campaignSubTimelines|subTimelines)/.test(id)) return 'atlas-campaigns';
          if (/src\/data\/chapters(\w*Expansion|PrehistoryDeepDive|LevantHistory)/.test(id)) return 'atlas-chapters-expansion';
          if (/src\/data\/(timelineData|chapters|chapterLineageFigures|educationalData)/.test(id)) return 'atlas-chapters';
          return undefined;
        },
      },
    },
  },
});
