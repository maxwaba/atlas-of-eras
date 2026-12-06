import React, { useRef, useState } from 'react';

interface BeforeAfterSliderProps {
  beforeLabel: string;
  beforeUrl: string;
  afterLabel: string;
  afterUrl: string;
  title: string;
  caption: string;
}

/**
 * Interactive Museum "Then vs. Now" Curtain Comparison Slider.
 * Drag horizontally anywhere on the frame (or use the bottom slider) to reveal
 * matching historical vs. modern perspectives.
 */
export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeLabel,
  beforeUrl,
  afterLabel,
  afterUrl,
  title,
  caption,
}) => {
  const [splitPct, setSplitPct] = useState(50);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    setSplitPct(Math.max(4, Math.min(96, Math.round(pct))));
  };

  const renderSliderStage = (heightClass: string) => (
    <div
      ref={containerRef}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) updateFromClientX(e.clientX);
      }}
      className={`relative ${heightClass} w-full cursor-ew-resize overflow-hidden rounded-xl border border-white/15 bg-[#060B15] select-none touch-none`}
    >
      {/* AFTER (NOW) Full Background Image */}
      <img
        src={afterUrl}
        alt={afterLabel}
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* BEFORE (THEN) Clipped Overlay Image */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
      >
        <img
          src={beforeUrl}
          alt={beforeLabel}
          draggable={false}
          className="h-full w-full object-cover object-center"
        />
      </div>

      {/* Glowing Curtain Divider Line + Handle */}
      <div
        className="pointer-events-none absolute inset-y-0 z-10 w-[2px] bg-[#F4C430] shadow-[0_0_12px_#F4C430]"
        style={{ left: `${splitPct}%` }}
      >
        <div className="absolute top-1/2 left-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#F4C430] bg-[#070D19]/95 font-mono text-[10px] font-bold text-[#F4C430] shadow-xl">
          ↔
        </div>
      </div>

      {/* Top Corner THEN / NOW Pills */}
      <span className="pointer-events-none absolute top-2 left-2 z-10 rounded-md border border-[#F4C430]/50 bg-[#070D19]/88 px-2 py-0.5 font-mono text-[8.5px] font-bold uppercase tracking-wider text-[#F4C430] backdrop-blur-md">
        {beforeLabel}
      </span>
      <span className="pointer-events-none absolute top-2 right-2 z-10 rounded-md border border-[#5CE1E6]/50 bg-[#070D19]/88 px-2 py-0.5 font-mono text-[8.5px] font-bold uppercase tracking-wider text-[#5CE1E6] backdrop-blur-md">
        {afterLabel}
      </span>
    </div>
  );

  return (
    <>
      <div className="rounded-xl border border-[#F4C430]/30 bg-white/[0.03] p-2.5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="truncate font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#F4C430]">
            ⏳ Then vs. Now · {title}
          </p>
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="shrink-0 cursor-pointer rounded border border-white/15 bg-white/10 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-white/85 hover:bg-white/20"
            title="Expand Then vs. Now comparison full-screen"
          >
            ⤢
          </button>
        </div>

        {renderSliderStage('h-40')}

        <p className="mt-1.5 text-[10px] leading-snug text-[#E8DFCA]/80">
          {caption}
        </p>
      </div>

      {/* Full-Screen Before/After Modal */}
      {isFullscreen && (
        <div
          onClick={() => setIsFullscreen(false)}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-6 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl rounded-2xl border border-[#F4C430]/40 bg-[#080E1A] p-4 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#F4C430]">
                  ⏳ Interactive Before &amp; After Comparison (Drag Curtain ↔)
                </p>
                <h3 className="font-serif text-base font-bold text-white">
                  {title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="cursor-pointer rounded-full border border-white/20 bg-white/10 px-2.5 py-1 font-mono text-xs font-bold text-white hover:bg-white/20"
              >
                ✕
              </button>
            </div>
            {renderSliderStage('h-[62vh]')}
            <p className="mt-2.5 text-center text-xs text-[#E8DFCA]/85">
              {caption}
            </p>
          </div>
        </div>
      )}
    </>
  );
};
