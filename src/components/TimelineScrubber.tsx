import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  EventSeverity,
  HistoricalEvent,
  POWER_META,
  SPANISH_REIGN_SPANS,
  SpanishReignSpan,
  TIMELINE_CANVAS_MILESTONES,
  TimelineMilestoneNote,
} from '../data/timelineData';
import { CAMPAIGN_SUB_TIMELINES } from '../data/campaignSubTimelines';
import {
  THEMATIC_PATHWAYS,
  ThematicPathwayId,
} from '../data/educationalData';
import {
  ALL_WIKI_ARCHIVE,
  SpanishAmericasWikiEntry,
  WIKI_CATEGORY_META,
} from '../data/spanishAmericasWikiArchive';
import {
  MAX_YEAR,
  MIN_YEAR,
  formatYearShort,
  nearbyYearSpan,
  normToYear,
  stepYear,
  yearToNorm,
} from '../utils/timelineScale';
import { OpenWikiSlug, wikiArticleUrl } from '../utils/wikiAutoLinker';

interface TimelineScrubberProps {
  events: HistoricalEvent[];
  activeIndex: number;
  selectedYear: number;
  onSelectYear: (year: number) => void;
  onSelectIndex: (index: number) => void;
  onSelectWikiEntry?: (entry: SpanishAmericasWikiEntry) => void;
  /** Opens the in-app Wikipedia reader */
  onOpenWikiSlug: OpenWikiSlug;
  activePathway: ThematicPathwayId;
  onChangePathway: (pathway: ThematicPathwayId) => void;
  activeSubStageId?: string | null;
  onSelectSubStage?: (stageId: string | null) => void;
  isAutoTour: boolean;
  onToggleAutoTour: () => void;
  onFlyToMilestone?: (milestone: TimelineMilestoneNote) => void;
  /** Forces the phone layout on or off. By default it follows the viewport width. */
  mobileCompact?: boolean;
  /**
   * Reports the height of the dock in pixels, without the popovers above it. On phones the
   * dock touches the bottom edge and the height includes the safe area, so a sheet with this
   * bottom inset sits flush on top of the dock.
   */
  onHeightChange?: (px: number) => void;
}

/** Labels under the timeline. `className` hides the ones that need a wider screen. */
const SCALE_TICKS: { year: number; label: string; className?: string }[] = [
  { year: -3300000, label: '3.3M BC' },
  { year: -300000, label: '300k BC', className: 'hidden xl:block' },
  { year: -65000, label: '65k BC', className: 'hidden xl:block' },
  { year: -3500, label: '3500 BC', className: 'hidden sm:block' },
  { year: 1, label: '1 CE' },
  { year: 800, label: '800', className: 'hidden sm:block' },
  { year: 1492, label: '1492' },
  { year: 1610, label: '1610', className: 'hidden sm:block' },
  { year: 1750, label: '1750' },
  { year: 1821, label: '1821', className: 'hidden lg:block' },
  { year: 1914, label: '1914' },
  { year: 1945, label: '1945', className: 'hidden sm:block' },
  { year: 1969, label: '1969' },
  { year: 1991, label: '1991', className: 'hidden sm:block' },
  { year: 2026, label: '2026' },
];

const SEVERITY_BADGE: Record<EventSeverity, { label: string; color: string }> = {
  exploration: { label: 'Voyage & Science', color: '#D4AF37' },
  trade: { label: 'Trade & Economy', color: '#72EFDD' },
  conquest: { label: 'Conquest', color: '#C1121F' },
  atrocity: { label: 'Forced Removal / Atrocity', color: '#FF2A3B' },
  uprising: { label: 'Uprising', color: '#FF4D4D' },
};

function getReignForYear(year: number): SpanishReignSpan {
  for (let i = 0; i < SPANISH_REIGN_SPANS.length; i++) {
    const r = SPANISH_REIGN_SPANS[i];
    const next = SPANISH_REIGN_SPANS[i + 1];
    if (year >= r.startYear && (!next || year < next.startYear)) {
      return r;
    }
  }
  return SPANISH_REIGN_SPANS[SPANISH_REIGN_SPANS.length - 1];
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const PHONE_QUERY = '(max-width: 767px)';
/** Matches the 0.4rem in the phone dock's bottom padding. */
const PHONE_DOCK_PAD_PX = 6.4;

function subscribeToPhoneWidth(onChange: () => void) {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

const useIsPhoneWidth = () =>
  useSyncExternalStore(
    subscribeToPhoneWidth,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false
  );

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Ref callback that slides a phone panel up as it opens. */
function slideUpOnMount(panel: HTMLElement | null) {
  if (!panel || prefersReducedMotion()) return;
  panel.animate(
    [
      { opacity: 0, transform: 'translateY(12px)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 180, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
  );
}

/** Ref callback that centers the selected stage in its strip. */
const scrollToMiddle = (item: HTMLElement | null) =>
  item?.scrollIntoView({ block: 'nearest', inline: 'center' });

const HOLD_DELAY_MS = 320;
const HOLD_REPEAT_MS = 1000 / 12;

interface HoldStepButtonProps {
  direction: 1 | -1;
  /** Returns false when there is nowhere left to go, which ends the repeat. */
  onStep: (direction: 1 | -1) => boolean;
  className: string;
  title?: string;
}

/** A − or + year button that steps once when pressed and keeps stepping while held. */
const HoldStepButton: React.FC<HoldStepButtonProps> = ({
  direction,
  onStep,
  className,
  title,
}) => {
  const timer = useRef(0);
  const pressed = useRef(false);
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;

  const stop = useCallback(() => window.clearTimeout(timer.current), []);

  useEffect(() => {
    window.addEventListener('blur', stop);
    return () => {
      window.removeEventListener('blur', stop);
      stop();
    };
  }, [stop]);

  const repeat = () => {
    if (onStepRef.current(direction)) {
      timer.current = window.setTimeout(repeat, HOLD_REPEAT_MS);
    }
  };

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pressed.current = true;
        stop();
        onStepRef.current(direction);
        timer.current = window.setTimeout(repeat, HOLD_DELAY_MS);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onClick={(e) => {
        // The press already stepped. Keyboards and screen readers send only a click.
        if (e.detail === 0 || !pressed.current) onStepRef.current(direction);
        pressed.current = false;
      }}
      onContextMenu={(e) => e.preventDefault()}
      title={title}
      aria-label={direction === 1 ? 'Step forward in time' : 'Step back in time'}
      className={`flex shrink-0 cursor-pointer touch-none select-none items-center justify-center font-mono font-bold text-white/85 transition duration-100 [-webkit-touch-callout:none] active:scale-90 motion-reduce:active:scale-100 ${className}`}
    >
      {direction === 1 ? '+' : '−'}
    </button>
  );
};

/** Bar widths of sideways scrolling that cover the whole desktop timeline. */
const WHEEL_GEARING = 4;
const WHEEL_STEP_PX = 24;
const WHEEL_PAUSE_MS = 120;

/**
 * Splits wheel input on the timeline: up and down steps the year, sideways or Shift
 * scrubs. React's own wheel listener is passive, so it can't stop a sideways swipe from
 * also going back a page.
 */
function useTimelineWheel(
  targetRef: React.RefObject<HTMLElement>,
  layoutKey: unknown,
  onStep: (direction: 1 | -1) => void,
  onScrub: (px: number) => void
) {
  const handlers = useRef({ onStep, onScrub });
  handlers.current = { onStep, onScrub };

  useEffect(() => {
    const target = targetRef.current;
    if (!target) return;
    let travel = 0;
    let lastAt = -Infinity;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const unit = e.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : WHEEL_STEP_PX;
      const isSideways = e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (isSideways) {
        handlers.current.onScrub((e.deltaX || e.deltaY) * unit);
        return;
      }
      if (e.deltaY === 0) return;
      // The first event after a pause always steps, so one slow wheel notch is one step.
      // Trackpads send a stream of small events, which add up to a step.
      const isNewScroll = e.timeStamp - lastAt > WHEEL_PAUSE_MS;
      lastAt = e.timeStamp;
      travel = isNewScroll ? 0 : travel + e.deltaY * unit;
      if (isNewScroll || Math.abs(travel) >= WHEEL_STEP_PX) {
        travel = 0;
        handlers.current.onStep(e.deltaY > 0 ? 1 : -1);
      }
    };
    target.addEventListener('wheel', onWheel, { passive: false });
    return () => target.removeEventListener('wheel', onWheel);
  }, [targetRef, layoutKey]);
}

/* ---------- Phone ruler ---------- */

/** Width of the whole ruler. A year is about 2 pixels wide in the 1500s and 10 in the 1900s. */
const RULER_PX = 4000;
const RULER_HEIGHT_PX = 42;
const yearToX = (year: number) => yearToNorm(year) * RULER_PX;
const xToYear = (x: number) => normToYear(clamp(x / RULER_PX, 0, 1));

const DRAG_SLOP_PX = 4;
const TAP_MAX_MS = 400;
const TAP_PIP_PX = 12;
const SNAP_PX = 5;
const VELOCITY_WINDOW_MS = 80;
const MAX_FLING_PX_PER_MS = 6;
const COAST_TAU_MS = 325;
const GLIDE_TAU_MS = 95;
/** Year updates redraw the globe, so a moving ruler sends at most about 15 per second. */
const YEAR_SEND_MS = 66;
const HAPTIC_GAP_MS = 90;
const HAPTIC_MAX_PX_PER_MS = 1;
const BUBBLE_LINGER_MS = 450;

let lastHapticAt = 0;

/** A short tick on phones that can vibrate. Does nothing on iOS and desktop. */
function hapticTick() {
  if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  const now = performance.now();
  if (now - lastHapticAt < HAPTIC_GAP_MS) return;
  lastHapticAt = now;
  try {
    navigator.vibrate(5);
  } catch {
    // Some browsers block vibration. The ruler works without it.
  }
}

interface RulerPip {
  index: number;
  year: number;
  x: number;
  y: number;
}

/** One pip per chapter. Chapters that would overlap stack downward. */
function buildPips(events: HistoricalEvent[]): RulerPip[] {
  let lane = 0;
  let previousX = -Infinity;
  return events.map(({ year }, index) => {
    const x = yearToX(year);
    lane = x - previousX < 5 ? (lane + 1) % 3 : 0;
    previousX = x;
    return { index, year, x, y: 6 + lane * 4.5 };
  });
}

function nearestPip(pips: RulerPip[], x: number): RulerPip | null {
  let best: RulerPip | null = null;
  for (const pip of pips) {
    if (!best || Math.abs(pip.x - x) < Math.abs(best.x - x)) best = pip;
  }
  return best;
}

/** Tick marks at round years, spaced for the local scale: 100,000 years apart, down to 1. */
function buildRulerTicks() {
  const MIN_GAP_PX = 8;
  let minor = '';
  let major = '';
  const labels: { x: number; text: string }[] = [];
  let year = MIN_YEAR;
  while (year < MAX_YEAR) {
    const yearsPerGap = MIN_GAP_PX / (yearToX(year + 1) - yearToX(year));
    const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, yearsPerGap)));
    const multiple = [1, 2, 5].find((m) => m * magnitude >= yearsPerGap) ?? 10;
    const step = multiple * magnitude;
    year = (Math.floor(year / step) + 1) * step;
    if (year > MAX_YEAR) break;
    const x = yearToX(year || 1).toFixed(1);
    if (year % (step * 10) === 0) {
      major += `M${x} 19V27`;
      labels.push({ x: Number(x), text: year === 0 ? '1 CE' : formatYearShort(year) });
    } else if (year % (step * 5) === 0) {
      major += `M${x} 19V24.5`;
    } else {
      minor += `M${x} 19V23`;
    }
  }
  return {
    minor,
    major,
    // Where the scale changes, two labels can land too close together. The first one wins.
    labels: labels.reduce<typeof labels>((kept, label) => {
      const last = kept[kept.length - 1];
      if (!last || label.x - last.x >= 52) kept.push(label);
      return kept;
    }, []),
  };
}

