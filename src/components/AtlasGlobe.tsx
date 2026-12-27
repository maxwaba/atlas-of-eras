import React, {
  forwardRef,
  memo,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Feature, FeatureCollection, LineString, Point } from 'geojson';
import maplibregl, {
  FilterSpecification,
  GeoJSONSource,
  Map as MapLibreMap,
  MapLayerMouseEvent,
  MapMouseEvent,
  Marker,
  Popup,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  DEFAULT_POWER_FILTERS,
  DEFAULT_ROUTE_CATEGORIES,
  HistoricalEvent,
  isRouteCategoryEnabled,
  MapVisualStyle,
  POWER_META,
  PowerFilterState,
  ROUTE_COLORS,
  ROUTE_CORRIDORS,
  RouteCategoryState,
  RouteLine,
  TimelineMilestoneNote,
  VesselKind,
} from '../data/timelineData';
import { getChapterGallery } from '../data/historicalImagery';
import {
  buildAztecEmpireGeoJSON,
  buildFiveTribesHomelandsGeoJSON,
  buildGlobalWindGyresGeoJSON,
  buildHispaniolaCacicazgosGeoJSON,
  buildIncaTawantinsuyuGeoJSON,
  buildTordesillasDivisionGeoJSON,
  HISPANIOLA_DEMOGRAPHIC_BARS,
  HISPANIOLA_INFOGRAPHIC_HOTSPOTS,
  HispaniolaHotspot,
  TORDESILLAS_CALLOUTS,
} from '../data/spatialOverlays';
import { CHAPTER_GEO_PHOTO_PINS, GeoPhotoPin } from '../data/geoPhotoPins';
import {
  SPANISH_AMERICAS_WIKI_ARCHIVE,
  SpanishAmericasWikiEntry,
  WIKI_CATEGORY_META,
} from '../data/spanishAmericasWikiArchive';
import { useDraggableWindow } from '../hooks/useDraggableWindow';
import { usePhoneViewport } from '../hooks/useSpringSheet';
import { wikiArticleUrl } from '../utils/wikiAutoLinker';
import {
  computeYearDrivenTarget,
  resolveVantageCamera,
  toCameraOptions,
  VANTAGE_TILT,
  VantageCamera,
  VantagePreset,
} from '../utils/cameraVantage';
import {
  PerformanceTier,
  usePerformanceProfile,
} from '../hooks/usePerformanceProfile';
import {
  Fleet3DRenderer,
  resolveRouteShipClassInfo,
  resolveRouteSquadron,
  VesselScreenPose,
} from '../three/Fleet3DRenderer';
import {
  CAMPAIGN_SUB_TIMELINES,
  CampaignSubStage,
  CampaignSubStageImage,
} from '../data/campaignSubTimelines';
import { CaravelSailsGuide } from './CaravelSailsGuide';
import { ArchivalImageFrame } from './ArchivalImageFrame';

export interface CameraTelemetry {
  bearing: number;
  pitch: number;
  zoom: number;
  lng: number;
  lat: number;
}

export interface AtlasGlobeHandle {
  zoomBy: (delta: number) => void;
  toggleTilt: () => void;
  orbitBy: (deltaBearing: number) => void;
  resetNorth: () => void;
  flyToRouteById: (routeId: string) => void;
  flyToMilestone: (milestone: TimelineMilestoneNote) => void;
  flyToWikiEntry: (entry: SpanishAmericasWikiEntry) => void;
  /** Flies to a free-standing vantage, such as a map overlay or a migration corridor */
  flyToCamera: (camera: FlyToCameraTarget) => void;
}

export interface FlyToCameraTarget {
  lng: number;
  lat: number;
  zoom: number;
  pitch?: number;
  bearing?: number;
  /** Centers the target in the space beside the open story drawer, for views that span the globe */
  besideDrawer?: boolean;
}

/** Right edge of the story drawer where it opens on larger screens */
const STORY_DRAWER_EDGE_PX = 460;

/** Historical map overlay: polygons, corridors & labels styled by feature properties */
export interface CustomOverlayGeoJSON {
  /** Reads `color`, `opacity` */
  polygons: FeatureCollection;
  /** Reads `color`, `width`, `opacity`, `glow` (default true), and `dashed` or `lineStyle: 'dashed'` */
  lines: FeatureCollection;
  /** Reads `label` (or `name` / `title`), `color`, `size`, and `dotRadius` for a dot above the label */
  labels: FeatureCollection;
}

interface AtlasGlobeProps {
  events: HistoricalEvent[];
  activeIndex: number;
  selectedYear?: number;
  onSelectIndex: (index: number) => void;
  hasEntered: boolean;
  mapVisualStyle?: MapVisualStyle;
  routeCategories?: RouteCategoryState;
  powerFilters?: PowerFilterState;
  showSeaLanes?: boolean;
  showTordesillasBorder?: boolean;
  showWindGyres?: boolean;
  showGeoPhotoPins?: boolean;
  activeEmpireExhibit?: 'aztec' | 'inca' | 'systems' | null;
  onOpenEmpireExhibit?: (empire: 'aztec' | 'inca' | 'systems') => void;
  activeSubStageId?: string | null;
  onSelectSubStage?: (stageId: string | null) => void;
  /** Leaves out the card of the active stage, whose route stays on the globe */
  hideSubStageCard?: boolean;
  isDrawerCollapsed?: boolean;
  /** Space the timeline and the story sheet at `peek` take on phones, below the route card */
  phoneBottomInsetPx?: number;
  /** Called when a tap on a route or a vessel opens its card */
  onInspectRoute?: () => void;
  terrainEnabled?: boolean;
  recenterTick?: number;
  cameraNavTick?: number;
  /** Camera altitude for chapters and year changes; a new value moves the live camera */
  vantagePreset?: VantagePreset;
  onCameraMove?: (telemetry: CameraTelemetry) => void;
  onActiveShipCountChange?: (count: number) => void;
  customOverlayGeoJSON?: CustomOverlayGeoJSON | null;
  /** Shows the Wikipedia archive dots & labels */
  showWikiPins?: boolean;
  /** Extra Wikipedia entries merged into the built-in archive (the archive wins on duplicate ids) */
  extraWikiEntries?: SpanishAmericasWikiEntry[];
  /** Opens the in-app article preview; popups always keep the direct Wikipedia link too */
  onOpenWikiSlug?: (slug: string, title?: string) => void;
  performanceTier?: PerformanceTier;
  /** Turns the next click or tap on the globe into `onInspectCoordinate`, whatever is under it */
  isPinDropArmed?: boolean;
  /**
   * Receives the spot of a click while `isPinDropArmed`, of a Shift+click, and of a long press
   * on a touch screen
   */
  onInspectCoordinate?: (coord: { lng: number; lat: number }) => void;
}

/** What the hover tooltip and the pinned card show about a route and its vessel */
interface RouteInfo {
  routeId: string;
  /** Chapter that owns the route, as an index into `events` */
  eventIndex: number;
  routeName: string;
  corridor: string;
  explorer: string;
  vesselName: string;
  shipClass: string;
  rigSummary: string;
  shipClassColor: string;
  shipClassLabel: string;
  cargo: string;
  powerLabel: string;
  yearDisplay: string;
  color: string;
  isSeaLane: boolean;
  imageUrl: string;
  imageTitle: string;
}

interface HoveredRouteInfo extends RouteInfo {
  x: number;
  y: number;
}

/** The single pulsing DOM beacon (active chapter only); every other chapter is a GPU circle */
interface ManagedBeacon {
  marker: Marker;
  popup: Popup;
}

/** A glowing streak drawn on the 2D comet canvas (no DOM nodes, no GeoJSON uploads) */
interface ActiveComet {
  coords: [number, number][];
  segLengths: number[];
  totalLength: number;
  speedPerSec: number;
  phaseOffset: number;
  sprite: HTMLCanvasElement;
  /** Last painted position in CSS px, so only that patch is cleared next frame */
  painted: boolean;
  lastX: number;
  lastY: number;
}

interface ManagedShip {
  marker: Marker;
  coords: [number, number][];
  segLengths: number[];
  totalLength: number;
  cycleSeconds: number;
  phaseOffset: number;
  stationary?: boolean;
  squadronMembers: { vesselIdx: number; trailOffset: number }[];
  /** Screen position where the DOM hit target was last placed */
  lastX: number;
  lastY: number;
}

interface FleetLoopControl {
  start: () => void;
  stop: () => void;
}

/** Vessels that never travel by water, so their routes are not background sea lanes */
const NON_SEA_LANE_KINDS = new Set<VesselKind>(['caravan', 'armor', 'spacecraft']);

/** Overlay data marks dashed lines as `dashed: true` or as `lineStyle: 'dashed'` */
const IS_DASHED_OVERLAY_LINE: FilterSpecification = [
  'any',
  ['==', ['get', 'dashed'], true],
  ['==', ['get', 'lineStyle'], 'dashed'],
];

/** Slow globe turn behind the title screen */
const getIntroCamera = (isMobile: boolean) => ({
  zoom: isMobile ? 1.45 : 1.75,
  pitch: 14,
  bearing: 0,
});

/** Space between the pinned route card and the story sheet on phones */
const PHONE_CARD_GAP_PX = 10;

const HISPANIOLA_CHAPTER_ID = 'conquest-of-hispaniola-1493';
/** Farther out, the infographic's callouts cover the island and each other */
const HISPANIOLA_CHIPS_MIN_ZOOM = 4.8;

/** Width and height of a photo pin's card before scaling, and the height of its stem */
const PHOTO_CARD = { width: 104, height: 104, gap: 8, stem: 20 };

/** Year changes closer together than this are one continuous scrub */
const SCRUB_GAP_MS = 140;
/** Pause after the reader lets go of the globe before year changes may move it */
const POINTER_COOLDOWN_MS = 250;
/** Tilt changes smaller than this come from pinching or rotating, not from tilting */
const MANUAL_TILT_DEG = 4;
/** How much of the reader's own zoom carries over to year changes */
const MAX_ZOOM_BIAS = 1.5;

const EMPTY_FEATURES: FeatureCollection = {
  type: 'FeatureCollection',
  features: [],
};

const CARTO_DARK_MATTER_GL_STYLE =
  'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

const ESRI_WORLD_IMAGERY_TILES =
  'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

/** Natural-color physical geography. Esri publishes no tiles above zoom 8. */
const ESRI_PHYSICAL_MAP_TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}';

const ESRI_SHADED_RELIEF_TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}';

const HOSTED_SEMIBOLD_FONT = [
  'Montserrat SemiBold',
  'Open Sans Bold',
  'Noto Sans Regular',
  'Noto Sans CJK JP Regular',
];

function getEventBeaconColor(event: HistoricalEvent): string {
  if (event.power !== 'spain') {
    return POWER_META[event.power].color;
  }
  if (event.severity === 'uprising') return '#FF6B6B';
  if (event.severity === 'atrocity' || event.severity === 'conquest') return '#FF3B30';
  if (event.severity === 'trade') return '#5CE1E6';
  return '#F4C430';
}

function getRouteStrokeColor(
  route: RouteLine,
  fallbackPower: HistoricalEvent['power']
): string {
  const power = route.vessel?.power ?? fallbackPower;
  if (power !== 'spain' && route.routeType !== 'slave_trade') {
    return POWER_META[power].color;
  }
  return ROUTE_COLORS[route.routeType] ?? '#F4C430';
}

/** A press this long without a drag asks what happened at that spot. */
const LONG_PRESS_MS = 500;
const LONG_PRESS_SLOP_PX = 8;
const SHIFT_CLICK_SLOP_PX = 4;

function normalizeLng(lng: number): number {
  const wrapped = ((((lng + 180) % 360) + 360) % 360) - 180;
  return wrapped === -180 && lng > 0 ? 180 : wrapped;
}

function densifyUnwrappedCoords(
  coords: [number, number][],
  maxStepDeg = 4.5
): [number, number][] {
  if (coords.length <= 1) return coords;
  const out: [number, number][] = [coords[0]];
  for (let i = 0; i < coords.length - 1; i++) {
    const a = coords[i];
    const b = coords[i + 1];
    const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.ceil(dist / maxStepDeg));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

function getWorldBand(lng: number, dir = 0): number {
  const shifted = (lng + 180) / 360;
  const band = Math.floor(shifted);
  if (Math.abs(shifted - band) < 1e-9 && dir < 0) {
    return band - 1;
  }
  return band;
}

function splitAndNormalizeAntimeridian(
  coords: [number, number][]
): [number, number][][] {
  if (coords.length === 0) return [];
  if (coords.length === 1) {
    return [[[normalizeLng(coords[0][0]), coords[0][1]]]];
  }

  const segments: [number, number][][] = [];
  const firstDir = coords[1][0] - coords[0][0];
  let curBand = getWorldBand(coords[0][0], firstDir);
  let curSeg: [number, number][] = [
    [coords[0][0] - curBand * 360, coords[0][1]],
  ];

  for (let i = 0; i < coords.length - 1; i++) {
    let [lng1, lat1] = coords[i];
    const [lng2, lat2] = coords[i + 1];
    const dir = lng2 - lng1;
    const targetBand = getWorldBand(lng2, dir);

    while (curBand !== targetBand) {
      const step = targetBand > curBand ? 1 : -1;
      const boundaryBand = step > 0 ? curBand + 1 : curBand;
      const boundaryLng = boundaryBand * 360 - 180;
      const denom = lng2 - lng1;
      const t = denom === 0 ? 0 : (boundaryLng - lng1) / denom;
      const crossLat = lat1 + (lat2 - lat1) * t;

      curSeg.push([step > 0 ? 180 : -180, crossLat]);
      if (curSeg.length >= 2) {
        segments.push(curSeg);
      }

      curBand += step;
      lng1 = boundaryLng;
      lat1 = crossLat;
      curSeg = [[step > 0 ? -180 : 180, crossLat]];
    }

    curSeg.push([lng2 - curBand * 360, lat2]);
  }

  if (curSeg.length >= 2) {
    segments.push(curSeg);
  }

  return segments;
}

/** Years around the scrubbed date that count as "now" (wider in deep prehistory) */
function getNearYearSpan(year: number): number {
  return year < -10000 ? 30000 : year < -500 ? 600 : year < 1450 ? 200 : 6;
}

function computeLineMetrics(coords: [number, number][]): {
  segLengths: number[];
  totalLength: number;
} {
  const segLengths: number[] = [];
  let totalLength = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const dist = Math.hypot(
      coords[i + 1][0] - coords[i][0],
      coords[i + 1][1] - coords[i][1]
    );
    segLengths.push(dist);
    totalLength += dist;
  }
  return { segLengths, totalLength };
}

function interpolateLine(
  coords: [number, number][],
  progress: number
): { partialCoords: [number, number][]; headPoint: [number, number] } {
  if (coords.length === 0) return { partialCoords: [], headPoint: [0, 0] };
  if (coords.length === 1 || progress <= 0) {
    return { partialCoords: [coords[0]], headPoint: coords[0] };
  }
  if (progress >= 1) {
    return { partialCoords: coords, headPoint: coords[coords.length - 1] };
  }

  const { segLengths, totalLength } = computeLineMetrics(coords);
  const targetDist = totalLength * progress;
  const partialCoords: [number, number][] = [coords[0]];
  let accumulated = 0;

  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (accumulated + segLen >= targetDist) {
      const t = segLen === 0 ? 0 : (targetDist - accumulated) / segLen;
      const head: [number, number] = [
        coords[i][0] + (coords[i + 1][0] - coords[i][0]) * t,
        coords[i][1] + (coords[i + 1][1] - coords[i][1]) * t,
      ];
      partialCoords.push(head);
      return { partialCoords, headPoint: head };
    }
    accumulated += segLen;
    partialCoords.push(coords[i + 1]);
  }

  return { partialCoords: coords, headPoint: coords[coords.length - 1] };
}

function sampleVesselPosition(
  coords: [number, number][],
  segLengths: number[],
  totalLength: number,
  progress: number
): { lng: number; lat: number; headingDeg: number } {
  if (coords.length === 0) return { lng: 0, lat: 0, headingDeg: 0 };
  if (coords.length === 1 || totalLength === 0) {
    return { lng: normalizeLng(coords[0][0]), lat: coords[0][1], headingDeg: 0 };
  }

  const targetDist = Math.max(0, Math.min(1, progress)) * totalLength;
  let accumulated = 0;

  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (accumulated + segLen >= targetDist || i === segLengths.length - 1) {
      const t = segLen === 0 ? 0 : Math.min(1, (targetDist - accumulated) / segLen);
      const a = coords[i];
      const b = coords[i + 1];
      const lng = a[0] + (b[0] - a[0]) * t;
      const lat = a[1] + (b[1] - a[1]) * t;
      const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
      const dx = (b[0] - a[0]) * cosLat;
      const dy = b[1] - a[1];
      const headingDeg = (Math.atan2(dx, dy) * 180) / Math.PI;
      return { lng: normalizeLng(lng), lat, headingDeg };
    }
    accumulated += segLen;
  }

  const last = coords[coords.length - 1];
  return { lng: normalizeLng(last[0]), lat: last[1], headingDeg: 0 };
}

/** Allocation-free position lookup for the 60fps loop: writes the point into `out` */
function samplePointInto(
  coords: [number, number][],
  segLengths: number[],
  totalLength: number,
  progress: number,
  out: maplibregl.LngLat
): void {
  const targetDist = Math.max(0, Math.min(1, progress)) * totalLength;
  const lastSeg = segLengths.length - 1;
  let accumulated = 0;
  for (let i = 0; i <= lastSeg; i++) {
    const segLen = segLengths[i];
    if (accumulated + segLen >= targetDist || i === lastSeg) {
      const t = segLen === 0 ? 0 : Math.min(1, (targetDist - accumulated) / segLen);
      const a = coords[i];
      const b = coords[i + 1];
      out.lng = normalizeLng(a[0] + (b[0] - a[0]) * t);
      out.lat = a[1] + (b[1] - a[1]) * t;
      return;
    }
    accumulated += segLen;
  }
}

/** True when the point lies on the far side of the globe */
function isBehindGlobe(map: MapLibreMap, lngLat: maplibregl.LngLat): boolean {
  const transform = map.transform as unknown as {
    isLocationOccluded?: (ll: maplibregl.LngLat) => boolean;
  };
  return transform.isLocationOccluded?.(lngLat) ?? false;
}

const COMET_SPRITE_W = 24;
const COMET_SPRITE_H = 42;
const COMET_CLEAR_RADIUS = 26;
const cometSpriteCache = new Map<string, HTMLCanvasElement>();

/** Pre-renders one glowing streak per route color; frames then only call `drawImage` */
function getCometSprite(color: string): HTMLCanvasElement {
  const cached = cometSpriteCache.get(color);
  if (cached) return cached;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = COMET_SPRITE_W * scale;
  canvas.height = COMET_SPRITE_H * scale;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(scale, scale);
    const headY = 10;
    const tailY = headY + 22;
    const streak = ctx.createLinearGradient(0, headY, 0, tailY);
    streak.addColorStop(0, '#FFFFFF');
    streak.addColorStop(0.32, '#FFF5CC');
    streak.addColorStop(0.72, color);
    streak.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.strokeStyle = streak;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = 8 * scale;
    ctx.beginPath();
    ctx.moveTo(COMET_SPRITE_W / 2, headY);
    ctx.lineTo(COMET_SPRITE_W / 2, tailY);
    ctx.stroke();
  }
  cometSpriteCache.set(color, canvas);
  return canvas;
}

function formatWikiYear(year: number): string {
  return year < 0 ? `${Math.abs(year).toLocaleString('en-US')} BCE` : String(year);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Popup card for a Wikipedia archive entry, with an optional in-app preview button */
function buildWikiPopupContent(
  entry: SpanishAmericasWikiEntry,
  onPreview?: (slug: string, title?: string) => void
): HTMLDivElement {
  const catMeta = WIKI_CATEGORY_META[entry.category];
  const wikiUrl = wikiArticleUrl(entry.wikiSlug);
  const popupEl = document.createElement('div');
  popupEl.innerHTML = `
    <div style="font-family: ui-monospace, monospace; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: ${catMeta.color}; font-weight: 700;">
      ${formatWikiYear(entry.year)} · ${catMeta.label} · ${escapeHtml(entry.region)}
    </div>
    <div style="font-family: Cinzel, Georgia, serif; font-size: 14px; font-weight: 700; color: #FFFFFF; margin-top: 3px;">
      ${escapeHtml(entry.title)}
    </div>
    <p style="font-size: 11.5px; line-height: 1.45; color: rgba(232,223,202,0.9); margin-top: 5px;">
      ${escapeHtml(entry.blurb)}
    </p>
    <div data-wiki-actions style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-top: 7px;">
      <a href="${escapeHtml(wikiUrl)}" target="_blank" rel="noopener noreferrer" style="font-family: ui-monospace, monospace; font-size: 10.5px; font-weight: 700; color: #F4C430; text-decoration: underline;">
        Read full Wikipedia article ↗
      </a>
    </div>
  `;

  if (onPreview) {
    const previewBtn = document.createElement('button');
    previewBtn.type = 'button';
    previewBtn.textContent = 'Preview in Atlas';
    previewBtn.style.cssText =
      'cursor: pointer; border: 1px solid rgba(244,196,48,0.6); border-radius: 8px; background: rgba(244,196,48,0.16); padding: 5px 10px; font-family: ui-monospace, monospace; font-size: 10.5px; font-weight: 700; color: #F4C430;';
    previewBtn.addEventListener('click', () =>
      onPreview(entry.wikiSlug, entry.title)
    );
    popupEl.querySelector('[data-wiki-actions]')?.prepend(previewBtn);
  }
  return popupEl;
}

function buildWikiFeatures(entries: SpanishAmericasWikiEntry[]): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: entries.map((e) => ({
      type: 'Feature',
      properties: {
        id: e.id,
        year: e.year,
        label: `${formatWikiYear(e.year)} · ${e.title}`,
        color: WIKI_CATEGORY_META[e.category].color,
      },
      geometry: { type: 'Point', coordinates: [e.lng, e.lat] },
    })),
  };
}

function buildChapterNodeFeatures(events: HistoricalEvent[]): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: events.map((event, idx) => ({
      type: 'Feature',
      properties: {
        idx,
        year: event.year,
        power: event.power,
        color: getEventBeaconColor(event),
        label: `${event.yearDisplay} · ${
          event.title.length > 34 ? `${event.title.slice(0, 33)}…` : event.title
        }`,
      },
      geometry: {
        type: 'Point',
        coordinates: [
          event.beaconCoord?.lng ?? event.camera.lng,
          event.beaconCoord?.lat ?? event.camera.lat,
        ],
      },
    })),
  };
}

/** Keeps the route tooltip beside the pointer and inside the viewport */
function getHoverTooltipPosition(x: number, y: number): { left: number; top: number } {
  return {
    left: Math.min(x + 16, window.innerWidth - 315),
    top: Math.min(Math.max(16, y - 36), window.innerHeight - 315),
  };
}

/** Heading for the vessel-class card, since tanks, wagons & spacecraft are not ships */
function getVesselClassLabel(kind?: VesselKind): string {
  if (kind === 'spacecraft') return '🛰️ Spacecraft';
  if (kind === 'armor') return '🛡️ Vehicle Type';
  if (kind === 'caravan') return '🐎 Overland Column';
  return '⛵ Ship Type';
}

