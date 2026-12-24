/**
 * Glyph geometry, script converters, and canvases for the Writing and Prehistory Lab.
 *
 * - Alphabet: stroke data for 23 letters at five stages, and the morph between stages.
 * - Cradles: clay tokens, envelopes, tablets, and rebus signs from Uruk and elsewhere.
 * - Stone Age: stone, polished, and metal tools that react to each strike.
 *
 * Every canvas paints on demand. `useStage` requests frames only while a drawing reports
 * that it is still moving, the browser tab is visible, and the canvas is on screen.
 */
import React, { useEffect, useLayoutEffect, useRef } from 'react';

/* ==========================================================================
 * SHARED CANVAS TOOLS
 * ======================================================================== */

const SANS = 'Inter, system-ui, sans-serif';
const INK = '#E8DFCA';
const GOLD = '#F4C430';
const CYAN = '#5CE1E6';
const GREEN = '#34D399';
const CORAL = '#FF8A6B';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

type Rgb = [number, number, number];
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const css = ([r, g, b]: Rgb, alpha = 1) =>
  `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${alpha})`;

/** Repeatable noise, so stone and clay keep the same texture between frames. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Draws one frame in CSS pixels. Returns true while the drawing still moves. */
type StageRenderer = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  dt: number
) => boolean;

/** Repaints after each React render and resize, then animates only while `render` asks. */
function useStage(canvasRef: React.RefObject<HTMLCanvasElement>, render: StageRenderer) {
  const renderRef = useRef(render);
  renderRef.current = render;
  const wakeRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let rafId = 0;
    let lastNow = 0;
    let onScreen = true;

    const tick = (now: number) => {
      rafId = 0;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const moving = renderRef.current(ctx, w / dpr, h / dpr, dt);
      lastNow = moving ? now : 0;
      if (moving) wake();
    };
    const wake = () => {
      if (!rafId && onScreen && !document.hidden) rafId = requestAnimationFrame(tick);
    };
    wakeRef.current = wake;

    const resizeObserver = new ResizeObserver(wake);
    resizeObserver.observe(canvas);
    const viewObserver = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      wake();
    });
    viewObserver.observe(canvas);
    document.addEventListener('visibilitychange', wake);
    document.fonts?.ready.then(wake);
    return () => {
      wakeRef.current = () => undefined;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      document.removeEventListener('visibilitychange', wake);
    };
  }, [canvasRef]);

  useLayoutEffect(() => wakeRef.current());
}

const CANVAS_CLASS = 'block w-full rounded-2xl border border-white/10 bg-[#050C18]';

function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  options: { color?: string; size?: number; weight?: number; align?: CanvasTextAlign } = {}
) {
  ctx.font = `${options.weight ?? 600} ${options.size ?? 13}px ${SANS}`;
  ctx.fillStyle = options.color ?? INK;
  ctx.textAlign = options.align ?? 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

/** Breaks a caption into lines and returns the y position after the last one. */
function wrapText(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  maxWidth: number,
  options: { color?: string; size?: number; weight?: number; align?: CanvasTextAlign } = {}
) {
  const size = options.size ?? 13;
  ctx.font = `${options.weight ?? 600} ${size}px ${SANS}`;
  let line = '';
  for (const word of value.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      text(ctx, line, x, y, options);
      y += size * 1.35;
      line = word;
    } else line = next;
  }
  if (line) text(ctx, line, x, y, options);
  return y + size * 1.35;
}

/* ==========================================================================
 * TAB 1: GLYPH GEOMETRY
 * ======================================================================== */

/** The 23 letters of the Roman alphabet in the time of Trajan. */
export const ROMAN_LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'V', 'X', 'Y', 'Z',
] as const;
export type LetterId = (typeof ROMAN_LETTERS)[number];

/** Egyptian model, Sinai, Phoenician, Greek, Roman. */
export const STAGE_COUNT = 5;
/** Approximate year at each stage. Negative years are BCE. */
export const STAGE_YEARS = [-1950, -1850, -1050, -750, 100];

type FiveStages<T> = [T, T, T, T, T];

interface LetterGlyph {
  /** One SVG path per stage in a 100 × 100 box. `null` means the stroke is absent. */
  strokes: FiveStages<string | null>[];
  /** Clockwise turn of the whole sign at each stage, in degrees. */
  turn?: FiveStages<number>;
  /** −1 where the sign is mirrored against its original direction. */
  mirror?: FiveStages<1 | -1>;
  /** Roman serifs as [x, y, half-width]. */
  serifs?: [number, number, number][];
  /** Indexes of strokes that Roman carvers cut thinner. */
  thin?: number[];
}

const ring = (cx: number, cy: number, r: number) => {
  const k = r * 0.5523;
  return `M${cx} ${cy - r} C${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} C${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} C${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} C${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r}`;
};
/** Half circle from the top to the bottom. `side` is −1 for the left half. */
const half = (cx: number, cy: number, r: number, side: 1 | -1) => {
  const k = r * 0.5523;
  return `M${cx} ${cy - r} C${cx + side * k} ${cy - r} ${cx + side * r} ${cy - k} ${cx + side * r} ${cy} C${cx + side * r} ${cy + k} ${cx + side * k} ${cy + r} ${cx} ${cy + r}`;
};
/** Half circle from the left to the right. `side` is −1 for the upper half. */
const lid = (cx: number, cy: number, r: number, side: 1 | -1) => {
  const k = r * 0.5523;
  return `M${cx - r} ${cy} C${cx - r} ${cy + side * k} ${cx - k} ${cy + side * r} ${cx} ${cy + side * r} C${cx + k} ${cy + side * r} ${cx + r} ${cy + side * k} ${cx + r} ${cy}`;
};

const FLIPPED: FiveStages<1 | -1> = [1, 1, 1, -1, -1];

const GIMEL: FiveStages<string | null> = [
  'M46 92 L46 40 Q46 32 40 26 L24 10',
  'M64 88 L58 20 L26 44',
  'M70 90 L60 14 L26 40',
  'M28 92 L28 12 L76 12',
  'M86 76 C76 90 64 93 52 92 C28 92 12 74 12 50 C12 26 28 8 52 8 C66 8 78 14 85 25',
];

const WAW = {
  stem: ['M50 46 L50 94', 'M50 46 L50 92', 'M54 52 L54 92'] as const,
  left: ['M50 46 C28 44 28 8 50 8', 'M50 46 C32 44 32 14 50 14', 'M54 52 C34 50 24 32 30 12'] as const,
  right: ['M50 46 C72 44 72 8 50 8', 'M50 46 C68 44 68 14 50 14', 'M54 52 C70 48 76 30 74 12'] as const,
};

export const LETTER_GLYPHS: Record<LetterId, LetterGlyph> = {
  A: {
    turn: [0, 0, 90, 180, 180],
    strokes: [
      ['M16 6 C8 24 20 34 34 34 C32 54 40 72 44 86', 'M20 12 Q22 32 34 40 L49 86', 'M84 24 L14 54', 'M84 92 L50 8', 'M88 92 L50 8'],
      ['M84 6 C92 24 80 34 66 34 C68 54 60 72 56 86', 'M80 12 Q78 32 66 40 L51 86', 'M82 80 L14 54', 'M16 92 L50 8', 'M12 92 L50 8'],
      ['M34 34 Q50 26 66 34', 'M34 40 L66 40', 'M62 10 L50 94', 'M74 56 L27 68', 'M75 63 L25 63'],
      ['M44 86 Q50 92 56 86', 'M49 86 L51 86', null, null, null],
      [ring(42, 50, 3), ring(44, 54, 3), null, null, null],
      [ring(58, 50, 3), null, null, null, null],
      ['M33 38 Q22 38 17 46 Q28 50 34 45', null, null, null, null],
      ['M67 38 Q78 38 83 46 Q72 50 66 45', null, null, null, null],
    ],
    thin: [1, 2],
    serifs: [[12, 92, 9], [88, 92, 9]],
  },
  B: {
    mirror: FLIPPED,
    strokes: [
      ['M90 22 L90 52', 'M82 18 L82 50', 'M70 12 L76 50', 'M26 8 L26 50', 'M26 8 L26 50'],
      ['M90 52 L90 82 L62 82', 'M82 50 L82 82 L56 82', 'M76 50 L78 66 C76 80 54 90 28 90', 'M26 50 L26 92', 'M26 50 L26 92'],
      ['M90 22 L10 22 L10 82 L38 82', 'M82 18 L18 18 L18 82 L36 82 L36 58', 'M70 12 L26 34 L76 50', 'M26 8 C72 8 72 48 26 48', 'M26 8 C78 6 78 50 26 48'],
      [null, null, null, 'M26 48 C80 48 82 92 26 92', 'M26 48 C88 46 90 94 26 92'],
    ],
    serifs: [[22, 8, 8], [22, 92, 8]],
  },
  C: { mirror: FLIPPED, strokes: [GIMEL], serifs: [] },
  D: {
    mirror: FLIPPED,
    strokes: [
      ['M74 6 L74 94', 'M72 12 L72 88', 'M62 14 L80 88', 'M50 10 L14 90', 'M24 8 L24 92'],
      ['M74 12 L28 12 L28 50', 'M72 18 L30 18 L30 50', 'M62 14 L16 70', 'M50 10 L86 90', 'M24 8 C66 6 88 24 88 50'],
      ['M28 50 L28 88 L74 88', 'M30 50 L30 82 L72 82', 'M16 70 L76 70', 'M86 90 L14 90', 'M88 50 C88 76 66 94 24 92'],
      ['M28 32 L74 32', 'M30 50 L72 50', null, null, null],
      ['M28 68 L74 68', null, null, null, null],
    ],
    serifs: [[20, 8, 8], [20, 92, 8]],
  },
  E: {
    mirror: FLIPPED,
    strokes: [
      ['M50 30 L50 62 L38 94', 'M50 32 L50 66 L36 92', 'M68 10 L80 94', 'M26 6 L26 96', 'M26 8 L26 92'],
      ['M50 36 L28 32 L18 8', 'M50 44 L26 44 L26 16', 'M69 14 L20 34', 'M26 10 L76 20', 'M26 8 L78 8'],
      ['M50 36 L72 32 L82 8', 'M50 44 L74 44 L74 16', 'M72 36 L26 55', 'M26 36 L72 46', 'M26 49 L68 49'],
      ['M50 62 L62 94', 'M50 66 L64 92', 'M75 58 L32 76', 'M26 62 L74 72', 'M26 92 L82 92'],
      [ring(50, 18, 9), ring(50, 23, 8), null, null, null],
      ['M40 60 L60 60 L64 76 L36 76 L40 60', null, null, null, null],
    ],
    serifs: [[22, 8, 7], [22, 92, 7]],
  },
  F: {
    mirror: FLIPPED,
    strokes: [
      [...WAW.stem, 'M28 8 L28 94', 'M28 8 L28 92'],
      [...WAW.left, 'M28 10 L78 18', 'M28 8 L82 8'],
      [...WAW.right, 'M28 40 L70 48', 'M28 49 L70 49'],
    ],
    serifs: [[24, 8, 7], [28, 92, 11]],
  },
  G: {
    mirror: FLIPPED,
    strokes: [GIMEL, [null, null, null, null, 'M87 56 L87 84']],
    serifs: [[87, 56, 9]],
  },
  H: {
    mirror: FLIPPED,
    strokes: [
      ['M20 8 L20 92', 'M24 12 L24 88', 'M28 18 L24 90', 'M22 8 L22 92', 'M18 8 L18 92'],
      ['M80 8 L80 92', 'M76 12 L76 88', 'M72 10 L78 92', 'M78 8 L78 92', 'M82 8 L82 92'],
      ['M20 50 L80 50', 'M24 50 L76 50', 'M26 54 L75 46', 'M22 50 L78 50', 'M18 49 L82 49'],
      ['M20 8 L80 8', 'M24 26 L76 26', 'M27 30 L73 22', 'M22 8 L78 8', null],
      ['M20 92 L80 92', 'M24 74 L76 74', 'M25 78 L77 70', 'M22 92 L78 92', null],
      ['M52 50 L52 92', null, null, null, null],
    ],
    serifs: [[18, 8, 10], [18, 92, 10], [82, 8, 10], [82, 92, 10]],
    thin: [2],
  },
  I: {
    strokes: [
      ['M8 58 L36 64 L86 60 L88 24', 'M14 44 L36 60 L72 58 L84 20', 'M26 30 L70 14 L46 84 L80 76', 'M54 8 L50 36 L52 64 L48 92', 'M50 8 L50 36 L50 64 L50 92'],
      ['M34 64 Q22 72 8 66', 'M36 60 L14 72', 'M60 44 L24 58', null, null],
      ['M38 62 Q30 50 20 50', null, null, null, null],
    ],
    serifs: [[50, 8, 12], [50, 92, 12]],
  },
  K: {
    mirror: FLIPPED,
    strokes: [
      ['M50 94 L50 64', 'M50 92 L50 56', 'M78 8 L58 94', 'M26 6 L26 94', 'M22 8 L22 92'],
      ['M50 64 L34 54 L28 14', 'M50 58 L26 22', 'M68 50 L22 18', 'M26 54 L76 12', 'M22 54 L78 8'],
      ['M50 64 L66 54 L74 16', 'M50 58 L74 22', 'M68 50 L28 66', 'M26 54 L78 92', 'M38 42 L86 92'],
      ['M50 64 L44 50 L43 6', 'M50 56 L42 12', null, null, null],
      ['M50 64 L57 50 L59 7', 'M50 56 L58 12', null, null, null],
      ['M50 74 L26 66 L10 48', null, null, null, null],
    ],
    serifs: [[22, 8, 10], [22, 92, 10], [82, 8, 8], [88, 92, 7]],
    thin: [1],
  },
  L: {
    turn: [0, 0, 180, 180, 180],
    mirror: [1, 1, -1, -1, -1],
    strokes: [
      ['M44 96 L44 26 C44 2 74 2 74 24 L74 34', 'M42 92 L46 34 C48 10 78 12 72 34 C70 42 60 42 60 36', 'M66 8 L34 82 L78 74', 'M28 8 L28 92 L62 72', 'M26 8 L26 92 L82 92'],
    ],
    serifs: [[26, 8, 10], [20, 92, 6]],
  },
  M: {
    mirror: FLIPPED,
    strokes: [
      [
        'M4 58 L11 42 L18 58 L25 42 L32 58 L39 42 L46 58 L53 42 L60 58 L67 42 L74 58 L81 42 L88 58 L96 42',
        'M8 40 L20 62 L32 38 L44 62 L56 38 L68 62 L80 38 L92 62',
        'M12 20 L26 44 L40 22 L54 44 L76 14 C78 48 60 78 32 94',
        'M84 60 L72 14 L54 56 L32 12 L16 92',
        'M92 92 L80 8 L50 86 L20 8 L8 92',
      ],
    ],
    serifs: [[92, 92, 8], [8, 92, 7], [19, 8, 5], [81, 8, 5]],
  },
  N: {
    mirror: FLIPPED,
    strokes: [
      ['M20 20 C34 14 36 24 36 34 C36 46 52 42 64 42 C80 42 78 66 88 94', 'M14 30 C26 14 38 22 40 40 C44 62 58 62 62 46 C66 32 80 36 86 58', 'M20 20 L32 48 L70 16 C72 48 60 76 36 94', 'M78 10 L74 64 L28 12 L22 92', 'M82 8 L82 92 L18 8 L18 92'],
      ['M20 20 C10 24 6 14 16 10 C24 8 32 12 32 18', null, null, null, null],
    ],
    serifs: [[82, 8, 10], [18, 92, 10], [14, 8, 6]],
  },
  O: {
    strokes: [
      ['M6 50 C26 22 70 20 95 55', 'M10 50 C28 22 72 22 90 50', lid(50, 50, 28, -1), lid(50, 50, 32, -1), lid(50, 50, 42, -1)],
      ['M6 50 C28 76 68 78 95 55', 'M10 50 C28 78 72 78 90 50', lid(50, 50, 28, 1), lid(50, 50, 32, 1), lid(50, 50, 42, 1)],
      [ring(50, 48, 15), ring(50, 50, 11), null, null, null],
      [ring(50, 48, 5), ring(50, 50, 3), null, null, null],
      ['M8 34 C30 8 72 8 96 38', null, null, null, null],
    ],
    serifs: [],
  },
  P: {
    mirror: FLIPPED,
    strokes: [
      ['M4 50 C30 74 70 74 96 50', 'M10 50 C32 74 68 74 90 50', 'M66 20 C80 44 66 76 40 92', 'M28 10 L28 92', 'M26 8 L26 92'],
      ['M4 50 C30 26 70 26 96 50', 'M10 50 C32 26 68 26 90 50', 'M66 20 C54 6 36 14 28 36', 'M28 10 L74 10 L74 52', 'M26 8 C88 4 88 58 26 54'],
      ['M4 50 Q50 52 96 50', null, null, null, null],
    ],
    serifs: [[22, 8, 8], [26, 92, 12]],
  },
  Q: {
    strokes: [
      [half(50, 44, 17, -1), half(50, 42, 20, -1), half(50, 36, 24, -1), half(50, 34, 26, -1), half(48, 47, 39, -1)],
      [half(50, 44, 17, 1), half(50, 42, 20, 1), half(50, 36, 24, 1), half(50, 34, 26, 1), half(48, 47, 39, 1)],
      ['M50 4 L50 96', 'M50 10 L50 94', 'M50 12 L50 94', 'M50 60 L50 94', 'M54 84 C64 94 80 100 98 94'],
      ['M35 38 L65 38', null, null, null, null],
      ['M34 50 L66 50', null, null, null, null],
    ],
    serifs: [],
  },
  R: {
    mirror: FLIPPED,
    strokes: [
      ['M52 8 C84 6 92 42 76 62 L76 92', 'M50 12 C78 10 84 42 70 60 L70 90', 'M66 12 L82 94', 'M26 8 L26 92', 'M22 8 L22 92'],
      ['M52 8 C34 8 28 18 28 34 L18 50 L28 54 L28 66 C30 76 42 74 52 72 L52 92', 'M50 12 C32 12 28 24 30 36 L20 52 L30 56 C30 70 38 72 50 70 L50 90', 'M66 12 L24 36 L74 54', 'M26 8 C78 8 78 54 26 54', 'M22 8 C80 4 80 54 22 52'],
      [ring(39, 36, 3), ring(42, 38, 3), null, null, 'M46 53 L90 92'],
      ['M34 28 Q40 25 46 29', null, null, null, null],
      ['M31 61 L40 60', null, null, null, null],
      ['M57 40 Q66 38 64 48 Q61 52 57 48', null, null, null, null],
    ],
    serifs: [[18, 8, 8], [22, 92, 10], [92, 92, 6]],
  },
  S: {
    turn: [0, 0, 0, 90, 90],
    strokes: [
      ['M6 30 Q10 70 32 64 Q48 58 50 42 Q52 58 68 64 Q90 70 94 30', 'M8 28 Q16 72 32 66 Q46 58 50 36 Q54 58 68 66 Q84 72 92 28', 'M8 20 L28 82 L50 28 L70 82 L92 18', 'M80 10 L22 30 L74 50 L22 70 L80 90', 'M78 24 C72 0 20 2 24 30 C28 54 78 46 78 72 C78 98 26 100 20 74'],
      ['M6 30 L94 30', null, null, null, null],
    ],
    serifs: [],
  },
  T: {
    turn: [45, 0, 0, 0, 0],
    strokes: [
      ['M18 18 L82 82', 'M14 50 L86 50', 'M14 48 L84 38', 'M12 10 L88 10', 'M10 8 L90 8'],
      ['M82 18 L18 82', 'M50 14 L50 86', 'M60 12 L42 92', 'M50 10 L50 92', 'M50 8 L50 92'],
    ],
    serifs: [[50, 92, 12]],
  },
  V: {
    strokes: [
      [...WAW.stem, 'M50 54 L50 94', null],
      [...WAW.left, 'M50 54 L18 10', 'M50 92 L10 8'],
      [...WAW.right, 'M50 54 L82 10', 'M50 92 L90 8'],
    ],
    thin: [2],
    serifs: [[10, 8, 9], [90, 8, 9]],
  },
  X: {
    strokes: [
      [null, null, null, 'M18 12 L82 90', 'M14 8 L86 92'],
      [null, null, null, 'M82 12 L18 90', 'M84 8 L16 92'],
    ],
    thin: [1],
    serifs: [[14, 8, 9], [86, 92, 9], [84, 8, 8], [16, 92, 8]],
  },
  Y: {
    strokes: [
      [...WAW.stem, 'M50 54 L50 94', 'M50 50 L50 92'],
      [...WAW.left, 'M50 54 L18 10', 'M50 50 L12 8'],
      [...WAW.right, 'M50 54 L82 10', 'M50 50 L88 8'],
    ],
    thin: [2],
    serifs: [[12, 8, 9], [88, 8, 8], [50, 92, 11]],
  },
  Z: {
    mirror: FLIPPED,
    strokes: [
      ['M16 34 L84 34', 'M18 34 L82 34', 'M26 18 L72 10', 'M76 10 L24 10', 'M84 8 L18 8'],
      [null, null, 'M64 12 L46 88', 'M50 10 L50 90', 'M84 8 L14 92'],
      ['M16 66 L84 66', 'M18 66 L82 66', 'M34 92 L80 84', 'M76 90 L24 90', 'M14 92 L86 92'],
    ],
    serifs: [],
  },
};

