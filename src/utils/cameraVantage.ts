import type { HistoricalEvent, RouteLine } from '../data/timelineData';
import { MAX_YEAR, MIN_YEAR, yearToNorm } from './timelineScale';

/** How high the camera sits above a chapter. `closeup` is the framing written in the data. */
export type VantagePreset = 'orbital' | 'regional' | 'closeup';

export interface RawCamera {
  lng: number;
  lat: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

export interface LngLatPoint {
  lng: number;
  lat: number;
}

/** A resolved view. Pass it to MapLibre through `toCameraOptions`. */
export interface VantageCamera {
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  /** Where the focal point sits on screen, in pixels from the middle */
  offset: [number, number];
}

/** Chapters framed wider than this show a whole route or ocean, not one landmark. */
const LANDMARK_MIN_ZOOM = 4;

/**
 * Limits on the size of the globe, given as the zoom that draws it at the equator. The widest
 * view fits the planet on screen. The closest orbital view keeps the curved horizon in frame,
 * below the top bar.
 */
const WIDEST_SIZE = { desktop: 1.65, mobile: 1.45 };
const CLOSEST_ORBITAL_SIZE = { desktop: 3.1, mobile: 2.3 };

/**
 * Year glides never go closer than this. Without it, stepping past a chapter that zooms in on
 * one building would dive to the ground and climb back out on the next press.
 */
const closestGlideSize = (preset: VantagePreset, isMobile: boolean) =>
  preset === 'orbital'
    ? CLOSEST_ORBITAL_SIZE[isMobile ? 'mobile' : 'desktop']
    : preset === 'regional'
    ? 5.6
    : 6.6;

/** Steepest automatic tilt per preset, for moves that have no chapter camera of their own */
export const VANTAGE_TILT: Record<VantagePreset, number> = {
  orbital: 22,
  regional: 34,
  closeup: 50,
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

function smoothstep(from: number, to: number, value: number): number {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
}

const wrapLng = (lng: number) => ((((lng + 180) % 360) + 360) % 360) - 180;

/**
 * Zoom levels a latitude adds to the size of the globe. MapLibre draws the planet
 * 1 / cos(latitude) times larger at the same zoom, so altitude is compared without this.
 */
const latitudeZoom = (lat: number) => -Math.log2(Math.cos(toRad(clamp(lat, -80, 80))));

/**
 * Converts a view to `easeTo` or `flyTo` options. The offset becomes padding, which moves the
 * whole globe on screen. MapLibre's own `offset` only turns the globe under a fixed middle, and
 * it lands off target when the tilt changes during the move.
 */
export function toCameraOptions({ offset: [x, y], ...view }: VantageCamera) {
  return {
    ...view,
    padding: {
      left: Math.max(0, 2 * x),
      right: Math.max(0, -2 * x),
      top: Math.max(0, 2 * y),
      bottom: Math.max(0, -2 * y),
    },
  };
}

/** Turns a chapter's own camera into the view for the selected altitude. */
export function resolveVantageCamera(
  rawCamera: RawCamera,
  preset: VantagePreset,
  isMobile: boolean,
  beaconCoord?: LngLatPoint,
  isDrawerCollapsed = false
): VantageCamera {
  // Close-up cameras are offset to clear the desktop story panel, so only phones re-aim them.
  // The higher presets clear the panel with a pixel offset and always aim at the landmark.
  const aimAtLandmark =
    beaconCoord &&
    rawCamera.zoom >= LANDMARK_MIN_ZOOM &&
    (isMobile || preset !== 'closeup');
  const focus = aimAtLandmark ? beaconCoord : rawCamera;
  const center: [number, number] = [focus.lng, focus.lat];

  if (preset === 'closeup') {
    return {
      center,
      zoom: rawCamera.zoom,
      pitch: rawCamera.pitch,
      bearing: rawCamera.bearing,
      offset: [0, isMobile ? -window.innerHeight * 0.1 : 0],
    };
  }

  // Phones have a sheet below the globe. Other screens have the drawer on its left, which
  // covers the middle of a tablet held upright.
  const isBesideDrawer = !isDrawerCollapsed && window.innerWidth >= 768;
  const offset: [number, number] = [
    isBesideDrawer ? (window.innerWidth < 1024 ? 215 : 70) : 0,
    -window.innerHeight * (isMobile ? 0.13 : 0.04),
  ];

  const device = isMobile ? 'mobile' : 'desktop';
  const floor = WIDEST_SIZE[device] - latitudeZoom(focus.lat);

  if (preset === 'regional') {
    return {
      center,
      zoom: Math.max(floor, rawCamera.zoom - 0.35),
      pitch: Math.min(VANTAGE_TILT.regional, Math.round(rawCamera.pitch * 0.68)),
      bearing: rawCamera.bearing,
      offset,
    };
  }

  return {
    center,
    zoom:
      rawCamera.zoom >= 8
        ? rawCamera.zoom - 1.1
        : clamp(
            rawCamera.zoom - (isMobile ? 1.05 : 0.85),
            floor,
            CLOSEST_ORBITAL_SIZE[device] - latitudeZoom(focus.lat)
          ),
    pitch: isMobile
      ? clamp(Math.round(rawCamera.pitch * 0.36), 12, 18)
      : clamp(Math.round(rawCamera.pitch * 0.42), 14, VANTAGE_TILT.orbital),
    bearing: rawCamera.bearing * 0.5,
    offset,
  };
}

type Vec3 = [number, number, number];

function toVector({ lng, lat }: LngLatPoint): Vec3 {
  const cosLat = Math.cos(toRad(lat));
  return [
    cosLat * Math.cos(toRad(lng)),
    cosLat * Math.sin(toRad(lng)),
    Math.sin(toRad(lat)),
  ];
}

function arcDegrees(a: LngLatPoint, b: LngLatPoint): number {
  const [u, v] = [toVector(a), toVector(b)];
  return toDeg(Math.acos(clamp(u[0] * v[0] + u[1] * v[1] + u[2] * v[2], -1, 1)));
}

/** Point at `t` along the great circle from `a` to `b` */
function slerp(a: LngLatPoint, b: LngLatPoint, t: number): LngLatPoint {
  const arc = toRad(arcDegrees(a, b));
  const sinArc = Math.sin(arc);
  // The same place, or exact opposites that have no single great circle between them
  if (sinArc < 1e-5) return t < 0.5 ? a : b;
  const [u, v] = [toVector(a), toVector(b)];
  const wa = Math.sin((1 - t) * arc) / sinArc;
  const wb = Math.sin(t * arc) / sinArc;
  const [x, y, z] = [0, 1, 2].map((i) => u[i] * wa + v[i] * wb);
  return { lng: toDeg(Math.atan2(y, x)), lat: toDeg(Math.asin(clamp(z, -1, 1))) };
}

/**
 * Great-circle path that bends away from the poles. The direct line from China to California
 * crosses the Arctic, where the globe would spin through empty ice.
 */
function glideBetween(a: LngLatPoint, b: LngLatPoint, t: number): LngLatPoint {
  const direct = slerp(a, b, t);
  const polar = smoothstep(50, 68, Math.abs(slerp(a, b, 0.5).lat));
  if (polar === 0) return direct;
  const directLng = wrapLng(direct.lng - a.lng);
  const parallelLng = wrapLng(b.lng - a.lng) * t;
  return {
    lng: wrapLng(a.lng + mix(directLng, parallelLng, polar)),
    lat: mix(direct.lat, mix(a.lat, b.lat, t), polar),
  };
}

/** Point at `t` along a route. Route longitudes can run past ±180, so segments stay continuous. */
function pointOnRoute({ coordinates }: RouteLine, t: number): LngLatPoint {
  const lengths = coordinates
    .slice(1)
    .map(([lng, lat], i) => Math.hypot(lng - coordinates[i][0], lat - coordinates[i][1]));
  let remaining = lengths.reduce((sum, length) => sum + length, 0) * t;
  let i = 0;
  while (i < lengths.length - 1 && remaining > lengths[i]) remaining -= lengths[i++];
  const [startLng, startLat] = coordinates[i];
  const [endLng, endLat] = coordinates[i + 1];
  const along = lengths[i] > 0 ? clamp(remaining / lengths[i], 0, 1) : 0;
  return {
    lng: wrapLng(mix(startLng, endLng, along)),
    lat: mix(startLat, endLat, along),
  };
}

/** Strongest pull toward the earlier chapter's route, as a share of the way and in degrees */
const ROUTE_PULL = 0.2;
const ROUTE_PULL_MAX_DEG = 14;
const ROUTE_PULL_FADE_ARC_DEG = 70;
/** Loop flown between two chapters that share a place, in pixels, and where it fades out */
const LOOP_RADIUS_PX = 110;
const LOOP_FADE_ARC_DEG = 14;

/**
 * View at progress `t` (0 to 1) between two chapters. At 0 and 1 it matches the chapter's own
 * framing, so a glide onto a chapter's year lands where chapter navigation does.
 */
export function interpolateYearCamera(
  prevEvent: HistoricalEvent,
  nextEvent: HistoricalEvent,
  t: number,
  vantagePreset: VantagePreset,
  isMobile: boolean,
  isDrawerCollapsed = false
): VantageCamera {
  const [from, to] = [prevEvent, nextEvent].map((event) =>
    resolveVantageCamera(
      event.camera,
      vantagePreset,
      isMobile,
      event.beaconCoord,
      isDrawerCollapsed
    )
  );
  const a = { lng: from.center[0], lat: from.center[1] };
  const b = { lng: to.center[0], lat: to.center[1] };
  const arc = arcDegrees(a, b);
  const midway = Math.sin(Math.PI * t);
  let focus = glideBetween(a, b, t);

  // Lean toward the voyage under way, less so when the path itself already covers ground
  const route = prevEvent.routes[0];
  if (route && !route.stationaryShowcase && route.coordinates.length > 1) {
    const lead = pointOnRoute(route, t);
    const leadArc = arcDegrees(focus, lead);
    const pull =
      Math.min(ROUTE_PULL, ROUTE_PULL_MAX_DEG / Math.max(leadArc, 1)) *
      Math.max(0, 1 - arc / ROUTE_PULL_FADE_ARC_DEG) *
      midway;
    focus = glideBetween(focus, lead, pull);
  }

  // Interpolate the size of the globe, not the zoom, and rise a little on long crossings
  const closest = closestGlideSize(vantagePreset, isMobile);
  const size = Math.max(
    WIDEST_SIZE[isMobile ? 'mobile' : 'desktop'],
    mix(
      Math.min(from.zoom + latitudeZoom(a.lat), closest),
      Math.min(to.zoom + latitudeZoom(b.lat), closest),
      t
    ) -
      Math.min(0.8, arc / 110) * midway
  );

  // Two chapters in the same place have no path between them, so circle it instead
  const pixelsPerDegree = (512 * 2 ** size) / 360;
  const loop =
    (LOOP_RADIUS_PX / pixelsPerDegree) * Math.max(0, 1 - arc / LOOP_FADE_ARC_DEG);
  const angle = 2 * Math.PI * t;
  focus = {
    lng: wrapLng(
      focus.lng + (loop * Math.sin(angle)) / Math.max(0.3, Math.cos(toRad(focus.lat)))
    ),
    lat: clamp(focus.lat + loop * (1 - Math.cos(angle)), -75, 75),
  };

  return {
    center: [focus.lng, focus.lat],
    zoom: size - latitudeZoom(focus.lat),
    pitch: mix(from.pitch, to.pitch, t),
    bearing: mix(from.bearing, to.bearing, t),
    offset: from.offset,
  };
}

/** How far the globe turns between the first or last chapter and that end of the timeline */
const EDGE_DRIFT_DEG = 14;

/**
 * View for a year on the timeline, between the chapters on either side of it. `events` must
 * be in chronological order.
 */
export function computeYearDrivenTarget(
  events: HistoricalEvent[],
  activeIndex: number,
  selectedYear: number,
  vantagePreset: VantagePreset,
  isMobile: boolean,
  isDrawerCollapsed = false
): VantageCamera {
  const nextIndex = events.findIndex((event) => event.year > selectedYear);
  const nextEvent = nextIndex === -1 ? undefined : events[nextIndex];
  let prevEvent = nextIndex === -1 ? events[events.length - 1] : events[nextIndex - 1];
  // Several chapters can share a year. Start from the one the reader has open.
  const activeEvent = events[activeIndex];
  if (prevEvent && activeEvent?.year === prevEvent.year) prevEvent = activeEvent;

  const position = yearToNorm(selectedYear);
  const progressBetween = (startYear: number, endYear: number) => {
    const start = yearToNorm(startYear);
    const span = yearToNorm(endYear) - start;
    return span > 0 ? clamp((position - start) / span, 0, 1) : 0;
  };

  if (prevEvent && nextEvent) {
    return interpolateYearCamera(
      prevEvent,
      nextEvent,
      progressBetween(prevEvent.year, nextEvent.year),
      vantagePreset,
      isMobile,
      isDrawerCollapsed
    );
  }

  // Before the first chapter or after the last one, keep turning with the years
  const edgeEvent = prevEvent ?? nextEvent!;
  const edge = interpolateYearCamera(
    edgeEvent,
    edgeEvent,
    0,
    vantagePreset,
    isMobile,
    isDrawerCollapsed
  );
  const drift = prevEvent
    ? progressBetween(prevEvent.year, MAX_YEAR)
    : progressBetween(MIN_YEAR, edgeEvent.year) - 1;
  edge.center = [wrapLng(edge.center[0] + drift * EDGE_DRIFT_DEG), edge.center[1]];
  return edge;
}