/** Reads a route feature's properties, which MapLibre returns untyped */
function readRouteInfo(p: Record<string, unknown>): RouteInfo {
  return {
    routeId: String(p.routeId || ''),
    eventIndex: Number(p.eventIndex ?? -1),
    routeName: String(p.routeName || ''),
    corridor: String(p.corridor || ''),
    explorer: String(p.explorer || ''),
    vesselName: String(p.vesselName || ''),
    shipClass: String(p.shipClass || ''),
    rigSummary: String(p.rigSummary || ''),
    shipClassColor: String(p.shipClassColor || '#F4C430'),
    shipClassLabel: String(p.shipClassLabel || getVesselClassLabel()),
    cargo: String(p.cargo || ''),
    powerLabel: String(p.powerLabel || ''),
    yearDisplay: String(p.yearDisplay || ''),
    color: String(p.color || '#F4C430'),
    isSeaLane: Boolean(p.isSeaLane),
    imageUrl: String(p.imageUrl || ''),
    imageTitle: String(p.imageTitle || ''),
  };
}

function highlightRoute(map: MapLibreMap, routeId: string) {
  if (!map.getLayer('routes-hover-highlight')) return;
  map.setFilter('routes-hover-highlight', ['==', ['get', 'routeId'], routeId]);
}

/** Computes a cinematic 3D camera framing for any clicked route line */
function flyCameraToRoute(
  map: MapLibreMap,
  route: RouteLine,
  preset: VantagePreset,
  isMobile: boolean
) {
  const pts = route.coordinates;
  if (pts.length === 0) return;

  // Compute midpoint in unwrapped coordinate space so trans-Pacific routes center in the Pacific!
  const densified = densifyUnwrappedCoords(pts, 4);
  const { segLengths, totalLength } = computeLineMetrics(densified);
  const mid = sampleVesselPosition(densified, segLengths, totalLength, 0.5);

  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const [lng, lat] of pts) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  const span = Math.max(maxLng - minLng, (maxLat - minLat) * 1.4);

  let targetZoom = 4.6;
  if (span > 160) targetZoom = 2.0;
  else if (span > 90) targetZoom = 2.5;
  else if (span > 50) targetZoom = 3.2;
  else if (span > 22) targetZoom = 4.1;
  else if (span > 8) targetZoom = 5.4;
  else if (span > 3) targetZoom = 6.8;
  else if (span > 1) targetZoom = 9.2;
  else targetZoom = 12.6;

  map.flyTo({
    ...toCameraOptions({
      center: [mid.lng, mid.lat],
      // A phone shows about a quarter of the width, and the route card covers its lower half
      zoom: isMobile ? Math.max(1.45, targetZoom - 1.5) : targetZoom,
      pitch: Math.min(targetZoom >= 3.5 ? 50 : 38, VANTAGE_TILT[preset]),
      bearing: Math.max(-28, Math.min(28, mid.headingDeg * 0.2)),
      offset: [0, isMobile ? -window.innerHeight * 0.24 : 0],
    }),
    speed: 0.9,
    curve: 1.35,
    essential: true,
  });
}

type RasterLayerId =
  | 'esri-satellite-layer'
  | 'physical-relief-layer'
  | 'shaded-relief-layer';

/** Paint values for one basemap. Every mode sets every field, so no style leaks into the next. */
interface BasemapPalette {
  /** Visible raster layers and their paint; rasters not listed are hidden */
  rasters: Partial<Record<RasterLayerId, Record<string, unknown>>>;
  /** Shows Carto's own roads, land cover & buildings */
  showLanduse: boolean;
  background: string;
  water: string;
  waterShadow: string;
  waterway: string;
  borderCountry: string;
  borderCountryWidth: number;
  borderCountryOutline: string;
  borderMinor: string;
  waterLabel: string;
  waterLabelHalo: string;
  placeLabelMajor: string;
  placeLabelMinor: string;
  placeLabelHalo: string;
  hillshadeShadow: string;
  hillshadeHighlight: string;
  hillshadeAccent: string;
}

const NIGHT_INK_LABELS = {
  waterLabel: 'rgba(186, 222, 248, 0.78)',
  waterLabelHalo: 'rgba(5, 12, 24, 0.92)',
  placeLabelMajor: '#FFF6E0',
  placeLabelMinor: 'rgba(246, 239, 222, 0.9)',
  placeLabelHalo: 'rgba(6, 10, 18, 0.92)',
  hillshadeShadow: 'rgba(5, 10, 22, 0.74)',
  hillshadeHighlight: 'rgba(212, 204, 188, 0.22)',
  hillshadeAccent: 'rgba(20, 34, 54, 0.38)',
};

const BASEMAP_PALETTES: Record<MapVisualStyle, BasemapPalette> = {
  // Bright documentary satellite with warm cream/gold borders
  'johnny-harris': {
    ...NIGHT_INK_LABELS,
    rasters: { 'esri-satellite-layer': {} },
    showLanduse: false,
    background: '#091526',
    water: 'rgba(6, 18, 34, 0.34)',
    waterShadow: 'rgba(4, 10, 20, 0.22)',
    waterway: 'rgba(114, 224, 255, 0.38)',
    borderCountry: 'rgba(248, 233, 192, 0.58)',
    borderCountryWidth: 1.35,
    borderCountryOutline: 'rgba(6, 10, 18, 0.65)',
    borderMinor: 'rgba(248, 233, 192, 0.22)',
  },
  // Slate-navy ocean against warm-charcoal continents
  'dark-editorial': {
    ...NIGHT_INK_LABELS,
    rasters: {},
    showLanduse: true,
    background: '#141B29',
    water: '#0A1526',
    waterShadow: '#07101E',
    waterway: 'rgba(92, 225, 230, 0.28)',
    borderCountry: 'rgba(232, 223, 202, 0.42)',
    borderCountryWidth: 1.35,
    borderCountryOutline: 'rgba(6, 10, 18, 0.5)',
    borderMinor: 'rgba(232, 223, 202, 0.16)',
  },
  // Natural-color physical geography. The physical map ends at zoom 8 and turns blocky near
  // it, so it fades early and the sharper shaded relief underneath carries close-up terrain.
  'physical-relief': {
    ...NIGHT_INK_LABELS,
    rasters: {
      'shaded-relief-layer': {
        'raster-opacity': 1,
        'raster-saturation': 0.1,
        'raster-hue-rotate': 0,
        'raster-brightness-max': 0.84,
        'raster-contrast': 0.14,
      },
      'physical-relief-layer': {
        'raster-opacity': [
          'interpolate',
          ['linear'],
          ['zoom'],
          6.5,
          1,
          9,
          0.16,
        ],
      },
    },
    showLanduse: false,
    background: '#16324A',
    water: 'rgba(8, 44, 82, 0.44)',
    waterShadow: 'rgba(6, 30, 58, 0.2)',
    waterway: 'rgba(28, 98, 158, 0.62)',
    borderCountry: 'rgba(255, 250, 235, 0.86)',
    borderCountryWidth: 1.5,
    borderCountryOutline: 'rgba(20, 32, 30, 0.62)',
    borderMinor: 'rgba(28, 38, 34, 0.32)',
    hillshadeShadow: 'rgba(16, 26, 24, 0.5)',
    hillshadeHighlight: 'rgba(255, 252, 238, 0.2)',
    hillshadeAccent: 'rgba(40, 58, 48, 0.24)',
  },
  // Antique vellum land, sepia ink, and a deep nautical-chart ocean
  'vintage-parchment': {
    rasters: {
      'shaded-relief-layer': {
        'raster-opacity': 0.3,
        'raster-saturation': -0.62,
        'raster-hue-rotate': 28,
        'raster-brightness-max': 0.72,
        'raster-contrast': 0.4,
      },
    },
    showLanduse: false,
    background: '#D8C7A0',
    water: '#1C2D3D',
    waterShadow: '#162431',
    waterway: 'rgba(28, 45, 61, 0.5)',
    borderCountry: 'rgba(62, 42, 20, 0.82)',
    borderCountryWidth: 1.3,
    borderCountryOutline: 'rgba(203, 182, 139, 0.55)',
    borderMinor: 'rgba(62, 42, 20, 0.34)',
    waterLabel: 'rgba(226, 205, 160, 0.86)',
    waterLabelHalo: 'rgba(20, 33, 46, 0.9)',
    placeLabelMajor: '#2C1D0E',
    placeLabelMinor: '#3E2A14',
    placeLabelHalo: 'rgba(233, 218, 182, 0.9)',
    hillshadeShadow: 'rgba(74, 48, 20, 0.5)',
    hillshadeHighlight: 'rgba(255, 246, 220, 0.24)',
    hillshadeAccent: 'rgba(112, 78, 38, 0.24)',
  },
};

const RASTER_LAYER_IDS: RasterLayerId[] = [
  'shaded-relief-layer',
  'physical-relief-layer',
  'esri-satellite-layer',
];

/** Layers this component adds, which basemap restyling must leave alone */
const ATLAS_LAYER_PREFIXES = [
  'tordesillas-',
  'wind-gyres-',
  'wiki-archive-',
  'hispaniola-',
  'five-tribes-',
  'aztec-empire-',
  'inca-suyus-',
  'substage-',
  'routes-',
  'route-motion-',
  'route-beacons',
  'era-sea-lanes',
  'chapter-nodes-',
  'custom-overlay-',
];

const LANDUSE_LAYER_PREFIXES = [
  'landcover',
  'park_',
  'landuse',
  'aeroway',
  'tunnel_',
  'road_',
  'rail',
  'bridge_',
  'building',
  'roadname_',
  'poi_',
  'housenumber',
];

/** Restyles the Carto + Esri layers into one of the four documentary basemaps */
function applyDocumentaryMapStyle(map: MapLibreMap, mode: MapVisualStyle) {
  const palette = BASEMAP_PALETTES[mode];

  for (const id of RASTER_LAYER_IDS) {
    if (!map.getLayer(id)) continue;
    const paint = palette.rasters[id];
    map.setLayoutProperty(id, 'visibility', paint ? 'visible' : 'none');
    for (const [prop, value] of Object.entries(paint ?? {})) {
      map.setPaintProperty(id, prop as 'raster-opacity', value as number);
    }
  }

  if (map.getLayer('terrain-hillshade')) {
    map.setPaintProperty('terrain-hillshade', 'hillshade-shadow-color', palette.hillshadeShadow);
    map.setPaintProperty('terrain-hillshade', 'hillshade-highlight-color', palette.hillshadeHighlight);
    map.setPaintProperty('terrain-hillshade', 'hillshade-accent-color', palette.hillshadeAccent);
  }

  const layers = map.getStyle()?.layers ?? [];
  for (const layer of layers) {
    const id = layer.id;
    if (
      layer.type === 'raster' ||
      layer.type === 'hillshade' ||
      ATLAS_LAYER_PREFIXES.some((prefix) => id.startsWith(prefix))
    ) {
      continue;
    }

    if (id === 'background') {
      map.setPaintProperty(id, 'background-color', palette.background);
    } else if (LANDUSE_LAYER_PREFIXES.some((prefix) => id.startsWith(prefix))) {
      map.setLayoutProperty(id, 'visibility', palette.showLanduse ? 'visible' : 'none');
    } else if (id === 'water') {
      map.setPaintProperty(id, 'fill-color', palette.water);
    } else if (id === 'water_shadow') {
      map.setPaintProperty(id, 'fill-color', palette.waterShadow);
    } else if (id === 'waterway') {
      map.setPaintProperty(id, 'line-color', palette.waterway);
    } else if (id === 'boundary_country_inner') {
      map.setPaintProperty(id, 'line-color', palette.borderCountry);
      map.setPaintProperty(id, 'line-width', palette.borderCountryWidth);
    } else if (id === 'boundary_country_outline') {
      map.setPaintProperty(id, 'line-color', palette.borderCountryOutline);
    } else if (id === 'boundary_state' || id === 'boundary_county') {
      map.setPaintProperty(id, 'line-color', palette.borderMinor);
    } else if (layer.type === 'symbol') {
      if (id.startsWith('watername_') || id === 'waterway_label') {
        map.setPaintProperty(id, 'text-color', palette.waterLabel);
        map.setPaintProperty(id, 'text-halo-color', palette.waterLabelHalo);
        map.setPaintProperty(id, 'text-halo-width', 1.6);
      } else {
        map.setPaintProperty(
          id,
          'text-color',
          id.startsWith('place_continent') || id.startsWith('place_country')
            ? palette.placeLabelMajor
            : palette.placeLabelMinor
        );
        map.setPaintProperty(id, 'text-halo-color', palette.placeLabelHalo);
        map.setPaintProperty(id, 'text-halo-width', 1.85);
      }
    }
  }
}

