import type { Feature, FeatureCollection, LineString, Polygon } from 'geojson';

/* ============================================================================
 * 1. JOHNNY HARRIS–STYLE TREATY OF TORDESILLAS (1494) & ZARAGOZA (1529) BORDER
 * ========================================================================== */

export const TORDESILLAS_LNG = -46.6167; // 46°37′W (370 leagues west of Cape Verde)
export const ZARAGOZA_LNG = 142.0;       // 142°00′E (1529 Pacific Antimeridian accord)

export interface TordesillasCalloutSpec {
  id: string;
  lng: number;
  lat: number;
  side: 'spain' | 'portugal' | 'center';
  kicker: string;
  title: string;
  subtitle: string;
}

export const TORDESILLAS_CALLOUTS: TordesillasCalloutSpec[] = [
  {
    id: 'tord-spain-west',
    lng: -68.5,
    lat: 21.5,
    side: 'spain',
    kicker: '◀ WEST OF 46°37′W',
    title: 'SPAIN’S HEMISPHERE',
    subtitle: 'Crown of Castile claims the Americas',
  },
  {
    id: 'tord-portugal-east',
    lng: -25.5,
    lat: 21.5,
    side: 'portugal',
    kicker: 'EAST OF 46°37′W ▶',
    title: 'PORTUGAL’S HEMISPHERE',
    subtitle: 'Africa, Indian Ocean & Spice Route',
  },
  {
    id: 'tord-meridian-seal',
    lng: TORDESILLAS_LNG,
    lat: 5.5,
    side: 'center',
    kicker: 'JUNE 7, 1494 · PAPAL & ROYAL ACCORD',
    title: 'TREATY OF TORDESILLAS BORDER',
    subtitle: '370 leagues west of the Cape Verde Islands',
  },
  {
    id: 'tord-brazil-slice',
    lng: -36.0,
    lat: -13.5,
    side: 'portugal',
    kicker: 'GEOPOLITICAL CONSEQUENCE (1500) ▶',
    title: 'PORTUGUESE BRAZIL',
    subtitle: 'Meridian slices South America’s eastern bulge into Portugal’s sphere',
  },
  {
    id: 'tord-zaragoza-pacific',
    lng: ZARAGOZA_LNG,
    lat: 12.0,
    side: 'center',
    kicker: 'APRIL 22, 1529 · PACIFIC ANTIMERIDIAN',
    title: 'TREATY OF ZARAGOZA (142°E)',
    subtitle: 'Completes the global partition across Asia & the Moluccas',
  },
];

function buildSubdividedBandPolygon(
  westLng: number,
  eastLng: number,
  minLat: number,
  maxLat: number,
  color: string,
  opacity: number
): Feature<Polygon> {
  const ring: [number, number][] = [];
  const latStep = 3;
  const lngStep = 5;

  // West edge: south -> north
  for (let lat = minLat; lat <= maxLat; lat += latStep) {
    ring.push([westLng, lat]);
  }
  ring.push([westLng, maxLat]);

  // North edge: west -> east
  for (let lng = westLng + lngStep; lng < eastLng; lng += lngStep) {
    ring.push([lng, maxLat]);
  }
  ring.push([eastLng, maxLat]);

  // East edge: north -> south
  for (let lat = maxLat; lat >= minLat; lat -= latStep) {
    ring.push([eastLng, lat]);
  }
  ring.push([eastLng, minLat]);

  // South edge: east -> west
  for (let lng = eastLng - lngStep; lng > westLng; lng -= lngStep) {
    ring.push([lng, minLat]);
  }
  ring.push([westLng, minLat]);

  return {
    type: 'Feature',
    properties: { color, opacity },
    geometry: { type: 'Polygon', coordinates: [ring] },
  };
}

function buildMeridianLine(
  lng: number,
  minLat: number,
  maxLat: number,
  props: Record<string, unknown>
): Feature<LineString> {
  const coords: [number, number][] = [];
  for (let lat = minLat; lat <= maxLat; lat += 2) {
    coords.push([lng, lat]);
  }
  return {
    type: 'Feature',
    properties: props,
    geometry: { type: 'LineString', coordinates: coords },
  };
}

