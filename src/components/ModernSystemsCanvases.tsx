/**
 * Simulation engines and 60 fps canvases for the Science Labs modal.
 *
 * - Space: numerical flight paths under Earth and Moon gravity (kilometres, seconds).
 * - Internet: hop-by-hop packet routing over links that can be cut and repaired.
 * - AI: scaled dot-product attention over a small set of hand-set teaching vectors.
 *
 * Every canvas runs on `useCanvasLoop`, which stops requesting frames while the lab is
 * closed, the browser tab is hidden, or the canvas is scrolled out of view.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';

/* ==========================================================================
 * SHARED CANVAS TOOLS
 * ======================================================================== */

const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
const SANS = 'Inter, system-ui, sans-serif';
const INK = '#E8DFCA';
const GOLD = '#F4C430';
const CYAN = '#5CE1E6';
const GREEN = '#34D399';
const CORAL = '#FF6B6B';
const ORANGE = '#FF8A4C';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type FrameRenderer = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  dt: number,
  elapsed: number
) => void;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Runs `render` once per frame, in CSS pixels, only while the canvas can be seen. */
function useCanvasLoop(
  canvasRef: React.RefObject<HTMLCanvasElement>,
  render: FrameRenderer,
  active: boolean
) {
  const renderRef = useRef(render);
  renderRef.current = render;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !active) return;

    let rafId = 0;
    let lastNow = 0;
    let elapsed = 0;
    let onScreen = true;

    const paint = (dt: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderRef.current(ctx, canvas.width / dpr, canvas.height / dpr, dt, elapsed);
    };
    const tick = (now: number) => {
      const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 0;
      lastNow = now;
      elapsed += dt;
      paint(dt);
      rafId = requestAnimationFrame(tick);
    };
    const sync = () => {
      const shouldRun = onScreen && !document.hidden;
      if (shouldRun && !rafId) {
        lastNow = 0;
        rafId = requestAnimationFrame(tick);
      } else if (!shouldRun && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      paint(0);
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const viewObserver = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      sync();
    });
    viewObserver.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    sync();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [active, canvasRef]);
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  align: 'left' | 'center' | 'right' = 'left',
  size = 11
) {
  ctx.save();
  ctx.font = `600 ${size}px ${SANS}`;
  const boxW = ctx.measureText(text).width + 12;
  const boxH = size + 8;
  const left = align === 'center' ? x - boxW / 2 : align === 'right' ? x - boxW : x;
  ctx.fillStyle = 'rgba(5, 10, 20, 0.86)';
  ctx.strokeStyle = `${color}66`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(left, y - boxH / 2, boxW, boxH, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, left + 6, y + 0.5);
  ctx.restore();
}

const formatKm = (km: number) =>
  Math.abs(km) >= 1e6
    ? `${(km / 1e6).toFixed(2)} million km`
    : `${Math.round(km).toLocaleString('en-US')} km`;

const formatMinutes = (minutes: number) =>
  minutes < 200
    ? `${minutes.toFixed(1)} min`
    : minutes < 2880
      ? `${(minutes / 60).toFixed(1)} h`
      : `${(minutes / 1440).toFixed(1)} days`;

/** Coarse [longitude, latitude] coastlines, shared by the globe and the cable map. */
const COASTLINES: [number, number][][] = [
  // North and Central America
  [[-168, 66], [-156, 71], [-128, 70], [-110, 68], [-95, 69], [-82, 68], [-94, 60], [-92, 57], [-82, 55], [-79, 52], [-78, 59], [-72, 62], [-64, 59], [-56, 52], [-65, 48], [-61, 46], [-70, 43], [-74, 40], [-76, 35], [-81, 31], [-80, 25], [-83, 30], [-90, 29.5], [-97, 27], [-97, 21], [-94, 18], [-91, 19], [-87, 21], [-88, 16], [-83, 14], [-83, 10], [-78, 8], [-82, 8], [-88, 13], [-95, 16], [-105, 20], [-109, 25], [-113, 31], [-110, 23.5], [-115, 29], [-118, 34], [-124, 40], [-124, 48], [-132, 55], [-145, 60], [-153, 58], [-162, 55], [-158, 59], [-165, 62]],
  // South America
  [[-78, 8], [-72, 12], [-62, 10.5], [-52, 5], [-50, 0], [-44, -2.5], [-35, -6], [-39, -14], [-41, -22], [-48, -26], [-53, -34], [-58, -35], [-62, -39], [-65, -43], [-68, -50], [-69, -55], [-74, -52], [-74, -42], [-71, -30], [-70, -18], [-76, -14], [-81, -5], [-80, 1]],
  // Africa
  [[-17, 15], [-16, 22], [-10, 30], [-6, 35.5], [10, 37], [11, 33.5], [20, 31], [32, 31], [35, 25], [37, 20], [43, 12], [51, 12], [47, 4], [40, -4], [40, -15], [35, -22], [32, -29], [26, -34], [18.5, -34], [15, -26], [12, -17], [13, -8], [9, 0], [9, 4.5], [4, 6.3], [-8, 4.5], [-13, 9]],
  // Eurasia
  [[-9, 37], [-9, 43], [-2, 43.5], [-1, 46], [-5, 48.5], [2, 51], [8, 54], [8, 57], [11, 56], [12, 54], [20, 55], [23, 59], [30, 60], [21, 61], [25, 65.5], [21, 65], [17, 61], [18, 59], [13, 55.5], [10.5, 59], [5.5, 59], [5, 62], [14, 68], [25, 71], [41, 67.5], [44, 66.5], [55, 68.5], [68, 68.5], [73, 72], [80, 73], [104, 77.5], [113, 74], [130, 71], [140, 73], [160, 70], [180, 69], [178, 63], [163, 60], [162, 57], [157, 51], [156, 58], [143, 59], [135, 54.5], [141, 52], [140, 48], [132, 43], [128, 40], [129.5, 36], [126.5, 34.5], [126, 38], [121, 39], [118, 39], [122, 37], [119, 35], [122, 31], [120, 26], [114, 22.5], [108, 21.5], [109, 13], [105, 9], [101, 13], [103, 3], [101, 3], [98, 9], [97, 16.5], [91, 22.5], [87, 21], [80, 15], [80, 11], [77.5, 8], [73, 17], [72.5, 21], [67, 25], [57, 26], [50, 30], [48, 30], [51, 25], [56, 26], [60, 22.5], [52, 16], [44, 12.7], [39, 21], [35, 28], [34, 31], [36, 36], [30, 36.5], [27, 38], [29, 41], [41, 41.5], [37, 45], [33, 46], [29, 45], [28, 42], [23, 40.5], [23, 37], [20, 40], [14, 45], [13, 44], [18, 40], [16, 38], [12, 42], [9, 44], [3, 43], [0, 39.5], [-2, 37]],
  // Australia, Greenland, Great Britain, Ireland, Iceland, Japan, Madagascar
  [[114, -22], [114, -34], [118, -35], [124, -33], [131, -31.5], [138, -35], [141, -38.5], [147, -39], [150, -37], [153.5, -28], [146, -19], [142, -11], [140, -17], [136, -12], [130, -12], [122, -18]],
  [[-45, 60], [-53, 66], [-55, 70], [-68, 76], [-60, 82], [-32, 83.5], [-20, 80], [-20, 73], [-24, 69], [-40, 65]],
  [[-5, 50], [1.5, 51.3], [0, 53.5], [-2, 57.5], [-5, 58.6], [-6, 56], [-3, 54], [-5, 52]],
  [[-10, 52], [-6, 52.3], [-6, 55], [-8.5, 55], [-10, 54]],
  [[-24, 65.5], [-18, 66.3], [-14, 65], [-19, 63.4]],
  [[130, 31.5], [131, 34], [136, 35.7], [140, 40], [141, 45], [145, 43.5], [141.5, 41], [141, 36], [136, 33.6]],
  [[44, -25], [44, -17], [49, -12], [50, -16], [47, -25]],
  // Sumatra, Java, Borneo, New Guinea, Philippines, New Zealand, Sri Lanka
  [[95, 5.5], [104, -2], [106, -6], [102, -4]],
  [[105, -6.3], [114, -7.6], [114, -8.6], [106, -7.5]],
  [[109, 1], [115, 5], [119, 5], [118, 1], [116, -4], [110, -3]],
  [[131, -1], [141, -2.6], [151, -10], [143, -9], [138, -8]],
  [[120, 18], [122, 18], [126, 8], [122, 7]],
  [[173, -35], [178, -38], [174, -42], [167, -47], [172, -41]],
  [[80, 9.5], [81.8, 7], [80.3, 6]],
];

/* ==========================================================================
 * LAB 1: SPACE FLIGHT PHYSICS
 * ======================================================================== */

const MU_EARTH = 398600.44; // km³/s²
const MU_MOON = 4902.8;
export const EARTH_RADIUS_KM = 6378.1;
const MOON_RADIUS_KM = 1737.4;
/** Distance that makes the free return below close: 394,092 km, inside the Moon's real range. */
const MOON_DISTANCE_KM = 394092;
const MOON_RATE = Math.sqrt((MU_EARTH + MU_MOON) / MOON_DISTANCE_KM ** 3); // rad/s
const EARTH_SPIN = TAU / 86164.1; // rad/s
const AU_KM = 149597870.7;
const MU_SUN = 1.32712e11;

export type SpaceMissionId = 'sputnik' | 'vostok' | 'apollo' | 'voyager';
type FlightPhase = 'ascent' | 'coast' | 'burn' | 'reentry' | 'lunar' | 'descent';

/** One point on a flight path: inertial, Earth-centred, in the plane of the orbit. */
export interface FlightSample {
  /** Seconds since liftoff, used for the motion of Earth and the Moon. */
  t: number;
  /** Seconds shown on the mission clock. It differs from `t` only for Apollo's landing. */
  clock: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: FlightPhase;
  /** Deceleration in g during reentry. */
  g?: number;
}

export interface FlightEvent {
  index: number;
  label: string;
  color: string;
}

export interface Flight {
  mission: SpaceMissionId;
  samples: FlightSample[];
  /** First sample of the burn that the slider controls. */
  burnIndex: number;
  /** Set when the path is a closed orbit that playback repeats from this sample. */
  loopFrom: number | null;
  events: FlightEvent[];
  outcome: { tone: 'good' | 'warn' | 'bad'; title: string; detail: string };
  /** The unpowered path that Apollo follows if the crew skips the lunar orbit burn. */
  freeReturn: FlightSample[] | null;
  /** Speed at the end of the burn, in km/s. */
  burnoutSpeed: number;
}

interface LaunchSite {
  name: string;
  lat: number;
  lon: number;
  /** Compass heading of the orbit over the site, in degrees. */
  azimuth: number;
}

const headingFor = (inclination: number, lat: number) =>
  Math.asin(clamp(Math.cos(inclination * DEG) / Math.cos(lat * DEG), -1, 1)) / DEG;

export const LAUNCH_SITES: Record<SpaceMissionId, LaunchSite> = {
  sputnik: { name: 'Baikonur', lat: 45.92, lon: 63.34, azimuth: headingFor(65.1, 45.92) },
  vostok: { name: 'Baikonur', lat: 45.92, lon: 63.34, azimuth: headingFor(64.95, 45.92) },
  apollo: { name: 'Cape Canaveral', lat: 28.61, lon: -80.6, azimuth: 72.06 },
  voyager: { name: 'Cape Canaveral', lat: 28.58, lon: -80.58, azimuth: 90 },
};

export interface SpaceMissionSpec {
  id: SpaceMissionId;
  /** Slider limits, step, and the historical setting, in m/s. */
  burn: { min: number; max: number; step: number; preset: number };
}

export const SPACE_MISSIONS: Record<SpaceMissionId, SpaceMissionSpec> = {
  sputnik: { id: 'sputnik', burn: { min: -120, max: 3400, step: 10, preset: 200 } },
  vostok: { id: 'vostok', burn: { min: 0, max: 260, step: 1, preset: 140 } },
  apollo: { id: 'apollo', burn: { min: 2900, max: 3160, step: 1, preset: 3040 } },
  voyager: { id: 'voyager', burn: { min: 2800, max: 8800, step: 10, preset: 6310 } },
};

/** In-plane angle of the launch pad for each mission, chosen for a readable picture. */
const LAUNCH_ANGLE: Record<SpaceMissionId, number> = {
  sputnik: 150 * DEG,
  vostok: 150 * DEG,
  apollo: 0, // Set from the translunar injection point below.
  voyager: 170 * DEG,
};

const circularSpeed = (altitudeKm: number) =>
  Math.sqrt(MU_EARTH / (EARTH_RADIUS_KM + altitudeKm));

const SPUTNIK_PERIGEE = 215;
/**
 * Retrofire comes about 2.5 minutes later than in the real flight, so that the 140 m/s
 * preset lands at Engels in this flat, single-plane model.
 */
const VOSTOK = { perigee: 181, apogee: 327, insertion: 676, retrofire: 4835 };
const VOYAGER_PARKING = 185;

/**
 * NASA SP-4029 flight data for Apollo 11. The S-IVB burned from 002:44:16 to 002:50:03 and
 * added 3,041 m/s. The altitude and flight path angle are the values at injection.
 */
const APOLLO = {
  insertion: 709,
  insertionAngle: 24.3 * DEG,
  parkingAltitude: 184.6,
  parkingSpeed: 7.793,
  ignition: 9856,
  cutoff: 10203,
  cutoffAltitude: 334.4,
  cutoffPathAngle: 7.367 * DEG,
  /** Moon's lead angle at cutoff, solved so that +3,040 m/s passes 111 km above the Moon. */
  moonLead: 2.0571421904701968,
  /** 2,917.5 ft/s */
  lunarOrbitBurn: 0.8893,
};

/** Position angle of the Moon, measured from the translunar injection point. */
const moonAngleAt = (t: number) => APOLLO.moonLead + MOON_RATE * (t - APOLLO.cutoff);

interface ForceModel {
  moon: boolean;
  /** Ballistic coefficient in kg/m² for a capsule that meets the atmosphere. */
  ballistic?: number;
}

/** Vostok's descent sphere: 2,460 kg, 2.3 m across, drag coefficient about 0.92. */
const VOSTOK_BALLISTIC = 2460 / (0.92 * Math.PI * 1.15 ** 2);

function dragDeceleration(altitudeKm: number, speed: number, ballistic: number) {
  if (altitudeKm > 160) return 0;
  const density = 1.225 * Math.exp(-Math.max(0, altitudeKm) / 7.2);
  return (density * (speed * 1000) ** 2) / (2 * ballistic) / 1000; // km/s²
}

function acceleration(
  t: number,
  x: number,
  y: number,
  vx: number,
  vy: number,
  model: ForceModel
): [number, number] {
  const r3 = (x * x + y * y) ** 1.5;
  let ax = (-MU_EARTH * x) / r3;
  let ay = (-MU_EARTH * y) / r3;
  if (model.moon) {
    const angle = moonAngleAt(t);
    const mx = Math.cos(angle) * MOON_DISTANCE_KM;
    const my = Math.sin(angle) * MOON_DISTANCE_KM;
    const dx = mx - x;
    const dy = my - y;
    const d3 = (dx * dx + dy * dy) ** 1.5;
    // The second term accounts for the Moon pulling on Earth, the origin of the frame.
    ax += MU_MOON * (dx / d3 - mx / MOON_DISTANCE_KM ** 3);
    ay += MU_MOON * (dy / d3 - my / MOON_DISTANCE_KM ** 3);
  }
  if (model.ballistic) {
    const speed = Math.hypot(vx, vy);
    const drag = dragDeceleration(
      Math.hypot(x, y) - EARTH_RADIUS_KM,
      speed,
      model.ballistic
    );
    ax -= (drag * vx) / speed;
    ay -= (drag * vy) / speed;
  }
  return [ax, ay];
}

const moonDistanceAt = (t: number, x: number, y: number) => {
  const angle = moonAngleAt(t);
  return Math.hypot(
    x - Math.cos(angle) * MOON_DISTANCE_KM,
    y - Math.sin(angle) * MOON_DISTANCE_KM
  );
};

/** Local free-fall time. Integration steps and playback speed both scale with it. */
function dynamicalTime(t: number, x: number, y: number, moon: boolean) {
  const earth = Math.sqrt(Math.hypot(x, y) ** 3 / MU_EARTH);
  if (!moon) return earth;
  return Math.min(earth, Math.sqrt(moonDistanceAt(t, x, y) ** 3 / MU_MOON));
}

type PathState = { t: number; x: number; y: number; vx: number; vy: number };

/** Fourth-order Runge–Kutta integration until `stop` returns true. */
function integrate(
  start: PathState,
  model: ForceModel,
  phaseOf: (s: PathState) => FlightPhase,
  stop: (s: PathState, previous: PathState) => boolean,
  maxSteps = 6000
): FlightSample[] {
  const out: FlightSample[] = [];
  let s = start;
  const push = () => {
    const speed = Math.hypot(s.vx, s.vy);
    const g = model.ballistic
      ? dragDeceleration(Math.hypot(s.x, s.y) - EARTH_RADIUS_KM, speed, model.ballistic) /
        0.00980665
      : undefined;
    out.push({ ...s, clock: s.t, phase: phaseOf(s), g });
  };
  push();
  for (let i = 0; i < maxSteps; i++) {
    let h = 0.022 * dynamicalTime(s.t, s.x, s.y, model.moon);
    if (model.ballistic && Math.hypot(s.x, s.y) - EARTH_RADIUS_KM < 130) h = Math.min(h, 3);
    const { t, x, y, vx, vy } = s;
    const [a1x, a1y] = acceleration(t, x, y, vx, vy, model);
    const v2x = vx + (a1x * h) / 2;
    const v2y = vy + (a1y * h) / 2;
    const [a2x, a2y] = acceleration(t + h / 2, x + (vx * h) / 2, y + (vy * h) / 2, v2x, v2y, model);
    const v3x = vx + (a2x * h) / 2;
    const v3y = vy + (a2y * h) / 2;
    const [a3x, a3y] = acceleration(t + h / 2, x + (v2x * h) / 2, y + (v2y * h) / 2, v3x, v3y, model);
    const v4x = vx + a3x * h;
    const v4y = vy + a3y * h;
    const [a4x, a4y] = acceleration(t + h, x + v3x * h, y + v3y * h, v4x, v4y, model);
    const next: PathState = {
      t: t + h,
      x: x + (h / 6) * (vx + 2 * v2x + 2 * v3x + v4x),
      y: y + (h / 6) * (vy + 2 * v2y + 2 * v3y + v4y),
      vx: vx + (h / 6) * (a1x + 2 * a2x + 2 * a3x + a4x),
      vy: vy + (h / 6) * (a1y + 2 * a2y + 2 * a3y + a4y),
    };
    const previous = s;
    s = next;
    push();
    if (stop(next, previous)) break;
  }
  return out;
}