/** Letters that later Europe split from a Roman one. */
const LATER_LETTERS: Record<string, LetterId[]> = { J: ['I'], U: ['V'], W: ['V', 'V'] };
export const romanLettersFor = (char: string): LetterId[] =>
  LATER_LETTERS[char] ?? ((ROMAN_LETTERS as readonly string[]).includes(char) ? [char as LetterId] : []);

/** Archaic Greek signs that aren't an ancestor of their own Roman letter. */
export const EXTRA_GREEK: Record<string, string[]> = {
  'Θ': [ring(50, 50, 34), 'M50 16 L50 84', 'M16 50 L84 50'],
  'Φ': [ring(50, 48, 26), 'M50 6 L50 94'],
};
/** Letter whose Greek stage draws each archaic Greek character. */
export const GREEK_GLYPH: Record<string, LetterId> = {
  'Α': 'A', 'Β': 'B', 'Γ': 'C', 'Δ': 'D', 'Ε': 'E', 'Ϝ': 'F', 'Ζ': 'Z', 'Η': 'H', 'Ι': 'I', 'Κ': 'K', 'Λ': 'L',
  'Μ': 'M', 'Ν': 'N', 'Ο': 'O', 'Π': 'P', 'Ϙ': 'Q', 'Ρ': 'R', 'Σ': 'S', 'Τ': 'T', 'Υ': 'V', 'Χ': 'X',
};

/* ---------- Path sampling and morphing ---------------------------------- */

const SAMPLES = 128;

/** Flattens M, L, Q, and C commands, then spaces points evenly and keeps the corners. */
function samplePath(d: string): Float32Array {
  const flat: number[] = [];
  const corners: number[] = [];
  let x = 0;
  let y = 0;
  for (const [, command, args] of d.matchAll(/([MLQC])([^MLQC]*)/g)) {
    const n = args.trim().split(/[\s,]+/).map(Number);
    if (command === 'M' || command === 'L') {
      flat.push(n[0], n[1]);
    } else {
      const c = command === 'Q'
        ? [x + (2 * (n[0] - x)) / 3, y + (2 * (n[1] - y)) / 3, n[2] + (2 * (n[0] - n[2])) / 3, n[3] + (2 * (n[1] - n[3])) / 3, n[2], n[3]]
        : n;
      for (let i = 1; i <= 20; i++) {
        const t = i / 20;
        const u = 1 - t;
        flat.push(
          u * u * u * x + 3 * u * u * t * c[0] + 3 * u * t * t * c[2] + t * t * t * c[4],
          u * u * u * y + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * c[5]
        );
      }
    }
    x = flat[flat.length - 2];
    y = flat[flat.length - 1];
    corners.push(flat.length / 2 - 1);
  }
  const count = flat.length / 2;
  const along = [0];
  for (let i = 1; i < count; i++) {
    along.push(along[i - 1] + Math.hypot(flat[i * 2] - flat[i * 2 - 2], flat[i * 2 + 1] - flat[i * 2 - 1]));
  }
  const total = along[count - 1] || 1;
  const out = new Float32Array(SAMPLES * 2);
  let seg = 1;
  for (let i = 0; i < SAMPLES; i++) {
    const target = (total * i) / (SAMPLES - 1);
    while (seg < count - 1 && along[seg] < target) seg++;
    const t = clamp((target - along[seg - 1]) / (along[seg] - along[seg - 1] || 1), 0, 1);
    out[i * 2] = lerp(flat[seg * 2 - 2], flat[seg * 2], t);
    out[i * 2 + 1] = lerp(flat[seg * 2 - 1], flat[seg * 2 + 1], t);
  }
  for (const corner of corners) {
    const i = Math.round((along[corner] / total) * (SAMPLES - 1));
    out[i * 2] = flat[corner * 2];
    out[i * 2 + 1] = flat[corner * 2 + 1];
  }
  return out;
}

interface PreparedStroke {
  /** Points per stage, with that stage's turn and mirror removed. */
  shape: Float32Array[];
  alpha: number[];
}
const preparedGlyphs = new Map<LetterId, PreparedStroke[]>();

function prepareGlyph(id: LetterId): PreparedStroke[] {
  const cached = preparedGlyphs.get(id);
  if (cached) return cached;
  const glyph = LETTER_GLYPHS[id];
  const prepared = glyph.strokes.map((stroke) => {
    const own = stroke.map((d, stage) => {
      if (!d) return null;
      const points = samplePath(d);
      const angle = -(glyph.turn?.[stage] ?? 0) * DEG;
      const flip = glyph.mirror?.[stage] ?? 1;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      for (let i = 0; i < points.length; i += 2) {
        const dx = points[i] - 50;
        const dy = points[i + 1] - 50;
        points[i] = 50 + flip * (dx * cos - dy * sin);
        points[i + 1] = 50 + dx * sin + dy * cos;
      }
      return points;
    });
    const shape = own.map((points, stage) => {
      if (points) return points;
      // An absent stroke shrinks into the middle of its nearest visible version.
      let near = 0;
      own.forEach((p, i) => {
        if (p && (!own[near] || Math.abs(i - stage) < Math.abs(near - stage))) near = i;
      });
      const source = own[near]!;
      let mx = 0;
      let my = 0;
      for (let i = 0; i < source.length; i += 2) {
        mx += source[i] / SAMPLES;
        my += source[i + 1] / SAMPLES;
      }
      return source.map((v, i) => lerp(i % 2 ? my : mx, v, 0.25));
    });
    return { shape, alpha: own.map((p) => (p ? 1 : 0)) };
  });
  preparedGlyphs.set(id, prepared);
  return prepared;
}

/** Moves a serif from the end of a stroke's centre line to its outer edge. */
const serifEdge = (y: number) => (y < 20 ? y - 2.8 : y > 80 ? y + 2.8 : y);

/** Line weight at each stage, in glyph units. */
const STAGE_WEIGHT = [3, 5.2, 7.4, 7.4, 8.6];

export interface GlyphPose {
  /** 0 at the Egyptian model, 4 at the Roman letter. */
  position: number;
  /** 1 for a left-to-right Greek line, −1 for a right-to-left one. */
  greekDirection: number;
}

function poseFrame(id: LetterId, { position, greekDirection }: GlyphPose) {
  const glyph = LETTER_GLYPHS[id];
  const from = clamp(Math.floor(position), 0, STAGE_COUNT - 2);
  const t = smooth(clamp(position - from, 0, 1));
  const mirrorAt = (stage: number) => (glyph.mirror?.[stage] ?? 1) * (stage === 3 ? greekDirection : 1);
  return {
    from,
    t,
    turn: lerp(glyph.turn?.[from] ?? 0, glyph.turn?.[from + 1] ?? 0, t),
    mirror: lerp(mirrorAt(from), mirrorAt(from + 1), t),
  };
}

