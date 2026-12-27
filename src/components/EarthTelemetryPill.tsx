import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  getEarthTelemetryAtYear,
  TELEMETRY_AXIS_TICKS,
  TELEMETRY_SERIES,
  telemetryPath,
} from '../data/earthTelemetryData';
import { clampYear, MAX_YEAR, MIN_YEAR, normToYear, stepYear, yearToNorm } from '../utils/timelineScale';
import { formatAtlasYear } from './SimultaneousWorldPanel';

/* ============================================================================
 * EARTH & HUMANITY TELEMETRY PILL
 *
 *   <EarthTelemetryPill year={selectedYear} onSelectYear={handleSelectYear} />
 *
 * Shows the world population, sea level, and CO₂ of the timeline year. A tap opens three
 * curves on one time axis, and a tap or a drag on them moves the timeline. The chart opens
 * in a portal beside the pill and stays inside the screen, so the pill can sit anywhere, also
 * in the phone's Explore sheet, which the chart covers. It
 * stays open while the reader uses the globe or the timeline.
 * ========================================================================== */

export interface EarthTelemetryPillProps {
  /** Timeline year. Negative years are BCE. */
  year: number;
  /** Called for every new year while the reader drags. */
  onSelectYear: (year: number) => void;
  className?: string;
}

const PLOT_HEIGHT = 40;
const VIEW_WIDTH = 400;
/** Room between the chart and the pill or the edge of the screen. */
const GAP_PX = 8;

const PATHS = TELEMETRY_SERIES.map((series) => {
  const line = telemetryPath(series, VIEW_WIDTH, PLOT_HEIGHT);
  return { line, area: `${line}L${VIEW_WIDTH} ${PLOT_HEIGHT}L0 ${PLOT_HEIGHT}Z` };
});

const percent = (share: number) => `${(share * 100).toFixed(3)}%`;