export interface OrbitElements {
  /** Altitudes above the surface. Apogee and period are null on an escape path. */
  apogee: number | null;
  perigee: number;
  periodMin: number | null;
}

/** Two-body orbit through a state, from the vis-viva equation. */
function orbitElements(
  x: number,
  y: number,
  vx: number,
  vy: number,
  mu = MU_EARTH,
  radius = EARTH_RADIUS_KM
): OrbitElements {
  const r = Math.hypot(x, y);
  const energy = (vx * vx + vy * vy) / 2 - mu / r;
  const h = x * vy - y * vx;
  const e = Math.sqrt(Math.max(0, 1 + (2 * energy * h * h) / (mu * mu)));
  const perigee = (h * h) / mu / (1 + e) - radius;
  if (energy >= 0) return { apogee: null, perigee, periodMin: null };
  const a = -mu / (2 * energy);
  return {
    apogee: a * (1 + e) - radius,
    perigee,
    periodMin: (TAU * Math.sqrt(a ** 3 / mu)) / 60,
  };
}

/** Builds a state from polar components: radius, angle, speed, and flight path angle. */
function polarState(t: number, r: number, angle: number, speed: number, pathAngle = 0): PathState {
  const direction = angle + Math.PI / 2 - pathAngle;
  return {
    t,
    x: r * Math.cos(angle),
    y: r * Math.sin(angle),
    vx: speed * Math.cos(direction),
    vy: speed * Math.sin(direction),
  };
}

/** Schematic climb from the pad to orbit. The orbit that follows is computed. */
function ascentSamples(
  duration: number,
  startAngle: number,
  sweep: number,
  altitude: number,
  finalSpeed: number
): FlightSample[] {
  const steps = 44;
  return Array.from({ length: steps }, (_, i) => {
    const s = i / steps;
    const r = EARTH_RADIUS_KM + altitude * Math.sin((s * Math.PI) / 2);
    const state = polarState(
      s * duration,
      r,
      startAngle + sweep * s ** 2.1,
      lerp(0.4, finalSpeed, s ** 1.4),
      (1 - s) ** 2 * (Math.PI / 2)
    );
    return { ...state, clock: state.t, phase: 'ascent' as const };
  });
}

const radiusOf = (s: { x: number; y: number }) => Math.hypot(s.x, s.y);
const ATMOSPHERE_KM = 120;

function planSputnik(dv: number): Flight {
  const r = EARTH_RADIUS_KM + SPUTNIK_PERIGEE;
  const speed = circularSpeed(SPUTNIK_PERIGEE) + dv / 1000;
  const sweep = 9 * DEG;
  const angle = LAUNCH_ANGLE.sputnik + sweep;
  const ascent = ascentSamples(315, LAUNCH_ANGLE.sputnik, sweep, SPUTNIK_PERIGEE, speed);
  const start = polarState(315, r, angle, speed);
  const orbit = orbitElements(start.x, start.y, start.vx, start.vy);
  const falls = orbit.perigee < ATMOSPHERE_KM;
  const escapes = orbit.apogee === null;
  const end = start.t + (orbit.periodMin ?? 0) * 60;
  const path = integrate(
    start,
    // 83.6 kg, 0.58 m across
    { moon: false, ballistic: falls ? 83.6 / (0.92 * Math.PI * 0.29 ** 2) : undefined },
    (s) => (falls && radiusOf(s) < EARTH_RADIUS_KM + ATMOSPHERE_KM ? 'reentry' : 'coast'),
    (s) =>
      falls
        ? radiusOf(s) < EARTH_RADIUS_KM + 25
        : escapes
          ? radiusOf(s) > 260000
          : s.t >= end
  );
  const samples = [...ascent, ...path];
  return {
    mission: 'sputnik',
    samples,
    burnIndex: ascent.length,
    loopFrom: falls || escapes ? null : ascent.length,
    events: [
      { index: 0, label: 'Liftoff from Baikonur', color: ORANGE },
      { index: ascent.length, label: 'Orbit: “beep, beep” on 20.005 MHz', color: GREEN },
      ...(falls
        ? [{ index: samples.length - 1, label: 'Burned up in the atmosphere', color: CORAL }]
        : []),
    ],
    outcome: falls
      ? {
          tone: 'bad',
          title: 'Too slow: Sputnik falls back',
          detail: `The low point is ${orbit.perigee < 0 ? 'below the ground' : `${Math.round(orbit.perigee)} km up, inside the atmosphere`}.`,
        }
      : escapes
        ? {
            tone: 'warn',
            title: 'Escape: Sputnik never returns',
            detail: `At ${speed.toFixed(2)} km/s, the ellipse opens into a hyperbola.`,
          }
        : {
            tone: 'good',
            title: 'Stable ellipse',
            detail: `${Math.round(orbit.perigee)} × ${formatKm(orbit.apogee!)}, one lap every ${formatMinutes(orbit.periodMin!)}.`,
          },
    freeReturn: null,
    burnoutSpeed: speed,
  };
}

/** Orbit plane in Earth-fixed coordinates at liftoff, used to place sites on the globe. */
function orbitPlane(site: LaunchSite) {
  const lat = site.lat * DEG;
  const lon = site.lon * DEG;
  const az = site.azimuth * DEG;
  const up = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
  const north = [-Math.sin(lat) * Math.cos(lon), -Math.sin(lat) * Math.sin(lon), Math.cos(lat)];
  const east = [-Math.sin(lon), Math.cos(lon), 0];
  const along = up.map((_, i) => Math.cos(az) * north[i] + Math.sin(az) * east[i]);
  const normal = [
    up[1] * along[2] - up[2] * along[1],
    up[2] * along[0] - up[0] * along[2],
    up[0] * along[1] - up[1] * along[0],
  ];
  return { up, along, normal };
}

const ORBIT_PLANES = {
  sputnik: orbitPlane(LAUNCH_SITES.sputnik),
  vostok: orbitPlane(LAUNCH_SITES.vostok),
  apollo: orbitPlane(LAUNCH_SITES.apollo),
  voyager: orbitPlane(LAUNCH_SITES.voyager),
};

/** Unit-globe position of a place, seen from above the orbit plane, `t` after liftoff. */
function projectPlace(
  mission: SpaceMissionId,
  lonDeg: number,
  latDeg: number,
  t: number,
  launchAngle = LAUNCH_ANGLE[mission]
): [x: number, y: number, depth: number] {
  const { up, along, normal } = ORBIT_PLANES[mission];
  const lat = latDeg * DEG;
  const lon = lonDeg * DEG + EARTH_SPIN * t;
  const q = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
  const a = q[0] * up[0] + q[1] * up[1] + q[2] * up[2];
  const b = q[0] * along[0] + q[1] * along[1] + q[2] * along[2];
  const c = q[0] * normal[0] + q[1] * normal[1] + q[2] * normal[2];
  const cos = Math.cos(launchAngle);
  const sin = Math.sin(launchAngle);
  return [a * cos - b * sin, a * sin + b * cos, c];
}

const ENGELS: [lon: number, lat: number] = [45.997, 51.271];

function planVostok(retro: number): Flight {
  const r = EARTH_RADIUS_KM + VOSTOK.perigee;
  const a = EARTH_RADIUS_KM + (VOSTOK.perigee + VOSTOK.apogee) / 2;
  const speed = Math.sqrt(MU_EARTH * (2 / r - 1 / a));
  const sweep = 22 * DEG;
  const ascent = ascentSamples(VOSTOK.insertion, LAUNCH_ANGLE.vostok, sweep, VOSTOK.perigee, speed);
  const outbound = integrate(
    polarState(VOSTOK.insertion, r, LAUNCH_ANGLE.vostok + sweep, speed),
    { moon: false },
    () => 'coast',
    (s) => s.t >= VOSTOK.retrofire
  );
  const last = outbound[outbound.length - 1];
  const v = Math.hypot(last.vx, last.vy);
  const slowed = (v - retro / 1000) / v;
  const after: PathState = { t: last.t, x: last.x, y: last.y, vx: last.vx * slowed, vy: last.vy * slowed };
  const orbit = orbitElements(after.x, after.y, after.vx, after.vy);
  const lands = orbit.perigee < 95;
  const lapEnd = after.t + (orbit.periodMin ?? 90) * 60;
  const inbound = integrate(
    after,
    { moon: false, ballistic: lands ? VOSTOK_BALLISTIC : undefined },
    (s) =>
      s.t - after.t < 42 && retro > 0
        ? 'burn'
        : lands && radiusOf(s) < EARTH_RADIUS_KM + ATMOSPHERE_KM
          ? 'reentry'
          : 'coast',
    (s) => (lands ? radiusOf(s) < EARTH_RADIUS_KM + 7 : s.t >= lapEnd)
  );
  const samples = [...ascent, ...outbound, ...inbound];
  const burnIndex = ascent.length + outbound.length;
  const events: FlightEvent[] = [
    { index: 0, label: 'Liftoff: “Poyekhali!”', color: ORANGE },
    { index: ascent.length, label: 'Gagarin is in orbit', color: GREEN },
    { index: burnIndex, label: 'Retrofire near Angola', color: ORANGE },
  ];
  let outcome: Flight['outcome'];
  if (lands) {
    const end = samples[samples.length - 1];
    const [ex, ey] = projectPlace('vostok', ENGELS[0], ENGELS[1], end.t);
    const missRad = Math.atan2(
      Math.sin(Math.atan2(end.y, end.x) - Math.atan2(ey, ex)),
      Math.cos(Math.atan2(end.y, end.x) - Math.atan2(ey, ex))
    );
    const miss = Math.round((missRad * EARTH_RADIUS_KM) / 10) * 10;
    const entry = samples.findIndex((s) => s.phase === 'reentry');
    const peakG = Math.max(...inbound.map((s) => s.g ?? 0));
    if (entry > 0) events.push({ index: entry, label: 'Reentry: plasma around the capsule', color: CORAL });
    events.push({ index: samples.length - 1, label: 'Gagarin ejects at 7 km', color: GOLD });
    outcome =
      Math.abs(miss) <= 200
        ? {
            tone: 'good',
            title: 'Home near Engels',
            detail: `Braking peaks at about ${peakG.toFixed(0)} g. Gagarin lands by parachute.`,
          }
        : {
            tone: 'warn',
            title: `Lands ${Math.abs(miss).toLocaleString('en-US')} km ${miss < 0 ? 'short of' : 'beyond'} Engels`,
            detail: miss < 0 ? 'The burn was too strong.' : 'The burn was too weak.',
          };
  } else {
    outcome = {
      tone: 'bad',
      title: 'Still in orbit',
      detail: `The low point is ${Math.round(orbit.perigee)} km up. Vostok 1 carried supplies for 13 days.`,
    };
  }
  return {
    mission: 'vostok',
    samples,
    burnIndex,
    loopFrom: null,
    events,
    outcome,
    freeReturn: null,
    burnoutSpeed: Math.hypot(after.vx, after.vy),
  };
}

/** Angle flown between liftoff and S-IVB cutoff, so cutoff falls at angle zero. */
const APOLLO_BURN_SECONDS = APOLLO.cutoff - APOLLO.ignition;
const APOLLO_PARKING_RADIUS = EARTH_RADIUS_KM + APOLLO.parkingAltitude;
const APOLLO_PARKING_RATE = APOLLO.parkingSpeed / APOLLO_PARKING_RADIUS;
const APOLLO_CUTOFF_RADIUS = EARTH_RADIUS_KM + APOLLO.cutoffAltitude;
const apolloBurnSweep = (cutoffSpeed: number) =>
  (APOLLO_BURN_SECONDS / 2) *
  (APOLLO_PARKING_RATE +
    (cutoffSpeed * Math.cos(APOLLO.cutoffPathAngle)) / APOLLO_CUTOFF_RADIUS);
LAUNCH_ANGLE.apollo =
  -apolloBurnSweep(10.834) -
  APOLLO_PARKING_RATE * (APOLLO.ignition - APOLLO.insertion) -
  APOLLO.insertionAngle;

/** Coast from S-IVB cutoff with both gravity fields, with no further burns. */
function translunarCoast(cutoffSpeed: number): FlightSample[] {
  const start = polarState(APOLLO.cutoff, APOLLO_CUTOFF_RADIUS, 0, cutoffSpeed, APOLLO.cutoffPathAngle);
  return integrate(
    start,
    { moon: true },
    (s) => (moonDistanceAt(s.t, s.x, s.y) < 30000 ? 'lunar' : 'coast'),
    (s) =>
      (s.t > start.t + 3600 && radiusOf(s) < EARTH_RADIUS_KM + ATMOSPHERE_KM) ||
      moonDistanceAt(s.t, s.x, s.y) < MOON_RADIUS_KM ||
      radiusOf(s) > 900000 ||
      s.t > start.t + 16 * 86400
  );
}

/** Places a lunar state, given in the frame that turns with the Moon, in the inertial frame. */
function lunarSample(
  t: number,
  clock: number,
  r: number,
  angle: number,
  radialRate: number,
  angularRate: number,
  phase: FlightPhase
): FlightSample {
  const moon = moonAngleAt(t);
  const a = angle + moon;
  const spin = angularRate + MOON_RATE;
  return {
    t,
    clock,
    x: MOON_DISTANCE_KM * Math.cos(moon) + r * Math.cos(a),
    y: MOON_DISTANCE_KM * Math.sin(moon) + r * Math.sin(a),
    vx: -MOON_DISTANCE_KM * MOON_RATE * Math.sin(moon) + radialRate * Math.cos(a) - r * spin * Math.sin(a),
    vy: MOON_DISTANCE_KM * MOON_RATE * Math.cos(moon) + radialRate * Math.sin(a) + r * spin * Math.cos(a),
    phase,
  };
}

/** Position and velocity relative to the Moon's centre. */
function relativeToMoon(s: FlightSample) {
  const moon = moonAngleAt(s.t);
  return {
    x: s.x - MOON_DISTANCE_KM * Math.cos(moon),
    y: s.y - MOON_DISTANCE_KM * Math.sin(moon),
    vx: s.vx + MOON_DISTANCE_KM * MOON_RATE * Math.sin(moon),
    vy: s.vy - MOON_DISTANCE_KM * MOON_RATE * Math.cos(moon),
  };
}

const wrapAngle = (a: number) => ((a % TAU) + TAU) % TAU;
/** Seen from the north, 23.47° east of the point that faces Earth. */
const TRANQUILITY_ANGLE = Math.PI + 23.47 * DEG;
const hms = (h: number, m: number, s: number) => h * 3600 + m * 60 + s;

/** Lunar orbit after the braking burn, then the descent to Tranquility Base. */
function lunarOrbitAndLanding(coast: FlightSample[], perilune: number) {
  const s = coast[perilune];
  const rel = relativeToMoon(s);
  const speed = Math.hypot(rel.vx, rel.vy);
  const kept = -APOLLO.lunarOrbitBurn / speed;
  const start: PathState = { t: s.t, x: s.x, y: s.y, vx: s.vx + rel.vx * kept, vy: s.vy + rel.vy * kept };
  const elements = orbitElements(
    rel.x, rel.y, rel.vx * (1 + kept), rel.vy * (1 + kept), MU_MOON, MOON_RADIUS_KM
  );
  // The orbit runs clockwise. The descent starts 196° before the landing site.
  const poweredArc = 15.8 * DEG;
  const descentStart = TRANQUILITY_ANGLE + Math.PI + poweredArc;
  const angleOf = (p: PathState) => {
    const angle = moonAngleAt(p.t);
    return (
      Math.atan2(p.y - MOON_DISTANCE_KM * Math.sin(angle), p.x - MOON_DISTANCE_KM * Math.cos(angle)) - angle
    );
  };
  let swept = 0;
  const canLand = elements.apogee !== null && elements.apogee < 9000 && elements.perigee > 0;
  const orbit = integrate(
    start,
    { moon: true },
    (p) => (p.t - start.t < 357 ? 'burn' : 'lunar'),
    (p, previous) => {
      const from = angleOf(previous);
      const step = wrapAngle(from - angleOf(p));
      swept += step > Math.PI ? step - TAU : step;
      const passesStart = wrapAngle(from - descentStart) < step && step < Math.PI;
      return (
        moonDistanceAt(p.t, p.x, p.y) < MOON_RADIUS_KM ||
        (canLand && swept > 3.2 * Math.PI && passesStart) ||
        swept > 9 * Math.PI ||
        p.t > start.t + 6 * 86400
      );
    }
  );
  if (!canLand) return { samples: orbit, elements, landed: false };

  const last = orbit[orbit.length - 1];
  const r0 = moonDistanceAt(last.t, last.x, last.y);
  const coastSeconds = hms(102, 33, 5) - hms(101, 36, 14);
  const poweredSeconds = hms(102, 45, 40) - hms(102, 33, 5);
  const from = angleOf(last);
  const coastArc = wrapAngle(from - (TRANQUILITY_ANGLE + poweredArc));
  const descent: FlightSample[] = [];
  for (let i = 1; i <= 60; i++) {
    const s1 = i / 60;
    const h = ((r0 - MOON_RADIUS_KM - 15) * (1 + Math.cos(Math.PI * s1))) / 2 + 15;
    descent.push(
      lunarSample(
        last.t + s1 * coastSeconds,
        hms(101, 36, 14) + s1 * coastSeconds,
        MOON_RADIUS_KM + h,
        from - coastArc * s1,
        0,
        -coastArc / coastSeconds,
        'descent'
      )
    );
  }
  for (let i = 1; i <= 40; i++) {
    const s1 = i / 40;
    const left = 1 - s1;
    descent.push(
      lunarSample(
        last.t + coastSeconds + s1 * poweredSeconds,
        hms(102, 33, 5) + s1 * poweredSeconds,
        MOON_RADIUS_KM + 15 * left ** 1.6,
        TRANQUILITY_ANGLE + poweredArc * left ** 2,
        0,
        (-2 * poweredArc * left) / poweredSeconds,
        'burn'
      )
    );
  }
  return { samples: [...orbit, ...descent], elements, landed: true };
}

