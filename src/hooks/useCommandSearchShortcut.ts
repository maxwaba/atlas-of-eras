import { useEffect } from 'react';

/*
 * Keyboard access to the search palette. It lives apart from `AtlasCommandSearch`, so the
 * shortcut works from the first page load while the palette itself loads on first use.
 */

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

const isPaletteChord = (e: KeyboardEvent) =>
  (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k';

/** Closes the palette. Null while it isn't open. */
let closeOpenPalette: (() => void) | null = null;

/** Lets Escape close only the palette, and not the panel underneath as well. */
function handleOpenPaletteKey(e: KeyboardEvent) {
  if (!closeOpenPalette || e.isComposing) return;
  if (e.key !== 'Escape' && !isPaletteChord(e)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  closeOpenPalette();
}

/** The palette calls this while it is open. Returns the cleanup function. */
export function registerOpenPalette(close: () => void): () => void {
  closeOpenPalette = close;
  window.addEventListener('keydown', handleOpenPaletteKey, { capture: true });
  return () => {
    closeOpenPalette = null;
    window.removeEventListener('keydown', handleOpenPaletteKey, { capture: true });
  };
}

/**
 * Opens the palette on ⌘K, Ctrl+K, or `/`. Pass a stable callback.
 *
 * Call it once, from a component that is always mounted. It listens in the capture
 * phase because the Wikipedia reader keeps key presses from bubbling to window, and
 * mounting first puts it ahead of the Escape handlers in other panels.
 */
export function useCommandSearchShortcut(onOpen: () => void): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (closeOpenPalette) {
        handleOpenPaletteKey(e);
        return;
      }
      const isSlash =
        e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isEditable(e.target);
      if (!isSlash && !isPaletteChord(e)) return;
      e.preventDefault();
      e.stopPropagation();
      onOpen();
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [onOpen]);
}