function drawGlyph(
  ctx: CanvasRenderingContext2D,
  id: LetterId,
  pose: GlyphPose,
  cx: number,
  cy: number,
  size: number,
  color: string,
  weight = 1
) {
  const glyph = LETTER_GLYPHS[id];
  const { from, t, turn, mirror } = poseFrame(id, pose);
  const scale = size / 100;
  const cos = Math.cos(turn * DEG);
  const sin = Math.sin(turn * DEG);
  const baseAlpha = ctx.globalAlpha;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  prepareGlyph(id).forEach((stroke, index) => {
    const alpha = lerp(stroke.alpha[from], stroke.alpha[from + 1], t);
    if (alpha < 0.02) return;
    const a = stroke.shape[from];
    const b = stroke.shape[from + 1];
    ctx.globalAlpha = baseAlpha * alpha;
    const roman = from === 3 ? t : 0;
    const thinning = glyph.thin?.includes(index) ? lerp(1, 0.55, roman) : 1;
    ctx.lineWidth = Math.max(1, lerp(STAGE_WEIGHT[from], STAGE_WEIGHT[from + 1], t) * thinning * scale * weight);
    ctx.beginPath();
    for (let i = 0; i < a.length; i += 2) {
      const dx = (lerp(a[i], b[i], t) - 50) * mirror;
      const dy = lerp(a[i + 1], b[i + 1], t) - 50;
      const px = cx + (dx * cos - dy * sin) * scale;
      const py = cy + (dx * sin + dy * cos) * scale;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
  });
  const serifs = from === 3 ? clamp((t - 0.55) / 0.45, 0, 1) : 0;
  if (serifs > 0 && glyph.serifs) {
    ctx.globalAlpha = baseAlpha * serifs;
    ctx.lineCap = 'butt';
    ctx.lineWidth = Math.max(1, 3 * scale * weight);
    for (const [x, y, reach] of glyph.serifs) {
      const edge = cy + (serifEdge(y) - 50) * scale;
      ctx.beginPath();
      ctx.moveTo(cx + (x - 50 - reach * serifs) * scale, edge);
      ctx.lineTo(cx + (x - 50 + reach * serifs) * scale, edge);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The still drawing of one stage, for buttons and inline examples. */
export const StageGlyph: React.FC<{
  letter: LetterId;
  stage: number;
  mirrored?: boolean;
  className?: string;
}> = ({ letter, stage, mirrored, className }) => (
  <svg viewBox="-6 -6 112 112" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={STAGE_WEIGHT[stage] + 1} strokeLinecap="round" strokeLinejoin="round">
    <g transform={mirrored ? 'matrix(-1 0 0 1 100 0)' : undefined}>
      {LETTER_GLYPHS[letter].strokes.map((stroke, i) => stroke[stage] && <path key={i} d={stroke[stage]!} />)}
      {stage === 4 &&
        LETTER_GLYPHS[letter].serifs?.map(([x, y, reach], i) => (
          <path key={`s${i}`} d={`M${x - reach} ${serifEdge(y)} L${x + reach} ${serifEdge(y)}`} strokeWidth={3} strokeLinecap="butt" />
        ))}
    </g>
  </svg>
);

/* ---------- Morph canvas ------------------------------------------------ */

/** Writing surface at each stage: papyrus, sandstone, limestone, pottery, marble. */
const SURFACES: Rgb[] = [
  [58, 48, 26],
  [66, 47, 30],
  [46, 50, 56],
  [84, 38, 22],
  [62, 66, 76],
];
const STAGE_PLACES = [
  { place: 'Egypt', surface: 'Hieroglyph, painted or carved' },
  { place: 'Serabit el-Khadim, Sinai', surface: 'Scratched in sandstone' },
  { place: 'Byblos, Phoenicia', surface: 'Cut in limestone' },
  { place: 'Athens, Greece', surface: 'Scratched on a wine jug' },
  { place: 'Rome', surface: 'Cut in marble' },
];

export const formatYear = (year: number) =>
  year < 0 ? `${Math.abs(Math.round(year)).toLocaleString('en-US', { useGrouping: Math.abs(year) >= 10000 })} BCE` : `${Math.round(year)} CE`;

export interface AlphabetMorphCanvasProps {
  /** One letter, or the letters of a word. */
  letters: LetterId[];
  /** Target position from 0 to 4. The canvas eases toward it. */
  position: number;
  playing: boolean;
  /** Draws the Greek stage as a right-to-left line. */
  greekReversed: boolean;
  /** The visitor dragged the canvas. */
  onScrub: (position: number) => void;
  /** Playback moved on by itself. */
  onProgress: (position: number) => void;
  onPlayEnd: () => void;
}

/** Morphs one letter, or a word, from Egyptian signs to Roman capitals. Drag to scrub. */
export const AlphabetMorphCanvas: React.FC<AlphabetMorphCanvasProps> = ({
  letters,
  position,
  playing,
  greekReversed,
  onScrub,
  onProgress,
  onPlayEnd,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shown = useRef({ position, direction: greekReversed ? -1 : 1, hold: 0, reported: position, wasPlaying: false });
  const drag = useRef<{ x: number; from: number } | null>(null);

  useStage(canvasRef, (ctx, w, h, dt) => {
    const state = shown.current;
    let moving = false;

    if (playing && !state.wasPlaying) {
      if (state.position > STAGE_COUNT - 1.01) state.position = 0;
      state.hold = state.position === 0 ? 0.5 : 0;
    }
    state.wasPlaying = playing;
    if (playing) {
      moving = true;
      // Rests a moment at each stage so that the eye can take it in.
      if (state.hold > 0) state.hold -= dt;
      else {
        const before = Math.floor(state.position + 1e-6);
        state.position = Math.min(STAGE_COUNT - 1, state.position + dt / 1.7);
        if (Math.floor(state.position + 1e-6) > before) {
          state.position = Math.floor(state.position + 1e-6);
          state.hold = 0.65;
        }
        // The slider needs only a few updates per second.
        if (Math.abs(state.position - state.reported) > 0.04 || state.hold > 0) {
          state.reported = state.position;
          onProgress(state.position);
        }
        if (state.position >= STAGE_COUNT - 1) onPlayEnd();
      }
    } else {
      const gap = position - state.position;
      if (Math.abs(gap) < 0.002 || prefersReducedMotion() || drag.current) state.position = position;
      else {
        state.position += gap * Math.min(1, dt * 7) + Math.sign(gap) * Math.min(Math.abs(gap), dt * 0.15);
        moving = true;
      }
    }
    const direction = greekReversed ? -1 : 1;
    if (Math.abs(direction - state.direction) > 0.004 && !prefersReducedMotion()) {
      state.direction += (direction - state.direction) * Math.min(1, dt * 8);
      moving = true;
    } else state.direction = direction;

    const pose: GlyphPose = { position: state.position, greekDirection: state.direction };
    const from = clamp(Math.floor(state.position), 0, STAGE_COUNT - 2);
    const t = smooth(clamp(state.position - from, 0, 1));
    const surface = mixRgb(SURFACES[from], SURFACES[from + 1], t);
    const near = Math.round(state.position);
    const narrow = w < 520;

    // Writing surface
    ctx.clearRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w / 2, h * 0.5, 10, w / 2, h * 0.5, Math.max(w, h) * 0.62);
    glow.addColorStop(0, css(surface, 1));
    glow.addColorStop(1, css(mixRgb(surface, [5, 12, 24], 0.86), 1));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    const random = seeded(7);
    ctx.fillStyle = 'rgba(255,240,210,0.05)';
    for (let i = 0; i < 220; i++) ctx.fillRect(random() * w, random() * h, 1 + random() * 1.6, 1);

    const top = narrow ? 62 : 54;
    const bottom = narrow ? 40 : 34;
    const cy = top + (h - top - bottom) / 2;
    const count = Math.max(1, letters.length);
    const rows = count > 5 && (w - 30) / count < 58 ? 2 : 1;
    const perRow = Math.ceil(count / rows);
    const step = Math.min((h - top - bottom) * 0.62, (w - 34) / perRow);
    const size = count > 1 ? Math.min(step * 0.86, ((h - top - bottom) / rows) * 0.72) : Math.min((h - top - bottom) * 0.96, (w - 40) * 0.8);

    // Guide lines for the height of the letter
    ctx.strokeStyle = 'rgba(232,223,202,0.13)';
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1;
    for (const y of rows === 1 ? [cy - size * 0.42, cy + size * 0.42] : []) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(w - 16, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    if (count === 1) {
      // Where the sign came from, held behind the moving one
      if (state.position > 0.05) {
        ctx.globalAlpha = 0.13;
        drawGlyph(ctx, letters[0], { position: Math.max(0, Math.ceil(state.position - 1e-3) - 1), greekDirection: state.direction }, w / 2, cy, size, CYAN, 0.45);
        ctx.globalAlpha = 1;
      }
      ctx.save();
      ctx.shadowColor = 'rgba(244,196,48,0.35)';
      ctx.shadowBlur = 18;
      drawGlyph(ctx, letters[0], pose, w / 2, cy, size, GOLD);
      ctx.restore();
    } else {
      // Early lines run from right to left, so the letters trade places on the way to Greece.
      const reversedAt = (stage: number) => (stage <= 2 ? 1 : stage === 3 ? (1 - state.direction) / 2 : 0);
      const reversed = lerp(reversedAt(from), reversedAt(from + 1), t);
      const swing = Math.min(step, (h - top - bottom - size) / Math.max(1, perRow - 1) / rows);
      letters.forEach((letter, i) => {
        const row = Math.floor(i / perRow);
        const inRow = row === rows - 1 ? count - row * perRow : perRow;
        const offset = (i % perRow) - (inRow - 1) / 2;
        const x = w / 2 + Math.cos(reversed * Math.PI) * offset * step;
        const y = cy + (row - (rows - 1) / 2) * size * 1.35 + Math.sin(reversed * Math.PI) * offset * swing;
        drawGlyph(ctx, letter, pose, x, y, size, i % 2 ? '#FFDF7A' : GOLD);
      });
    }

    // Labels
    const pad = narrow ? 14 : 20;
    const year = lerp(STAGE_YEARS[from], STAGE_YEARS[from + 1], clamp(state.position - from, 0, 1));
    text(ctx, `c. ${formatYear(Math.round(year / 10) * 10 || 1)}`, pad, narrow ? 27 : 32, { color: '#FBF6E9', size: narrow ? 18 : 21, weight: 700 });
    text(ctx, STAGE_PLACES[near].place, pad, narrow ? 46 : 53, { color: INK, size: 13.5 });
    text(ctx, STAGE_PLACES[near].surface, pad, h - 14, { color: 'rgba(232,223,202,0.75)', size: 13, weight: 500 });

    if (count === 1) {
      const { turn, mirror } = poseFrame(letters[0], pose);
      if (LETTER_GLYPHS[letters[0]].turn && letters[0] !== 'L') {
        const r = narrow ? 17 : 20;
        const dx = w - pad - r;
        const dy = narrow ? 30 : 36;
        ctx.strokeStyle = 'rgba(92,225,230,0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dx, dy, r, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = CYAN;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(dx, dy, r, -Math.PI / 2, -Math.PI / 2 + turn * DEG);
        ctx.stroke();
        text(ctx, `Turned ${Math.round(turn)}°`, dx - r - 9, dy + 5, { color: '#CFF6F8', size: 13.5, align: 'right' });
      } else if (LETTER_GLYPHS[letters[0]].mirror && letters[0] !== 'L') {
        text(ctx, mirror < 0 ? 'Mirrored ⇄' : 'Faces left, read ←', w - pad, narrow ? 27 : 32, { color: '#CFF6F8', size: 13.5, align: 'right' });
      }
    }
    return moving;
  });

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`${letters.join('')} at ${STAGE_PLACES[Math.round(position)].place}. Drag sideways to move through time.`}
      className={`${CANVAS_CLASS} h-[320px] cursor-ew-resize touch-pan-y select-none md:h-[400px]`}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, from: shown.current.position };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag.current || Math.abs(e.clientX - drag.current.x) < 3) return;
        const width = e.currentTarget.clientWidth;
        onScrub(clamp(drag.current.from + ((e.clientX - drag.current.x) / width) * STAGE_COUNT, 0, STAGE_COUNT - 1));
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    />
  );
};

/* ==========================================================================
 * TAB 1: SCRIPT CONVERTERS
 * ======================================================================== */

/** One sign of output, paired with the typed letters that it stands for. */
export interface ScriptTile {
  source: string;
  sign: string;
  /** Sign name or sound. */
  label: string;
  /** Set when the script leaves the typed letter out. */
  dropped?: 'vowel' | 'double';
  /** Marks signs that stand for a vowel. */
  vowel?: boolean;
}

export const MAX_WORD_LENGTH = 24;

/** Keeps A to Z and single spaces, and removes accents. */
export const cleanInput = (value: string) =>
  value
    .normalize('NFD')
    .replace(/ß/g, 'ss')
    .replace(/[Øø]/g, 'o')
    .replace(/[Ææ]/g, 'ae')
    .replace(/[Łł]/g, 'l')
    .toUpperCase()
    .replace(/[^A-Z ]/g, '')
    .replace(/ +/g, ' ')
    .slice(0, MAX_WORD_LENGTH);

const DIGRAPHS = ['SH', 'CH', 'TH', 'PH', 'KH', 'TS', 'QU', 'CK'];
const isVowelLetter = (c: string) => 'AEIOU'.includes(c) && c !== '';

interface Sound {
  source: string;
  /** Sounds in lowercase: `sh`, `ch`, `th`, and `kh` count as one. */
  sounds: string[];
}

/** Splits a word into typed units and rough English sounds. */
function soundsOf(word: string): Sound[] {
  const units: Sound[] = [];
  for (let i = 0; i < word.length; i++) {
    const pair = word.slice(i, i + 2);
    const c = word[i];
    const next = word[i + 1] ?? '';
    if (DIGRAPHS.includes(pair)) {
      const sounds: Record<string, string[]> = {
        SH: ['sh'], CH: ['ch'], TH: ['th'], PH: ['f'], KH: ['kh'], TS: ['ts'], QU: ['q', 'u'], CK: ['k'],
      };
      units.push({ source: pair, sounds: sounds[pair] });
      i++;
    } else if (c === 'X') units.push({ source: c, sounds: ['k', 's'] });
    else if (c === 'C') units.push({ source: c, sounds: [next && 'EIY'.includes(next) ? 's' : 'k'] });
    else if (c === 'Y') units.push({ source: c, sounds: [isVowelLetter(next) ? 'y' : 'i'] });
    else units.push({ source: c, sounds: [c.toLowerCase()] });
  }
  return units;
}
const isVowelSound = (s: string | undefined) => !!s && 'aeiou'.includes(s);

/* ---------- Phoenician -------------------------------------------------- */

const PHOENICIAN: Record<string, [sign: string, name: string]> = {
  b: ['𐤁', 'bēt'], d: ['𐤃', 'dālet'], f: ['𐤐', 'pē'], g: ['𐤂', 'gīmel'], h: ['𐤄', 'hē'], j: ['𐤉', 'yōd'],
  k: ['𐤊', 'kāp'], l: ['𐤋', 'lāmed'], m: ['𐤌', 'mēm'], n: ['𐤍', 'nūn'], p: ['𐤐', 'pē'], q: ['𐤒', 'qōp'],
  r: ['𐤓', 'rēš'], s: ['𐤎', 'sāmek'], t: ['𐤕', 'tāw'], v: ['𐤅', 'wāw'], w: ['𐤅', 'wāw'], y: ['𐤉', 'yōd'],
  z: ['𐤆', 'zayin'], sh: ['𐤔', 'šīn'], ch: ['𐤔', 'šīn'], th: ['𐤈', 'ṭēt'], kh: ['𐤇', 'ḥēt'], ts: ['𐤑', 'ṣādē'],
};

/** Consonants only. With `matres`, yōd, wāw, and ʾālep also mark long vowels. */
export function toPhoenician(word: string, matres: boolean): ScriptTile[] {
  const units = soundsOf(word);
  const tiles: ScriptTile[] = [];
  let lastSign = '';
  units.forEach((unit, index) => {
    unit.sounds.forEach((sound, part) => {
      // The "u" of "qu" belongs to the consonant.
      if (part && isVowelSound(sound)) return;
      if (isVowelSound(sound)) {
        const helper: [string, string] | null =
          sound === 'i' ? ['𐤉', 'yōd'] : sound === 'o' || sound === 'u' ? ['𐤅', 'wāw'] : sound === 'a' && index === units.length - 1 ? ['𐤀', 'ʾālep'] : null;
        if (index === 0) {
          tiles.push({ source: unit.source, sign: '𐤀', label: 'ʾālep' });
          if (matres && helper && sound !== 'a') tiles.push({ source: '', sign: helper[0], label: helper[1], vowel: true });
        } else if (matres && helper && helper[0] !== lastSign) {
          tiles.push({ source: unit.source, sign: helper[0], label: helper[1], vowel: true });
          lastSign = helper[0];
          return;
        } else tiles.push({ source: unit.source, sign: '', label: 'not written', dropped: 'vowel' });
        lastSign = '';
        return;
      }
      const [sign, name] = PHOENICIAN[sound];
      if (sign === lastSign && units[index - 1]?.source === unit.source) {
        tiles.push({ source: unit.source, sign: '', label: 'written once', dropped: 'double' });
        return;
      }
      tiles.push({ source: part ? '' : unit.source, sign, label: name });
      lastSign = sign;
    });
  });
  return tiles;
}

/* ---------- Egyptian ---------------------------------------------------- */

const EGYPTIAN: Record<string, [sign: string, picture: string]> = {
  a: ['𓄿', 'vulture, ꜣ'], b: ['𓃀', 'foot, b'], d: ['𓂧', 'hand, d'], e: ['𓇋', 'reed, j'], f: ['𓆑', 'horned viper, f'],
  g: ['𓎼', 'jar stand, g'], h: ['𓉔', 'courtyard, h'], i: ['𓇋', 'reed, j'], j: ['𓆓', 'cobra, ḏ'], k: ['𓎡', 'basket, k'],
  l: ['𓃭', 'lion, rw'], m: ['𓅓', 'owl, m'], n: ['𓈖', 'water, n'], o: ['𓍯', 'lasso, wꜣ'], p: ['𓊪', 'stool, p'], q: ['𓈎', 'hill, q'],
  r: ['𓂋', 'mouth, r'], s: ['𓋴', 'folded cloth, s'], t: ['𓏏', 'loaf, t'], u: ['𓅱', 'quail chick, w'], v: ['𓆑', 'horned viper, f'],
  w: ['𓅱', 'quail chick, w'], y: ['𓇌', 'two reeds, y'], z: ['𓊃', 'door bolt, z'], sh: ['𓈙', 'pool, š'], ch: ['𓍿', 'tether, ṯ'],
  th: ['𓏏', 'loaf, t'], kh: ['𓐍', 'placenta (?), ḫ'],
};
/** Signs that scribes stacked in pairs to fill the space evenly. */
const LOW_SIGNS = new Set(['𓂧', '𓎡', '𓈖', '𓊪', '𓈎', '𓂋', '𓏏', '𓊃', '𓈙', '𓍿', '𓐍', '𓆑', '𓉔']);

export function toEgyptian(word: string): ScriptTile[] {
  const tiles: ScriptTile[] = [];
  for (const unit of soundsOf(word)) {
    unit.sounds.forEach((sound, i) => {
      const parts = sound === 'ts' ? ['t', 's'] : [sound];
      parts.forEach((part, k) => {
        const [sign, label] = EGYPTIAN[part];
        tiles.push({ source: i + k === 0 ? unit.source : '', sign, label, vowel: isVowelSound(part) });
      });
    });
  }
  return tiles;
}

/** Groups signs into the square blocks that Egyptian scribes used. */
export function egyptianBlocks(tiles: ScriptTile[]): string[][] {
  const blocks: string[][] = [];
  for (const { sign } of tiles) {
    const last = blocks[blocks.length - 1];
    if (last?.length === 1 && LOW_SIGNS.has(last[0]) && LOW_SIGNS.has(sign)) last.push(sign);
    else blocks.push([sign]);
  }
  return blocks;
}

/* ---------- Cuneiform --------------------------------------------------- */

const OLD_PERSIAN: Record<string, string> = {
  a: '𐎠', i: '𐎡', u: '𐎢', ka: '𐎣', ku: '𐎤', ga: '𐎥', gu: '𐎦', xa: '𐎧', ca: '𐎨', ja: '𐎩', ji: '𐎪', ta: '𐎫', tu: '𐎬',
  da: '𐎭', di: '𐎮', du: '𐎯', θa: '𐎰', pa: '𐎱', ba: '𐎲', fa: '𐎳', na: '𐎴', nu: '𐎵', ma: '𐎶', mi: '𐎷', mu: '𐎸', ya: '𐎹',
  va: '𐎺', vi: '𐎻', ra: '𐎼', ru: '𐎽', la: '𐎾', sa: '𐎿', za: '𐏀', ša: '𐏁', ha: '𐏃',
};
const PERSIAN_SOUND: Record<string, string> = { q: 'k', w: 'v', y: 'y', sh: 'š', ch: 'c', th: 'θ', kh: 'x', ts: 's' };

/** Old Persian signs stand for a consonant plus a vowel, usually "a". */
export function toOldPersian(word: string): ScriptTile[] {
  const flat = soundsOf(word).flatMap((u) => u.sounds.map((sound, i) => ({ sound, source: i ? '' : u.source })));
  const tiles: ScriptTile[] = [];
  const vowelOf = (s: string) => (s === 'e' ? 'i' : s === 'o' ? 'u' : s);
  flat.forEach(({ sound, source }, i) => {
    if (isVowelSound(sound)) {
      const v = vowelOf(sound);
      // A short "a" is already part of the sign before it.
      if (v === 'a' && i > 0 && !isVowelSound(flat[i - 1].sound) && i < flat.length - 1)
        tiles.push({ source, sign: '', label: 'inside the sign before', dropped: 'vowel' });
      else tiles.push({ source, sign: OLD_PERSIAN[v], label: v, vowel: true });
      return;
    }
    const consonant = PERSIAN_SOUND[sound] ?? sound;
    const following = isVowelSound(flat[i + 1]?.sound) ? vowelOf(flat[i + 1].sound) : 'a';
    const label = OLD_PERSIAN[consonant + following] ? consonant + following : `${consonant}a`;
    tiles.push({ source, sign: OLD_PERSIAN[label], label });
  });
  return tiles;
}

const AKKADIAN: Record<string, string> = {
  a: '𒀀', e: '𒂊', i: '𒄿', u: '𒌑',
  ba: '𒁀', be: '𒁁', bi: '𒁉', bu: '𒁍', da: '𒁕', de: '𒁲', di: '𒁲', du: '𒁺', ga: '𒂵', ge: '𒄀', gi: '𒄀', gu: '𒄖',
  ḫa: '𒄩', ḫe: '𒄭', ḫi: '𒄭', ḫu: '𒄷', ka: '𒅗', ke: '𒆠', ki: '𒆠', ku: '𒆪', la: '𒆷', le: '𒇷', li: '𒇷', lu: '𒇻',
  ma: '𒈠', me: '𒈨', mi: '𒈪', mu: '𒈬', na: '𒈾', ne: '𒉈', ni: '𒉌', nu: '𒉡', pa: '𒉺', pe: '𒉿', pi: '𒉿', pu: '𒁍',
  ra: '𒊏', re: '𒊑', ri: '𒊑', ru: '𒊒', sa: '𒊓', se: '𒋛', si: '𒋛', su: '𒋢', ša: '𒊭', še: '𒊺', ši: '𒅆', šu: '𒋗',
  ta: '𒋫', te: '𒋼', ti: '𒋾', tu: '𒌅', za: '𒍝', ze: '𒍣', zi: '𒍣', zu: '𒍪', qa: '𒋡', qe: '𒆥', qi: '𒆥', qu: '𒄣',
  wa: '𒉿', we: '𒉿', wi: '𒉿', wu: '𒉿', ya: '𒅀', ye: '𒅀', yi: '𒅀', yu: '𒅀',
  ab: '𒀊', eb: '𒅁', ib: '𒅁', ub: '𒌒', ad: '𒀜', ed: '𒀉', id: '𒀉', ud: '𒌓', ag: '𒀝', eg: '𒅅', ig: '𒅅', ug: '𒊌',
  al: '𒀠', el: '𒂖', il: '𒅋', ul: '𒌌', am: '𒄠', em: '𒅎', im: '𒅎', um: '𒌝', an: '𒀭', en: '𒂗', in: '𒅔', un: '𒌦',
  ar: '𒅈', er: '𒅕', ir: '𒅕', ur: '𒌨', az: '𒊍', ez: '𒄑', iz: '𒄑', uz: '𒊻', aš: '𒀸', eš: '𒌍', iš: '𒅖', uš: '𒍑',
  aḫ: '𒄴', eḫ: '𒄴', iḫ: '𒄴', uḫ: '𒄴',
};
const AKKADIAN_SOUND: Record<string, string> = {
  f: 'p', v: 'b', j: 'y', o: 'u', h: 'ḫ', kh: 'ḫ', sh: 'š', ch: 'š', th: 't', ts: 'ṣ',
};
/** A closing sign didn't separate b from p, d from t, g from k and q, or z from s. */
const CLOSING_SOUND: Record<string, string> = { p: 'b', t: 'd', k: 'g', q: 'g', s: 'z', ṣ: 'z' };

/** Splits a word into the open and closed syllable signs of Akkadian scribes. */
export function toAkkadian(word: string): ScriptTile[] {
  const flat = soundsOf(word).flatMap((u) =>
    u.sounds.map((s, i) => ({ sound: AKKADIAN_SOUND[s] ?? s, source: i ? '' : u.source }))
  );
  const tiles: ScriptTile[] = [];
  const isV = (i: number) => isVowelSound(flat[i]?.sound);
  const open = (consonant: string, vowel: string) => AKKADIAN[(consonant === 'ṣ' ? 'z' : consonant) + vowel];
  const src = (...at: number[]) => at.map((i) => flat[i]?.source ?? '').join('');
  let vowel = 'a';
  let i = 0;
  while (i < flat.length) {
    let consumed: number;
    let closing: number;
    if (isV(i)) {
      vowel = flat[i].sound;
      closing = i + 1;
      consumed = 1;
      const closes = closing < flat.length && !isV(closing) && !isV(closing + 1) && !'wy'.includes(flat[closing].sound);
      if (closes) {
        const c = flat[closing].sound;
        tiles.push({ source: src(i, closing), sign: AKKADIAN[vowel + (CLOSING_SOUND[c] ?? c)], label: `${vowel}${c}` });
        i += 2;
        continue;
      }
      tiles.push({ source: src(i), sign: AKKADIAN[vowel], label: vowel, vowel: true });
    } else if (isV(i + 1)) {
      const c = flat[i].sound;
      vowel = flat[i + 1].sound;
      tiles.push({ source: src(i, i + 1), sign: open(c, vowel), label: `${c}${vowel}` });
      closing = i + 2;
      consumed = 2;
      const closes = closing < flat.length && !isV(closing) && !isV(closing + 1) && !'wy'.includes(flat[closing].sound);
      if (closes) {
        const k = flat[closing].sound;
        tiles.push({ source: src(closing), sign: AKKADIAN[vowel + (CLOSING_SOUND[k] ?? k)], label: `${vowel}${k}` });
        consumed = 3;
      }
    } else {
      // No sign stands for a lone consonant, so the scribe adds a vowel.
      const later = flat.slice(i).find((f) => isVowelSound(f.sound))?.sound ?? vowel;
      const c = flat[i].sound;
      tiles.push({ source: src(i), sign: open(c, later), label: `${c}(${later})` });
      consumed = 1;
    }
    i += consumed;
  }
  return tiles;
}

/* ---------- Archaic Greek ----------------------------------------------- */

const GREEK: Record<string, [sign: string, name: string]> = {
  A: ['Α', 'alpha'], B: ['Β', 'bēta'], D: ['Δ', 'delta'], E: ['Ε', 'ei'], F: ['Φ', 'phei'], G: ['Γ', 'gamma'], H: ['Η', 'hēta, h'],
  I: ['Ι', 'iōta'], J: ['Ι', 'iōta'], K: ['Κ', 'kappa'], L: ['Λ', 'lambda'], M: ['Μ', 'mu'], N: ['Ν', 'nu'], O: ['Ο', 'ou'], P: ['Π', 'pei'],
  Q: ['Ϙ', 'qoppa'], R: ['Ρ', 'rhō'], S: ['Σ', 'sigma'], T: ['Τ', 'tau'], U: ['Υ', 'u'], V: ['Ϝ', 'wau, w'], W: ['Ϝ', 'wau, w'],
  Y: ['Υ', 'u'], Z: ['Ζ', 'zēta'], SH: ['Σ', 'sigma'], CH: ['Χ', 'chei'], TH: ['Θ', 'thēta'], PH: ['Φ', 'phei'], KH: ['Χ', 'chei'], CK: ['Κ', 'kappa'],
};
/** Greek vowel letters and the Phoenician consonants that they reuse. */
export const GREEK_VOWELS: { sign: string; letter: LetterId; from: string; consonant: string }[] = [
  { sign: 'Α', letter: 'A', from: 'ʾālep', consonant: 'a catch in the throat' },
  { sign: 'Ε', letter: 'E', from: 'hē', consonant: 'h' },
  { sign: 'Η', letter: 'H', from: 'ḥēt', consonant: 'a rough h' },
  { sign: 'Ι', letter: 'I', from: 'yōd', consonant: 'y' },
  { sign: 'Ο', letter: 'O', from: 'ʿayin', consonant: 'a tight sound deep in the throat' },
  { sign: 'Υ', letter: 'V', from: 'wāw', consonant: 'w' },
];

export function toGreek(word: string): ScriptTile[] {
  return soundsOf(word).flatMap(({ source, sounds }): ScriptTile[] => {
    const tile = (key: string, from: string): ScriptTile => ({
      source: from,
      sign: GREEK[key][0],
      label: GREEK[key][1],
      vowel: 'ΑΕΙΟΥ'.includes(GREEK[key][0]),
    });
    if (source === 'X') return [tile('KH', 'X'), tile('S', '')];
    if (source === 'QU') return [tile('Q', 'Q'), tile('U', 'U')];
    if (source === 'TS') return [tile('T', 'T'), tile('S', 'S')];
    if (source === 'C') return [tile(sounds[0] === 's' ? 'S' : 'K', 'C')];
    if (source === 'Y') return [tile(sounds[0] === 'y' ? 'I' : 'Y', 'Y')];
    return [tile(source, source)];
  });
}

/** Draws one archaic Greek character with the Greek stage of the morph shapes. */
export const ArchaicGreekSign: React.FC<{ sign: string; mirrored?: boolean; className?: string }> = ({
  sign,
  mirrored,
  className,
}) => {
  const letter = GREEK_GLYPH[sign];
  if (letter) return <StageGlyph letter={letter} stage={3} mirrored={mirrored} className={className} />;
  return (
    <svg viewBox="-6 -6 112 112" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={8.4} strokeLinecap="round" strokeLinejoin="round">
      {EXTRA_GREEK[sign]?.map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
};

/** Every ancient sign the lab can print. The modal loads web fonts for these only. */
export const SCRIPT_SIGNS = {
  phoenician: [...new Set(Object.values(PHOENICIAN).map(([s]) => s)), '𐤀', '𐤏', '𐤟'].join(''),
  egyptian: [...new Set(Object.values(EGYPTIAN).map(([s]) => s))].join(''),
  persian: `${Object.values(OLD_PERSIAN).join('')}𐏐`,
  akkadian: [...new Set(Object.values(AKKADIAN))].join(''),
};

/* ==========================================================================
 * TAB 2: TOKENS, ENVELOPES, AND TABLETS
 * ======================================================================== */

export type TokenKind = 'cone' | 'sphere' | 'ovoid' | 'disk';
export type Ledger = Record<TokenKind, number>;
export const TOKEN_KINDS: TokenKind[] = ['cone', 'sphere', 'ovoid', 'disk'];

const CLAY: Rgb = [196, 146, 98];
const CLAY_DARK: Rgb = [74, 48, 30];

/** Outline of half of each token as [radius, height], from the bottom to the top. */
const TOKEN_PROFILES: Record<TokenKind, [number, number][]> = {
  cone: [[0, -0.8], [0.62, -0.8], [0.74, -0.7], [0.12, 0.84], [0, 0.92]],
  sphere: Array.from({ length: 10 }, (_, i): [number, number] => {
    const a = -Math.PI / 2 + (i / 9) * Math.PI;
    return [Math.cos(a) * 0.82, Math.sin(a) * 0.82];
  }),
  ovoid: Array.from({ length: 10 }, (_, i): [number, number] => {
    const a = -Math.PI / 2 + (i / 9) * Math.PI;
    return [Math.cos(a) * 0.6, Math.sin(a) * 0.95];
  }),
  disk: [[0, -0.24], [0.82, -0.24], [0.94, -0.12], [0.94, 0.12], [0.82, 0.24], [0, 0.24]],
};
const LIGHT = [-0.45, 0.62, 0.64];

/** Draws a lit solid of revolution. `pitch` tips it toward the viewer, `roll` turns it. */
function drawToken(
  ctx: CanvasRenderingContext2D,
  kind: TokenKind,
  x: number,
  y: number,
  size: number,
  pitch: number,
  roll: number,
  tone = 1
) {
  const profile = TOKEN_PROFILES[kind];
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const turn = (px: number, py: number, pz: number) => {
    const y1 = py * cp - pz * sp;
    const z1 = py * sp + pz * cp;
    return [px * cr - y1 * sr, px * sr + y1 * cr, z1];
  };
  const steps = 24;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 0.8;
  for (let p = 0; p < profile.length - 1; p++) {
    const [r0, h0] = profile[p];
    const [r1, h1] = profile[p + 1];
    const length = Math.hypot(r1 - r0, h1 - h0) || 1;
    const nr = (h1 - h0) / length;
    const nh = -(r1 - r0) / length;
    for (let i = 0; i < steps; i++) {
      const a0 = (i / steps) * TAU;
      const a1 = ((i + 1) / steps) * TAU;
      const mid = (a0 + a1) / 2;
      const normal = turn(nr * Math.cos(mid), nh, nr * Math.sin(mid));
      if (normal[2] <= 0) continue;
      const light = Math.max(0, normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2]);
      const color = css(mixRgb(CLAY_DARK, [226, 178, 126], (0.2 + light * 0.86) * tone));
      ctx.beginPath();
      [[r0, h0, a0], [r0, h0, a1], [r1, h1, a1], [r1, h1, a0]].forEach(([r, h, a], k) => {
        const q = turn(r * Math.cos(a), h, r * Math.sin(a));
        if (k) ctx.lineTo(x + q[0] * size, y - q[1] * size);
        else ctx.moveTo(x + q[0] * size, y - q[1] * size);
      });
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.fill();
      ctx.stroke();
    }
  }
  const incise = (points: [number, number, number][]) => {
    ctx.beginPath();
    points.forEach(([a, b, c], i) => {
      const q = turn(a, b, c);
      if (i) ctx.lineTo(x + q[0] * size, y - q[1] * size);
      else ctx.moveTo(x + q[0] * size, y - q[1] * size);
    });
    ctx.strokeStyle = css(CLAY_DARK, 0.9);
    ctx.lineWidth = Math.max(1, size * 0.07);
    ctx.stroke();
  };
  if (kind === 'disk') {
    const face = turn(0, 1, 0)[2] > 0 ? 0.25 : -0.25;
    incise([[-0.8, face, 0], [0.8, face, 0]]);
    incise([[0, face, -0.8], [0, face, 0.8]]);
  }
  if (kind === 'ovoid') {
    const line: [number, number, number][] = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * TAU;
      if (turn(Math.cos(a), 0.55, Math.sin(a))[2] > 0.05) line.push([Math.cos(a) * 0.5, 0.55, Math.sin(a) * 0.5]);
    }
    line.sort((a, b) => a[0] - b[0]);
    if (line.length > 1) incise(line);
  }
}

/** Token on its own, for the counter buttons. */
export const TokenIcon: React.FC<{ kind: TokenKind; className?: string }> = ({ kind, className }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useStage(canvasRef, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    drawToken(ctx, kind, w / 2, h / 2, Math.min(w, h) * 0.46, kind === 'disk' ? 0.95 : 0.3, 0.12);
    return false;
  });
  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
};

