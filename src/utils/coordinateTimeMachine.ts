import type { Feature, Polygon } from 'geojson';
import type { CustomOverlayGeoJSON } from '../components/AtlasGlobe';
import { formatAtlasYear } from '../components/SimultaneousWorldPanel';
import { CAMPAIGN_SUB_TIMELINES } from '../data/campaignSubTimelines';
import {
  buildCombinedHistoricalOverlaysGeoJSON,
  HISTORICAL_OVERLAY_META,
} from '../data/historicalMapOverlays';
import type { HistoricalOverlayId } from '../data/historicalOverlayEras';
import {
  FossilSite,
  HOMININ_SPECIES,
  HUMAN_MIGRATION_ROUTES,
  MIGRATION_ERA_META,
} from '../data/humanGenealogyData';
import { buildPaleogeographyGeoJSON, getPaleogeographyPhase } from '../data/paleogeographyData';
import { ALL_WIKI_ARCHIVE, WIKI_CATEGORY_META } from '../data/spanishAmericasWikiArchive';
import { FIVE_TRIBES_HOMELANDS, HISPANIOLA_CACICAZGOS } from '../data/spatialOverlays';
import {
  POWER_META,
  ROUTE_COLORS,
  ROUTE_CORRIDORS,
  RouteDomain,
  TIMELINE_EVENTS,
} from '../data/timelineData';
import { MAX_YEAR } from './timelineScale';
import { normalizeWikiSlug } from './wikiAutoLinker';

/* ============================================================================
 * "WHAT HAPPENED RIGHT HERE?" COORDINATE TIME MACHINE
 *
 * `queryCoordinateHistory(lng, lat, radiusKm)` returns everything in the atlas that
 * happened within the radius of a point, plus every ice sheet, land bridge, homeland, and
 * empire that covered the point itself, in chronological order.
 *
 * `buildCoordinatePinGeoJSON(lng, lat, radiusKm)` draws the pin and its radius for the
 * `customOverlayGeoJSON` prop of `AtlasGlobe`.
 *
 * This module loads the overlay geometry, so import it from a lazy panel only.
 * ========================================================================== */

export const TIME_MACHINE_RADII_KM = [250, 600, 1500] as const;
export type TimeMachineRadiusKm = (typeof TIME_MACHINE_RADII_KM)[number];

type LngLat = [lng: number, lat: number];
type YearSpan = [startYear: number, endYear: number];

export type CoordinateRecordCategory =
  | 'chapter'
  | 'route'
  | 'landmark'
  | 'stage'
  | 'origins'
  | 'dna'
  | 'territory';

export type StratumKind = 'ice' | 'land_bridge' | 'range' | 'culture' | 'homeland' | 'empire' | 'state';

export interface CoordinateRecord {
  id: string;
  category: CoordinateRecordCategory;
  /** Years sort the feed. Negative years are BCE. */
  startYear: number;
  endYear: number;
  dateLabel: string;
  title: string;
  /** Place, corridor, or kind of territory. */
  subtitle: string;
  detail: string;
  color: string;
  icon: string;
  /** Great-circle distance from the pin. 0 for a territory that covers it. */
  distanceKm: number;
  /** Compass direction from the pin, such as `NW`. Empty when the pin is on the spot. */
  direction: string;
  /** The point of this record that is closest to the pin. */
  nearest: { lng: number; lat: number };
  wikiSlug: string | null;
  /** Index into `TIMELINE_EVENTS` of the chapter that tells this story, or null. */
  chapterIndex: number | null;
  /** Campaign stage to open with the chapter. */
  stageId?: string;
  /** Set for territories. */
  stratum?: StratumKind;
}

export interface CoordinateHistory {
  lng: number;
  lat: number;
  radiusKm: number;
  /** Everything found, oldest first, territories included. */
  records: CoordinateRecord[];
  /** The territories that covered the pin itself, whatever the radius. */
  strata: CoordinateRecord[];
  counts: Record<CoordinateRecordCategory, number>;
}

/** One ancient genome. Map any DNA dataset to this shape before you pass it in. */
export interface CoordinateDnaSample {
  id: string;
  name: string;
  lng: number;
  lat: number;
  /** Negative years are BCE. */
  year: number;
  endYear?: number;
  dateLabel?: string;
  place?: string;
  summary?: string;
  color?: string;
  wikiSlug?: string | null;
}

export interface CoordinateQueryOptions {
  ancientDnaSamples?: readonly CoordinateDnaSample[];
}

/* ============================================================================
 * 1. DISTANCE ON THE SPHERE
 *    Points become unit vectors, so longitudes past ±180° need no special care.
 * ========================================================================== */

const EARTH_RADIUS_KM = 6371;
const RAD = Math.PI / 180;

type Vec = [x: number, y: number, z: number];

const toVec = (lng: number, lat: number): Vec => {
  const cosLat = Math.cos(lat * RAD);
  return [cosLat * Math.cos(lng * RAD), cosLat * Math.sin(lng * RAD), Math.sin(lat * RAD)];
};
const toLngLat = ([x, y, z]: Vec): LngLat => [
  Math.atan2(y, x) / RAD,
  Math.atan2(z, Math.hypot(x, y)) / RAD,
];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const angleBetween = (a: Vec, b: Vec) => Math.atan2(Math.hypot(...cross(a, b)), dot(a, b));

const normalizeLng = (lng: number) => ((((lng + 180) % 360) + 360) % 360) - 180;

