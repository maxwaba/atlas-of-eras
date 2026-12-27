/// <reference types="vite/client" />

let hasRegistered = false;

/**
 * Registers the offline worker in production builds. The path is relative, so the worker
 * covers `/atlas-of-eras/` on GitHub Pages and `/` elsewhere. Extra calls do nothing.
 */
export function registerAtlasServiceWorker(): void {
  if (!import.meta.env.PROD || hasRegistered || !('serviceWorker' in navigator)) return;
  hasRegistered = true;
  const register = () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .catch((error) => console.warn('The atlas works, but not offline:', error));
  };
  // Waiting for `load` keeps the worker's downloads from slowing the first paint.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

export type ShareOutcome = 'shared' | 'copied' | 'failed';

export interface AtlasMoment {
  chapterTitle: string;
  yearDisplay: string;
  summary?: string;
  /** Defaults to the address of the current page. */
  url?: string;
}

/**
 * Opens the system share sheet, or copies the link where no share sheet exists. Call it
 * directly from a click handler, because browsers block both without a user gesture.
 *
 * Returns `shared` when the visitor closes the sheet without sharing, so callers don't show
 * an error for a deliberate choice.
 */
export async function shareAtlasMoment({
  chapterTitle,
  yearDisplay,
  summary,
  url = window.location.href,
}: AtlasMoment): Promise<ShareOutcome> {
  const heading = `${chapterTitle} (${yearDisplay})`;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: `${heading} | Atlas of Eras`,
        text: summary ? `${heading}: ${summary}` : heading,
        url,
      });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'shared';
      // Any other error means that the sheet didn't open, so copy the link.
    }
  }
  try {
    // `navigator.clipboard` is undefined on pages without HTTPS, which also lands in `catch`.
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}