/** A dent in wet clay: dark on the lit side and bright on the far lip. */
function pressDent(ctx: CanvasRenderingContext2D, path: (dx: number, dy: number) => void, size: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = 'rgba(255,226,184,0.55)';
  path(size * 0.05, size * 0.07);
  ctx.fill();
  ctx.fillStyle = css([92, 58, 34]);
  path(0, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(40,22,12,0.4)';
  path(-size * 0.04, -size * 0.05);
  ctx.save();
  ctx.clip();
  path(0, 0);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawImprint(ctx: CanvasRenderingContext2D, kind: TokenKind, x: number, y: number, size: number, alpha: number) {
  pressDent(
    ctx,
    (dx, dy) => {
      const cx = x + dx;
      const cy = y + dy;
      ctx.beginPath();
      if (kind === 'cone') {
        ctx.moveTo(cx - size * 0.5, cy - size * 0.55);
        ctx.quadraticCurveTo(cx, cy - size * 0.85, cx + size * 0.5, cy - size * 0.55);
        ctx.lineTo(cx + size * 0.08, cy + size * 0.72);
        ctx.quadraticCurveTo(cx, cy + size * 0.8, cx - size * 0.08, cy + size * 0.72);
        ctx.closePath();
      } else if (kind === 'ovoid') ctx.ellipse(cx, cy, size * 0.42, size * 0.72, 0, 0, TAU);
      else ctx.arc(cx, cy, size * (kind === 'disk' ? 0.72 : 0.56), 0, TAU);
    },
    size,
    alpha
  );
  if (kind === 'disk') {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = 'rgba(232,190,140,0.75)';
    ctx.lineWidth = Math.max(1.2, size * 0.1);
    ctx.beginPath();
    ctx.moveTo(x - size * 0.6, y);
    ctx.lineTo(x + size * 0.6, y);
    ctx.moveTo(x, y - size * 0.6);
    ctx.lineTo(x, y + size * 0.6);
    ctx.stroke();
    ctx.restore();
  }
}

/** One stylus wedge: a triangular head and a tail that thins out. */
function drawWedge(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, length: number, head: number, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  pressDent(
    ctx,
    (dx, dy) => {
      ctx.beginPath();
      ctx.moveTo(dx - head * 0.2, dy - head * 0.62);
      ctx.lineTo(dx - head * 0.2, dy + head * 0.62);
      ctx.lineTo(dx + head * 0.75, dy + head * 0.14);
      ctx.lineTo(dx + length, dy);
      ctx.lineTo(dx + head * 0.75, dy - head * 0.14);
      ctx.closePath();
    },
    head,
    alpha
  );
  ctx.restore();
}

/** Clay body that runs from a ball (`flat` 0) to a tablet (`flat` 1). */
function clayBody(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, flat: number) {
  const power = lerp(2, 5.5, flat);
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const a = (i / 80) * TAU;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const wobble = 1 + 0.008 * Math.sin(a * 5 + 1) + 0.006 * Math.sin(a * 9);
    ctx.lineTo(
      cx + Math.sign(c) * Math.abs(c) ** (2 / power) * rx * wobble,
      cy + Math.sign(s) * Math.abs(s) ** (2 / power) * ry * wobble
    );
  }
  ctx.closePath();
}

function fillClay(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, flat: number) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  const shade = ctx.createRadialGradient(cx - rx * 0.4, cy - ry * 0.5, rx * 0.05, cx, cy, Math.max(rx, ry) * lerp(1.12, 1.9, flat));
  shade.addColorStop(0, css([228, 182, 132]));
  shade.addColorStop(0.55, css(CLAY));
  shade.addColorStop(1, css(mixRgb(CLAY, CLAY_DARK, lerp(0.85, 0.5, flat))));
  ctx.fillStyle = shade;
  clayBody(ctx, cx, cy, rx, ry, flat);
  ctx.fill();
  ctx.restore();
  ctx.save();
  clayBody(ctx, cx, cy, rx, ry, flat);
  ctx.clip();
  const random = seeded(21);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = random() > 0.5 ? 'rgba(255,232,196,0.10)' : 'rgba(60,34,18,0.13)';
    ctx.fillRect(cx - rx + random() * rx * 2, cy - ry + random() * ry * 2, 1 + random() * 2.5, 1 + random() * 1.5);
  }
  ctx.restore();
}

