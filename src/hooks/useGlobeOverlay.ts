import { useEffect, useState } from 'react';
import type { Feature } from 'geojson';
import type { CustomOverlayGeoJSON } from '../components/AtlasGlobe';
import type { HistoricalOverlayId } from '../data/historicalOverlayEras';

export interface GlobeOverlayState {
  /** Pass to `AtlasGlobe`. The identity changes only when the overlay changes. */
  geojson: CustomOverlayGeoJSON | null;
  /** Name of the migration route or hominin range in the overlay, if any. */
  migrationName: string | null;
}

const EMPTY_OVERLAY: GlobeOverlayState = { geojson: null, migrationName: null };

/** Sea crossings are dashed, as they are on the locator map in the genealogy explorer. */
const dashSeaCrossing = (line: Feature): Feature => ({
  ...line,
  properties: { ...line.properties, dashed: line.properties?.domain === 'maritime' },
});

/**
 * Merges the visible map overlays and the selected migration route into one overlay for
 * the globe. The two geometry modules load on first use. `overlayOpacity` scales the map
 * overlays only, so a migration route stays easy to read.
 */
export function useGlobeOverlay(
  overlayIds: HistoricalOverlayId[],
  migrationRouteId: string | null,
  overlayOpacity = 1
): GlobeOverlayState {
  const [state, setState] = useState<GlobeOverlayState>(EMPTY_OVERLAY);

  useEffect(() => {
    if (overlayIds.length === 0 && !migrationRouteId) {
      setState(EMPTY_OVERLAY);
      return;
    }
    let isStale = false;
    const load = async () => {
      const [historical, migration] = await Promise.all([
        overlayIds.length > 0
          ? import('../data/historicalMapOverlays').then((m) =>
              m.buildCombinedHistoricalOverlaysGeoJSON(overlayIds, overlayOpacity)
            )
          : null,
        migrationRouteId
          ? import('../data/humanGenealogyData').then((m) =>
              m.buildGenealogyMigrationGeoJSON(migrationRouteId)
            )
          : null,
      ]);
      if (isStale) return;
      const collect = (kind: keyof CustomOverlayGeoJSON) => [
        ...(historical?.[kind].features ?? []),
        ...(migration?.[kind].features ?? []),
      ];
      setState({
        geojson: {
          polygons: { type: 'FeatureCollection', features: collect('polygons') },
          lines: {
            type: 'FeatureCollection',
            features: [
              ...(historical?.lines.features ?? []),
              ...(migration?.lines.features ?? []).map(dashSeaCrossing),
            ],
          },
          labels: { type: 'FeatureCollection', features: collect('labels') },
        },
        migrationName: migration?.labels.features[0]?.properties?.name ?? null,
      });
    };
    load().catch((error) => console.warn('Could not load the map overlay.', error));
    return () => {
      isStale = true;
    };
  }, [overlayIds, migrationRouteId, overlayOpacity]);

  return state;
}