export function haversineKm(lngA: number, latA: number, lngB: number, latB: number): number {
  const h =
    Math.sin(((latB - latA) * RAD) / 2) ** 2 +
    Math.cos(latA * RAD) * Math.cos(latB * RAD) * Math.sin(((lngB - lngA) * RAD) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The closest point to `p` on the great-circle arc from `a` to `b`. */
function closestOnArc(p: Vec, a: Vec, b: Vec): Vec {
  const normal = cross(a, b);
  const length = Math.hypot(...normal);
  if (length > 1e-12) {
    const height = dot(p, normal) / length;
    const foot = p.map((v, i) => v - (height * normal[i]) / length) as Vec;
    const footLength = Math.hypot(...foot);
    const isOnArc = dot(cross(a, foot), normal) >= 0 && dot(cross(foot, b), normal) >= 0;
    if (isOnArc && footLength > 1e-12) return foot.map((v) => v / footLength) as Vec;
  }
  return dot(p, a) >= dot(p, b) ? a : b;
}

/** The globe draws a route straight in longitude and latitude between its points. */
const MAX_STEP_DEG = 2;

/** Splits long legs the way the globe does, so distances match the line on screen. */
function toArcs(line: readonly LngLat[]): Vec[] {
  const out: Vec[] = line.length > 0 ? [toVec(...line[0])] : [];
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const [bx, by] = line[i];
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / MAX_STEP_DEG));
    for (let s = 1; s <= steps; s++) {
      out.push(toVec(ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps));
    }
  }
  return out;
}

interface Closest {
  km: number;
  at: LngLat;
}

function closestOnPath(p: Vec, path: readonly Vec[]): Closest {
  let best = path[0];
  for (let i = 1; i < path.length; i++) {
    const candidate = closestOnArc(p, path[i - 1], path[i]);
    if (dot(p, candidate) > dot(p, best)) best = candidate;
  }
  return { km: angleBetween(p, best) * EARTH_RADIUS_KM, at: toLngLat(best) };
}