const paintBackdrop = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  const back = ctx.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.45, Math.max(w, h) * 0.7);
  back.addColorStop(0, '#14213A');
  back.addColorStop(1, '#050C18');
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, w, h);
};

const ledgerList = (ledger: Ledger) => TOKEN_KINDS.flatMap((kind) => Array.from({ length: ledger[kind] }, (_, i) => ({ kind, key: `${kind}${i}` })));

/** Pictographs of about 3200 BCE as SVG paths in a 100 × 100 box. */
const TABLET_SIGNS = {
  grain: ['M50 94 L50 10', 'M50 30 L30 14', 'M50 30 L70 14', 'M50 46 L28 30', 'M50 46 L72 30', 'M50 62 L28 46', 'M50 62 L72 46'],
  oil: ['M36 12 L64 12', 'M42 12 L42 26 L24 48 L36 92 L64 92 L76 48 L58 26 L58 12', 'M29 60 L71 60'],
  sheep: [ring(50, 50, 38), 'M50 12 L50 88', 'M12 50 L88 50'],
};

export interface TokenLedgerCanvasProps {
  /** 0: tokens in a ball. 1: marks on the outside. 2: signs on a tablet. */
  step: 0 | 1 | 2;
  ledger: Ledger;
  sealed: boolean;
  flattened: boolean;
  /** Changes to replay the current step. */
  replay: number;
  /** Changes to smooth over the visitor's own wedges. */
  smoothed: number;
}

/** Clay tokens, a sealed envelope, and an account tablet that all hold the same ledger. */
export const TokenLedgerCanvas: React.FC<TokenLedgerCanvasProps> = ({ step, ledger, sealed, flattened, replay, smoothed }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ages = useRef(new Map<string, number>());
  const anim = useRef({ step, replay, smoothed, open: sealed ? 0 : 1, flat: 0, clock: 0 });
  const wedges = useRef<{ x: number; y: number; angle: number; length: number }[]>([]);
  const pressing = useRef(false);

  const [, force] = React.useReducer((n: number) => n + 1, 0);

  useStage(canvasRef, (ctx, w, h, dt) => {
    const state = anim.current;
    const still = prefersReducedMotion();
    if (state.step !== step || state.replay !== replay) {
      state.step = step;
      state.replay = replay;
      state.clock = 0;
      if (step === 1) state.flat = 0;
      if (step === 0) ages.current.clear();
    }
    if (state.smoothed !== smoothed) {
      state.smoothed = smoothed;
      wedges.current = [];
    }
    state.clock += dt;
    let moving = false;
    const approach = (value: number, target: number, rate: number) => {
      if (still || Math.abs(target - value) < 0.004) return target;
      moving = true;
      return value + (target - value) * Math.min(1, dt * rate);
    };

    paintBackdrop(ctx, w, h);
    const narrow = w < 520;
    const list = ledgerList(ledger);
    const cx = w / 2;
    const cy = h / 2 + 4;
    const radius = Math.min(h * 0.42, w * 0.4);

    if (step === 0) {
      state.open = approach(state.open, sealed ? 0 : 1, 6);
      fillClay(ctx, cx, cy, radius, radius * 0.96, 0);
      const holeX = radius * 0.8 * state.open;
      const holeY = radius * 0.7 * state.open;
      const live = new Set(list.map((t) => t.key));
      for (const key of ages.current.keys()) if (!live.has(key)) ages.current.delete(key);
      if (state.open > 0.02) {
        // Broken rim, dark hollow, then tokens on the inside wall
        const rim = (grow: number) => {
          const random = seeded(5);
          ctx.beginPath();
          for (let i = 0; i <= 26; i++) {
            const a = (i / 26) * TAU;
            const jag = i === 26 ? 1 : 0.95 + random() * 0.1;
            ctx.lineTo(cx + Math.cos(a) * holeX * grow * (i === 26 || i === 0 ? 1 : jag), cy - radius * 0.02 + Math.sin(a) * holeY * grow * (i === 26 || i === 0 ? 1 : jag));
          }
          ctx.closePath();
        };
        ctx.fillStyle = css([150, 104, 66]);
        rim(1.08);
        ctx.fill();
        const hollow = ctx.createRadialGradient(cx, cy + holeY * 0.3, 4, cx, cy, holeX + 4);
        hollow.addColorStop(0, '#5A3A22');
        hollow.addColorStop(1, '#1D110A');
        ctx.fillStyle = hollow;
        rim(1);
        ctx.fill();
        const size = clamp((radius * 1.02) / Math.sqrt(Math.max(4, list.length)), 9, 42) * state.open;
        const resting: (() => void)[] = [];
        list.forEach((token, i) => {
          let age = ages.current.get(token.key) ?? -i * 0.05 * (state.clock < 0.1 ? 1 : 0);
          age = still ? 2 : age + dt;
          ages.current.set(token.key, age);
          const fall = clamp(age / 0.55, 0, 1);
          if (fall < 1) moving = true;
          const spot = Math.sqrt((i + 0.5) / list.length) * 0.72;
          const angle = i * 2.39996 + 0.6;
          const tx = cx + Math.cos(angle) * spot * holeX;
          const ty = cy + Math.sin(angle) * spot * holeY;
          const random = seeded(i * 97 + token.kind.length);
          const bounce = fall < 0.8 ? (fall / 0.8) ** 2 : 1 - Math.sin(((fall - 0.8) / 0.2) * Math.PI) * 0.06;
          const y = lerp(-size * 2, ty, bounce);
          if (age < 0 && !still) return;
          const spin = (1 - fall) * 5;
          resting.push(() => drawToken(ctx, token.kind, tx, y, size, 0.45 + random() * 0.6 + spin, (random() - 0.5) * 1.5 + spin * 0.4, 1));
        });
        resting.forEach((draw) => draw());
      } else {
        ctx.strokeStyle = 'rgba(74,48,30,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy - radius * 0.02, radius * 0.16, 0.3, 2.4);
        ctx.stroke();
        text(ctx, '?', cx, cy + radius * 0.16, { size: radius * 0.46, color: 'rgba(74,48,30,0.8)', weight: 700, align: 'center' });
      }
      if (!list.length) text(ctx, 'Add a token', cx, cy + 5, { size: 15, align: 'center', color: '#F5EFE0' });
      const caption = sealed ? 'Sealed: break the ball to check it' : `${list.length} token${list.length === 1 ? '' : 's'} inside`;
      text(ctx, caption, cx, h - 13, { size: 13.5, align: 'center', color: sealed ? GOLD : INK });
    } else if (step === 1) {
      const pressTime = still ? 99 : state.clock;
      const done = pressTime >= Math.max(0, list.length - 1) * 0.16 + 0.7;
      if (!done) moving = true;
      state.flat = done ? approach(state.flat, flattened ? 1 : 0, 5) : 0;
      const rx = lerp(radius, Math.min(w * 0.42, radius * 1.45), state.flat);
      const ry = lerp(radius * 0.96, radius * 0.86, state.flat);
      fillClay(ctx, cx, cy, rx, ry, state.flat);
      const columns = Math.max(1, Math.ceil(Math.sqrt(list.length * lerp(1.15, 1.9, state.flat))));
      const rows = Math.max(1, Math.ceil(list.length / columns));
      const cell = Math.min((rx * lerp(1.32, 1.7, state.flat)) / columns, (ry * lerp(1.32, 1.6, state.flat)) / rows, 74);
      list.forEach((token, i) => {
        const row = Math.floor(i / columns);
        const inRow = Math.min(columns, list.length - row * columns);
        const x = cx + ((i % columns) - (inRow - 1) / 2) * cell;
        const y = cy + (row - (rows - 1) / 2) * cell;
        const t = clamp((pressTime - i * 0.16) / 0.7, 0, 1);
        if (t > 0.45) drawImprint(ctx, token.kind, x, y, cell * 0.4, clamp((t - 0.45) * 4, 0, 1));
        if (t > 0 && t < 1) {
          const lift = Math.abs(t - 0.5) * 2;
          ctx.globalAlpha = 1 - clamp((t - 0.7) / 0.3, 0, 1);
          drawToken(ctx, token.kind, x + lift * 26, y - lift * 46, cell * 0.42 * (1 + lift * 0.25), token.kind === 'disk' ? 1.4 : 0.4, 0.2);
          ctx.globalAlpha = 1;
        }
      });
      const caption = !list.length ? 'Add a token to press it' : state.flat > 0.5 ? 'A solid tablet says the same thing' : 'Tokens inside, the same marks outside';
      text(ctx, caption, cx, h - 13, { size: 13.5, align: 'center', color: state.flat > 0.5 ? GREEN : INK });
    } else {
      const tw = Math.min(w * 0.46, h * 0.62, 330);
      const th = h * 0.42;
      fillClay(ctx, cx, cy - 6, tw, th, 1);
      const left = cx - tw * 0.86;
      const right = cx + tw * 0.86;
      const lines = [
        { sign: TABLET_SIGNS.grain, big: ledger.sphere, small: ledger.cone },
        { sign: TABLET_SIGNS.oil, big: 0, small: ledger.ovoid },
        { sign: TABLET_SIGNS.sheep, big: 0, small: ledger.disk },
      ].filter((line) => line.big + line.small > 0);
      const lineHeight = (th * 1.76) / Math.max(1, lines.length);
      const top = cy - 6 - th * 0.88;
      let order = 0;
      const pace = 0.075;
      const written = still ? 9999 : state.clock / pace;
      let tip: [number, number] | null = null;
      const shown = (x: number, y: number) => {
        const t = clamp(written - order, 0, 1);
        order += 1;
        if (t > 0 && t < 1) tip = [x, y];
        return t;
      };
      lines.forEach((line, row) => {
        const mid = top + lineHeight * (row + 0.5);
        if (row) {
          ctx.strokeStyle = 'rgba(74,48,30,0.7)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(left, top + lineHeight * row);
          ctx.lineTo(right, top + lineHeight * row);
          ctx.stroke();
        }
        const signSize = Math.min(lineHeight * 0.78, tw * 0.5);
        const room = right - left - signSize - 14;
        const total = line.big + line.small;
        const perRow = total > 5 ? Math.ceil(total / 2) : total;
        const gap = Math.min(room / Math.max(perRow, 1), lineHeight * (total > 5 ? 0.42 : 0.6));
        for (let i = 0; i < total; i++) {
          const x = left + gap * ((i % perRow) + 0.5);
          const y = mid + (total > 5 ? (i < perRow ? -0.21 : 0.21) * lineHeight : 0);
          const t = shown(x, y);
          if (t > 0) drawImprint(ctx, i < line.big ? 'sphere' : 'cone', x, y, gap * 0.52, t);
        }
        line.sign.forEach((d) => {
          const points = samplePath(d);
          const sx = right - signSize;
          const sy = mid - signSize / 2;
          const count = Math.max(1, Math.round(points.length / 2 / 32));
          for (let part = 0; part < count; part++) {
            const a = Math.floor((part / count) * (SAMPLES - 1));
            const b = Math.floor(((part + 1) / count) * (SAMPLES - 1));
            const t = shown(sx + (points[b * 2] / 100) * signSize, sy + (points[b * 2 + 1] / 100) * signSize);
            if (t <= 0) continue;
            for (const [shift, color, width] of [[1.3, 'rgba(255,226,184,0.6)', 0.055], [0, css([84, 52, 30]), 0.055]] as const) {
              ctx.strokeStyle = color;
              ctx.lineWidth = Math.max(2, signSize * width);
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.beginPath();
              for (let i = a; i <= lerp(a, b, t); i++) {
                ctx.lineTo(sx + (points[i * 2] / 100) * signSize + shift, sy + (points[i * 2 + 1] / 100) * signSize + shift);
              }
              ctx.stroke();
            }
          }
        });
      });
      if (written < order) moving = true;
      for (const mark of wedges.current) drawWedge(ctx, mark.x * w, mark.y * h, mark.angle, mark.length, 11);
      if (tip) drawStylus(ctx, tip[0], tip[1], h * 0.42);
      if (!lines.length) text(ctx, 'Add goods to record them', cx, cy, { size: 15, align: 'center', color: '#3A2415' });
      text(ctx, wedges.current.length ? 'Your wedges are in the clay' : narrow ? 'Press or drag to add a wedge' : 'Press or drag on the clay to add your own wedge', cx, h - 13, { size: 13.5, align: 'center', color: INK });
    }
    return moving;
  });

  const place = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height, w: box.width, h: box.height };
  };
  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={
        step === 0
          ? `Hollow clay ball that holds ${ledgerList(ledger).length} tokens. ${sealed ? 'It is sealed.' : 'It is open.'}`
          : step === 1
            ? `Clay ${flattened ? 'tablet' : 'ball'} with ${ledgerList(ledger).length} token marks pressed into it.`
            : 'Clay tablet with pressed numbers and drawn signs for grain, oil, and sheep.'
      }
      className={`${CANVAS_CLASS} h-[300px] select-none md:h-[380px] ${step === 2 ? 'cursor-crosshair touch-none' : ''}`}
      onPointerDown={(e) => {
        if (step !== 2 || wedges.current.length >= 60) return;
        const at = place(e);
        wedges.current.push({ x: at.x, y: at.y, angle: Math.PI / 2, length: 30 });
        pressing.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        force();
      }}
      onPointerMove={(e) => {
        if (!pressing.current) return;
        const at = place(e);
        const mark = wedges.current[wedges.current.length - 1];
        const dx = (at.x - mark.x) * at.w;
        const dy = (at.y - mark.y) * at.h;
        const length = Math.hypot(dx, dy);
        if (length < 12) return;
        mark.angle = Math.atan2(dy, dx);
        mark.length = clamp(length, 18, 90);
        force();
      }}
      onPointerUp={() => (pressing.current = false)}
      onPointerCancel={() => (pressing.current = false)}
    />
  );
};