function planApollo(dv: number, lunarBurn: boolean): Flight {
  const cutoffSpeed = APOLLO.parkingSpeed + dv / 1000;
  const ascent = ascentSamples(
    APOLLO.insertion, LAUNCH_ANGLE.apollo, APOLLO.insertionAngle, APOLLO.parkingAltitude, APOLLO.parkingSpeed
  );
  const parkingStart = LAUNCH_ANGLE.apollo + APOLLO.insertionAngle;
  const parkingSteps = 210;
  const parking = Array.from({ length: parkingSteps }, (_, i): FlightSample => {
    const t = lerp(APOLLO.insertion, APOLLO.ignition, i / parkingSteps);
    const angle = parkingStart + APOLLO_PARKING_RATE * (t - APOLLO.insertion);
    return { ...polarState(t, APOLLO_PARKING_RADIUS, angle, APOLLO.parkingSpeed), clock: t, phase: 'coast' };
  });
  const sweep = apolloBurnSweep(cutoffSpeed);
  const climb = APOLLO_CUTOFF_RADIUS - APOLLO_PARKING_RADIUS;
  const climbRate = cutoffSpeed * Math.sin(APOLLO.cutoffPathAngle);
  const burn = Array.from({ length: 36 }, (_, i): FlightSample => {
    const s = i / 36;
    const r =
      APOLLO_PARKING_RADIUS +
      climb * (3 * s * s - 2 * s ** 3) +
      climbRate * APOLLO_BURN_SECONDS * (s ** 3 - s * s);
    const t = APOLLO.ignition + s * APOLLO_BURN_SECONDS;
    const turned = APOLLO_PARKING_RATE * APOLLO_BURN_SECONDS * (s - (s * s) / 2) +
      (sweep - (APOLLO_PARKING_RATE * APOLLO_BURN_SECONDS) / 2) * s * s;
    return {
      ...polarState(t, r, turned - sweep, lerp(APOLLO.parkingSpeed, cutoffSpeed, s), APOLLO.cutoffPathAngle * s * s),
      clock: t,
      phase: 'burn',
    };
  });
  const coast = translunarCoast(cutoffSpeed);
  const lead = ascent.length + parking.length + burn.length;
  const events: FlightEvent[] = [
    { index: 0, label: 'Liftoff, 13:32 UTC, July 16, 1969', color: ORANGE },
    { index: ascent.length, label: 'Parking orbit, 185 km up', color: GREEN },
    { index: ascent.length + parking.length, label: 'S-IVB relights: translunar injection', color: ORANGE },
    { index: lead, label: 'Engine off. Coasting to the Moon', color: CYAN },
  ];

  let perilune = 0;
  let closest = Infinity;
  let farthest = 0;
  coast.forEach((s, i) => {
    const d = moonDistanceAt(s.t, s.x, s.y);
    if (d < closest) {
      closest = d;
      perilune = i;
    }
    farthest = Math.max(farthest, radiusOf(s));
  });
  const height = closest - MOON_RADIUS_KM;
  const end = coast[coast.length - 1];
  const reachesEarth = radiusOf(end) < EARTH_RADIUS_KM + ATMOSPHERE_KM + 1;
  const base = {
    mission: 'apollo' as const,
    burnIndex: ascent.length + parking.length,
    loopFrom: null,
    burnoutSpeed: cutoffSpeed,
  };

  if (height <= 0) {
    // The last step can end below the surface, so stop the path at the crater.
    const path = coast.slice(0, perilune);
    events.push({ index: lead + path.length - 1, label: 'Impact on the Moon', color: CORAL });
    return {
      ...base,
      samples: [...ascent, ...parking, ...burn, ...path],
      events,
      freeReturn: null,
      outcome: {
        tone: 'bad',
        title: 'Collision course with the Moon',
        detail: 'A few m/s decide between a close pass and a crater. Real crews made small course corrections.',
      },
    };
  }
  const passesMoon = height < 60000;
  if (passesMoon) {
    const nearSide = coast.findIndex((s) => moonDistanceAt(s.t, s.x, s.y) < 24000);
    if (nearSide > 0 && nearSide < perilune) {
      events.push({ index: lead + nearSide, label: 'The Moon’s gravity takes over', color: CYAN });
    }
  }

  const canBrake = height < 4000;
  if (lunarBurn && canBrake) {
    const lunar = lunarOrbitAndLanding(coast, perilune);
    const start = lead + perilune;
    events.push({ index: start, label: 'Behind the Moon: braking burn, −889 m/s', color: ORANGE });
    const settled = lunar.samples.findIndex((s) => s.phase === 'lunar');
    if (settled > 0) events.push({ index: start + settled, label: 'In lunar orbit', color: GREEN });
    if (lunar.landed) {
      const descent = lunar.samples.findIndex((s) => s.phase === 'descent');
      events.push(
        { index: start + descent, label: 'Clock skips ahead. Eagle descends', color: GOLD },
        { index: start + lunar.samples.length - 1, label: '“The Eagle has landed.”', color: GOLD }
      );
    }
    const { apogee, perigee } = lunar.elements;
    return {
      ...base,
      samples: [...ascent, ...parking, ...burn, ...coast.slice(0, perilune), ...lunar.samples],
      events,
      freeReturn: coast,
      outcome: {
        tone: lunar.landed ? 'good' : 'warn',
        title: lunar.landed ? 'Lunar orbit, then Tranquility Base' : 'Captured in a stretched lunar orbit',
        detail:
          apogee === null
            ? `The burn at ${formatKm(height)} is too weak to stay in orbit.`
            : `The burn leaves Apollo in a ${Math.round(perigee)} × ${formatKm(apogee)} orbit around the Moon.`,
      },
    };
  }

  const samples = [...ascent, ...parking, ...burn, ...coast];
  if (passesMoon) {
    events.push({ index: lead + perilune, label: `Closest to the Moon: ${formatKm(height)}`, color: GOLD });
  }
  let outcome: Flight['outcome'];
  if (reachesEarth && passesMoon) {
    const inbound = coast.find(
      (s, i) => i > perilune && radiusOf(s) < 60000 && moonDistanceAt(s.t, s.x, s.y) > 200000
    );
    const perigee = inbound ? orbitElements(inbound.x, inbound.y, inbound.vx, inbound.vy).perigee : 0;
    const safe = perigee > 15 && perigee < 75;
    const days = ((end.t - APOLLO.cutoff) / 86400).toFixed(1);
    events.push({ index: samples.length - 1, label: safe ? 'Reentry over the Pacific' : 'Back at Earth', color: safe ? GREEN : CORAL });
    outcome = safe
      ? {
          tone: 'good',
          title: 'Free return: a figure 8 with no engine',
          detail: `The Moon bends the path home in ${days} days, at a reentry angle that a capsule survives.`,
        }
      : {
          tone: 'warn',
          title: 'Returns to Earth, but not at a safe angle',
          detail: `It passes ${formatKm(height)} from the Moon and is back in ${days} days. The crew needs a correction burn.`,
        };
  } else if (reachesEarth) {
    outcome = {
      tone: 'bad',
      title: 'Falls short of the Moon',
      detail: `The path tops out ${formatKm(farthest - EARTH_RADIUS_KM)} from Earth and drops back.`,
    };
  } else {
    outcome = {
      tone: 'bad',
      title: farthest > MOON_DISTANCE_KM * 1.6 ? 'Thrown out of the Earth–Moon system' : 'Misses the Moon',
      detail: `Closest approach is ${formatKm(height)}. The path doesn’t lead home.`,
    };
  }
  return { ...base, samples, events, freeReturn: null, outcome };
}

const EARTH_ORBIT_SPEED = Math.sqrt(MU_SUN / AU_KM);
const PLANET_ORBITS = [
  { name: 'Mars', au: 1.524 },
  { name: 'Jupiter', au: 5.203 },
  { name: 'Saturn', au: 9.537 },
  { name: 'Uranus', au: 19.19 },
  { name: 'Neptune', au: 30.07 },
];

/** Where a burn from a 185 km parking orbit leads once Earth's gravity lets go. */
export function voyagerReach(dv: number) {
  const r = EARTH_RADIUS_KM + VOYAGER_PARKING;
  const speed = circularSpeed(VOYAGER_PARKING) + dv / 1000;
  const c3 = speed ** 2 - (2 * MU_EARTH) / r;
  if (c3 <= 0) return { speed, excess: null, farthestAu: null, farthestPlanet: null };
  const excess = Math.sqrt(c3);
  const solarSpeed = EARTH_ORBIT_SPEED + excess;
  const inverseA = 2 / AU_KM - solarSpeed ** 2 / MU_SUN;
  const farthestAu = inverseA <= 0 ? Infinity : (2 / inverseA - AU_KM) / AU_KM;
  const reached = PLANET_ORBITS.filter((p) => p.au <= farthestAu * 1.002);
  return { speed, excess, farthestAu, farthestPlanet: reached[reached.length - 1]?.name ?? null };
}

function planVoyager(dv: number): Flight {
  const r = EARTH_RADIUS_KM + VOYAGER_PARKING;
  const orbitSpeed = circularSpeed(VOYAGER_PARKING);
  const sweep = 24 * DEG;
  const ascent = ascentSamples(560, LAUNCH_ANGLE.voyager, sweep, VOYAGER_PARKING, orbitSpeed);
  const parkingArc = 70 * DEG;
  const rate = orbitSpeed / r;
  const parking = Array.from({ length: 40 }, (_, i): FlightSample => {
    const angle = LAUNCH_ANGLE.voyager + sweep + (parkingArc * i) / 40;
    const t = 560 + (parkingArc * i) / 40 / rate;
    return { ...polarState(t, r, angle, orbitSpeed), clock: t, phase: 'coast' };
  });
  const burnTime = 560 + parkingArc / rate;
  const { speed, excess, farthestAu, farthestPlanet } = voyagerReach(dv);
  const start = polarState(burnTime, r, LAUNCH_ANGLE.voyager + sweep + parkingArc, speed);
  const orbit = orbitElements(start.x, start.y, start.vx, start.vy);
  const end = orbit.periodMin === null ? Infinity : burnTime + orbit.periodMin * 60;
  const path = integrate(
    start,
    { moon: false },
    (s) => (s.t - burnTime < 200 ? 'burn' : 'coast'),
    (s) => (excess === null ? s.t >= end : radiusOf(s) > 1.2e6)
  );
  const samples = [...ascent, ...parking, ...path];
  const burnIndex = ascent.length + parking.length;
  return {
    mission: 'voyager',
    samples,
    burnIndex,
    loopFrom: null,
    events: [
      { index: 0, label: 'Liftoff on a Titan IIIE–Centaur', color: ORANGE },
      { index: ascent.length, label: 'Parking orbit', color: GREEN },
      { index: burnIndex, label: 'Injection burn', color: ORANGE },
      {
        index: samples.length - 1,
        label: excess === null ? 'Back where it started' : 'Earth’s gravity lets go',
        color: excess === null ? CORAL : GOLD,
      },
    ],
    outcome:
      excess === null
        ? {
            tone: 'bad',
            title: 'Below escape speed',
            detail: `The path is a closed ellipse that climbs to ${formatKm(orbit.apogee!)} and returns.`,
          }
        : farthestAu === Infinity
          ? {
              tone: 'good',
              title: 'Fast enough to leave the Sun, too',
              detail: `${excess.toFixed(1)} km/s is left over after escape. New Horizons left Earth on such a path in 2006.`,
            }
          : {
              tone: farthestPlanet && farthestPlanet !== 'Mars' ? 'good' : 'warn',
              title: farthestPlanet
                ? `Escapes Earth and can reach ${farthestPlanet}`
                : 'Escapes Earth, but reaches no outer planet',
              detail: `${excess.toFixed(1)} km/s is left over after escape. That carries it ${farthestAu!.toFixed(1)} AU from the Sun.`,
            },
    freeReturn: null,
    burnoutSpeed: speed,
  };
}

export function planFlight(mission: SpaceMissionId, dv: number, lunarBurn: boolean): Flight {
  if (mission === 'sputnik') return planSputnik(dv);
  if (mission === 'vostok') return planVostok(dv);
  if (mission === 'apollo') return planApollo(dv, lunarBurn);
  return planVoyager(dv);
}

/* ---------- Space canvas ------------------------------------------------ */

export type SpaceView = 'auto' | 'earth' | 'system' | 'moon' | 'tour';

const STARS = Array.from({ length: 150 }, (_, i) => {
  // A fixed low-discrepancy pattern keeps the sky the same between renders.
  const x = (i * 0.754877666) % 1;
  const y = (i * 0.569840291) % 1;
  return { x, y, size: 0.4 + ((i * 7) % 10) / 11, phase: i * 1.7 };
});

function drawStars(ctx: CanvasRenderingContext2D, w: number, h: number, elapsed: number) {
  ctx.fillStyle = '#04070F';
  ctx.fillRect(0, 0, w, h);
  for (const star of STARS) {
    ctx.fillStyle = `rgba(226, 236, 255, ${0.28 + 0.2 * Math.sin(elapsed * 0.9 + star.phase)})`;
    ctx.fillRect(star.x * w, star.y * h, star.size * 1.5, star.size * 1.5);
  }
}

/** Unit-disc position of a place, with a depth that is positive on the visible side. */
type Projector = (lon: number, lat: number) => [number, number, number];

function drawEarth(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  project: Projector
) {
  const glow = ctx.createRadialGradient(cx, cy, r * 0.92, cx, cy, r * 1.22 + 6);
  glow.addColorStop(0, 'rgba(92, 200, 255, 0.55)');
  glow.addColorStop(0.35, 'rgba(70, 160, 255, 0.2)');
  glow.addColorStop(1, 'rgba(70, 160, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.22 + 6, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.clip();
  const ocean = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r * 1.1);
  ocean.addColorStop(0, '#2C7FB8');
  ocean.addColorStop(0.6, '#134A7C');
  ocean.addColorStop(1, '#071E3B');
  ctx.fillStyle = ocean;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  if (r > 24) {
    const tracePath = (points: [number, number][], close: boolean) => {
      let visible = false;
      ctx.beginPath();
      points.forEach(([lon, lat], i) => {
        let [x, y, z] = project(lon, lat);
        if (z < 0) {
          // Push hidden points to the limb so the clip hides the far side.
          const d = Math.hypot(x, y) || 1;
          x /= d * 0.985;
          y /= d * 0.985;
        } else visible = true;
        if (i === 0) ctx.moveTo(cx + x * r, cy - y * r);
        else ctx.lineTo(cx + x * r, cy - y * r);
      });
      if (close) ctx.closePath();
      return visible;
    };
    ctx.lineWidth = 0.8;
    ctx.lineJoin = 'round';
    for (const coast of COASTLINES) {
      if (!tracePath(coast, true)) continue;
      ctx.fillStyle = '#3E7B57';
      ctx.fill();
      ctx.strokeStyle = 'rgba(190, 230, 190, 0.4)';
      ctx.stroke();
    }
    // Ice around the visible pole, and a few parallels for scale
    const ring = (lat: number) =>
      Array.from({ length: 37 }, (_, i): [number, number] => [i * 10 - 180, lat]);
    const northUp = project(0, 90)[2] > 0;
    if (tracePath(ring(northUp ? 83 : -72), true)) {
      ctx.fillStyle = 'rgba(236, 246, 255, 0.5)';
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    for (const lat of [-30, 0, 30, 60]) {
      const points = ring(lat);
      ctx.beginPath();
      let pen = false;
      for (const [lon, la] of points) {
        const [x, y, z] = project(lon, la);
        if (z < 0) pen = false;
        else if (pen) ctx.lineTo(cx + x * r, cy - y * r);
        else {
          ctx.moveTo(cx + x * r, cy - y * r);
          pen = true;
        }
      }
      ctx.stroke();
    }
  }
  const night = ctx.createLinearGradient(cx - r * 0.5, cy - r * 0.6, cx + r * 0.85, cy + r * 0.8);
  night.addColorStop(0.35, 'rgba(3, 7, 18, 0)');
  night.addColorStop(1, 'rgba(3, 7, 18, 0.82)');
  ctx.fillStyle = night;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  ctx.strokeStyle = 'rgba(140, 215, 255, 0.55)';
  ctx.lineWidth = Math.min(1.6, r / 14);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.stroke();
}

/** Lunar maria seen from above the north pole: [angle from Earth's side, radius, size]. */
const MARIA: [number, number, number][] = [
  [23, 0.62, 0.2], [-8, 0.55, 0.25], [-45, 0.66, 0.2], [58, 0.72, 0.12], [8, 0.86, 0.1], [140, 0.4, 0.09], [-120, 0.7, 0.08],
];

function drawMoon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, earthward: number) {
  const glow = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 1.25 + 8);
  glow.addColorStop(0, 'rgba(232, 223, 202, 0.38)');
  glow.addColorStop(1, 'rgba(232, 223, 202, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.25 + 8, 0, TAU);
  ctx.fill();
  const body = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r * 1.15);
  body.addColorStop(0, '#E9E4D8');
  body.addColorStop(0.6, '#A9A498');
  body.addColorStop(1, '#4C4A48');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
  if (r < 16) return;
  ctx.fillStyle = 'rgba(70, 72, 80, 0.34)';
  for (const [deg, distance, size] of MARIA) {
    const a = earthward + deg * DEG;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * r * distance, cy - Math.sin(a) * r * distance, r * size, r * size * 0.75, -a, 0, TAU);
    ctx.fill();
  }
}

