import { useCallback, useMemo, useState } from 'react';
import {
  resolveAutoEraOverlays,
  type HistoricalOverlayId,
} from '../data/historicalOverlayEras';

export interface HistoricalOverlaysState {
  /** Overlays to draw on the globe: the auto-synced overlay plus manual picks. */
  visibleIds: HistoricalOverlayId[];
  /** Overlays that suit the current era, whether or not auto-sync is on. */
  eraIds: HistoricalOverlayId[];
  autoSync: boolean;
  toggleOverlay: (id: HistoricalOverlayId) => void;
  /** Turns an overlay on. Does nothing if a manual pick already shows it. */
  enableOverlay: (id: HistoricalOverlayId) => void;
  /** Shows exactly these overlays, and stops the auto-sync from adding any. */
  setExactOverlays: (ids: HistoricalOverlayId[]) => void;
  toggleAutoSync: () => void;
  clear: () => void;
}

/**
 * Owns which overlays are on: manual picks plus the optional era auto-sync.
 *
 * The active chapter steers auto-sync only while the timeline sits on that
 * chapter's own year. After the reader scrubs away, the year alone decides.
 */
export function useHistoricalOverlays(
  year: number,
  activeChapter?: { id: string; year: number },
  initialAutoSync = false
): HistoricalOverlaysState {
  const [autoSync, setAutoSync] = useState(initialAutoSync);
  const [manualIds, setManualIds] = useState<HistoricalOverlayId[]>([]);

  // Compare by content so scrubbing within one era doesn't create new arrays.
  const chapterId = activeChapter?.year === year ? activeChapter.id : undefined;
  const eraKey = resolveAutoEraOverlays(year, chapterId).join('|');
  const eraIds = useMemo(
    () => (eraKey ? (eraKey.split('|') as HistoricalOverlayId[]) : []),
    [eraKey]
  );
  const visibleIds = useMemo(
    () => (autoSync ? [...new Set([...eraIds, ...manualIds])] : manualIds),
    [autoSync, eraIds, manualIds]
  );

  const toggleOverlay = useCallback(
    (id: HistoricalOverlayId) => {
      if (!visibleIds.includes(id)) {
        setManualIds((prev) => [...prev, id]);
        return;
      }
      setManualIds((prev) => prev.filter((other) => other !== id));
      // Hiding the auto-synced overlay is a request to stop syncing.
      if (autoSync && eraIds.includes(id)) setAutoSync(false);
    },
    [autoSync, eraIds, visibleIds]
  );
  const enableOverlay = useCallback((id: HistoricalOverlayId) => {
    setManualIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);
  const setExactOverlays = useCallback((ids: HistoricalOverlayId[]) => {
    setAutoSync(false);
    // The same list keeps its identity, so the globe doesn't rebuild an unchanged overlay.
    setManualIds((prev) => (prev.join('|') === ids.join('|') ? prev : [...ids]));
  }, []);
  const toggleAutoSync = useCallback(() => setAutoSync((v) => !v), []);
  const clear = useCallback(() => {
    setAutoSync(false);
    setManualIds([]);
  }, []);

  return {
    visibleIds,
    eraIds,
    autoSync,
    toggleOverlay,
    enableOverlay,
    setExactOverlays,
    toggleAutoSync,
    clear,
  };
}