/** Reed stylus with its cut corner at (x, y). */
function drawStylus(ctx: CanvasRenderingContext2D, x: number, y: number, length: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.95);
  const reed = ctx.createLinearGradient(0, -7, 0, 7);
  reed.addColorStop(0, '#E9D49A');
  reed.addColorStop(1, '#8D7237');
  ctx.fillStyle = reed;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(13, -7);
  ctx.lineTo(length, -7);
  ctx.lineTo(length, 7);
  ctx.lineTo(9, 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,44,14,0.6)';
  ctx.lineWidth = 1;
  for (const at of [0.42, 0.74]) {
    ctx.beginPath();
    ctx.moveTo(length * at, -7);
    ctx.lineTo(length * at, 7);
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------- Rebus ------------------------------------------------------- */

/** Simplified line drawings of picture signs, in a 100 × 100 box. */
export const SIGN_ART = {
  bee: ['M34 58 C34 44 66 44 66 58 C66 78 56 90 50 94 C44 90 34 78 34 58', 'M35 62 L65 62', 'M38 75 L62 75', ring(50, 38, 9), 'M44 50 C20 20 4 36 12 48 C18 56 32 54 42 52', 'M56 50 C80 20 96 36 88 48 C82 56 68 54 58 52', 'M46 30 L38 18', 'M54 30 L62 18'],
  leaf: ['M20 84 C10 40 40 12 86 14 C90 58 62 90 20 84', 'M12 94 L70 30', 'M36 68 L36 46', 'M36 68 L58 68', 'M52 50 L52 32', 'M52 50 L72 50'],
  sun: [ring(50, 50, 18), 'M50 8 L50 22', 'M50 78 L50 92', 'M8 50 L22 50', 'M78 50 L92 50', 'M20 20 L30 30', 'M70 70 L80 80', 'M80 20 L70 30', 'M30 70 L20 80'],
  star: ['M50 8 L50 92', 'M8 50 L92 50', 'M20 20 L80 80', 'M80 20 L20 80'],
  arrow: ['M8 50 L90 50', 'M68 32 L92 50 L68 68', 'M8 50 L2 38', 'M20 50 L14 38', 'M8 50 L2 62', 'M20 50 L14 62'],
  reed: ['M50 94 L50 8', 'M50 34 C38 30 32 18 32 8', 'M50 34 C62 30 68 18 68 8', 'M42 58 L58 58', 'M42 76 L58 76'],
  barley: TABLET_SIGNS.grain,
  catfish: ['M8 50 C20 26 52 26 78 46 L94 34 L94 66 L78 54 C52 74 20 74 8 50', ring(24, 45, 3), 'M10 54 C4 62 4 72 8 80', 'M14 58 C12 68 14 76 20 82', 'M44 33 L54 22 L60 36'],
  chisel: ['M44 8 L56 8 L56 42 L44 42 L44 8', 'M44 42 L40 92 L60 92 L56 42', 'M42 66 L58 66'],
  owl: ['M36 16 C20 24 24 44 34 48 C22 60 26 82 44 88 L78 92 C70 74 70 58 62 46 C70 34 62 14 48 16 L36 16', ring(40, 32, 4), ring(54, 32, 4), 'M47 36 L47 43', 'M44 88 L42 96', 'M54 90 L54 97'],
  mouth: ['M10 50 C24 28 76 28 90 50', 'M10 50 C24 72 76 72 90 50'],
  wheat: ['M50 6 L50 94', 'M50 34 C38 34 28 26 20 12', 'M50 34 C62 34 72 26 80 12', 'M20 12 C14 14 12 22 14 28', 'M80 12 C86 14 88 22 86 28', 'M50 66 L26 88', 'M50 66 L74 88'],
  foot: ['M30 90 L30 26', 'M30 90 L78 90 L78 70 L58 60 L58 20', 'M44 62 L44 22'],
  jaguar: ['M14 40 C14 14 34 10 50 12 C74 12 90 26 88 50 C88 76 70 90 48 90 C26 90 14 74 14 40', 'M22 18 C16 4 34 2 38 12', 'M66 14 C72 2 88 8 82 24', ring(36, 42, 7), 'M12 58 L30 60 L30 70 L14 70', 'M32 72 L36 84 L42 74 L48 84 L54 72', ring(68, 30, 4), ring(74, 46, 4), ring(64, 58, 4), ring(56, 26, 3)],
  ba: ['M18 14 L82 14 C92 14 92 86 82 86 L18 86 C8 86 8 14 18 14', ring(50, 36, 12), 'M24 64 L76 64', 'M30 64 L30 80', 'M43 64 L43 80', 'M57 64 L57 80', 'M70 64 L70 80'],
  la: ['M18 22 L82 22 C92 22 92 80 82 80 L18 80 C8 80 8 22 18 22', ring(33, 62, 6), ring(67, 62, 6), ring(50, 38, 7), 'M42 72 L58 72'],
  ma: ['M20 34 C4 34 4 68 20 68 L80 68 C96 68 96 34 80 34 L20 34', ring(27, 51, 8), ring(73, 51, 8), 'M44 34 L44 68', 'M56 34 L56 68'],
} satisfies Record<string, string[]>;
export type SignArtId = keyof typeof SIGN_ART;

export const SignArt: React.FC<{ id: SignArtId; className?: string }> = ({ id, className }) => (
  <svg viewBox="-4 -4 108 108" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
    {SIGN_ART[id].map((d, i) => <path key={i} d={d} />)}
  </svg>
);

export interface RebusCanvasProps {
  slots: number;
  picked: { art: SignArtId; sound: string; picture: string }[];
  solved: boolean;
  /** What the sounds say, and what that means. */
  spoken: string;
  meaning: string;
}

/** Picture signs on clay. When the sounds fit, the pictures fade and the spoken word appears. */
export const RebusCanvas: React.FC<RebusCanvasProps> = ({ slots, picked, solved, spoken, meaning }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reveal = useRef(solved ? 1 : 0);

  useStage(canvasRef, (ctx, w, h, dt) => {
    let moving = false;
    if (!solved) reveal.current = 0;
    else if (prefersReducedMotion()) reveal.current = 1;
    else if (reveal.current < 1) {
      reveal.current = Math.min(1, reveal.current + dt / 2.2);
      moving = reveal.current < 1;
    }
    const t = reveal.current;
    paintBackdrop(ctx, w, h);
    const clayY = h * 0.37;
    const clayH = h * 0.29;
    fillClay(ctx, w / 2, clayY, w * 0.45, clayH, 1);
    const step = Math.min((w * 0.82) / slots, 190);
    const size = Math.min(step * 0.72, clayH * 1.25);
    const targetY = h * 0.84;
    for (let i = 0; i < slots; i++) {
      const x = w / 2 + (i - (slots - 1) / 2) * step;
      const tile = picked[i];
      if (!tile) {
        ctx.strokeStyle = 'rgba(74,48,30,0.6)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.roundRect(x - size / 2, clayY - size / 2 - 6, size, size, 10);
        ctx.stroke();
        ctx.setLineDash([]);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = lerp(1, 0.4, smooth(clamp(t * 1.6, 0, 1)));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.translate(x - size / 2, clayY - size / 2 - 8);
      ctx.scale(size / 100, size / 100);
      const art = SIGN_ART[tile.art].map((d) => new Path2D(d));
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(255,226,184,0.6)';
      ctx.save();
      ctx.translate(1.8, 2);
      art.forEach((p) => ctx.stroke(p));
      ctx.restore();
      ctx.strokeStyle = css([74, 44, 24]);
      art.forEach((p) => ctx.stroke(p));
      ctx.restore();
      text(ctx, tile.sound, x, clayY + clayH * 0.83, { color: '#3A2415', size: 15, weight: 700, align: 'center' });

      // Sound rings leave each picture and gather below
      if (t > 0 && t < 1) {
        const go = clamp(t * 1.8 - i * 0.12, 0, 1);
        ctx.strokeStyle = CYAN;
        ctx.lineWidth = 2;
        for (let r = 0; r < 3; r++) {
          const wave = (go * 1.6 + r * 0.2) % 1;
          ctx.globalAlpha = (1 - wave) * (1 - t) * 1.2 > 1 ? 1 : (1 - wave) * (1 - t) * 1.2;
          ctx.beginPath();
          ctx.arc(lerp(x, w / 2, smooth(go)), lerp(clayY, targetY - 14, smooth(go)), 8 + wave * size * 0.55, 0, TAU);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    if (t > 0.45) {
      ctx.globalAlpha = clamp((t - 0.45) / 0.4, 0, 1);
      text(ctx, spoken, w / 2, targetY - 6, { color: GOLD, size: w < 520 ? 21 : 26, weight: 700, align: 'center' });
      text(ctx, meaning, w / 2, targetY + 20, { color: '#F5EFE0', size: w < 520 ? 14 : 15.5, align: 'center' });
      ctx.globalAlpha = 1;
    } else if (!solved) {
      const said = picked.map((p) => p.sound).join(' + ');
      text(ctx, said ? `Say it aloud: ${said}` : 'Pick signs for their sound', w / 2, targetY + 4, { color: INK, size: 15, align: 'center' });
    }
    return moving;
  });
  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={solved ? `${spoken}: ${meaning}` : `Clay with ${picked.length} of ${slots} signs placed.`}
      className={`${CANVAS_CLASS} h-[270px] md:h-[320px]`}
    />
  );
};

/* ==========================================================================
 * TAB 3: STONE, POLISHED, AND METAL TOOLS
 * ======================================================================== */

export type IndustryId = 'oldowan' | 'acheulean' | 'mousterian' | 'blades' | 'neolithic' | 'metal';

/** Blows, strokes, or pumps that finish each demonstration. */
export const INDUSTRY_STEPS: Record<IndustryId, number> = {
  oldowan: 4,
  acheulean: 42,
  mousterian: 28,
  blades: 48,
  neolithic: 16,
  metal: 11,
};

type Pt = [number, number];
interface Blow {
  /** Direction that the new edge faces, in radians. */
  angle: number;
  /** Distance of the new edge from the centre. */
  reach: number;
  /** How far the scar runs over the face. */
  depth: number;
  /** Leaves the outline alone and only shapes the face. */
  faceOnly?: boolean;
}
interface KnapStep {
  outline: Pt[];
  flake: Pt[];
  blow: Blow;
  /** The new edge, and the middle of it. */
  edge: [Pt, Pt];
  hit: Pt;
}

/** Keeps the part of a polygon on one side of a line. */
function clipPolygon(poly: Pt[], nx: number, ny: number, reach: number, inside: boolean): Pt[] {
  const out: Pt[] = [];
  const side = (p: Pt) => (inside ? 1 : -1) * (reach - (p[0] * nx + p[1] * ny));
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const a = side(p);
    const b = side(q);
    if (a >= 0) out.push(p);
    if (a >= 0 !== b >= 0) {
      const t = a / (a - b);
      out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]);
    }
  });
  return out;
}

const nodule = (rx: number, ry: number, seed: number): Pt[] => {
  const random = seeded(seed);
  const phase = [random() * TAU, random() * TAU, random() * TAU];
  return Array.from({ length: 72 }, (_, i): Pt => {
    const a = (i / 72) * TAU;
    const r = 1 + 0.035 * Math.sin(2 * a + phase[0]) + 0.025 * Math.sin(3 * a + phase[1]) + 0.012 * Math.sin(7 * a + phase[2]);
    return [Math.cos(a) * rx * r, Math.sin(a) * ry * r];
  });
};

function knap(base: Pt[], blows: Blow[]): KnapStep[] {
  let outline = base;
  return blows.map((blow) => {
    const nx = Math.cos(blow.angle);
    const ny = Math.sin(blow.angle);
    let flake: Pt[] = [];
    if (!blow.faceOnly) {
      flake = clipPolygon(outline, nx, ny, blow.reach, false);
      outline = clipPolygon(outline, nx, ny, blow.reach, true);
    }
    // The stretch of outline that faces the blow
    let lo = Infinity;
    let hi = -Infinity;
    let far = -Infinity;
    for (const p of outline) far = Math.max(far, p[0] * nx + p[1] * ny);
    for (const p of outline) {
      if (p[0] * nx + p[1] * ny < far - (blow.faceOnly ? 0.06 : 0.004)) continue;
      const along = -p[0] * ny + p[1] * nx;
      lo = Math.min(lo, along);
      hi = Math.max(hi, along);
    }
    if (hi - lo < 0.12) {
      const mid = (hi + lo) / 2;
      lo = mid - 0.12;
      hi = mid + 0.12;
    }
    const at = (along: number): Pt => [far * nx - along * ny, far * ny + along * nx];
    return { outline, flake, blow, edge: [at(lo), at(hi)] as [Pt, Pt], hit: at((lo + hi) / 2) };
  });
}

/** One blow for each side of a convex target outline. */
function blowsAround(target: Pt[], margin: number, depth: number, stride: number, seed: number): Blow[] {
  const random = seeded(seed);
  const n = target.length;
  return Array.from({ length: n }, (_, k) => {
    const i = (k * stride) % n;
    const p = target[i];
    const q = target[(i + 1) % n];
    const angle = Math.atan2(-(q[0] - p[0]), q[1] - p[1]);
    return {
      angle: angle + (random() - 0.5) * margin * 0.8,
      reach: p[0] * Math.cos(angle) + p[1] * Math.sin(angle) + margin * (0.75 + random() * 0.5),
      depth: depth * (0.8 + random() * 0.4),
    };
  });
}

const HANDAXE: Pt[] = (() => {
  const right: Pt[] = [[0.04, -1.02], [0.24, -0.66], [0.42, -0.26], [0.55, 0.1], [0.6, 0.42], [0.5, 0.72], [0.26, 0.92]];
  return [...right, ...right.map(([x, y]): Pt => [-x, y]).reverse()];
})();
const oval = (rx: number, ry: number, n: number): Pt[] =>
  Array.from({ length: n }, (_, i): Pt => [Math.cos((i / n) * TAU - 1.2) * rx, Math.sin((i / n) * TAU - 1.2) * ry]);
const AXE_BLANK: Pt[] = (() => {
  const right: Pt[] = [[0.24, -0.98], [0.34, -0.5], [0.44, 0.1], [0.52, 0.6], [0.36, 0.9]];
  return [...right, ...right.map(([x, y]): Pt => [-x, y]).reverse()];
})();

interface KnapPlan {
  base: Pt[];
  steps: KnapStep[];
}
const planCache = new Map<IndustryId, KnapPlan>();
function knapPlan(id: IndustryId): KnapPlan {
  const cached = planCache.get(id);
  if (cached) return cached;
  let base: Pt[];
  let blows: Blow[];
  if (id === 'oldowan') {
    base = nodule(0.98, 0.84, 3);
    blows = [-82, -50, -20, 8].map((deg, i) => ({ angle: deg * DEG, reach: [0.62, 0.7, 0.72, 0.8][i], depth: 0.72 }));
  } else if (id === 'acheulean') {
    base = nodule(0.86, 1.14, 11);
    blows = [
      ...blowsAround(HANDAXE, 0.14, 0.6, 5, 2),
      ...blowsAround(HANDAXE, 0.06, 0.44, 5, 9),
      ...blowsAround(HANDAXE, 0, 0.26, 3, 4),
    ];
  } else if (id === 'mousterian') {
    base = nodule(0.98, 1.08, 17);
    const target = oval(0.82, 0.94, 14);
    const random = seeded(8);
    blows = [
      ...blowsAround(target, 0, 0.3, 5, 6),
      ...Array.from({ length: 12 }, (_, i): Blow => ({ angle: ((i * 5) % 12) * 30 * DEG + 0.2, reach: 0, depth: 0.62 + random() * 0.2, faceOnly: true })),
      { angle: Math.PI / 2, reach: 0.8, depth: 0.16 },
    ];
  } else {
    base = nodule(0.74, 1.12, 23);
    blows = [...blowsAround(AXE_BLANK, 0.06, 0.4, 3, 5), ...blowsAround(AXE_BLANK, 0, 0.3, 7, 12)];
  }
  const plan = { base, steps: knap(base, blows) };
  planCache.set(id, plan);
  return plan;
}

const trace = (ctx: CanvasRenderingContext2D, poly: Pt[], x: number, y: number, scale: number) => {
  ctx.beginPath();
  poly.forEach(([px, py], i) => (i ? ctx.lineTo(x + px * scale, y + py * scale) : ctx.moveTo(x + px * scale, y + py * scale)));
  ctx.closePath();
};

const CORTEX: Rgb = [164, 142, 112];
const FLINT: Rgb = [104, 118, 138];