function drawSpacecraft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  heading: number,
  mission: SpaceMissionId,
  sample: FlightSample,
  elapsed: number,
  retrograde: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  if (sample.phase === 'reentry') {
    const heat = clamp((sample.g ?? 0) / 5, 0.25, 1);
    const plasma = ctx.createRadialGradient(4, 0, 1, -8, 0, 30);
    plasma.addColorStop(0, `rgba(255, 246, 214, ${heat})`);
    plasma.addColorStop(0.3, `rgba(255, 148, 64, ${0.8 * heat})`);
    plasma.addColorStop(1, 'rgba(255, 60, 110, 0)');
    ctx.fillStyle = plasma;
    ctx.beginPath();
    ctx.ellipse(-9, 0, 26, 9 + Math.sin(elapsed * 40) * 1.4, 0, 0, TAU);
    ctx.fill();
  }
  if (sample.phase === 'burn' || sample.phase === 'ascent') {
    const flicker = 14 + Math.sin(elapsed * 55) * 4;
    const side = retrograde ? 1 : -1;
    const flame = ctx.createLinearGradient(side * 5, 0, side * (8 + flicker), 0);
    flame.addColorStop(0, 'rgba(255, 250, 225, 0.95)');
    flame.addColorStop(0.4, 'rgba(255, 150, 60, 0.8)');
    flame.addColorStop(1, 'rgba(255, 90, 60, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(side * 5, -3.4);
    ctx.lineTo(side * (8 + flicker), 0);
    ctx.lineTo(side * 5, 3.4);
    ctx.fill();
  }
  ctx.shadowColor = '#FFFFFF';
  ctx.shadowBlur = 9;
  ctx.fillStyle = '#F5F2EA';
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.2;
  if (mission === 'sputnik') {
    for (const spread of [-0.42, -0.16, 0.16, 0.42]) {
      ctx.beginPath();
      ctx.moveTo(-2, spread * 6);
      ctx.lineTo(-15, spread * 26);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 4.6, 0, TAU);
    ctx.fill();
  } else if (mission === 'voyager') {
    ctx.beginPath();
    ctx.moveTo(-9, -8);
    ctx.lineTo(9, 9);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.2, 6.5, 0, 0, TAU);
    ctx.fill();
  } else {
    // A cone on a cylinder: the Vostok sphere and module, or Apollo's command and service modules
    ctx.fillRect(-7, -3.6, 8, 7.2);
    ctx.beginPath();
    if (mission === 'vostok') ctx.arc(3, 0, 4.4, 0, TAU);
    else {
      ctx.moveTo(1, -3.6);
      ctx.lineTo(8, 0);
      ctx.lineTo(1, 3.6);
    }
    ctx.fill();
  }
  ctx.restore();
}

const PHASE_COLOR: Record<FlightPhase, string> = {
  ascent: ORANGE,
  coast: CYAN,
  burn: ORANGE,
  reentry: CORAL,
  lunar: CYAN,
  descent: GOLD,
};

function formatClock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const days = Math.floor(s / 86400);
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = `${pad(Math.floor(s / 3600) - (days > 9 ? days * 24 : 0))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  return days > 9 ? `T+${days}d ${time}` : `T+${time}`;
}

const julianCenturies = (year: number, month: number, day: number) =>
  (Date.UTC(year, month - 1, day) - Date.UTC(2000, 0, 1, 12)) / 86400000 / 36525;

/** Mean longitude at J2000 and rate per century, in degrees. */
const MEAN_LONGITUDE: Record<string, [number, number]> = {
  Earth: [100.464, 35999.372],
  Jupiter: [34.396, 3034.746],
  Saturn: [49.954, 1222.494],
  Uranus: [313.238, 428.482],
  Neptune: [-55.12, 218.459],
};
const TOUR_PLANETS = [
  { name: 'Earth', au: 1, color: '#5CB8FF', size: 3 },
  { name: 'Jupiter', au: 5.203, color: '#E7B27A', size: 6.5 },
  { name: 'Saturn', au: 9.537, color: '#EBD79C', size: 5.6 },
  { name: 'Uranus', au: 19.19, color: '#8FE3E8', size: 4.4 },
  { name: 'Neptune', au: 30.07, color: '#6C8CFF', size: 4.4 },
];
const longitudeAt = (planet: string, t: number) =>
  (MEAN_LONGITUDE[planet][0] + MEAN_LONGITUDE[planet][1] * t) * DEG;

interface TourStop {
  planet: string;
  t: number;
  label: string;
}
const VOYAGER_TOURS: { name: string; color: string; stops: TourStop[] }[] = [
  {
    name: 'Voyager 1',
    color: GOLD,
    stops: [
      { planet: 'Earth', t: julianCenturies(1977, 9, 5), label: 'Sep 1977' },
      { planet: 'Jupiter', t: julianCenturies(1979, 3, 5), label: 'Mar 1979' },
      { planet: 'Saturn', t: julianCenturies(1980, 11, 12), label: 'Nov 1980' },
    ],
  },
  {
    name: 'Voyager 2',
    color: CYAN,
    stops: [
      { planet: 'Earth', t: julianCenturies(1977, 8, 20), label: 'Aug 1977' },
      { planet: 'Jupiter', t: julianCenturies(1979, 7, 9), label: 'Jul 1979' },
      { planet: 'Saturn', t: julianCenturies(1981, 8, 26), label: 'Aug 1981' },
      { planet: 'Uranus', t: julianCenturies(1986, 1, 24), label: 'Jan 1986' },
      { planet: 'Neptune', t: julianCenturies(1989, 8, 25), label: 'Aug 1989' },
    ],
  },
];
const TOUR_START = julianCenturies(1977, 8, 20);
const TOUR_END = julianCenturies(1990, 2, 14);

/** Smooth path through the dated flybys: [angle, distance in AU] at time `t`. */
const TOUR_PATHS = VOYAGER_TOURS.map((tour) => {
  const knots = tour.stops.map((stop) => ({
    t: stop.t,
    angle: longitudeAt(stop.planet, stop.t),
    au: TOUR_PLANETS.find((p) => p.name === stop.planet)!.au,
  }));
  for (let i = 1; i < knots.length; i++) {
    knots[i].angle = knots[i - 1].angle + wrapAngle(knots[i].angle - knots[i - 1].angle);
  }
  const last = knots[knots.length - 1];
  const years = (TOUR_END - last.t) * 100;
  knots.push({ t: TOUR_END, angle: last.angle + 0.03 * years, au: last.au + 3.4 * years });
  const slope = (key: 'angle' | 'au', i: number) => {
    const a = knots[Math.max(0, i - 1)];
    const b = knots[Math.min(knots.length - 1, i + 1)];
    return (b[key] - a[key]) / (b.t - a.t);
  };
  return (t: number): [number, number] => {
    let i = 0;
    while (i < knots.length - 2 && t > knots[i + 1].t) i++;
    const span = knots[i + 1].t - knots[i].t;
    const s = clamp((t - knots[i].t) / span, 0, 1);
    const hermite = (key: 'angle' | 'au') =>
      (2 * s ** 3 - 3 * s * s + 1) * knots[i][key] +
      (s ** 3 - 2 * s * s + s) * span * slope(key, i) +
      (3 * s * s - 2 * s ** 3) * knots[i + 1][key] +
      (s ** 3 - s * s) * span * slope(key, i + 1);
    return [hermite('angle'), hermite('au')];
  };
});

function drawGrandTour(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const unit = (Math.min(w * 0.94, h) / 2 - 14) / Math.sqrt(31);
  const at = (angle: number, au: number): [number, number] => [
    cx + Math.cos(angle) * Math.sqrt(au) * unit,
    cy - Math.sin(angle) * Math.sqrt(au) * unit,
  ];
  const sun = ctx.createRadialGradient(cx, cy, 1, cx, cy, 20);
  sun.addColorStop(0, '#FFF6D0');
  sun.addColorStop(0.3, 'rgba(255, 205, 90, 0.8)');
  sun.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, TAU);
  ctx.fill();
  for (const planet of TOUR_PLANETS) {
    ctx.strokeStyle = 'rgba(232, 223, 202, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.sqrt(planet.au) * unit, 0, TAU);
    ctx.stroke();
    const [x, y] = at(longitudeAt(planet.name, t), planet.au);
    ctx.fillStyle = planet.color;
    ctx.beginPath();
    ctx.arc(x, y, planet.size, 0, TAU);
    ctx.fill();
  }
  VOYAGER_TOURS.forEach((tour, i) => {
    const from = tour.stops[0].t;
    if (t < from) return;
    ctx.strokeStyle = tour.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k <= 140; k++) {
      const [x, y] = at(...TOUR_PATHS[i](lerp(from, t, k / 140)));
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    const [x, y] = at(...TOUR_PATHS[i](t));
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, TAU);
    ctx.fill();
  });
  // Voyager 2 visited every planet, so its stops carry the labels.
  for (const stop of VOYAGER_TOURS[1].stops.slice(1)) {
    if (t < stop.t) continue;
    const planet = TOUR_PLANETS.find((p) => p.name === stop.planet)!;
    const [x, y] = at(longitudeAt(stop.planet, stop.t), planet.au);
    ctx.strokeStyle = planet.color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, planet.size + 3, 0, TAU);
    ctx.stroke();
    const right = x < w - 130;
    drawLabel(ctx, `${stop.planet}, ${stop.label}`, x + (right ? 12 : -12), y, planet.color, right ? 'left' : 'right');
  }
  const year = Math.floor(2000 + t * 100);
  drawLabel(ctx, String(year), w - 10, 18, INK, 'right', 13);
  drawLabel(ctx, 'Voyager 1', 10, 18, GOLD);
  drawLabel(ctx, 'Voyager 2', 10, 42, CYAN);
}

interface SpaceLabCanvasProps {
  active: boolean;
  flight: Flight;
  view: SpaceView;
  /** Holds the Moon still, so Apollo's path draws as a figure 8. */
  rotatingFrame: boolean;
  paused: boolean;
  speed: number;
  /** Increase to restart the flight from liftoff. */
  replayTick: number;
}

const SPACE_CANVAS_CLASS =
  'block h-[320px] w-full touch-manipulation rounded-xl border border-white/10 bg-[#04070F] sm:h-[380px] lg:h-[440px]';

export const SpaceLabCanvas: React.FC<SpaceLabCanvasProps> = ({
  active,
  flight,
  view,
  rotatingFrame,
  paused,
  speed,
  replayTick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const play = useRef({ time: 0, index: 0, lap: 0, preview: 0, eventAge: 0, event: -1 });
  const camera = useRef<{ x: number; y: number; kmPerPx: number } | null>(null);
  const tourTime = useRef(TOUR_START);
  const previous = useRef<Flight | null>(null);

  const isApollo = flight.mission === 'apollo';
  const turning = isApollo && rotatingFrame;

  /** Flight path in the frame that is on screen. */
  const drawn = useMemo(() => {
    const place = (samples: FlightSample[]) =>
      samples.map((s) => {
        const turn = turning ? -moonAngleAt(s.t) : 0;
        const cos = Math.cos(turn);
        const sin = Math.sin(turn);
        return { x: s.x * cos - s.y * sin, y: s.x * sin + s.y * cos };
      });
    const points = place(flight.samples);
    const bounds = points.slice(flight.burnIndex).reduce(
      (b, p) => ({
        minX: Math.min(b.minX, p.x),
        maxX: Math.max(b.maxX, p.x),
        minY: Math.min(b.minY, p.y),
        maxY: Math.max(b.maxY, p.y),
      }),
      { minX: -9000, maxX: 9000, minY: -9000, maxY: 9000 }
    );
    return { points, ghost: flight.freeReturn ? place(flight.freeReturn) : null, bounds };
  }, [flight, turning]);

  // A new mission starts at liftoff. A new slider value replays from the burn and first
  // shows the whole path, so the effect of the change is visible.
  useLayoutEffect(() => {
    const sameMission = previous.current?.mission === flight.mission;
    previous.current = flight;
    const index = sameMission ? flight.burnIndex : 0;
    play.current = {
      time: flight.samples[index].t,
      index,
      lap: 0,
      preview: sameMission ? 1.5 : 0,
      eventAge: 0,
      event: -1,
    };
    if (!sameMission) camera.current = null;
  }, [flight]);

  useEffect(() => {
    if (replayTick === 0) return;
    play.current = { time: 0, index: 0, lap: 0, preview: 0, eventAge: 0, event: -1 };
    tourTime.current = TOUR_START;
  }, [replayTick]);

  useCanvasLoop(
    canvasRef,
    (ctx, w, h, dt, elapsed) => {
      drawStars(ctx, w, h, elapsed);
      if (view === 'tour') {
        if (!paused) {
          tourTime.current = Math.min(TOUR_END, tourTime.current + dt * speed * 0.0085);
        }
        drawGrandTour(ctx, w, h, tourTime.current);
        return;
      }

      /* 1. Advance the playhead */
      const { samples } = flight;
      const state = play.current;
      const lastIndex = samples.length - 1;
      const current = samples[Math.min(state.index, lastIndex)];
      if (state.preview > 0) state.preview -= dt;
      else if (!paused && state.index < lastIndex) {
        let rate = 0.62 * dynamicalTime(current.t, current.x, current.y, isApollo);
        if (current.phase === 'ascent') rate = samples[44].t / 2.4;
        else if (current.phase === 'reentry') rate = 110;
        else if (current.phase === 'descent') rate = 850;
        else if (current.phase === 'burn') {
          rate = isApollo ? (state.index > flight.burnIndex + 200 ? 190 : 150) : 45;
        } else if (isApollo && state.index < flight.burnIndex) rate *= 2.6;
        state.time += dt * speed * rate;
        while (state.index < lastIndex && samples[state.index + 1].t <= state.time) state.index++;
        if (state.index >= lastIndex && flight.loopFrom !== null) {
          state.time = samples[flight.loopFrom].t;
          state.index = flight.loopFrom;
          state.lap++;
        }
      }
      const at = samples[state.index];
      const next = samples[Math.min(state.index + 1, lastIndex)];
      const mix = next.t > at.t ? clamp((state.time - at.t) / (next.t - at.t), 0, 1) : 0;
      const a = drawn.points[state.index];
      const b = drawn.points[Math.min(state.index + 1, lastIndex)];
      const ship = { x: lerp(a.x, b.x, mix), y: lerp(a.y, b.y, mix) };
      const loopSeconds =
        flight.loopFrom === null ? 0 : samples[lastIndex].t - samples[flight.loopFrom].t;
      const time = lerp(at.t, next.t, mix) + state.lap * loopSeconds;

      /* 2. Aim the camera */
      const moonAngle = turning ? 0 : moonAngleAt(time);
      const moon = { x: Math.cos(moonAngle) * MOON_DISTANCE_KM, y: Math.sin(moonAngle) * MOON_DISTANCE_KM };
      const fromEarth = Math.hypot(ship.x, ship.y);
      const fromMoon = isApollo ? moonDistanceAt(at.t, at.x, at.y) : Infinity;
      const compact = w < 480;
      const half = (Math.min(w, h) / 2) * (compact ? 0.86 : 1);
      const { bounds } = drawn;
      const wholePath = () => ({
        x: (bounds.minX + bounds.maxX) / 2,
        y: (bounds.minY + bounds.maxY) / 2,
        kmPerPx: 1.24 * Math.max((bounds.maxX - bounds.minX) / w, (bounds.maxY - bounds.minY) / (h - 40)),
      });
      const system = () => {
        if (!isApollo) return wholePath();
        if (!turning) return { x: 0, y: 0, kmPerPx: (MOON_DISTANCE_KM * 1.12) / half };
        const top = clamp(bounds.maxY, 60000, 260000);
        const bottom = clamp(bounds.minY, -260000, -60000);
        return {
          x: 188000,
          y: (top + bottom) / 2,
          kmPerPx: Math.max(500000 / w, (top - bottom) / (h - 110)),
        };
      };
      const nearEarth = (radius: number) => ({ x: 0, y: 0, kmPerPx: radius / half });
      const nearMoon = (radius: number) => ({ x: moon.x, y: moon.y, kmPerPx: radius / half });
      let target: { x: number; y: number; kmPerPx: number };
      if (view === 'earth') target = nearEarth(9800);
      else if (view === 'moon') target = nearMoon(4300);
      else if (view === 'system') target = system();
      else if (state.preview > 0) target = isApollo ? system() : wholePath();
      else if (isApollo) {
        if (fromMoon < 26000) target = nearMoon(clamp(fromMoon * 1.45, 3300, 30000));
        else if (fromEarth < 26000) target = nearEarth(Math.max(9000, fromEarth * 1.25));
        else target = system();
      } else target = nearEarth(clamp(fromEarth * 1.2, flight.mission === 'vostok' ? 7900 : 8900, 1.6e6));

      const cam = camera.current ?? { ...target };
      const ease = camera.current && dt > 0 ? 1 - Math.exp(-dt * 3.4) : camera.current ? 0 : 1;
      cam.kmPerPx = Math.exp(lerp(Math.log(cam.kmPerPx), Math.log(target.kmPerPx), ease));
      cam.x = lerp(cam.x, target.x, ease);
      cam.y = lerp(cam.y, target.y, ease);
      camera.current = cam;
      const scale = 1 / cam.kmPerPx;
      const midY = h * (compact ? 0.56 : 0.52);
      const sx = (x: number) => w / 2 + (x - cam.x) * scale;
      const sy = (y: number) => midY - (y - cam.y) * scale;

      /* 3. Earth, launch site, and Moon */
      const frameTurn = turning ? -moonAngleAt(time) : 0;
      const turnCos = Math.cos(frameTurn);
      const turnSin = Math.sin(frameTurn);
      const project: Projector = (lon, lat) => {
        const [x, y, z] = projectPlace(flight.mission, lon, lat, time);
        return [x * turnCos - y * turnSin, x * turnSin + y * turnCos, z];
      };
      const earthPx = EARTH_RADIUS_KM * scale;
      const earthX = sx(0);
      const earthY = sy(0);
      if (earthPx < 26) {
        // The Moon's orbit gives the wide view its scale.
        ctx.strokeStyle = 'rgba(232, 223, 202, 0.14)';
        ctx.setLineDash([3, 6]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(earthX, earthY, MOON_DISTANCE_KM * scale, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      drawEarth(ctx, earthX, earthY, Math.max(3, earthPx), project);
      const moonPx = MOON_RADIUS_KM * scale;
      const moonX = sx(moon.x);
      const moonY = sy(moon.y);
      const onScreen = (x: number, y: number, radius: number) =>
        x > -radius && x < w + radius && y > -radius && y < h + radius;
      const showMoon = onScreen(moonX, moonY, moonPx + 80);
      if (showMoon) {
        drawMoon(ctx, moonX, moonY, Math.max(2.4, moonPx), moonAngle + Math.PI);
        if (moonPx < 16) {
          ctx.font = `600 11px ${SANS}`;
          ctx.fillStyle = 'rgba(232, 223, 202, 0.85)';
          ctx.textAlign = 'center';
          ctx.fillText('Moon', clamp(moonX, 20, w - 20), moonY - 14);
        } else if (isApollo) {
          const angle = TRANQUILITY_ANGLE + moonAngle;
          const x = moonX + Math.cos(angle) * moonPx;
          const y = moonY - Math.sin(angle) * moonPx;
          ctx.fillStyle = GOLD;
          ctx.beginPath();
          ctx.arc(x, y, 3.4, 0, TAU);
          ctx.fill();
          drawLabel(ctx, 'Tranquility Base', x - 10, y + 14, GOLD, 'right');
        }
      }
      if (earthPx < 26 && earthX > 0) {
        ctx.font = `600 11px ${SANS}`;
        ctx.fillStyle = 'rgba(232, 223, 202, 0.85)';
        ctx.textAlign = 'center';
        ctx.fillText('Earth', earthX, earthY + earthPx + 18);
      }

      /* 4. Flight paths */
      const tracePoints = (points: { x: number; y: number }[], from: number, to: number) => {
        ctx.beginPath();
        let lastX = Infinity;
        let lastY = Infinity;
        for (let i = from; i <= to; i++) {
          const x = sx(points[i].x);
          const y = sy(points[i].y);
          if (i > from && i < to && Math.abs(x - lastX) + Math.abs(y - lastY) < 1.2) continue;
          if (i === from) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          lastX = x;
          lastY = y;
        }
      };
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (drawn.ghost) {
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 5]);
        tracePoints(drawn.ghost, 0, drawn.ghost.length - 1);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(232, 223, 202, 0.34)';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([3, 5]);
      tracePoints(drawn.points, Math.max(state.index, flight.burnIndex - 1), lastIndex);
      ctx.stroke();
      ctx.setLineDash([]);
      let runStart = 0;
      const flownTo = state.lap > 0 ? lastIndex : state.index;
      for (let i = 1; i <= flownTo; i++) {
        if (i < flownTo && samples[i].phase === samples[runStart].phase) continue;
        const phase = samples[runStart].phase;
        ctx.strokeStyle = PHASE_COLOR[phase];
        ctx.lineWidth = phase === 'burn' || phase === 'reentry' ? 3.4 : 2;
        ctx.globalAlpha = i < flight.burnIndex && isApollo ? 0.55 : 0.95;
        tracePoints(drawn.points, runStart, i);
        ctx.stroke();
        runStart = i;
      }
      ctx.globalAlpha = 1;
      const shipX = sx(ship.x);
      const shipY = sy(ship.y);
      ctx.strokeStyle = PHASE_COLOR[at.phase];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx(a.x), sy(a.y));
      ctx.lineTo(shipX, shipY);
      ctx.stroke();

      /* 5. Places on the globe */
      const site = LAUNCH_SITES[flight.mission];
      if (earthPx > 60 && onScreen(earthX, earthY, earthPx)) {
        const mark = (lon: number, lat: number, color: string, label?: string) => {
          const [x, y, z] = project(lon, lat);
          if (z < -0.12) return;
          const px = earthX + x * earthPx;
          const py = earthY - y * earthPx;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(px, py, 3.6, 0, TAU);
          ctx.fill();
          if (!label) return;
          // Labels sit inside the disc, away from the orbit.
          const lx = earthX + x * (earthPx - 12);
          drawLabel(ctx, label, lx, py - y * -6, color, x < 0 ? 'left' : 'right');
        };
        mark(site.lon, site.lat, GOLD, site.name);
        if (flight.mission === 'vostok') mark(ENGELS[0], ENGELS[1], GREEN, state.time > 3600 ? 'Engels' : undefined);

        // Launch heading dial
        const dialX = 30;
        const dialY = h - 34;
        ctx.strokeStyle = 'rgba(232, 223, 202, 0.4)';
        ctx.lineWidth = 1;
        ctx.fillStyle = 'rgba(5, 10, 20, 0.8)';
        ctx.beginPath();
        ctx.arc(dialX, dialY, 18, 0, TAU);
        ctx.fill();
        ctx.stroke();
        const heading = site.azimuth * DEG;
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(dialX, dialY);
        ctx.lineTo(dialX + Math.sin(heading) * 15, dialY - Math.cos(heading) * 15);
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = `700 9px ${SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('N', dialX, dialY - 11);
        ctx.font = `600 11px ${SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(`Launch heading ${Math.round(site.azimuth)}°`, dialX + 25, dialY + 1);
      }

      /* 6. Spacecraft and radio pulses */
      if (flight.mission === 'sputnik' && at.phase === 'coast' && !prefersReducedMotion()) {
        // The transmitter alternated 0.3 s of tone with 0.3 s of silence.
        for (let ring = 0; ring < 5; ring++) {
          const age = ((elapsed + ring * 0.6) % 3) / 3;
          ctx.strokeStyle = `rgba(52, 211, 153, ${0.6 * (1 - age)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(shipX, shipY, 8 + age * 62, 0, TAU);
          ctx.stroke();
        }
      }
      const headingAngle = Math.atan2(sy(b.y) - sy(a.y), sx(b.x) - sx(a.x));
      const brakes = flight.mission === 'vostok' || (isApollo && fromMoon < 60000);
      drawSpacecraft(ctx, shipX, shipY, headingAngle, flight.mission, at, elapsed, brakes && at.phase === 'burn');

      /* 7. Telemetry from the state vector */
      const aroundMoon = isApollo && fromMoon < 60000;
      const rel = aroundMoon ? relativeToMoon(at) : at;
      const radius = aroundMoon ? MOON_RADIUS_KM : EARTH_RADIUS_KM;
      const orbit = orbitElements(rel.x, rel.y, rel.vx, rel.vy, aroundMoon ? MU_MOON : MU_EARTH, radius);
      const rows: [string, string][] = [
        [aroundMoon ? 'Speed past Moon' : 'Orbital speed', `${Math.hypot(rel.vx, rel.vy).toFixed(2)} km/s`],
        ['Altitude', formatKm(Math.max(0, Math.hypot(rel.x, rel.y) - radius))],
      ];
      if (at.phase === 'reentry') rows.push(['Braking', `${(at.g ?? 0).toFixed(1)} g`]);
      else if (at.phase !== 'ascent' && at.phase !== 'descent' && !(aroundMoon && at.phase === 'burn')) {
        rows.push(
          ['Apogee', orbit.apogee === null ? 'none (escape)' : formatKm(orbit.apogee)],
          ['Perigee', orbit.perigee < 0 ? 'below surface' : formatKm(orbit.perigee)],
          ['Period', orbit.periodMin === null ? 'none (escape)' : formatMinutes(orbit.periodMin)]
        );
      }
      if (aroundMoon) {
        for (const row of rows) {
          if (row[0] === 'Apogee') row[0] = 'High point';
          if (row[0] === 'Perigee') row[0] = 'Low point';
        }
      }
      const panelW = compact ? 172 : 196;
      ctx.fillStyle = 'rgba(5, 10, 20, 0.76)';
      ctx.beginPath();
      ctx.roundRect(8, 8, panelW, rows.length * 16 + 12, 8);
      ctx.fill();
      ctx.textBaseline = 'middle';
      rows.forEach(([label, value], i) => {
        const y = 22 + i * 16;
        ctx.textAlign = 'left';
        ctx.font = `500 11px ${SANS}`;
        ctx.fillStyle = 'rgba(232, 223, 202, 0.7)';
        ctx.fillText(label, 16, y);
        ctx.textAlign = 'right';
        ctx.font = `600 11px ${MONO}`;
        ctx.fillStyle = i === 0 ? GOLD : '#F5EFE0';
        ctx.fillText(value, panelW, y);
      });
      drawLabel(ctx, formatClock(at.clock + state.lap * loopSeconds), w - 10, 20, INK, 'right');

      // Scale bar
      const barKm = [500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000].find(
        (km) => km * scale > 44
      );
      if (barKm) {
        const barPx = barKm * scale;
        ctx.strokeStyle = 'rgba(232, 223, 202, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(w - 12 - barPx, h - 14);
        ctx.lineTo(w - 12, h - 14);
        ctx.stroke();
        ctx.font = `500 10.5px ${SANS}`;
        ctx.fillStyle = 'rgba(232, 223, 202, 0.8)';
        ctx.textAlign = 'right';
        ctx.fillText(formatKm(barKm), w - 12, h - 24);
      }

      // Latest event
      let latest = -1;
      flight.events.forEach((event, i) => {
        if (state.index >= event.index) latest = i;
      });
      if (latest !== state.event) {
        state.event = latest;
        state.eventAge = 0;
      } else state.eventAge += dt;
      const ended = state.index >= lastIndex;
      if (latest >= 0 && (state.eventAge < 3.2 || ended)) {
        const event = flight.events[latest];
        ctx.globalAlpha = ended ? 1 : clamp((3.2 - state.eventAge) * 2, 0, 1);
        drawLabel(ctx, event.label, w / 2, h - (earthPx > 60 ? 66 : 48), event.color, 'center', 12.5);
        ctx.globalAlpha = 1;
      }
    },
    active
  );

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`Animated flight path. ${flight.outcome.title}. ${flight.outcome.detail}`}
      className={SPACE_CANVAS_CLASS}
    />
  );
};