/** Flat vessel icon, shown when the 3D fleet canvas is unavailable */
function getVesselSvgMarkup(kind: VesselKind, color: string, size: number): string {
  if (kind === 'caravan') {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="12" fill="${color}" fill-opacity="0.26"/>
        <circle cx="16" cy="16" r="8.5" fill="#0B101B" stroke="${color}" stroke-width="2.2"/>
        <polygon points="16,5.5 20,17.5 16,15 12,17.5" fill="#FFFFFF"/>
        <circle cx="16" cy="19.5" r="2.2" fill="${color}"/>
      </svg>
    `;
  }

  if (kind === 'steamboat') {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="13" fill="${color}" fill-opacity="0.26"/>
        <path d="M16 3 L22.5 12 L21 26 L11 26 L9.5 12 Z" fill="${color}" stroke="#FFFFFF" stroke-width="1.6"/>
        <rect x="12.5" y="11" width="7" height="9" rx="1.5" fill="#0B101B"/>
        <circle cx="14.3" cy="14.5" r="1.3" fill="#FFFFFF"/>
        <circle cx="17.7" cy="14.5" r="1.3" fill="#FFFFFF"/>
      </svg>
    `;
  }

  if (kind === 'galley') {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="13.5" fill="${color}" fill-opacity="0.26"/>
        <path d="M5 11 L12 13 M5 15 L12 16.5 M5 19 L12 20 M27 11 L20 13 M27 15 L20 16.5 M27 19 L20 20" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M16 2.5 C19.5 8 20.4 13 20 22 L16 29 L12 22 C11.6 13 12.5 8 16 2.5 Z" fill="${color}" stroke="#FFFFFF" stroke-width="1.4"/>
        <path d="M9.5 12.5 Q16 9 22.5 12.5 L21.5 18 Q16 15 10.5 18 Z" fill="#E3A548" stroke="#A8321F" stroke-width="1.2"/>
      </svg>
    `;
  }

  if (kind === 'warship') {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="13.5" fill="${color}" fill-opacity="0.26"/>
        <path d="M16 2 L20.5 11 L20.5 26 L18.5 29 L13.5 29 L11.5 26 L11.5 11 Z" fill="#64748B" stroke="#FFFFFF" stroke-width="1.4"/>
        <path d="M16 6 V11 M16 26.5 V22.5" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="16" cy="11.5" r="1.9" fill="#0B101B"/>
        <circle cx="16" cy="22.5" r="1.9" fill="#0B101B"/>
        <rect x="13.6" y="14.2" width="4.8" height="5.6" rx="1" fill="${color}"/>
      </svg>
    `;
  }

  if (kind === 'armor') {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="13.5" fill="${color}" fill-opacity="0.26"/>
        <rect x="8" y="9" width="4" height="17" rx="1.6" fill="#0B101B"/>
        <rect x="20" y="9" width="4" height="17" rx="1.6" fill="#0B101B"/>
        <path d="M11 11 L13 8.5 H19 L21 11 V25 H11 Z" fill="${color}" stroke="#FFFFFF" stroke-width="1.4"/>
        <path d="M16 17 V3.5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
        <circle cx="16" cy="18" r="3.4" fill="#0B101B" stroke="#FFFFFF" stroke-width="1.4"/>
      </svg>
    `;
  }

  if (kind === 'spacecraft') {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="13.5" fill="${color}" fill-opacity="0.26"/>
        <path d="M11 16 H21" stroke="#FFFFFF" stroke-width="1.4"/>
        <rect x="2.5" y="12.5" width="8.5" height="7" fill="#2563EB" stroke="#CFE8FF" stroke-width="1.1"/>
        <rect x="21" y="12.5" width="8.5" height="7" fill="#2563EB" stroke="#CFE8FF" stroke-width="1.1"/>
        <path d="M16 4.5 L19.5 11.5 V22 H12.5 V11.5 Z" fill="#F4C430" stroke="#FFFFFF" stroke-width="1.4"/>
        <path d="M13.8 23.5 L16 28.5 L18.2 23.5 Z" fill="#67E8F9"/>
      </svg>
    `;
  }

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="13.5" fill="${color}" fill-opacity="0.28"/>
      <path d="M16 2.5 L22 12 L20.2 26 C18.5 27.8 13.5 27.8 11.8 26 L10 12 Z" fill="${color}" stroke="#FFFFFF" stroke-width="1.5"/>
      <path d="M9 12.5 Q16 8.5 23 12.5 L21.8 16.8 Q16 13.8 10.2 16.8 Z" fill="#FFFFFF"/>
      <path d="M10.5 18.2 Q16 15.2 21.5 18.2 L20.5 21.8 Q16 19.5 11.5 21.8 Z" fill="#FFF8E7" fill-opacity="0.95"/>
      <circle cx="16" cy="6.5" r="1.6" fill="#FFFFFF"/>
    </svg>
  `;
}

/** Memoized because the app re-renders on every camera frame to move the compass */
export const AtlasGlobe = memo(forwardRef<AtlasGlobeHandle, AtlasGlobeProps>(
  (
    {
      events,
      activeIndex,
      selectedYear,
      onSelectIndex,
      hasEntered,
      mapVisualStyle = 'johnny-harris',
      routeCategories = DEFAULT_ROUTE_CATEGORIES,
      powerFilters = DEFAULT_POWER_FILTERS,
      showSeaLanes = true,
      showTordesillasBorder = false,
      showWindGyres = false,
      showGeoPhotoPins = true,
      activeEmpireExhibit = null,
      onOpenEmpireExhibit,
      activeSubStageId = null,
      onSelectSubStage,
      hideSubStageCard = false,
      isDrawerCollapsed = false,
      phoneBottomInsetPx = 0,
      onInspectRoute,
      terrainEnabled: terrainEnabledProp,
      recenterTick = 0,
      cameraNavTick = 0,
      vantagePreset = 'orbital',
      onCameraMove,
      onActiveShipCountChange,
      customOverlayGeoJSON = null,
      showWikiPins = true,
      extraWikiEntries,
      onOpenWikiSlug,
      performanceTier = 'auto',
      isPinDropArmed = false,
      onInspectCoordinate,
    },
    ref
  ) => {
    const {
      isLowPowerDevice,
      isMobile,
      isPageVisible,
      maxMapPixelRatio,
      maxThreePixelRatio,
      maxTileCacheSize,
      maxCometsPerRoute,
      recommendedDefaultTerrain,
    } = usePerformanceProfile(performanceTier);
    const terrainEnabled = terrainEnabledProp ?? recommendedDefaultTerrain;

    const containerRef = useRef<HTMLDivElement | null>(null);
    const fleetCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const cometCanvasRef = useRef<HTMLCanvasElement | null>(null);
    /** Overlay size in CSS px plus the comet canvas pixel ratio */
    const overlaySizeRef = useRef({ width: 1, height: 1, cometDpr: 1 });
    const fleet3DRef = useRef<Fleet3DRenderer | null>(null);
    const mapRef = useRef<MapLibreMap | null>(null);
    const mapLoadedRef = useRef(false);
    const animFrameRef = useRef<number | null>(null);
    const orbitFrameRef = useRef<number | null>(null);
    const fleetFrameRef = useRef<number | null>(null);
    const beaconsRef = useRef<ManagedBeacon[]>([]);
    const shipsRef = useRef<ManagedShip[]>([]);
    const fleetLoopRef = useRef<FleetLoopControl | null>(null);
    const prewarmTimerRef = useRef<number | null>(null);
    /** Chapter whose popup opens once its beacon mounts (set when its map node is clicked) */
    const pendingBeaconPopupRef = useRef<number | null>(null);
    const milestonePopupRef = useRef<Popup | null>(null);
    const lastAnimatedEventKeyRef = useRef<string>('');

    // Live screen-projected DOM refs for 60fps Tordesillas & Hispaniola infographic callouts
    const tordesillasCardRefs = useRef<Record<string, HTMLDivElement | null>>({});
    const hispaniolaPinRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    const hispaniolaChipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    const hispaniolaLineRefs = useRef<Record<string, SVGLineElement | null>>({});
    const hispaniolaDotRefs = useRef<Record<string, SVGCircleElement | null>>({});
    const geoPhotoPinRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    const syncSpatialOverlaysRef = useRef<() => void>(() => {});

    const subStageDrag = useDraggableWindow();
    const hispBannerDrag = useDraggableWindow();
    const hispSpotDrag = useDraggableWindow();

    const terrainEnabledRef = useRef(terrainEnabled);
    terrainEnabledRef.current = terrainEnabled;
    const hasEnteredRef = useRef(hasEntered);
    hasEnteredRef.current = hasEntered;
    const showTordesillasRef = useRef(showTordesillasBorder);
    showTordesillasRef.current = showTordesillasBorder;
    const isDrawerCollapsedRef = useRef(isDrawerCollapsed);
    isDrawerCollapsedRef.current = isDrawerCollapsed;
    const mapVisualStyleRef = useRef(mapVisualStyle);
    mapVisualStyleRef.current = mapVisualStyle;
    const eventsRef = useRef(events);
    eventsRef.current = events;
    const onSelectIndexRef = useRef(onSelectIndex);
    onSelectIndexRef.current = onSelectIndex;
    const onCameraMoveRef = useRef(onCameraMove);
    onCameraMoveRef.current = onCameraMove;
    const onOpenWikiSlugRef = useRef(onOpenWikiSlug);
    onOpenWikiSlugRef.current = onOpenWikiSlug;
    const isPageVisibleRef = useRef(isPageVisible);
    isPageVisibleRef.current = isPageVisible;
    const maxThreePixelRatioRef = useRef(maxThreePixelRatio);
    maxThreePixelRatioRef.current = maxThreePixelRatio;
    const isPhone = usePhoneViewport();
    const onInspectRouteRef = useRef(onInspectRoute);
    onInspectRouteRef.current = onInspectRoute;
    const pinDropRef = useRef({ isPinDropArmed, onInspectCoordinate });
    pinDropRef.current = { isPinDropArmed, onInspectCoordinate };
    const isMobileRef = useRef(isMobile);
    isMobileRef.current = isMobile;
    const vantagePresetRef = useRef(vantagePreset);
    vantagePresetRef.current = vantagePreset;

    /** True while a finger or mouse button is down on the globe, and shortly after */
    const isUserPointerInteractingRef = useRef(false);
    /** The last view chosen for the reader, to tell their own tilt and zoom apart from it */
    const autoViewRef = useRef({ zoom: 0, pitch: 0 });
    const hasManualTiltRef = useRef(false);
    const zoomBiasRef = useRef(0);
    /** Year set by a control that also flies the camera, so the year must not move it too */
    const directedYearRef = useRef<number | null>(null);

    const wikiEntriesById = useMemo(() => {
      const byId = new Map<string, SpanishAmericasWikiEntry>();
      for (const entry of [
        ...SPANISH_AMERICAS_WIKI_ARCHIVE,
        ...(extraWikiEntries ?? []),
      ]) {
        if (!byId.has(entry.id)) byId.set(entry.id, entry);
      }
      return byId;
    }, [extraWikiEntries]);
    const wikiEntriesByIdRef = useRef(wikiEntriesById);
    wikiEntriesByIdRef.current = wikiEntriesById;

    const [hoveredRoute, setHoveredRoute] = useState<HoveredRouteInfo | null>(
      null
    );
    /** Route or vessel the reader tapped; its card replaces the hover tooltip */
    const [inspectedRoute, setInspectedRoute] = useState<RouteInfo | null>(null);
    const inspectedRouteIdRef = useRef('');
    inspectedRouteIdRef.current = inspectedRoute?.routeId ?? '';
    const [showHispaniolaInfographic, setShowHispaniolaInfographic] =
      useState(true);
    const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(
      null
    );
    const [subStageLightboxImg, setSubStageLightboxImg] =
      useState<CampaignSubStageImage | null>(null);
    const prevSubStageIdRef = useRef<string | null>(null);
    const hoverTooltipRef = useRef<HTMLDivElement | null>(null);
    const hoveredRouteIdRef = useRef('');

    const activeEvent = events[activeIndex];
    const activeSubTimeline = activeEvent
      ? CAMPAIGN_SUB_TIMELINES[activeEvent.id] ?? null
      : null;
    const activeSubStage: CampaignSubStage | null =
      activeSubTimeline?.stages.find((s) => s.id === activeSubStageId) ?? null;
    const isHispaniolaChapter =
      hasEntered && activeEvent?.id === HISPANIOLA_CHAPTER_ID;
    const isTrailOfTearsChapter =
      hasEntered && activeEvent?.id === 'trail-of-tears-1830';
    const isAztecTerritoryVisible =
      hasEntered &&
      (activeEmpireExhibit === 'aztec' ||
        activeEvent?.id === 'cortes-tenochtitlan-1519' ||
        activeEvent?.id === 'aztec-purepecha-tlaxcala-1478');
    const isIncaTerritoryVisible =
      hasEntered &&
      (activeEmpireExhibit === 'inca' ||
        activeEvent?.id === 'pizarro-inca-1532' ||
        activeEvent?.id === 'inca-civil-war-1529');
    const isTordesillasActive = hasEntered && showTordesillasBorder;
    const activeGeoPhotoPins: GeoPhotoPin[] =
      hasEntered && showGeoPhotoPins && activeEvent
        ? CHAPTER_GEO_PHOTO_PINS[activeEvent.id] ?? []
        : [];
    const selectedHotspot: HispaniolaHotspot | null =
      HISPANIOLA_INFOGRAPHIC_HOTSPOTS.find((h) => h.id === selectedHotspotId) ??
      null;

    const closeAllPopups = () => {
      beaconsRef.current.forEach((b) => b.popup.remove());
      milestonePopupRef.current?.remove();
      setInspectedRoute(null);
    };

    const getChapterView = (event: HistoricalEvent): VantageCamera => {
      const view = resolveVantageCamera(
        event.camera,
        vantagePresetRef.current,
        isMobileRef.current,
        event.beaconCoord,
        isDrawerCollapsedRef.current
      );
      // The infographic is laid out around the island and collapses into a pile from orbit
      if (event.id === HISPANIOLA_CHAPTER_ID) {
        view.zoom = Math.max(view.zoom, event.camera.zoom - 0.6);
      }
      return view;
    };

    /** Records an automatic view, so later zooming and tilting count as the reader's own */
    const trackAutoView = ({ zoom, pitch }: VantageCamera, keepsManualTilt = false) => {
      autoViewRef.current = { zoom, pitch };
      zoomBiasRef.current = 0;
      if (!keepsManualTilt) hasManualTiltRef.current = false;
    };

    /** Notes the tilt a gesture or the 2D/3D button left behind */
    const noteManualTilt = (pitch: number) => {
      hasManualTiltRef.current =
        Math.abs(pitch - autoViewRef.current.pitch) > MANUAL_TILT_DEG;
    };

    const noteManualZoom = (zoom: number) => {
      zoomBiasRef.current = Math.max(
        -MAX_ZOOM_BIAS,
        Math.min(MAX_ZOOM_BIAS, zoom - autoViewRef.current.zoom)
      );
    };

    const inspectRoute = (info: RouteInfo) => {
      closeAllPopups();
      hoveredRouteIdRef.current = '';
      setHoveredRoute(null);
      setInspectedRoute(info);
      onInspectRouteRef.current?.();
    };

    const frameRoute = (routeId: string) => {
      const map = mapRef.current;
      const route = eventsRef.current
        .flatMap((ev) => ev.routes)
        .find((r) => r.id === routeId);
      if (map && route) {
        flyCameraToRoute(map, route, vantagePresetRef.current, isMobileRef.current);
      }
    };

    const openWikiPopup = (map: MapLibreMap, entry: SpanishAmericasWikiEntry) => {
      closeAllPopups();
      milestonePopupRef.current = new maplibregl.Popup({
        offset: 14,
        closeButton: true,
        closeOnClick: false,
        maxWidth: '295px',
        className: 'atlas-dark-popup',
      })
        .setLngLat([entry.lng, entry.lat])
        .setDOMContent(buildWikiPopupContent(entry, onOpenWikiSlugRef.current))
        .addTo(map);
    };

    /** Sizes the 3D fleet & 2D comet canvases to the globe within the pixel-ratio budget */
    const resizeOverlayCanvases = (width: number, height: number) => {
      if (width <= 0 || height <= 0) return;
      const maxDpr = maxThreePixelRatioRef.current;
      const cometDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      overlaySizeRef.current = { width, height, cometDpr };
      if (cometCanvasRef.current) {
        cometCanvasRef.current.width = Math.round(width * cometDpr);
        cometCanvasRef.current.height = Math.round(height * cometDpr);
      }
      fleet3DRef.current?.setMaxPixelRatio(maxDpr);
      fleet3DRef.current?.setSize(width, height);
    };

    // Expose Google Earth camera controls & route-focus methods to parent HUD / StoryDrawer
    useImperativeHandle(ref, () => ({
      zoomBy: (delta: number) => {
        const map = mapRef.current;
        if (!map) return;
        const zoom = map.getZoom() + delta;
        noteManualZoom(zoom);
        map.easeTo({ zoom, duration: 380 });
      },
      toggleTilt: () => {
        const map = mapRef.current;
        if (!map) return;
        const nextPitch = map.getPitch() > 25 ? 0 : 56;
        noteManualTilt(nextPitch);
        map.easeTo({ pitch: nextPitch, duration: 550 });
      },
      orbitBy: (deltaBearing: number) => {
        const map = mapRef.current;
        if (!map) return;
        map.easeTo({
          bearing: map.getBearing() + deltaBearing,
          pitch: Math.max(
            map.getPitch(),
            Math.min(42, VANTAGE_TILT[vantagePresetRef.current])
          ),
          duration: 500,
        });
      },
      resetNorth: () => {
        const map = mapRef.current;
        if (!map) return;
        hasManualTiltRef.current = false;
        map.easeTo({
          bearing: 0,
          pitch: Math.min(35, VANTAGE_TILT[vantagePresetRef.current]),
          duration: 600,
        });
      },
      flyToRouteById: frameRoute,
      flyToMilestone: (milestone: TimelineMilestoneNote) => {
        const map = mapRef.current;
        if (!map) return;
        closeAllPopups();

        const popupEl = document.createElement('div');
        popupEl.className = 'atlas-popup-card';
        popupEl.innerHTML = `
          ${
            milestone.imageUrl
              ? `<img src="${milestone.imageUrl}" alt="${milestone.title.replace(/"/g, '&quot;')}" loading="lazy" onerror="this.style.display='none'" style="width: 100%; height: 108px; object-fit: cover; object-position: center 22%; border-radius: 8px; margin-bottom: 7px; border: 1px solid rgba(255,255,255,0.14); display: block;" />`
              : ''
          }
          <div style="font-family: ui-monospace, monospace; font-size: 9.5px; letter-spacing: 0.14em; text-transform: uppercase; color: ${milestone.color}; font-weight: 700;">
            ${milestone.yearLabel} · Timeline Context Note
          </div>
          <div style="font-family: Cinzel, Georgia, serif; font-size: 13.5px; font-weight: 700; color: #FFFFFF; margin-top: 3px;">
            ${milestone.title}
          </div>
          <p style="font-size: 11px; line-height: 1.45; color: rgba(232,223,202,0.88); margin-top: 5px;">
            ${milestone.summary}
          </p>
        `;

        const popup = new maplibregl.Popup({
          offset: 14,
          closeButton: true,
          closeOnClick: false,
          maxWidth: '285px',
          className: 'atlas-dark-popup',
        })
          .setLngLat([milestone.location.lng, milestone.location.lat])
          .setDOMContent(popupEl)
          .addTo(map);

        milestonePopupRef.current = popup;

        map.flyTo({
          ...toCameraOptions(
            resolveVantageCamera(
              milestone.location,
              vantagePresetRef.current,
              isMobileRef.current,
              undefined,
              isDrawerCollapsedRef.current
            )
          ),
          speed: 0.85,
          curve: 1.05,
          essential: true,
        });
      },
      flyToWikiEntry: (entry: SpanishAmericasWikiEntry) => {
        const map = mapRef.current;
        if (!map) return;

        directedYearRef.current = entry.year;
        openWikiPopup(map, entry);

        map.easeTo({
          center: [entry.lng, entry.lat],
          zoom: Math.max(map.getZoom(), 6.0),
          bearing: map.getBearing(),
          pitch: map.getPitch(),
          duration: 1050,
          essential: true,
        });
      },
      flyToCamera: ({ lng, lat, zoom, pitch, bearing, besideDrawer }: FlyToCameraTarget) => {
        const map = mapRef.current;
        if (!map) return;
        closeAllPopups();
        const isDrawerBeside = !isDrawerCollapsedRef.current && window.innerWidth >= 768;
        map.flyTo({
          center: [lng, lat],
          zoom,
          ...(besideDrawer && {
            padding: { left: isDrawerBeside ? STORY_DRAWER_EDGE_PX : 0, right: 0 },
          }),
          pitch: Math.min(
            pitch ?? map.getPitch(),
            VANTAGE_TILT[vantagePresetRef.current]
          ),
          bearing: bearing ?? map.getBearing(),
          speed: 0.9,
          curve: 1.3,
          essential: true,
        });
      },
    }));

    // 1. Initialize MapLibre GL JS v5 Globe with Johnny Harris Satellite + Google Earth Mouse Controls
    useEffect(() => {
      if (!containerRef.current || mapRef.current) return;

      const map = new maplibregl.Map({
        container: containerRef.current,
        minZoom: 1.25,
        maxPitch: 80,
        aroundCenter: true,
        boxZoom: false,
        pitchWithRotate: true,
        dragRotate: true,
        touchPitch: true,
        touchZoomRotate: true,
        doubleClickZoom: true,
        fadeDuration: 280,
        // Fixed for the life of the map: MapLibre has no public setter for this option
        maxTileCacheSize,
        cancelPendingTileRequestsWhileZooming: true,
        refreshExpiredTiles: false,
        pixelRatio: Math.min(window.devicePixelRatio || 1, maxMapPixelRatio),
        canvasContextAttributes: {
          antialias: !isLowPowerDevice,
          powerPreference: 'high-performance',
        },
        style: CARTO_DARK_MATTER_GL_STYLE,
        center: [-24, 18],
        ...getIntroCamera(isMobile),
      });

      // Tune scroll-wheel & pinch zoom to feel crisp and cursor-targeted like Google Earth
      map.scrollZoom.setWheelZoomRate(1 / 220);
      map.scrollZoom.setZoomRate(1 / 80);

      // Google Earth Shift+Left-Drag AND Middle-Click Drag 3D Tilt & Orbit handler
      const canvasContainer = map.getCanvasContainer();
      let geOrbitActive = false;
      let lastX = 0;
      let lastY = 0;

      // "What happened right here?" reads a spot from a Shift+click, a long press, or, while it
      // is armed, a plain click. The first two also end in a browser click, which must not open
      // whatever lies under the pointer.
      let ignoreClicksUntil = 0;
      const inspectSpot = (clientX: number, clientY: number): boolean => {
        const { onInspectCoordinate: inspect } = pinDropRef.current;
        if (!inspect) return false;
        const box = canvasContainer.getBoundingClientRect();
        const point = new maplibregl.Point(clientX - box.left, clientY - box.top);
        // The sky around the globe has no coordinates.
        if (!map.transform.isPointOnMapSurface(point)) return false;
        const { lng, lat } = map.unproject(point);
        inspect({ lng: normalizeLng(lng), lat });
        return true;
      };

      /** Where a Shift+press started, until it moves far enough to be an orbit drag */
      let shiftPress: { x: number; y: number } | null = null;
      let longPressTimer = 0;
      let longPressStart: { x: number; y: number } | null = null;
      const cancelLongPress = () => {
        window.clearTimeout(longPressTimer);
        longPressStart = null;
      };
      const onTouchStart = (e: TouchEvent) => {
        cancelLongPress();
        // A second finger starts a pinch, and markers have taps of their own.
        if (e.touches.length !== 1 || e.target !== map.getCanvas()) return;
        const { clientX, clientY } = e.touches[0];
        longPressStart = { x: clientX, y: clientY };
        longPressTimer = window.setTimeout(() => {
          longPressStart = null;
          // The finger is still down. Its release sets the final limit below.
          if (inspectSpot(clientX, clientY)) ignoreClicksUntil = Infinity;
        }, LONG_PRESS_MS);
      };
      const onTouchMove = (e: TouchEvent) => {
        if (!longPressStart) return;
        const { clientX, clientY } = e.touches[0];
        const moved = Math.hypot(clientX - longPressStart.x, clientY - longPressStart.y);
        if (moved > LONG_PRESS_SLOP_PX) cancelLongPress();
      };
      const onTouchEnd = () => {
        cancelLongPress();
        if (ignoreClicksUntil === Infinity) ignoreClicksUntil = performance.now() + 400;
      };

      const onPointerDown = (e: MouseEvent) => {
        if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
          e.preventDefault();
          e.stopPropagation();
          geOrbitActive = true;
          lastX = e.clientX;
          lastY = e.clientY;
          shiftPress =
            e.button === 0 && e.target === map.getCanvas()
              ? { x: e.clientX, y: e.clientY }
              : null;
          map.dragPan.disable();
          canvasContainer.style.cursor = 'grabbing';
        }
      };

      const onPointerMove = (e: MouseEvent) => {
        if (!geOrbitActive) return;
        if (shiftPress) {
          const moved = Math.hypot(e.clientX - shiftPress.x, e.clientY - shiftPress.y);
          if (moved <= SHIFT_CLICK_SLOP_PX) return;
          shiftPress = null;
        }
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        const nextBearing = map.getBearing() + dx * 0.42;
        const nextPitch = Math.max(0, Math.min(78, map.getPitch() - dy * 0.36));
        map.jumpTo({ bearing: nextBearing, pitch: nextPitch });
      };

      const onPointerUp = () => {
        if (!geOrbitActive) return;
        geOrbitActive = false;
        noteManualTilt(map.getPitch());
        map.dragPan.enable();
        canvasContainer.style.cursor = '';
        // MapLibre never saw this press, so its own click event can't report it reliably.
        if (shiftPress && inspectSpot(shiftPress.x, shiftPress.y)) {
          ignoreClicksUntil = performance.now() + 400;
        }
        shiftPress = null;
      };

      // Google Earth Right-Double-Click to Zoom Out
      let lastRightClick = 0;
      const onContextMenu = (e: MouseEvent) => {
        const now = performance.now();
        if (now - lastRightClick < 340) {
          e.preventDefault();
          const zoom = map.getZoom() - 1.5;
          noteManualZoom(zoom);
          map.easeTo({ zoom, duration: 420 });
        }
        lastRightClick = now;
      };

      // Year changes leave the camera alone while the reader is holding the globe. The release
      // is heard on `window`, because it can happen over the panels.
      let pointerCooldown = 0;
      const onGlobeHeld = () => {
        window.clearTimeout(pointerCooldown);
        isUserPointerInteractingRef.current = true;
      };
      const onGlobeReleased = (e?: MouseEvent | TouchEvent) => {
        if (!isUserPointerInteractingRef.current) return;
        if (e && 'touches' in e && e.touches.length > 0) return;
        window.clearTimeout(pointerCooldown);
        pointerCooldown = window.setTimeout(() => {
          isUserPointerInteractingRef.current = false;
        }, POINTER_COOLDOWN_MS);
      };
      canvasContainer.addEventListener('mousedown', onGlobeHeld, { capture: true });
      canvasContainer.addEventListener('touchstart', onGlobeHeld, {
        capture: true,
        passive: true,
      });
      map.on('dragstart', onGlobeHeld);
      map.on('dragend', () => onGlobeReleased());
      const releaseEvents = ['mouseup', 'touchend', 'touchcancel'] as const;
      releaseEvents.forEach((type) => window.addEventListener(type, onGlobeReleased));

      // Only gestures carry an original event; the app's own camera moves do not
      map.on('pitchend', (e) => {
        if (e.originalEvent) noteManualTilt(map.getPitch());
      });
      map.on('zoomend', (e) => {
        if (e.originalEvent) noteManualZoom(map.getZoom());
      });

      canvasContainer.addEventListener('mousedown', onPointerDown, {
        capture: true,
      });
      window.addEventListener('mousemove', onPointerMove);
      window.addEventListener('mouseup', onPointerUp);
      canvasContainer.addEventListener('contextmenu', onContextMenu);
      canvasContainer.addEventListener('touchstart', onTouchStart, { passive: true });
      canvasContainer.addEventListener('touchmove', onTouchMove, { passive: true });
      canvasContainer.addEventListener('touchend', onTouchEnd);
      canvasContainer.addEventListener('touchcancel', onTouchEnd);

      map.on('style.load', () => {
        map.setProjection({ type: 'globe' });

        // Add ESRI World Imagery right above background for natural Johnny Harris satellite continents
        if (!map.getSource('esri-world-imagery')) {
          map.addSource('esri-world-imagery', {
            type: 'raster',
            tiles: [ESRI_WORLD_IMAGERY_TILES],
            tileSize: 256,
            maxzoom: 19,
            attribution: 'Tiles &copy; Esri',
          });
        }

        // Relief basemaps (hidden sources request no tiles until their style is chosen)
        if (!map.getSource('physical-relief-tiles')) {
          map.addSource('physical-relief-tiles', {
            type: 'raster',
            tiles: [ESRI_PHYSICAL_MAP_TILES],
            tileSize: 256,
            maxzoom: 8,
            attribution: 'Tiles &copy; Esri',
          });
        }
        if (!map.getSource('shaded-relief-tiles')) {
          map.addSource('shaded-relief-tiles', {
            type: 'raster',
            tiles: [ESRI_SHADED_RELIEF_TILES],
            tileSize: 256,
            maxzoom: 13,
            attribution: 'Tiles &copy; Esri',
          });
        }

        const styleLayers = map.getStyle()?.layers ?? [];
        const afterBackgroundId = styleLayers[1]?.id;

        if (!map.getLayer('shaded-relief-layer')) {
          map.addLayer(
            {
              id: 'shaded-relief-layer',
              type: 'raster',
              source: 'shaded-relief-tiles',
              layout: { visibility: 'none' },
              paint: { 'raster-fade-duration': 420 },
            },
            afterBackgroundId
          );
        }
        if (!map.getLayer('physical-relief-layer')) {
          map.addLayer(
            {
              id: 'physical-relief-layer',
              type: 'raster',
              source: 'physical-relief-tiles',
              layout: { visibility: 'none' },
              paint: {
                'raster-brightness-max': 0.92,
                'raster-contrast': 0.12,
                'raster-saturation': 0.24,
                'raster-fade-duration': 420,
              },
            },
            afterBackgroundId
          );
        }

        if (!map.getLayer('esri-satellite-layer')) {
          map.addLayer(
            {
              id: 'esri-satellite-layer',
              type: 'raster',
              source: 'esri-world-imagery',
              minzoom: 0,
              maxzoom: 22,
              paint: {
                'raster-brightness-min': 0.03,
                'raster-brightness-max': 0.86,
                'raster-contrast': 0.06,
                'raster-saturation': -0.04,
                'raster-fade-duration': 420,
              },
            },
            afterBackgroundId
          );
        }

        applyDocumentaryMapStyle(map, mapVisualStyleRef.current);

        if (typeof map.setSky === 'function') {
          map.setSky({
            'sky-color': '#050B16',
            'horizon-color': '#1D3E66',
            'fog-color': '#0A1526',
            'sky-horizon-blend': 0.42,
            'horizon-fog-blend': 0.12,
            'fog-ground-blend': 0.04,
            'atmosphere-blend': 0.52,
          });
        }
      });

      map.on('load', () => {
        mapLoadedRef.current = true;

        if (!map.getSource('aws-terrarium')) {
          map.addSource('aws-terrarium', {
            type: 'raster-dem',
            tiles: [
              'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
            ],
            encoding: 'terrarium',
            tileSize: 256,
            maxzoom: 11,
          });
        }

        if (!map.getSource('aws-terrarium-hillshade')) {
          map.addSource('aws-terrarium-hillshade', {
            type: 'raster-dem',
            tiles: [
              'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
            ],
            encoding: 'terrarium',
            tileSize: 256,
            maxzoom: 10,
          });
        }

        const firstBoundaryOrSymbolId = map
          .getStyle()
          .layers?.find(
            (l) => l.id.startsWith('boundary_') || l.type === 'symbol'
          )?.id;

        if (!map.getLayer('terrain-hillshade')) {
          map.addLayer(
            {
              id: 'terrain-hillshade',
              type: 'hillshade',
              source: 'aws-terrarium-hillshade',
              layout: {
                visibility: terrainEnabledRef.current ? 'visible' : 'none',
              },
              paint: {
                'hillshade-exaggeration': 0.28,
                'hillshade-shadow-color': 'rgba(5, 10, 22, 0.74)',
                'hillshade-highlight-color': 'rgba(212, 204, 188, 0.22)',
                'hillshade-accent-color': 'rgba(20, 34, 54, 0.38)',
              },
            },
            firstBoundaryOrSymbolId
          );
        }

        if (terrainEnabledRef.current) {
          map.setTerrain({
            source: 'aws-terrarium',
            exaggeration: 1.45,
          });
        }

        // 0. Johnny Harris–style Geopolitical Division Borders (1494 Tordesillas & 1529 Zaragoza)
        //    + Conquest of Hispaniola (5 Taíno Cacicazgos territorial polygons)
        const firstSymbolId = map
          .getStyle()
          .layers?.find((l) => l.type === 'symbol')?.id;

        const tordesillasGeo = buildTordesillasDivisionGeoJSON();
        map.addSource('tordesillas-bands', {
          type: 'geojson',
          data: tordesillasGeo.bands,
        });
        map.addSource('tordesillas-lines', {
          type: 'geojson',
          data: tordesillasGeo.lines,
        });

        const initTordVis =
          hasEnteredRef.current && showTordesillasRef.current
            ? 'visible'
            : 'none';

        map.addLayer(
          {
            id: 'tordesillas-bands-fill',
            type: 'fill',
            source: 'tordesillas-bands',
            layout: { visibility: initTordVis },
            paint: {
              'fill-color': ['get', 'color'],
              'fill-opacity': ['get', 'opacity'],
            },
          },
          firstSymbolId
        );

        map.addLayer(
          {
            id: 'tordesillas-seam-glow',
            type: 'line',
            source: 'tordesillas-lines',
            filter: ['==', ['get', 'kind'], 'seam'],
            layout: {
              visibility: initTordVis,
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': '#FFFDF7',
              'line-width': 12,
              'line-opacity': 0.2,
              'line-blur': 5,
            },
          },
          firstSymbolId
        );

        map.addLayer(
          {
            id: 'tordesillas-seam-casing',
            type: 'line',
            source: 'tordesillas-lines',
            filter: ['==', ['get', 'kind'], 'seam'],
            layout: {
              visibility: initTordVis,
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': 'rgba(5, 10, 18, 0.88)',
              'line-width': 7,
              'line-opacity': 0.92,
            },
          },
          firstSymbolId
        );

        map.addLayer(
          {
            id: 'tordesillas-trim-line',
            type: 'line',
            source: 'tordesillas-lines',
            filter: ['==', ['get', 'kind'], 'trim'],
            layout: {
              visibility: initTordVis,
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': 2.1,
              'line-opacity': 0.88,
            },
          },
          firstSymbolId
        );

        map.addLayer(
          {
            id: 'tordesillas-seam-dash',
            type: 'line',
            source: 'tordesillas-lines',
            filter: ['==', ['get', 'kind'], 'seam'],
            layout: {
              visibility: initTordVis,
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': '#FFFDF7',
              'line-width': 2.7,
              'line-opacity': 0.98,
              'line-dasharray': [3, 2.2],
            },
          },
          firstSymbolId
        );

        const windGyresGeo = buildGlobalWindGyresGeoJSON();
        map.addSource('wind-gyres', {
          type: 'geojson',
          data: windGyresGeo.lines,
        });
        map.addSource('wind-gyres-labels', {
          type: 'geojson',
          data: windGyresGeo.labels,
        });

        map.addLayer(
          {
            id: 'wind-gyres-glow',
            type: 'line',
            source: 'wind-gyres',
            layout: {
              visibility: 'none',
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': 9,
              'line-opacity': 0.16,
              'line-blur': 5,
            },
          },
          firstSymbolId
        );

        map.addLayer(
          {
            id: 'wind-gyres-line',
            type: 'line',
            source: 'wind-gyres',
            layout: {
              visibility: 'none',
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': 2.6,
              'line-opacity': 0.88,
              'line-dasharray': [4, 3],
            },
          },
          firstSymbolId
        );

        map.addLayer({
          id: 'wind-gyres-label-layer',
          type: 'symbol',
          source: 'wind-gyres-labels',
          layout: {
            visibility: 'none',
            'text-field': ['get', 'label'],
            'text-size': 11,
            'text-letter-spacing': 0.06,
            'text-allow-overlap': true,
          },
          paint: {
            'text-color': ['get', 'color'],
            'text-halo-color': '#050912',
            'text-halo-width': 2.0,
          },
        });

        // Geo-Plotted Wikipedia Archive (built-in entries + `extraWikiEntries`)
        map.addSource('wiki-archive-source', {
          type: 'geojson',
          data: buildWikiFeatures([...wikiEntriesByIdRef.current.values()]),
        });

        map.addLayer({
          id: 'wiki-archive-glow',
          type: 'circle',
          source: 'wiki-archive-source',
          layout: { visibility: 'none' },
          paint: {
            'circle-radius': 15,
            'circle-color': ['get', 'color'],
            'circle-opacity': 0.22,
            'circle-blur': 0.75,
          },
        });

        map.addLayer({
          id: 'wiki-archive-dots',
          type: 'circle',
          source: 'wiki-archive-source',
          layout: { visibility: 'none' },
          paint: {
            'circle-radius': 4.4,
            'circle-color': ['get', 'color'],
            'circle-opacity': 0.78,
            'circle-stroke-width': 1.3,
            'circle-stroke-color': '#060B15',
          },
        });

        // Geo-anchored labels for Wikipedia events highlighted by the scrubbed timeline year!
        map.addLayer({
          id: 'wiki-archive-active-labels',
          type: 'symbol',
          source: 'wiki-archive-source',
          layout: {
            visibility: 'none',
            'text-field': ['get', 'label'],
            'text-size': 10.5,
            'text-offset': [0, 1.35],
            'text-anchor': 'top',
            'text-max-width': 15,
            'text-optional': true,
          },
          paint: {
            'text-color': '#FFFDF7',
            'text-halo-color': '#050912',
            'text-halo-width': 1.8,
          },
        });

        const cacicazgosGeo = buildHispaniolaCacicazgosGeoJSON();
        map.addSource('hispaniola-cacicazgos', {
          type: 'geojson',
          data: cacicazgosGeo.polygons,
        });
        map.addSource('hispaniola-cacicazgos-labels', {
          type: 'geojson',
          data: cacicazgosGeo.labels,
        });

        map.addLayer(
          {
            id: 'hispaniola-cacicazgos-fill',
            type: 'fill',
            source: 'hispaniola-cacicazgos',
            layout: { visibility: 'none' },
            paint: {
              'fill-color': ['get', 'color'],
              'fill-opacity': 0.17,
            },
          },
          firstSymbolId
        );

        map.addLayer(
          {
            id: 'hispaniola-cacicazgos-outline-casing',
            type: 'line',
            source: 'hispaniola-cacicazgos',
            layout: {
              visibility: 'none',
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': 'rgba(6, 10, 18, 0.8)',
              'line-width': 3.8,
            },
          },
          firstSymbolId
        );

        map.addLayer(
          {
            id: 'hispaniola-cacicazgos-outline',
            type: 'line',
            source: 'hispaniola-cacicazgos',
            layout: {
              visibility: 'none',
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': 2.1,
              'line-dasharray': [2.6, 2],
            },
          },
          firstSymbolId
        );

        map.addLayer({
          id: 'hispaniola-cacicazgos-label-layer',
          type: 'symbol',
          source: 'hispaniola-cacicazgos-labels',
          layout: {
            visibility: 'none',
            'text-field': ['get', 'label'],
            'text-font': HOSTED_SEMIBOLD_FONT,
            'text-size': 11,
            'text-letter-spacing': 0.12,
            'text-anchor': 'center',
            'text-allow-overlap': false,
          },
          paint: {
            'text-color': ['get', 'color'],
            'text-halo-color': 'rgba(5, 9, 16, 0.96)',
            'text-halo-width': 2.2,
          },
        });

        // 0b. Trail of Tears (1830–1842) Five Southeastern Homeland Origin Polygons
        const homelandsGeo = buildFiveTribesHomelandsGeoJSON();
        map.addSource('five-tribes-homelands', {
          type: 'geojson',
          data: homelandsGeo.polygons,
        });
        map.addSource('five-tribes-homelands-labels', {
          type: 'geojson',
          data: homelandsGeo.labels,
        });

        map.addLayer(
          {
            id: 'five-tribes-homelands-fill',
            type: 'fill',
            source: 'five-tribes-homelands',
            layout: { visibility: 'none' },
            paint: {
              'fill-color': ['get', 'color'],
              'fill-opacity': 0.18,
            },
          },
          firstSymbolId
        );

        map.addLayer(
          {
            id: 'five-tribes-homelands-outline',
            type: 'line',
            source: 'five-tribes-homelands',
            layout: {
              visibility: 'none',
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': 2.2,
              'line-dasharray': [2.5, 2],
            },
          },
          firstSymbolId
        );

        map.addLayer({
          id: 'five-tribes-homelands-label-layer',
          type: 'symbol',
          source: 'five-tribes-homelands-labels',
          layout: {
            visibility: 'none',
            'text-field': ['get', 'label'],
            'text-font': HOSTED_SEMIBOLD_FONT,
            'text-size': 10.5,
            'text-letter-spacing': 0.1,
            'text-anchor': 'center',
            'text-allow-overlap': false,
          },
          paint: {
            'text-color': ['get', 'color'],
            'text-halo-color': 'rgba(5, 9, 16, 0.96)',
            'text-halo-width': 2.2,
          },
        });

        // 0c. Aztec Triple Alliance (1428–1521) & Inca Four-Suyus (1438–1533) Territory Overlays
        const aztecGeo = buildAztecEmpireGeoJSON();
        map.addSource('aztec-empire', { type: 'geojson', data: aztecGeo.polygons });
        map.addSource('aztec-empire-labels', { type: 'geojson', data: aztecGeo.labels });
        map.addLayer(
          {
            id: 'aztec-empire-fill',
            type: 'fill',
            source: 'aztec-empire',
            layout: { visibility: 'none' },
            paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.16 },
          },
          firstSymbolId
        );
        map.addLayer(
          {
            id: 'aztec-empire-outline',
            type: 'line',
            source: 'aztec-empire',
            layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': 2.2,
              'line-dasharray': [2.5, 2],
            },
          },
          firstSymbolId
        );
        map.addLayer({
          id: 'aztec-empire-label-layer',
          type: 'symbol',
          source: 'aztec-empire-labels',
          layout: {
            visibility: 'none',
            'text-field': ['get', 'label'],
            'text-font': HOSTED_SEMIBOLD_FONT,
            'text-size': 10.5,
            'text-letter-spacing': 0.1,
            'text-anchor': 'center',
            'text-allow-overlap': false,
          },
          paint: {
            'text-color': ['get', 'color'],
            'text-halo-color': 'rgba(5, 9, 16, 0.96)',
            'text-halo-width': 2.2,
          },
        });

        const incaGeo = buildIncaTawantinsuyuGeoJSON();
        map.addSource('inca-suyus', { type: 'geojson', data: incaGeo.polygons });
        map.addSource('inca-suyus-labels', { type: 'geojson', data: incaGeo.labels });
        map.addLayer(
          {
            id: 'inca-suyus-fill',
            type: 'fill',
            source: 'inca-suyus',
            layout: { visibility: 'none' },
            paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.16 },
          },
          firstSymbolId
        );
        map.addLayer(
          {
            id: 'inca-suyus-outline',
            type: 'line',
            source: 'inca-suyus',
            layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': 2.2,
              'line-dasharray': [2.5, 2],
            },
          },
          firstSymbolId
        );
        map.addLayer({
          id: 'inca-suyus-label-layer',
          type: 'symbol',
          source: 'inca-suyus-labels',
          layout: {
            visibility: 'none',
            'text-field': ['get', 'label'],
            'text-font': HOSTED_SEMIBOLD_FONT,
            'text-size': 10.5,
            'text-letter-spacing': 0.1,
            'text-anchor': 'center',
            'text-allow-overlap': false,
          },
          paint: {
            'text-color': ['get', 'color'],
            'text-halo-color': 'rgba(5, 9, 16, 0.96)',
            'text-halo-width': 2.2,
          },
        });

        // 0d. Caller-supplied historical overlay (migrations, empires, fronts, cables), kept
        //     beneath sea lanes, routes & beacons and styled by its own feature properties
        map.addSource('custom-overlay-polygons', { type: 'geojson', data: EMPTY_FEATURES });
        map.addSource('custom-overlay-lines', { type: 'geojson', data: EMPTY_FEATURES });
        map.addSource('custom-overlay-labels', { type: 'geojson', data: EMPTY_FEATURES });
        map.addLayer(
          {
            id: 'custom-overlay-polygons-fill',
            type: 'fill',
            source: 'custom-overlay-polygons',
            paint: {
              'fill-color': ['coalesce', ['get', 'color'], '#F4C430'],
              'fill-opacity': ['coalesce', ['get', 'opacity'], 0.18],
            },
          },
          firstSymbolId
        );
        map.addLayer(
          {
            id: 'custom-overlay-polygons-outline',
            type: 'line',
            source: 'custom-overlay-polygons',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': ['coalesce', ['get', 'color'], '#F4C430'],
              'line-width': 1.8,
              'line-opacity': 0.85,
            },
          },
          firstSymbolId
        );
        map.addLayer(
          {
            id: 'custom-overlay-lines-glow',
            type: 'line',
            source: 'custom-overlay-lines',
            filter: ['!=', ['get', 'glow'], false],
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': ['coalesce', ['get', 'color'], '#F4C430'],
              'line-width': ['*', ['coalesce', ['get', 'width'], 2.4], 3.6],
              'line-opacity': 0.22,
              'line-blur': 5,
            },
          },
          firstSymbolId
        );
        map.addLayer(
          {
            id: 'custom-overlay-lines-solid',
            type: 'line',
            source: 'custom-overlay-lines',
            filter: ['!', IS_DASHED_OVERLAY_LINE],
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': ['coalesce', ['get', 'color'], '#F4C430'],
              'line-width': ['coalesce', ['get', 'width'], 2.4],
              'line-opacity': ['coalesce', ['get', 'opacity'], 0.9],
            },
          },
          firstSymbolId
        );
        map.addLayer(
          {
            id: 'custom-overlay-lines-dashed',
            type: 'line',
            source: 'custom-overlay-lines',
            filter: IS_DASHED_OVERLAY_LINE,
            layout: { 'line-join': 'round', 'line-cap': 'butt' },
            paint: {
              'line-color': ['coalesce', ['get', 'color'], '#F4C430'],
              'line-width': ['coalesce', ['get', 'width'], 2.4],
              'line-opacity': ['coalesce', ['get', 'opacity'], 0.9],
              'line-dasharray': [3, 2.2],
            },
          },
          firstSymbolId
        );
        map.addLayer({
          id: 'custom-overlay-labels-dot',
          type: 'circle',
          source: 'custom-overlay-labels',
          filter: ['has', 'dotRadius'],
          paint: {
            'circle-radius': ['get', 'dotRadius'],
            'circle-color': ['coalesce', ['get', 'color'], '#FFF6E0'],
            'circle-stroke-width': 2.5,
            'circle-stroke-color': '#080E1A',
          },
        });
        map.addLayer({
          id: 'custom-overlay-labels-text',
          type: 'symbol',
          source: 'custom-overlay-labels',
          layout: {
            'text-field': [
              'coalesce',
              ['get', 'label'],
              ['get', 'name'],
              ['get', 'title'],
              '',
            ],
            'text-font': HOSTED_SEMIBOLD_FONT,
            'text-size': ['coalesce', ['get', 'size'], 11],
            'text-letter-spacing': 0.08,
            'text-max-width': 13,
            'text-anchor': ['case', ['has', 'dotRadius'], 'top', 'center'],
            'text-offset': [
              'case',
              ['has', 'dotRadius'],
              ['literal', [0, 1]],
              ['literal', [0, 0]],
            ],
            'text-allow-overlap': false,
          },
          paint: {
            'text-color': ['coalesce', ['get', 'color'], '#FFF6E0'],
            'text-halo-color': 'rgba(5, 9, 16, 0.96)',
            'text-halo-width': 2.2,
          },
        });

        // Background historical sea-lanes active during the current era
        map.addSource('era-sea-lanes', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });

        // Progressive animated route ribbon
        map.addSource('active-routes', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });

        // Static route geometry for instant hover, click, arrows & curved explorer labels
        map.addSource('active-routes-meta', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });

        // Static route midpoint explorer labels (point symbols are 100% safe & fast on 3D globe terrain)
        map.addSource('active-route-labels', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });

        // 60fps directional gradient comet pulses streaming along travel lines
        map.addSource('route-motion-pulses', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });

        map.addSource('route-beacons', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });

        // Campaign Sub-Timeline active leg & landmark pins (Cortés & Pizarro)
        map.addSource('substage-route', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
        map.addSource('substage-landmarks', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });

        // 1. Background Era Sea Lanes (glow + hit target)
        map.addLayer({
          id: 'era-sea-lanes-line',
          type: 'line',
          source: 'era-sea-lanes',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': 1.8,
            'line-opacity': 0.44,
            'line-dasharray': [2, 3],
          },
        });

        map.addLayer({
          id: 'era-sea-lanes-hit-area',
          type: 'line',
          source: 'era-sea-lanes',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#FFFFFF',
            'line-width': 26,
            'line-opacity': 0.001,
          },
        });

        // 2. Active Chapter Routes: Glow + Segmented Origin->Destination Gradient Core + Hover Highlight + Arrows + Explorer Labels
        map.addLayer({
          id: 'routes-glow',
          type: 'line',
          source: 'active-routes',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': 12,
            'line-opacity': 0.42,
            'line-blur': 6,
          },
        });

        map.addLayer({
          id: 'routes-core',
          type: 'line',
          source: 'active-routes',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['get', 'strokeWidth'],
            'line-opacity': ['get', 'strokeOpacity'],
          },
        });

        map.addLayer({
          id: 'routes-hover-highlight',
          type: 'line',
          source: 'active-routes-meta',
          filter: ['==', ['get', 'routeId'], ''],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#FFFFFF',
            'line-width': 6.5,
            'line-opacity': 0.8,
            'line-blur': 1.5,
          },
        });

        map.addLayer({
          id: 'routes-midpoint-labels',
          type: 'symbol',
          source: 'active-route-labels',
          layout: {
            'text-field': ['get', 'lineLabel'],
            'text-font': HOSTED_SEMIBOLD_FONT,
            'text-size': 10.5,
            'text-letter-spacing': 0.1,
            'text-offset': [0, -1.2],
            'text-anchor': 'center',
            'text-allow-overlap': false,
          },
          paint: {
            'text-color': '#FFF7E2',
            'text-halo-color': 'rgba(6, 10, 18, 0.95)',
            'text-halo-width': 2.0,
          },
        });

        // 3. Directional Comet Gradient Pulses streaming along routes in screen/globe space
        map.addLayer({
          id: 'route-motion-pulses-layer',
          type: 'circle',
          source: 'route-motion-pulses',
          paint: {
            'circle-radius': ['get', 'radius'],
            'circle-color': ['get', 'color'],
            'circle-opacity': ['get', 'opacity'],
            'circle-blur': ['get', 'blur'],
          },
        });

        map.addLayer({
          id: 'routes-hit-area',
          type: 'line',
          source: 'active-routes-meta',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#FFFFFF',
            'line-width': 26,
            'line-opacity': 0.001,
          },
        });

        map.addLayer({
          id: 'route-beacons-halo',
          type: 'circle',
          source: 'route-beacons',
          paint: {
            'circle-radius': 11,
            'circle-color': ['get', 'color'],
            'circle-opacity': 0.42,
            'circle-blur': 0.8,
          },
        });

        map.addLayer({
          id: 'route-beacons-core',
          type: 'circle',
          source: 'route-beacons',
          paint: {
            'circle-radius': 4.5,
            'circle-color': '#FFFFFF',
            'circle-stroke-width': 2,
            'circle-stroke-color': ['get', 'color'],
          },
        });

        // 3b. Every chapter as a GPU circle. Only the active chapter also gets a DOM beacon.
        map.addSource('chapter-nodes', {
          type: 'geojson',
          data: buildChapterNodeFeatures(eventsRef.current),
        });
        map.addLayer({
          id: 'chapter-nodes-glow',
          type: 'circle',
          source: 'chapter-nodes',
          layout: { visibility: 'none' },
          paint: {
            'circle-radius': 13,
            'circle-color': ['get', 'color'],
            'circle-opacity': 0.36,
            'circle-blur': 0.55,
          },
        });
        map.addLayer({
          id: 'chapter-nodes-core',
          type: 'circle',
          source: 'chapter-nodes',
          layout: { visibility: 'none' },
          paint: {
            'circle-radius': 4.2,
            'circle-color': ['get', 'color'],
            'circle-stroke-width': 2,
            'circle-stroke-color': '#FFFFFF',
          },
        });
        map.addLayer({
          id: 'chapter-nodes-label',
          type: 'symbol',
          source: 'chapter-nodes',
          layout: {
            visibility: 'none',
            'text-font': HOSTED_SEMIBOLD_FONT,
            'text-size': 10.5,
            'text-max-width': 14,
            'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
            'text-radial-offset': 1.25,
            'text-justify': 'auto',
          },
          paint: {
            'text-color': '#FFF7E2',
            'text-halo-color': 'rgba(6, 10, 18, 0.95)',
            'text-halo-width': 1.9,
          },
        });

        // 4. Campaign Sub-Timeline Highlighted Path & Landmark Pins (Cortés & Pizarro)
        map.addLayer({
          id: 'substage-route-glow',
          type: 'line',
          source: 'substage-route',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': 14,
            'line-opacity': 0.55,
            'line-blur': 6,
          },
        });

        map.addLayer({
          id: 'substage-route-core',
          type: 'line',
          source: 'substage-route',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#FFFDF7',
            'line-width': 3.6,
            'line-opacity': 0.98,
          },
        });

        map.addLayer({
          id: 'substage-landmarks-circle',
          type: 'circle',
          source: 'substage-landmarks',
          paint: {
            'circle-radius': 7,
            'circle-color': ['get', 'color'],
            'circle-stroke-width': 2.4,
            'circle-stroke-color': '#FFFFFF',
          },
        });

        map.addLayer({
          id: 'substage-landmarks-label',
          type: 'symbol',
          source: 'substage-landmarks',
          layout: {
            'text-field': ['get', 'name'],
            'text-font': HOSTED_SEMIBOLD_FONT,
            'text-size': 11,
            'text-offset': [0, -1.4],
            'text-anchor': 'bottom',
            'text-allow-overlap': true,
          },
          paint: {
            'text-color': '#FFFDF7',
            'text-halo-color': 'rgba(5, 9, 16, 0.96)',
            'text-halo-width': 2.2,
          },
        });

        // Hover previews a route on a mouse; a click or tap pins its card
        const canHover = window.matchMedia('(hover: hover)').matches;
        const interactiveLineLayers = [
          'routes-hit-area',
          'era-sea-lanes-hit-area',
        ];

        const handleRouteHover = (e: MapLayerMouseEvent) => {
          const feat = e.features?.[0];
          if (!feat || !feat.properties) {
            handleRouteLeave();
            return;
          }

          map.getCanvas().style.cursor = 'pointer';
          if (inspectedRouteIdRef.current) return;
          const routeId = String(feat.properties.routeId || '');

          // Still on the same line: slide the tooltip without re-rendering the globe component
          if (routeId === hoveredRouteIdRef.current && hoverTooltipRef.current) {
            const { left, top } = getHoverTooltipPosition(e.point.x, e.point.y);
            hoverTooltipRef.current.style.left = `${left}px`;
            hoverTooltipRef.current.style.top = `${top}px`;
            return;
          }
          hoveredRouteIdRef.current = routeId;

          highlightRoute(map, routeId);
          setHoveredRoute({
            ...readRouteInfo(feat.properties),
            x: e.point.x,
            y: e.point.y,
          });
        };

        const handleRouteLeave = () => {
          hoveredRouteIdRef.current = '';
          setHoveredRoute(null);
          map.getCanvas().style.cursor = '';
          highlightRoute(map, inspectedRouteIdRef.current);
        };

        if (canHover) {
          interactiveLineLayers.forEach((layerId) => {
            map.on('mousemove', layerId, handleRouteHover);
            map.on('mouseleave', layerId, handleRouteLeave);
          });
        }

        const pointLayers = [
          'chapter-nodes-core',
          'chapter-nodes-glow',
          'wiki-archive-dots',
        ];
        map.on('mouseenter', pointLayers, () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', pointLayers, () => {
          map.getCanvas().style.cursor = '';
        });

        // One click handler with a fixed priority, so stacked targets never fire together.
        // The chapter glow ranks below Wikipedia dots: it only widens the tap target.
        const clickPriority = [
          'chapter-nodes-core',
          'wiki-archive-dots',
          'chapter-nodes-glow',
          ...interactiveLineLayers,
        ];
        map.on('click', (e: MapMouseEvent) => {
          if (performance.now() < ignoreClicksUntil) return;
          if (pinDropRef.current.isPinDropArmed) {
            inspectSpot(e.originalEvent.clientX, e.originalEvent.clientY);
            return;
          }
          const hits = map.queryRenderedFeatures(e.point, {
            layers: clickPriority,
          });
          for (const layerId of clickPriority) {
            const props = hits.find((h) => h.layer.id === layerId)?.properties;
            if (!props) continue;
            if (layerId === 'wiki-archive-dots') {
              const entry = wikiEntriesByIdRef.current.get(String(props.id));
              if (entry) openWikiPopup(map, entry);
            } else if (layerId.startsWith('chapter-nodes-')) {
              const clickedIdx = Number(props.idx);
              closeAllPopups();
              pendingBeaconPopupRef.current = clickedIdx;
              onSelectIndexRef.current(clickedIdx);
            } else {
              inspectRoute(readRouteInfo(props));
            }
            return;
          }
          setInspectedRoute(null);
        });
      });

      // Camera telemetry re-renders the whole app, so it is rounded, capped at ~12fps, and
      // skipped while only the center moves. `moveend` then reports the resting position.
      let lastTelemetryPush = 0;
      let lastBearing = NaN;
      let lastPitch = NaN;
      let lastZoom = NaN;
      let settleTimer: number | null = null;

      const emitCameraTelemetry = () => {
        const center = map.getCenter();
        lastTelemetryPush = performance.now();
        lastBearing = Math.round(map.getBearing());
        lastPitch = Math.round(map.getPitch());
        lastZoom = Math.round(map.getZoom() * 20);
        onCameraMoveRef.current?.({
          bearing: map.getBearing(),
          pitch: map.getPitch(),
          zoom: map.getZoom(),
          lng: normalizeLng(center.lng),
          lat: center.lat,
        });
      };

      map.on('move', () => {
        syncSpatialOverlaysRef.current();
        if (performance.now() - lastTelemetryPush < 80) return;
        if (
          Math.round(map.getBearing()) === lastBearing &&
          Math.round(map.getPitch()) === lastPitch &&
          Math.round(map.getZoom() * 20) === lastZoom
        ) {
          return;
        }
        emitCameraTelemetry();
      });

      map.on('moveend', () => {
        syncSpatialOverlaysRef.current();
        // The intro orbit and Shift-drag call jumpTo(), which fires `moveend` every frame,
        // so wait for the camera to rest before reporting.
        if (settleTimer !== null) window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(emitCameraTelemetry, 90);
      });

      mapRef.current = map;

      // Initialize hardware-accelerated 3D Historical Ship Models overlay
      let resizeObs: ResizeObserver | null = null;
      if (fleetCanvasRef.current && !fleet3DRef.current) {
        try {
          fleet3DRef.current = new Fleet3DRenderer(fleetCanvasRef.current);
        } catch (err) {
          // Phones can refuse a second WebGL context; vessels then use flat SVG icons
          console.warn('3D fleet renderer unavailable, using flat vessel icons', err);
        }
        resizeOverlayCanvases(
          containerRef.current.clientWidth,
          containerRef.current.clientHeight
        );

        resizeObs = new ResizeObserver((entries) => {
          const rect = entries[0]?.contentRect;
          if (rect) resizeOverlayCanvases(rect.width, rect.height);
        });
        resizeObs.observe(containerRef.current);
      }

      return () => {
        resizeObs?.disconnect();
        fleet3DRef.current?.dispose();
        fleet3DRef.current = null;
        canvasContainer.removeEventListener('mousedown', onPointerDown, {
          capture: true,
        });
        window.removeEventListener('mousemove', onPointerMove);
        window.removeEventListener('mouseup', onPointerUp);
        canvasContainer.removeEventListener('contextmenu', onContextMenu);
        cancelLongPress();
        canvasContainer.removeEventListener('touchstart', onTouchStart);
        canvasContainer.removeEventListener('touchmove', onTouchMove);
        canvasContainer.removeEventListener('touchend', onTouchEnd);
        canvasContainer.removeEventListener('touchcancel', onTouchEnd);
        canvasContainer.removeEventListener('mousedown', onGlobeHeld, { capture: true });
        canvasContainer.removeEventListener('touchstart', onGlobeHeld, { capture: true });
        releaseEvents.forEach((type) => window.removeEventListener(type, onGlobeReleased));
        window.clearTimeout(pointerCooldown);
        isUserPointerInteractingRef.current = false;

        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        if (orbitFrameRef.current) cancelAnimationFrame(orbitFrameRef.current);
        if (fleetFrameRef.current) cancelAnimationFrame(fleetFrameRef.current);
        if (settleTimer !== null) window.clearTimeout(settleTimer);
        if (prewarmTimerRef.current !== null) window.clearTimeout(prewarmTimerRef.current);
        fleetLoopRef.current = null;
        shipsRef.current.forEach(({ marker }) => marker.remove());
        shipsRef.current = [];
        beaconsRef.current.forEach(({ marker, popup }) => {
          popup.remove();
          marker.remove();
        });
        beaconsRef.current = [];
        map.remove();
        mapRef.current = null;
        mapLoadedRef.current = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // 1a. Follow pixel-ratio budget changes (tier override, window crossing the phone breakpoint)
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;
      const mapDpr = Math.min(window.devicePixelRatio || 1, maxMapPixelRatio);
      if (map.getPixelRatio() !== mapDpr) map.setPixelRatio(mapDpr);
      resizeOverlayCanvases(
        overlaySizeRef.current.width,
        overlaySizeRef.current.height
      );
      // `maxCometsPerRoute` mounts or unmounts the comet canvas, which then needs a size
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [maxMapPixelRatio, maxThreePixelRatio, maxCometsPerRoute]);

    // 1b. Switch between the four documentary basemaps
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;
      const run = () => applyDocumentaryMapStyle(map, mapVisualStyle);
      if (mapLoadedRef.current) run();
      else map.once('load', run);
    }, [mapVisualStyle]);

    // 2. Gentle 3D Earth Orbit while on Intro Screen (!hasEntered)
    useEffect(() => {
      const map = mapRef.current;
      if (!map || hasEntered) {
        if (orbitFrameRef.current) {
          cancelAnimationFrame(orbitFrameRef.current);
          orbitFrameRef.current = null;
        }
        return;
      }

      let lastTimestamp = performance.now();
      let currentLng = -24;

      const spinStep = (now: number) => {
        if (hasEnteredRef.current) return;
        const dtSec = Math.min((now - lastTimestamp) / 1000, 0.1);
        lastTimestamp = now;
        currentLng = normalizeLng(currentLng - dtSec * 4.8);
        map.jumpTo({
          center: [currentLng, 18],
          ...getIntroCamera(isMobileRef.current),
        });
        orbitFrameRef.current = requestAnimationFrame(spinStep);
      };

      if (mapLoadedRef.current) {
        orbitFrameRef.current = requestAnimationFrame(spinStep);
      } else {
        map.once('load', () => {
          if (!hasEntered) {
            lastTimestamp = performance.now();
            orbitFrameRef.current = requestAnimationFrame(spinStep);
          }
        });
      }

      return () => {
        if (orbitFrameRef.current) {
          cancelAnimationFrame(orbitFrameRef.current);
          orbitFrameRef.current = null;
        }
      };
    }, [hasEntered]);

    // 3. Toggle 3D Terrain DEM & Hillshade dynamically
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;

      const applyTerrain = () => {
        if (terrainEnabled) {
          if (map.getSource('aws-terrarium')) {
            map.setTerrain({
              source: 'aws-terrarium',
              exaggeration: 1.45,
            });
          }
          if (map.getLayer('terrain-hillshade')) {
            map.setLayoutProperty('terrain-hillshade', 'visibility', 'visible');
          }
        } else {
          map.setTerrain(null);
          if (map.getLayer('terrain-hillshade')) {
            map.setLayoutProperty('terrain-hillshade', 'visibility', 'none');
          }
        }
      };

      if (mapLoadedRef.current) {
        applyTerrain();
      } else {
        map.once('load', applyTerrain);
      }
    }, [terrainEnabled]);

    // 4. Mount the ONE pulsing DOM beacon, for the active chapter (hidden on the intro globe)
    useEffect(() => {
      const map = mapRef.current;
      const event = hasEntered ? events[activeIndex] : undefined;
      if (!map || !event) return;

      const color = getEventBeaconColor(event);
      const powerLabel = POWER_META[event.power].shortLabel;

      const wrapper = document.createElement('button');
      wrapper.type = 'button';
      wrapper.setAttribute('aria-label', `${event.yearDisplay}: ${event.title}`);
      wrapper.className =
        'group flex h-7 w-7 cursor-pointer items-center justify-center focus:outline-none';

      const pulseEl = document.createElement('span');
      pulseEl.className = 'absolute h-5 w-5 animate-ping rounded-full';
      pulseEl.style.backgroundColor = color;
      pulseEl.style.opacity = '0.82';

      const coreEl = document.createElement('span');
      coreEl.className =
        'relative z-10 h-3 w-3 rounded-full border-2 border-white shadow-lg';
      coreEl.style.backgroundColor = '#FFFFFF';
      coreEl.style.transform = 'scale(1.45)';
      coreEl.style.boxShadow = `0 0 16px ${color}`;

      wrapper.appendChild(pulseEl);
      wrapper.appendChild(coreEl);

      const leadGalleryImg = getChapterGallery(event.id)[0];
      const popupContent = document.createElement('div');
      popupContent.className = 'atlas-popup-card';
      popupContent.innerHTML = `
          ${
            leadGalleryImg
              ? `<img src="${leadGalleryImg.url}" alt="${leadGalleryImg.title.replace(/"/g, '&quot;')}" loading="lazy" onload="this.style.objectFit=(this.naturalWidth/Math.max(1,this.naturalHeight)<1.25)?'contain':'cover'" onerror="this.style.display='none'" style="width: 100%; height: 124px; object-fit: contain; object-position: center 28%; background: #060B15; border-radius: 8px; margin-bottom: 7px; border: 1px solid rgba(255,255,255,0.14); display: block;" />`
              : ''
          }
          <div style="font-family: ui-monospace, monospace; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: ${color}; font-weight: 700;">
            ${event.yearDisplay} · ${powerLabel} · ${event.region}
          </div>
          <div style="font-family: Cinzel, Georgia, serif; font-size: 14px; font-weight: 700; color: #FFFFFF; margin-top: 3px;">
            ${event.title}
          </div>
          <p style="font-size: 11px; line-height: 1.45; color: rgba(232,223,202,0.85); margin-top: 5px;">
            ${event.summary.slice(0, 120)}…
          </p>
        `;

      const beaconLng = event.beaconCoord?.lng ?? event.camera.lng;
      const beaconLat = event.beaconCoord?.lat ?? event.camera.lat;

      const popup = new maplibregl.Popup({
        offset: 16,
        closeButton: true,
        closeOnClick: false,
        maxWidth: '275px',
        className: 'atlas-dark-popup',
      })
        .setLngLat([beaconLng, beaconLat])
        .setDOMContent(popupContent);

      const marker = new maplibregl.Marker({
        element: wrapper,
        anchor: 'center',
        opacityWhenCovered: '0',
        subpixelPositioning: true,
      })
        .setLngLat([beaconLng, beaconLat])
        .addTo(map);

      wrapper.addEventListener('click', (e) => {
        e.stopPropagation();
        const wasOpen = popup.isOpen();
        closeAllPopups();
        if (!wasOpen) {
          popup.setLngLat([beaconLng, beaconLat]).addTo(map);
        }
        const chapterView = getChapterView(event);
        // If already viewing this high-zoom landmark, zoom in even closer onto the exact beacon!
        const alreadyFocusedHere =
          map.getZoom() >= chapterView.zoom - 0.6 && event.camera.zoom >= 13;
        const nextZoom = alreadyFocusedHere
          ? Math.min(15.2, Math.max(map.getZoom() + 0.55, 14.9))
          : chapterView.zoom;

        map.flyTo({
          ...toCameraOptions(chapterView),
          zoom: nextZoom,
          speed: nextZoom >= 13 ? 1.35 : 0.85,
          curve: 1.35,
          essential: true,
        });
        onSelectIndexRef.current(activeIndex);
      });

      beaconsRef.current = [{ marker, popup }];
      // Arriving by clicking this chapter's map node also opens its card
      if (pendingBeaconPopupRef.current === activeIndex) popup.addTo(map);
      pendingBeaconPopupRef.current = null;

      return () => {
        popup.remove();
        marker.remove();
        beaconsRef.current = [];
      };
    }, [events, activeIndex, hasEntered]);

    // 5. Chapter nodes: every other chapter as GPU circles, filtered by empire
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;
      const run = () => {
        (map.getSource('chapter-nodes') as GeoJSONSource | undefined)?.setData(
          buildChapterNodeFeatures(events)
        );
      };
      // Before `load`, the source is created from `eventsRef` and needs no update
      if (mapLoadedRef.current) run();
    }, [events]);

    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;
      const run = () => {
        const visibility = hasEntered ? 'visible' : 'none';
        const enabledPowers = Object.entries(powerFilters)
          .filter(([, enabled]) => enabled)
          .map(([power]) => power);
        const isPowerEnabled: FilterSpecification = [
          'in',
          ['get', 'power'],
          ['literal', enabledPowers],
        ];
        const isActive: FilterSpecification = ['==', ['get', 'idx'], activeIndex];

        for (const id of ['chapter-nodes-glow', 'chapter-nodes-core']) {
          map.setLayoutProperty(id, 'visibility', visibility);
          map.setFilter(id, ['all', isPowerEnabled, ['!', isActive]]);
        }
        map.setLayoutProperty('chapter-nodes-label', 'visibility', visibility);
        map.setFilter('chapter-nodes-label', ['any', isPowerEnabled, isActive]);
      };
      if (mapLoadedRef.current) run();
      else map.once('load', run);
    }, [activeIndex, hasEntered, powerFilters]);

    // 5b. Label chapters near the scrubbed year when zoomed out, and all of them up close
    const labelYear = selectedYear ?? activeEvent?.year ?? 1492;
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;
      const run = () => {
        map.setLayoutProperty('chapter-nodes-label', 'text-field', [
          'step',
          ['zoom'],
          [
            'case',
            ['<=', ['abs', ['-', ['get', 'year'], labelYear]], getNearYearSpan(labelYear)],
            ['get', 'label'],
            '',
          ],
          5.2,
          ['get', 'label'],
        ]);
      };
      if (mapLoadedRef.current) run();
      else map.once('load', run);
    }, [labelYear]);

    // 5c. Push the caller's historical overlay to its GPU layers
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;
      const run = () => {
        const overlay = hasEntered ? customOverlayGeoJSON : null;
        for (const kind of ['polygons', 'lines', 'labels'] as const) {
          (
            map.getSource(`custom-overlay-${kind}`) as GeoJSONSource | undefined
          )?.setData(overlay?.[kind] ?? EMPTY_FEATURES);
        }
      };
      if (mapLoadedRef.current) run();
      else map.once('load', run);
    }, [customOverlayGeoJSON, hasEntered]);

    // 5d. Refresh Wikipedia dots when the merged archive changes after load
    useEffect(() => {
      const map = mapRef.current;
      if (!map || !mapLoadedRef.current) return;
      (map.getSource('wiki-archive-source') as GeoJSONSource | undefined)?.setData(
        buildWikiFeatures([...wikiEntriesById.values()])
      );
    }, [wikiEntriesById]);

    // 5e. Sleep the fleet loop while the tab is hidden
    useEffect(() => {
      if (isPageVisible) fleetLoopRef.current?.start();
      else fleetLoopRef.current?.stop();
    }, [isPageVisible]);

    // Track whether the user explicitly clicked Recenter / Next-Prev Chapter vs. scrubbed the timeline
    const lastRecenterTickRef = useRef(recenterTick);
    const lastCameraNavTickRef = useRef(cameraNavTick);
    const hasInitialCameraEntryRef = useRef(false);

    // 6. Camera Transition & Era-Reactive Sky. Year changes are handled in 6b.
    useEffect(() => {
      const map = mapRef.current;
      if (!map || !activeEvent || !hasEntered) return;

      const isExplicitRecenter = recenterTick !== lastRecenterTickRef.current;
      lastRecenterTickRef.current = recenterTick;
      const isExplicitChapterNav = cameraNavTick !== lastCameraNavTickRef.current;
      lastCameraNavTickRef.current = cameraNavTick;
      const isInitialEntry = !hasInitialCameraEntryRef.current;
      hasInitialCameraEntryRef.current = true;

      const chapterView = getChapterView(activeEvent);

      const flyToChapter = () => {
        if (isExplicitRecenter || isInitialEntry) {
          closeAllPopups();
          if (orbitFrameRef.current) {
            cancelAnimationFrame(orbitFrameRef.current);
            orbitFrameRef.current = null;
          }
          // On first entry or explicit Recenter, glide smoothly to the chapter's showcase vantage
          trackAutoView(chapterView);
          map.easeTo({ ...toCameraOptions(chapterView), duration: 1200, essential: true });
        } else if (isExplicitChapterNav) {
          closeAllPopups();
          if (orbitFrameRef.current) {
            cancelAnimationFrame(orbitFrameRef.current);
            orbitFrameRef.current = null;
          }
          // When explicitly stepping chapters, keep the reader's bearing, and their tilt if they set one
          trackAutoView(chapterView, true);
          map.easeTo({
            ...toCameraOptions(chapterView),
            bearing: map.getBearing(),
            pitch: hasManualTiltRef.current ? map.getPitch() : chapterView.pitch,
            duration: 1100,
            essential: true,
          });
        }

        // Silently pre-warm browser cache with satellite tiles for adjacent chapters
        // so clicking Next/Prev glides in with minimal loading blocks
        const prewarm =
          mapVisualStyleRef.current === 'johnny-harris'
            ? { tiles: ESRI_WORLD_IMAGERY_TILES, maxZoom: 8 }
            : mapVisualStyleRef.current === 'physical-relief'
            ? { tiles: ESRI_PHYSICAL_MAP_TILES, maxZoom: 8 }
            : null;
        const prewarmNeighbors = () => {
          prewarmTimerRef.current = null;
          if (!prewarm) return;
          const neighborIdxs = [activeIndex + 1, activeIndex - 1].filter(
            (i) => i >= 0 && i < events.length
          );
          for (const nIdx of neighborIdxs) {
            const { center, zoom } = getChapterView(events[nIdx]);
            const z = Math.max(2, Math.min(prewarm.maxZoom, Math.round(zoom)));
            const n = Math.pow(2, z);
            const cx = Math.floor(((center[0] + 180) / 360) * n);
            const latRad = (center[1] * Math.PI) / 180;
            const cy = Math.floor(
              ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) /
                2) *
                n
            );
            for (let dx = -1; dx <= 1; dx++) {
              for (let dy = -1; dy <= 1; dy++) {
                const tx = ((cx + dx) % n + n) % n;
                const ty = Math.max(0, Math.min(n - 1, cy + dy));
                const img = new Image();
                img.decoding = 'async';
                img.src = prewarm.tiles.replace('{z}', String(z))
                  .replace('{y}', String(ty))
                  .replace('{x}', String(tx));
              }
            }
          }
        };
        // Scrubbing passes many chapters quickly; only the one it stops on prewarms tiles
        if (prewarmTimerRef.current !== null) {
          window.clearTimeout(prewarmTimerRef.current);
        }
        prewarmTimerRef.current =
          prewarm && performanceTier !== 'saver'
            ? window.setTimeout(prewarmNeighbors, 750)
            : null;

        if (typeof map.setSky === 'function') {
          map.setSky({
            'sky-color': activeEvent.atmosphere.skyColor,
            'horizon-color': '#1D3E66',
            'fog-color': '#0A1526',
            'sky-horizon-blend': 0.42,
            'horizon-fog-blend': 0.12,
            'fog-ground-blend': 0.04,
            'atmosphere-blend': 0.52,
          });
        }
      };

      if (mapLoadedRef.current) {
        flyToChapter();
      } else {
        map.once('load', flyToChapter);
      }
    }, [hasEntered, activeEvent, recenterTick, cameraNavTick]);

    // 6b. Glide the globe with the timeline, toward where history is moving next
    const glideYear = selectedYear ?? activeEvent?.year ?? 1492;
    const glideStateRef = useRef({ year: glideYear, recenterTick, cameraNavTick, changedAt: 0 });
    const glideFrameRef = useRef<number | null>(null);
    useEffect(() => {
      const last = glideStateRef.current;
      const isYearChange = glideYear !== last.year;
      // Chapter navigation also sets the year, and effect 6 has already started its flight
      const isChapterFlight =
        recenterTick !== last.recenterTick || cameraNavTick !== last.cameraNavTick;
      const now = performance.now();
      const isScrubbing = now - last.changedAt < SCRUB_GAP_MS;
      glideStateRef.current = {
        year: glideYear,
        recenterTick,
        cameraNavTick,
        changedAt: isYearChange ? now : last.changedAt,
      };
      if (!isYearChange && !isChapterFlight) return;

      // Only the newest year in a frame moves the camera
      if (glideFrameRef.current !== null) cancelAnimationFrame(glideFrameRef.current);
      glideFrameRef.current = null;
      const isDirected = directedYearRef.current === glideYear;
      directedYearRef.current = null;
      if (isChapterFlight || isDirected || !hasEntered) return;

      glideFrameRef.current = requestAnimationFrame(() => {
        glideFrameRef.current = null;
        const map = mapRef.current;
        if (!map || !mapLoadedRef.current || isUserPointerInteractingRef.current) return;
        const target = computeYearDrivenTarget(
          eventsRef.current,
          activeIndex,
          glideYear,
          vantagePresetRef.current,
          isMobileRef.current,
          isDrawerCollapsedRef.current
        );
        autoViewRef.current = { zoom: target.zoom, pitch: target.pitch };
        // A jump across the timeline can cross the planet, so it gets longer than one press
        const travelDeg =
          map.getCenter().distanceTo(maplibregl.LngLat.convert(target.center)) / 111195;
        map.easeTo({
          ...toCameraOptions(target),
          zoom: target.zoom + zoomBiasRef.current,
          bearing: map.getBearing(),
          pitch: hasManualTiltRef.current ? map.getPitch() : target.pitch,
          duration: isScrubbing ? 160 : Math.min(1100, 480 + Math.max(0, travelDeg - 12) * 7),
          easing: (t) => 1 - Math.pow(1 - t, 3),
          essential: true,
        });
      });
    }, [glideYear, hasEntered, recenterTick, cameraNavTick]);

    useEffect(
      () => () => {
        if (glideFrameRef.current !== null) cancelAnimationFrame(glideFrameRef.current);
        glideFrameRef.current = null;
      },
      []
    );

    // 6c. Move to the same chapter or year at the newly chosen altitude
    const lastVantagePresetRef = useRef(vantagePreset);
    useEffect(() => {
      if (lastVantagePresetRef.current === vantagePreset) return;
      lastVantagePresetRef.current = vantagePreset;
      const map = mapRef.current;
      if (!map || !activeEvent || !hasEntered) return;
      const view =
        glideYear === activeEvent.year
          ? getChapterView(activeEvent)
          : computeYearDrivenTarget(
              events,
              activeIndex,
              glideYear,
              vantagePreset,
              isMobile,
              isDrawerCollapsed
            );
      trackAutoView(view);
      map.easeTo({ ...toCameraOptions(view), duration: 900, essential: true });
    }, [vantagePreset]);

    // On a phone the open story drawer covers the globe and the pinned card
    useEffect(() => {
      if (isPhone && !isDrawerCollapsed) setInspectedRoute(null);
    }, [isPhone, isDrawerCollapsed]);

    // 6d. Keep the pinned route lit on the globe
    useEffect(() => {
      if (mapRef.current && mapLoadedRef.current) {
        highlightRoute(mapRef.current, inspectedRoute?.routeId ?? '');
      }
    }, [inspectedRoute]);

    // 7. Route Lines, Motion Gradient, Explorer Line Labels & Sailing Fleet Engine
    useEffect(() => {
      const map = mapRef.current;
      if (!map || !activeEvent) return;

      const cleanupShips = () => {
        fleetLoopRef.current?.stop();
        fleetLoopRef.current = null;
        fleet3DRef.current?.clearVessels();
        const cometCanvas = cometCanvasRef.current;
        const cometCtx = cometCanvas?.getContext('2d');
        if (cometCanvas && cometCtx) {
          cometCtx.setTransform(1, 0, 0, 1, 0, 0);
          cometCtx.clearRect(0, 0, cometCanvas.width, cometCanvas.height);
        }
        shipsRef.current.forEach(({ marker }) => marker.remove());
        shipsRef.current = [];
      };

      const updateRoutesAndShips = () => {
        if (animFrameRef.current) {
          cancelAnimationFrame(animFrameRef.current);
          animFrameRef.current = null;
        }
        cleanupShips();

        const seaLaneSource = map.getSource('era-sea-lanes') as
          | GeoJSONSource
          | undefined;
        const routeSource = map.getSource('active-routes') as
          | GeoJSONSource
          | undefined;
        const routeMetaSource = map.getSource('active-routes-meta') as
          | GeoJSONSource
          | undefined;
        const routeLabelSource = map.getSource('active-route-labels') as
          | GeoJSONSource
          | undefined;
        const pulseSource = map.getSource('route-motion-pulses') as
          | GeoJSONSource
          | undefined;
        const beaconSource = map.getSource('route-beacons') as
          | GeoJSONSource
          | undefined;
        if (
          !routeSource ||
          !routeMetaSource ||
          !routeLabelSource ||
          !pulseSource ||
          !beaconSource ||
          !seaLaneSource
        ) {
          return;
        }

        if (!hasEntered) {
          seaLaneSource.setData({ type: 'FeatureCollection', features: [] });
          routeSource.setData({ type: 'FeatureCollection', features: [] });
          routeMetaSource.setData({ type: 'FeatureCollection', features: [] });
          routeLabelSource.setData({ type: 'FeatureCollection', features: [] });
          pulseSource.setData({ type: 'FeatureCollection', features: [] });
          beaconSource.setData({ type: 'FeatureCollection', features: [] });
          onActiveShipCountChange?.(0);
          return;
        }

        const buildRouteFeatureProps = (
          route: RouteLine,
          ownerEvent: HistoricalEvent,
          ownerIdx: number,
          color: string,
          isSeaLane: boolean
        ) => {
          const v = route.vessel;
          const power = v?.power ?? ownerEvent.power;
          const explorer = v?.character ?? ownerEvent.title;
          const vesselName = v?.vesselName ?? route.name;
          const cargo = v?.cargoOrRiches ?? ownerEvent.summary;
          const corridor = ROUTE_CORRIDORS[route.id] ?? route.name;
          const shortExplorer =
            explorer.length > 34 ? `${explorer.slice(0, 33)}…` : explorer;
          const gallery = getChapterGallery(ownerEvent.id);
          const routePos = Math.max(
            0,
            ownerEvent.routes.findIndex((rt) => rt.id === route.id)
          );
          const routeImg =
            gallery.length > 0
              ? gallery[(routePos + 1) % gallery.length] ?? gallery[0]
              : undefined;

          // Marches, flights, and cables have no vessel, so their card shows no ship type or cargo.
          const shipClassInfo = v
            ? resolveRouteShipClassInfo(route.id, v.vesselKind, power)
            : null;

          return {
            routeId: route.id,
            eventIndex: ownerIdx,
            routeName: route.name,
            corridor,
            explorer,
            vesselName,
            shipClass: shipClassInfo?.shipClass ?? '',
            rigSummary: shipClassInfo?.rigSummary ?? '',
            shipClassColor: shipClassInfo?.accentColor ?? '',
            shipClassLabel: getVesselClassLabel(v?.vesselKind),
            cargo,
            powerLabel: POWER_META[power].shortLabel,
            yearDisplay: ownerEvent.yearDisplay,
            color,
            isSeaLane,
            imageUrl: routeImg?.url ?? '',
            imageTitle: routeImg?.title ?? '',
            lineLabel: `${shortExplorer.toUpperCase()}  ·  ${vesselName.toUpperCase()}`,
          };
        };

        // A. Active chapter routes
        const visibleActiveRoutes = activeEvent.routes.filter((r) => {
          const routePower = r.vessel?.power ?? activeEvent.power;
          return (
            isRouteCategoryEnabled(r.routeType, routeCategories) &&
            powerFilters[routePower]
          );
        });

        // B. Cumulative historical sea lanes active during activeEvent.year
        const backgroundEraRoutes: {
          route: RouteLine;
          ownerEvent: HistoricalEvent;
          ownerIdx: number;
          eventYearDisplay: string;
        }[] = [];

        if (showSeaLanes && visibleActiveRoutes.length > 0) {
          events.forEach((ev, evIdx) => {
            if (ev.id === activeEvent.id) return;
            ev.routes.forEach((r) => {
              const v = r.vessel;
              if (!v || !v.activeEraYears || NON_SEA_LANE_KINDS.has(v.vesselKind)) return;
              const [startYr, endYr] = v.activeEraYears;
              if (
                activeEvent.year >= startYr &&
                activeEvent.year <= endYr &&
                isRouteCategoryEnabled(r.routeType, routeCategories) &&
                powerFilters[v.power]
              ) {
                backgroundEraRoutes.push({
                  route: r,
                  ownerEvent: ev,
                  ownerIdx: evIdx,
                  eventYearDisplay: `${startYr}–${endYr}`,
                });
              }
            });
          });
        }

        // Emit LineString segments for background sea lanes (interactive on hover & click!)
        const seaLaneFeatures: Feature<LineString>[] = [];
        backgroundEraRoutes.forEach(({ route, ownerEvent, ownerIdx }) => {
          const densified = densifyUnwrappedCoords(route.coordinates, 2.2);
          const segments = splitAndNormalizeAntimeridian(densified);
          const color = POWER_META[route.vessel!.power].color;
          const props = buildRouteFeatureProps(
            route,
            ownerEvent,
            ownerIdx,
            color,
            true
          );
          segments.forEach((seg) => {
            if (seg.length >= 2) {
              seaLaneFeatures.push({
                type: 'Feature',
                properties: props,
                geometry: { type: 'LineString', coordinates: seg },
              });
            }
          });
        });

        seaLaneSource.setData({
          type: 'FeatureCollection',
          features: seaLaneFeatures,
        });

        // Spawn Live Sailing Vessels (clicking any vessel opens its card)
        const managedShips: ManagedShip[] = [];

        const createVesselMarker = (
          route: RouteLine,
          ownerEvent: HistoricalEvent,
          densified: [number, number][],
          info: RouteInfo,
          isFeatured: boolean,
          idxSeed: number
        ) => {
          const vessel = route.vessel;
          if (!vessel || densified.length < 2) return;

          const powerMeta = POWER_META[vessel.power];
          const color =
            route.routeType === 'slave_trade' ? '#FF3B30' : powerMeta.color;
          const { segLengths, totalLength } = computeLineMetrics(densified);
          if (totalLength === 0) return;

          const el = document.createElement('button');
          el.type = 'button';
          el.setAttribute(
            'aria-label',
            `Vessel: ${vessel.vesselName} — ${vessel.character}`
          );
          el.className =
            'atlas-ship-marker group relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-transparent transition hover:border-white/45 hover:bg-white/10 focus:outline-none';

          const badge = document.createElement('div');
          badge.className = isFeatured
            ? 'pointer-events-none absolute left-10 top-1/2 hidden -translate-y-1/2 rounded-lg border border-white/20 bg-[#0B101B]/90 px-2 py-0.5 text-left shadow-xl backdrop-blur-md sm:block'
            : 'pointer-events-none absolute left-9 top-1/2 hidden -translate-y-1/2 rounded-md border border-white/15 bg-[#0B101B]/90 px-2 py-0.5 text-left opacity-0 shadow-lg transition-opacity group-hover:opacity-100 sm:block';

          const shortChar =
            vessel.character.length > 26
              ? `${vessel.character.slice(0, 25)}…`
              : vessel.character;
          const shortRiches =
            vessel.cargoOrRiches.length > 36
              ? `${vessel.cargoOrRiches.slice(0, 35)}…`
              : vessel.cargoOrRiches;

          badge.innerHTML = `
            <div style="font-size: 9.5px; font-weight: 700; color: #FFFFFF; white-space: nowrap; line-height: 1.25;">
              <span style="color: ${color};">●</span> ${shortChar}
            </div>
            <div style="font-size: 8.5px; color: rgba(232,223,202,0.82); white-space: nowrap; line-height: 1.2;">
              ${vessel.vesselName} · ${shortRiches}
            </div>
          `;
          el.appendChild(badge);
          if (!fleet3DRef.current) {
            el.insertAdjacentHTML(
              'afterbegin',
              getVesselSvgMarkup(vessel.vesselKind, color, isFeatured ? 32 : 26)
            );
          }

          const initialSample = sampleVesselPosition(
            densified,
            segLengths,
            totalLength,
            0
          );

          const marker = new maplibregl.Marker({
            element: el,
            anchor: 'center',
            opacityWhenCovered: '0',
            subpixelPositioning: true,
          })
            .setLngLat([initialSample.lng, initialSample.lat])
            .addTo(map);

          el.addEventListener('click', (e) => {
            e.stopPropagation();
            inspectRoute(info);
          });

          // Spawn historically accurate 3D ship models (and multi-ship convoys!) in Three.js
          const squadronSpecs = resolveRouteSquadron(
            route.id,
            vessel.vesselKind,
            vessel.power,
            isFeatured
          );
          const effectiveSpecs = route.stationaryShowcase
            ? [
                {
                  ...squadronSpecs[0],
                  scaleMultiplier: 1.9,
                  trailOffset: 0,
                  lateralOffset: 0,
                },
              ]
            : squadronSpecs;
          const squadronMembers: { vesselIdx: number; trailOffset: number }[] =
            [];
          if (fleet3DRef.current) {
            effectiveSpecs.forEach((memberSpec, mIdx) => {
              const vesselIdx = fleet3DRef.current!.spawnVessel(
                {
                  id: `${route.id}-${idxSeed}-${mIdx}`,
                  routeId: route.id,
                  vesselKind: vessel.vesselKind,
                  power: vessel.power,
                  accentColor: color,
                  year: ownerEvent.year,
                  isFeatured,
                  isSlaveShip: route.routeType === 'slave_trade',
                },
                memberSpec,
                idxSeed * 0.37 + mIdx * 0.21
              );
              squadronMembers.push({
                vesselIdx,
                trailOffset: memberSpec.trailOffset,
              });
            });
          }

          managedShips.push({
            marker,
            coords: densified,
            segLengths,
            totalLength,
            cycleSeconds: isFeatured ? 48 : 66 + (idxSeed % 3) * 8,
            phaseOffset: route.stationaryShowcase ? 0.5 : (0.42 + idxSeed * 0.29) % 1,
            stationary: route.stationaryShowcase,
            squadronMembers,
            lastX: Infinity,
            lastY: Infinity,
          });
        };

        const preparedActive = visibleActiveRoutes.map((route: RouteLine) => {
          const color = getRouteStrokeColor(route, activeEvent.power);
          const densified = densifyUnwrappedCoords(route.coordinates, 2.0);
          const { segLengths, totalLength } = computeLineMetrics(densified);
          return {
            route,
            color,
            densified,
            segLengths,
            totalLength,
            props: buildRouteFeatureProps(
              route,
              activeEvent,
              activeIndex,
              color,
              false
            ),
          };
        });

        // Populate static meta source & midpoint explorer label points ONCE per chapter
        const staticMetaFeatures: Feature<LineString>[] = [];
        const midpointLabelFeatures: Feature<Point>[] = [];
        preparedActive.forEach(({ route, densified, segLengths, totalLength, props }) => {
          if (route.stationaryShowcase) return;
          const segments = splitAndNormalizeAntimeridian(densified);
          segments.forEach((seg) => {
            if (seg.length >= 2) {
              staticMetaFeatures.push({
                type: 'Feature',
                properties: props,
                geometry: { type: 'LineString', coordinates: seg },
              });
            }
          });
          if (totalLength > 0) {
            const mid = sampleVesselPosition(
              densified,
              segLengths,
              totalLength,
              0.48
            );
            midpointLabelFeatures.push({
              type: 'Feature',
              properties: props,
              geometry: { type: 'Point', coordinates: [mid.lng, mid.lat] },
            });
          }
        });
        routeMetaSource.setData({
          type: 'FeatureCollection',
          features: staticMetaFeatures,
        });
        routeLabelSource.setData({
          type: 'FeatureCollection',
          features: midpointLabelFeatures,
        });

        if (showSeaLanes) {
          preparedActive.forEach(({ route, densified, props }, i) => {
            createVesselMarker(route, activeEvent, densified, props, true, i);
          });
        }

        // Directional glowing comet streaks, painted on one 2D canvas (no DOM or GeoJSON churn)
        const activeComets: ActiveComet[] = [];
        preparedActive.forEach(({ route, color, densified, segLengths, totalLength }, rIdx) => {
          if (route.stationaryShowcase) return;
          if (totalLength === 0 || densified.length < 2) return;
          for (let c = 0; c < maxCometsPerRoute; c++) {
            activeComets.push({
              coords: densified,
              segLengths,
              totalLength,
              speedPerSec: 0.065,
              phaseOffset: (c / maxCometsPerRoute + rIdx * 0.17) % 1,
              sprite: getCometSprite(color),
              painted: false,
              lastX: 0,
              lastY: 0,
            });
          }
        });

        shipsRef.current = managedShips;
        onActiveShipCountChange?.(managedShips.length);

        // Fleet & comet loop. Chapters with neither (speeches, treaties) never start it;
        // `cleanupShips` has already blanked both canvases.
        if (managedShips.length > 0 || activeComets.length > 0) {
          // Everything the 60fps loop needs is allocated once, here
          const scratch = new maplibregl.LngLat(0, 0);
          const cometCtx = cometCanvasRef.current?.getContext('2d') ?? null;
          const poses3D: VesselScreenPose[] = [];
          managedShips.forEach((ship) =>
            ship.squadronMembers.forEach(({ vesselIdx }) => {
              poses3D[vesselIdx] = { x: 0, y: 0, aheadX: 0, aheadY: 0, visible: false };
            })
          );
          let elapsedSec = 0;
          let lastFrame = 0;

          const paintComets = (ctx: CanvasRenderingContext2D) => {
            const { width, height, cometDpr } = overlaySizeRef.current;
            ctx.globalAlpha = 1;
            ctx.setTransform(cometDpr, 0, 0, cometDpr, 0, 0);
            for (let i = 0; i < activeComets.length; i++) {
              const cm = activeComets[i];
              if (!cm.painted) continue;
              ctx.clearRect(
                cm.lastX - COMET_CLEAR_RADIUS,
                cm.lastY - COMET_CLEAR_RADIUS,
                COMET_CLEAR_RADIUS * 2,
                COMET_CLEAR_RADIUS * 2
              );
              cm.painted = false;
            }

            for (let i = 0; i < activeComets.length; i++) {
              const cm = activeComets[i];
              const prog = (elapsedSec * cm.speedPerSec + cm.phaseOffset) % 1;
              samplePointInto(cm.coords, cm.segLengths, cm.totalLength, prog, scratch);
              if (isBehindGlobe(map, scratch)) continue;
              const pt = map.project(scratch);
              if (pt.x < -30 || pt.x > width + 30 || pt.y < -30 || pt.y > height + 30) {
                continue;
              }

              // Aim along the projected track, looking backward near the end of the route
              const step = prog > 0.99 ? -0.006 : 0.006;
              samplePointInto(cm.coords, cm.segLengths, cm.totalLength, prog + step, scratch);
              const ref = map.project(scratch);
              const dx = (ref.x - pt.x) * Math.sign(step);
              const dy = (ref.y - pt.y) * Math.sign(step);
              const len = Math.hypot(dx, dy);
              const sin = len > 1e-6 ? dx / len : 0;
              const cos = len > 1e-6 ? -dy / len : 1;

              ctx.globalAlpha = Math.min(1, prog / 0.04, (1 - prog) / 0.04);
              ctx.setTransform(
                cometDpr * cos,
                cometDpr * sin,
                -cometDpr * sin,
                cometDpr * cos,
                pt.x * cometDpr,
                pt.y * cometDpr
              );
              ctx.drawImage(
                cm.sprite,
                -COMET_SPRITE_W / 2,
                -COMET_SPRITE_H / 2,
                COMET_SPRITE_W,
                COMET_SPRITE_H
              );
              cm.painted = true;
              cm.lastX = pt.x;
              cm.lastY = pt.y;
            }
          };

          const stepFleetAndPulses = (now: number) => {
            // Accumulate frame time so vessels resume where they paused after a hidden tab
            if (lastFrame > 0) elapsedSec += Math.min((now - lastFrame) / 1000, 0.1);
            lastFrame = now;

            if (cometCtx) paintComets(cometCtx);

            for (let i = 0; i < managedShips.length; i++) {
              const s = managedShips[i];
              const prog = s.stationary
                ? s.phaseOffset
                : (elapsedSec / s.cycleSeconds + s.phaseOffset) % 1;
              samplePointInto(s.coords, s.segLengths, s.totalLength, prog, scratch);
              const leadPt = map.project(scratch);

              // Move the DOM hit target only once the ship has visibly moved. While the camera
              // moves, MapLibre re-projects the marker itself.
              if (
                Math.abs(leadPt.x - s.lastX) + Math.abs(leadPt.y - s.lastY) > 1
              ) {
                s.lastX = leadPt.x;
                s.lastY = leadPt.y;
                s.marker.setLngLat([scratch.lng, scratch.lat]);
              }

              // Compute projected screen pose + horizon occlusion for every 3D ship in this squadron
              for (let m = 0; m < s.squadronMembers.length; m++) {
                const mem = s.squadronMembers[m];
                const pose = poses3D[mem.vesselIdx];
                const mProg = (((prog + mem.trailOffset) % 1) + 1) % 1;
                samplePointInto(s.coords, s.segLengths, s.totalLength, mProg, scratch);
                pose.visible = !isBehindGlobe(map, scratch);
                if (!pose.visible) continue;
                const pt = mem.trailOffset === 0 ? leadPt : map.project(scratch);

                const stepDelta = 0.008;
                const isNearEnd = mProg >= 1 - stepDelta;
                samplePointInto(
                  s.coords,
                  s.segLengths,
                  s.totalLength,
                  isNearEnd ? mProg - stepDelta : mProg + stepDelta,
                  scratch
                );
                const refPt = map.project(scratch);
                pose.x = pt.x;
                pose.y = pt.y;
                pose.aheadX = isNearEnd ? pt.x + (pt.x - refPt.x) : refPt.x;
                pose.aheadY = isNearEnd ? pt.y + (pt.y - refPt.y) : refPt.y;
              }
            }

            fleet3DRef.current?.renderFrame(
              poses3D,
              map.getPitch(),
              map.getZoom(),
              elapsedSec
            );

            fleetFrameRef.current = requestAnimationFrame(stepFleetAndPulses);
          };

          fleetLoopRef.current = {
            start: () => {
              if (fleetFrameRef.current !== null) return;
              lastFrame = 0;
              fleetFrameRef.current = requestAnimationFrame(stepFleetAndPulses);
            },
            stop: () => {
              if (fleetFrameRef.current === null) return;
              cancelAnimationFrame(fleetFrameRef.current);
              fleetFrameRef.current = null;
            },
          };
          if (isPageVisibleRef.current) fleetLoopRef.current.start();
        }

        if (preparedActive.length === 0) {
          lastAnimatedEventKeyRef.current = activeEvent.id;
          routeSource.setData({ type: 'FeatureCollection', features: [] });
          pulseSource.setData({ type: 'FeatureCollection', features: [] });
          beaconSource.setData({ type: 'FeatureCollection', features: [] });
          return;
        }

        const shouldAnimate = lastAnimatedEventKeyRef.current !== activeEvent.id;
        lastAnimatedEventKeyRef.current = activeEvent.id;

        // Build 3-band Origin (subtle) -> Mid (vibrant) -> Destination (bright luminous) gradient segments
        const renderProgress = (easedProgress: number) => {
          const lineFeatures: Feature<LineString>[] = [];
          const beaconFeatures: Feature<Point>[] = [];

          preparedActive.forEach(({ route, color, densified }) => {
            if (route.stationaryShowcase) return;
            const { partialCoords, headPoint } = interpolateLine(
              densified,
              easedProgress
            );

            if (partialCoords.length >= 2) {
              const n = partialCoords.length;
              const cut1 = Math.max(1, Math.floor(n * 0.35));
              const cut2 = Math.max(cut1, Math.floor(n * 0.72));

              const bands: {
                slice: [number, number][];
                strokeWidth: number;
                strokeOpacity: number;
                bandColor: string;
              }[] = [
                {
                  slice: partialCoords.slice(0, cut1 + 1),
                  strokeWidth: 2.6,
                  strokeOpacity: 0.52,
                  bandColor: color,
                },
                {
                  slice: partialCoords.slice(cut1, cut2 + 1),
                  strokeWidth: 3.5,
                  strokeOpacity: 0.82,
                  bandColor: color,
                },
                {
                  slice: partialCoords.slice(cut2),
                  strokeWidth: 4.3,
                  strokeOpacity: 1.0,
                  bandColor: color,
                },
              ];

              bands.forEach(({ slice, strokeWidth, strokeOpacity, bandColor }) => {
                if (slice.length < 2) return;
                const segments = splitAndNormalizeAntimeridian(slice);
                segments.forEach((seg) => {
                  if (seg.length >= 2) {
                    lineFeatures.push({
                      type: 'Feature',
                      properties: {
                        color: bandColor,
                        strokeWidth,
                        strokeOpacity,
                      },
                      geometry: { type: 'LineString', coordinates: seg },
                    });
                  }
                });
              });
            }

            beaconFeatures.push({
              type: 'Feature',
              properties: { id: route.id, color },
              geometry: {
                type: 'Point',
                coordinates: [normalizeLng(headPoint[0]), headPoint[1]],
              },
            });
          });

          routeSource.setData({
            type: 'FeatureCollection',
            features: lineFeatures,
          });
          beaconSource.setData({
            type: 'FeatureCollection',
            features: beaconFeatures,
          });
        };

        if (!shouldAnimate) {
          renderProgress(1);
          return;
        }

        const durationMs = 1400;
        const startTime = performance.now();
        let lastPushTime = 0;

        const animateFrame = (now: number) => {
          const rawProgress = Math.min((now - startTime) / durationMs, 1);
          // Throttle GeoJSON worker serialization to ~22fps during transitions so tile decoding stays smooth
          if (rawProgress >= 1 || now - lastPushTime >= 45) {
            lastPushTime = now;
            const easedProgress = 1 - Math.pow(1 - rawProgress, 3);
            renderProgress(easedProgress);
          }

          if (rawProgress < 1) {
            animFrameRef.current = requestAnimationFrame(animateFrame);
          }
        };

        animFrameRef.current = requestAnimationFrame(animateFrame);
      };

      if (mapLoadedRef.current) {
        updateRoutesAndShips();
      } else {
        map.once('load', updateRoutesAndShips);
      }

      return () => {
        cleanupShips();
      };
    }, [
      hasEntered,
      activeEvent,
      activeIndex,
      events,
      routeCategories,
      powerFilters,
      showSeaLanes,
      onActiveShipCountChange,
      maxCometsPerRoute,
    ]);

    // 8. Reset selected Hispaniola hotspot when changing chapters or clicking Recenter
    useEffect(() => {
      setSelectedHotspotId(null);
      setSubStageLightboxImg(null);
      setInspectedRoute(null);
      if (activeEvent?.id === HISPANIOLA_CHAPTER_ID) {
        setShowHispaniolaInfographic(true);
      }
    }, [activeEvent?.id, recenterTick]);

    // 8b. Campaign Sub-Timeline Path Highlight & Camera FlyTo (Cortés & Pizarro)
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;

      const applySubStage = () => {
        const subRouteSrc = map.getSource('substage-route') as
          | GeoJSONSource
          | undefined;
        const subLandmarkSrc = map.getSource('substage-landmarks') as
          | GeoJSONSource
          | undefined;

        if (!hasEntered || !activeSubStage) {
          subRouteSrc?.setData({ type: 'FeatureCollection', features: [] });
          subLandmarkSrc?.setData({ type: 'FeatureCollection', features: [] });
          // If user clicked "All Stages" to exit a sub-stage, fly back to chapter overview
          if (
            prevSubStageIdRef.current &&
            !activeSubStageId &&
            activeEvent &&
            hasEntered
          ) {
            map.flyTo({
              ...toCameraOptions(getChapterView(activeEvent)),
              speed: 0.9,
              curve: 1.35,
              essential: true,
            });
          }
          prevSubStageIdRef.current = null;
          return;
        }

        prevSubStageIdRef.current = activeSubStage.id;
        setSubStageLightboxImg(null);

        subRouteSrc?.setData({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { color: activeSubStage.color },
              geometry: {
                type: 'LineString',
                coordinates: activeSubStage.pathCoordinates,
              },
            },
          ],
        });

        subLandmarkSrc?.setData({
          type: 'FeatureCollection',
          features: activeSubStage.landmarks.map((lm) => ({
            type: 'Feature',
            properties: { name: lm.name, color: activeSubStage.color },
            geometry: { type: 'Point', coordinates: [lm.lng, lm.lat] },
          })),
        });

        closeAllPopups();

        map.flyTo({
          center: [activeSubStage.camera.lng, activeSubStage.camera.lat],
          zoom: activeSubStage.camera.zoom,
          pitch: activeSubStage.camera.pitch,
          bearing: activeSubStage.camera.bearing,
          speed: 0.95,
          curve: 1.35,
          essential: true,
        });
      };

      if (mapLoadedRef.current) applySubStage();
      else map.once('load', applySubStage);
    }, [hasEntered, activeSubStage, activeSubStageId, activeEvent]);

    // 9. Sync Johnny Harris Tordesillas Division Border & Hispaniola Over-the-Island Infographic
    useEffect(() => {
      syncSpatialOverlaysRef.current = () => {
        const map = mapRef.current;
        const container = containerRef.current;
        if (!map || !container) return;
        // Runs on every camera frame, so leave before touching layout when nothing is mounted
        if (
          !isTordesillasActive &&
          !isHispaniolaChapter &&
          activeGeoPhotoPins.length === 0
        ) {
          return;
        }

        const w = container.clientWidth;
        const h = container.clientHeight;
        const zoom = map.getZoom();
        const drawerOpenDesktop =
          !isDrawerCollapsedRef.current && w >= 768;
        const leftSafeX = drawerOpenDesktop ? 464 : 18;
        const bottomSafeY = h - 245;

        // A. Project Tordesillas Geopolitical Division Callouts
        const showTordBadges =
          isTordesillasActive &&
          (activeEvent?.id === 'tordesillas-1494' || zoom <= 4.3);

        for (const spec of TORDESILLAS_CALLOUTS) {
          const el = tordesillasCardRefs.current[spec.id];
          if (!el) continue;
          if (!showTordBadges) {
            el.style.display = 'none';
            continue;
          }
          const occluded =
            isBehindGlobe(map, new maplibregl.LngLat(spec.lng, spec.lat));
          if (occluded) {
            el.style.display = 'none';
            continue;
          }
          const pt = map.project([spec.lng, spec.lat]);
          if (
            pt.x < -120 ||
            pt.x > w + 120 ||
            pt.y < 60 ||
            pt.y > bottomSafeY + 20
          ) {
            el.style.display = 'none';
            continue;
          }
          const clampedX = Math.max(
            leftSafeX + 108,
            Math.min(w - 125, pt.x)
          );
          const clampedY = Math.max(78, Math.min(bottomSafeY - 24, pt.y));
          el.style.display = 'block';
          el.style.transform = `translate3d(${Math.round(
            clampedX
          )}px, ${Math.round(clampedY)}px, 0) translate(-50%, -50%)`;
        }

        // B. Project Hispaniola Over-the-Island Infographic Hotspots & SVG Leader Lines
        const showHisp =
          isHispaniolaChapter && showHispaniolaInfographic && zoom >= HISPANIOLA_CHIPS_MIN_ZOOM;
        for (const hs of HISPANIOLA_INFOGRAPHIC_HOTSPOTS) {
          const pinEl = hispaniolaPinRefs.current[hs.id];
          const chipEl = hispaniolaChipRefs.current[hs.id];
          const lineEl = hispaniolaLineRefs.current[hs.id];
          const dotEl = hispaniolaDotRefs.current[hs.id];

          if (!showHisp) {
            if (pinEl) pinEl.style.display = 'none';
            if (chipEl) chipEl.style.display = 'none';
            if (lineEl) lineEl.style.display = 'none';
            if (dotEl) dotEl.style.display = 'none';
            continue;
          }

          const occluded =
            isBehindGlobe(map, new maplibregl.LngLat(hs.lng, hs.lat));
          const pt = map.project([hs.lng, hs.lat]);
          const outOfBounds =
            occluded ||
            pt.x < -60 ||
            pt.x > w + 60 ||
            pt.y < 50 ||
            pt.y > h - 180;

          if (outOfBounds) {
            if (pinEl) pinEl.style.display = 'none';
            if (chipEl) chipEl.style.display = 'none';
            if (lineEl) lineEl.style.display = 'none';
            if (dotEl) dotEl.style.display = 'none';
            continue;
          }

          const spreadScale = zoom > 7.8 ? 0.65 : 1.0;
          const rawChipX = pt.x + hs.offsetPx[0] * spreadScale;
          const rawChipY = pt.y + hs.offsetPx[1] * spreadScale;
          const chipX = Math.max(
            leftSafeX + 96,
            Math.min(w - 115, rawChipX)
          );
          const chipY = Math.max(122, Math.min(bottomSafeY - 18, rawChipY));

          if (pinEl) {
            pinEl.style.display = 'flex';
            pinEl.style.transform = `translate3d(${Math.round(
              pt.x
            )}px, ${Math.round(pt.y)}px, 0) translate(-50%, -50%)`;
          }
          if (chipEl) {
            chipEl.style.display = 'block';
            chipEl.style.transform = `translate3d(${Math.round(
              chipX
            )}px, ${Math.round(chipY)}px, 0) translate(-50%, -50%)`;
          }
          if (lineEl) {
            lineEl.style.display = 'block';
            lineEl.setAttribute('x1', String(Math.round(pt.x)));
            lineEl.setAttribute('y1', String(Math.round(pt.y)));
            lineEl.setAttribute('x2', String(Math.round(chipX)));
            lineEl.setAttribute('y2', String(Math.round(chipY)));
          }
          if (dotEl) {
            dotEl.style.display = 'block';
            dotEl.setAttribute('cx', String(Math.round(pt.x)));
            dotEl.setAttribute('cy', String(Math.round(pt.y)));
          }
        }

        // C. Project 3D Geo-Anchored Archival Photo Pins directly onto terrain
        //    with smooth zoom growth, perspective depth scaling, and near/far clip-out
        const pitch = map.getPitch();
        const pitchTilt = Math.min(22, pitch * 0.3);
        const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
        const smoothstep = (edge0: number, edge1: number, x: number) => {
          const t = clamp01((x - edge0) / (edge1 - edge0));
          return t * t * (3 - 2 * t);
        };
        // Far fade-in (zoom 1.2 -> 2.3, full by the closest orbital view), Near clip-out (zoom 10.2 -> 12.6)
        const farFade = smoothstep(1.2, 2.3, zoom);
        const nearFade = 1 - smoothstep(10.2, 12.6, zoom);
        const zoomOpacity = farFade * nearFade;
        // Smooth growth as you zoom closer (0.62 at zoom 3.5 -> 1.48 at zoom 10.5 -> 1.72 while clipping out)
        const zoomScale =
          0.62 +
          clamp01((zoom - 3.5) / 7.0) * 0.86 +
          smoothstep(10.2, 12.6, zoom) * 0.24;

        const shown: { el: HTMLButtonElement; x: number; y: number; scale: number }[] = [];
        for (const pin of activeGeoPhotoPins) {
          const el = geoPhotoPinRefs.current[pin.id];
          if (!el) continue;
          const pt = map.project([pin.lng, pin.lat]);
          if (
            zoomOpacity <= 0.02 ||
            isBehindGlobe(map, new maplibregl.LngLat(pin.lng, pin.lat)) ||
            pt.x < leftSafeX - 20 ||
            pt.x > w - 24 ||
            pt.y < 85 ||
            pt.y > bottomSafeY + 12
          ) {
            el.style.display = 'none';
            continue;
          }
          // Subtle screen-depth scaling when tilted in 3D so foreground cards feel closer
          const depthRatio = clamp01((pt.y - 80) / Math.max(1, h - 160));
          const pitchDepthBoost =
            1 + (pitch / 60) * ((depthRatio - 0.5) * 0.26);
          const scale = Math.max(0.52, Math.min(1.85, zoomScale * pitchDepthBoost));
          shown.push({ el, x: pt.x, y: pt.y, scale });
        }

        // Cards that would cover each other line up in a row, each tied to its own ground point
        shown.sort((a, b) => a.x - b.x);
        for (let start = 0; start < shown.length; ) {
          const { scale } = shown[start];
          const spacing = (PHOTO_CARD.width + PHOTO_CARD.gap) * scale;
          let end = start + 1;
          while (
            end < shown.length &&
            shown[end].x - shown[end - 1].x < spacing &&
            Math.abs(shown[end].y - shown[end - 1].y) < PHOTO_CARD.height * scale
          ) {
            end++;
          }
          const row = shown.slice(start, end);
          const middle = row.reduce((sum, pin) => sum + pin.x, 0) / row.length;
          row.forEach(({ el, x, y }, i) => {
            const shift = (middle + (i - (row.length - 1) / 2) * spacing - x) / scale;
            const lean = Math.atan(shift / PHOTO_CARD.stem);
            const [card, stem] = el.children as unknown as HTMLElement[];
            card.style.translate = `${shift.toFixed(1)}px`;
            stem.style.transform = `skewX(${(-lean).toFixed(3)}rad)`;
            stem.style.width = `${(2 / Math.cos(lean)).toFixed(1)}px`;

            el.style.display = 'flex';
            el.style.opacity = zoomOpacity.toFixed(3);
            el.inert = zoomOpacity < 0.15;
            el.style.zIndex = String(Math.round(y));
            el.style.transformOrigin = 'bottom center';
            el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(
              y
            )}px, 0) translate(-50%, -100%) scale(${scale.toFixed(
              3
            )}) perspective(480px) rotateX(${pitchTilt.toFixed(1)}deg)`;
          });
          start = end;
        }
      };

      const map = mapRef.current;
      const applyLayerVisibility = () => {
        if (!map) return;
        const tordVis = isTordesillasActive ? 'visible' : 'none';
        [
          'tordesillas-bands-fill',
          'tordesillas-seam-glow',
          'tordesillas-seam-casing',
          'tordesillas-trim-line',
          'tordesillas-seam-dash',
        ].forEach((id) => {
          if (map.getLayer(id)) {
            map.setLayoutProperty(id, 'visibility', tordVis);
          }
        });

        const hispVis =
          isHispaniolaChapter && showHispaniolaInfographic ? 'visible' : 'none';
        [
          'hispaniola-cacicazgos-fill',
          'hispaniola-cacicazgos-outline-casing',
          'hispaniola-cacicazgos-outline',
          'hispaniola-cacicazgos-label-layer',
        ].forEach((id) => {
          if (map.getLayer(id)) {
            map.setLayoutProperty(id, 'visibility', hispVis);
          }
        });

        const tribesVis = isTrailOfTearsChapter ? 'visible' : 'none';
        [
          'five-tribes-homelands-fill',
          'five-tribes-homelands-outline',
          'five-tribes-homelands-label-layer',
        ].forEach((id) => {
          if (map.getLayer(id)) {
            map.setLayoutProperty(id, 'visibility', tribesVis);
          }
        });

        const aztecVis = isAztecTerritoryVisible ? 'visible' : 'none';
        [
          'aztec-empire-fill',
          'aztec-empire-outline',
          'aztec-empire-label-layer',
        ].forEach((id) => {
          if (map.getLayer(id)) {
            map.setLayoutProperty(id, 'visibility', aztecVis);
          }
        });

        const incaVis = isIncaTerritoryVisible ? 'visible' : 'none';
        [
          'inca-suyus-fill',
          'inca-suyus-outline',
          'inca-suyus-label-layer',
        ].forEach((id) => {
          if (map.getLayer(id)) {
            map.setLayoutProperty(id, 'visibility', incaVis);
          }
        });

        const windVis = hasEntered && showWindGyres ? 'visible' : 'none';
        [
          'wind-gyres-glow',
          'wind-gyres-line',
          'wind-gyres-label-layer',
        ].forEach((id) => {
          if (map.getLayer(id)) {
            map.setLayoutProperty(id, 'visibility', windVis);
          }
        });

        const wikiVis = hasEntered && showWikiPins ? 'visible' : 'none';
        const curYr = labelYear;
        const nearSpan = getNearYearSpan(curYr);
        const midSpan = nearSpan * 3.5;
        if (map.getLayer('wiki-archive-dots')) {
          map.setLayoutProperty('wiki-archive-dots', 'visibility', wikiVis);
          map.setPaintProperty('wiki-archive-dots', 'circle-radius', [
            'case',
            ['<=', ['abs', ['-', ['get', 'year'], curYr]], nearSpan],
            8.4,
            ['<=', ['abs', ['-', ['get', 'year'], curYr]], midSpan],
            4.8,
            2.8,
          ]);
          map.setPaintProperty('wiki-archive-dots', 'circle-opacity', [
            'case',
            ['<=', ['abs', ['-', ['get', 'year'], curYr]], nearSpan],
            1.0,
            ['<=', ['abs', ['-', ['get', 'year'], curYr]], midSpan],
            0.55,
            0.22,
          ]);
          map.setPaintProperty('wiki-archive-dots', 'circle-stroke-color', [
            'case',
            ['<=', ['abs', ['-', ['get', 'year'], curYr]], nearSpan],
            '#FFFDF7',
            '#060B15',
          ]);
          map.setPaintProperty('wiki-archive-dots', 'circle-stroke-width', [
            'case',
            ['<=', ['abs', ['-', ['get', 'year'], curYr]], nearSpan],
            2.0,
            1.0,
          ]);
        }
        if (map.getLayer('wiki-archive-glow')) {
          map.setLayoutProperty('wiki-archive-glow', 'visibility', wikiVis);
          map.setPaintProperty('wiki-archive-glow', 'circle-opacity', [
            'case',
            ['<=', ['abs', ['-', ['get', 'year'], curYr]], nearSpan],
            0.62,
            0.0,
          ]);
        }
        if (map.getLayer('wiki-archive-active-labels')) {
          map.setLayoutProperty(
            'wiki-archive-active-labels',
            'visibility',
            wikiVis
          );
          map.setFilter('wiki-archive-active-labels', [
            '<=',
            ['abs', ['-', ['get', 'year'], curYr]],
            nearSpan,
          ]);
        }

        syncSpatialOverlaysRef.current();
      };

      if (mapLoadedRef.current) {
        applyLayerVisibility();
      } else if (map) {
        map.once('load', applyLayerVisibility);
      }
    }, [
      activeEvent?.id,
      activeEvent?.year,
      labelYear,
      hasEntered,
      showWikiPins,
      isTordesillasActive,
      showWindGyres,
      isHispaniolaChapter,
      isTrailOfTearsChapter,
      isAztecTerritoryVisible,
      isIncaTerritoryVisible,
      showHispaniolaInfographic,
      showGeoPhotoPins,
      isDrawerCollapsed,
      selectedHotspotId,
    ]);

    const handleSelectHispaniolaHotspot = (hotspot: HispaniolaHotspot) => {
      const map = mapRef.current;
      setSelectedHotspotId(hotspot.id);
      if (!map) return;
      closeAllPopups();
      map.flyTo({
        center: [hotspot.lng, hotspot.lat],
        zoom: hotspot.zoomTarget.zoom,
        pitch: hotspot.zoomTarget.pitch,
        bearing: hotspot.zoomTarget.bearing,
        speed: 0.88,
        curve: 1.32,
        essential: true,
      });
    };

    const handleResetHispaniolaOverview = () => {
      const map = mapRef.current;
      setSelectedHotspotId(null);
      if (!map || !activeEvent) return;
      // The infographic is drawn around the whole island, so it keeps the island's own zoom
      map.flyTo({
        ...toCameraOptions(getChapterView(activeEvent)),
        zoom: activeEvent.camera.zoom,
        speed: 0.85,
        curve: 1.35,
        essential: true,
      });
    };

    return (
      <div
        className={`relative h-screen w-screen overflow-hidden bg-[#070D19] ${
          isPinDropArmed ? 'atlas-pin-drop' : ''
        }`}
      >
        <div ref={containerRef} className="h-full w-full" />

        {/* Directional comet streaks along active routes */}
        {maxCometsPerRoute > 0 && (
          <canvas
            ref={cometCanvasRef}
            className="pointer-events-none absolute inset-0 z-[8] h-full w-full"
          />
        )}

        {/* Hardware-Accelerated Three.js 3D Historical Ships & Squadrons Layer */}
        <canvas
          ref={fleetCanvasRef}
          className="pointer-events-none absolute inset-0 z-[9] h-full w-full"
        />

        {/* Zero-CPU Static Subtle Vignette */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 62%, rgba(4, 8, 18, 0.48) 100%)',
          }}
        />

        {/* =====================================================================
            EXPERIMENTAL 3D GEO-ANCHORED ARCHIVAL PHOTO PINS ON THE TERRAIN
            ===================================================================== */}
        {activeGeoPhotoPins.length > 0 && (
          <div className="pointer-events-none absolute inset-0 z-[16] overflow-hidden">
            {activeGeoPhotoPins.map((pin) => (
              <button
                key={pin.id}
                type="button"
                data-geo-photo-pin
                ref={(el) => {
                  geoPhotoPinRefs.current[pin.id] = el;
                }}
                onClick={() => {
                  setInspectedRoute(null);
                  const map = mapRef.current;
                  if (map && pin.zoomTarget) {
                    map.flyTo({
                      center: [pin.lng, pin.lat],
                      zoom: pin.zoomTarget.zoom,
                      pitch: pin.zoomTarget.pitch,
                      bearing: pin.zoomTarget.bearing,
                      speed: 0.95,
                      curve: 1.35,
                      essential: true,
                    });
                  }
                  setSubStageLightboxImg({
                    url: pin.url,
                    highResUrl: pin.highResUrl,
                    title: `${pin.title} (${pin.year})`,
                    caption: pin.caption,
                  });
                }}
                style={{ display: 'none' }}
                title={`${pin.title} (${pin.year}) — Click to fly & enlarge archival plate`}
                // Only the card takes taps: it is at least 54px square at the smallest scale, and
                // the rest of the button can lie over a neighboring pin's card
                className="group pointer-events-none absolute top-0 left-0 flex cursor-pointer touch-manipulation flex-col items-center focus:outline-none"
              >
                <div
                  className="pointer-events-auto w-[104px] overflow-hidden rounded-xl border-2 bg-[#070D19]/95 shadow-[0_14px_30px_rgba(0,0,0,0.8)] transition duration-200 group-hover:scale-125 group-hover:z-50"
                  style={{ borderColor: pin.color }}
                >
                  <ArchivalImageFrame
                    src={pin.url}
                    alt={pin.title}
                    className="h-[66px] w-full"
                  />
                  <div className="border-t border-white/10 bg-[#060B15]/95 px-1.5 py-0.5 text-left">
                    <p
                      className="truncate font-mono text-[8px] font-bold uppercase tracking-wider"
                      style={{ color: pin.color }}
                    >
                      {pin.year}
                    </p>
                    <p className="truncate font-serif text-[9.5px] font-bold text-white">
                      {pin.title}
                    </p>
                  </div>
                </div>
                {/* Glowing 3D Anchor Stem & Ground Contact Dot */}
                <span
                  className="h-5 w-[2px] origin-bottom"
                  style={{
                    background: `linear-gradient(to bottom, ${pin.color}, rgba(255,255,255,0.9))`,
                    boxShadow: `0 0 8px ${pin.color}`,
                  }}
                />
                <span
                  className="h-2.5 w-2.5 rounded-full border-2 border-white shadow-lg"
                  style={{
                    backgroundColor: pin.color,
                    boxShadow: `0 0 12px ${pin.color}`,
                  }}
                />
              </button>
            ))}
          </div>
        )}

        {/* Quick-Launch Museum Exhibit Pill on Cortés (Aztec) & Pizarro (Inca) Chapters */}
        {hasEntered &&
          !activeEmpireExhibit &&
          (activeEvent?.id === 'cortes-tenochtitlan-1519' ||
            activeEvent?.id === 'pizarro-inca-1532') && (
            <button
              type="button"
              onClick={() =>
                onOpenEmpireExhibit?.(
                  activeEvent.id === 'cortes-tenochtitlan-1519'
                    ? 'aztec'
                    : 'inca'
                )
              }
              className={`pointer-events-auto fixed top-[7rem] z-20 hidden cursor-pointer items-center gap-2 rounded-xl border border-[#F4C430]/55 bg-[#070D19]/90 px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F4C430] shadow-2xl backdrop-blur-xl transition hover:scale-105 hover:bg-[#F4C430]/20 lg:flex ${
                isDrawerCollapsed ? 'left-1/2 -translate-x-1/2' : 'left-[30rem]'
              }`}
            >
              <span>🏛️</span>
              <span>
                {activeEvent.id === 'cortes-tenochtitlan-1519'
                  ? 'Open Aztec Empire Interactive Museum Exhibit'
                  : 'Open Inca Empire (Tawantinsuyu) Interactive Museum Exhibit'}
              </span>
            </button>
          )}

        {/* =====================================================================
            CH. 1 INTERACTIVE CARAVEL & TRIANGULAR SAILS PHYSICS PAGE
            ===================================================================== */}
        {hasEntered && !customOverlayGeoJSON && activeEvent?.id === 'caravel-and-sails-1400' && (
          <CaravelSailsGuide isDrawerCollapsed={isDrawerCollapsed} />
        )}

        {/* =====================================================================
            CAMPAIGN SUB-TIMELINE STAGE STORY & ARCHIVAL IMAGERY CARD (CORTÉS / PIZARRO)
            ===================================================================== */}
        {hasEntered && activeSubTimeline && activeSubStage && !hideSubStageCard && (
          // Wide, tall screens keep the mini globe below this card. Narrower ones put the overlay
          // legend there, so the card gives up height for it when the screen is also short.
          <div
            data-draggable-panel
            className={`pointer-events-auto fixed top-[142px] right-4 z-30 max-h-[335px] w-[338px] overflow-y-auto rounded-2xl border bg-[#080E1A]/95 p-3.5 text-left shadow-2xl backdrop-blur-xl md:top-[10.25rem] md:max-h-[300px] xl:[@media(min-height:860px)]:max-h-[min(300px,calc(100dvh_-_var(--timeline-height,11rem)_-_11.75rem_-_194px))] ${
              customOverlayGeoJSON
                ? 'md:max-xl:[@media(max-height:859px)]:max-h-[220px]'
                : ''
            }`}
            style={{
              ...subStageDrag.panelStyle,
              borderColor: `${activeSubStage.color}99`,
            }}
          >
            <div
              {...subStageDrag.dragHandleProps}
              className={`flex items-center justify-between gap-2 select-none ${
                subStageDrag.isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <span
                className="font-mono text-[9.5px] font-bold uppercase tracking-[0.15em]"
                style={{ color: activeSubStage.color }}
              >
                <span className="mr-1 text-white/45">⋮⋮</span>
                Stage {activeSubStage.stepNumber}/{activeSubTimeline.stages.length} ·{' '}
                {activeSubStage.dateLabel}
              </span>
              <button
                type="button"
                onClick={() => onSelectSubStage?.(null)}
                className="cursor-pointer rounded-md border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-white/85 transition hover:bg-white/20"
              >
                All Stages
              </button>
            </div>

            <h4 className="mt-1 font-serif text-sm font-bold leading-snug text-white">
              {activeSubStage.title}
            </h4>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[9.5px] text-white/65">
                ⌖ {activeSubStage.location}
              </span>
              <span
                className="rounded px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#070D19]"
                style={{ backgroundColor: activeSubStage.color }}
              >
                {activeSubStage.statBadge}
              </span>
            </div>

            {/* Stage Archival Imagery Strip (Click any plate to enlarge!) */}
            {activeSubStage.images.length > 0 && (
              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                {activeSubStage.images.slice(0, 2).map((img) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => setSubStageLightboxImg(img)}
                    className="group relative cursor-pointer overflow-hidden rounded-lg border border-white/15 bg-black/40 text-left focus:outline-none"
                    title="Click to inspect full-resolution archival plate"
                  >
                    <ArchivalImageFrame
                      src={img.url}
                      alt={img.title}
                      className="h-28 w-full"
                      imgClassName="group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-x-0 bottom-0 z-[2] bg-gradient-to-t from-black/90 via-black/55 to-transparent px-1.5 py-1">
                      <p className="truncate text-[9px] font-semibold text-white">
                        {img.title}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <p className="mt-2 text-[11px] leading-relaxed text-[#E8DFCA]/90">
              {activeSubStage.summary}
            </p>
            <p className="mt-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[10px] leading-snug text-[#5CE1E6]">
              <strong>Key Insight:</strong> {activeSubStage.tacticalNote}
            </p>

            {/* Prev / Next Stage Navigation */}
            <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2">
              <button
                type="button"
                onClick={() => {
                  const idx = activeSubTimeline.stages.findIndex(
                    (s) => s.id === activeSubStage.id
                  );
                  const prev =
                    activeSubTimeline.stages[
                      (idx - 1 + activeSubTimeline.stages.length) %
                        activeSubTimeline.stages.length
                    ];
                  onSelectSubStage?.(prev.id);
                }}
                className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-white/85 transition hover:bg-white/15"
              >
                ◀ Prev Stage
              </button>
              <span className="font-mono text-[9px] text-white/55">
                Click image to zoom
              </span>
              <button
                type="button"
                onClick={() => {
                  const idx = activeSubTimeline.stages.findIndex(
                    (s) => s.id === activeSubStage.id
                  );
                  const next =
                    activeSubTimeline.stages[
                      (idx + 1) % activeSubTimeline.stages.length
                    ];
                  onSelectSubStage?.(next.id);
                }}
                className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-white/85 transition hover:bg-white/15"
              >
                Next Stage ▶
              </button>
            </div>
          </div>
        )}

        {/* Full-Screen Lightbox for Campaign Sub-Stage Archival Plates */}
        {subStageLightboxImg && (
          <div
            onClick={() => setSubStageLightboxImg(null)}
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[88vh] max-w-4xl overflow-hidden rounded-2xl border border-white/20 bg-[#080E1A] p-4 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSubStageLightboxImg(null)}
                className="absolute top-3 right-3 cursor-pointer rounded-full border border-white/20 bg-black/70 px-2.5 py-1 font-mono text-xs font-bold text-white hover:bg-white/20"
              >
                ✕
              </button>
              <img
                src={subStageLightboxImg.highResUrl}
                alt={subStageLightboxImg.title}
                className="mx-auto max-h-[72vh] rounded-xl object-contain"
              />
              <div className="mt-3 text-center">
                <p className="font-serif text-base font-bold text-white">
                  {subStageLightboxImg.title}
                </p>
                <p className="mt-0.5 text-xs text-[#E8DFCA]/80">
                  {subStageLightboxImg.caption}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            JOHNNY HARRIS–STYLE TREATY OF TORDESILLAS HEMISPHERE CALLOUT BADGES
            ===================================================================== */}
        {isTordesillasActive && (
          <div className="pointer-events-none absolute inset-0 z-[14] overflow-hidden">
            {TORDESILLAS_CALLOUTS.map((spec) => {
              const isSpain = spec.side === 'spain';
              const isPortugal = spec.side === 'portugal';
              const borderCol = isSpain
                ? 'rgba(244, 196, 48, 0.65)'
                : isPortugal
                ? 'rgba(16, 185, 129, 0.65)'
                : 'rgba(255, 253, 247, 0.75)';
              const accentCol = isSpain
                ? '#F4C430'
                : isPortugal
                ? '#34D399'
                : '#FFFDF7';

              return (
                <div
                  key={spec.id}
                  ref={(el) => {
                    tordesillasCardRefs.current[spec.id] = el;
                  }}
                  style={{
                    display: 'none',
                    borderColor: borderCol,
                  }}
                  className="pointer-events-none absolute top-0 left-0 max-w-[235px] rounded-xl border bg-[#060C18]/90 px-3 py-2 text-center shadow-2xl backdrop-blur-md"
                >
                  <p
                    className="font-mono text-[9px] font-bold uppercase tracking-[0.16em]"
                    style={{ color: accentCol }}
                  >
                    {spec.kicker}
                  </p>
                  <p className="mt-0.5 font-serif text-xs font-bold tracking-wide text-white">
                    {spec.title}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-tight text-[#E8DFCA]/85">
                    {spec.subtitle}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* =====================================================================
            OVER-THE-ISLAND INTERACTIVE INFOGRAPHIC: CONQUEST OF HISPANIOLA
            ===================================================================== */}
        {isHispaniolaChapter && (
          <>
            {/* Top Demographic Collapse & Cacicazgos Infographic Header Bar */}
            <div
              data-draggable-panel
              style={hispBannerDrag.panelStyle}
              className={`pointer-events-auto fixed top-[7rem] z-20 hidden rounded-2xl border border-white/15 bg-[#070D19]/90 px-4 py-2.5 shadow-2xl backdrop-blur-xl xl:block ${
                hispBannerDrag.isDragging ? 'transition-none' : 'transition-all'
              } ${
                isDrawerCollapsed
                  ? 'left-1/2 w-[min(660px,calc(100vw-47rem))] -translate-x-1/2'
                  : 'left-[30rem] right-[375px] max-w-[650px]'
              }`}
            >
              <div
                {...hispBannerDrag.dragHandleProps}
                className={`flex items-center justify-between gap-3 select-none ${
                  hispBannerDrag.isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                <div>
                  <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#FF6B6B]">
                    Over-the-Island Infographic · Five Taíno Cacicazgos of Ayiti
                  </p>
                  <h3 className="font-serif text-xs font-bold text-white xl:text-sm">
                    Taíno Demographic Collapse Under Gold Quotas, Massacres &amp; Encomiendas (1492–1519)
                  </h3>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetHispaniolaOverview}
                    className="cursor-pointer rounded-lg border border-[#F4C430]/40 bg-[#F4C430]/15 px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#F4C430] transition hover:bg-[#F4C430]/25"
                    title="Fly back to full Hispaniola island infographic view"
                  >
                    ⌖ Island View
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHispaniolaInfographic((v) => !v)}
                    className="cursor-pointer rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-white/85 transition hover:bg-white/20"
                  >
                    {showHispaniolaInfographic ? 'Hide Overlay' : 'Show Overlay'}
                  </button>
                </div>
              </div>

              {/* 4-Stage Johnny Harris Demographic Collapse Bars */}
              <div className="mt-2 grid grid-cols-4 gap-2.5 border-t border-white/10 pt-2">
                {HISPANIOLA_DEMOGRAPHIC_BARS.map((bar) => (
                  <div key={bar.year} className="min-w-0">
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="font-mono text-[10px] font-bold text-white">
                        {bar.year}
                      </span>
                      <span
                        className="truncate font-mono text-[10px] font-extrabold"
                        style={{ color: bar.color }}
                      >
                        {bar.pop}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${Math.max(bar.pct, 4)}%`,
                          backgroundColor: bar.color,
                          boxShadow: `0 0 8px ${bar.color}`,
                        }}
                      />
                    </div>
                    <p className="mt-0.5 truncate text-[9px] text-[#E8DFCA]/70">
                      {bar.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Geo-Anchored SVG Leader Lines + Clickable Island Pins & Callout Chips */}
            {showHispaniolaInfographic && (
              <div className="pointer-events-none absolute inset-0 z-[15] overflow-hidden">
                <svg className="pointer-events-none absolute inset-0 h-full w-full">
                  {HISPANIOLA_INFOGRAPHIC_HOTSPOTS.map((hs) => {
                    const isSelected = selectedHotspotId === hs.id;
                    return (
                      <g key={`svg-${hs.id}`}>
                        <line
                          ref={(el) => {
                            hispaniolaLineRefs.current[hs.id] = el;
                          }}
                          stroke={hs.color}
                          strokeWidth={isSelected ? 2.4 : 1.5}
                          strokeDasharray={isSelected ? undefined : '4 3'}
                          strokeOpacity={isSelected ? 0.98 : 0.78}
                          style={{ display: 'none' }}
                        />
                        <circle
                          ref={(el) => {
                            hispaniolaDotRefs.current[hs.id] = el;
                          }}
                          r={isSelected ? 5.5 : 3.8}
                          fill="#FFFFFF"
                          stroke={hs.color}
                          strokeWidth={2.2}
                          style={{ display: 'none' }}
                        />
                      </g>
                    );
                  })}
                </svg>

                {HISPANIOLA_INFOGRAPHIC_HOTSPOTS.map((hs) => {
                  const isSelected = selectedHotspotId === hs.id;
                  return (
                    <React.Fragment key={hs.id}>
                      {/* Clickable Exact Terrain Pin */}
                      <button
                        type="button"
                        ref={(el) => {
                          hispaniolaPinRefs.current[hs.id] = el;
                        }}
                        onClick={() => handleSelectHispaniolaHotspot(hs)}
                        style={{ display: 'none' }}
                        title={`Zoom in to ${hs.shortTitle} (${hs.year})`}
                        className="pointer-events-auto absolute top-0 left-0 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full focus:outline-none"
                      >
                        <span
                          className="absolute h-5 w-5 animate-ping rounded-full opacity-55"
                          style={{ backgroundColor: hs.color }}
                        />
                        <span
                          className="relative h-2.5 w-2.5 rounded-full border border-white shadow"
                          style={{ backgroundColor: hs.color }}
                        />
                      </button>

                      {/* Clickable Radial Johnny Harris Infographic Callout Chip */}
                      <button
                        type="button"
                        ref={(el) => {
                          hispaniolaChipRefs.current[hs.id] = el;
                        }}
                        onClick={() => handleSelectHispaniolaHotspot(hs)}
                        style={{
                          display: 'none',
                          borderColor: isSelected ? hs.color : `${hs.color}88`,
                          boxShadow: isSelected
                            ? `0 0 22px ${hs.color}55`
                            : '0 10px 25px rgba(0,0,0,0.65)',
                        }}
                        className={`pointer-events-auto absolute top-0 left-0 w-[186px] cursor-pointer rounded-xl border bg-[#070D19]/90 px-2.5 py-1.5 text-left backdrop-blur-md transition-transform hover:scale-105 focus:outline-none ${
                          isSelected ? 'ring-2 ring-white/75' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className="font-mono text-[8.5px] font-bold uppercase tracking-wider"
                            style={{ color: hs.color }}
                          >
                            {hs.year}
                          </span>
                          <span
                            className="rounded px-1.5 py-0.5 font-mono text-[8px] font-bold text-[#070D19]"
                            style={{ backgroundColor: hs.color }}
                          >
                            {hs.statBadge}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate font-serif text-[11px] font-bold text-white">
                          {hs.shortTitle}
                        </p>
                        <p className="line-clamp-1 text-[9.5px] text-[#E8DFCA]/80">
                          {hs.headline}
                        </p>
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* Expanded Zoomed-In Site Spotlight Card when a Hispaniola Hotspot is Clicked */}
            {selectedHotspot && (
              <div
                data-draggable-panel
                className="pointer-events-auto fixed top-[142px] right-4 z-30 w-[320px] md:top-[10.25rem] rounded-2xl border bg-[#080E1A]/95 p-3.5 text-left shadow-2xl backdrop-blur-xl"
                style={{
                  ...hispSpotDrag.panelStyle,
                  borderColor: `${selectedHotspot.color}99`,
                }}
              >
                <div
                  {...hispSpotDrag.dragHandleProps}
                  className={`flex items-center justify-between gap-2 select-none ${
                    hispSpotDrag.isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                >
                  <span
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]"
                    style={{ color: selectedHotspot.color }}
                  >
                    {selectedHotspot.year} · {selectedHotspot.statBadge}
                  </span>
                  <button
                    type="button"
                    onClick={handleResetHispaniolaOverview}
                    className="cursor-pointer rounded-md border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-white/85 transition hover:bg-white/20"
                  >
                    ← Island View
                  </button>
                </div>
                <h4 className="mt-1 font-serif text-sm font-bold text-white">
                  {selectedHotspot.shortTitle}: {selectedHotspot.headline}
                </h4>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#E8DFCA]/90">
                  {selectedHotspot.detail}
                </p>
                <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const idx = HISPANIOLA_INFOGRAPHIC_HOTSPOTS.findIndex(
                        (h) => h.id === selectedHotspot.id
                      );
                      const prev =
                        HISPANIOLA_INFOGRAPHIC_HOTSPOTS[
                          (idx - 1 + HISPANIOLA_INFOGRAPHIC_HOTSPOTS.length) %
                            HISPANIOLA_INFOGRAPHIC_HOTSPOTS.length
                        ];
                      handleSelectHispaniolaHotspot(prev);
                    }}
                    className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-white/85 transition hover:bg-white/15"
                  >
                    ◀ Prev Site
                  </button>
                  <span className="font-mono text-[9.5px] text-white/55">
                    Zoomed {selectedHotspot.zoomTarget.zoom.toFixed(1)}x
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const idx = HISPANIOLA_INFOGRAPHIC_HOTSPOTS.findIndex(
                        (h) => h.id === selectedHotspot.id
                      );
                      const next =
                        HISPANIOLA_INFOGRAPHIC_HOTSPOTS[
                          (idx + 1) % HISPANIOLA_INFOGRAPHIC_HOTSPOTS.length
                        ];
                      handleSelectHispaniolaHotspot(next);
                    }}
                    className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-white/85 transition hover:bg-white/15"
                  >
                    Next Site ▶
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Floating Johnny Harris-style Travel Line Explorer Hover Tooltip */}
        {hoveredRoute && !inspectedRoute && (
          <div
            ref={hoverTooltipRef}
            className="pointer-events-none fixed z-50 max-w-xs rounded-xl border border-white/20 bg-[#080E1A]/95 px-3.5 py-2.5 text-left shadow-2xl backdrop-blur-xl"
            style={{
              ...getHoverTooltipPosition(hoveredRoute.x, hoveredRoute.y),
              borderColor: `${hoveredRoute.color}66`,
            }}
          >
            {hoveredRoute.imageUrl && (
              <div className="relative mb-2 overflow-hidden rounded-lg border border-white/15 bg-[#060B15]">
                <ArchivalImageFrame
                  src={hoveredRoute.imageUrl}
                  alt={hoveredRoute.imageTitle || hoveredRoute.explorer}
                  className="h-32 w-full"
                />
                {hoveredRoute.imageTitle && (
                  <span className="absolute right-1.5 bottom-1 z-[2] rounded bg-black/75 px-1.5 py-0.5 text-[8.5px] font-medium text-white/90 backdrop-blur-sm">
                    {hoveredRoute.imageTitle}
                  </span>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span
                className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em]"
                style={{ color: hoveredRoute.color }}
              >
                {hoveredRoute.powerLabel} · {hoveredRoute.yearDisplay}
              </span>
              {hoveredRoute.isSeaLane && (
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[8.5px] uppercase text-white/70">
                  Active Sea Lane
                </span>
              )}
            </div>

            <p className="mt-1 font-serif text-xs font-bold text-white">
              {hoveredRoute.explorer}
            </p>
            {hoveredRoute.shipClass && (
              <div
                className="mt-1.5 rounded-lg border px-2 py-1"
                style={{
                  backgroundColor: `${hoveredRoute.shipClassColor}1F`,
                  borderColor: `${hoveredRoute.shipClassColor}66`,
                }}
              >
                <p
                  className="font-mono text-[9.5px] font-extrabold uppercase tracking-wider"
                  style={{ color: hoveredRoute.shipClassColor }}
                >
                  {hoveredRoute.shipClassLabel}: {hoveredRoute.shipClass}
                </p>
                {hoveredRoute.rigSummary && (
                  <p className="mt-0.5 text-[9.5px] leading-snug text-[#FFF8E7]/90">
                    {hoveredRoute.rigSummary}
                  </p>
                )}
              </div>
            )}
            <p className="mt-1 text-[11px] font-semibold text-[#F4C430]">
              {hoveredRoute.corridor}
            </p>
            <p className="mt-1 text-[10.5px] leading-snug text-[#E8DFCA]/85">
              {hoveredRoute.shipClass && <span className="text-white/55">Vessel: </span>}
              {hoveredRoute.vesselName}
            </p>
            {hoveredRoute.shipClass && (
              <p className="mt-0.5 text-[10px] leading-snug text-[#5CE1E6]">
                <span className="text-white/55">Cargo:</span> {hoveredRoute.cargo}
              </p>
            )}
            <p className="mt-1.5 border-t border-white/10 pt-1 text-[9px] font-medium uppercase tracking-wider text-white/55">
              Click to keep this card open
            </p>
          </div>
        )}

        {/* Pinned Route & Vessel Card: opened by tapping a route line or a vessel */}
        {hasEntered && inspectedRoute && (
          <section
            aria-label={`Route: ${inspectedRoute.routeName}`}
            className="pointer-events-auto fixed inset-x-3 bottom-[calc(var(--timeline-height,11rem)+1.5rem)] z-40 flex max-h-[46dvh] flex-col overflow-hidden rounded-2xl border bg-[#0B111E]/75 text-left shadow-[0_18px_50px_rgba(0,0,0,0.6)] backdrop-blur-2xl backdrop-saturate-150 md:right-4 md:left-auto md:w-[22rem] xl:right-[13.5rem]"
            style={{
              borderColor: `${inspectedRoute.color}66`,
              bottom: isPhone ? phoneBottomInsetPx + PHONE_CARD_GAP_PX : undefined,
            }}
          >
            <div className="flex items-start gap-3 p-3 pb-0">
              {inspectedRoute.imageUrl && (
                <ArchivalImageFrame
                  src={inspectedRoute.imageUrl}
                  alt={inspectedRoute.imageTitle || inspectedRoute.explorer}
                  className="h-16 w-16 shrink-0 rounded-xl border border-white/15"
                />
              )}
              <div className="min-w-0 flex-1">
                <p
                  className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: inspectedRoute.color }}
                >
                  {inspectedRoute.powerLabel} · {inspectedRoute.yearDisplay}
                </p>
                <h4 className="mt-0.5 line-clamp-2 font-serif text-sm leading-snug font-bold text-white">
                  {inspectedRoute.vesselName}
                </h4>
                {inspectedRoute.explorer !== inspectedRoute.vesselName && (
                  <p className="mt-0.5 line-clamp-2 text-[11px] font-semibold text-[#F4C430]">
                    {inspectedRoute.explorer}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setInspectedRoute(null)}
                aria-label="Close route card"
                className="-mt-1 -mr-1 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-xl leading-none text-white/75 transition hover:bg-white/15 hover:text-white"
              >
                ×
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-2">
              {inspectedRoute.shipClass && (
                <div
                  className="rounded-xl border px-2.5 py-1.5"
                  style={{
                    backgroundColor: `${inspectedRoute.shipClassColor}1F`,
                    borderColor: `${inspectedRoute.shipClassColor}66`,
                  }}
                >
                  <p
                    className="font-mono text-[9.5px] font-extrabold uppercase tracking-wide"
                    style={{ color: inspectedRoute.shipClassColor }}
                  >
                    {inspectedRoute.shipClassLabel}: {inspectedRoute.shipClass}
                  </p>
                  {inspectedRoute.rigSummary && (
                    <p className="mt-0.5 text-[10px] text-[#FFF8E7]/90">
                      {inspectedRoute.rigSummary}
                    </p>
                  )}
                </div>
              )}
              <p className="mt-2 text-[11px] text-[#E8DFCA]">{inspectedRoute.corridor}</p>
              {inspectedRoute.cargo && (
                <p className="mt-1.5 text-[11px] text-[#5CE1E6]">
                  {inspectedRoute.shipClass && (
                    <span className="text-white/60">Cargo and mission: </span>
                  )}
                  {inspectedRoute.cargo}
                </p>
              )}
            </div>

            <div className="flex gap-2 p-3">
              <button
                type="button"
                onClick={() => frameRoute(inspectedRoute.routeId)}
                className="min-h-11 flex-1 cursor-pointer rounded-xl border border-[#F4C430]/50 bg-[#F4C430]/15 px-3 text-xs font-bold text-[#F4C430] transition hover:bg-[#F4C430]/30"
              >
                ⌖ Frame Route
              </button>
              {inspectedRoute.isSeaLane && inspectedRoute.eventIndex >= 0 && (
                <button
                  type="button"
                  onClick={() => onSelectIndex(inspectedRoute.eventIndex)}
                  className="min-h-11 flex-1 cursor-pointer rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-bold text-white transition hover:bg-white/20"
                >
                  Open Chapter
                </button>
              )}
            </div>
          </section>
        )}
      </div>
    );
  }
));

AtlasGlobe.displayName = 'AtlasGlobe';
