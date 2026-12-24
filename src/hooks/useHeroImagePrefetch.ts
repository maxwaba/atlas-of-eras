import { useEffect } from 'react';
import { getChapterGallery } from '../data/historicalImagery';

const FALLBACK_DELAY_MS = 450;

/**
 * Downloads a chapter's hero image while the browser is idle, so the image is ready when
 * the reader or the documentary tour gets there. Skipped when the reader asks to save data.
 */
export function useHeroImagePrefetch(chapterId: string | null): void {
  const url = chapterId ? getChapterGallery(chapterId)[0]?.url : undefined;
  useEffect(() => {
    if (!url) return;
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return;
    const load = () => {
      new Image().src = url;
    };
    // Safari has no requestIdleCallback.
    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(load, { timeout: 3000 });
      return () => window.cancelIdleCallback(idleId);
    }
    const timer = window.setTimeout(load, FALLBACK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [url]);
}