/** Draws a stone after `done` blows. `polish` fades the scars into a smooth face. */
function drawKnapped(ctx: CanvasRenderingContext2D, plan: KnapPlan, done: number, x: number, y: number, scale: number, polish = 0) {
  const outline = done > 0 ? plan.steps[done - 1].outline : plan.base;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;
  const body = ctx.createRadialGradient(x - scale * 0.35, y - scale * 0.5, scale * 0.1, x, y, scale * 1.35);
  const face = polish > 0 ? mixRgb(CORTEX, [96, 138, 122], polish) : CORTEX;
  body.addColorStop(0, css(mixRgb(face, [255, 246, 226], 0.3)));
  body.addColorStop(0.6, css(face));
  body.addColorStop(1, css(mixRgb(face, [30, 26, 24], 0.55)));
  ctx.fillStyle = body;
  trace(ctx, outline, x, y, scale);
  ctx.fill();
  ctx.restore();

  ctx.save();
  trace(ctx, outline, x, y, scale);
  ctx.clip();
  ctx.globalAlpha = 1 - polish;
  for (let i = 0; i < done; i++) {
    const { blow, edge, hit } = plan.steps[i];
    const nx = Math.cos(blow.angle);
    const ny = Math.sin(blow.angle);
    const spread = 1.12;
    const p: Pt = [lerp(hit[0], edge[0][0], spread) + nx * 0.08, lerp(hit[1], edge[0][1], spread) + ny * 0.08];
    const q: Pt = [lerp(hit[0], edge[1][0], spread) + nx * 0.08, lerp(hit[1], edge[1][1], spread) + ny * 0.08];
    const tip: Pt = [hit[0] - nx * blow.depth, hit[1] - ny * blow.depth];
    const random = seeded(i * 31 + 5);
    const lit = clamp(0.5 - (nx * -0.5 + ny * -0.62) * -0.42 + (random() - 0.5) * 0.24, 0, 1);
    ctx.fillStyle = css(mixRgb([54, 62, 76], [176, 190, 208], lit));
    const scar = (shrink: number) => {
      const to = (point: Pt): Pt => [lerp(hit[0], point[0], shrink), lerp(hit[1], point[1], shrink)];
      const [a, b, c] = [to(p), to(q), to(tip)];
      ctx.beginPath();
      ctx.moveTo(x + a[0] * scale, y + a[1] * scale);
      ctx.bezierCurveTo(x + lerp(a[0], c[0], 0.75) * scale, y + lerp(a[1], c[1], 0.75) * scale, x + c[0] * scale, y + c[1] * scale, x + c[0] * scale, y + c[1] * scale);
      ctx.bezierCurveTo(x + c[0] * scale, y + c[1] * scale, x + lerp(b[0], c[0], 0.75) * scale, y + lerp(b[1], c[1], 0.75) * scale, x + b[0] * scale, y + b[1] * scale);
    };
    scar(1);
    ctx.fill();
    ctx.strokeStyle = 'rgba(18,24,34,0.6)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // Ripples spread through flint from the point of the blow
    ctx.strokeStyle = 'rgba(235,242,250,0.16)';
    ctx.lineWidth = 0.9;
    for (const ripple of [0.35, 0.58, 0.8]) {
      scar(ripple);
      ctx.stroke();
    }
  }
  ctx.restore();

  if (polish > 0) {
    ctx.save();
    trace(ctx, outline, x, y, scale);
    ctx.clip();
    const gloss = ctx.createLinearGradient(x - scale * 0.5, y - scale, x + scale * 0.5, y + scale);
    gloss.addColorStop(0.2, 'rgba(255,255,255,0)');
    gloss.addColorStop(0.4, `rgba(255,255,255,${0.42 * polish})`);
    gloss.addColorStop(0.55, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(x - scale * 1.3, y - scale * 1.3, scale * 2.6, scale * 2.6);
    ctx.restore();
  }
  return outline;
}

/** Marks the parts of the outline that a blow has sharpened. */
function drawSharpEdge(ctx: CanvasRenderingContext2D, plan: KnapPlan, done: number, x: number, y: number, scale: number) {
  if (!done) return;
  const outline = plan.steps[done - 1].outline;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length];
    const sharp = plan.steps.slice(0, done).some(({ blow }) => {
      if (blow.faceOnly) return false;
      const nx = Math.cos(blow.angle);
      const ny = Math.sin(blow.angle);
      return Math.abs(p[0] * nx + p[1] * ny - blow.reach) < 1e-4 && Math.abs(q[0] * nx + q[1] * ny - blow.reach) < 1e-4;
    });
    if (!sharp) return;
    ctx.moveTo(x + p[0] * scale, y + p[1] * scale);
    ctx.lineTo(x + q[0] * scale, y + q[1] * scale);
  });
  ctx.stroke();
}

/** Hammer that lands on (x, y) along `angle`, with an arrow for the blow. */
function drawHammer(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, swing: number, size: number, antler = false) {
  const lift = 1 - swing;
  const hx = x + Math.cos(angle) * (size * 0.92 + lift * size * 2.2);
  const hy = y + Math.sin(angle) * (size * 0.92 + lift * size * 2.2);
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle);
  const stone = ctx.createRadialGradient(-size * 0.2, -size * 0.3, 2, 0, 0, size * 1.1);
  stone.addColorStop(0, antler ? '#F1DFBC' : '#C9B7A6');
  stone.addColorStop(1, antler ? '#8C6F45' : '#5E5048');
  ctx.fillStyle = stone;
  ctx.beginPath();
  if (antler) ctx.roundRect(-size * 0.9, -size * 0.34, size * 3, size * 0.68, size * 0.32);
  else ctx.ellipse(0, 0, size * 0.92, size * 0.78, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = CORAL;
  ctx.fillStyle = CORAL;
  ctx.lineWidth = 2.4;
  const from: Pt = [x + Math.cos(angle) * size * 3.1 - Math.sin(angle) * size, y + Math.sin(angle) * size * 3.1 + Math.cos(angle) * size];
  const to: Pt = [x + Math.cos(angle) * size * 1.2 - Math.sin(angle) * size, y + Math.sin(angle) * size * 1.2 + Math.cos(angle) * size];
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.stroke();
  ctx.translate(...to);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(-9, 0);
  ctx.lineTo(3, -5.5);
  ctx.lineTo(3, 5.5);
  ctx.fill();
  ctx.restore();
}

function drawBlade(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, lean = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  const outline: Pt[] = [[-0.34, -0.5], [0.34, -0.5], [0.5, -0.2], [0.42, 0.38], [0.06, 0.5], [-0.4, 0.36], [-0.5, -0.2]];
  const at = ([px, py]: Pt): Pt => [px * width, py * height];
  ctx.beginPath();
  outline.forEach((p, i) => (i ? ctx.lineTo(...at(p)) : ctx.moveTo(...at(p))));
  ctx.closePath();
  const shade = ctx.createLinearGradient(-width / 2, 0, width / 2, 0);
  shade.addColorStop(0, '#8292A8');
  shade.addColorStop(0.48, '#D2DCE8');
  shade.addColorStop(0.52, '#5C6A7E');
  shade.addColorStop(1, '#76869C');
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(...at(outline[1]));
  ctx.lineTo(...at(outline[2]));
  ctx.lineTo(...at(outline[3]));
  ctx.moveTo(...at(outline[0]));
  ctx.lineTo(...at(outline[6]));
  ctx.lineTo(...at(outline[5]));
  ctx.stroke();
  ctx.restore();
}

/** Metal colour from copper to bronze. */
const metalRgb = (tin: number): Rgb => mixRgb([214, 118, 74], [222, 172, 84], clamp(tin / 12, 0, 1));
/** Approximate melting point. Tin lowers it by about 7 °C per percent. */
export const meltingPoint = (tin: number) => Math.round(1085 - tin * 7);
/** Furnace temperature after each pump of the bellows. */
export const furnaceHeat = (pumps: number) => Math.round(20 + 1230 * (1 - Math.exp(-pumps / 4.2)));

export interface LithicToolkitCanvasProps {
  industry: IndustryId;
  /** Blows so far. The canvas plays each one that it hasn't shown yet. */
  strikes: number;
  /** Tin share of the metal, in percent. */
  tin: number;
  onStrike: () => void;
}