export function buildTordesillasDivisionGeoJSON(): {
  bands: FeatureCollection<Polygon>;
  lines: FeatureCollection<LineString>;
} {
  const minLat = -58;
  const maxLat = 68;
  const spainGold = '#F4C430';
  const portugalEmerald = '#10B981';

  const bandFeatures: Feature<Polygon>[] = [
    // Atlantic 1494 Tordesillas Graduated Johnny Harris Edge-Shading Bands
    buildSubdividedBandPolygon(-110, TORDESILLAS_LNG, minLat, maxLat, spainGold, 0.055),
    buildSubdividedBandPolygon(-54.5, TORDESILLAS_LNG, minLat, maxLat, spainGold, 0.12),
    buildSubdividedBandPolygon(-49.2, TORDESILLAS_LNG, minLat, maxLat, spainGold, 0.24),
    buildSubdividedBandPolygon(-47.5, TORDESILLAS_LNG, minLat, maxLat, spainGold, 0.36),

    buildSubdividedBandPolygon(TORDESILLAS_LNG, -45.7, minLat, maxLat, portugalEmerald, 0.36),
    buildSubdividedBandPolygon(TORDESILLAS_LNG, -44.0, minLat, maxLat, portugalEmerald, 0.24),
    buildSubdividedBandPolygon(TORDESILLAS_LNG, -38.7, minLat, maxLat, portugalEmerald, 0.12),
    buildSubdividedBandPolygon(TORDESILLAS_LNG, 22.0, minLat, maxLat, portugalEmerald, 0.055),

    // Pacific 1529 Zaragoza Companion Antimeridian Edge-Shading Bands (142°E)
    buildSubdividedBandPolygon(136.5, ZARAGOZA_LNG, -45, 52, portugalEmerald, 0.14),
    buildSubdividedBandPolygon(140.4, ZARAGOZA_LNG, -45, 52, portugalEmerald, 0.28),
    buildSubdividedBandPolygon(ZARAGOZA_LNG, 143.6, -45, 52, spainGold, 0.28),
    buildSubdividedBandPolygon(ZARAGOZA_LNG, 147.5, -45, 52, spainGold, 0.14),
  ];

  const lineFeatures: Feature<LineString>[] = [
    // Center seam lines (rendered with dark casing + bright dashed ivory frontier)
    buildMeridianLine(TORDESILLAS_LNG, minLat, maxLat, { kind: 'seam' }),
    buildMeridianLine(ZARAGOZA_LNG, -45, 52, { kind: 'seam' }),

    // Parallel imperial trim hairlines flanking the seam
    buildMeridianLine(TORDESILLAS_LNG - 0.32, minLat, maxLat, {
      kind: 'trim',
      color: spainGold,
    }),
    buildMeridianLine(TORDESILLAS_LNG + 0.32, minLat, maxLat, {
      kind: 'trim',
      color: portugalEmerald,
    }),
    buildMeridianLine(ZARAGOZA_LNG - 0.32, -45, 52, {
      kind: 'trim',
      color: portugalEmerald,
    }),
    buildMeridianLine(ZARAGOZA_LNG + 0.32, -45, 52, {
      kind: 'trim',
      color: spainGold,
    }),
  ];

  return {
    bands: { type: 'FeatureCollection', features: bandFeatures },
    lines: { type: 'FeatureCollection', features: lineFeatures },
  };
}

/* ============================================================================
 * 2. CONQUEST OF HISPANIOLA (AYITI / QUISQUEYA) OVER-THE-ISLAND INFOGRAPHIC
 * ========================================================================== */

export interface HispaniolaCacicazgoSpec {
  id: string;
  name: string;
  cacique: string;
  color: string;
  labelCoord: [number, number];
  polygon: [number, number][];
}