/* ==========================================================================
 * LAB 2: PACKET SWITCHING
 * ======================================================================== */

export type NetworkTopologyId = 'arpanet' | 'subsea';

export interface NetworkNode {
  id: string;
  name: string;
  /** Position on a 0–1 square that stretches to fill the canvas. */
  x: number;
  y: number;
  label: 'top' | 'bottom' | 'left' | 'right';
}

export interface NetworkLink {
  id: string;
  a: string;
  b: string;
  name: string;
  /** Approximate one-way delay in milliseconds. */
  ms: number;
  kind: 'line' | 'satellite' | 'cable' | 'land';
  /** Points between the two nodes. `null` marks a jump across the edge of the map. */
  via?: ([number, number] | null)[];
}

export interface NetworkTopology {
  id: NetworkTopologyId;
  nodes: NetworkNode[];
  links: NetworkLink[];
  /** ARPANET switches kept a copy of each packet until the next switch confirmed it. */
  hopByHopRecovery: boolean;
}

/** Stretches longitude and latitude around Europe, where landing points crowd together. */
const MAP_LON: [number, number][] = [[-132, 0], [-70, 0.23], [-15, 0.4], [15, 0.63], [72, 0.77], [104, 0.875], [152, 1]];
const MAP_LAT: [number, number][] = [[66, 0], [54, 0.09], [35, 0.53], [18, 0.68], [0, 0.84], [-22, 1]];
function piecewise(table: [number, number][], v: number) {
  const ascending = table[0][0] < table[table.length - 1][0];
  let i = 0;
  while (i < table.length - 2 && (ascending ? v > table[i + 1][0] : v < table[i + 1][0])) i++;
  const [x0, y0] = table[i];
  const [x1, y1] = table[i + 1];
  return y0 + ((v - x0) / (x1 - x0)) * (y1 - y0);
}
const onMap = (lon: number, lat: number): [number, number] => [
  piecewise(MAP_LON, lon),
  piecewise(MAP_LAT, lat),
];
const city = (id: string, name: string, lon: number, lat: number, label: NetworkNode['label']): NetworkNode => {
  const [x, y] = onMap(lon, lat);
  return { id, name, x, y, label };
};
const route = (...points: ([number, number] | null)[]) =>
  points.map((p) => (p ? onMap(p[0], p[1]) : null));

export const NETWORK_TOPOLOGIES: Record<NetworkTopologyId, NetworkTopology> = {
  // A simplified logical map. Delays add about 20 ms to send 1,000 bits at 50 kbit/s.
  arpanet: {
    id: 'arpanet',
    hopByHopRecovery: true,
    nodes: [
      { id: 'sri', name: 'SRI', x: 0.1, y: 0.24, label: 'top' },
      { id: 'utah', name: 'Utah', x: 0.36, y: 0.16, label: 'top' },
      { id: 'ucsb', name: 'UCSB', x: 0.08, y: 0.58, label: 'bottom' },
      { id: 'ucla', name: 'UCLA', x: 0.22, y: 0.82, label: 'bottom' },
      { id: 'rand', name: 'RAND', x: 0.42, y: 0.66, label: 'bottom' },
      { id: 'mit', name: 'MIT', x: 0.62, y: 0.2, label: 'top' },
      { id: 'bbn', name: 'BBN', x: 0.64, y: 0.5, label: 'right' },
      { id: 'sdac', name: 'Virginia', x: 0.7, y: 0.8, label: 'bottom' },
      { id: 'norsar', name: 'Norway', x: 0.92, y: 0.34, label: 'bottom' },
      { id: 'ucl', name: 'London', x: 0.9, y: 0.72, label: 'bottom' },
    ],
    links: [
      { id: 'ucla-sri', a: 'ucla', b: 'sri', name: 'UCLA–SRI line (1969)', ms: 23, kind: 'line' },
      { id: 'ucla-ucsb', a: 'ucla', b: 'ucsb', name: 'UCLA–UCSB line (1969)', ms: 21, kind: 'line' },
      { id: 'sri-ucsb', a: 'sri', b: 'ucsb', name: 'SRI–UCSB line (1969)', ms: 22, kind: 'line' },
      { id: 'sri-utah', a: 'sri', b: 'utah', name: 'SRI–Utah line (1969)', ms: 26, kind: 'line' },
      { id: 'ucla-rand', a: 'ucla', b: 'rand', name: 'UCLA–RAND line (1970)', ms: 20, kind: 'line' },
      { id: 'rand-bbn', a: 'rand', b: 'bbn', name: 'RAND–BBN coast-to-coast line (1970)', ms: 44, kind: 'line' },
      { id: 'utah-mit', a: 'utah', b: 'mit', name: 'Utah–MIT coast-to-coast line (1970)', ms: 39, kind: 'line' },
      { id: 'mit-bbn', a: 'mit', b: 'bbn', name: 'MIT–BBN line (1970)', ms: 20, kind: 'line' },
      { id: 'bbn-sdac', a: 'bbn', b: 'sdac', name: 'East Coast lines to Virginia', ms: 48, kind: 'line' },
      {
        id: 'sdac-norsar', a: 'sdac', b: 'norsar', name: 'Satellite link to Norway (1973)', ms: 350,
        kind: 'satellite', via: [[0.79, 0.07]],
      },
      { id: 'norsar-ucl', a: 'norsar', b: 'ucl', name: 'Norway–University College London line (1973)', ms: 110, kind: 'line' },
    ],
  },
  // Delays assume about 5 microseconds per kilometre of fiber.
  subsea: {
    id: 'subsea',
    hopByHopRecovery: false,
    nodes: [
      city('sv', 'Silicon Valley', -122, 37.4, 'bottom'),
      city('nyc', 'New York', -74, 40.7, 'top'),
      city('fortaleza', 'Fortaleza', -38.5, -3.7, 'left'),
      city('london', 'London', -0.1, 51.5, 'left'),
      city('lisbon', 'Lisbon', -9.1, 38.7, 'left'),
      city('geneva', 'CERN', 6.1, 46.2, 'right'),
      city('marseille', 'Marseille', 5.4, 40.6, 'right'),
      city('mumbai', 'Mumbai', 72.8, 19, 'top'),
      city('singapore', 'Singapore', 103.8, 1.3, 'bottom'),
      city('tokyo', 'Tokyo', 139.7, 35.6, 'top'),
    ],
    links: [
      { id: 'sv-nyc', a: 'sv', b: 'nyc', name: 'U.S. land fiber', ms: 24, kind: 'land', via: route([-98, 44]) },
      { id: 'nyc-london', a: 'nyc', b: 'london', name: 'Grace Hopper cable', ms: 31, kind: 'cable', via: route([-50, 44], [-20, 52.5]) },
      { id: 'nyc-fortaleza', a: 'nyc', b: 'fortaleza', name: 'GlobeNet cable', ms: 37, kind: 'cable', via: route([-64, 30], [-48, 12]) },
      { id: 'fortaleza-lisbon', a: 'fortaleza', b: 'lisbon', name: 'EllaLink cable', ms: 30, kind: 'cable', via: route([-30, 12], [-20, 30]) },
      { id: 'lisbon-london', a: 'lisbon', b: 'london', name: 'Tata TGN–Western Europe cable', ms: 10, kind: 'cable', via: route([-12, 43], [-8, 49]) },
      { id: 'lisbon-marseille', a: 'lisbon', b: 'marseille', name: '2Africa cable', ms: 11, kind: 'cable', via: route([-6, 35.6], [1, 37]) },
      { id: 'london-geneva', a: 'london', b: 'geneva', name: 'Land fiber through France', ms: 5, kind: 'land' },
      { id: 'geneva-marseille', a: 'geneva', b: 'marseille', name: 'Rhône valley land fiber', ms: 3, kind: 'land' },
      {
        id: 'marseille-mumbai', a: 'marseille', b: 'mumbai', name: 'SEA-ME-WE 4 cable, Suez section', ms: 50, kind: 'cable',
        via: route([14, 36.5], [28, 33], [33, 29], [40, 18], [46, 12], [58, 15]),
      },
      { id: 'mumbai-singapore', a: 'mumbai', b: 'singapore', name: 'SEA-ME-WE 4 cable, Indian Ocean section', ms: 28, kind: 'cable', via: route([74, 8], [82, 4], [95, 6]) },
      { id: 'singapore-tokyo', a: 'singapore', b: 'tokyo', name: 'Southeast Asia–Japan Cable', ms: 33, kind: 'cable', via: route([109, 8], [118, 19], [130, 28]) },
      { id: 'tokyo-sv', a: 'tokyo', b: 'sv', name: 'Pacific Crossing-1 cable', ms: 45, kind: 'cable', via: route([152, 41], null, [-132, 41]) },
    ],
  },
};

/** One color per packet. The number on each packet identifies it without color. */
export const PACKET_COLORS = [GOLD, CYAN, GREEN, ORANGE, '#C084FC', '#FF8FB1'];

/** Splits a message into exactly six packets, padding short messages with control codes. */
export function splitMessage(message: string): string[] {
  const chars = Array.from(message);
  if (chars.length < 6) {
    return Array.from({ length: 6 }, (_, i) => chars[i] ?? (i === chars.length ? '↵' : '∅'));
  }
  return Array.from({ length: 6 }, (_, i) =>
    chars.slice(Math.round((i * chars.length) / 6), Math.round(((i + 1) * chars.length) / 6)).join('')
  );
}

type PacketKind = 'SYN' | 'SYN-ACK' | 'DATA' | 'ACK';

interface Packet {
  id: number;
  kind: PacketKind;
  /** 0–5 for data and its acknowledgment. */
  seq: number;
  to: string;
  node: string;
  /** Set while the packet travels along a link. */
  hop: { link: NetworkLink; from: string; to: string; progress: number; seconds: number; dropAt: number } | null;
  wait: number;
  stranded: number;
}

