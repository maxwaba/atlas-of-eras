import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import type { Feature, LineString, Point } from 'geojson';
import maplibregl, {
  GeoJSONSource,
  Map as MapLibreMap,
  MapLayerMouseEvent,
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
  isDrawerCollapsed?: boolean;
  terrainEnabled?: boolean;
  recenterTick?: number;
  cameraNavTick?: number;
  onCameraMove?: (telemetry: CameraTelemetry) => void;
  onActiveShipCountChange?: (count: number) => void;
}

interface HoveredRouteInfo {
  x: number;
  y: number;
  routeId: string;
  routeName: string;
  corridor: string;
  explorer: string;
  vesselName: string;
  shipClass: string;
  rigSummary: string;
  shipClassColor: string;
  cargo: string;
  powerLabel: string;
  yearDisplay: string;
  color: string;
  isSeaLane: boolean;
  imageUrl: string;
  imageTitle: string;
}

interface ManagedBeacon {
  marker: Marker;
  popup: Popup;
  wrapper: HTMLButtonElement;
  pulseEl: HTMLSpanElement;
  coreEl: HTMLSpanElement;
  color: string;
  power: HistoricalEvent['power'];
}

interface ManagedComet {
  marker: Marker;
  streakRotator: HTMLDivElement;
  coords: [number, number][];
  segLengths: number[];
  totalLength: number;
  speedPerSec: number;
  phaseOffset: number;
}

interface ManagedShip {
  marker: Marker;
  popup: Popup;
  coords: [number, number][];
  segLengths: number[];
  totalLength: number;
  cycleSeconds: number;
  phaseOffset: number;
  stationary?: boolean;
  squadronMembers: { vesselIdx: number; trailOffset: number }[];
}

const CARTO_DARK_MATTER_GL_STYLE =
  'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

const ESRI_WORLD_IMAGERY_TILES =
  'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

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

/** Computes a cinematic 3D camera framing for any clicked route line */
function flyCameraToRoute(map: MapLibreMap, route: RouteLine) {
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
    center: [mid.lng, mid.lat],
    zoom: targetZoom,
    pitch: targetZoom >= 3.5 ? 50 : 38,
    bearing: Math.max(-28, Math.min(28, mid.headingDeg * 0.2)),
    speed: 0.9,
    curve: 1.35,
    essential: true,
  });
}

/** Configures Carto + ESRI layers into a bright Johnny Harris documentary satellite globe (or dark editorial) */
function applyDocumentaryMapStyle(map: MapLibreMap, mode: MapVisualStyle) {
  const isSatellite = mode === 'johnny-harris';

  if (map.getLayer('esri-satellite-layer')) {
    map.setLayoutProperty(
      'esri-satellite-layer',
      'visibility',
      isSatellite ? 'visible' : 'none'
    );
  }

  const layers = map.getStyle()?.layers ?? [];
  for (const layer of layers) {
    const id = layer.id;
    // Skip our custom layers
    if (
      id === 'esri-satellite-layer' ||
      id === 'terrain-hillshade' ||
      id.startsWith('tordesillas-') ||
      id.startsWith('wind-gyres-') ||
      id.startsWith('wiki-archive-') ||
      id.startsWith('hispaniola-') ||
      id.startsWith('five-tribes-') ||
      id.startsWith('aztec-empire-') ||
      id.startsWith('inca-suyus-') ||
      id.startsWith('substage-') ||
      id.startsWith('routes-') ||
      id.startsWith('route-motion-') ||
      id.startsWith('route-beacons') ||
      id.startsWith('era-sea-lanes')
    ) {
      continue;
    }

    if (id === 'background') {
      map.setPaintProperty(id, 'background-color', isSatellite ? '#091526' : '#141B29');
      continue;
    }

    // Hide modern highways, buildings, and opaque black land polygons in Johnny Harris mode
    if (
      id.startsWith('landcover') ||
      id.startsWith('park_') ||
      id.startsWith('landuse') ||
      id.startsWith('aeroway') ||
      id.startsWith('tunnel_') ||
      id.startsWith('road_') ||
      id.startsWith('rail') ||
      id.startsWith('bridge_') ||
      id.startsWith('building') ||
      id.startsWith('roadname_') ||
      id.startsWith('poi_') ||
      id === 'housenumber'
    ) {
      map.setLayoutProperty(id, 'visibility', isSatellite ? 'none' : 'visible');
      continue;
    }

    // Deep bathymetric ocean tint in satellite mode; brighter slate-navy ocean vs warm-charcoal continents in dark mode
    if (id === 'water') {
      map.setPaintProperty(
        id,
        'fill-color',
        isSatellite ? 'rgba(6, 18, 34, 0.34)' : '#0A1526'
      );
      continue;
    }
    if (id === 'water_shadow') {
      map.setPaintProperty(
        id,
        'fill-color',
        isSatellite ? 'rgba(4, 10, 20, 0.22)' : '#07101E'
      );
      continue;
    }
    if (id === 'waterway') {
      map.setPaintProperty(
        id,
        'line-color',
        isSatellite ? 'rgba(114, 224, 255, 0.38)' : 'rgba(92, 225, 230, 0.28)'
      );
      continue;
    }

    //Johnny Harris signature warm cream/gold borders
    if (id === 'boundary_country_inner') {
      map.setPaintProperty(
        id,
        'line-color',
        isSatellite ? 'rgba(248, 233, 192, 0.58)' : 'rgba(232, 223, 202, 0.42)'
      );
      map.setPaintProperty(id, 'line-width', 1.35);
      continue;
    }
    if (id === 'boundary_country_outline') {
      map.setPaintProperty(
        id,
        'line-color',
        isSatellite ? 'rgba(6, 10, 18, 0.65)' : 'rgba(6, 10, 18, 0.5)'
      );
      continue;
    }
    if (id === 'boundary_state' || id === 'boundary_county') {
      map.setPaintProperty(
        id,
        'line-color',
        isSatellite ? 'rgba(248, 233, 192, 0.22)' : 'rgba(232, 223, 202, 0.16)'
      );
      continue;
    }

    // High-contrast documentary labels (warm parchment text + dark ink halo)
    if (layer.type === 'symbol') {
      if (id.startsWith('watername_') || id === 'waterway_label') {
        map.setPaintProperty(id, 'text-color', 'rgba(186, 222, 248, 0.78)');
        map.setPaintProperty(id, 'text-halo-color', 'rgba(5, 12, 24, 0.92)');
        map.setPaintProperty(id, 'text-halo-width', 1.6);
      } else {
        map.setPaintProperty(
          id,
          'text-color',
          id.startsWith('place_continent') || id.startsWith('place_country')
            ? '#FFF6E0'
            : 'rgba(246, 239, 222, 0.9)'
        );
        map.setPaintProperty(id, 'text-halo-color', 'rgba(6, 10, 18, 0.92)');
        map.setPaintProperty(id, 'text-halo-width', 1.85);
      }
    }
  }
}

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