/** Shortest distance from a point to a polyline, along great circles. */
export function distanceToPolylineKm(
  lng: number,
  lat: number,
  line: readonly [number, number][]
): number {
  return line.length > 0 ? closestOnPath(toVec(lng, lat), toArcs(line)).km : Infinity;
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function compassDirection(from: LngLat, to: LngLat): string {
  const dLng = (to[0] - from[0]) * RAD;
  const [latA, latB] = [from[1] * RAD, to[1] * RAD];
  const bearing = Math.atan2(
    Math.sin(dLng) * Math.cos(latB),
    Math.cos(latA) * Math.sin(latB) - Math.sin(latA) * Math.cos(latB) * Math.cos(dLng)
  );
  return COMPASS[(Math.round(bearing / (Math.PI / 4)) + 8) % 8];
}

/* ============================================================================
 * 2. POINT IN POLYGON
 * ========================================================================== */

type Rings = readonly (readonly number[][])[];

/** Even-odd ray casting over every ring, so holes count as outside. */
function ringsContain(rings: Rings, x: number, y: number): boolean {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

/** Shapes that cross the antimeridian keep longitudes past ±180°, so test those worlds too. */
const worldsOf = (lng: number) => [0, 360, -360].map((shift) => normalizeLng(lng) + shift);

export function polygonContains(rings: Rings, lng: number, lat: number): boolean {
  return worldsOf(lng).some((x) => ringsContain(rings, x, lat));
}

const KM_PER_DEGREE = EARTH_RADIUS_KM * RAD;

/** Whether an edge passes within `km` of a point. Treats the ground as flat, so keep `km` small. */
function isNearEdge(rings: Rings, lng: number, lat: number, km: number): boolean {
  const reach = km / KM_PER_DEGREE;
  const shrink = Math.cos(lat * RAD);
  return worldsOf(lng).some((x) =>
    rings.some((ring) =>
      ring.some(([bx, by], i) => {
        const [ax, ay] = ring[i === 0 ? ring.length - 1 : i - 1];
        if (Math.min(ay, by) - lat > reach || lat - Math.max(ay, by) > reach) return false;
        const [x1, y1, x2, y2] = [(ax - x) * shrink, ay - lat, (bx - x) * shrink, by - lat];
        const [dx, dy] = [x2 - x1, y2 - y1];
        const lengthSquared = dx * dx + dy * dy;
        const t = lengthSquared && Math.max(0, Math.min(1, -(x1 * dx + y1 * dy) / lengthSquared));
        return Math.hypot(x1 + t * dx, y1 + t * dy) <= reach;
      })
    )
  );
}

/* ============================================================================
 * 3. DATES
 * ========================================================================== */

const spanOf = (years: number[]): YearSpan => [Math.min(...years), Math.max(...years)];

/**
 * Reads the date labels of campaign stages and fossil sites, such as `3.3M – 1.8M BCE`,
 * `NOV 8, 1519`, `About 40,000 years ago`, and `16th to 18th centuries`. Returns null when a
 * label names no year.
 */
export function parseDateLabel(label: string): YearSpan | null {
  const text = label.replace(/(\d),(?=\d{3}(?!\d))/g, '$1');

  if (/years ago/i.test(text)) {
    const scale = /million/i.test(text) ? 1e6 : 1;
    const years = [...text.matchAll(/\d+(?:\.\d+)?/g)].map((match) => {
      const age = Number(match[0]) * scale;
      // Older ages are round numbers, so the 2,000 years since 1 CE don't change them.
      return Math.round(age >= 100000 ? -age : 2000 - age);
    });
    return years.length > 0 ? spanOf(years) : null;
  }

  const centuries = [...text.matchAll(/(\d+)(?:st|nd|rd|th)\b/g)].flatMap(([, n]) => [
    Number(n) * 100 - 99,
    Number(n) * 100,
  ]);
  if (centuries.length > 0) {
    const plain = [...text.matchAll(/\b\d{3,4}\b/g)].map((match) => Number(match[0]));
    return spanOf([...centuries, ...plain]);
  }

  if (/BCE|\bCE\b|\dM\b/.test(text)) {
    const tokens = [...text.matchAll(/(\d+(?:\.\d+)?)(M\b)?\s*(BCE|CE)?/g)];
    // `3500 – 1750 BCE` names the era once, for both ends.
    let era: string | undefined;
    const years = tokens.reverse().map(([, digits, million, ownEra]) => {
      era = ownEra ?? era;
      return Math.round(Number(digits) * (million ? 1e6 : 1)) * (era === 'BCE' ? -1 : 1);
    });
    return years.length > 0 ? spanOf(years) : null;
  }

  const years = [...text.matchAll(/\b(\d{3,4})s?\b/g)].map((match) => Number(match[1]));
  return years.length > 0 ? spanOf(years) : null;
}

function formatSpan([start, end]: YearSpan): string {
  if (start === end) return formatAtlasYear(start);
  const to = end >= MAX_YEAR ? 'today' : formatAtlasYear(end);
  // Both ends share an era, so name it once.
  const isSameEra = end < MAX_YEAR && start < 0 === end < 0;
  const from = isSameEra ? Math.abs(start).toLocaleString('en-US', { useGrouping: start < 0 }) : formatAtlasYear(start);
  return `${from} – ${to}`;
}

/* ============================================================================
 * 4. PLACES: CHAPTERS, ROUTES, LANDMARKS, STAGES, FOSSILS & MIGRATIONS
 * ========================================================================== */

type RecordDraft = Omit<
  CoordinateRecord,
  'distanceKm' | 'direction' | 'nearest' | 'startYear' | 'endYear'
> & { span: YearSpan };

/** A record and where it happened: one point, or a path with stops along it. */
interface PlacedRecord {
  draft: RecordDraft;
  paths: Vec[][];
}

const DOMAIN_ICONS: Record<RouteDomain, string> = {
  maritime: '⛵',
  river: '🛶',
  overland: '🐾',
  orbital: '🛰️',
  air: '✈️',
  cable: '🔌',
};

const at = (lng: number, lat: number): Vec[] => [toVec(lng, lat)];

function placeChapters(): PlacedRecord[] {
  return TIMELINE_EVENTS.map((event, chapterIndex) => {
    const { lng, lat } = event.beaconCoord ?? event.camera;
    return {
      draft: {
        id: `chapter:${event.id}`,
        category: 'chapter',
        span: [event.year, event.year],
        dateLabel: event.yearDisplay,
        title: event.title,
        subtitle: event.region,
        detail: event.summary,
        color: POWER_META[event.power].color,
        icon: '📖',
        wikiSlug: event.assets.wikiSlug,
        chapterIndex,
      },
      paths: [at(lng, lat)],
    };
  });
}

/**
 * When a route was traveled. `activeEraYears` can run on for decades after a single voyage,
 * because it also keeps the line on the map, so years in the route's own name come first.
 */
function routeYears(name: string, eventYear: number, era?: YearSpan): YearSpan | null {
  const [from, to] = era ?? [eventYear, eventYear];
  const named = [...name.matchAll(/(?<![\d,.])(?:1\d{3}|20[0-2]\d)(?![\d,])/g)]
    .map((match) => Number(match[0]))
    .filter((year) => year >= from - 30 && year <= to + 30);
  return named.length > 0 ? spanOf(named) : era ?? null;
}

function placeRoutes(): PlacedRecord[] {
  return TIMELINE_EVENTS.flatMap((event, chapterIndex) =>
    event.routes
      .filter((route) => route.coordinates.length > 0)
      .map((route): PlacedRecord => {
        const { vessel } = route;
        const span = routeYears(route.name, event.year, vessel?.activeEraYears);
        return {
          draft: {
            id: `route:${route.id}`,
            category: 'route',
            span: span ?? [event.year, event.year],
            dateLabel: span ? formatSpan(span) : event.yearDisplay,
            title: route.name,
            subtitle: ROUTE_CORRIDORS[route.id] ?? event.region,
            detail: vessel ? `${vessel.vesselName}. ${vessel.cargoOrRiches}` : event.title,
            color: vessel ? POWER_META[vessel.power].color : ROUTE_COLORS[route.routeType],
            icon: route.domain ? DOMAIN_ICONS[route.domain] : '🧭',
            wikiSlug: event.assets.wikiSlug,
            chapterIndex,
          },
          paths: [toArcs(route.coordinates)],
        };
      })
  );
}

function placeStages(): PlacedRecord[] {
  return TIMELINE_EVENTS.flatMap((event, chapterIndex) =>
    (CAMPAIGN_SUB_TIMELINES[event.id]?.stages ?? []).map((stage): PlacedRecord => {
      const landmarks = stage.landmarks.map(({ lng, lat }) => at(lng, lat));
      return {
        draft: {
          id: `stage:${stage.id}`,
          category: 'stage',
          span: parseDateLabel(stage.dateLabel) ?? [event.year, event.year],
          dateLabel: stage.dateLabel,
          title: stage.title,
          subtitle: stage.location,
          detail: stage.summary,
          color: stage.color,
          icon: '⚑',
          wikiSlug: event.assets.wikiSlug,
          chapterIndex,
          stageId: stage.id,
        },
        paths: [toArcs(stage.pathCoordinates), ...landmarks].filter((path) => path.length > 0),
      };
    })
  );
}

function placeOrigins(): PlacedRecord[] {
  const sites = new Map<string, PlacedRecord>();
  const addSites = (list: FossilSite[], owner: string, color: string, fallback: YearSpan) => {
    for (const site of list) {
      // Species and migrations share sites, such as Jebel Irhoud. The first one keeps it.
      const key = `${normalizeWikiSlug(site.wikiSlug)}|${Math.round(site.lng)}|${Math.round(site.lat)}`;
      if (sites.has(key)) continue;
      sites.set(key, {
        draft: {
          id: `site:${key}`,
          category: 'origins',
          span: parseDateLabel(site.dateLabel) ?? fallback,
          dateLabel: site.dateLabel,
          title: site.name,
          subtitle: `${site.place} · ${owner}`,
          detail: site.note,
          color,
          icon: '🦴',
          wikiSlug: site.wikiSlug,
          chapterIndex: null,
        },
        paths: [at(site.lng, site.lat)],
      });
    }
  };
  for (const species of HOMININ_SPECIES) {
    addSites(species.sites, species.name, species.color, [-species.startKa * 1000, -species.endKa * 1000]);
  }
  for (const route of HUMAN_MIGRATION_ROUTES) {
    addSites(route.sites, route.name, route.color, [route.startYear, route.endYear]);
  }

  const migrations = HUMAN_MIGRATION_ROUTES.map(
    (route): PlacedRecord => ({
      draft: {
        id: `migration:${route.id}`,
        category: 'origins',
        span: [route.startYear, route.endYear],
        dateLabel: route.dateLabel,
        title: route.name,
        subtitle: MIGRATION_ERA_META[route.era].label,
        detail: route.summary,
        color: route.color,
        icon: '👣',
        wikiSlug: route.wikiLinks[0]?.slug ?? null,
        chapterIndex: null,
      },
      paths: route.corridors.map((corridor) => toArcs(corridor.coordinates)),
    })
  );
  return [...sites.values(), ...migrations];
}

function placeLandmarks(): PlacedRecord[] {
  return ALL_WIKI_ARCHIVE.map((entry) => ({
    draft: {
      id: `landmark:${entry.id}`,
      category: 'landmark',
      span: [entry.year, entry.year],
      dateLabel: formatAtlasYear(entry.year),
      title: entry.title,
      subtitle: `${entry.region} · ${WIKI_CATEGORY_META[entry.category].label}`,
      detail: entry.blurb,
      color: WIKI_CATEGORY_META[entry.category].color,
      icon: '📍',
      wikiSlug: entry.wikiSlug,
      chapterIndex: null,
    },
    paths: [at(entry.lng, entry.lat)],
  }));
}

const placeDnaSample = (sample: CoordinateDnaSample): PlacedRecord => {
  const span: YearSpan = [sample.year, sample.endYear ?? sample.year];
  return {
    draft: {
      id: `dna:${sample.id}`,
      category: 'dna',
      span,
      dateLabel: sample.dateLabel ?? formatSpan(span),
      title: sample.name,
      subtitle: sample.place ?? 'Ancient genome',
      detail: sample.summary ?? '',
      color: sample.color ?? '#C084FC',
      icon: '🧬',
      wikiSlug: sample.wikiSlug ?? null,
      chapterIndex: null,
    },
    paths: [at(sample.lng, sample.lat)],
  };
};

let placedRecords: PlacedRecord[] | null = null;

/** Built on the first query, then kept. */
const getPlacedRecords = () =>
  (placedRecords ??= [
    ...placeChapters(),
    ...placeRoutes(),
    ...placeStages(),
    ...placeOrigins(),
    ...placeLandmarks(),
  ]);

/* ============================================================================
 * 5. TERRITORIES
 * ========================================================================== */

interface Territory {
  /** Territories with the same key become one record when their years touch. */
  mergeKey: string;
  name: string;
  /** What the merged record lists when several stages covered the point. */
  stageName: string;
  span: YearSpan;
  dateLabel?: string;
  stratum: StratumKind;
  color: string;
  detail: string;
  wikiSlug: string | null;
  rings: Rings;
}

export const STRATUM_META: Record<StratumKind, { label: string; icon: string }> = {
  ice: { label: 'Ice sheet', icon: '🧊' },
  land_bridge: { label: 'Land now under the sea', icon: '🏞️' },
  range: { label: 'Human or hominin range', icon: '🦴' },
  culture: { label: 'Cradle or culture area', icon: '🌾' },
  homeland: { label: 'Indigenous homeland or state', icon: '🪶' },
  empire: { label: 'Empire or colony', icon: '👑' },
  state: { label: 'Modern state or bloc', icon: '🏳️' },
};

const OVERLAY_STRATA: Partial<Record<HistoricalOverlayId, StratumKind>> = {
  'hominin-ranges': 'range',
  'cradles-of-writing-agriculture': 'culture',
  'ancient-empires': 'empire',
  'medieval-trade-networks': 'empire',
  'pre-columbian-americas': 'homeland',
  'portuguese-global-empire': 'empire',
  'iberian-americas-viceroyalties': 'empire',
  'age-of-revolutions-19c': 'state',
  'ww2-theaters': 'empire',
  'ussr-cold-war': 'state',
  'decolonization-chokepoints': 'state',
};

/** Years for the few polygons that their overlay leaves undated. */
const UNDATED_SPANS: Partial<Record<HistoricalOverlayId, YearSpan>> = {
  'pre-columbian-americas': [1491, 1491],
  'portuguese-global-empire': [1415, 1822],
};

/**
 * One name and article for borders that the overlays split into stages. The first rule that
 * matches the name of a polygon wins.
 */
const TERRITORY_FAMILIES: readonly (readonly [pattern: RegExp, name: string, wikiSlug: string])[] = [
  [/^Roman Republic/, 'Roman Republic', 'Roman_Republic'],
  [/^Roman Empire/, 'Roman Empire', 'Roman_Empire'],
  [/^Western Roman/, 'Western Roman Empire', 'Western_Roman_Empire'],
  [/^Eastern Roman|Byzantine Empire/, 'Eastern Roman (Byzantine) Empire', 'Byzantine_Empire'],
  [/^Umayyad/, 'Umayyad–Abbasid Caliphate', 'Umayyad_Caliphate'],
  [/Abbasid/, 'Abbasid Caliphate', 'Abbasid_Caliphate'],
  [/^(Early Han|Han and Tang)/, 'Han China', 'Han_dynasty'],
  [/^Tang China/, 'Tang China', 'Tang_dynasty'],
  [/Song China/, 'Song China', 'Song_dynasty'],
  [/^Mongol Empire/, 'Mongol Empire', 'Mongol_Empire'],
  [/^Fatimid/, 'Fatimid Caliphate', 'Fatimid_Caliphate'],
  [/^(Al-Andalus|Emirate of Granada)/, 'Al-Andalus', 'Al-Andalus'],
  [/^Mali/, 'Mali Empire', 'Mali_Empire'],
  [/^Inca Empire/, 'Inca Empire (Tawantinsuyu)', 'Inca_Empire'],
  [/New Spain/, 'Viceroyalty of New Spain', 'New_Spain'],
  [/^(Axis|Axis-occupied)/, 'Axis and Axis-occupied territory', 'Axis_powers'],
  [/^(Japan,|Japan and|Japanese|Imperial Japan)/, 'Imperial Japan and occupied territory', 'Empire_of_Japan'],
  [/Soviet Union|Soviet Socialist/, 'Soviet Union', 'Soviet_Union'],
  [/NATO/, 'NATO', 'NATO'],
];

/** Articles by polygon ID, for the territories that stand alone. */
const TERRITORY_SLUGS: Record<string, string> = {
  neanderthal: 'Neanderthal',
  denisovan: 'Denisovan',
  denisovanIsles: 'Denisovan',
  sapiens: 'Early_modern_human',
  beringia: 'Beringia',
  megalithic: 'Megalith',
  cropFertileCrescent: 'Fertile_Crescent',
  cropYangtze: 'Rice',
  cropYellowRiver: 'Yellow_River_civilization',
  cropNewGuinea: 'Kuk_Swamp',
  cropSahel: 'Pearl_millet',
  cropMesoamerica: 'Maize',
  cropAndes: 'Andean_civilizations',
  cropEasternWoodlands: 'Eastern_Agricultural_Complex',
  scriptIndus: 'Indus_script',
  quipuAndes: 'Quipu',
  writingSumer: 'Cuneiform',
  writingEgypt: 'Egyptian_hieroglyphs',
  writingAnyang: 'Oracle_bone_script',
  writingMesoamerica: 'Mesoamerican_writing_systems',
  greatPlains: 'Plains_Indians',
  mississippian: 'Mississippian_culture',
  haudenosaunee: 'Iroquois',
  ancestralPuebloans: 'Ancestral_Puebloans',
  puebloans: 'Puebloans',
  aztec: 'Aztec_Empire',
  xoconochco: 'Soconusco',
  purepecha: 'Purépecha_Empire',
  maya: 'Maya_civilization',
  taino: 'Taíno',
  muisca: 'Muisca_Confederation',
  mapuche: 'Mapuche',
  tupiGuarani: 'Tupi_people',
  portugal: 'Kingdom_of_Portugal',
  brazilCoast: 'Colonial_Brazil',
  brazilInterior: 'Colonial_Brazil',
  minasGerais: 'Minas_Gerais',
  portugueseAngola: 'Portuguese_Angola',
  portugueseMozambique: 'Portuguese_Mozambique',
  portugueseCeylon: 'Portuguese_Ceylon',
  portugueseTimor: 'Portuguese_Timor',
  philippines: 'Philippines',
  newGranada: 'Viceroyalty_of_New_Granada',
  peru: 'Viceroyalty_of_Peru',
  rioPlata: 'Viceroyalty_of_the_Río_de_la_Plata',
  patagonia: 'Patagonia',
  spanishCaribbean: 'Spanish_West_Indies',
  us1783: 'United_States',
  usLouisiana: 'Louisiana_Purchase',
  usFlorida: 'Florida',
  usOregon: 'Oregon_Country',
  usCession: 'Mexican_Cession',
  usTexas: 'Texas',
  haiti: 'Haiti',
  mexico: 'Mexico',
  centralAmerica: 'Central_America',
  granColombia: 'Gran_Colombia',
  peruRepublic: 'Peru',
  bolivia: 'Bolivia',
  chile: 'Chile',
  argentina: 'Argentina',
  brazilEmpire: 'Empire_of_Brazil',
  napoleonicFrance: 'First_French_Empire',
  napoleonicAllies: 'First_French_Empire',
  warsawPact: 'Warsaw_Pact',
  albania: 'Warsaw_Pact',
  postSoviet: 'Post-Soviet_states',
  indiaPakistan: 'Partition_of_India',
  indonesia: 'Indonesia',
  indochina: 'French_Indochina',
  africa1960: 'Year_of_Africa',
  southAfrica: 'Apartheid',
};

/** Markers around a port, spaceport, or research hub, not territory. */
const SITE_MARKER = /^(site|spaceport|hub)-/;

/** Every dated polygon of an overlay, including the stages that only one year shows. */
function collectOverlayPolygons(id: HistoricalOverlayId): Feature<Polygon>[] {
  const found = new Map<string, Feature<Polygon>>();
  const visited = new Set<number>();
  const queue: number[] = [];

  const collect = (features: Feature<Polygon>[]) => {
    for (const feature of features) {
      const { id: shape, name, validYears, view } = feature.properties ?? {};
      // An undated summary of borders that the stages already cover.
      if (view === 'static' || SITE_MARKER.test(shape)) continue;
      const [[start]] = feature.geometry.coordinates;
      const key = `${shape}|${name}|${validYears}|${start}`;
      if (found.has(key)) continue;
      found.set(key, feature);
      // Stages follow each other, so the years around one border lead to its neighbors.
      if (validYears) {
        const [from, to] = validYears as YearSpan;
        queue.push(from - 1, from, to, to + 1);
      }
    }
  };

  collect(buildCombinedHistoricalOverlaysGeoJSON([id]).polygons.features);
  while (queue.length > 0) {
    const year = queue.pop()!;
    if (visited.has(year)) continue;
    visited.add(year);
    collect(buildCombinedHistoricalOverlaysGeoJSON([id], 1, year, true).polygons.features);
  }
  return [...found.values()];
}

function overlayTerritories(): Territory[] {
  const territories: Territory[] = [];
  const seen = new Set<string>();
  for (const meta of HISTORICAL_OVERLAY_META) {
    const stratum = OVERLAY_STRATA[meta.id];
    if (!stratum) continue;
    const shapesInOverlay = new Set<string>();
    for (const feature of collectOverlayPolygons(meta.id)) {
      const { id, name, color, validYears } = feature.properties as {
        id: string;
        name: string;
        color: string;
        validYears?: YearSpan;
      };
      const span = validYears ?? UNDATED_SPANS[meta.id];
      if (!span) continue;
      // Two overlays can draw the same realm. The first overlay keeps it.
      const shapeKey = `${id}|${span[1]}`;
      if (seen.has(shapeKey) && !shapesInOverlay.has(shapeKey)) continue;
      shapesInOverlay.add(shapeKey);
      seen.add(shapeKey);
      const family = TERRITORY_FAMILIES.find(([pattern]) => pattern.test(name));
      territories.push({
        mergeKey: family?.[1] ?? `${meta.id}|${id}|${name}`,
        name: family?.[1] ?? name,
        stageName: name,
        span,
        dateLabel: validYears || span[0] !== span[1] ? undefined : meta.eraLabel,
        stratum,
        color,
        detail: `From the “${meta.title}” map. Borders are approximate.`,
        wikiSlug: family?.[2] ?? TERRITORY_SLUGS[id] ?? meta.wikiSlug,
        rings: feature.geometry.coordinates,
      });
    }
  }
  return territories;
}

/** Homelands and hominin ranges that the historical map overlays leave out. */
function extraTerritories(): Territory[] {
  const mapped = new Set(['hominin-sapiens', 'hominin-neanderthal', 'hominin-denisovan']);
  const ranges = HOMININ_SPECIES.filter((species) => !mapped.has(species.id)).flatMap((species) =>
    species.range.map((ring): Territory => ({
      mergeKey: species.id,
      name: `${species.name} range`,
      stageName: `${species.name} range`,
      span: [-species.startKa * 1000, -species.endKa * 1000],
      dateLabel: species.dateLabel,
      stratum: 'range',
      color: species.color,
      detail: species.summary,
      wikiSlug: species.wikiLinks[0]?.slug ?? null,
      rings: [ring],
    }))
  );

  const titleCase = (text: string) =>
    text.toLowerCase().replace(/(^|[\s(])\p{L}/gu, (letter) => letter.toUpperCase());
  const homelands = FIVE_TRIBES_HOMELANDS.map((home): Territory => {
    const nation = titleCase(home.nation.replace(/ HOMELAND$/, ''));
    return {
      mergeKey: home.id,
      name: `${nation} homeland`,
      stageName: nation,
      span: parseDateLabel(home.removedCount.replace(/^\S+/, '')) ?? [1830, 1842],
      dateLabel: `Until ${/\((.+)\)/.exec(home.removedCount)?.[1] ?? 'the 1830s'}`,
      stratum: 'homeland',
      color: home.color,
      detail: `${home.originNote}. ${home.removedCount}.`,
      wikiSlug: nation.replace(/ \(.*/, ''),
      rings: [home.polygon],
    };
  });
  const cacicazgos = HISPANIOLA_CACICAZGOS.map(
    (chiefdom): Territory => ({
      mergeKey: chiefdom.id,
      name: `${titleCase(chiefdom.name)}, Taíno chiefdom`,
      stageName: chiefdom.name,
      span: [1492, 1504],
      dateLabel: 'At contact, 1492',
      stratum: 'homeland',
      color: chiefdom.color,
      detail: `One of the five chiefdoms of Ayiti (Hispaniola), under ${chiefdom.cacique}.`,
      wikiSlug: 'Chiefdoms_of_Hispaniola',
      rings: [chiefdom.polygon],
    })
  );
  return [...ranges, ...homelands, ...cacicazgos];
}

let territories: Territory[] | null = null;
const getTerritories = () => (territories ??= [...overlayTerritories(), ...extraTerritories()]);

/* ----------------------------------------------------------------------------
 * Ice sheets and exposed shelves
 * -------------------------------------------------------------------------- */

interface PaleoShape {
  id: string;
  name: string;
  color: string;
  isIce: boolean;
  rings: Rings;
}

interface PaleoModel {
  /** Every distinct outline. Phases share them, because the shelves have only four depths. */
  shapes: PaleoShape[];
  /** Sampled years, oldest first, with the outlines on the map in each. */
  samples: { year: number; shapes: number[] }[];
}

const PALEO_SWEEPS: readonly (readonly [from: number, to: number, step: number])[] = [
  [-3400000, -3200000, 10000],
  [-2700000, -190000, 10000],
  [-189900, -6200, 100],
];

/** The Eemian. The map keeps small ice cores in it, but the northern sheets had melted. */
const isEemian = (year: number) => year > -129000 && year < -116000;

/** Two sheets have no article of their own, so they link to the ice age that built them. */
const PALEO_SLUGS: Record<string, string> = {
  'laurentide-ice-sheet': 'Laurentide_ice_sheet',
  'cordilleran-ice-sheet': 'Cordilleran_ice_sheet',
  'patagonian-ice-sheet': 'Patagonian_Ice_Sheet',
  'innuitian-ice-sheet': 'Innuitian_ice_sheet',
  'british-irish-ice-sheet': 'British-Irish_Ice_Sheet',
  'fennoscandian-ice-sheet': 'Weichselian_glaciation',
  'svalbard-barents-ice-sheet': 'Weichselian_glaciation',
  beringia: 'Beringia',
  sundaland: 'Sundaland',
  sahul: 'Sahul',
  doggerland: 'Doggerland',
  'persian-gulf-oasis': 'Persian_Gulf',
};

let paleoModel: PaleoModel | null = null;

function getPaleoModel(): PaleoModel {
  if (paleoModel) return paleoModel;
  const shapes: PaleoShape[] = [];
  const shapeIndex = new Map<string, number>();
  const phases = new Map<string, number[]>();
  const samples: PaleoModel['samples'] = [];

  for (const [from, to, step] of PALEO_SWEEPS) {
    for (let year = from; year <= to; year += step) {
      const { active, iceFactor, shelfFactor } = getPaleogeographyPhase(year);
      const phaseKey = `${iceFactor}|${shelfFactor}`;
      let phase = active ? phases.get(phaseKey) : [];
      if (!phase) {
        phase = (buildPaleogeographyGeoJSON(year)?.polygons.features ?? []).map((feature) => {
          const { id, name, color } = feature.properties as { id: string; name: string; color: string };
          const rings = (feature.geometry as Polygon).coordinates;
          const [outer] = rings;
          const key = [id, outer.length, outer[0], outer[outer.length >> 1]].join('|');
          let index = shapeIndex.get(key);
          if (index === undefined) {
            index = shapes.push({ id, name, color, isIce: id.endsWith('ice-sheet'), rings }) - 1;
            shapeIndex.set(key, index);
          }
          return index;
        });
        phases.set(phaseKey, phase);
      }
      samples.push({ year, shapes: phase });
    }
  }
  return (paleoModel = { shapes, samples });
}

function findPaleoStrata(lng: number, lat: number): CoordinateRecord[] {
  const { shapes, samples } = getPaleoModel();
  const isInside = shapes.map((shape) => polygonContains(shape.rings, lng, lat));
  if (!isInside.includes(true)) return [];

  /** For each sheet or shelf, the stretches of years in which it covered the point. */
  const windows = new Map<string, { shape: PaleoShape; spans: YearSpan[]; isOpen: boolean }>();
  for (const { year, shapes: present } of samples) {
    const covering = new Map(
      present
        .filter((i) => isInside[i] && !(shapes[i].isIce && isEemian(year)))
        .map((i) => [shapes[i].id, shapes[i]])
    );
    for (const [id, shape] of covering) {
      const entry = windows.get(id) ?? { shape, spans: [], isOpen: false };
      if (entry.isOpen) entry.spans[entry.spans.length - 1][1] = year;
      else entry.spans.push([year, year]);
      entry.isOpen = true;
      windows.set(id, entry);
    }
    for (const [id, entry] of windows) if (!covering.has(id)) entry.isOpen = false;
  }

  return [...windows].map(([id, { shape, spans }]) => {
    const span = spans[spans.length - 1];
    const [first] = spans;
    const stratum: StratumKind = shape.isIce ? 'ice' : 'land_bridge';
    const detail = shape.isIce
      ? 'Ice covered this spot. Margins are generalized.'
      : 'Lower seas left this spot above water. Shorelines are approximate.';
    const earlier =
      spans.length > 1 ? ` Earlier cold spells did the same, from about ${formatAtlasYear(first[0])}.` : '';
    return {
      id: `territory:${id}`,
      category: 'territory',
      startYear: span[0],
      endYear: span[1],
      dateLabel: `c. ${formatSpan([roundYear(span[0]), roundYear(span[1])])}`,
      title: shape.name,
      subtitle: STRATUM_META[stratum].label,
      detail: detail + earlier,
      color: shape.color,
      icon: STRATUM_META[stratum].icon,
      distanceKm: 0,
      direction: '',
      nearest: { lng, lat },
      wikiSlug: PALEO_SLUGS[id] ?? 'Last_Glacial_Period',
      chapterIndex: null,
      stratum,
    };
  });
}

const roundYear = (year: number) => roundTo(year, year < -20000 ? 1000 : 100);
const roundTo = (value: number, step: number) => Math.round(value / step) * step;

/* ----------------------------------------------------------------------------
 * All territories over a point
 * -------------------------------------------------------------------------- */

/**
 * The maps smooth their coastlines, which leaves ports such as Istanbul just offshore. A
 * border this close still counts, and the record says so.
 */
const BORDER_TOLERANCE_KM = 20;

/** Stages of one realm join when no more than this many years lie between them. */
const MERGE_GAP_YEARS = 1;

function findStrata(lng: number, lat: number): CoordinateRecord[] {
  const paleo = findPaleoStrata(lng, lat);
  const hasBeringiaShelf = paleo.some((record) => record.id === 'territory:beringia');
  const covering = getTerritories()
    .flatMap((territory) => {
      const isInside = polygonContains(territory.rings, lng, lat);
      return isInside || isNearEdge(territory.rings, lng, lat, BORDER_TOLERANCE_KM)
        ? { ...territory, isInside }
        : [];
    })
    // The shelf data dates the land bridge in more detail than the overlay does.
    .filter(({ mergeKey }) => !(hasBeringiaShelf && mergeKey.startsWith('hominin-ranges|beringia')))
    .sort((a, b) => a.span[0] - b.span[0] || a.span[1] - b.span[1]);

  const merged: ((typeof covering)[number] & { stages: string[] })[] = [];
  for (const territory of covering) {
    const open = merged.find(
      (m) => m.mergeKey === territory.mergeKey && territory.span[0] <= m.span[1] + MERGE_GAP_YEARS
    );
    if (open) {
      open.span = [open.span[0], Math.max(open.span[1], territory.span[1])];
      open.isInside ||= territory.isInside;
      if (!open.stages.includes(territory.stageName)) open.stages.push(territory.stageName);
    } else {
      merged.push({ ...territory, stages: [territory.stageName] });
    }
  }

  const records = merged.map((t): CoordinateRecord => ({
    id: `territory:${t.mergeKey}|${t.span[0]}`,
    category: 'territory',
    startYear: t.span[0],
    endYear: t.span[1],
    dateLabel: t.dateLabel ?? formatSpan(t.span),
    title: t.name,
    subtitle: STRATUM_META[t.stratum].label,
    detail: [
      t.isInside ? '' : `The pin sits within ${BORDER_TOLERANCE_KM} km of its border on the map.`,
      t.stages.length > 1 ? `${t.stages.join('. ')}.` : '',
      t.detail,
    ]
      .filter(Boolean)
      .join(' '),
    color: t.color,
    icon: STRATUM_META[t.stratum].icon,
    distanceKm: 0,
    direction: '',
    nearest: { lng, lat },
    wikiSlug: t.wikiSlug,
    chapterIndex: null,
    stratum: t.stratum,
  }));
  return [...paleo, ...records].sort(byYear);
}

/* ============================================================================
 * 6. THE QUERY
 * ========================================================================== */

const byYear = (a: CoordinateRecord, b: CoordinateRecord) =>
  a.startYear - b.startYear || a.endYear - b.endYear || a.distanceKm - b.distanceKm;

/** Closer than this, a direction says more about rounding than about the place. */
const ON_THE_SPOT_KM = 5;

function measure(pin: LngLat, { draft, paths }: PlacedRecord): CoordinateRecord {
  const p = toVec(...pin);
  const closest = paths
    .map((path) => closestOnPath(p, path))
    .reduce((best, candidate) => (candidate.km < best.km ? candidate : best));
  const { span, ...rest } = draft;
  return {
    ...rest,
    startYear: span[0],
    endYear: span[1],
    distanceKm: closest.km,
    direction: closest.km < ON_THE_SPOT_KM ? '' : compassDirection(pin, closest.at),
    nearest: { lng: closest.at[0], lat: closest.at[1] },
  };
}

/** The last pin, measured against everything, so a new radius only filters. */
let lastPin: { key: string; measured: CoordinateRecord[]; strata: CoordinateRecord[] } | null = null;

function measurePin(lng: number, lat: number) {
  const key = `${lng}|${lat}`;
  if (lastPin?.key !== key) {
    lastPin = {
      key,
      measured: getPlacedRecords().map((record) => measure([lng, lat], record)),
      strata: findStrata(lng, lat),
    };
  }
  return lastPin;
}

/** Finds what happened within `radiusKm` of a point, from 3.7 million BCE to today. */
export function queryCoordinateHistory(
  lng: number,
  lat: number,
  radiusKm: number = 600,
  { ancientDnaSamples = [] }: CoordinateQueryOptions = {}
): CoordinateHistory {
  const pinLng = normalizeLng(lng);
  const pinLat = Math.max(-90, Math.min(90, lat));
  const { measured, strata } = measurePin(pinLng, pinLat);
  const dna = ancientDnaSamples.map((sample) => measure([pinLng, pinLat], placeDnaSample(sample)));
  const nearby = [...measured, ...dna].filter((record) => record.distanceKm <= radiusKm);

  // The archive pins some fossil sites too. The fossil record says more, so it stays.
  const fossilSlugs = new Set(
    nearby.filter((r) => r.id.startsWith('site:')).map((r) => normalizeWikiSlug(r.wikiSlug ?? ''))
  );
  const records = [
    ...strata,
    ...nearby.filter(
      (r) => r.category !== 'landmark' || !fossilSlugs.has(normalizeWikiSlug(r.wikiSlug ?? ''))
    ),
  ].sort(byYear);

  const counts: CoordinateHistory['counts'] = {
    chapter: 0,
    route: 0,
    landmark: 0,
    stage: 0,
    origins: 0,
    dna: 0,
    territory: 0,
  };
  for (const { category } of records) counts[category]++;
  return { lng: pinLng, lat: pinLat, radiusKm, records, strata, counts };
}

/** For example, `31.78° N, 35.23° E`. */
export function formatCoordinate(lng: number, lat: number): string {
  const x = normalizeLng(lng);
  const part = (value: number, positive: string, negative: string) =>
    `${Math.abs(value).toFixed(2)}° ${value < 0 ? negative : positive}`;
  return `${part(lat, 'N', 'S')}, ${part(x, 'E', 'W')}`;
}

/* ============================================================================
 * 7. PIN AND RADIUS ON THE GLOBE
 * ========================================================================== */

const PIN_COLOR = '#F4C430';
const RING_STEPS = 96;

/** Points at one distance from the center. Longitudes run on past ±180°. */
function geodesicRing(lng: number, lat: number, radiusKm: number): LngLat[] {
  const distance = radiusKm / EARTH_RADIUS_KM;
  const [sinLat, cosLat] = [Math.sin(lat * RAD), Math.cos(lat * RAD)];
  let previous = lng;
  return Array.from({ length: RING_STEPS + 1 }, (_, i) => {
    const bearing = (2 * Math.PI * (i % RING_STEPS)) / RING_STEPS;
    const sinLatB = sinLat * Math.cos(distance) + cosLat * Math.sin(distance) * Math.cos(bearing);
    const dLng = Math.atan2(
      Math.sin(bearing) * Math.sin(distance) * cosLat,
      Math.cos(distance) - sinLat * sinLatB
    );
    const x = lng + dLng / RAD;
    previous = x + 360 * Math.round((previous - x) / 360);
    return [previous, Math.asin(Math.max(-1, Math.min(1, sinLatB))) / RAD];
  });
}

/** Splits a line at ±180°, so no segment jumps across the map. */
function splitAtAntimeridian(line: LngLat[]): LngLat[][] {
  const worldOf = (x: number) => Math.floor((x + 180) / 360);
  let world = worldOf(line[0][0]);
  let part: LngLat[] = [[line[0][0] - world * 360, line[0][1]]];
  const parts = [part];
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const [bx, by] = line[i];
    const next = worldOf(bx);
    if (next !== world) {
      const seam = 360 * Math.max(world, next) - 180;
      const y = ay + ((by - ay) * (seam - ax)) / (bx - ax || 1);
      part.push([seam - world * 360, y]);
      part = [[seam - next * 360, y]];
      parts.push(part);
      world = next;
    }
    part.push([bx - world * 360, by]);
  }
  return parts;
}

/** Draws the pin and its radius. Pass null to clear them. */
export function buildCoordinatePinGeoJSON(
  pin: { lng: number; lat: number } | null,
  radiusKm: number
): CustomOverlayGeoJSON {
  const overlay: CustomOverlayGeoJSON = {
    polygons: { type: 'FeatureCollection', features: [] },
    lines: { type: 'FeatureCollection', features: [] },
    labels: { type: 'FeatureCollection', features: [] },
  };
  if (!pin) return overlay;

  const lng = normalizeLng(pin.lng);
  const base = { overlayId: 'coordinate-time-machine', color: PIN_COLOR };
  const ring = geodesicRing(lng, pin.lat, radiusKm);
  // A ring around a pole never closes on a flat map, so run it along the edge of the map.
  const enclosesPole = Math.abs(ring[RING_STEPS][0] - ring[0][0]) > 180;
  const pole = pin.lat < 0 ? -90 : 90;
  const disc: LngLat[] = enclosesPole
    ? [...ring, [ring[RING_STEPS][0], pole], [ring[0][0], pole], ring[0]]
    : ring;

  const addPolygon = (id: string, opacity: number, outline: LngLat[]) =>
    overlay.polygons.features.push({
      type: 'Feature',
      properties: { ...base, id, opacity },
      geometry: { type: 'Polygon', coordinates: [outline] },
    });
  addPolygon('radius', 0.1, disc);
  addPolygon('pin', 0.95, geodesicRing(lng, pin.lat, radiusKm * 0.025));

  for (const coordinates of splitAtAntimeridian(ring)) {
    overlay.lines.features.push({
      type: 'Feature',
      properties: { ...base, id: 'radius-ring', width: 2.4, opacity: 0.95, lineStyle: 'dashed', glow: false },
      geometry: { type: 'LineString', coordinates },
    });
  }
  overlay.labels.features.push({
    type: 'Feature',
    properties: {
      ...base,
      label: `${formatCoordinate(lng, pin.lat)}\nWithin ${radiusKm.toLocaleString('en-US')} km`,
      size: 12,
    },
    geometry: { type: 'Point', coordinates: [lng, pin.lat] },
  });
  return overlay;
}
