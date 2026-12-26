import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson';
import type { HistoricalOverlayId } from './historicalOverlayEras';

/* ============================================================================
 * TOGGLEABLE HISTORICAL MAP OVERLAYS FOR THE 3D GLOBE
 *
 * `buildCombinedHistoricalOverlaysGeoJSON(activeIds, opacityScale)` returns three
 * feature collections. Load each into one GeoJSON source and call `setData` when the
 * active overlays change. Every feature carries its own styling:
 *
 *   polygons  overlayId, id, name, color, opacity
 *   lines     overlayId, id, name, color, width, opacity,
 *             lineStyle ('solid' | 'dashed'; use butt caps for dashes),
 *             glow (boolean)
 *   labels    overlayId, label, color, size, kind ('region' | 'line' | 'place')
 *
 * Features also carry `validYears`, `fadeYears`, and `view` when they belong to part of an
 * era. Pass a year and `dynamicBorders` to draw each overlay as it stood in that year; see
 * `OVERLAY_ERAS`. Without them, the function returns every overlay in full.
 *
 * Give the MapLibre layers a shared id prefix (for example
 * `historical-overlay-`) and add that prefix to the skip list in
 * `applyDocumentaryMapStyle`, so basemap restyling leaves them alone.
 *
 * Territory shapes are generalized for zoom levels 1–6. Modern-unit shapes
 * (USSR, NATO, Warsaw Pact, viceroyalties, Brazil, Axis, 19th-century republics,
 * decolonization) derive from Natural Earth borders (public domain). Hominin, early
 * farming and writing, ancient, medieval, and pre-Columbian extents are approximate
 * scholarly ranges clipped to the same coastline. Every chord in `SEA_LANES` was tested against
 * the 1:50m coastline and stays in open water.
 * ========================================================================== */

export interface MapOverlayCamera {
  lng: number;
  lat: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

export interface HistoricalOverlayLegendItem {
  label: string;
  color: string;
  kind: 'fill' | 'line';
  /** The color appears only while borders follow the year. */
  dynamicOnly?: boolean;
}

export interface HistoricalOverlayMeta {
  id: HistoricalOverlayId;
  title: string;
  eraLabel: string;
  icon: string;
  color: string;
  description: string;
  wikiSlug: string;
  legendItems: HistoricalOverlayLegendItem[];
  defaultCamera: MapOverlayCamera;
}

/* ============================================================================
 * 1. OVERLAY METADATA
 * ========================================================================== */

export const HISTORICAL_OVERLAY_META: HistoricalOverlayMeta[] = [
  {
    id: 'hominin-ranges',
    title: 'Neanderthal, Denisovan & Early Human Ranges',
    eraLabel: 'c. 300,000 – 10,000 BCE',
    icon: '🦴',
    color: '#34D399',
    description:
      'Approximate fossil and DNA ranges, the gateways out of Africa, the Wallace and Huxley lines, and the Beringia land bridge with both proposed routes into the Americas.',
    wikiSlug: 'Early_human_migrations',
    legendItems: [
      { label: 'Neanderthal Range', color: '#60A5FA', kind: 'fill' },
      { label: 'Denisovan Range', color: '#C084FC', kind: 'fill' },
      { label: 'Early Homo sapiens', color: '#34D399', kind: 'fill' },
      { label: 'Beringia Land Bridge', color: '#FBBF24', kind: 'fill' },
      { label: 'Out-of-Africa Gateways', color: '#6EE7B7', kind: 'line' },
      { label: 'Wallace, Huxley & Lydekker Lines', color: '#F472B6', kind: 'line' },
      { label: 'Ice-Free Corridor', color: '#E0F2FE', kind: 'line' },
      { label: 'Pacific Kelp Highway', color: '#2DD4BF', kind: 'line' },
    ],
    defaultCamera: { lng: 62, lat: 26, zoom: 2, pitch: 14, bearing: 0 },
  },
  {
    id: 'cradles-of-writing-agriculture',
    title: 'Cradles of Agriculture, Megaliths & the Invention of Writing',
    eraLabel: 'c. 9600 – 500 BCE',
    icon: '🌾',
    color: '#F4C430',
    description:
      'Where farming, megaliths, and writing began, and the routes that carried the alphabet from Sinai to Rome and Taxila. Zones are approximate and span several millennia, so not all of them coexisted. Scholars still debate whether Egypt’s script arose independently and how far Aramaic shaped Brahmi.',
    wikiSlug: 'History_of_writing',
    legendItems: [
      { label: 'Crop Cradles: Africa, Asia & New Guinea', color: '#10B981', kind: 'fill' },
      { label: 'Crop Cradles: the Americas', color: '#D97706', kind: 'fill' },
      { label: 'Megalith Builders', color: '#818CF8', kind: 'fill' },
      { label: 'Megalith Sites', color: '#CBD5E1', kind: 'fill' },
      { label: 'Cradles of Writing', color: '#F4C430', kind: 'fill' },
      { label: 'Undeciphered Seals & Quipus', color: '#5CE1E6', kind: 'fill' },
      { label: 'First Alphabet: Sinai to Phoenicia', color: '#FFFDF7', kind: 'line' },
      { label: 'Phoenician, Greek & Latin Alphabets', color: '#E879F9', kind: 'line' },
      { label: 'Aramaic Script Road', color: '#F87171', kind: 'line' },
    ],
    defaultCamera: { lng: 42, lat: 30, zoom: 2.2, pitch: 14, bearing: 0 },
  },
  {
    id: 'ancient-empires',
    title: 'Classical & Medieval Super-Empires',
    eraLabel: '206 BCE – 1368 CE',
    icon: '🏛️',
    color: '#F87171',
    description:
      'Greatest extents of Rome (117 CE), Han and Tang China with the Silk Road, the Umayyad–Abbasid Caliphate with al-Andalus, and the Mongol Empire (1279).',
    wikiSlug: 'List_of_largest_empires',
    legendItems: [
      { label: 'Roman Empire (117 CE)', color: '#EF4444', kind: 'fill' },
      { label: 'Han & Tang China', color: '#FACC15', kind: 'fill' },
      { label: 'Umayyad–Abbasid Caliphate', color: '#10B981', kind: 'fill' },
      { label: 'Mongol Empire (1279)', color: '#38BDF8', kind: 'fill' },
      { label: 'Byzantine Empire', color: '#C084FC', kind: 'fill', dynamicOnly: true },
      { label: 'Silk Road', color: '#FDE68A', kind: 'line' },
    ],
    defaultCamera: { lng: 58, lat: 36, zoom: 2.2, pitch: 24, bearing: 0 },
  },
  {
    id: 'medieval-trade-networks',
    title: 'Silk Road, Islamic Golden Age & Saharan Gold Caravans',
    eraLabel: '750 – 1450',
    icon: '🐪',
    color: '#F4C430',
    description:
      'The trading world that linked Baghdad, Cairo, Córdoba, Constantinople, Timbuktu, and Song China by caravan, monsoon, and river. Each realm appears at its own height, so not all of them coexisted.',
    wikiSlug: 'Silk_Road',
    legendItems: [
      { label: 'Abbasid Caliphate', color: '#10B981', kind: 'fill' },
      { label: 'Fatimid Caliphate', color: '#A3E635', kind: 'fill' },
      { label: 'Al-Andalus', color: '#34D399', kind: 'fill' },
      { label: 'Mali Empire', color: '#F4C430', kind: 'fill' },
      { label: 'Tang & Song China', color: '#F87171', kind: 'fill' },
      { label: 'Byzantine Empire', color: '#C084FC', kind: 'fill' },
      { label: 'Overland Silk Road', color: '#FDE68A', kind: 'line' },
      { label: 'Maritime Spice Route', color: '#5CE1E6', kind: 'line' },
      { label: 'Saharan Gold & Salt', color: '#FB923C', kind: 'line' },
      { label: 'Varangian Route', color: '#60A5FA', kind: 'line' },
      { label: 'Mansa Musa’s Hajj', color: '#FFFDF7', kind: 'line' },
    ],
    defaultCamera: { lng: 46, lat: 29, zoom: 2, pitch: 16, bearing: 0 },
  },
  {
    id: 'pre-columbian-americas',
    title: 'Indigenous Civilizations of the Americas',
    eraLabel: 'c. 1491',
    icon: '🌽',
    color: '#FB923C',
    description:
      'Approximate homelands and states on the eve of 1492, from the Haudenosaunee to the Mapuche, with the Inca road system. Most of the hemisphere outside the shaded areas was also inhabited. The dashed Plains outline marks the later Comanchería.',
    wikiSlug: 'Pre-Columbian_era',
    legendItems: [
      { label: 'Aztec Triple Alliance', color: '#F59E0B', kind: 'fill' },
      { label: 'Maya', color: '#10B981', kind: 'fill' },
      { label: 'Purépecha', color: '#F87171', kind: 'fill' },
      { label: 'Taíno', color: '#22D3EE', kind: 'fill' },
      { label: 'Muisca', color: '#FDE047', kind: 'fill' },
      { label: 'Inca Empire', color: '#FB923C', kind: 'fill' },
      { label: 'Mapuche', color: '#60A5FA', kind: 'fill' },
      { label: 'Tupi-Guarani', color: '#A3E635', kind: 'fill' },
      { label: 'Mississippian', color: '#C084FC', kind: 'fill' },
      { label: 'Puebloans', color: '#FDA4AF', kind: 'fill' },
      { label: 'Haudenosaunee', color: '#F472B6', kind: 'fill' },
      { label: 'Great Plains', color: '#D6B370', kind: 'fill' },
      { label: 'Inca Roads', color: '#FFFDF7', kind: 'line' },
      { label: 'Later Comanchería', color: '#D6B370', kind: 'line' },
    ],
    defaultCamera: { lng: -82, lat: 6, zoom: 1.9, pitch: 10, bearing: 0 },
  },
  {
    id: 'portuguese-global-empire',
    title: 'Portuguese Maritime Empire: Brazil & Estado da Índia',
    eraLabel: '1415 – 1822',
    icon: '⛵',
    color: '#10B981',
    description:
      'Portugal’s ports and territories from Ceuta to Nagasaki, joined by the Carreira da Índia and the South Atlantic gyre that carried sugar, gold, and enslaved Africans. Dates show when each port was held, so not all of them overlapped.',
    wikiSlug: 'Portuguese_Empire',
    legendItems: [
      { label: 'Portugal & Brazil', color: '#10B981', kind: 'fill' },
      { label: 'Minas Gerais Gold', color: '#F4C430', kind: 'fill' },
      { label: 'African Territories', color: '#FB923C', kind: 'fill' },
      { label: 'Estado da Índia', color: '#F472B6', kind: 'fill' },
      { label: 'Carreira da Índia', color: '#5CE1E6', kind: 'line' },
      { label: 'South Atlantic Gyre', color: '#FDE68A', kind: 'line' },
      { label: 'Inter-Asian Routes', color: '#C084FC', kind: 'line' },
    ],
    defaultCamera: { lng: 18, lat: 2, zoom: 1.7, pitch: 0, bearing: 0 },
  },
  {
    id: 'iberian-americas-viceroyalties',
    title: 'Spanish Viceroyalties & Portuguese Brazil',
    eraLabel: '1494 – 1821',
    icon: '👑',
    color: '#F4C430',
    description:
      'The four Spanish viceroyalties as they stood after 1776, with the northern limit fixed in 1819, plus Brazil before and after the 1750 Treaty of Madrid. Pale fills mark land claimed but not controlled.',
    wikiSlug: 'Spanish_colonization_of_the_Americas',
    legendItems: [
      { label: 'New Spain', color: '#F4C430', kind: 'fill' },
      { label: 'New Granada', color: '#FB923C', kind: 'fill' },
      { label: 'Peru', color: '#F87171', kind: 'fill' },
      { label: 'Río de la Plata', color: '#38BDF8', kind: 'fill' },
      { label: 'Portuguese Brazil', color: '#10B981', kind: 'fill' },
      { label: '1494 Tordesillas Line', color: '#FFFDF7', kind: 'line' },
    ],
    defaultCamera: { lng: -72, lat: 4, zoom: 2.1, pitch: 18, bearing: 0 },
  },
  {
    id: 'age-of-revolutions-19c',
    title: 'Age of Revolutions, New Republics & Industrial Canals',
    eraLabel: '1776 – 1914',
    icon: '🗽',
    color: '#60A5FA',
    description:
      'The new states of the Americas and Napoleon’s Europe in 1812, with the first transcontinental railways and the Suez and Panama canals. South American republics use modern borders, which later wars and treaties set.',
    wikiSlug: 'Age_of_Revolution',
    legendItems: [
      { label: 'United States', color: '#60A5FA', kind: 'fill' },
      { label: 'Haiti (1804)', color: '#F43F5E', kind: 'fill' },
      { label: 'Mexico & Central America', color: '#34D399', kind: 'fill' },
      { label: 'Gran Colombia', color: '#FACC15', kind: 'fill' },
      { label: 'Southern Republics', color: '#22D3EE', kind: 'fill' },
      { label: 'Empire of Brazil', color: '#A3E635', kind: 'fill' },
      { label: 'Napoleonic Europe', color: '#C084FC', kind: 'fill' },
      { label: 'Transcontinental Railways', color: '#FDE047', kind: 'line' },
      { label: 'Suez & Panama Canals', color: '#FFFDF7', kind: 'line' },
    ],
    defaultCamera: { lng: -56, lat: 18, zoom: 1.8, pitch: 10, bearing: 0 },
  },
  {
    id: 'ww2-theaters',
    title: 'World War II: Axis Extent & Allied Frontlines',
    eraLabel: '1942 – 1945',
    icon: '⚔️',
    color: '#FB7185',
    description:
      'Axis and Axis-occupied Europe in November 1942, Japan’s mid-1942 perimeter, and the Allied advances from the east, from Normandy, and across the Pacific.',
    wikiSlug: 'World_War_II',
    legendItems: [
      { label: 'Axis Europe (Nov 1942)', color: '#F59E0B', kind: 'fill' },
      { label: 'Imperial Japan (mid-1942)', color: '#FB7185', kind: 'fill' },
      { label: 'Eastern Front Turning Line', color: '#EF4444', kind: 'line' },
      { label: 'Normandy-to-Elbe Axis', color: '#60A5FA', kind: 'line' },
      { label: 'Pacific Island-Hopping', color: '#22D3EE', kind: 'line' },
    ],
    defaultCamera: { lng: 84, lat: 46, zoom: 1.7, pitch: 0, bearing: 0 },
  },
  {
    id: 'ussr-cold-war',
    title: 'Soviet Union, Warsaw Pact & the Iron Curtain',
    eraLabel: '1945 – 1991',
    icon: '☭',
    color: '#EF4444',
    description:
      'The 15 Soviet republics, the Warsaw Pact, and European NATO on either side of the Iron Curtain, with the Trans-Siberian Railway and the Baikonur corridor.',
    wikiSlug: 'Iron_Curtain',
    legendItems: [
      { label: 'USSR', color: '#EF4444', kind: 'fill' },
      { label: 'Warsaw Pact', color: '#F97316', kind: 'fill' },
      { label: 'NATO in Europe', color: '#3B82F6', kind: 'fill' },
      { label: 'Post-Soviet Republics', color: '#2DD4BF', kind: 'fill', dynamicOnly: true },
      { label: 'Iron Curtain', color: '#FFFDF7', kind: 'line' },
      { label: 'Trans-Siberian & Baikonur', color: '#FDE047', kind: 'line' },
    ],
    defaultCamera: { lng: 48, lat: 54, zoom: 2.3, pitch: 24, bearing: 0 },
  },
  {
    id: 'decolonization-chokepoints',
    title: 'Post-1945 Decolonization & Maritime Chokepoints',
    eraLabel: '1945 – 1994',
    icon: '⚓',
    color: '#FBBF24',
    description:
      'Independence by wave across Asia and Africa, from Indonesia in 1945 to the end of apartheid in 1994, plus the seven straits and canals that world shipping depends on. Shapes use modern borders.',
    wikiSlug: 'Decolonization',
    legendItems: [
      { label: 'Asia, 1945–1954', color: '#FBBF24', kind: 'fill' },
      { label: 'Africa, 1951–1958', color: '#A3E635', kind: 'fill' },
      { label: 'Year of Africa, 1960', color: '#10B981', kind: 'fill' },
      { label: 'Africa, 1961–1968', color: '#2DD4BF', kind: 'fill' },
      { label: 'Former Portuguese Africa, 1974–1975', color: '#F87171', kind: 'fill' },
      { label: 'Southern Africa, 1980–1994', color: '#C084FC', kind: 'fill' },
      { label: 'Chokepoints', color: '#FFFDF7', kind: 'fill' },
      { label: 'Shipping Lanes', color: '#5CE1E6', kind: 'line' },
    ],
    defaultCamera: { lng: 58, lat: 10, zoom: 1.8, pitch: 6, bearing: 0 },
  },
  {
    id: 'space-internet-ai-infra',
    title: 'Subsea Internet Cables, Spaceports & AI Hubs',
    eraLabel: '1957 – Today',
    icon: '🛰️',
    color: '#22D3EE',
    description:
      'Generalized routes of major subsea fiber cables, eight launch sites, leading AI and semiconductor centers, the geostationary belt, and one ISS ground track.',
    wikiSlug: 'Submarine_communications_cable',
    legendItems: [
      { label: 'Subsea Fiber Cables', color: '#22D3EE', kind: 'line' },
      { label: 'Spaceports', color: '#F4C430', kind: 'fill' },
      { label: 'AI & Chip Hubs', color: '#C084FC', kind: 'fill' },
      { label: 'ISS Ground Track (51.6°)', color: '#F472B6', kind: 'line' },
      { label: 'Geostationary Belt', color: '#A3E635', kind: 'line' },
    ],
    defaultCamera: { lng: -30, lat: 24, zoom: 2, pitch: 12, bearing: 0 },
  },
  {
    id: 'cartographic-graticule',
    title: 'Nautical Rhumb & Lat/Lng Graticule',
    eraLabel: 'All eras',
    icon: '🧭',
    color: '#E8DFCA',
    description:
      'A 15° latitude and longitude grid with the Equator, tropics, Arctic Circle, and Prime Meridian, plus portolan-style rhumb lines from a mid-Atlantic compass rose.',
    wikiSlug: 'Geographic_coordinate_system',
    legendItems: [
      { label: '15° Grid', color: '#E8DFCA', kind: 'line' },
      { label: 'Equator', color: '#F87171', kind: 'line' },
      { label: 'Tropics', color: '#FBBF24', kind: 'line' },
      { label: 'Arctic Circle', color: '#7DD3FC', kind: 'line' },
      { label: 'Prime Meridian', color: '#A3E635', kind: 'line' },
      { label: 'Rhumb Lines', color: '#D6A756', kind: 'line' },
    ],
    defaultCamera: { lng: -24, lat: 16, zoom: 1.9, pitch: 0, bearing: 0 },
  },
];

/* ============================================================================
 * 2. GEOMETRY HELPERS
 * ========================================================================== */

type LngLat = [number, number];

export interface HistoricalOverlayGeoJSON {
  polygons: FeatureCollection<Polygon>;
  lines: FeatureCollection<LineString>;
  labels: FeatureCollection<Point>;
}

/** Longest edge, in degrees, before an edge is subdivided to follow the globe. */
const MAX_EDGE_DEG = 3;

const round2 = (n: number) => Math.round(n * 100) / 100;

function densify(coords: LngLat[]): LngLat[] {
  const out: LngLat[] = [coords[0]];
  for (let i = 1; i < coords.length; i++) {
    const [ax, ay] = coords[i - 1];
    const [bx, by] = coords[i];
    const steps = Math.ceil(
      Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / MAX_EDGE_DEG
    );
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      out.push([round2(ax + (bx - ax) * t), round2(ay + (by - ay) * t)]);
    }
    out.push([bx, by]);
  }
  return out;
}

/**
 * Splits a line whose longitudes run past ±180° into parts that each stay inside
 * [-180, 180], so no segment jumps across the whole map.
 */
function splitAtAntimeridian(coords: LngLat[]): LngLat[][] {
  const worldOf = (x: number) => Math.floor((x + 180) / 360);
  const parts: LngLat[][] = [];
  let world = worldOf(coords[0][0]);
  let part: LngLat[] = [[round2(coords[0][0] - world * 360), coords[0][1]]];

  for (let i = 1; i < coords.length; i++) {
    const [ax, ay] = coords[i - 1];
    const [bx, by] = coords[i];
    const nextWorld = worldOf(bx);
    if (nextWorld !== world) {
      const eastward = nextWorld > world;
      const seamX = 180 + 360 * Math.min(world, nextWorld);
      const seamY = round2(ay + ((by - ay) * (seamX - ax)) / (bx - ax));
      part.push([eastward ? 180 : -180, seamY]);
      parts.push(part);
      part = [[eastward ? -180 : 180, seamY]];
      world = nextWorld;
    }
    part.push([round2(bx - world * 360), by]);
  }
  parts.push(part);

  return parts.filter((p) =>
    p.some(([x, y]) => x !== p[0][0] || y !== p[0][1])
  );
}

/** Parses `"x,y x,y …"`. */
const parsePoints = (encoded: string): LngLat[] =>
  encoded.split(' ').map((pair) => {
    const [x, y] = pair.split(',');
    return [Number(x), Number(y)];
  });

/** Parses `"x,y x,y/x,y …"`: vertices split by spaces, holes split by `/`. */
function parsePolygon(encoded: string): LngLat[][] {
  return encoded.split('/').map((ring) => densify(parsePoints(ring)));
}

/** A closed circle of `radiusKm` around a site, sized to read at globe zoom. */
function buildSiteCircle([lng, lat]: LngLat, radiusKm: number): LngLat[] {
  const latRadius = radiusKm / 111.32;
  const lngRadius = latRadius / Math.cos((lat * Math.PI) / 180);
  const steps = 28;
  const ring: LngLat[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    ring.push([
      round2(lng + lngRadius * Math.cos(a)),
      round2(lat + latRadius * Math.sin(a)),
    ]);
  }
  ring.push(ring[0]);
  return ring;
}

type LabelKind = 'region' | 'line' | 'place';

/** First and last year, inclusive. Negative years are BCE. */
type YearWindow = [startYear: number, endYear: number];

/** When a feature appears while borders follow the timeline. */
interface FeatureTiming {
  /** Without it, the feature appears throughout the overlay's era. */
  validYears?: YearWindow;
  /** Years over which the feature fades in after its start and out before its end. */
  fadeYears?: number;
  /** Limits a feature to the full overlay or to year-synced borders. */
  view?: 'static' | 'dynamic';
}

/** Marks a border that still stands. */
const TODAY = 2026;

interface LineStyle {
  width?: number;
  opacity?: number;
  dashed?: boolean;
  glow?: boolean;
}

/** A port, canal, or strait. */
interface OverlaySite {
  name: string;
  at: LngLat;
  /** Second line of the label. */
  note?: string;
  validYears?: YearWindow;
}

const LABEL_SIZE: Record<LabelKind, number> = { region: 13, line: 11, place: 10.5 };

/** Collects one overlay's features. */
class OverlayBuilder {
  private readonly polygons: Feature<Polygon>[] = [];
  private readonly lines: Feature<LineString>[] = [];
  private readonly labels: Feature<Point>[] = [];
  private timing: FeatureTiming = {};

  constructor(private readonly overlayId: HistoricalOverlayId) {}

  /** Dates the features added after this call. The full overlay also shows them. */
  during(validYears: YearWindow, fadeYears = 0) {
    this.timing = { validYears, ...(fadeYears > 0 && { fadeYears }) };
    return this;
  }

  /** Like `during`, for a border that only year-synced borders show. */
  stage(validYears: YearWindow, fadeYears = 0) {
    this.during(validYears, fadeYears).timing.view = 'dynamic';
    return this;
  }

  /** Limits the features added after this call to the full overlay. */
  staticOnly() {
    this.timing = { view: 'static' };
    return this;
  }

  /** Removes the dates from the features added after this call. */
  always() {
    this.timing = {};
    return this;
  }

  /** Adds a territory from encoded polygons in `TERRITORY_SHAPES`. */
  territory(shape: keyof typeof TERRITORY_SHAPES, name: string, color: string, opacity: number) {
    for (const encoded of TERRITORY_SHAPES[shape]) {
      this.polygon(shape, name, color, opacity, parsePolygon(encoded));
    }
    return this;
  }

  polygon(id: string, name: string, color: string, opacity: number, rings: LngLat[][]) {
    this.polygons.push({
      type: 'Feature',
      properties: { overlayId: this.overlayId, id, name, color, opacity, ...this.timing },
      geometry: { type: 'Polygon', coordinates: rings },
    });
    return this;
  }

  line(
    id: string,
    name: string,
    color: string,
    coords: LngLat[],
    style: LineStyle = {}
  ) {
    const { width = 2, opacity = 0.9, dashed = false, glow = false } = style;
    for (const part of splitAtAntimeridian(densify(coords))) {
      this.lines.push({
        type: 'Feature',
        properties: {
          overlayId: this.overlayId,
          id,
          name,
          color,
          width,
          opacity,
          lineStyle: dashed ? 'dashed' : 'solid',
          glow,
          ...this.timing,
        },
        geometry: { type: 'LineString', coordinates: part },
      });
    }
    return this;
  }

  /** Adds a sea route from `SEA_LANES`. */
  lane(lane: keyof typeof SEA_LANES, name: string, color: string, style?: LineStyle) {
    return this.line(lane, name, color, parsePoints(SEA_LANES[lane]), style);
  }

  /** Adds a circle with a label at its center. */
  site(
    { name, at, note, validYears }: OverlaySite,
    color: string,
    radiusKm: number,
    kind: LabelKind = 'place'
  ) {
    if (validYears) this.during(validYears);
    return this.polygon(`site-${slugify(name)}`, name, color, 0.5, [
      buildSiteCircle(at, radiusKm),
    ]).label(kind, at, note ? `${name}\n${note}` : name, color);
  }

  label(kind: LabelKind, at: LngLat, label: string, color: string) {
    this.labels.push({
      type: 'Feature',
      properties: {
        overlayId: this.overlayId,
        label,
        color,
        kind,
        size: LABEL_SIZE[kind],
        ...this.timing,
      },
      geometry: { type: 'Point', coordinates: at },
    });
    return this;
  }

  build(): HistoricalOverlayGeoJSON {
    return {
      polygons: { type: 'FeatureCollection', features: this.polygons },
      lines: { type: 'FeatureCollection', features: this.lines },
      labels: { type: 'FeatureCollection', features: this.labels },
    };
  }
}

/* ============================================================================
 * 3. OVERLAY BUILDERS
 *    Longitudes past ±180° are intentional: they keep a shape or route that
 *    crosses the antimeridian contiguous. Lines are split before they ship.
 * ========================================================================== */

function buildHomininRanges(): HistoricalOverlayGeoJSON {
  const neanderthal = '#60A5FA';
  const denisovan = '#C084FC';
  const sapiens = '#34D399';
  const beringia = '#FBBF24';
  const gateway = '#6EE7B7';
  const faunal = '#F472B6';
  const corridor = '#E0F2FE';
  const kelp = '#2DD4BF';

  return new OverlayBuilder('hominin-ranges')
    .during([-400000, -38000], 20000)
    .territory('neanderthal', 'Neanderthal range', neanderthal, 0.26)
    .during([-200000, -30000], 20000)
    .territory('denisovan', 'Denisovan range (fossil and sediment DNA evidence)', denisovan, 0.28)
    .territory('denisovanIsles', 'Denisovan range (inferred from living people’s DNA)', denisovan, 0.15)
    .during([-300000, -9000], 30000)
    .territory('sapiens', 'Early Homo sapiens range in Africa', sapiens, 0.24)
    .during([-34000, -9000])
    .polygon('beringia', 'Beringia land bridge at the glacial maximum', beringia, 0.3, [
      densify([
        [172, 69.9], [176, 71.6], [182, 72.8], [190, 72.9], [197, 72.2], [202, 71.4],
        [202, 66], [202, 58.6], [199.4, 56.2], [196, 54.8], [192, 55.4], [187, 57.4],
        [183, 59.6], [179.4, 61.4], [177, 62.6], [172, 64.4], [172, 69.9],
      ]),
    ])
    .during([-200000, -45000])
    .line('gateway-sinai', 'Northern gateway: Nile, Sinai & Levant', gateway, [
      [31.6, 24.4], [32.4, 27.4], [32.7, 29.9], [34.4, 30.8], [35.5, 32.4], [36.8, 34.8], [39.4, 36.9],
    ], { width: 3, glow: true })
    .line('gateway-bab-el-mandeb', 'Southern gateway: Bab-el-Mandeb & Arabian coast', gateway, [
      [40.4, 9.4], [42.4, 11.7], [43.4, 12.6], [45, 13.4], [49, 14.6], [53, 16.8], [57.4, 19.6], [58.8, 22.6], [56.4, 25.2], [57.6, 26.8], [62, 26], [67, 25.4],
    ], { width: 3, glow: true })
    .always()
    .line('wallace-line', 'Wallace Line', faunal, [
      [114.6, -11.2], [115.72, -9], [115.78, -8.2], [116.6, -6.2], [117.8, -3.4], [118.6, 0],
      [119.8, 2.6], [122.6, 4.1], [125.4, 4.75], [127.6, 5.8], [129.4, 7.2],
    ], { width: 2.6, glow: true })
    .line('huxley-line', 'Huxley Line', faunal, [
      [118.95, 1.6], [118.9, 3.6], [119.3, 4.55], [119.62, 5.4], [119.7, 7], [120.5, 9.6],
      [120.75, 11.4], [120.15, 12.75], [119.2, 14.4], [118.9, 16.6], [119.8, 19], [121.2, 20.2],
      [122.6, 21.2],
    ], { width: 2, dashed: true })
    .line('lydekker-line', 'Lydekker Line (edge of Sahul)', faunal, [
      [121.4, -12.6], [126, -10.6], [129.6, -9.2], [131.5, -8.8], [133.2, -7], [133.6, -5.6],
      [132, -4.2], [130.9, -2.9], [129.1, -1.4], [128.9, -0.4], [129, 0.9], [129.6, 2.6], [131, 4.4],
    ], { width: 1.8, dashed: true })
    .during([-11800, -9000])
    .line('ice-free-corridor', 'Ice-free corridor (open by c. 13,800 years ago)', corridor, [
      [-161, 65.8], [-150, 65], [-139, 64.4], [-128.5, 61], [-120.4, 57], [-114.6, 52.4], [-111.4, 48], [-106.4, 42.4], [-103.6, 36.4],
    ], { width: 2.6, dashed: true })
    .during([-16000, -9000])
    .line('pacific-kelp-highway', 'Pacific Kelp Highway', kelp, [
      [156.2, 49.6], [160.4, 52], [165.4, 53.4], [169.4, 55], [173, 59], [179, 60.6], [184, 60.2],
      [188, 57.6], [192, 55.4], [196.4, 53.8], [202, 54.6], [206, 56], [209, 58], [213, 59.2],
      [219, 58.9], [223, 57], [226, 54.4], [228, 51.6], [231.5, 49.4], [234, 47], [235.2, 43.6],
      [234.8, 40], [237, 36.6], [239, 33.8], [242, 31.6], [244, 28.6], [247.4, 24], [252, 20],
      [256, 17.6], [263, 14.6], [270, 12.2], [276, 7.2], [278.4, 3], [278.3, -2.6], [278, -6],
      [281.4, -11.4], [284.6, -16.4], [288.4, -20.4], [288.6, -28], [286, -35], [285.2, -41.6],
    ], { width: 2.8, dashed: true, glow: true })
    .during([-400000, -38000])
    .label('region', [38, 48.6], 'NEANDERTHAL RANGE\nc. 400,000–40,000 years ago', neanderthal)
    .during([-75000, -38000])
    .label('place', [44.2, 36.8], 'Shanidar Cave', neanderthal)
    .during([-400000, -38000])
    .label('place', [7, 51.2], 'Neander Valley', neanderthal)
    .during([-200000, -30000])
    .label('region', [101, 40.4], 'DENISOVAN RANGE\nAltai to Tibet to Southeast Asia', denisovan)
    .label('place', [84.7, 51.4], 'Denisova Cave', denisovan)
    .label('place', [102.6, 35.4], 'Baishiya Karst Cave', denisovan)
    .during([-300000, -9000])
    .label('region', [29, -14.6], 'EARLY HOMO SAPIENS\nAfrica-wide by c. 300,000 years ago', sapiens)
    .label('place', [-8.9, 31.9], 'Jebel Irhoud', sapiens)
    .during([-233000, -9000])
    .label('place', [36, 4.8], 'Omo Kibish', sapiens)
    .during([-100000, -70000])
    .label('place', [21.2, -34.4], 'Blombos Cave', sapiens)
    .during([-34000, -9000])
    .label('region', [-171, 64.2], 'BERINGIA\nLand bridge at the glacial maximum', beringia)
    .during([-200000, -45000])
    .label('line', [30.4, 28.6], 'SINAI GATEWAY', gateway)
    .label('line', [47.4, 11.2], 'BAB-EL-MANDEB GATEWAY', gateway)
    .always()
    .label('line', [117.4, -5.4], 'WALLACE LINE', faunal)
    .label('line', [118.2, 14.6], 'HUXLEY LINE', faunal)
    .label('line', [131.4, -7.4], 'LYDEKKER LINE\nWallacea meets Sahul', faunal)
    .during([-11800, -9000])
    .label('line', [-117.4, 55], 'ICE-FREE CORRIDOR', corridor)
    .during([-16000, -9000])
    .label('line', [-133.8, 49.4], 'PACIFIC KELP HIGHWAY', kelp)
    .during([-12500, -9000])
    .label('place', [-73.2, -41.5], 'Monte Verde', kelp)
    .build();
}

/** Key early finds in the four cradles of writing. */
const EARLY_WRITING_SITES: OverlaySite[] = [
  { name: 'Uruk', at: [45.64, 31.32], validYears: [-3400, 75] },
  { name: 'Abydos', at: [31.92, 26.19], validYears: [-3300, 400] },
  { name: 'Yinxu, Anyang', at: [114.32, 36.12], validYears: [-1300, TODAY] },
  { name: 'Cascajal Block', at: [-94.7, 17.8], note: 'c. 900 BCE (debated)', validYears: [-900, 1550] },
  { name: 'Monte Albán', at: [-96.77, 17.04], note: 'c. 500 BCE', validYears: [-500, 1550] },
  { name: 'San Bartolo', at: [-89.35, 17.53], note: 'c. 300 BCE', validYears: [-300, 1550] },
];

const MEGALITH_SITES: OverlaySite[] = [
  { name: 'Antequera', at: [-4.55, 37.02], note: 'c. 3700 BCE', validYears: [-3700, -1200] },
  { name: 'Los Millares', at: [-2.52, 36.96], note: 'From c. 3200 BCE', validYears: [-3200, -1200] },
  { name: 'Carnac', at: [-3.06, 47.6], note: 'From c. 4500 BCE', validYears: [-4500, -1200] },
  { name: 'Stonehenge', at: [-1.83, 51.18], note: 'From c. 3000 BCE', validYears: [-3000, -1200] },
  { name: 'Newgrange', at: [-6.48, 53.69], note: 'c. 3200 BCE', validYears: [-3200, -1200] },
  { name: 'Ġgantija, Malta', at: [14.27, 36.05], note: 'c. 3600 BCE', validYears: [-3600, -1200] },
];

function buildCradles(): HistoricalOverlayGeoJSON {
  const crops = '#10B981';
  const americanCrops = '#D97706';
  const megaliths = '#818CF8';
  const stone = '#CBD5E1';
  const writing = '#F4C430';
  const undeciphered = '#5CE1E6';
  const sinai = '#FFFDF7';
  const phoenician = '#E879F9';
  const aramaic = '#F87171';
  const trunk = { width: 2.8, glow: true };

  const builder = new OverlayBuilder('cradles-of-writing-agriculture')
    .during([-4800, -1200], 200)
    .territory('megalithic', 'Megalith builders of the Atlantic and western Mediterranean', megaliths, 0.2)
    .during([-9600, TODAY])
    .territory('cropFertileCrescent', 'Fertile Crescent: wheat, barley, sheep, and cattle', crops, 0.3)
    .during([-7000, TODAY], 400)
    .territory('cropYangtze', 'Yangtze basin: rice', crops, 0.3)
    .during([-6500, TODAY], 400)
    .territory('cropYellowRiver', 'Yellow River basin: millet', crops, 0.3)
    .during([-7000, TODAY], 400)
    .territory('cropNewGuinea', 'New Guinea Highlands: taro and banana', crops, 0.34)
    .during([-2500, TODAY], 200)
    .territory('cropSahel', 'West African Sahel: pearl millet', crops, 0.28)
    .during([-7000, TODAY], 400)
    .territory('cropMesoamerica', 'Balsas valley and Oaxaca: maize, squash, and beans', americanCrops, 0.34)
    .during([-6000, TODAY], 400)
    .territory('cropAndes', 'Central Andes: potato, quinoa, and llama', americanCrops, 0.34)
    .during([-3000, TODAY], 400)
    .territory('cropEasternWoodlands', 'Eastern North America: squash and sunflower', americanCrops, 0.3)
    .during([-2600, -1900], 100)
    .territory('scriptIndus', 'Indus Valley: undeciphered seals', undeciphered, 0.24)
    .during([600, 1550], 100)
    .territory('quipuAndes', 'Andean quipu zone: records on knotted cords', undeciphered, 0.24)
    .during([-3400, 75], 100)
    .territory('writingSumer', 'Sumer: cuneiform', writing, 0.42)
    .during([-3300, 400], 100)
    .territory('writingEgypt', 'Nile valley and delta: Egyptian hieroglyphs', writing, 0.42)
    .during([-1300, TODAY])
    .territory('writingAnyang', 'Shang heartland: oracle-bone script', writing, 0.42)
    .during([-900, 1550], 100)
    .territory('writingMesoamerica', 'Oaxaca, Veracruz, and the Maya lowlands: Mesoamerican scripts', writing, 0.34)
    .during([-1900, -1000], 100)
    .line('alphabet-sinai-phoenicia', 'First alphabet: Serabit el-Khadem to Tyre and Byblos', sinai, [
      [33.46, 29.04], [33.9, 30.2], [34.5, 31.1], [34.85, 31.56], [35.1, 32.4], [35.35, 33.2],
      [35.5, 33.6], [35.72, 34.12],
    ], trunk)
    .during([-1100, 500], 100)
    .lane('alphabet-tyre-crete', 'Phoenician alphabet: Tyre to Cyprus and Crete', phoenician, trunk)
    .during([-800, 500], 50)
    .lane('alphabet-crete-athens', 'Greek alphabet: Crete to Athens', phoenician, trunk)
    .during([-750, 500], 50)
    .lane('alphabet-athens-rome', 'Latin alphabet: Greek letters to Cumae and Rome', phoenician, trunk)
    .during([-814, 500], 50)
    .lane('alphabet-crete-carthage', 'Phoenician alphabet: Crete to Carthage', phoenician, trunk)
    .lane('alphabet-carthage-gades', 'Phoenician alphabet: Carthage to Gades', phoenician, trunk)
    .during([-800, 500], 100)
    .line('aramaic-script-road', 'Aramaic script: Damascus to Babylon, Persia, and Taxila', aramaic, [
      [36.3, 33.5], [38.27, 34.55], [40.9, 34.5], [42.8, 33.6], [44.42, 32.54], [46.4, 32.6],
      [48.25, 32.19], [50.4, 31], [52.89, 29.93], [57, 30.3], [61.5, 31], [65.7, 31.6],
      [67.8, 33.4], [69.2, 34.5], [71.7, 34.15], [72.79, 33.75],
    ], trunk)
    // Region labels sit beside their sites, because the globe hides labels that collide.
    .during([-3400, 75])
    .label('region', [47.6, 28.7], 'SUMER\nProto-cuneiform, c. 3300 BCE', writing)
    .during([-3300, 400])
    .label('region', [26, 20.6], 'NILE VALLEY\nEgyptian hieroglyphs, c. 3250 BCE', writing)
    .during([-1300, TODAY])
    .label('region', [114.4, 33.5], 'SHANG CHINA\nOracle-bone script, c. 1250 BCE', writing)
    .during([-900, 1550])
    .label('region', [-92.6, 20.4], 'MESOAMERICA\nOlmec, Zapotec & Maya scripts, c. 900–300 BCE', writing)
    .during([-9600, TODAY])
    .label('region', [42.6, 39.9], 'FERTILE CRESCENT\nWheat, barley, sheep & cattle, c. 9500 BCE', crops)
    .during([-7000, TODAY])
    .label('region', [115.2, 29.9], 'YANGTZE BASIN\nRice, c. 7000 BCE', crops)
    .during([-6500, TODAY])
    .label('region', [106.4, 38], 'YELLOW RIVER BASIN\nMillet, c. 6500 BCE', crops)
    .during([-7000, TODAY])
    .label('region', [141.6, -4.2], 'NEW GUINEA HIGHLANDS\nTaro & banana, c. 7000 BCE', crops)
    .during([-2500, TODAY])
    .label('region', [-4.2, 15.2], 'WEST AFRICAN SAHEL\nPearl millet, c. 2500 BCE', crops)
    .during([-7000, TODAY])
    .label('region', [-101.4, 19], 'BALSAS & OAXACA\nMaize, squash & beans, c. 7000 BCE', americanCrops)
    .during([-6000, TODAY])
    .label('region', [-68.4, -18], 'CENTRAL ANDES\nPotato, quinoa & llama, c. 6000 BCE', americanCrops)
    .during([-3000, TODAY])
    .label('region', [-87, 37.4], 'EASTERN NORTH AMERICA\nSquash & sunflower, c. 3000 BCE', americanCrops)
    .during([-4800, -1200])
    .label('region', [-13.6, 46.4], 'ATLANTIC & MEDITERRANEAN MEGALITHS\nc. 4500–2000 BCE', megaliths)
    .during([-2600, -1900])
    .label('region', [69.4, 25.4], 'INDUS VALLEY\nUndeciphered seals, c. 2600 BCE', undeciphered)
    .during([600, 1550])
    .label('region', [-75.4, -12.6], 'ANDEAN QUIPU ZONE\nFirmly dated from the first millennium CE', undeciphered)
    .during([-1100, 500])
    .label('line', [19.4, 34.4], 'PHOENICIAN ALPHABET SEAWAY\nc. 1050–600 BCE', phoenician)
    .during([-800, 500])
    .label('line', [58.6, 31.4], 'ARAMAIC SCRIPT ROAD\nParent of Kharosthi, probable model for Brahmi', aramaic)
    .during([-1900, -1000])
    .label('place', [33.46, 29.04], 'Serabit el-Khadem\nFirst alphabet, c. 1850 BCE', sinai)
    .during([-1100, 500])
    .label('place', [35.65, 34.12], 'Byblos', phoenician)
    .label('place', [35.2, 33.27], 'Tyre\n22 letters, c. 1050 BCE', phoenician)
    .during([-800, 500])
    .label('place', [23.73, 37.98], 'Athens\nGreek vowels, c. 750 BCE', phoenician)
    .during([-750, 500])
    .label('place', [14.05, 40.85], 'Cumae', phoenician)
    .during([-600, 500])
    .label('place', [12.48, 41.89], 'Rome\nLatin alphabet, from c. 600 BCE', phoenician)
    .during([-814, 500])
    .label('place', [10.32, 36.85], 'Carthage', phoenician)
    .label('place', [-6.3, 36.53], 'Gades (Cádiz)', phoenician)
    .during([-800, 500])
    .label('place', [36.3, 33.5], 'Damascus', aramaic)
    .label('place', [44.42, 32.54], 'Babylon', aramaic)
    .label('place', [52.89, 29.93], 'Persepolis', aramaic)
    .label('place', [72.79, 33.75], 'Taxila, Gandhara', aramaic)
    .during([-7000, TODAY])
    .label('place', [144.33, -5.78], 'Kuk Swamp', crops)
    .during([-9600, -8000])
    .label('place', [38.92, 37.22], 'Göbekli Tepe\nFrom c. 9500 BCE', stone);
  for (const site of EARLY_WRITING_SITES) builder.site(site, writing, 60);
  for (const site of MEGALITH_SITES) builder.site(site, stone, 45);
  return builder.build();
}

function buildAncientEmpires(): HistoricalOverlayGeoJSON {
  const rome = '#EF4444';
  const china = '#FACC15';
  const caliphate = '#10B981';
  const mongol = '#38BDF8';
  const byzantium = '#C084FC';
  const silkRoad = '#FDE68A';

  return new OverlayBuilder('ancient-empires')
    .stage([1206, 1218])
    .territory('mongolHomeland', 'Mongolia united under Genghis Khan, 1206 CE', mongol, 0.28)
    .stage([1219, 1235])
    .territory('mongolGenghis', 'Mongol Empire at the death of Genghis Khan, 1227 CE', mongol, 0.22)
    .stage([1236, 1258])
    .territory('mongolOgedei', 'Mongol Empire after the campaigns in Rus, c. 1241 CE', mongol, 0.2)
    .during([1259, 1368])
    .territory('mongol', 'Mongol Empire and its khanates, 1279 CE', mongol, 0.17)
    .stage([661, 710])
    .territory('caliphateEarly', 'Umayyad Caliphate, 661 CE', caliphate, 0.24)
    .stage([756, 945])
    .territory('abbasid', 'Abbasid Caliphate and its eastern emirates, c. 850 CE', caliphate, 0.22)
    .stage([946, 1258])
    .territory('abbasidIraq', 'Iraq under the later Abbasid caliphs', caliphate, 0.3)
    .during([711, 755])
    .territory('caliphate', 'Umayyad–Abbasid Caliphate, c. 750 CE', caliphate, 0.22)
    .stage([-250, -147])
    .territory('romeItaly', 'Roman Republic, c. 250 BCE', rome, 0.32)
    .stage([-146, -31])
    .territory('romeRepublic', 'Roman Republic, c. 100 BCE', rome, 0.3)
    .stage([-30, 42])
    .territory('romeAugustus', 'Roman Empire at the death of Augustus, 14 CE', rome, 0.28)
    .stage([396, 476])
    .territory('romeWest', 'Western Roman Empire, 395–476 CE', rome, 0.22)
    .stage([396, 636])
    .territory('romeEast', 'Eastern Roman Empire, 395–636 CE', byzantium, 0.27)
    .stage([637, 1203])
    .territory('byzantine', 'Byzantine Empire, c. 1025 CE', byzantium, 0.27)
    .stage([1204, 1453])
    .territory('byzantineLate', 'Late Byzantine Empire, c. 1265 CE', byzantium, 0.32)
    .during([43, 395])
    .territory('rome', 'Roman Empire under Trajan, 117 CE', rome, 0.27)
    .stage([-206, -122])
    .territory('hanEarly', 'Early Han China', china, 0.24)
    .stage([618, 762])
    .territory('hanTang', 'Tang China with the Western Regions', china, 0.24)
    .stage([763, 907])
    .territory('hanEarly', 'Tang China after the An Lushan rebellion', china, 0.24)
    .during([-121, 220])
    .territory('hanTang', 'Han and Tang China with the Western Regions', china, 0.24)
    .during([-130, 1453], 40)
    .line('silk-road', 'Silk Road trunk route', silkRoad, [
      [108.94, 34.27], [103.8, 36.06], [98.5, 39.7], [94.66, 40.14], [89.2, 42.9], [82.9, 41.7], [75.99, 39.47], [71.8, 40.4], [66.97, 39.65], [61.8, 37.66], [58.4, 36.3], [51.4, 35.6], [48.5, 34.8], [44.4, 33.3], [40.6, 34.9], [38.27, 34.55], [36.2, 36.2],
    ], { width: 2.6, dashed: true, glow: true })
    .line('silk-road-southern-tarim', 'Silk Road southern Tarim branch', silkRoad, [
      [94.66, 40.14], [88.2, 39], [82.7, 37.1], [79.9, 37.1], [77.2, 38.4], [75.99, 39.47],
    ], { width: 1.8, dashed: true })
    .stage([-250, -31])
    .label('region', [7.6, 43.4], 'ROMAN REPUBLIC', rome)
    .stage([-30, 42])
    .label('region', [4.6, 46.4], 'ROMAN EMPIRE\nUnder Augustus', rome)
    .stage([396, 476])
    .label('region', [4.6, 46.4], 'WESTERN ROMAN EMPIRE', rome)
    .stage([396, 1453])
    .label('region', [31.6, 39.2], 'BYZANTINE EMPIRE\nThe Roman Empire in the east', byzantium)
    .stage([330, 1453])
    .label('place', [28.98, 41.01], 'Constantinople', byzantium)
    .during([43, 395])
    .label('region', [4.6, 46.4], 'ROMAN EMPIRE\nGreatest extent, 117 CE', rome)
    .during([-30, 476])
    .label('region', [17.6, 34.8], 'MARE NOSTRUM', rome)
    .during([-250, 476])
    .label('place', [12.5, 41.9], 'Rome', rome)
    .during([-146, 476])
    .label('place', [-4, 39.4], 'Hispania', rome)
    .during([43, 410])
    .label('place', [-1.4, 52.4], 'Britannia', rome)
    .during([116, 363])
    .label('place', [42.2, 36.6], 'Mesopotamia', rome)
    .stage([-206, 220])
    .label('region', [112.8, 29.2], 'HAN CHINA\n206 BCE – 220 CE', china)
    .stage([618, 907])
    .label('region', [112.8, 29.2], 'TANG CHINA\n618–907 CE', china)
    .staticOnly()
    .label('region', [112.8, 29.2], 'HAN & TANG CHINA\n206 BCE – 907 CE', china)
    .during([-206, 907])
    .label('place', [108.9, 34.3], 'Chang’an', china)
    .during([-130, 1453])
    .label('line', [87.4, 40.9], 'SILK ROAD', silkRoad)
    .stage([661, 710])
    .label('region', [46, 24.4], 'UMAYYAD CALIPHATE\nFrom 661 CE', caliphate)
    .stage([756, 945])
    .label('region', [46, 24.4], 'ABBASID CALIPHATE\nFrom 750 CE', caliphate)
    .stage([946, 1258])
    .label('region', [42, 30.4], 'ABBASID CALIPHS\nBaghdad, to 1258 CE', caliphate)
    .during([711, 755])
    .label('region', [46, 24.4], 'UMAYYAD–ABBASID CALIPHATE\nc. 750 CE', caliphate)
    .during([661, 750])
    .label('place', [36.3, 33.5], 'Damascus', caliphate)
    .during([762, 1258])
    .label('place', [44.4, 33.3], 'Baghdad', caliphate)
    .during([711, 755])
    .label('place', [-4.8, 37.9], 'Córdoba · al-Andalus', caliphate)
    .stage([1206, 1258])
    .label('region', [97, 50.4], 'MONGOL EMPIRE\nFounded 1206 CE', mongol)
    .during([1259, 1368])
    .label('region', [79, 51.6], 'MONGOL EMPIRE\nGreatest extent, 1279 CE', mongol)
    .during([1235, 1368])
    .label('place', [102.8, 47.2], 'Karakorum', mongol)
    .during([1271, 1368])
    .label('place', [116.4, 39.9], 'Khanbaliq (Dadu)', mongol)
    .build();
}

function buildIberianAmericas(): HistoricalOverlayGeoJSON {
  const newSpain = '#F4C430';
  const newGranada = '#FB923C';
  const peru = '#F87171';
  const plata = '#38BDF8';
  const brazil = '#10B981';
  const treaty = '#FFFDF7';

  return new OverlayBuilder('iberian-americas-viceroyalties')
    .stage([1494, 1520])
    .territory('spanishCaribbean', 'Spanish settlements in the Caribbean', newSpain, 0.32)
    .stage([1521, 1597])
    .territory('newSpainCore', 'New Spain in the 16th century', newSpain, 0.3)
    .stage([1598, 1768])
    .territory('newSpainNorth', 'New Spain after the founding of New Mexico, 1598', newSpain, 0.28)
    .during([1769, 1821])
    .territory('newSpain', 'Viceroyalty of New Spain', newSpain, 0.28)
    .during([1565, 1821])
    .territory('philippines', 'Philippines (governed through New Spain)', newSpain, 0.28)
    .stage([1542, 1716])
    .territory('newGranada', 'Northern South America, governed from Lima until 1717', peru, 0.22)
    .during([1717, 1819])
    .territory('newGranada', 'Viceroyalty of New Granada', newGranada, 0.3)
    .during([1542, 1824])
    .territory('peru', 'Viceroyalty of Peru', peru, 0.3)
    .stage([1542, 1775])
    .territory('rioPlata', 'Charcas and the Plata, governed from Lima until 1776', peru, 0.2)
    .during([1776, 1816])
    .territory('rioPlata', 'Viceroyalty of the Río de la Plata', plata, 0.28)
    .territory('patagonia', 'Patagonia (claimed by Spain, held by Indigenous nations)', plata, 0.1)
    .during([1500, 1822])
    .territory('brazilCoast', 'Brazil east of the 1494 Tordesillas line', brazil, 0.38)
    .during([1750, 1822])
    .territory('brazilInterior', 'Brazil’s interior, recognized by the 1750 Treaty of Madrid', brazil, 0.2)
    .during([1494, 1750])
    .line('tordesillas-brazil', 'Treaty of Tordesillas line, 1494', treaty, [
      [-46.62, 3], [-46.62, -28],
    ], { width: 2.2, dashed: true, glow: true })
    .during([1535, 1821])
    .label('region', [-103.4, 25.6], 'VICEROYALTY OF NEW SPAIN\n1535–1821', newSpain)
    .during([1521, 1821])
    .label('place', [-99.13, 19.43], 'Mexico City', newSpain)
    .during([1610, 1821])
    .label('place', [-105.94, 35.69], 'Santa Fe', newSpain)
    .during([1519, 1821])
    .label('place', [-82.37, 23.1], 'Havana', newSpain)
    .during([1565, 1821])
    .label('place', [-81.4, 28.4], 'La Florida', newSpain)
    .during([1769, 1821])
    .label('place', [-119.6, 36.6], 'Alta California', newSpain)
    .during([1565, 1821])
    .label('region', [122, 12.6], 'PHILIPPINES\nGoverned through New Spain', newSpain)
    .during([1717, 1819])
    .label('region', [-70, 5.2], 'VICEROYALTY OF NEW GRANADA\nEst. 1717', newGranada)
    .during([1538, 1819])
    .label('place', [-74.07, 4.71], 'Santafé de Bogotá', newGranada)
    .during([1542, 1824])
    .label('region', [-75.6, -9.2], 'VICEROYALTY OF PERU\nEst. 1542', peru)
    .during([1535, 1824])
    .label('place', [-77.04, -12.05], 'Lima', peru)
    .during([1541, 1818])
    .label('place', [-70.65, -33.45], 'Santiago', peru)
    .during([1776, 1816])
    .label('region', [-63.6, -27.2], 'VICEROYALTY OF THE\nRÍO DE LA PLATA · Est. 1776', plata)
    .during([1580, 1816])
    .label('place', [-58.38, -34.6], 'Buenos Aires', plata)
    .during([1545, 1824])
    .label('place', [-65.75, -19.58], 'Potosí', plata)
    .always()
    .label('region', [-69.4, -45], 'PATAGONIA\nMapuche & Tehuelche lands', plata)
    .during([1534, 1822])
    .label('region', [-40.6, -9], 'ESTADO DO BRASIL\nCoastal capitanias from 1534', brazil)
    .during([1549, 1822])
    .label('place', [-38.5, -12.97], 'Salvador da Bahia', brazil)
    .during([1565, 1822])
    .label('place', [-43.2, -22.9], 'Rio de Janeiro', brazil)
    .during([1750, 1822])
    .label('region', [-57.4, -5.6], 'GRÃO-PARÁ & THE INTERIOR\nTreaty of Madrid, 1750', brazil)
    .during([1616, 1822])
    .label('place', [-48.5, -1.45], 'Belém', brazil)
    .during([1494, 1750])
    .label('line', [-46.62, -17.4], 'TORDESILLAS LINE · 1494', treaty)
    .build();
}

/** Axis Europe year by year. `axisEurope` itself covers 1942. */
const AXIS_STAGES: [year: number, shape: keyof typeof TERRITORY_SHAPES, when: string][] = [
  [1939, 'axis1939', 'December 1939'],
  [1940, 'axis1940', 'December 1940'],
  [1941, 'axis1941', 'December 1941'],
  [1943, 'axis1943', 'December 1943'],
  [1944, 'axis1944', 'December 1944'],
  [1945, 'axis1945', 'March 1945'],
];

function buildWorldWarTwo(): HistoricalOverlayGeoJSON {
  const axis = '#F59E0B';
  const japan = '#FB7185';
  const soviet = '#EF4444';
  const western = '#60A5FA';
  const pacific = '#22D3EE';

  const builder = new OverlayBuilder('ww2-theaters')
    .during([1942, 1942])
    .territory('axisEurope', 'Axis and Axis-occupied Europe and North Africa, November 1942', axis, 0.34)
    .during([1942, 1943])
    .territory('japanPerimeter', 'Japanese defensive perimeter, mid-1942', japan, 0.1)
    .stage([1939, 1941])
    .territory('japan1939', 'Japan, Korea, Taiwan, Manchukuo, and occupied China, 1939–1941', japan, 0.3)
    .stage([1945, 1945])
    .territory('japan1945', 'Japan and the territory it still held in spring 1945', japan, 0.24)
    .during([1942, 1944])
    .territory('japanOccupied', 'Imperial Japan and occupied territory, mid-1942', japan, 0.3)
    .stage([1939, 1939])
    .line('invasion-poland', 'Invasion of Poland, September 1939', axis, [
      [14.6, 52.2], [17.6, 52], [20.9, 52.2],
    ], { width: 3, glow: true })
    .stage([1940, 1940])
    .line('invasion-france', 'Campaign in the West, May–June 1940', axis, [
      [6.6, 50.4], [4.95, 49.7], [1.8, 50.1], [2.35, 48.86],
    ], { width: 3, glow: true })
    .stage([1941, 1941])
    .line('barbarossa-north', 'Barbarossa: Army Group North, 1941', axis, [
      [22, 55], [24.1, 56.6], [28.3, 57.8], [30, 59.4],
    ], { width: 3, glow: true })
    .line('barbarossa-center', 'Barbarossa: Army Group Center, 1941', axis, [
      [23.6, 52.1], [27.5, 53.9], [32, 54.8], [36.4, 55.6],
    ], { width: 3, glow: true })
    .line('barbarossa-south', 'Barbarossa: Army Group South, 1941', axis, [
      [24, 50.2], [30.4, 50.3], [36.2, 50], [39.2, 47.3],
    ], { width: 3, glow: true })
    .stage([1943, 1945])
    .line('soviet-advance', 'Soviet advance: Stalingrad to Berlin, 1943–1945', soviet, [
      [44.5, 48.7], [36.2, 50], [30.5, 50.45], [22.6, 51.2], [21, 52.2], [13.4, 52.5],
    ], { width: 3.4, glow: true })
    .line('italy-advance', 'Western Allies in Italy, 1943–1945', western, [
      [14.5, 37], [15.5, 38.2], [14.9, 40.6], [13.8, 41.5], [12.5, 41.9], [11.3, 44.4],
    ], { width: 2.8, glow: true })
    .during([1941, 1943])
    .line('eastern-front', 'Eastern Front turning line, 1941–1943', soviet, [
      [30.3, 59.7], [31.4, 58.6], [32.6, 57], [34.4, 56.3], [36.8, 56], [36.7, 54.4], [36.1, 53], [36.2, 51.7], [39.1, 51.6], [42.6, 49.6], [44.5, 48.7],
    ], { width: 3.4, glow: true })
    .during([1944, 1945])
    .line('normandy-to-elbe', 'Western Allies: Normandy to the Elbe, 1944–1945', western, [
      [-1.2, 50.5], [-0.8, 49.35], [2.35, 48.86], [5.72, 50], [7.24, 50.58], [9.6, 51.3], [13, 51.56],
    ], { width: 3.4, glow: true })
    .during([1943, 1945])
    .line('central-pacific-axis', 'Central Pacific axis, 1943–1945', pacific, [
      [202, 21], [194, 17], [184, 8.6], [175, 2.6], [173.2, 1.9], [170, 5.4], [167.6, 8.4],
      [162.6, 11.4], [153, 13.6], [146.6, 15.4], [143.4, 20.4], [141.7, 24.7], [135, 25.6],
      [128.6, 26.2],
    ], { width: 3, glow: true })
    .during([1942, 1944])
    .line('southwest-pacific-axis', 'Southwest Pacific axis, 1942–1944', pacific, [
      [160.2, -9], [157.6, -7.1], [155.6, -5.2], [153.6, -2.4], [149, -0.7], [145, -1.4], [141, -2.1],
      [136, 0.2], [130.6, 2.4], [128, 4.4], [127.2, 8], [126.2, 10.6], [125.4, 10.6],
    ], { width: 3, dashed: true, glow: true })
    .during([1942, 1942])
    .label('region', [12.6, 47], 'AXIS EUROPE\nNovember 1942', axis)
    .during([1940, 1942])
    .label('region', [18, 28], 'AXIS NORTH AFRICA', axis)
    .during([1942, 1942])
    .label('place', [28.95, 30.8], 'El Alamein', western)
    .during([1941, 1944])
    .label('place', [30.3, 59.93], 'Leningrad', soviet)
    .during([1941, 1942])
    .label('place', [37.6, 55.75], 'Moscow', soviet)
    .during([1943, 1943])
    .label('place', [36.2, 51.7], 'Kursk', soviet)
    .during([1942, 1943])
    .label('place', [44.5, 48.7], 'Stalingrad', soviet)
    .during([1941, 1943])
    .label('line', [41, 53.6], 'EASTERN FRONT\nTURNING LINE', soviet)
    .stage([1944, 1945])
    .label('line', [26.4, 50.2], 'SOVIET ADVANCE\nStalingrad to Berlin', soviet)
    .during([1944, 1945])
    .label('line', [-1.8, 49.9], 'NORMANDY · JUNE 1944', western)
    .during([1945, 1945])
    .label('place', [13, 51.56], 'Torgau on the Elbe', western)
    .during([1942, 1943])
    .label('region', [146, 6.4], 'JAPANESE PERIMETER\nMid-1942', japan)
    .during([1939, 1945])
    .label('place', [139.7, 35.7], 'Tokyo', japan)
    .label('place', [125.3, 43.9], 'Manchukuo', japan)
    .during([1942, 1945])
    .label('place', [106.8, -6.2], 'Dutch East Indies', japan)
    .during([1943, 1945])
    .label('line', [178, 7.4], 'CENTRAL PACIFIC AXIS', pacific)
    .during([1942, 1944])
    .label('line', [151, -3.4], 'SOUTHWEST PACIFIC AXIS', pacific)
    .during([1941, 1945])
    .label('place', [-157.9, 21.3], 'Pearl Harbor', pacific)
    .during([1942, 1943])
    .label('place', [160.1, -9.6], 'Guadalcanal', pacific)
    .during([1945, 1945])
    .label('place', [141.3, 24.8], 'Iwo Jima', pacific);

  for (const [year, shape, when] of AXIS_STAGES) {
    builder
      .stage([year, year])
      .territory(shape, `Axis and Axis-occupied territory, ${when}`, axis, 0.34)
      .label('region', [12.6, 47], `AXIS EUROPE\n${when}`, axis);
  }
  return builder.build();
}

function buildColdWar(): HistoricalOverlayGeoJSON {
  const ussr = '#EF4444';
  const pact = '#F97316';
  const nato = '#3B82F6';
  const postSoviet = '#2DD4BF';
  const curtain = '#FFFDF7';
  const rail = '#FDE047';

  return new OverlayBuilder('ussr-cold-war')
    .stage([1922, 1939])
    .territory('ussr1922', 'Soviet Union within its 1922–1939 borders', ussr, 0.28)
    .stage([1991, TODAY])
    .territory('postSoviet', 'Independent post-Soviet republics, from 1991', postSoviet, 0.22)
    .during([1940, 1991])
    .territory('ussr', 'Union of Soviet Socialist Republics', ussr, 0.28)
    .during([1955, 1991])
    .territory('warsawPact', 'Warsaw Pact', pact, 0.34)
    .during([1955, 1968])
    .territory('albania', 'Albania (Warsaw Pact member until 1968)', pact, 0.16)
    .stage([1949, TODAY])
    .territory('natoFounders', 'NATO founders in Europe, 1949', nato, 0.28)
    .stage([1952, TODAY])
    .territory('natoSouthEast', 'Greece and Turkey, NATO members from 1952', nato, 0.28)
    .stage([1955, TODAY])
    .territory('natoWestGermany', 'West Germany, NATO member from 1955', nato, 0.28)
    .stage([1982, TODAY])
    .territory('natoSpain', 'Spain, NATO member from 1982', nato, 0.28)
    .stage([1990, TODAY])
    .territory('natoEastGermany', 'Eastern Germany, in NATO from 1990', nato, 0.28)
    .stage([1999, TODAY])
    .territory('nato1999', 'Poland, Czechia, and Hungary, NATO members from 1999', nato, 0.28)
    .stage([2004, TODAY])
    .territory('nato2004', 'Baltic states, Slovakia, Slovenia, Romania, and Bulgaria, NATO members from 2004', nato, 0.28)
    .stage([2009, TODAY])
    .territory('nato2009', 'Albania and Croatia, NATO members from 2009', nato, 0.28)
    .stage([2020, TODAY])
    .territory('natoBalkans', 'Montenegro, from 2017, and North Macedonia, from 2020', nato, 0.28)
    .stage([2024, TODAY])
    .territory('natoNordic', 'Finland, from 2023, and Sweden, from 2024', nato, 0.28)
    .staticOnly()
    .territory('natoEurope', 'NATO members in Europe', nato, 0.28)
    .during([1946, 1989])
    .line('iron-curtain', 'Iron Curtain: Baltic to the Adriatic', curtain, [
      [10.9, 54], [10.95, 53.57], [10.6, 53.37], [11.09, 53.14], [11.26, 52.88], [10.76, 52.79],
      [11.08, 52.23], [10.66, 52.04], [10.65, 51.58], [9.95, 51.38], [10.23, 51.18], [9.91, 50.69],
      [10.59, 50.32], [11.91, 50.42], [12.1, 50.31], [12.46, 49.96], [12.63, 49.46], [13.81, 48.77],
      [14.05, 48.6], [14.69, 48.6], [14.97, 48.98], [16.06, 48.75], [16.48, 48.8], [16.95, 48.6],
      [16.87, 48.39], [17.15, 48.01], [17.07, 47.71], [16.75, 47.69], [16.43, 47.37], [16.45, 47.01],
      [16.09, 46.86], [15.96, 46.68], [15, 46.63], [14.5, 46.42], [13.7, 46.52], [13.4, 46.32],
      [13.72, 45.59],
    ], { width: 3.6, dashed: true, glow: true })
    .line('iron-curtain-baltic', 'Iron Curtain: Baltic coast to Stettin', curtain, [
      [10.9, 54], [11.6, 54.4], [12.6, 54.75], [13.6, 54.85], [14.3, 54.3], [14.3, 53.9], [14.55, 53.43],
    ], { width: 2.4, dashed: true, glow: true })
    .always()
    .line('trans-siberian', 'Trans-Siberian Railway', rail, [
      [37.62, 55.76], [39.87, 57.63], [49.67, 58.6], [56.25, 58.01], [60.6, 56.84], [65.53, 57.15], [73.37, 54.99], [82.92, 55.03], [92.87, 56.01], [98, 55.9], [104.28, 52.29], [107.6, 51.83], [113.5, 52.03], [119.8, 53.7], [124, 54], [128.5, 50.9], [132.9, 48.8], [135.07, 48.48], [131.9, 43.12],
    ], { width: 2.4 })
    .during([1955, TODAY])
    .line('baikonur-corridor', 'Moscow–Baikonur–Tashkent railway corridor', rail, [
      [37.62, 55.76], [45, 53.2], [50.15, 53.2], [55.1, 51.77], [58.4, 50], [61.67, 46.8], [63.3, 45.62], [65.5, 44.85], [69.24, 41.3],
    ], { width: 2, dashed: true })
    .stage([1992, TODAY])
    .label('region', [92, 63.4], 'POST-SOVIET REPUBLICS\nIndependent from 1991', postSoviet)
    .during([1922, 1991])
    .label('region', [92, 63.4], 'SOVIET UNION (USSR)\n15 republics, 1922–1991', ussr)
    .always()
    .label('place', [37.62, 55.76], 'Moscow', ussr)
    .label('place', [131.9, 43.12], 'Vladivostok', ussr)
    .during([1922, 1991])
    .label('place', [31.4, 49], 'Ukrainian SSR', ussr)
    .label('place', [67.5, 48.4], 'Kazakh SSR', ussr)
    .during([1955, 1991])
    .label('region', [21.6, 50.4], 'WARSAW PACT\n1955–1991', pact)
    .during([1949, TODAY])
    .label('region', [0.6, 46.2], 'NATO IN EUROPE\nEst. 1949', nato)
    .during([1946, 1989])
    .label('line', [12.2, 49.1], 'IRON CURTAIN\nStettin to Trieste', curtain)
    .stage([1961, 1988])
    .label('place', [13.4, 52.52], 'Berlin Wall, from 1961', curtain)
    .during([1989, 1991])
    .label('place', [13.4, 52.52], 'Berlin Wall falls, 1989', curtain)
    .during([1946, 1989])
    .label('place', [14.55, 53.43], 'Stettin', curtain)
    .label('place', [13.77, 45.65], 'Trieste', curtain)
    .always()
    .label('line', [87.6, 55.7], 'TRANS-SIBERIAN RAILWAY', rail)
    .during([1955, TODAY])
    .label('place', [63.3, 45.96], 'Baikonur Cosmodrome', rail)
    .build();
}

/** Name, position, and the first year of launches. */
const SPACEPORTS: [string, LngLat, number][] = [
  ['Baikonur', [63.34, 45.96], 1957],
  ['Cape Canaveral', [-80.6, 28.5], 1957],
  ['Kourou', [-52.77, 5.24], 1968],
  ['Vandenberg', [-120.6, 34.74], 1958],
  ['Boca Chica (Starbase)', [-97.16, 26], 2019],
  ['Jiuquan', [100.3, 40.96], 1960],
  ['Tanegashima', [130.97, 30.4], 1969],
  ['Satish Dhawan', [80.23, 13.72], 1971],
];

/** Name, position, and the year each center took up chips, networks, or AI. */
const AI_AND_CHIP_HUBS: [string, LngLat, number][] = [
  ['Silicon Valley', [-122.1, 37.4], 1957],
  ['Toronto', [-79.38, 43.65], 2012],
  ['London', [-0.13, 51.51], 2010],
  ['Paris', [2.35, 48.86], 2015],
  ['CERN · birthplace of the Web', [6.05, 46.23], 1989],
  ['ASML · Eindhoven', [5.4, 51.41], 1984],
  ['TSMC · Hsinchu', [121, 24.78], 1987],
  ['Seoul', [126.98, 37.57], 1983],
  ['Tokyo', [139.69, 35.69], 1957],
  ['Beijing', [116.4, 39.9], 1999],
  ['Shenzhen', [114.06, 22.54], 1987],
];

/** One ISS orbit: 51.6° inclination, 92.9 minutes, drifting west as Earth turns. */
function buildIssGroundTrack(startLng: number): LngLat[] {
  const rad = Math.PI / 180;
  const inclination = 51.6 * rad;
  const earthTurnDeg = (92.9 / 1436.07) * 360;
  const track: LngLat[] = [];
  for (let u = 0; u <= 360; u += 4) {
    const lat = Math.asin(Math.sin(inclination) * Math.sin(u * rad)) / rad;
    let lng =
      Math.atan2(Math.cos(inclination) * Math.sin(u * rad), Math.cos(u * rad)) / rad;
    if (lng < -0.001) lng += 360; // keep longitudes increasing through the orbit
    if (u === 360) lng = 360;
    track.push([round2(startLng + lng - (earthTurnDeg * u) / 360), round2(lat)]);
  }
  return track;
}

function buildModernInfrastructure(): HistoricalOverlayGeoJSON {
  const cable = '#22D3EE';
  const spaceport = '#F4C430';
  const hub = '#C084FC';
  const iss = '#F472B6';
  const geo = '#A3E635';

  const builder = new OverlayBuilder('space-internet-ai-infra')
    .during([1988, 2002])
    .line('cable-tat-8-uk', 'TAT-8: New Jersey to Cornwall', cable, [
      [-73.9, 39.55], [-71, 39.6], [-65, 40.4], [-56, 42.6], [-46, 45.4], [-35, 48.4], [-24, 50.2],
      [-14, 50.6], [-8, 50.5], [-5, 50.85],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-tat-8-france', 'TAT-8: branch to Brittany', cable, [
      [-14, 50.6], [-9, 48.9], [-5.6, 48], [-4.7, 47.6],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .during([2018, TODAY])
    .line('cable-marea', 'MAREA: Virginia to Bilbao', cable, [
      [-75.7, 36.8], [-71, 37.2], [-62, 38.6], [-50, 40.8], [-38, 42.8], [-26, 44.2], [-14, 44.6],
      [-6, 44.4], [-3.1, 43.6],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .during([2010, TODAY])
    .line('cable-unity', 'Unity: Chiba to Los Angeles', cable, [
      [140.1, 34.7], [144, 35.4], [152, 38], [164, 41.4], [176, 43.4], [188, 44], [200, 43.2],
      [212, 41], [224, 37.8], [234, 34.6], [240, 33.5], [241.4, 33.7],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .during([2016, TODAY])
    .line('cable-faster', 'FASTER: Japan to Oregon', cable, [
      [137.2, 34.1], [141.2, 33.6], [146, 36.6], [156, 41.6], [168, 45.4], [180, 47.4], [194, 48],
      [208, 47.2], [222, 45], [232, 43.4], [235.4, 43.2],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .during([2000, TODAY])
    .line('cable-southern-cross', 'Southern Cross: Sydney to California by way of New Zealand, Fiji, and Hawaii', cable, [
      [151.6, -33.9], [158, -34.6], [166, -35.2], [172.2, -34], [175.4, -34.6], [178.6, -31],
      [180.2, -24], [179.4, -19.2], [182.5, -17.2], [188, -9], [195, 4], [200.4, 16], [200.9, 20.4],
      [201.1, 21.6], [202, 22.5], [208, 25.6], [218, 30], [230, 34], [237.2, 35.3], [239, 35],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .during([1989, TODAY])
    .line('cable-hawaii-japan', 'Hawaii to Japan', cable, [
      [202.4, 22.4], [190, 27], [176, 31], [160, 33.6], [148, 34.2], [141.2, 33.6],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .during([1999, TODAY])
    .line('cable-sea-me-we-east', 'SEA-ME-WE: Singapore to Suez', cable, [
      [103.95, 1.18], [103.55, 1.12], [102.6, 1.65], [101.4, 2.55], [100.2, 3.7], [98.6, 5.1],
      [96.6, 6.2], [94, 6.2], [88, 5.4], [82, 5.3], [79.4, 5.7], [76, 8], [73.4, 13.4], [71.6, 17.8],
      [68, 18.6], [62, 17], [56, 14.6], [50, 13], [45.6, 12.2], [43.75, 12.25], [43.32, 12.62],
      [42.9, 13.4], [41.8, 15.2], [39.6, 18.4], [37.6, 22], [35.6, 25.6], [34.2, 27.2], [33.4, 28.3],
      [32.75, 29.35],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-sea-me-we-west', 'SEA-ME-WE: Port Said to Marseille', cable, [
      [32.4, 31.6], [30.6, 32.2], [26, 33.4], [21, 35], [17, 36], [15.6, 36.4], [12.6, 36.4],
      [11.4, 37.6], [9.4, 38.2], [7.6, 39.4], [6.2, 41.4], [5.4, 43.1],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .during([1997, TODAY])
    .line('cable-asia-korea', 'Intra-Asia: Singapore to Busan', cable, [
      [103.95, 1.18], [104.7, 1.5], [105.6, 3.6], [108.4, 7], [111, 11], [113.4, 16], [114.6, 20.8],
      [116.6, 21.6], [119.6, 21.2], [121.6, 21.4], [122.6, 23.6], [123.6, 27], [125.6, 30.6],
      [127.7, 32.8], [128.6, 34], [129.35, 35.15],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-asia-japan', 'Intra-Asia: East China Sea to Chiba', cable, [
      [125.6, 30.6], [129.6, 29.6], [133.6, 31.4], [137.2, 33.6], [139.4, 34.5], [140.1, 34.7],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .during([2021, TODAY])
    .line('cable-ellalink', 'EllaLink: Sines to Fortaleza', cable, [
      [-9.1, 37.9], [-12, 36], [-15.6, 33.4], [-20, 28], [-24, 21.6], [-26.4, 16], [-29, 9],
      [-33, 2.4], [-36.6, -1.8], [-38.35, -3.55],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .during([2018, TODAY])
    .line('cable-sacs', 'SACS: Luanda to Fortaleza', cable, [
      [13.05, -8.8], [8, -8.6], [-2, -7.4], [-14, -6], [-26, -4.2], [-34, -3], [-38.2, -3.5],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .during([2002, TODAY])
    .line('cable-west-africa-north', 'West Africa: Lisbon to Lagos', cable, [
      [-9.6, 38.5], [-11.6, 35.6], [-13.4, 32], [-16.6, 29.6], [-19, 27.2], [-18.9, 21], [-18.6, 16],
      [-18.2, 14.2], [-18, 11], [-15.4, 8], [-11.6, 5.2], [-7.4, 3.6], [-2, 4], [3.2, 5.6],
      [3.45, 6.25],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-west-africa-south', 'West Africa: Lagos to Cape Town', cable, [
      [3.2, 5.6], [5.4, 3.4], [6.4, -1], [9.2, -6], [10.8, -10], [10.6, -16], [12, -22.5], [13.8, -28],
      [16.4, -32.4], [18.2, -33.7],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .during([2009, TODAY])
    .line('cable-east-africa', 'East Africa: KwaZulu-Natal to Djibouti', cable, [
      [32.6, -29], [33.6, -27], [35.4, -25.6], [37, -22], [38.2, -19], [41.2, -15.8], [41.3, -12],
      [40.6, -8], [40.1, -5.4], [40.2, -4.3], [42, -2.8], [45.2, 0.8], [48.6, 4], [51.2, 8],
      [52.4, 11.4], [51.2, 12.6], [47.6, 12.1], [44.6, 11.95], [43.5, 11.85],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .during([1998, TODAY])
    .line('iss-ground-track', 'ISS ground track, one 51.6° orbit', iss, buildIssGroundTrack(-150), {
      width: 1.8,
      opacity: 0.75,
      dashed: true,
    })
    .during([1964, TODAY])
    .line('geostationary-belt', 'Geostationary belt, 35,786 km above the Equator', geo, [
      [-180, 0], [180, 0],
    ], { width: 1.6, opacity: 0.6, dashed: true })
    .during([1988, 2002])
    .label('line', [-42, 46.8], 'TAT-8 · FIRST TRANSATLANTIC FIBER, 1988', cable)
    .during([2018, TODAY])
    .label('line', [-44, 41.2], 'MAREA · VIRGINIA–BILBAO', cable)
    .during([1989, TODAY])
    .label('line', [-172, 43.2], 'TRANSPACIFIC FIBER · JAPAN–U.S.', cable)
    .during([2000, TODAY])
    .label('line', [-172.6, -9.6], 'SOUTHERN CROSS · SYDNEY–CALIFORNIA', cable)
    .during([1999, TODAY])
    .label('line', [66, 18.2], 'SEA-ME-WE · SINGAPORE–MARSEILLE', cable)
    .during([2021, TODAY])
    .label('line', [-28, 11], 'ELLALINK · PORTUGAL–BRAZIL', cable)
    .during([2018, TODAY])
    .label('line', [-12, -6.4], 'SACS · ANGOLA–BRAZIL', cable)
    .during([2002, TODAY])
    .label('line', [7, -2.6], 'WEST AFRICA CABLES', cable)
    .during([2009, TODAY])
    .label('line', [44.4, -3.8], 'EAST AFRICA CABLES', cable)
    .during([1964, TODAY])
    .label('line', [-104, 0], 'GEOSTATIONARY BELT', geo)
    .during([1998, TODAY])
    .label('line', [-70, 50.6], 'ISS GROUND TRACK · 51.6°', iss);

  for (const [name, at, since] of SPACEPORTS) {
    builder
      .during([since, TODAY])
      .polygon(`spaceport-${slugify(name)}`, name, spaceport, 0.55, [buildSiteCircle(at, 110)])
      .label('place', at, name, spaceport);
  }
  for (const [name, at, since] of AI_AND_CHIP_HUBS) {
    builder
      .during([since, TODAY])
      .polygon(`hub-${slugify(name)}`, name, hub, 0.55, [buildSiteCircle(at, 85)])
      .label('place', at, name, hub);
  }
  return builder.build();
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** A constant-bearing course that ends after `lengthDeg` or at 75° latitude. */
function buildRhumbLine([lng, lat]: LngLat, bearingDeg: number, lengthDeg: number): LngLat[] {
  const rad = Math.PI / 180;
  const coords: LngLat[] = [[lng, lat]];
  for (let d = 2; d <= lengthDeg; d += 2) {
    const [x, y] = coords[coords.length - 1];
    const nextLat = y + 2 * Math.cos(bearingDeg * rad);
    if (Math.abs(nextLat) > 75) break;
    const midLat = ((y + nextLat) / 2) * rad;
    coords.push([
      round2(x + (2 * Math.sin(bearingDeg * rad)) / Math.cos(midLat)),
      round2(nextLat),
    ]);
  }
  return coords;
}

function buildGraticule(): HistoricalOverlayGeoJSON {
  const grid = '#E8DFCA';
  const rhumb = '#D6A756';
  const compassRose: LngLat = [-30, 30];
  const builder = new OverlayBuilder('cartographic-graticule');

  for (let lat = -75; lat <= 75; lat += 15) {
    if (lat === 0) continue;
    builder.line(`parallel-${lat}`, `${Math.abs(lat)}°${lat > 0 ? 'N' : 'S'}`, grid, [
      [-180, lat], [180, lat],
    ], { width: 0.9, opacity: 0.38 });
    builder.label('place', [-30, lat], `${Math.abs(lat)}°${lat > 0 ? 'N' : 'S'}`, grid);
  }
  for (let lng = -180; lng < 180; lng += 15) {
    if (lng === 0) continue;
    const name = lng === -180 ? '180°' : `${Math.abs(lng)}°${lng > 0 ? 'E' : 'W'}`;
    builder.line(`meridian-${lng}`, name, grid, [[lng, -85], [lng, 85]], {
      width: 0.9,
      opacity: 0.38,
    });
    if (lng % 30 === 0) builder.label('place', [lng, 7.5], name, grid);
  }

  const circles: [string, string, number, string][] = [
    ['equator', 'EQUATOR · 0°', 0, '#F87171'],
    ['tropic-of-cancer', 'TROPIC OF CANCER · 23.4°N', 23.44, '#FBBF24'],
    ['tropic-of-capricorn', 'TROPIC OF CAPRICORN · 23.4°S', -23.44, '#FBBF24'],
    ['arctic-circle', 'ARCTIC CIRCLE · 66.6°N', 66.56, '#7DD3FC'],
  ];
  for (const [id, name, lat, color] of circles) {
    builder.line(id, name, color, [[-180, lat], [180, lat]], {
      width: id === 'equator' ? 2.4 : 1.9,
      dashed: id !== 'equator',
    });
    for (const lng of [-142, -52, 68, 158]) builder.label('line', [lng, lat], name, color);
  }
  builder
    .line('prime-meridian', 'Prime Meridian · 0°', '#A3E635', [[0, -85], [0, 85]], { width: 2.4 })
    .label('line', [0, -12], 'PRIME MERIDIAN · 0°', '#A3E635')
    .label('line', [0, 57], 'PRIME MERIDIAN · 0°', '#A3E635');

  for (let i = 0; i < 16; i++) {
    const bearing = i * 22.5;
    if (bearing % 90 === 0) continue; // the grid already shows N, E, S, and W
    builder.line(`rhumb-${bearing}`, `Rhumb line, bearing ${bearing}°`, rhumb, buildRhumbLine(compassRose, bearing, 60), {
      width: bearing % 45 === 0 ? 1.4 : 0.9,
      opacity: bearing % 45 === 0 ? 0.6 : 0.4,
    });
  }
  return builder.label('line', [-30, 33], 'COMPASS ROSE', rhumb).build();
}

function buildPreColumbianAmericas(): HistoricalOverlayGeoJSON {
  const aztec = '#F59E0B';
  const purepecha = '#F87171';
  const maya = '#10B981';
  const taino = '#22D3EE';
  const muisca = '#FDE047';
  const inca = '#FB923C';
  const mapuche = '#60A5FA';
  const tupi = '#A3E635';
  const mississippian = '#C084FC';
  const pueblo = '#FDA4AF';
  const haudenosaunee = '#F472B6';
  const plains = '#D6B370';
  const road = '#FFFDF7';

  return new OverlayBuilder('pre-columbian-americas')
    .territory('greatPlains', 'Great Plains bison hunters and river villages', plains, 0.18)
    .during([800, 1600], 60)
    .territory('mississippian', 'Mississippian chiefdoms', mississippian, 0.24)
    .during([1450, 1697])
    .territory('haudenosaunee', 'Haudenosaunee Confederacy', haudenosaunee, 0.36)
    .during([750, 1300], 50)
    .territory('ancestralPuebloans', 'Ancestral Puebloan homeland (left by c. 1300)', pueblo, 0.14)
    .during([1300, 1697])
    .territory('puebloans', 'Rio Grande, Acoma, Zuni, and Hopi pueblos', pueblo, 0.34)
    .during([1428, 1521], 20)
    .territory('aztec', 'Aztec Triple Alliance and tributary provinces', aztec, 0.34)
    .during([1486, 1521])
    .territory('xoconochco', 'Xoconochco (Aztec tributary province)', aztec, 0.34)
    .during([1350, 1530], 30)
    .territory('purepecha', 'Purépecha state', purepecha, 0.36)
    .during([250, 1697])
    .territory('maya', 'Maya city-states and highland kingdoms', maya, 0.32)
    .during([1200, 1550], 40)
    .territory('taino', 'Taíno and Lucayan chiefdoms', taino, 0.34)
    .during([1000, 1541], 40)
    .territory('muisca', 'Muisca Confederation', muisca, 0.42)
    .stage([1438, 1470])
    .territory('incaEarly', 'Inca Empire under Pachacuti, c. 1450', inca, 0.34)
    .during([1471, 1533])
    .territory('inca', 'Inca Empire (Tawantinsuyu), greatest extent c. 1525', inca, 0.32)
    .always()
    .territory('mapuche', 'Mapuche Wallmapu', mapuche, 0.34)
    .territory('tupiGuarani', 'Tupi-Guarani peoples', tupi, 0.24)
    .during([1438, 1533])
    .line('qhapaq-nan', 'Qhapaq Ñan: Andean road', road, [
      [-78.5, -0.2], [-79, -2.9], [-79.2, -4], [-78.5, -7.15], [-77, -10], [-75.2, -12.1],
      [-74.2, -13.2], [-71.97, -13.52], [-70, -15.8], [-68.7, -16.6], [-67, -18.9], [-65.6, -22.1],
      [-65.4, -24.8], [-67, -27.4], [-68.5, -30.2], [-69.3, -32.6], [-70.65, -33.45],
    ], { width: 2.2, dashed: true, glow: true })
    .line('qhapaq-nan-coast', 'Qhapaq Ñan: coastal road', road, [
      [-80.4, -3.6], [-80.6, -5.2], [-79.6, -6.8], [-78.9, -8.1], [-77.5, -10.8], [-76.9, -12.2],
      [-75.9, -13.7], [-74.2, -13.2],
    ], { width: 1.6, dashed: true })
    .during([1700, 1875])
    .line('comancheria', 'Later Comanchería, c. 1700–1875', plains, [
      [-98.6, 30.2], [-97.9, 31.6], [-98, 33.9], [-98.6, 35.6], [-99.6, 37.2], [-101.4, 37.8],
      [-103.4, 37.8], [-104.3, 36.4], [-104.4, 34.2], [-103.4, 32.2], [-101.8, 30.8],
      [-100.2, 29.9], [-98.6, 30.2],
    ], { width: 2, dashed: true })
    .during([1428, 1521])
    .label('region', [-98.4, 17.9], 'AZTEC TRIPLE ALLIANCE\nTenochtitlan, Texcoco & Tlacopan', aztec)
    .during([1325, 1521])
    .label('place', [-99.13, 19.43], 'Tenochtitlan', aztec)
    .label('place', [-98.1, 19.4], 'Tlaxcala (independent)', road)
    .during([1350, 1530])
    .label('region', [-102.4, 18.9], 'PURÉPECHA STATE', purepecha)
    .during([1450, 1530])
    .label('place', [-101.58, 19.63], 'Tzintzuntzan', purepecha)
    .during([250, 1697])
    .label('region', [-89.6, 18.2], 'MAYA CITY-STATES\nYucatán & the highlands', maya)
    .during([1220, 1450])
    .label('place', [-89.46, 20.63], 'Mayapán', maya)
    .during([1400, 1524])
    .label('place', [-91.17, 15.02], 'Q’umarkaj (K’iche’)', maya)
    .during([1200, 1550])
    .label('region', [-71.6, 21], 'TAÍNO CACICAZGOS\nGreater Antilles & the Bahamas', taino)
    .during([1000, 1541])
    .label('region', [-73.4, 5.4], 'MUISCA CONFEDERATION\nBacatá & Hunza', muisca)
    .during([1438, 1533])
    .label('region', [-68.4, -19.6], 'INCA EMPIRE · TAWANTINSUYU\nGreatest extent, c. 1525', inca)
    .label('place', [-71.97, -13.52], 'Cusco', inca)
    .label('place', [-78.5, -0.2], 'Quito', inca)
    .label('line', [-76.6, -10.4], 'QHAPAQ ÑAN · INCA ROADS', road)
    .always()
    .label('region', [-72.6, -39.6], 'MAPUCHE · WALLMAPU\nSouth of the Biobío', mapuche)
    .label('region', [-54, -26.4], 'TUPI-GUARANI PEOPLES\nAtlantic coast & Paraná basin', tupi)
    .label('place', [-39.8, -12.9], 'Tupinambá', tupi)
    .during([800, 1600])
    .label('region', [-88, 34.2], 'MISSISSIPPIAN MOUND WORLD\nc. 800–1600', mississippian)
    .during([1050, 1350])
    .label('place', [-90.06, 38.66], 'Cahokia (largest c. 1100)', mississippian)
    .during([1120, 1450])
    .label('place', [-87.63, 33], 'Moundville', mississippian)
    .during([1300, 1697])
    .label('region', [-107.4, 34.2], 'PUEBLOANS\nRio Grande, Acoma, Zuni & Hopi', pueblo)
    .during([850, 1300])
    .label('place', [-108.6, 37.4], 'Chaco & Mesa Verde (left by c. 1300)', pueblo)
    .during([1450, 1697])
    .label('region', [-76.2, 42.9], 'HAUDENOSAUNEE CONFEDERACY\nFive Nations', haudenosaunee)
    .always()
    .label('region', [-101.2, 45.4], 'GREAT PLAINS PEOPLES\nBison hunters & river villages', plains)
    .during([1700, 1875])
    .label('line', [-101.2, 33.6], 'LATER COMANCHERÍA\nc. 1700–1875', plains)
    .build();
}

const PORTUGUESE_PORTS: OverlaySite[] = [
  { name: 'Lisbon', at: [-9.14, 38.72], validYears: [1415, 1822] },
  { name: 'Ceuta', at: [-5.32, 35.89], note: 'Taken 1415', validYears: [1415, 1640] },
  { name: 'Madeira', at: [-16.95, 32.75], note: 'Settled c. 1420', validYears: [1420, 1822] },
  { name: 'Azores', at: [-27.2, 38.65], note: 'Settled from 1439', validYears: [1439, 1822] },
  { name: 'Cape Verde', at: [-23.6, 15.1], note: 'Settled 1462', validYears: [1462, 1822] },
  { name: 'Elmina', at: [-1.35, 5.1], note: '1482–1637', validYears: [1482, 1637] },
  { name: 'São Tomé', at: [6.6, 0.25], note: 'Settled 1493', validYears: [1493, 1822] },
  { name: 'Luanda', at: [13.23, -8.84], note: 'Founded 1576', validYears: [1576, 1822] },
  { name: 'Benguela', at: [13.4, -12.58], note: 'Founded 1617', validYears: [1617, 1822] },
  { name: 'Belém', at: [-48.5, -1.45], note: 'Founded 1616', validYears: [1616, 1822] },
  { name: 'Olinda & Recife', at: [-34.9, -8.03], note: 'Olinda founded 1535', validYears: [1535, 1822] },
  { name: 'Salvador', at: [-38.5, -12.97], note: 'Founded 1549', validYears: [1549, 1822] },
  { name: 'Rio de Janeiro', at: [-43.2, -22.9], note: 'Founded 1565', validYears: [1565, 1822] },
  { name: 'Mozambique Island', at: [40.73, -15.03], note: 'From 1507', validYears: [1507, 1822] },
  { name: 'Mombasa', at: [39.67, -4.05], note: 'Fort Jesus, 1593–1698', validYears: [1593, 1698] },
  { name: 'Hormuz', at: [56.46, 27.06], note: '1515–1622', validYears: [1515, 1622] },
  { name: 'Diu', at: [70.98, 20.71], note: '1535–1961', validYears: [1535, 1961] },
  { name: 'Goa', at: [73.9, 15.5], note: '1510–1961', validYears: [1510, 1961] },
  { name: 'Colombo', at: [79.86, 6.93], note: '1518–1656', validYears: [1518, 1656] },
  { name: 'Malacca', at: [102.25, 2.2], note: '1511–1641', validYears: [1511, 1641] },
  { name: 'Macau', at: [113.54, 22.2], note: '1557–1999', validYears: [1557, 1999] },
  { name: 'Dili, Timor', at: [125.57, -8.55], note: 'Capital from 1769', validYears: [1769, 1822] },
  { name: 'Nagasaki', at: [129.87, 32.75], note: '1571–1639', validYears: [1571, 1639] },
];

function buildPortugueseEmpire(): HistoricalOverlayGeoJSON {
  const home = '#10B981';
  const gold = '#F4C430';
  const africa = '#FB923C';
  const asia = '#F472B6';
  const carreira = '#5CE1E6';
  const atlantic = '#FDE68A';
  const interAsia = '#C084FC';
  const main = { width: 2.8, glow: true };
  const feeder = { width: 1.8, dashed: true };

  const builder = new OverlayBuilder('portuguese-global-empire')
    .territory('portugal', 'Portugal', home, 0.42)
    .during([1500, 1822])
    .territory('brazilCoast', 'Coastal Brazil and its captaincies', home, 0.34)
    .during([1750, 1822])
    .territory('brazilInterior', 'Amazon and interior, recognized by the 1750 Treaty of Madrid', home, 0.16)
    .during([1693, 1822])
    .territory('minasGerais', 'Minas Gerais gold district (modern state borders)', gold, 0.34)
    .during([1576, 1822])
    .territory('portugueseAngola', 'Portuguese Angola: the Luanda and Benguela hinterlands', africa, 0.34)
    .during([1507, 1822])
    .territory('portugueseMozambique', 'Mozambique coast and the Zambezi prazos', africa, 0.34)
    .during([1597, 1658])
    .territory('portugueseCeylon', 'Portuguese Ceylon, outside the Kingdom of Kandy', asia, 0.36)
    .during([1556, 1822])
    .territory('portugueseTimor', 'Portuguese Timor', asia, 0.4)
    .during([1498, 1822])
    .lane('carreira-outbound', 'Carreira da Índia, outbound: Lisbon to Goa', carreira, main)
    .lane('carreira-return', 'Carreira da Índia, homebound: Goa to Lisbon by way of St Helena and the Azores', carreira, { ...main, dashed: true })
    .during([1515, 1622])
    .lane('lane-hormuz-goa', 'Hormuz to Goa', interAsia, feeder)
    .during([1593, 1698])
    .lane('lane-mombasa-goa', 'Mombasa to Goa', interAsia, feeder)
    .during([1511, 1641])
    .lane('lane-goa-malacca', 'Goa to Malacca', interAsia, { width: 2.2 })
    .during([1557, 1639])
    .lane('lane-malacca-nagasaki', 'Malacca to Macau and Nagasaki', interAsia, { width: 2.2 })
    .during([1515, 1641])
    .lane('lane-malacca-timor', 'Malacca to Timor, the sandalwood route', interAsia, feeder)
    .during([1549, 1822])
    .lane('lane-lisbon-bahia', 'Lisbon to Salvador da Bahia', atlantic, { width: 2.2 })
    .lane('lane-bahia-lisbon', 'Brazil fleet: Salvador to Lisbon with sugar and gold', atlantic, { width: 2.2, dashed: true })
    .during([1576, 1822])
    .lane('gyre-rio-luanda', 'South Atlantic gyre: Rio de Janeiro to Luanda on the westerlies', atlantic, main)
    .lane('gyre-luanda-bahia', 'South Atlantic slave trade: Luanda to Salvador on the trade winds', atlantic, main)
    .lane('lane-mina-bahia', 'Slave trade: the Mina coast to Salvador', atlantic, feeder)
    .always()
    .label('region', [-8, 40.2], 'PORTUGAL', home)
    .during([1534, 1822])
    .label('region', [-41.4, -9.4], 'ESTADO DO BRASIL\nCaptaincies from 1534', home)
    .during([1693, 1822])
    .label('region', [-44.8, -18.4], 'MINAS GERAIS\nGold from the 1690s', gold)
    .during([1750, 1822])
    .label('region', [-58, -6], 'AMAZON & INTERIOR\nTreaty of Madrid, 1750', home)
    .during([1576, 1822])
    .label('region', [15.2, -10.8], 'ANGOLA', africa)
    .during([1507, 1822])
    .label('region', [36.2, -18], 'MOZAMBIQUE', africa)
    .during([1510, 1822])
    .label('region', [66, 11], 'ESTADO DA ÍNDIA\nGoverned from Goa', asia)
    .during([1498, 1822])
    .label('line', [-29.4, -25], 'CARREIRA DA ÍNDIA · OUTBOUND', carreira)
    .label('line', [57, -19], 'CARREIRA DA ÍNDIA · HOMEBOUND', carreira)
    .during([1576, 1822])
    .label('line', [-12, -9.4], 'SOUTH ATLANTIC GYRE\nSugar, gold & the slave trade', atlantic)
    .during([1571, 1639])
    .label('line', [119.6, 25], 'MACAU–NAGASAKI SILK & SILVER', interAsia);

  for (const port of PORTUGUESE_PORTS) {
    const [lng] = port.at;
    builder.site(port, lng > 50 ? asia : lng > -2 && lng < 42 ? africa : home, 60);
  }
  return builder.build();
}

function buildMedievalTrade(): HistoricalOverlayGeoJSON {
  const abbasid = '#10B981';
  const fatimid = '#A3E635';
  const andalus = '#34D399';
  const mali = '#F4C430';
  const china = '#F87171';
  const byzantine = '#C084FC';
  const silk = '#FDE68A';
  const spice = '#5CE1E6';
  const sahara = '#FB923C';
  const varangian = '#60A5FA';
  const hajj = '#FFFDF7';
  const sea = { width: 2.4, glow: true };
  const caravan = { width: 2.2, dashed: true, glow: true };

  return new OverlayBuilder('medieval-trade-networks')
    .stage([763, 907])
    .territory('hanEarly', 'Tang China after the An Lushan rebellion', china, 0.22)
    .during([618, 762])
    .territory('hanTang', 'Tang China at its widest, with the Western Regions', china, 0.13)
    .stage([1127, 1279])
    .territory('songSouth', 'Southern Song China, 1127–1279', china, 0.28)
    .during([960, 1126])
    .territory('song', 'Northern Song China, c. 1100', china, 0.28)
    .stage([946, 1258])
    .territory('abbasidIraq', 'Iraq under the later Abbasid caliphs', abbasid, 0.3)
    .during([750, 945])
    .territory('abbasid', 'Abbasid Caliphate and its eastern emirates, c. 850', abbasid, 0.24)
    .stage([909, 968])
    .territory('fatimidIfriqiya', 'Fatimid Caliphate in Ifriqiya, 909–969', fatimid, 0.3)
    .stage([1071, 1171])
    .territory('fatimidEgypt', 'Fatimid Egypt after the Seljuk advance', fatimid, 0.3)
    .during([969, 1070])
    .territory('fatimid', 'Fatimid Caliphate, c. 1000', fatimid, 0.28)
    .stage([1086, 1237])
    .territory('andalusSouth', 'Al-Andalus under the Almoravids and Almohads', andalus, 0.32)
    .stage([1238, 1492])
    .territory('granada', 'Emirate of Granada, 1238–1492', andalus, 0.42)
    .during([711, 1085])
    .territory('alAndalus', 'Al-Andalus: Caliphate of Córdoba, c. 1000', andalus, 0.32)
    .stage([1204, 1453])
    .territory('byzantineLate', 'Late Byzantine Empire, c. 1265', byzantine, 0.34)
    .during([330, 1203])
    .territory('byzantine', 'Byzantine Empire, c. 1025', byzantine, 0.3)
    .stage([1434, 1600])
    .territory('maliLate', 'Mali after the loss of Timbuktu, 1433', mali, 0.3)
    .during([1235, 1433], 20)
    .territory('mali', 'Mali Empire, c. 1337', mali, 0.32)
    .during([618, 1453], 40)
    .line('silk-road-oasis', 'Overland Silk Road: Chang’an to Baghdad and Constantinople', silk, [
      [108.94, 34.27], [103.8, 36.06], [98.5, 39.7], [94.66, 40.14], [89.2, 42.9], [82.9, 41.7],
      [75.99, 39.47], [71.8, 40.4], [66.97, 39.65], [61.8, 37.66], [58.8, 36.2], [51.4, 35.6],
      [48.5, 34.8], [44.4, 33.35], [41.4, 34.6], [38.3, 35.2], [36.7, 36.4], [36.4, 37.05],
      [34.4, 37.5], [32.5, 37.9], [30.6, 39.7], [30.3, 40.72], [29.4, 40.95],
    ], { width: 2.8, dashed: true, glow: true })
    .line('silk-road-tarim-south', 'Silk Road: southern Tarim branch', silk, [
      [94.66, 40.14], [88.2, 39], [82.7, 37.1], [79.9, 37.1], [77.2, 38.4], [75.99, 39.47],
    ], { width: 1.8, dashed: true })
    .during([750, 1600])
    .lane('spice-quanzhou-calicut', 'Monsoon spice route: Quanzhou to Calicut', spice, sea)
    .lane('spice-calicut-basra', 'Monsoon spice route: Calicut to Hormuz and Basra', spice, sea)
    .lane('spice-calicut-red-sea', 'Monsoon spice route: Calicut to Aden and the Red Sea', spice, sea)
    .lane('spice-swahili', 'Swahili coast route: Aden to Kilwa', spice, sea)
    .lane('spice-venice', 'Spice route: Alexandria to Venice', spice, { width: 1.8 })
    .during([800, 1600])
    .line('sahara-west', 'Gold and salt road: Fez, Sijilmasa, Taghaza, Walata, and Niani', sahara, [
      [-5, 34.05], [-4.28, 31.28], [-5, 23.6], [-7.03, 17.3], [-8.4, 11.4],
    ], caravan)
    .during([1100, 1600])
    .line('sahara-timbuktu', 'Gold and salt road: Taghaza to Timbuktu', sahara, [
      [-5, 23.6], [-3.9, 20], [-3, 16.77],
    ], caravan)
    .during([800, 1600])
    .line('sahara-tuat', 'Gold and salt road: Tlemcen, Tuat, Tadmekka, and Gao', sahara, [
      [-1.3, 34.8], [-0.9, 31.4], [-0.2, 27.6], [0.6, 23], [1.1, 19.6], [-0.05, 16.27],
    ], caravan)
    .during([1100, 1600])
    .line('sahara-tripoli', 'Gold and salt road: Timbuktu, Gao, Takedda, Ghadames, and Tripoli', sahara, [
      [-3, 16.77], [-0.05, 16.27], [6.5, 17.4], [8.4, 20.6], [10.2, 24.96], [9.6, 30.1], [12.8, 32.6],
    ], caravan)
    .during([1312, 1337])
    .line('musa-hajj', 'Mansa Musa’s pilgrimage to Mecca, 1324–1325 (approximate)', hajj, [
      [-8.4, 11.4], [-7.03, 17.3], [-5, 23.6], [-0.2, 27.6], [9.6, 30.1], [15, 30.2], [21.3, 29.2],
      [25.5, 29.3], [31.2, 30], [32.75, 30.1], [35.1, 29.7], [36.5, 27.6], [39.6, 24.5], [39.85, 21.4],
    ], { width: 1.6 })
    .during([830, 1204], 40)
    .lane('varangian-baltic', 'Varangian route: Birka to the Neva', varangian, sea)
    .line('varangian-rivers', 'Varangian route: rivers and portages, Ladoga to the Dnieper mouth', varangian, [
      [30.4, 59.85], [32.3, 60], [31.3, 58.5], [31, 57.2], [31.5, 56], [31.7, 54.8], [30.6, 53.4],
      [30.7, 52], [30.5, 50.45], [32.2, 49.2], [35, 48.4], [35.1, 47.7], [33.5, 46.9], [32.65, 46.7],
    ], { width: 2.4, glow: true })
    .lane('varangian-black-sea', 'Varangian route: Black Sea to Constantinople', varangian, sea)
    .stage([711, 928])
    .label('region', [-3.8, 39.4], 'AL-ANDALUS\nFrom 711', andalus)
    .stage([1032, 1237])
    .label('region', [-3.8, 38.4], 'AL-ANDALUS\nTaifas, Almoravids & Almohads', andalus)
    .stage([1238, 1492])
    .label('region', [-3.6, 36.9], 'EMIRATE OF GRANADA', andalus)
    .during([929, 1031])
    .label('region', [-3.8, 39.4], 'AL-ANDALUS\nCaliphate of Córdoba, 929–1031', andalus)
    .during([969, 1171])
    .label('region', [27.4, 30.6], 'FATIMID CALIPHATE\n909–1171', fatimid)
    .during([750, 1258])
    .label('region', [54, 32], 'ABBASID CALIPHATE\nIslamic Golden Age', abbasid)
    .during([1235, 1600])
    .label('region', [-9.4, 14.4], 'MALI EMPIRE\nMansa Musa, r. c. 1312–1337', mali)
    .during([960, 1279])
    .label('region', [112.6, 29.4], 'SONG CHINA\n960–1279', china)
    .during([618, 907])
    .label('region', [99, 38.4], 'TANG CHINA\n618–907', china)
    .stage([330, 1453])
    .label('region', [34, 39.4], 'BYZANTINE EMPIRE', byzantine)
    .staticOnly()
    .label('region', [34, 39.4], 'BYZANTINE EMPIRE\nc. 1025', byzantine)
    .during([711, 1236])
    .label('place', [-4.78, 37.88], 'Córdoba', andalus)
    .during([969, 1600])
    .label('place', [31.24, 30.04], 'Cairo', fatimid)
    .during([630, 1600])
    .label('place', [39.83, 21.42], 'Mecca', hajj)
    .during([762, 1600])
    .label('place', [44.4, 33.3], 'Baghdad', abbasid)
    .during([618, 1453])
    .label('place', [66.97, 39.65], 'Samarkand', silk)
    .label('place', [75.99, 39.47], 'Kashgar', silk)
    .label('place', [94.66, 40.14], 'Dunhuang', silk)
    .during([618, 907])
    .label('place', [108.94, 34.27], 'Chang’an', china)
    .during([750, 1600])
    .label('place', [118.6, 24.9], 'Quanzhou', spice)
    .label('place', [75.78, 11.25], 'Calicut', spice)
    .during([960, 1513])
    .label('place', [39.5, -8.96], 'Kilwa', spice)
    .during([828, 1600])
    .label('place', [12.34, 45.44], 'Venice', spice)
    .during([1100, 1600])
    .label('place', [-3, 16.77], 'Timbuktu', mali)
    .during([850, 1600])
    .label('place', [-0.05, 16.27], 'Gao (Songhai)', mali)
    .during([1235, 1600])
    .label('place', [-8.4, 11.4], 'Niani', mali)
    .during([1000, 1582])
    .label('place', [-5, 23.6], 'Taghaza salt mines', sahara)
    .during([757, 1393])
    .label('place', [-4.28, 31.28], 'Sijilmasa', sahara)
    .during([330, 1453])
    .label('place', [28.98, 41.01], 'Constantinople', byzantine)
    .during([860, 1478])
    .label('place', [31.27, 58.52], 'Novgorod', varangian)
    .during([860, 1240])
    .label('place', [30.52, 50.45], 'Kyiv', varangian)
    .during([618, 1453])
    .label('line', [87, 42.6], 'OVERLAND SILK ROAD', silk)
    .during([750, 1600])
    .label('line', [88, 4.8], 'MARITIME SPICE ROUTE\nSailed on the monsoons', spice)
    .during([800, 1600])
    .label('line', [3.6, 21.4], 'TRANS-SAHARAN GOLD & SALT', sahara)
    .during([1312, 1337])
    .label('line', [19, 31.2], 'MANSA MUSA’S HAJJ · 1324', hajj)
    .during([830, 1204])
    .label('line', [31.6, 54.6], 'VARANGIAN ROUTE\nBaltic to Constantinople', varangian)
    .build();
}

/** Canal cuts. They cross land by design, so they stay out of `SEA_LANES`. */
const SUEZ_CANAL: LngLat[] = [[32.35, 31.28], [32.32, 30.6], [32.35, 30.3], [32.55, 29.92]];
const PANAMA_CANAL: LngLat[] = [[-79.92, 9.37], [-79.85, 9.2], [-79.6, 9.05], [-79.53, 8.9]];

function buildAgeOfRevolutions(): HistoricalOverlayGeoJSON {
  const unitedStates = '#60A5FA';
  const haiti = '#F43F5E';
  const mexico = '#34D399';
  const granColombia = '#FACC15';
  const southern = '#22D3EE';
  const brazil = '#A3E635';
  const napoleon = '#C084FC';
  const rail = '#FDE047';
  const canal = '#FFFDF7';

  return new OverlayBuilder('age-of-revolutions-19c')
    .during([1776, 1914])
    .territory('us1783', 'United States as recognized in 1783', unitedStates, 0.36)
    .during([1803, 1914])
    .territory('usLouisiana', 'Louisiana Purchase, 1803 (southwestern limit fixed in 1819)', unitedStates, 0.24)
    .stage([1819, 1914])
    .territory('usFlorida', 'Florida, ceded by Spain in 1819', unitedStates, 0.24)
    .stage([1845, 1914])
    .territory('usTexas', 'Texas, annexed 1845', unitedStates, 0.2)
    .stage([1846, 1914])
    .territory('usOregon', 'Oregon Country, settled by treaty in 1846', unitedStates, 0.2)
    .stage([1848, 1914])
    .territory('usCession', 'Mexican Cession, 1848, and Gadsden Purchase, 1853', unitedStates, 0.2)
    .staticOnly()
    .territory('usExpansion', 'U.S. expansion, 1819–1853: Florida, Texas, Oregon, and the Mexican Cession', unitedStates, 0.14)
    .during([1791, 1914], 13)
    .territory('haiti', 'Haiti, independent 1804', haiti, 0.5)
    .stage([1810, 1820])
    .territory('mexico', 'Mexican War of Independence, 1810–1821', mexico, 0.12)
    .stage([1821, 1835])
    .territory('usTexas', 'Mexican Texas, until 1836', mexico, 0.26)
    .stage([1821, 1847])
    .territory('usCession', 'Northern Mexico, until 1848', mexico, 0.26)
    .during([1821, 1914])
    .territory('mexico', 'Mexico, independent 1821 (borders after 1853)', mexico, 0.3)
    .territory('centralAmerica', 'Central America, independent 1821', mexico, 0.2)
    .stage([1810, 1818])
    .territory('granColombia', 'Wars of independence in New Granada and Venezuela', granColombia, 0.12)
    .stage([1831, 1914])
    .territory('granColombia', 'New Granada (later Colombia), Venezuela, and Ecuador', granColombia, 0.2)
    .during([1819, 1830])
    .territory('granColombia', 'Gran Colombia, 1819–1831 (modern borders)', granColombia, 0.32)
    .during([1821, 1914])
    .territory('peruRepublic', 'Peru, independent 1821 (modern borders)', southern, 0.24)
    .during([1825, 1914])
    .territory('bolivia', 'Bolivia, independent 1825 (modern borders)', southern, 0.18)
    .stage([1810, 1817])
    .territory('chile', 'Chilean War of Independence', southern, 0.12)
    .during([1818, 1914])
    .territory('chile', 'Chile, independent 1818 (modern borders)', southern, 0.3)
    .stage([1810, 1815])
    .territory('argentina', 'United Provinces after the May Revolution of 1810', southern, 0.12)
    .during([1816, 1914])
    .territory('argentina', 'Río de la Plata, independent 1816 (modern Argentina)', southern, 0.24)
    .during([1811, 1914])
    .territory('paraguayUruguay', 'Paraguay, independent 1811, and Uruguay, 1828', southern, 0.18)
    .during([1822, 1914])
    .territory('brazilEmpire', 'Empire of Brazil, 1822–1889 (modern borders)', brazil, 0.24)
    .during([1804, 1814])
    .territory('napoleonicFrance', 'French Empire at its greatest extent, 1812', napoleon, 0.36)
    .during([1806, 1814])
    .territory('napoleonicAllies', 'French satellites and allies, 1812 (Spain contested)', napoleon, 0.18)
    .during([1869, 1914])
    .line('us-transcontinental-railroad', 'First U.S. transcontinental railroad, 1869', rail, [
      [-95.95, 41.26], [-98.3, 40.9], [-100.8, 41.1], [-103, 41.15], [-104.8, 41.14], [-105.6, 41.3],
      [-107.2, 41.8], [-109.2, 41.6], [-111, 41.27], [-112, 41.25], [-112.55, 41.62], [-114, 41.3],
      [-115.8, 40.85], [-117.7, 40.97], [-119.8, 39.5], [-120.3, 39.3], [-121.5, 38.6],
    ], { width: 2.8, glow: true })
    .during([1891, 1914], 13)
    .line('trans-siberian-1904', 'Trans-Siberian Railway by way of Manchuria, 1904', rail, [
      [37.62, 55.76], [45, 53.2], [50.15, 53.2], [56, 54.75], [61.4, 55.16], [65.3, 55.45],
      [73.37, 54.99], [82.92, 55.03], [92.87, 56.01], [98, 55.9], [104.28, 52.29], [104.6, 51.6],
      [107.6, 51.83], [113.5, 52.03], [117.4, 49.6], [123.9, 47.3], [126.6, 45.75], [131.1, 44.4],
      [131.95, 43.35],
    ], { width: 2.8, glow: true })
    .during([1869, TODAY])
    .line('suez-canal', 'Suez Canal, 1869', canal, SUEZ_CANAL, { width: 4, glow: true })
    .during([1914, TODAY])
    .line('panama-canal', 'Panama Canal, 1914', canal, PANAMA_CANAL, { width: 4, glow: true })
    .during([1776, 1914])
    .label('region', [-82.6, 37.4], 'UNITED STATES\nIndependence 1776', unitedStates)
    .during([1803, 1914])
    .label('region', [-99, 44.8], 'LOUISIANA PURCHASE\n1803', unitedStates)
    .during([1845, 1914])
    .label('region', [-114.4, 37.6], 'WESTWARD EXPANSION\n1819–1853', unitedStates)
    .stage([1791, 1803])
    .label('region', [-73, 18.4], 'SAINT-DOMINGUE\nRevolution from 1791', haiti)
    .during([1804, 1914])
    .label('region', [-73, 18.4], 'HAITI\nIndependent 1804', haiti)
    .stage([1810, 1820])
    .label('region', [-102.6, 24.8], 'NEW SPAIN\nWar of independence, 1810–1821', mexico)
    .during([1821, 1914])
    .label('region', [-102.6, 24.8], 'MEXICO\nIndependent 1821', mexico)
    .label('place', [-86.4, 14.4], 'Central America · 1821', mexico)
    .stage([1831, 1914])
    .label('region', [-70.6, 5], 'COLOMBIA, VENEZUELA\n& ECUADOR', granColombia)
    .during([1819, 1830])
    .label('region', [-70.6, 5], 'GRAN COLOMBIA\n1819–1831', granColombia)
    .during([1821, 1914])
    .label('region', [-75.4, -9.4], 'PERU\nIndependent 1821', southern)
    .during([1825, 1914])
    .label('place', [-64.6, -17], 'Bolivia · 1825', southern)
    .during([1818, 1914])
    .label('region', [-70.8, -29], 'CHILE\nIndependent 1818', southern)
    .during([1816, 1914])
    .label('region', [-64.6, -35], 'RÍO DE LA PLATA\nIndependent 1816', southern)
    .during([1811, 1914])
    .label('place', [-58.2, -23.2], 'Paraguay · 1811', southern)
    .during([1828, 1914])
    .label('place', [-56, -32.8], 'Uruguay · 1828', southern)
    .stage([1890, 1914])
    .label('region', [-51.6, -10.6], 'BRAZIL\nRepublic from 1889', brazil)
    .during([1822, 1889])
    .label('region', [-51.6, -10.6], 'EMPIRE OF BRAZIL\n1822–1889', brazil)
    .during([1804, 1814])
    .label('region', [2.4, 47], 'NAPOLEONIC EMPIRE\nGreatest extent, 1812', napoleon)
    .during([1807, 1814])
    .label('place', [20.6, 52.1], 'Duchy of Warsaw', napoleon)
    .during([1869, 1914])
    .label('place', [-112.55, 41.62], 'Promontory Summit', rail)
    .label('line', [-105, 42.4], 'TRANSCONTINENTAL RAILROAD\n1869', rail)
    .during([1891, 1914])
    .label('line', [86, 56.4], 'TRANS-SIBERIAN RAILWAY\nBegun 1891', rail)
    .during([1869, TODAY])
    .site({ name: 'SUEZ CANAL', at: [32.4, 30.6], note: 'Opened 1869' }, canal, 90, 'line')
    .during([1914, TODAY])
    .site({ name: 'PANAMA CANAL', at: [-79.7, 9.15], note: 'Opened 1914' }, canal, 90, 'line')
    .build();
}

/** Seven chokepoints. The Danish and Turkish Straits count as one pair. */
const CHOKEPOINTS: OverlaySite[] = [
  { name: 'STRAIT OF HORMUZ', at: [56.5, 26.5], note: 'Persian Gulf oil & gas' },
  { name: 'BAB-EL-MANDEB', at: [43.4, 12.6], note: 'Gate to the Red Sea' },
  { name: 'SUEZ CANAL', at: [32.4, 30.6], note: 'Nationalized 1956' },
  { name: 'STRAIT OF MALACCA', at: [101.2, 2.8], note: 'Indian Ocean to Pacific' },
  { name: 'PANAMA CANAL', at: [-79.7, 9.15], note: 'Under Panama since 1999' },
  { name: 'DANISH STRAITS', at: [11.2, 55.6], note: 'Gate to the Baltic' },
  { name: 'TURKISH STRAITS', at: [28.2, 40.7], note: 'Gate to the Black Sea' },
  { name: 'TAIWAN STRAIT', at: [119.6, 24.4], note: 'East Asian shipping' },
];

function buildDecolonization(): HistoricalOverlayGeoJSON {
  const asia = '#FBBF24';
  const early = '#A3E635';
  const year1960 = '#10B981';
  const sixties = '#2DD4BF';
  const lusophone = '#F87171';
  const southern = '#C084FC';
  const choke = '#FFFDF7';
  const lane = '#5CE1E6';
  const shipping = { width: 2, opacity: 0.8, glow: true };

  const builder = new OverlayBuilder('decolonization-chokepoints')
    .during([1947, TODAY])
    .territory('indiaPakistan', 'India and Pakistan, 1947 (East Pakistan became Bangladesh in 1971)', asia, 0.32)
    .during([1948, TODAY])
    .territory('burmaCeylon', 'Burma and Ceylon, 1948', asia, 0.26)
    .during([1946, TODAY])
    .territory('philippines', 'Philippines, 1946', asia, 0.26)
    .during([1945, TODAY])
    .territory('indonesia', 'Indonesia, proclaimed 1945 and recognized 1949', asia, 0.32)
    .during([1945, TODAY])
    .territory('indochina', 'Vietnam, Laos, and Cambodia, 1945–1954', asia, 0.32)
    .during([1951, TODAY], 7)
    .territory('africa1950s', 'African independence, 1951–1958', early, 0.28)
    .during([1960, TODAY])
    .territory('africa1960', 'Year of Africa: 17 nations, 1960', year1960, 0.32)
    .during([1961, TODAY])
    .territory('africa1960s', 'African independence, 1961–1968', sixties, 0.24)
    .during([1974, TODAY])
    .territory('africaLusophone', 'Former Portuguese colonies, 1974–1975', lusophone, 0.34)
    .during([1980, TODAY])
    .territory('africaSouthern', 'Zimbabwe, 1980, and Namibia, 1990', southern, 0.26)
    .during([1994, TODAY])
    .territory('southAfrica', 'South Africa: end of apartheid, 1994', southern, 0.38)
    .always()
    .lane('lane-gulf-east-asia', 'Shipping lane: Persian Gulf to East Asia', lane, shipping)
    .lane('lane-gulf-suez', 'Shipping lane: Persian Gulf to Suez', lane, shipping)
    .lane('lane-suez-rotterdam', 'Shipping lane: Port Said to Rotterdam', lane, shipping)
    .lane('lane-danish-straits', 'Shipping lane: Baltic to the North Sea', lane, shipping)
    .lane('lane-turkish-straits-north', 'Shipping lane: Black Sea to the Bosporus', lane, shipping)
    .lane('lane-turkish-straits-south', 'Shipping lane: Sea of Marmara', lane, shipping)
    .lane('lane-turkish-straits-aegean', 'Shipping lane: Dardanelles to the Mediterranean', lane, shipping)
    .lane('lane-panama-atlantic', 'Shipping lane: New York to Colón', lane, shipping)
    .lane('lane-panama-pacific', 'Shipping lane: Balboa to Los Angeles', lane, shipping)
    .line('suez-canal', 'Suez Canal', choke, SUEZ_CANAL, { width: 4, glow: true })
    .line('panama-canal', 'Panama Canal', choke, PANAMA_CANAL, { width: 4, glow: true })
    .during([1947, TODAY])
    .label('region', [79, 22.6], 'INDIA\n1947', asia)
    .label('region', [68.6, 29.4], 'PAKISTAN\n1947', asia)
    .during([1971, TODAY])
    .label('place', [90.2, 24], 'East Pakistan (Bangladesh, 1971)', asia)
    .during([1948, TODAY])
    .label('place', [96, 21.4], 'Burma · 1948', asia)
    .label('place', [80.7, 7.6], 'Ceylon · 1948', asia)
    .during([1946, TODAY])
    .label('place', [122.6, 12], 'Philippines · 1946', asia)
    .during([1945, TODAY])
    .label('region', [113.6, -1.2], 'INDONESIA\n1945–1949', asia)
    .label('region', [106.4, 15.4], 'VIETNAM\n1945–1954', asia)
    .during([1957, TODAY])
    .label('region', [-1.2, 7.8], 'GHANA\n1957', early)
    .during([1951, TODAY])
    .label('place', [17.6, 27], 'Libya · 1951', early)
    .during([1956, TODAY])
    .label('place', [30, 15.4], 'Sudan · 1956', early)
    .during([1960, TODAY])
    .label('region', [9, 17.6], 'YEAR OF AFRICA\n17 nations, 1960', year1960)
    .label('place', [8, 9.4], 'Nigeria · 1960', year1960)
    .label('place', [23.4, -3], 'DR Congo · 1960', year1960)
    .during([1962, TODAY])
    .label('place', [2.6, 28.4], 'Algeria · 1962', sixties)
    .during([1963, TODAY])
    .label('place', [37.8, 0.6], 'Kenya · 1963', sixties)
    .during([1975, TODAY])
    .label('region', [17.8, -12.4], 'ANGOLA\n1975', lusophone)
    .label('region', [38.4, -14.2], 'MOZAMBIQUE\n1975', lusophone)
    .during([1980, TODAY])
    .label('place', [29.8, -19], 'Zimbabwe · 1980', southern)
    .during([1990, TODAY])
    .label('place', [17, -21.8], 'Namibia · 1990', southern)
    .during([1994, TODAY])
    .label('region', [23.6, -30.6], 'SOUTH AFRICA\nFirst democratic vote, 1994', southern);

  builder.always();
  for (const point of CHOKEPOINTS) builder.site(point, choke, 130, 'line');
  return builder.build();
}

const OVERLAY_BUILDERS: Record<HistoricalOverlayId, () => HistoricalOverlayGeoJSON> = {
  'hominin-ranges': buildHomininRanges,
  'cradles-of-writing-agriculture': buildCradles,
  'ancient-empires': buildAncientEmpires,
  'medieval-trade-networks': buildMedievalTrade,
  'pre-columbian-americas': buildPreColumbianAmericas,
  'portuguese-global-empire': buildPortugueseEmpire,
  'iberian-americas-viceroyalties': buildIberianAmericas,
  'age-of-revolutions-19c': buildAgeOfRevolutions,
  'ww2-theaters': buildWorldWarTwo,
  'ussr-cold-war': buildColdWar,
  'decolonization-chokepoints': buildDecolonization,
  'space-internet-ai-infra': buildModernInfrastructure,
  'cartographic-graticule': buildGraticule,
};

/** The features of an overlay, split by how a reader looks at it. */
interface BuiltOverlay {
  /** Every feature, including the stages of year-synced borders. */
  all: HistoricalOverlayGeoJSON;
  /** The full overlay, without a year. */
  full: HistoricalOverlayGeoJSON;
}

const overlayCache = new Map<HistoricalOverlayId, BuiltOverlay>();

/** Maps every feature of an overlay. Features that map to `null` drop out. */
function mapFeatures(
  { polygons, lines, labels }: HistoricalOverlayGeoJSON,
  map: <G extends Polygon | LineString | Point>(feature: Feature<G>) => Feature<G> | null
): HistoricalOverlayGeoJSON {
  const apply = <G extends Polygon | LineString | Point>({ features }: FeatureCollection<G>) => ({
    type: 'FeatureCollection' as const,
    features: features.map((f) => map(f)).filter((f): f is Feature<G> => f !== null),
  });
  return { polygons: apply(polygons), lines: apply(lines), labels: apply(labels) };
}

function getOverlay(id: HistoricalOverlayId): BuiltOverlay {
  let built = overlayCache.get(id);
  if (!built) {
    const all = OVERLAY_BUILDERS[id]();
    built = { all, full: mapFeatures(all, (f) => (timingOf(f).view === 'dynamic' ? null : f)) };
    overlayCache.set(id, built);
  }
  return built;
}

/* ----------------------------------------------------------------------------
 * Year-synced borders
 * -------------------------------------------------------------------------- */

/**
 * The years each overlay can follow. Outside them, the full overlay appears, so an overlay
 * that a reader turns on by hand is never blank. The graticule suits every year.
 *
 * The cradles era stops at the Spanish conquest, so the decipherment chapter, set in 1822,
 * keeps every script on the map.
 */
const OVERLAY_ERAS: Partial<Record<HistoricalOverlayId, YearWindow>> = {
  'hominin-ranges': [-400000, -9000],
  'cradles-of-writing-agriculture': [-9600, 1550],
  'ancient-empires': [-250, 1453],
  'medieval-trade-networks': [618, 1600],
  'pre-columbian-americas': [250, 1697],
  'portuguese-global-empire': [1415, 1822],
  'iberian-americas-viceroyalties': [1494, 1824],
  'age-of-revolutions-19c': [1776, 1914],
  'ww2-theaters': [1939, 1945],
  'ussr-cold-war': [1922, TODAY],
  'decolonization-chokepoints': [1945, TODAY],
  'space-internet-ai-infra': [1957, TODAY],
};

/** A feature is hidden at 0, faint at 1, and at full strength at 4. */
const FULL_STRENGTH = 4;

const timingOf = (feature: Feature): FeatureTiming => feature.properties ?? {};

function strengthInYear(
  { validYears, fadeYears = 0, view }: FeatureTiming,
  year: number,
  [eraStart, eraEnd]: YearWindow
): number {
  if (view === 'static') return 0;
  if (!validYears) return FULL_STRENGTH;
  const [start, end] = validYears;
  if (year < start || year > end) return 0;
  // A border that opens or closes the whole era has nothing to fade from.
  const sinceStart = start > eraStart ? year - start : Infinity;
  const untilEnd = end < eraEnd ? end - year : Infinity;
  const fromEdge = Math.min(sinceStart, untilEnd);
  return fromEdge >= fadeYears
    ? FULL_STRENGTH
    : 1 + Math.floor((fromEdge / fadeYears) * FULL_STRENGTH);
}

/** The era of an overlay if it can follow the timeline in this year. */
function activeEra(id: HistoricalOverlayId, year: number): YearWindow | null {
  const era = OVERLAY_ERAS[id];
  return era && year >= era[0] && year <= era[1] ? era : null;
}

function getOverlayInYear(id: HistoricalOverlayId, year: number): HistoricalOverlayGeoJSON {
  const { all, full } = getOverlay(id);
  const era = activeEra(id, year);
  if (!era) return full;
  const inYear = mapFeatures(all, (feature) => {
    const strength = strengthInYear(timingOf(feature), year, era);
    if (strength === 0) return null;
    // The globe draws outlines at a fixed opacity, so a fill never fades out completely.
    return withOpacity(feature, 0.4 + (0.6 * strength) / FULL_STRENGTH);
  });
  return inYear.polygons.features.length + inYear.lines.features.length > 0 ? inYear : full;
}

/**
 * Identifies how the active overlays look in a year. While the key stays the same,
 * `buildCombinedHistoricalOverlaysGeoJSON` returns the same borders, so a caller can skip
 * the rebuild as the timeline scrubs.
 */
export function getDynamicBordersKey(activeIds: HistoricalOverlayId[], year: number): string {
  return activeIds
    .map((id) => {
      const era = activeEra(id, year);
      if (!era) return 'full';
      const { polygons, lines, labels } = getOverlay(id).all;
      return [polygons, lines, labels]
        .flatMap(({ features }) => features.map((f) => strengthInYear(timingOf(f), year, era)))
        .join('');
    })
    .join('|');
}

const MIN_OPACITY_SCALE = 0.25;
const MAX_OPACITY_SCALE = 1.4;

/** Copies a feature with scaled opacity, because the originals stay in `overlayCache`. */
function withOpacity<G extends Polygon | LineString | Point>(
  feature: Feature<G>,
  scale: number
): Feature<G> {
  const opacity = feature.properties?.opacity;
  if (scale === 1 || typeof opacity !== 'number') return feature;
  return {
    ...feature,
    properties: { ...feature.properties, opacity: Math.min(1, opacity * scale) },
  };
}

/**
 * Merges the active overlays into one set of map sources.
 *
 * `opacityScale` multiplies the opacity of polygons and lines, within 0.25–1.4.
 *
 * With `dynamicBorders` and a `selectedYear`, each overlay shows only the borders, routes,
 * and labels of that year. An overlay whose era doesn't include the year appears in full.
 */
export function buildCombinedHistoricalOverlaysGeoJSON(
  activeIds: HistoricalOverlayId[],
  opacityScale = 1,
  selectedYear?: number,
  dynamicBorders = false
): HistoricalOverlayGeoJSON {
  const parts = [...new Set(activeIds)].map((id) =>
    dynamicBorders && selectedYear !== undefined
      ? getOverlayInYear(id, selectedYear)
      : getOverlay(id).full
  );
  const scale = Math.max(MIN_OPACITY_SCALE, Math.min(MAX_OPACITY_SCALE, opacityScale));
  return {
    polygons: {
      type: 'FeatureCollection',
      features: parts.flatMap((p) => p.polygons.features).map((f) => withOpacity(f, scale)),
    },
    lines: {
      type: 'FeatureCollection',
      features: parts.flatMap((p) => p.lines.features).map((f) => withOpacity(f, scale)),
    },
    labels: { type: 'FeatureCollection', features: parts.flatMap((p) => p.labels.features) },
  };
}


/* ============================================================================
 * 4. ARCHIVAL HISTORICAL MAPS (WIKIMEDIA COMMONS)
 * ========================================================================== */

export interface ArchivalHistoricalMap {
  id: string;
  title: string;
  year: number;
  yearLabel: string;
  creator: string;
  summary: string;
  notes: string[];
  wikiSlug: string;
  /** 500 px wide, for thumbnails. */
  thumbUrl: string;
  /** 1,280 px wide, shown when the lightbox opens. */
  imageUrl: string;
  /** Largest practical rendering, loaded when the reader zooms in. */
  highResUrl: string;
  camera: MapOverlayCamera;
}

/**
 * Wikimedia serves only fixed thumbnail widths; 500, 1280, 1920, and 3840 are valid. It
 * also throttles large original files, so a scan under 3,840 px wide needs 1920 here.
 */
function commonsImage(path: string, highResWidth: 1920 | 3840 = 3840) {
  const file = path.slice(path.lastIndexOf('/') + 1);
  const at = (width: number) =>
    `https://thumb.wikimedia.org/wikipedia/commons/thumb/${path}/${width}px-${file}`;
  return { thumbUrl: at(500), imageUrl: at(1280), highResUrl: at(highResWidth) };
}

export const ARCHIVAL_HISTORICAL_MAPS: ArchivalHistoricalMap[] = [
  {
    id: 'turin-papyrus-map-1150bce',
    title: 'Turin Papyrus Map',
    year: -1150,
    yearLabel: 'c. 1150 BCE',
    creator: 'Probably Amennakhte, scribe of Deir el-Medina',
    summary: 'The oldest surviving topographical map from ancient Egypt and the oldest known geological map.',
    notes: [
      'The map covers the Wadi Hammamat in Egypt’s Eastern Desert. Pink and black areas mark hills of different rock.',
      'It is linked to an expedition under Ramesses IV that quarried bekhen-stone for royal statues.',
      'This detail shows the best-preserved fragments. The papyrus is in the Museo Egizio, Turin.',
    ],
    wikiSlug: 'Turin_Papyrus_Map',
    // The scan is 3,086 px wide.
    ...commonsImage(
      '6/60/Turin_Papyrus_%28geological_map%29_-_Museo_Egizio_Turin_C_1879_1969_1899_p01_%28detail%29.jpg',
      1920
    ),
    camera: { lng: 33.6, lat: 25.95, zoom: 7.4, pitch: 45, bearing: 0 },
  },
  {
    id: 'babylonian-map-of-the-world-600bce',
    title: 'Babylonian Map of the World (Imago Mundi)',
    year: -600,
    yearLabel: 'c. 6th century BCE',
    creator: 'Unknown Babylonian scribe',
    summary: 'A clay tablet with the oldest known depiction of the whole world, centered on the Euphrates and Babylon.',
    notes: [
      'The Euphrates runs from top to bottom through Babylon, and a circular “bitter river” surrounds the land.',
      'Triangles beyond the ocean stand for distant regions, which the cuneiform text describes.',
      'The British Museum dates the tablet to the 6th century BCE. It was made no earlier than the 9th.',
    ],
    wikiSlug: 'Babylonian_Map_of_the_World',
    // The scan is 2,857 px wide.
    ...commonsImage('9/9e/Babylonian_Map_of_the_World%2C_700-500_BC.jpg', 1920),
    camera: { lng: 44.42, lat: 32.54, zoom: 4.6, pitch: 30, bearing: 0 },
  },
  {
    id: 'tabula-rogeriana-1154',
    title: 'Tabula Rogeriana',
    year: 1154,
    yearLabel: '1154',
    creator: 'Muhammad al-Idrisi, for Roger II of Sicily',
    summary: 'Al-Idrisi’s world map for the Norman court at Palermo, a high point of medieval geography.',
    notes: [
      'South is at the top, a common convention in medieval Islamic mapmaking. The Mediterranean runs along the right half of the sheet.',
      'Al-Idrisi compiled 70 regional maps from earlier Arabic and Greek geography and from travelers’ reports.',
      'This plate is Konrad Miller’s 1929 reconstruction, which joins the regional maps into one sheet.',
    ],
    wikiSlug: 'Tabula_Rogeriana',
    ...commonsImage('2/21/Tabula_Rogeriana_1929_copy_by_Konrad_Miller.jpg'),
    camera: { lng: 30, lat: 32, zoom: 2.4, pitch: 20, bearing: 0 },
  },
  {
    id: 'catalan-atlas-1375',
    title: 'Catalan Atlas',
    year: 1375,
    yearLabel: '1375',
    creator: 'Attributed to Abraham Cresques, Majorca',
    summary: 'A Majorcan atlas that combines a sailor’s portolan chart with caravan routes to Mali and China.',
    notes: [
      'The western panels follow portolan practice, with rhumb lines and closely named coastlines.',
      'Mansa Musa of Mali appears in West Africa holding a gold disc.',
      'The eastern panels draw on Marco Polo’s account of Asia.',
    ],
    wikiSlug: 'Catalan_Atlas',
    ...commonsImage('3/35/1375_Atlas_Catalan_Abraham_Cresques.jpg'),
    camera: { lng: 18, lat: 34, zoom: 2.6, pitch: 24, bearing: 0 },
  },
  {
    id: 'fra-mauro-1450',
    title: 'Fra Mauro World Map',
    year: 1450,
    yearLabel: 'c. 1450',
    creator: 'Fra Mauro, monastery of San Michele, Venice',
    summary: 'The peak of late-medieval Venetian cartography, covering Africa, Asia, and Europe.',
    notes: [
      'South is at the top, so Africa fills the upper right and Europe the lower right.',
      'The map shows open water around southern Africa, decades before Bartolomeu Dias rounded the Cape in 1488.',
      'Thousands of inscriptions record what Fra Mauro learned from travelers and earlier texts.',
    ],
    wikiSlug: 'Fra_Mauro_map',
    ...commonsImage('9/97/Fra_Mauro_Map_FactumArte.jpg'),
    camera: { lng: 50, lat: 24, zoom: 2, pitch: 16, bearing: 0 },
  },
  {
    id: 'ptolemy-geographia-1482',
    title: 'Ptolemy’s World Map (Geographia)',
    year: 1482,
    yearLabel: '1482, after a text of c. 150',
    creator: 'Claudius Ptolemy; edited by Nicolaus Germanus, cut by Johannes Schnitzer, Ulm',
    summary: 'The Roman world of about 150 CE, redrawn from Ptolemy’s coordinates for a Renaissance atlas.',
    notes: [
      'Ptolemy’s Geography lists places by latitude and longitude, so later editors could rebuild its maps from the text.',
      'Byzantine scholars revived the book around 1300, and a Latin translation of about 1406 carried it across Europe.',
      'The Indian Ocean appears as an enclosed sea, an idea that the voyage of Bartolomeu Dias in 1488 undercut.',
    ],
    wikiSlug: 'Geography_(Ptolemy)',
    ...commonsImage('f/f0/Claudius_Ptolemy-_The_World.jpg'),
    camera: { lng: 52, lat: 26, zoom: 2.1, pitch: 14, bearing: 0 },
  },
  {
    id: 'juan-de-la-cosa-1500',
    title: 'Map of Juan de la Cosa',
    year: 1500,
    yearLabel: '1500',
    creator: 'Juan de la Cosa, El Puerto de Santa María',
    summary: 'The oldest surviving European map known to show the Americas.',
    notes: [
      'La Cosa owned and sailed on the Santa María on the 1492 voyage of Columbus.',
      'The Americas appear in green at the left edge, with Cuba drawn as an island.',
      'The original is held by the Naval Museum of Madrid.',
    ],
    wikiSlug: 'Map_of_Juan_de_la_Cosa',
    ...commonsImage('4/4a/1500_map_by_Juan_de_la_Cosa_rotated.jpg', 1920), // 2,127 px scan
    camera: { lng: -62, lat: 18, zoom: 2.6, pitch: 20, bearing: 0 },
  },
  {
    id: 'cantino-1502',
    title: 'Cantino Planisphere',
    year: 1502,
    yearLabel: '1502',
    creator: 'Unknown Portuguese cartographer, Lisbon',
    summary: 'A secret Portuguese world chart that shows the Tordesillas line and Cabral’s newly reached Brazil.',
    notes: [
      'Alberto Cantino, an agent of the Duke of Ferrara, had the chart smuggled out of Lisbon.',
      'The vertical line in the west marks the 1494 division between Spain and Portugal.',
      'Brazil appears with parrots and trees, two years after Pedro Álvares Cabral’s landfall.',
    ],
    wikiSlug: 'Cantino_planisphere',
    ...commonsImage('9/9c/Cantino_planisphere_%281502%29.jpg'),
    camera: { lng: -34, lat: -4, zoom: 2.2, pitch: 18, bearing: 0 },
  },
  {
    id: 'waldseemuller-1507',
    title: 'Waldseemüller Map',
    year: 1507,
    yearLabel: '1507',
    creator: 'Martin Waldseemüller and Matthias Ringmann, Saint-Dié',
    summary: 'The first known map to use the name “America.”',
    notes: [
      'The name honors Amerigo Vespucci and sits on the southern continent.',
      'Twelve woodcut sheets form one wall map. A single copy survives, at the Library of Congress.',
      'The map draws the Americas as separate from Asia, with an ocean to their west.',
    ],
    wikiSlug: 'Waldseemüller_map',
    ...commonsImage('c/c0/Waldseemuller_map_2.jpg'),
    camera: { lng: -60, lat: -8, zoom: 2.2, pitch: 18, bearing: 0 },
  },
  {
    id: 'piri-reis-1513',
    title: 'Piri Reis Map',
    year: 1513,
    yearLabel: '1513',
    creator: 'Piri Reis, Ottoman admiral, Gallipoli',
    summary: 'An Ottoman chart of the Atlantic that drew on a map attributed to Columbus.',
    notes: [
      'Only the western part survives. It shows Iberia, West Africa, Brazil, and the Caribbean.',
      'Piri Reis’s notes on the map list about 20 sources, including Portuguese charts and a map by Columbus.',
      'The chart was rediscovered in Topkapı Palace in 1929.',
    ],
    wikiSlug: 'Piri_Reis_map',
    ...commonsImage('7/70/Piri_reis_world_map_01.jpg'),
    camera: { lng: -32, lat: 6, zoom: 2.4, pitch: 18, bearing: 0 },
  },
  {
    id: 'miller-atlas-1519',
    title: 'Terra Brasilis (Miller Atlas)',
    year: 1519,
    yearLabel: '1519',
    creator: 'Lopo Homem, Pedro Reinel, and Jorge Reinel; miniatures by António de Holanda',
    summary: 'An illuminated Portuguese map of Brazil that depicts the brazilwood (pau-brasil) trade.',
    notes: [
      'Indigenous people cut and carry brazilwood, the red dyewood that gave Brazil its name.',
      'Portuguese ships and compass roses fill the Atlantic.',
      'The atlas is held by the Bibliothèque nationale de France.',
    ],
    wikiSlug: 'Miller_Atlas',
    ...commonsImage('4/46/Brazil_16thc_map.jpg'),
    camera: { lng: -44, lat: -13, zoom: 3.3, pitch: 32, bearing: 0 },
  },
  {
    id: 'tenochtitlan-1524',
    title: 'Nuremberg Map of Tenochtitlan',
    year: 1524,
    yearLabel: '1524',
    creator: 'Published in Nuremberg with Hernán Cortés’s second letter',
    summary: 'The first published European plan of the Aztec island capital.',
    notes: [
      'Causeways link the island to the shores of Lake Texcoco, with the sacred precinct at the center.',
      'The smaller chart at left shows the Gulf of Mexico coast.',
      'The city had already fallen, in August 1521, when this woodcut appeared.',
    ],
    wikiSlug: 'Tenochtitlan',
    ...commonsImage('8/8f/First_European_map_of_Tenochtitlan.jpg'),
    camera: { lng: -99.13, lat: 19.43, zoom: 8.4, pitch: 52, bearing: 0 },
  },
  {
    id: 'gutierrez-1562',
    title: 'Map of America',
    year: 1562,
    yearLabel: '1562',
    creator: 'Diego Gutiérrez; engraved by Hieronymus Cock, Antwerp',
    summary: 'A large engraved map of the Americas that asserts Spanish claims.',
    notes: [
      'It was the largest printed map of the Americas of its time.',
      'It is among the earliest maps to use the name “California.”',
      'Royal arms, sea battles, and a detailed Amazon mix fact with legend.',
    ],
    wikiSlug: 'Diego_Gutiérrez_(cartographer)',
    ...commonsImage('c/cf/1562_Americ%C3%A6_Guti%C3%A9rrez.JPG'),
    camera: { lng: -72, lat: 0, zoom: 2.3, pitch: 18, bearing: 0 },
  },
  {
    id: 'mercator-1569',
    title: 'Mercator World Map',
    year: 1569,
    yearLabel: '1569',
    creator: 'Gerardus Mercator, Duisburg',
    summary: 'The map that introduced the Mercator projection for navigators.',
    notes: [
      'On this projection, a course of constant compass bearing plots as a straight line.',
      'The original is printed on 18 sheets. This image joins them into one.',
      'To compare those courses on a globe, turn on the graticule overlay and follow its rhumb lines.',
    ],
    wikiSlug: 'Mercator_1569_world_map',
    ...commonsImage('4/41/Mercator_1569_composite.jpg'),
    camera: { lng: -20, lat: 24, zoom: 1.7, pitch: 0, bearing: 0 },
  },
  {
    id: 'ortelius-1570',
    title: 'Theatrum Orbis Terrarum',
    year: 1570,
    yearLabel: '1570',
    creator: 'Abraham Ortelius, Antwerp',
    summary: 'The world map from the book regarded as the first modern atlas.',
    notes: [
      'Ortelius bound maps of uniform size with text and credited the cartographers he drew on.',
      'A vast, undiscovered southern continent fills the bottom of the map.',
      'This plate comes from a 1572 printing of the atlas.',
    ],
    wikiSlug: 'Theatrum_Orbis_Terrarum',
    ...commonsImage('8/85/Theatrum_Orbis_Terrarum%2C_by_Abraham_Ortelius%2C_World%2C_1572.jpg'),
    camera: { lng: 4.4, lat: 30, zoom: 1.7, pitch: 0, bearing: 0 },
  },
  {
    id: 'kunyu-wanguo-quantu-1602',
    title: 'Kunyu Wanguo Quantu',
    year: 1602,
    yearLabel: '1602',
    creator: 'Matteo Ricci, Li Zhizao, and collaborators, Beijing',
    summary: 'The earliest known Chinese world map in the style of European maps.',
    notes: [
      'Ricci placed the Pacific near the center so that China sits close to the middle of the world.',
      'Many of its Chinese place names for continents and oceans remain in use.',
      'This image shows a hand-colored Japanese copy of the 1602 map.',
    ],
    wikiSlug: 'Kunyu_Wanguo_Quantu',
    ...commonsImage(
      '7/71/Kunyu_Wanguo_Quantu_%28%E5%9D%A4%E8%BC%BF%E8%90%AC%E5%9C%8B%E5%85%A8%E5%9C%96%29.jpg'
    ),
    camera: { lng: 128, lat: 28, zoom: 2, pitch: 14, bearing: 0 },
  },
  {
    id: 'albernaz-brasil-1640',
    title: 'Bay of All Saints (Atlas of Brazil)',
    year: 1640,
    yearLabel: '1640',
    creator: 'João Teixeira Albernaz I, Lisbon',
    summary: 'A plate from a Portuguese atlas of the whole Brazilian coast, showing the bay around Salvador, the colonial capital.',
    notes: [
      'The labels marked “Engenho” name sugar mills, which ran on enslaved labor.',
      'Albernaz drew the coast of Brazil, captaincy by captaincy, in several atlases for the Portuguese Crown.',
      'The atlas is held by the Torre do Tombo, the national archive in Lisbon.',
    ],
    wikiSlug: 'João_Teixeira_Albernaz_I',
    // 2,574 px scan
    ...commonsImage(
      '0/03/Atlas_de_Jo%C3%A3o_Teixeira_Albernaz%2C_1640_-_Bahia_de_Todos_os_Santos.jpg',
      1920
    ),
    camera: { lng: -38.6, lat: -12.8, zoom: 7.6, pitch: 40, bearing: 0 },
  },
  {
    id: 'john-snow-cholera-1854',
    title: 'John Snow’s Cholera Map',
    year: 1854,
    yearLabel: '1854',
    creator: 'John Snow; lithograph by C. F. Cheffins, London',
    summary: 'The Broad Street outbreak plotted house by house, a founding work of epidemiology and data mapping.',
    notes: [
      'Each black bar marks a cholera death at that address. The bars cluster around the Broad Street pump.',
      'Snow argued that cholera spread through water, not through bad air. The pump handle was removed on 8 September 1854.',
      'He published the map in the second edition of his book on cholera, in 1855.',
    ],
    wikiSlug: '1854_Broad_Street_cholera_outbreak',
    ...commonsImage('2/27/Snow-cholera-map-1.jpg'),
    camera: { lng: -0.1367, lat: 51.5133, zoom: 13, pitch: 45, bearing: 0 },
  },
  {
    id: 'd-day-situation-1944',
    title: 'D-Day Situation Map',
    year: 1944,
    yearLabel: '6 June 1944',
    creator: 'Allied headquarters situation map (HQ FUSAG)',
    summary: 'The Normandy beachhead at 24:00 on the first day of Operation Overlord.',
    notes: [
      'Unit symbols mark Allied and German positions as reported at midnight after the landings.',
      'The sheet is labeled “HQ FUSAG,” for First United States Army Group.',
      'To see the later advance, turn on the World War II overlay and follow the line to the Elbe.',
    ],
    wikiSlug: 'Operation_Overlord',
    ...commonsImage('2/21/D-Day5.jpg'),
    camera: { lng: -0.7, lat: 49.3, zoom: 7, pitch: 45, bearing: 0 },
  },
  {
    id: 'arpanet-1977',
    title: 'ARPANET Logical Map',
    year: 1977,
    yearLabel: 'March 1977',
    creator: 'ARPANET project, U.S. Department of Defense',
    summary: 'The host computers and links of the network that led to the internet.',
    notes: [
      'The network began in 1969 with four nodes: UCLA, SRI, UC Santa Barbara, and the University of Utah.',
      'Boxes name the host computers, many of them PDP-10 and PDP-11 machines.',
      'Satellite links reach Hawaii and Europe.',
    ],
    wikiSlug: 'ARPANET',
    // The scan is 1,000 px wide, so the lightbox uses the original file throughout.
    thumbUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bf/Arpanet_logical_map%2C_march_1977.png/500px-Arpanet_logical_map%2C_march_1977.png',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/bf/Arpanet_logical_map%2C_march_1977.png',
    highResUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/bf/Arpanet_logical_map%2C_march_1977.png',
    camera: { lng: -98, lat: 38, zoom: 3.4, pitch: 26, bearing: 0 },
  },
];

/* ============================================================================
 * 5. ENCODED TERRITORY SHAPES
 *    One string per polygon: "lng,lat lng,lat …", with holes after "/".
 * ========================================================================== */

const TERRITORY_SHAPES = {
  cropFertileCrescent: [
    '34.18,31.3 34.68,31.9 35.11,33.08 35.61,34.03 35.65,34.25 35.98,34.55 35.89,34.95 35.9,35.42 35.76,35.57 35.96,36 35.81,36.31 36.19,36.66 36.19,36.74 36.05,36.91 35.75,36.77 36.3,37.5 38.2,38.4 40.6,38.7 43,38.1 45.1,37.1 46.7,35.6 49.7,32.4 49,31.7 47,32.9 45.4,34.2 43.8,35.3 41.6,36 39.4,35.6 37.9,34.6 37,33.2 35.7,30.2 35,30 34.1,30.9 34.04,31.24 34.18,31.3',
  ],
  cropYangtze: [
    '121.4,32.21 121.83,31.9 121.87,31.7 121.35,31.86 120.97,31.87 120.79,32.03 120.52,32.11 120.04,31.94 120.19,31.91 120.5,32.02 120.72,31.98 120.79,31.82 121.2,31.63 121.79,31.16 121.88,30.92 121.42,30.79 121,30.56 120.82,30.35 120.45,30.39 120.19,30.24 120.49,30.3 120.63,30.13 121.26,30.3 121.68,29.98 122.08,29.87 121.51,29.48 121.89,29.63 121.97,29.49 121.94,29.27 121.83,29.16 121.72,29.26 121.49,29.19 121.45,29.13 121.66,29.01 121.62,28.92 121.54,28.93 121.59,28.9 118.8,28.8 116,28.2 113.2,27.4 111.4,27.9 110.7,29.1 111,30.9 113,31.9 116,32.2 118.5,32.7 120.5,32.7 121.4,32.37 121.4,32.21',
    '121.23,31.76 121.46,31.76 121.86,31.49 121.52,31.55 121.23,31.76',
  ],
  cropYellowRiver: [
    '117.84,39.17 117.55,38.69 117.66,38.42 118.01,38.18 118.54,38.09 118.8,38.13 118.94,38.04 119.09,37.7 118.99,37.64 118.95,37.49 118.95,37.33 119.05,37.24 118.8,36.7 117.7,35.1 115.6,34 112.6,33.6 106.5,34.1 104.5,34.7 105.5,36.4 110.6,38 113,38.5 115.6,39.6 117.4,39.5 117.84,39.17',
  ],
  cropMesoamerica: [
    '-95.96,15.8 -96.51,15.65 -97.18,15.91 -97.75,15.97 -98.14,16.21 -98.52,16.3 -98.76,16.53 -99.69,16.72 -100.02,16.92 -100.85,17.2 -101.6,17.65 -101.92,17.96 -102.77,18.09 -101.6,19.6 -99.8,19.5 -98,19.6 -96.8,18.8 -95.8,17.5 -95.5,16.5 -95.96,15.8',
  ],
  cropAndes: [
    '-77.3,-7.6 -75.4,-10.3 -73.1,-12.4 -70.6,-13.6 -68.2,-15.2 -66.4,-17.2 -65.8,-20 -67.6,-21 -69.2,-18.9 -71.4,-16.3 -74.4,-14.6 -76.3,-12.2 -77.8,-9.6 -78.8,-6.9 -77.3,-7.6',
  ],
  cropNewGuinea: [
    '146.95,-6.83 147.17,-7.34 146.2,-7.5 138,-4.7 137.6,-3.5 141,-4.5 144.4,-5 146.4,-6 147.01,-6.79 146.95,-6.83',
  ],
  cropSahel: [
    '-11,15.4 -7,17.3 -1.4,18.7 2.4,18.2 3.4,15.6 1.5,13.5 -3,12.4 -7.5,11.8 -11.4,13 -11,15.4',
  ],
  cropEasternWoodlands: [
    '-91.6,38.6 -88.2,40 -83.8,39.7 -81.7,38.2 -83.4,35.8 -87,34.6 -90,34.2 -92.6,35 -91.6,38.6',
  ],
  megalithic: [
    '-1.45,37.49 -2.19,36.75 -2.45,36.83 -2.79,36.71 -4.37,36.72 -4.67,36.51 -5.17,36.42 -5.36,36.13 -5.63,36.03 -6.04,36.19 -6.38,36.64 -6.41,36.73 -6.22,36.91 -6.4,36.83 -6.88,37.19 -6.86,37.28 -7.83,37.01 -8.6,37.12 -9,37.03 -8.81,37.43 -8.88,38.45 -8.67,38.42 -8.8,38.52 -9.21,38.45 -9.25,38.66 -9.02,38.75 -8.94,39 -8.79,39.08 -8.95,39.02 -9.14,38.74 -9.36,38.7 -9.48,38.8 -9.37,39.34 -9.15,39.54 -8.84,40.12 -8.68,40.75 -8.76,41.7 -8.89,41.76 -8.78,41.94 -8.88,41.95 -8.89,42.11 -8.69,42.27 -8.82,42.29 -8.73,42.41 -8.81,42.64 -9.03,42.59 -8.93,42.8 -9.24,42.98 -9.18,43.17 -8.87,43.33 -8.36,43.4 -8.25,43.44 -8.26,43.58 -7.7,43.76 -7.06,43.55 -6.27,43.6 -6.2,42 -6.4,40 -5.8,38.8 -3.6,38.2 -1.6,37.9 -1.45,37.49',
    '-1.08,45.53 -0.83,45.38 -0.69,45.09 -0.55,45 -0.79,45.47 -1.2,45.71 -1.03,45.74 -1.15,46.31 -1.79,46.51 -2.09,46.87 -2.02,47.04 -2.2,47.16 -2.15,47.22 -1.74,47.22 -2.5,47.31 -2.43,47.47 -2.77,47.51 -2.79,47.63 -4.31,47.82 -4.68,48.04 -4.33,48.17 -4.58,48.29 -4.24,48.3 -4.72,48.36 -4.72,48.54 -3.23,48.84 -2.69,48.54 -2.45,48.65 -2,48.58 -1.91,48.7 -1.38,48.65 -1.57,48.81 -1.58,49.2 -1.86,49.68 -1.37,49.71 -1.26,49.68 -1.14,49.39 -0.02,49.33 0.2,49.2 1.4,45.6 -0.2,44.6 -1.23,44.83 -1.08,45.53',
    '-7.18,55.06 -6.13,55.22 -5.72,54.82 -5.88,54.64 -5.58,54.66 -5.47,54.5 -5.67,54.55 -5.61,54.27 -6.35,53.99 -6.14,53.58 -6.03,52.93 -6.22,52.54 -6.46,52.35 -6.33,52.25 -6.89,52.16 -6.97,52.25 -8.06,51.83 -8.41,51.89 -8.34,51.79 -8.41,51.71 -9.3,51.5 -9.84,51.48 -9.58,51.69 -10.12,51.6 -9.6,51.87 -10.34,51.8 -10.38,51.87 -9.91,52.12 -10.39,52.13 -10.36,52.21 -9.77,52.25 -9.91,52.4 -9.63,52.55 -8.78,52.68 -8.99,52.76 -9.18,52.63 -9.92,52.57 -9.46,52.82 -9.3,53.1 -8.93,53.21 -9.51,53.24 -10.09,53.41 -10.12,53.55 -9.72,53.6 -9.9,53.73 -9.58,53.81 -9.58,53.88 -9.91,53.86 -9.86,54.1 -10.09,54.16 -10.06,54.26 -8.55,54.24 -8.62,54.35 -8.13,54.64 -8.76,54.68 -8.38,54.89 -8.27,55.15 -7.67,55.26 -7.56,55.12 -7.66,54.97 -7.48,55.05 -7.52,55.25 -7.31,55.37 -6.96,55.24 -7.18,55.06',
    '-1.33,50.82 -2.03,50.73 -1.96,50.63 -2.04,50.6 -3,50.72 -3.4,50.63 -3.68,50.24 -4.19,50.39 -4.73,50.29 -5.12,50.04 -5.66,50.08 -4.89,50.53 -4.58,50.78 -4.52,50.98 -4.3,51.03 -4.19,51.19 -3.14,51.21 -2.43,51.74 -3.29,51.39 -3.89,51.59 -4.23,51.57 -4.09,51.66 -4.39,51.74 -4.9,51.63 -5.26,51.88 -4.15,52.33 -3.98,52.54 -4.08,52.61 -4.1,52.92 -4.68,52.81 -4.27,53.14 -3.76,53.31 -3.33,53.35 -3.1,53.26 -3.17,53.39 -3.06,53.43 -2.92,53.31 -2.75,53.31 -3.06,53.51 -2.93,53.73 -3.05,53.84 -2.9,53.96 -2.87,54.18 -3.17,54.13 -3.57,54.47 -3.56,54.62 -2.8,54.2 -2.6,53 -1,52 -0.85,50.77 -1.42,50.9 -1.33,50.82',
    '-3.14,58.38 -3.99,57.96 -4.04,57.85 -3.86,57.82 -4.13,57.58 -3.4,57.71 -2.06,57.7 -3.2,56.4 -3.61,56.05 -3.79,56.1 -3.64,56.02 -4.6,55.2 -3.89,54.81 -4.52,54.76 -4.82,54.85 -4.91,54.69 -5.17,54.99 -5.06,54.99 -4.68,55.5 -4.89,55.7 -4.87,55.87 -4.58,55.94 -4.84,56.05 -4.8,56.16 -5.23,55.89 -5.22,56.07 -5,56.23 -5.08,56.2 -5.41,56 -5.39,55.77 -5.56,55.39 -5.77,55.36 -5.5,55.8 -5.62,55.81 -5.53,56.25 -5.19,56.76 -5.65,56.53 -6.13,56.71 -5.73,56.85 -5.86,56.9 -5.59,57.1 -5.56,57.23 -5.82,57.44 -5.58,57.55 -5.74,57.67 -5.61,57.88 -5.16,57.88 -5.41,58.07 -5.34,58.24 -5.01,58.26 -5.09,58.38 -4.98,58.58 -4.43,58.51 -3.05,58.63 -3.14,58.38',
    '9.81,40.5 9.64,40.27 9.71,40.02 9.56,39.17 9.06,39.24 8.97,38.96 8.6,38.96 8.42,39.21 8.4,39.48 8.55,39.84 8.41,39.92 8.47,40.29 8.19,40.65 8.22,40.91 8.57,40.85 9.23,41.26 9.62,41.02 9.55,40.93 9.81,40.5',
    '9.46,42.98 9.55,42.13 9.19,41.38 8.81,41.59 8.89,41.7 8.72,41.76 8.74,41.93 8.62,41.93 8.7,42.1 8.59,42.16 8.68,42.28 8.57,42.36 8.81,42.61 9.31,42.71 9.36,43.02 9.46,42.98',
    '-6.44,58.09 -6.96,57.75 -7.08,57.81 -6.86,57.92 -7.06,58 -6.99,58.05 -7.09,58.18 -6.73,58.19 -6.78,58.3 -6.24,58.5 -6.2,58.36 -6.33,58.19 -6.55,58.09 -6.44,58.09',
    '-6.07,57.28 -5.67,57.23 -5.99,57.04 -6.03,57.2 -6.32,57.2 -6.76,57.44 -6.31,57.67 -6.17,57.59 -6.07,57.28',
    '-6.14,56.49 -6.31,56.6 -6.1,56.65 -5.76,56.49 -5.78,56.34 -6.31,56.29 -6.14,56.49',
  ],
  writingSumer: [
    '45.4,33.1 46.6,32.4 47.7,31.4 48.2,30.5 47,30.4 45.6,30.8 44.4,31.6 44,32.9 45.4,33.1',
  ],
  writingEgypt: [
    '29.87,31.19 30.22,31.26 30.4,31.46 30.92,31.57 30.56,31.42 31,31.46 31.08,31.6 31.52,31.46 31.89,31.54 32.14,31.34 31.89,31.48 31.77,31.29 32.01,31.22 32.1,31.09 32.28,31.2 32.22,31.29 32.33,31.25 31.9,30.6 31.5,29.8 31.2,28.4 32,26.9 33,26.2 33,25 33.2,24 32.6,24 32.2,25.2 31.4,26 30.4,27.4 30.6,29 30.9,29.9 29.87,31.19',
  ],
  writingAnyang: [
    '112.6,35.8 113.6,36.9 115,37.1 116,36.4 116,35.2 114.8,34.4 113.2,34.2 112,34.6 112.6,35.8',
  ],
  writingMesoamerica: [
    '-95.58,18.69 -95.71,18.76 -95.18,18.7 -94.8,18.51 -94.55,18.17 -94.39,18.17 -93.55,18.43 -92.88,18.47 -92.71,18.61 -92.44,18.68 -91.97,18.72 -91.88,18.64 -91.91,18.53 -91.53,18.46 -91.28,18.62 -91.34,18.9 -91.47,18.83 -91.44,18.89 -91,19.13 -90.4,19.3 -88.4,19 -88.21,18.62 -88.35,18.36 -88.13,18.35 -88.09,18.23 -88.27,17.61 -88.2,17.52 -88.29,17.31 -88.31,16.63 -88.91,15.93 -90.4,15.6 -92,16.6 -93.8,17 -95.4,16.7 -96.4,16.2 -97.6,16.6 -97.3,17.8 -96.2,18.6 -95.78,18.74 -95.58,18.69',
  ],
  scriptIndus: [
    '72.6,22.28 72.18,22.27 72.31,22.19 72.27,22.09 72.04,21.82 72.21,21.73 70.79,20.73 70.49,20.84 70.03,21.18 68.97,22.29 69.05,22.44 69.28,22.29 70.18,22.57 70.51,23 70.49,23.09 70.34,22.94 70.12,22.95 69.66,22.76 68.82,23.05 68.42,23.57 68.78,23.85 68.23,23.6 68.17,23.86 68.12,23.75 67.86,23.9 67.67,23.81 67.65,23.92 67.56,23.88 67.31,24.17 67.17,24.76 66.7,24.86 66.7,25.23 66.61,25.34 67.2,27.2 69.2,29.4 71.4,31.4 73.6,31.8 76.4,30.8 77,29.2 72.4,27 71.4,25 72.6,23.6 72.6,22.28',
  ],
  quipuAndes: [
    '-75.02,-15.46 -75.53,-14.9 -75.93,-14.63 -76.29,-14.13 -76.38,-13.86 -76.26,-13.8 -76.18,-13.52 -76.22,-13.37 -76.83,-12.35 -77.15,-12.06 -77.22,-11.66 -77.63,-11.29 -77.74,-10.84 -78.19,-10.09 -78.75,-8.75 -78.6,-8.6 -77.2,-9.4 -75,-11.6 -72.4,-12.6 -71,-13.6 -71.6,-14.8 -73.8,-15 -75.02,-15.46',
  ],
  neanderthal: [
    '34.16,31.3 34.1,30.6 36.6,30.6 39,33 43.5,34 47,32 50.5,31.5 54,33.5 60,36 67.5,37.5 70.5,40 74,44 80,47.5 87,49 89.5,52 86,54.3 75,54 65,53 55,51 47,50.5 40,51.5 30,52 22,53 15.14,54.1 13.87,53.85 13.72,54.15 12.27,54.27 11.4,53.95 10.66,54.32 8.91,54.26 8.9,53.84 8.54,53.56 7.29,53.68 6.82,53.44 6.06,53.41 4.68,52.81 4.48,52.31 3.59,51.45 1.58,50.74 1.55,50.29 1.25,50 0.19,49.7 -0.16,49.3 -1.14,49.39 -1.26,49.68 -1.86,49.68 -1.44,48.64 -2.45,48.65 -3.23,48.84 -4.72,48.54 -4.63,48.09 -4.31,47.82 -3.16,47.7 -2.02,47.04 -1.79,46.52 -1.15,46.31 -1.07,45.81 -1.35,44.02 -1.48,43.56 -2.34,43.33 -3.6,43.52 -4.52,43.42 -5.67,43.58 -7.26,43.6 -7.7,43.77 -8.87,43.33 -9.23,42.98 -8.69,42.27 -8.89,42.11 -8.66,41.03 -9.15,39.54 -9.37,39.34 -9.47,38.73 -8.91,38.51 -8.81,37.43 -8.6,37.12 -7.83,37.01 -6.88,37.19 -6.49,36.96 -6.04,36.19 -5.62,36.03 -5.17,36.42 -4.37,36.72 -2.24,36.78 -1.33,37.56 -0.9,37.58 -0.65,38.15 0.16,38.79 -0.2,39.06 -0.33,39.52 1.03,41.06 2.08,41.29 3.25,41.94 3.05,42.92 3.26,43.19 4.05,43.59 4.63,43.39 6.12,43.07 6.49,43.17 7.18,43.66 8.08,43.92 8.77,44.42 10.05,44.02 10.71,42.94 12.63,41.47 13.09,41.24 13.73,41.24 14.1,40.83 14.77,40.67 14.95,40.24 15.69,39.99 16.2,38.76 15.8,38.29 16.07,37.96 16.55,38.41 16.56,38.72 17.18,39 17.11,39.38 16.53,39.86 16.93,40.46 17.86,40.28 18.08,39.94 18.49,40.1 17.95,40.66 17.1,41.06 16.01,41.44 15.96,41.94 15.17,41.93 14.01,42.69 13.56,43.57 12.4,44.22 12.25,44.72 12.52,44.97 12.27,45.45 13.03,45.64 13.52,45.48 13.97,44.84 14.39,45.34 14.86,45.08 15.12,44.26 15.94,43.66 16.9,43.39 17.59,42.94 18.89,42.25 19.58,41.79 19.44,41.43 19.4,40.28 19.85,40.04 20.3,39.33 20.78,39.01 21.11,38.39 21.15,37.92 21.57,37.54 21.58,37.08 22.08,37.03 22.61,36.78 23.07,36.78 23.19,37.96 23.97,38.28 23.25,38.66 22.97,39.03 22.92,39.63 22.59,40.04 22.63,40.5 23.31,40.22 23.67,40.22 24.38,40.91 25.1,41 25.86,40.84 26.11,40.61 27.26,40.69 27.5,40.97 28.17,41.08 28.78,40.97 29.06,41.23 28.35,41.47 27.71,42.35 27.93,43.19 28.47,43.39 28.65,44.3 29.05,44.76 29.56,44.84 29.6,45.68 30.22,45.87 30.8,46.55 31.97,46.71 32.04,46.26 32.48,46.08 33.2,46.18 33.67,45.95 32.51,45.4 33.56,45.1 33.45,44.55 33.91,44.39 35.47,45.1 36.39,45.07 36.17,45.45 35.37,45.35 35,45.73 34.85,46.19 35.83,46.62 37.34,46.92 37.54,47.08 38.49,47.18 39.29,47.11 37.97,46.62 37.93,46 37.65,45.38 36.94,45.29 37.41,44.74 38.72,44.29 39.98,43.42 40.84,43.06 41.49,42.66 41.76,41.97 41.41,41.42 40.27,40.96 39.43,41.11 38.38,40.92 36.51,41.26 36.05,41.68 35.3,41.73 34.75,41.96 33.38,42.02 32.31,41.73 31.26,41.11 29.32,41.23 29.37,40.81 28.29,40.4 27.48,40.32 26.74,40.4 26.18,39.99 26.11,39.47 26.83,39.56 26.68,38.2 27.23,37.98 27.08,37.69 27.35,37.02 28.13,37.03 29.04,36.69 29.14,36.4 29.69,36.16 30.48,36.31 30.64,36.87 31.35,36.8 32.02,36.53 32.38,36.18 32.8,36.04 33.7,36.18 34.6,36.78 35.54,36.6 35.96,36 35.76,35.57 35.94,35.22 35.98,34.63 35.11,33.08 34.68,31.9 34.16,31.3/53.91,37.34 54.02,36.95 52.19,36.62 51.12,36.74 50.53,37.01 50.13,37.41 49.47,37.5 48.96,37.89 48.85,38.82 49.36,39.35 49.55,40.19 50.31,40.41 49.56,40.72 48.82,41.63 48.38,41.95 47.46,43.04 47.51,43.51 47.23,44.19 46.75,44.42 47.52,45.6 48.16,45.74 49.08,46.19 49.35,46.52 50,46.63 51.18,47.11 52.19,46.84 52.92,46.95 53.17,46.67 53.14,46.19 52.53,45.4 51.42,45.36 50.86,44.63 50.83,44.19 51.3,43.48 51.84,42.91 52.6,42.76 52.46,42.1 52.61,41.53 53.16,42.09 53.85,42.09 54.1,41.52 54.59,41.19 54.71,40.89 53.87,40.65 53.15,40.83 52.73,40.4 52.99,39.99 53.47,39.67 53.13,39.43 53.87,38.95 53.82,37.93 53.91,37.34',
    '-2.67,51.62 -3.14,51.21 -4.19,51.19 -5.34,50.25 -4.17,50.39 -3.79,50.23 -3.4,50.63 -2.55,50.62 -1.52,50.75 0.21,50.76 0.96,50.93 1.42,51.36 0.69,51.39 0.96,51.81 1.56,52.09 1.66,52.75 0.56,52.97 0.07,53.6 -2.99,53.6 -3.98,53.26 -3.98,52.54 -4.38,52.2 -5.09,52 -4.9,51.63 -4.39,51.74 -3.29,51.39 -2.67,51.62',
  ],
  denisovan: [
    '123.94,39.82 126,41 131.5,45.5 128,49.5 118,52 106,52.5 92,54.2 82.5,53 82.5,49.5 85,43.5 79.5,37 79,31.8 84,28.4 91.5,27.6 95.5,26.5 98,19 100,14.5 106.5,14.5 108.36,15.89 108.03,16.33 107.18,16.9 106.48,17.72 106.5,17.95 105.89,18.5 105.62,18.97 105.98,19.94 106.52,20.29 106.68,20.96 107.35,21.06 107.41,21.29 108.33,21.69 109.93,21.48 109.66,20.92 110.12,20.26 110.51,20.52 110.19,21.04 110.77,21.39 111.6,21.56 111.94,21.85 112.59,21.78 113.01,22.12 113.9,22.43 114.27,22.3 114.65,22.76 115.5,22.72 116.47,22.95 116.54,23.18 118.06,24.25 118.09,24.63 118.56,24.58 119.03,25.22 119.54,25.59 120.28,27.1 121.1,28.29 121.6,28.37 121.72,29.26 121.94,29.89 121.16,30.3 121,30.56 121.88,30.92 121.35,31.86 121.4,32.37 120.85,32.66 120.87,33.02 120.2,34.33 119.58,34.58 119.22,35.01 120.06,35.86 120.99,36.6 121.93,36.96 122.52,36.95 122.52,37.42 121.64,37.46 120.75,37.83 119.45,37.13 118.95,37.33 118.94,38.04 118.02,38.18 117.56,38.63 117.79,39.13 118.91,39.17 119.59,39.9 120.48,40.23 121.18,40.9 121.86,40.84 122.28,40.54 121.52,39.64 122.34,39.37 123.03,39.67 123.94,39.82',
    '120.63,22.21 121.59,23.91 121.93,24.97 121.59,25.28 121.04,25.03 120.16,23.71 120.07,23.15 120.33,22.54 120.63,22.21',
    '110.89,19.99 110.17,20.05 109.22,19.84 108.69,19.34 108.7,18.54 109.52,18.22 110.45,18.75 110.57,19.17 111.01,19.66 110.89,19.99',
  ],
  denisovanIsles: [
    '124.92,-8.94 124.04,-9.34 123.59,-9.97 123.86,-10.34 124.43,-10.15 125.41,-9.28 126.92,-8.71 126.62,-8.46 125.8,-8.49 125.18,-8.65 124.92,-8.94',
    '121.1,18.61 120.6,18.51 120.36,17.64 120.41,16.96 120.16,16.05 119.83,16.33 120.08,14.85 120.89,14.72 120.62,14.19 121.2,13.64 121.78,13.94 122.41,13.49 122.6,13.91 123.16,13.44 123.31,13.04 124.06,12.57 124.14,13.04 123.23,13.75 122.86,14.25 122.49,14.32 121.8,14.11 121.7,14.74 121.39,15.32 121.6,15.93 122.14,16.18 122.52,17.13 122.15,17.76 122.3,18.4 121.85,18.3 121.1,18.61',
    '122.5,11.62 122.1,11.64 121.96,10.87 122.2,10.62 122.77,10.82 123.16,11.54 122.5,11.62',
    '123.13,9.06 123.31,9.36 123.16,9.86 123.57,10.78 122.98,10.89 122.86,10.09 122.47,9.96 122.56,9.48 123.13,9.06',
    '125.24,12.53 124.3,12.57 124.39,12.24 124.88,11.78 125.23,11.15 125.63,11.13 125.24,12.53',
    '120.7,13.48 120.51,13.26 120.92,12.51 121.24,12.22 121.54,12.64 121.52,13.13 121.2,13.43 120.7,13.48',
    '126.01,9.32 124.87,8.97 124.73,8.56 124.23,8.27 123.44,8.7 122.91,8.16 122.34,8.03 121.93,7.2 122.18,7 122.5,7.67 123.39,7.41 123.49,7.81 124.21,7.4 123.99,6.99 124.08,6.4 124.64,6 125.46,5.66 125.67,5.98 125.4,6.8 125.82,7.33 126.08,6.73 126.58,7.25 126.32,8.85 126.01,9.32',
    '151.84,-5.56 151.67,-4.88 151.33,-4.96 150.95,-5.42 150.3,-5.54 148.35,-5.54 148.4,-5.76 149.65,-6.29 150.43,-6.28 151.23,-5.92 151.51,-5.55 151.84,-5.56',
    '140.97,-2.61 140.62,-2.45 139.79,-2.35 138.65,-1.79 137.81,-1.48 137.12,-1.84 136.84,-2.2 136.39,-2.27 136.24,-2.58 135.49,-3.34 135.04,-3.33 134.16,-2.19 134.26,-1.36 133.98,-0.74 133.47,-0.73 132.63,-0.36 132.13,-0.45 131.26,-0.85 131.29,-1.39 131.93,-1.56 132.02,-1.99 132.31,-2.24 132.96,-2.27 133.92,-2.1 133.61,-2.55 133.19,-2.44 132.35,-2.97 132.75,-3.29 132.97,-4.09 133.25,-4.06 133.65,-3.36 134.15,-3.8 135.2,-4.45 135.98,-4.53 137.09,-4.92 137.76,-5.26 138.25,-5.69 138.44,-6.34 138.87,-6.86 138.75,-7.25 139.09,-7.59 138.86,-8.14 139.94,-8.1 141.13,-9.22 142.23,-9.17 142.65,-9.33 143.37,-8.96 143.1,-8.31 143.61,-8.2 144.51,-7.57 144.97,-7.8 146.03,-8.08 146.7,-9.02 147.77,-10.07 149.75,-10.35 150.48,-10.64 150.67,-10.26 149.87,-10.01 149.2,-9.41 149.25,-9.07 148.58,-9.05 148.13,-8.1 147.19,-7.38 146.96,-6.93 147.12,-6.72 147.85,-6.66 147.8,-6.31 147.38,-5.95 147.03,-5.92 145.85,-5.47 145.77,-4.82 144.48,-3.82 144.02,-3.78 143.51,-3.43 142.21,-3.08 140.97,-2.61',
    '122.78,-8.61 121.97,-8.45 121.45,-8.58 120.61,-8.24 119.92,-8.44 119.81,-8.7 121.04,-8.93 121.65,-8.9 122.78,-8.61',
    '120.01,-9.37 119.19,-9.38 119.6,-9.77 120.44,-10.29 120.83,-10.04 120.01,-9.37',
    '118.24,-8.32 116.84,-8.53 116.79,-9.01 117.06,-9.1 118.19,-8.84 119.01,-8.75 118.99,-8.34 118.24,-8.32',
    '124.89,1 125.23,1.5 124.99,1.7 124.27,1.02 123.85,0.84 122.89,0.85 122.44,1.02 121.59,1.07 120.91,1.29 120.52,0.82 120.27,0.97 119.81,0.24 119.77,-0.48 119.31,-1.41 119.32,-1.93 119.09,-2.48 118.78,-2.76 119,-3.54 119.42,-3.47 119.62,-4.03 119.38,-5.42 119.72,-5.69 120.31,-5.54 120.44,-3.71 120.25,-3.05 120.65,-2.67 121.05,-2.75 120.91,-3.56 121.62,-4.09 121.49,-4.58 121.92,-4.85 122.21,-4.5 122.9,-4.35 122.88,-4.11 122.25,-3.62 122.4,-3.2 121.85,-2.33 121.72,-1.86 122.51,-1.35 122.89,-0.75 122.28,-0.76 121.97,-0.93 121.52,-0.86 121.03,-1.41 120.67,-1.37 120.1,-0.65 120.01,-0.2 120.35,0.45 121.84,0.44 123.08,0.49 123.75,0.31 124.43,0.47 124.89,1',
    '127.73,0.85 128.01,1.33 128.01,1.7 127.63,1.84 127.42,1.25 127.56,0.49 128.69,0.36 128.3,0.88 128.7,1.11 128.42,1.52 127.73,0.85',
    '129.76,-2.87 129.43,-2.79 128.2,-2.87 128.08,-3.18 128.42,-3.42 128.97,-3.33 129.47,-3.45 129.84,-3.33 130.81,-3.86 130.86,-3.57 130.38,-2.99 129.76,-2.87',
    '126.86,-3.09 126.03,-3.17 126.22,-3.6 126.69,-3.82 127.23,-3.63 126.86,-3.09',
    '138.54,-8.27 138.99,-7.7 138.77,-7.39 138.01,-7.64 137.69,-8.26 138.3,-8.4 138.54,-8.27',
  ],
  sapiens: [
    '34.07,27.82 32.73,31.09 32.1,31.09 31.19,31.59 30.4,31.46 29.07,30.83 27.04,31.42 20,30.5 18.94,30.29 18.19,30.78 16.78,31.22 16.12,31.26 15.5,31.66 15.27,32.27 13.28,32.92 12.28,32.86 11.2,33.25 10.16,33.85 10.2,34.35 11.12,35.24 10.59,35.89 10.2,37.21 9.69,37.34 8.82,37 7.91,36.86 7.61,37 6.32,37 5.43,36.67 4.95,36.8 0.27,36.13 0.05,35.9 -0.92,35.67 -1.91,35.09 -3.69,35.28 -6.53,34.5 -6.9,33.97 -8.6,33.19 -9.25,32.57 -9.35,32.09 -9.81,31.43 -9.87,30.72 -9.67,30.11 -10.5,29 -13.5,26 -8,22 0,20 10,18 21,12 27,5 27.5,-2 24,-10 15,-14 13.01,-19.97 13.45,-20.92 14.32,-22.19 14.53,-22.7 14.5,-24.2 14.84,-25.03 14.84,-25.53 15.59,-27.77 16.45,-28.62 16.95,-29.4 17.68,-31.02 18.21,-31.74 18.25,-32.65 17.88,-32.96 18.81,-34.11 19.64,-34.75 20.53,-34.46 21.79,-34.37 22.25,-34.07 23.59,-33.98 24.83,-34.17 26.43,-33.76 27.86,-33.05 28.86,-32.29 30.29,-30.97 31.34,-29.38 32.29,-28.62 32.53,-28.2 32.85,-27.08 32.93,-26.25 32.79,-25.64 33.35,-25.26 35.11,-24.56 35.58,-22.96 35.32,-22.4 35.27,-21.65 34.98,-20.81 34.7,-20.4 34.95,-19.81 35.65,-19.16 36.54,-18.52 37.24,-17.74 38.15,-17.24 39.08,-16.97 39.85,-16.44 40.56,-15.47 40.84,-14.79 40.64,-14.39 40.55,-13.46 40.58,-12.64 40.4,-11.33 40.61,-10.66 39.78,-9.91 39.3,-8.44 39.44,-8.01 39.29,-7.52 39.47,-6.88 38.87,-6.33 38.82,-5.88 39.22,-4.69 39.49,-4.48 40.12,-3.25 40.22,-2.69 40.64,-2.54 41,-1.95 41.39,-1.87 41.98,-0.97 43.47,0.62 44.33,1.39 46.05,2.48 46.88,3.29 47.98,4.5 49.05,6.17 49.35,6.99 50.61,9.08 50.9,10.25 51.14,10.66 51.08,11.34 51.26,11.83 50.79,11.98 50.11,11.53 48.94,11.26 47.41,11.17 46.57,10.75 45.82,10.84 44.94,10.44 44.39,10.43 43.85,10.78 43.44,11.35 42.8,11.74 43.27,11.97 43.34,12.35 40.92,14.7 40.2,15.01 39.3,15.92 39.14,16.73 38.61,18.01 37.47,18.82 37.25,19.58 37.15,21.1 36.83,22.1 35.7,22.95 35.52,23.44 35.63,24.07 35.19,24.48 34.57,25.69 33.96,26.65 33.55,27.9 34.07,27.82',
  ],
  rome: [
    '35.55,27.5 37.4,26.2 38.2,27 37.4,30 38.6,32 40.5,34 42.5,32.6 45.6,30.9 48,29.8 48.4,30.6 47.4,32 45.8,33.5 45.4,35.6 47.2,37.2 48.6,39.2 46.4,39.7 44,41.2 42.4,42.4 41.49,42.66 41.76,41.97 41.41,41.42 40.27,40.96 39.43,41.11 38.38,40.92 36.51,41.26 36.18,41.43 36.05,41.68 35.3,41.73 35.01,42.06 34.75,41.96 33.38,42.02 32.31,41.73 31.46,41.32 31.26,41.11 30.81,41.09 30.35,41.2 29.92,41.15 29.32,41.23 29.05,41.01 29.37,40.81 28.79,40.53 28.29,40.4 27.48,40.32 27.29,40.46 26.74,40.4 26.18,39.99 26.11,39.47 26.83,39.56 26.68,39.29 26.85,39.12 26.76,38.71 26.86,38.37 26.68,38.2 27.23,37.98 27.08,37.69 27.35,37.02 28.13,37.03 28.48,36.8 29.04,36.69 29.14,36.4 29.69,36.16 30.48,36.31 30.64,36.87 31.35,36.8 32.02,36.53 32.38,36.18 32.8,36.04 33.7,36.18 34.6,36.78 35.54,36.6 36.05,36.91 36.19,36.66 35.81,36.31 35.96,36 35.76,35.57 35.94,35.22 35.98,34.63 35.65,34.25 35.61,34.03 35.11,33.08 34.68,31.9 34.2,31.32 33.67,31.13 33.13,31.17 32.6,31.07 32.32,31.26 32.1,31.09 31.19,31.59 30.7,31.4 30.4,31.46 29.59,31.01 29.07,30.83 28.52,31.05 27.97,31.1 27.25,31.38 25.89,31.62 25.38,31.51 25.03,31.88 24.68,32.02 24.13,32.01 23.8,32.16 23.29,32.21 23.09,32.62 22.19,32.92 21.64,32.94 20.62,32.58 20.12,32.22 19.93,31.82 20.15,31.08 19.71,30.49 19.29,30.29 18.94,30.29 18.19,30.78 17.35,31.08 16.78,31.22 16.12,31.26 15.71,31.43 15.5,31.66 15.36,32.16 15.18,32.39 14.51,32.51 14.24,32.68 13.28,32.92 12.75,32.8 12.28,32.86 11.81,33.09 11.2,33.25 11.09,33.56 10.72,33.51 10.16,33.85 10.05,34.06 10.2,34.35 10.54,34.55 11.12,35.24 11,35.63 10.59,35.89 10.53,36.32 11.13,36.87 11.05,37.07 10.57,36.88 10.2,37.21 9.69,37.34 9.14,37.2 8.82,37 7.91,36.86 7.61,37 6.93,36.92 6.49,37.09 6.07,36.86 5.2,36.68 4.76,36.9 3.78,36.9 2.97,36.78 2.59,36.6 1.26,36.52 0.52,36.26 -0.19,35.82 -0.43,35.86 -0.92,35.67 -1.34,35.36 -1.91,35.09 -2.84,35.13 -3.69,35.28 -4.33,35.16 -4.84,35.28 -5.11,35.47 -5.4,35.93 -5.92,35.79 -6.35,34.78 -6.76,34.13 -7.2,33.7 -4.2,34 -1.8,34.5 1.2,34.9 4,34.8 7.2,34.3 9.6,33.6 10.4,32 12.4,31.3 14.6,31.2 17,30.6 19.6,30 21.5,30.4 25,30.5 27.2,29 29.6,28.4 30.6,25.6 31.5,23.2 33.6,23 35.57,23.94 35.19,24.48 34.57,25.69 33.96,26.65 33.89,27.05 33.55,27.61 33.55,27.9 32.9,28.57 32.63,28.99 32.57,29.39 32.72,29.52 33.08,29.07 33.25,28.57 33.76,28.05 34.22,27.76 34.4,28.02 34.74,29.27 34.95,29.35 34.78,28.51 34.62,28.15 35.18,28.04 35.55,27.5',
    '29.67,45.4 28,45.4 26.3,45.3 26,46 25,47.4 22.6,47.6 21,46.3 20.4,45 19,45.7 19,47.75 17.6,47.8 16.4,48.25 13.4,48.65 11.5,49 9.6,49 8.9,50.2 7.4,50.5 6,51.9 4.4,52.24 3.59,51.45 2.53,51.1 1.91,50.99 1.58,50.74 1.55,50.29 1.25,50 0.19,49.7 0.28,49.46 -0.16,49.3 -1.14,49.39 -1.26,49.68 -1.86,49.68 -1.58,49.2 -1.44,48.64 -2.45,48.65 -2.69,48.54 -3.23,48.84 -4.72,48.54 -4.39,48.37 -4.63,48.09 -4.31,47.82 -3.9,47.84 -3.16,47.7 -2.02,47.04 -2.06,46.81 -1.79,46.52 -1.15,46.31 -1.07,45.81 -1.35,44.02 -1.48,43.56 -2.34,43.33 -3.05,43.37 -3.6,43.52 -4.52,43.42 -5.67,43.58 -7.26,43.6 -7.7,43.77 -8.26,43.58 -8.54,43.34 -8.87,43.33 -9.23,42.98 -8.69,42.27 -8.89,42.11 -8.66,41.03 -8.89,40.18 -9.15,39.54 -9.37,39.34 -9.47,38.73 -8.91,38.51 -8.81,37.43 -8.6,37.12 -7.83,37.01 -7.41,37.18 -6.88,37.19 -6.49,36.96 -6.04,36.19 -5.62,36.03 -5.17,36.42 -4.67,36.51 -4.37,36.72 -3.26,36.76 -2.79,36.72 -2.11,36.78 -1.8,37.23 -1.33,37.56 -0.82,37.58 -0.65,38.15 -0.38,38.44 0.2,38.76 -0.2,39.06 -0.33,39.52 0.36,40.32 0.72,40.82 1.03,41.06 2.08,41.29 3.25,41.94 3.05,42.92 3.26,43.19 4.05,43.59 4.63,43.39 5.06,43.45 5.41,43.23 6.12,43.07 6.49,43.17 7.18,43.66 8.08,43.92 8.77,44.42 9.29,44.32 10.05,44.02 10.71,42.94 11.17,42.54 11.64,42.29 12.63,41.47 13.09,41.24 13.73,41.24 14.1,40.83 14.46,40.63 14.77,40.67 14.95,40.24 15.69,39.99 16.02,39.35 16.2,38.76 15.97,38.71 15.73,37.94 16.06,37.94 16.55,38.41 16.56,38.72 17.18,39 17.11,39.38 16.6,39.64 16.53,39.86 16.93,40.46 17.86,40.28 18.08,39.94 18.49,40.1 17.95,40.66 17.1,41.06 16.01,41.44 15.96,41.94 15.17,41.93 14.87,42.05 14.01,42.69 13.56,43.57 12.69,44 12.4,44.22 12.25,44.72 12.52,44.97 12.23,45.24 12.27,45.45 13.03,45.64 13.52,45.48 13.63,45.11 13.97,44.84 14.39,45.34 14.86,45.08 14.9,44.71 15.27,44.38 15.12,44.26 15.94,43.66 16.9,43.39 17.59,42.94 18.89,42.25 19.58,41.79 19.44,41.43 19.4,40.28 19.85,40.04 20.3,39.33 20.78,39.01 20.78,38.81 21.11,38.39 21.47,38.32 22.42,38.44 23.12,38.07 22.8,37.98 21.83,38.33 21.4,38.2 21.15,37.92 21.57,37.54 21.58,37.08 21.89,36.74 22.08,37.03 22.61,36.78 23.07,36.78 22.77,37.39 23.16,37.33 23.19,37.96 23.58,38.01 24.06,37.71 23.97,38.28 23.25,38.66 22.77,38.8 22.97,39.03 22.92,39.63 22.59,40.04 22.63,40.5 23.31,40.22 23.67,40.22 23.88,40.54 24.38,40.91 24.79,40.86 25.1,41 25.86,40.84 26.11,40.61 27.26,40.69 27.5,40.97 28.17,41.08 28.78,40.97 29.06,41.23 28.35,41.47 27.99,41.86 27.71,42.35 27.89,42.75 27.93,43.19 28.47,43.39 28.66,43.98 28.65,44.3 29.05,44.76 29.56,44.84 29.67,45.4',
    '-2.67,51.62 -3.14,51.21 -4.19,51.19 -4.58,50.78 -5.34,50.25 -4.17,50.39 -3.79,50.23 -3.4,50.63 -3,50.72 -2.55,50.62 -1.52,50.75 0.21,50.76 0.96,50.93 1.42,51.36 0.69,51.39 0.96,51.81 1.56,52.09 1.75,52.47 1.66,52.75 1.06,52.96 0.56,52.97 -0.21,54.02 -0.67,54.5 -1.15,54.65 -1.41,55.04 -3.44,54.93 -3.57,54.47 -2.92,53.73 -3.06,53.43 -4.11,53.22 -3.98,52.54 -4.38,52.2 -5.09,52 -4.9,51.63 -4.39,51.74 -3.29,51.39 -2.67,51.62',
    '15.58,38.22 14.85,38.17 14.51,38.05 13.68,38 13.35,38.18 12.44,37.82 13.91,37.1 14.14,37.1 14.5,36.8 15.11,36.69 15.3,37.01 15.1,37.46 15.58,38.22',
    '9.63,40.88 9.28,41.2 8.19,40.65 8.47,40.29 8.42,39.21 8.88,38.91 9.06,39.24 9.56,39.17 9.81,40.5 9.63,40.88',
    '23.85,35.53 23.56,35.3 24.46,35.16 24.8,34.93 25.75,35.14 25.48,35.31 24.72,35.42 24.31,35.36 24.17,35.6 23.85,35.53',
    '9.48,42.81 8.71,42.55 8.81,41.59 9.19,41.39 9.55,42.13 9.48,42.81',
    '32.71,35.17 32.32,34.95 32.45,34.73 32.94,34.58 34,35.07 33.94,35.29 32.94,35.39 32.71,35.17',
  ],
  hanTang: [
    '127.4,39.22 127.5,39.7 126.2,41 124.2,41.8 121.9,41.9 119.8,41 116,42.4 110,42 106,42 101,42.4 95,43.2 88,43.6 82,42.6 76,41.6 73,39.8 74.6,37.6 80,36 88,37.6 95,38.4 99.6,36.8 102.8,34 102,31 99.4,28 99,24 102.5,22.6 104,20.4 105.4,18.4 107.4,16.6 107.12,17.06 106.48,17.72 106.5,17.95 105.89,18.5 105.62,18.97 105.98,19.94 106.52,20.29 106.75,20.74 106.68,20.96 107.35,21.06 107.41,21.29 108.33,21.69 109.93,21.48 109.66,20.92 110.12,20.26 110.51,20.52 110.19,21.04 110.77,21.39 111.6,21.56 111.94,21.85 112.59,21.78 113.01,22.12 113.9,22.43 114.27,22.3 114.65,22.76 115.5,22.72 116.47,22.95 116.54,23.18 118.06,24.25 118.09,24.63 118.56,24.58 119.03,25.22 119.54,25.59 119.65,25.92 120.28,27.1 121.1,28.29 121.6,28.37 121.72,29.26 121.94,29.89 121.16,30.3 121,30.56 121.88,30.92 121.66,31.32 121.06,31.72 121.35,31.86 121.4,32.37 120.85,32.66 120.87,33.02 120.2,34.33 119.58,34.58 119.22,35.01 120.06,35.86 120.99,36.6 121.93,36.96 122.52,36.95 122.6,37.43 121.64,37.46 120.75,37.83 120.37,37.7 119.45,37.13 118.95,37.33 119.09,37.7 118.94,38.04 118.02,38.18 117.56,38.63 117.79,39.13 118.3,39.07 118.91,39.17 119.59,39.9 120.48,40.23 121.18,40.9 121.86,40.84 122.28,40.54 121.52,39.64 121.79,39.4 122.34,39.37 123.35,39.76 124.56,39.79 125.36,39.53 125.41,39.29 125.07,38.56 124.69,38.13 125.19,38.04 125.45,37.73 127.2,38.2 127.4,39.22',
    '110.89,19.99 110.17,20.05 109.22,19.84 108.69,19.34 108.7,18.54 109.52,18.22 110.45,18.75 110.57,19.17 111.01,19.66 110.89,19.99',
  ],
  caliphate: [
    '53.09,16.65 53.61,16.76 54.07,17.01 55.06,17.04 55.48,17.84 56.27,17.95 56.55,18.17 56.66,18.59 57.21,18.91 57.73,19.52 57.86,20.24 58.47,20.41 58.9,21.11 59.37,21.5 59.8,22.22 58.58,23.64 57.22,23.92 56.64,24.47 56.39,24.98 56.43,26.33 55.94,25.79 54.75,24.81 54.4,24.28 53.89,24.08 52.65,24.16 51.91,23.99 51.77,24.25 51.31,24.34 51.59,24.97 51.54,25.9 51,25.98 50.56,25.09 50.03,26.11 50.21,26.31 49.99,26.83 49.41,27.18 48.91,27.63 48.18,28.98 47.98,29.98 48.83,30.04 48.92,30.4 49.56,30.03 49.98,30.21 50.65,29.42 50.68,29.15 51.06,28.73 51.28,28.13 51.67,27.85 52.48,27.62 52.69,27.32 53.71,26.73 54.9,26.56 55.65,26.98 56.36,27.2 56.98,26.91 57.34,25.79 57.8,25.65 59.46,25.48 61.41,25.1 62.32,25.14 62.57,25.26 63.49,25.21 63.72,25.39 64.66,25.18 64.78,25.31 65.68,25.36 66.43,25.58 66.7,25.23 66.7,24.86 67.17,24.76 67.31,24.18 67.67,23.81 69.2,24.2 71.6,27 72.6,30.4 71.4,33 70,35 70.4,37 73.4,40 71,41.9 67,43 62,42 60,41.8 58.4,38.6 53.89,37.5 54.02,36.95 52.19,36.62 51.12,36.74 50.53,37.01 50.13,37.41 49.47,37.5 48.96,37.89 48.85,38.82 49.36,39.35 49.55,40.19 50.25,40.4 49.56,40.72 48.82,41.63 48.38,41.95 47.6,42.9 44.6,42.7 41.6,41 39.2,38.9 37.2,37.7 36.07,36.88 36.19,36.66 35.81,36.31 35.96,36 35.76,35.57 35.94,35.22 35.98,34.63 35.11,33.08 34.68,31.9 34.2,31.32 33.67,31.13 32.1,31.09 31.19,31.59 30.4,31.46 29.59,31.01 29.07,30.83 28.52,31.05 27.97,31.1 27.25,31.38 25.89,31.62 25.38,31.51 25.03,31.88 23.29,32.21 23.09,32.62 22.19,32.92 21.64,32.94 20.62,32.58 20.12,32.22 19.93,31.82 20.15,31.08 19.71,30.49 18.94,30.29 18.19,30.78 16.78,31.22 16.12,31.26 15.5,31.66 15.18,32.39 13.28,32.92 12.28,32.86 11.2,33.25 10.16,33.85 10.2,34.35 10.54,34.55 11.12,35.24 11,35.63 10.59,35.89 10.53,36.32 11.13,36.87 10.57,36.88 10.2,37.21 9.69,37.34 8.82,37 7.91,36.86 7.61,37 6.93,36.92 6.49,37.09 6.07,36.86 5.2,36.68 4.76,36.9 3.78,36.9 2.97,36.78 2.59,36.6 1.26,36.52 0.52,36.26 -0.19,35.82 -0.92,35.67 -1.91,35.09 -2.84,35.13 -3.69,35.28 -4.33,35.16 -5.11,35.47 -5.4,35.93 -5.92,35.79 -6.35,34.78 -6.9,33.97 -8.6,33.19 -9.25,32.57 -9.35,32.09 -9.81,31.43 -9.87,30.72 -9.65,30.45 -9.9,29.75 -5,31 0,32 6,32.4 10,30.4 15,29.4 22,28.8 28,27.6 31.2,22.4 34.2,22 35.59,23.24 35.5,23.78 35.63,24.07 35.19,24.48 34.57,25.69 33.96,26.65 33.89,27.05 33.55,27.61 33.55,27.9 32.9,28.57 32.63,28.99 33.08,29.07 33.25,28.57 33.76,28.05 34.22,27.76 34.62,28.15 35.18,28.04 36.25,26.6 36.76,25.75 37.15,25.29 37.18,24.82 37.54,24.29 37.92,24.19 38.46,23.71 38.94,22.88 39.1,22.39 38.99,21.88 39.09,21.31 39.61,20.52 40.76,19.76 41.23,18.68 41.75,17.89 42.29,17.43 42.7,16.74 42.84,16.03 42.72,15.66 43.02,14.56 43.09,14.01 43.28,13.64 43.23,13.27 43.48,12.84 43.93,12.62 45.08,12.87 45.66,13.34 46.79,13.47 47.41,13.66 47.99,14.05 48.67,14.05 49.35,14.64 50.17,14.85 50.53,15.04 51.6,15.34 52.22,15.66 52.33,16.29 53.09,16.65',
    '4.4,43.44 4.2,43.9 2,43.4 0.6,42.9 -2,42.9 -6,42.8 -8.73,42.34 -8.89,42.11 -8.66,41.03 -9.15,39.54 -9.37,39.34 -9.47,38.73 -8.91,38.51 -8.81,37.43 -8.6,37.12 -7.83,37.01 -6.88,37.19 -6.49,36.96 -6.04,36.19 -5.62,36.03 -5.17,36.42 -4.37,36.72 -2.11,36.78 -1.8,37.23 -1.33,37.56 -0.82,37.58 -0.65,38.15 0.2,38.76 -0.2,39.06 -0.33,39.52 1.03,41.06 2.08,41.29 3.25,41.94 3.05,42.92 3.26,43.19 4.05,43.59 4.4,43.44',
  ],
  mongol: [
    '34.36,41.96 30.2,40.4 30.6,37.8 34,37 38.6,37 41,34.6 44.4,31.4 48.6,30 49.56,30.03 49.98,30.21 50.65,29.42 51.28,28.13 51.67,27.85 52.48,27.62 52.69,27.33 55.53,26.87 56.36,27.2 56.81,27.09 57.2,26.6 60.14,25.36 61.09,25.18 62,27 67,30 70,33.4 72,35.8 76.4,34.6 79,31.2 84,28.4 90,27.9 97,28.2 98,24 101,21.6 102.6,22.5 106,22.8 108.14,21.54 108.33,21.69 109.54,21.54 109.69,21.15 110.19,21.03 111.94,21.85 112.59,21.78 113.01,22.12 113.9,22.43 114.27,22.3 114.65,22.76 115.5,22.72 116.47,22.95 116.54,23.18 118.56,24.58 119.03,25.22 119.54,25.59 120.28,27.1 121.1,28.29 121.6,28.37 121.72,29.26 121.94,29.89 121.16,30.3 121,30.56 121.88,30.92 121.35,31.86 121.4,32.37 120.85,32.66 120.87,33.02 120.2,34.33 119.58,34.58 119.22,35.01 120.06,35.86 120.99,36.6 121.93,36.96 122.52,36.95 122.6,37.43 121.64,37.46 120.75,37.83 119.45,37.13 118.95,37.33 118.94,38.04 118.02,38.18 117.56,38.63 117.79,39.13 118.91,39.17 119.59,39.9 120.48,40.23 121.18,40.9 121.86,40.84 122.28,40.54 121.52,39.64 122.34,39.37 123.35,39.76 124.56,39.79 125.36,39.53 125.07,38.56 124.69,38.13 126.37,37.88 126.75,37.19 126.22,36.87 126.55,36.48 126.72,35.77 126.29,35.15 126.51,34.35 127.72,34.96 129.21,35.18 129.56,35.95 129.34,37.28 128.38,38.62 127.4,39.21 127.57,39.78 128.3,40.04 129.71,40.86 129.76,41.71 130.07,42.05 131.16,42.63 131.72,43.2 132.3,42.88 133.16,42.7 133.98,42.96 135.13,43.53 135.88,44.37 137.69,45.82 138.34,46.54 138.59,47.06 140.17,48.52 140.52,49.6 140.48,50.55 141.06,51.71 141.26,53.29 140.57,53.67 138.68,53.85 138.29,53.59 137.33,53.54 136.7,54.04 135,54.2 125,55 115,56.6 105,56.6 95,58.4 85,57.6 75,58.6 65,58.6 55,58.6 45.5,57.6 38.5,56.5 33.5,53 30,51 26.6,48.4 28.2,45.3 30.6,46.24 30.8,46.55 31.97,46.71 32.04,46.26 33.2,46.18 33.22,45.78 34.46,44.72 35.47,45.1 34.85,46.19 35.83,46.62 38.49,47.18 37.97,46.62 37.65,45.38 36.94,45.29 37.6,44.67 38.72,44.29 39.98,43.42 41.49,42.66 41.76,41.97 41.41,41.42 40.27,40.96 39.43,41.11 38.38,40.92 36.51,41.26 36.05,41.68 35.3,41.73 35.01,42.06 34.36,41.96/53.91,37.34 54.02,36.95 52.19,36.62 51.12,36.74 50.13,37.41 49.47,37.5 48.96,37.89 48.85,38.82 49.36,39.35 49.56,40.72 48.82,41.63 48.38,41.95 47.46,43.04 47.51,43.51 47.23,44.19 46.75,44.42 47.52,45.6 48.16,45.74 49.08,46.19 49.35,46.52 50,46.63 51.18,47.11 52.19,46.84 52.92,46.95 53.14,46.19 52.53,45.4 51.42,45.36 50.86,44.63 50.83,44.19 51.84,42.91 52.6,42.76 52.46,42.1 53.85,42.09 54.1,41.52 54.71,40.89 53.87,40.65 53.15,40.83 52.73,40.4 53.47,39.67 53.13,39.43 53.87,38.95 53.91,37.34',
  ],
  newSpain: [
    '-117.13,32.53 -116.85,32 -116.62,31.85 -116.66,31.56 -116.33,31.2 -116.3,30.97 -116.06,30.8 -116,30.41 -115.82,30.3 -115.67,29.76 -114.99,29.38 -114.15,28.61 -114.05,28.43 -114.3,27.87 -114.99,27.74 -114.54,27.43 -114.45,27.22 -113.84,26.97 -113.6,26.72 -113.21,26.86 -113.02,26.58 -112.66,26.32 -112.38,26.21 -112.17,25.91 -112.06,25.49 -112.13,25.04 -112.07,24.84 -111.42,24.33 -111.04,24.11 -110.63,23.74 -110.36,23.6 -110.18,23.34 -110.09,23.01 -109.92,22.89 -109.46,23.21 -109.42,23.48 -110.02,24.17 -110.55,24.21 -110.73,24.59 -110.68,24.79 -111.03,25.53 -111.29,25.79 -111.33,26.13 -111.57,26.71 -112.01,26.97 -112.33,27.52 -112.73,27.83 -112.87,28.42 -113.09,28.51 -113.21,28.8 -113.5,28.93 -113.76,29.37 -114.37,29.83 -114.65,30.24 -114.63,30.51 -114.88,31.16 -114.84,31.8 -114.55,31.73 -114.15,31.51 -113.95,31.63 -113.62,31.35 -113.05,31.18 -113.11,30.79 -112.82,30.3 -112.74,29.99 -112.22,29.27 -112.16,29.02 -111.68,28.47 -111.47,28.38 -111.12,27.97 -110.53,27.86 -110.62,27.65 -110.48,27.32 -109.94,27.08 -109.75,26.7 -109.48,26.71 -109.2,26.31 -109.43,26.03 -109.38,25.73 -109.03,25.48 -108.75,25.42 -108.37,25.19 -107.95,24.61 -107.51,24.49 -107.53,24.36 -106.94,23.88 -106.4,23.2 -105.79,22.63 -105.65,22.33 -105.65,21.99 -105.43,21.62 -105.21,21.49 -105.24,21.12 -105.49,20.78 -105.26,20.58 -105.67,20.39 -105.48,19.98 -104.94,19.31 -103.91,18.83 -103.44,18.33 -102.7,18.06 -101.85,17.92 -101.6,17.65 -100.85,17.2 -100.02,16.92 -99.69,16.72 -98.76,16.53 -98.52,16.3 -98.14,16.21 -97.75,15.97 -97.18,15.91 -96.51,15.65 -96.21,15.69 -95.46,15.97 -94.9,16.42 -94.66,16.2 -94.37,16.28 -93.92,16.05 -92.81,15.14 -92.24,14.55 -91.82,14.23 -91.15,13.93 -90.61,13.93 -90.1,13.74 -89.8,13.56 -89.28,13.48 -88.51,13.18 -87.93,13.18 -87.81,13.4 -87.49,13.35 -87.34,12.98 -87.67,12.9 -86.76,12.16 -86.47,11.74 -85.96,11.33 -85.74,11.06 -85.67,10.75 -85.83,10.4 -85.8,10.13 -85.62,9.9 -85.31,9.81 -85.11,9.58 -84.71,9.9 -84.66,9.65 -83.9,9.28 -83.64,9.04 -83.73,8.61 -83.16,8.59 -83.12,8.35 -82.86,8.45 -82.94,9.45 -82.78,9.67 -83.45,10.47 -83.64,10.92 -83.87,11.3 -83.65,11.64 -83.77,11.93 -83.65,12.29 -83.51,12.41 -83.57,13.32 -83.41,14 -83.19,14.34 -83.3,14.75 -83.16,14.99 -83.37,15.24 -83.76,15.22 -84.26,15.82 -84.97,15.99 -85.48,15.9 -85.78,16 -86.36,15.78 -86.91,15.76 -87.62,15.91 -88.23,15.73 -88.89,15.89 -88.7,16.25 -88.31,16.63 -88.27,17.61 -88.1,18.12 -88.3,18.47 -88.2,18.72 -87.85,18.27 -87.76,18.45 -87.42,19.58 -87.47,20.1 -87.22,20.51 -86.86,20.89 -86.77,21.15 -86.82,21.42 -87.03,21.59 -87.25,21.45 -88.13,21.62 -88.88,21.41 -89.82,21.27 -90.35,21.01 -90.48,20.56 -90.51,19.91 -90.69,19.73 -90.74,19.35 -91.34,18.9 -91.28,18.62 -91.53,18.46 -91.8,18.47 -91.97,18.72 -92.71,18.61 -92.88,18.47 -93.55,18.43 -94.19,18.2 -94.55,18.17 -94.8,18.51 -95.18,18.7 -95.82,18.75 -95.98,19.05 -96.29,19.34 -96.46,19.87 -97.12,20.61 -97.64,21.6 -97.86,22.62 -97.75,22.94 -97.77,23.31 -97.67,24.39 -97.51,25.01 -97.22,25.59 -97.15,25.96 -97.4,26.4 -97.55,26.97 -97.52,27.31 -97.38,27.42 -97.17,27.88 -97.16,28.14 -96.56,28.37 -96.45,28.59 -95.85,28.64 -95.27,28.96 -94.89,29.37 -94.1,29.67 -93.68,29.77 -93.72,30.1 -93.55,31.2 -94.04,32 -94.04,33.55 -95.2,33.9 -96.6,33.85 -97.9,34 -99.2,34.3 -100,34.56 -100,37.75 -101.5,38 -103.5,38.1 -104.7,38.25 -105.9,38.5 -106.35,39.25 -106.35,42 -124.23,42 -124.07,41.38 -124.13,40.97 -124.37,40.49 -124.32,40.25 -123.88,39.86 -123.7,38.91 -122.99,38.28 -122.97,38.1 -122.47,37.84 -122.5,37.54 -122.39,37.21 -122.16,36.99 -121.88,36.94 -121.79,36.73 -121.88,36.33 -120.86,35.37 -120.63,35.08 -120.64,34.58 -120.48,34.47 -119.61,34.42 -119.14,34.11 -118.51,34.02 -118.41,33.74 -118.08,33.72 -117.47,33.3 -117.32,33.1 -117.24,32.66 -117.13,32.53',
    '-81.48,30.69 -82.2,30.55 -84.86,30.7 -85,31 -89,31 -91.4,31 -91.2,30.3 -90.34,30.26 -90.23,30.38 -89.59,30.17 -89.32,30.35 -88.91,30.42 -88.14,30.37 -87.79,30.29 -86.99,30.43 -86.68,30.4 -86.26,30.49 -86.18,30.33 -85.76,30.17 -85.35,29.88 -85.32,29.68 -84.38,29.91 -84.04,30.1 -83.69,29.93 -83.29,29.45 -82.77,29.05 -82.65,28.89 -82.66,28.49 -82.84,27.85 -82.66,27.72 -82.44,27.06 -81.87,26.44 -81.72,25.98 -81.36,25.83 -81.1,25.32 -81.11,25.14 -80.74,25.16 -80.37,25.33 -80.13,25.83 -80.04,26.57 -80.13,27.08 -80.23,27.21 -80.65,28.18 -80.52,28.49 -80.9,29.05 -81.25,29.79 -81.48,30.69',
    '-81.84,23.16 -82.1,23.19 -82.67,23.04 -83.26,22.97 -84.04,22.67 -84.36,22.38 -84.33,22.07 -84.03,21.94 -83.9,22.17 -83.38,22.22 -82.74,22.69 -81.9,22.68 -81.76,22.47 -81.82,22.2 -81.44,22.18 -80.96,22.05 -80.5,22.06 -80.23,21.87 -79.27,21.56 -78.82,21.62 -78.64,21.52 -78.49,21.05 -78,20.72 -77.23,20.64 -77.21,20.3 -77.55,20.08 -77.72,19.86 -77,19.89 -76.16,19.99 -75.55,19.89 -75.12,19.9 -74.63,20.06 -74.25,20.08 -74.17,20.29 -74.51,20.38 -74.88,20.65 -75.64,20.73 -75.72,21.11 -76.07,21.13 -76.65,21.28 -77.5,21.87 -77.87,21.9 -78.14,22.11 -78.69,22.37 -79.28,22.41 -79.68,22.74 -80.08,22.94 -80.36,22.94 -80.65,23.1 -81.18,23.06 -81.84,23.16',
    '-71.77,18.04 -71.63,17.77 -71.4,17.65 -71.03,18.27 -70.64,18.34 -70.48,18.22 -70.18,18.25 -69.77,18.44 -68.93,18.41 -68.66,18.22 -68.36,18.54 -68.68,18.9 -69.32,19.2 -69.74,19.3 -69.96,19.67 -70.13,19.64 -70.95,19.91 -71.56,19.9 -71.76,19.69 -71.66,19.13 -71.81,18.99 -71.74,18.73 -72,18.6 -71.76,18.34 -71.77,18.04',
    '-66.13,18.44 -67.16,18.5 -67.2,17.99 -66.41,17.95 -65.97,17.97 -65.62,18.24 -65.63,18.38 -66.13,18.44',
  ],
  philippines: [
    '121.1,18.62 120.6,18.51 120.36,17.64 120.42,17.44 120.41,16.96 120.31,16.53 120.39,16.22 120.16,16.05 119.83,16.33 119.77,16.01 119.89,15.84 119.93,15.43 120.08,14.85 120.89,14.72 120.92,14.49 120.62,14.19 120.64,13.8 120.84,13.88 121.2,13.64 121.78,13.94 122.07,13.79 122.41,13.49 122.6,13.91 122.9,13.59 123.16,13.44 123.31,13.04 123.63,12.91 123.92,12.94 123.88,12.69 124.06,12.57 124.14,13.04 123.79,13.11 123.82,13.27 123.61,13.53 123.73,13.88 123.43,13.97 123.23,13.75 122.86,14.25 122.49,14.32 122.2,14.15 122.21,13.93 121.8,14.11 121.65,14.48 121.7,14.74 121.39,15.32 121.61,15.67 121.6,15.93 122.14,16.18 122.52,17.12 122.24,17.43 122.15,17.76 122.3,18.4 121.85,18.3 121.1,18.62',
    '117.31,8.44 117.99,8.88 118.13,9.1 118.43,9.26 118.77,9.77 118.78,9.92 119.19,10.06 119.28,10.25 119.68,10.55 119.53,10.95 119.26,10.85 119.29,10.57 119.02,10.35 118.11,9.35 117.88,9.24 117.35,8.71 117.31,8.44',
    '122.5,11.62 122.29,11.77 122.1,11.64 122.05,11.1 121.96,10.87 122.2,10.62 122.77,10.82 123.02,11.12 123.16,11.54 122.5,11.62',
    '123.13,9.06 123.31,9.36 123.15,9.61 123.16,9.86 123.57,10.78 123.26,10.99 122.98,10.89 122.82,10.5 122.86,10.09 122.47,9.96 122.41,9.69 122.56,9.48 122.87,9.32 123.13,9.06',
    '124.57,11.34 124.33,11.54 124.45,10.92 124.66,10.96 124.79,10.78 124.78,10.17 125.03,10.03 125.25,10.26 125.19,10.58 125.01,10.79 125.03,11.21 124.93,11.37 124.57,11.34',
    '125.24,12.53 124.29,12.57 124.38,12.24 124.88,11.78 125.03,11.34 125.23,11.15 125.63,11.13 125.46,11.95 125.54,12.19 125.24,12.53',
    '120.7,13.48 120.51,13.26 120.76,12.97 120.92,12.51 121.24,12.22 121.39,12.3 121.54,12.64 121.52,13.13 121.2,13.43 120.7,13.48',
    '126.01,9.32 125.88,9.51 125.52,9.76 125.41,9.67 125.53,9.14 124.87,8.97 124.73,8.56 124.45,8.61 124.23,8.27 123.88,8.19 123.85,8.43 123.43,8.7 123.02,8.4 122.91,8.16 122.34,8.03 122.13,7.81 122.05,7.36 121.92,7.2 122.18,7 122.5,7.67 122.79,7.72 122.84,7.53 123.18,7.53 123.39,7.41 123.49,7.81 123.97,7.66 124.21,7.4 123.99,6.99 124.08,6.4 124.21,6.23 124.64,6 125.04,5.87 125.29,5.63 125.46,5.66 125.67,5.98 125.59,6.47 125.4,6.8 125.82,7.33 126.08,6.73 126.44,7.01 126.58,7.25 126.57,7.68 126.44,7.83 126.46,8.2 126.37,8.48 126.14,8.63 126.32,8.84 126.19,9.28 126.01,9.32',
    '123.37,9.45 123.64,10.02 123.95,10.32 124.05,10.59 123.93,10.96 123.71,10.47 123.39,9.97 123.37,9.45',
  ],
  newGranada: [
    '-66.88,1.22 -66.43,0.82 -66.06,0.79 -65.68,0.98 -65.36,0.87 -65.1,1.11 -64.73,1.25 -64.49,1.45 -64.11,1.62 -64.04,1.9 -63.39,2.22 -63.39,2.41 -63.92,2.45 -64.22,3.2 -64.22,3.59 -64.57,3.9 -64.58,4.14 -64.26,4.14 -64.02,3.93 -63.29,3.92 -62.97,3.59 -62.76,3.67 -62.71,4.02 -62.41,4.16 -62.15,4.1 -61.55,4.29 -61.28,4.52 -61,4.54 -60.6,4.99 -60.74,5.2 -61.38,5.91 -61.13,6.21 -61.15,6.69 -60.72,6.77 -60.4,6.95 -60.72,7.5 -60.51,7.81 -60.03,8.05 -59.83,8.31 -60.02,8.55 -60.34,8.63 -60.8,8.59 -61.3,8.41 -61.05,9.1 -60.79,9.36 -61.01,9.56 -61.31,9.63 -61.51,9.85 -61.77,9.81 -62.12,9.98 -62.32,9.78 -62.52,10.18 -62.84,10.42 -62.7,10.75 -63.5,10.64 -63.87,10.66 -63.83,10.45 -64.19,10.46 -64.85,10.1 -65.13,10.07 -65.85,10.26 -66.25,10.63 -66.99,10.61 -67.87,10.47 -68.23,10.57 -68.4,11.16 -68.83,11.43 -69.23,11.52 -69.63,11.48 -69.83,12 -70,12.18 -70.29,11.89 -70.23,11.37 -70.82,11.21 -71.47,10.96 -71.54,10.78 -71.39,10.26 -71.05,9.71 -71.09,9.35 -71.3,9.13 -71.69,9.07 -71.76,9.34 -72.11,9.82 -71.66,10.44 -71.59,10.66 -71.95,11.41 -71.87,11.63 -71.49,11.72 -71.32,11.86 -71.14,12.05 -71.26,12.34 -71.71,12.42 -72.14,12.19 -72.28,11.89 -72.72,11.71 -73.31,11.3 -73.8,11.28 -74.06,11.34 -74.45,10.99 -74.84,11.11 -75.45,10.61 -75.67,10.2 -75.59,9.99 -75.68,9.73 -75.64,9.45 -75.91,9.43 -76.14,9.27 -76.28,8.99 -76.89,8.62 -76.77,8.31 -76.85,8.09 -77.39,8.64 -77.41,8.43 -77.21,8.03 -77.35,7.71 -77.74,7.54 -77.9,7.23 -77.36,6.5 -77.47,6.18 -77.25,5.78 -77.53,5.54 -77.4,5.42 -77.29,4.72 -77.43,4.06 -77.17,3.86 -77.24,3.59 -77.67,2.88 -78.12,2.49 -78.3,2.51 -78.62,2.31 -78.58,1.77 -78.79,1.85 -79.03,1.62 -78.86,1.46 -78.9,1.21 -79.74,0.98 -80.09,0.78 -80.03,0.41 -80.13,-0.01 -80.48,-0.37 -80.55,-0.85 -80.9,-1.08 -80.8,-1.38 -80.77,-2.08 -80.96,-2.19 -80.45,-2.63 -80.13,-2.53 -79.73,-2.58 -79.92,-3.09 -80.32,-3.39 -80.18,-3.88 -80.51,-4.07 -80.49,-4.39 -80.14,-4.3 -79.8,-4.48 -79.64,-4.45 -79.33,-4.93 -79.08,-4.99 -78.86,-4.67 -78.69,-4.56 -78.68,-4.33 -78.42,-3.78 -78.35,-3.43 -78.18,-3.35 -77.86,-2.98 -76.68,-2.56 -76.09,-2.13 -75.57,-1.53 -75.42,-0.96 -75.25,-0.95 -75.26,-0.56 -75.48,-0.16 -75.28,-0.11 -75.14,-0.05 -74.8,-0.2 -74.42,-0.58 -74.25,-0.97 -73.66,-1.25 -73.5,-1.69 -73.2,-1.83 -73.15,-2.28 -72.89,-2.41 -72.4,-2.43 -71.98,-2.33 -71.75,-2.15 -71.4,-2.33 -70.91,-2.22 -70.1,-2.66 -70.07,-2.75 -70.74,-3.78 -70.34,-3.81 -69.97,-4.24 -69.67,-2.67 -69.4,-1.19 -69.67,-0.48 -70.07,-0.14 -70.05,0.58 -69.47,0.73 -69.17,0.64 -69.16,0.86 -69.36,1.06 -69.85,1.06 -69.85,1.71 -68.18,1.72 -67.82,1.79 -67.5,2.11 -67.35,2.09 -67.09,1.62 -67.09,1.21 -66.88,1.22',
  ],
  peru: [
    '-75.28,-0.11 -75.48,-0.16 -75.26,-0.56 -75.25,-0.95 -75.42,-0.96 -75.57,-1.53 -76.09,-2.13 -76.68,-2.56 -77.86,-2.98 -78.18,-3.35 -78.35,-3.43 -78.42,-3.78 -78.68,-4.33 -78.69,-4.56 -78.86,-4.67 -79.08,-4.99 -79.33,-4.93 -79.64,-4.45 -79.8,-4.48 -80.14,-4.3 -80.49,-4.39 -80.51,-4.07 -80.18,-3.88 -80.32,-3.39 -80.8,-3.73 -81.28,-4.32 -81.34,-4.67 -81.11,-5.03 -81.17,-5.17 -80.94,-5.48 -80.88,-5.76 -81.18,-5.94 -80.81,-6.28 -80.11,-6.65 -79.76,-7.07 -79.38,-7.84 -79.01,-8.21 -78.76,-8.62 -78.58,-9.16 -78.45,-9.37 -78.19,-10.09 -77.74,-10.84 -77.63,-11.29 -77.22,-11.66 -77.15,-12.06 -76.83,-12.35 -76.18,-13.52 -76.29,-14.13 -75.93,-14.63 -75.53,-14.9 -75.1,-15.41 -74.15,-15.91 -73.82,-16.15 -73.4,-16.3 -72.79,-16.61 -72.47,-16.71 -72.11,-17 -71.53,-17.29 -71.34,-17.68 -70.42,-18.35 -70.36,-18.4 -70.28,-19.27 -70.15,-19.81 -70.2,-20.73 -70.09,-21.49 -70.33,-22.85 -70.56,-23.06 -70.59,-23.37 -70.39,-23.57 -70.49,-23.78 -70.57,-24.64 -70.45,-25.17 -70.71,-25.78 -70.65,-26.33 -70.9,-27.19 -70.93,-27.59 -71.05,-27.73 -71.19,-28.38 -71.52,-28.93 -71.32,-29.65 -71.4,-30.14 -71.67,-30.33 -71.66,-31.17 -71.53,-31.81 -71.45,-32.66 -71.74,-33.1 -71.66,-33.65 -72,-34.17 -72.06,-34.62 -72.22,-35.1 -72.62,-35.59 -72.87,-36.39 -73.12,-36.69 -73.22,-37.17 -73.6,-37.19 -73.66,-37.7 -73.46,-38.04 -73.53,-38.37 -73.23,-39.22 -73.41,-39.79 -73.67,-40.08 -73.97,-41.12 -73.81,-41.52 -73.52,-41.8 -73.24,-41.78 -73.01,-41.54 -72.67,-41.66 -72.82,-41.91 -72.5,-41.98 -72.79,-42.3 -72.88,-43.05 -73.1,-43.46 -73.02,-43.7 -71.74,-43.7 -71.9,-43.44 -71.78,-43.17 -72.15,-42.99 -72.12,-42.3 -71.76,-42.1 -71.91,-41.65 -71.87,-40.89 -71.93,-40.69 -71.7,-40.34 -71.72,-39.64 -71.54,-39.6 -71.42,-39.05 -70.95,-38.74 -71.03,-38.04 -71.17,-37.76 -71.12,-37.11 -71.19,-36.84 -71.06,-36.52 -70.4,-36.06 -70.47,-35.33 -70.29,-34.73 -70.05,-34.3 -69.85,-34.22 -69.89,-33.73 -69.8,-33.4 -70.02,-33.27 -70.17,-32.47 -70.59,-31.57 -70.52,-31.15 -70.16,-30.44 -69.96,-30.36 -69.93,-29.77 -70.03,-29.32 -69.83,-29.1 -69.66,-28.41 -69.17,-27.92 -68.85,-27.15 -68.35,-27.03 -68.32,-26.88 -68.58,-26.52 -68.41,-26.15 -68.6,-25.49 -68.38,-25.09 -68.56,-24.84 -68.51,-24.63 -68.25,-24.39 -67.36,-24.03 -67.01,-23 -67.19,-22.82 -67.58,-22.89 -67.88,-22.82 -67.99,-22.06 -68.19,-21.62 -68.2,-21.3 -68.75,-20.46 -68.7,-19.72 -68.46,-19.43 -68.97,-18.97 -69.09,-18.05 -69.31,-17.94 -69.51,-17.51 -69.62,-17.2 -69.44,-17.09 -69.02,-16.64 -68.91,-16.26 -69.22,-16.15 -69.42,-15.6 -69.17,-15.24 -69.37,-14.96 -69.23,-14.6 -68.88,-14.2 -69.07,-13.68 -68.98,-13.5 -68.98,-12.88 -68.69,-12.5 -69.58,-10.95 -69.96,-10.93 -70.22,-11.05 -70.64,-11.01 -70.64,-9.48 -71.24,-9.97 -72.18,-10 -72.38,-9.51 -72.81,-9.41 -73.21,-9.41 -72.97,-8.99 -73.55,-8.35 -73.78,-7.94 -73.72,-7.78 -74,-7.56 -73.75,-7.34 -73.8,-7.1 -73.76,-6.91 -73.14,-6.47 -73.24,-6.1 -72.98,-5.63 -72.89,-5.12 -72.7,-5.07 -71.84,-4.5 -70.97,-4.35 -70.8,-4.17 -70.4,-4.15 -70.24,-4.3 -69.97,-4.24 -70.34,-3.81 -70.74,-3.78 -70.07,-2.75 -70.1,-2.66 -70.91,-2.22 -71.4,-2.33 -71.75,-2.15 -71.98,-2.33 -72.4,-2.43 -72.89,-2.41 -73.15,-2.28 -73.2,-1.83 -73.5,-1.69 -73.66,-1.25 -74.25,-0.97 -74.42,-0.58 -74.8,-0.2 -75.14,-0.05 -75.28,-0.11',
    '-73.77,-43.35 -73.75,-43.16 -73.44,-42.94 -73.79,-42.59 -73.47,-42.47 -73.53,-41.9 -74.04,-41.8 -74.16,-42.22 -74.21,-42.88 -74.35,-43.26 -73.77,-43.35',
  ],
  rioPlata: [
    '-71.42,-39.05 -68,-39 -65,-39.6 -62.45,-40.91 -62.25,-40.67 -62.39,-40.46 -62.29,-39.9 -62.13,-39.83 -62.05,-39.37 -62.34,-39.15 -62.07,-38.92 -61.11,-38.99 -59.83,-38.84 -59.01,-38.67 -58.18,-38.44 -57.55,-38.09 -57.4,-37.74 -57.09,-37.45 -56.67,-36.85 -56.7,-36.43 -57.26,-36.14 -57.35,-35.72 -57.16,-35.51 -57.3,-35.19 -57.76,-34.89 -58.28,-34.68 -58.53,-34.3 -58.39,-34.19 -58.55,-33.66 -58.42,-33.11 -58.17,-32.96 -58.2,-32.47 -58.08,-32.89 -58.35,-33.26 -58.4,-33.91 -57.83,-34.48 -57.17,-34.45 -56.86,-34.68 -56.12,-34.91 -55.67,-34.78 -54.9,-34.93 -54.17,-34.67 -53.79,-34.38 -53.37,-33.74 -53.54,-33.62 -53.53,-33.17 -53.13,-32.74 -53.6,-32.4 -53.76,-32.06 -54.22,-31.86 -54.59,-31.49 -55.25,-31.23 -55.56,-30.88 -55.87,-31.07 -56.18,-30.63 -56.83,-30.11 -57.21,-30.28 -57.61,-30.19 -57.22,-29.78 -56.94,-29.59 -56.32,-28.85 -55.73,-28.2 -55.1,-27.87 -54.83,-27.55 -54.33,-27.42 -53.84,-27.12 -53.67,-26.23 -53.89,-25.67 -54.15,-25.52 -54.62,-25.58 -54.47,-25.22 -54.24,-24.05 -54.63,-23.81 -54.98,-23.97 -55.37,-23.99 -55.65,-22.81 -55.62,-22.67 -55.85,-22.31 -56.19,-22.28 -56.52,-22.1 -56.94,-22.27 -57.82,-22.14 -57.99,-22.05 -57.83,-21 -58.16,-20.16 -57.86,-19.98 -58.13,-19.74 -57.8,-19.08 -57.57,-18.28 -57.83,-17.51 -57.99,-17.51 -58.4,-17.23 -58.54,-16.33 -60.18,-16.27 -60.24,-15.48 -60.53,-15.14 -60.27,-15.09 -60.3,-14.62 -60.47,-14.18 -60.51,-13.79 -61.08,-13.49 -61.79,-13.53 -62.18,-13.13 -62.77,-13 -63.07,-12.67 -63.35,-12.68 -63.59,-12.52 -63.94,-12.53 -64.42,-12.44 -64.51,-12.25 -64.99,-11.98 -65.39,-11.25 -65.33,-10.89 -65.44,-10.45 -65.31,-10.25 -65.4,-9.71 -66.26,-9.83 -66.63,-9.93 -66.7,-9.55 -73.8,-7.1 -73.75,-7.34 -74,-7.56 -73.72,-7.78 -73.78,-7.94 -73.55,-8.35 -72.97,-8.99 -73.21,-9.41 -72.81,-9.41 -72.38,-9.51 -72.18,-10 -71.24,-9.97 -70.64,-9.48 -70.64,-11.01 -70.22,-11.05 -69.96,-10.93 -69.58,-10.95 -68.69,-12.5 -68.98,-12.88 -68.98,-13.5 -69.07,-13.68 -68.88,-14.2 -69.23,-14.6 -69.37,-14.96 -69.17,-15.24 -69.42,-15.6 -69.22,-16.15 -68.91,-16.26 -69.02,-16.64 -69.44,-17.09 -69.62,-17.2 -69.51,-17.51 -69.31,-17.94 -69.09,-18.05 -68.97,-18.97 -68.46,-19.43 -68.7,-19.72 -68.75,-20.46 -68.2,-21.3 -68.19,-21.62 -67.99,-22.06 -67.88,-22.82 -67.58,-22.89 -67.19,-22.82 -67.01,-23 -67.36,-24.03 -68.25,-24.39 -68.51,-24.63 -68.56,-24.84 -68.38,-25.09 -68.6,-25.49 -68.41,-26.15 -68.58,-26.52 -68.32,-26.88 -68.35,-27.03 -68.85,-27.15 -69.17,-27.92 -69.66,-28.41 -69.83,-29.1 -70.03,-29.32 -69.93,-29.77 -69.96,-30.36 -70.16,-30.44 -70.52,-31.15 -70.59,-31.57 -70.17,-32.47 -70.02,-33.27 -69.8,-33.4 -69.89,-33.73 -69.85,-34.22 -70.05,-34.3 -70.29,-34.73 -70.47,-35.33 -70.4,-36.06 -71.06,-36.52 -71.19,-36.84 -71.12,-37.11 -71.17,-37.76 -71.03,-38.04 -70.95,-38.74 -71.42,-39.05',
  ],
  patagonia: [
    '-73.02,-43.7 -73.22,-43.9 -73.27,-44.17 -72.66,-44.44 -72.74,-44.73 -73.36,-44.98 -73.55,-45.48 -74.04,-45.42 -74.16,-45.77 -75.07,-45.87 -74.92,-46.16 -75.66,-46.61 -75.15,-46.6 -75.01,-46.74 -74.15,-46.97 -74.16,-47.18 -74.65,-47.7 -74.58,-48.27 -74.34,-48.6 -74.33,-49.97 -74.78,-50.47 -75.09,-50.68 -74.81,-51.06 -73.9,-51.33 -73.97,-51.78 -73.52,-52.04 -73.83,-52.23 -74.3,-52.12 -74.01,-52.64 -73.34,-53.05 -72.64,-52.53 -71.81,-52.54 -72.45,-52.81 -72.89,-52.87 -73.05,-53.24 -72.55,-53.46 -72.46,-53.25 -71.39,-52.76 -71.4,-53.11 -71.85,-53.29 -72.31,-53.25 -72.17,-53.63 -71.3,-53.88 -71,-53.78 -70.95,-53.23 -70.8,-52.77 -69.56,-52.42 -69.24,-52.21 -68.44,-52.36 -69.03,-51.64 -69.24,-50.95 -68.94,-50.38 -68.15,-50.09 -67.78,-49.86 -67.68,-49.25 -67.47,-48.95 -67.03,-48.63 -66.39,-48.34 -65.81,-47.94 -65.93,-47.83 -65.74,-47.34 -66,-47.09 -66.78,-47.01 -67.56,-46.35 -67.56,-45.97 -66.94,-45.26 -66.59,-45.18 -66.19,-44.96 -65.64,-45.01 -65.65,-44.66 -65.36,-44.48 -65.24,-44.05 -65.28,-43.63 -64.99,-43.29 -64.43,-43.06 -65.03,-42.76 -64.65,-42.53 -64.32,-42.57 -64.13,-42.86 -63.69,-42.81 -63.6,-42.41 -63.8,-42.11 -64.1,-42.4 -64.42,-42.43 -64.9,-42.16 -65.06,-41.97 -65.02,-41.57 -65.13,-40.88 -64.85,-40.81 -63.77,-41.15 -62.96,-41.11 -62.45,-40.91 -65,-39.6 -68,-39 -71.42,-39.05 -71.54,-39.6 -71.72,-39.64 -71.7,-40.34 -71.93,-40.69 -71.87,-40.89 -71.91,-41.65 -71.76,-42.1 -72.12,-42.3 -72.15,-42.99 -71.78,-43.17 -71.9,-43.44 -71.74,-43.7 -73.02,-43.7',
    '-68.65,-54.85 -68.22,-54.82 -66.93,-54.92 -66.51,-55.03 -65.35,-54.88 -65.75,-54.65 -66.24,-54.53 -67.29,-54.05 -68.01,-53.56 -68.14,-53.32 -68.49,-53.26 -68.28,-52.98 -68.63,-52.65 -69.17,-52.67 -69.5,-52.49 -69.76,-52.73 -70.39,-53.03 -70.46,-53.21 -70.09,-53.42 -69.64,-53.33 -69.35,-53.48 -70.15,-53.76 -69.99,-54.11 -70.17,-54.38 -70.53,-53.63 -70.87,-53.88 -70.9,-54.34 -71.44,-54.62 -70.5,-54.81 -69.72,-54.71 -69.49,-54.86 -68.65,-54.85',
    '-74.48,-49.15 -74.57,-48.75 -74.79,-48.71 -75.18,-49.08 -75.09,-49.27 -75.31,-49.49 -75.3,-49.85 -74.59,-50.01 -74.48,-49.15',
    '-72.92,-53.48 -73.69,-53.43 -73.3,-53.94 -72.21,-53.81 -72.48,-53.59 -72.92,-53.48',
    '-69.7,-54.92 -69.98,-55.15 -69.41,-55.44 -69.3,-55.17 -68.89,-55.26 -68.87,-55.45 -68.29,-55.52 -68.28,-55.26 -68.9,-55.02 -69.7,-54.92',
    '-73.74,-44.39 -74.5,-44.47 -74.62,-44.65 -74.35,-44.91 -74.1,-45.33 -73.73,-45.12 -73.98,-44.49 -73.74,-44.39',
  ],
  brazilCoast: [
    '-46.62,-0.97 -46.62,-24.1 -45.97,-23.8 -45.42,-23.69 -44.95,-23.38 -44.67,-23.34 -44.64,-23.06 -44.15,-23.01 -43.87,-22.91 -43.53,-23.05 -42.96,-22.97 -42.04,-22.95 -41.98,-22.58 -41.71,-22.31 -41.12,-22.08 -40.99,-21.92 -41.05,-21.51 -40.79,-20.91 -40.4,-20.57 -40,-19.74 -39.84,-19.65 -39.7,-19.28 -39.74,-18.64 -39.65,-18.25 -39.49,-17.99 -39.15,-17.7 -39.22,-17.32 -39.13,-16.76 -38.88,-15.86 -39.06,-14.65 -38.94,-14.03 -39.09,-13.59 -38.84,-13.15 -38.79,-12.78 -38.24,-12.84 -37.69,-12.1 -37.41,-11.5 -36.94,-10.82 -36.4,-10.48 -35.76,-9.7 -35.34,-9.23 -35.16,-8.93 -34.83,-7.97 -34.88,-7.75 -34.81,-7.29 -34.99,-6.39 -35.1,-6.19 -35.24,-5.57 -35.55,-5.13 -35.98,-5.05 -36.59,-5.1 -37.17,-4.91 -37.3,-4.71 -37.63,-4.59 -38.05,-4.22 -38.48,-3.72 -38.69,-3.65 -39.01,-3.39 -39.96,-2.86 -40.47,-2.8 -41.32,-2.94 -41.88,-2.75 -42.25,-2.79 -42.94,-2.47 -43.38,-2.38 -43.46,-2.5 -43.93,-2.58 -44.31,-2.54 -44.44,-2.94 -44.72,-3.14 -44.52,-2.41 -44.38,-2.37 -44.65,-1.75 -45.08,-1.47 -45.28,-1.7 -45.46,-1.36 -45.64,-1.35 -46.22,-1.03 -46.62,-0.97',
  ],
  brazilInterior: [
    '-69.97,-4.24 -70.24,-4.3 -70.4,-4.15 -70.8,-4.17 -70.97,-4.35 -71.84,-4.5 -72.7,-5.07 -72.89,-5.12 -72.98,-5.63 -73.24,-6.1 -73.14,-6.47 -73.76,-6.91 -73.8,-7.1 -66.7,-9.55 -66.63,-9.93 -66.26,-9.83 -65.4,-9.71 -65.31,-10.25 -65.44,-10.45 -65.33,-10.89 -65.39,-11.25 -64.99,-11.98 -64.51,-12.25 -64.42,-12.44 -63.94,-12.53 -63.59,-12.52 -63.35,-12.68 -63.07,-12.67 -62.77,-13 -62.18,-13.13 -61.79,-13.53 -61.08,-13.49 -60.51,-13.79 -60.47,-14.18 -60.3,-14.62 -60.27,-15.09 -60.53,-15.14 -60.24,-15.48 -60.18,-16.27 -58.54,-16.33 -58.4,-17.23 -57.99,-17.51 -57.83,-17.51 -57.57,-18.28 -57.8,-19.08 -58.13,-19.74 -57.86,-19.98 -58.16,-20.16 -57.83,-21 -57.99,-22.05 -57.82,-22.14 -56.94,-22.27 -56.52,-22.1 -56.19,-22.28 -55.85,-22.31 -55.62,-22.67 -55.65,-22.81 -55.37,-23.99 -54.98,-23.97 -54.63,-23.81 -54.24,-24.05 -54.47,-25.22 -54.62,-25.58 -54.15,-25.52 -53.89,-25.67 -53.67,-26.23 -53.84,-27.12 -54.33,-27.42 -54.83,-27.55 -55.1,-27.87 -55.73,-28.2 -56.32,-28.85 -56.94,-29.59 -57.22,-29.78 -57.61,-30.19 -57.21,-30.28 -56.83,-30.11 -56.18,-30.63 -55.87,-31.07 -55.56,-30.88 -55.25,-31.23 -54.59,-31.49 -54.22,-31.86 -53.76,-32.06 -53.6,-32.4 -53.13,-32.74 -53.53,-33.17 -53.54,-33.62 -53.37,-33.74 -52.65,-33.14 -52.34,-32.44 -52.13,-32.17 -52.19,-31.89 -51.97,-31.38 -51.46,-31.05 -51.36,-30.67 -51.16,-30.36 -50.72,-30.43 -50.69,-30.7 -51.16,-31.12 -51.15,-31.48 -50.62,-30.9 -50.3,-30.43 -50.03,-29.8 -49.75,-29.36 -49.27,-28.87 -48.8,-28.58 -48.62,-28.08 -48.64,-27.56 -48.55,-27.2 -48.68,-26.7 -48.55,-25.82 -48.19,-25.31 -47.88,-25 -46.62,-24.1 -46.62,-0.97 -46.81,-0.78 -47.4,-0.63 -48.12,-0.74 -48.45,-1.15 -48.45,-1.52 -48.71,-1.49 -48.99,-1.83 -49.31,-1.73 -49.72,-1.93 -50,-1.83 -50.4,-2.02 -50.69,-1.76 -50.92,-1.12 -51.3,-1.22 -51.95,-1.59 -52.2,-1.64 -51.72,-1.02 -51.7,-0.76 -51.4,-0.39 -51.28,-0.09 -50.82,0.17 -50.29,0.84 -49.9,1.16 -49.96,1.66 -50.46,1.83 -50.66,2.13 -51.05,3.28 -51.08,3.67 -51.22,4.09 -51.46,4.31 -51.99,3.7 -52.7,2.36 -52.96,2.18 -53.51,2.25 -53.77,2.35 -54.13,2.12 -54.52,2.25 -55.01,2.59 -55.39,2.44 -55.73,2.41 -55.94,2.52 -56.13,2.3 -55.92,2.04 -56.02,1.84 -56.48,1.94 -56.84,1.88 -57.12,2.01 -57.41,1.91 -57.59,1.7 -58.34,1.59 -58.51,1.28 -58.86,1.2 -59.23,1.38 -59.76,1.9 -59.76,2.27 -59.99,2.69 -59.97,2.99 -59.83,3.35 -59.85,3.59 -59.55,3.93 -59.83,4.48 -60.11,4.51 -59.99,5.08 -60.14,5.24 -60.74,5.2 -60.6,4.99 -61,4.54 -61.28,4.52 -61.55,4.29 -62.15,4.1 -62.41,4.16 -62.71,4.02 -62.76,3.67 -62.97,3.59 -63.29,3.92 -64.02,3.93 -64.26,4.14 -64.58,4.14 -64.57,3.9 -64.22,3.59 -64.22,3.2 -63.92,2.45 -63.39,2.41 -63.39,2.22 -64.04,1.9 -64.11,1.62 -64.49,1.45 -64.73,1.25 -65.1,1.11 -65.36,0.87 -65.68,0.98 -66.06,0.79 -66.43,0.82 -66.88,1.22 -67.09,1.21 -67.09,1.62 -67.35,2.09 -67.5,2.11 -67.82,1.79 -68.18,1.72 -69.85,1.71 -69.85,1.06 -69.36,1.06 -69.16,0.86 -69.17,0.64 -69.47,0.73 -70.05,0.58 -70.07,-0.14 -69.67,-0.48 -69.4,-1.19 -69.67,-2.67 -69.97,-4.24',
    '-49.63,-0.23 -50.25,-0.12 -50.65,-0.27 -50.77,-0.65 -50.76,-1.24 -50.51,-1.79 -50.01,-1.71 -49.59,-1.71 -49.51,-1.51 -49.23,-1.6 -48.93,-1.48 -48.54,-0.8 -48.38,-0.35 -48.59,-0.23 -49.12,-0.16 -49.63,-0.23',
    '-51.83,-1.43 -51.28,-1.02 -51.16,-0.67 -51.25,-0.54 -51.55,-0.65 -51.83,-1.43',
  ],
  axisEurope: [
    '7.2,53.28 6.82,53.44 6.06,53.41 4.68,52.81 4.48,52.31 3.59,51.45 4.23,51.39 3.35,51.38 2.52,51.1 1.91,50.99 1.58,50.74 1.55,50.29 1.25,50 0.19,49.7 0.28,49.46 -0.16,49.3 -1.14,49.39 -1.26,49.68 -1.86,49.68 -1.58,49.2 -1.44,48.64 -2.45,48.65 -2.69,48.54 -3.23,48.84 -4.72,48.54 -4.39,48.37 -4.63,48.09 -4.31,47.82 -3.9,47.84 -3.16,47.69 -2.02,47.04 -2.06,46.81 -1.79,46.51 -1.15,46.31 -1.07,45.81 -1.25,44.56 -1.48,43.56 -1.75,43.32 -1.29,43.06 -0.3,42.83 -0.04,42.69 0.63,42.69 0.7,42.85 1.71,42.6 2.03,42.35 2.57,42.35 3.09,42.59 3.05,42.92 3.26,43.19 4.05,43.59 4.63,43.39 5.06,43.44 5.41,43.23 6.12,43.07 6.49,43.17 7.18,43.66 7.49,43.77 8.08,43.92 8.77,44.42 9.29,44.32 10.05,44.02 10.71,42.94 11.17,42.54 11.64,42.29 12.63,41.47 13.09,41.24 13.73,41.24 14.1,40.83 14.46,40.63 14.77,40.67 14.95,40.24 15.69,39.99 16.02,39.35 16.2,38.76 15.97,38.71 15.72,37.94 16.06,37.94 16.55,38.41 16.56,38.71 17.17,39 17.11,39.38 16.6,39.64 16.53,39.86 16.93,40.46 17.87,40.28 18.08,39.94 18.49,40.1 17.95,40.66 17.1,41.06 16.01,41.44 15.96,41.94 15.17,41.93 14.87,42.05 14.01,42.69 13.56,43.57 12.69,43.99 12.4,44.22 12.25,44.72 12.52,44.97 12.23,45.24 12.27,45.45 13.03,45.64 13.21,45.77 13.72,45.59 13.58,45.52 13.63,45.11 13.97,44.84 14.39,45.34 14.85,45.08 14.9,44.71 15.27,44.38 15.12,44.26 15.94,43.66 16.9,43.39 17.59,42.94 17.67,42.9 18.52,42.43 19.34,41.87 19.58,41.79 19.44,41.42 19.4,40.28 19.85,40.04 20,39.71 20.3,39.33 20.78,39.01 20.78,38.81 21.11,38.38 21.47,38.32 22.42,38.44 23.12,38.07 22.8,37.98 21.82,38.33 21.4,38.2 21.15,37.92 21.57,37.54 21.58,37.08 21.89,36.74 22.08,37.03 22.61,36.78 23.07,36.77 22.77,37.39 23.16,37.33 23.19,37.96 23.58,38.01 24.06,37.71 23.97,38.28 23.25,38.66 22.77,38.8 22.97,39.03 22.92,39.63 22.59,40.04 22.63,40.5 23.31,40.22 23.66,40.22 23.88,40.54 24.38,40.91 24.79,40.86 25.1,40.99 26.11,40.75 26.33,41.24 26.62,41.4 26.32,41.72 26.62,41.96 27.29,42.08 27.53,41.92 27.98,42.05 27.48,42.47 27.89,42.75 27.93,43.19 28.47,43.39 28.59,43.74 28.65,44.3 29.05,44.76 29.56,44.84 29.71,45.26 29.6,45.68 30.22,45.87 30.8,46.55 31.97,46.71 32.04,46.26 32.48,46.08 33.2,46.18 33.59,46.1 33.66,45.95 32.51,45.4 32.92,45.35 33.56,45.1 33.45,44.55 33.91,44.39 34.72,44.81 35.09,44.8 35.47,45.1 35.87,45.01 36.39,45.07 36.58,45.39 36.17,45.45 35.37,45.35 35,45.73 34.85,46.19 35.83,46.62 36.28,46.66 37.34,46.92 37.54,47.07 38.21,47.09 38.48,47.18 39.29,47.11 37.97,46.62 38.18,46.09 37.93,46 37.61,45.56 37.65,45.38 36.94,45.29 37.41,44.74 38,44.57 38.7,44.5 39.9,44.1 42.9,43.4 44.4,43.2 45.2,43.9 45.7,45.2 45.6,46.6 44.4,48.1 44.45,48.75 43,49.5 41.2,49.8 39.6,50.6 39.2,51.6 38.4,51.9 37.4,52.6 36.4,53.6 34.7,54.2 35.6,55.5 34.5,56.35 33.4,55.9 32.6,56.6 31.2,57.2 31.6,57.9 31.4,58.6 31.3,59.5 29.15,60 28.95,59.83 28.01,59.72 28.01,59.48 26.97,59.45 25.51,59.64 25.44,59.52 24.38,59.47 23.49,59.2 23.51,58.66 23.77,58.36 24.53,58.35 24.32,57.87 24.4,57.33 23.65,56.97 22.55,57.72 21.73,57.57 21.35,57.02 21.07,56.82 21.05,56.07 21.24,55.26 21.19,54.94 20.59,54.98 20.96,55.28 20.9,55.29 20.52,54.99 19.97,54.92 19.6,54.46 18.98,54.35 18.67,54.43 18.32,54.84 17.26,54.73 16.56,54.55 16.19,54.29 14.21,53.95 14.21,53.87 14.26,53.73 13.87,53.85 13.03,54.41 12.58,54.47 12.11,54.17 11.4,53.94 10.36,54.44 9.74,54.83 9.59,55.49 10.18,55.87 10.32,56.21 10.86,56.3 10.85,56.52 10.28,56.62 10.3,57 10.54,57.45 9.96,57.58 9.55,57.23 8.62,57.11 8.16,56.61 8.13,55.6 8.62,55.42 8.67,54.9 8.96,54.54 8.9,53.84 8.54,53.56 8.01,53.69 7.29,53.68 7.2,53.28/9.52,47.52 9.61,47.11 10,46.89 10.45,46.86 9.94,46.36 9.25,46.29 8.95,45.83 8.46,46.25 7.99,46.02 7.02,45.93 6.76,46.42 6.06,46.43 7,47.32 7.62,47.59 8.2,47.61 8.62,47.77 9.52,47.52',
    '23.85,35.54 23.56,35.3 24.46,35.16 24.8,34.93 25.75,35.14 25.48,35.31 24.72,35.42 24.31,35.36 24.17,35.6 23.85,35.54',
    '15.58,38.22 14.85,38.17 14.51,38.05 13.68,38 13.35,38.18 12.44,37.82 13.91,37.1 14.14,37.1 14.5,36.8 15.11,36.69 15.29,37.01 15.1,37.46 15.58,38.22',
    '9.63,40.88 9.28,41.2 8.19,40.65 8.47,40.29 8.42,39.21 8.88,38.91 9.06,39.24 9.56,39.17 9.81,40.5 9.63,40.88',
    '9.48,42.81 8.71,42.55 8.81,41.59 9.19,41.38 9.55,42.13 9.48,42.81',
    '12.57,55.79 12.22,56.12 10.98,55.72 11.29,55.2 11.65,55.19 12.05,54.82 12.22,55.47 12.57,55.79',
    '20.62,69.04 22,68.52 22.78,68.39 23.64,67.95 23.47,67.45 23.99,66.81 23.7,66.48 24.16,65.81 25.35,65.48 25.37,65.01 24.56,64.8 24.28,64.52 23.25,63.9 22.24,63.44 21.1,62.62 21.26,61.99 21.61,61.59 21.36,60.97 21.44,60.6 22.58,60.36 22.79,60.08 23.72,59.97 25.16,60.19 25.66,60.33 27.24,60.54 27.8,60.54 28.65,60.61 28.64,60.38 29.5,60.3 32.6,60.75 34.9,61 35.4,62.2 34.4,63 32.3,63.6 31.6,65 30.4,66.6 31.6,67.5 31.6,69.7 30.89,69.74 29.6,69.98 30.94,70.27 29.1,70.86 27.6,71.09 25.77,70.85 24.66,71 24.42,70.7 23.05,70.1 22.68,70.37 21.4,70.17 21.16,69.89 20.07,69.88 19.2,69.75 18.99,69.56 18.29,69.48 18.1,69.16 17.39,68.8 16.65,68.63 16.06,68.2 14.8,67.81 14.75,67.5 13.1,66.54 12.98,66.02 12.27,65.57 12.16,65.18 11.35,64.91 11.23,64.68 10.57,64.42 9.71,63.86 9.7,63.62 8.4,63.54 8.1,63.09 7.01,62.96 7.28,62.6 6.35,62.61 5.53,62.31 4.93,61.71 5.05,60.71 5.24,60.57 5.12,59.83 5.3,59.64 5.13,59.23 5.85,59.35 5.85,58.96 5.52,58.73 5.71,58.52 7,58.02 8.17,58.15 9.62,58.95 10.83,59.18 11.37,59.1 11.8,59.29 11.68,59.59 12.49,60.11 12.59,60.45 12.29,61 12.88,61.35 12.16,61.72 12.3,62.29 12.11,62.59 12.22,63 12,63.29 12.66,63.94 13.3,64.07 13.96,64.01 14.08,64.46 13.65,64.58 14.48,65.3 14.54,66.13 15.48,66.31 15.42,66.49 16.4,67.05 16.13,67.43 17.32,68.1 17.92,67.96 18.38,68.56 19.97,68.36 20.62,69.04',
    '11.5,33.18 11.2,33.25 11.08,33.56 10.72,33.51 10.16,33.85 10.05,34.06 10.2,34.35 10.53,34.54 11.12,35.24 11,35.63 10.59,35.89 10.53,36.32 11.13,36.87 11.05,37.07 10.57,36.88 10.2,37.21 9.69,37.34 9.14,37.19 8.58,36.94 8.23,36.55 8.35,36.37 8.25,35.87 8.39,35.2 8.25,34.73 7.51,34.08 7.5,33.83 7.76,33.23 8.21,32.93 8.33,32.54 9.04,32.07 9.52,30.23 9.31,30.12 9.67,29.57 9.84,28.97 9.82,28.56 9.92,27.79 9.75,27.33 9.89,26.85 9.86,26.55 9.49,26.33 9.45,26.07 10,25.33 10.03,25.05 10.26,24.59 10.69,24.55 11.54,24.29 11.97,23.52 13.48,23.18 14.23,22.62 15.98,23.45 18.23,22.34 19.67,21.63 21.58,20.68 23.98,19.5 23.98,20 24.98,20 24.98,22 24.98,23.57 24.98,26.04 24.98,27.61 24.98,29 27.2,29.5 28.9,30.4 28.92,30.88 28.51,31.05 27.97,31.1 27.25,31.38 25.89,31.62 25.38,31.51 25.15,31.65 25.03,31.88 24.68,32.02 24.13,32.01 23.8,32.16 23.29,32.21 23.09,32.62 22.19,32.92 21.64,32.94 20.62,32.58 20.12,32.22 19.93,31.82 20.15,31.08 19.71,30.49 19.29,30.29 18.94,30.29 18.19,30.78 17.35,31.08 16.78,31.21 16.12,31.26 15.71,31.43 15.5,31.66 15.36,32.16 15.18,32.39 14.51,32.51 14.24,32.68 13.28,32.91 12.75,32.8 12.28,32.86 11.5,33.18',
  ],
  japanPerimeter: [
    '117.4,49.6 120,53.4 123.5,53.6 127.6,50 131,47.9 135,48.5 133.2,45 131.2,43.4 130.6,42.4 133.5,40.5 139,45.2 141.4,46.2 141.6,50 145,50 150,49 156.9,51 157,49 172,30 168.5,21 175,10 176,2 174,-3 165,-6 162.3,-9.8 157,-9.4 152,-6.8 147.4,-7.3 144.5,-5.6 141,-5.4 138,-6.8 131,-9 127.4,-9.8 120,-11 112,-9.6 104,-7.6 98,-3 94.4,5.8 92,11 93.6,15.5 92.3,20.7 94.4,24 97.4,27.6 98.7,25 99.6,22.2 102.2,22.5 105.2,23.3 108,21.6 111.5,20.9 112.6,23.4 114.5,23.9 117.2,24.1 119.6,26.4 120.8,28.2 119.6,30.2 116,30 113.2,29.6 112,31.2 114.2,32.4 115.6,34.6 112.5,34.9 110.7,35.6 110.8,38.6 108.4,40.4 110.5,42.4 113.4,44.8 117,46.6 119.8,46.8 118,48 117.4,49.6',
  ],
  japanOccupied: [
    '130.76,42.67 131.2,43.4 133.2,45 135,48.5 131,47.9 127.6,50 123.5,53.6 120,53.4 117.4,49.6 118,48 119.8,46.8 117,46.6 113.4,44.8 110.5,42.4 108.4,40.4 110.8,38.6 110.7,35.6 112.5,34.9 115.6,34.6 114.2,32.4 112,31.2 113.2,29.6 116,30 119.6,30.2 120.8,28.2 121.6,28.37 121.72,29.26 121.94,29.89 121.16,30.3 121,30.56 121.88,30.92 121.35,31.86 121.4,32.37 120.85,32.66 120.87,33.02 120.2,34.33 119.58,34.58 119.22,35.01 120.06,35.86 120.99,36.6 121.93,36.96 122.52,36.95 122.6,37.43 121.64,37.46 120.75,37.83 119.45,37.13 118.95,37.33 118.94,38.04 118.02,38.18 117.56,38.63 117.79,39.13 118.91,39.17 119.59,39.9 120.48,40.23 121.18,40.9 121.86,40.84 122.28,40.54 121.52,39.64 122.34,39.37 123.35,39.76 124.56,39.79 125.36,39.53 125.07,38.56 124.69,38.13 126.37,37.88 126.75,37.19 126.22,36.87 126.55,36.48 126.72,35.77 126.29,35.15 126.51,34.35 127.72,34.96 129.21,35.18 129.56,35.95 129.34,37.28 128.38,38.62 127.4,39.21 127.57,39.78 128.3,40.04 129.71,40.86 129.76,41.71 130.76,42.67',
    '119.72,26.58 119.6,26.4 117.2,24.1 114.5,23.9 112.6,23.4 111.94,21.85 112.59,21.78 113.01,22.12 113.9,22.43 114.27,22.3 114.65,22.76 115.5,22.72 116.47,22.95 116.54,23.18 118.56,24.58 119.03,25.22 119.54,25.59 119.88,26.33 119.72,26.58',
    '108.23,21.55 108,21.6 105.2,23.3 102.2,22.5 99.6,22.2 98.7,25 97.4,27.6 94.4,24 92.34,20.77 92.74,20.56 93,20.08 93.36,20.06 94,19.44 94.07,18.89 94.43,18.2 94.59,17.57 94.21,16.13 94.59,16.29 94.94,15.82 95.39,15.72 95.76,16.17 96.62,16.56 97.18,17.06 97.62,16.54 97.81,14.86 98.25,13.73 98.58,13.16 98.74,11.59 98.68,10.99 98.47,10.68 98.7,10.19 98.37,9.29 98.24,8.42 98.58,8.34 99.72,7.11 100.12,6.44 100.62,4.65 100.72,3.97 101.3,3.25 101.3,2.89 102.73,1.86 103.7,1.45 104.29,1.48 103.81,2.58 103.44,2.93 103.36,3.77 103.42,4.85 102.98,5.53 102.34,6.17 101.8,6.48 101.5,6.87 101.02,6.86 100.59,7.18 100.28,8.27 99.96,8.67 99.72,9.31 99.39,9.21 99.16,9.73 99.17,10.32 99.49,10.89 99.63,11.46 99.99,12.17 100.02,13.35 100.96,13.43 100.86,12.72 101.72,12.69 102.76,12.01 103.13,11.46 103.15,10.91 103.53,10.61 104.26,10.54 105.03,10.07 104.85,9.61 104.82,8.8 105.32,8.8 105.5,9.09 106.57,9.64 106.81,10.43 107.26,10.4 108.27,10.93 109.2,11.73 109.3,13.86 108.82,15.38 108.03,16.33 107.18,16.9 106.48,17.72 106.5,17.95 105.89,18.5 105.62,18.97 105.98,19.94 106.52,20.29 106.68,20.96 107.35,21.06 107.41,21.29 108.23,21.55',
    '124.92,-8.94 124.04,-9.34 123.59,-9.97 123.86,-10.34 124.43,-10.15 125.41,-9.28 126.92,-8.71 126.62,-8.46 125.8,-8.49 125.18,-8.65 124.92,-8.94',
    '121.01,22.62 121.3,22.97 121.93,24.97 121.59,25.28 121.04,25.03 120.16,23.71 120.07,23.15 120.58,22.36 121.01,22.62',
    '143.99,50 142.15,50 141.87,48.75 142.18,48.01 141.83,46.45 142.58,46.7 143.28,46.56 143.01,47.22 142.56,47.74 142.57,48.07 143.1,49.2 144.27,49.31 143.99,50',
    '121.1,18.61 120.6,18.51 120.36,17.64 120.41,16.96 120.16,16.05 119.83,16.33 120.08,14.85 120.89,14.72 120.62,14.19 121.2,13.64 121.78,13.94 122.41,13.49 122.6,13.91 123.16,13.44 123.31,13.04 124.06,12.57 124.14,13.04 123.23,13.75 122.86,14.25 122.49,14.32 121.8,14.11 121.7,14.74 121.39,15.32 121.6,15.93 122.14,16.18 122.52,17.13 122.15,17.76 122.3,18.4 121.85,18.3 121.1,18.61',
    '117.31,8.44 118.44,9.26 118.78,9.92 119.19,10.06 119.68,10.55 119.53,10.95 118.12,9.35 117.35,8.71 117.31,8.44',
    '122.5,11.62 122.1,11.64 121.96,10.87 122.2,10.62 122.77,10.82 123.16,11.54 122.5,11.62',
    '123.13,9.06 123.31,9.36 123.16,9.86 123.57,10.78 122.98,10.89 122.86,10.09 122.47,9.96 122.56,9.48 123.13,9.06',
    '125.24,12.53 124.3,12.57 124.39,12.24 124.88,11.78 125.23,11.15 125.63,11.13 125.24,12.53',
    '120.7,13.48 120.51,13.26 120.92,12.51 121.24,12.22 121.54,12.64 121.52,13.13 121.2,13.43 120.7,13.48',
    '126.01,9.32 124.87,8.97 124.73,8.56 124.23,8.27 123.44,8.7 122.91,8.16 122.34,8.03 121.93,7.2 122.18,7 122.5,7.67 123.39,7.41 123.49,7.81 124.21,7.4 123.99,6.99 124.08,6.4 124.64,6 125.46,5.66 125.67,5.98 125.4,6.8 125.82,7.33 126.08,6.73 126.58,7.25 126.32,8.85 126.01,9.32',
    '151.92,-4.3 151.55,-4.35 151.67,-4.88 151.33,-4.96 150.95,-5.42 150.3,-5.54 148.35,-5.54 148.4,-5.76 149.65,-6.29 150.43,-6.28 151.23,-5.92 151.51,-5.55 152.14,-5.36 152.01,-5 152.4,-4.73 152.41,-4.34 151.92,-4.3',
    '140.97,-2.61 140.62,-2.45 139.79,-2.35 138.65,-1.79 137.81,-1.48 137.12,-1.84 136.84,-2.2 136.39,-2.27 136.24,-2.58 135.49,-3.34 135.04,-3.33 134.16,-2.19 134.26,-1.36 133.98,-0.74 133.47,-0.73 132.63,-0.36 132.13,-0.45 131.26,-0.85 131.29,-1.39 131.93,-1.56 132.31,-2.24 132.96,-2.27 133.92,-2.1 133.61,-2.55 133.19,-2.44 132.35,-2.97 132.75,-3.29 132.97,-4.09 133.25,-4.06 133.65,-3.36 134.15,-3.8 135.2,-4.45 135.98,-4.53 137.09,-4.92 137.76,-5.26 138.25,-5.69 138.59,-6.52 141,-5.4 144.5,-5.6 147.04,-7.09 147.12,-6.72 147.85,-6.66 147.8,-6.31 147.38,-5.95 147.03,-5.92 145.85,-5.47 145.77,-4.82 144.48,-3.82 144.02,-3.78 143.51,-3.43 142.21,-3.08 140.97,-2.61',
    '109.63,2.03 109.08,1.5 108.91,0.79 108.95,0.36 109.26,0.03 109.16,-0.49 109.79,-1.01 110.02,-1.4 110.23,-2.92 111.04,-3.06 111.82,-3.06 112.29,-3.32 113.53,-3.18 114.54,-3.49 114.69,-4.17 115.96,-3.59 116.57,-2.3 116.42,-2.05 116.55,-1.47 117.56,-0.77 117.52,0.24 117.75,0.73 118.99,0.98 117.87,1.97 118.07,2.32 117.17,3.59 117.63,3.64 117.47,4.08 118.56,4.5 118.19,4.83 119.13,5.1 119.22,5.41 118.6,5.59 117.29,6.68 116.5,6.52 115.52,5.05 115,5.02 114.3,4.61 113.05,3.21 111.73,2.85 111.24,2.44 111.15,1.74 110.94,1.52 109.99,1.72 109.63,2.03',
    '143.82,44.12 142.7,44.82 141.94,45.51 141.58,45.16 141.78,44.72 141.3,43.2 140.78,43.22 139.89,42.65 139.82,42.39 140.39,41.52 140.66,41.82 140.32,42.33 140.99,42.34 141.85,42.58 143.24,42 143.97,42.88 145.35,43.18 145.1,43.77 143.82,44.12',
    '131.18,33.6 130.95,33.87 129.58,33.24 130.64,32.62 130.19,32.09 130.59,31.18 131.34,31.41 131.73,32.59 131.98,32.84 131.58,33.65 131.18,33.6',
    '134.36,34.26 133.58,34.02 132.78,33.99 132.37,33.51 132.5,32.92 132.98,32.84 133.29,33.36 133.63,33.51 134.18,33.25 134.74,33.82 134.36,34.26',
    '141.23,41.37 141.12,40.88 140.28,40.85 139.92,40.6 140.05,39.46 139.4,38.14 138.89,37.84 138.32,37.22 137.34,36.77 136.7,36.74 135.68,35.5 135.17,35.75 134.21,35.54 132.92,35.51 131.35,34.41 131.74,34.05 133.14,34.3 134.74,34.77 135.45,33.55 135.92,33.56 136.33,34.18 136.85,34.32 136.89,34.81 138.19,34.6 138.58,35.09 138.98,34.7 139.25,35.28 139.8,34.96 140.42,35.27 140.87,35.73 140.63,36.5 140.97,37 140.93,37.95 141.47,38.4 141.9,39.11 141.98,39.84 141.46,40.61 141.23,41.37',
    '106.05,-1.67 105.59,-1.53 105.13,-2.04 105.79,-2.18 106,-2.82 106.55,-3.06 106.68,-2.7 106.37,-2.46 106.05,-1.67',
    '96.49,5.23 95.4,5.63 95.21,5.28 95.5,4.76 96.45,3.82 96.97,3.58 97.59,2.85 97.7,2.36 98.56,1.9 98.8,1.5 99.16,0.35 99.6,0.1 100.31,-0.83 100.86,-1.93 100.85,-2.14 101.58,-3.17 102.13,-3.6 102.92,-4.47 103.83,-5.08 104.6,-5.9 105.35,-5.55 105.82,-5.68 105.89,-5.01 105.84,-3.61 106.04,-3.11 105.4,-2.38 104.67,-2.39 104.36,-1.04 103.72,-0.89 103.43,-0.19 103.79,0.05 103.48,0.48 103.07,0.49 102.47,0.78 101.79,1.62 101.48,1.69 101.05,2.26 100.46,2.26 99.73,3.18 98.31,4.09 98.25,4.42 97.55,5.21 96.49,5.23',
    '122.78,-8.61 121.97,-8.45 121.45,-8.58 120.61,-8.24 119.92,-8.44 119.81,-8.7 121.04,-8.93 121.65,-8.9 122.78,-8.61',
    '118.24,-8.32 116.84,-8.53 117.06,-9.1 118.19,-8.84 119.01,-8.75 118.99,-8.34 118.24,-8.32',
    '124.89,1 125.23,1.5 124.99,1.7 124.27,1.02 123.85,0.84 122.89,0.85 122.44,1.02 121.59,1.07 120.91,1.29 120.52,0.82 120.27,0.97 119.81,0.24 119.77,-0.48 119.31,-1.41 119.32,-1.93 119.09,-2.48 118.78,-2.76 119,-3.54 119.42,-3.47 119.62,-4.03 119.38,-5.42 119.72,-5.69 120.31,-5.54 120.44,-3.71 120.25,-3.05 120.65,-2.67 121.05,-2.75 120.91,-3.56 121.62,-4.09 121.49,-4.58 121.92,-4.85 122.21,-4.5 122.9,-4.35 122.88,-4.11 122.25,-3.62 122.4,-3.2 121.85,-2.33 121.72,-1.86 122.51,-1.35 122.89,-0.75 121.52,-0.86 121.03,-1.41 120.67,-1.37 120.1,-0.65 120.01,-0.2 120.35,0.45 123.08,0.49 123.75,0.31 124.43,0.47 124.89,1',
    '107.37,-6.01 106.83,-6.1 106.08,-5.91 105.48,-6.78 106.52,-7.05 106.63,-7.42 107.29,-7.47 107.92,-7.72 108.74,-7.67 110.04,-7.89 110.61,-8.15 112.68,-8.41 113.25,-8.29 114.58,-8.77 114.39,-8.4 114.44,-7.9 114.07,-7.63 113.25,-7.72 112.8,-7.55 112.54,-6.93 110.74,-6.47 110.43,-6.95 108.68,-6.79 108.3,-6.26 107.67,-6.22 107.37,-6.01',
    '127.73,0.85 128.01,1.7 127.63,1.84 127.42,1.25 127.56,0.49 128.69,0.36 128.3,0.88 128.7,1.11 128.42,1.52 127.73,0.85',
    '129.76,-2.87 129.43,-2.79 128.2,-2.87 128.42,-3.42 128.97,-3.33 129.47,-3.45 129.84,-3.33 130.81,-3.86 130.86,-3.57 130.38,-2.99 129.76,-2.87',
    '110.89,19.99 110.17,20.05 109.22,19.84 108.69,19.34 108.7,18.54 109.52,18.22 110.45,18.75 110.57,19.17 111.01,19.66 110.89,19.99',
  ],
  ussr: [
    '180,68.98 178.85,69.39 176.92,69.65 176.11,69.86 173.28,69.82 172.56,69.97 170.49,70.11 170.58,69.58 171,69.05 170.54,68.83 169.61,68.79 169.31,69.08 168.3,69.27 167.63,69.74 166.82,69.5 164.51,69.61 164.16,69.72 162.38,69.65 161.54,69.38 159.83,69.78 160.01,70.31 159.35,70.79 158.04,71.04 155.9,71.1 153.79,70.88 152.51,70.83 151.58,71.29 150.6,71.52 149.5,72.16 148.4,72.31 146.59,72.3 145.49,72.54 143.52,72.7 142.06,72.72 139.6,72.5 139.85,72.15 139.7,71.7 138.12,71.57 137.32,71.36 135.88,71.63 134.1,71.38 133.43,71.49 132.56,71.9 131.56,70.9 131.16,70.74 129.76,71.12 128.36,72.09 129.41,72.32 128.89,73.19 127.74,73.48 125.62,73.52 124.39,73.75 123.31,73.53 123.62,73.19 123.16,72.95 119.75,72.98 118.43,73.25 118.45,73.59 115.34,73.7 114.06,73.58 112.15,73.71 110.26,74.02 109.86,73.47 107.75,73.17 106.48,73.14 107.27,73.62 108.2,73.69 109.84,74.32 111.87,74.74 113.61,75.29 113.87,75.86 112.62,76.38 111.11,76.72 108.03,76.72 107.43,76.93 105.71,77 104.91,77.17 105.89,77.49 104.01,77.73 103.13,77.63 100.99,76.99 101.1,76.7 100.32,76.48 98.81,76.48 98.66,76.24 96.88,75.93 95.92,76.11 94.58,76.15 93.55,75.85 90.18,75.59 87.67,75.13 86.65,74.68 86.59,73.89 83.54,73.67 80.58,73.57 80.51,73.09 80.83,72.49 82.18,72.24 82.65,71.93 83.57,71.59 83.15,71.1 83.74,70.55 83.03,70.58 82.87,70.95 82.32,71.26 82.92,71.42 82.99,71.75 81.51,71.75 80.76,72.09 79.42,72.38 78.48,72.39 76.03,71.91 76.31,71.6 77.48,71.31 76.11,71.22 75.33,71.34 75.25,71.81 75.74,72.3 73.67,71.85 73.09,71.44 74.31,70.65 73.56,69.71 73.78,69.2 74.81,69.09 76,69.24 77.65,68.9 78,68.26 77.17,67.78 77.24,68.47 76.46,68.98 74.58,68.75 74.39,68.42 74.77,67.77 74.07,67.41 73.79,67 72.42,66.56 71.92,66.25 70.34,66.34 69.19,66.58 69.88,66.85 70.94,66.55 71.55,66.76 72.59,67.59 73.15,67.87 73.14,68.18 73.55,68.57 72.81,68.82 72.53,69.08 72.53,70.17 72.73,70.82 72.58,71.15 71.91,71.55 72.62,72.08 72.81,72.69 71.5,72.91 69.65,72.9 69.04,72.67 68.27,71.68 66.92,71.28 66.67,70.9 67.28,70.74 66.93,70.01 67.06,69.69 68.01,69.48 68.54,68.97 69.14,68.95 68.5,68.35 67.73,68.51 67,68.87 66.42,68.95 63.36,69.68 61.02,69.85 60.17,69.59 60.93,68.99 59.9,68.42 58.92,69 57.13,68.55 56.04,68.65 54.56,68.27 53.97,68.23 53.8,69 52.55,68.59 50.84,68.35 48.88,67.73 47.87,67.58 47.71,67.05 46.69,66.83 45.99,66.85 44.94,67.48 45.53,67.76 46.69,67.85 45.89,68.48 44.05,68.55 44.23,68 43.78,67.25 44.29,67.1 44.49,66.67 44.1,66.24 42.21,66.52 41.48,66.12 40.69,65.96 39.82,65.6 39.8,65.35 40.28,65 39.76,64.58 38.01,64.88 37.53,65.11 36.88,65.17 36.53,64.85 37.18,64.41 37.95,64.32 38.07,64.03 37.44,63.81 36.36,64 35.65,64.38 34.87,64.56 34.8,64.99 34.41,65.4 34.79,65.86 34.4,66.13 33.57,66.32 32.46,66.92 34.82,66.61 35.51,66.4 38.4,66.06 39.29,66.13 40.52,66.45 41.19,66.83 40.97,67.71 40.38,67.83 37.73,68.69 35.86,69.19 33.68,69.31 32.38,69.48 32.94,69.75 31.98,69.95 31.45,69.69 30.87,69.78 28.97,69.02 28.47,68.49 28.69,68.19 29.34,68.06 29.94,67.55 29.09,66.97 29.9,66.09 30.1,65.68 29.72,65.62 29.6,64.97 30.07,64.77 30.11,64.37 30.5,64.02 30.06,63.69 31.18,63.21 31.53,62.89 31.29,62.57 29.69,61.55 27.8,60.54 28.65,60.61 29.07,60.19 28.95,59.83 28.01,59.72 28.01,59.48 26.97,59.45 25.51,59.64 25.44,59.52 24.38,59.47 23.49,59.2 23.51,58.66 23.77,58.36 24.53,58.35 24.32,57.87 24.4,57.33 23.65,56.97 22.55,57.72 21.73,57.57 21.35,57.02 21.07,56.82 21.05,56.07 21.24,55.26 21.19,54.94 20.59,54.98 20.96,55.28 20.9,55.29 20.52,54.99 19.97,54.92 19.6,54.46 20.21,54.42 22.77,54.36 23.45,54.14 23.48,53.94 23.89,53.03 23.84,52.66 23.2,52.26 23.65,52.04 23.61,51.52 24.11,50.84 23.97,50.41 23.71,50.38 22.65,49.54 22.54,49.07 22.13,48.41 22.88,47.95 23.2,48.08 24.18,47.91 24.58,47.93 24.89,47.72 25.46,47.91 26.16,47.99 26.62,48.26 26.98,48.16 27.34,47.64 28.07,46.98 28.24,46.45 28.1,45.97 28.21,45.45 28.76,45.23 29.22,45.4 29.71,45.26 29.6,45.68 30.22,45.87 30.8,46.55 31.97,46.71 32.04,46.26 32.48,46.08 33.2,46.18 33.59,46.1 33.66,45.95 32.51,45.4 32.92,45.35 33.56,45.1 33.45,44.55 33.91,44.39 34.72,44.81 35.09,44.8 35.47,45.1 35.87,45.01 36.39,45.07 36.58,45.39 36.17,45.45 35.37,45.35 35,45.73 34.85,46.19 35.83,46.62 36.28,46.66 37.34,46.92 37.54,47.07 38.21,47.09 38.48,47.18 39.29,47.11 37.97,46.62 38.18,46.09 37.93,46 37.61,45.56 37.65,45.38 36.94,45.29 37.41,44.74 37.85,44.7 38.18,44.42 38.72,44.29 39.98,43.42 40.52,43.12 40.84,43.06 41.49,42.66 41.76,41.97 41.51,41.52 42.47,41.44 42.79,41.56 43.44,41.11 43.72,40.72 43.57,40.48 43.79,40.07 44.29,40.04 44.77,39.7 44.82,39.65 45.48,39.01 46.11,38.88 46.49,38.91 47.77,39.65 48,39.68 48.24,38.98 48.02,38.82 48.59,38.41 48.87,38.44 48.85,38.82 49.01,39.13 49.36,39.35 49.32,39.61 49.55,40.19 50.31,40.41 49.78,40.58 49.23,41.03 49.11,41.3 48.57,41.84 47.46,43.04 47.51,43.51 47.23,44.19 46.75,44.42 46.76,44.66 47.11,44.91 47.52,45.6 48.16,45.74 49.23,46.34 49.35,46.52 50,46.63 50.42,46.88 51.18,47.11 52.19,46.84 52.48,46.99 52.92,46.95 53.17,46.67 53.14,46.19 52.77,45.57 52.53,45.4 51.42,45.36 50.86,44.63 50.41,44.62 50.33,44.33 50.83,44.19 51.3,43.48 51.84,42.91 52.6,42.76 52.46,42.1 52.49,41.78 52.83,41.34 52.97,41.98 53.16,42.09 53.85,42.09 54.09,41.52 54.59,41.19 54.71,40.89 53.87,40.65 53.62,40.82 53.15,40.82 52.73,40.4 52.99,39.99 53.4,39.96 53.47,39.67 53.12,39.43 53.62,39.22 53.87,38.95 53.82,37.93 53.91,37.34 54.75,37.5 55.08,37.9 55.58,38.1 56.23,38.07 56.44,38.25 57.19,38.22 57.42,37.95 58.44,37.64 58.82,37.68 59.24,37.52 59.56,37.18 60.06,36.96 60.34,36.64 61.12,36.64 61.24,35.71 61.54,35.46 61.98,35.44 62.25,35.25 62.61,35.23 63.06,35.45 63.11,35.82 63.86,36.01 64.51,36.34 64.82,37.13 65.55,37.25 65.77,37.57 66.52,37.35 67.07,37.33 67.76,37.17 68.07,36.95 68.96,37.33 69.26,37.11 69.49,37.55 70.25,37.66 70.21,37.92 70.62,38.33 70.88,38.46 71.26,38.31 71.28,37.92 71.55,37.93 71.43,37.13 71.6,36.73 71.8,36.69 72.9,37.27 73.48,37.47 73.75,37.23 74.26,37.42 75.12,37.39 74.89,37.6 74.75,38.51 74.28,38.66 73.8,38.61 73.8,39 73.63,39.45 73.91,39.61 73.99,40.04 74.41,40.14 75,40.45 75.58,40.61 75.87,40.3 76.48,40.45 76.82,40.98 77.58,40.99 78.12,41.08 78.36,41.37 79.29,41.78 80.22,42.03 80.21,42.19 80.17,42.67 80.79,43.16 80.36,44.1 80.46,44.75 80.06,45.01 81.6,45.31 82.48,45.12 82.33,45.52 82.56,46.16 83,47.03 83.19,47.19 84.02,46.97 84.67,46.97 84.79,46.83 85.66,47.25 85.53,47.92 85.75,48.39 86.55,48.53 86.75,49.01 87.32,49.09 87.93,49.16 88.19,49.45 88.83,49.45 89.65,49.72 89.64,49.9 91.8,50.69 94.25,50.56 94.61,50.02 95.52,49.91 95.85,50.01 96.99,49.88 97.21,49.73 98.1,50.08 98.28,50.53 97.83,50.99 97.95,51.35 98.85,52.07 99.92,51.76 100.54,51.71 101.38,51.45 102.11,51.35 102.29,50.59 102.68,50.39 103.63,50.14 105.38,50.47 106.22,50.3 106.71,50.31 107.23,49.99 107.95,49.92 108.03,49.59 108.61,49.32 109.24,49.33 110.2,49.17 110.83,49.17 111.34,49.36 112.08,49.42 113.06,49.62 113.16,49.8 114.3,50.27 114.74,50.23 115.27,49.95 115.72,49.88 116.13,50.01 117.25,49.62 117.87,49.51 118.45,49.84 119.26,50.07 119.19,50.38 120.07,51.6 120.75,52.1 120.66,52.57 120.09,52.79 120.7,53.17 122.34,53.49 123.61,53.55 124.81,53.13 125.65,53.04 126.31,52.4 126.81,51.51 126.92,51.1 127.31,50.71 127.59,50.21 127.5,49.87 128,49.57 128.7,49.6 129.12,49.36 129.5,49.39 130.2,48.89 130.8,48.34 130.71,48.13 131,47.69 131.79,47.68 132.56,47.77 133.14,48.11 133.47,48.1 134.29,48.37 134.56,48.32 134.75,47.72 134.17,47.3 134.2,47.13 133.87,46.5 133.86,46.25 133.19,45.49 132.94,45.03 131.98,45.24 131.08,44.91 131.26,44.07 131.26,43.43 131.07,42.9 130.42,42.73 130.83,42.52 131.16,42.63 131.72,43.2 132.3,42.88 132.71,42.88 133.16,42.7 133.71,42.83 135.13,43.53 135.48,43.84 135.87,44.37 136.14,44.49 136.8,45.17 137.69,45.82 138.34,46.54 138.59,47.06 139,47.38 139.37,47.89 140.17,48.52 140.52,49.6 140.48,50.55 140.69,51.23 140.93,51.62 141.37,51.92 141.49,52.18 141.17,52.37 141.4,53.18 141.01,53.49 140.35,53.81 139.71,54.28 139.32,54.19 138.7,54.32 138.66,53.74 138.29,53.59 137.33,53.54 137.16,53.82 136.68,53.93 136.8,54.62 135.85,54.58 135.26,54.73 135.26,54.94 136.18,55.35 137.69,56.14 138.66,56.97 139.44,57.33 140,57.69 140.45,57.81 140.68,58.21 141.75,58.75 142.03,59 143.19,59.37 145.55,59.41 145.93,59.2 146.44,59.43 147.51,59.27 147.87,59.39 149.2,59.49 149.64,59.77 150.46,59.59 151.49,59.52 151.99,59.16 151.12,59.08 151.33,58.88 152.88,58.94 153.36,59.21 154.01,59.08 155.17,59.36 154.58,59.54 154.29,59.83 154.97,60.38 155.85,60.78 156.63,61.27 156.68,61.48 157.47,61.8 158.07,61.75 159.08,61.92 159.55,61.72 160.32,61.79 159.88,61.29 160.77,60.75 162.39,61.66 163.01,61.79 163.33,62.55 164.26,62.7 164.6,62.47 164.21,62.29 164.01,61.34 163.71,60.92 162.97,60.78 162,60.42 161.75,60.15 160.86,59.63 159.85,59.13 159.04,58.42 158.21,58.03 157.67,58.02 157.45,57.8 156.79,57.75 156.98,57.47 156.73,57.15 155.98,56.7 155.72,56.07 155.55,55.35 155.62,54.86 156.1,53.01 156.36,52.51 156.5,51.48 156.75,50.97 158.1,51.81 158.46,52.3 158.61,52.87 159.9,53.38 159.84,53.78 160.07,54.19 160.77,54.54 161.73,54.53 162.11,54.75 161.73,55.36 162.08,56.09 162.53,56.26 163.05,56.04 163.34,56.23 163.26,56.69 162.8,56.81 162.78,57.36 163.21,57.69 162.47,57.77 161.96,58.08 162.14,58.45 163,59.02 163.27,59.3 163.41,59.83 163.78,60.04 165.08,60.1 166.35,60.48 166.14,59.98 166.96,60.31 168.14,60.57 169.23,60.6 169.98,60.07 170.35,59.97 170.61,60.43 172.39,61.06 172.86,61.47 173.62,61.72 174.51,61.82 175.27,62.1 177.35,62.59 178.02,62.55 179.12,62.32 179.57,62.69 179.33,63.19 178.71,63.52 178.65,63.97 177.43,64.44 177.47,64.74 178.52,64.6 179.45,64.82 180.3,65.19 180.65,65.52 180.27,65.8 180.38,66.13 181.12,65.94 181.69,65.48 182.94,65.61 183.91,65.47 184.15,65.01 184.6,64.8 185.68,64.64 186.27,64.36 186.99,64.3 187.51,64.54 187.08,64.7 187.79,65.05 187.79,65.43 189.33,65.62 189.81,66.2 188.2,66.93 187.36,66.93 186.32,67.14 185.55,67.1 185.23,66.78 184.65,67.68 182.59,68.25 181.13,68.75 180,68.98',
    '67.77,76.24 68.9,76.57 68.49,76.93 67.53,77.01 65.86,76.61 62.97,76.24 61.2,76.28 61.05,76.12 58.88,75.85 57.09,75.38 56.5,74.96 55.58,74.63 54.64,73.96 53.76,73.77 54.3,73.35 55.01,73.45 56.43,73.3 56.96,73.37 58.44,74.13 58.53,74.5 60.22,74.8 61.36,75.31 66.28,75.98 67.77,76.24',
    '55.32,73.31 53.75,73.29 52.62,72.3 51.58,72.07 51.44,71.78 51.81,71.49 53.36,71.54 53.72,70.81 54.6,70.68 57.15,70.59 56.89,70.93 56.04,71.35 55.3,71.94 55.36,72.47 56.08,72.79 56.43,73.2 55.32,73.31',
    '96.53,81.08 95.8,81.28 93.07,80.99 93.26,80.79 91.52,80.36 93.87,80.01 94.57,80.13 97.18,80.24 97.83,80.8 96.53,81.08',
    '97.67,80.16 94.99,80.1 93.07,79.5 94.65,79.13 97.56,78.83 99.44,78.83 100.06,79.78 97.67,80.16',
    '102.88,79.25 101.59,79.35 100.28,78.68 101.2,78.19 103.72,78.26 105.31,78.5 105.15,78.82 102.88,79.25',
    '140.05,75.83 138.81,76.2 137.5,75.91 137.01,75.24 138.09,74.8 139.1,74.66 141.99,74.99 142.29,74.85 144.02,75.04 144.88,75.27 145.26,75.59 143.69,75.86 142.46,75.9 141.49,76.14 140.94,75.7 140.05,75.83',
    '146.8,75.37 146.15,75.2 148.09,74.83 149.6,74.77 150.65,74.94 150.1,75.22 146.8,75.37',
    '180,70.99 180.49,70.92 182.18,71.07 182.47,71.26 181.65,71.53 180.31,71.58 179.55,71.45 178.63,71.05 178.79,70.82 180,70.99',
    '142.76,54.39 142.33,54.28 142.67,53.97 142.53,53.45 141.82,53.34 141.8,52.56 141.66,52.27 141.72,51.74 142.21,51.22 142.07,50.51 142.14,49.57 141.87,48.75 142.18,48.01 141.96,47.59 142.04,47.14 141.83,46.45 142.21,46.09 142.58,46.7 143.28,46.56 143.01,47.22 142.56,47.74 142.57,48.07 143.1,49.2 144.27,49.31 143.82,50.28 143.46,51.47 143.16,52.08 143.32,52.61 143.22,53.3 142.92,53.79 142.98,54.14 142.76,54.39',
    '50.27,69.19 49.23,69.51 48.63,69.44 48.28,69.04 48.67,68.73 49.63,68.86 50.27,69.19',
    '142.18,73.9 141.08,73.87 140.66,73.45 143.19,73.22 143.34,73.57 142.18,73.9',
    '60.45,69.93 59.01,70.47 58.47,70.27 58.95,69.89 59.58,69.74 60.45,69.93',
  ],
  warsawPact: [
    '10.9,54 10.95,53.57 10.6,53.37 11.09,53.14 11.26,52.88 10.76,52.79 11.08,52.23 10.66,52.04 10.65,51.58 9.95,51.38 10.23,51.18 9.91,50.69 10.59,50.32 11.91,50.42 12.1,50.31 12.46,49.96 12.63,49.46 13.81,48.77 14.05,48.6 14.69,48.6 14.97,48.98 16.06,48.75 16.48,48.8 16.95,48.6 16.87,48.39 17.15,48.01 17.07,47.71 16.75,47.69 16.43,47.37 16.45,47.01 16.09,46.86 16.52,46.5 17.31,46 17.96,45.77 18.44,45.77 18.91,45.93 19.53,46.16 20.24,46.11 20.78,45.75 20.77,45.48 21.49,45.12 21.38,44.87 22.71,44.24 22.42,44.01 22.55,43.45 22.98,43.19 22.47,42.84 22.52,42.44 22.34,42.31 22.84,41.99 23.01,41.72 22.92,41.34 23.64,41.39 24.06,41.53 25.25,41.24 26.16,41.43 26.32,41.72 26.62,41.96 27.29,42.08 27.53,41.92 28.01,41.97 27.48,42.47 27.89,42.75 27.93,43.19 28.47,43.39 28.59,43.74 28.65,44.3 29.05,44.76 29.56,44.84 29.71,45.26 29.22,45.4 28.76,45.23 28.21,45.45 28.1,45.97 28.24,46.45 28.07,46.98 27.34,47.64 26.98,48.16 26.62,48.26 26.16,47.99 25.46,47.91 24.89,47.72 24.58,47.93 24.18,47.91 23.2,48.08 22.88,47.95 22.13,48.41 22.54,49.07 22.65,49.54 23.71,50.38 23.97,50.41 24.11,50.84 23.61,51.52 23.65,52.04 23.2,52.26 23.84,52.66 23.89,53.03 23.48,53.94 23.45,54.14 22.77,54.36 20.21,54.42 19.6,54.46 18.98,54.35 18.67,54.43 18.32,54.84 17.26,54.73 16.56,54.55 16.19,54.29 14.21,53.95 14.21,53.87 14.26,53.73 13.87,53.85 13.03,54.41 12.58,54.47 12.11,54.17 11.4,53.94 10.9,54',
  ],
  albania: [
    '19.34,41.87 19.58,41.79 19.44,41.42 19.4,40.28 19.85,40.04 20,39.71 20.66,40.12 21.03,40.66 20.96,40.85 20.74,40.91 20.49,41.27 20.57,41.87 20.49,42.22 20.06,42.55 19.65,42.63 19.28,42.17 19.34,41.87',
  ],
  natoEurope: [
    '10.88,54.36 10.21,54.41 9.74,54.83 9.59,55.49 10.18,55.87 10.32,56.21 10.86,56.3 10.85,56.52 10.28,56.62 10.3,57 10.54,57.45 9.96,57.58 9.55,57.23 8.62,57.11 8.16,56.61 8.13,55.6 8.62,55.42 8.67,54.9 8.96,54.54 8.9,53.84 8.54,53.56 8.01,53.69 7.29,53.68 7.2,53.28 6.82,53.44 6.06,53.41 4.68,52.81 4.48,52.31 3.59,51.45 4.23,51.39 3.35,51.38 2.52,51.1 1.91,50.99 1.58,50.74 1.55,50.29 1.25,50 0.19,49.7 0.28,49.46 -0.16,49.3 -1.14,49.39 -1.26,49.68 -1.86,49.68 -1.58,49.2 -1.44,48.64 -2.45,48.65 -2.69,48.54 -3.23,48.84 -4.72,48.54 -4.39,48.37 -4.63,48.09 -4.31,47.82 -3.9,47.84 -3.16,47.69 -2.02,47.04 -2.06,46.81 -1.79,46.51 -1.15,46.31 -1.07,45.81 -1.25,44.56 -1.48,43.56 -1.79,43.41 -2.34,43.33 -3.05,43.37 -3.6,43.52 -4.52,43.42 -5.67,43.58 -7.26,43.59 -7.7,43.76 -8.26,43.58 -8.54,43.34 -8.87,43.33 -9.24,42.98 -8.69,42.27 -8.78,41.94 -8.81,41.65 -8.66,41.03 -8.89,40.18 -9.15,39.54 -9.37,39.34 -9.47,38.73 -8.91,38.51 -8.81,37.43 -8.6,37.12 -7.83,37.01 -7.41,37.18 -6.88,37.19 -6.49,36.95 -6.04,36.19 -5.63,36.03 -5.17,36.42 -4.67,36.51 -4.37,36.72 -3.26,36.76 -2.79,36.71 -2.11,36.78 -1.8,37.23 -1.33,37.56 -0.82,37.58 -0.65,38.15 -0.38,38.44 0.2,38.76 -0.2,39.06 -0.33,39.52 0.36,40.32 0.71,40.82 1.03,41.06 2.08,41.29 3.25,41.94 3.21,42.43 3.05,42.92 3.26,43.19 4.05,43.59 4.63,43.39 5.06,43.44 5.41,43.23 6.12,43.07 6.49,43.17 7.18,43.66 7.49,43.77 8.08,43.92 8.77,44.42 9.29,44.32 10.05,44.02 10.71,42.94 11.17,42.54 11.64,42.29 12.63,41.47 13.09,41.24 13.73,41.24 14.1,40.83 14.46,40.63 14.77,40.67 14.95,40.24 15.69,39.99 16.02,39.35 16.2,38.76 15.97,38.71 15.72,37.94 16.06,37.94 16.55,38.41 16.56,38.71 17.17,39 17.11,39.38 16.6,39.64 16.53,39.86 16.93,40.46 17.87,40.28 18.08,39.94 18.49,40.1 17.95,40.66 17.1,41.06 16.01,41.44 15.96,41.94 15.17,41.93 14.87,42.05 14.01,42.69 13.56,43.57 12.69,43.99 12.4,44.22 12.25,44.72 12.52,44.97 12.23,45.24 12.27,45.45 13.03,45.64 13.21,45.77 13.72,45.59 13.4,46.32 13.7,46.52 12.39,46.7 12.15,46.94 11.24,46.98 11.03,46.8 10.45,46.86 9.94,46.36 9.25,46.29 8.95,45.83 8.46,46.25 7.99,46.02 7.02,45.93 6.76,46.42 6.06,46.43 7,47.32 7.62,47.59 8.2,47.61 8.62,47.77 9.52,47.52 9.75,47.58 10.31,47.31 10.43,47.54 11.3,47.42 11.72,47.58 12.69,47.67 12.95,47.89 12.81,48.16 13.41,48.39 13.81,48.77 12.63,49.46 12.46,49.96 12.1,50.31 11.91,50.42 10.59,50.32 9.91,50.69 10.23,51.18 9.95,51.38 10.65,51.58 10.66,52.04 11.08,52.23 10.76,52.79 11.26,52.88 11.09,53.14 10.6,53.37 10.95,53.57 10.9,54 10.88,54.11 10.88,54.36',
    '9.48,42.81 8.71,42.55 8.81,41.59 9.19,41.38 9.55,42.13 9.48,42.81',
    '-2.67,51.62 -3.14,51.21 -4.19,51.19 -4.58,50.78 -5.34,50.25 -4.17,50.39 -3.79,50.23 -3.4,50.63 -3,50.72 -2.55,50.62 -1.52,50.75 0.21,50.76 0.96,50.93 1.41,51.36 0.69,51.39 0.96,51.81 1.56,52.09 1.75,52.47 1.66,52.75 1.06,52.96 0.56,52.97 -0.21,54.02 -0.67,54.5 -1.29,54.77 -1.66,55.57 -2.15,55.9 -3.18,56.08 -2.65,56.32 -1.78,57.49 -2.07,57.7 -3.4,57.71 -3.87,57.6 -3.99,57.96 -3.21,58.32 -3.05,58.63 -4.72,58.51 -5.34,58.24 -5.82,57.44 -5.56,57.23 -5.94,56.61 -5.39,56.51 -5.61,56.06 -5.25,55.93 -4.72,55.42 -5.14,54.86 -3.96,54.78 -3.57,54.47 -2.93,53.73 -3.06,53.43 -4.11,53.22 -3.98,52.54 -4.38,52.2 -5.09,52 -4.9,51.63 -4.39,51.74 -3.29,51.39 -2.67,51.62',
    '-6.22,54.09 -5.61,54.27 -5.47,54.5 -6.13,55.22 -6.95,55.18 -7.38,55.03 -7.55,54.77 -8.12,54.41 -7.36,54.12 -6.94,54.37 -6.65,54.06 -6.22,54.09',
    '15.58,38.22 14.85,38.17 14.51,38.05 13.68,38 13.35,38.18 12.44,37.82 13.91,37.1 14.14,37.1 14.5,36.8 15.11,36.69 15.29,37.01 15.1,37.46 15.58,38.22',
    '9.63,40.88 9.28,41.2 8.19,40.65 8.47,40.29 8.42,39.21 8.88,38.91 9.06,39.24 9.56,39.17 9.81,40.5 9.63,40.88',
    '12.57,55.79 12.22,56.12 10.98,55.72 11.29,55.2 11.65,55.19 12.05,54.82 12.22,55.47 12.57,55.79',
    '30.87,69.78 29.79,69.73 29.6,69.98 30.94,70.27 29.1,70.86 27.6,71.09 25.77,70.85 24.66,71 24.42,70.7 23.05,70.1 22.68,70.37 21.4,70.17 21.16,69.89 20.07,69.88 19.2,69.75 18.99,69.56 18.29,69.48 18.1,69.16 17.39,68.8 16.65,68.63 16.06,68.2 14.8,67.81 14.75,67.5 13.1,66.54 12.98,66.02 12.27,65.57 12.16,65.18 11.35,64.91 11.23,64.68 10.57,64.42 9.71,63.86 9.7,63.62 8.4,63.54 8.1,63.09 7.01,62.96 7.28,62.6 6.35,62.61 5.53,62.31 4.93,61.71 5.05,60.71 5.24,60.57 5.12,59.83 5.3,59.64 5.13,59.23 5.85,59.35 5.85,58.96 5.52,58.73 5.71,58.52 7,58.02 8.17,58.15 9.62,58.95 10.83,59.18 11.37,59.1 11.8,59.29 11.68,59.59 12.49,60.11 12.59,60.45 12.29,61 12.88,61.35 12.16,61.72 12.3,62.29 12.11,62.59 12.22,63 12,63.29 12.66,63.94 13.3,64.07 13.96,64.01 14.08,64.46 13.65,64.58 14.48,65.3 14.54,66.13 15.48,66.31 15.42,66.49 16.4,67.05 16.13,67.43 17.32,68.1 17.92,67.96 18.38,68.56 19.97,68.36 20.32,68.75 20.12,69.02 21.13,69.08 21.62,69.27 22.41,68.72 23.32,68.65 23.85,68.81 24.94,68.59 25.75,68.99 26.01,69.65 26.53,69.92 27.89,70.06 29.14,69.67 29.33,69.47 28.97,69.02 30.87,69.78',
    '3.15,39.79 2.78,39.85 2.37,39.61 3.07,39.3 3.46,39.7 3.15,39.79',
    '22.92,41.34 22.49,41.12 21.93,41.11 21.58,40.87 20.96,40.85 21.03,40.66 20.66,40.12 20,39.71 20.3,39.33 20.78,39.01 20.78,38.81 21.11,38.38 21.47,38.32 22.42,38.44 23.12,38.07 22.8,37.98 21.82,38.33 21.4,38.2 21.15,37.92 21.57,37.54 21.58,37.08 21.89,36.74 22.08,37.03 22.61,36.78 23.07,36.77 22.77,37.39 23.16,37.33 23.19,37.96 23.58,38.01 24.06,37.71 23.97,38.28 23.25,38.66 22.77,38.8 22.97,39.03 22.92,39.63 22.59,40.04 22.63,40.5 23.31,40.22 23.66,40.22 23.88,40.54 24.38,40.91 24.79,40.86 25.1,40.99 26.04,40.73 26.11,40.61 27.26,40.69 27.5,40.97 28.17,41.08 28.78,40.97 29.06,41.23 28.35,41.47 28.01,41.97 27.53,41.92 27.29,42.08 26.62,41.96 26.32,41.72 26.16,41.43 25.25,41.24 24.06,41.53 23.64,41.39 22.92,41.34',
    '23.85,35.54 23.56,35.3 24.46,35.16 24.8,34.93 25.75,35.14 25.48,35.31 24.72,35.42 24.31,35.36 24.17,35.6 23.85,35.54',
    '41.51,41.52 40.96,41.21 40.27,40.96 39.43,41.11 38.38,40.92 36.51,41.26 36.18,41.43 36.05,41.68 35.3,41.73 35.01,42.06 34.75,41.96 33.38,42.02 32.31,41.73 31.46,41.32 31.25,41.11 30.81,41.08 30.34,41.2 29.92,41.15 29.32,41.23 29.05,41.01 29.36,40.81 28.79,40.53 28.29,40.4 27.48,40.32 27.28,40.46 26.74,40.4 26.18,39.99 26.11,39.47 26.83,39.56 26.68,39.29 27.01,38.89 26.76,38.71 26.86,38.37 26.68,38.2 27.23,37.98 27.08,37.69 27.35,37.02 28.13,37.03 28.48,36.8 29.04,36.69 29.14,36.4 29.69,36.16 30.48,36.31 30.64,36.87 31.35,36.8 32.02,36.54 32.38,36.18 32.79,36.04 33.69,36.18 34.02,36.34 34.6,36.78 35.54,36.6 36.05,36.91 36.19,36.66 35.81,36.31 36.13,35.83 36.54,36.46 36.66,36.8 37.44,36.64 38.19,36.9 38.77,36.69 39.36,36.68 40.02,36.83 40.71,37.1 41.52,37.09 42.27,37.28 42.46,37.13 42.77,37.37 43.52,37.24 44.21,37.2 44.28,36.98 44.79,37.29 44.57,37.44 44.56,37.74 44.21,37.91 44.43,38.36 44.02,39.38 44.39,39.42 44.82,39.65 44.77,39.7 44.29,40.04 43.79,40.07 43.57,40.48 43.72,40.72 43.44,41.11 42.79,41.56 42.47,41.44 41.51,41.52',
    '-15.54,66.23 -15.99,66.51 -16.54,66.45 -16.75,66.13 -18.78,66.17 -20.36,66.03 -20.36,65.72 -21.23,65.42 -21.3,65.88 -22.43,66.43 -23.53,66.16 -24.22,65.49 -23.9,65.41 -22.9,65.58 -22.01,65.49 -22.68,65.03 -21.95,64.51 -21.83,64.21 -22.61,63.84 -21.25,63.94 -20.2,63.56 -18.65,63.41 -17.82,63.71 -16.64,63.87 -16.06,64.11 -14.55,64.45 -13.57,65.07 -13.62,65.49 -14.76,65.76 -14.74,66.05 -15.54,66.23',
  ],
  aztec: [
    '-101.71,17.78 -101.6,17.65 -100.85,17.2 -100.02,16.92 -99.69,16.72 -98.76,16.53 -98.52,16.3 -98.25,16.3 -97.5,16.6 -96.9,16.1 -96.86,15.75 -96.51,15.65 -96.21,15.69 -95.77,15.89 -95.46,15.97 -94.84,16.41 -94.8,16.6 -95.4,17.6 -95.2,18.3 -95.05,18.6 -95.18,18.7 -95.82,18.75 -95.98,19.05 -96.29,19.34 -96.46,19.87 -97.12,20.61 -97.5,21.4 -98.4,21.4 -100.1,20.2 -100.63,18.6 -101.38,18.25 -101.71,17.78/-98.55,19.62 -98.1,19.75 -97.75,19.5 -97.8,19.2 -98.2,19.12 -98.5,19.3 -98.55,19.62',
  ],
  xoconochco: [
    '-92,15.1 -92.9,16 -93.6,15.95 -93.56,15.76 -92.81,15.14 -92.19,14.51 -92,15.1',
  ],
  purepecha: [
    '-101.68,17.82 -101.4,18.25 -100.65,18.6 -100.4,19.4 -100.4,20.2 -101.2,20.4 -102.2,20.4 -103,20 -103.3,19.3 -102.88,18.13 -102.22,17.96 -101.85,17.92 -101.71,17.78 -101.68,17.82',
  ],
  maya: [
    '-92.19,14.51 -91.82,14.23 -91.38,13.99 -91.15,13.93 -90.61,13.93 -89.97,13.68 -89.8,13.56 -89.21,13.45 -88.4,14.8 -88.1,15.4 -88.15,15.71 -88.54,15.85 -88.6,15.76 -88.89,15.89 -88.7,16.25 -88.56,16.29 -88.31,16.63 -88.26,16.96 -88.29,17.19 -88.2,17.52 -88.27,17.61 -88.1,18.12 -88.13,18.35 -88.35,18.36 -88.07,18.83 -88.06,18.52 -87.85,18.27 -87.42,19.58 -87.69,19.64 -87.43,19.9 -87.47,20.1 -87.22,20.51 -86.86,20.89 -86.77,21.15 -86.82,21.42 -87.03,21.59 -87.25,21.45 -88.13,21.62 -88.47,21.57 -88.88,21.41 -89.82,21.27 -90.35,21.01 -90.48,20.56 -90.51,19.91 -90.69,19.73 -90.74,19.35 -91.34,18.9 -91.28,18.62 -91.53,18.46 -91.8,18.47 -91.97,18.72 -92.35,18.68 -92.6,17.6 -93.1,16.9 -92.75,16.1 -92,15.1 -92.19,14.51',
  ],
  taino: [
    '-83.3,22.3 -82.74,22.69 -81.9,22.68 -81.76,22.47 -82.08,22.39 -81.82,22.2 -81.44,22.18 -80.96,22.05 -80.5,22.06 -80.23,21.87 -79.27,21.56 -78.82,21.62 -78.64,21.52 -78.49,21.05 -78,20.72 -77.23,20.64 -77.11,20.49 -77.21,20.3 -77.55,20.08 -77.72,19.86 -76.16,19.99 -75.77,19.96 -75.55,19.89 -75.12,19.9 -74.63,20.06 -74.25,20.08 -74.17,20.29 -74.51,20.38 -74.88,20.65 -75.64,20.73 -75.6,20.99 -75.72,21.11 -76.07,21.13 -76.26,21.23 -76.65,21.28 -77.5,21.87 -77.55,21.77 -77.87,21.9 -78.14,22.11 -78.69,22.37 -79.28,22.41 -79.55,22.58 -79.68,22.74 -80.08,22.94 -80.36,22.94 -80.65,23.1 -81.18,23.06 -82.1,23.19 -82.67,23.04 -83.3,22.95 -83.3,22.3',
    '-83.18,21.59 -83.07,21.47 -82.85,21.44 -82.56,21.57 -82.71,21.89 -82.99,21.94 -83.18,21.59',
    '-78.99,26.69 -78.67,26.51 -78.23,26.64 -78.6,26.8 -78.8,26.58 -78.99,26.69',
    '-78.44,24.63 -78.04,24.29 -77.75,24.46 -77.74,24.71 -78.03,25.14 -78.44,24.63',
    '-78.34,18.29 -78.07,18.19 -77.77,17.88 -77.36,17.83 -77.2,17.71 -77.07,17.9 -76.85,17.97 -76.52,17.87 -76.21,17.91 -76.35,18.15 -76.7,18.26 -76.91,18.39 -77.87,18.52 -78.22,18.45 -78.34,18.29',
    '-78,24.22 -77.85,24.04 -77.77,23.75 -77.52,23.87 -77.56,24.14 -77.7,24.29 -78,24.22',
    '-74.48,18.45 -74.42,18.35 -74.09,18.22 -73.88,18.04 -73.75,18.19 -73.39,18.25 -72.88,18.15 -72.5,18.22 -72.06,18.23 -71.67,17.95 -71.63,17.77 -71.4,17.65 -71.11,18.07 -71.03,18.27 -70.64,18.34 -70.48,18.22 -70.18,18.25 -69.77,18.44 -68.93,18.41 -68.66,18.22 -68.36,18.54 -68.38,18.67 -68.68,18.9 -68.9,18.99 -69.62,19.12 -69.32,19.2 -69.32,19.33 -69.74,19.3 -69.96,19.67 -70.13,19.64 -70.95,19.91 -71.24,19.85 -71.56,19.9 -71.83,19.7 -72.22,19.74 -72.64,19.9 -73.12,19.9 -73.4,19.81 -73.4,19.66 -73.05,19.61 -72.7,19.44 -72.81,19.07 -72.35,18.67 -72.79,18.43 -73.59,18.52 -74.23,18.66 -74.39,18.62 -74.48,18.45',
    '-73.69,21.01 -73.66,20.94 -73.16,20.98 -73.06,21.12 -73.52,21.19 -73.69,21.01',
    '-67.26,18.36 -67.17,18.22 -67.2,17.99 -65.97,17.97 -65.62,18.24 -65.63,18.38 -66.19,18.48 -67.16,18.5 -67.26,18.36',
  ],
  muisca: [
    '-74.6,4.2 -73.8,4.1 -73.2,4.9 -72.6,5.6 -72.7,6.3 -73.3,6.6 -74.1,6 -74.5,5.2 -74.6,4.2',
  ],
  inca: [
    '-81.34,-4.67 -81.11,-5.03 -81.17,-5.17 -80.94,-5.48 -80.88,-5.76 -81.18,-5.94 -81.14,-6.06 -80.11,-6.65 -79.76,-7.07 -79.38,-7.84 -79.01,-8.21 -78.76,-8.62 -78.19,-10.09 -77.74,-10.84 -77.63,-11.29 -77.31,-11.53 -77.22,-11.66 -77.15,-12.06 -76.83,-12.35 -76.18,-13.52 -76.3,-13.95 -76.29,-14.13 -75.93,-14.63 -75.53,-14.9 -75.1,-15.41 -74.15,-15.91 -73.82,-16.15 -73.4,-16.3 -72.79,-16.61 -72.47,-16.71 -72.11,-17 -71.53,-17.29 -71.4,-17.42 -71.34,-17.68 -70.94,-17.93 -70.36,-18.4 -70.28,-19.27 -70.15,-19.81 -70.2,-20.73 -70.09,-21.25 -70.09,-21.49 -70.33,-22.85 -70.56,-23.06 -70.59,-23.37 -70.39,-23.57 -70.49,-23.78 -70.57,-24.64 -70.45,-25.17 -70.49,-25.38 -70.71,-25.78 -70.64,-25.99 -70.65,-26.33 -70.9,-27.19 -70.93,-27.59 -71.05,-27.73 -71.19,-28.38 -71.31,-28.67 -71.52,-28.93 -71.49,-29.2 -71.35,-29.35 -71.32,-29.65 -71.4,-30.14 -71.67,-30.33 -71.71,-30.63 -71.66,-31.17 -71.53,-31.81 -71.51,-32.21 -71.42,-32.39 -71.45,-32.66 -71.59,-32.97 -71.74,-33.1 -71.66,-33.65 -71.83,-33.82 -72,-34.17 -72.06,-34.62 -72.22,-35.1 -72.52,-35.46 -70.4,-35.3 -69.6,-34 -68.6,-32.8 -67.9,-31 -66.8,-29.2 -65.7,-27.8 -65.2,-26.2 -64.9,-24.4 -63.9,-21.2 -63.6,-19.4 -64.2,-18.2 -65.6,-17.2 -67.4,-16 -68.8,-14.6 -70.4,-13.6 -72.2,-12.6 -73.9,-12 -75,-10.8 -75.8,-9.4 -76.6,-7.6 -77.5,-6 -78.2,-4.6 -78.3,-3 -78,-1.6 -77.3,0.8 -77.9,1 -78.6,0.9 -79.2,0 -79.8,-2 -80.39,-2.66 -80.28,-2.71 -80.13,-2.53 -79.73,-2.58 -79.92,-3.09 -80.03,-3.23 -80.8,-3.73 -81.28,-4.32 -81.34,-4.67',
  ],
  mapuche: [
    '-74.39,-43.23 -74.11,-43.36 -73.77,-43.35 -73.75,-43.16 -73.44,-42.94 -73.79,-42.59 -73.47,-42.47 -73.44,-42.28 -73.53,-41.9 -74.04,-41.8 -74.16,-42.22 -74.21,-42.88 -74.39,-43.23',
    '-73.98,-40.97 -73.81,-41.52 -73.52,-41.8 -73.24,-41.78 -73.01,-41.54 -72.67,-41.66 -72.82,-41.91 -72.5,-41.98 -72.41,-42.39 -72,-42 -71.5,-40 -71.1,-38.8 -71.2,-38 -71.9,-37.7 -73.1,-36.82 -73.22,-37.17 -73.6,-37.19 -73.66,-37.7 -73.46,-38.04 -73.53,-38.37 -73.48,-38.62 -73.23,-39.22 -73.41,-39.79 -73.67,-39.96 -73.67,-40.08 -73.98,-40.97',
    '-72.85,-42.67 -72.79,-42.87 -72.43,-42.43 -72.63,-42.2 -72.79,-42.3 -72.85,-42.67',
  ],
  tupiGuarani: [
    '-58.6,-27 -57.6,-28.8 -55,-30 -52,-30.8 -51.37,-30.8 -51.16,-30.36 -50.72,-30.43 -50.69,-30.7 -50.55,-30.8 -50.3,-30.43 -50.03,-29.8 -49.75,-29.36 -49.27,-28.87 -48.8,-28.58 -48.62,-28.08 -48.64,-27.56 -48.55,-27.2 -48.68,-26.7 -48.55,-25.82 -48.4,-25.6 -48.48,-25.44 -48.4,-25.27 -48.19,-25.31 -47.93,-25.17 -47.88,-25 -47.14,-24.49 -46.87,-24.24 -45.97,-23.8 -45.42,-23.69 -44.95,-23.38 -44.67,-23.34 -44.64,-23.06 -44.15,-23.01 -43.87,-22.91 -43.53,-23.05 -43.22,-22.99 -43.23,-22.75 -42.96,-22.97 -42.04,-22.95 -41.94,-22.79 -41.98,-22.58 -41.71,-22.31 -41.12,-22.08 -40.99,-21.92 -41.05,-21.51 -40.79,-20.91 -40.4,-20.57 -40.3,-20.29 -40,-19.74 -39.84,-19.65 -39.7,-19.28 -39.74,-18.64 -39.65,-18.25 -39.49,-17.99 -39.15,-17.7 -39.22,-17.32 -39.13,-16.76 -38.88,-15.86 -39.06,-14.65 -38.94,-14.03 -39.03,-13.99 -39.09,-13.59 -39.03,-13.37 -38.84,-13.15 -38.79,-12.78 -38.69,-12.62 -38.52,-12.76 -38.5,-12.96 -38.24,-12.84 -38.02,-12.59 -37.69,-12.1 -37.41,-11.5 -36.94,-10.82 -36.77,-10.67 -36.4,-10.48 -35.34,-9.23 -35.16,-8.93 -34.83,-7.97 -34.88,-7.75 -34.81,-7.29 -34.99,-6.39 -35.1,-6.19 -35.24,-5.57 -35.39,-5.25 -35.55,-5.13 -35.98,-5.05 -36.59,-5.1 -36.86,-4.97 -37.17,-4.91 -37.3,-4.71 -37.63,-4.59 -38.05,-4.22 -38.48,-3.72 -38.69,-3.65 -39.01,-3.39 -39.96,-2.86 -40.47,-2.8 -41.32,-2.94 -41.64,-2.88 -41.88,-2.75 -42.25,-2.79 -42.94,-2.47 -43.38,-2.38 -43.46,-2.5 -43.93,-2.58 -44.11,-2.49 -44.31,-2.54 -44.44,-2.94 -44.72,-3.14 -44.52,-2.41 -44.38,-2.37 -44.65,-1.75 -44.79,-1.72 -45.08,-1.47 -45.28,-1.7 -45.46,-1.36 -45.64,-1.35 -46.22,-1.03 -46.62,-0.97 -46.81,-0.78 -47.13,-0.75 -47.4,-0.63 -47.65,-0.72 -47.81,-0.66 -48.07,-0.71 -48.6,-2.6 -46.5,-3.6 -43.5,-4.2 -40.5,-5.2 -38.2,-6.6 -37.2,-8.6 -38.6,-11 -40.4,-13.6 -41.4,-16.4 -42,-19 -43.4,-21.2 -46.2,-21.8 -52.4,-21.4 -55.4,-21.6 -57.6,-22.6 -58.3,-24.6 -58.6,-27',
  ],
  ancestralPuebloans: [
    '-109.4,36.2 -106.9,36.95 -107.4,37.7 -110,38.3 -112,37.9 -112.1,36.8 -111.2,36.4 -109.4,36.2',
  ],
  puebloans: [
    '-111.2,36.4 -111.2,35.2 -109.3,34.6 -107.6,34.5 -107.3,33.5 -106.4,33.4 -105.9,34.2 -105.2,35.2 -105.3,36.8 -107.4,36.8 -109.4,36.2 -111.2,36.4',
  ],
  mississippian: [
    '-96,33.2 -95.4,31.4 -93,31.2 -90.6,31.2 -89.12,30.35 -88.91,30.42 -88.69,30.36 -88.14,30.37 -88.03,30.68 -87.79,30.29 -87.28,30.34 -87.17,30.54 -86.99,30.43 -86.68,30.4 -86.26,30.49 -86.18,30.33 -85.76,30.17 -85.35,29.88 -85.32,29.68 -84.8,29.77 -84.38,29.91 -84.31,30.06 -83.92,30.04 -83,30.9 -81.32,31.3 -81.18,31.53 -81.2,31.7 -80.92,31.94 -80.85,32.11 -80.47,32.42 -80.11,32.59 -79.6,34.2 -80.2,35.3 -81.6,36 -83,37.2 -85.4,38.4 -87.4,38.6 -89.2,40.6 -91,40.6 -91.6,39 -91.6,37.2 -93.8,36.2 -95.4,35.3 -96,33.2',
  ],
  haudenosaunee: [
    '-79,43.22 -78.7,42.5 -77.6,41.9 -75.6,41.9 -74.2,42.4 -73.8,43.2 -74.8,44 -76.1,43.9 -76.4,43.5 -77.6,43.28 -79,43.22',
  ],
  greatPlains: [
    '-112.5,49.8 -112.4,48 -110.4,46.6 -107.5,44.4 -105.4,42 -104.7,39.5 -104.4,36 -103.6,33.4 -102.4,31.2 -100.2,30.4 -98.4,32.6 -97.6,35.4 -97,38 -96.6,41 -97,44 -97.4,47.5 -99,50 -104,50.5 -112.5,49.8',
  ],
  portugal: [
    '-8.78,41.94 -8.89,41.76 -8.81,41.65 -8.66,41.03 -8.68,40.75 -8.77,40.61 -8.89,40.18 -8.84,40.12 -9.15,39.54 -9.37,39.34 -9.47,38.73 -9.25,38.66 -9.21,38.45 -8.91,38.51 -8.8,38.18 -8.88,37.96 -8.79,37.73 -8.81,37.43 -9,37.03 -8.6,37.12 -7.83,37.01 -7.41,37.18 -7.5,37.59 -7.44,37.73 -7.19,38.01 -7.02,38.04 -7.34,38.46 -7.28,38.71 -7.05,38.91 -7,39.06 -7.17,39.14 -7.45,39.54 -7.45,39.68 -7.04,39.71 -6.9,40.02 -7.01,40.21 -6.81,40.34 -6.82,40.65 -6.93,41.01 -6.21,41.53 -6.39,41.67 -6.54,41.67 -6.62,41.94 -7.03,41.95 -7.4,41.83 -7.92,41.88 -8.15,41.81 -8.13,42.02 -8.21,42.13 -8.54,42.07 -8.78,41.94',
  ],
  portugueseAngola: [
    '12.54,-13.49 13.2,-13.6 14.2,-14.1 15.8,-13.6 15.6,-12.3 14.8,-11.2 15.4,-10.3 17,-10.4 17.4,-9.6 14.6,-8.7 13.37,-8.42 13.36,-8.69 13,-9.05 13.16,-9.39 13.21,-9.7 13.33,-10 13.5,-10.26 13.54,-10.42 13.72,-10.63 13.85,-11.05 13.78,-11.49 13.79,-11.81 13.69,-12.12 13.42,-12.52 12.98,-12.78 12.9,-13.03 12.54,-13.49',
  ],
  portugueseMozambique: [
    '31.4,-15.6 32,-16.6 33.6,-17.2 34,-19.4 34.2,-21 35,-22.4 34.6,-24.4 35.14,-24.55 35.25,-24.43 35.49,-24.07 35.54,-23.82 35.37,-23.8 35.49,-23.19 35.58,-22.96 35.49,-22.66 35.54,-22.38 35.32,-22.4 35.33,-22.04 35.27,-21.65 35.13,-21.4 35.12,-21.2 34.98,-20.81 34.76,-20.56 34.7,-20.4 34.76,-19.82 34.95,-19.81 35.37,-19.49 35.85,-18.99 36.13,-18.84 36.24,-18.86 36.4,-18.77 36.54,-18.52 36.9,-18.13 36.94,-17.99 37.24,-17.74 37.84,-17.39 38.14,-17.24 39.08,-16.97 39.24,-16.79 39.84,-16.44 39.79,-16.29 39.98,-16.23 40.11,-15.98 40.56,-15.47 40.65,-15.26 40.62,-15.12 40.7,-14.93 40.84,-14.79 40.82,-14.47 40.64,-14.39 40.72,-14.21 40.6,-14.17 40.55,-13.46 40.58,-12.64 40.5,-12.12 40.53,-12 40.43,-11.66 40.47,-11.45 40.4,-11.33 40.54,-11.07 40.52,-11.01 39.4,-11.2 39.3,-13 39,-15 37.5,-16.6 35.6,-16.6 34,-15.7 32.4,-15.4 31.4,-15.6',
  ],
  portugueseCeylon: [
    '79.71,8.07 79.86,6.83 80.1,6.15 80.27,6.01 80.5,5.95 80.72,5.98 81.38,6.24 81.64,6.43 81.77,6.61 81.86,6.9 81.87,7.29 81.67,7.78 81.44,8.12 81.37,8.43 81.23,8.51 81.2,8.66 80.71,9.37 80.25,9.8 79.98,9.81 80.09,9.58 80.12,9.33 80.06,9.1 79.93,8.9 79.94,8.69 79.85,8.41 79.81,8.05 79.71,8.07/80.35,6.95 80.35,8 80.7,8.4 81.3,8.2 81.55,7.3 81.3,6.7 80.7,6.6 80.35,6.95',
  ],
  portugueseTimor: [
    '125.07,-9.51 125.41,-9.28 125.95,-9.12 126.16,-9 126.38,-8.96 126.67,-8.78 126.92,-8.72 127.3,-8.42 126.97,-8.32 126.62,-8.46 125.8,-8.49 125.18,-8.65 124.92,-8.94 124.97,-9.06 124.97,-9.29 125.07,-9.51',
    '124.04,-9.34 124.09,-9.42 124.28,-9.43 124.41,-9.31 124.44,-9.19 124.04,-9.34',
  ],
  minasGerais: [
    '-50.99,-20.1 -50.58,-19.82 -49.28,-19.99 -49.28,-20.15 -49.2,-20.29 -48.81,-20.16 -48.36,-20.14 -48.18,-20.08 -48.05,-20.12 -47.46,-20 -47.24,-20.17 -47.29,-20.42 -47.11,-20.63 -47.21,-20.81 -47.12,-21.13 -46.99,-21.34 -46.51,-21.46 -46.56,-21.67 -46.67,-21.81 -46.6,-22.13 -46.7,-22.32 -46.45,-22.52 -46.29,-22.88 -45.79,-22.85 -45.67,-22.62 -45.41,-22.65 -45.06,-22.47 -44.44,-22.25 -44.22,-22.25 -43.82,-22.07 -43.46,-22.06 -43.34,-22 -43.06,-22.06 -42.28,-21.71 -42.37,-21.63 -42.1,-21 -42,-20.93 -41.81,-20.65 -41.8,-20.43 -41.72,-20.21 -41.4,-20.21 -41.31,-19.95 -41.19,-19.87 -41.16,-19.66 -40.96,-19.47 -40.94,-19.15 -41.09,-18.83 -40.93,-18.81 -41.03,-18.64 -41,-18.45 -41.14,-18.3 -40.91,-18.1 -40.91,-17.97 -40.43,-17.89 -40.22,-17.97 -40.21,-17.77 -40.48,-17.56 -40.61,-17.39 -40.52,-16.93 -40.3,-16.88 -40.25,-16.57 -40.14,-16.54 -39.94,-16.31 -39.86,-16.11 -40.23,-15.82 -40.94,-15.67 -41.16,-15.78 -41.33,-15.72 -41.36,-15.49 -41.8,-15.11 -42.09,-15.18 -42.63,-14.94 -42.95,-14.68 -43.23,-14.64 -43.49,-14.79 -43.82,-14.7 -43.88,-14.62 -43.8,-14.37 -43.84,-14.32 -44.32,-14.24 -44.84,-14.52 -44.88,-14.6 -45.23,-14.74 -45.32,-14.86 -45.55,-14.94 -45.71,-15.12 -45.93,-15.13 -46.08,-14.92 -46.3,-14.91 -46.39,-14.77 -46.58,-14.79 -46.55,-15.04 -46.89,-15.05 -46.94,-15.43 -46.87,-15.59 -46.86,-15.88 -47.13,-15.92 -47.3,-16.04 -47.35,-16.3 -47.45,-16.49 -47.27,-16.66 -47.15,-16.98 -47.5,-17.33 -47.53,-17.45 -47.29,-17.55 -47.27,-17.67 -47.36,-17.82 -47.28,-18.06 -47.93,-18.45 -48.23,-18.34 -48.95,-18.33 -49.18,-18.4 -49.34,-18.58 -49.55,-18.51 -49.68,-18.6 -50.25,-18.69 -50.37,-18.77 -50.53,-19.09 -50.71,-19.16 -50.96,-19.51 -51,-19.66 -50.99,-20.1',
  ],
  alAndalus: [
    '-9.48,38.8 -8.91,38.51 -8.81,37.43 -8.6,37.12 -7.83,37.01 -7.49,37.17 -6.88,37.19 -6.49,36.95 -6.04,36.19 -5.63,36.03 -5.17,36.42 -4.67,36.51 -4.37,36.72 -2.11,36.78 -1.8,37.23 -1.33,37.56 -0.82,37.58 -0.65,38.15 -0.38,38.44 0.2,38.76 -0.2,39.06 -0.33,39.52 1.03,41.06 1,41.4 0.6,42.1 -2.3,42.2 -3.5,41.5 -7,41 -8.67,41.11 -8.84,40.12 -9.37,39.34 -9.48,38.8',
  ],
  fatimid: [
    '7.6,35 8.4,33.2 11,31.6 15.4,30.8 18.79,30.36 18.19,30.78 17.35,31.08 16.12,31.26 15.5,31.66 15.18,32.39 13.28,32.91 12.75,32.8 12.28,32.86 10.72,33.51 10.16,33.85 10.2,34.35 10.53,34.54 11.12,35.24 11,35.63 10.59,35.89 10.53,36.32 11.13,36.87 10.57,36.88 10.2,37.21 9.69,37.34 8.82,37 8,36.88 7.6,35',
    '36,34.9 35.98,34.55 35.65,34.25 34.68,31.9 34.18,31.3 33.67,31.13 32.1,31.09 31.19,31.59 30.7,31.4 30.4,31.46 29.07,30.83 27.25,31.38 25.89,31.62 25.23,31.53 25.03,31.88 24.68,32.02 24.13,32.01 23.29,32.21 23.09,32.62 22.19,32.92 21.64,32.94 20.62,32.58 20.12,32.22 19.93,31.82 20.15,31.08 19.71,30.49 20,30.2 25,30.2 28.4,29 29.6,26.5 31.5,24.2 33,23.8 35.52,23.45 35.62,24.07 35.19,24.48 33.96,26.65 33.89,27.05 33.55,27.61 33.55,27.9 32.63,28.99 33.08,29.07 33.25,28.57 33.76,28.05 34.22,27.76 34.62,28.15 35.18,28.03 37.15,25.29 37.18,24.82 37.54,24.29 37.92,24.19 38.46,23.71 39.1,22.39 38.99,21.88 39.09,21.31 39.61,20.52 40.76,19.76 41.05,19.22 41.2,19.2 41.2,21.4 40.4,24.6 38.6,27.2 36.2,29.4 36.8,31.4 37.2,33.6 36,34.9',
  ],
  abbasid: [
    '41.05,19.22 41.23,18.68 41.75,17.89 42.29,17.43 42.38,17.12 42.7,16.74 42.84,16.03 42.72,15.65 43.09,14.01 43.28,13.64 43.23,13.27 43.48,12.84 43.93,12.62 45.06,12.85 45.66,13.34 46.79,13.47 47.41,13.66 47.99,14.05 48.67,14.05 49.35,14.64 51.6,15.34 52.22,15.66 52.17,15.96 52.58,16.47 53.61,16.76 54.07,17.01 55.06,17.04 55.48,17.84 56.27,17.95 56.55,18.17 56.66,18.59 57.18,18.9 57.81,19.02 57.72,19.61 57.86,20.24 58.47,20.41 58.9,21.11 59.37,21.5 59.8,22.22 58.58,23.64 57.22,23.92 56.64,24.47 56.37,25.02 56.43,26.33 56.16,26.21 55.94,25.79 54.75,24.81 54.4,24.28 53.89,24.08 52.65,24.15 51.91,23.99 51.77,24.25 51.31,24.34 51.59,24.96 51.49,25.52 51.54,25.9 51.26,26.15 51,25.98 50.56,25.09 50.03,26.11 50.21,26.31 49.99,26.83 48.91,27.63 48.18,28.98 47.97,29.62 47.98,30.01 48.45,29.94 48.92,30.12 49.55,30.03 49.98,30.21 50.65,29.42 50.68,29.15 51.06,28.73 51.28,28.13 51.67,27.84 52.48,27.62 52.69,27.32 53.71,26.73 54.9,26.56 55.65,26.98 56.36,27.2 56.98,26.91 57.33,25.79 57.8,25.65 58.8,25.55 59.05,25.42 59.46,25.48 61.41,25.1 62.32,25.13 62.57,25.25 63.49,25.21 63.72,25.39 64.66,25.18 64.78,25.31 65.68,25.36 66.43,25.58 66.7,25.23 66.7,24.86 67.17,24.76 67.31,24.17 67.67,23.81 68.04,23.85 68.43,23.55 69,24 70.6,26 69.4,28.6 67.2,30.6 67.4,33 70.6,37.6 72.4,39.8 71.4,41.6 68.2,42.4 64.6,41 61.5,41.6 58.2,42 54.6,39.4 54.2,37 52.19,36.62 51.12,36.74 50.53,37.01 50.13,37.41 49.47,37.5 48.96,37.89 48.85,38.82 49.36,39.35 49.48,40.09 49.98,40.32 48.6,41.8 45.5,41.4 43.6,39.6 41,38.4 36.4,37 35.81,36.31 35.96,36 35.77,35.59 36,34.9 37.2,33.6 36.8,31.4 36.2,29.4 38.6,27.2 40.4,24.6 41.2,21.4 41.2,19.2 41.05,19.22',
  ],
  mali: [
    '-17.54,14.76 -17.26,14.7 -16.97,14.4 -16.59,13.69 -16.82,13.34 -16.71,12.35 -16.14,11.92 -12,10.4 -10.2,9.6 -8,8.9 -5.6,9.8 -4.4,11.4 -3.4,13.2 -1.6,14.2 1,13.8 3.2,14.6 3.4,16.8 1.8,18.4 -0.4,18.6 -3.6,18.6 -7.2,18.4 -13.6,16.8 -16.54,16.27 -16.54,15.84 -17.15,14.92 -17.54,14.76',
  ],
  song: [
    '102.6,29 104,27.8 104.6,26.2 106,24.8 106.4,23.2 107.4,22.2 107.82,21.5 108.32,21.69 109.03,21.63 109.15,21.43 109.54,21.54 109.93,21.48 109.66,20.92 110.12,20.26 110.51,20.52 110.19,21.04 110.77,21.39 111.6,21.56 111.94,21.85 112.59,21.78 113.01,22.12 113.55,22.22 113.9,22.43 114.27,22.3 114.65,22.76 114.85,22.62 115.2,22.82 115.5,22.72 116.47,22.95 116.54,23.18 118.06,24.25 118.09,24.63 118.56,24.58 119.02,25.22 119.54,25.59 120.28,27.1 121.1,28.29 121.6,28.37 121.72,29.26 121.94,29.89 121.16,30.3 121,30.56 121.88,30.92 121.66,31.32 121.06,31.72 121.35,31.86 121.4,32.37 120.85,32.66 120.87,33.02 120.2,34.33 119.58,34.58 119.22,35.01 120.05,35.86 120.99,36.6 121.93,36.96 122.52,36.95 122.6,37.43 121.64,37.46 120.75,37.83 119.45,37.12 118.95,37.33 119.09,37.7 118.94,38.04 118.01,38.18 117.56,38.63 117.73,39.05 115.6,39.2 113.4,39.2 111.2,38.9 110.2,37.8 106,36.2 103.8,35.8 102.6,35 103.2,33.2 102.8,31 102.6,29',
    '108.64,18.91 108.7,18.54 109.52,18.22 110.45,18.75 110.97,19.88 110.17,20.05 109.22,19.84 109.18,19.67 108.69,19.34 108.64,18.91',
  ],
  byzantine: [
    '44.1,40.07 43.4,41.2 41.67,41.68 41.41,41.42 40.27,40.96 39.43,41.11 38.38,40.92 36.51,41.26 36.05,41.68 35.3,41.73 34.75,41.96 33.38,42.02 32.31,41.73 31.46,41.32 31.25,41.11 29.32,41.23 29.36,40.81 28.29,40.4 27.48,40.32 26.74,40.4 26.18,39.99 26.11,39.47 26.68,39.29 27.01,38.89 26.76,38.71 26.68,38.2 27.23,37.98 27.08,37.69 27.35,37.02 28.13,37.03 28.48,36.8 29.04,36.69 29.14,36.4 29.69,36.16 30.48,36.31 30.64,36.87 31.35,36.8 32.02,36.54 32.38,36.18 32.79,36.04 33.69,36.18 34.6,36.78 35.54,36.6 36.19,36.76 36.4,37 41,38.4 43.6,39.6 44.1,40.07',
    '15.1,40.6 15.41,40.05 15.69,39.99 16.2,38.76 15.97,38.71 15.72,37.94 16.06,37.94 16.55,38.41 16.56,38.71 17.17,39 17.11,39.38 16.6,39.64 16.53,39.86 16.93,40.46 17.87,40.28 18.08,39.94 18.49,40.1 17.95,40.66 16.01,41.44 15.96,41.94 15.54,41.92 15.1,40.6',
    '18.6,42.6 18.69,42.35 19.58,41.79 19.44,41.42 19.4,40.28 19.85,40.04 20.3,39.33 20.78,39.01 21.11,38.38 21.47,38.32 22.42,38.44 22.8,37.98 21.82,38.33 21.4,38.2 21.15,37.92 21.57,37.54 21.58,37.08 22.08,37.03 22.61,36.78 23.07,36.77 22.77,37.39 23.16,37.33 23.19,37.96 23.58,38.01 23.97,38.28 22.77,38.8 22.97,39.03 22.92,39.63 22.59,40.04 22.63,40.5 23.31,40.22 23.66,40.22 23.88,40.54 24.38,40.91 25.1,40.99 25.86,40.84 26.11,40.61 27.26,40.69 27.5,40.97 28.17,41.08 28.78,40.97 29.06,41.23 28.35,41.47 27.98,42.05 27.48,42.47 27.89,42.75 27.93,43.19 28.56,43.5 28.65,44.3 29.05,44.76 29.56,44.84 29.69,45.2 28.2,45.2 26,44 23,43.9 21.5,44.9 19.6,44.9 19.6,43.9 18.6,42.6',
    '22.87,38.87 23.25,38.8 23.76,38.4 24.1,38.67 23.47,38.85 23.31,39.03 22.87,38.87',
    '23.55,35.42 23.88,35.25 24.71,35.09 24.8,34.93 25.48,35.31 24.72,35.42 24.31,35.36 24.17,35.6 23.72,35.6 23.55,35.42',
    '32.3,35.08 32.45,34.73 32.94,34.58 33.51,34.81 34.06,35.47 33.46,35.34 32.94,35.39 32.88,35.18 32.3,35.08',
  ],
  us1783: [
    '-89.61,47.82 -89.96,47.29 -90.65,47.31 -92.29,46.66 -92.29,46.08 -92.69,45.91 -92.8,44.79 -91.32,43.94 -91.07,42.79 -90.69,42.61 -90.17,42.1 -90.44,41.56 -90.94,41.43 -90.95,41.02 -91.39,40.54 -91.5,40.23 -91.38,39.75 -90.92,39.39 -90.66,38.99 -90.13,38.83 -90.37,38.31 -89.52,37.64 -89.41,37.1 -89.12,36.91 -89.67,36.22 -90.14,35.11 -90.54,34.73 -91.21,33.68 -91.11,33.22 -91.15,32.63 -90.95,32.24 -91.29,31.88 -91.66,31 -89.74,31 -89.82,30.61 -89.52,30.19 -89.32,30.35 -88.93,30.41 -88.14,30.37 -88.01,30.69 -87.79,30.29 -87.91,30.26 -87.62,30.26 -87.41,30.64 -87.59,31 -85.01,31 -84.88,30.72 -82.24,30.57 -81.94,30.82 -81.5,30.73 -81.44,31.2 -81.36,31.17 -81.38,31.34 -81.19,31.52 -81.2,31.7 -80.72,32.26 -80.8,32.45 -80.6,32.29 -80.51,32.33 -80.47,32.42 -80.63,32.51 -79.97,32.65 -79.93,32.81 -79.39,33.06 -79.23,33.19 -79.23,33.4 -79.19,33.24 -79.03,33.54 -78.64,33.84 -78.01,33.91 -77.96,34.08 -77.93,33.94 -77.72,34.31 -77.38,34.53 -77.41,34.73 -76.73,34.71 -76.36,34.94 -76.51,35.27 -77.04,35.53 -76.77,35.44 -76.61,35.53 -76.49,35.4 -76.17,35.35 -75.9,35.56 -75.85,35.96 -76.06,35.69 -76.07,35.97 -76.73,35.96 -76.73,36.23 -76.68,36.08 -76.15,36.15 -76.15,36.28 -75.82,36.11 -75.97,36.54 -75.53,35.82 -75.95,36.79 -75.89,37.24 -75.16,38.14 -75.05,38.38 -75.09,38.74 -74.43,39.39 -74.06,39.99 -74.08,39.79 -73.98,40.42 -74.25,40.47 -73.91,41.02 -73.94,41.2 -73.87,41.07 -73.97,40.76 -72.92,41.29 -71.47,41.43 -71.32,41.74 -71.15,41.75 -71.14,41.5 -69.93,41.71 -70.16,42.1 -70,41.83 -70.31,41.73 -70.66,41.99 -70.67,42.12 -71.02,42.31 -70.61,42.64 -70.83,42.83 -70.24,43.7 -69.97,43.86 -69.81,43.77 -69.65,43.99 -69.62,43.88 -69.56,43.98 -69.5,43.9 -69.08,44.08 -68.96,44.43 -68.76,44.57 -68.71,44.44 -68.81,44.34 -68.53,44.26 -68.45,44.51 -68.22,44.52 -68.06,44.38 -67.08,44.76 -67.13,45.14 -67.47,45.29 -67.43,45.6 -67.8,45.72 -67.81,47.09 -67.97,47.19 -68.36,47.34 -68.9,47.2 -69.06,47.31 -69.05,47.43 -69.27,47.43 -69.88,46.84 -70.29,46.11 -70.29,45.91 -70.69,45.43 -70.89,45.26 -71.36,45.26 -71.52,45.01 -74.8,45 -75.4,44.77 -76.1,44.33 -76.82,43.63 -78.54,43.63 -79.17,43.47 -78.94,42.86 -80.07,42.43 -81.28,42.21 -82.56,41.68 -83.13,41.96 -83.04,42.31 -82.54,42.64 -82.14,43.57 -82.49,45.1 -82.73,45.43 -83.59,45.82 -83.47,46.01 -83.59,46.1 -83.98,46.08 -84.12,46.51 -84.56,46.46 -85.09,46.99 -87.8,48.08 -88.56,48.27 -89.5,48 -89.61,47.82',
  ],
  usLouisiana: [
    '-89.5,48 -90.84,48.2 -91.52,48.06 -93,48.61 -93.71,48.53 -94.62,48.74 -95.16,48.99 -113.91,48.99 -112.5,46.4 -113.5,45.1 -111.1,44.6 -109.6,43.3 -107.4,42 -106.4,41 -106.4,39.2 -104.6,38.2 -102,38.05 -100,37.75 -100,34.56 -96.5,33.8 -94.05,33.55 -94.05,32 -93.55,31.2 -93.75,29.76 -93.18,29.78 -92.26,29.56 -91.89,29.84 -91.33,29.51 -91.29,29.29 -90.75,29.13 -90.38,29.3 -90.1,29.18 -89.59,29.92 -90.41,30.14 -90.23,30.38 -89.52,30.19 -89.82,30.61 -89.74,31 -91.66,31 -91.29,31.88 -90.95,32.24 -91.15,32.63 -91.11,33.22 -91.21,33.68 -90.54,34.73 -90.14,35.11 -89.67,36.22 -89.12,36.91 -89.41,37.1 -89.52,37.64 -90.37,38.31 -90.13,38.83 -90.66,38.99 -90.92,39.39 -91.38,39.75 -91.5,40.23 -91.39,40.54 -90.95,41.02 -90.94,41.43 -90.44,41.56 -90.17,42.1 -90.69,42.61 -91.07,42.79 -91.32,43.94 -92.8,44.79 -92.69,45.91 -92.29,46.08 -92.29,46.66 -90.65,47.31 -89.96,47.29 -89.5,48',
  ],
  usExpansion: [
    '-87.51,30.37 -86.26,30.49 -85.35,29.88 -85.32,29.68 -84.38,29.91 -84.04,30.1 -83.69,29.93 -82.65,28.89 -82.84,27.85 -82.66,27.72 -82.44,27.06 -81.87,26.44 -81.72,25.98 -81.36,25.83 -81.1,25.32 -80.74,25.16 -80.37,25.33 -80.13,25.83 -80.04,26.57 -80.65,28.18 -80.52,28.49 -81.25,29.79 -81.5,30.73 -81.94,30.82 -82.24,30.57 -84.88,30.72 -85.01,31 -87.59,31 -87.41,30.64 -87.51,30.37',
    '-113.91,48.99 -122.79,48.99 -122.24,48.01 -123.98,48.17 -124.63,48.38 -124.62,47.9 -124.38,47.66 -124.07,46.74 -123.93,45.58 -124.15,43.69 -124.54,42.81 -124.07,41.38 -124.37,40.49 -124.32,40.25 -123.88,39.86 -123.7,38.91 -122.47,37.84 -122.39,37.21 -121.79,36.73 -121.88,36.33 -120.63,35.08 -120.48,34.47 -119.61,34.42 -119.14,34.11 -118.51,34.02 -117.47,33.3 -117.13,32.53 -114.72,32.72 -114.84,32.51 -111.04,31.32 -108.21,31.33 -108.21,31.78 -106.45,31.77 -104.98,30.65 -104.4,29.57 -103.26,29 -102.89,29.22 -102.73,29.64 -102.27,29.87 -101.44,29.78 -100.66,29.07 -100.3,28.33 -99.51,27.55 -99.44,27.04 -99.11,26.45 -97.36,25.87 -97.15,25.96 -97.4,26.4 -97.55,26.97 -97.17,27.88 -97.16,28.14 -96.56,28.37 -96.45,28.59 -95.85,28.64 -95.27,28.96 -94.89,29.37 -93.75,29.76 -93.55,31.2 -94.05,32 -94.05,33.55 -96.5,33.8 -100,34.56 -100,37.75 -102,38.05 -104.6,38.2 -106.4,39.2 -106.4,41 -107.4,42 -109.6,43.3 -111.1,44.6 -113.5,45.1 -112.5,46.4 -113.91,48.99',
  ],
  haiti: [
    '-71.78,19.72 -73.12,19.9 -73.05,19.61 -72.7,19.44 -72.81,19.07 -72.35,18.67 -72.79,18.43 -74.23,18.66 -74.42,18.35 -73.88,18.04 -73.39,18.25 -72.88,18.15 -72.06,18.23 -72,18.6 -71.74,18.73 -71.66,19.13 -71.78,19.72',
  ],
  mexico: [
    '-117.13,32.53 -116.66,31.56 -116.06,30.8 -115.67,29.76 -114.99,29.38 -114.05,28.43 -114.3,27.87 -114.99,27.74 -114.45,27.22 -113.84,26.97 -113.6,26.72 -113.21,26.86 -113.02,26.58 -112.38,26.21 -112.06,25.49 -112.07,24.84 -110.36,23.6 -109.92,22.89 -109.46,23.21 -109.42,23.48 -110.02,24.17 -110.55,24.21 -110.68,24.79 -111.03,25.53 -111.29,25.79 -111.57,26.71 -112.01,26.97 -112.33,27.52 -112.73,27.83 -112.87,28.42 -113.5,28.93 -113.76,29.37 -114.37,29.83 -114.65,30.24 -114.63,30.51 -114.88,31.16 -114.84,31.8 -113.05,31.18 -113.11,30.79 -112.16,29.02 -111.12,27.97 -110.53,27.86 -110.48,27.32 -109.94,27.08 -109.75,26.7 -109.48,26.71 -109.2,26.31 -109.43,26.03 -109.38,25.73 -108.37,25.19 -107.95,24.61 -106.94,23.88 -105.79,22.63 -105.65,21.99 -105.21,21.49 -105.24,21.12 -105.67,20.39 -105.48,19.98 -104.94,19.31 -103.91,18.83 -103.44,18.33 -102.7,18.06 -101.85,17.92 -101.6,17.65 -100.85,17.2 -99.69,16.72 -98.76,16.53 -98.52,16.3 -97.75,15.97 -97.18,15.91 -96.51,15.65 -95.46,15.97 -94.9,16.42 -94.66,16.2 -94.37,16.28 -93.92,16.05 -92.24,14.55 -92.07,15.07 -92.19,15.32 -91.74,16.07 -90.45,16.07 -90.42,16.39 -91.41,17.26 -90.99,17.25 -90.99,17.82 -89.16,17.81 -88.81,17.97 -88.52,18.45 -88.2,18.72 -87.76,18.45 -87.42,19.58 -87.47,20.1 -86.86,20.89 -86.82,21.42 -88.13,21.62 -89.82,21.27 -90.35,21.01 -90.51,19.91 -90.74,19.35 -91.34,18.9 -91.28,18.62 -91.8,18.47 -91.97,18.72 -94.55,18.17 -94.8,18.51 -95.18,18.7 -95.82,18.75 -96.29,19.34 -96.46,19.87 -97.12,20.61 -97.64,21.6 -97.86,22.62 -97.67,24.39 -97.15,25.96 -97.36,25.87 -99.11,26.45 -99.44,27.04 -99.51,27.55 -100.3,28.33 -100.66,29.07 -101.44,29.78 -102.27,29.87 -102.73,29.64 -102.89,29.22 -103.26,29 -104.4,29.57 -104.98,30.65 -106.45,31.77 -108.21,31.78 -108.21,31.33 -111.04,31.32 -114.84,32.51 -114.72,32.72 -117.13,32.53',
  ],
  centralAmerica: [
    '-92.24,14.55 -91.82,14.23 -91.15,13.93 -90.61,13.93 -89.8,13.56 -89.28,13.48 -88.51,13.18 -87.93,13.18 -87.71,13.36 -87.41,13.13 -87.67,12.9 -86.76,12.16 -86.47,11.74 -85.75,11.09 -85.67,10.75 -85.83,10.4 -85.62,9.9 -85.11,9.58 -84.66,9.65 -83.9,9.28 -83.64,9.04 -83.73,8.61 -83.16,8.59 -82.88,8.07 -83,8.37 -82.94,9.45 -82.56,9.58 -82.78,9.67 -83.45,10.47 -83.87,11.3 -83.65,11.64 -83.77,11.93 -83.51,12.41 -83.57,13.32 -83.41,14 -83.19,14.34 -83.3,14.75 -83.16,14.99 -83.37,15.24 -83.76,15.22 -84.26,15.82 -84.97,15.99 -85.48,15.9 -85.78,16 -86.36,15.78 -86.91,15.76 -87.62,15.91 -88.13,15.7 -88.54,15.85 -89.24,15.89 -89.16,17.81 -90.99,17.82 -90.99,17.25 -91.41,17.26 -90.42,16.39 -90.45,16.07 -91.74,16.07 -92.19,15.32 -92.07,15.07 -92.24,14.55',
  ],
  granColombia: [
    '-82.88,8.07 -82.68,8.32 -81.73,8.14 -81.5,7.72 -81.04,7.71 -80.85,7.22 -80.44,7.27 -80.08,7.67 -80.46,8.08 -80.37,8.29 -79.75,8.6 -79.44,9.01 -79.09,9 -78.11,8.38 -78.42,8.06 -78.17,7.54 -77.36,6.5 -77.47,6.18 -77.25,5.78 -77.4,5.42 -77.29,4.72 -77.43,4.06 -77.17,3.86 -77.24,3.59 -77.67,2.88 -78.12,2.49 -78.62,2.31 -78.9,1.21 -80.09,0.78 -80.03,0.41 -80.13,-0.01 -80.48,-0.37 -80.55,-0.85 -80.9,-1.08 -80.77,-2.08 -80.96,-2.19 -80.45,-2.63 -79.73,-2.58 -79.92,-3.09 -80.32,-3.39 -80.18,-3.88 -80.51,-4.07 -80.49,-4.39 -80.14,-4.3 -79.64,-4.45 -79.33,-4.93 -79.08,-4.99 -78.42,-3.78 -78.35,-3.43 -77.86,-2.98 -76.68,-2.56 -76.09,-2.13 -75.57,-1.53 -75.26,-0.56 -75.48,-0.16 -75.14,-0.05 -74.8,-0.2 -74.42,-0.58 -74.25,-0.97 -73.66,-1.25 -73.5,-1.69 -73.2,-1.83 -73.15,-2.28 -72.4,-2.43 -71.75,-2.15 -71.4,-2.33 -70.91,-2.22 -70.07,-2.75 -70.74,-3.78 -70.34,-3.81 -69.97,-4.24 -69.4,-1.19 -69.67,-0.48 -70.07,-0.14 -70.05,0.58 -69.16,0.86 -69.36,1.06 -69.85,1.06 -69.85,1.71 -68.18,1.72 -67.82,1.79 -67.35,2.09 -66.88,1.22 -66.43,0.82 -66.06,0.79 -65.68,0.98 -65.36,0.87 -65.1,1.11 -64.11,1.62 -64.04,1.9 -63.39,2.22 -63.39,2.41 -63.92,2.45 -64.22,3.2 -64.22,3.59 -64.57,3.9 -64.26,4.14 -64.02,3.93 -63.29,3.92 -62.97,3.59 -62.71,4.02 -62.15,4.1 -61,4.54 -60.6,4.99 -61.38,5.91 -61.13,6.21 -61.15,6.69 -60.4,6.95 -60.72,7.5 -60.51,7.81 -60.03,8.05 -59.83,8.31 -60.02,8.55 -60.8,8.59 -61.3,8.41 -61.05,9.1 -60.79,9.36 -62.52,10.18 -62.84,10.42 -62.7,10.75 -63.87,10.66 -64.85,10.1 -65.13,10.07 -65.85,10.26 -66.25,10.63 -67.87,10.47 -68.23,10.57 -68.4,11.16 -68.83,11.43 -69.63,11.48 -70,12.18 -70.29,11.89 -70.23,11.37 -71.47,10.96 -71.54,10.78 -71.39,10.26 -71.05,9.71 -71.09,9.35 -71.3,9.13 -71.69,9.07 -72.11,9.82 -71.59,10.66 -71.95,11.41 -71.87,11.63 -71.49,11.72 -71.14,12.05 -71.26,12.34 -71.71,12.42 -72.14,12.19 -72.28,11.89 -73.31,11.3 -74.06,11.34 -74.45,10.99 -74.84,11.11 -75.45,10.61 -75.67,10.2 -75.64,9.45 -76.14,9.27 -76.28,8.99 -76.89,8.62 -76.85,8.09 -78.08,9.24 -79.58,9.6 -80.13,9.21 -81.35,8.78 -82.24,9.03 -82.56,9.58 -82.94,9.45 -83,8.37 -82.88,8.07',
  ],
  peruRepublic: [
    '-80.32,-3.39 -80.8,-3.73 -81.28,-4.32 -81.34,-4.67 -81.11,-5.03 -80.88,-5.76 -81.18,-5.94 -80.81,-6.28 -80.11,-6.65 -79.76,-7.07 -79.38,-7.84 -78.76,-8.62 -78.19,-10.09 -77.74,-10.84 -77.63,-11.29 -77.22,-11.66 -77.15,-12.06 -76.83,-12.35 -76.18,-13.52 -76.29,-14.13 -75.93,-14.63 -75.53,-14.9 -75.1,-15.41 -73.82,-16.15 -72.47,-16.71 -71.53,-17.29 -71.34,-17.68 -70.42,-18.35 -69.93,-18.21 -69.85,-17.7 -69.51,-17.51 -69.62,-17.2 -69.02,-16.64 -68.91,-16.26 -69.22,-16.15 -69.42,-15.6 -69.17,-15.24 -69.37,-14.96 -69.23,-14.6 -68.88,-14.2 -69.07,-13.68 -68.98,-12.88 -68.69,-12.5 -69.58,-10.95 -70.64,-11.01 -70.64,-9.48 -71.24,-9.97 -72.18,-10 -72.38,-9.51 -73.21,-9.41 -72.97,-8.99 -73.55,-8.35 -74,-7.56 -73.75,-7.34 -73.76,-6.91 -73.14,-6.47 -73.24,-6.1 -72.98,-5.63 -72.89,-5.12 -71.84,-4.5 -70.97,-4.35 -70.8,-4.17 -69.97,-4.24 -70.34,-3.81 -70.74,-3.78 -70.07,-2.75 -70.91,-2.22 -71.4,-2.33 -71.75,-2.15 -72.4,-2.43 -73.15,-2.28 -73.2,-1.83 -73.5,-1.69 -73.66,-1.25 -74.25,-0.97 -74.42,-0.58 -74.8,-0.2 -75.14,-0.05 -75.48,-0.16 -75.26,-0.56 -75.57,-1.53 -76.09,-2.13 -76.68,-2.56 -77.86,-2.98 -78.35,-3.43 -78.42,-3.78 -79.08,-4.99 -79.33,-4.93 -79.64,-4.45 -80.14,-4.3 -80.49,-4.39 -80.51,-4.07 -80.18,-3.88 -80.32,-3.39',
  ],
  bolivia: [
    '-69.51,-17.51 -69.31,-17.94 -69.09,-18.05 -68.97,-18.97 -68.46,-19.43 -68.7,-19.72 -68.75,-20.46 -68.2,-21.3 -67.88,-22.82 -67.19,-22.82 -66.71,-22.22 -66.37,-22.11 -66.1,-21.84 -65.77,-22.1 -65.06,-22.1 -64.61,-22.23 -64.37,-22.76 -63.98,-22.07 -63.82,-22.01 -62.84,-22 -62.65,-22.23 -62.28,-21.07 -62.28,-20.56 -61.76,-19.65 -60.01,-19.3 -59.09,-19.29 -58.18,-19.82 -58.16,-20.16 -58.13,-19.74 -57.8,-19.08 -57.57,-18.28 -57.83,-17.51 -58.4,-17.23 -58.54,-16.33 -60.18,-16.27 -60.3,-14.62 -60.51,-13.79 -61.08,-13.49 -61.79,-13.53 -62.18,-13.13 -62.77,-13 -63.07,-12.67 -64.42,-12.44 -64.51,-12.25 -64.99,-11.98 -65.39,-11.25 -65.33,-10.89 -65.44,-10.45 -65.31,-10.25 -65.4,-9.71 -66.73,-9.98 -68.07,-10.7 -68.4,-11.02 -69.58,-10.95 -68.69,-12.5 -68.98,-12.88 -69.07,-13.68 -68.88,-14.2 -69.23,-14.6 -69.37,-14.96 -69.17,-15.24 -69.42,-15.6 -69.22,-16.15 -68.91,-16.26 -69.02,-16.64 -69.62,-17.2 -69.51,-17.51',
  ],
  chile: [
    '-70.42,-18.35 -70.15,-19.81 -70.2,-20.73 -70.09,-21.49 -70.33,-22.85 -70.56,-23.06 -70.49,-23.78 -70.57,-24.64 -70.45,-25.17 -70.71,-25.78 -70.65,-26.33 -71.19,-28.38 -71.52,-28.93 -71.32,-29.65 -71.4,-30.14 -71.67,-30.33 -71.45,-32.66 -71.74,-33.1 -71.66,-33.65 -72,-34.17 -72.22,-35.1 -72.62,-35.59 -72.87,-36.39 -73.12,-36.69 -73.22,-37.17 -73.6,-37.19 -73.66,-37.7 -73.46,-38.04 -73.53,-38.37 -73.23,-39.22 -73.41,-39.79 -73.67,-40.08 -73.97,-41.12 -73.52,-41.8 -73.01,-41.54 -72.67,-41.66 -72.5,-41.98 -72.79,-42.3 -73,-43.63 -73.27,-44.17 -72.66,-44.44 -72.74,-44.73 -73.36,-44.98 -73.55,-45.48 -74.04,-45.42 -74.16,-45.77 -75.07,-45.87 -74.92,-46.16 -75.66,-46.61 -74.15,-46.97 -74.16,-47.18 -74.65,-47.7 -74.58,-48.27 -74.34,-48.6 -74.33,-49.97 -75.09,-50.68 -74.81,-51.06 -73.9,-51.33 -73.97,-51.78 -73.52,-52.04 -74.01,-52.64 -73.05,-53.24 -72.46,-53.25 -71.39,-52.76 -71.4,-53.11 -72.17,-53.63 -71.3,-53.88 -71,-53.78 -70.8,-52.77 -69.56,-52.42 -69.24,-52.21 -68.44,-52.36 -69.96,-52.01 -71.92,-51.99 -72.41,-51.54 -72.28,-50.91 -72.51,-50.61 -73.15,-50.74 -73.5,-50.13 -73.58,-49.58 -72.61,-48.79 -72.35,-48.37 -72.52,-47.88 -72.35,-47.49 -71.9,-47.2 -71.94,-46.83 -71.7,-46.58 -71.88,-46.16 -71.77,-45.72 -71.35,-45.23 -71.6,-44.98 -71.26,-44.76 -71.21,-44.44 -71.82,-44.38 -71.68,-43.93 -71.9,-43.44 -71.78,-43.17 -72.15,-42.99 -72.12,-42.3 -71.76,-42.1 -71.91,-41.65 -71.93,-40.69 -71.7,-40.34 -71.72,-39.64 -71.54,-39.6 -71.43,-38.99 -70.95,-38.74 -71.03,-38.04 -71.17,-37.76 -71.06,-36.52 -70.4,-36.06 -70.47,-35.33 -70.29,-34.73 -69.85,-34.22 -69.8,-33.4 -70.02,-33.27 -70.17,-32.47 -70.59,-31.57 -70.52,-31.15 -70.16,-30.44 -69.96,-30.36 -70.03,-29.32 -69.83,-29.1 -69.66,-28.41 -69.17,-27.92 -68.85,-27.15 -68.35,-27.03 -68.58,-26.52 -68.41,-26.15 -68.6,-25.49 -68.38,-25.09 -68.56,-24.84 -68.25,-24.39 -67.36,-24.03 -67.01,-23 -67.19,-22.82 -67.88,-22.82 -68.2,-21.3 -68.75,-20.46 -68.7,-19.72 -68.46,-19.43 -68.97,-18.97 -69.09,-18.05 -69.31,-17.94 -69.51,-17.51 -69.85,-17.7 -69.93,-18.21 -70.42,-18.35',
    '-68.63,-52.65 -69.76,-52.73 -70.39,-53.03 -70.09,-53.42 -70.87,-53.88 -70.9,-54.34 -71.44,-54.62 -70.5,-54.81 -69.72,-54.71 -69.49,-54.86 -68.65,-54.85 -68.63,-52.65',
    '-73.77,-43.35 -73.44,-42.94 -73.79,-42.59 -73.47,-42.47 -73.53,-41.9 -74.04,-41.8 -74.35,-43.26 -73.77,-43.35',
    '-74.48,-49.15 -74.79,-48.71 -75.18,-49.08 -75.3,-49.85 -74.59,-50.01 -74.48,-49.15',
    '-72.92,-53.48 -73.69,-53.43 -73.3,-53.94 -72.21,-53.81 -72.92,-53.48',
    '-69.7,-54.92 -69.98,-55.15 -69.41,-55.44 -68.29,-55.52 -68.28,-55.26 -68.9,-55.02 -69.7,-54.92',
    '-73.74,-44.39 -74.5,-44.47 -74.62,-44.65 -74.1,-45.33 -73.73,-45.12 -73.98,-44.49 -73.74,-44.39',
  ],
  argentina: [
    '-67.19,-22.82 -67.01,-23 -67.36,-24.03 -68.25,-24.39 -68.56,-24.84 -68.38,-25.09 -68.6,-25.49 -68.41,-26.15 -68.58,-26.52 -68.35,-27.03 -68.85,-27.15 -69.17,-27.92 -69.66,-28.41 -69.83,-29.1 -70.03,-29.32 -69.96,-30.36 -70.16,-30.44 -70.52,-31.15 -70.59,-31.57 -70.17,-32.47 -70.02,-33.27 -69.8,-33.4 -69.85,-34.22 -70.29,-34.73 -70.47,-35.33 -70.4,-36.06 -71.06,-36.52 -71.17,-37.76 -71.03,-38.04 -70.95,-38.74 -71.43,-38.99 -71.54,-39.6 -71.72,-39.64 -71.7,-40.34 -71.93,-40.69 -71.91,-41.65 -71.76,-42.1 -72.12,-42.3 -72.15,-42.99 -71.78,-43.17 -71.9,-43.44 -71.68,-43.93 -71.82,-44.38 -71.21,-44.44 -71.26,-44.76 -71.6,-44.98 -71.35,-45.23 -71.77,-45.72 -71.88,-46.16 -71.7,-46.58 -71.94,-46.83 -71.9,-47.2 -72.35,-47.49 -72.52,-47.88 -72.35,-48.37 -72.61,-48.79 -73.58,-49.58 -73.5,-50.13 -73.15,-50.74 -72.51,-50.61 -72.28,-50.91 -72.41,-51.54 -71.92,-51.99 -69.96,-52.01 -68.44,-52.36 -69.03,-51.64 -69.24,-50.95 -68.94,-50.38 -67.78,-49.86 -67.68,-49.25 -67.03,-48.63 -65.81,-47.94 -65.74,-47.34 -66,-47.09 -66.78,-47.01 -67.56,-46.35 -67.56,-45.97 -66.94,-45.26 -66.19,-44.96 -65.64,-45.01 -65.65,-44.66 -65.36,-44.48 -65.28,-43.63 -64.99,-43.29 -64.43,-43.06 -65.03,-42.76 -64.65,-42.53 -64.13,-42.86 -63.69,-42.81 -63.6,-42.41 -64.42,-42.43 -65.06,-41.97 -65.13,-40.88 -64.85,-40.81 -63.77,-41.15 -62.96,-41.11 -62.4,-40.89 -62.29,-39.9 -62.05,-39.37 -62.34,-39.15 -62.07,-38.92 -61.11,-38.99 -59.83,-38.84 -58.18,-38.44 -57.55,-38.09 -57.4,-37.74 -56.67,-36.85 -56.7,-36.43 -57.26,-36.14 -57.35,-35.72 -57.16,-35.51 -57.3,-35.19 -58.28,-34.68 -58.55,-33.66 -58.42,-33.11 -58.17,-32.96 -58.19,-31.92 -57.81,-30.86 -57.87,-30.59 -57.61,-30.19 -56.94,-29.59 -55.73,-28.2 -55.1,-27.87 -54.83,-27.55 -54.33,-27.42 -53.84,-27.12 -53.67,-26.23 -53.89,-25.67 -54.15,-25.52 -54.62,-25.58 -54.68,-26.31 -54.83,-26.65 -55.43,-27.01 -55.79,-27.42 -56.16,-27.32 -56.44,-27.55 -58.64,-27.2 -58.19,-26.63 -58.2,-26.38 -57.59,-25.41 -57.82,-25.14 -58.37,-24.96 -59.89,-24.09 -60.84,-23.86 -61.8,-23.18 -62.84,-22 -63.98,-22.07 -64.37,-22.76 -64.61,-22.23 -65.06,-22.1 -65.77,-22.1 -66.1,-21.84 -66.37,-22.11 -66.71,-22.22 -67.19,-22.82',
    '-68.65,-54.85 -66.93,-54.92 -66.51,-55.03 -65.35,-54.88 -67.29,-54.05 -68.01,-53.56 -68.28,-52.98 -68.63,-52.65 -68.65,-54.85',
  ],
  paraguayUruguay: [
    '-62.65,-22.23 -61.8,-23.18 -60.84,-23.86 -59.89,-24.09 -58.37,-24.96 -57.82,-25.14 -57.59,-25.41 -58.2,-26.38 -58.19,-26.63 -58.64,-27.2 -56.44,-27.55 -56.16,-27.32 -55.79,-27.42 -55.43,-27.01 -54.83,-26.65 -54.68,-26.31 -54.62,-25.58 -54.24,-24.05 -54.63,-23.81 -55.37,-23.99 -55.85,-22.31 -56.52,-22.1 -56.94,-22.27 -57.99,-22.05 -57.83,-21 -58.16,-20.16 -58.18,-19.82 -59.09,-19.29 -60.01,-19.3 -61.76,-19.65 -62.28,-20.56 -62.28,-21.07 -62.65,-22.23',
    '-58.2,-32.47 -58.08,-32.89 -58.35,-33.26 -58.4,-33.91 -57.83,-34.48 -57.17,-34.45 -56.86,-34.68 -56.12,-34.91 -55.67,-34.78 -54.9,-34.93 -54.17,-34.67 -53.79,-34.38 -53.37,-33.74 -53.53,-33.17 -53.13,-32.74 -53.6,-32.4 -53.76,-32.06 -54.22,-31.86 -54.59,-31.49 -55.25,-31.23 -55.56,-30.88 -55.87,-31.07 -56.18,-30.63 -56.83,-30.11 -57.21,-30.28 -57.61,-30.19 -57.87,-30.59 -57.81,-30.86 -58.19,-31.92 -58.2,-32.47',
  ],
  brazilEmpire: [
    '-69.97,-4.24 -70.8,-4.17 -70.97,-4.35 -71.84,-4.5 -72.89,-5.12 -72.98,-5.63 -73.24,-6.1 -73.14,-6.47 -73.76,-6.91 -73.75,-7.34 -74,-7.56 -73.55,-8.35 -72.97,-8.99 -73.21,-9.41 -72.38,-9.51 -72.18,-10 -71.24,-9.97 -70.64,-9.48 -70.64,-11.01 -70.22,-11.05 -69.58,-10.95 -68.4,-11.02 -68.07,-10.7 -66.73,-9.98 -65.4,-9.71 -65.31,-10.25 -65.44,-10.45 -65.33,-10.89 -65.39,-11.25 -64.99,-11.98 -64.51,-12.25 -64.42,-12.44 -63.07,-12.67 -62.77,-13 -62.18,-13.13 -61.79,-13.53 -61.08,-13.49 -60.51,-13.79 -60.3,-14.62 -60.18,-16.27 -58.54,-16.33 -58.4,-17.23 -57.83,-17.51 -57.57,-18.28 -57.8,-19.08 -58.13,-19.74 -58.16,-20.16 -57.83,-21 -57.99,-22.05 -56.94,-22.27 -56.52,-22.1 -55.85,-22.31 -55.37,-23.99 -54.63,-23.81 -54.24,-24.05 -54.62,-25.58 -54.15,-25.52 -53.89,-25.67 -53.67,-26.23 -53.84,-27.12 -54.33,-27.42 -54.83,-27.55 -55.1,-27.87 -55.73,-28.2 -56.94,-29.59 -57.61,-30.19 -57.21,-30.28 -56.83,-30.11 -56.18,-30.63 -55.87,-31.07 -55.56,-30.88 -55.25,-31.23 -54.59,-31.49 -54.22,-31.86 -53.76,-32.06 -53.6,-32.4 -53.13,-32.74 -53.53,-33.17 -53.37,-33.74 -52.65,-33.14 -52.13,-32.17 -52.19,-31.89 -51.97,-31.38 -51.46,-31.05 -51.16,-30.36 -50.3,-30.43 -49.75,-29.36 -49.27,-28.87 -48.8,-28.58 -48.62,-28.08 -48.55,-27.2 -48.68,-26.7 -48.55,-25.82 -47.88,-25 -46.87,-24.24 -45.97,-23.8 -45.42,-23.69 -44.64,-23.06 -43.87,-22.91 -43.53,-23.05 -42.04,-22.95 -41.98,-22.58 -41.71,-22.31 -41.12,-22.08 -41.05,-21.51 -40.79,-20.91 -40.4,-20.57 -39.7,-19.28 -39.74,-18.64 -39.49,-17.99 -39.15,-17.7 -39.22,-17.32 -38.88,-15.86 -39.06,-14.65 -38.94,-14.03 -39.09,-13.59 -38.84,-13.15 -38.79,-12.78 -38.24,-12.84 -36.94,-10.82 -36.4,-10.48 -35.16,-8.93 -34.83,-7.97 -34.81,-7.29 -35.24,-5.57 -35.55,-5.13 -36.59,-5.1 -37.17,-4.91 -38.05,-4.22 -38.48,-3.72 -39.96,-2.86 -40.47,-2.8 -41.32,-2.94 -41.88,-2.75 -42.25,-2.79 -42.94,-2.47 -44.31,-2.54 -44.65,-1.75 -45.08,-1.47 -45.64,-1.35 -46.22,-1.03 -46.62,-0.97 -46.81,-0.78 -47.4,-0.63 -48.12,-0.74 -48.99,-1.83 -49.31,-1.73 -49.72,-1.93 -50,-1.83 -50.4,-2.02 -50.69,-1.76 -50.92,-1.12 -51.95,-1.59 -51.7,-0.76 -51.28,-0.09 -50.82,0.17 -49.9,1.16 -49.96,1.66 -50.46,1.83 -50.66,2.13 -51.22,4.09 -51.46,4.31 -51.99,3.7 -52.7,2.36 -52.96,2.18 -53.77,2.35 -54.13,2.12 -55.01,2.59 -56.13,2.3 -56.02,1.84 -56.48,1.94 -56.84,1.88 -57.12,2.01 -57.59,1.7 -58.34,1.59 -58.51,1.28 -58.86,1.2 -59.23,1.38 -59.76,1.9 -59.76,2.27 -59.99,2.69 -59.85,3.59 -59.55,3.93 -59.83,4.48 -60.11,4.51 -59.99,5.08 -60.14,5.24 -60.74,5.2 -60.6,4.99 -61,4.54 -62.15,4.1 -62.71,4.02 -62.97,3.59 -63.29,3.92 -64.02,3.93 -64.26,4.14 -64.57,3.9 -64.22,3.59 -64.22,3.2 -63.92,2.45 -63.39,2.41 -63.39,2.22 -64.04,1.9 -64.11,1.62 -65.1,1.11 -65.36,0.87 -65.68,0.98 -66.06,0.79 -66.43,0.82 -66.88,1.22 -67.35,2.09 -67.82,1.79 -68.18,1.72 -69.85,1.71 -69.85,1.06 -69.36,1.06 -69.16,0.86 -70.05,0.58 -70.07,-0.14 -69.67,-0.48 -69.4,-1.19 -69.97,-4.24',
    '-49.63,-0.23 -50.25,-0.12 -50.65,-0.27 -50.77,-0.65 -50.76,-1.24 -50.51,-1.79 -49.59,-1.71 -48.93,-1.48 -48.38,-0.35 -49.12,-0.16 -49.63,-0.23',
    '-51.83,-1.43 -51.28,-1.02 -51.16,-0.67 -51.55,-0.65 -51.83,-1.43',
  ],
  napoleonicFrance: [
    '7.05,53.38 7.13,53.34 6.06,53.41 4.68,52.81 4.48,52.31 3.59,51.45 1.91,50.99 1.58,50.74 1.55,50.29 1.25,50 0.19,49.7 -0.16,49.3 -1.14,49.39 -1.26,49.68 -1.86,49.68 -1.44,48.64 -2.45,48.65 -2.69,48.54 -3.23,48.84 -4.72,48.54 -4.39,48.37 -4.63,48.09 -4.31,47.82 -3.16,47.69 -2.02,47.04 -1.79,46.51 -1.15,46.31 -1.07,45.81 -1.25,44.56 -1.48,43.56 -1.79,43.41 -1.29,43.06 -0.04,42.69 1.43,42.6 2.03,42.35 3.21,42.43 3.05,42.92 3.26,43.19 4.05,43.59 4.63,43.39 5.06,43.44 5.41,43.23 6.12,43.07 6.49,43.17 7.18,43.66 7.96,43.85 8.76,44.43 10.11,44.02 10.55,43.15 10.5,42.94 11.66,42.28 11.83,42.03 13.04,41.23 13.74,41.24 13.89,41.72 13.1,42.02 13.32,42.2 12.69,43.43 11.71,43.88 11.39,44.23 10.92,44.07 10.14,44.34 10.4,44.57 10.41,44.98 9.43,45.1 9.14,44.82 8.67,45.02 8.83,45.41 8.46,46.25 7.99,46.02 7.13,45.88 6.76,46.42 6.06,46.43 7,47.32 7.59,47.58 7.57,48.09 7.81,48.62 8.25,48.9 8.45,49.3 8.27,50 7.9,49.97 7.1,50.74 6.6,51.65 8.9,52.3 9.6,52.9 10.6,53.35 10.95,53.98 10.5,54.1 9.31,53.86 9.68,53.57 9.38,53.77 8.74,53.86 8.54,53.8 8.54,53.55 8.15,53.52 8.03,53.68 7.27,53.68 7.05,53.38',
    '8.57,42.36 8.81,41.59 9.19,41.38 9.55,42.13 9.34,42.77 8.71,42.55 8.57,42.36',
    '13.38,46.26 13.79,45.58 13.63,45.11 13.97,44.84 14.39,45.34 14.85,45.08 15.12,44.26 15.94,43.66 15.93,44.64 15.74,44.77 16.2,45.6 15.2,45.9 14.65,46.45 13.7,46.52 13.38,46.26',
  ],
  napoleonicAllies: [
    '13.74,41.24 14.05,40.84 14.75,40.68 14.91,40.24 15.61,40.07 16.22,38.9 15.65,38.24 16.09,37.95 16.57,38.43 16.54,38.72 17.13,38.93 17.16,39.41 16.52,39.69 16.6,40.08 17.05,40.52 17.85,40.29 18.01,39.99 18.52,40.11 18.01,40.65 16.02,41.43 16.03,41.94 15.12,41.93 14.74,42.08 14.08,42.6 13.62,43.53 12.37,44.25 12.25,44.75 12.49,45.46 13.13,45.77 13.79,45.58 13.38,46.26 13.7,46.52 12.41,46.69 12.11,46.99 11.31,46.99 11,46.77 10,46.89 9.49,47.06 9.63,47.47 10.31,47.3 10.61,47.56 11.08,47.39 11.62,47.59 12.74,47.67 12.75,48.12 13.71,48.52 13.82,48.77 12.8,49.33 12.38,49.74 12.34,50.26 14.38,50.92 14.78,50.81 15.02,51.27 14.6,51.56 13.97,51.36 13.25,51.39 13.07,51.85 12.2,52.19 12.2,52.87 11.42,53.08 12.19,53.37 13,53.17 13.54,53.4 14.24,53.43 13.68,54.17 12.5,54.47 11.46,53.92 10.95,53.98 10.6,53.35 9.6,52.9 8.9,52.3 6.6,51.65 7.1,50.74 7.9,49.97 8.27,50 8.45,49.3 8.25,48.9 7.81,48.62 7.57,48.09 7.59,47.58 7,47.32 6.06,46.43 6.76,46.42 7.13,45.88 7.99,46.02 8.46,46.25 8.83,45.41 8.67,45.02 9.14,44.82 9.43,45.1 10.41,44.98 10.4,44.57 10.14,44.34 10.92,44.07 11.39,44.23 11.71,43.88 12.69,43.43 13.32,42.2 13.1,42.02 13.89,41.72 13.74,41.24',
    '-1.79,43.41 -3.05,43.37 -3.6,43.52 -4.52,43.42 -5.67,43.58 -7.26,43.59 -7.7,43.76 -8.87,43.33 -9.24,42.98 -8.69,42.27 -7.92,41.88 -7.4,41.83 -6.62,41.94 -6.21,41.53 -6.93,41.01 -6.81,40.34 -7.04,39.71 -7.45,39.54 -7.05,38.91 -7.34,38.46 -7.19,38.01 -7.5,37.59 -7.41,37.18 -6.88,37.19 -6.49,36.95 -6.04,36.19 -5.63,36.03 -5.17,36.42 -4.67,36.51 -4.37,36.72 -2.11,36.78 -1.8,37.23 -1.33,37.56 -0.82,37.58 -0.65,38.15 -0.38,38.44 0.2,38.76 -0.2,39.06 -0.33,39.52 1.03,41.06 2.08,41.29 3.25,41.94 3.21,42.43 2.03,42.35 1.43,42.6 -0.04,42.69 -1.29,43.06 -1.79,43.41',
    '15.9,52.9 16.4,51.8 17.6,51.6 19.3,50.1 20.6,50 24,50.6 23.2,52.4 23.69,53.45 23.48,53.94 23.9,53.94 23.9,54.9 23,55 22.8,54.4 21.6,53.6 19.6,53.1 18.6,53.3 17,53.4 15.9,52.9',
  ],
  indiaPakistan: [
    '97.32,28.22 96.6,28.46 96.44,29.05 96.04,29.45 95.42,29.05 94.62,29.31 93.9,28.8 93.21,28.59 92.66,27.95 91.98,27.73 92,26.85 90.74,26.77 90.35,26.89 89.76,26.7 88.86,26.96 88.85,27.87 88.62,28.09 88.11,27.93 87.98,27.13 88.05,26.43 87.29,26.36 87.02,26.56 85.29,26.74 84.09,27.49 83.29,27.37 81.85,27.87 80.59,28.65 80.07,28.83 80.4,29.73 80.99,30.24 79.57,30.95 79.11,31.4 78.39,32.52 79.22,32.5 79.11,33.23 78.8,33.5 78.75,34.09 78.94,34.35 78.28,34.65 77.8,35.5 77.05,35.11 76.77,35.66 75.95,36.02 75.84,36.65 75.35,36.91 74.54,37.02 72.62,36.83 71.62,36.44 71.19,36.04 71.62,35.18 70.97,34.53 71.05,34.05 69.87,33.9 70.28,33.37 69.5,33.02 69.24,32.43 69.28,31.94 68.87,31.63 68.21,31.81 67.29,31.22 66.92,31.31 66.4,30.91 66.18,29.84 64.1,29.39 63.57,29.5 62.48,29.41 60.84,29.86 61.32,29.37 61.62,28.79 62.35,28.41 62.74,28 62.76,27.25 63.17,27.25 63.17,26.67 62.44,26.56 61.87,26.24 61.67,25.77 61.74,25.14 62.57,25.25 63.49,25.21 63.72,25.39 64.66,25.18 66.43,25.58 66.7,24.86 67.17,24.76 67.31,24.17 67.67,23.81 68.04,23.85 68.64,23.19 69.24,22.85 70.18,22.57 69.01,22.2 70.13,21.09 70.72,20.74 71.02,20.74 72.02,21.16 72.25,21.53 72.04,21.82 72.33,22.27 72.81,21.12 72.88,20.56 72.67,19.83 73.48,16.05 73.93,15.4 73.95,15.07 74.38,14.49 74.77,13.08 75.2,12.06 75.72,11.36 76.35,9.92 76.32,9.45 76.55,8.9 76.97,8.41 77.52,8.08 78.06,8.38 78.19,8.89 78.98,9.27 79,9.68 79.39,10.31 79.84,10.32 79.86,11.99 80.23,12.69 80.34,13.36 80.11,14.21 80.05,15.07 80.29,15.71 80.98,15.76 81.24,16.26 82.26,16.56 82.36,17.1 83.2,17.61 83.65,18.07 84.1,18.29 84.77,19.13 85.58,19.69 86.28,19.92 86.98,20.7 86.86,21.24 87.1,21.5 87.95,21.83 88.25,21.62 89.05,21.65 89.81,21.98 90.16,21.82 90.95,22.6 91.48,22.8 92.01,21.68 92.06,21.17 92.32,20.79 92.18,21.29 92.59,21.47 92.58,21.94 92.96,22 93.08,22.72 93.37,23.13 93.31,24.02 94.13,23.88 94.71,25.05 94.62,25.41 95.13,26.04 95.13,26.6 96.06,27.22 96.67,27.34 97.34,27.94 97.32,28.22',
  ],
  burmaCeylon: [
    '92.32,20.79 92.74,20.56 93,20.07 93.36,20.06 94,19.44 94.07,18.89 94.43,18.2 94.59,17.57 94.21,16.13 94.59,16.29 94.94,15.82 95.39,15.72 95.76,16.17 96.62,16.56 97.18,17.06 97.38,16.52 97.62,16.54 97.81,14.86 98.58,13.16 98.74,11.59 98.68,10.99 99.19,11.11 99.61,11.78 99.41,12.55 99.22,12.74 99.14,13.72 98.25,14.81 98.19,15.2 98.57,15.4 98.69,16.31 98.44,16.98 97.79,17.68 97.48,18.49 97.75,18.62 97.82,19.46 98.24,19.69 98.92,19.77 99.89,20.42 100.12,20.32 100.25,20.73 101.14,21.57 100.84,21.66 100.21,21.46 99.92,22.03 99.19,22.13 99.34,23.1 98.86,23.19 98.76,24.12 98.21,24.11 97.69,23.9 97.53,24.49 97.82,25.25 98.65,25.92 98.73,26.58 98.65,27.57 98.3,27.55 98.1,28.14 97.54,28.51 97.32,28.22 97.34,27.94 96.67,27.34 96.06,27.22 95.13,26.6 95.13,26.04 94.62,25.41 94.71,25.05 94.13,23.88 93.31,24.02 93.37,23.13 93.08,22.72 92.96,22 92.58,21.94 92.59,21.47 92.18,21.29 92.32,20.79',
    '79.71,8.07 79.86,6.83 80.1,6.15 80.72,5.98 81.64,6.43 81.87,7.29 81.37,8.43 80.71,9.37 80.25,9.8 79.71,8.07',
  ],
  indonesia: [
    '95.21,5.28 95.49,4.76 96.44,3.82 96.97,3.58 97.59,2.85 97.7,2.36 98.56,1.9 98.8,1.49 99.16,0.35 99.6,0.1 100.31,-0.83 100.86,-1.93 100.85,-2.14 101.58,-3.17 102.13,-3.6 102.54,-4.15 103.83,-5.08 104.6,-5.9 105.35,-5.55 105.82,-5.68 105.84,-3.61 106.04,-3.11 105.4,-2.38 104.67,-2.39 104.36,-1.04 103.72,-0.89 103.43,-0.19 103.79,0.05 103.48,0.48 103.07,0.49 102.47,0.78 101.78,1.62 101.48,1.69 101.05,2.26 100.46,2.26 99.73,3.18 98.31,4.09 98.25,4.41 97.55,5.21 96.13,5.29 95.4,5.63 95.21,5.28',
    '98.6,-1.2 98.87,-1.66 99.27,-1.74 98.87,-0.92 98.6,-1.2',
    '105.13,-2.04 105.79,-2.18 106,-2.82 106.55,-3.06 106.68,-2.7 106.37,-2.46 105.91,-1.5 105.59,-1.53 105.13,-2.04',
    '105.24,-6.78 106.52,-7.05 106.63,-7.42 107.28,-7.47 107.92,-7.72 108.74,-7.67 110.04,-7.89 110.61,-8.15 112.68,-8.41 113.25,-8.29 114.58,-8.77 114.39,-8.41 114.44,-7.9 114.07,-7.63 113.25,-7.72 112.79,-7.55 112.54,-6.93 110.74,-6.47 110.43,-6.95 108.68,-6.79 108.3,-6.27 107.67,-6.22 107.05,-5.9 106.83,-6.1 106.08,-5.91 105.48,-6.78 105.24,-6.78',
    '107.56,-2.92 107.61,-3.21 108.17,-3.14 108.07,-2.6 107.67,-2.57 107.56,-2.92',
    '108.91,0.79 108.94,0.36 109.26,0.03 109.16,-0.49 109.79,-1.01 110.02,-1.4 110.23,-2.93 111.82,-3.06 111.82,-3.53 112.28,-3.32 113.53,-3.18 114.54,-3.49 114.69,-4.17 115.96,-3.6 116.57,-2.3 116.42,-2.05 116.55,-1.47 117.56,-0.77 117.52,0.24 117.75,0.73 118.53,0.81 118.98,0.98 117.86,1.97 118.07,2.32 117.17,3.59 117.63,3.64 117.45,4.19 117.1,4.34 115.9,4.35 115.57,3.94 115.45,3.03 115.09,2.84 115.18,2.52 114.79,2.25 114.83,1.98 114.55,1.47 113.9,1.43 113.62,1.24 112.48,1.56 111.77,1 110.94,1.02 110.51,0.86 109.38,1.92 109.08,1.5 108.91,0.79',
    '114.47,-8.17 115.24,-8.8 115.7,-8.41 115.15,-8.07 114.47,-8.17',
    '115.86,-8.79 116.38,-8.93 116.73,-8.39 116.4,-8.2 115.86,-8.79',
    '116.77,-8.96 117.06,-9.1 119.01,-8.75 118.99,-8.34 118.12,-8.12 117.57,-8.43 116.84,-8.53 116.77,-8.96',
    '118.78,-2.72 118.99,-3.54 119.42,-3.48 119.62,-4.03 119.38,-5.42 119.72,-5.69 120.31,-5.54 120.44,-3.71 120.25,-3.05 120.65,-2.67 121.05,-2.75 120.91,-3.56 121.62,-4.09 121.49,-4.58 121.92,-4.85 122.21,-4.5 122.9,-4.35 122.88,-4.11 122.25,-3.62 122.4,-3.2 121.85,-2.33 121.72,-1.86 122.51,-1.35 122.89,-0.76 122.28,-0.76 121.97,-0.93 121.52,-0.86 121.03,-1.41 120.67,-1.37 120.1,-0.65 120.01,-0.2 120.35,0.45 123.08,0.49 123.75,0.31 124.43,0.47 125.23,1.5 124.99,1.7 124.27,1.02 123.85,0.84 122.89,0.85 120.91,1.29 120.52,0.82 120.27,0.97 119.81,0.24 119.77,-0.48 119.31,-1.41 119.32,-1.93 119.09,-2.48 118.78,-2.72',
    '118.96,-9.52 119.6,-9.77 120.44,-10.29 120.83,-10.04 119.94,-9.3 118.96,-9.52',
    '119.81,-8.62 121.04,-8.94 122.47,-8.73 121.97,-8.46 121.44,-8.58 120.61,-8.24 120.23,-8.29 119.81,-8.62',
    '123.59,-9.97 123.86,-10.34 124.43,-10.15 125.07,-9.51 124.89,-8.97 124.04,-9.34 123.59,-9.97',
    '126.03,-3.17 126.21,-3.61 126.69,-3.82 127.23,-3.63 127.03,-3.17 126.56,-3.07 126.03,-3.17',
    '127.42,1.25 127.56,0.49 128.69,0.36 128.3,0.88 128.7,1.11 128.69,1.57 128.16,1.32 128.01,1.7 127.63,1.84 127.42,1.25',
    '127.88,-3.22 128.42,-3.42 128.97,-3.33 129.47,-3.45 129.84,-3.33 130.81,-3.86 130.86,-3.57 130.38,-2.99 129.54,-2.79 128.2,-2.87 127.88,-3.22',
  ],
  indochina: [
    '100.12,20.32 100.54,20.09 100.63,19.5 101.15,19.58 101.29,18.98 101.05,18.41 101.11,17.48 102.1,18.21 102.72,17.89 103.37,18.42 103.95,18.32 104.82,17.3 104.75,16.65 105.05,16.16 105.62,15.7 105.48,14.53 103.2,14.33 102.32,13.54 102.5,12.67 103.13,11.46 103.15,10.91 103.53,10.6 104.26,10.54 105.03,10.07 104.85,9.61 104.82,8.8 105.32,8.8 105.5,9.09 106.57,9.64 106.81,10.43 107.26,10.4 108.27,10.93 109.2,11.72 109.3,13.86 108.82,15.38 108.03,16.33 107.18,16.9 106.48,17.72 106.5,17.95 105.89,18.5 105.62,18.97 105.98,19.94 106.52,20.29 106.68,20.96 107.35,21.06 107.71,21.41 106.73,22 106.54,22.4 106.78,22.78 105.84,22.92 105.28,23.35 104.37,22.7 103.36,22.75 103.01,22.45 102.52,22.74 102.24,22.47 101.52,22.25 101.74,21.83 101.7,21.15 101.22,21.22 101.14,21.57 100.25,20.73 100.12,20.32',
  ],
  africa1950s: [
    '-15.04,10.94 -14.78,10.93 -14.43,10.25 -13.7,9.85 -13.29,9.05 -12.76,9.37 -12.5,9.86 -11.91,9.99 -11.21,9.98 -10.69,9.31 -10.5,8.69 -10.28,8.49 -9.77,8.53 -9.52,8.35 -9.37,7.64 -9.12,7.22 -8.49,7.56 -8.23,7.56 -7.82,8.47 -7.95,8.79 -7.9,9.42 -8.14,9.5 -8.14,10.02 -8.41,11.39 -8.82,11.67 -9.04,12.4 -9.82,12.04 -10.27,12.21 -10.68,11.9 -10.93,12.21 -11.31,12.02 -11.57,12.43 -12.29,12.33 -13.08,12.63 -13.73,12.67 -13.73,11.74 -14.68,11.51 -15.04,10.94',
    '-2.22,35.1 -3.69,35.28 -4.33,35.16 -5.11,35.47 -5.4,35.93 -5.92,35.79 -6.35,34.78 -6.9,33.97 -8.3,33.37 -9.25,32.57 -9.35,32.09 -9.81,31.42 -9.88,30.72 -9.67,30.11 -10.49,29.06 -11.43,28.38 -11.99,28.13 -12.95,27.91 -13.16,27.67 -8.68,27.67 -8.66,28.72 -7.69,29.35 -6.5,29.81 -5.45,29.96 -4.97,30.47 -4.32,30.7 -3.83,31.2 -3.83,31.66 -3.02,31.83 -2.45,32.13 -1.28,32.09 -1.07,32.47 -1.51,32.88 -1.68,33.32 -1.8,34.75 -2.22,35.1',
    '1.19,6.09 0.74,6.45 0.53,6.85 0.63,7.35 0.58,8.15 0.42,8.65 0.53,9.36 0.26,9.5 0.36,10.24 -0.06,10.63 0.01,11.02 -0.3,11.17 -0.7,10.99 -2.83,11 -2.75,9.11 -2.51,8.21 -2.79,7.93 -2.99,7.2 -3.24,6.81 -3.2,6.35 -2.8,5.18 -3.11,5.09 -2,4.76 0.26,5.76 0.95,5.81 1.19,6.09',
    '8.58,36.94 8.23,36.55 8.39,35.2 8.25,34.73 7.51,34.08 7.76,33.23 8.21,32.93 8.33,32.54 9.04,32.07 9.84,28.97 9.92,27.79 9.75,27.33 9.86,26.55 9.45,26.07 10,25.33 10.26,24.59 11.54,24.29 11.97,23.52 13.48,23.18 14.23,22.62 15.98,23.45 23.98,19.5 23.98,15.78 23.11,15.7 22.67,14.72 22.38,14.55 22.51,14.13 22.11,13.73 22.23,13.33 21.83,12.79 22.35,12.66 22.56,11.67 22.92,11.34 22.86,10.92 23.65,9.82 23.54,8.82 24.05,8.69 24.29,8.29 24.85,8.14 25.25,7.72 25.38,7.33 26.36,6.64 26.51,6.07 27.08,5.78 27.26,5.29 27.79,4.64 28.19,4.35 28.73,4.5 29.15,4.39 29.68,4.59 30.19,3.98 30.84,3.49 31.15,3.79 31.8,3.8 32.1,3.53 32.84,3.8 33.49,3.76 35.27,5.49 35.08,5.67 34.71,6.66 33.67,7.67 33.01,7.95 33.23,8.4 34.09,8.58 34.08,9.42 34.29,10.12 34.28,10.53 34.57,10.88 34.93,10.86 35.11,11.82 35.6,12.54 36.11,12.73 36.52,14.26 36.43,15.13 36.91,16.3 37.01,17.06 37.41,17.06 37.78,17.46 38.25,17.58 38.61,18.01 37.47,18.82 37.25,19.58 37.15,21.1 36.87,22 24.98,22 24.98,29.18 24.73,30.25 24.97,30.78 24.85,31.33 25.15,31.65 24.68,32.02 24.13,32.01 23.29,32.21 23.09,32.62 22.19,32.92 21.64,32.94 20.62,32.58 20.12,32.22 19.93,31.82 20.15,31.08 19.71,30.49 18.94,30.29 18.19,30.78 17.35,31.08 16.12,31.26 15.5,31.66 15.18,32.39 13.28,32.91 12.28,32.86 10.72,33.51 10.16,33.85 10.2,34.35 10.53,34.54 11.12,35.24 11,35.63 10.59,35.89 10.57,36.88 9.69,37.34 8.58,36.94',
  ],
  africa1960: [
    '-8.49,7.56 -8.3,7.07 -8.6,6.51 -7.89,6.23 -7.45,5.84 -7.57,4.39 -5.56,5.09 -4.04,5.23 -2.8,5.18 -3.2,6.35 -3.24,6.81 -2.99,7.2 -2.79,7.93 -2.51,8.21 -2.75,9.11 -2.83,11 -0.7,10.99 -0.3,11.17 0.01,11.02 -0.06,10.63 0.36,10.24 0.26,9.5 0.53,9.36 0.42,8.65 0.58,8.15 0.63,7.35 0.53,6.85 0.74,6.45 1.19,6.09 2.77,6.38 4.13,6.41 4.86,6.03 5.59,4.65 6.08,4.29 6.76,4.34 7.15,4.51 8.76,4.58 9,4.09 9.43,3.92 9.88,3.31 9.8,2.3 9.98,2.17 11.33,2.17 11.34,1 9.59,1.03 9.3,-0.35 8.82,-0.71 9.27,-1.83 9.76,-2.52 10.35,-3.01 11.78,-4.57 12.02,-5 12.38,-4.62 12.83,-4.74 12.52,-5.15 12.5,-5.7 12.21,-5.76 12.41,-5.99 13.07,-5.86 16.32,-5.87 16.72,-6.24 16.98,-7.26 17.54,-8.08 18.65,-7.94 19.34,-7.97 19.53,-7.14 20.48,-6.92 20.61,-7.28 21.75,-7.31 21.91,-8.69 21.81,-9.47 22.56,-11.06 23.83,-11.01 23.97,-10.87 24.52,-11.44 25.18,-11.24 25.35,-11.62 26.03,-11.89 26.95,-11.9 28.36,-12.48 29.01,-13.37 29.55,-13.25 29.8,-13.39 29.8,-12.16 29.43,-12.43 29.06,-12.35 28.48,-11.81 28.36,-11.48 28.64,-10.67 28.63,-9.83 28.4,-9.22 28.97,-8.46 30.75,-8.19 30.31,-7.2 29.71,-6.62 29.48,-6.02 29.59,-5.65 29.34,-4.98 29.4,-4.5 29.22,-3.91 29.22,-3.05 28.92,-2.68 29.13,-1.86 29.58,-1.39 29.72,0.1 29.94,0.82 31.25,2.04 30.73,2.46 30.84,3.49 30.19,3.98 29.68,4.59 29.15,4.39 28.73,4.5 28.19,4.35 27.79,4.64 27.26,5.29 27.08,5.78 26.51,6.07 26.36,6.64 25.38,7.33 25.25,7.72 24.85,8.14 24.29,8.29 24.05,8.69 23.54,8.82 23.65,9.82 22.86,10.92 22.92,11.34 22.56,11.67 22.35,12.66 21.83,12.79 22.23,13.33 22.11,13.73 22.51,14.13 22.38,14.55 22.67,14.72 23.11,15.7 23.98,15.78 23.98,19.5 15.98,23.45 14.23,22.62 13.48,23.18 11.97,23.52 7.48,20.87 5.75,19.43 3.4,18.99 3.2,19.79 1.69,20.38 1.17,20.82 1.15,21.1 -4.52,24.8 -8.68,27.29 -8.68,26 -12.02,26 -12.02,23.47 -13.03,23 -13.02,21.33 -16.96,21.33 -16.62,20.63 -16.21,20.23 -16.51,19.36 -16.21,19 -16.08,18.52 -16.08,17.55 -16.54,16.29 -16.54,15.84 -17.15,14.92 -17.17,14.64 -16.56,13.59 -15.51,13.59 -15.83,13.16 -16.76,13.06 -16.71,12.35 -15.57,12.49 -15.2,12.68 -13.08,12.63 -12.29,12.33 -11.57,12.43 -11.31,12.02 -10.93,12.21 -10.68,11.9 -10.27,12.21 -9.82,12.04 -9.04,12.4 -8.82,11.67 -8.41,11.39 -8.14,10.02 -8.14,9.5 -7.9,9.42 -7.95,8.79 -7.82,8.47 -8.23,7.56 -8.49,7.56',
    '41.88,3.98 40.96,2.81 40.98,-0.87 41.53,-1.7 41.98,-0.97 43.47,0.62 44.33,1.39 46.05,2.48 47.98,4.5 49.05,6.17 49.35,6.99 50.83,9.43 50.9,10.25 51.14,10.66 51.08,11.34 51.25,11.83 50.79,11.98 50.11,11.53 48.02,11.14 47.4,11.17 46.57,10.75 45.82,10.84 44.94,10.44 44.39,10.43 43.85,10.78 43.25,11.5 42.66,10.62 42.84,10.2 43.48,9.38 44.02,8.99 46.98,8 47.98,8 44.94,4.91 44.03,4.95 43.02,4.56 42.79,4.29 42.02,4.14 41.88,3.98',
    '43.26,-22.28 43.4,-22.89 43.72,-23.53 43.69,-24.36 44.04,-25 45.12,-25.54 45.51,-25.56 46.16,-25.23 46.73,-25.15 47.18,-24.79 49.48,-17.9 49.44,-17.35 49.77,-16.82 49.83,-16.26 49.65,-15.57 49.89,-15.46 50.21,-15.96 50.48,-15.39 50.24,-14.73 49.94,-13.07 49.21,-12.08 48.9,-12.46 48.8,-13.27 48,-13.96 47.81,-14.54 46.33,-15.71 44.48,-16.22 44.42,-16.7 43.98,-17.39 44.04,-18.29 44.45,-19.43 44.24,-20.38 43.8,-21.18 43.5,-21.36 43.26,-22.28',
  ],
  africa1960s: [
    '-13.29,9.05 -12.88,7.86 -12.49,7.39 -11.73,7.09 -11.27,7.23 -10.65,7.76 -10.28,8.49 -10.5,8.69 -10.69,9.31 -11.21,9.98 -11.91,9.99 -12.5,9.86 -12.76,9.37 -13.29,9.05',
    '-8.68,27.67 -8.68,27.29 -4.52,24.8 1.15,21.1 1.17,20.82 1.69,20.38 3.2,19.79 3.4,18.99 5.75,19.43 7.48,20.87 11.97,23.52 11.54,24.29 10.26,24.59 10,25.33 9.45,26.07 9.86,26.55 9.75,27.33 9.92,27.79 9.84,28.97 9.04,32.07 8.33,32.54 8.21,32.93 7.76,33.23 7.51,34.08 8.25,34.73 8.39,35.2 8.23,36.55 8.58,36.94 7.61,37 6.93,36.92 6.49,37.09 6.06,36.86 5.2,36.68 4.76,36.9 3.78,36.9 2.59,36.6 1.26,36.52 0.51,36.26 0.05,35.9 -0.92,35.67 -1.91,35.09 -2.22,35.1 -1.8,34.75 -1.68,33.32 -1.51,32.88 -1.07,32.47 -1.28,32.09 -2.45,32.13 -3.02,31.83 -3.83,31.66 -3.83,31.2 -4.32,30.7 -4.97,30.47 -5.45,29.96 -6.5,29.81 -7.69,29.35 -8.66,28.72 -8.68,27.67',
    '30.84,3.49 30.73,2.46 31.25,2.04 29.94,0.82 29.72,0.1 29.58,-1.39 29.13,-1.86 28.92,-2.68 29.22,-3.05 29.22,-3.91 29.4,-4.5 29.34,-4.98 29.59,-5.65 29.48,-6.02 29.71,-6.62 30.31,-7.2 30.75,-8.19 28.97,-8.46 28.4,-9.22 28.63,-9.83 28.64,-10.67 28.36,-11.48 28.48,-11.81 29.06,-12.35 29.43,-12.43 29.8,-12.16 29.8,-13.39 29.55,-13.25 29.01,-13.37 28.36,-12.48 26.95,-11.9 26.03,-11.89 25.35,-11.62 25.18,-11.24 24.52,-11.44 23.97,-10.87 23.99,-12.42 23.84,-13 21.98,-13 21.98,-15.96 22.15,-16.6 23.38,-17.64 24.27,-17.48 24.93,-17.54 25.26,-17.79 25.86,-17.95 27.02,-17.96 27.93,-16.9 28.76,-16.53 28.91,-15.99 29.73,-15.64 30.4,-15.64 30.23,-14.99 33.2,-14.01 33.64,-14.57 34.33,-14.41 34.51,-14.6 34.54,-15.3 34.25,-15.89 34.4,-16.2 35.17,-16.56 35.36,-16.16 35.76,-16.06 35.85,-14.67 35.25,-13.9 34.56,-13.36 34.36,-12.21 34.62,-11.62 35.63,-11.58 35.79,-11.45 36.52,-11.72 36.98,-11.57 37.54,-11.68 37.92,-11.29 38.49,-11.41 39.99,-10.82 40.46,-10.46 39.78,-9.91 39.3,-8.44 39.44,-8.01 39.29,-7.52 39.47,-6.88 38.87,-6.33 38.82,-5.88 39.23,-4.67 39.49,-4.48 40.12,-3.25 40.22,-2.69 40.64,-2.54 41,-1.95 41.53,-1.7 40.98,-0.87 40.96,2.81 41.88,3.98 41.22,3.94 40.77,4.27 39.84,3.85 39.49,3.46 38.09,3.65 36.91,4.41 36.08,4.45 35.76,4.81 35.75,5.34 35.27,5.49 33.49,3.76 32.84,3.8 32.1,3.53 31.8,3.8 31.15,3.79 30.84,3.49',
    '-16.56,13.59 -16.76,13.06 -15.83,13.16 -15.51,13.59 -16.56,13.59',
    '9.8,2.3 9.81,1.93 9.39,1.14 9.59,1.03 11.34,1 11.33,2.17 9.98,2.17 9.8,2.3',
    '25.26,-17.79 24.36,-17.98 23.58,-18.45 23.3,-18.03 20.97,-18.32 20.97,-22 19.98,-22 19.98,-24.78 20.35,-25.03 20.79,-25.92 20.63,-26.44 20.74,-26.85 21.65,-26.85 22.64,-26.07 22.88,-25.46 23.27,-25.27 23.89,-25.6 24.75,-25.82 25.58,-25.61 25.91,-24.75 26.4,-24.61 26.84,-24.24 27.15,-23.52 27.89,-23.07 28.21,-22.69 29.36,-22.19 29.04,-21.81 28.05,-21.57 27.67,-21.06 27.7,-20.53 27.28,-20.48 27.22,-20.15 26.17,-19.54 25.26,-17.79',
    '27.05,-29.66 27.39,-30.32 28.02,-30.64 28.39,-30.15 29.1,-29.92 29.39,-29.27 28.63,-28.58 27.74,-28.94 27.05,-29.66',
    '31.95,-25.96 31.42,-25.75 30.8,-26.41 31.06,-27.11 31.96,-27.31 32.11,-26.84 31.95,-25.96',
  ],
  africaLusophone: [
    '-13.73,12.67 -15.2,12.68 -15.57,12.49 -16.71,12.35 -16.14,11.92 -15.5,11.72 -15.39,11.22 -15.04,10.94 -14.68,11.51 -13.73,11.74 -13.73,12.67',
    '13.07,-5.86 12.3,-6.09 13.38,-8.37 13.36,-8.69 13,-9.05 13.85,-11.05 13.79,-11.81 13.42,-12.52 12.98,-12.78 12.55,-13.44 11.97,-15.63 11.75,-15.83 11.82,-16.7 11.74,-17.25 12.55,-17.21 13.1,-16.97 13.94,-17.39 18.4,-17.4 19.08,-17.82 21.42,-18 23.38,-17.64 22.15,-16.6 21.98,-15.96 21.98,-13 23.84,-13 23.99,-12.42 23.97,-10.87 23.83,-11.01 22.56,-11.06 21.81,-9.47 21.91,-8.69 21.75,-7.31 20.61,-7.28 20.48,-6.92 19.53,-7.14 19.34,-7.97 18.65,-7.94 17.54,-8.08 16.98,-7.26 16.72,-6.24 16.32,-5.87 13.07,-5.86',
    '12.02,-5 12.21,-5.76 12.5,-5.7 12.52,-5.15 12.83,-4.74 12.38,-4.62 12.02,-5',
    '30.4,-15.64 30.44,-16 31.24,-16.02 31.94,-16.43 32.95,-16.71 32.99,-18.36 32.72,-19 33.01,-19.87 32.48,-20.71 32.37,-21.33 31.29,-22.4 31.55,-23.48 31.99,-24.46 31.95,-25.96 32.11,-26.84 32.89,-26.85 32.93,-26.25 32.59,-26 32.79,-25.64 33.35,-25.26 35.16,-24.54 35.44,-24.17 35.37,-23.8 35.58,-22.96 35.32,-22.4 35.27,-21.65 34.98,-20.81 34.7,-20.4 34.95,-19.81 36.54,-18.52 37.24,-17.74 38.14,-17.24 39.08,-16.97 39.84,-16.44 40.56,-15.47 40.84,-14.79 40.64,-14.39 40.55,-13.46 40.58,-12.64 40.4,-11.33 40.54,-11.07 40.46,-10.46 39.99,-10.82 38.49,-11.41 37.92,-11.29 37.54,-11.68 36.98,-11.57 36.52,-11.72 35.79,-11.45 35.63,-11.58 34.62,-11.62 34.36,-12.21 34.56,-13.36 35.25,-13.9 35.85,-14.67 35.76,-16.06 35.36,-16.16 35.17,-16.56 34.4,-16.2 34.25,-15.89 34.54,-15.3 34.51,-14.6 34.33,-14.41 33.64,-14.57 33.2,-14.01 30.23,-14.99 30.4,-15.64',
  ],
  africaSouthern: [
    '25.26,-17.79 26.17,-19.54 27.22,-20.15 27.28,-20.48 27.7,-20.53 27.67,-21.06 28.05,-21.57 29.04,-21.81 29.36,-22.19 29.66,-22.15 31.29,-22.4 32.37,-21.33 32.48,-20.71 33.01,-19.87 32.72,-19 32.99,-18.36 32.95,-16.71 31.94,-16.43 31.24,-16.02 30.44,-16 30.4,-15.64 29.73,-15.64 28.91,-15.99 28.76,-16.53 27.93,-16.9 27.02,-17.96 25.86,-17.95 25.26,-17.79',
    '23.38,-17.64 21.42,-18 19.08,-17.82 18.4,-17.4 13.94,-17.39 13.1,-16.97 12.55,-17.21 11.74,-17.25 11.78,-18 12.46,-18.93 13.17,-20.18 13.45,-20.92 14.32,-22.19 14.53,-22.7 14.5,-24.2 14.84,-25.03 14.97,-26.32 15.34,-27.39 15.72,-27.97 16.45,-28.62 17.06,-28.03 17.45,-28.7 19.03,-28.93 19.98,-28.45 19.98,-22 20.97,-22 20.97,-18.32 23.3,-18.03 23.58,-18.45 24.36,-17.98 25.26,-17.79 24.93,-17.54 24.27,-17.48 23.38,-17.64',
  ],
  southAfrica: [
    '19.98,-24.78 19.98,-28.45 19.03,-28.93 17.45,-28.7 17.06,-28.03 16.45,-28.62 16.95,-29.4 17.68,-31.02 18.21,-31.74 18.25,-32.65 17.88,-32.96 18.81,-34.11 19.63,-34.75 20.02,-34.79 20.53,-34.46 21.79,-34.37 22.25,-34.07 23.59,-33.99 24.83,-34.17 25.64,-34.01 25.99,-33.71 26.43,-33.76 27.08,-33.52 28.86,-32.29 30.29,-30.97 31.34,-29.38 32.29,-28.62 32.53,-28.2 32.89,-26.85 32.11,-26.84 31.96,-27.31 31.06,-27.11 30.8,-26.41 31.42,-25.75 31.95,-25.96 31.99,-24.46 31.55,-23.48 31.29,-22.4 29.66,-22.15 28.21,-22.69 27.89,-23.07 27.15,-23.52 26.84,-24.24 26.4,-24.61 25.91,-24.75 25.58,-25.61 24.75,-25.82 23.89,-25.6 23.27,-25.27 22.88,-25.46 22.64,-26.07 21.65,-26.85 20.74,-26.85 20.63,-26.44 20.79,-25.92 20.35,-25.03 19.98,-24.78/27.05,-29.66 27.74,-28.94 28.63,-28.58 29.39,-29.27 29.1,-29.92 28.39,-30.15 28.02,-30.64 27.39,-30.32 27.05,-29.66',
  ],
  // Border stages for year-synced overlays, clipped from the shapes above and from
  // Natural Earth 1:50m countries. Front lines are approximate.
  romeItaly: [
    '10.2,43.9 12.5,44.1 12.9,43.9 13.6,43.6 14,42.7 14.5,42.2 15.2,41.9 16.2,41.9 15.9,41.5 18,40.7 18.5,40.2 18.4,39.9 17.9,40.3 16.9,40.5 16.5,39.7 17.1,39.4 17.2,39 16.6,38.8 16.1,37.9 15.7,37.9 15.6,38.2 16.2,38.9 15.7,40 15,40.2 14.8,40.6 14.1,40.8 13.7,41.2 13.1,41.3 11.2,42.4 10.5,43 10.2,43.9',
    '12.7,38.1 13.8,38 15.6,38.3 15.1,37.5 15.3,37 15.1,36.7 12.6,37.6 12.4,37.8 12.7,38.1',
  ],
  romeRepublic: [
    '26.8,39.6 26.1,39.5 26.7,40.4 28.3,40.4 29.4,40.8 29.2,41 30,41 30,37.2 28.6,36.8 27.4,37 27.2,38 26.7,38.2 26.8,39.6',
    '19.4,41.9 21,42.2 24.4,41.6 24.4,40.9 23.7,40.2 22.6,40.5 22.8,38.8 24,38.3 24,37.8 23.2,38 23.2,37.4 22.8,37.4 23,36.8 21.6,37.1 21.2,37.9 21.4,38.2 23.1,38.1 22.4,38.4 21.1,38.4 19.4,40.3 19.4,41.9',
    '-8.9,38.5 -9.4,38.9 -7,41 -2.2,42.9 -0,42.9 4,45.2 6.5,45.6 8,46.5 13.9,46.6 14.1,45 13.9,44.9 13,45.6 12.3,45.4 12.4,44.2 13.6,43.6 14.9,42.1 15.9,41.9 16,41.4 18.5,40.1 16.9,40.5 16.5,39.9 17.2,39 15.8,37.9 16.2,38.8 15.7,40 13.7,41.2 12.6,41.5 10.7,42.9 10,44 8.8,44.4 6.1,43.1 4.1,43.6 3.3,43.2 3.2,41.9 0.7,40.8 -0.3,39.5 0.2,38.7 -2.1,36.8 -4.4,36.7 -5.6,36 -6.9,37.2 -8.6,37.1 -8.9,38.5',
    '13.7,38 15.5,38.2 15.1,36.7 12.5,37.8 13.7,38',
    '8.8,37 9.7,37.3 10.6,36.9 11.1,37 10.5,36.3 11.1,35.3 10.6,34.7 8.4,35.6 8.2,36.9 8.8,37',
    '8.5,40.3 8.2,40.7 9.3,41.2 9.6,40.9 9.6,39.2 8.9,38.9 8.4,39.2 8.5,40.3',
    '8.7,42.5 9.5,42.8 9.2,41.4 8.8,41.6 8.7,42.5',
  ],
  romeAugustus: [
    '41.8,42 41.5,42.6 43,41.9 41.7,41.7 41.8,42',
    '5.2,36.7 9.7,37.3 10.6,36.9 11,37.1 10.5,36.3 11.1,35.2 10.2,34.3 10.2,33.9 12.3,32.9 15.2,32.4 15.7,31.4 18.9,30.3 19.7,30.5 20.1,31.1 20.1,32.2 21.6,32.9 25.4,31.5 29.1,30.8 31.2,31.6 32.1,31.1 33.7,31.1 34.7,31.9 36,34.6 36,36.9 32.8,36 30.6,36.9 30.5,36.3 29.7,36.2 28.1,37 27.3,37 27.2,38 26.7,38.2 26.8,39.6 26.1,39.5 26.2,40 26.7,40.4 28.8,40.5 29.4,40.8 29.1,41 29.3,41.2 31.3,41.1 33.4,42 35,42.1 36.5,41.3 38.4,40.9 39.8,41 39.3,40 36,40 36,38 38.4,38 38.3,34.5 39.5,33 36.6,33 35.6,31.6 34.2,27.8 32.6,29.4 35.5,24 33.6,23 31.5,23.2 29.6,28.4 27.2,29 25,30.5 19.6,30 14.6,31.2 12.4,31.3 10.4,32 9.6,33.6 4.6,34.7 4.6,36.9 5.2,36.7',
    '37.4,26.2 36.4,26.9 36.4,27 38.1,27 37.4,26.2',
    '32.7,35.2 33,35.4 34,35.1 32.9,34.6 32.3,34.9 32.7,35.2',
    '-9.2,39.5 -8.7,41 -8.7,42.3 -9.2,43 -8.9,43.3 -7.7,43.8 -2.3,43.3 -1.5,43.6 -1.2,46.3 -3.2,47.7 -4.3,47.8 -4.6,48.6 -1.4,48.6 -1.8,49.7 -0.2,49.3 0.5,49.8 2,49.8 2,51 3.6,51.5 4.4,52.2 6,51.9 7.4,50.5 8.9,50.2 9.6,49 11.5,49 19,47.7 19,45.7 20.4,45 20.6,45.3 25,43.8 27.6,44.2 28.3,45.4 29.7,45.4 29.6,44.8 28.7,44.3 28.5,43.5 23,43 23,41.2 29,41.2 26.1,40.6 24.4,40.9 23.7,40.2 22.6,40.5 22.8,38.8 24,38.3 24,37.8 23.2,38 23.2,37.4 22.8,37.4 23,36.8 21.6,37.1 21.2,37.9 21.4,38.2 23.1,38.1 22.4,38.4 21.1,38.4 19.4,40.3 19.6,41.8 15.9,43.7 15.2,44.2 14.9,45.1 14.4,45.3 14,44.9 13,45.6 12.3,45.4 12.4,44.2 13.6,43.6 14.9,42.1 15.9,41.9 16,41.4 18.5,40.1 18.1,40 16.9,40.5 16.5,39.9 17.2,39 16.1,37.9 15.7,38 16.2,38.8 15.7,40 13.7,41.2 12.6,41.5 10.7,42.9 10,44 8.8,44.4 6.1,43.1 4.1,43.6 3.3,43.2 3.2,41.9 0.7,40.8 -0.3,39.5 0.2,38.7 -2.1,36.8 -4.4,36.7 -5.8,36.1 -6.9,37.2 -8.6,37.1 -8.9,38.5 -9.5,38.7 -9.2,39.5',
    '13.7,38 15.5,38.2 15.1,36.7 12.5,37.8 13.7,38',
    '8.5,40.3 8.2,40.7 9.3,41.2 9.6,40.9 9.6,39.2 8.9,38.9 8.4,39.2 8.5,40.3',
    '8.7,42.5 9.5,42.8 9.2,41.4 8.8,41.6 8.7,42.5',
  ],
  romeWest: [
    '-5.1,35.5 -1.9,35.1 1.3,36.5 3,36.8 7.9,36.9 9.7,37.3 10.6,36.9 11,37.1 10.5,36.3 11.1,35.2 10.2,34.3 10.2,33.9 12.3,32.9 15.2,32.4 15.7,31.4 19.3,30.1 14.6,31.2 12.4,31.3 10.4,32 9.6,33.6 4,34.8 1.2,34.9 -7.1,33.7 -5.9,35.8 -5.4,35.9 -5.1,35.5',
    '-9.2,39.5 -8.7,41 -8.7,42.3 -9.2,43 -8.9,43.3 -7.7,43.8 -2.3,43.3 -1.5,43.6 -1.2,46.3 -3.2,47.7 -4.3,47.8 -4.6,48.6 -1.4,48.6 -1.8,49.7 0.3,49.5 1.3,50 1.9,51 3.6,51.5 4.4,52.2 6,51.9 7.4,50.5 8.9,50.2 9.6,49 11.5,49 19,47.7 19.3,42 15.9,43.7 14.4,45.3 14,44.9 13.5,45.5 12.3,45.4 12.4,44.2 13.6,43.6 14,42.7 15.2,41.9 15.9,41.9 16,41.4 18.5,40.1 18.1,40 16.9,40.5 16.5,39.9 17.2,39 16.1,37.9 15.7,38 16.2,38.8 15.7,40 13.7,41.2 12.6,41.5 10.7,42.9 10,44 8.8,44.4 6.1,43.1 4.1,43.6 3.3,43.2 3.2,41.9 0.7,40.8 -0.3,39.5 0.2,38.7 -2.1,36.8 -4.4,36.7 -5.6,36 -6.9,37.2 -8.6,37.1 -8.9,38.5 -9.5,38.7 -9.2,39.5',
    '13.7,38 15.5,38.2 15.1,36.7 12.5,37.8 13.7,38',
    '8.4,39.2 8.2,40.7 9.3,41.2 9.8,40.5 9.6,39.2 8.9,38.9 8.4,39.2',
    '9.4,42.8 9.5,42.1 9.2,41.4 8.8,41.6 8.7,42.5 9.4,42.8',
    '-4.4,51.7 -4.9,51.6 -5.1,52 -4,52.5 -4.1,53.2 -2.9,53.7 -3.6,54.5 -3.4,54.9 -1.4,55 0.6,53 1.7,52.5 0.7,51.4 1.4,51.3 1,50.9 -5.2,50.3 -4.2,51.2 -3.1,51.2 -2.7,51.6 -3.3,51.4 -4.4,51.7',
  ],
  romeEast: [
    '19.7,30.5 20.1,31.1 20.1,32.2 21.6,32.9 25.4,31.5 29.1,30.8 31.2,31.6 32.1,31.1 34.2,31.3 36,34.6 36,36.9 32.8,36 30.6,36.9 30.5,36.3 29.7,36.2 28.1,37 27.3,37 27.2,38 26.7,38.2 26.8,39.6 26.1,39.5 26.2,40 26.7,40.4 28.8,40.5 29.4,40.8 29.1,41 29.3,41.2 31.3,41.1 33.4,42 35,42.1 36.5,41.3 38.4,40.9 40.5,41 40.5,34 36.5,34 36.5,26.9 34.6,28.2 34.9,29.3 34.2,27.8 32.6,29.4 35.5,23.9 33.6,23 31.5,23.2 29.6,28.4 27.2,29 25,30.5 19.3,30.1 19.7,30.5',
    '32.3,34.9 33,35.4 34,35.1 32.9,34.6 32.3,34.9',
    '19.6,41.8 19.3,42 19.3,45.5 25,43.8 27.6,44.2 28.3,45.4 29.7,45.4 29.6,44.8 28.7,44.3 28.5,43.4 27.9,43.2 27.7,42.4 28.4,41.5 29,41.2 28.8,41 26.1,40.6 24.4,40.9 23.7,40.2 22.6,40.5 22.8,38.8 24,38.3 24,37.8 23.2,38 23.2,37.4 22.8,37.4 23,36.8 21.6,37.1 21.2,37.9 21.4,38.2 23.1,38.1 22.4,38.4 21.1,38.4 19.4,40.3 19.6,41.8',
  ],
  byzantineLate: [
    '26.2,39.7 26.2,40 26.7,40.4 29,40.4 29,40.6 29.8,40.7 29.1,40.9 29.2,41.2 30.7,41.1 31,40.2 29.4,39 27,38.2 26.9,38.4 27.1,38.5 26.8,38.6 27,38.9 26.7,39.3 26.9,39.5 26.1,39.5 26.2,39.7',
    '22.6,40.1 22.9,39.7 22.2,39.6 22.2,41.3 27.5,42.5 28.2,41.6 29,41.2 28.8,41 27.5,41 26.3,40.1 26.3,40.3 26.8,40.6 25.1,41 23.8,40.7 24,40 23.4,40.3 23.6,40 23.4,40 22.9,40.6 22.6,40.5 22.6,40.1',
  ],
  caliphateEarly: [
    '10.2,33.9 12.3,32.9 15.2,32.4 16.1,31.3 18.9,30.3 19.7,30.5 20.1,31.1 20.1,32.2 21.6,32.9 25.4,31.5 29.1,30.8 31.2,31.6 32.1,31.1 33.7,31.1 34.7,31.9 36,34.6 35.8,35.6 36.1,36.9 41.6,41 44.6,42.7 48.1,42.3 50.2,40.4 49.6,40.2 48.9,38.8 49,37.9 51.1,36.7 54,37 53.9,37.5 58.4,38.6 59.3,40.4 62,40 62,25.2 57.4,25.8 57,26.9 56.4,27.2 54.9,26.6 53.7,26.7 51.3,28.1 50,30.2 48.9,30.4 48.8,30 48,30 48.9,27.6 50,26.8 50.6,25.1 51,26 51.5,25.9 51.3,24.3 51.9,24 53.9,24.1 56.4,26.3 56.6,24.5 57.2,23.9 58.6,23.6 59.8,22.2 58.5,20.4 57.9,20.2 57.7,19.5 56.5,18.2 55.5,17.8 55.1,17 53.1,16.6 52.3,16.3 52.2,15.7 49.4,14.6 48.7,14.1 43.9,12.6 43.2,13.3 42.7,16.7 40.8,19.8 39.6,20.5 38.5,23.7 37.5,24.3 35.2,28 34.6,28.1 34.2,27.8 33.1,29.1 32.6,29 35.6,24.1 35.6,23.2 34.2,22 31.2,22.4 28,27.6 22,28.8 15,29.4 10,30.4 10,37.2 11.1,36.8 10.5,36.3 11.1,35.2 10.2,34.3 10.2,33.9',
  ],
  abbasidIraq: [
    '48,30 48,29.5 45.4,30 42,32.6 42,36 44.4,36 46.2,33.6 48.6,31 48.5,30 48,30',
  ],
  hanEarly: [
    '105.6,19 107.2,16.8 105.4,18.4 103,21.9 103,42.2 110,42 116,42.4 119.8,41 121.9,41.9 124.2,41.8 126.2,41 127.5,39.7 127.2,38.2 125.4,37.7 124.7,38.2 125.4,39.5 123.4,39.8 121.8,39.4 121.5,39.7 122.3,40.5 121.2,40.9 118.9,39.2 117.8,39.1 117.6,38.6 118.9,38 119,37.3 119.4,37.1 120.7,37.8 122.6,37.4 122.5,37 121,36.6 119.2,35 120.2,34.3 120.9,32.7 121.4,32.4 121.1,31.7 121.9,30.9 121,30.6 121.9,29.9 121.6,28.4 121.1,28.3 119.5,25.6 116.5,22.9 114.7,22.8 114.3,22.3 110.8,21.4 110.2,21 110.5,20.5 110.1,20.3 109.7,20.9 109.9,21.5 108.3,21.7 106.7,21 105.6,19',
    '110.6,19.2 109.5,18.2 108.7,18.6 108.7,19.3 109.2,19.8 110.9,20 110.6,19.2',
  ],
  mongolHomeland: [
    '98,52 108,54 118,52 119,46 112,42.5 102,42 96,45 98,52',
  ],
  mongolGenghis: [
    '52.6,42.8 52,45 60,49 80,53 100,56 125,54 131,46 124.3,39.8 122.3,39.4 121.6,39.6 122.3,40.5 121.2,40.9 118.9,39.2 117.8,39.1 117.6,38.6 118.4,38 116,37.4 107,36.5 96,38 80,38.5 73.3,35.5 72,35.8 70.8,34.4 70,34 62,35 54,37 53.9,38.9 53.4,39.2 53.1,40.7 54.7,40.9 53.8,42.1 52.7,42.1 52.6,42.8',
  ],
  mongolOgedei: [
    '30.8,46.5 29.6,45.8 28,46 26.6,48.4 38.5,56.5 55,58.6 75,58.6 85,57.6 95,58.4 105,56.6 115,56.6 125,55 132,54.4 132,43.1 130.1,42 129.7,40.9 127.6,39.8 127.4,39.2 128.8,38 126.6,36.5 126.2,36.9 126.7,37.2 126.4,37.9 124.7,38.1 125.4,39.5 121.6,39.6 122.3,40.5 121.9,40.8 121.2,40.9 118.9,39.2 117.8,39.1 117.6,38.6 118.9,38 119,37.3 119.4,37.1 120.7,37.8 122.6,37.4 122.5,37 121,36.6 119.2,35 120.2,34.3 120.5,33.5 105,33 96,37 80,38 74.3,35.2 72,35.8 69.6,33 58,33 47,35 41.2,41.3 41.8,42 41.5,42.7 38,45 37,45.2 37.6,45.4 38.5,47.2 34.9,46.2 35.3,45.3 33.6,45.4 33.2,46.2 32.1,46.3 32,46.7 30.8,46.5/46.8,44.4 47.2,44.2 47.5,43 49.6,40.7 49.4,39.4 48.9,38.8 49,37.9 51.1,36.7 54,37 53.9,38.9 53.2,39.4 53.5,39.7 52.7,40.4 53.2,40.8 54.7,40.9 53.8,42.1 52.5,42.1 52.6,42.8 51.8,42.9 50.8,44.2 51.4,45.4 52.5,45.4 53.1,46.2 52.9,46.9 51.2,47.1 49.4,46.5 47.5,45.6 46.8,44.4',
  ],
  songSouth: [
    '103.2,33.2 103.1,33.6 112,33 120.4,33.8 120.9,32.7 121.4,32.4 121.1,31.7 121.9,30.9 121,30.6 121.9,29.9 121.6,28.4 121.1,28.3 118.6,24.6 118.1,24.6 116.5,22.9 114.7,22.8 114.3,22.3 110.8,21.4 110.2,21 110.5,20.5 110.1,20.3 109.7,20.9 109.9,21.5 107.8,21.5 106.4,23.2 106,24.8 104.6,26.2 104,27.8 102.6,29 103.2,33.2',
    '109.2,19.7 110.2,20 111,19.9 110.4,18.8 109.5,18.2 108.7,18.6 108.7,19.3 109.2,19.7',
  ],
  fatimidIfriqiya: [
    '8.8,37 9.7,37.3 11.1,36.9 10.5,36.3 11.1,35.2 10.2,34.3 10.2,33.9 12.3,32.9 13.3,32.9 15.2,32.4 15.4,30.8 11,31.6 8.4,33.2 7.6,35 8,36.9 8.8,37',
  ],
  fatimidEgypt: [
    '25,30.2 24.5,30.2 24.5,32 25,31.9 25.2,31.5 27.2,31.4 29.1,30.8 31.2,31.6 32.1,31.1 33.7,31.1 34.2,31.3 34.8,32.2 36.9,32.2 36.2,29.4 37,28.7 37,25.6 35.2,28 34.6,28.1 34.2,27.8 33.3,28.6 33.1,29.1 32.6,29 33.5,27.9 34,26.6 35.6,24.1 35.5,23.5 31.5,24.2 29.6,26.5 28.4,29 25,30.2',
  ],
  andalusSouth: [
    '-9.4,39 -3,39.2 0.8,40.9 -0.3,39.5 0.2,38.8 -0.6,38.2 -0.8,37.6 -1.3,37.6 -2.1,36.8 -4.4,36.7 -5.6,36 -6,36.2 -6.9,37.2 -8.6,37.1 -8.9,38.5 -9.5,38.8 -9.4,39',
  ],
  granada: [
    '-5.4,36.2 -5.7,36.1 -5.2,36.9 -3.6,37.6 -2.4,37.7 -1.7,37.3 -2.2,36.8 -4.4,36.7 -5.4,36.2',
  ],
  maliLate: [
    '-5.6,9.8 -7.7,9 -8.3,9 -13.5,10.9 -13.5,14.6 -4.5,14.6 -4.5,11.3 -5.6,9.8',
  ],
  incaEarly: [
    '-77.7,-10.8 -78.8,-8.6 -79.5,-7.6 -79.5,-7 -76.9,-7 -75,-10.8 -73.9,-12 -72.2,-12.6 -68.8,-14.6 -67.8,-15.6 -67.8,-17 -72.1,-17 -75.1,-15.4 -76.3,-14.1 -76.2,-13.5 -77.7,-10.8',
  ],
  spanishCaribbean: [
    '-66,18 -67.2,18 -67.2,18.5 -65.6,18.4 -66,18',
    '-71.8,18.3 -72,18.6 -71.7,18.7 -71.8,19.7 -71.5,19.9 -70,19.7 -69.7,19.3 -68.7,18.9 -68.4,18.5 -68.7,18.2 -69.8,18.4 -71,18.3 -71.4,17.7 -71.8,18.3',
    '-83.9,22.2 -84,22 -84.3,22.1 -84.4,22.4 -83.3,23 -82.1,23.2 -80.7,23.1 -74.2,20.3 -75.1,19.9 -77.6,19.9 -77.2,20.3 -77.2,20.6 -78,20.7 -78.8,21.6 -81.8,22.2 -81.9,22.7 -82.7,22.7 -83.4,22.2 -83.9,22.2',
  ],
  newSpainCore: [
    '-66,18 -67.2,18 -67.2,18.5 -65.6,18.4 -66,18',
    '-71.8,18.3 -71.5,19.9 -70,19.7 -68.4,18.5 -68.7,18.2 -71,18.3 -71.4,17.7 -71.8,18.3',
    '-83.9,22.2 -84.3,22.1 -84.4,22.4 -83.3,23 -80.7,23.1 -74.2,20.3 -77.6,19.9 -77.2,20.6 -78,20.7 -78.8,21.6 -81.8,22.2 -81.9,22.7 -83.9,22.2',
    '-105.8,22.6 -107,23.9 -107,24.6 -97.7,24.6 -97.6,21.6 -95.8,18.8 -94.5,18.2 -92,18.7 -91.5,18.5 -90.7,19.4 -90.3,21 -87,21.6 -86.8,21.1 -87.5,20.1 -87.8,18.3 -88.2,18.7 -88.3,16.6 -88.9,15.9 -85,16 -83.2,15 -83.9,11.3 -82.8,9.7 -82.9,8.5 -83.7,8.6 -83.6,9 -84.7,9.9 -85.1,9.6 -85.6,9.9 -85.7,11.1 -87.6,12.9 -87.5,13.3 -88.5,13.2 -91.2,13.9 -94.4,16.3 -94.9,16.4 -96.5,15.7 -103.4,18.3 -105.5,20 -105.2,21.5 -105.8,22.6',
  ],
  newSpainNorth: [
    '-66,18 -67.2,18 -67.2,18.5 -65.6,18.4 -66,18',
    '-71.8,18.3 -71.5,19.9 -70,19.7 -68.4,18.5 -68.7,18.2 -71,18.3 -71.4,17.7 -71.8,18.3',
    '-83.9,22.2 -84.3,22.1 -84.4,22.4 -83.3,23 -80.7,23.1 -74.2,20.3 -77.6,19.9 -77.2,20.6 -78,20.7 -78.8,21.6 -81.8,22.2 -81.9,22.7 -83.9,22.2',
    '-90.2,30.4 -91.2,30.3 -91.4,31 -81.5,30.7 -80.1,27.1 -80.4,25.3 -81.1,25.1 -81.7,26 -82.8,27.9 -82.7,28.9 -83.7,29.9 -85.3,29.7 -86.3,30.5 -90.2,30.4',
    '-116.6,31.8 -117,32.4 -114.7,32.4 -109,37.5 -105.2,38.3 -104.2,38.2 -103,37 -100,37 -100,34.6 -94.1,33.6 -94,32 -93.6,31.2 -93.7,29.8 -97.2,28.1 -97.5,27.3 -97.2,26 -97.7,24.4 -97.6,21.6 -95.8,18.8 -94.5,18.2 -91.3,18.6 -90.4,21 -89.8,21.3 -88.1,21.6 -86.8,21.4 -87.8,18.4 -88.2,18.7 -88.3,18.5 -88.3,16.6 -88.9,15.9 -85,16 -83.2,15 -83.9,11.3 -82.8,9.7 -82.9,8.5 -83.7,8.6 -83.6,9 -84.7,9.9 -85.1,9.6 -85.6,9.9 -85.7,11.1 -87.6,12.9 -87.5,13.3 -88.5,13.2 -91.2,13.9 -94.9,16.4 -96.2,15.7 -97.8,16 -103.4,18.3 -104.9,19.3 -105.7,20.4 -105.3,20.6 -105.2,21.5 -105.8,22.6 -107.5,24.5 -109.4,25.7 -109.2,26.3 -112.2,29 -113.1,31.2 -114.8,31.8 -114.6,30.2 -111.6,26.7 -110.5,24.2 -110,24.2 -109.4,23.5 -109.9,22.9 -112.1,24.8 -112.4,26.2 -114.9,27.7 -114.3,27.9 -114.1,28.4 -115.7,29.8 -116.6,31.8',
  ],
  usFlorida: [
    '-87.6,30.9 -85,31 -84.9,30.7 -82.2,30.6 -81.9,30.8 -81.5,30.7 -80.5,28.5 -80.6,28.2 -80,26.6 -80.4,25.3 -80.7,25.2 -81.1,25.3 -81.7,26 -82.8,27.9 -82.7,28.9 -83.7,29.9 -84,30.1 -85.3,29.7 -86.3,30.5 -87.5,30.4 -87.6,30.9',
  ],
  usTexas: [
    '-105,30.6 -106.3,31.7 -103,32 -103,37 -100,37 -100,34.6 -94.1,33.5 -93.8,29.8 -97.2,28.1 -97.5,27 -97.3,25.9 -99.5,27.3 -101.4,29.8 -102.3,29.9 -103.3,29 -104.4,29.6 -105,30.6',
  ],
  usOregon: [
    '-124.4,47.7 -124.6,48.4 -122.2,48 -122.7,49 -113.9,49 -112.5,46.4 -113.5,45.1 -111.1,44.6 -110,43.6 -111,42 -124.3,42 -124.5,42.8 -123.9,45.6 -124.4,47.7',
  ],
  usCession: [
    '-124.1,41.4 -124.2,42 -111,42 -110,43.6 -106.4,41 -106.4,39.2 -104.6,38.2 -100,37.8 -100,37 -103,37 -103,32 -111,31.3 -114.7,32.7 -117.1,32.5 -117.5,33.3 -118.5,34 -120.5,34.5 -121.9,36.3 -122.5,37.8 -123.7,38.9 -124.4,40.5 -124.1,41.4',
  ],
  axis1939: [
    '8.2,32.9 8,33.6 11.1,33.6 12.3,32.9 15.2,32.4 15.7,31.4 18.9,30.3 19.7,30.5 20.1,31.1 20.1,32.2 21.6,32.9 25,31.9 25,20 24,20 23.9,19.5 16,23.4 14.2,22.6 12,23.5 11.5,24.3 10.3,24.6 9.5,26.1 9.9,26.6 9.8,29 9,32.1 8.2,32.9',
    '6,51 6,51.8 7,52.3 6.7,52.5 7.2,53 7.2,53.7 8.5,53.4 8.6,53.9 9.2,53.9 9.6,53.6 9.8,53.6 8.6,54.3 9,54.5 8.7,54.9 11,54.4 10.9,54 13,54.4 14,53.8 14.6,53.6 14.4,53.9 17.3,54.7 19.4,54.4 20,54.9 21.2,54.9 21.4,55.3 22.6,55.1 22.9,54.4 22.6,53 21.5,52.6 23.6,52 23.9,50.6 22.4,49.6 22.5,49.1 22.1,48.4 20.5,48.5 18.7,47.8 17.1,48 16.4,47.7 16.5,47 16,46.7 13.7,46.5 13.4,46.3 13.6,45.8 12.3,45.4 12.4,44.2 13.6,43.6 14.2,42.5 15.2,41.9 16.2,41.9 15.9,41.5 18.5,40.2 18.3,39.8 16.9,40.5 16.5,39.7 17.2,39 15.7,37.9 16.2,38.9 15.7,40 14.8,40.6 11.2,42.4 10,44 8.8,44.4 7.5,43.8 7.6,44.2 6.9,44.3 6.6,45.1 7.2,45.4 6.8,45.8 7.8,45.9 8.4,46.4 9,45.8 9.3,46.5 10.1,46.2 10.5,46.9 9.6,47.1 9.2,47.7 7.6,47.6 8.1,49 6.4,49.5 6,51',
    '19.3,42.2 19.7,42.6 20.5,42.2 20.5,41.3 21,40.6 20.2,39.7 19.4,40.3 19.3,42.2',
    '12.7,38.1 13.8,38 15.6,38.3 15.1,36.7 12.6,37.6 12.7,38.1',
    '8.2,40.9 9.2,41.3 9.6,41 9.6,39.2 8.6,39 8.2,40.9',
  ],
  axis1940: [
    '5,60.9 7.6,61.2 5.3,61.1 4.9,61.8 5,61.9 6,61.8 6.7,61.9 5.1,62 6.7,62.5 6.2,62.4 6.3,62.6 8.1,62.7 6.8,62.7 7.6,63.1 8.6,62.8 8.2,63.2 8.6,63.6 10,63.4 11.4,63.8 9.6,63.7 11.5,65 12.5,65.1 12.9,65.3 12.1,65.4 12.9,66.1 14,66.3 13.1,66.2 13.2,66.7 15.4,67.2 14.5,67.3 15,67.6 15.6,67.3 15.7,67.5 14.8,67.8 16,68.2 16.3,67.9 16.2,68.3 17.6,68.4 16.5,68.5 18.1,69.2 18.3,69.5 18.9,69.3 18.6,69.5 19.7,69.8 19.6,69.4 20.3,69.9 20.1,69.3 20.7,69.5 20.6,69.9 22,69.8 21.4,70.2 22.7,70.4 23.4,70 24.8,71 25.7,70.8 25,70.1 26.5,70.9 26.6,70.4 27,70.5 27.6,71.1 28.4,71 27.9,70.7 28.2,70.7 28.2,70.2 28.8,70.9 31,70.4 28.8,70.1 29.7,69.7 30.9,69.7 29,69 29.1,69.7 27.7,70.1 26.1,69.7 25.7,69 24.9,68.6 22.4,68.7 21.3,69.3 20.1,69 20.3,68.8 20,68.4 18.3,68.6 17.9,68 16.8,67.9 15.5,66.3 14.5,66.1 14.5,65.3 13.7,64.6 14.1,64.1 12.8,64 12,63.3 12.2,61.7 12.9,61.3 12.3,61 12.5,60.1 11.7,59.6 11.6,58.9 10.8,59.2 10.6,59.8 10.2,59 9.6,59.1 8.2,58.1 6.6,58.1 5.5,58.7 6.4,59 5.9,59.1 6.4,59.6 5.1,59.2 5.3,59.6 6.2,59.8 5.7,59.8 6.1,60.2 7,60.5 6.2,60.3 5.2,59.6 5.2,60.1 5.7,60.1 5.1,60.5 5.6,60.7 5.2,60.6 5,60.9',
    '-4.6,48 -4.2,48.3 -4.7,48.4 -4.5,48.6 -1.4,48.7 -1.8,49.7 0.4,49.4 0.2,49.7 1.4,50.1 1.8,50.9 4.2,51.4 4,51.9 4.8,52.9 5.5,53.3 7.2,53.3 7.2,53.6 7.6,53.7 8.5,53.4 8.6,53.9 9.8,53.6 8.6,54.3 9,54.5 8.6,55.4 8.1,55.6 8.2,56.6 9.2,56.7 9.1,57 8.3,56.8 10.4,57.7 10.3,56.6 10.9,56.4 9.9,55.8 9.5,55 9.9,54.5 11,54.4 10.9,54 12.6,54.5 13.4,54.1 13.7,54.1 13.9,53.8 14.6,53.6 14.4,53.9 17.3,54.7 19,54.3 20.1,55 21.2,54.9 21.3,55.3 22.6,55.1 22.9,54.4 22.6,53 21.5,52.6 23.6,52 23.9,50.6 22.4,49.6 22.5,49.1 22.1,48.4 22.9,47.9 24.9,47.7 26.9,48.2 28.2,46.7 28.2,45.4 29.7,45.2 29.5,44.8 28.9,44.9 28.6,43.7 27.1,44.2 25.5,43.7 22.9,43.8 22.5,44.4 22.7,44.6 21.5,44.8 21.5,45.1 20.2,46.1 18,45.8 16.3,46.9 13.7,46.5 13.4,46.3 13.6,45.8 12.3,45.4 12.4,44.2 13.6,43.6 14.5,42.2 16.2,41.9 15.9,41.5 18.5,40.2 18.3,39.8 16.9,40.5 16.5,39.7 17.2,39 15.7,37.9 16.2,38.9 15.7,40 14.8,40.6 11.2,42.4 10,44 8.8,44.4 7.5,43.8 7.6,44.2 6.9,44.3 6.6,45.1 7.2,45.4 6.8,45.8 7.8,45.9 8.4,46.4 9,45.8 9.3,46.5 10.1,46.2 10.1,46.6 10.4,46.6 10.4,47 9.6,47.1 9.6,47.5 8.6,47.8 7.1,47.5 6.1,46.3 1,47 -0.3,43 -0.9,42.9 -1.8,43.4 -1.1,44.7 -1.1,45.5 -0.5,45 -1.2,45.7 -1.1,46.3 -2.1,46.9 -2.1,47.2 -1.7,47.2 -4.6,48',
    '8.2,32.9 8,33.6 11.1,33.6 12.3,32.9 15.2,32.4 15.7,31.4 18.9,30.3 19.7,30.5 20.1,31.1 20.1,32.2 21.6,32.9 25,31.9 25,20 24,20 23.9,19.5 16,23.4 14.2,22.6 12,23.5 11.5,24.3 10.3,24.6 9.5,26.1 9.9,26.6 9.8,29 9,32.1 8.2,32.9',
    '19.3,42.1 19.7,42.6 20.5,42.2 20.5,41.3 21,40.6 20.2,39.7 19.4,40.3 19.3,42.1',
    '12.7,38.1 13.8,38 15.6,38.3 15.1,36.7 12.6,37.6 12.7,38.1',
    '11.1,55.6 11.5,55.9 11.8,55.7 12.6,56 12,54.8 11.1,55.6',
    '8.2,40.9 9.2,41.3 9.6,41 9.6,39.2 8.6,39 8.2,40.9',
  ],
  axis1941: [
    '-4.6,48 -4.2,48.3 -4.7,48.4 -4.5,48.6 -1.4,48.7 -1.8,49.7 0.4,49.4 0.2,49.7 1.4,50.1 1.8,50.9 4.2,51.4 4,51.9 4.8,52.9 5.5,53.3 7.2,53.3 7.2,53.6 7.6,53.7 8.5,53.4 8.6,53.9 9.8,53.6 8.6,54.3 9,54.5 8.1,56.2 8.2,56.6 8.7,56.5 9.3,57 8.5,56.7 8.4,57 10,57.6 10.5,57.7 10.3,56.6 10.9,56.4 9.6,55.5 9.5,55 9.9,54.5 11,54.4 10.9,54 11.4,53.9 13,54.4 14,53.8 14.6,53.6 14.4,53.9 17.3,54.7 19,54.3 20.1,55 21.2,54.9 21,56.6 21.7,57.6 22.6,57.7 23.6,57 24.4,57.3 24.5,58.4 23.8,58.4 23.5,59.2 30.1,59.9 28.5,60.7 23.1,59.8 22.9,60.2 22.5,60 22.6,60.4 21.4,60.6 21.6,61.6 21.1,62.7 24.6,64.8 25.3,64.9 25.3,65.5 23.7,66.2 24,66.8 23.5,67.5 23.6,68 20.6,69 20.1,69 20.3,68.8 20,68.4 18.3,68.6 17.9,68 16.8,67.9 15.5,66.3 14.5,66.1 14.5,65.3 13.7,64.6 14.1,64.1 12.2,63.6 12.2,61.7 12.9,61.3 12.3,61 12.5,60.1 11.7,59.6 11.6,58.9 10.8,59.2 10.6,59.8 10.2,59 9.6,59.1 8.2,58.1 7,58 5.5,58.7 6.4,59 5.9,59.1 6.4,59.6 5.1,59.2 5.3,59.6 6.2,59.8 5.7,59.8 6.1,60.2 7,60.5 6.2,60.3 5.1,59.6 5.2,60.1 5.7,60.1 5.1,60.5 5.6,60.7 5.1,60.6 5,61 7,61 7.6,61.2 5.1,61.2 5.3,61.5 4.9,61.9 6,61.8 6.7,61.9 5.1,62.2 8.1,62.7 6.8,62.7 7.6,63.1 8.6,62.8 8.2,63.2 8.6,63.6 10,63.4 11.4,63.8 9.6,63.7 11.5,65 12.5,65.1 12.9,65.3 12.1,65.4 12.9,66.1 14,66.3 13.1,66.2 13.3,66.7 15.4,67.2 14.5,67.3 15,67.6 15.6,67.3 15.3,67.8 14.8,67.7 15,68 16,68.2 16.3,67.9 16.2,68.3 17.6,68.4 16.6,68.6 18.1,69.2 18.3,69.5 18.9,69.3 18.6,69.5 19.2,69.7 19.7,69.8 19.6,69.4 20.3,69.9 20.1,69.3 20.7,69.5 20.6,69.9 22,69.8 21.4,70.2 22.7,70.4 23.4,70 24.7,71 25.7,70.9 25,70.1 26.5,70.9 26.6,70.4 27,70.5 27.6,71.1 28.4,71 27.9,70.7 28.2,70.7 28.2,70.2 28.8,70.9 31,70.4 28.8,70.1 29.7,69.7 30.9,69.7 30,69.4 30.6,62.8 30.4,59.6 33,57.2 36,56.2 38.4,47.2 35.2,46.4 34.8,46.2 35,45.8 35.5,45.3 36.6,45.4 36.4,45.1 35.5,45.1 33.9,44.4 33.4,44.5 33.5,45.1 32.5,45.4 33.6,46.1 31.9,46.3 32.6,46.6 32,46.6 31.9,47 31.8,47.2 31.9,46.7 30.8,46.6 29.6,45.7 29.6,44.8 28.9,44.9 28.6,43.5 27.5,42.5 28,42 26.6,41.9 26.1,40.7 25.1,41 23.8,40.7 24,40 22.6,40.5 23.3,39.2 22.9,39.3 22.6,38.9 24,38.3 24.1,37.8 23,37.9 23.5,37.5 22.7,37.5 23.1,36.5 22.7,36.8 22.4,36.5 22.1,37 21.7,36.9 21.1,37.9 21.8,38.3 23.1,38.2 22.4,38.4 21.1,38.4 20.8,38.9 21.1,39 19.4,40.3 19.6,41.8 16.9,43.4 16,43.5 15.2,44.2 15.5,44.3 14.6,45.3 13.9,44.8 13.6,45.8 12.3,45.4 12.4,44.2 13.6,43.6 14.5,42.2 16.2,41.9 15.9,41.5 18.5,40.2 18.3,39.8 16.9,40.5 16.5,39.7 17.2,39 16,37.9 15.6,38 16.2,38.9 15.7,40 11.2,42.4 10.5,43 10.2,43.9 8.8,44.4 7.5,43.8 7.6,44.2 6.9,44.3 7,44.8 6.6,45.1 7.2,45.4 6.8,45.8 7.8,45.9 8.4,46.4 9,45.8 9.3,46.5 10.1,46.2 10.1,46.6 10.4,46.6 10.4,47 9.6,47.1 9.2,47.7 7,47.5 6.1,46.3 1,47 -0.3,43 -0.9,42.9 -1.8,43.4 -1.1,44.7 -1.1,45.5 -0.5,45 -1.2,45.7 -1.1,46.3 -2.1,46.9 -2.1,47.2 -1.7,47.2 -4.6,48',
    '23.6,35.5 25.8,35.1 26.3,35.2 26.2,35 24.8,34.9 23.6,35.5',
    '8.2,32.9 8,33.6 11.1,33.6 12.3,32.9 15.2,32.4 15.7,31.4 18.9,30.3 19.7,30.5 20.1,31.1 20.1,32.2 21.6,32.9 25,31.9 25,20 24,20 23.9,19.5 16,23.4 14.2,22.6 12,23.5 11.5,24.3 10.3,24.6 9.5,26.1 9.9,26.6 9.8,29 9,32.1 8.2,32.9',
    '12.7,38.1 13.8,38 15.6,38.3 15.1,36.7 12.6,37.6 12.7,38.1',
    '11.1,55.6 11.5,55.9 11.8,55.7 12.6,56 12,54.8 11.1,55.6',
    '8.2,40.9 9.2,41.3 9.6,41 9.6,39.2 8.6,39 8.2,40.9',
  ],
  axis1943: [
    '-4.6,48 -4.2,48.3 -4.7,48.4 -4.5,48.6 -1.4,48.7 -1.8,49.7 0.4,49.4 0.2,49.7 1.4,50.1 1.8,50.9 4.2,51.4 4,51.9 4.8,52.9 5.5,53.3 7.2,53.3 7.2,53.6 7.6,53.7 8.5,53.4 8.6,53.9 9.8,53.6 8.6,54.3 9,54.5 8.7,55.3 8.1,55.6 8.2,56.6 9.2,56.7 9.1,57 8.3,56.7 8.6,57.1 10.5,57.7 10.3,56.6 10.9,56.4 9.6,55.5 9.5,55 9.9,54.5 11,54.4 10.9,54 11.4,53.9 13,54.4 14,53.8 14.6,53.6 14.4,53.9 17.3,54.7 19,54.3 20.1,55 21.2,54.9 21,56.6 21.7,57.6 22.6,57.7 23.6,57 24.4,57.3 24.5,58.4 23.8,58.4 23.5,59.2 25.5,59.6 27.9,59.4 28.1,59.8 29.2,60 29.9,59.9 31,58 30.4,56.5 31,55 30.6,53.5 29.4,51.6 29.8,49.9 35,47.4 34.9,45.9 36.4,45.1 33.6,44.4 33.5,45.1 32.5,45.4 33.6,46.1 31.9,46.3 32.6,46.6 32,46.6 31.9,47 31.8,47.2 31.9,46.7 30.8,46.6 29.6,45.7 29.6,44.8 28.9,44.9 28.6,43.5 27.5,42.5 28,42 26.6,41.9 26.1,40.7 25.1,41 23.8,40.7 24,40 22.6,40.5 23.3,39.2 22.9,39.3 22.6,38.9 24,38.3 24.1,37.8 23,37.9 23.5,37.5 22.7,37.5 23.1,36.5 22.7,36.8 22.4,36.5 22.1,37 21.7,36.9 21.1,37.9 21.8,38.3 23.1,38.2 22.4,38.4 21.1,38.4 20.8,38.9 21.1,39 19.4,40.3 19.6,41.8 16.9,43.4 16,43.5 15.2,44.2 15.5,44.3 14.6,45.3 13.9,44.8 13.6,45.8 12.2,45.2 12.4,44.2 13.6,43.6 14.7,42.1 13.7,41.2 11.2,42.4 10.5,43 10.2,43.9 8.9,44.4 6.1,43.1 3.9,43.6 3.2,43.1 3.2,42.4 2,42.4 -1.5,43.1 -1.8,43.4 -1.1,44.7 -1.1,45.5 -0.5,45 -1.2,45.7 -1.1,46.3 -2.1,46.8 -2.2,47.2 -1.7,47.2 -4.6,48/6,46.2 6.7,46.4 7.1,45.9 7.8,45.9 8.4,46.4 9,45.8 9.3,46.5 10.1,46.2 10.5,46.9 8.5,47.8 7,47.5 6,46.2',
    '5,60.9 7.6,61.2 5.3,61.1 4.9,61.8 5,61.9 6,61.8 6.7,61.9 5.1,62 6.7,62.5 6.2,62.4 6.3,62.6 8.1,62.7 6.8,62.7 7.6,63.1 8.6,62.8 8.2,63.2 8.6,63.6 10,63.4 11.4,63.8 9.6,63.7 11.5,65 12.5,65.1 12.9,65.3 12.1,65.4 12.9,66.1 14,66.3 13.1,66.2 13.2,66.7 15.4,67.2 14.5,67.3 15,67.6 15.6,67.3 15.7,67.5 14.8,67.8 16,68.2 16.3,67.9 16.2,68.3 17.6,68.4 16.5,68.5 18.1,69.2 18.3,69.5 18.9,69.3 18.6,69.5 19.7,69.8 19.6,69.4 20.3,69.9 20.1,69.3 20.7,69.5 20.6,69.9 22,69.8 21.4,70.2 22.7,70.4 23.4,70 24.8,71 25.7,70.8 25,70.1 26.5,70.9 26.6,70.4 27,70.5 27.6,71.1 28.4,71 27.9,70.7 28.2,70.7 28.2,70.2 28.8,70.9 31,70.4 28.8,70.1 29.7,69.7 30.9,69.6 30,69.4 30.6,62.8 30,60.1 28.5,60.7 26.6,60.6 23.1,59.8 22.9,60.2 22.5,60 22.6,60.4 21.4,60.6 21.6,61.6 21.1,62.7 24.6,64.8 25.3,64.9 25.3,65.5 23.7,66.2 24,66.8 23.5,67.5 23.6,68 20.6,69 20.1,69 20.3,68.8 20,68.4 18.3,68.6 17.9,68 16.8,67.9 15.5,66.3 14.5,66.1 14.5,65.3 13.7,64.6 14.1,64.1 12.2,63.6 12.2,61.7 12.9,61.3 12.3,61 12.5,60.1 11.7,59.6 11.6,58.9 10.8,59.2 10.6,59.8 10.2,59 9.6,59.1 8.2,58.1 6.6,58.1 5.5,58.7 6.4,59 5.9,59.1 6.4,59.6 5.1,59.2 5.3,59.6 6.2,59.8 5.7,59.8 6.1,60.2 7,60.5 6.2,60.3 5.2,59.6 5.2,60.1 5.7,60.1 5.1,60.5 5.6,60.7 5.2,60.6 5,60.9',
    '23.6,35.5 25.8,35.1 26.3,35.2 26.2,35 24.8,34.9 23.6,35.5',
    '11.1,55.6 11.5,55.9 11.8,55.7 12.6,56 12,54.8 11.1,55.6',
  ],
  axis1944: [
    '5,60.9 7.6,61.2 5.3,61.1 4.9,61.8 5,61.9 6,61.8 6.7,61.9 5.1,62 6.7,62.5 6.2,62.4 6.3,62.6 8.1,62.7 6.8,62.7 7.6,63.1 8.6,62.8 8.2,63.2 8.6,63.6 10,63.4 11.4,63.8 9.6,63.7 11.5,65 12.5,65.1 12.9,65.3 12.1,65.4 12.9,66.1 14,66.3 13.1,66.2 13.2,66.7 15.4,67.2 14.5,67.3 15,67.6 15.6,67.3 15.7,67.5 14.8,67.8 16,68.2 16.3,67.9 16.2,68.3 17.6,68.4 16.5,68.5 18.1,69.2 18.3,69.5 18.9,69.3 18.6,69.5 19.7,69.8 19.6,69.4 20.3,69.9 20.1,69.3 20.7,69.5 20.6,69.9 22,69.8 21.4,70.2 22.7,70.4 23.4,70 24.8,71 25.7,70.8 25,70.1 26.5,70.9 26.6,70.4 27,70.5 27.6,71.1 28.4,71 27.9,70.7 28.2,70.7 28.2,70.2 28.8,70.9 31,70.4 28.8,70.1 29.7,69.7 30.9,69.7 29,69 29.1,69.7 27.7,70.1 26.1,69.7 25.7,69 24.9,68.6 22.4,68.7 21.3,69.3 20.1,69 20.3,68.8 20,68.4 18.3,68.6 17.9,68 16.8,67.9 15.5,66.3 14.5,66.1 14.5,65.3 13.7,64.6 14.1,64.1 12.8,64 12,63.3 12.2,61.7 12.9,61.3 12.3,61 12.5,60.1 11.7,59.6 11.6,58.9 10.8,59.2 10.6,59.8 10.2,59 9.6,59.1 8.2,58.1 6.6,58.1 5.5,58.7 6.4,59 5.9,59.1 6.4,59.6 5.1,59.2 5.3,59.6 6.2,59.8 5.7,59.8 6.1,60.2 7,60.5 6.2,60.3 5.2,59.6 5.2,60.1 5.7,60.1 5.1,60.5 5.6,60.7 5.2,60.6 5,60.9',
    '21.4,57 21.7,57.6 22.6,57.7 23,57.4 23,56.4 21,56.3 21.4,57',
    '4.1,51.9 4.8,52.9 5.9,53.4 7.2,53.3 7.2,53.6 7.6,53.7 8.5,53.4 8.6,53.9 9.8,53.6 8.6,54.3 9,54.5 8.6,55.4 8.1,55.6 8.2,56.6 9.2,56.7 9.1,57 8.3,56.8 10.4,57.7 10.3,56.6 10.9,56.4 9.9,55.8 9.5,55 9.9,54.5 11,54.4 10.9,54 12.6,54.5 13.4,54.1 13.7,54.1 13.9,53.8 14.6,53.6 14.4,53.9 17.8,54.8 19,54.3 20.1,55 21.2,54.9 21.3,55.3 22.8,54.9 22.7,54.4 22,54.4 22.4,54.2 21,52.6 21.8,51 21,49.4 22.5,49 22.1,48.4 20.6,48.5 19,48.1 18.8,45.8 19.4,45.2 19,44.9 19.4,44.9 19.1,44.3 19.6,44 19.2,44 19.5,43.6 18.5,43 18.4,42.5 16.9,43.4 16,43.5 15.2,44.2 15.5,44.3 14.6,45.3 13.9,44.8 13.6,45.8 12.3,45.4 12.3,44.4 10.1,44 8.8,44.4 7.5,43.8 7.6,44.2 6.9,44.3 7,44.8 6.6,45.1 7.2,45.4 6.8,45.8 7.9,45.9 8.4,46.4 9,45.8 9.3,46.5 10.1,46.2 10.5,46.9 9.6,47.1 9.2,47.7 7.6,47.6 8.1,49 6.6,49.3 6.6,51.6 5.9,51.8 6.2,51.9 6.4,51.8 6.7,51.9 4.1,51.9',
    '11.1,55.6 11.5,55.9 11.8,55.7 12.6,56 12,54.8 11.1,55.6',
  ],
  axis1945: [
    '5,60.9 7.6,61.2 5.3,61.1 4.9,61.8 5,61.9 6,61.8 6.7,61.9 5.1,62 6.7,62.5 6.2,62.4 6.3,62.6 8.1,62.7 6.8,62.7 7.6,63.1 8.6,62.8 8.2,63.2 8.6,63.6 10,63.4 11.4,63.8 9.6,63.7 11.5,65 12.5,65.1 12.9,65.3 12.1,65.4 12.9,66.1 14,66.3 13.1,66.2 13.2,66.7 15.4,67.2 14.5,67.3 15,67.6 15.6,67.3 15.7,67.5 14.8,67.8 16,68.2 16.3,67.9 16.2,68.3 17.6,68.4 16.5,68.5 18.1,69.2 18.3,69.5 18.9,69.3 18.6,69.5 19.7,69.8 19.6,69.4 20.3,69.9 20.1,69.3 20.7,69.5 20.6,69.9 22,69.8 21.4,70.2 22.7,70.4 23.4,70 24.8,71 25.7,70.8 25,70.1 26.5,70.9 26.6,70.4 27,70.5 27.6,71.1 28.4,71 27.9,70.7 28.2,70.7 28.2,70.2 28.8,70.9 31,70.4 28.8,70.1 29.7,69.7 30.9,69.7 29,69 29.1,69.7 27.7,70.1 26.1,69.7 25.7,69 24.9,68.6 22.4,68.7 21.3,69.3 20.1,69 20.3,68.8 20,68.4 18.3,68.6 17.9,68 16.8,67.9 15.5,66.3 14.5,66.1 14.5,65.3 13.7,64.6 14.1,64.1 12.8,64 12,63.3 12.2,61.7 12.9,61.3 12.3,61 12.5,60.1 11.7,59.6 11.6,58.9 10.8,59.2 10.6,59.8 10.2,59 9.6,59.1 8.2,58.1 6.6,58.1 5.5,58.7 6.4,59 5.9,59.1 6.4,59.6 5.1,59.2 5.3,59.6 6.2,59.8 5.7,59.8 6.1,60.2 7,60.5 6.2,60.3 5.2,59.6 5.2,60.1 5.7,60.1 5.1,60.5 5.6,60.7 5.2,60.6 5,60.9',
    '21.4,57 21.7,57.6 22.6,57.7 23,57.4 23,56.4 21,56.3 21.4,57',
    '6.7,45 7.2,45.4 6.8,45.7 7,45.9 7.8,45.9 8.4,46.4 9,45.8 9.3,46.5 10.1,46.2 10.1,46.6 10.4,46.6 10.4,47 9.6,47.1 9.2,47.7 7.7,47.6 8.2,48.8 7.2,51.6 7.1,53.4 7.6,53.7 8.5,53.4 8.6,53.9 9.8,53.6 8.7,54.4 9.9,54.7 9.9,54.5 11,54.4 10.9,54 12.6,54.5 13.7,54.1 13.9,53.9 14.3,53.7 14.4,53.3 14.1,52.9 14.6,52.5 14.8,50.9 16.3,50.7 16.6,50.1 16.9,50.4 17.6,50.2 17.6,48.9 17.1,48.8 17,47.7 16.4,47.7 16.7,47.5 16.1,46.9 17,46.2 17,45.3 14.9,45 14.6,45.3 14.3,45.3 14,45 14.1,45.5 13.2,45.8 12.3,45.4 12.3,44.4 10.1,44 8.8,44.4 7.5,43.8 7.6,44.2 6.9,44.3 6.7,45',
    '11.1,55.6 11.5,55.9 11.8,55.7 12.6,56 12,54.8 11.1,55.6',
    '8.2,56 8.2,56.6 8.7,56.5 9.3,57 8.5,56.7 8.4,57 10.5,57.7 10.3,56.6 10.9,56.4 9.6,55.5 9.7,54.8 8.7,54.9 8.2,56',
    '4.1,51.9 4.8,52.9 6.4,53.4 6.4,51.9 4.1,51.9',
  ],
  japan1939: [
    '139.8,42.4 140.4,43.3 141.3,43.2 141.8,44.7 141.6,45.3 141.9,45.5 143.8,44.1 144.7,43.9 145.4,44.3 145.1,43.8 145.5,43.2 144,42.9 143.2,42 141.9,42.6 140.3,42.3 141.1,41.8 140.1,41.4 139.8,42.4',
    '142,49 142.2,50 144,49.9 144.4,49 143.1,49.2 142.6,48.1 143.5,46.7 143.5,46.2 142.6,46.7 142,46 142,49',
    '131.1,34 131,34.4 132.9,35.5 135.7,35.5 136.9,37.4 137.3,37.5 136.9,37.1 137.2,36.8 138.3,37.2 139.4,38.1 140.3,41.2 141.1,40.9 140.9,41.5 141.4,41.4 142,39.4 140.9,37.9 140.6,36.5 140.9,35.7 140.4,35.2 139.9,34.9 139.2,35.3 138.9,34.6 138.6,35.1 138.2,34.6 136.9,34.8 136.9,34.3 135.7,33.5 134.9,34.4 134.7,34.2 134.7,34.8 132.1,33.9 131.1,34',
    '113.6,34.6 111,35.4 111,41.6 119,41.6 117,46.3 119.9,46.9 118.5,48 117.3,47.7 116.4,47.8 116,48.7 116.7,49.8 117.9,49.5 119.3,50.1 119.3,50.6 120.7,52.1 120.7,52.6 120.1,52.8 121,53.3 123.3,53.6 125.6,53 126.3,52.4 127.6,49.8 130.6,48.9 131,47.7 134.7,48.2 132.8,45.1 131.9,45.3 131,44.8 131.3,43.4 131.1,42.9 130.4,42.7 130.6,42.3 129.8,41.7 129.7,40.9 127.6,39.8 127.4,39.2 128.3,38.7 129.4,37.1 129.6,36 129.2,35.2 127.7,35 126.5,34.3 126.3,35.1 126.7,35.8 126.2,36.8 126.7,37.2 126.4,37.9 125.4,37.7 124.7,38.1 125.4,39.5 123.7,39.9 121.2,38.7 121.8,39.4 121.3,39.6 122.3,40.5 121.8,41 121.2,40.9 119,39.2 117.8,39.1 117.7,38.4 118.9,38 119.1,37.2 119.8,37.2 120.7,37.8 122.6,37.3 122.3,36.8 120.2,36.2 119.2,34.8 120.3,34.3 120.9,32.7 121.9,31.8 120.5,32.1 120,31.9 120.7,32 121.9,30.9 120.2,30.2 121.3,30.3 121.9,29.9 120.6,29.6 117,30.8 114,30.2 113.6,34.6',
    '132.4,33.4 132.9,34.1 134.6,34.2 134.2,33.3 133.6,33.5 132.9,32.8 132.4,33.4',
    '129.6,33.2 130.7,33.9 131.7,33.6 132,32.9 131.3,31.4 130.8,31.1 130.2,31.3 130.2,32.1 130.6,32.6 129.8,32.6 129.6,33.2',
    '120.1,23.4 121,25 121.9,25.1 120.8,21.9 120.1,23.4',
  ],
  japan1945: [
    '140.3,42.3 140.6,41.8 140.4,41.5 139.9,42.6 141.3,43.2 141.9,45.5 143.8,44.1 145.1,43.8 145.3,43.2 144,42.9 143.2,42 141.8,42.6 140.3,42.3',
    '142.2,48 141.9,48.8 142.2,50 144,50 144.2,49.3 143.1,49.2 142.6,48.1 143.2,46.6 141.9,46.5 142.2,48',
    '134.7,34.8 131.8,34.1 131.4,34.4 132.9,35.5 135.7,35.5 136.7,36.7 138.3,37.2 139.4,38.1 140,39.5 139.9,40.6 141.1,40.9 141.3,41.2 142,39.8 141.9,39.1 140.9,37.9 140.6,36.5 140.9,35.7 140.4,35.3 139.8,35 139.3,35.3 139,34.7 138.6,35.1 138.2,34.6 136.9,34.8 136.8,34.3 135.9,33.6 135.4,33.6 134.7,34.8',
    '131.9,-1.6 131.3,-1.4 131.3,-0.8 132.6,-0.4 134,-0.7 134.2,-2.2 135,-3.3 135.5,-3.3 136.4,-2.3 137.8,-1.5 140.6,-2.5 141,-2.6 141,-5.4 138.6,-6.5 137.8,-5.3 135.2,-4.4 133.7,-3.4 133,-4.1 132.4,-3 133.9,-2.1 132.3,-2.2 131.9,-1.6',
    '110.8,38.6 108.4,40.4 110.5,42.4 113.4,44.8 117,46.6 119.8,46.8 118,48 117.4,49.6 120,53.4 123.5,53.6 127.6,50 131,47.9 135,48.5 133.2,45 129.8,41.7 129.7,40.9 127.6,39.8 127.4,39.2 128.4,38.6 129.3,37.3 129.6,36 129.2,35.2 126.5,34.4 126.3,35.1 126.7,35.8 126.2,36.9 126.7,37.2 126.4,37.9 124.7,38.1 125.4,39.5 121.6,39.6 122.3,40.5 121.9,40.8 121.2,40.9 118.9,39.2 117.8,39.1 117.6,38.6 118.9,38 119,37.3 119.4,37.1 120.7,37.8 122.6,37.4 122.5,37 121,36.6 119.2,35 120.2,34.3 120.9,32.7 121.4,32.4 121.9,30.9 121,30.6 121.9,29.9 121.6,28.4 120.8,28.2 119.6,30.2 113.2,29.6 112,31.2 114.2,32.4 115.6,34.6 112.5,34.9 110.7,35.6 110.8,38.6',
    '132.5,32.9 132.4,33.5 132.8,34 134.4,34.3 134.7,33.8 134.2,33.3 133.6,33.5 133,32.8 132.5,32.9',
    '130.2,32.1 130.6,32.6 129.6,33.3 130.9,33.9 131.6,33.6 132,32.8 131.3,31.4 130.6,31.2 130.2,32.1',
    '129,-3.3 128.4,-3.4 128.2,-2.9 130.4,-3 130.8,-3.8 129,-3.3',
    '127.4,1.2 127.6,1.8 128,1.7 127.7,0.9 128.4,1.5 128.6,0.4 127.6,0.5 127.4,1.2',
    '124.4,-10.1 123.9,-10.3 123.6,-10 125.2,-8.7 126.9,-8.7 124.4,-10.1',
    '119.1,-2.5 120.3,0.9 120.9,1.3 123.8,0.8 125,1.7 125.2,1.5 124.4,0.5 120.4,0.4 120,-0.2 120.7,-1.4 121.5,-0.9 122.8,-0.8 121.7,-1.9 122.4,-3.2 122.3,-3.6 122.9,-4.4 121.9,-4.8 121.5,-4.6 121.6,-4.1 120.9,-3.6 121,-2.8 120.7,-2.7 120.3,-3.1 120.3,-5.5 119.7,-5.7 119.4,-5.4 119.6,-4 118.8,-2.8 119.1,-2.5',
    '121.4,-8.6 122.6,-8.6 121,-8.9 119.8,-8.7 120.6,-8.2 121.4,-8.6',
    '121.9,25 121.3,23 120.6,22.4 120.1,23.1 120.2,23.7 121,25 121.6,25.3 121.9,25',
    '113,22.1 112,21.9 112.6,23.4 117.2,24.1 119.7,26.5 119.9,26.3 118.6,24.6 116.5,22.9 113,22.1',
    '116.9,-8.6 119,-8.3 119,-8.7 117.1,-9.1 116.9,-8.6',
    '109.3,0 108.9,0.8 109.6,2 110.9,1.5 111.3,2.5 113,3.2 114.3,4.6 115.5,5.1 116.5,6.5 116.6,5 118.5,5 118.2,4.8 118.5,4.5 117.2,3.6 118.1,2.3 117.9,2 118.9,1 117.8,0.7 117.6,-0.8 116.6,-1.5 116,-3.6 114.7,-4.2 114.5,-3.5 113.5,-3.2 110.2,-2.9 110,-1.4 109.2,-0.5 109.3,0',
    '106.5,-7.1 105.5,-6.8 106.1,-5.9 108.3,-6.3 108.7,-6.8 110.4,-6.9 110.8,-6.5 112.5,-6.9 113.2,-7.7 114.1,-7.6 114.5,-8.7 107.9,-7.7 106.6,-7.4 106.5,-7.1',
    '108.7,19.3 110.2,20 111,19.7 110.4,18.7 109.5,18.2 108.7,18.5 108.7,19.3',
    '101.2,22 101.2,22.4 105.2,23.3 108.1,21.6 106.7,21 105.6,19 108.8,15.4 109.3,13.9 109.2,11.7 108.3,10.9 106.8,10.4 106.6,9.6 105.3,8.8 104.8,8.8 105,10.1 103.5,10.6 102.8,12 101.2,12.7 101.2,22',
    '105.2,-2.1 105.6,-1.5 106,-1.7 106.6,-3 105.2,-2.1',
    '96.5,5.2 97.6,5.2 100.5,2.3 101,2.3 102.5,0.8 103.5,0.5 103.8,0.1 103.4,-0.2 103.7,-0.9 104.4,-1.1 104.7,-2.4 105.4,-2.4 106,-3.1 105.8,-5.7 104.6,-5.9 101.6,-3.2 100.3,-0.8 99.2,0.4 98.6,1.9 97.7,2.4 95.2,5.3 95.4,5.6 96.5,5.2',
    '98.6,8.3 98.2,8.4 98.5,9.6 99.7,9.3 100.6,7.2 101.5,6.9 103,5.5 103.4,4.8 103.4,2.9 104.3,1.5 102.7,1.9 101.3,2.9 100.1,6.4 98.6,8.3',
  ],
  ussr1922: [
    '24.6,47.9 24.1,48 26.2,48.4 26.3,50.4 27.6,54.6 26.7,55.5 28.3,56.2 27.6,57.6 27.9,57.9 27.6,58.7 28.3,59.3 28,59.7 28.9,59.8 29.1,60.2 28,60.6 31.5,62.9 30.1,63.7 30.5,64 29.6,65 29.7,65.6 30.1,65.7 29.1,67 29.9,67.6 28.5,68.5 29,69 32,69.9 32.9,69.8 32.4,69.5 35.9,69.2 41,67.7 41.2,66.8 39.3,66.1 32.5,66.9 34.8,65.9 34.4,65.4 34.9,64.6 37.4,63.8 38.1,64 36.6,64.8 36.9,65.2 39.8,64.6 40.3,65 39.8,65.6 40.7,66 42.2,66.5 44.1,66.2 44.5,66.7 43.8,67.3 44.2,68 44.1,68.5 45.9,68.5 46.6,67.9 44.9,67.5 46.7,66.8 47.7,67.1 47.9,67.6 53.8,69 54,68.2 58.9,69 59.9,68.4 60.9,69 60.2,69.6 61,69.8 63.4,69.7 68.5,68.4 69.1,68.9 67.1,69.7 67.3,70.7 66.7,70.9 66.9,71.3 68.3,71.7 69.6,72.9 71.5,72.9 72.8,72.7 71.9,71.6 72.7,70.8 72.5,69.1 73.5,68.5 71.5,66.8 69.2,66.6 71.9,66.3 74.8,67.8 74.4,68.4 74.6,68.8 76.5,69 77.2,68.5 77.2,67.8 78,68.3 77.6,68.9 73.8,69.2 73.6,69.7 74.3,70.6 73.1,71.4 73.7,71.9 75.6,72.3 75.3,71.3 77.5,71.3 76.1,71.9 79.4,72.4 81.5,71.8 83,71.7 82.3,71.3 83,70.6 83.7,70.6 83.2,71.1 83.6,71.6 80.8,72.5 80.6,73.6 86.6,73.9 86.7,74.7 87.7,75.1 94.6,76.1 96.9,75.9 100.3,76.5 101.1,76.7 101,77 104,77.7 105.7,77.5 104.9,77.2 105.7,77 111.1,76.7 113.9,75.9 113.6,75.3 106.5,73.1 109.9,73.5 110.3,74 118.4,73.6 118.4,73.3 119.8,73 123.2,73 123.6,73.2 123.4,73.5 124.4,73.7 127.7,73.5 128.9,73.2 129.4,72.4 128.4,72.1 129.8,71.1 131.2,70.7 132.6,71.9 134.1,71.4 135.9,71.6 137.3,71.4 139.7,71.7 139.7,72.5 142.1,72.7 148.4,72.3 152.5,70.8 155.9,71.1 159.3,70.8 160,70.3 159.8,69.8 161.5,69.4 167.6,69.7 169.6,68.8 171,69.1 170.5,70.1 176.1,69.9 184.6,67.7 185.2,66.8 186.3,67.1 188.2,66.9 189.8,66.2 189.3,65.6 187.8,65.4 187,64.3 184.6,64.8 183.9,65.5 181.7,65.5 180.4,66.1 180.6,65.5 180.3,65.2 178.5,64.6 177.5,64.7 177.4,64.4 178.6,64 179.3,63.2 179.6,62.7 179.1,62.3 177.4,62.6 173.6,61.7 170.6,60.4 170.3,60 169.2,60.6 166.2,60 166.3,60.5 163.8,60 162,58.1 163.1,57.7 162.8,56.8 163.3,56.7 163.3,56.2 162.1,56.1 161.7,55.4 162.1,54.7 160.1,54.2 159.9,53.4 158.6,52.9 158.1,51.8 156.8,51 155.6,55.3 156,56.7 156.7,57.2 156.8,57.8 158.2,58 162,60.4 163.7,60.9 164.6,62.5 164.3,62.7 163.3,62.5 163,61.8 160.8,60.8 159.9,61.3 160.3,61.8 157.5,61.8 154.3,59.8 155,59.3 154,59.1 151.3,58.9 151.2,59.1 152,59.2 149.6,59.8 147.5,59.3 143.2,59.4 142,59 135.3,54.9 136.8,54.6 136.7,53.9 137.3,53.5 138.7,53.7 138.7,54.3 139.7,54.3 141.4,53.2 141.2,52.4 141.5,52.2 140.7,51.2 140.2,48.5 135.1,43.5 133.2,42.7 131.7,43.2 131.2,42.6 130.5,42.7 131.1,42.9 131.3,43.4 131.1,44.9 132,45.2 132.9,45 134.7,47.7 134.6,48.3 131,47.7 130.8,48.3 129.5,49.4 127.5,49.9 127.3,50.7 125.6,53 123.6,53.5 120.7,53.2 120.1,52.8 120.7,52.6 120.7,52.1 119.2,50.1 117.9,49.5 114.3,50.3 110.8,49.2 108.6,49.3 106.7,50.3 103.6,50.1 102.3,50.6 102.1,51.3 98.9,52.1 97.9,51.3 98.1,50.1 97.2,49.7 94.6,50 94.2,50.6 91.8,50.7 86.8,49 86.5,48.5 85.8,48.4 85.6,47.2 84.8,46.8 83.2,47.2 82.4,45.1 80.1,45 80.5,44.7 80.8,43.2 80.2,42.7 80.2,42 78.1,41.1 76.8,41 76.5,40.4 75.6,40.6 74,40 73.6,39.4 73.8,38.6 74.7,38.5 75,37.4 73.5,37.5 71.6,36.7 71.5,37.9 70.9,38.5 69.3,37.1 68.1,37 65.8,37.6 62.6,35.2 61.2,35.7 61.1,36.6 60.3,36.6 59.2,37.5 57.2,38.2 55.6,38.1 53.9,37.4 53.9,38.9 53.2,39.4 53.4,40 52.7,40.4 53.2,40.8 54.7,40.9 54.6,41.2 53.8,42.1 53,42 52.8,41.4 52.6,42.8 51.8,42.9 50.3,44.4 51.4,45.4 52.8,45.6 53.1,46.2 52.9,46.9 51.2,47.1 49.4,46.5 47.5,45.6 46.8,44.7 47.5,43 50.2,40.4 49.6,40.2 48.6,38.4 48.1,38.8 48,39.7 46.5,38.9 45.5,39 43.8,40.1 43.7,40.7 42.8,41.6 41.5,41.5 41.5,42.7 37.4,44.7 37,45.3 37.6,45.4 38.2,46.1 38,46.6 39.3,47.1 37.5,47.1 34.9,46.2 35.4,45.4 36.6,45.3 33.9,44.4 33.5,44.6 33.6,45.1 32.6,45.4 33.6,46.1 32.5,46.1 32,46.7 30.8,46.5 29.6,45.7 29.7,45.3 28.5,45.3 29.4,46.3 29.3,47.9 28.8,48.2 27.5,48.6 26.2,48 24.6,47.9',
    '180,71 178.7,71 180.3,71.6 182.4,71.3 180,71',
    '146.3,75.2 150.1,75.2 150.6,75 148.1,74.8 146.3,75.2',
    '140.9,75.7 141.5,76.1 145.2,75.6 144,75 139.1,74.7 137,75.3 137.5,75.9 138.8,76.2 140.9,75.7',
    '141.8,52.6 141.8,53.3 142.5,53.5 142.4,54.3 142.8,54.4 143.9,50 142.1,50 141.8,52.6',
    '142.2,73.9 143.3,73.6 143.2,73.2 140.7,73.5 141.1,73.9 142.2,73.9',
    '100.3,78.6 101.6,79.3 105.1,78.8 105.3,78.5 101.2,78.2 100.3,78.6',
    '93.2,79.5 95,80.1 100,79.8 99.4,78.8 93.2,79.5',
    '93.3,80.8 95.8,81.3 97.8,80.8 97.2,80.2 94.6,80.1 93.9,80 91.7,80.4 93.3,80.8',
    '54.6,74 57.1,75.4 58.9,75.9 67.5,77 68.9,76.6 61.4,75.3 58.5,74.5 57,73.4 54.3,73.4 53.8,73.7 54.6,74',
    '60.3,70 59.6,69.7 58.5,70.3 59,70.5 60.3,70',
    '52.6,72.3 53.8,73.3 56.4,73.2 55.4,72.5 55.3,71.9 57.1,70.6 53.7,70.8 53.4,71.5 51.5,71.8 52.6,72.3',
    '48.6,69.4 49.2,69.5 50.2,69.2 48.7,68.7 48.3,69 48.6,69.4',
  ],
  natoFounders: [
    '5,60.9 7.6,61.2 5.3,61.1 4.9,61.8 5,61.9 6,61.8 6.7,61.9 5.1,62 6.7,62.5 6.2,62.4 6.3,62.6 8.1,62.7 6.8,62.7 7.6,63.1 8.6,62.8 8.2,63.2 8.6,63.6 10,63.4 11.4,63.8 9.6,63.7 11.5,65 12.5,65.1 12.9,65.3 12.1,65.4 12.9,66.1 14,66.3 13.1,66.2 13.2,66.7 15.4,67.2 14.5,67.3 15,67.6 15.6,67.3 15.7,67.5 14.8,67.8 16,68.2 16.3,67.9 16.2,68.3 17.6,68.4 16.5,68.5 18.1,69.2 18.3,69.5 18.9,69.3 18.6,69.5 19.7,69.8 19.6,69.4 20.3,69.9 20.1,69.3 20.7,69.5 20.6,69.9 22,69.8 21.4,70.2 22.7,70.4 23.4,70 24.8,71 25.7,70.8 25,70.1 26.5,70.9 26.6,70.4 27,70.5 27.6,71.1 28.4,71 27.9,70.7 28.2,70.7 28.2,70.2 28.8,70.9 31,70.4 28.8,70.1 29.7,69.7 30.9,69.7 29,69 29.1,69.7 27.7,70.1 26.1,69.7 25.7,69 24.9,68.6 22.4,68.7 21.3,69.3 20.1,69 20.3,68.8 20,68.4 18.3,68.6 17.9,68 16.8,67.9 15.5,66.3 14.5,66.1 14.5,65.3 13.7,64.6 14.1,64.1 12.8,64 12,63.3 12.2,61.7 12.9,61.3 12.3,61 12.5,60.1 11.7,59.6 11.6,58.9 10.8,59.2 10.6,59.8 10.2,59 9.6,59.1 8.2,58.1 6.6,58.1 5.5,58.7 6.4,59 5.9,59.1 6.4,59.6 5.1,59.2 5.3,59.6 6.2,59.8 5.7,59.8 6.1,60.2 7,60.5 6.2,60.3 5.2,59.6 5.2,60.1 5.7,60.1 5.1,60.5 5.6,60.7 5.2,60.6 5,60.9',
    '-4.6,48 -4.2,48.3 -4.7,48.4 -4.5,48.6 -1.4,48.7 -1.8,49.7 0.4,49.4 0.2,49.7 1.4,50.1 1.8,50.9 4.2,51.4 4,51.8 4.8,52.9 6.8,53.4 7.2,53.3 6.7,52.5 7,52.3 5.9,51.8 6.2,51.4 5.9,51 6.4,50.3 6.1,50 6.7,49.2 8.1,48.9 7.6,47.6 6.9,47.4 6,46.2 6.7,46.4 7.1,45.9 7.8,45.9 8.4,46.4 9,45.8 9.3,46.5 10.1,46.2 10.5,46.9 12.1,47.1 12.4,46.7 13.7,46.5 13.6,45.8 12.3,45.4 12.4,44.2 13.6,43.6 14.5,42.2 16.2,41.9 15.9,41.5 18.5,40.1 18.3,39.8 16.9,40.5 16.5,39.7 17.2,39 15.7,37.9 16.2,38.9 15.7,40 13.7,41.2 12.6,41.5 10.5,43 10.2,43.9 8.9,44.4 6.1,43.1 3.9,43.6 3.1,42.9 3.2,42.4 2.6,42.3 -1.4,43 -1.8,43.4 -1.1,44.7 -1.1,45.5 -0.5,45 -1.2,45.7 -1.1,46.3 -2.1,46.8 -2.2,47.2 -1.7,47.2 -4.6,48',
    '12.7,38.1 13.8,38 15.6,38.3 15.1,36.7 12.6,37.6 12.7,38.1',
    '11.1,55.6 11.5,55.9 11.8,55.7 12.6,56 12,54.8 11.1,55.6',
    '8.2,56 8.2,56.6 8.7,56.5 9.3,57 8.5,56.7 8.4,57 10.5,57.7 10.3,56.6 10.9,56.4 9.6,55.5 9.7,54.8 8.7,54.9 8.2,56',
    '8.2,40.9 9.2,41.3 9.6,41 9.6,39.2 8.6,39 8.2,40.9',
    '8.6,42.3 9.5,43 9.2,41.4 8.8,41.6 8.6,42.3',
    '-6,56.7 -5.6,57.1 -5.7,57.8 -5.2,57.9 -5.4,58.1 -5,58.6 -3.1,58.6 -4.1,57.6 -1.8,57.5 -2.6,56.6 -3.3,56.4 -2.7,56.2 -3.8,56.1 -1.7,55.6 -1.2,54.7 -0.1,54.1 0,53.6 -0.3,53.7 -0.7,53.7 0.3,53.3 0,52.9 1.7,52.7 1.6,52.1 0.4,51.5 1.4,51.2 0.2,50.8 -1.4,50.9 -3,50.7 -3.7,50.2 -5.6,50.1 -4.2,51.2 -3.1,51.2 -2.4,51.7 -3.3,51.4 -5.2,51.7 -4,52.5 -4.1,52.9 -4.7,52.8 -4.3,53.1 -2.7,53.3 -3.1,53.5 -2.8,54.1 -3.6,54.5 -3,55 -5,54.8 -4.6,55.9 -5.2,55.9 -5.1,56.2 -5.7,55.3 -5.2,56.8 -6,56.7',
    '-8.1,54.4 -6.5,55.2 -5.5,54.5 -6,54.1 -8.1,54.4',
    '-9.4,39 -8.7,40.8 -8.8,41.9 -6.6,41.9 -6.2,41.6 -6.9,41 -7,39.8 -7.5,39.7 -7,39 -7.4,37.2 -9,37 -8.7,38.4 -9.2,38.6 -8.8,39.1 -9.3,38.7 -9.4,39',
    '-24.4,65.5 -23.3,65.8 -23.8,65.8 -23.5,66.2 -22.4,65.9 -22.9,66.4 -21.5,66 -21.7,65.7 -21.1,65.3 -20.5,65.6 -20.3,66.1 -19.5,65.8 -18.8,66.2 -18.1,65.7 -18.3,66.2 -17.6,66 -16,66.5 -14.9,66.4 -15.1,66.1 -14.7,66 -14.8,65.8 -13.7,65.5 -13.6,65.1 -14.6,64.4 -18.7,63.4 -21.1,63.9 -22.7,63.8 -21.5,64.4 -22,64.4 -21.6,64.6 -24,64.9 -21.9,65 -22.5,65.2 -21.8,65.4 -24.4,65.5',
  ],
  natoSouthEast: [
    '26.2,39.7 26.7,40.4 29,40.4 29.8,40.7 29.1,40.9 29.2,41.2 31.3,41.1 33.4,42 35,42.1 36.4,41.3 38.4,40.9 42.7,41.6 43.6,40.9 43.7,40.1 44.6,39.8 44,39.4 44.4,38.3 44.2,37.9 44.8,37.3 44.3,37 44.1,37.3 42.8,37.4 39.4,36.7 36.7,36.8 36.1,35.8 35.8,36.3 36,36.9 35.4,36.6 34.7,36.8 32.8,36 30.6,36.9 30.4,36.3 29.7,36.2 29,36.7 28.1,36.6 28.2,37 27.3,37 27.5,37.2 27.2,38 26.3,38.3 26.4,38.6 26.7,38.3 27.1,38.5 26.8,38.7 26.9,39.5 26.2,39.7',
    '20.2,39.6 21,40.8 22.8,41.3 25.9,41.3 26.1,41.7 27.2,42.1 29,41.2 27.5,41 26.3,40.1 26.8,40.6 25.1,41 23.8,40.7 24,40 22.6,40.5 23.3,39.2 22.9,39.3 22.6,38.9 24,38.3 24.1,37.8 23.5,38 23,37.9 23.5,37.4 22.7,37.5 23.1,36.5 22.7,36.8 22.4,36.5 22.1,37 21.9,36.8 21.1,37.9 21.8,38.3 23.1,38.2 22.4,38.4 21.2,38.4 20.8,38.9 21.1,39 20.2,39.6',
    '23.6,35.5 25.8,35.1 26.3,35.2 26.2,35 24.8,34.9 23.6,35.5',
  ],
  natoWestGermany: [
    '6,50.9 6.2,51.5 6,51.8 6.7,51.9 7,52.3 7.1,53.6 8,53.7 8.5,53.4 8.7,53.9 9.8,53.6 8.9,54 9,54.5 8.7,54.8 9.9,54.8 9.9,54.5 11,54.3 10.8,54.1 11.1,53.9 10.9,53.4 11.4,52.9 11,52.7 11.2,52.2 10.8,51.9 10.7,51.5 10.3,51.3 10.1,50.7 10.6,50.5 12.1,50.5 12.6,49.5 13.8,48.6 12.8,48.1 13,47.9 12.8,47.6 12.2,47.7 11,47.4 10.4,47.6 10.3,47.3 8.6,47.8 7.6,47.6 7.6,48.1 8.1,49 6.7,49.2 6.4,49.5 6.5,49.8 6.1,50.1 6.3,50.5 6,50.9',
  ],
  natoSpain: [
    '2.5,39.5 3.1,40 3.5,39.7 3.1,39.3 2.5,39.5',
    '-8.9,42.8 -9.2,43.2 -7.7,43.8 -7.1,43.6 -1.8,43.4 -0.6,42.8 0.8,42.8 1.3,42.7 1.4,42.4 3.3,42.3 3,41.8 0.7,40.8 0.9,40.7 -0.3,39.5 0.2,38.8 -0.5,38.3 -0.8,37.6 -1.6,37.4 -2.2,36.8 -4.4,36.7 -5.6,36 -6.4,36.6 -6.2,36.9 -6.9,37.3 -7.4,37.2 -7.5,37.6 -7,38.2 -7.3,38.5 -7,39.1 -7.5,39.7 -7,39.8 -6.9,41 -6.2,41.6 -6.6,41.9 -8.2,41.8 -8.3,42.1 -8.9,41.9 -8.7,42.3 -8.9,42.8',
  ],
  natoEastGermany: [
    '10.4,51.3 11.2,52.1 11.1,52.6 11.5,52.8 11.1,53.4 11.1,54 12.6,54.5 13.4,54.1 13.7,54.1 13.9,53.9 14.3,53.7 14.4,53.2 14.1,52.9 14.6,52.5 14.6,51.8 15,51.2 14.8,50.8 14.3,51 12.3,50.2 12,50.6 10.6,50.5 10.2,50.7 10.4,51.3',
    '13.2,54.5 13.4,54.7 13.7,54.3 13.4,54.2 13.2,54.5',
  ],
  nato1999: [
    '12.1,50.2 14.3,51 14.8,50.8 15,51.3 14.6,52.5 14.1,52.9 14.3,53.7 14.6,53.6 14.4,53.9 17.3,54.7 18.3,54.8 19,54.3 22.9,54.4 23.5,54.1 23.9,53 23.2,52.3 23.6,52 24.1,50.5 22.7,49.5 22.8,49 21.4,49.4 19.8,49.2 19.4,49.6 17,48.6 15,49 14.2,48.6 12.7,49.4 12.1,50.2',
    '16.3,46.9 16.5,47.7 17.2,48 18.7,47.8 21.4,48.6 22.9,48 20.6,46.1 17.8,45.8 16.3,46.9',
  ],
  nato2004: [
    '20.3,46.1 21.1,46.3 22,47.5 23.1,48.1 24.9,47.7 26.7,48.3 28.1,47 28.2,45.4 29.7,45.2 29.5,44.8 28.9,44.9 28.6,43.5 27.5,42.5 28,42 26.6,42 25.9,41.3 23,41.3 22.4,42.3 23,43.2 22.4,43.8 22.7,44.6 21.5,44.8 20.3,46.1',
    '21.2,55.5 21.1,56.8 21.7,57.6 22.6,57.7 23.6,57 24.4,57.3 24.5,58.4 23.8,58.4 23.5,59.2 25.5,59.6 28.1,59.4 27.4,58.8 27.7,57.9 27.4,57.5 27.8,57.3 27.6,56.8 28.2,56.2 26.6,55.7 26.7,55.2 25.8,54.8 25.7,54.2 23.5,53.9 22.7,54.4 22.6,55.1 21.2,55.5',
    '16.9,48.6 19.4,49.6 19.8,49.2 21.4,49.4 22.5,49 22.1,48.4 20.5,48.5 18.7,47.8 17.1,48 16.9,48.6',
    '13.4,46.2 13.7,46.5 16.1,46.9 16.4,46.6 15.6,46.2 15.2,45.4 13.7,45.5 13.9,45.6 13.4,46.2',
  ],
  nato2009: [
    '19.3,42.1 19.7,42.6 20.5,42.2 20.5,41.3 21,40.6 20.2,39.7 19.4,40.3 19.6,41.8 19.3,42.1',
    '13.6,45.5 14.6,45.7 15.3,45.5 15.6,46.2 16.3,46.5 17.8,45.8 18.8,45.9 19,45.4 19.4,45.2 18.9,44.9 16.9,45.3 16.3,45 15.8,45.2 15.7,44.8 17.6,42.9 16.9,43.4 16,43.5 15.2,44.2 15.5,44.3 14.6,45.3 14.3,45.3 13.9,44.8 13.6,45.5',
  ],
  natoBalkans: [
    '20.5,41.4 20.8,42.1 21.9,42.3 22.3,42.3 23,41.7 22.7,41.2 21.6,40.9 20.7,40.9 20.5,41.4',
    '18.5,42.5 18.4,43 19,43.3 19,43.5 20.3,42.9 19.9,42.5 19.7,42.6 19.3,41.9 18.5,42.5',
  ],
  natoNordic: [
    '11.2,58.9 11.6,58.9 11.7,59.6 12.5,60.1 12.3,61 12.9,61.4 12.2,61.7 12.2,63.6 14.1,64.1 13.7,64.6 14.5,65.3 14.6,66.1 15.5,66.3 16.8,67.9 17.9,68 18.3,68.6 20,68.4 20.2,69 21.3,69.3 22.4,68.7 24.9,68.6 26.5,69.9 27.9,70.1 29.3,69.5 28.4,68.9 28.8,68.8 28.5,68.5 28.7,68.2 30,67.7 29.1,66.9 30.1,65.8 29.6,65 30.5,64.1 30,63.7 31.5,62.9 29.3,61.3 27.7,60.5 26.6,60.6 23.1,59.8 22.9,60.2 22.5,60 22.6,60.4 21.4,60.6 21.6,61.6 21.1,62.7 25.4,65 25.3,65.5 24.6,65.9 22.4,65.9 21.4,65.3 21.1,64.8 21.5,64.4 20.8,63.9 17.4,62.5 17.3,60.7 19,59.8 18,59.4 18.6,59.4 18.3,59.1 16.2,58.6 16.9,58.5 15.9,56.2 14.7,56.1 14.2,55.4 12.9,55.4 12.5,56.2 12.9,56.6 11.7,57.7 11.2,58.9',
  ],
  postSoviet: [
    '27.4,57.5 27.8,57.9 27.4,58.8 28.1,59.8 30.2,60 27.9,60.6 31.5,62.9 30,63.7 30.5,64.2 29.6,65 30.1,65.8 29.1,66.9 30,67.7 28.5,68.5 30.2,69.6 32,69.9 33,69.7 32.1,69.6 32.4,69.5 33.4,69.4 33.1,69.1 35.9,69.2 41,67.7 41.2,66.8 38.7,66.1 34.5,66.6 32.9,67.1 31.9,67.2 34.7,65.9 34.4,65.4 35,64.4 37.4,63.8 38.1,64.1 36.6,64.8 36.9,65.2 39.8,64.6 40.4,64.8 39.8,65.6 42.2,66.5 44.1,66 44.4,66.9 43.8,67.3 44.2,68.3 43.4,68.7 45.9,68.5 46.7,67.9 44.9,67.4 46.5,66.8 47.7,67 47.9,67.6 48.8,67.9 52.4,68.4 53.8,69 53.9,68.4 53.3,68.3 59,69 59.1,68.4 59.7,68.4 60.9,69 60.2,69.6 60.9,69.8 64.2,69.5 68.5,68.3 69.1,69 68,69.5 67.1,69.7 66.9,69.6 67.3,70.7 66.7,71.1 68.3,71.7 69.4,73 71.5,72.9 72.8,72.7 71.9,71.5 72.7,71 72.6,69 73.6,68.5 73.1,67.8 71.4,67 71.5,66.7 69,66.8 70,66.4 72.1,66.3 74.8,67.8 74.4,68.4 75.1,68.9 76.5,69 77.2,68.5 77.2,67.8 78.9,67.6 77.6,67.8 78,68.3 77.7,68.9 73.8,69.2 73.6,69.8 74.3,70.6 73.1,71.5 75,72.1 74.9,72.8 75.6,72.6 75.3,71.4 75.7,71.3 78.3,70.9 79,71 76.1,71.9 78.2,71.9 77.4,72.1 78.5,72.4 83.1,71.7 82.3,71.3 82.2,70.6 83,70.9 82.7,70.2 83.1,70.1 83.7,70.5 83.2,71.1 83.5,71.7 80.8,72.5 80.6,73.6 86.9,73.9 85.8,73.4 85.8,73.3 86.7,73.1 85.9,73.4 87.6,73.8 86.1,74.3 87.2,74.4 85.8,74.7 86.9,74.7 87.5,75 87,75.2 94.2,76 92.9,76 93.3,76.1 96.5,75.9 98.7,76.2 99.7,76.1 99.5,75.8 99.8,76.1 99,76.5 101.6,76.4 100.9,76.9 104,77.7 106,77.4 104.2,77.1 107.4,76.9 106.4,76.5 111.1,76.7 113.9,75.9 113.6,75.6 112.5,75.8 113.7,75.4 112.9,75 105.1,72.8 110.9,73.7 109.7,73.8 110.3,74 113,73.9 113.5,73.3 113.1,72.8 113.3,72.7 113.7,72.6 113.2,72.8 114.1,73.6 118.5,73.6 118.8,73.5 118.4,73.2 119.8,73 122.5,72.9 123.6,73.2 123.4,73.6 124.5,73.8 128.9,73.2 128.6,72.9 129.2,72.7 128.4,72.5 129.4,72.2 127.7,72.4 131,70.7 132.6,71.9 133.7,71.4 136.1,71.6 137.9,71.1 138.2,71.6 140,71.5 139.6,72 140.2,72.2 139.1,72.3 141.1,72.6 140.8,72.9 146.2,72.4 144.2,72.3 145.7,72.3 145.2,71.7 146.1,71.8 147.3,72.3 149.5,72.2 150,71.9 148.9,71.7 152.5,70.8 158.7,70.9 159.9,70.5 159.8,69.8 160.9,69.6 161,69.1 161.3,68.9 160.9,68.5 161.6,68.9 161.5,69.4 163.2,69.7 167.9,69.7 169.6,68.8 170.5,68.8 171,69.1 170.2,69.6 170.5,70.1 175.9,69.9 180,69 180,65.1 178.5,64.6 176.9,65.1 176.3,65 177.2,64.8 176.1,65 174.5,64.7 177.4,64.8 178.4,64.3 178.4,63.6 179.4,63.2 179.5,62.6 179.1,62.3 177,62.8 172.9,61.5 170.3,60 169.2,60.6 167.2,60.4 166.3,59.9 166.4,60.5 165,59.8 163.7,60 162,58.1 163.2,57.8 162.8,57.2 163.3,56.2 162.8,56.1 163,56.5 162.7,56.5 162.1,56.1 161.7,55.5 162.1,54.7 160.1,54.2 160,53.1 158.5,53 158.1,51.8 156.8,51 155.6,55.2 156,56.7 156.8,57.3 156.8,57.8 158.3,58 162.1,60.5 163.7,60.9 164.2,62.3 165.4,62.5 163.3,62.6 163.1,61.6 160.2,60.7 160.4,61 159.8,61 160.3,61.9 157.1,61.7 154.3,59.8 154.2,59.5 155.1,59.2 151.3,58.9 152.3,59.2 149.6,59.8 148.7,59.3 143.9,59.4 142,59 135.2,54.8 136.8,54.6 136.8,53.8 137.6,54.3 137.3,53.5 138.5,54 138.5,53.5 138.7,54.3 139.7,54.3 141.4,53.3 140.8,53.1 141.5,52.2 140.5,50.8 140.1,48.4 135.1,43.5 133.2,42.7 131.9,43.3 130.7,42.3 130.4,42.7 131.3,43.4 131,44.8 131.8,45.3 133.1,45.1 134.8,47.7 134.7,48.3 131,47.7 130.6,48.9 127.6,49.8 126,52.7 123.6,53.5 120.1,52.8 120.7,52.6 120.7,52 119.3,50.1 117.9,49.5 114.3,50.3 110.7,49.1 108.6,49.3 106.7,50.3 103.3,50.2 102.3,50.6 102.1,51.4 98.9,52.1 97.8,51.1 98.2,50.3 97.4,49.7 94.6,50 94.3,50.6 92.4,50.9 87.4,49.1 86.7,49.8 85.2,49.6 83.4,51 81.5,50.7 80.7,51.3 80,50.8 77.9,53.3 76.5,54 76.8,54.4 73.4,53.4 73.7,54 71.1,54.2 70.7,55.3 69,55.4 65.1,54.3 61.2,54 61,53.6 61.5,53.5 61.2,53.3 62.1,53 61,53 61,52.3 60,51.9 61.6,51.3 60.9,50.7 59.5,50.5 57.8,51.1 55.7,50.6 54.6,51 54.5,50.5 53.3,51.5 50.8,51.7 48.6,50.6 48.8,49.9 47.4,50.4 46.7,48.4 47.3,47.7 48.2,47.7 49,46.8 48.5,46.6 49.2,46.3 47.5,45.7 46.7,44.6 48.6,41.8 47.6,41.2 45.7,42.5 40,43.4 36.7,45.1 38.5,46.1 37.8,46.6 39.3,47 38.2,47.3 39.8,47.9 40.1,49.6 37.4,50.4 35.6,50.4 35.3,51 34.3,51.3 34.4,51.8 33.7,52.3 31.8,52.1 31.3,53 32.7,53.4 30.8,54.8 30.9,55.6 28.2,56.1 27.4,57.5',
    '137.3,75.3 137.6,76 138.8,76.2 140.7,75.6 141.5,76.1 145.3,75.6 144,75 142.8,75.3 142.9,75.7 142.1,75.7 143,75 139.1,74.7 137,75.3 137.3,75.3',
    '141.8,51.7 141.8,53.3 142.5,53.4 142.4,54.2 142.8,54.4 143.3,53 143.2,51.9 144.4,49.1 143.1,49.2 142.6,48.1 143.5,46.7 143.5,46.2 142.6,46.7 141.9,46.1 142.2,51.2 141.8,51.7',
    '99.4,78 102.3,79.4 103,79.3 102.4,78.8 103.8,79.1 105.3,78.6 99.4,78',
    '94.2,79.4 93.2,79.5 95,80.1 100,79.8 99,79.3 99.9,79 99.4,78.8 94.2,79.4',
    '92.1,80.2 91.6,80.4 95.2,81.3 97.9,80.8 97.1,80.6 97.2,80.2 92.1,80.2',
    '54.2,73.5 53.8,73.8 56.5,75 55.9,75.1 58.9,75.9 67.5,77 68.9,76.7 61.4,75.3 58.5,74.5 57,73.4 54.2,73.5',
    '52.3,72.1 53.4,73.2 56.4,73.2 55.4,72.5 55.3,71.9 57.6,70.7 53.6,70.8 54.2,71.1 51.4,71.8 52.3,72.1',
    '22.2,48.4 22.5,49.1 22.9,49.1 22.7,49.6 24.1,50.5 23.6,51.6 25.1,51.9 30.5,51.3 31,52 33.7,52.3 34.4,51.8 34.1,51.7 34.2,51.3 35.1,51.2 35.6,50.4 37.4,50.4 38,49.9 39.2,49.9 40.1,49.4 39.7,49 39.9,48.2 39.7,47.8 38.8,47.8 38.3,47.6 38.2,47.1 34.8,46.2 35.4,45.4 36.6,45.4 36.4,45.1 35.5,45.1 33.9,44.4 33.4,44.5 33.5,45.1 32.5,45.4 33.6,46.1 31.9,46.3 32.6,46.6 32,46.6 31.9,47 31.8,47.2 31.9,46.7 30.8,46.6 30.2,45.9 29.6,45.7 29.7,45.3 28.7,45.2 28.2,45.5 28.9,46 29,46.5 30.1,46.4 29.1,47.5 29.1,48 27.5,48.5 24.9,47.7 22.9,48 22.2,48.4',
    '23.2,52.3 23.9,52.8 23.5,53.9 25.7,54.2 25.6,54.4 25.9,54.9 26.8,55.3 26.5,55.3 26.6,55.7 28.1,56.1 30.9,55.6 30.8,54.8 31.8,54 31.8,53.8 32.7,53.4 32.1,53.1 31.4,53.2 31.7,52.1 30.8,51.9 30.5,51.3 25.8,51.9 23.6,51.6 23.7,52 23.2,52.3',
    '26.7,48.3 27.6,48.5 29.1,48 29.1,47.5 30.1,46.4 29,46.5 28.9,46 28.2,45.5 28.1,47 26.7,48.3',
    '40.5,43.5 42.8,43.2 43.8,42.6 44.9,42.8 45.7,42.5 45.6,42.2 46.4,41.9 46.2,41.6 46.7,41.2 46.5,41.1 45.3,41.4 43.5,41.1 42.8,41.6 41.6,41.5 41.8,42 41.5,42.7 40,43.4 40.5,43.5',
    '43.5,41 45,41.3 45,41 45.4,41 45.4,40.6 46,40.2 45.6,40 46.5,39.6 46.5,38.9 46.1,38.9 45.8,39.6 43.7,40.1 43.5,41',
    '45.2,41.2 45.3,41.4 46.5,41.1 46.7,41.3 46.2,41.7 46.4,41.9 47.8,41.2 48.6,41.8 49.5,40.8 50.3,40.3 49.6,40.2 49.4,39.4 48.6,38.4 48,38.9 48.3,39.4 48,39.7 46.5,38.9 46.5,39.6 45.7,39.9 46,40.2 45.2,41.2',
    '44.8,39.6 45.8,39.6 46.1,38.9 45.5,39 44.8,39.6',
    '47,49 46.9,49.7 47.4,50.4 48.8,49.9 48.7,50.6 50.8,51.7 53.3,51.5 54.6,50.5 54.6,51 55.7,50.6 57,51.1 58.4,51.1 59.5,50.5 60,50.8 61.2,50.8 61.6,51.3 60,51.9 61,52.3 60.8,52.7 61,53 62.1,53 61.2,53.3 61.5,53.5 61,53.6 61.2,54 65.1,54.3 69,55.4 70.7,55.3 71.2,54.6 71.1,54.2 73.7,54.1 73.4,53.4 74.4,53.5 76.8,54.4 76.5,54 77.9,53.3 80,50.8 80.7,51.3 81.5,50.7 83.4,51 85,50.1 85.2,49.6 86.2,49.5 86.7,49.8 87.3,49.1 86.8,49 86.5,48.5 85.7,48.4 85.5,47.1 84.8,46.8 83,47.2 82.3,45.6 82.5,45.1 81.7,45.3 79.9,44.9 80.4,44.7 80.4,44.1 80.8,43.2 80.2,42.7 80.2,42.2 79.1,42.8 75.4,42.8 74.2,43.2 73.6,43 73.4,42.4 71.3,42.7 70.9,42.2 69.1,41.4 68.5,40.6 67.9,41.2 66.7,41.2 66.5,42 66,42 66.1,43 65.8,42.9 64.9,43.7 62,43.5 61,44.4 58.6,45.6 56,45 56,41.3 55.4,41.3 54.1,42.3 52.5,41.8 52.6,42.8 51.3,43.2 50.8,44.2 50.3,44.5 51.5,44.5 51,44.9 51.4,45.4 53.2,45.3 52.8,45.6 53.1,46.2 53.1,46.9 51.2,47.1 49.2,46.4 48.5,46.6 49,46.8 48.2,47.7 47.3,47.7 46.7,48.4 47,49',
    '57,41.9 57,41.3 56,41.3 56,45 58.6,45.6 61,44.4 62,43.5 64.9,43.7 65.8,42.9 66.1,43 66,42 66.5,42 66.7,41.2 67.9,41.2 68,40.8 68.6,40.6 69.1,41.4 71,42.3 71.2,42.2 70.2,41.5 71.4,41.1 71.7,41.5 72.2,41 73.1,40.8 71.7,40.2 70.4,40.4 70.8,40.7 70.6,41 69.4,40.8 69.2,40.2 68.6,40.2 68.8,39.9 68.5,39.6 67.4,39.5 67.4,39.2 68.1,38.9 68.4,38.2 67.8,37.2 67.3,37.2 66.5,37.4 66.6,38 65.6,38.2 62.5,39.9 61.8,41.2 60.1,41.4 60.2,41.8 59.9,42.3 58.6,42.8 57,41.9',
    '52.8,41.7 52.8,41.3 52.5,41.8 52.7,41.9 53.2,42.2 54.1,42.3 55.5,41.3 57,41.3 57,41.9 58,42.5 58.5,42.3 58.2,42.6 58.6,42.8 60,42.2 60.1,41.4 61.9,41.1 62.5,40 63.8,39.2 66.6,38 66.5,37.4 65.8,37.6 64.8,37.1 64.5,36.3 63.1,35.8 63,35.4 62.3,35.2 61.3,35.6 61.1,36.6 60.3,36.6 59.3,37.5 57.2,38.2 55.4,38.1 54.7,37.5 53.9,37.3 53.9,38.9 53.1,39.3 53.2,39.6 53.6,39.5 53.5,39.9 52.9,39.9 52.7,40.4 52.9,41 53.9,40.6 54.7,41.1 53.8,42.1 53.2,42.1 52.8,41.7',
    '69.3,39.7 69.5,40.1 70.5,39.9 71,40.3 71.7,40.2 73.1,40.8 72.2,41 71.7,41.5 71.4,41.1 70.2,41.5 71.2,42.2 70.9,42.3 71.4,42.8 73.5,42.4 73.6,43 74.2,43.2 75.4,42.8 79.1,42.8 80.2,42.1 78.1,41.1 76.9,41 76.3,40.4 74.8,40.5 74,40 73.7,39.5 72.2,39.2 71.5,39.6 70.8,39.4 69.3,39.7',
    '67.4,39.2 67.7,39.6 68.5,39.6 68.9,40.2 69.3,40.2 69.4,40.8 70.4,41 70.7,40.7 70.4,40.4 70.8,40.1 69.5,40.1 69.3,39.5 71.5,39.6 72.2,39.2 73.6,39.5 73.8,38.6 74.8,38.5 75.1,37.4 73.7,37.2 73.4,37.5 71.7,36.7 71.4,37.1 71.6,37.9 70.9,38.5 70.2,37.6 69.5,37.6 69.3,37.1 68.9,37.3 68,37 67.8,37.5 68.4,38.2 68.1,39 67.4,39.2',
  ],
} satisfies Record<string, string[]>;

/* ============================================================================
 * 6. ENCODED SEA LANES
 *    "lng,lat lng,lat …". Lanes end offshore, next to their ports. If you move a
 *    point, retest both adjoining chords against the coastline.
 * ========================================================================== */

const SEA_LANES = {
  'alphabet-tyre-crete':
    '35,33.3 34.3,34.4 33.7,34.75 33,34.4 32.2,34.5 30,35.2 28,35.45 27.4,35.3 26.7,35.6 25.2,35.5',
  'alphabet-crete-athens':
    '25.2,35.5 24.6,36 24.1,36.9 23.75,37.4 23.55,37.75',
  'alphabet-athens-rome':
    '23.55,37.75 23.65,37.2 23.5,36.6 23.4,36 22.6,35.95 21.4,36.5 19,37.4 16.2,37.4 15.55,37.95 15.65,38.2 15.7,38.32 15.6,38.5 14.6,39.6 13.8,40.6 13,41.1 12.15,41.65',
  'alphabet-crete-carthage':
    '25.2,35.5 23.9,35.8 22.9,35.7 20,35.6 16,35.5 14.4,35.6 12.4,36.4 11.4,37.2 10.5,37',
  'alphabet-carthage-gades':
    '10.5,37 10.3,37.45 8,37.6 4,37.4 0,36.5 -2.4,36.3 -4.4,36.1 -5.6,35.95 -6.2,36.15 -6.5,36.5',
  'carreira-outbound':
    '-9.6,38.5 -13.6,35 -16.4,31.54 -19,29.6 -20.6,26 -21.42,18.98 -20.84,10.01 -21.77,7.01 -27.01,-0.64 -31,-6 -33.03,-10.98 -33.5,-15.33 -32.6,-20 -30.03,-24.63 -26.2,-28.68 -20.42,-32.19 -12.78,-34.97 -1.08,-36.9 9.83,-37.11 24.9,-35.72 28.73,-34.01 32.73,-30.65 39.34,-20.52 41.3,-15.6 42.31,-10.44 46.31,-2.93 51.36,2.54 60.11,9.43 68,13.6 73.4,15.4',
  'carreira-return':
    '73.3,15 68.5,1.72 63.32,-9.12 53.74,-25.13 49.68,-28.97 42.09,-33.52 34.89,-36.07 21.54,-37.43 18.5,-37 15.64,-35.31 0.09,-20.92 -5.81,-16.06 -14.79,-5.21 -25,4 -31.24,12.17 -35.4,20.44 -36.97,26.01 -36.82,29.06 -34.98,33.05 -32.17,36.1 -28.25,37.94 -23.23,38.86 -9.9,38.8',
  'lane-hormuz-goa':
    '56.55,26.7 56.9,25.6 65.34,21.41 73.2,15.7',
  'lane-mombasa-goa':
    '39.95,-4.2 43.36,-2.48 54.64,7.91 60.98,11.88 70.12,14.8 73.2,15.5',
  'lane-goa-malacca':
    '73.5,15.2 74.26,12.22 77,7.3 79.6,5.5 89.08,5.89 95.54,6.27 97.5,5.9 102.1,1.98',
  'lane-malacca-nagasaki':
    '102.1,1.98 103.7,1.1 104.07,1.23 104.3,1.25 106.8,5.95 111.21,12.46 113.01,17.65 113.36,21.16 113.7,21.8 116.54,22.12 119.05,23.86 123.72,29.33 127.43,31.7 129.5,32.5',
  'lane-malacca-timor':
    '104.3,1.25 104.63,1.27 108.6,-2.6 110,-4.6 114.68,-6.88 117.47,-7.6 125.26,-8.16 125.55,-8.42',
  'lane-lisbon-bahia':
    '-9.7,38.3 -17.67,28.54 -26.03,18.96 -27.92,14.73 -34,-8.24 -35.4,-11.4 -38.3,-13.2',
  'lane-bahia-lisbon':
    '-38,-13.5 -35.58,-12.99 -34.12,-11.68 -33.29,-8.44 -33.45,-3.94 -36.84,6.13 -40.69,14.91 -42.26,22.8 -42,27 -40.02,31.22 -37,34.6 -33.23,36.61 -24.56,38.84 -16.67,39.45 -10,39.1',
  'gyre-rio-luanda':
    '-43.1,-23.2 -39,-27.4 -32.35,-30.92 -25.75,-32.66 -17.44,-33.23 -9.41,-32.23 -2.89,-30.04 0.92,-27.58 5.72,-22.21 8.77,-17.11 11.77,-11.01 12.9,-9.2',
  'gyre-luanda-bahia':
    '12.95,-8.75 -1.88,-8.49 -17.49,-9.8 -38.2,-13.15',
  'lane-mina-bahia':
    '-1.35,4.85 -0.84,2.65 -1,1.6 -3.23,-0.31 -13.27,-4.69 -35.1,-12.13 -38.1,-13',
  'spice-quanzhou-calicut':
    '118.9,24.6 117.4,22.6 113.76,20.11 111.16,15.6 108.72,9.89 105.42,4.5 104.25,1.25 104.09,1.24 103.6,1.1 100.56,3.38 98,5.7 94,6.19 81.11,5.37 79.6,5.5 77.2,7.4 75.4,11.1',
  'spice-calicut-basra':
    '75.4,11.1 68,19.6 56.9,26 56.4,26.5 55.4,26 52.3,27.22 48.9,29.85',
  'spice-calicut-red-sea':
    '75.4,11.1 64.74,13.29 56.79,13.76 43.6,12.4 42.99,13.65 42.74,14.32 34.2,27.4 33.12,28.69 32.65,29.6',
  'spice-swahili':
    '45.1,12.4 50.89,12.66 51.6,12.4 52.24,11.55 52.26,9.53 50.2,5.4 44.97,-0.1 40.4,-4.6 39.9,-8.9',
  'spice-venice':
    '29.8,31.5 26.15,33.96 22.4,35.2 19.6,37.8 18.9,40.2 15.72,43.12 12.75,45.2',
  'varangian-baltic':
    '19.2,59.3 22.32,59.33 29.28,60.08',
  'varangian-black-sea':
    '31.4,46.4 29.15,41.35',
  'lane-gulf-east-asia':
    '49.6,29 54,25.9 56.5,26.5 57.54,24.95 60.67,22.8 73,9.3 79.8,5.6 95.65,6.21 98.62,5.21 102.8,1.5 103.75,1.08 103.99,1.25 104.25,1.25 105.76,4.14 110.13,9.43 115.6,18.83 121,25.81 125,29.2 134,32 139.6,34.7',
  'lane-gulf-suez':
    '57,25.4 59.71,23.55 60.2,22.8 59.95,20.74 58.2,17.87 54,14.8 49,12.9 44.19,12.26 43.55,12.4 42.4,13.81 39.83,18.45 33.77,27.99 33.4,28.3 33.12,28.69 32.65,29.6',
  'lane-suez-rotterdam':
    '32.4,31.6 25.08,34.26 9.44,37.78 4.7,37.63 -5.6,35.95 -8.8,36.3 -9.89,37.81 -10.41,41.63 -9.58,44.51 -6.76,47.99 -4.23,49.41 1.3,50.85 3.7,52.05',
  'lane-turkish-straits-north':
    '37.4,44.4 31.05,42.67 29.35,41.6 29.18,41.3',
  'lane-turkish-straits-south':
    '28.9,40.9 27,40.45',
  'lane-turkish-straits-aegean':
    '26.1,39.95 24.65,37.98 24.6,37.41 22,35',
  'lane-danish-straits':
    '28,59.95 23.9,59.53 22.05,58.97 17.4,55.7 14.71,54.86 13.32,54.79 11.36,54.51 11,54.6 10.95,55.79 11.21,57.2 11.19,57.34 10.9,57.7 10.13,57.97 8,57.9 5.87,56.81 4.39,55.03 3.7,52.05',
  'lane-panama-atlantic':
    '-73.4,40.1 -72.6,34 -73.8,26 -74.8,22.2 -74.01,20.23 -79.9,9.6',
  'lane-panama-pacific':
    '-79.5,8.6 -80,6.9 -82.79,7.04 -87.61,9.11 -99.36,15.55 -106.6,19.4 -112.29,24.2 -115.39,28.08 -118.3,33.3',
} satisfies Record<string, string>;
