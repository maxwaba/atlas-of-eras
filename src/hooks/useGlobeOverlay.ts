import { useEffect, useMemo, useState } from 'react';
import type { Feature } from 'geojson';
import type { CustomOverlayGeoJSON } from '../components/AtlasGlobe';
import type { HistoricalOverlayId } from '../data/historicalOverlayEras';

export interface GlobeOverlayState {
  /** Pass to `AtlasGlobe`. The identity changes only when the overlay changes. */
  geojson: CustomOverlayGeoJSON | null;
  /** Name of the migration route or hominin range in the overlay, if any. */
  migrationName: string | null;
  /**
   * Climate phase on the globe, such as `🧊 Last Glacial Maximum (−120m Sea Level)`.
   * `null` when the ice age layer is off or the coastlines match today's.
   */
  paleoPhaseLabel: string | null;
}

export interface GlobeOverlayOptions {
  /** Timeline year, negative for BCE. Both options below need it. */
  selectedYear?: number;
  /** Draws ice sheets and exposed shelves in the years that had them. */
  showPaleogeography?: boolean;
  /** Draws the borders of `selectedYear` in place of each overlay's full extent. */
  dynamicBorders?: boolean;
}

/**
 * The last year that `getPaleogeographyPhase` can report as active. It keeps the geometry
 * from loading for readers who never scrub back that far.
 */
const LAST_PALEOGEOGRAPHY_YEAR = -6200;

const loadHistorical = () => import('../data/historicalMapOverlays');
const loadMigration = () => import('../data/humanGenealogyData');
const loadPaleogeography = () => import('../data/paleogeographyData');

/** Loads a module when it's first needed, and keeps it. Pass a stable `load`. */
function useLazyModule<T>(load: () => Promise<T>, isNeeded: boolean): T | null {
  const [loaded, setLoaded] = useState<{ module: T } | null>(null);
  const shouldLoad = isNeeded && !loaded;

  useEffect(() => {
    if (!shouldLoad) return;
    let isStale = false;
    load()
      .then((module) => {
        if (!isStale) setLoaded({ module });
      })
      .catch((error) => console.warn('Could not load the map overlay.', error));
    return () => {
      isStale = true;
    };
  }, [load, shouldLoad]);

  return isNeeded && loaded ? loaded.module : null;
}

/** Sea crossings are dashed, as they are on the locator map in the genealogy explorer. */
const dashSeaCrossing = (line: Feature): Feature => ({
  ...line,
  properties: { ...line.properties, dashed: line.properties?.domain === 'maritime' },
});

/** The ice age layer draws Beringia from bathymetry, so drop the rougher outline. */
const isDuplicateBeringia = ({ properties }: Feature) =>
  properties?.overlayId === 'hominin-ranges' && properties.id === 'beringia';

/**
 * Merges the ice age layer, the visible map overlays, and the selected migration route
 * into one overlay for the globe, from bottom to top. The geometry modules load on first
 * use. `overlayOpacity` leaves the migration route alone, so it stays easy to read.
 *
 * The year reaches the geometry only through `paleoKey` and `bordersKey`. While the
 * timeline scrubs inside one ice step and one set of borders, both keys hold still, and so
 * does the identity of `geojson`.
 */
export function useGlobeOverlay(
  overlayIds: HistoricalOverlayId[],
  migrationRouteId: string | null,
  overlayOpacity = 1,
  { selectedYear, showPaleogeography = false, dynamicBorders = false }: GlobeOverlayOptions = {}
): GlobeOverlayState {
  const historicalModule = useLazyModule(loadHistorical, overlayIds.length > 0);
  const migrationModule = useLazyModule(loadMigration, migrationRouteId !== null);
  const paleoModule = useLazyModule(
    loadPaleogeography,
    showPaleogeography && selectedYear !== undefined && selectedYear <= LAST_PALEOGEOGRAPHY_YEAR
  );

  const phase =
    paleoModule && selectedYear !== undefined
      ? paleoModule.getPaleogeographyPhase(selectedYear)
      : null;
  const paleoKey = phase?.active ? `${phase.iceFactor}|${phase.shelfFactor}` : null;
  const bordersKey =
    historicalModule && dynamicBorders && selectedYear !== undefined
      ? historicalModule.getDynamicBordersKey(overlayIds, selectedYear)
      : null;

  const paleo = useMemo(
    () =>
      paleoModule && paleoKey !== null && selectedYear !== undefined
        ? paleoModule.buildPaleogeographyGeoJSON(selectedYear, overlayOpacity)
        : null,
    // `paleoKey` stands in for `selectedYear`.
    [paleoModule, paleoKey, overlayOpacity]
  );
  const historical = useMemo(
    () =>
      historicalModule?.buildCombinedHistoricalOverlaysGeoJSON(
        overlayIds,
        overlayOpacity,
        selectedYear,
        bordersKey !== null
      ) ?? null,
    // `bordersKey` stands in for `selectedYear`.
    [historicalModule, overlayIds, overlayOpacity, bordersKey]
  );
  const migration = useMemo(
    () =>
      migrationModule && migrationRouteId
        ? migrationModule.buildGenealogyMigrationGeoJSON(migrationRouteId)
        : null,
    [migrationModule, migrationRouteId]
  );

  const geojson = useMemo<CustomOverlayGeoJSON | null>(() => {
    if (!paleo && !historical && !migration) return null;
    const collect = (kind: keyof CustomOverlayGeoJSON) => ({
      type: 'FeatureCollection' as const,
      features: [
        ...(paleo?.[kind].features ?? []),
        ...(historical?.[kind].features ?? []),
        ...(migration?.[kind].features ?? []),
      ] as Feature[],
    });
    const polygons = collect('polygons');
    if (paleo) polygons.features = polygons.features.filter((f) => !isDuplicateBeringia(f));
    const lines = {
      type: 'FeatureCollection' as const,
      features: [
        ...(paleo?.lines.features ?? []),
        ...(historical?.lines.features ?? []),
        ...(migration?.lines.features ?? []).map(dashSeaCrossing),
      ],
    };
    return { polygons, lines, labels: collect('labels') };
  }, [paleo, historical, migration]);

  const migrationName = migration?.labels.features[0]?.properties?.name ?? null;
  const paleoPhaseLabel = phase?.active ? phase.phaseLabel : null;
  return useMemo(
    () => ({ geojson, migrationName, paleoPhaseLabel }),
    [geojson, migrationName, paleoPhaseLabel]
  );
}