/** Approximate territorial divisions of the 5 sovereign Taíno Cacicazgos of Ayiti (1492) */
export const HISPANIOLA_CACICAZGOS: HispaniolaCacicazgoSpec[] = [
  {
    id: 'cacicazgo-marien',
    name: 'MARIÉN',
    cacique: 'Cacique Guacanagaríx',
    color: '#5CE1E6',
    labelCoord: [-72.42, 19.62],
    polygon: [
      [-73.42, 19.62],
      [-72.78, 19.95],
      [-71.75, 19.88],
      [-71.22, 19.88],
      [-71.35, 19.35],
      [-72.25, 19.18],
      [-72.82, 19.38],
      [-73.42, 19.62],
    ],
  },
  {
    id: 'cacicazgo-magua',
    name: 'MAGUÁ',
    cacique: 'Cacique Guarionex',
    color: '#F4C430',
    labelCoord: [-70.18, 19.42],
    polygon: [
      [-71.22, 19.88],
      [-70.62, 19.82],
      [-69.88, 19.65],
      [-69.18, 19.28],
      [-69.62, 18.95],
      [-70.48, 19.02],
      [-71.35, 19.35],
      [-71.22, 19.88],
    ],
  },
  {
    id: 'cacicazgo-maguana',
    name: 'MAGUANA',
    cacique: 'Cacique Caonabo',
    color: '#FF7B39',
    labelCoord: [-71.18, 18.82],
    polygon: [
      [-72.25, 19.18],
      [-71.35, 19.35],
      [-70.48, 19.02],
      [-70.25, 18.42],
      [-71.05, 18.22],
      [-71.62, 17.68],
      [-71.88, 18.35],
      [-72.25, 19.18],
    ],
  },
  {
    id: 'cacicazgo-jaragua',
    name: 'JARAGUA',
    cacique: 'Bohechío & Queen Anacaona',
    color: '#C084FC',
    labelCoord: [-73.15, 18.38],
    polygon: [
      [-74.45, 18.48],
      [-73.55, 18.62],
      [-72.82, 19.38],
      [-72.25, 19.18],
      [-71.88, 18.35],
      [-71.62, 17.68],
      [-72.65, 18.18],
      [-73.92, 18.05],
      [-74.45, 18.48],
    ],
  },
  {
    id: 'cacicazgo-higuey',
    name: 'HIGÜEY',
    cacique: 'Cacique Cotubanamá',
    color: '#8AC926',
    labelCoord: [-68.92, 18.65],
    polygon: [
      [-70.48, 19.02],
      [-69.62, 18.95],
      [-68.62, 18.95],
      [-68.35, 18.58],
      [-68.68, 18.15],
      [-69.89, 18.42],
      [-70.25, 18.42],
      [-70.48, 19.02],
    ],
  },
];

export interface HispaniolaHotspot {
  id: string;
  lng: number;
  lat: number;
  year: string;
  shortTitle: string;
  headline: string;
  statBadge: string;
  color: string;
  detail: string;
  offsetPx: [number, number];
  zoomTarget: { zoom: number; pitch: number; bearing: number };
}

