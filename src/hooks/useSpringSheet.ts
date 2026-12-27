import type React from 'react';
import {
  RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

export type MobileSheetDetent = 'peek' | 'half' | 'full';

/** `dampingRatio` 1 never overshoots; `response` is roughly the settle time in seconds. */
export interface SpringConfig {
  dampingRatio: number;
  response: number;
}

/** A flick carries momentum, so the sheet may overshoot a little. */
const FLICK_SPRING: SpringConfig = { dampingRatio: 0.82, response: 0.32 };
/** Taps and slow releases carry none, so they settle without a bounce. */
export const SETTLE_SPRING: SpringConfig = { dampingRatio: 1, response: 0.3 };

const DETENTS: MobileSheetDetent[] = ['peek', 'half', 'full'];
const DECELERATION_RATE = 0.998;
const VELOCITY_WINDOW_MS = 80;
/** Slower releases than this (px/s) count as letting go, not as a flick. */
const FLICK_MIN_SPEED = 120;
/** Movement before a press becomes a drag, so the buttons in the handle still receive taps. */
const DRAG_SLOP_PX = 6;
/** Content touches ignore the last stretch of a spring, so a quick scroll is not taken for a grab. */
const CATCH_MIN_PX = 24;
/** Extra sheet below the visible edge, so an upward overshoot never shows a gap. */
const OVERSHOOT_BLEED_PX = 160;
const MAX_BACKDROP_OPACITY = 0.6;
const PHONE_QUERY = '(max-width: 767.98px)';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** How far a release at `velocity` px/s coasts under iOS scroll deceleration. */
export function projectMomentum(velocity: number): number {
  return ((velocity / 1000) * DECELERATION_RATE) / (1 - DECELERATION_RATE);
}

/** Resists more the farther a drag goes past its limit. Never reaches `dimension`. */
export function rubberband(overshoot: number, dimension: number, constant = 0.5): number {
  const distance = Math.abs(overshoot);
  return Math.sign(overshoot) * (1 - 1 / ((distance * constant) / dimension + 1)) * dimension;
}

function inverseRubberband(offset: number, dimension: number, constant = 0.5): number {
  const distance = Math.min(Math.abs(offset), dimension * 0.95);
  return (Math.sign(offset) * distance * dimension) / (constant * (dimension - distance));
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface SpringRun extends SpringConfig {
  from: number;
  to: number;
  /** Units per second */
  velocity?: number;
  onFrame: (value: number, velocity: number) => void;
  onRest?: () => void;
}

/**
 * Runs a damped harmonic spring and returns a function that stops it in place. The motion
 * is solved exactly from the elapsed time, so dropped frames never change its path.
 * With reduced motion it jumps to the end and returns null.
 */
export function runSpring({
  from,
  to,
  velocity = 0,
  dampingRatio,
  response,
  onFrame,
  onRest,
}: SpringRun): (() => void) | null {
  if (prefersReducedMotion()) {
    onFrame(to, 0);
    onRest?.();
    return null;
  }

  const omega = (2 * Math.PI) / response;
  const decay = Math.min(1, dampingRatio) * omega;
  const dampedOmega = Math.sqrt(Math.max(0, omega * omega - decay * decay));
  const offset = from - to;
  const startedAt = performance.now();

  const tick = (now: number) => {
    const t = Math.max(0, now - startedAt) / 1000;
    const envelope = Math.exp(-decay * t);
    let x: number;
    let v: number;
    if (dampedOmega > 0) {
      const b = (velocity + decay * offset) / dampedOmega;
      const cos = Math.cos(dampedOmega * t);
      const sin = Math.sin(dampedOmega * t);
      x = envelope * (offset * cos + b * sin);
      v = envelope * ((b * dampedOmega - decay * offset) * cos - (offset * dampedOmega + decay * b) * sin);
    } else {
      const b = velocity + omega * offset;
      x = envelope * (offset + b * t);
      v = envelope * (b - omega * (offset + b * t));
    }

    if (Math.abs(x) < 0.4 && Math.abs(v) < 10) {
      onFrame(to, 0);
      onRest?.();
      return;
    }
    onFrame(to + x, v);
    frame = requestAnimationFrame(tick);
  };
  let frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

interface Sample {
  time: number;
  x: number;
  y: number;
}

/**
 * Average speed over the last 80 ms of movement, in px/s. A finger that rests before lifting
 * has none. The window ends at the last movement, not at the release: at 20 frames per second,
 * a window that ends at the release can hold a single sample.
 */
function velocityOf(samples: Sample[], axis: 'x' | 'y', releasedAt: number): number {
  const last = samples[samples.length - 1];
  if (releasedAt - last.time > VELOCITY_WINDOW_MS) return 0;
  const first = samples.find((s) => last.time - s.time <= VELOCITY_WINDOW_MS) ?? last;
  return ((last[axis] - first[axis]) / Math.max(8, last.time - first.time)) * 1000;
}

interface Drag {
  /** Pointer or touch identifier */
  id: number;
  startX: number;
  startY: number;
  /** Sheet height at the grab, before rubber-banding */
  startHeight: number;
  /** Null until the press moves far enough to have a direction */
  axis: 'x' | 'y' | null;
  caughtSpring: boolean;
  samples: Sample[];
}

interface SheetCallbacks {
  onDetentChange?: (detent: MobileSheetDetent) => void;
  onDraggingChange?: (isDragging: boolean) => void;
  onRest?: (detent: MobileSheetDetent) => void;
  onSwipeMove?: (dx: number) => void;
  onSwipeEnd?: (dx: number, velocity: number) => void;
}

/**
 * Owns the sheet's live position. It works in visible height (up is positive) and writes
 * `transform` directly, so no frame of a drag or a spring goes through React.
 */
class SheetMotion {
  element: HTMLElement | null = null;
  heights: Record<MobileSheetDetent, number> = { peek: 0, half: 0, full: 0 };
  callbacks: SheetCallbacks = {};
  drag: Drag | null = null;
  private visible = 0;
  private velocity = 0;
  private stopSpring: (() => void) | null = null;
  private suppressClick = false;

  constructor(public target: MobileSheetDetent) {}

  /** Applies new measurements. A resting sheet follows them without animating. */
  layout(element: HTMLElement, heights: Record<MobileSheetDetent, number>) {
    this.element = element;
    this.heights = heights;
    element.style.height = `${heights.full + OVERSHOOT_BLEED_PX}px`;
    element.style.bottom = `${-OVERSHOOT_BLEED_PX}px`;
    element.style.paddingBottom = `${OVERSHOOT_BLEED_PX}px`;
    if (this.stopSpring) {
      this.animateTo(this.target, this.velocity, SETTLE_SPRING);
    } else if (!this.drag) {
      this.visible = heights[this.target];
    }
    this.render();
  }

  /** Stops all motion and gives the element back to its stylesheet. */
  detach() {
    this.stopSpring?.();
    this.stopSpring = null;
    this.velocity = 0;
    if (this.drag?.axis === 'y') this.callbacks.onDraggingChange?.(false);
    this.drag = null;
    for (const property of ['height', 'bottom', 'padding-bottom', 'transform']) {
      this.element?.style.removeProperty(property);
    }
    this.element = null;
  }

  /** Springs to a detent, keeping any speed the sheet already has. */
  moveTo(next: MobileSheetDetent, velocity = this.velocity, spring = SETTLE_SPRING) {
    const changed = next !== this.target;
    this.target = next;
    if (this.element && !this.drag) this.animateTo(next, velocity, spring);
    if (changed) this.callbacks.onDetentChange?.(next);
  }

  /** The parent chose a detent. Its own echo of a gesture is ignored. */
  syncTarget(next: MobileSheetDetent) {
    if (next === this.target) return;
    this.target = next;
    if (this.element && !this.drag) this.animateTo(next, this.velocity, SETTLE_SPRING);
  }

  /** True while the sheet is far enough from its target that a touch on it means "catch it". */
  isCatchable(): boolean {
    return (
      this.stopSpring !== null &&
      Math.abs(this.heights[this.target] - this.visible) > CATCH_MIN_PX
    );
  }

  /** Freezes the sheet wherever it is on screen and starts tracking a finger. */
  grab(id: number, x: number, y: number, time: number): Drag {
    const caughtSpring = this.stopSpring !== null;
    this.stopSpring?.();
    this.stopSpring = null;
    this.velocity = 0;
    const { peek, full } = this.heights;
    const limit = clamp(this.visible, peek, full);
    this.drag = {
      id,
      startX: x,
      startY: y,
      startHeight: limit + inverseRubberband(this.visible - limit, Math.max(1, full)),
      axis: null,
      caughtSpring,
      samples: [{ time, x, y }],
    };
    return this.drag;
  }

  move(x: number, y: number, time: number) {
    const { drag } = this;
    if (!drag) return;
    drag.samples.push({ time, x, y });
    if (drag.samples.length > 24) drag.samples.shift();
    if (drag.axis === 'x') {
      this.callbacks.onSwipeMove?.(x - drag.startX);
    } else if (drag.axis === 'y') {
      const { peek, full } = this.heights;
      const height = drag.startHeight + drag.startY - y;
      const limit = clamp(height, peek, full);
      this.visible = limit + rubberband(height - limit, Math.max(1, full));
      this.render();
    }
  }

  lockAxis(axis: 'x' | 'y') {
    if (!this.drag || this.drag.axis) return;
    this.drag.axis = axis;
    if (axis === 'y') this.callbacks.onDraggingChange?.(true);
  }

  release(time: number, isCancelled = false) {
    const { drag } = this;
    if (!drag) return;
    this.drag = null;

    if (drag.axis !== 'y') {
      // A tap or a sideways swipe leaves the sheet's own destination unchanged.
      if (drag.caughtSpring) this.animateTo(this.target, 0, SETTLE_SPRING);
      if (drag.axis === 'x') {
        this.suppressClick = true;
        const last = drag.samples[drag.samples.length - 1];
        const velocity = velocityOf(drag.samples, 'x', time);
        this.callbacks.onSwipeEnd?.(
          isCancelled ? 0 : last.x - drag.startX,
          isCancelled ? 0 : velocity
        );
      }
      return;
    }

    this.suppressClick = true;
    this.callbacks.onDraggingChange?.(false);
    const { peek, full } = this.heights;
    let velocity = isCancelled ? 0 : -velocityOf(drag.samples, 'y', time);
    // Past a limit the sheet moves slower than the finger, so outward speed is not its own.
    if ((this.visible > full && velocity > 0) || (this.visible < peek && velocity < 0)) velocity = 0;

    const projected = clamp(this.visible + projectMomentum(velocity), peek, full);
    const distanceTo = (d: MobileSheetDetent) => Math.abs(this.heights[d] - projected);
    const next = DETENTS.reduce((best, d) => (distanceTo(d) < distanceTo(best) ? d : best));
    const isFlick = Math.abs(velocity) >= FLICK_MIN_SPEED;
    this.moveTo(next, velocity, isFlick ? FLICK_SPRING : SETTLE_SPRING);
  }

  /** Forgets the last drag, so it can only swallow the click that directly follows it. */
  allowClicks() {
    this.suppressClick = false;
  }

  consumeSuppressedClick(): boolean {
    const suppressed = this.suppressClick;
    this.suppressClick = false;
    return suppressed;
  }

  private animateTo(detent: MobileSheetDetent, velocity: number, spring: SpringConfig) {
    this.stopSpring?.();
    this.stopSpring = runSpring({
      from: this.visible,
      to: this.heights[detent],
      velocity,
      ...spring,
      onFrame: (value, v) => {
        this.visible = value;
        this.velocity = v;
        this.render();
      },
      onRest: () => {
        this.stopSpring = null;
        this.callbacks.onRest?.(detent);
      },
    });
  }

  private render() {
    if (!this.element) return;
    const y = this.heights.full - this.visible;
    this.element.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
  }
}

function subscribeToPhoneQuery(onChange: () => void): () => void {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** True below Tailwind's `md` breakpoint, where panels become bottom sheets. */
export function usePhoneViewport(): boolean {
  return useSyncExternalStore(
    subscribeToPhoneQuery,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false
  );
}

function subscribeToResize(onChange: () => void): () => void {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

/**
 * Measures the space a fixed, full-height frame leaves for its sheet: its top padding, and
 * the gap below it. Both can use `env()` and CSS variables, which JavaScript can't read.
 */
export function useSheetInsets(frameRef: RefObject<HTMLElement>, enabled = true) {
  const [insets, setInsets] = useState({ top: 0, bottom: 0 });
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!enabled || !frame) return;
    const measure = () => {
      const top = parseFloat(getComputedStyle(frame).paddingTop) || 0;
      const bottom = Math.max(0, window.innerHeight - frame.getBoundingClientRect().bottom);
      setInsets((prev) => (prev.top === top && prev.bottom === bottom ? prev : { top, bottom }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [frameRef, enabled]);
  return insets;
}

/** True if something between the target and the scroller handles its own touches, such as a slider. */
function ownsTouch(target: EventTarget | null, scroller: HTMLElement): boolean {
  let node = target instanceof Element ? target : null;
  while (node && node !== scroller) {
    if (getComputedStyle(node).touchAction === 'none') return true;
    node = node.parentElement;
  }
  return false;
}

interface UseSpringSheetOptions {
  detent: MobileSheetDetent;
  onDetentChange?: (detent: MobileSheetDetent) => void;
  /** Visible height at `peek`, in pixels */
  peekHeight?: number;
  /** Sheet heights as a share of the viewport. Both are capped at the space between the insets. */
  halfRatio?: number;
  fullRatio?: number;
  /** Space below the sheet, such as the timeline dock */
  bottomInsetPx?: number;
  /** Space to keep clear above the sheet at `full` */
  topInsetPx?: number;
  enabled?: boolean;
  /** Scrollable content. Pulling it down from its top moves the sheet. */
  scrollRef?: RefObject<HTMLElement>;
  /** Called when a spring settles, not when a new one interrupts it */
  onRest?: (detent: MobileSheetDetent) => void;
  /** Sideways drags on the handle. Without these, the handle only tracks vertical drags. */
  onSwipeMove?: (dx: number) => void;
  onSwipeEnd?: (dx: number, velocity: number) => void;
}

/**
 * A bottom sheet with three resting heights that follows the finger 1:1, throws with its
 * release speed, and can be caught mid-flight.
 *
 * Attach `sheetRef` to an `absolute` flex column inside an `overflow-hidden` frame whose
 * bottom edge is where the sheet should end, and spread `handleProps` on the drag handle.
 */
export function useSpringSheet({
  detent,
  onDetentChange,
  peekHeight = 78,
  halfRatio = 0.46,
  fullRatio = 0.86,
  bottomInsetPx = 0,
  topInsetPx = 0,
  enabled = true,
  scrollRef,
  onRest,
  onSwipeMove,
  onSwipeEnd,
}: UseSpringSheetOptions) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [motion] = useState(() => new SheetMotion(detent));
  const viewportHeight = useSyncExternalStore(
    subscribeToResize,
    () => window.innerHeight,
    () => 0
  );

  const heights = useMemo(() => {
    const available = Math.max(peekHeight, viewportHeight - bottomInsetPx - topInsetPx);
    const full = Math.round(clamp(viewportHeight * fullRatio, peekHeight, available));
    const half = Math.round(clamp(viewportHeight * halfRatio, peekHeight, full));
    return { peek: peekHeight, half, full };
  }, [viewportHeight, peekHeight, halfRatio, fullRatio, bottomInsetPx, topInsetPx]);

  useLayoutEffect(() => {
    motion.callbacks = {
      onDetentChange,
      onRest,
      onSwipeMove,
      onSwipeEnd,
      onDraggingChange: setIsDragging,
    };
  });

  useLayoutEffect(() => {
    if (enabled && sheetRef.current) motion.layout(sheetRef.current, heights);
  }, [motion, enabled, heights]);

  useLayoutEffect(() => {
    if (!enabled) return;
    return () => motion.detach();
  }, [motion, enabled]);

  useEffect(() => motion.syncTarget(detent), [motion, detent]);

  // React's touch listeners are passive, and only a native one can stop the browser's own scroll.
  useEffect(() => {
    const scroller = scrollRef?.current;
    if (!enabled || !scroller) return;
    let start: { id: number; x: number; y: number } | null = null;
    let previousY = 0;

    const onTouchStart = (e: TouchEvent) => {
      if (motion.drag) return;
      const touch = e.touches[0];
      start = null;
      if (e.touches.length !== 1 || ownsTouch(e.target, scroller)) return;
      start = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
      previousY = touch.clientY;
      if (motion.isCatchable()) motion.grab(touch.identifier, touch.clientX, touch.clientY, e.timeStamp);
    };

    const onTouchMove = (e: TouchEvent) => {
      const touch = Array.from(e.changedTouches).find((t) => t.identifier === start?.id);
      if (!start || !touch) return;
      // Another finger already has the handle.
      if (motion.drag && motion.drag.id !== start.id) return;
      const { clientX: x, clientY: y } = touch;
      if (!motion.drag) {
        const isPullDown =
          scroller.scrollTop <= 0 &&
          y > previousY &&
          y - start.y > Math.abs(x - start.x);
        // Start from the last position, so content that scrolled to its top hands over smoothly.
        if (isPullDown) motion.grab(start.id, x, previousY, e.timeStamp);
        previousY = y;
        if (!isPullDown) return;
      }
      if (e.cancelable) e.preventDefault();
      if (motion.drag && !motion.drag.axis) {
        motion.lockAxis('y');
        scroller.style.overflowY = 'hidden';
      }
      motion.move(x, y, e.timeStamp);
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (!start || !Array.from(e.changedTouches).some((t) => t.identifier === start?.id)) return;
      const isSheetDrag = motion.drag?.id === start.id;
      start = null;
      if (!isSheetDrag) return;
      if (motion.drag?.axis && e.cancelable) e.preventDefault();
      scroller.style.removeProperty('overflow-y');
      motion.release(e.timeStamp, e.type === 'touchcancel');
      motion.allowClicks();
    };

    scroller.addEventListener('touchstart', onTouchStart, { passive: true });
    scroller.addEventListener('touchmove', onTouchMove, { passive: false });
    scroller.addEventListener('touchend', onTouchEnd);
    scroller.addEventListener('touchcancel', onTouchEnd);
    return () => {
      scroller.style.removeProperty('overflow-y');
      scroller.removeEventListener('touchstart', onTouchStart);
      scroller.removeEventListener('touchmove', onTouchMove);
      scroller.removeEventListener('touchend', onTouchEnd);
      scroller.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [motion, enabled, scrollRef]);

  const handleProps = useMemo(
    () => ({
      // The browser would otherwise take the gesture over and cancel the pointer.
      style: { touchAction: 'none' } as React.CSSProperties,
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        if (motion.drag || !motion.element || !e.isPrimary || e.button !== 0) return;
        motion.allowClicks();
        motion.grab(e.pointerId, e.clientX, e.clientY, e.timeStamp);
      },
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
        const { drag } = motion;
        if (drag?.id !== e.pointerId) return;
        if (!drag.axis) {
          const dx = Math.abs(e.clientX - drag.startX);
          const dy = Math.abs(e.clientY - drag.startY);
          if (Math.max(dx, dy) >= DRAG_SLOP_PX) {
            // Capturing any earlier would send the click of a plain tap to the handle.
            e.currentTarget.setPointerCapture(e.pointerId);
            motion.lockAxis(dx > dy && motion.callbacks.onSwipeMove ? 'x' : 'y');
          }
        }
        motion.move(e.clientX, e.clientY, e.timeStamp);
      },
      onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
        if (motion.drag?.id === e.pointerId) motion.release(e.timeStamp);
      },
      onPointerCancel: (e: React.PointerEvent<HTMLElement>) => {
        if (motion.drag?.id === e.pointerId) motion.release(e.timeStamp, true);
      },
      onClickCapture: (e: React.MouseEvent<HTMLElement>) => {
        // `detail` is 0 for clicks that come from the keyboard.
        if (!motion.consumeSuppressedClick() || e.detail === 0) return;
        e.preventDefault();
        e.stopPropagation();
      },
    }),
    [motion]
  );

  const setDetent = useCallback((next: MobileSheetDetent) => motion.moveTo(next), [motion]);

  const visibleShare = viewportHeight > 0 ? heights[detent] / viewportHeight : 0;
  return {
    sheetRef,
    handleProps,
    currentDetent: detent,
    setDetent,
    isDragging,
    /** Resting dim for the content behind the sheet. Starts once the sheet passes mid-screen. */
    backdropOpacity: enabled ? MAX_BACKDROP_OPACITY * clamp(visibleShare * 2 - 1, 0, 1) : 0,
    /** Sheet height below the visible edge. Pad scrolling content by this so its end stays reachable. */
    hiddenPx: enabled ? heights.full - heights[detent] : 0,
  };
}