export interface NetworkSnapshot {
  phase: 'idle' | 'connecting' | 'sending' | 'complete' | 'incomplete' | 'unreachable';
  /** For each packet: the order in which it arrived, or null. */
  arrivals: (number | null)[];
  sends: number[];
  lost: number;
  down: string[];
  route: string[] | null;
  routeMs: number;
  log: { id: number; text: string; tone: 'info' | 'good' | 'bad' }[];
}

export interface NetworkSettings {
  from: string;
  to: string;
  /** Handshake, acknowledgments, and retransmission. */
  reliable: boolean;
  /** Chance of losing a packet on its way from one end to the other. */
  loss: number;
}

/** Animation time for a hop. Real hops take milliseconds, so short ones are slowed the most. */
const hopSeconds = (ms: number) => 0.38 + Math.sqrt(ms) * 0.055;

/** Packet network with live topology changes. The canvas calls `step` once per frame. */
export class NetworkSimulation {
  readonly topology: NetworkTopology;
  packets: Packet[] = [];
  bursts: { link: NetworkLink; from: string; progress: number; age: number }[] = [];
  readonly down = new Set<string>();
  private settings: NetworkSettings;
  private listeners = new Set<() => void>();
  private snapshot: NetworkSnapshot;
  private phase: NetworkSnapshot['phase'] = 'idle';
  private arrivals: (number | null)[] = Array(6).fill(null);
  private acked: boolean[] = Array(6).fill(false);
  private sends: number[] = Array(6).fill(0);
  private timers: number[] = Array(6).fill(Infinity);
  private synTimer = Infinity;
  private synTries = 0;
  private synSeen = false;
  private sendQueue: { seq: number; delay: number }[] = [];
  private lost = 0;
  private nextId = 1;
  private nextLogId = 1;
  private log: NetworkSnapshot['log'] = [];
  private stalled = 0;
  private resumePhase: NetworkSnapshot['phase'] = 'sending';