const RulerFace: React.FC<{
  events: HistoricalEvent[];
  pips: RulerPip[];
  pathwayIndexSet: Set<number>;
}> = React.memo(({ events, pips, pathwayIndexSet }) => {
  const ticks = useMemo(buildRulerTicks, []);
  return (
    <svg
      aria-hidden="true"
      width={RULER_PX}
      height={RULER_HEIGHT_PX}
      className="absolute inset-0 max-w-none"
    >
      {SPANISH_REIGN_SPANS.map((span, i) => {
        const start = yearToX(span.startYear);
        const next = SPANISH_REIGN_SPANS[i + 1];
        const end = next ? yearToX(next.startYear) : RULER_PX;
        return (
          <g key={span.id} fill={span.color}>
            <rect x={start} width={end - start} height={RULER_HEIGHT_PX} opacity={0.07} />
            <rect
              x={start}
              y={RULER_HEIGHT_PX - 3}
              width={end - start}
              height={3}
              opacity={0.85}
            />
          </g>
        );
      })}
      <path d={ticks.minor} stroke="rgba(255,255,255,0.3)" />
      <path d={ticks.major} stroke="rgba(255,255,255,0.65)" />
      <g
        textAnchor="middle"
        className="fill-[#E8DFCA]/80 font-mono"
        style={{ fontSize: 10.5 }}
      >
        {ticks.labels.map((label) => (
          <text key={label.text} x={label.x} y={36.5}>
            {label.text}
          </text>
        ))}
      </g>
      {pips.map((pip) => (
        <g
          key={pip.index}
          fill={POWER_META[events[pip.index].power].color}
          opacity={pathwayIndexSet.has(pip.index) ? 1 : 0.18}
        >
          <circle cx={pip.x} cy={pip.y} r={4.5} opacity={0.25} />
          <circle cx={pip.x} cy={pip.y} r={2.3} />
        </g>
      ))}
    </svg>
  );
});
RulerFace.displayName = 'RulerFace';

interface MomentumRulerProps {
  events: HistoricalEvent[];
  activeIndex: number;
  selectedYear: number;
  pathwayIndexSet: Set<number>;
  onSelectYear: (year: number) => void;
  onSelectIndex: (index: number) => void;
  onNudgeYear: (direction: 1 | -1) => boolean;
  onGrab: () => void;
}

/**
 * The phone timeline: a wide ruler that slides under a fixed needle. It follows the finger
 * exactly, coasts when flicked, and settles on a chapter when one is close.
 *
 * The position lives in a ref and goes straight to the DOM, so the ruler keeps its frame
 * rate while the rest of the atlas catches up with the year.
 */