export const HISPANIOLA_INFOGRAPHIC_HOTSPOTS: HispaniolaHotspot[] = [
  {
    id: 'hisp-la-isabela',
    lng: -71.08,
    lat: 19.89,
    year: 'JAN 1494',
    shortTitle: '1. La Isabela',
    headline: 'First Permanent European Town in the Americas',
    statBadge: '17 Ships · 1,200 Men',
    color: '#F4C430',
    detail:
      'Founded by Columbus after finding La Navidad burned. Epidemics, hurricane damage, and noble mutinies against manual labor led to its abandonment by 1498.',
    offsetPx: [-96, -58],
    zoomTarget: { zoom: 9.2, pitch: 60, bearing: -14 },
  },
  {
    id: 'hisp-cibao-gold',
    lng: -70.79,
    lat: 19.33,
    year: '1494–1500',
    shortTitle: '2. Cibao Gold Quotas',
    headline: 'Fort Santo Tomás & The Hawk’s-Bell Tribute Terror',
    statBadge: '90-Day Gold Quota',
    color: '#FF3B30',
    detail:
      'Every Taíno age 14+ in the Cibao goldfields had to fill a Flanders hawk’s bell with gold dust every 3 months and wear a stamped copper token—or suffer severed hands.',
    offsetPx: [-152, -4],
    zoomTarget: { zoom: 9.0, pitch: 62, bearing: 16 },
  },
  {
    id: 'hisp-vega-real',
    lng: -70.52,
    lat: 19.22,
    year: 'MAR 1495',
    shortTitle: '3. Battle of Vega Real',
    headline: 'Armored Cavalry, Arquebuses & War Mastiffs',
    statBadge: 'Cacique Guarionex',
    color: '#FF6B6B',
    detail:
      'Columbus and Alonso de Ojeda unleash 20 armored cavalrymen and 20 attack mastiffs on Indigenous confederates gathered in the Vega Real, shattering open-field resistance.',
    offsetPx: [84, -64],
    zoomTarget: { zoom: 9.1, pitch: 60, bearing: -20 },
  },
  {
    id: 'hisp-jaragua-massacre',
    lng: -72.53,
    lat: 18.52,
    year: '1503',
    shortTitle: '4. Jaragua Massacre',
    headline: 'Treachery Against Queen Anacaona & 80 Caciques',
    statBadge: '80 Caciques Burned',
    color: '#C084FC',
    detail:
      'During a diplomatic reception hosted by Queen Anacaona in Jaragua, Gov. Nicolás de Ovando signals troops to bar and torch the royal caney, burning 80 chiefs alive before hanging Anacaona.',
    offsetPx: [-96, 56],
    zoomTarget: { zoom: 8.8, pitch: 58, bearing: 12 },
  },
  {
    id: 'hisp-santo-domingo',
    lng: -69.89,
    lat: 18.47,
    year: '1502–1519',
    shortTitle: '5. Santo Domingo & Encomiendas',
    headline: 'First Imperial Capital, Montesinos (1511) & Enriquillo',
    statBadge: '26,334 Left by 1514',
    color: '#5CE1E6',
    detail:
      'Headquarters of Ovando’s encomienda grants and early sugar mills. Here Fray Antonio de Montesinos preached his 1511 human-rights sermon, while Cacique Enriquillo waged guerrilla war (1519–1533) in the Bahoruco mountains.',
    offsetPx: [24, 62],
    zoomTarget: { zoom: 9.3, pitch: 60, bearing: -8 },
  },
  {
    id: 'hisp-higuey-war',
    lng: -68.72,
    lat: 18.62,
    year: '1502–1504',
    shortTitle: '6. Higüey Resistance',
    headline: 'Cacique Cotubanamá’s Final Eastern Campaign',
    statBadge: 'Last Free Cacicazgo',
    color: '#8AC926',
    detail:
      'Sparked after a Spanish mastiff killed a Taíno chief at Saona, Cotubanamá led fierce guerrilla resistance across Higüey before capture by Juan de Esquivel and Juan Ponce de León.',
    offsetPx: [68, -62],
    zoomTarget: { zoom: 8.9, pitch: 58, bearing: -24 },
  },
];

export const HISPANIOLA_DEMOGRAPHIC_BARS = [
  { year: '1492', label: 'Pre-Contact Ayiti', pop: '~500K–1M+', pct: 100, color: '#5CE1E6' },
  { year: '1508', label: 'Ovando Census', pop: '60,000', pct: 12, color: '#F4C430' },
  { year: '1514', label: 'Encomienda Roll', pop: '26,334', pct: 5.3, color: '#FF7B39' },
  { year: '1519', label: 'Post-Smallpox', pop: '< 3,000', pct: 1.2, color: '#FF3B30' },
];

export function buildHispaniolaCacicazgosGeoJSON(): {
  polygons: FeatureCollection<Polygon>;
  labels: FeatureCollection;
} {
  const polyFeatures: Feature<Polygon>[] = HISPANIOLA_CACICAZGOS.map((c) => ({
    type: 'Feature',
    properties: {
      id: c.id,
      name: c.name,
      cacique: c.cacique,
      color: c.color,
    },
    geometry: {
      type: 'Polygon',
      coordinates: [c.polygon],
    },
  }));

  const labelFeatures = HISPANIOLA_CACICAZGOS.map((c) => ({
    type: 'Feature' as const,
    properties: {
      label: `${c.name}\n(${c.cacique})`,
      color: c.color,
    },
    geometry: {
      type: 'Point' as const,
      coordinates: c.labelCoord,
    },
  }));

  return {
    polygons: { type: 'FeatureCollection', features: polyFeatures },
    labels: { type: 'FeatureCollection', features: labelFeatures },
  };
}

/* ============================================================================
 * 3. TRAIL OF TEARS (1830–1842) — FIVE SOUTHEASTERN HOMELAND ORIGIN POLYGONS
 *    Shows visually WHERE the ~60,000 captives were seized from across the South
 * ========================================================================== */

export interface RemovalHomelandSpec {
  id: string;
  nation: string;
  removedCount: string;
  originNote: string;
  color: string;
  labelCoord: [number, number];
  polygon: [number, number][];
}