export const AtlasGlobe = forwardRef<AtlasGlobeHandle, AtlasGlobeProps>(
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
      isDrawerCollapsed = false,
      terrainEnabled = true,
      recenterTick = 0,
      cameraNavTick = 0,
      onCameraMove,
      onActiveShipCountChange,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const fleetCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const fleet3DRef = useRef<Fleet3DRenderer | null>(null);
    const mapRef = useRef<MapLibreMap | null>(null);
    const mapLoadedRef = useRef(false);
    const animFrameRef = useRef<number | null>(null);
    const orbitFrameRef = useRef<number | null>(null);
    const fleetFrameRef = useRef<number | null>(null);
    const beaconsRef = useRef<ManagedBeacon[]>([]);
    const shipsRef = useRef<ManagedShip[]>([]);
    const cometsRef = useRef<ManagedComet[]>([]);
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

    const [hoveredRoute, setHoveredRoute] = useState<HoveredRouteInfo | null>(
      null
    );
    const [showHispaniolaInfographic, setShowHispaniolaInfographic] =
      useState(true);
    const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(
      null
    );
    const [subStageLightboxImg, setSubStageLightboxImg] =
      useState<CampaignSubStageImage | null>(null);
    const prevSubStageIdRef = useRef<string | null>(null);

    const activeEvent = events[activeIndex];
    const activeSubTimeline = activeEvent
      ? CAMPAIGN_SUB_TIMELINES[activeEvent.id] ?? null
      : null;
    const activeSubStage: CampaignSubStage | null =
      activeSubTimeline?.stages.find((s) => s.id === activeSubStageId) ?? null;
    const isHispaniolaChapter =
      hasEntered && activeEvent?.id === 'conquest-of-hispaniola-1493';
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

    // Expose Google Earth camera controls & route-focus methods to parent HUD / StoryDrawer
    useImperativeHandle(ref, () => ({
      zoomBy: (delta: number) => {
        const map = mapRef.current;
        if (!map) return;
        map.easeTo({ zoom: map.getZoom() + delta, duration: 380 });
      },
      toggleTilt: () => {
        const map = mapRef.current;
        if (!map) return;
        const nextPitch = map.getPitch() > 25 ? 0 : 56;
        map.easeTo({ pitch: nextPitch, duration: 550 });
      },
      orbitBy: (deltaBearing: number) => {
        const map = mapRef.current;
        if (!map) return;
        map.easeTo({
          bearing: map.getBearing() + deltaBearing,
          pitch: Math.max(map.getPitch(), 42),
          duration: 500,
        });
      },
      resetNorth: () => {
        const map = mapRef.current;
        if (!map) return;
        map.easeTo({ bearing: 0, pitch: 35, duration: 600 });
      },
      flyToRouteById: (routeId: string) => {
        const map = mapRef.current;
        if (!map) return;
        for (const ev of eventsRef.current) {
          const found = ev.routes.find((r) => r.id === routeId);
          if (found) {
            flyCameraToRoute(map, found);
            return;
          }
        }
      },
      flyToMilestone: (milestone: TimelineMilestoneNote) => {
        const map = mapRef.current;
        if (!map) return;
        beaconsRef.current.forEach((b) => b.popup.remove());
        shipsRef.current.forEach((s) => s.popup.remove());
        milestonePopupRef.current?.remove();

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
          center: [milestone.location.lng, milestone.location.lat],
          zoom: milestone.location.zoom,
          pitch: milestone.location.pitch,
          bearing: milestone.location.bearing,
          speed: 0.85,
          curve: 1.05,
          essential: true,
        });
      },
      flyToWikiEntry: (entry: SpanishAmericasWikiEntry) => {
        const map = mapRef.current;
        if (!map) return;

        beaconsRef.current.forEach((b) => b.popup.remove());
        shipsRef.current.forEach((s) => s.popup.remove());
        milestonePopupRef.current?.remove();

        const catMeta = WIKI_CATEGORY_META[entry.category];
        const wikiUrl = `https://en.wikipedia.org/wiki/${entry.wikiSlug}`;
        const popupEl = document.createElement('div');
        popupEl.innerHTML = `
          <div style="font-family: ui-monospace, monospace; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: ${catMeta.color}; font-weight: 700;">
            ${entry.year} · ${catMeta.label} · ${entry.region}
          </div>
          <div style="font-family: Cinzel, Georgia, serif; font-size: 14px; font-weight: 700; color: #FFFFFF; margin-top: 3px;">
            ${entry.title}
          </div>
          <p style="font-size: 11.5px; line-height: 1.45; color: rgba(232,223,202,0.9); margin-top: 5px;">
            ${entry.blurb}
          </p>
          <a href="${wikiUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin-top:7px; font-family: ui-monospace, monospace; font-size: 10.5px; font-weight: 700; color: #F4C430; text-decoration: underline;">
            Read full Wikipedia article ↗
          </a>
        `;

        const popup = new maplibregl.Popup({
          offset: 14,
          closeButton: true,
          closeOnClick: false,
          maxWidth: '295px',
          className: 'atlas-dark-popup',
        })
          .setLngLat([entry.lng, entry.lat])
          .setDOMContent(popupEl)
          .addTo(map);

        milestonePopupRef.current = popup;

        map.easeTo({
          center: [entry.lng, entry.lat],
          zoom: Math.max(map.getZoom(), 6.0),
          bearing: map.getBearing(),
          pitch: map.getPitch(),
          duration: 1050,
          essential: true,
        });
      },
    }));

    // 1. Initialize MapLibre GL JS v5 Globe with Johnny Harris Satellite + Google Earth Mouse Controls
    useEffect(() => {
      if (!containerRef.current || mapRef.current) return;

      const map = new maplibregl.Map({
        container: containerRef.current,
        minZoom: 1.5,
        maxPitch: 80,
        aroundCenter: true,
        boxZoom: false,
        pitchWithRotate: true,
        dragRotate: true,
        touchPitch: true,
        touchZoomRotate: true,
        doubleClickZoom: true,
        fadeDuration: 280,
        maxTileCacheSize: 900,
        cancelPendingTileRequestsWhileZooming: true,
        refreshExpiredTiles: false,
        pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
        canvasContextAttributes: { antialias: true, powerPreference: 'high-performance' },
        style: CARTO_DARK_MATTER_GL_STYLE,
        center: [-24, 18],
        zoom: 1.85,
        pitch: 18,
        bearing: 0,
      });

      // Tune scroll-wheel & pinch zoom to feel crisp and cursor-targeted like Google Earth
      map.scrollZoom.setWheelZoomRate(1 / 220);
      map.scrollZoom.setZoomRate(1 / 80);

      // Google Earth Shift+Left-Drag AND Middle-Click Drag 3D Tilt & Orbit handler
      const canvasContainer = map.getCanvasContainer();
      let geOrbitActive = false;
      let lastX = 0;
      let lastY = 0;

      const onPointerDown = (e: MouseEvent) => {
        if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
          e.preventDefault();
          e.stopPropagation();
          geOrbitActive = true;
          lastX = e.clientX;
          lastY = e.clientY;
          map.dragPan.disable();
          canvasContainer.style.cursor = 'grabbing';
        }
      };

      const onPointerMove = (e: MouseEvent) => {
        if (!geOrbitActive) return;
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
        map.dragPan.enable();
        canvasContainer.style.cursor = '';
      };

      // Google Earth Right-Double-Click to Zoom Out
      let lastRightClick = 0;
      const onContextMenu = (e: MouseEvent) => {
        const now = performance.now();
        if (now - lastRightClick < 340) {
          e.preventDefault();
          map.easeTo({ zoom: map.getZoom() - 1.5, duration: 420 });
        }
        lastRightClick = now;
      };

      canvasContainer.addEventListener('mousedown', onPointerDown, {
        capture: true,
      });
      window.addEventListener('mousemove', onPointerMove);
      window.addEventListener('mouseup', onPointerUp);
      canvasContainer.addEventListener('contextmenu', onContextMenu);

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

        const styleLayers = map.getStyle()?.layers ?? [];
        const afterBackgroundId = styleLayers[1]?.id;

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

        // Geo-Plotted Wikipedia Archive of the Spanish in the Americas (1492–1821)
        map.addSource('wiki-archive-source', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: SPANISH_AMERICAS_WIKI_ARCHIVE.map((e) => ({
              type: 'Feature',
              properties: {
                id: e.id,
                year: e.year,
                title: e.title,
                wikiSlug: e.wikiSlug,
                region: e.region,
                category: e.category,
                blurb: e.blurb,
                color: WIKI_CATEGORY_META[e.category].color,
              },
              geometry: {
                type: 'Point',
                coordinates: [e.lng, e.lat],
              },
            })),
          },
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
            'text-field': [
              'concat',
              ['to-string', ['get', 'year']],
              ' · ',
              ['get', 'title'],
            ],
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

        map.on('mouseenter', 'wiki-archive-dots', () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', 'wiki-archive-dots', () => {
          map.getCanvas().style.cursor = '';
        });
        map.on('click', 'wiki-archive-dots', (ev: MapLayerMouseEvent) => {
          const feat = ev.features?.[0];
          const p = feat?.properties;
          if (!p) return;
          const entry = SPANISH_AMERICAS_WIKI_ARCHIVE.find(
            (x) => x.id === String(p.id)
          );
          if (!entry) return;
          beaconsRef.current.forEach((b) => b.popup.remove());
          shipsRef.current.forEach((s) => s.popup.remove());
          milestonePopupRef.current?.remove();
          const catMeta = WIKI_CATEGORY_META[entry.category];
          const wikiUrl = `https://en.wikipedia.org/wiki/${entry.wikiSlug}`;
          const popupEl = document.createElement('div');
          popupEl.innerHTML = `
            <div style="font-family: ui-monospace, monospace; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: ${catMeta.color}; font-weight: 700;">
              ${entry.year} · ${catMeta.label} · ${entry.region}
            </div>
            <div style="font-family: Cinzel, Georgia, serif; font-size: 14px; font-weight: 700; color: #FFFFFF; margin-top: 3px;">
              ${entry.title}
            </div>
            <p style="font-size: 11.5px; line-height: 1.45; color: rgba(232,223,202,0.9); margin-top: 5px;">
              ${entry.blurb}
            </p>
            <a href="${wikiUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin-top:7px; font-family: ui-monospace, monospace; font-size: 10.5px; font-weight: 700; color: #F4C430; text-decoration: underline;">
              Read full Wikipedia article ↗
            </a>
          `;
          milestonePopupRef.current = new maplibregl.Popup({
            offset: 12,
            closeButton: true,
            closeOnClick: false,
            maxWidth: '295px',
            className: 'atlas-dark-popup',
          })
            .setLngLat([entry.lng, entry.lat])
            .setDOMContent(popupEl)
            .addTo(map);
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
            'line-width': 18,
            'line-opacity': 0.01,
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
            'line-width': 24,
            'line-opacity': 0.01,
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

        // Interactive Mouseover & Click-to-Fly on Travel Lines
        const interactiveLineLayers = [
          'routes-hit-area',
          'era-sea-lanes-hit-area',
        ];

        const handleRouteHover = (e: MapLayerMouseEvent) => {
          const feat = e.features?.[0];
          if (!feat || !feat.properties) {
            setHoveredRoute(null);
            map.getCanvas().style.cursor = '';
            if (map.getLayer('routes-hover-highlight')) {
              map.setFilter('routes-hover-highlight', [
                '==',
                ['get', 'routeId'],
                '',
              ]);
            }
            return;
          }

          map.getCanvas().style.cursor = 'pointer';
          const p = feat.properties;
          const routeId = String(p.routeId || '');

          if (map.getLayer('routes-hover-highlight')) {
            map.setFilter('routes-hover-highlight', [
              '==',
              ['get', 'routeId'],
              routeId,
            ]);
          }

          setHoveredRoute({
            x: e.point.x,
            y: e.point.y,
            routeId,
            routeName: String(p.routeName || ''),
            corridor: String(p.corridor || ''),
            explorer: String(p.explorer || ''),
            vesselName: String(p.vesselName || ''),
            shipClass: String(p.shipClass || ''),
            rigSummary: String(p.rigSummary || ''),
            shipClassColor: String(p.shipClassColor || '#F4C430'),
            cargo: String(p.cargo || ''),
            powerLabel: String(p.powerLabel || ''),
            yearDisplay: String(p.yearDisplay || ''),
            color: String(p.color || '#F4C430'),
            isSeaLane: Boolean(p.isSeaLane),
            imageUrl: String(p.imageUrl || ''),
            imageTitle: String(p.imageTitle || ''),
          });
        };

        const handleRouteLeave = () => {
          setHoveredRoute(null);
          map.getCanvas().style.cursor = '';
          if (map.getLayer('routes-hover-highlight')) {
            map.setFilter('routes-hover-highlight', [
              '==',
              ['get', 'routeId'],
              '',
            ]);
          }
        };

        const handleRouteClick = (e: MapLayerMouseEvent) => {
          const feat = e.features?.[0];
          if (!feat?.properties) return;
          const routeId = String(feat.properties.routeId || '');
          const ownerEventIndex = Number(feat.properties.eventIndex ?? -1);
          const isSeaLane = Boolean(feat.properties.isSeaLane);

          // Find route and smoothly fly camera to frame it!
          for (const ev of eventsRef.current) {
            const matched = ev.routes.find((r) => r.id === routeId);
            if (matched) {
              if (isSeaLane && ownerEventIndex >= 0) {
                onSelectIndexRef.current(ownerEventIndex);
              } else {
                flyCameraToRoute(map, matched);
              }
              return;
            }
          }
        };

        interactiveLineLayers.forEach((layerId) => {
          map.on('mousemove', layerId, handleRouteHover);
          map.on('mouseleave', layerId, handleRouteLeave);
          map.on('click', layerId, handleRouteClick);
        });
      });

      let lastTelemetryPush = 0;
      const emitCameraTelemetry = (force = false) => {
        if (!onCameraMove) return;
        const now = performance.now();
        if (!force && now - lastTelemetryPush < 80) return;
        lastTelemetryPush = now;
        const center = map.getCenter();
        onCameraMove({
          bearing: map.getBearing(),
          pitch: map.getPitch(),
          zoom: map.getZoom(),
          lng: normalizeLng(center.lng),
          lat: center.lat,
        });
      };

      map.on('move', () => {
        emitCameraTelemetry(false);
        syncSpatialOverlaysRef.current();
      });

      map.on('moveend', () => {
        emitCameraTelemetry(true);
        syncSpatialOverlaysRef.current();
      });

      mapRef.current = map;

      // Initialize hardware-accelerated 3D Historical Ship Models overlay
      let resizeObs: ResizeObserver | null = null;
      if (fleetCanvasRef.current && !fleet3DRef.current) {
        const fleet3D = new Fleet3DRenderer(fleetCanvasRef.current);
        fleet3D.setSize(
          containerRef.current.clientWidth,
          containerRef.current.clientHeight
        );
        fleet3DRef.current = fleet3D;

        resizeObs = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (entry && fleet3DRef.current) {
            fleet3DRef.current.setSize(
              entry.contentRect.width,
              entry.contentRect.height
            );
          }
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

        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        if (orbitFrameRef.current) cancelAnimationFrame(orbitFrameRef.current);
        if (fleetFrameRef.current) cancelAnimationFrame(fleetFrameRef.current);
        cometsRef.current.forEach(({ marker }) => marker.remove());
        cometsRef.current = [];
        shipsRef.current.forEach(({ marker, popup }) => {
          popup.remove();
          marker.remove();
        });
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

    // 1b. Switch Map Visual Style dynamically (Johnny Harris Satellite vs Editorial Dark Relief)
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
          zoom: 1.85,
          pitch: 18,
          bearing: 0,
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

    // 4. Manage Clickable Historical Beacons (Clicking ALWAYS flies camera to that beacon!)
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;

      beaconsRef.current.forEach(({ marker, popup }) => {
        popup.remove();
        marker.remove();
      });

      beaconsRef.current = events.map((event, idx) => {
        const color = getEventBeaconColor(event);
        const powerLabel = POWER_META[event.power].shortLabel;

        const wrapper = document.createElement('button');
        wrapper.type = 'button';
        wrapper.setAttribute(
          'aria-label',
          `${event.yearDisplay}: ${event.title}`
        );
        wrapper.className =
          'group flex h-7 w-7 cursor-pointer items-center justify-center focus:outline-none';

        const pulseEl = document.createElement('span');
        pulseEl.className =
          'absolute h-5 w-5 rounded-full opacity-60 transition-all duration-300';
        pulseEl.style.backgroundColor = color;

        const coreEl = document.createElement('span');
        coreEl.className =
          'relative z-10 h-3 w-3 rounded-full border-2 border-white shadow-lg transition-transform duration-300 group-hover:scale-150';
        coreEl.style.backgroundColor = color;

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
          beaconsRef.current.forEach((b) => b.popup.remove());
          shipsRef.current.forEach((s) => s.popup.remove());
          milestonePopupRef.current?.remove();
          if (!wasOpen) {
            popup.setLngLat([beaconLng, beaconLat]).addTo(map);
          }
          // If already viewing this high-zoom landmark, zoom in even closer onto the exact beacon!
          const alreadyFocusedHere =
            eventsRef.current[idx]?.id === event.id &&
            map.getZoom() >= event.camera.zoom - 0.6 &&
            event.camera.zoom >= 13;
          const nextZoom = alreadyFocusedHere
            ? Math.min(15.2, Math.max(map.getZoom() + 0.55, 14.9))
            : event.camera.zoom;

          map.flyTo({
            center: alreadyFocusedHere
              ? [beaconLng, beaconLat]
              : [event.camera.lng, event.camera.lat],
            zoom: nextZoom,
            pitch: event.camera.pitch,
            bearing: event.camera.bearing,
            speed: nextZoom >= 13 ? 1.35 : 0.85,
            curve: 1.35,
            essential: true,
          });
          onSelectIndex(idx);
        });

        return {
          marker,
          popup,
          wrapper,
          pulseEl,
          coreEl,
          color,
          power: event.power,
        };
      });
    }, [events, onSelectIndex]);

        // 5. Highlight Active Beacon & Respect Power Filters (Hide all beacons on intro globe so no dots float in space!)
    useEffect(() => {
      beaconsRef.current.forEach(
        ({ wrapper, pulseEl, coreEl, color, power }, idx) => {
          const isActive = hasEntered && idx === activeIndex;
          const isPowerVisible = powerFilters[power] || isActive;
          wrapper.style.display = hasEntered && isPowerVisible ? 'flex' : 'none';

          if (isActive) {
            pulseEl.classList.add('animate-ping');
            pulseEl.style.opacity = '0.82';
            coreEl.style.transform = 'scale(1.45)';
            coreEl.style.backgroundColor = '#FFFFFF';
            coreEl.style.boxShadow = `0 0 16px ${color}`;
          } else {
            pulseEl.classList.remove('animate-ping');
            pulseEl.style.opacity = hasEntered ? '0.35' : '0.2';
            coreEl.style.transform = 'scale(1)';
            coreEl.style.backgroundColor = color;
            coreEl.style.boxShadow = '0 0 6px rgba(0,0,0,0.65)';
          }
        }
      );
    }, [activeIndex, hasEntered, powerFilters]);

    // Track whether the user explicitly clicked Recenter / Next-Prev Chapter vs. scrubbed the timeline
    const lastRecenterTickRef = useRef(recenterTick);
    const lastCameraNavTickRef = useRef(cameraNavTick);
    const hasInitialCameraEntryRef = useRef(false);

    // 6. Camera Transition & Era-Reactive Sky (preserves user's chosen globe orientation & never yanks on year scrub!)
    useEffect(() => {
      const map = mapRef.current;
      if (!map || !activeEvent || !hasEntered) return;

      const isExplicitRecenter = recenterTick !== lastRecenterTickRef.current;
      lastRecenterTickRef.current = recenterTick;
      const isExplicitChapterNav = cameraNavTick !== lastCameraNavTickRef.current;
      lastCameraNavTickRef.current = cameraNavTick;
      const isInitialEntry = !hasInitialCameraEntryRef.current;
      hasInitialCameraEntryRef.current = true;

      const flyToChapter = () => {
        if (isExplicitRecenter || isInitialEntry) {
          milestonePopupRef.current?.remove();
          if (orbitFrameRef.current) {
            cancelAnimationFrame(orbitFrameRef.current);
            orbitFrameRef.current = null;
          }
          // On first entry or explicit Recenter, glide smoothly to the chapter's showcase vantage
          map.easeTo({
            center: [activeEvent.camera.lng, activeEvent.camera.lat],
            zoom: activeEvent.camera.zoom,
            pitch: activeEvent.camera.pitch,
            bearing: activeEvent.camera.bearing,
            duration: 1200,
            essential: true,
          });
        } else if (isExplicitChapterNav) {
          milestonePopupRef.current?.remove();
          if (orbitFrameRef.current) {
            cancelAnimationFrame(orbitFrameRef.current);
            orbitFrameRef.current = null;
          }
          // When explicitly stepping chapters, KEEP the user's chosen globe orientation (bearing & pitch)
          map.easeTo({
            center: [activeEvent.camera.lng, activeEvent.camera.lat],
            zoom: activeEvent.camera.zoom,
            bearing: map.getBearing(),
            pitch: map.getPitch(),
            duration: 1100,
            essential: true,
          });
        }
        // When scrubbing the timeline year (neither recenter nor explicit chapter nav),
        // leave the camera right where the user positioned it while highlighting events live!

        // Silently pre-warm browser cache with satellite tiles for adjacent chapters
        // so clicking Next/Prev glides in with minimal loading blocks
        const prewarmNeighbors = () => {
          const neighborIdxs = [activeIndex + 1, activeIndex - 1].filter(
            (i) => i >= 0 && i < events.length
          );
          for (const nIdx of neighborIdxs) {
            const cam = events[nIdx].camera;
            const z = Math.max(2, Math.min(8, Math.round(cam.zoom)));
            const n = Math.pow(2, z);
            const cx = Math.floor(((cam.lng + 180) / 360) * n);
            const latRad = (cam.lat * Math.PI) / 180;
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
                img.src = ESRI_WORLD_IMAGERY_TILES.replace('{z}', String(z))
                  .replace('{y}', String(ty))
                  .replace('{x}', String(tx));
              }
            }
          }
        };
        window.setTimeout(prewarmNeighbors, 750);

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

    // 7. Route Lines, Motion Gradient, Explorer Line Labels & Sailing Fleet Engine
    useEffect(() => {
      const map = mapRef.current;
      if (!map || !activeEvent) return;

      const cleanupShips = () => {
        if (fleetFrameRef.current) {
          cancelAnimationFrame(fleetFrameRef.current);
          fleetFrameRef.current = null;
        }
        fleet3DRef.current?.clearVessels();
        cometsRef.current.forEach(({ marker }) => marker.remove());
        cometsRef.current = [];
        shipsRef.current.forEach(({ marker, popup }) => {
          popup.remove();
          marker.remove();
        });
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

          const shipClassInfo = resolveRouteShipClassInfo(
            route.id,
            v?.vesselKind,
            power
          );

          return {
            routeId: route.id,
            eventIndex: ownerIdx,
            routeName: route.name,
            corridor,
            explorer,
            vesselName,
            shipClass: shipClassInfo.shipClass,
            rigSummary: shipClassInfo.rigSummary,
            shipClassColor: shipClassInfo.accentColor,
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

        if (showSeaLanes) {
          events.forEach((ev, evIdx) => {
            if (ev.id === activeEvent.id) return;
            ev.routes.forEach((r) => {
              const v = r.vessel;
              if (!v || !v.activeEraYears || v.vesselKind === 'caravan') return;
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

        // Spawn Live Sailing Vessels (Clicking any vessel flies camera to it & opens manifest!)
        const managedShips: ManagedShip[] = [];

        const createVesselMarker = (
          route: RouteLine,
          ownerEvent: HistoricalEvent,
          densified: [number, number][],
          isFeatured: boolean,
          eraWindowLabel: string,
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
            ? 'pointer-events-none absolute left-10 top-1/2 hidden -translate-y-1/2 rounded-lg border border-white/20 bg-[#0B101B]/92 px-2 py-0.5 text-left shadow-xl backdrop-blur-md sm:block'
            : 'pointer-events-none absolute left-9 top-1/2 hidden -translate-y-1/2 rounded-md border border-white/15 bg-[#0B101B]/92 px-2 py-0.5 text-left opacity-0 shadow-lg transition-opacity group-hover:opacity-100 sm:block';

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

          const corridor = ROUTE_CORRIDORS[route.id] ?? route.name;
          const gallery = getChapterGallery(ownerEvent.id);
          const routePos = Math.max(
            0,
            ownerEvent.routes.findIndex((rt) => rt.id === route.id)
          );
          const shipImg =
            gallery.length > 0
              ? gallery[(routePos + 1) % gallery.length] ?? gallery[0]
              : undefined;

          const shipClassInfo = resolveRouteShipClassInfo(
            route.id,
            vessel.vesselKind,
            vessel.power
          );

          const popupEl = document.createElement('div');
          popupEl.className = 'atlas-popup-card';
          popupEl.innerHTML = `
            ${
              shipImg
                ? `<img src="${shipImg.url}" alt="${shipImg.title.replace(/"/g, '&quot;')}" loading="lazy" onload="this.style.objectFit=(this.naturalWidth/Math.max(1,this.naturalHeight)<1.25)?'contain':'cover'" onerror="this.style.display='none'" style="width: 100%; height: 120px; object-fit: contain; object-position: center 28%; background: #060B15; border-radius: 8px; margin-bottom: 6px; border: 1px solid rgba(255,255,255,0.14); display: block;" />`
                : ''
            }
            <div style="font-family: ui-monospace, monospace; font-size: 9.5px; letter-spacing: 0.14em; text-transform: uppercase; color: ${color}; font-weight: 700;">
              ${powerMeta.shortLabel} · ${eraWindowLabel}
            </div>
            <div style="font-family: Cinzel, Georgia, serif; font-size: 13.5px; font-weight: 700; color: #FFFFFF; margin-top: 2px;">
              ${vessel.vesselName}
            </div>
            <div style="margin-top: 5px; padding: 4px 7px; border-radius: 7px; background: ${shipClassInfo.accentColor}22; border: 1px solid ${shipClassInfo.accentColor}66;">
              <div style="font-family: ui-monospace, monospace; font-size: 9.5px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: ${shipClassInfo.accentColor};">
                ⛵ Ship Type: ${shipClassInfo.shipClass}
              </div>
              <div style="font-size: 9.5px; color: rgba(255,248,231,0.88); margin-top: 1px;">
                ${shipClassInfo.rigSummary}
              </div>
            </div>
            <div style="font-size: 11px; font-weight: 600; color: #F4C430; margin-top: 4px;">
              ${vessel.character}
            </div>
            <div style="font-size: 10px; color: rgba(232,223,202,0.82); margin-top: 3px;">
              ${corridor}
            </div>
            <div style="font-size: 10.5px; line-height: 1.4; color: #5CE1E6; margin-top: 5px; padding-top: 5px; border-top: 1px solid rgba(255,255,255,0.1);">
              <strong>Cargo / Mission:</strong> ${vessel.cargoOrRiches}
            </div>
          `;

          const popup = new maplibregl.Popup({
            offset: 14,
            closeButton: true,
            closeOnClick: false,
            maxWidth: '275px',
            className: 'atlas-dark-popup',
          }).setDOMContent(popupEl);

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
            const wasOpen = popup.isOpen();
            beaconsRef.current.forEach((b) => b.popup.remove());
            shipsRef.current.forEach((s) => s.popup.remove());
            const lngLat = marker.getLngLat();
            if (!wasOpen) {
              popup.setLngLat(lngLat).addTo(map);
            }
            // Click-to-fly camera directly toward this moving ship!
            map.flyTo({
              center: [lngLat.lng, lngLat.lat],
              zoom: Math.max(map.getZoom(), 4.8),
              pitch: Math.max(map.getPitch(), 48),
              speed: 0.9,
              curve: 1.3,
              essential: true,
            });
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
            popup,
            coords: densified,
            segLengths,
            totalLength,
            cycleSeconds: isFeatured ? 48 : 66 + (idxSeed % 3) * 8,
            phaseOffset: route.stationaryShowcase ? 0.5 : (0.42 + idxSeed * 0.29) % 1,
            stationary: route.stationaryShowcase,
            squadronMembers,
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
          preparedActive.forEach(({ route, densified }, i) => {
            createVesselMarker(
              route,
              activeEvent,
              densified,
              true,
              activeEvent.yearDisplay,
              i
            );
          });

          backgroundEraRoutes.forEach(
            ({ route, ownerEvent, eventYearDisplay }, i) => {
              const densified = densifyUnwrappedCoords(route.coordinates, 2.2);
              createVesselMarker(
                route,
                ownerEvent,
                densified,
                false,
                `Active Sea Lane (${eventYearDisplay})`,
                i + 3
              );
            }
          );
        }

        // Spawn directional glowing Comet Streak Markers along active routes (zero Worker/WebGL re-uploads!)
        const managedComets: ManagedComet[] = [];
        preparedActive.forEach(({ route, color, densified, segLengths, totalLength }, rIdx) => {
          if (route.stationaryShowcase) return;
          if (totalLength === 0 || densified.length < 2) return;
          const cometsPerRoute = 3;
          for (let c = 0; c < cometsPerRoute; c++) {
            const wrap = document.createElement('div');
            wrap.className = 'pointer-events-none flex h-6 w-6 items-center justify-center';
            const rotator = document.createElement('div');
            rotator.style.cssText = `
              width: 3.5px;
              height: 22px;
              border-radius: 999px;
              background: linear-gradient(to bottom, #FFFFFF 0%, #FFF5CC 32%, ${color} 72%, transparent 100%);
              box-shadow: 0 0 8px ${color};
            `;
            wrap.appendChild(rotator);

            const startPt = sampleVesselPosition(
              densified,
              segLengths,
              totalLength,
              c / cometsPerRoute
            );
            const marker = new maplibregl.Marker({
              element: wrap,
              anchor: 'center',
              opacityWhenCovered: '0',
              subpixelPositioning: true,
            })
              .setLngLat([startPt.lng, startPt.lat])
              .addTo(map);

            managedComets.push({
              marker,
              streakRotator: rotator,
              coords: densified,
              segLengths,
              totalLength,
              speedPerSec: 0.065,
              phaseOffset: (c / cometsPerRoute + rIdx * 0.17) % 1,
            });
          }
        });
        cometsRef.current = managedComets;

        shipsRef.current = managedShips;
        onActiveShipCountChange?.(managedShips.length);

        // Continuous 60fps Fleet & Directional Comet Gradient Streak Loop (pure GPU DOM transforms!)
        const loopStart = performance.now();

        const stepFleetAndPulses = (now: number) => {
          const elapsedSec = (now - loopStart) / 1000;
          const mapBearing = map.getBearing();

          // 1. Advance directional comet streaks along active routes
          for (let i = 0; i < managedComets.length; i++) {
            const cm = managedComets[i];
            const prog = (elapsedSec * cm.speedPerSec + cm.phaseOffset) % 1;
            const pos = sampleVesselPosition(
              cm.coords,
              cm.segLengths,
              cm.totalLength,
              prog
            );
            cm.marker.setLngLat([pos.lng, pos.lat]);
            cm.streakRotator.style.transform = `rotate(${Math.round(
              pos.headingDeg - mapBearing
            )}deg)`;
          }

          // 2. Advance live 3D historical ships, convoys & caravans
          const poses3D: VesselScreenPose[] = [];
          const transformAny = map.transform as unknown as {
            isLocationOccluded?: (ll: maplibregl.LngLat) => boolean;
          };

          for (let i = 0; i < managedShips.length; i++) {
            const s = managedShips[i];
            const prog = s.stationary
              ? s.phaseOffset
              : (elapsedSec / s.cycleSeconds + s.phaseOffset) % 1;
            const pos = sampleVesselPosition(
              s.coords,
              s.segLengths,
              s.totalLength,
              prog
            );
            s.marker.setLngLat([pos.lng, pos.lat]);
            if (s.popup.isOpen()) {
              s.popup.setLngLat([pos.lng, pos.lat]);
            }

            // Compute projected screen pose + horizon occlusion for every 3D ship in this squadron
            for (let m = 0; m < s.squadronMembers.length; m++) {
              const mem = s.squadronMembers[m];
              const mProg = (((prog + mem.trailOffset) % 1) + 1) % 1;
              const mPos =
                mem.trailOffset === 0
                  ? pos
                  : sampleVesselPosition(
                      s.coords,
                      s.segLengths,
                      s.totalLength,
                      mProg
                    );

              const occluded =
                transformAny?.isLocationOccluded?.(
                  new maplibregl.LngLat(mPos.lng, mPos.lat)
                ) ?? false;

              if (occluded) {
                poses3D[mem.vesselIdx] = {
                  x: 0,
                  y: 0,
                  aheadX: 0,
                  aheadY: 0,
                  visible: false,
                };
                continue;
              }

              const stepDelta = 0.008;
              const isNearEnd = mProg >= 1 - stepDelta;
              const refProg = isNearEnd ? mProg - stepDelta : mProg + stepDelta;
              const refPos = sampleVesselPosition(
                s.coords,
                s.segLengths,
                s.totalLength,
                Math.max(0, Math.min(1, refProg))
              );

              const pt = map.project([mPos.lng, mPos.lat]);
              const refPt = map.project([refPos.lng, refPos.lat]);
              const aheadX = isNearEnd ? pt.x + (pt.x - refPt.x) : refPt.x;
              const aheadY = isNearEnd ? pt.y + (pt.y - refPt.y) : refPt.y;

              poses3D[mem.vesselIdx] = {
                x: pt.x,
                y: pt.y,
                aheadX,
                aheadY,
                visible: true,
              };
            }
          }

          if (fleet3DRef.current) {
            fleet3DRef.current.renderFrame(
              poses3D,
              map.getPitch(),
              map.getZoom(),
              elapsedSec
            );
          }

          fleetFrameRef.current = requestAnimationFrame(stepFleetAndPulses);
        };

        fleetFrameRef.current = requestAnimationFrame(stepFleetAndPulses);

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
    ]);

    // 8. Reset selected Hispaniola hotspot when changing chapters or clicking Recenter
    useEffect(() => {
      setSelectedHotspotId(null);
      setSubStageLightboxImg(null);
      if (activeEvent?.id === 'conquest-of-hispaniola-1493') {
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
              center: [activeEvent.camera.lng, activeEvent.camera.lat],
              zoom: activeEvent.camera.zoom,
              pitch: activeEvent.camera.pitch,
              bearing: activeEvent.camera.bearing,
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

        beaconsRef.current.forEach((b) => b.popup.remove());
        shipsRef.current.forEach((s) => s.popup.remove());
        milestonePopupRef.current?.remove();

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

        const w = container.clientWidth;
        const h = container.clientHeight;
        const zoom = map.getZoom();
        const transformAny = map.transform as unknown as {
          isLocationOccluded?: (ll: maplibregl.LngLat) => boolean;
        };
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
            transformAny?.isLocationOccluded?.(
              new maplibregl.LngLat(spec.lng, spec.lat)
            ) ?? false;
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
        const showHisp = isHispaniolaChapter && showHispaniolaInfographic;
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
            transformAny?.isLocationOccluded?.(
              new maplibregl.LngLat(hs.lng, hs.lat)
            ) ?? false;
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
        // Far fade-in (zoom 2.6 -> 4.2), Near clip-out (zoom 10.2 -> 12.6)
        const farFade = smoothstep(2.6, 4.2, zoom);
        const nearFade = 1 - smoothstep(10.2, 12.6, zoom);
        const zoomOpacity = farFade * nearFade;
        // Smooth growth as you zoom closer (0.62 at zoom 3.5 -> 1.48 at zoom 10.5 -> 1.72 while clipping out)
        const zoomScale =
          0.62 +
          clamp01((zoom - 3.5) / 7.0) * 0.86 +
          smoothstep(10.2, 12.6, zoom) * 0.24;

        for (const pin of activeGeoPhotoPins) {
          const el = geoPhotoPinRefs.current[pin.id];
          if (!el) continue;
          if (zoomOpacity <= 0.02) {
            el.style.display = 'none';
            continue;
          }
          const occluded =
            transformAny?.isLocationOccluded?.(
              new maplibregl.LngLat(pin.lng, pin.lat)
            ) ?? false;
          const pt = map.project([pin.lng, pin.lat]);
          if (
            occluded ||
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
          const finalScale = Math.max(
            0.52,
            Math.min(1.85, zoomScale * pitchDepthBoost)
          );

          el.style.display = 'flex';
          el.style.opacity = zoomOpacity.toFixed(3);
          el.style.pointerEvents = zoomOpacity < 0.15 ? 'none' : 'auto';
          el.style.zIndex = String(Math.round(pt.y));
          el.style.transformOrigin = 'bottom center';
          el.style.transform = `translate3d(${Math.round(
            pt.x
          )}px, ${Math.round(pt.y)}px, 0) translate(-50%, -100%) scale(${finalScale.toFixed(
            3
          )}) perspective(480px) rotateX(${pitchTilt.toFixed(1)}deg)`;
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

        const wikiVis = hasEntered ? 'visible' : 'none';
        const curYr = selectedYear ?? activeEvent?.year ?? 1492;
        const nearSpan =
          curYr < -10000 ? 30000 : curYr < -500 ? 600 : curYr < 1450 ? 200 : 6;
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
      selectedYear,
      hasEntered,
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
      beaconsRef.current.forEach((b) => b.popup.remove());
      shipsRef.current.forEach((s) => s.popup.remove());
      milestonePopupRef.current?.remove();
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
      map.flyTo({
        center: [activeEvent.camera.lng, activeEvent.camera.lat],
        zoom: activeEvent.camera.zoom,
        pitch: activeEvent.camera.pitch,
        bearing: activeEvent.camera.bearing,
        speed: 0.85,
        curve: 1.35,
        essential: true,
      });
    };

    return (
      <div className="relative h-screen w-screen overflow-hidden bg-[#070D19]">
        <div ref={containerRef} className="h-full w-full" />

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
                ref={(el) => {
                  geoPhotoPinRefs.current[pin.id] = el;
                }}
                onClick={() => {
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
                className="group pointer-events-auto absolute top-0 left-0 flex cursor-pointer flex-col items-center focus:outline-none"
              >
                <div
                  className="w-[104px] overflow-hidden rounded-xl border-2 bg-[#070D19]/95 shadow-[0_14px_30px_rgba(0,0,0,0.8)] transition duration-200 group-hover:scale-125 group-hover:z-50"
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
                  className="h-5 w-[2px]"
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
              className={`pointer-events-auto fixed top-3.5 z-20 hidden cursor-pointer items-center gap-2 rounded-xl border border-[#F4C430]/55 bg-[#070D19]/92 px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F4C430] shadow-2xl backdrop-blur-xl transition hover:scale-105 hover:bg-[#F4C430]/20 lg:flex ${
                isDrawerCollapsed ? 'left-1/2 -translate-x-1/2' : 'left-[466px]'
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
        {hasEntered && activeEvent?.id === 'caravel-and-sails-1400' && (
          <CaravelSailsGuide isDrawerCollapsed={isDrawerCollapsed} />
        )}

        {/* =====================================================================
            CAMPAIGN SUB-TIMELINE STAGE STORY & ARCHIVAL IMAGERY CARD (CORTÉS / PIZARRO)
            ===================================================================== */}
        {hasEntered && activeSubTimeline && activeSubStage && (
          <div
            data-draggable-panel
            className="pointer-events-auto fixed top-[142px] right-4 z-30 max-h-[335px] w-[338px] overflow-y-auto rounded-2xl border bg-[#080E1A]/95 p-3.5 text-left shadow-2xl backdrop-blur-xl"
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
                    <div className="absolute inset-x-0 bottom-0 z-[2] bg-gradient-to-t from-black/92 via-black/55 to-transparent px-1.5 py-1">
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
              className={`pointer-events-auto fixed top-3.5 z-20 hidden rounded-2xl border border-white/15 bg-[#070D19]/90 px-4 py-2.5 shadow-2xl backdrop-blur-xl lg:block ${
                hispBannerDrag.isDragging ? 'transition-none' : 'transition-all'
              } ${
                isDrawerCollapsed
                  ? 'left-1/2 w-[660px] -translate-x-1/2'
                  : 'left-[466px] right-[290px] max-w-[650px]'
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
                        className={`pointer-events-auto absolute top-0 left-0 w-[186px] cursor-pointer rounded-xl border bg-[#070D19]/92 px-2.5 py-1.5 text-left backdrop-blur-md transition-transform hover:scale-105 focus:outline-none ${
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
                className="pointer-events-auto fixed top-[142px] right-4 z-30 w-[320px] rounded-2xl border bg-[#080E1A]/95 p-3.5 text-left shadow-2xl backdrop-blur-xl"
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
        {hoveredRoute && (
          <div
            className="pointer-events-none fixed z-50 max-w-xs rounded-xl border border-white/20 bg-[#080E1A]/95 px-3.5 py-2.5 text-left shadow-2xl backdrop-blur-xl"
            style={{
              left: Math.min(hoveredRoute.x + 16, window.innerWidth - 315),
              top: Math.min(
                Math.max(16, hoveredRoute.y - 36),
                window.innerHeight - 315
              ),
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
                  ⛵ Ship Type: {hoveredRoute.shipClass}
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
              <span className="text-white/55">Vessel:</span>{' '}
              {hoveredRoute.vesselName}
            </p>
            <p className="mt-0.5 text-[10px] leading-snug text-[#5CE1E6]">
              <span className="text-white/55">Cargo:</span> {hoveredRoute.cargo}
            </p>
            <p className="mt-1.5 border-t border-white/10 pt-1 text-[9px] font-medium uppercase tracking-wider text-white/55">
              Click line to fly camera to route ⌖
            </p>
          </div>
        )}
      </div>
    );
  }
);

AtlasGlobe.displayName = 'AtlasGlobe';