const MomentumRuler: React.FC<MomentumRulerProps> = ({
  events,
  activeIndex,
  selectedYear,
  pathwayIndexSet,
  onSelectYear,
  onSelectIndex,
  onNudgeYear,
  onGrab,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const ribbonRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);

  const pips = useMemo(() => buildPips(events), [events]);
  /** Chapters that catch the needle: the ones in the active pathway. */
  const snapPips = useMemo(
    () => pips.filter((pip) => pathwayIndexSet.has(pip.index)),
    [pips, pathwayIndexSet]
  );

  const positionRef = useRef(yearToX(selectedYear));
  /** `follow` tracks a year chosen elsewhere. `drag` and `coast` choose the year here. */
  const motionRef = useRef<'idle' | 'follow' | 'drag' | 'coast'>('idle');
  const frameRef = useRef(0);
  const sentRef = useRef({ year: selectedYear, at: 0 });
  const sendTimer = useRef(0);
  const gestureRef = useRef<{
    pointerId: number;
    downAt: number;
    originX: number;
    originPosition: number;
    hasMoved: boolean;
    caughtCoast: boolean;
    samples: { at: number; x: number }[];
  } | null>(null);
  const fingerXRef = useRef(0);
  const [bubble, setBubble] = useState<{ year: number; pip: RulerPip | null } | null>(
    null
  );
  const bubbleTimer = useRef(0);

  const place = (x: number) => {
    positionRef.current = x;
    if (ribbonRef.current) {
      ribbonRef.current.style.transform = `translate3d(${-x}px, 0, 0)`;
    }
  };

  const send = (year: number, isFinal: boolean) => {
    window.clearTimeout(sendTimer.current);
    if (year === sentRef.current.year) return;
    const now = performance.now();
    const wait = sentRef.current.at + YEAR_SEND_MS - now;
    if (!isFinal && wait > 0) {
      // The finger may rest here, so this year still has to arrive.
      sendTimer.current = window.setTimeout(() => send(year, true), wait);
      return;
    }
    sentRef.current = { year, at: now };
    onSelectYear(year);
  };

  /** Moves the ruler by hand or momentum, and reports what is under the needle. */
  const scrubTo = (x: number, speed: number) => {
    const from = Math.min(positionRef.current, x);
    const to = Math.max(positionRef.current, x);
    place(x);
    if (
      speed < HAPTIC_MAX_PX_PER_MS &&
      snapPips.some((pip) => pip.x > from && pip.x <= to)
    ) {
      hapticTick();
    }
    const year = xToYear(x);
    window.clearTimeout(bubbleTimer.current);
    setBubble({ year, pip: nearestPip(snapPips, x) });
    send(year, false);
  };

  /** Slows down exponentially and stops exactly on the target. */
  const glideTo = (
    target: number,
    tau: number,
    onFrame: (x: number, speed: number) => void,
    onDone?: () => void
  ) => {
    cancelAnimationFrame(frameRef.current);
    const origin = positionRef.current;
    const distance = target - origin;
    const finish = () => {
      onFrame(target, 0);
      onDone?.();
    };
    if (Math.abs(distance) < 0.5 || prefersReducedMotion()) {
      finish();
      return;
    }
    // A pure exponential creeps forever, so cut off the slow tail and rescale the rest.
    const tail = clamp(6 / Math.abs(distance), 0.01, 0.6);
    const duration = tau * Math.log(1 / tail);
    const startedAt = performance.now();
    let previousAt = startedAt;
    const frame = (now: number) => {
      const elapsed = now - startedAt;
      if (elapsed >= duration) {
        finish();
        return;
      }
      if (elapsed > 0) {
        const left = (Math.exp(-elapsed / tau) - tail) / (1 - tail);
        const x = target - distance * left;
        const speed =
          Math.abs(x - positionRef.current) / Math.max(1, now - previousAt);
        previousAt = now;
        onFrame(x, speed);
      }
      frameRef.current = requestAnimationFrame(frame);
    };
    frameRef.current = requestAnimationFrame(frame);
  };

  const followTo = (x: number) => {
    motionRef.current = 'follow';
    glideTo(x, GLIDE_TAU_MS, place, () => {
      motionRef.current = 'idle';
    });
  };

  /** Ends a drag. `velocity` is in ruler pixels per millisecond. */
  const release = (velocity: number) => {
    const origin = positionRef.current;
    const projected = clamp(origin + velocity * COAST_TAU_MS, 0, RULER_PX);
    const nearest = nearestPip(snapPips, projected);
    const pip = nearest && Math.abs(nearest.x - projected) <= SNAP_PX ? nearest : null;
    const year = pip ? pip.year : xToYear(projected);
    const target = yearToX(year);
    // Keep the finger's speed at the moment of release, even when the target has shifted.
    const tau =
      Math.abs(velocity) < 0.05
        ? GLIDE_TAU_MS
        : clamp(Math.abs((target - origin) / velocity), GLIDE_TAU_MS, COAST_TAU_MS);
    motionRef.current = 'coast';
    glideTo(target, tau, scrubTo, () => {
      motionRef.current = 'idle';
      if (pip) hapticTick();
      send(year, true);
      bubbleTimer.current = window.setTimeout(() => setBubble(null), BUBBLE_LINGER_MS);
    });
  };

  const tapAt = (clientX: number) => {
    const rect = hostRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = clamp(
      positionRef.current + clientX - (rect.left + rect.width / 2),
      0,
      RULER_PX
    );
    const pip = nearestPip(snapPips, x);
    if (pip && Math.abs(pip.x - x) <= TAP_PIP_PX) {
      // Several chapters can share a year. Tapping again moves to the next one.
      const sameYear = snapPips.filter((p) => p.year === pip.year);
      const current = sameYear.findIndex((p) => p.index === activeIndex);
      followTo(pip.x);
      onSelectIndex(sameYear[(current + 1) % sameYear.length].index);
      return;
    }
    const year = xToYear(x);
    followTo(yearToX(year));
    send(year, true);
  };

  // Follow years chosen elsewhere: the − and + buttons, a chapter, a search result.
  const followRef = useRef(followTo);
  followRef.current = followTo;
  useLayoutEffect(() => {
    if (motionRef.current === 'drag' || motionRef.current === 'coast') return;
    sentRef.current.year = selectedYear;
    followRef.current(yearToX(selectedYear));
  }, [selectedYear]);

  // Any press or key elsewhere stops a coasting ruler, so it can't override that choice.
  const stopCoastRef = useRef(() => {});
  stopCoastRef.current = () => {
    if (motionRef.current !== 'coast') return;
    const year = xToYear(positionRef.current);
    motionRef.current = 'idle';
    cancelAnimationFrame(frameRef.current);
    place(yearToX(year));
    setBubble(null);
    send(year, true);
  };
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!hostRef.current?.contains(e.target as Node)) stopCoastRef.current();
    };
    const onKeyDown = () => stopCoastRef.current();
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
      cancelAnimationFrame(frameRef.current);
      window.clearTimeout(bubbleTimer.current);
      window.clearTimeout(sendTimer.current);
    };
  }, []);

  useTimelineWheel(hostRef, null, onNudgeYear, (px) => {
    if (gestureRef.current) return;
    stopCoastRef.current();
    cancelAnimationFrame(frameRef.current);
    motionRef.current = 'idle';
    place(clamp(positionRef.current + px, 0, RULER_PX));
    send(xToYear(positionRef.current), true);
  });

  // Keep the bubble over the finger, but inside the screen.
  useLayoutEffect(() => {
    const el = bubbleRef.current;
    const width = hostRef.current?.clientWidth;
    if (!el || !width) return;
    const half = el.offsetWidth / 2;
    const center = clamp(fingerXRef.current, half, Math.max(half, width - half));
    el.style.transform = `translateX(${center - half}px)`;
  }, [bubble]);

  const endGesture = (e: React.PointerEvent, isCancelled: boolean) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== e.pointerId) return;
    gestureRef.current = null;
    if (!gesture.hasMoved) {
      const isTap =
        !isCancelled &&
        !gesture.caughtCoast &&
        e.timeStamp - gesture.downAt <= TAP_MAX_MS;
      if (isTap) tapAt(e.clientX);
      else if (gesture.caughtCoast) release(0);
      else followTo(yearToX(selectedYear));
      return;
    }
    const first = gesture.samples[0];
    const last = gesture.samples[gesture.samples.length - 1];
    const elapsed = last.at - first.at;
    // A finger that rested before lifting leaves the ruler where it is.
    const hasRested = e.timeStamp - last.at > VELOCITY_WINDOW_MS;
    const velocity =
      isCancelled || hasRested || elapsed <= 0 ? 0 : -(last.x - first.x) / elapsed;
    release(clamp(velocity, -MAX_FLING_PX_PER_MS, MAX_FLING_PX_PER_MS));
  };

  const activePip = pips[activeIndex];
  const bubbleEvent = bubble?.pip ? events[bubble.pip.index] : null;

  return (
    <div className="relative">
      {bubble && (
        <div
          ref={bubbleRef}
          data-ruler-bubble
          className="pointer-events-none absolute bottom-[calc(100%+3.5rem)] left-0 z-40 flex max-w-[86vw] items-center gap-2 whitespace-nowrap rounded-full border border-[#F4C430]/50 bg-[#080E1A]/85 px-3.5 py-1.5 shadow-2xl backdrop-blur-md"
        >
          <span className="font-serif text-base font-bold text-[#F4C430]">
            {formatYearShort(bubble.year)}
          </span>
          {bubbleEvent && (
            <>
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: POWER_META[bubbleEvent.power].color }}
              />
              <span className="min-w-0 truncate text-[11px] text-[#E8DFCA]">
                {bubbleEvent.title}
              </span>
            </>
          )}
        </div>
      )}
      <div
        ref={hostRef}
        role="slider"
        tabIndex={0}
        aria-label="Timeline year"
        aria-valuemin={MIN_YEAR}
        aria-valuemax={MAX_YEAR}
        aria-valuenow={selectedYear}
        aria-valuetext={formatYearShort(selectedYear)}
        onKeyDown={(e) => {
          const direction =
            e.key === 'ArrowRight' || e.key === 'ArrowUp'
              ? 1
              : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
              ? -1
              : null;
          if (!direction) return;
          // Elsewhere the arrow keys change the chapter.
          e.preventDefault();
          e.stopPropagation();
          onNudgeYear(direction);
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          cancelAnimationFrame(frameRef.current);
          gestureRef.current = {
            pointerId: e.pointerId,
            downAt: e.timeStamp,
            originX: e.clientX,
            originPosition: positionRef.current,
            hasMoved: false,
            caughtCoast: motionRef.current === 'coast',
            samples: [],
          };
          motionRef.current = 'drag';
          onGrab();
        }}
        onPointerMove={(e) => {
          const gesture = gestureRef.current;
          if (!gesture || gesture.pointerId !== e.pointerId) return;
          if (!gesture.hasMoved) {
            if (Math.abs(e.clientX - gesture.originX) < DRAG_SLOP_PX) return;
            gesture.hasMoved = true;
            gesture.originX = e.clientX;
          }
          const previous = gesture.samples[gesture.samples.length - 1];
          // Always keep the previous sample. On a slow phone it can be the only one in range.
          gesture.samples = gesture.samples.filter(
            (sample) =>
              sample === previous || e.timeStamp - sample.at <= VELOCITY_WINDOW_MS
          );
          gesture.samples.push({ at: e.timeStamp, x: e.clientX });
          fingerXRef.current =
            e.clientX - e.currentTarget.getBoundingClientRect().left;

          const wanted = gesture.originPosition - (e.clientX - gesture.originX);
          const bounded = clamp(wanted, 0, RULER_PX);
          const speed = previous
            ? Math.abs(e.clientX - previous.x) / Math.max(1, e.timeStamp - previous.at)
            : 0;
          // Past either end of history, the ruler resists.
          scrubTo(bounded + (wanted - bounded) * 0.25, speed);
        }}
        onPointerUp={(e) => endGesture(e, false)}
        onPointerCancel={(e) => endGesture(e, true)}
        onLostPointerCapture={(e) => endGesture(e, true)}
        onContextMenu={(e) => e.preventDefault()}
        className="relative cursor-grab touch-none select-none overflow-hidden rounded-xl border border-white/10 bg-[#060A14] outline-none [-webkit-touch-callout:none] focus-visible:border-[#F4C430] active:cursor-grabbing"
        style={{ height: RULER_HEIGHT_PX }}
      >
        <div
          ref={ribbonRef}
          className="absolute inset-y-0 left-1/2 will-change-transform"
          style={{ width: RULER_PX }}
        >
          <RulerFace events={events} pips={pips} pathwayIndexSet={pathwayIndexSet} />
          {activePip && (
            <span
              className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2"
              style={{ left: activePip.x, top: activePip.y }}
            >
              <span className="absolute inset-0 animate-ping rounded-full bg-[#F4C430]/70 motion-reduce:animate-none" />
              <span className="absolute inset-0 rounded-full border border-[#FFFDF7] bg-[#F4C430] shadow-[0_0_10px_#F4C430]" />
            </span>
          )}
        </div>
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(6,10,20,0.92) 0%, transparent 18%, transparent 82%, rgba(6,10,20,0.92) 100%)',
          }}
        />
        <div className="pointer-events-none absolute inset-y-0 left-1/2 flex -translate-x-1/2 flex-col items-center">
          <span className="h-1 w-2.5 rounded-b-sm bg-[#F4C430]" />
          <span className="w-[2px] flex-1 bg-gradient-to-b from-[#F4C430] via-[#FFFDF7] to-[#F4C430] shadow-[0_0_8px_#F4C430]" />
        </div>
      </div>
    </div>
  );
};

