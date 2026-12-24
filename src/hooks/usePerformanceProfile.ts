import { useMemo, useSyncExternalStore } from 'react';

export type PerformanceTier = 'auto' | 'high' | 'saver';

/** Raw device & page signals, before any tier override is applied */
export interface DeviceSignals {
  isMobile: boolean;
  isLowPowerDevice: boolean;
  prefersReducedMotion: boolean;
  isPageVisible: boolean;
}

export interface PerformanceProfile extends DeviceSignals {
  tier: PerformanceTier;
  /** Upper bound for the MapLibre canvas device-pixel ratio */
  maxMapPixelRatio: number;
  /** Upper bound for the Three.js fleet & 2D comet canvas device-pixel ratio */
  maxThreePixelRatio: number;
  /** Out-of-view tiles kept per source (low on phones to avoid WebKit LOW_MEMORY tab reloads) */
  maxTileCacheSize: number;
  /** Suggested initial state for the 3D terrain toggle; the user can still turn it on */
  recommendedDefaultTerrain: boolean;
  maxCometsPerRoute: number;
  maxBackgroundSeaLaneShips: number;
  /** Draw only the lead ship of each non-featured squadron */
  singleShipBackgroundSquadrons: boolean;
}

const MOBILE_BREAKPOINT_PX = 768;
const LOW_POWER_CORES = 4;
const LOW_POWER_MEMORY_GB = 4;

const SERVER_SIGNALS: DeviceSignals = {
  isMobile: false,
  isLowPowerDevice: false,
  prefersReducedMotion: false,
  isPageVisible: true,
};

let coarsePointerQuery: MediaQueryList | null = null;
let reducedMotionQuery: MediaQueryList | null = null;
let cachedSignals: DeviceSignals | null = null;

function getMediaQueries(): { coarse: MediaQueryList; reduced: MediaQueryList } {
  coarsePointerQuery ??= window.matchMedia('(pointer: coarse)');
  reducedMotionQuery ??= window.matchMedia('(prefers-reduced-motion: reduce)');
  return { coarse: coarsePointerQuery, reduced: reducedMotionQuery };
}

/**
 * Returns the current device signals. The same object is returned until a signal flips,
 * so the continuous stream of resize events never re-renders subscribers.
 */
function getDeviceSignals(): DeviceSignals {
  const { coarse, reduced } = getMediaQueries();
  const isMobile = window.innerWidth < MOBILE_BREAKPOINT_PX || coarse.matches;
  const isLowPowerDevice =
    isMobile ||
    (navigator.hardwareConcurrency ?? 8) <= LOW_POWER_CORES ||
    ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <=
      LOW_POWER_MEMORY_GB;
  const prefersReducedMotion = reduced.matches;
  const isPageVisible = document.visibilityState !== 'hidden';

  if (
    cachedSignals &&
    cachedSignals.isMobile === isMobile &&
    cachedSignals.isLowPowerDevice === isLowPowerDevice &&
    cachedSignals.prefersReducedMotion === prefersReducedMotion &&
    cachedSignals.isPageVisible === isPageVisible
  ) {
    return cachedSignals;
  }

  cachedSignals = {
    isMobile,
    isLowPowerDevice,
    prefersReducedMotion,
    isPageVisible,
  };
  return cachedSignals;
}

function getServerSignals(): DeviceSignals {
  return SERVER_SIGNALS;
}

function subscribeToDeviceSignals(onChange: () => void): () => void {
  const { coarse, reduced } = getMediaQueries();
  window.addEventListener('resize', onChange, { passive: true });
  document.addEventListener('visibilitychange', onChange);
  coarse.addEventListener('change', onChange);
  reduced.addEventListener('change', onChange);
  return () => {
    window.removeEventListener('resize', onChange);
    document.removeEventListener('visibilitychange', onChange);
    coarse.removeEventListener('change', onChange);
    reduced.removeEventListener('change', onChange);
  };
}

/** Pure derivation of render budgets from device signals and the user's tier choice */
export function derivePerformanceProfile(
  signals: DeviceSignals,
  tier: PerformanceTier = 'auto'
): PerformanceProfile {
  const { isMobile, prefersReducedMotion } = signals;
  const isSaver = tier === 'saver';
  const isConstrained = isMobile || isSaver;

  return {
    ...signals,
    tier,
    maxMapPixelRatio: isSaver ? 1.25 : tier === 'high' ? 2.0 : isMobile ? 1.35 : 1.65,
    maxThreePixelRatio: isConstrained ? 1.2 : 1.5,
    maxTileCacheSize: isConstrained ? 220 : 900,
    recommendedDefaultTerrain: !isMobile,
    maxCometsPerRoute: isSaver || prefersReducedMotion ? 0 : isMobile ? 1 : 2,
    maxBackgroundSeaLaneShips: isSaver ? 6 : isMobile ? 10 : 24,
    singleShipBackgroundSquadrons: isConstrained,
  };
}

/**
 * Reactive performance budget for the 3D globe. Values are correct on the first render,
 * and the returned object keeps its identity until a device signal or the tier changes.
 */
export function usePerformanceProfile(
  tier: PerformanceTier = 'auto'
): PerformanceProfile {
  const signals = useSyncExternalStore(
    subscribeToDeviceSignals,
    getDeviceSignals,
    getServerSignals
  );
  return useMemo(() => derivePerformanceProfile(signals, tier), [signals, tier]);
}