/** Shapes a tool one blow at a time. Click or tap the stone to strike. */
export const LithicToolkitCanvas: React.FC<LithicToolkitCanvasProps> = ({ industry, strikes, tin, onStrike }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shown = useRef({ industry, at: strikes });

  useStage(canvasRef, (ctx, w, h, dt) => {
    const state = shown.current;
    if (state.industry !== industry || strikes < state.at) {
      state.industry = industry;
      state.at = strikes < state.at && state.industry === industry ? strikes : Math.min(strikes, state.at);
      if (strikes === 0) state.at = 0;
    }
    let moving = false;
    const gap = strikes - state.at;
    if (gap > 0) {
      if (prefersReducedMotion()) state.at = strikes;
      else {
        state.at = Math.min(strikes, state.at + dt * Math.max(2.4, gap * 2.6));
        moving = state.at < strikes;
      }
    }
    const total = INDUSTRY_STEPS[industry];
    const done = Math.min(total, Math.floor(state.at + 1e-6));
    const part = state.at - done;
    const swing = clamp(part / 0.4, 0, 1);
    const fly = clamp((part - 0.4) / 0.6, 0, 1);
    const landed = part > 0.4 ? done + 1 : done;
    const wide = w > 560;

    paintBackdrop(ctx, w, h);
    ctx.fillStyle = 'rgba(232,223,202,0.05)';
    ctx.fillRect(0, h - 42, w, 42);

    if (industry === 'oldowan' || industry === 'acheulean' || industry === 'mousterian') {
      const plan = knapPlan(industry);
      const scale = Math.min(h * 0.33, w * (wide ? 0.24 : 0.29));
      const x = wide ? w * 0.36 : w * 0.37;
      const y = h * 0.5;
      const knapped = Math.min(landed, plan.steps.length);
      drawKnapped(ctx, plan, knapped, x, y, scale);
      if (industry !== 'mousterian') drawSharpEdge(ctx, plan, knapped, x, y, scale);

      // Waste flakes on the ground
      const random = seeded(77);
      for (let i = 0; i < knapped; i++) {
        const step = plan.steps[i];
        if (step.flake.length < 3 || industry === 'oldowan') continue;
        const gx = x + (random() - 0.5) * scale * 2.9;
        const gy = h - 26 + random() * 14;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(random() * TAU);
        ctx.fillStyle = css(mixRgb(FLINT, [190, 200, 214], random() * 0.6), 0.9);
        ctx.beginPath();
        ctx.ellipse(0, 0, 5 + random() * 8, 2.5 + random() * 2.5, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      // The Oldowan flakes are the sharp tools, so they stay in view
      if (industry === 'oldowan') {
        const fs = scale * (wide ? 1.05 : 0.86);
        for (let i = 0; i < knapped; i++) {
          const flake = plan.steps[i].flake;
          if (flake.length < 3) continue;
          const mx = flake.reduce((sum, p) => sum + p[0], 0) / flake.length;
          const my = flake.reduce((sum, p) => sum + p[1], 0) / flake.length;
          const sx = wide ? w * 0.7 + (i % 2) * scale * 1.05 : w * 0.82;
          const sy = wide ? h * 0.36 + Math.floor(i / 2) * scale * 0.95 : h * 0.24 + i * scale * 0.56;
          const t = i === landed - 1 && part > 0.4 ? smooth(fly) : 1;
          const fx = lerp(x + mx * scale, sx, t);
          const fy = lerp(y + my * scale, sy, t) - Math.sin(t * Math.PI) * 30;
          const local = flake.map(([a, b]): Pt => [a - mx, b - my]);
          trace(ctx, local, fx, fy, fs);
          ctx.fillStyle = css([150, 164, 184]);
          ctx.fill();
          ctx.strokeStyle = GOLD;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else if (part > 0.4 && plan.steps[done]?.flake.length > 2 && fly < 1) {
        const { flake, blow } = plan.steps[done];
        ctx.globalAlpha = 1 - fly * 0.7;
        trace(ctx, flake, x + Math.cos(blow.angle) * fly * 60, y + Math.sin(blow.angle) * fly * 40 + fly * fly * scale * 1.1, scale);
        ctx.fillStyle = css([170, 184, 204]);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      if (industry === 'acheulean') {
        // Edge-on view: both faces thin toward the middle
        const px = wide ? w * 0.76 : w * 0.84;
        const thick = lerp(0.62, 0.24, knapped / plan.steps.length);
        const ph = scale * lerp(1.08, 0.98, knapped / plan.steps.length);
        const zig = seeded(12);
        const left: Pt[] = [];
        const right: Pt[] = [];
        for (let i = 0; i <= 14; i++) {
          const v = i / 14;
          const bulge = Math.sin(Math.PI * v ** 0.72) * thick * scale * 0.62;
          left.push([px - bulge - zig() * 3, y - ph + v * ph * 2]);
          right.push([px + bulge + zig() * 3, y - ph + v * ph * 2]);
        }
        ctx.beginPath();
        [...left, ...right.reverse()].forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
        ctx.closePath();
        const sideShade = ctx.createLinearGradient(px - scale * thick, 0, px + scale * thick, 0);
        sideShade.addColorStop(0, '#B9C6D6');
        sideShade.addColorStop(1, '#465266');
        ctx.fillStyle = sideShade;
        ctx.fill();
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 14; i++) ctx.lineTo(px + (i % 2 ? 2.4 : -2.4) * (knapped / plan.steps.length), y - ph + (i / 14) * ph * 2);
        ctx.stroke();
        text(ctx, 'Edge-on', px, h - 52, { size: 13, align: 'center' });
        if (knapped >= plan.steps.length) {
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = CYAN;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x, y - scale * 1.18);
          ctx.lineTo(x, y + scale * 1.12);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      if (industry === 'mousterian') {
        const point: Pt[] = [[0, -0.62], [0.2, -0.05], [0.34, 0.46], [0.16, 0.62], [-0.16, 0.62], [-0.34, 0.46], [-0.2, -0.05]];
        const lastBlow = total - 1;
        const free = state.at >= total ? 1 : done === lastBlow && part > 0.4 ? smooth(fly) : 0;
        if (landed >= lastBlow) {
          // Guide ridges, then the hollow that the point leaves behind
          trace(ctx, point, x, y, scale);
          if (free > 0) {
            ctx.fillStyle = 'rgba(30,38,52,0.85)';
            ctx.fill();
          }
          ctx.strokeStyle = GOLD;
          ctx.lineWidth = 2;
          ctx.setLineDash(free > 0 ? [] : [5, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        const tx = wide ? w * 0.76 : w * 0.82;
        if (free > 0) {
          const fx = lerp(x, tx, free);
          const fy = lerp(y, h * 0.36, free) - Math.sin(free * Math.PI) * 34;
          const fs = scale * lerp(1, wide ? 1 : 0.8, free);
          if (free >= 1) {
            // Wooden shaft, birch tar, and binding
            const wood = ctx.createLinearGradient(fx - 8, 0, fx + 8, 0);
            wood.addColorStop(0, '#6E4B2A');
            wood.addColorStop(0.5, '#B98A55');
            wood.addColorStop(1, '#5A3B20');
            ctx.fillStyle = wood;
            ctx.fillRect(fx - 8, fy + fs * 0.4, 16, h);
          }
          trace(ctx, point, fx, fy, fs);
          const shine = ctx.createLinearGradient(fx - fs * 0.3, 0, fx + fs * 0.3, 0);
          shine.addColorStop(0, '#9FB0C6');
          shine.addColorStop(0.5, '#E2EAF3');
          shine.addColorStop(0.52, '#66758B');
          shine.addColorStop(1, '#8595AC');
          ctx.fillStyle = shine;
          ctx.fill();
          ctx.strokeStyle = GOLD;
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.strokeStyle = 'rgba(20,28,40,0.7)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(fx, fy - fs * 0.6);
          ctx.lineTo(fx, fy);
          ctx.lineTo(fx - fs * 0.16, fy + fs * 0.6);
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + fs * 0.16, fy + fs * 0.6);
          ctx.stroke();
          if (free >= 1) {
            ctx.fillStyle = '#17110D';
            ctx.beginPath();
            ctx.roundRect(fx - fs * 0.21, fy + fs * 0.4, fs * 0.42, fs * 0.42, 6);
            ctx.fill();
            ctx.strokeStyle = '#C9A876';
            ctx.lineWidth = 2;
            for (let i = 0; i < 4; i++) {
              ctx.beginPath();
              ctx.moveTo(fx - fs * 0.21, fy + fs * (0.5 + i * 0.08));
              ctx.lineTo(fx + fs * 0.21, fy + fs * (0.47 + i * 0.08));
              ctx.stroke();
            }
          }
        }
      }
      if (part > 0 && part < 0.7 && done < total) {
        const last = industry === 'mousterian' && done === total - 1;
        const next = last ? { hit: [0, 0.8] as Pt, blow: { angle: Math.PI / 2 } } : plan.steps[done];
        const soft = industry !== 'oldowan' && done >= 28 && !last;
        drawHammer(ctx, x + next.hit[0] * scale, y + next.hit[1] * scale, next.blow.angle, swing, scale * 0.2, soft);
        if (part > 0.36 && part < 0.6) {
          ctx.strokeStyle = '#FFF3C4';
          ctx.lineWidth = 2;
          for (let i = 0; i < 7; i++) {
            const a = next.blow.angle + (i - 3) * 0.42;
            ctx.beginPath();
            ctx.moveTo(x + next.hit[0] * scale + Math.cos(a) * 6, y + next.hit[1] * scale + Math.sin(a) * 6);
            ctx.lineTo(x + next.hit[0] * scale + Math.cos(a) * 17, y + next.hit[1] * scale + Math.sin(a) * 17);
            ctx.stroke();
          }
        }
      }
    } else if (industry === 'blades') {
      const cx = wide ? w * 0.2 : w * 0.24;
      const cy = h * 0.46;
      const shrink = lerp(1, 0.46, landed / total);
      const rx = Math.min(h * 0.27, w * 0.17) * shrink;
      const ry = rx * 0.34;
      const top = cy - h * 0.25;
      const tall = h * 0.58;
      const flutes = 11;
      const rim = (j: number): Pt => {
        const a = (j / flutes) * Math.PI;
        return [cx + Math.cos(a) * rx, top + Math.sin(a) * ry];
      };
      for (let j = 0; j < flutes; j++) {
        const a = rim(j);
        const b = rim(j + 1);
        ctx.beginPath();
        ctx.moveTo(...a);
        ctx.quadraticCurveTo(lerp(a[0], cx, 0.2), top + tall * 0.6, lerp(a[0], cx, 0.82), top + tall);
        ctx.lineTo(lerp(b[0], cx, 0.82), top + tall);
        ctx.quadraticCurveTo(lerp(b[0], cx, 0.2), top + tall * 0.6, ...b);
        ctx.closePath();
        const lit = clamp(0.25 + (j / flutes) * 0.75 + ((j + landed) % 2 ? 0.1 : -0.08), 0, 1);
        ctx.fillStyle = css(mixRgb([52, 60, 74], [172, 186, 206], lit));
        ctx.fill();
        ctx.strokeStyle = 'rgba(16,22,32,0.7)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(cx, top, rx, ry, 0, 0, TAU);
      ctx.fillStyle = '#A9B7C9';
      ctx.fill();
      ctx.strokeStyle = 'rgba(16,22,32,0.6)';
      ctx.stroke();

      const columns = wide ? 16 : 12;
      const rows = Math.ceil(total / columns);
      const areaX = wide ? w * 0.4 : w * 0.46;
      const areaW = w - areaX - 16;
      const areaTop = 56;
      const rowH = (h - areaTop - 46) / rows;
      const cellW = areaW / columns;
      const flute = (landed * 3) % (flutes - 4) + 2;
      const hit = rim(flute);
      for (let i = 0; i < landed; i++) {
        const t = i === landed - 1 && part > 0.4 ? smooth(fly) : 1;
        const bx = areaX + (i % columns) * cellW + cellW / 2;
        const by = areaTop + (Math.floor(i / columns) + 0.5) * rowH;
        const bh = Math.min(rowH * 0.88, h * 0.4) * lerp(1, 0.8, i / total);
        drawBlade(ctx, lerp(hit[0], bx, t), lerp(top + tall * 0.5, by, t) - Math.sin(t * Math.PI) * 24, Math.min(cellW * 0.62, 15), bh, (1 - t) * 0.6);
      }
      if (part > 0 && part < 0.7) drawHammer(ctx, hit[0], hit[1], -Math.PI / 2 + 0.25, swing, Math.min(20, h * 0.05), true);
    } else if (industry === 'neolithic') {
      const plan = knapPlan('neolithic');
      const p = state.at / total;
      const slide = Math.sin(part * TAU) * w * 0.07;
      const scale = Math.min(h * 0.3, w * 0.24);
      const finished = p >= 1;
      const x = w * 0.5 + (finished ? 0 : slide);
      const slabY = h * 0.78;
      if (!finished) {
        ctx.fillStyle = '#7C6A55';
        ctx.beginPath();
        ctx.roundRect(w * 0.14, slabY, w * 0.72, h * 0.12, 12);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,236,204,0.14)';
        ctx.fillRect(w * 0.18, slabY + 5, w * 0.64, 4);
        const random = seeded(Math.floor(state.at * 8));
        ctx.fillStyle = 'rgba(206,226,236,0.55)';
        if (part > 0) for (let i = 0; i < 16; i++) ctx.fillRect(x + (random() - 0.5) * scale * 2, slabY - random() * 12, 2.4, 2.4);
        ctx.save();
        ctx.translate(x, slabY - scale * 0.46);
        ctx.rotate(Math.PI / 2 - 0.12);
        drawKnapped(ctx, plan, plan.steps.length, 0, 0, scale, smooth(p));
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(w * 0.5, h * 0.5);
        ctx.rotate(-0.42);
        const wood = ctx.createLinearGradient(0, -12, 0, 12);
        wood.addColorStop(0, '#C99A63');
        wood.addColorStop(1, '#65431F');
        ctx.fillStyle = wood;
        ctx.beginPath();
        ctx.roundRect(-w * 0.06 - scale * 0.5, -11, Math.min(w * 0.52, scale * 3.1), 22, 10);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-scale * 0.2, 0, scale * 0.42, scale * 0.25, 0, 0, TAU);
        ctx.fill();
        ctx.translate(-scale * 0.2, scale * 0.18);
        drawKnapped(ctx, plan, plan.steps.length, 0, 0, scale * 0.92, 1);
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-0.5 * scale * 0.92, 0.62 * scale * 0.92);
        ctx.lineTo(-0.36 * scale * 0.92, 0.9 * scale * 0.92);
        ctx.lineTo(0.36 * scale * 0.92, 0.9 * scale * 0.92);
        ctx.lineTo(0.5 * scale * 0.92, 0.62 * scale * 0.92);
        ctx.stroke();
        ctx.fillStyle = wood;
        ctx.fillRect(-scale * 0.46, -scale * 0.27, scale * 0.92, 17);
        ctx.restore();
      }
      text(ctx, finished ? 'Hafted and ready to fell a tree' : `Surface ground smooth: ${Math.round(p * 100)}%`, w / 2, h - 15, { size: 13.5, align: 'center' });
    } else {
      const pumps = Math.min(state.at, total - 1);
      const heat = furnaceHeat(pumps);
      const melt = meltingPoint(tin);
      const molten = clamp((heat - melt + 30) / 30, 0, 1);
      const reduced = clamp((heat - 700) / 250, 0, 1);
      const glow = clamp((heat - 300) / 800, 0, 1);
      const pour = clamp(state.at - (total - 1), 0, 1);
      const metal = metalRgb(tin);
      const fx = wide ? w * 0.36 : w * 0.38;
      const fw = Math.min(w * 0.19, 120);
      const top = h * 0.2;
      const base = h - 44;
      // Clay shaft, cut open
      ctx.fillStyle = '#8A5A3C';
      ctx.beginPath();
      ctx.moveTo(fx - fw * 0.82, top);
      ctx.lineTo(fx + fw * 0.82, top);
      ctx.lineTo(fx + fw * 1.12, base);
      ctx.lineTo(fx - fw * 1.12, base);
      ctx.closePath();
      ctx.fill();
      const fire = ctx.createRadialGradient(fx, base - h * 0.18, 6, fx, base - h * 0.2, h * 0.46);
      fire.addColorStop(0, css(mixRgb([44, 34, 32], [255, 226, 140], glow)));
      fire.addColorStop(0.5, css(mixRgb([34, 26, 26], [240, 112, 40], glow)));
      fire.addColorStop(1, css(mixRgb([24, 18, 20], [120, 32, 16], glow)));
      ctx.fillStyle = fire;
      ctx.beginPath();
      ctx.moveTo(fx - fw * 0.6, top);
      ctx.lineTo(fx + fw * 0.6, top);
      ctx.lineTo(fx + fw * 0.84, base - 8);
      ctx.lineTo(fx - fw * 0.84, base - 8);
      ctx.closePath();
      ctx.fill();
      const random = seeded(41);
      for (let i = 0; i < 46; i++) {
        const v = random();
        const y = lerp(top + 14, base - 16, v);
        const half = fw * lerp(0.54, 0.76, v);
        ctx.fillStyle = css(mixRgb([26, 22, 24], [255, 140, 50], glow * random()), 0.85);
        ctx.beginPath();
        ctx.arc(fx + (random() - 0.5) * 2 * half, y, 4 + random() * 5, 0, TAU);
        ctx.fill();
      }
      // Crucible: green ore, then metal beads, then liquid
      const cy = base - h * 0.2;
      const cw = fw * 0.42;
      const level = 1 - pour * 0.85;
      ctx.fillStyle = '#D9B48C';
      ctx.beginPath();
      ctx.moveTo(fx - cw * 1.2, cy - 12);
      ctx.quadraticCurveTo(fx - cw, cy + cw * 0.95, fx, cy + cw * 0.95);
      ctx.quadraticCurveTo(fx + cw, cy + cw * 0.95, fx + cw * 1.2, cy - 12);
      ctx.closePath();
      ctx.fill();
      if (molten < 1) {
        const lumps = seeded(3);
        for (let i = 0; i < 13; i++) {
          ctx.fillStyle = css(mixRgb([52, 168, 122], metal, clamp(reduced * 1.5 - lumps() * 0.5, 0, 1)), 1 - molten);
          ctx.beginPath();
          ctx.arc(fx + (lumps() - 0.5) * cw * 1.7, cy - 8 + lumps() * 8, 5 + lumps() * 5, 0, TAU);
          ctx.fill();
        }
      }
      if (molten > 0) {
        ctx.fillStyle = css(mixRgb(metal, [255, 214, 120], 0.55), molten);
        ctx.beginPath();
        ctx.ellipse(fx, cy - 8 + (1 - level) * cw * 0.6, cw * 1.08 * level, 9 * level, 0, 0, TAU);
        ctx.fill();
      }
      // Bellows and clay nozzle
      const squeeze = part > 0 && done < total - 1 ? Math.sin(part * Math.PI) : 0;
      const bx = fx - fw * 1.12;
      ctx.fillStyle = '#C49468';
      ctx.fillRect(bx - 20, base - h * 0.09 - 5, 44, 10);
      ctx.fillStyle = '#6B4526';
      ctx.beginPath();
      ctx.ellipse(Math.max(26, bx - 44), base - h * 0.09, 24, lerp(26, 11, squeeze), 0, 0, TAU);
      ctx.fill();
      // Thermometer
      const gx = wide ? w * 0.57 : w * 0.66;
      const gTop = 58;
      const gBase = h - 58;
      const toY = (value: number) => lerp(gBase, gTop, value / 1250);
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.beginPath();
      ctx.roundRect(gx, gTop, 12, gBase - gTop, 6);
      ctx.fill();
      const bar = ctx.createLinearGradient(0, gBase, 0, gTop);
      bar.addColorStop(0, '#B3401F');
      bar.addColorStop(1, '#FFD27A');
      ctx.fillStyle = bar;
      ctx.beginPath();
      ctx.roundRect(gx, toY(heat), 12, gBase - toY(heat), 6);
      ctx.fill();
      ctx.strokeStyle = CYAN;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx - 5, toY(melt));
      ctx.lineTo(gx + 19, toY(melt));
      ctx.stroke();
      text(ctx, `Melts ${melt.toLocaleString('en-US')} °C`, gx + 24, toY(melt) + 5, { size: 13, color: '#CFF6F8' });
      if (Math.abs(toY(heat) - toY(melt)) > 20) text(ctx, `${heat.toLocaleString('en-US')} °C`, gx + 24, toY(heat) + 5, { size: 14.5, color: '#FFD27A', weight: 700 });
      // Two-part stone mould with an axe-shaped hollow
      const mx = wide ? w * 0.86 : w * 0.84;
      const my = h * 0.68;
      const ms = Math.min(h * 0.2, w * 0.13);
      ctx.fillStyle = '#5B6270';
      ctx.beginPath();
      ctx.roundRect(mx - ms * 0.8, my - ms, ms * 1.6, ms * 2, 9);
      ctx.fill();
      const axe: Pt[] = [[-0.2, -0.82], [0.2, -0.82], [0.26, 0.1], [0.56, 0.62], [0, 0.8], [-0.56, 0.62], [-0.26, 0.1]];
      trace(ctx, axe, mx, my, ms);
      ctx.fillStyle = '#20252F';
      ctx.fill();
      if (pour > 0) {
        ctx.save();
        trace(ctx, axe, mx, my, ms);
        ctx.clip();
        ctx.fillStyle = css(mixRgb([255, 206, 110], metal, smooth(clamp((pour - 0.6) / 0.4, 0, 1))));
        ctx.fillRect(mx - ms, my + ms - ms * 2 * smooth(clamp(pour / 0.8, 0, 1)), ms * 2, ms * 2);
        ctx.restore();
        if (pour >= 1) {
          trace(ctx, axe, mx, my, ms);
          ctx.strokeStyle = '#FFE9B8';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
    }

    // Counter
    const units: Record<IndustryId, [string, string]> = {
      oldowan: ['Strike', 'strikes'], acheulean: ['Strike', 'strikes'], mousterian: ['Strike', 'strikes'],
      blades: ['Blade', 'blades'], neolithic: ['Stroke', 'strokes'], metal: ['Pump', 'pumps'],
    };
    const label = industry === 'metal' && landed >= total ? 'Poured' : `${units[industry][0]} ${Math.min(landed, industry === 'metal' ? total - 1 : total)} of ${industry === 'metal' ? total - 1 : total}`;
    text(ctx, label, 16, 29, { size: 16, weight: 700, color: '#FBF6E9' });
    if (strikes === 0) text(ctx, industry === 'metal' ? 'Tap to pump the bellows' : industry === 'neolithic' ? 'Tap to grind' : 'Tap the stone to strike', 16, 48, { size: 13, color: '#CFF6F8' });
    return moving;
  });

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`${strikes} of ${INDUSTRY_STEPS[industry]} steps done. Select the canvas to do the next one.`}
      onClick={onStrike}
      className={`${CANVAS_CLASS} h-[320px] cursor-pointer touch-manipulation select-none md:h-[390px]`}
    />
  );
};

/* ---------- Spear-thrower ------------------------------------------------ */

/** Mean speeds in a 2023 test with 108 novice throwers, in m/s. */
export const THROW_SPEEDS = { hand: 9.8, atlatl: 16.2 };
const THROW_ANGLE = 40 * DEG;
/** Distance without air resistance, in metres. */
export const throwRange = (speed: number) => (speed ** 2 * Math.sin(2 * THROW_ANGLE)) / 9.81;

/** Two throws at the same angle: one by hand, and one with a spear-thrower. */
export const AtlatlCanvas: React.FC<{ throws: number }> = ({ throws }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flight = useRef({ throws, time: throws ? 0 : 99 });
  useStage(canvasRef, (ctx, w, h, dt) => {
    const state = flight.current;
    if (state.throws !== throws) {
      state.throws = throws;
      state.time = prefersReducedMotion() ? 99 : 0;
    }
    state.time += dt;
    paintBackdrop(ctx, w, h);
    const ground = h - 34;
    const left = 42;
    const metres = (w - left - 22) / 29;
    ctx.strokeStyle = 'rgba(232,223,202,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(12, ground);
    ctx.lineTo(w - 12, ground);
    ctx.stroke();
    for (const m of [0, 10, 20]) {
      ctx.beginPath();
      ctx.moveTo(left + m * metres, ground);
      ctx.lineTo(left + m * metres, ground + 6);
      ctx.stroke();
      text(ctx, `${m} m`, left + m * metres, ground + 22, { size: 13, align: 'center' });
    }
    // Thrower, with the atlatl as a longer lever
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(24, ground - 48, 6, 0, TAU);
    ctx.moveTo(24, ground - 41);
    ctx.lineTo(24, ground - 19);
    ctx.lineTo(16, ground);
    ctx.moveTo(24, ground - 19);
    ctx.lineTo(33, ground);
    ctx.moveTo(24, ground - 36);
    ctx.lineTo(36, ground - 48);
    ctx.stroke();
    ctx.strokeStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(36, ground - 48);
    ctx.lineTo(48, ground - 62);
    ctx.stroke();

    let moving = false;
    ([['hand', CYAN], ['atlatl', GOLD]] as const).forEach(([kind, color]) => {
      const speed = THROW_SPEEDS[kind];
      const vx = speed * Math.cos(THROW_ANGLE);
      const vy = speed * Math.sin(THROW_ANGLE);
      const total = (2 * vy) / 9.81;
      const t = Math.min(state.time, total);
      if (state.time < total) moving = true;
      const at = (s: number): Pt => [left + vx * s * metres, ground - (vy * s - 4.905 * s * s) * metres];
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) ctx.lineTo(...at((t * i) / 40));
      ctx.stroke();
      ctx.setLineDash([]);
      const [x, y] = at(t);
      const angle = Math.atan2(-(vy - 9.81 * t), vx);
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(angle) * 26, y - Math.sin(angle) * 26);
      ctx.lineTo(x, y);
      ctx.stroke();
      if (t >= total) text(ctx, `${Math.round(throwRange(speed))} m`, x, y - 26, { color, size: 15, weight: 700, align: 'center' });
    });
    text(ctx, 'By hand', w - 14, 26, { color: CYAN, size: 13.5, align: 'right' });
    text(ctx, 'With an atlatl', w - 14, 46, { color: GOLD, size: 13.5, align: 'right' });
    return moving;
  });
  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`A hand throw lands at ${Math.round(throwRange(THROW_SPEEDS.hand))} metres. An atlatl throw lands at ${Math.round(throwRange(THROW_SPEEDS.atlatl))} metres.`}
      className={`${CANVAS_CLASS} h-[200px]`}
    />
  );
};