  constructor(topology: NetworkTopology, settings: NetworkSettings) {
    this.topology = topology;
    this.settings = settings;
    this.snapshot = this.capture();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  getSnapshot = () => this.snapshot;

  private capture(): NetworkSnapshot {
    const path = this.findRoute(this.settings.from, this.settings.to);
    return {
      phase: this.phase,
      arrivals: [...this.arrivals],
      sends: [...this.sends],
      lost: this.lost,
      down: [...this.down],
      route: path?.nodes ?? null,
      routeMs: path?.ms ?? 0,
      log: this.log,
    };
  }
  private emit() {
    this.snapshot = this.capture();
    this.listeners.forEach((listener) => listener());
  }
  private note(text: string, tone: 'info' | 'good' | 'bad' = 'info') {
    this.log = [{ id: this.nextLogId++, text, tone }, ...this.log].slice(0, 6);
  }
  nameOf(id: string) {
    return this.topology.nodes.find((n) => n.id === id)?.name ?? id;
  }
  private isUp(link: NetworkLink) {
    return !this.down.has(link.id) && !this.down.has(link.a) && !this.down.has(link.b);
  }

  /** Dijkstra's shortest path by delay, over the links and nodes that still work. */
  findRoute(from: string, to: string): { nodes: string[]; links: NetworkLink[]; ms: number } | null {
    if (this.down.has(from) || this.down.has(to)) return null;
    const best = new Map<string, number>([[from, 0]]);
    const via = new Map<string, NetworkLink>();
    const open = new Set(this.topology.nodes.map((n) => n.id));
    while (open.size > 0) {
      let node: string | null = null;
      for (const id of open) {
        if (best.has(id) && (node === null || best.get(id)! < best.get(node)!)) node = id;
      }
      if (node === null) return null;
      if (node === to) break;
      open.delete(node);
      for (const link of this.topology.links) {
        if (!this.isUp(link) || (link.a !== node && link.b !== node)) continue;
        const other = link.a === node ? link.b : link.a;
        const ms = best.get(node)! + link.ms;
        if (open.has(other) && ms < (best.get(other) ?? Infinity)) {
          best.set(other, ms);
          via.set(other, link);
        }
      }
    }
    const nodes = [to];
    const links: NetworkLink[] = [];
    while (nodes[0] !== from) {
      const link = via.get(nodes[0]);
      if (!link) return null;
      links.unshift(link);
      nodes.unshift(link.a === nodes[0] ? link.b : link.a);
    }
    return { nodes, links, ms: best.get(to)! };
  }

  configure(settings: NetworkSettings) {
    const restart =
      settings.from !== this.settings.from ||
      settings.to !== this.settings.to ||
      settings.reliable !== this.settings.reliable;
    this.settings = settings;
    if (restart) this.clear();
    this.emit();
  }

  private clear() {
    this.packets = [];
    this.bursts = [];
    this.sendQueue = [];
    this.phase = 'idle';
    this.arrivals = Array(6).fill(null);
    this.acked = Array(6).fill(false);
    this.sends = Array(6).fill(0);
    this.timers = Array(6).fill(Infinity);
    this.synTimer = Infinity;
    this.synTries = 0;
    this.synSeen = false;
    this.lost = 0;
    this.stalled = 0;
    this.log = [];
  }

  transmit() {
    this.clear();
    const { from, to, reliable } = this.settings;
    if (reliable) {
      this.phase = 'connecting';
      this.note(`${this.nameOf(from)} sends SYN to open a connection`);
      this.sendSyn();
    } else {
      this.phase = 'sending';
      this.note('Six packets leave with no handshake and no safety net');
      this.queueData();
    }
    if (!this.findRoute(from, to)) this.note(`No path to ${this.nameOf(to)}. Packets wait for a repair`, 'bad');
    this.emit();
  }

  private launch(kind: PacketKind, seq: number, from: string, to: string) {
    this.packets.push({ id: this.nextId++, kind, seq, to, node: from, hop: null, wait: 0, stranded: 0 });
  }
  /** Spreads the loss over the path, so a long path isn't punished for its extra hops. */
  private lossPerHop() {
    if (this.settings.loss === 0) return 0;
    const hops = this.findRoute(this.settings.from, this.settings.to)?.links.length ?? 1;
    return 1 - (1 - this.settings.loss) ** (1 / hops);
  }
  private timeout(tries: number) {
    const path = this.findRoute(this.settings.from, this.settings.to);
    const oneWay = path ? path.links.reduce((sum, link) => sum + hopSeconds(link.ms), 0) : 4;
    return (oneWay * 2 + 0.8) * Math.min(2, 1.2 ** (tries - 1));
  }
  private sendSyn() {
    this.synTries++;
    this.launch('SYN', 0, this.settings.from, this.settings.to);
    this.synTimer = this.timeout(this.synTries);
  }
  private queueData() {
    this.sendQueue = Array.from({ length: 6 }, (_, seq) => ({ seq, delay: seq * 0.42 }));
  }
  private sendData(seq: number) {
    this.sends[seq]++;
    this.launch('DATA', seq, this.settings.from, this.settings.to);
    this.timers[seq] = this.settings.reliable ? this.timeout(this.sends[seq]) : Infinity;
  }

  /** Cuts or repairs a link or node. Returns true if it is now out of service. */
  toggle(id: string): boolean {
    const link = this.topology.links.find((l) => l.id === id);
    const name = link ? link.name : this.nameOf(id);
    if (this.down.has(id)) {
      this.down.delete(id);
      this.note(`Repaired: ${name}`, 'good');
      this.emit();
      return false;
    }
    this.down.add(id);
    this.note(link ? `Cut: ${name}` : `${name} is offline`, 'bad');
    let hit = 0;
    for (const packet of [...this.packets]) {
      if (packet.hop && !this.isUp(packet.hop.link)) {
        this.drop(packet, true);
        hit++;
      } else if (!packet.hop && packet.node === id) {
        this.lost++;
        this.packets = this.packets.filter((p) => p !== packet);
        hit++;
      }
    }
    if (hit > 0) {
      this.note(
        this.topology.hopByHopRecovery
          ? `${hit} in flight lost. The last switch kept copies and reroutes them`
          : this.settings.reliable
            ? `${hit} in flight lost. The sender will notice and resend`
            : `${hit} in flight lost for good`,
        'bad'
      );
    }
    const path = this.findRoute(this.settings.from, this.settings.to);
    if (!path) this.note(`${this.nameOf(this.settings.to)} is cut off`, 'bad');
    else if (hit > 0) this.note(`New path: ${path.nodes.map((n) => this.nameOf(n)).join(' → ')}`, 'good');
    this.emit();
    return true;
  }

  repairAll() {
    if (this.down.size === 0) return;
    this.down.clear();
    this.note('All links repaired', 'good');
    this.emit();
  }

  /** Cuts the first link on the path in use. */
  cutBusyLink() {
    const flying = this.packets.find((p) => p.hop && p.kind === 'DATA')?.hop?.link;
    const path = this.findRoute(this.settings.from, this.settings.to);
    const target = flying ?? path?.links[Math.floor(path.links.length / 2)];
    if (target) this.toggle(target.id);
  }

  /** Paul Baran's question: how much random damage can a mesh absorb? */
  randomDamage(count: number) {
    const standing = this.topology.links.filter((l) => !this.down.has(l.id));
    for (let i = 0; i < count && standing.length > 0; i++) {
      const [link] = standing.splice(Math.floor(Math.random() * standing.length), 1);
      this.toggle(link.id);
    }
  }

  private drop(packet: Packet, cut: boolean) {
    const { hop } = packet;
    if (!hop) return;
    this.lost++;
    this.bursts.push({ link: hop.link, from: hop.from, progress: hop.progress, age: 0 });
    if (cut && this.topology.hopByHopRecovery && !this.down.has(hop.from)) {
      packet.node = hop.from;
      packet.hop = null;
      packet.wait = 0.7;
      return;
    }
    this.packets = this.packets.filter((p) => p !== packet);
  }

  private arrive(packet: Packet) {
    this.packets = this.packets.filter((p) => p !== packet);
    const { from, to, reliable } = this.settings;
    if (packet.kind === 'SYN') {
      if (!this.synSeen) this.note(`${this.nameOf(to)} answers SYN-ACK`);
      this.synSeen = true;
      this.launch('SYN-ACK', 0, to, from);
    } else if (packet.kind === 'SYN-ACK') {
      if (this.phase !== 'connecting') return;
      this.synTimer = Infinity;
      this.phase = 'sending';
      this.note('Connection open. Six numbered packets leave', 'good');
      this.queueData();
    } else if (packet.kind === 'DATA') {
      if (this.arrivals[packet.seq] === null) {
        this.arrivals[packet.seq] = this.arrivals.filter((a) => a !== null).length + 1;
        const expected = this.arrivals.slice(0, packet.seq).every((a) => a !== null);
        if (!expected) this.note(`Packet ${packet.seq + 1} is early. The buffer holds its place`);
      }
      if (reliable) this.launch('ACK', packet.seq, to, from);
      if (this.arrivals.every((a) => a !== null) && this.phase === 'sending') {
        this.phase = 'complete';
        this.note('All six packets are back in order', 'good');
      }
    } else {
      this.acked[packet.seq] = true;
      this.timers[packet.seq] = Infinity;
    }
    this.emit();
  }

  step(dt: number) {
    if (dt <= 0) return;
    for (const burst of this.bursts) burst.age += dt;
    this.bursts = this.bursts.filter((b) => b.age < 0.9);

    for (const item of this.sendQueue) item.delay -= dt;
    const due = this.sendQueue.filter((item) => item.delay <= 0);
    if (due.length > 0) {
      this.sendQueue = this.sendQueue.filter((item) => item.delay > 0);
      due.forEach((item) => this.sendData(item.seq));
      this.emit();
    }

    if (this.settings.reliable && (this.phase === 'connecting' || this.phase === 'sending')) {
      const connected = this.findRoute(this.settings.from, this.settings.to) !== null;
      if (this.phase === 'connecting') {
        this.synTimer -= dt;
        const underway = this.packets.some((p) => p.kind === 'SYN' || p.kind === 'SYN-ACK');
        if (this.synTimer <= 0 && connected && !underway) {
          this.note('No answer in time. SYN goes out again', 'bad');
          this.sendSyn();
          this.emit();
        }
      }
      for (let seq = 0; seq < 6; seq++) {
        this.timers[seq] -= dt;
        if (this.timers[seq] <= 0 && !this.acked[seq] && connected) {
          // Skip a retry while the packet or its ACK is still on the way.
          const underway = this.packets.some((p) => (p.kind === 'DATA' || p.kind === 'ACK') && p.seq === seq);
          if (underway) this.timers[seq] = 0.6;
          else {
            this.note(`No ACK for packet ${seq + 1}. ${this.nameOf(this.settings.from)} sends it again`, 'bad');
            this.sendData(seq);
            this.emit();
          }
        }
      }
    }

    for (const packet of [...this.packets]) {
      if (packet.hop) {
        packet.hop.progress += dt / packet.hop.seconds;
        if (packet.hop.progress >= packet.hop.dropAt) {
          this.drop(packet, false);
          if (packet.kind === 'DATA') this.note(`Packet ${packet.seq + 1} lost to noise`, 'bad');
          this.emit();
        } else if (packet.hop.progress >= 1) {
          packet.node = packet.hop.to;
          packet.hop = null;
          if (packet.node === packet.to) this.arrive(packet);
        }
        continue;
      }
      if (packet.wait > 0) {
        packet.wait -= dt;
        continue;
      }
      // Each node picks the next hop from the network as it is now.
      const link = this.findRoute(packet.node, packet.to)?.links[0];
      if (!link) {
        packet.stranded += dt;
        continue;
      }
      packet.stranded = 0;
      const lost = Math.random() < this.lossPerHop();
      packet.hop = {
        link,
        from: packet.node,
        to: link.a === packet.node ? link.b : link.a,
        progress: 0,
        seconds: hopSeconds(link.ms),
        dropAt: lost ? 0.3 + Math.random() * 0.4 : Infinity,
      };
    }

    // Without TCP nobody notices a missing packet, so the transfer ends with a gap.
    const quiet = this.packets.length === 0 && this.sendQueue.length === 0;
    if (!this.settings.reliable && this.phase === 'sending') {
      this.stalled = quiet ? this.stalled + dt : 0;
      if (this.stalled > 0.6) {
        this.phase = 'incomplete';
        const got = this.arrivals.filter((a) => a !== null).length;
        this.note(`Only ${got} of 6 packets arrived. Nobody asks for the rest`, 'bad');
        this.emit();
      }
    }
    const allStranded = this.packets.length > 0 && this.packets.every((p) => p.stranded > 2);
    if (allStranded && (this.phase === 'sending' || this.phase === 'connecting')) {
      this.resumePhase = this.phase;
      this.phase = 'unreachable';
      this.emit();
    } else if (this.phase === 'unreachable' && !allStranded) {
      this.phase = this.resumePhase;
      this.emit();
    }
  }
}

/** Screen geometry of a link: one polyline, or two when it crosses the edge of the map. */
interface LinkShape {
  link: NetworkLink;
  runs: { x: number; y: number }[][];
  length: number;
}

function buildLinkShapes(topology: NetworkTopology, place: (x: number, y: number) => { x: number; y: number }) {
  const nodes = new Map(topology.nodes.map((n) => [n.id, n]));
  return topology.links.map((link): LinkShape => {
    const a = nodes.get(link.a)!;
    const b = nodes.get(link.b)!;
    const runs: { x: number; y: number }[][] = [[]];
    for (const point of [[a.x, a.y] as [number, number], ...(link.via ?? []), [b.x, b.y] as [number, number]]) {
      if (point === null) runs.push([]);
      else runs[runs.length - 1].push(place(point[0], point[1]));
    }
    const smooth = runs.map((run) => {
      if (run.length < 3) return run;
      const out: { x: number; y: number }[] = [];
      for (let i = 0; i < run.length - 1; i++) {
        const p0 = run[Math.max(0, i - 1)];
        const p1 = run[i];
        const p2 = run[i + 1];
        const p3 = run[Math.min(run.length - 1, i + 2)];
        for (let k = 0; k < 10; k++) {
          const t = k / 10;
          const spline = (q0: number, q1: number, q2: number, q3: number) =>
            0.5 * (2 * q1 + (q2 - q0) * t + (2 * q0 - 5 * q1 + 4 * q2 - q3) * t * t + (3 * q1 - q0 - 3 * q2 + q3) * t ** 3);
          out.push({ x: spline(p0.x, p1.x, p2.x, p3.x), y: spline(p0.y, p1.y, p2.y, p3.y) });
        }
      }
      out.push(run[run.length - 1]);
      return out;
    });
    let length = 0;
    for (const run of smooth) {
      for (let i = 1; i < run.length; i++) length += Math.hypot(run[i].x - run[i - 1].x, run[i].y - run[i - 1].y);
    }
    return { link, runs: smooth, length };
  });
}

function pointOnLink(shape: LinkShape, from: string, progress: number) {
  let remaining = (from === shape.link.a ? progress : 1 - progress) * shape.length;
  let last = shape.runs[0][0];
  for (const run of shape.runs) {
    last = run[0];
    for (let i = 1; i < run.length; i++) {
      const step = Math.hypot(run[i].x - run[i - 1].x, run[i].y - run[i - 1].y);
      if (remaining <= step) {
        const t = step === 0 ? 0 : remaining / step;
        return { x: lerp(run[i - 1].x, run[i].x, t), y: lerp(run[i - 1].y, run[i].y, t) };
      }
      remaining -= step;
      last = run[i];
    }
  }
  return last;
}

function distanceToSegment(px: number, py: number, a: { x: number; y: number }, b: { x: number; y: number }) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = clamp(((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - a.x - dx * t, py - a.y - dy * t);
}

interface NetworkLabCanvasProps {
  active: boolean;
  simulation: NetworkSimulation;
  from: string;
  to: string;
}

export const NetworkLabCanvas: React.FC<NetworkLabCanvasProps> = ({ active, simulation, from, to }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hovered = useRef<string | null>(null);
  const layout = useRef<{ key: string; shapes: LinkShape[]; nodes: Map<string, { x: number; y: number }> }>();
  const { topology } = simulation;

  const getLayout = (w: number, h: number) => {
    const key = `${topology.id}:${w}x${h}`;
    if (layout.current?.key !== key) {
      const isMap = topology.id === 'subsea';
      const padX = isMap ? 0 : 26;
      const top = isMap ? 0 : 30;
      const place = (x: number, y: number) => ({
        x: padX + x * (w - padX * 2),
        y: top + y * (h - top - (isMap ? 0 : 34)),
      });
      layout.current = {
        key,
        shapes: buildLinkShapes(topology, place),
        nodes: new Map(topology.nodes.map((n) => [n.id, place(n.x, n.y)])),
      };
    }
    return layout.current;
  };

  /** Finds the node or link under a pointer, in CSS pixels. */
  const hitTest = (e: React.MouseEvent<HTMLCanvasElement>, reach: number) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - e.currentTarget.clientLeft;
    const y = e.clientY - rect.top - e.currentTarget.clientTop;
    const { shapes, nodes } = getLayout(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    let best: { id: string; distance: number } | null = null;
    for (const [id, p] of nodes) {
      const distance = Math.hypot(x - p.x, y - p.y);
      if (distance < 13 && (!best || distance < best.distance)) best = { id, distance };
    }
    if (best) return best.id;
    for (const shape of shapes) {
      for (const run of shape.runs) {
        for (let i = 1; i < run.length; i++) {
          const distance = distanceToSegment(x, y, run[i - 1], run[i]);
          if (distance < reach && (!best || distance < best.distance)) best = { id: shape.link.id, distance };
        }
      }
    }
    return best?.id ?? null;
  };

  useCanvasLoop(
    canvasRef,
    (ctx, w, h, dt, elapsed) => {
      simulation.step(dt);
      const { shapes, nodes } = getLayout(w, h);
      const { down, packets, bursts } = simulation;

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#071529');
      bg.addColorStop(1, '#040A15');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      if (topology.id === 'subsea') {
        ctx.fillStyle = '#12283A';
        ctx.strokeStyle = 'rgba(122, 176, 196, 0.28)';
        ctx.lineWidth = 0.8;
        for (const coast of COASTLINES) {
          ctx.beginPath();
          coast.forEach(([lon, lat], i) => {
            const [x, y] = onMap(lon, lat);
            if (i === 0) ctx.moveTo(x * w, y * h);
            else ctx.lineTo(x * w, y * h);
          });
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = 'rgba(92, 225, 230, 0.11)';
        for (let x = 14; x < w; x += 26) for (let y = 14; y < h; y += 26) ctx.fillRect(x, y, 1.4, 1.4);
        ctx.fillStyle = 'rgba(232, 223, 202, 0.5)';
        ctx.font = `500 11px ${SANS}`;
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';
        ctx.fillText('California', 10, h - 8);
        ctx.textAlign = 'center';
        ctx.fillText('East Coast', w * 0.66, h - 8);
        ctx.textAlign = 'right';
        ctx.fillText('Europe', w - 10, h - 8);
      }

      const path = simulation.findRoute(from, to);
      const onRoute = new Set(path?.links.map((l) => l.id));
      const isBroken = (link: NetworkLink) => down.has(link.id) || down.has(link.a) || down.has(link.b);

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const shape of shapes) {
        const { link } = shape;
        const broken = isBroken(link);
        const active_ = onRoute.has(link.id);
        const hot = hovered.current === link.id;
        for (const run of shape.runs) {
          ctx.beginPath();
          run.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          if (active_ || hot) {
            ctx.strokeStyle = hot ? 'rgba(255, 255, 255, 0.22)' : 'rgba(52, 211, 153, 0.18)';
            ctx.lineWidth = hot ? 12 : 9;
            ctx.stroke();
          }
          ctx.strokeStyle = broken
            ? 'rgba(255, 107, 107, 0.55)'
            : active_
              ? GREEN
              : link.kind === 'land'
                ? 'rgba(232, 223, 202, 0.5)'
                : 'rgba(92, 225, 230, 0.55)';
          ctx.lineWidth = active_ ? 2.6 : 1.8;
          ctx.setLineDash(broken ? [2, 7] : link.kind === 'satellite' ? [7, 5] : []);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (down.has(link.id)) {
          const mid = pointOnLink(shape, link.a, 0.5);
          ctx.fillStyle = '#2A0F16';
          ctx.strokeStyle = CORAL;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(mid.x, mid.y, 9, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(mid.x - 3.6, mid.y - 3.6);
          ctx.lineTo(mid.x + 3.6, mid.y + 3.6);
          ctx.moveTo(mid.x + 3.6, mid.y - 3.6);
          ctx.lineTo(mid.x - 3.6, mid.y + 3.6);
          ctx.stroke();
        }
        if (link.kind === 'satellite') {
          // The path peaks where the satellite hangs.
          const peak = shape.runs[0].reduce((top, p) => (p.y < top.y ? p : top));
          ctx.save();
          ctx.translate(peak.x, peak.y);
          ctx.rotate(-0.35);
          ctx.fillStyle = CYAN;
          ctx.fillRect(-15, -3, 9, 6);
          ctx.fillRect(6, -3, 9, 6);
          ctx.fillStyle = '#F5F2EA';
          ctx.fillRect(-4, -5, 8, 10);
          ctx.restore();
        }
      }

      for (const node of topology.nodes) {
        const p = nodes.get(node.id)!;
        const off = down.has(node.id);
        const end = node.id === from || node.id === to;
        const color = off ? CORAL : node.id === from ? GOLD : node.id === to ? GREEN : CYAN;
        if (end && !off) {
          ctx.strokeStyle = `${color}88`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 11 + Math.sin(elapsed * 3) * 1.5, 0, TAU);
          ctx.stroke();
        }
        ctx.fillStyle = off ? '#2A0F16' : '#0A1A2E';
        ctx.strokeStyle = hovered.current === node.id ? '#FFFFFF' : color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        if (topology.id === 'arpanet') ctx.roundRect(p.x - 7, p.y - 7, 14, 14, 3);
        else ctx.arc(p.x, p.y, 6, 0, TAU);
        ctx.fill();
        ctx.stroke();

        ctx.font = `600 ${w < 480 ? 11 : 12}px ${SANS}`;
        ctx.textBaseline = 'middle';
        const gap = end ? 17 : 13;
        const dx = node.label === 'left' ? -gap : node.label === 'right' ? gap : 0;
        const dy = node.label === 'top' ? -gap - 5 : node.label === 'bottom' ? gap + 6 : 0;
        ctx.textAlign = dx === 0 ? 'center' : dx < 0 ? 'right' : 'left';
        const half = ctx.measureText(node.name).width / 2;
        const tx = dx === 0 ? clamp(p.x, half + 5, w - half - 5) : p.x + dx;
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(4, 10, 21, 0.9)';
        ctx.strokeText(node.name, tx, p.y + dy);
        ctx.fillStyle = off ? CORAL : '#F5EFE0';
        ctx.fillText(node.name, tx, p.y + dy);
      }

      for (const burst of bursts) {
        const shape = shapes.find((s) => s.link === burst.link)!;
        const p = pointOnLink(shape, burst.from, burst.progress);
        const age = burst.age / 0.9;
        ctx.strokeStyle = `rgba(255, 107, 107, ${1 - age})`;
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * TAU;
          ctx.beginPath();
          ctx.moveTo(p.x + Math.cos(angle) * (4 + age * 12), p.y + Math.sin(angle) * (4 + age * 12));
          ctx.lineTo(p.x + Math.cos(angle) * (8 + age * 20), p.y + Math.sin(angle) * (8 + age * 20));
          ctx.stroke();
        }
      }

      const waiting = new Map<string, number>();
      for (const packet of packets) {
        const shape = packet.hop && shapes.find((s) => s.link === packet.hop!.link);
        let p: { x: number; y: number };
        if (packet.hop && shape) p = pointOnLink(shape, packet.hop.from, packet.hop.progress);
        else {
          // Packets that wait for a path queue beside their node.
          const place = waiting.get(packet.node) ?? 0;
          waiting.set(packet.node, place + 1);
          const base = nodes.get(packet.node)!;
          p = { x: clamp(base.x + (place - 2.5) * 15, 10, w - 10), y: base.y - 20 };
        }
        if (packet.kind === 'DATA') {
          const color = PACKET_COLORS[packet.seq];
          ctx.save();
          ctx.shadowColor = color;
          ctx.shadowBlur = 10;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.roundRect(p.x - 9, p.y - 7.5, 18, 15, 4);
          ctx.fill();
          ctx.restore();
          ctx.fillStyle = '#08101E';
          ctx.font = `800 11px ${SANS}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(packet.seq + 1), p.x, p.y + 0.5);
        } else if (packet.kind === 'ACK') {
          ctx.fillStyle = PACKET_COLORS[packet.seq];
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.4, 0, TAU);
          ctx.fill();
        } else drawLabel(ctx, packet.kind, p.x, p.y, INK, 'center', 10);
      }

      const hoverLink = topology.links.find((l) => l.id === hovered.current);
      if (hoverLink) {
        drawLabel(
          ctx,
          `${hoverLink.name}, ~${hoverLink.ms} ms. Click to ${down.has(hoverLink.id) ? 'repair' : 'cut'}`,
          w / 2,
          h - 20,
          down.has(hoverLink.id) ? CORAL : INK,
          'center',
          12
        );
      }
    },
    active
  );

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Network map with animated packets. Select a link to cut or repair it. The same controls are in the link list below."
      onClick={(e) => {
        const id = hitTest(e, 14);
        if (id) simulation.toggle(id);
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        hovered.current = hitTest(e, 9);
        e.currentTarget.style.cursor = hovered.current ? 'pointer' : 'default';
      }}
      onPointerLeave={() => {
        hovered.current = null;
      }}
      className="block h-[320px] w-full touch-manipulation rounded-xl border border-white/10 bg-[#040A15] sm:h-[380px] lg:h-[430px]"
    />
  );
};

/* ==========================================================================
 * LAB 3: SELF-ATTENTION
 * ======================================================================== */

export type AttentionHeadId = 'reference' | 'motion' | 'next';

/** Width of the query and key vectors. */
export const KEY_DIMENSION = 8;

type SparseVector = Partial<Record<number, number>>;

interface TeachingToken {
  text: string;
  /** Query and key vectors for the reference head, then for the motion head. */
  reference: [query: SparseVector, key: SparseVector];
  motion: [query: SparseVector, key: SparseVector];
  /** How much the next-word head cares about this word. */
  content: number;
  /** Hand-set scores for the word that follows: "word:score|word:score". */
  next: string;
}

export interface TeachingSentence {
  id: string;
  title: string;
  tokens: TeachingToken[];
  /** Token to select first in each head. */
  start: Record<AttentionHeadId, number>;
}

/**
 * Reference head features: 0 person, 1 main place or idea, 2 second place, 3 country or
 * company, 4 time, 5 competition, 6 action, 7 resting place.
 * Motion head features: 0 mover, 1 origin, 2 destination, 3 vehicle, 4 order, 5 cause,
 * 6 result, 7 resting place.
 *
 * Words with nothing to look up send their query to feature 7, which the first word and the
 * period answer. Trained models do the same: many heads park attention on such tokens.
 */
const REST: SparseVector = { 7: 2.9 };
const token = (
  text: string,
  content: number,
  next: string,
  reference: [SparseVector, SparseVector] = [REST, {}],
  motion: [SparseVector, SparseVector] = [REST, {}]
): TeachingToken => ({ text, content, next, reference, motion });

export const TEACHING_SENTENCES: TeachingSentence[] = [
  {
    id: 'cortes',
    title: 'Cortés, 1519',
    start: { reference: 15, motion: 3, next: 10 },
    tokens: [
      token('In', 0.3, '1519:1.6|1492:2.4|the:3.1|a:2.0|his:1.1', [{ 4: 3.2 }, { 7: 1.6 }], [REST, { 7: 1.6 }]),
      token('1519', 1.4, ',:3.4|Cortés:2.6|Magellan:2.1|Spanish:1.8|the:1.6', [{ 6: 3, 4: 1 }, { 4: 3.2 }], [{ 4: 1.6, 0: 1 }, { 4: 1.6 }]),
      token('Cortés', 1.7, 'sailed:2.9|landed:2.7|left:2.2|and:1.6|reached:1.4', [{ 0: 2.2, 6: 2.4 }, { 0: 3.4 }], [{ 2: 2.4, 1: 1.6 }, { 0: 3 }]),
      token('sailed', 1.6, 'from:3.6|to:2.8|west:2.0|with:1.7|for:1.3', [{ 0: 3.6 }, { 6: 2.4 }], [{ 1: 3.3, 2: 2.9 }, { 4: 2.8, 0: 0.6 }]),
      token('from', 0.5, 'Cuba:4.0|Spain:2.4|Santiago:1.9|Havana:1.8|the:1.4', [{ 2: 2.4 }, {}], [{ 1: 3.6 }, {}]),
      token('Cuba', 1.5, 'to:3.8|with:2.4|toward:2.0|and:1.7|in:1.1', [{ 2: 2.6 }, { 2: 2.6 }], [{ 2: 2.6, 0: 1.6 }, { 1: 3.6 }]),
      token('to', 0.5, 'Mexico:3.0|the:2.8|Veracruz:2.4|Yucatán:2.2|Cozumel:1.5', [{ 2: 2.6 }, {}], [{ 2: 3 }, {}]),
      token('Veracruz', 1.5, ',:3.0|and:2.7|before:2.1|with:1.6|.:1.5', [{ 2: 2.6, 3: 1.6 }, { 2: 2.8 }], [{ 1: 3, 2: 1.4 }, { 2: 3.2 }]),
      token('before', 0.8, 'marching:3.2|the:2.0|advancing:1.9|scuttling:1.7|heading:1.5', [{ 4: 2.6 }, {}], [{ 4: 3.4 }, {}]),
      token('marching', 1.6, 'inland:3.3|to:2.9|on:2.6|west:1.7|toward:1.6', [{ 0: 3.6 }, { 6: 2.4 }], [{ 2: 2.2, 6: 3 }, { 4: 2.8 }]),
      token('to', 0.5, 'Tenochtitlan:4.2|the:2.5|Tlaxcala:2.3|Mexico:1.6|Cholula:1.4', [{ 1: 2.8 }, {}], [{ 6: 3.4 }, {}]),
      token('Tenochtitlan', 1.9, '.:3.2|,:3.0|and:1.9|with:1.4|because:1.0', [{ 1: 3 }, { 1: 3.6 }], [{ 2: 2, 5: 2.4 }, { 2: 2.4, 6: 3.6 }]),
      token(',', 0.2, 'the:3.0|where:2.7|because:1.6|which:1.6|and:1.4'),
      token('because', 0.9, 'he:2.9|the:2.8|it:2.3|Moctezuma:1.7|gold:1.0', [REST, {}], [{ 5: 3.4 }, { 5: 0.8 }]),
      token('the', 0.4, 'city:2.9|Aztec:2.6|island:2.1|capital:2.0|emperor:1.6', [{ 1: 2.6 }, {}]),
      token('island', 1.4, 'city:3.6|capital:3.3|was:1.9|controlled:1.2|fortress:1.0', [{ 1: 3.8 }, { 1: 1.9 }], [{ 6: 2.8 }, { 5: 1 }]),
      token('capital', 1.6, 'controlled:2.8|was:2.7|commanded:2.2|ruled:2.0|held:1.6', [{ 1: 3.8 }, { 1: 2.2 }], [{ 6: 3 }, { 5: 1.8 }]),
      token('commanded', 1.3, 'the:3.4|Mexico:2.2|tribute:2.1|a:1.9|central:1.5', [{ 1: 2.8, 3: 2 }, { 6: 1.6 }], [{ 5: 2.6 }, { 5: 3 }]),
      token('Mexico', 1.4, '.:4.1|and:2.0|’s:1.9|,:1.6|City:1.2', [{ 1: 2.6, 3: 1.6 }, { 3: 3, 1: 0.8 }], [{ 6: 2.6 }, { 5: 1.4 }]),
      token('.', 0.2, 'The:2.9|He:2.4|It:2.0|Cortés:1.8|In:1.6', [REST, { 7: 3.2 }], [REST, { 7: 3.2 }]),
    ],
  },
  {
    id: 'vaswani',
    title: 'Attention, 2017',
    start: { reference: 6, motion: 6, next: 9 },
    tokens: [
      token('Vaswani', 1.6, 'and:3.2|et:3.0|’s:2.0|introduced:1.4|proposed:1.3', [{ 3: 2.6, 1: 1.6 }, { 0: 3.2, 7: 1.2 }], [{ 2: 2.6 }, { 0: 3, 7: 1.2 }]),
      token('introduced', 1.4, 'the:3.4|a:2.6|attention:1.8|self-attention:1.6|an:1.2', [{ 0: 3.6 }, { 6: 2.2 }], [{ 0: 2.6, 2: 2.6 }, { 4: 2.6 }]),
      token('self-attention', 1.9, 'in:2.8|as:2.5|to:2.2|at:1.6|,:1.5', [{ 1: 3 }, { 1: 3.6 }], [{ 6: 3 }, { 2: 3, 5: 3.4 }]),
      token('at', 0.4, 'Google:4.1|the:2.3|scale:1.6|a:1.2|NeurIPS:1.1', [{ 3: 3.4 }, {}], [{ 1: 2.8 }, {}]),
      token('Google', 1.5, 'in:3.0|,:2.4|Brain:2.2|so:1.5|and:1.4', [{ 0: 3 }, { 3: 3.4 }], [{ 0: 2.6 }, { 1: 3 }]),
      token('so', 0.8, 'that:3.6|the:2.0|models:1.9|transformers:1.5|it:1.3', [REST, {}], [{ 5: 3.4 }, { 5: 0.8 }]),
      token('transformers', 1.8, 'could:3.4|can:2.4|would:1.8|learn:1.2|might:0.9', [{ 1: 3.8 }, { 1: 2.1 }], [{ 5: 3.2, 6: 1.6 }, { 0: 2.6 }]),
      token('could', 0.7, 'process:2.9|learn:2.3|connect:2.0|read:1.9|be:1.7', [{ 1: 2.4 }, {}], [{ 6: 2.4 }, {}]),
      token('connect', 1.6, 'words:2.8|distant:2.5|the:1.9|every:1.8|tokens:1.7', [{ 1: 3.2 }, { 6: 2.4 }], [{ 3: 3, 6: 2.4 }, { 6: 3 }]),
      token('distant', 1.3, 'words:3.6|tokens:2.8|parts:2.0|positions:1.6|ideas:0.9', [{ 2: 3.2 }, { 2: 1.8 }], [{ 6: 3 }, { 3: 1.8 }]),
      token('words', 1.6, 'in:2.9|without:2.4|directly:2.2|and:1.5|across:1.4', [{ 2: 3 }, { 2: 3.2 }], [{ 6: 3 }, { 3: 3 }]),
      token('in', 0.4, 'parallel:3.7|a:2.7|the:2.0|one:1.9|text:1.1', [{ 5: 2.8 }, {}], [{ 4: 1.6, 6: 2 }, {}]),
      token('parallel', 1.5, '.:2.8|,:2.5|without:2.2|and:1.9|across:1.2', [{ 5: 3, 6: 1.6 }, { 5: 2.4 }], [{ 6: 3 }, { 4: 1.4 }]),
      token('without', 0.8, 'recurrence:3.3|any:2.2|the:1.8|reading:1.7|losing:1.3', [{ 5: 3 }, {}], [{ 4: 2.8 }, {}]),
      token('recurrence', 1.6, '.:4.0|or:2.6|and:1.8|,:1.5|at:0.7', [{ 5: 3.2 }, { 5: 3 }], [{ 5: 2.4 }, { 4: 1.6 }]),
      token('.', 0.2, 'The:2.8|This:2.5|It:1.9|Their:1.8|Attention:1.0', [REST, { 7: 3.2 }], [REST, { 7: 3.2 }]),
    ],
  },
  {
    id: 'space',
    title: 'Space Race, 1969',
    start: { reference: 16, motion: 7, next: 9 },
    tokens: [
      token('Gagarin', 1.7, 'was:2.9|’s:2.3|orbited:2.1|flew:1.8|became:1.7', [{ 0: 2.4, 6: 2 }, { 0: 3.2, 7: 1 }], [{ 3: 2.8, 2: 1.6 }, { 0: 2.4, 7: 1.4 }]),
      token('orbited', 1.5, 'the:3.3|Earth:3.2|once:1.6|for:1.1|our:0.7', [{ 0: 3.4 }, { 6: 2.4 }], [{ 3: 3, 1: 3 }, { 4: 3 }]),
      token('Earth', 1.4, 'in:3.1|once:2.6|for:1.8|on:1.7|aboard:1.6', [{ 2: 3 }, { 2: 2.4 }], [{ 2: 2.6, 4: 1.4 }, { 1: 3.2 }]),
      token('in', 0.4, '1961:3.4|108:2.3|Vostok:2.2|a:2.1|April:1.7', [{ 3: 2.8 }, {}], [{ 3: 3.2 }, {}]),
      token('Vostok', 1.6, '1:3.8|,:2.0|before:1.4|and:1.4|on:1.1', [{ 0: 3 }, { 3: 3 }], [{ 0: 2, 4: 2.4 }, { 3: 3.6 }]),
      token('before', 0.8, 'the:2.6|any:2.2|landing:2.0|Armstrong:1.6|Shepard:1.5', [{ 6: 2.6 }, {}], [{ 4: 3.4 }, {}]),
      token('Armstrong', 1.7, 'walked:2.9|and:2.3|landed:2.2|set:1.7|stepped:1.7', [{ 0: 2.4, 5: 1.6 }, { 0: 3 }], [{ 2: 3.2 }, { 0: 2.6 }]),
      token('walked', 1.5, 'on:4.3|the:1.7|across:1.4|upon:0.9|out:0.7', [{ 0: 3.4 }, { 6: 2.4 }], [{ 2: 3.8 }, { 4: 2.8 }]),
      token('on', 0.4, 'the:4.6|its:1.0|lunar:0.9|Earth:0.6|another:0.3', [{ 1: 2.8 }, {}], [{ 2: 3.2 }, {}]),
      token('the', 0.3, 'Moon:4.7|lunar:2.6|surface:2.0|Sea:0.8|dusty:0.6', [{ 1: 3 }, {}], [{ 2: 2.8 }, {}]),
      token('Moon', 1.7, '.:3.2|,:3.0|in:2.4|with:1.2|because:0.8', [{ 2: 2.6, 1: 1.4 }, { 1: 3.2, 2: 1.4 }], [{ 1: 3 }, { 2: 3.6 }]),
      token(',', 0.2, 'and:2.7|the:2.0|but:1.9|because:1.4|which:1.3'),
      token('because', 0.9, 'the:2.9|he:2.2|it:1.9|Kennedy:1.4|both:1.2', [REST, {}], [{ 5: 3.4 }, { 5: 0.8 }]),
      token('the', 0.4, 'Soviet:2.6|Soviets:2.4|United:2.2|race:1.7|Cold:1.5', [{ 5: 3 }, {}]),
      token('race', 1.6, 'was:2.6|to:2.4|had:1.9|between:1.6|rewarded:1.1', [{ 0: 3.2, 5: 1.6 }, { 5: 3.2 }], [{ 4: 3 }, { 5: 2.8 }]),
      token('rewarded', 1.2, 'the:3.0|speed:2.2|those:1.9|whoever:1.5|risk:1.4', [{ 0: 2.6, 5: 2 }, { 6: 1.4 }], [{ 5: 2.4, 6: 2.4 }, { 5: 2.6 }]),
      token('whoever', 1.1, 'was:2.4|got:2.2|arrived:2.0|could:1.7|flew:1.5', [{ 0: 3.8 }, { 0: 1 }], [{ 0: 3 }, {}]),
      token('flew', 1.5, 'first:3.4|the:2.0|higher:1.9|farther:1.7|into:1.4', [{ 0: 3.6 }, { 6: 2 }], [{ 3: 3.6 }, { 4: 2 }]),
      token('first', 1.4, '.:4.2|,:2.0|and:1.9|to:1.4|in:1.2', [{ 0: 3 }, { 5: 1.6 }], [{ 4: 3 }, { 6: 2.6 }]),
      token('.', 0.2, 'The:2.7|Both:1.8|It:1.7|In:1.7|Soviet:1.2', [REST, { 7: 3.2 }], [REST, { 7: 3.2 }]),
    ],
  },
];

/** Numerically stable softmax. Subtracting the maximum keeps low temperatures finite. */
export function softmax(scores: number[], temperature = 1): number[] {
  const top = Math.max(...scores);
  const powers = scores.map((s) => (s === -Infinity ? 0 : Math.exp((s - top) / temperature)));
  const total = powers.reduce((sum, p) => sum + p, 0);
  return powers.map((p) => p / total);
}

/** The next-word head favors nearby words, through a rotating position code. */
const POSITION_STEP = 0.24;
const POSITION_GAIN = 2.7;

const dense = (sparse: SparseVector) =>
  Array.from({ length: KEY_DIMENSION }, (_, i) => sparse[i] ?? 0);

/** Query and key vectors, one row per token, for a head. */
function headVectors(sentence: TeachingSentence, head: AttentionHeadId) {
  if (head !== 'next') {
    return {
      queries: sentence.tokens.map((t) => dense(t[head][0])),
      keys: sentence.tokens.map((t) => dense(t[head][1])),
    };
  }
  const position = (i: number): SparseVector => ({
    0: POSITION_GAIN * Math.cos(i * POSITION_STEP),
    1: POSITION_GAIN * Math.sin(i * POSITION_STEP),
  });
  return {
    queries: sentence.tokens.map((_, i) => dense({ ...position(i), 2: 1.9 })),
    keys: sentence.tokens.map((t, i) => dense({ ...position(i), 2: t.content })),
  };
}

export interface AttentionResult {
  /** `weights[query][key]`. Each row adds up to 1. */
  weights: number[][];
  /** Scores before softmax: Q·K / √d. Masked entries are -Infinity. */
  scores: number[][];
}

/** softmax(QKᵀ / √d) for one head. The next-word head can't look ahead. */
export function computeAttention(sentence: TeachingSentence, head: AttentionHeadId): AttentionResult {
  const { queries, keys } = headVectors(sentence, head);
  const scores = queries.map((q, i) =>
    keys.map((k, j) =>
      head === 'next' && j > i
        ? -Infinity
        : q.reduce((sum, value, d) => sum + value * k[d], 0) / Math.sqrt(KEY_DIMENSION)
    )
  );
  return { scores, weights: scores.map((row) => softmax(row)) };
}

/** Candidates for the word after a token, highest score first. */
export function nextWordScores(sentence: TeachingSentence, index: number) {
  return sentence.tokens[index].next
    .split('|')
    .map((entry) => {
      const cut = entry.lastIndexOf(':');
      return { word: entry.slice(0, cut), score: Number(entry.slice(cut + 1)) };
    })
    .sort((a, b) => b.score - a.score);
}

interface AttentionArcsCanvasProps {
  active: boolean;
  /** Element that holds one `[data-token]` child per token. The canvas fills it. */
  containerRef: React.RefObject<HTMLElement>;
  weights: number[];
  selected: number;
  color: string;
  /** Changes when the tokens change, so their positions are measured again. */
  layoutKey: string;
}

export const AttentionArcsCanvas: React.FC<AttentionArcsCanvasProps> = ({
  active,
  containerRef,
  weights,
  selected,
  color,
  layoutKey,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxes = useRef<{ x: number; top: number; bottom: number }[]>([]);
  const shown = useRef<number[]>([]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || !active) return;
    const measure = () => {
      boxes.current = Array.from(container.querySelectorAll<HTMLElement>('[data-token]')).map((el) => ({
        x: el.offsetLeft + el.offsetWidth / 2,
        top: el.offsetTop,
        bottom: el.offsetTop + el.offsetHeight,
      }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    container.querySelectorAll('[data-token]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [active, containerRef, layoutKey]);

  // Arcs grow from the newly selected word.
  useEffect(() => {
    shown.current = weights.map(() => 0);
  }, [selected, layoutKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useCanvasLoop(
    canvasRef,
    (ctx, w, h, dt, elapsed) => {
      ctx.clearRect(0, 0, w, h);
      const from = boxes.current[selected];
      if (!from) return;
      ctx.lineCap = 'round';
      /** Bottom edge of the row above, or 0 for the first row. */
      const rowAbove = (top: number) =>
        boxes.current.reduce((edge, box) => (box.bottom < top ? Math.max(edge, box.bottom) : edge), 0);
      weights.forEach((weight, j) => {
        const to = boxes.current[j];
        const eased = lerp(shown.current[j] ?? 0, weight, 1 - Math.exp(-dt * 9));
        shown.current[j] = eased;
        if (!to || j === selected || eased < 0.012) return;
        const sameRow = Math.abs(from.top - to.top) < 4;
        const upward = to.top < from.top;
        // Same-row arcs bridge over the words. Other arcs run through the gap between rows.
        const y1 = sameRow || upward ? from.top : from.bottom;
        const y2 = sameRow || !upward ? to.top : to.bottom;
        const room = from.top - rowAbove(from.top) - 8;
        const rise = sameRow
          ? clamp(14 + Math.abs(from.x - to.x) * 0.2, 16, Math.max(20, room))
          : Math.max(18, Math.abs(y2 - y1) * 0.5);
        const c1 = sameRow || upward ? y1 - rise * (sameRow ? 1.25 : 1) : y1 + rise;
        const c2 = sameRow || !upward ? y2 - rise * (sameRow ? 1.25 : 1) : y2 + rise;
        const trace = () => {
          ctx.beginPath();
          ctx.moveTo(from.x, y1);
          ctx.bezierCurveTo(from.x, c1, to.x, c2, to.x, y2);
        };
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = clamp(0.1 + eased * 0.5, 0, 0.5);
        ctx.lineWidth = 3 + eased * 16;
        trace();
        ctx.stroke();
        ctx.globalAlpha = clamp(0.3 + eased * 1.4, 0, 1);
        ctx.lineWidth = 1 + eased * 4;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        trace();
        ctx.stroke();
        ctx.restore();
        // Dots carry information from the attended word to the selected word.
        if (eased < 0.05) return;
        const dots = 1 + Math.round(eased * 5);
        for (let k = 0; k < dots; k++) {
          const t = 1 - ((elapsed * 0.55 + k / dots) % 1);
          const u = 1 - t;
          const x = u ** 3 * from.x + 3 * u * u * t * from.x + 3 * u * t * t * to.x + t ** 3 * to.x;
          const y = u ** 3 * y1 + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t ** 3 * y2;
          ctx.fillStyle = '#FFFFFF';
          ctx.globalAlpha = Math.sin(t * Math.PI);
          ctx.beginPath();
          ctx.arc(x, y, 1.4 + eased * 2.2, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      });
    },
    active
  );

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
};

interface AttentionMatrixCanvasProps {
  active: boolean;
  tokens: string[];
  weights: number[][];
  selected: number;
  color: [number, number, number];
  causal: boolean;
  onSelect: (index: number) => void;
}

/** Every row of attention at once. Rows ask, columns answer. */
export const AttentionMatrixCanvas: React.FC<AttentionMatrixCanvasProps> = ({
  active,
  tokens,
  weights,
  selected,
  color,
  causal,
  onSelect,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hovered = useRef<{ row: number; column: number } | null>(null);
  const n = tokens.length;
  const gridOf = (w: number, h: number) => {
    const left = 92;
    const top = 26;
    return { left, top, cw: (w - left - 6) / n, ch: (h - top - 4) / n };
  };
  const cellAt = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const { left, top, cw, ch } = gridOf(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const row = Math.floor((e.clientY - rect.top - top) / ch);
    const column = Math.floor((e.clientX - rect.left - left) / cw);
    return row >= 0 && row < n ? { row, column: clamp(column, 0, n - 1) } : null;
  };

  useCanvasLoop(
    canvasRef,
    (ctx, w, h, _dt, elapsed) => {
      ctx.clearRect(0, 0, w, h);
      const { left, top, cw, ch } = gridOf(w, h);
      const focus = hovered.current ?? {
        row: selected,
        column: weights[selected].indexOf(Math.max(...weights[selected])),
      };
      ctx.textBaseline = 'middle';
      for (let i = 0; i < n; i++) {
        ctx.font = `${i === selected ? 700 : 500} 11px ${SANS}`;
        ctx.textAlign = 'right';
        ctx.fillStyle = i === selected ? '#FFFFFF' : 'rgba(232, 223, 202, 0.72)';
        ctx.fillText(tokens[i], left - 6, top + (i + 0.5) * ch);
        for (let j = 0; j < n; j++) {
          const x = left + j * cw;
          const y = top + i * ch;
          const masked = causal && j > i;
          ctx.fillStyle = masked
            ? 'rgba(255, 255, 255, 0.018)'
            : `rgba(${color.join(',')}, ${0.05 + Math.min(1, weights[i][j] * 1.7) * 0.95})`;
          ctx.fillRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
        }
      }
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.65 + 0.2 * Math.sin(elapsed * 3)})`;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(left - 1, top + selected * ch - 0.5, n * cw + 2, ch + 1);
      ctx.strokeRect(left + focus.column * cw, top + focus.row * ch, cw, ch);
      const masked = causal && focus.column > focus.row;
      const text = masked
        ? `${tokens[focus.row]} can’t see ${tokens[focus.column]} yet`
        : `${tokens[focus.row]} → ${tokens[focus.column]}: ${(weights[focus.row][focus.column] * 100).toFixed(1)}%`;
      ctx.font = `600 12px ${SANS}`;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#F5EFE0';
      ctx.fillText(text, 6, 11);
    },
    active
  );

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`Attention matrix with ${n} rows and ${n} columns. Select a row to select that word.`}
      onClick={(e) => {
        const cell = cellAt(e);
        if (cell) onSelect(cell.row);
      }}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse') hovered.current = cellAt(e);
      }}
      onPointerLeave={() => {
        hovered.current = null;
      }}
      className="block h-[340px] w-full cursor-pointer touch-manipulation rounded-xl border border-white/10 bg-[#050C18]"
    />
  );
};