export const TimelineScrubber: React.FC<TimelineScrubberProps> = React.memo(
  ({
    events,
    activeIndex,
    selectedYear,
    onSelectYear,
    onSelectIndex,
    onSelectWikiEntry,
    onOpenWikiSlug,
    activePathway,
    onChangePathway,
    activeSubStageId = null,
    onSelectSubStage,
    isAutoTour,
    onToggleAutoTour,
    onFlyToMilestone,
    mobileCompact,
    onHeightChange,
  }) => {
    const isPhoneWidth = useIsPhoneWidth();
    const isPhone = mobileCompact ?? isPhoneWidth;
    const heatmapBarRef = useRef<HTMLDivElement | null>(null);
    const notesMenuRef = useRef<HTMLDivElement | null>(null);
    const dockRef = useRef<HTMLDivElement | null>(null);

    const [activeMilestone, setActiveMilestone] =
      useState<TimelineMilestoneNote | null>(null);
    const [hoveredReign, setHoveredReign] = useState<SpanishReignSpan | null>(
      null
    );
    const [isNotesDrawerOpen, setIsNotesDrawerOpen] = useState(false);
    const [isWikiListOpen, setIsWikiListOpen] = useState(false);
    const [wikiListFilter, setWikiListFilter] = useState<'era' | 'all'>('era');
    const [wikiSearch, setWikiSearch] = useState('');
    const [hoverHeatInfo, setHoverHeatInfo] = useState<{
      year: number;
      count: number;
      pct: number;
    } | null>(null);
    const [isScrubbing, setIsScrubbing] = useState(false);
    const [phoneSheet, setPhoneSheet] = useState<'pathways' | 'stages' | null>(
      null
    );

    const activeEvent = events[activeIndex];
    const accent = activeEvent?.atmosphere.lightAccent ?? '#D4AF37';
    const subTimeline = activeEvent && CAMPAIGN_SUB_TIMELINES[activeEvent.id];

    // Holding a button or spinning the wheel can outrun React, so both step from this copy.
    const yearRef = useRef(selectedYear);
    useLayoutEffect(() => {
      yearRef.current = selectedYear;
    }, [selectedYear]);

    const emitYear = useCallback(
      (year: number) => {
        if (year === yearRef.current) return false;
        yearRef.current = year;
        onSelectYear(year);
        return true;
      },
      [onSelectYear]
    );

    /** Returns false at either end of the timeline. */
    const nudgeYear = useCallback(
      (direction: 1 | -1) => emitYear(stepYear(yearRef.current, direction)),
      [emitYear]
    );

    const pathwayObj = useMemo(
      () =>
        THEMATIC_PATHWAYS.find((p) => p.id === activePathway) ??
        THEMATIC_PATHWAYS[0],
      [activePathway]
    );

    const pathwayIndices = useMemo(() => {
      if (activePathway === 'all') {
        return events.map((_, i) => i);
      }
      const allowed = new Set(pathwayObj.eventIds);
      return events.reduce<number[]>((acc, ev, i) => {
        if (allowed.has(ev.id)) acc.push(i);
        return acc;
      }, []);
    }, [activePathway, pathwayObj, events]);

    const pathwayIndexSet = useMemo(
      () => new Set(pathwayIndices),
      [pathwayIndices]
    );

    const prevStepIndex = useMemo(() => {
      for (let i = pathwayIndices.length - 1; i >= 0; i--) {
        if (pathwayIndices[i] < activeIndex) return pathwayIndices[i];
      }
      return null;
    }, [pathwayIndices, activeIndex]);

    const nextStepIndex = useMemo(() => {
      for (let i = 0; i < pathwayIndices.length; i++) {
        if (pathwayIndices[i] > activeIndex) return pathwayIndices[i];
      }
      return null;
    }, [pathwayIndices, activeIndex]);

    // Build 110-column Activity Heatmap bins combining major chapters + Wikipedia archive entries
    const heatmapBins = useMemo(() => {
      const BIN_COUNT = 110;
      const bins = Array.from({ length: BIN_COUNT }, (_, i) => ({
        idx: i,
        startYear: normToYear(i / BIN_COUNT),
        endYear: normToYear((i + 1) / BIN_COUNT),
        weight: 0,
        count: 0,
        hasConflict: false,
      }));

      const allowedPathwayIds =
        activePathway === 'all' ? null : new Set(pathwayObj.eventIds);

      events.forEach((ev) => {
        if (allowedPathwayIds && !allowedPathwayIds.has(ev.id)) return;
        const binIdx = Math.min(
          BIN_COUNT - 1,
          Math.floor(yearToNorm(ev.year) * BIN_COUNT)
        );
        bins[binIdx].weight += ev.importance === 3 ? 2.6 : 1.6;
        bins[binIdx].count += 1;
        if (
          ev.severity === 'atrocity' ||
          ev.severity === 'conquest' ||
          ev.severity === 'uprising'
        ) {
          bins[binIdx].hasConflict = true;
        }
      });

      ALL_WIKI_ARCHIVE.forEach((entry) => {
        const binIdx = Math.min(
          BIN_COUNT - 1,
          Math.floor(yearToNorm(entry.year) * BIN_COUNT)
        );
        bins[binIdx].weight += 1.1;
        bins[binIdx].count += 1;
        if (entry.category === 'battle' || entry.category === 'uprising') {
          bins[binIdx].hasConflict = true;
        }
      });

      const maxW = Math.max(1, ...bins.map((b) => b.weight));
      return bins.map((b) => ({
        ...b,
        intensity: Math.min(1, b.weight / maxW),
      }));
    }, [events, activePathway, pathwayObj]);

    const nearbyWikiEntries = useMemo(() => {
      const q = wikiSearch.trim().toLowerCase();
      return ALL_WIKI_ARCHIVE.filter((entry) => {
        if (q) {
          return (
            entry.title.toLowerCase().includes(q) ||
            entry.region.toLowerCase().includes(q) ||
            String(entry.year).includes(q) ||
            entry.blurb.toLowerCase().includes(q)
          );
        }
        if (wikiListFilter === 'era') {
          return Math.abs(entry.year - selectedYear) <= nearbyYearSpan(selectedYear);
        }
        return true;
      });
    }, [selectedYear, wikiListFilter, wikiSearch]);

    const handleScrubClientX = (clientX: number) => {
      const bar = heatmapBarRef.current;
      if (!bar) return;
      const rect = bar.getBoundingClientRect();
      const norm = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      onSelectYear(normToYear(norm));
    };

    const activeStageNumber =
      (subTimeline?.stages.findIndex((stage) => stage.id === activeSubStageId) ?? -1) + 1;

    const closePhoneSheet = () => setPhoneSheet(null);
    const togglePhoneSheet = (sheet: 'pathways' | 'stages') => {
      setIsWikiListOpen(false);
      setPhoneSheet((open) => (open === sheet ? null : sheet));
    };

    // One pixel of trackpad travel can cover less than a year, so the position is kept as a fraction.
    const wheelRef = useRef({ norm: 0, year: NaN });
    useTimelineWheel(heatmapBarRef, isPhone, nudgeYear, (px) => {
      const width = heatmapBarRef.current?.clientWidth;
      if (!width) return;
      const wheel = wheelRef.current;
      if (wheel.year !== yearRef.current) wheel.norm = yearToNorm(yearRef.current);
      wheel.norm = clamp(wheel.norm + px / (width * WHEEL_GEARING), 0, 1);
      wheel.year = normToYear(wheel.norm);
      emitYear(wheel.year);
    });

    const selectPathway = (pathway: ThematicPathwayId) => {
      onChangePathway(pathway);
      const ids = THEMATIC_PATHWAYS.find((p) => p.id === pathway)?.eventIds;
      if (pathway === 'all' || !ids || ids.includes(activeEvent.id)) return;
      const firstIdx = events.findIndex((e) => ids.includes(e.id));
      if (firstIdx !== -1) onSelectIndex(firstIdx);
    };

    const activeReign = useMemo(
      () => getReignForYear(selectedYear),
      [selectedYear]
    );

    // Keyboard stepping with ArrowLeft / ArrowRight (follows active Thematic Pathway)
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        // Leave arrow keys to text fields and to any dialog on top of the timeline.
        if (
          e.target instanceof HTMLElement &&
          e.target.closest('input, textarea, select, [contenteditable="true"]')
        ) {
          return;
        }
        if (document.querySelector('[role="dialog"]')) return;
        if (e.key === 'ArrowRight' && nextStepIndex !== null) {
          e.preventDefault();
          onSelectIndex(nextStepIndex);
        } else if (e.key === 'ArrowLeft' && prevStepIndex !== null) {
          e.preventDefault();
          onSelectIndex(prevStepIndex);
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [prevStepIndex, nextStepIndex, onSelectIndex]);

    // Tells the other panels how much room the timeline takes, so they never sit under it.
    const onHeightChangeRef = useRef(onHeightChange);
    onHeightChangeRef.current = onHeightChange;
    useEffect(() => {
      const dock = dockRef.current;
      if (!dock) return;
      const observer = new ResizeObserver(() => {
        const height = dock.offsetHeight;
        // Panels that read the variable add the safe area themselves.
        const safeArea = isPhone
          ? Math.max(0, parseFloat(getComputedStyle(dock).paddingBottom) - PHONE_DOCK_PAD_PX)
          : 0;
        document.documentElement.style.setProperty(
          '--timeline-height',
          `${height - safeArea}px`
        );
        onHeightChangeRef.current?.(height);
      });
      observer.observe(dock, { box: 'border-box' });
      return () => observer.disconnect();
    }, [isPhone]);

    // Close the panels above the timeline on an outside press or Escape
    useEffect(() => {
      if (!activeMilestone && !isNotesDrawerOpen && !isWikiListOpen && !phoneSheet) {
        return;
      }
      const closePanels = () => {
        setActiveMilestone(null);
        setIsNotesDrawerOpen(false);
        setIsWikiListOpen(false);
        setPhoneSheet(null);
      };
      const onPointerDown = (e: PointerEvent) => {
        if (!notesMenuRef.current?.contains(e.target as Node)) closePanels();
      };
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') closePanels();
      };
      // The map cancels touch events, so a tap on it never becomes a mouse event.
      window.addEventListener('pointerdown', onPointerDown, true);
      window.addEventListener('keydown', onKeyDown);
      return () => {
        window.removeEventListener('pointerdown', onPointerDown, true);
        window.removeEventListener('keydown', onKeyDown);
      };
    }, [activeMilestone, isNotesDrawerOpen, isWikiListOpen, phoneSheet]);

    if (!activeEvent) return null;

    const badge = SEVERITY_BADGE[activeEvent.severity];
    const powerMeta = POWER_META[activeEvent.power];

    return (
      <div
        ref={notesMenuRef}
        className={
          isPhone
            ? 'pointer-events-auto fixed inset-x-0 bottom-0 z-[35]'
            : 'pointer-events-auto fixed bottom-2 left-1/2 z-30 w-[96vw] max-w-5xl -translate-x-1/2 pb-[env(safe-area-inset-bottom)] md:bottom-3.5 md:w-[94vw]'
        }
      >
        <div className={isPhone ? 'px-2' : 'contents'}>
        {/* Floating Timeline-Only Context Milestone Card (from Research/Spain/Timeline.canvas) */}
        {activeMilestone && (
          <div
            className="mb-2 mx-auto max-w-md rounded-2xl border bg-[#080E1A]/95 p-3.5 text-left shadow-2xl backdrop-blur-xl sm:max-w-lg"
            style={{ borderColor: `${activeMilestone.color}66` }}
          >
            <div className="flex items-start gap-3">
              {activeMilestone.imageUrl && (
                <img
                  src={activeMilestone.imageUrl}
                  alt={activeMilestone.title}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="h-20 w-24 shrink-0 rounded-xl border border-white/15 object-cover object-top"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.15em]"
                    style={{ color: activeMilestone.color }}
                  >
                    {activeMilestone.yearLabel} ·{' '}
                    {POWER_META[activeMilestone.power].shortLabel} Timeline Note
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveMilestone(null)}
                    className="rounded px-1.5 py-0.5 text-xs text-white/60 hover:bg-white/10 hover:text-white"
                    aria-label="Close note"
                  >
                    ✕
                  </button>
                </div>
                <h4 className="mt-0.5 font-serif text-sm font-bold text-white">
                  {activeMilestone.title}
                </h4>
                <p className="mt-1 text-[11px] leading-relaxed text-[#E8DFCA]/85">
                  {activeMilestone.summary}
                </p>
                {onFlyToMilestone && (
                  <button
                    type="button"
                    onClick={() => {
                      onFlyToMilestone(activeMilestone);
                      setActiveMilestone(null);
                      setIsNotesDrawerOpen(false);
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#F4C430]/40 bg-[#F4C430]/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#F4C430] transition hover:bg-[#F4C430] hover:text-[#080E1A]"
                  >
                    <span>Fly Camera to Site ⌖</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Compact Mobile/Tablet Milestones List Popover */}
        {isNotesDrawerOpen && !activeMilestone && (
          <div className="mb-2 ml-auto max-w-sm rounded-2xl border border-white/15 bg-[#080E1A]/95 p-3 text-left shadow-2xl backdrop-blur-xl">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/65">
                Comparative Timeline Milestones
              </span>
              <button
                type="button"
                onClick={() => setIsNotesDrawerOpen(false)}
                className="text-xs text-white/60 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="space-y-1.5">
              {TIMELINE_CANVAS_MILESTONES.map((ms) => (
                <button
                  key={ms.id}
                  type="button"
                  onClick={() => setActiveMilestone(ms)}
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-left text-[11px] text-white transition hover:border-white/25 hover:bg-white/10"
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: ms.color }}
                    />
                    <span className="truncate font-medium">{ms.shortTag}</span>
                  </span>
                  <span className="ml-2 shrink-0 text-[10px] text-[#F4C430]">
                    View ⌖
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/*Hovered Reign Info Tooltip*/}
        {hoveredReign && !activeMilestone && (
          <div
            className="pointer-events-none mb-1.5 mx-auto max-w-lg rounded-xl border bg-[#080E1A]/95 px-3.5 py-2 text-left shadow-xl backdrop-blur-md"
            style={{ borderColor: `${hoveredReign.color}66` }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="font-serif text-xs font-bold"
                style={{ color: hoveredReign.color }}
              >
                {hoveredReign.icon ?? '👑'} {hoveredReign.monarch}
              </span>
              <span className="font-mono text-[10px] text-white/70">
                {hoveredReign.yearsLabel} · {hoveredReign.dynasty}
              </span>
            </div>
            <p className="mt-0.5 text-[10.5px] leading-snug text-[#E8DFCA]/85">
              {hoveredReign.note}
            </p>
          </div>
        )}

        {/* Geo-plotted Wikipedia archive, right above the timeline */}
        {isWikiListOpen && (
          <div className="mb-2 rounded-2xl border border-[#F4C430]/40 bg-[#080E1A]/96 p-3 text-left shadow-2xl backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#F4C430]">
                  📚 Wikipedia Archive · 3.7M BC – 2026
                </span>
                <span className="shrink-0 whitespace-nowrap rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-white/80">
                  {nearbyWikiEntries.length} / {ALL_WIKI_ARCHIVE.length}
                </span>
              </div>
              <div className="flex w-full items-center gap-1.5 sm:w-auto">
                <input
                  type="text"
                  value={wikiSearch}
                  onChange={(e) => setWikiSearch(e.target.value)}
                  placeholder="Filter year, city, battle..."
                  aria-label="Filter the Wikipedia archive"
                  className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/45 px-2 py-1 font-mono text-base text-white placeholder-white/40 focus:border-[#F4C430]/60 focus:outline-none sm:w-48 sm:flex-none md:text-[11.5px]"
                />
                <button
                  type="button"
                  onClick={() => setWikiListFilter('era')}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-lg border px-2 py-1 font-mono text-[9.5px] font-bold transition ${
                    wikiListFilter === 'era' && !wikiSearch
                      ? 'border-[#F4C430]/60 bg-[#F4C430]/20 text-[#F4C430]'
                      : 'border-white/15 bg-white/5 text-white/65 hover:text-white'
                  }`}
                >
                  ±{nearbyYearSpan(selectedYear).toLocaleString()} yr ({formatYearShort(selectedYear)})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWikiSearch('');
                    setWikiListFilter('all');
                  }}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-lg border px-2 py-1 font-mono text-[9.5px] font-bold transition ${
                    wikiListFilter === 'all' && !wikiSearch
                      ? 'border-[#5CE1E6]/60 bg-[#5CE1E6]/20 text-[#5CE1E6]'
                      : 'border-white/15 bg-white/5 text-white/65 hover:text-white'
                  }`}
                >
                  All ({ALL_WIKI_ARCHIVE.length})
                </button>
                <button
                  type="button"
                  onClick={() => setIsWikiListOpen(false)}
                  className="cursor-pointer rounded-lg border border-white/15 bg-white/10 px-2 py-1 font-mono text-[10px] text-white/80 hover:text-white"
                  aria-label="Close Wikipedia Index"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="mt-2 grid max-h-52 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
              {nearbyWikiEntries.length === 0 ? (
                <p className="col-span-full py-4 text-center text-xs text-white/55">
                  {wikiSearch.trim()
                    ? `No entries match “${wikiSearch.trim()}”.`
                    : `No entries within ±${nearbyYearSpan(
                        selectedYear
                      ).toLocaleString()} years of ${formatYearShort(selectedYear)}.`}{' '}
                  Show{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setWikiSearch('');
                      setWikiListFilter('all');
                    }}
                    className="cursor-pointer text-[#F4C430] underline"
                  >
                    all {ALL_WIKI_ARCHIVE.length}
                  </button>{' '}
                  or move the timeline.
                </p>
              ) : (
                nearbyWikiEntries.map((entry) => {
                  const meta = WIKI_CATEGORY_META[entry.category];
                  return (
                    <div
                      key={entry.id}
                      className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.03] p-2 transition [contain-intrinsic-size:auto_7rem] [content-visibility:auto] hover:border-[#F4C430]/50 hover:bg-white/[0.06]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectYear(entry.year);
                          onSelectWikiEntry?.(entry);
                        }}
                        className="cursor-pointer text-left focus:outline-none"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className="shrink-0 font-mono text-[9.5px] font-bold"
                            style={{ color: meta.color }}
                          >
                            {formatYearShort(entry.year)} · {meta.label}
                          </span>
                          <span className="truncate font-mono text-[9px] text-white/50">
                            {entry.region}
                          </span>
                        </div>
                        <p className="mt-0.5 font-serif text-xs font-bold text-white">
                          {entry.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-[#E8DFCA]/80">
                          {entry.blurb}
                        </p>
                      </button>
                      <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-white/10 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectYear(entry.year);
                            onSelectWikiEntry?.(entry);
                          }}
                          className="cursor-pointer py-1 font-mono text-[9px] font-bold uppercase text-[#5CE1E6] hover:underline"
                        >
                          Plot &amp; Fly ⌖
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenWikiSlug(entry.wikiSlug, entry.title)}
                          aria-label={`Read ${entry.title}`}
                          className="cursor-pointer rounded-md border border-[#F4C430]/40 bg-[#F4C430]/15 px-2.5 py-1 font-mono text-[9px] font-bold uppercase text-[#F4C430] transition hover:bg-[#F4C430]/30"
                        >
                          Read
                        </button>
                        <a
                          href={wikiArticleUrl(entry.wikiSlug)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-1 font-mono text-[9px] font-bold text-[#F4C430] hover:underline"
                        >
                          Wikipedia ↗
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Phone popovers, opened from the pills in the dock */}
        {isPhone && phoneSheet === 'pathways' && (
          <section
            ref={slideUpOnMount}
            id="timeline-pathways"
            aria-label="Pathways"
            className="mb-2 flex max-h-[60dvh] flex-col rounded-2xl border border-white/15 bg-[#080E1A]/96 p-2 text-left shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center justify-between pl-2">
              <h3 className="text-sm font-bold text-white">Pathways</h3>
              <button
                type="button"
                onClick={() => setPhoneSheet(null)}
                aria-label="Close pathways"
                className="h-10 w-10 text-sm text-white/70 transition active:scale-90"
              >
                ✕
              </button>
            </div>
            <div className="min-h-0 overflow-y-auto overscroll-contain">
              {THEMATIC_PATHWAYS.map((pw) => {
                const isSelected = activePathway === pw.id;
                return (
                  <button
                    key={pw.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      selectPathway(pw.id);
                      setPhoneSheet(null);
                    }}
                    className="flex min-h-[2.6rem] w-full items-center gap-2.5 rounded-xl border px-2.5 text-left text-[13px] font-semibold text-[#E8DFCA] transition active:scale-[0.98] active:bg-white/10"
                    style={{
                      borderColor: isSelected ? `${pw.color}AA` : 'transparent',
                      backgroundColor: isSelected ? `${pw.color}1C` : undefined,
                    }}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: pw.color }}
                    />
                    <span className="min-w-0 flex-1">{pw.shortLabel}</span>
                    <span className="shrink-0 font-mono text-xs text-white/60">
                      {pw.id === 'all' ? events.length : pw.eventIds.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {isPhone && phoneSheet === 'stages' && subTimeline && (
          <section
            ref={slideUpOnMount}
            id="timeline-stages"
            aria-label="Chapter stages"
            className="mb-2 rounded-2xl border bg-[#080E1A]/96 pb-2 text-left shadow-2xl backdrop-blur-xl"
            style={{ borderColor: `${subTimeline.accentColor}66` }}
          >
            <div className="flex items-center justify-between gap-2 pl-3.5">
              <h3 className="min-w-0 truncate text-[13px] font-bold text-white">
                {subTimeline.campaignName}
              </h3>
              <button
                type="button"
                onClick={() => setPhoneSheet(null)}
                aria-label="Close stages"
                className="h-10 w-10 shrink-0 text-sm text-white/70 transition active:scale-90"
              >
                ✕
              </button>
            </div>
            <div className="flex gap-1.5 overflow-x-auto overscroll-contain px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {[null, ...subTimeline.stages].map((stage) => {
                const isSelected = activeSubStageId === (stage?.id ?? null);
                const color = stage?.color ?? '#F4C430';
                return (
                  <button
                    key={stage?.id ?? 'all'}
                    ref={isSelected ? scrollToMiddle : undefined}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectSubStage?.(stage?.id ?? null)}
                    className="h-10 shrink-0 rounded-xl border px-3 text-[13px] font-semibold transition active:scale-95"
                    style={{
                      borderColor: isSelected ? color : `${color}55`,
                      backgroundColor: isSelected ? `${color}33` : 'rgba(255,255,255,0.03)',
                      color: isSelected ? '#FFFFFF' : color,
                    }}
                  >
                    {stage?.shortLabel ?? 'All stages'}
                  </button>
                );
              })}
            </div>
          </section>
        )}
        </div>

        {isPhone ? (
          <div
            ref={dockRef}
            className="rounded-t-2xl border-t bg-[#0B101B]/92 px-2 pt-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] shadow-2xl backdrop-blur-xl"
            style={{ borderColor: `${accent}55` }}
          >
            <div className="mb-0.5 flex h-10 items-center gap-1">
              <div className="flex h-10 shrink-0 items-center rounded-xl border border-white/15 bg-white/5">
                <HoldStepButton
                  direction={-1}
                  onStep={nudgeYear}
                  className="h-10 w-10 text-lg max-[374px]:w-8"
                />
                <span className="w-[4.5rem] whitespace-nowrap text-center font-serif text-[15px] font-bold text-[#F4C430] max-[374px]:w-16 max-[374px]:text-[14px]">
                  {formatYearShort(selectedYear)}
                </span>
                <HoldStepButton
                  direction={1}
                  onStep={nudgeYear}
                  className="h-10 w-10 text-lg max-[374px]:w-8"
                />
              </div>

              <button
                type="button"
                onClick={() => togglePhoneSheet('pathways')}
                aria-expanded={phoneSheet === 'pathways'}
                aria-controls="timeline-pathways"
                aria-label={`Pathway: ${pathwayObj.label}`}
                className="h-10 min-w-0 flex-1 rounded-xl border bg-white/5 px-1.5 text-left leading-tight transition active:scale-95"
                style={{
                  borderColor:
                    phoneSheet === 'pathways' ? '#F4C430' : `${pathwayObj.color}66`,
                }}
              >
                <span className="flex items-center gap-1 text-[9px] text-white/65">
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: pathwayObj.color }}
                  />
                  <span className="truncate">Path</span>
                </span>
                <span
                  className="block truncate text-[11px] font-bold"
                  style={{ color: pathwayObj.color }}
                >
                  {activePathway === 'all'
                    ? `All ${events.length}`
                    : pathwayObj.shortLabel}
                </span>
              </button>

              {subTimeline && (
                <button
                  type="button"
                  onClick={() => togglePhoneSheet('stages')}
                  aria-expanded={phoneSheet === 'stages'}
                  aria-controls="timeline-stages"
                  className="h-10 w-[3.4rem] shrink-0 rounded-xl border bg-white/5 text-center leading-tight transition active:scale-95"
                  style={{
                    borderColor:
                      phoneSheet === 'stages'
                        ? '#F4C430'
                        : `${subTimeline.accentColor}88`,
                  }}
                >
                  <span className="block text-[9px] text-white/65">Stages</span>
                  <span className="block font-mono text-[11px] font-bold text-[#F4C430]">
                    {activeStageNumber > 0 ? `${activeStageNumber}/` : ''}
                    {subTimeline.stages.length}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleAutoTour}
                aria-label={isAutoTour ? 'Pause the tour' : 'Play the tour'}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 transition active:scale-90"
                style={{ color: isAutoTour ? accent : '#E8DFCA' }}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                  <path d={isAutoTour ? 'M2 1h3.5v12H2zM8.5 1H12v12H8.5z' : 'M2.5 1v12l10-6z'} />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPhoneSheet(null);
                  setIsWikiListOpen((v) => !v);
                }}
                aria-expanded={isWikiListOpen}
                aria-label="Wikipedia articles from this era"
                className={`h-10 w-10 shrink-0 rounded-xl border text-base transition active:scale-90 ${
                  isWikiListOpen
                    ? 'border-[#F4C430] bg-[#F4C430]/20'
                    : 'border-white/15 bg-white/5'
                }`}
              >
                📚
              </button>
            </div>

            <MomentumRuler
              events={events}
              activeIndex={activeIndex}
              selectedYear={selectedYear}
              pathwayIndexSet={pathwayIndexSet}
              onSelectYear={onSelectYear}
              onSelectIndex={onSelectIndex}
              onNudgeYear={nudgeYear}
              onGrab={closePhoneSheet}
            />
          </div>
        ) : (
        <div ref={dockRef}>
        {/* Campaign sub-timeline bar, or comparative timeline notes */}
        {!activeMilestone && subTimeline ? (
          <div className="mb-1.5 flex items-center gap-1.5 overflow-x-auto max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden rounded-xl border border-[#F4C430]/35 bg-[#080E1A]/95 px-2.5 py-1.5 shadow-xl backdrop-blur-xl">
            <span
              className="shrink-0 rounded-md px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#080E1A]"
              style={{
                backgroundColor: subTimeline.accentColor,
              }}
            >
              Sub-Timeline
            </span>
            <button
              type="button"
              onClick={() => onSelectSubStage?.(null)}
              className={`shrink-0 cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-[9.5px] font-bold transition ${
                activeSubStageId === null
                  ? 'border-[#F4C430] bg-[#F4C430]/20 text-[#F4C430]'
                  : 'border-white/15 bg-white/5 text-white/70 hover:text-white'
              }`}
            >
              All Stages
            </button>
            {subTimeline.stages.map((st) => {
              const isSelected = activeSubStageId === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onSelectSubStage?.(st.id)}
                  title={`${st.dateLabel} — ${st.title}`}
                  className={`shrink-0 cursor-pointer rounded-full border px-2.5 py-0.5 text-[9.5px] font-semibold tracking-wide transition hover:scale-105 ${
                    isSelected
                      ? 'bg-white/15 text-white shadow-lg'
                      : 'bg-white/[0.03] text-[#E8DFCA]/80 hover:bg-white/10 hover:text-white'
                  }`}
                  style={{
                    borderColor: isSelected ? st.color : `${st.color}55`,
                    color: isSelected ? '#FFFFFF' : st.color,
                    boxShadow: isSelected ? `0 0 12px ${st.color}55` : 'none',
                  }}
                >
                  {st.shortLabel}
                </button>
              );
            })}
          </div>
        ) : (
          !activeMilestone && (
            <div className="mb-1.5 hidden items-center gap-1.5 overflow-x-auto whitespace-nowrap [scrollbar-width:none] xl:flex [&::-webkit-scrollbar]:hidden">
              <span className="shrink-0 rounded bg-[#080E1A]/90 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest text-white/65 backdrop-blur-md">
                Timeline Notes:
              </span>
              {TIMELINE_CANVAS_MILESTONES.map((ms) => (
                <button
                  key={ms.id}
                  type="button"
                  onClick={() => setActiveMilestone(ms)}
                  title={`${ms.title} — Click for details & Fly Camera`}
                  className="shrink-0 rounded-full border bg-[#080E1A]/95 px-2.5 py-0.5 text-[9.5px] font-semibold tracking-wide shadow-lg backdrop-blur-md transition hover:brightness-125"
                  style={{
                    borderColor: `${ms.color}66`,
                    color: ms.color,
                  }}
                >
                  {ms.shortTag}
                </button>
              ))}
            </div>
          )
        )}

        <div
          className="relative rounded-2xl border bg-[#0B101B]/90 px-3.5 py-2 shadow-2xl backdrop-blur-xl transition-all duration-700 md:px-5 md:py-2.5"
          style={{
            borderColor: `${accent}55`,
            boxShadow: `0 12px 40px -10px ${accent}33`,
          }}
        >
          {/* Top Status & Controls Row */}
          <div className="mb-1 flex flex-nowrap items-center justify-between gap-2 md:gap-3">
            <div className="flex min-w-0 items-center gap-1.5 md:gap-2">
              <div className="flex shrink-0 items-center gap-1">
                <HoldStepButton
                  direction={-1}
                  onStep={nudgeYear}
                  title="Step back. Hold to keep going."
                  className="h-7 w-7 rounded border border-white/15 bg-white/5 text-[12px] hover:bg-white/15 hover:text-white"
                />
                <span
                  className="min-w-[50px] text-center font-serif text-sm font-bold tracking-wider transition-colors duration-300 sm:min-w-[74px] sm:text-lg md:text-xl"
                  style={{ color: accent }}
                >
                  {formatYearShort(selectedYear)}
                </span>
                <HoldStepButton
                  direction={1}
                  onStep={nudgeYear}
                  title="Step forward. Hold to keep going."
                  className="h-7 w-7 rounded border border-white/15 bg-white/5 text-[12px] hover:bg-white/15 hover:text-white"
                />
              </div>

              <span
                className="hidden shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider sm:inline-flex"
                style={{
                  borderColor: `${powerMeta.color}55`,
                  backgroundColor: `${powerMeta.color}1A`,
                  color: powerMeta.color,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: powerMeta.color }}
                />
                {powerMeta.shortLabel}
              </span>

              {activeReign && (
                <button
                  type="button"
                  onMouseEnter={() => setHoveredReign(activeReign)}
                  onMouseLeave={() => setHoveredReign(null)}
                  onClick={() =>
                    setHoveredReign((prev) =>
                      prev?.id === activeReign.id ? null : activeReign
                    )
                  }
                  title={`${activeReign.monarch} (${activeReign.yearsLabel}): ${activeReign.note}`}
                  className="hidden shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-semibold tracking-wide transition hover:brightness-125 lg:inline-flex"
                  style={{
                    borderColor: `${activeReign.color}55`,
                    backgroundColor: `${activeReign.color}18`,
                    color: activeReign.color,
                  }}
                >
                  <span>{activeReign.icon ?? '👑'}</span>
                  <span>{activeReign.shortLabel}</span>
                </button>
              )}

              <span
                className="hidden shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider xl:inline-flex"
                style={{
                  borderColor: `${badge.color}66`,
                  backgroundColor: `${badge.color}1A`,
                  color: badge.color,
                }}
              >
                {badge.label}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsWikiListOpen((v) => !v)}
                className={`cursor-pointer rounded-lg border px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
                  isWikiListOpen
                    ? 'border-[#F4C430] bg-[#F4C430]/20 text-[#F4C430]'
                    : 'border-white/15 bg-white/5 text-[#E8DFCA] hover:bg-white/15'
                }`}
                title="Browse all geo-plotted Wikipedia entries (3.7M BC – 2026)"
              >
                <span>📚</span>
                <span className="ml-1 hidden sm:inline">
                  Wiki ({ALL_WIKI_ARCHIVE.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveMilestone(null);
                  setIsNotesDrawerOpen((v) => !v);
                }}
                className="hidden rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#E8DFCA] transition hover:bg-white/15 sm:inline-flex xl:hidden"
                title="Comparative first colonies & legal timeline milestones"
              >
                Notes ({TIMELINE_CANVAS_MILESTONES.length})
              </button>

              <button
                type="button"
                onClick={() => {
                  if (prevStepIndex !== null) onSelectIndex(prevStepIndex);
                }}
                disabled={prevStepIndex === null}
                className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs text-[#E8DFCA] transition hover:bg-white/10 disabled:opacity-30 md:px-2.5"
                aria-label="Previous event"
              >
                ←
              </button>

              <button
                type="button"
                onClick={onToggleAutoTour}
                className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider transition md:px-3"
                style={{
                  borderColor: isAutoTour ? accent : 'rgba(255,255,255,0.15)',
                  backgroundColor: isAutoTour
                    ? `${accent}26`
                    : 'rgba(255,255,255,0.05)',
                  color: isAutoTour ? accent : '#E8DFCA',
                }}
              >
                <span>{isAutoTour ? '❚❚' : '▶'}</span>
                <span className="hidden sm:inline">
                  {isAutoTour ? 'Pause Tour' : 'Documentary'}
                </span>
                <span className="sm:hidden">
                  {isAutoTour ? 'Pause' : 'Tour'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (nextStepIndex !== null) onSelectIndex(nextStepIndex);
                }}
                disabled={nextStepIndex === null}
                className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs text-[#E8DFCA] transition hover:bg-white/10 disabled:opacity-30 md:px-2.5"
                aria-label="Next event"
              >
                →
              </button>
            </div>
          </div>

          {/* Curated Museum Thematic Pathways Strip */}
          <div className="mb-1 flex items-center gap-1.5 overflow-x-auto pb-0.5 max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden">
            <span className="shrink-0 font-mono text-[8.5px] font-bold uppercase tracking-[0.16em] text-white/45">
              Pathway:
            </span>
            {THEMATIC_PATHWAYS.map((pw) => {
              const isSelected = activePathway === pw.id;
              return (
                <button
                  key={pw.id}
                  type="button"
                  title={pw.description}
                  onClick={() => selectPathway(pw.id)}
                  className={`shrink-0 cursor-pointer rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold transition ${
                    isSelected
                      ? 'bg-white/15 text-white'
                      : 'border-white/10 bg-white/[0.02] text-white/55 hover:border-white/25 hover:text-white'
                  }`}
                  style={
                    isSelected
                      ? {
                          borderColor: `${pw.color}AA`,
                          color: pw.color,
                          backgroundColor: `${pw.color}1C`,
                        }
                      : undefined
                  }
                >
                  {pw.shortLabel}
                </button>
              );
            })}
            {activePathway !== 'all' && (
              <span className="hidden truncate text-[9.5px] text-white/55 md:inline">
                — {pathwayObj.description}
              </span>
            )}
          </div>

          {/* 3D Z-Axis Rounded Chronometer Heatmap Barrel with Frosted Old-Clock Glass */}
          <div className="relative pt-1 pb-0.5" style={{ perspective: '900px' }}>
            {/* Hover Year & Density Tooltip */}
            {hoverHeatInfo && (
              <div
                className="pointer-events-none absolute -top-5 z-40 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#F4C430]/45 bg-[#080E1A]/95 px-2 py-0.5 font-mono text-[10px] font-bold text-white shadow-lg"
                style={{
                  left: `${Math.max(8, Math.min(92, hoverHeatInfo.pct))}%`,
                }}
              >
                {formatYearShort(hoverHeatInfo.year)} · {hoverHeatInfo.count}{' '}
                {hoverHeatInfo.count === 1 ? 'event' : 'events'}
              </div>
            )}
            <div
              ref={heatmapBarRef}
              onPointerDown={(e) => {
                setIsScrubbing(true);
                handleScrubClientX(e.clientX);
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const norm = Math.max(
                  0,
                  Math.min(1, (e.clientX - rect.left) / rect.width)
                );
                const yr = normToYear(norm);
                const binIdx = Math.min(
                  heatmapBins.length - 1,
                  Math.floor(norm * heatmapBins.length)
                );
                setHoverHeatInfo({
                  year: yr,
                  count: heatmapBins[binIdx]?.count ?? 0,
                  pct: norm * 100,
                });
                if (isScrubbing) {
                  handleScrubClientX(e.clientX);
                }
              }}
              onPointerUp={() => setIsScrubbing(false)}
              onPointerCancel={() => setIsScrubbing(false)}
              onPointerLeave={() => setHoverHeatInfo(null)}
              style={{
                boxShadow:
                  'inset 0 10px 16px rgba(0,0,0,0.82), inset 0 -10px 16px rgba(0,0,0,0.88), inset 18px 0 26px rgba(0,0,0,0.72), inset -18px 0 26px rgba(0,0,0,0.72), 0 4px 18px rgba(0,0,0,0.6)',
              }}
              className="relative flex h-12 w-full touch-none cursor-ew-resize items-end gap-[2px] overflow-hidden rounded-full border border-[#D4AF37]/45 bg-[#060A14] px-3 pt-2 pb-1.5 select-none sm:h-14 sm:px-4 sm:pt-2.5 sm:pb-2"
              title="Drag or click to pick a year. Scroll to step, or swipe sideways to scrub."
            >
              {/* Activity Heatmap Columns Curved Along the 3D Z-Axis Cylinder */}
              {heatmapBins.map((bin) => {
                const centerDist = Math.abs(
                  (bin.idx + 0.5) / heatmapBins.length - 0.5
                ) * 2; // 0 at center, 1 at left/right edges
                const zCurve = Math.cos(centerDist * Math.PI * 0.44); // 1 at center -> ~0.18 at edges
                const activeNorm = yearToNorm(selectedYear);
                const binNorm = (bin.idx + 0.5) / heatmapBins.length;
                const isNearPlayhead = Math.abs(binNorm - activeNorm) <= 0.025;
                const hPct =
                  bin.intensity > 0
                    ? Math.max(
                        18,
                        Math.round(
                          bin.intensity *
                            100 *
                            (0.65 + 0.35 * zCurve) *
                            (isNearPlayhead ? 1.18 : 1)
                        )
                      )
                    : 8;
                const bg =
                  bin.intensity === 0
                    ? 'rgba(255,255,255,0.08)'
                    : isNearPlayhead
                    ? '#FFF2B2'
                    : bin.intensity > 0.72
                    ? '#FF3B30'
                    : bin.intensity > 0.42
                    ? '#FF7B39'
                    : bin.hasConflict
                    ? '#F4C430'
                    : '#5CE1E6';
                return (
                  <div
                    key={bin.idx}
                    className="flex-1 rounded-t-sm transition-all duration-150"
                    style={{
                      height: `${Math.min(100, hPct)}%`,
                      backgroundColor: bg,
                      opacity: isNearPlayhead
                        ? 1
                        : (bin.intensity === 0
                            ? 0.22
                            : 0.4 + bin.intensity * 0.6) *
                          (0.45 + 0.55 * zCurve),
                      boxShadow:
                        isNearPlayhead && bin.intensity > 0
                          ? '0 0 10px rgba(244,196,48,0.9)'
                          : 'none',
                      transform: `scaleX(${(0.72 + 0.28 * zCurve).toFixed(2)})`,
                    }}
                  />
                );
              })}

              {/* 3D Cylindrical Z-Axis Edge Shading (Recedes Left & Right into Depth) */}
              <div
                className="pointer-events-none absolute inset-0 z-10 rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(4,7,14,0.88) 0%, rgba(4,7,14,0.34) 11%, transparent 26%, transparent 74%, rgba(4,7,14,0.34) 89%, rgba(4,7,14,0.88) 100%)',
                }}
              />

              {/* Frosted Domed Old-Clock Crystal Glass Lens + Specular Glint */}
              <div
                className="pointer-events-none absolute inset-0 z-20 rounded-full backdrop-blur-[1.2px]"
                style={{
                  background: [
                    'linear-gradient(180deg, rgba(255,250,236,0.22) 0%, rgba(235,244,255,0.09) 24%, rgba(255,255,255,0.02) 48%, rgba(8,14,26,0.28) 100%)',
                    'radial-gradient(ellipse 68% 42% at 50% 6%, rgba(255,252,240,0.24) 0%, transparent 75%)',
                  ].join(', '),
                  boxShadow:
                    'inset 0 1px 1px rgba(255,252,240,0.38), inset 0 -1px 2px rgba(212,175,55,0.3)',
                }}
              />

              {/* Antique Brass Chronometer Needle Playhead */}
              <div
                className="pointer-events-none absolute inset-y-0.5 z-30 flex -translate-x-1/2 flex-col items-center"
                style={{ left: `${yearToNorm(selectedYear) * 100}%` }}
              >
                <span className="h-1.5 w-2.5 rounded-b-sm bg-[#F4C430] shadow-[0_0_8px_#F4C430]" />
                <span className="w-[2px] flex-1 bg-gradient-to-b from-[#FFFDF7] via-[#F4C430] to-[#FFFDF7] shadow-[0_0_10px_#F4C430]" />
                <span className="h-1.5 w-2.5 rounded-t-sm bg-[#F4C430] shadow-[0_0_8px_#F4C430]" />
              </div>
            </div>

            {/* Clean Era Scale Benchmarks Below Heatmap */}
            <div className="relative mt-1 h-5 font-mono text-[9.5px] text-white/50">
              {SCALE_TICKS.map((tick, i) => (
                <button
                  key={tick.year}
                  type="button"
                  onClick={() => onSelectYear(tick.year)}
                  style={{ left: `${yearToNorm(tick.year) * 100}%` }}
                  className={`absolute top-0 cursor-pointer whitespace-nowrap transition hover:text-[#F4C430] ${
                    i === 0
                      ? ''
                      : i === SCALE_TICKS.length - 1
                      ? '-translate-x-full'
                      : '-translate-x-1/2'
                  } ${tick.className ?? ''}`}
                >
                  {tick.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        </div>
        )}
      </div>
    );
  }
);

TimelineScrubber.displayName = 'TimelineScrubber';
