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
}

const LABEL_SIZE: Record<LabelKind, number> = { region: 13, line: 11, place: 10.5 };

/** Collects one overlay's features. */
class OverlayBuilder {
  private readonly polygons: Feature<Polygon>[] = [];
  private readonly lines: Feature<LineString>[] = [];
  private readonly labels: Feature<Point>[] = [];

  constructor(private readonly overlayId: HistoricalOverlayId) {}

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
      properties: { overlayId: this.overlayId, id, name, color, opacity },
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
  site({ name, at, note }: OverlaySite, color: string, radiusKm: number, kind: LabelKind = 'place') {
    return this.polygon(`site-${slugify(name)}`, name, color, 0.5, [
      buildSiteCircle(at, radiusKm),
    ]).label(kind, at, note ? `${name}\n${note}` : name, color);
  }

  label(kind: LabelKind, at: LngLat, label: string, color: string) {
    this.labels.push({
      type: 'Feature',
      properties: { overlayId: this.overlayId, label, color, kind, size: LABEL_SIZE[kind] },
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
    .territory('neanderthal', 'Neanderthal range', neanderthal, 0.26)
    .territory('denisovan', 'Denisovan range (fossil and sediment DNA evidence)', denisovan, 0.28)
    .territory('denisovanIsles', 'Denisovan range (inferred from living people’s DNA)', denisovan, 0.15)
    .territory('sapiens', 'Early Homo sapiens range in Africa', sapiens, 0.24)
    .polygon('beringia', 'Beringia land bridge at the glacial maximum', beringia, 0.3, [
      densify([
        [172, 69.9], [176, 71.6], [182, 72.8], [190, 72.9], [197, 72.2], [202, 71.4],
        [202, 66], [202, 58.6], [199.4, 56.2], [196, 54.8], [192, 55.4], [187, 57.4],
        [183, 59.6], [179.4, 61.4], [177, 62.6], [172, 64.4], [172, 69.9],
      ]),
    ])
    .line('gateway-sinai', 'Northern gateway: Nile, Sinai & Levant', gateway, [
      [31.6, 24.4], [32.4, 27.4], [32.7, 29.9], [34.4, 30.8], [35.5, 32.4], [36.8, 34.8], [39.4, 36.9],
    ], { width: 3, glow: true })
    .line('gateway-bab-el-mandeb', 'Southern gateway: Bab-el-Mandeb & Arabian coast', gateway, [
      [40.4, 9.4], [42.4, 11.7], [43.4, 12.6], [45, 13.4], [49, 14.6], [53, 16.8], [57.4, 19.6], [58.8, 22.6], [56.4, 25.2], [57.6, 26.8], [62, 26], [67, 25.4],
    ], { width: 3, glow: true })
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
    .line('ice-free-corridor', 'Ice-free corridor (open by c. 13,800 years ago)', corridor, [
      [-161, 65.8], [-150, 65], [-139, 64.4], [-128.5, 61], [-120.4, 57], [-114.6, 52.4], [-111.4, 48], [-106.4, 42.4], [-103.6, 36.4],
    ], { width: 2.6, dashed: true })
    .line('pacific-kelp-highway', 'Pacific Kelp Highway', kelp, [
      [156.2, 49.6], [160.4, 52], [165.4, 53.4], [169.4, 55], [173, 59], [179, 60.6], [184, 60.2],
      [188, 57.6], [192, 55.4], [196.4, 53.8], [202, 54.6], [206, 56], [209, 58], [213, 59.2],
      [219, 58.9], [223, 57], [226, 54.4], [228, 51.6], [231.5, 49.4], [234, 47], [235.2, 43.6],
      [234.8, 40], [237, 36.6], [239, 33.8], [242, 31.6], [244, 28.6], [247.4, 24], [252, 20],
      [256, 17.6], [263, 14.6], [270, 12.2], [276, 7.2], [278.4, 3], [278.3, -2.6], [278, -6],
      [281.4, -11.4], [284.6, -16.4], [288.4, -20.4], [288.6, -28], [286, -35], [285.2, -41.6],
    ], { width: 2.8, dashed: true, glow: true })
    .label('region', [38, 48.6], 'NEANDERTHAL RANGE\nc. 400,000–40,000 years ago', neanderthal)
    .label('place', [44.2, 36.8], 'Shanidar Cave', neanderthal)
    .label('place', [7, 51.2], 'Neander Valley', neanderthal)
    .label('region', [101, 40.4], 'DENISOVAN RANGE\nAltai to Tibet to Southeast Asia', denisovan)
    .label('place', [84.7, 51.4], 'Denisova Cave', denisovan)
    .label('place', [102.6, 35.4], 'Baishiya Karst Cave', denisovan)
    .label('region', [29, -14.6], 'EARLY HOMO SAPIENS\nAfrica-wide by c. 300,000 years ago', sapiens)
    .label('place', [-8.9, 31.9], 'Jebel Irhoud', sapiens)
    .label('place', [36, 4.8], 'Omo Kibish', sapiens)
    .label('place', [21.2, -34.4], 'Blombos Cave', sapiens)
    .label('region', [-171, 64.2], 'BERINGIA\nLand bridge at the glacial maximum', beringia)
    .label('line', [30.4, 28.6], 'SINAI GATEWAY', gateway)
    .label('line', [47.4, 11.2], 'BAB-EL-MANDEB GATEWAY', gateway)
    .label('line', [117.4, -5.4], 'WALLACE LINE', faunal)
    .label('line', [118.2, 14.6], 'HUXLEY LINE', faunal)
    .label('line', [131.4, -7.4], 'LYDEKKER LINE\nWallacea meets Sahul', faunal)
    .label('line', [-117.4, 55], 'ICE-FREE CORRIDOR', corridor)
    .label('line', [-133.8, 49.4], 'PACIFIC KELP HIGHWAY', kelp)
    .label('place', [-73.2, -41.5], 'Monte Verde', kelp)
    .build();
}

/** Key early finds in the four cradles of writing. */
const EARLY_WRITING_SITES: OverlaySite[] = [
  { name: 'Uruk', at: [45.64, 31.32] },
  { name: 'Abydos', at: [31.92, 26.19] },
  { name: 'Yinxu, Anyang', at: [114.32, 36.12] },
  { name: 'Cascajal Block', at: [-94.7, 17.8], note: 'c. 900 BCE (debated)' },
  { name: 'Monte Albán', at: [-96.77, 17.04], note: 'c. 500 BCE' },
  { name: 'San Bartolo', at: [-89.35, 17.53], note: 'c. 300 BCE' },
];

const MEGALITH_SITES: OverlaySite[] = [
  { name: 'Antequera', at: [-4.55, 37.02], note: 'c. 3700 BCE' },
  { name: 'Los Millares', at: [-2.52, 36.96], note: 'From c. 3200 BCE' },
  { name: 'Carnac', at: [-3.06, 47.6], note: 'From c. 4500 BCE' },
  { name: 'Stonehenge', at: [-1.83, 51.18], note: 'From c. 3000 BCE' },
  { name: 'Newgrange', at: [-6.48, 53.69], note: 'c. 3200 BCE' },
  { name: 'Ġgantija, Malta', at: [14.27, 36.05], note: 'c. 3600 BCE' },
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
    .territory('megalithic', 'Megalith builders of the Atlantic and western Mediterranean', megaliths, 0.2)
    .territory('cropFertileCrescent', 'Fertile Crescent: wheat, barley, sheep, and cattle', crops, 0.3)
    .territory('cropYangtze', 'Yangtze basin: rice', crops, 0.3)
    .territory('cropYellowRiver', 'Yellow River basin: millet', crops, 0.3)
    .territory('cropNewGuinea', 'New Guinea Highlands: taro and banana', crops, 0.34)
    .territory('cropSahel', 'West African Sahel: pearl millet', crops, 0.28)
    .territory('cropMesoamerica', 'Balsas valley and Oaxaca: maize, squash, and beans', americanCrops, 0.34)
    .territory('cropAndes', 'Central Andes: potato, quinoa, and llama', americanCrops, 0.34)
    .territory('cropEasternWoodlands', 'Eastern North America: squash and sunflower', americanCrops, 0.3)
    .territory('scriptIndus', 'Indus Valley: undeciphered seals', undeciphered, 0.24)
    .territory('quipuAndes', 'Andean quipu zone: records on knotted cords', undeciphered, 0.24)
    .territory('writingSumer', 'Sumer: cuneiform', writing, 0.42)
    .territory('writingEgypt', 'Nile valley and delta: Egyptian hieroglyphs', writing, 0.42)
    .territory('writingAnyang', 'Shang heartland: oracle-bone script', writing, 0.42)
    .territory('writingMesoamerica', 'Oaxaca, Veracruz, and the Maya lowlands: Mesoamerican scripts', writing, 0.34)
    .line('alphabet-sinai-phoenicia', 'First alphabet: Serabit el-Khadem to Tyre and Byblos', sinai, [
      [33.46, 29.04], [33.9, 30.2], [34.5, 31.1], [34.85, 31.56], [35.1, 32.4], [35.35, 33.2],
      [35.5, 33.6], [35.72, 34.12],
    ], trunk)
    .lane('alphabet-tyre-crete', 'Phoenician alphabet: Tyre to Cyprus and Crete', phoenician, trunk)
    .lane('alphabet-crete-athens', 'Greek alphabet: Crete to Athens', phoenician, trunk)
    .lane('alphabet-athens-rome', 'Latin alphabet: Greek letters to Cumae and Rome', phoenician, trunk)
    .lane('alphabet-crete-carthage', 'Phoenician alphabet: Crete to Carthage', phoenician, trunk)
    .lane('alphabet-carthage-gades', 'Phoenician alphabet: Carthage to Gades', phoenician, trunk)
    .line('aramaic-script-road', 'Aramaic script: Damascus to Babylon, Persia, and Taxila', aramaic, [
      [36.3, 33.5], [38.27, 34.55], [40.9, 34.5], [42.8, 33.6], [44.42, 32.54], [46.4, 32.6],
      [48.25, 32.19], [50.4, 31], [52.89, 29.93], [57, 30.3], [61.5, 31], [65.7, 31.6],
      [67.8, 33.4], [69.2, 34.5], [71.7, 34.15], [72.79, 33.75],
    ], trunk)
    // Region labels sit beside their sites, because the globe hides labels that collide.
    .label('region', [47.6, 28.7], 'SUMER\nProto-cuneiform, c. 3300 BCE', writing)
    .label('region', [26, 20.6], 'NILE VALLEY\nEgyptian hieroglyphs, c. 3250 BCE', writing)
    .label('region', [114.4, 33.5], 'SHANG CHINA\nOracle-bone script, c. 1250 BCE', writing)
    .label('region', [-92.6, 20.4], 'MESOAMERICA\nOlmec, Zapotec & Maya scripts, c. 900–300 BCE', writing)
    .label('region', [42.6, 39.9], 'FERTILE CRESCENT\nWheat, barley, sheep & cattle, c. 9500 BCE', crops)
    .label('region', [115.2, 29.9], 'YANGTZE BASIN\nRice, c. 7000 BCE', crops)
    .label('region', [106.4, 38], 'YELLOW RIVER BASIN\nMillet, c. 6500 BCE', crops)
    .label('region', [141.6, -4.2], 'NEW GUINEA HIGHLANDS\nTaro & banana, c. 7000 BCE', crops)
    .label('region', [-4.2, 15.2], 'WEST AFRICAN SAHEL\nPearl millet, c. 2500 BCE', crops)
    .label('region', [-101.4, 19], 'BALSAS & OAXACA\nMaize, squash & beans, c. 7000 BCE', americanCrops)
    .label('region', [-68.4, -18], 'CENTRAL ANDES\nPotato, quinoa & llama, c. 6000 BCE', americanCrops)
    .label('region', [-87, 37.4], 'EASTERN NORTH AMERICA\nSquash & sunflower, c. 3000 BCE', americanCrops)
    .label('region', [-13.6, 46.4], 'ATLANTIC & MEDITERRANEAN MEGALITHS\nc. 4500–2000 BCE', megaliths)
    .label('region', [69.4, 25.4], 'INDUS VALLEY\nUndeciphered seals, c. 2600 BCE', undeciphered)
    .label('region', [-75.4, -12.6], 'ANDEAN QUIPU ZONE\nFirmly dated from the first millennium CE', undeciphered)
    .label('line', [19.4, 34.4], 'PHOENICIAN ALPHABET SEAWAY\nc. 1050–600 BCE', phoenician)
    .label('line', [58.6, 31.4], 'ARAMAIC SCRIPT ROAD\nParent of Kharosthi, probable model for Brahmi', aramaic)
    .label('place', [33.46, 29.04], 'Serabit el-Khadem\nFirst alphabet, c. 1850 BCE', sinai)
    .label('place', [35.65, 34.12], 'Byblos', phoenician)
    .label('place', [35.2, 33.27], 'Tyre\n22 letters, c. 1050 BCE', phoenician)
    .label('place', [23.73, 37.98], 'Athens\nGreek vowels, c. 750 BCE', phoenician)
    .label('place', [14.05, 40.85], 'Cumae', phoenician)
    .label('place', [12.48, 41.89], 'Rome\nLatin alphabet, from c. 600 BCE', phoenician)
    .label('place', [10.32, 36.85], 'Carthage', phoenician)
    .label('place', [-6.3, 36.53], 'Gades (Cádiz)', phoenician)
    .label('place', [36.3, 33.5], 'Damascus', aramaic)
    .label('place', [44.42, 32.54], 'Babylon', aramaic)
    .label('place', [52.89, 29.93], 'Persepolis', aramaic)
    .label('place', [72.79, 33.75], 'Taxila, Gandhara', aramaic)
    .label('place', [144.33, -5.78], 'Kuk Swamp', crops)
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
  const silkRoad = '#FDE68A';

  return new OverlayBuilder('ancient-empires')
    .territory('mongol', 'Mongol Empire and its khanates, 1279 CE', mongol, 0.17)
    .territory('caliphate', 'Umayyad–Abbasid Caliphate, c. 750 CE', caliphate, 0.22)
    .territory('rome', 'Roman Empire under Trajan, 117 CE', rome, 0.27)
    .territory('hanTang', 'Han and Tang China with the Western Regions', china, 0.24)
    .line('silk-road', 'Silk Road trunk route', silkRoad, [
      [108.94, 34.27], [103.8, 36.06], [98.5, 39.7], [94.66, 40.14], [89.2, 42.9], [82.9, 41.7], [75.99, 39.47], [71.8, 40.4], [66.97, 39.65], [61.8, 37.66], [58.4, 36.3], [51.4, 35.6], [48.5, 34.8], [44.4, 33.3], [40.6, 34.9], [38.27, 34.55], [36.2, 36.2],
    ], { width: 2.6, dashed: true, glow: true })
    .line('silk-road-southern-tarim', 'Silk Road southern Tarim branch', silkRoad, [
      [94.66, 40.14], [88.2, 39], [82.7, 37.1], [79.9, 37.1], [77.2, 38.4], [75.99, 39.47],
    ], { width: 1.8, dashed: true })
    .label('region', [4.6, 46.4], 'ROMAN EMPIRE\nGreatest extent, 117 CE', rome)
    .label('region', [17.6, 34.8], 'MARE NOSTRUM', rome)
    .label('place', [12.5, 41.9], 'Rome', rome)
    .label('place', [-4, 39.4], 'Hispania', rome)
    .label('place', [-1.4, 52.4], 'Britannia', rome)
    .label('place', [42.2, 36.6], 'Mesopotamia', rome)
    .label('region', [112.8, 29.2], 'HAN & TANG CHINA\n206 BCE – 907 CE', china)
    .label('place', [108.9, 34.3], 'Chang’an', china)
    .label('line', [87.4, 40.9], 'SILK ROAD', silkRoad)
    .label('region', [46, 24.4], 'UMAYYAD–ABBASID CALIPHATE\nc. 750 CE', caliphate)
    .label('place', [36.3, 33.5], 'Damascus', caliphate)
    .label('place', [44.4, 33.3], 'Baghdad', caliphate)
    .label('place', [-4.8, 37.9], 'Córdoba · al-Andalus', caliphate)
    .label('region', [79, 51.6], 'MONGOL EMPIRE\nGreatest extent, 1279 CE', mongol)
    .label('place', [102.8, 47.2], 'Karakorum', mongol)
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
    .territory('newSpain', 'Viceroyalty of New Spain', newSpain, 0.28)
    .territory('philippines', 'Philippines (governed through New Spain)', newSpain, 0.28)
    .territory('newGranada', 'Viceroyalty of New Granada', newGranada, 0.3)
    .territory('peru', 'Viceroyalty of Peru', peru, 0.3)
    .territory('rioPlata', 'Viceroyalty of the Río de la Plata', plata, 0.28)
    .territory('patagonia', 'Patagonia (claimed by Spain, held by Indigenous nations)', plata, 0.1)
    .territory('brazilCoast', 'Brazil east of the 1494 Tordesillas line', brazil, 0.38)
    .territory('brazilInterior', 'Brazil’s interior, recognized by the 1750 Treaty of Madrid', brazil, 0.2)
    .line('tordesillas-brazil', 'Treaty of Tordesillas line, 1494', treaty, [
      [-46.62, 3], [-46.62, -28],
    ], { width: 2.2, dashed: true, glow: true })
    .label('region', [-103.4, 25.6], 'VICEROYALTY OF NEW SPAIN\n1535–1821', newSpain)
    .label('place', [-99.13, 19.43], 'Mexico City', newSpain)
    .label('place', [-105.94, 35.69], 'Santa Fe', newSpain)
    .label('place', [-82.37, 23.1], 'Havana', newSpain)
    .label('place', [-81.4, 28.4], 'La Florida', newSpain)
    .label('place', [-119.6, 36.6], 'Alta California', newSpain)
    .label('region', [122, 12.6], 'PHILIPPINES\nGoverned through New Spain', newSpain)
    .label('region', [-70, 5.2], 'VICEROYALTY OF NEW GRANADA\nEst. 1717', newGranada)
    .label('place', [-74.07, 4.71], 'Santafé de Bogotá', newGranada)
    .label('region', [-75.6, -9.2], 'VICEROYALTY OF PERU\nEst. 1542', peru)
    .label('place', [-77.04, -12.05], 'Lima', peru)
    .label('place', [-70.65, -33.45], 'Santiago', peru)
    .label('region', [-63.6, -27.2], 'VICEROYALTY OF THE\nRÍO DE LA PLATA · Est. 1776', plata)
    .label('place', [-58.38, -34.6], 'Buenos Aires', plata)
    .label('place', [-65.75, -19.58], 'Potosí', plata)
    .label('region', [-69.4, -45], 'PATAGONIA\nMapuche & Tehuelche lands', plata)
    .label('region', [-40.6, -9], 'ESTADO DO BRASIL\nCoastal capitanias from 1534', brazil)
    .label('place', [-38.5, -12.97], 'Salvador da Bahia', brazil)
    .label('place', [-43.2, -22.9], 'Rio de Janeiro', brazil)
    .label('region', [-57.4, -5.6], 'GRÃO-PARÁ & THE INTERIOR\nTreaty of Madrid, 1750', brazil)
    .label('place', [-48.5, -1.45], 'Belém', brazil)
    .label('line', [-46.62, -17.4], 'TORDESILLAS LINE · 1494', treaty)
    .build();
}

function buildWorldWarTwo(): HistoricalOverlayGeoJSON {
  const axis = '#F59E0B';
  const japan = '#FB7185';
  const soviet = '#EF4444';
  const western = '#60A5FA';
  const pacific = '#22D3EE';

  return new OverlayBuilder('ww2-theaters')
    .territory('axisEurope', 'Axis and Axis-occupied Europe and North Africa, November 1942', axis, 0.34)
    .territory('japanPerimeter', 'Japanese defensive perimeter, mid-1942', japan, 0.1)
    .territory('japanOccupied', 'Imperial Japan and occupied territory, mid-1942', japan, 0.3)
    .line('eastern-front', 'Eastern Front turning line, 1941–1943', soviet, [
      [30.3, 59.7], [31.4, 58.6], [32.6, 57], [34.4, 56.3], [36.8, 56], [36.7, 54.4], [36.1, 53], [36.2, 51.7], [39.1, 51.6], [42.6, 49.6], [44.5, 48.7],
    ], { width: 3.4, glow: true })
    .line('normandy-to-elbe', 'Western Allies: Normandy to the Elbe, 1944–1945', western, [
      [-1.2, 50.5], [-0.8, 49.35], [2.35, 48.86], [5.72, 50], [7.24, 50.58], [9.6, 51.3], [13, 51.56],
    ], { width: 3.4, glow: true })
    .line('central-pacific-axis', 'Central Pacific axis, 1943–1945', pacific, [
      [202, 21], [194, 17], [184, 8.6], [175, 2.6], [173.2, 1.9], [170, 5.4], [167.6, 8.4],
      [162.6, 11.4], [153, 13.6], [146.6, 15.4], [143.4, 20.4], [141.7, 24.7], [135, 25.6],
      [128.6, 26.2],
    ], { width: 3, glow: true })
    .line('southwest-pacific-axis', 'Southwest Pacific axis, 1942–1944', pacific, [
      [160.2, -9], [157.6, -7.1], [155.6, -5.2], [153.6, -2.4], [149, -0.7], [145, -1.4], [141, -2.1],
      [136, 0.2], [130.6, 2.4], [128, 4.4], [127.2, 8], [126.2, 10.6], [125.4, 10.6],
    ], { width: 3, dashed: true, glow: true })
    .label('region', [12.6, 47], 'AXIS EUROPE\nNovember 1942', axis)
    .label('region', [18, 28], 'AXIS NORTH AFRICA', axis)
    .label('place', [28.95, 30.8], 'El Alamein', western)
    .label('place', [30.3, 59.93], 'Leningrad', soviet)
    .label('place', [37.6, 55.75], 'Moscow', soviet)
    .label('place', [36.2, 51.7], 'Kursk', soviet)
    .label('place', [44.5, 48.7], 'Stalingrad', soviet)
    .label('line', [41, 53.6], 'EASTERN FRONT\nTURNING LINE', soviet)
    .label('line', [-1.8, 49.9], 'NORMANDY · JUNE 1944', western)
    .label('place', [13, 51.56], 'Torgau on the Elbe', western)
    .label('region', [146, 6.4], 'JAPANESE PERIMETER\nMid-1942', japan)
    .label('place', [139.7, 35.7], 'Tokyo', japan)
    .label('place', [125.3, 43.9], 'Manchukuo', japan)
    .label('place', [106.8, -6.2], 'Dutch East Indies', japan)
    .label('line', [178, 7.4], 'CENTRAL PACIFIC AXIS', pacific)
    .label('line', [151, -3.4], 'SOUTHWEST PACIFIC AXIS', pacific)
    .label('place', [-157.9, 21.3], 'Pearl Harbor', pacific)
    .label('place', [160.1, -9.6], 'Guadalcanal', pacific)
    .label('place', [141.3, 24.8], 'Iwo Jima', pacific)
    .build();
}

function buildColdWar(): HistoricalOverlayGeoJSON {
  const ussr = '#EF4444';
  const pact = '#F97316';
  const nato = '#3B82F6';
  const curtain = '#FFFDF7';
  const rail = '#FDE047';

  return new OverlayBuilder('ussr-cold-war')
    .territory('ussr', 'Union of Soviet Socialist Republics', ussr, 0.28)
    .territory('warsawPact', 'Warsaw Pact', pact, 0.34)
    .territory('albania', 'Albania (Warsaw Pact member until 1968)', pact, 0.16)
    .territory('natoEurope', 'NATO members in Europe', nato, 0.28)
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
    .line('trans-siberian', 'Trans-Siberian Railway', rail, [
      [37.62, 55.76], [39.87, 57.63], [49.67, 58.6], [56.25, 58.01], [60.6, 56.84], [65.53, 57.15], [73.37, 54.99], [82.92, 55.03], [92.87, 56.01], [98, 55.9], [104.28, 52.29], [107.6, 51.83], [113.5, 52.03], [119.8, 53.7], [124, 54], [128.5, 50.9], [132.9, 48.8], [135.07, 48.48], [131.9, 43.12],
    ], { width: 2.4 })
    .line('baikonur-corridor', 'Moscow–Baikonur–Tashkent railway corridor', rail, [
      [37.62, 55.76], [45, 53.2], [50.15, 53.2], [55.1, 51.77], [58.4, 50], [61.67, 46.8], [63.3, 45.62], [65.5, 44.85], [69.24, 41.3],
    ], { width: 2, dashed: true })
    .label('region', [92, 63.4], 'SOVIET UNION (USSR)\n15 republics, 1922–1991', ussr)
    .label('place', [37.62, 55.76], 'Moscow', ussr)
    .label('place', [131.9, 43.12], 'Vladivostok', ussr)
    .label('place', [31.4, 49], 'Ukrainian SSR', ussr)
    .label('place', [67.5, 48.4], 'Kazakh SSR', ussr)
    .label('region', [21.6, 50.4], 'WARSAW PACT\n1955–1991', pact)
    .label('region', [0.6, 46.2], 'NATO IN EUROPE\nEst. 1949', nato)
    .label('line', [12.2, 49.1], 'IRON CURTAIN\nStettin to Trieste', curtain)
    .label('place', [13.4, 52.52], 'Berlin Wall falls, 1989', curtain)
    .label('place', [14.55, 53.43], 'Stettin', curtain)
    .label('place', [13.77, 45.65], 'Trieste', curtain)
    .label('line', [87.6, 55.7], 'TRANS-SIBERIAN RAILWAY', rail)
    .label('place', [63.3, 45.96], 'Baikonur Cosmodrome', rail)
    .build();
}

const SPACEPORTS: [string, LngLat][] = [
  ['Baikonur', [63.34, 45.96]],
  ['Cape Canaveral', [-80.6, 28.5]],
  ['Kourou', [-52.77, 5.24]],
  ['Vandenberg', [-120.6, 34.74]],
  ['Boca Chica (Starbase)', [-97.16, 26]],
  ['Jiuquan', [100.3, 40.96]],
  ['Tanegashima', [130.97, 30.4]],
  ['Satish Dhawan', [80.23, 13.72]],
];

const AI_AND_CHIP_HUBS: [string, LngLat][] = [
  ['Silicon Valley', [-122.1, 37.4]],
  ['Toronto', [-79.38, 43.65]],
  ['London', [-0.13, 51.51]],
  ['Paris', [2.35, 48.86]],
  ['CERN · birthplace of the Web', [6.05, 46.23]],
  ['ASML · Eindhoven', [5.4, 51.41]],
  ['TSMC · Hsinchu', [121, 24.78]],
  ['Seoul', [126.98, 37.57]],
  ['Tokyo', [139.69, 35.69]],
  ['Beijing', [116.4, 39.9]],
  ['Shenzhen', [114.06, 22.54]],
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
    .line('cable-tat-8-uk', 'TAT-8: New Jersey to Cornwall', cable, [
      [-73.9, 39.55], [-71, 39.6], [-65, 40.4], [-56, 42.6], [-46, 45.4], [-35, 48.4], [-24, 50.2],
      [-14, 50.6], [-8, 50.5], [-5, 50.85],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-tat-8-france', 'TAT-8: branch to Brittany', cable, [
      [-14, 50.6], [-9, 48.9], [-5.6, 48], [-4.7, 47.6],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-marea', 'MAREA: Virginia to Bilbao', cable, [
      [-75.7, 36.8], [-71, 37.2], [-62, 38.6], [-50, 40.8], [-38, 42.8], [-26, 44.2], [-14, 44.6],
      [-6, 44.4], [-3.1, 43.6],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-unity', 'Unity: Chiba to Los Angeles', cable, [
      [140.1, 34.7], [144, 35.4], [152, 38], [164, 41.4], [176, 43.4], [188, 44], [200, 43.2],
      [212, 41], [224, 37.8], [234, 34.6], [240, 33.5], [241.4, 33.7],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-faster', 'FASTER: Japan to Oregon', cable, [
      [137.2, 34.1], [141.2, 33.6], [146, 36.6], [156, 41.6], [168, 45.4], [180, 47.4], [194, 48],
      [208, 47.2], [222, 45], [232, 43.4], [235.4, 43.2],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-southern-cross', 'Southern Cross: Sydney to California by way of New Zealand, Fiji, and Hawaii', cable, [
      [151.6, -33.9], [158, -34.6], [166, -35.2], [172.2, -34], [175.4, -34.6], [178.6, -31],
      [180.2, -24], [179.4, -19.2], [182.5, -17.2], [188, -9], [195, 4], [200.4, 16], [200.9, 20.4],
      [201.1, 21.6], [202, 22.5], [208, 25.6], [218, 30], [230, 34], [237.2, 35.3], [239, 35],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-hawaii-japan', 'Hawaii to Japan', cable, [
      [202.4, 22.4], [190, 27], [176, 31], [160, 33.6], [148, 34.2], [141.2, 33.6],
    ], { width: 1.8, opacity: 0.85, glow: true })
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
    .line('cable-asia-korea', 'Intra-Asia: Singapore to Busan', cable, [
      [103.95, 1.18], [104.7, 1.5], [105.6, 3.6], [108.4, 7], [111, 11], [113.4, 16], [114.6, 20.8],
      [116.6, 21.6], [119.6, 21.2], [121.6, 21.4], [122.6, 23.6], [123.6, 27], [125.6, 30.6],
      [127.7, 32.8], [128.6, 34], [129.35, 35.15],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-asia-japan', 'Intra-Asia: East China Sea to Chiba', cable, [
      [125.6, 30.6], [129.6, 29.6], [133.6, 31.4], [137.2, 33.6], [139.4, 34.5], [140.1, 34.7],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-ellalink', 'EllaLink: Sines to Fortaleza', cable, [
      [-9.1, 37.9], [-12, 36], [-15.6, 33.4], [-20, 28], [-24, 21.6], [-26.4, 16], [-29, 9],
      [-33, 2.4], [-36.6, -1.8], [-38.35, -3.55],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-sacs', 'SACS: Luanda to Fortaleza', cable, [
      [13.05, -8.8], [8, -8.6], [-2, -7.4], [-14, -6], [-26, -4.2], [-34, -3], [-38.2, -3.5],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-west-africa-north', 'West Africa: Lisbon to Lagos', cable, [
      [-9.6, 38.5], [-11.6, 35.6], [-13.4, 32], [-16.6, 29.6], [-19, 27.2], [-18.9, 21], [-18.6, 16],
      [-18.2, 14.2], [-18, 11], [-15.4, 8], [-11.6, 5.2], [-7.4, 3.6], [-2, 4], [3.2, 5.6],
      [3.45, 6.25],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-west-africa-south', 'West Africa: Lagos to Cape Town', cable, [
      [3.2, 5.6], [5.4, 3.4], [6.4, -1], [9.2, -6], [10.8, -10], [10.6, -16], [12, -22.5], [13.8, -28],
      [16.4, -32.4], [18.2, -33.7],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('cable-east-africa', 'East Africa: KwaZulu-Natal to Djibouti', cable, [
      [32.6, -29], [33.6, -27], [35.4, -25.6], [37, -22], [38.2, -19], [41.2, -15.8], [41.3, -12],
      [40.6, -8], [40.1, -5.4], [40.2, -4.3], [42, -2.8], [45.2, 0.8], [48.6, 4], [51.2, 8],
      [52.4, 11.4], [51.2, 12.6], [47.6, 12.1], [44.6, 11.95], [43.5, 11.85],
    ], { width: 1.8, opacity: 0.85, glow: true })
    .line('iss-ground-track', 'ISS ground track, one 51.6° orbit', iss, buildIssGroundTrack(-150), {
      width: 1.8,
      opacity: 0.75,
      dashed: true,
    })
    .line('geostationary-belt', 'Geostationary belt, 35,786 km above the Equator', geo, [
      [-180, 0], [180, 0],
    ], { width: 1.6, opacity: 0.6, dashed: true })
    .label('line', [-42, 46.8], 'TAT-8 · FIRST TRANSATLANTIC FIBER, 1988', cable)
    .label('line', [-44, 41.2], 'MAREA · VIRGINIA–BILBAO', cable)
    .label('line', [-172, 43.2], 'TRANSPACIFIC FIBER · JAPAN–U.S.', cable)
    .label('line', [-172.6, -9.6], 'SOUTHERN CROSS · SYDNEY–CALIFORNIA', cable)
    .label('line', [66, 18.2], 'SEA-ME-WE · SINGAPORE–MARSEILLE', cable)
    .label('line', [-28, 11], 'ELLALINK · PORTUGAL–BRAZIL', cable)
    .label('line', [-12, -6.4], 'SACS · ANGOLA–BRAZIL', cable)
    .label('line', [7, -2.6], 'WEST AFRICA CABLES', cable)
    .label('line', [44.4, -3.8], 'EAST AFRICA CABLES', cable)
    .label('line', [-104, 0], 'GEOSTATIONARY BELT', geo)
    .label('line', [-70, 50.6], 'ISS GROUND TRACK · 51.6°', iss);

  for (const [name, at] of SPACEPORTS) {
    builder
      .polygon(`spaceport-${slugify(name)}`, name, spaceport, 0.55, [buildSiteCircle(at, 110)])
      .label('place', at, name, spaceport);
  }
  for (const [name, at] of AI_AND_CHIP_HUBS) {
    builder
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
    .territory('mississippian', 'Mississippian chiefdoms', mississippian, 0.24)
    .territory('haudenosaunee', 'Haudenosaunee Confederacy', haudenosaunee, 0.36)
    .territory('ancestralPuebloans', 'Ancestral Puebloan homeland (left by c. 1300)', pueblo, 0.14)
    .territory('puebloans', 'Rio Grande, Acoma, Zuni, and Hopi pueblos', pueblo, 0.34)
    .territory('aztec', 'Aztec Triple Alliance and tributary provinces', aztec, 0.34)
    .territory('xoconochco', 'Xoconochco (Aztec tributary province)', aztec, 0.34)
    .territory('purepecha', 'Purépecha state', purepecha, 0.36)
    .territory('maya', 'Maya city-states and highland kingdoms', maya, 0.32)
    .territory('taino', 'Taíno and Lucayan chiefdoms', taino, 0.34)
    .territory('muisca', 'Muisca Confederation', muisca, 0.42)
    .territory('inca', 'Inca Empire (Tawantinsuyu), greatest extent c. 1525', inca, 0.32)
    .territory('mapuche', 'Mapuche Wallmapu', mapuche, 0.34)
    .territory('tupiGuarani', 'Tupi-Guarani peoples', tupi, 0.24)
    .line('qhapaq-nan', 'Qhapaq Ñan: Andean road', road, [
      [-78.5, -0.2], [-79, -2.9], [-79.2, -4], [-78.5, -7.15], [-77, -10], [-75.2, -12.1],
      [-74.2, -13.2], [-71.97, -13.52], [-70, -15.8], [-68.7, -16.6], [-67, -18.9], [-65.6, -22.1],
      [-65.4, -24.8], [-67, -27.4], [-68.5, -30.2], [-69.3, -32.6], [-70.65, -33.45],
    ], { width: 2.2, dashed: true, glow: true })
    .line('qhapaq-nan-coast', 'Qhapaq Ñan: coastal road', road, [
      [-80.4, -3.6], [-80.6, -5.2], [-79.6, -6.8], [-78.9, -8.1], [-77.5, -10.8], [-76.9, -12.2],
      [-75.9, -13.7], [-74.2, -13.2],
    ], { width: 1.6, dashed: true })
    .line('comancheria', 'Later Comanchería, c. 1700–1875', plains, [
      [-98.6, 30.2], [-97.9, 31.6], [-98, 33.9], [-98.6, 35.6], [-99.6, 37.2], [-101.4, 37.8],
      [-103.4, 37.8], [-104.3, 36.4], [-104.4, 34.2], [-103.4, 32.2], [-101.8, 30.8],
      [-100.2, 29.9], [-98.6, 30.2],
    ], { width: 2, dashed: true })
    .label('region', [-98.4, 17.9], 'AZTEC TRIPLE ALLIANCE\nTenochtitlan, Texcoco & Tlacopan', aztec)
    .label('place', [-99.13, 19.43], 'Tenochtitlan', aztec)
    .label('place', [-98.1, 19.4], 'Tlaxcala (independent)', road)
    .label('region', [-102.4, 18.9], 'PURÉPECHA STATE', purepecha)
    .label('place', [-101.58, 19.63], 'Tzintzuntzan', purepecha)
    .label('region', [-89.6, 18.2], 'MAYA CITY-STATES\nYucatán & the highlands', maya)
    .label('place', [-89.46, 20.63], 'Mayapán', maya)
    .label('place', [-91.17, 15.02], 'Q’umarkaj (K’iche’)', maya)
    .label('region', [-71.6, 21], 'TAÍNO CACICAZGOS\nGreater Antilles & the Bahamas', taino)
    .label('region', [-73.4, 5.4], 'MUISCA CONFEDERATION\nBacatá & Hunza', muisca)
    .label('region', [-68.4, -19.6], 'INCA EMPIRE · TAWANTINSUYU\nGreatest extent, c. 1525', inca)
    .label('place', [-71.97, -13.52], 'Cusco', inca)
    .label('place', [-78.5, -0.2], 'Quito', inca)
    .label('line', [-76.6, -10.4], 'QHAPAQ ÑAN · INCA ROADS', road)
    .label('region', [-72.6, -39.6], 'MAPUCHE · WALLMAPU\nSouth of the Biobío', mapuche)
    .label('region', [-54, -26.4], 'TUPI-GUARANI PEOPLES\nAtlantic coast & Paraná basin', tupi)
    .label('place', [-39.8, -12.9], 'Tupinambá', tupi)
    .label('region', [-88, 34.2], 'MISSISSIPPIAN MOUND WORLD\nc. 800–1600', mississippian)
    .label('place', [-90.06, 38.66], 'Cahokia (largest c. 1100)', mississippian)
    .label('place', [-87.63, 33], 'Moundville', mississippian)
    .label('region', [-107.4, 34.2], 'PUEBLOANS\nRio Grande, Acoma, Zuni & Hopi', pueblo)
    .label('place', [-108.6, 37.4], 'Chaco & Mesa Verde (left by c. 1300)', pueblo)
    .label('region', [-76.2, 42.9], 'HAUDENOSAUNEE CONFEDERACY\nFive Nations', haudenosaunee)
    .label('region', [-101.2, 45.4], 'GREAT PLAINS PEOPLES\nBison hunters & river villages', plains)
    .label('line', [-101.2, 33.6], 'LATER COMANCHERÍA\nc. 1700–1875', plains)
    .build();
}

const PORTUGUESE_PORTS: OverlaySite[] = [
  { name: 'Lisbon', at: [-9.14, 38.72] },
  { name: 'Ceuta', at: [-5.32, 35.89], note: 'Taken 1415' },
  { name: 'Madeira', at: [-16.95, 32.75], note: 'Settled c. 1420' },
  { name: 'Azores', at: [-27.2, 38.65], note: 'Settled from 1439' },
  { name: 'Cape Verde', at: [-23.6, 15.1], note: 'Settled 1462' },
  { name: 'Elmina', at: [-1.35, 5.1], note: '1482–1637' },
  { name: 'São Tomé', at: [6.6, 0.25], note: 'Settled 1493' },
  { name: 'Luanda', at: [13.23, -8.84], note: 'Founded 1576' },
  { name: 'Benguela', at: [13.4, -12.58], note: 'Founded 1617' },
  { name: 'Belém', at: [-48.5, -1.45], note: 'Founded 1616' },
  { name: 'Olinda & Recife', at: [-34.9, -8.03], note: 'Olinda founded 1535' },
  { name: 'Salvador', at: [-38.5, -12.97], note: 'Founded 1549' },
  { name: 'Rio de Janeiro', at: [-43.2, -22.9], note: 'Founded 1565' },
  { name: 'Mozambique Island', at: [40.73, -15.03], note: 'From 1507' },
  { name: 'Mombasa', at: [39.67, -4.05], note: 'Fort Jesus, 1593–1698' },
  { name: 'Hormuz', at: [56.46, 27.06], note: '1515–1622' },
  { name: 'Diu', at: [70.98, 20.71], note: '1535–1961' },
  { name: 'Goa', at: [73.9, 15.5], note: '1510–1961' },
  { name: 'Colombo', at: [79.86, 6.93], note: '1518–1656' },
  { name: 'Malacca', at: [102.25, 2.2], note: '1511–1641' },
  { name: 'Macau', at: [113.54, 22.2], note: '1557–1999' },
  { name: 'Dili, Timor', at: [125.57, -8.55], note: 'Capital from 1769' },
  { name: 'Nagasaki', at: [129.87, 32.75], note: '1571–1639' },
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
    .territory('brazilCoast', 'Coastal Brazil and its captaincies', home, 0.34)
    .territory('brazilInterior', 'Amazon and interior, recognized by the 1750 Treaty of Madrid', home, 0.16)
    .territory('minasGerais', 'Minas Gerais gold district (modern state borders)', gold, 0.34)
    .territory('portugueseAngola', 'Portuguese Angola: the Luanda and Benguela hinterlands', africa, 0.34)
    .territory('portugueseMozambique', 'Mozambique coast and the Zambezi prazos', africa, 0.34)
    .territory('portugueseCeylon', 'Portuguese Ceylon, outside the Kingdom of Kandy', asia, 0.36)
    .territory('portugueseTimor', 'Portuguese Timor', asia, 0.4)
    .lane('carreira-outbound', 'Carreira da Índia, outbound: Lisbon to Goa', carreira, main)
    .lane('carreira-return', 'Carreira da Índia, homebound: Goa to Lisbon by way of St Helena and the Azores', carreira, { ...main, dashed: true })
    .lane('lane-hormuz-goa', 'Hormuz to Goa', interAsia, feeder)
    .lane('lane-mombasa-goa', 'Mombasa to Goa', interAsia, feeder)
    .lane('lane-goa-malacca', 'Goa to Malacca', interAsia, { width: 2.2 })
    .lane('lane-malacca-nagasaki', 'Malacca to Macau and Nagasaki', interAsia, { width: 2.2 })
    .lane('lane-malacca-timor', 'Malacca to Timor, the sandalwood route', interAsia, feeder)
    .lane('lane-lisbon-bahia', 'Lisbon to Salvador da Bahia', atlantic, { width: 2.2 })
    .lane('lane-bahia-lisbon', 'Brazil fleet: Salvador to Lisbon with sugar and gold', atlantic, { width: 2.2, dashed: true })
    .lane('gyre-rio-luanda', 'South Atlantic gyre: Rio de Janeiro to Luanda on the westerlies', atlantic, main)
    .lane('gyre-luanda-bahia', 'South Atlantic slave trade: Luanda to Salvador on the trade winds', atlantic, main)
    .lane('lane-mina-bahia', 'Slave trade: the Mina coast to Salvador', atlantic, feeder)
    .label('region', [-8, 40.2], 'PORTUGAL', home)
    .label('region', [-41.4, -9.4], 'ESTADO DO BRASIL\nCaptaincies from 1534', home)
    .label('region', [-44.8, -18.4], 'MINAS GERAIS\nGold from the 1690s', gold)
    .label('region', [-58, -6], 'AMAZON & INTERIOR\nTreaty of Madrid, 1750', home)
    .label('region', [15.2, -10.8], 'ANGOLA', africa)
    .label('region', [36.2, -18], 'MOZAMBIQUE', africa)
    .label('region', [66, 11], 'ESTADO DA ÍNDIA\nGoverned from Goa', asia)
    .label('line', [-29.4, -25], 'CARREIRA DA ÍNDIA · OUTBOUND', carreira)
    .label('line', [57, -19], 'CARREIRA DA ÍNDIA · HOMEBOUND', carreira)
    .label('line', [-12, -9.4], 'SOUTH ATLANTIC GYRE\nSugar, gold & the slave trade', atlantic)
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
    .territory('hanTang', 'Tang China at its widest, with the Western Regions', china, 0.13)
    .territory('song', 'Northern Song China, c. 1100', china, 0.28)
    .territory('abbasid', 'Abbasid Caliphate and its eastern emirates, c. 850', abbasid, 0.24)
    .territory('fatimid', 'Fatimid Caliphate, c. 1000', fatimid, 0.28)
    .territory('alAndalus', 'Al-Andalus: Caliphate of Córdoba, c. 1000', andalus, 0.32)
    .territory('byzantine', 'Byzantine Empire, c. 1025', byzantine, 0.3)
    .territory('mali', 'Mali Empire, c. 1337', mali, 0.32)
    .line('silk-road-oasis', 'Overland Silk Road: Chang’an to Baghdad and Constantinople', silk, [
      [108.94, 34.27], [103.8, 36.06], [98.5, 39.7], [94.66, 40.14], [89.2, 42.9], [82.9, 41.7],
      [75.99, 39.47], [71.8, 40.4], [66.97, 39.65], [61.8, 37.66], [58.8, 36.2], [51.4, 35.6],
      [48.5, 34.8], [44.4, 33.35], [41.4, 34.6], [38.3, 35.2], [36.7, 36.4], [36.4, 37.05],
      [34.4, 37.5], [32.5, 37.9], [30.6, 39.7], [30.3, 40.72], [29.4, 40.95],
    ], { width: 2.8, dashed: true, glow: true })
    .line('silk-road-tarim-south', 'Silk Road: southern Tarim branch', silk, [
      [94.66, 40.14], [88.2, 39], [82.7, 37.1], [79.9, 37.1], [77.2, 38.4], [75.99, 39.47],
    ], { width: 1.8, dashed: true })
    .lane('spice-quanzhou-calicut', 'Monsoon spice route: Quanzhou to Calicut', spice, sea)
    .lane('spice-calicut-basra', 'Monsoon spice route: Calicut to Hormuz and Basra', spice, sea)
    .lane('spice-calicut-red-sea', 'Monsoon spice route: Calicut to Aden and the Red Sea', spice, sea)
    .lane('spice-swahili', 'Swahili coast route: Aden to Kilwa', spice, sea)
    .lane('spice-venice', 'Spice route: Alexandria to Venice', spice, { width: 1.8 })
    .line('sahara-west', 'Gold and salt road: Fez, Sijilmasa, Taghaza, Walata, and Niani', sahara, [
      [-5, 34.05], [-4.28, 31.28], [-5, 23.6], [-7.03, 17.3], [-8.4, 11.4],
    ], caravan)
    .line('sahara-timbuktu', 'Gold and salt road: Taghaza to Timbuktu', sahara, [
      [-5, 23.6], [-3.9, 20], [-3, 16.77],
    ], caravan)
    .line('sahara-tuat', 'Gold and salt road: Tlemcen, Tuat, Tadmekka, and Gao', sahara, [
      [-1.3, 34.8], [-0.9, 31.4], [-0.2, 27.6], [0.6, 23], [1.1, 19.6], [-0.05, 16.27],
    ], caravan)
    .line('sahara-tripoli', 'Gold and salt road: Timbuktu, Gao, Takedda, Ghadames, and Tripoli', sahara, [
      [-3, 16.77], [-0.05, 16.27], [6.5, 17.4], [8.4, 20.6], [10.2, 24.96], [9.6, 30.1], [12.8, 32.6],
    ], caravan)
    .line('musa-hajj', 'Mansa Musa’s pilgrimage to Mecca, 1324–1325 (approximate)', hajj, [
      [-8.4, 11.4], [-7.03, 17.3], [-5, 23.6], [-0.2, 27.6], [9.6, 30.1], [15, 30.2], [21.3, 29.2],
      [25.5, 29.3], [31.2, 30], [32.75, 30.1], [35.1, 29.7], [36.5, 27.6], [39.6, 24.5], [39.85, 21.4],
    ], { width: 1.6 })
    .lane('varangian-baltic', 'Varangian route: Birka to the Neva', varangian, sea)
    .line('varangian-rivers', 'Varangian route: rivers and portages, Ladoga to the Dnieper mouth', varangian, [
      [30.4, 59.85], [32.3, 60], [31.3, 58.5], [31, 57.2], [31.5, 56], [31.7, 54.8], [30.6, 53.4],
      [30.7, 52], [30.5, 50.45], [32.2, 49.2], [35, 48.4], [35.1, 47.7], [33.5, 46.9], [32.65, 46.7],
    ], { width: 2.4, glow: true })
    .lane('varangian-black-sea', 'Varangian route: Black Sea to Constantinople', varangian, sea)
    .label('region', [-3.8, 39.4], 'AL-ANDALUS\nCaliphate of Córdoba, 929–1031', andalus)
    .label('region', [27.4, 30.6], 'FATIMID CALIPHATE\n909–1171', fatimid)
    .label('region', [54, 32], 'ABBASID CALIPHATE\nIslamic Golden Age', abbasid)
    .label('region', [-9.4, 14.4], 'MALI EMPIRE\nMansa Musa, r. c. 1312–1337', mali)
    .label('region', [112.6, 29.4], 'SONG CHINA\n960–1279', china)
    .label('region', [99, 38.4], 'TANG CHINA\n618–907', china)
    .label('region', [34, 39.4], 'BYZANTINE EMPIRE\nc. 1025', byzantine)
    .label('place', [-4.78, 37.88], 'Córdoba', andalus)
    .label('place', [31.24, 30.04], 'Cairo', fatimid)
    .label('place', [39.83, 21.42], 'Mecca', hajj)
    .label('place', [44.4, 33.3], 'Baghdad', abbasid)
    .label('place', [66.97, 39.65], 'Samarkand', silk)
    .label('place', [75.99, 39.47], 'Kashgar', silk)
    .label('place', [94.66, 40.14], 'Dunhuang', silk)
    .label('place', [108.94, 34.27], 'Chang’an', china)
    .label('place', [118.6, 24.9], 'Quanzhou', spice)
    .label('place', [75.78, 11.25], 'Calicut', spice)
    .label('place', [39.5, -8.96], 'Kilwa', spice)
    .label('place', [12.34, 45.44], 'Venice', spice)
    .label('place', [-3, 16.77], 'Timbuktu', mali)
    .label('place', [-0.05, 16.27], 'Gao (Songhai)', mali)
    .label('place', [-8.4, 11.4], 'Niani', mali)
    .label('place', [-5, 23.6], 'Taghaza salt mines', sahara)
    .label('place', [-4.28, 31.28], 'Sijilmasa', sahara)
    .label('place', [28.98, 41.01], 'Constantinople', byzantine)
    .label('place', [31.27, 58.52], 'Novgorod', varangian)
    .label('place', [30.52, 50.45], 'Kyiv', varangian)
    .label('line', [87, 42.6], 'OVERLAND SILK ROAD', silk)
    .label('line', [88, 4.8], 'MARITIME SPICE ROUTE\nSailed on the monsoons', spice)
    .label('line', [3.6, 21.4], 'TRANS-SAHARAN GOLD & SALT', sahara)
    .label('line', [19, 31.2], 'MANSA MUSA’S HAJJ · 1324', hajj)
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
    .territory('us1783', 'United States as recognized in 1783', unitedStates, 0.36)
    .territory('usLouisiana', 'Louisiana Purchase, 1803 (southwestern limit fixed in 1819)', unitedStates, 0.24)
    .territory('usExpansion', 'U.S. expansion, 1819–1853: Florida, Texas, Oregon, and the Mexican Cession', unitedStates, 0.14)
    .territory('haiti', 'Haiti, independent 1804', haiti, 0.5)
    .territory('mexico', 'Mexico, independent 1821 (borders after 1853)', mexico, 0.3)
    .territory('centralAmerica', 'Central America, independent 1821', mexico, 0.2)
    .territory('granColombia', 'Gran Colombia, 1819–1831 (modern borders)', granColombia, 0.32)
    .territory('peruRepublic', 'Peru, independent 1821 (modern borders)', southern, 0.24)
    .territory('bolivia', 'Bolivia, independent 1825 (modern borders)', southern, 0.18)
    .territory('chile', 'Chile, independent 1818 (modern borders)', southern, 0.3)
    .territory('argentina', 'Río de la Plata, independent 1816 (modern Argentina)', southern, 0.24)
    .territory('paraguayUruguay', 'Paraguay, independent 1811, and Uruguay, 1828', southern, 0.18)
    .territory('brazilEmpire', 'Empire of Brazil, 1822–1889 (modern borders)', brazil, 0.24)
    .territory('napoleonicFrance', 'French Empire at its greatest extent, 1812', napoleon, 0.36)
    .territory('napoleonicAllies', 'French satellites and allies, 1812 (Spain contested)', napoleon, 0.18)
    .line('us-transcontinental-railroad', 'First U.S. transcontinental railroad, 1869', rail, [
      [-95.95, 41.26], [-98.3, 40.9], [-100.8, 41.1], [-103, 41.15], [-104.8, 41.14], [-105.6, 41.3],
      [-107.2, 41.8], [-109.2, 41.6], [-111, 41.27], [-112, 41.25], [-112.55, 41.62], [-114, 41.3],
      [-115.8, 40.85], [-117.7, 40.97], [-119.8, 39.5], [-120.3, 39.3], [-121.5, 38.6],
    ], { width: 2.8, glow: true })
    .line('trans-siberian-1904', 'Trans-Siberian Railway by way of Manchuria, 1904', rail, [
      [37.62, 55.76], [45, 53.2], [50.15, 53.2], [56, 54.75], [61.4, 55.16], [65.3, 55.45],
      [73.37, 54.99], [82.92, 55.03], [92.87, 56.01], [98, 55.9], [104.28, 52.29], [104.6, 51.6],
      [107.6, 51.83], [113.5, 52.03], [117.4, 49.6], [123.9, 47.3], [126.6, 45.75], [131.1, 44.4],
      [131.95, 43.35],
    ], { width: 2.8, glow: true })
    .line('suez-canal', 'Suez Canal, 1869', canal, SUEZ_CANAL, { width: 4, glow: true })
    .line('panama-canal', 'Panama Canal, 1914', canal, PANAMA_CANAL, { width: 4, glow: true })
    .label('region', [-82.6, 37.4], 'UNITED STATES\nIndependence 1776', unitedStates)
    .label('region', [-99, 44.8], 'LOUISIANA PURCHASE\n1803', unitedStates)
    .label('region', [-114.4, 37.6], 'WESTWARD EXPANSION\n1819–1853', unitedStates)
    .label('region', [-73, 18.4], 'HAITI\nIndependent 1804', haiti)
    .label('region', [-102.6, 24.8], 'MEXICO\nIndependent 1821', mexico)
    .label('place', [-86.4, 14.4], 'Central America · 1821', mexico)
    .label('region', [-70.6, 5], 'GRAN COLOMBIA\n1819–1831', granColombia)
    .label('region', [-75.4, -9.4], 'PERU\nIndependent 1821', southern)
    .label('place', [-64.6, -17], 'Bolivia · 1825', southern)
    .label('region', [-70.8, -29], 'CHILE\nIndependent 1818', southern)
    .label('region', [-64.6, -35], 'RÍO DE LA PLATA\nIndependent 1816', southern)
    .label('place', [-58.2, -23.2], 'Paraguay · 1811', southern)
    .label('place', [-56, -32.8], 'Uruguay · 1828', southern)
    .label('region', [-51.6, -10.6], 'EMPIRE OF BRAZIL\n1822–1889', brazil)
    .label('region', [2.4, 47], 'NAPOLEONIC EMPIRE\nGreatest extent, 1812', napoleon)
    .label('place', [20.6, 52.1], 'Duchy of Warsaw', napoleon)
    .label('place', [-112.55, 41.62], 'Promontory Summit', rail)
    .label('line', [-105, 42.4], 'TRANSCONTINENTAL RAILROAD\n1869', rail)
    .label('line', [86, 56.4], 'TRANS-SIBERIAN RAILWAY\nBegun 1891', rail)
    .site({ name: 'SUEZ CANAL', at: [32.4, 30.6], note: 'Opened 1869' }, canal, 90, 'line')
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
    .territory('indiaPakistan', 'India and Pakistan, 1947 (East Pakistan became Bangladesh in 1971)', asia, 0.32)
    .territory('burmaCeylon', 'Burma and Ceylon, 1948', asia, 0.26)
    .territory('philippines', 'Philippines, 1946', asia, 0.26)
    .territory('indonesia', 'Indonesia, proclaimed 1945 and recognized 1949', asia, 0.32)
    .territory('indochina', 'Vietnam, Laos, and Cambodia, 1945–1954', asia, 0.32)
    .territory('africa1950s', 'African independence, 1951–1958', early, 0.28)
    .territory('africa1960', 'Year of Africa: 17 nations, 1960', year1960, 0.32)
    .territory('africa1960s', 'African independence, 1961–1968', sixties, 0.24)
    .territory('africaLusophone', 'Former Portuguese colonies, 1974–1975', lusophone, 0.34)
    .territory('africaSouthern', 'Zimbabwe, 1980, and Namibia, 1990', southern, 0.26)
    .territory('southAfrica', 'South Africa: end of apartheid, 1994', southern, 0.38)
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
    .label('region', [79, 22.6], 'INDIA\n1947', asia)
    .label('region', [68.6, 29.4], 'PAKISTAN\n1947', asia)
    .label('place', [90.2, 24], 'East Pakistan (Bangladesh, 1971)', asia)
    .label('place', [96, 21.4], 'Burma · 1948', asia)
    .label('place', [80.7, 7.6], 'Ceylon · 1948', asia)
    .label('place', [122.6, 12], 'Philippines · 1946', asia)
    .label('region', [113.6, -1.2], 'INDONESIA\n1945–1949', asia)
    .label('region', [106.4, 15.4], 'VIETNAM\n1945–1954', asia)
    .label('region', [-1.2, 7.8], 'GHANA\n1957', early)
    .label('place', [17.6, 27], 'Libya · 1951', early)
    .label('place', [30, 15.4], 'Sudan · 1956', early)
    .label('region', [9, 17.6], 'YEAR OF AFRICA\n17 nations, 1960', year1960)
    .label('place', [8, 9.4], 'Nigeria · 1960', year1960)
    .label('place', [23.4, -3], 'DR Congo · 1960', year1960)
    .label('place', [2.6, 28.4], 'Algeria · 1962', sixties)
    .label('place', [37.8, 0.6], 'Kenya · 1963', sixties)
    .label('region', [17.8, -12.4], 'ANGOLA\n1975', lusophone)
    .label('region', [38.4, -14.2], 'MOZAMBIQUE\n1975', lusophone)
    .label('place', [29.8, -19], 'Zimbabwe · 1980', southern)
    .label('place', [17, -21.8], 'Namibia · 1990', southern)
    .label('region', [23.6, -30.6], 'SOUTH AFRICA\nFirst democratic vote, 1994', southern);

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

const overlayCache = new Map<HistoricalOverlayId, HistoricalOverlayGeoJSON>();

function getOverlayGeoJSON(id: HistoricalOverlayId): HistoricalOverlayGeoJSON {
  let built = overlayCache.get(id);
  if (!built) {
    built = OVERLAY_BUILDERS[id]();
    overlayCache.set(id, built);
  }
  return built;
}

const MIN_OPACITY_SCALE = 0.25;
const MAX_OPACITY_SCALE = 1.4;

/** Copies features with scaled opacity. The originals stay in `overlayCache`. */
function scaleOpacity<G extends Polygon | LineString>(
  features: Feature<G>[],
  scale: number
): Feature<G>[] {
  if (scale === 1) return features;
  return features.map((feature) => ({
    ...feature,
    properties: {
      ...feature.properties,
      opacity: Math.min(1, (feature.properties?.opacity ?? 1) * scale),
    },
  }));
}

/**
 * Merges the active overlays into one set of map sources.
 *
 * `opacityScale` multiplies the opacity of polygons and lines, within 0.25–1.4.
 */
export function buildCombinedHistoricalOverlaysGeoJSON(
  activeIds: HistoricalOverlayId[],
  opacityScale = 1
): HistoricalOverlayGeoJSON {
  const parts = [...new Set(activeIds)].map(getOverlayGeoJSON);
  const scale = Math.max(MIN_OPACITY_SCALE, Math.min(MAX_OPACITY_SCALE, opacityScale));
  return {
    polygons: {
      type: 'FeatureCollection',
      features: scaleOpacity(parts.flatMap((p) => p.polygons.features), scale),
    },
    lines: {
      type: 'FeatureCollection',
      features: scaleOpacity(parts.flatMap((p) => p.lines.features), scale),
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