/** A recurrent network reads one word per step. An attention layer reads all of them at once. */
export const ReadingOrderCanvas: React.FC<{ active: boolean; count: number }> = ({ active, count }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useCanvasLoop(
    canvasRef,
    (ctx, w, h, _dt, elapsed) => {
      ctx.clearRect(0, 0, w, h);
      const steps = count + 5;
      const step = Math.floor((elapsed * 5) % steps);
      const gap = Math.min(30, (w - 16) / count);
      const left = 8 + gap / 2;
      const row = (y: number, title: string, note: string, color: string, isLit: (i: number) => number) => {
        ctx.textBaseline = 'middle';
        ctx.font = `600 12px ${SANS}`;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#F5EFE0';
        ctx.fillText(title, 8, y - 20);
        ctx.textAlign = 'right';
        ctx.font = `500 12px ${SANS}`;
        ctx.fillStyle = 'rgba(232, 223, 202, 0.75)';
        ctx.fillText(note, w - 8, y - 20);
        for (let i = 0; i < count; i++) {
          const lit = isLit(i);
          ctx.globalAlpha = 0.16 + lit * 0.84;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(left + i * gap, y, Math.min(6.5, gap * 0.34), 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      };
      const top = 36;
      const bottom = 102;
      const reading = Math.min(step, count);
      row(top, 'Recurrent network', `step ${Math.min(count, step + 1)} of ${count}`, ORANGE, (i) =>
        i < reading ? 0.5 : i === step ? 1 : 0
      );
      if (step > 0 && step < count) {
        ctx.strokeStyle = ORANGE;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(left + (step - 0.5) * gap, top, gap / 2, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
      const flash = clamp(1 - ((elapsed * 5) % steps) / steps, 0.55, 1);
      ctx.lineWidth = 1;
      for (let i = 0; i < count; i++) {
        for (let j = i + 1; j < count; j++) {
          const span = (j - i) / (count - 1);
          ctx.strokeStyle = `rgba(92, 225, 230, ${0.1 + 0.16 * flash * (1 - span)})`;
          ctx.beginPath();
          ctx.ellipse(left + ((i + j) / 2) * gap, bottom + 8, ((j - i) / 2) * gap, 4 + span * (h - bottom - 16), 0, 0, Math.PI);
          ctx.stroke();
        }
      }
      row(bottom, 'Attention layer', 'step 1 of 1', CYAN, () => flash);
    },
    active
  );
  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`A recurrent network needs ${count} steps in sequence to read ${count} words. An attention layer reads them in one step.`}
      className="block h-[176px] w-full rounded-xl border border-white/10 bg-[#050C18]"
    />
  );
};