export const FIVE_TRIBES_HOMELANDS: RemovalHomelandSpec[] = [
  {
    id: 'homeland-cherokee',
    nation: 'CHEROKEE HOMELAND',
    removedCount: '~16,000 Removed (1838–39)',
    originNote: 'N. Georgia, E. Tennessee, W. NC & NE Alabama',
    color: '#FF6B6B',
    labelCoord: [-84.4, 34.95],
    polygon: [
      [-86.1, 35.4],
      [-84.8, 35.85],
      [-83.2, 35.65],
      [-82.7, 34.85],
      [-83.8, 34.15],
      [-85.3, 34.1],
      [-86.2, 34.65],
      [-86.1, 35.4],
    ],
  },
  {
    id: 'homeland-creek',
    nation: 'MUSCOGEE (CREEK)',
    removedCount: '~20,000 Removed (1834–37)',
    originNote: 'Central & Eastern Alabama / W. Georgia',
    color: '#F4C430',
    labelCoord: [-86.0, 32.75],
    polygon: [
      [-87.1, 33.9],
      [-85.3, 34.0],
      [-84.5, 33.0],
      [-85.0, 31.4],
      [-86.9, 31.3],
      [-87.4, 32.5],
      [-87.1, 33.9],
    ],
  },
  {
    id: 'homeland-choctaw',
    nation: 'CHOCTAW HOMELAND',
    removedCount: '~17,000 Removed (1831–33)',
    originNote: 'Central & Southern Mississippi (Nanih Waiya)',
    color: '#5CE1E6',
    labelCoord: [-89.2, 32.45],
    polygon: [
      [-90.9, 33.2],
      [-88.3, 33.4],
      [-87.9, 31.6],
      [-89.5, 31.1],
      [-91.1, 31.5],
      [-91.0, 32.5],
      [-90.9, 33.2],
    ],
  },
  {
    id: 'homeland-chickasaw',
    nation: 'CHICKASAW HOMELAND',
    removedCount: '~6,000 Removed (1837–38)',
    originNote: 'Northern Mississippi & Western Tennessee',
    color: '#C084FC',
    labelCoord: [-88.95, 34.65],
    polygon: [
      [-90.2, 35.5],
      [-88.1, 35.5],
      [-87.9, 33.6],
      [-89.8, 33.5],
      [-90.3, 34.5],
      [-90.2, 35.5],
    ],
  },
  {
    id: 'homeland-seminole',
    nation: 'SEMINOLE HOMELAND',
    removedCount: '~4,000 Captured (1835–42)',
    originNote: 'Florida Interior, Swamps & Everglades',
    color: '#8AC926',
    labelCoord: [-81.45, 27.95],
    polygon: [
      [-82.7, 29.8],
      [-81.1, 29.5],
      [-80.2, 27.2],
      [-80.6, 25.4],
      [-81.9, 26.2],
      [-82.7, 28.0],
      [-82.7, 29.8],
    ],
  },
];

export function buildFiveTribesHomelandsGeoJSON(): {
  polygons: FeatureCollection<Polygon>;
  labels: FeatureCollection;
} {
  const polyFeatures: Feature<Polygon>[] = FIVE_TRIBES_HOMELANDS.map((h) => ({
    type: 'Feature',
    properties: {
      id: h.id,
      nation: h.nation,
      removedCount: h.removedCount,
      color: h.color,
    },
    geometry: {
      type: 'Polygon',
      coordinates: [h.polygon],
    },
  }));

  const labelFeatures = FIVE_TRIBES_HOMELANDS.map((h) => ({
    type: 'Feature' as const,
    properties: {
      label: `${h.nation}\n${h.removedCount}`,
      color: h.color,
    },
    geometry: {
      type: 'Point' as const,
      coordinates: h.labelCoord,
    },
  }));

  return {
    polygons: { type: 'FeatureCollection', features: polyFeatures },
    labels: { type: 'FeatureCollection', features: labelFeatures },
  };
}

/* ============================================================================
 * 4. AZTEC EMPIRE (1428–1521) & INCA TAWANTINSUYU (1438–1533) MUSEUM TERRITORIES
 * ========================================================================== */

