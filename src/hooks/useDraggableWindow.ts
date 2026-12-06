import React, { useCallback, useEffect, useRef, useState } from 'react';

interface Offset {
  x: number;
  y: number;
}

interface UseDraggableWindowOptions {
  /** Optional key that resets window position when changed (omit to persist across chapters) */
  resetKey?: string | number | null;
}

/**
 * Lightweight, GPU-accelerated draggable window hook for floating HUD panels.
 * Uses the standalone CSS `translate` property so it composes cleanly alongside
 * Tailwind's `-translate-x-1/2` / `transform` utilities without conflict.
 */
export function useDraggableWindow(options: UseDraggableWindowOptions = {}) {
  const { resetKey } = options;
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const offsetRef = useRef<Offset>(offset);
  offsetRef.current = offset;

  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  } | null>(null);

  useEffect(() => {
    if (resetKey !== undefined) {
      setOffset({ x: 0, y: 0 });
    }
  }, [resetKey]);

  const resetPosition = useCallback(() => {
    setOffset({ x: 0, y: 0 });
  }, []);

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    // Only primary mouse button / touch; never hijack clicks on buttons, links, or inputs inside header
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea, [data-no-drag]')) {
      return;
    }

    const panelEl =
      (e.currentTarget.closest('[data-draggable-panel]') as HTMLElement | null) ??
      e.currentTarget;
    const rect = panelEl.getBoundingClientRect();
    const cur = offsetRef.current;

    // Natural (un-translated) bounding box of the panel
    const baseLeft = rect.left - cur.x;
    const baseTop = rect.top - cur.y;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 64;

    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: cur.x,
      originY: cur.y,
      minX: margin - (baseLeft + rect.width),
      maxX: vw - margin - baseLeft,
      minY: 8 - baseTop,
      maxY: vh - 56 - baseTop,
    };

    setIsDragging(true);
    e.preventDefault();
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st) return;
      const nx = Math.max(
        st.minX,
        Math.min(st.maxX, st.originX + (e.clientX - st.startX))
      );
      const ny = Math.max(
        st.minY,
        Math.min(st.maxY, st.originY + (e.clientY - st.startY))
      );
      setOffset({ x: Math.round(nx), y: Math.round(ny) });
    };

    const handleUp = () => {
      dragStateRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [isDragging]);

  const hasMoved = offset.x !== 0 || offset.y !== 0;

  return {
    offset,
    hasMoved,
    isDragging,
    resetPosition,
    panelStyle: {
      translate: `${offset.x}px ${offset.y}px`,
    } as React.CSSProperties,
    dragHandleProps: {
      onPointerDown,
      onDoubleClick: resetPosition,
      title: 'Drag to move window (double-click to reset position)',
    },
  };
}