const TelemetryChart: React.FC<{
  year: number;
  /** Year under the mouse, or null. */
  previewYear: number | null;
  onPreviewYear: (year: number | null) => void;
  onSelectYear: (year: number) => void;
}> = ({ year, previewYear, onPreviewYear, onSelectYear }) => {
  const isDraggingRef = useRef(false);
  const lastSentRef = useRef(year);
  lastSentRef.current = year;

  const shownYear = previewYear ?? year;
  const shown = getEarthTelemetryAtYear(shownYear);
  const selected = getEarthTelemetryAtYear(year);

  const yearAt = (e: React.PointerEvent<HTMLElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    return normToYear(Math.max(0, Math.min(1, (e.clientX - left) / width)));
  };
  const send = (next: number) => {
    if (next === lastSentRef.current) return;
    lastSentRef.current = next;
    onSelectYear(next);
  };
  const endDrag = () => {
    isDraggingRef.current = false;
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Year on the telemetry chart"
      aria-valuemin={MIN_YEAR}
      aria-valuemax={MAX_YEAR}
      aria-valuenow={year}
      aria-valuetext={`${formatAtlasYear(year)}: ${TELEMETRY_SERIES.map(
        (s) => `${s.label} ${s.labelOf(selected)}`
      ).join(', ')}`}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        isDraggingRef.current = true;
        onPreviewYear(null);
        send(yearAt(e));
      }}
      onPointerMove={(e) => {
        if (isDraggingRef.current) send(yearAt(e));
        else if (e.pointerType === 'mouse') onPreviewYear(yearAt(e));
      }}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={() => onPreviewYear(null)}
      onKeyDown={(e) => {
        const next = {
          ArrowRight: () => stepYear(year, 1),
          ArrowUp: () => stepYear(year, 1),
          ArrowLeft: () => stepYear(year, -1),
          ArrowDown: () => stepYear(year, -1),
          Home: () => MIN_YEAR,
          End: () => MAX_YEAR,
        }[e.key];
        if (!next) return;
        e.preventDefault();
        send(next());
      }}
      className="cursor-ew-resize touch-none select-none rounded-md outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5CE1E6]"
    >
      {TELEMETRY_SERIES.map((series, i) => (
        <div key={series.id} className={i > 0 ? 'mt-2.5' : undefined}>
          <div className="flex items-baseline gap-1.5">
            <span
              aria-hidden="true"
              className="h-[3px] w-3.5 shrink-0 self-center rounded-full"
              style={{ backgroundColor: series.color }}
            />
            <span className="shrink-0 text-[11px] font-semibold text-[#E8DFCA]">{series.label}</span>
            <span className="min-w-0 flex-1 truncate text-[10px] text-[#E8DFCA]/55">
              {series.scaleNote}
            </span>
            <span className="shrink-0 font-mono text-[12px] font-bold text-white">
              {series.labelOf(shown)}
            </span>
          </div>
          <div className="relative mt-1" style={{ height: PLOT_HEIGHT }}>
            <svg
              aria-hidden="true"
              viewBox={`0 0 ${VIEW_WIDTH} ${PLOT_HEIGHT}`}
              preserveAspectRatio="none"
              className="block h-full w-full overflow-visible"
            >
              <line
                x1={0}
                x2={VIEW_WIDTH}
                y1={PLOT_HEIGHT}
                y2={PLOT_HEIGHT}
                stroke="rgba(232,223,202,0.18)"
                vectorEffect="non-scaling-stroke"
              />
              <path d={PATHS[i].area} fill={series.color} opacity={0.12} />
              <path
                d={PATHS[i].line}
                fill="none"
                stroke={series.color}
                strokeWidth={1.75}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {/* The hairlines stay inside the plots, so they never cross a label. */}
            <span
              aria-hidden="true"
              className="absolute inset-y-0 w-px -translate-x-1/2 bg-white/80"
              style={{ left: percent(yearToNorm(year)) }}
            />
            {previewYear !== null && (
              <span
                aria-hidden="true"
                className="absolute inset-y-0 w-px -translate-x-1/2 bg-white/45"
                style={{ left: percent(yearToNorm(previewYear)) }}
              />
            )}
            {/* HTML, because the stretched SVG would turn the dot into an ellipse */}
            <span
              aria-hidden="true"
              className="absolute z-10 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#080E1A]"
              style={{
                left: percent(yearToNorm(shownYear)),
                top: percent(1 - series.toHeight(series.valueOf(shown))),
                backgroundColor: series.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

const TelemetryPopover: React.FC<{
  id: string;
  anchorRef: React.RefObject<HTMLElement>;
  year: number;
  onSelectYear: (year: number) => void;
  onClose: () => void;
}> = ({ id, anchorRef, year, onSelectYear, onClose }) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [previewYear, setPreviewYear] = useState<number | null>(null);
  const shownYear = previewYear ?? year;
  const { climateNote } = getEarthTelemetryAtYear(shownYear);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Below the pill if it fits, else above it, and always inside the screen.
  useLayoutEffect(() => {
    const box = boxRef.current;
    const anchor = anchorRef.current;
    if (!box || !anchor) return;
    const place = () => {
      const pill = anchor.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = box;
      const maxLeft = window.innerWidth - width - GAP_PX;
      const maxTop = window.innerHeight - height - GAP_PX;
      const left = pill.left + pill.width / 2 - width / 2;
      const below = pill.bottom + GAP_PX;
      const top = below <= maxTop ? below : pill.top - GAP_PX - height;
      box.style.left = `${Math.max(GAP_PX, Math.min(maxLeft, left))}px`;
      box.style.top = `${Math.max(GAP_PX, Math.min(maxTop, top))}px`;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(box);
    observer.observe(anchor);
    window.addEventListener('resize', place);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
    };
  }, [anchorRef]);

  return createPortal(
    <div
      ref={boxRef}
      id={id}
      role="dialog"
      aria-label="Earth and humanity telemetry"
      onKeyDown={(e) => {
        // The timeline steps through chapters on arrow keys pressed on window.
        if (e.key.startsWith('Arrow')) e.stopPropagation();
      }}
      className="pointer-events-auto fixed z-[46] w-[min(25rem,calc(100vw-1rem))] rounded-2xl border border-white/15 bg-[#080E1A]/95 px-4 pt-3 pb-3 text-[#E8DFCA] shadow-[0_24px_64px_rgba(0,0,0,0.8)] backdrop-blur-xl"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-serif text-lg leading-tight font-bold text-white">
            {formatAtlasYear(shownYear)}
          </p>
          {/* Two lines are reserved, so the chart holds still while the note changes. */}
          <p className="mt-0.5 line-clamp-2 min-h-[2.9em] text-[11px] text-[#E8DFCA]/80">{climateNote}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close telemetry"
          className="-mt-1 -mr-2 grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-lg text-sm text-[#E8DFCA]/80 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6]"
        >
          ✕
        </button>
      </div>

      <div className="mt-2">
        <TelemetryChart
          year={year}
          previewYear={previewYear}
          onPreviewYear={setPreviewYear}
          onSelectYear={onSelectYear}
        />
      </div>

      <div aria-hidden="true" className="relative mt-1 h-4 font-mono text-[9px] text-[#E8DFCA]/60">
        {TELEMETRY_AXIS_TICKS.map(({ norm, label }) => (
          <span
            key={label}
            className="absolute top-0 whitespace-nowrap"
            style={{ left: percent(norm), transform: `translateX(${-100 * (norm === 0 || norm === 1 ? norm : 0.5)}%)` }}
          >
            {label}
          </span>
        ))}
      </div>

      <p className="mt-2 border-t border-white/10 pt-2 text-[10px] text-[#E8DFCA]/60">
        Later eras get more width. Early values are estimates. Sources: Kremer, HYDE 3.3, and UN
        WPP; Lambeck 2014 and Spratt &amp; Lisiecki 2016; Pliocene boron isotopes, EPICA Dome C,
        and NOAA.
      </p>
    </div>,
    document.body
  );
};

export const EarthTelemetryPill: React.FC<EarthTelemetryPillProps> = React.memo(
  ({ year, onSelectYear, className = '' }) => {
    const popoverId = useId();
    const pillRef = useRef<HTMLButtonElement | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const at = clampYear(year);
    const telemetry = useMemo(() => getEarthTelemetryAtYear(at), [at]);

    return (
      <>
        <button
          ref={pillRef}
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen ? popoverId : undefined}
          aria-label={`Earth in ${formatAtlasYear(at)}: ${TELEMETRY_SERIES.map(
            (s) => `${s.label} ${s.labelOf(telemetry)}`
          ).join(', ')}. ${isOpen ? 'Hide' : 'Show'} the curves`}
          title="Population, sea level, and CO₂ in this year"
          onClick={() => setIsOpen((v) => !v)}
          className={`pointer-events-auto inline-flex min-h-9 max-w-full cursor-pointer items-center gap-1.5 rounded-full border bg-[#080E1A]/75 px-3 font-mono text-[11px] font-semibold whitespace-nowrap text-white shadow-lg backdrop-blur-md transition hover:border-[#F4C430]/70 hover:bg-[#080E1A]/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6] ${
            isOpen ? 'border-[#F4C430]/70' : 'border-white/20'
          } ${className}`}
        >
          {TELEMETRY_SERIES.map((series, i) => (
            <React.Fragment key={series.id}>
              {i > 0 && (
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
              )}
              <span>
                {series.icon} {series.labelOf(telemetry)}
              </span>
            </React.Fragment>
          ))}
        </button>
        {isOpen && (
          <TelemetryPopover
            id={popoverId}
            anchorRef={pillRef}
            year={at}
            onSelectYear={onSelectYear}
            onClose={() => setIsOpen(false)}
          />
        )}
      </>
    );
  }
);

EarthTelemetryPill.displayName = 'EarthTelemetryPill';

export default EarthTelemetryPill;