export function buildAztecEmpireGeoJSON(): {
  polygons: FeatureCollection<Polygon>;
  labels: FeatureCollection;
} {
  const polygons: Feature<Polygon>[] = [
    {
      type: 'Feature',
      properties: { name: 'PURÉPECHA (TARASCAN) EMPIRE', color: '#22C55E' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-103.85, 20.35],
            [-102.6, 20.85],
            [-101.2, 20.75],
            [-100.35, 20.25],
            [-100.45, 19.4],
            [-100.85, 18.45],
            [-101.45, 17.85],
            [-102.35, 17.95],
            [-103.55, 18.65],
            [-103.95, 19.45],
            [-103.85, 20.35],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { name: 'AZTEC TRIPLE ALLIANCE', color: '#F4C430' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-100.35, 20.25],
            [-99.1, 21.35],
            [-97.6, 21.15],
            [-96.7, 20.1],
            [-95.7, 18.75],
            [-94.4, 17.85],
            [-95.2, 16.0],
            [-97.8, 15.8],
            [-100.3, 16.9],
            [-100.85, 18.45],
            [-100.45, 19.4],
            [-100.35, 20.25],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { name: 'INDEPENDENT TLAXCALA', color: '#5CE1E6' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-98.6, 19.65],
            [-97.85, 19.65],
            [-97.85, 19.15],
            [-98.55, 19.15],
            [-98.6, 19.65],
          ],
        ],
      },
    },
  ];

  const labels = [
    {
      type: 'Feature' as const,
      properties: {
        label: 'PURÉPECHA (TARASCAN) EMPIRE\nTzintzuntzan · Unconquered Rival',
        color: '#4ADE80',
      },
      geometry: { type: 'Point' as const, coordinates: [-102.15, 19.65] },
    },
    {
      type: 'Feature' as const,
      properties: {
        label: 'AZTEC TRIPLE ALLIANCE\nTenochtitlan · 38 Provinces',
        color: '#F4C430',
      },
      geometry: { type: 'Point' as const, coordinates: [-98.55, 17.85] },
    },
    {
      type: 'Feature' as const,
      properties: { label: 'TLAXCALA\n(Independent Rival)', color: '#5CE1E6' },
      geometry: { type: 'Point' as const, coordinates: [-98.22, 19.4] },
    },
  ];

  return {
    polygons: { type: 'FeatureCollection', features: polygons },
    labels: { type: 'FeatureCollection', features: labels },
  };
}

export function buildIncaTawantinsuyuGeoJSON(): {
  polygons: FeatureCollection<Polygon>;
  labels: FeatureCollection;
} {
  const suyus: { name: string; sub: string; color: string; labelCoord: [number, number]; poly: [number, number][] }[] = [
    {
      name: 'CHINCHAYSUYU',
      sub: 'North Quarter (Quito ➔ Cajamarca)',
      color: '#F4C430',
      labelCoord: [-78.2, -5.2],
      poly: [
        [-78.0, 1.4],
        [-77.2, -0.5],
        [-76.8, -5.0],
        [-74.5, -10.5],
        [-72.0, -13.5],
        [-75.5, -13.8],
        [-78.5, -9.0],
        [-81.2, -4.8],
        [-80.2, -1.0],
        [-78.0, 1.4],
      ],
    },
    {
      name: 'ANTISUYU',
      sub: 'East Quarter (Amazon Cloud Forest)',
      color: '#8AC926',
      labelCoord: [-71.5, -11.5],
      poly: [
        [-74.5, -10.5],
        [-71.2, -9.8],
        [-69.0, -12.8],
        [-70.5, -14.2],
        [-72.0, -13.5],
        [-74.5, -10.5],
      ],
    },
    {
      name: 'KUNTISUYU',
      sub: 'West Quarter (Cusco ➔ Pacific Coast)',
      color: '#5CE1E6',
      labelCoord: [-73.2, -15.6],
      poly: [
        [-72.0, -13.5],
        [-70.6, -16.8],
        [-73.0, -17.0],
        [-75.5, -15.2],
        [-75.5, -13.8],
        [-72.0, -13.5],
      ],
    },
    {
      name: 'QULLASUYU',
      sub: 'South Quarter (Titicaca, Potosí ➔ Chile)',
      color: '#FF7B39',
      labelCoord: [-68.2, -21.5],
      poly: [
        [-72.0, -13.5],
        [-68.0, -15.2],
        [-64.5, -19.5],
        [-65.8, -26.0],
        [-69.5, -33.5],
        [-71.6, -33.2],
        [-70.8, -24.5],
        [-70.6, -16.8],
        [-72.0, -13.5],
      ],
    },
  ];

  return {
    polygons: {
      type: 'FeatureCollection',
      features: suyus.map((s) => ({
        type: 'Feature',
        properties: { name: s.name, color: s.color },
        geometry: { type: 'Polygon', coordinates: [s.poly] },
      })),
    },
    labels: {
      type: 'FeatureCollection',
      features: suyus.map((s) => ({
        type: 'Feature' as const,
        properties: { label: `${s.name}\n${s.sub}`, color: s.color },
        geometry: { type: 'Point' as const, coordinates: s.labelCoord },
      })),
    },
  };
}

/* ============================================================================
 * 5. GLOBAL WIND BELTS & OCEAN GYRES (WHY HISTORICAL FLEETS SAILED THOSE LOOPS)
 * ========================================================================== */

export function buildGlobalWindGyresGeoJSON(): {
  lines: FeatureCollection<LineString>;
  labels: FeatureCollection;
} {
  const streams: {
    name: string;
    labelCoord: [number, number];
    color: string;
    coords: [number, number][];
  }[] = [
    {
      name: '◀ NE TRADE WINDS (WESTBOUND HIGHWAY)',
      labelCoord: [-38, 19.5],
      color: '#5CE1E6',
      coords: [
        [-16, 26],
        [-26, 22.5],
        [-38, 19.5],
        [-52, 17.5],
        [-64, 16.5],
      ],
    },
    {
      name: 'NORTH ATLANTIC WESTERLIES (VOLTA DO MAR) ▶',
      labelCoord: [-36, 40.5],
      color: '#60A5FA',
      coords: [
        [-64, 37.5],
        [-50, 40.5],
        [-36, 41.5],
        [-22, 39.5],
        [-11, 37.5],
      ],
    },
    {
      name: 'GULF STREAM CURRENT ↗',
      labelCoord: [-75, 31.5],
      color: '#34D399',
      coords: [
        [-82, 24.5],
        [-79.5, 27.5],
        [-76.5, 31.5],
        [-71.5, 35.5],
        [-64, 37.5],
      ],
    },
    {
      name: '◀ PACIFIC N. EQUATORIAL (MANILA OUTBOUND)',
      labelCoord: [-145, 13.5],
      color: '#5CE1E6',
      coords: [
        [-106, 16.5],
        [-125, 14.5],
        [-145, 13.5],
        [-168, 13.5],
        [170, 13.8],
        [145, 14.0],
        [128, 13.5],
      ],
    },
    {
      name: 'KUROSHIO & N. PACIFIC RETURN ▶',
      labelCoord: [-155, 40.5],
      color: '#60A5FA',
      coords: [
        [130, 26],
        [145, 36],
        [170, 41],
        [-165, 42],
        [-140, 40],
        [-125, 34],
      ],
    },
    {
      name: 'HUMBOLDT (PERU) CURRENT ↑',
      labelCoord: [-78.5, -18],
      color: '#34D399',
      coords: [
        [-75, -36],
        [-74.5, -26],
        [-76.5, -18],
        [-80.5, -9],
        [-84, -2],
      ],
    },
  ];

  // Split any stream that crosses the antimeridian (±180°) cleanly
  const lineFeatures: Feature<LineString>[] = [];
  for (const st of streams) {
    let seg: [number, number][] = [st.coords[0]];
    for (let i = 1; i < st.coords.length; i++) {
      const prev = st.coords[i - 1];
      const cur = st.coords[i];
      if (Math.abs(cur[0] - prev[0]) > 180) {
        if (seg.length >= 2) {
          lineFeatures.push({
            type: 'Feature',
            properties: { color: st.color },
            geometry: { type: 'LineString', coordinates: seg },
          });
        }
        seg = [cur];
      } else {
        seg.push(cur);
      }
    }
    if (seg.length >= 2) {
      lineFeatures.push({
        type: 'Feature',
        properties: { color: st.color },
        geometry: { type: 'LineString', coordinates: seg },
      });
    }
  }

  return {
    lines: { type: 'FeatureCollection', features: lineFeatures },
    labels: {
      type: 'FeatureCollection',
      features: streams.map((s) => ({
        type: 'Feature' as const,
        properties: { label: s.name, color: s.color },
        geometry: { type: 'Point' as const, coordinates: s.labelCoord },
      })),
    },
  };
}
