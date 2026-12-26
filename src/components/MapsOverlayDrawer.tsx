import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MapVisualStyle } from '../data/timelineData';
import {
  ARCHIVAL_HISTORICAL_MAPS,
  ArchivalHistoricalMap,
  HISTORICAL_OVERLAY_META,
  HistoricalOverlayLegendItem,
  HistoricalOverlayMeta,
  MapOverlayCamera,
} from '../data/historicalMapOverlays';
import type { HistoricalOverlaysState } from '../hooks/useHistoricalOverlays';
import { ArchivalImageFrame } from './ArchivalImageFrame';

/* ============================================================================
 * MAPS & OVERLAYS CONTROL CENTER
 *
 * Wiring, in `App.tsx`:
 *
 *   const overlays = useHistoricalOverlays(selectedYear, activeEvent);
 *
 *   const globeOverlay = useGlobeOverlay(overlays.visibleIds, migrationRouteId, 1, {
 *     selectedYear,
 *     showPaleogeography,
 *     dynamicBorders,
 *   });
 *
 *   <AtlasGlobe customOverlayGeoJSON={globeOverlay.geojson} … />
 *   <MapsOverlayDrawer
 *     isOpen={isMapsOpen}
 *     onClose={() => setIsMapsOpen(false)}
 *     overlays={overlays}
 *     activeYear={selectedYear}
 *     onFlyToCamera={(camera) => globeRef.current?.flyToCamera(camera)}
 *     showPaleogeography={showPaleogeography}
 *     onTogglePaleogeography={() => setShowPaleogeography((v) => !v)}
 *     paleoPhaseLabel={globeOverlay.paleoPhaseLabel}
 *     dynamicBorders={dynamicBorders}
 *     onToggleDynamicBorders={() => setDynamicBorders((v) => !v)}
 *     … />
 *   {(overlays.visibleIds.length > 0 || globeOverlay.paleoPhaseLabel) && (
 *     <ActiveMapOverlayLegend
 *       overlays={overlays}
 *       onOpenDrawer={() => setIsMapsOpen(true)}
 *       paleoPhaseLabel={globeOverlay.paleoPhaseLabel}
 *       dynamicBorders={dynamicBorders}
 *     />
 *   )}
 *
 * The legend also shows the climate phase, so render it when `paleoPhaseLabel` is set,
 * even with no overlay on.
 *
 * To turn on the Overlay Intensity slider, keep a number in state, pass it to both
 * components as `overlayOpacity` with its setter as `onChangeOverlayOpacity`, and pass
 * it to `buildCombinedHistoricalOverlaysGeoJSON` as `opacityScale`.
 *
 * `visibleIds` keeps the same array identity until the overlays change, so an
 * effect that calls `setData` can depend on it while the timeline scrubs.
 * ========================================================================== */

const OVERLAY_META_BY_ID = new Map(HISTORICAL_OVERLAY_META.map((m) => [m.id, m]));

/* ============================================================================
 * SHARED PIECES
 * ========================================================================== */

const wikiUrl = (slug: string) =>
  `https://en.wikipedia.org/wiki/${encodeURIComponent(slug)}`;

const formatYear = (year: number) =>
  year < 0
    ? `${Math.abs(Math.round(year)).toLocaleString('en-US')} BCE`
    : `${Math.round(year)} CE`;

const isPhoneViewport = () =>
  typeof window !== 'undefined' && window.innerWidth < 768;

const Toggle: React.FC<{
  checked: boolean;
  color: string;
  label: string;
  onChange: () => void;
}> = ({ checked, color, label, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full bg-white/20 transition-colors"
    style={checked ? { backgroundColor: color } : undefined}
  >
    <span
      className={`inline-block h-4 w-4 transform rounded-full bg-[#0B101B] shadow transition-transform ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
);

const MIN_INTENSITY = 30;

/** Sets the opacity multiplier for every visible overlay, from 0.3 to 1. */
const OverlayIntensitySlider: React.FC<{
  value: number;
  onChange: (value: number) => void;
}> = ({ value, onChange }) => {
  const percent = Math.max(MIN_INTENSITY, Math.min(100, Math.round(value * 100)));
  return (
    <label className="flex items-center gap-2.5 text-[11px] font-semibold text-white">
      <span className="shrink-0">Overlay Intensity</span>
      <input
        type="range"
        min={MIN_INTENSITY}
        max={100}
        step={5}
        value={percent}
        aria-valuetext={`${percent}%`}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="h-6 min-w-0 flex-1 cursor-pointer accent-[#F4C430]"
      />
      <span className="w-9 shrink-0 text-right font-mono text-[#F4C430]">{percent}%</span>
    </label>
  );
};

/** Leaves out colors that only year-synced borders use, unless they're on. */
const visibleLegendItems = (meta: HistoricalOverlayMeta, dynamicBorders: boolean) =>
  meta.legendItems.filter((item) => dynamicBorders || !item.dynamicOnly);

const LegendSwatch: React.FC<{ item: HistoricalOverlayLegendItem }> = ({ item }) => (
  <span className="flex items-center gap-1.5 whitespace-nowrap">
    <span
      aria-hidden="true"
      className={item.kind === 'fill' ? 'h-2.5 w-2.5 rounded-[3px]' : 'h-[3px] w-4 rounded-full'}
      style={{ backgroundColor: item.color }}
    />
    <span>{item.label}</span>
  </span>
);

const SectionHeading: React.FC<{ title: string; hint?: string }> = ({ title, hint }) => (
  <div className="mb-2 flex items-baseline justify-between gap-3">
    <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">
      {title}
    </h3>
    {hint && <span className="text-[10px] text-white/45">{hint}</span>}
  </div>
);

interface WikiSummary {
  extract: string;
  thumbnail?: { source: string };
}

/** Loads and shows a Wikipedia summary in place. */
const WikiSummaryCard: React.FC<{ slug: string }> = ({ slug }) => {
  const [summary, setSummary] = useState<WikiSummary | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(slug)}`,
      { signal: controller.signal }
    )
      .then((res) => {
        if (!res.ok) throw new Error(`Wikipedia returned ${res.status}`);
        return res.json();
      })
      .then((data: WikiSummary) => setSummary(data))
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [slug]);

  return (
    <div className="mt-2 rounded-lg border border-white/10 bg-black/30 p-2.5 text-[11px] leading-relaxed text-[#E8DFCA]/90">
      {summary?.thumbnail && (
        <img
          src={summary.thumbnail.source}
          alt=""
          className="float-right mb-1 ml-2.5 h-16 w-20 rounded-md object-cover"
        />
      )}
      <p className="line-clamp-6">
        {summary?.extract ??
          (failed ? 'The Wikipedia summary didn’t load.' : 'Loading Wikipedia summary…')}
      </p>
      <a
        href={wikiUrl(slug)}
        target="_blank"
        rel="noreferrer"
        className="mt-1.5 inline-block font-semibold text-[#5CE1E6] hover:underline"
      >
        Read on Wikipedia ↗
      </a>
    </div>
  );
};

/* ============================================================================
 * SECTION 1: BASEMAP STYLES
 * ========================================================================== */

const BASEMAP_STYLES: {
  id: MapVisualStyle;
  title: string;
  description: string;
  swatches: string[];
  preview: string;
}[] = [
  {
    id: 'johnny-harris',
    title: '3D Satellite Documentary',
    description: 'Satellite imagery, sea-floor shading, and cream borders',
    swatches: ['#0B2A4A', '#2F5D3A', '#B99B6B', '#F8E9C0'],
    preview:
      'radial-gradient(ellipse 46% 58% at 32% 46%, #4F7A45 0 38%, #B99B6B 62%, transparent 64%), radial-gradient(ellipse 34% 44% at 78% 62%, #2F5D3A 0 50%, #8E7B50 70%, transparent 72%), linear-gradient(160deg, #0F3A63, #061628)',
  },
  {
    id: 'dark-editorial',
    title: 'Dark Geopolitical Atlas',
    description: 'High-contrast obsidian vector map',
    swatches: ['#0A1526', '#141B29', '#3A465C', '#E8DFCA'],
    preview:
      'linear-gradient(115deg, transparent 47%, rgba(232,223,202,0.5) 48% 49%, transparent 50%), radial-gradient(ellipse 52% 62% at 36% 48%, #2A3447 0 58%, #E8DFCA66 60%, transparent 62%), linear-gradient(160deg, #0A1526, #05090F)',
  },
  {
    id: 'physical-relief',
    title: 'Physical Topographic Relief',
    description: 'Mountain ranges, river basins, and elevation shading',
    swatches: ['#7FB7D6', '#7FA66A', '#D9C58B', '#8C6A4A'],
    preview:
      'radial-gradient(ellipse 42% 62% at 42% 50%, #8C6A4A 0 16%, #B8925F 17% 36%, #D9C58B 37% 62%, #7FA66A 63% 98%, transparent 99%), linear-gradient(160deg, #9CCBE3, #5B95B8)',
  },
  {
    id: 'vintage-parchment',
    title: 'Vintage Parchment',
    description: 'Warm antique vellum with sepia ink',
    swatches: ['#F0DFB8', '#D9BC85', '#9A6B3A', '#4A2F1A'],
    preview:
      'repeating-conic-gradient(from 11deg at 72% 40%, rgba(74,47,26,0.34) 0 0.6deg, transparent 0.6deg 22.5deg), radial-gradient(ellipse 44% 56% at 34% 52%, #D9BC85 0 60%, #7A4F2A 62%, transparent 65%), linear-gradient(160deg, #F3E5C3, #DCC08C)',
  },
];

const BasemapSection: React.FC<{
  value: MapVisualStyle;
  onChange: (style: MapVisualStyle) => void;
}> = ({ value, onChange }) => (
  <section>
    <SectionHeading title="Basemap style" />
    <div role="radiogroup" aria-label="Basemap style" className="grid grid-cols-2 gap-2">
      {BASEMAP_STYLES.map((style) => {
        const active = style.id === value;
        return (
          <button
            key={style.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(style.id)}
            className={`flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition ${
              active
                ? 'border-[#F4C430] bg-[#F4C430]/10 ring-1 ring-[#F4C430]/50'
                : 'border-white/10 bg-white/[0.03] hover:border-white/35'
            }`}
          >
            <span className="relative block h-14 w-full" style={{ background: style.preview }}>
              {active && (
                <span className="absolute top-1.5 right-1.5 rounded-full bg-[#F4C430] px-1.5 text-[10px] font-bold text-[#0B101B]">
                  ✓
                </span>
              )}
            </span>
            <span className="block p-2">
              <span className="block text-[11px] font-semibold leading-tight text-white">
                {style.title}
              </span>
              <span className="mt-0.5 block text-[10px] leading-snug text-white/55">
                {style.description}
              </span>
              <span aria-hidden="true" className="mt-1.5 flex gap-1">
                {style.swatches.map((color) => (
                  <span
                    key={color}
                    className="h-2.5 flex-1 rounded-sm border border-black/30"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  </section>
);

/* ============================================================================
 * SECTION 2: HISTORICAL OVERLAYS & GLOBE LAYERS
 * ========================================================================== */

const OverlayRow: React.FC<{
  meta: HistoricalOverlayMeta;
  isVisible: boolean;
  isAuto: boolean;
  dynamicBorders: boolean;
  onToggle: () => void;
  onFly: () => void;
  onOpenWiki?: (slug: string, title: string) => void;
}> = ({ meta, isVisible, isAuto, dynamicBorders, onToggle, onFly, onOpenWiki }) => {
  const [isWikiOpen, setIsWikiOpen] = useState(false);

  return (
    <li
      className={`rounded-xl border p-2.5 transition ${
        isVisible ? 'bg-white/[0.07]' : 'border-white/10 bg-white/[0.03]'
      }`}
      style={isVisible ? { borderColor: `${meta.color}99` } : undefined}
    >
      <div className="flex items-start gap-2.5">
        <span aria-hidden="true" className="mt-0.5 text-base leading-none">
          {meta.icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold leading-snug text-white">{meta.title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-white/55">
            <span>{meta.eraLabel}</span>
            {isAuto && (
              <span className="rounded-full bg-[#F4C430]/20 px-1.5 font-semibold text-[#F4C430]">
                Auto
              </span>
            )}
          </p>
        </div>
        <Toggle
          checked={isVisible}
          color={meta.color}
          label={`Show ${meta.title}`}
          onChange={onToggle}
        />
      </div>

      {isVisible && (
        <>
          <p className="mt-2 text-[11px] leading-relaxed text-[#E8DFCA]/80">
            {meta.description}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[#E8DFCA]/90">
            {visibleLegendItems(meta, dynamicBorders).map((item) => (
              <LegendSwatch key={item.label} item={item} />
            ))}
          </div>
        </>
      )}

      <div className="mt-2 flex gap-1.5">
        <button
          type="button"
          onClick={onFly}
          title="Show this overlay and frame it on the globe"
          className="cursor-pointer rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-[#E8DFCA] transition hover:bg-white/15 hover:text-white"
        >
          ⌖ Fly
        </button>
        <button
          type="button"
          onClick={() =>
            onOpenWiki ? onOpenWiki(meta.wikiSlug, meta.title) : setIsWikiOpen((v) => !v)
          }
          aria-expanded={onOpenWiki ? undefined : isWikiOpen}
          aria-label={`Wikipedia summary for ${meta.title}`}
          title="Wikipedia summary"
          className={`cursor-pointer rounded-md border px-2 py-0.5 font-serif text-[10px] font-bold transition ${
            isWikiOpen
              ? 'border-white/50 bg-white text-[#0B101B]'
              : 'border-white/15 bg-white/5 text-[#E8DFCA] hover:bg-white/15 hover:text-white'
          }`}
        >
          W
        </button>
      </div>
      {isWikiOpen && <WikiSummaryCard slug={meta.wikiSlug} />}
    </li>
  );
};

/** One switch that ties the globe to the timeline year. */
const TimelineSwitch: React.FC<{
  title: string;
  hint: string;
  color: string;
  checked: boolean;
  onToggle: () => void;
  /** What the switch shows right now. */
  status?: string | null;
}> = ({ title, hint, color, checked, onToggle, status }) => (
  <li className="px-3 py-2.5">
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-semibold leading-snug text-white">{title}</p>
        <p className="mt-0.5 text-[10px] leading-snug text-white/60">{hint}</p>
      </div>
      <Toggle checked={checked} color={color} label={title} onChange={onToggle} />
    </div>
    {checked && status && (
      <p className="mt-1.5 text-[11px] font-semibold leading-snug" style={{ color }}>
        {status}
      </p>
    )}
  </li>
);

const ICE_LEGEND: HistoricalOverlayLegendItem[] = [
  { label: 'Ice Sheets', color: '#DCEEFF', kind: 'fill' },
  { label: 'Exposed Land', color: '#D4A373', kind: 'fill' },
];

/** Names the climate phase on the globe, with its two colors. */
const PaleoPhasePill: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 rounded-xl border border-[#93C5FD]/45 bg-[#93C5FD]/15 px-2.5 py-1 text-[10px] text-[#E0F2FE]">
    <span className="min-w-0 font-semibold">{label}</span>
    {ICE_LEGEND.map((item) => (
      <LegendSwatch key={item.label} item={item} />
    ))}
  </div>
);

interface GlobeLayerToggle {
  label: string;
  hint: string;
  color: string;
  checked: boolean;
  onToggle: () => void;
}

/* ============================================================================
 * SECTION 3: ARCHIVAL MAP LIGHTBOX
 * ========================================================================== */

const MIN_ZOOM = 1;
const MAX_ZOOM = 12;
/** Past this zoom, the 1,280 px image looks soft, so load the full rendering. */
const HIGH_RES_ZOOM = 1.3;

interface ViewTransform {
  scale: number;
  x: number;
  y: number;
}

const FIT_VIEW: ViewTransform = { scale: 1, x: 0, y: 0 };

const LIGHTBOX_BUTTON =
  'cursor-pointer rounded-lg border border-white/20 bg-black/70 px-3 py-1.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-black/90 disabled:cursor-default disabled:text-white/40';

/** Zoomable stage. Mount it with `key={map.id}` so each map opens fitted. */
const ZoomableMapStage: React.FC<{ map: ArchivalHistoricalMap }> = ({ map }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const [view, setView] = useState<ViewTransform>(FIT_VIEW);
  const [wantsHighRes, setWantsHighRes] = useState(false);
  const [isHighResReady, setIsHighResReady] = useState(false);
  const [failed, setFailed] = useState(false);

  /** Zooms around a screen point and pans by a pixel offset, inside the frame. */
  const moveView = useCallback(
    (factor: number, client?: { x: number; y: number }, pan = { x: 0, y: 0 }) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const focusX = client ? client.x - (rect.left + rect.width / 2) : 0;
      const focusY = client ? client.y - (rect.top + rect.height / 2) : 0;
      setView((prev) => {
        const scale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, prev.scale * factor));
        const ratio = scale / prev.scale;
        const maxX = ((scale - 1) * rect.width) / 2;
        const maxY = ((scale - 1) * rect.height) / 2;
        const x = focusX - (focusX - prev.x) * ratio + pan.x;
        const y = focusY - (focusY - prev.y) * ratio + pan.y;
        return {
          scale,
          x: Math.max(-maxX, Math.min(maxX, x)),
          y: Math.max(-maxY, Math.min(maxY, y)),
        };
      });
    },
    []
  );

  useEffect(() => {
    if (view.scale > HIGH_RES_ZOOM) setWantsHighRes(true);
  }, [view.scale]);

  // React attaches wheel listeners as passive, which blocks preventDefault.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      moveView(Math.exp(-e.deltaY * 0.0022), { x: e.clientX, y: e.clientY });
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [moveView]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '+' || e.key === '=') moveView(1.5);
      if (e.key === '-') moveView(1 / 1.5);
      if (e.key === '0') setView(FIT_VIEW);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveView]);

  const handlePointerMove = (e: React.PointerEvent) => {
    const pointers = pointersRef.current;
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
    pointers.set(e.pointerId, next);

    if (!other) {
      moveView(1, undefined, { x: next.x - prev.x, y: next.y - prev.y });
      return;
    }
    // Two fingers: scale by the change in spread, pan by the change in midpoint.
    const spread = (p: { x: number; y: number }) =>
      Math.max(1, Math.hypot(p.x - other.x, p.y - other.y));
    moveView(
      spread(next) / spread(prev),
      { x: (next.x + other.x) / 2, y: (next.y + other.y) / 2 },
      { x: (next.x - prev.x) / 2, y: (next.y - prev.y) / 2 }
    );
  };

  const releasePointer = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId);
  };

  const hasSeparateHighRes = map.highResUrl !== map.imageUrl;

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={stageRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={releasePointer}
        onPointerCancel={releasePointer}
        onDoubleClick={(e) =>
          view.scale > 1.05
            ? setView(FIT_VIEW)
            : moveView(3, { x: e.clientX, y: e.clientY })
        }
        className={`absolute inset-0 touch-none overflow-hidden ${
          view.scale > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
        }`}
      >
        <div
          className="absolute inset-0"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
        >
          <img
            src={map.imageUrl}
            alt={`${map.title}, ${map.yearLabel}`}
            draggable={false}
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-contain"
          />
          {wantsHighRes && hasSeparateHighRes && (
            <img
              src={map.highResUrl}
              alt=""
              draggable={false}
              onLoad={() => setIsHighResReady(true)}
              className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ${
                isHighResReady ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </div>
        {failed && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-white/70">
            The map image didn’t load.
          </p>
        )}
      </div>

      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
        <button
          type="button"
          onClick={() => moveView(1 / 1.5)}
          disabled={view.scale <= MIN_ZOOM}
          aria-label="Zoom out"
          className={LIGHTBOX_BUTTON}
        >
          −
        </button>
        <button
          type="button"
          onClick={() => setView(FIT_VIEW)}
          title="Fit the map to the screen"
          className={`${LIGHTBOX_BUTTON} min-w-[4.5rem] font-mono`}
        >
          {Math.round(view.scale * 100)}%
        </button>
        <button
          type="button"
          onClick={() => moveView(1.5)}
          disabled={view.scale >= MAX_ZOOM}
          aria-label="Zoom in"
          className={LIGHTBOX_BUTTON}
        >
          +
        </button>
      </div>
    </div>
  );
};

const ArchivalMapLightbox: React.FC<{
  map: ArchivalHistoricalMap;
  onClose: () => void;
  onStep: (delta: 1 | -1) => void;
  onFly: (camera: MapOverlayCamera) => void;
}> = ({ map, onClose, onStep, onFly }) => {
  useEffect(() => {
    // Capture phase: keep Escape and arrow keys from also reaching the page.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') onStep(1);
      else if (e.key === 'ArrowLeft') onStep(-1);
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [onClose, onStep]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${map.title}, ${map.yearLabel}`}
      className="pointer-events-auto fixed inset-0 z-[100] flex flex-col bg-[#04070E]/95 text-[#E8DFCA] md:flex-row"
    >
      <ZoomableMapStage key={map.id} map={map} />

      <aside className="flex max-h-[42dvh] shrink-0 flex-col gap-3 overflow-y-auto border-t border-white/10 bg-[#080E1A] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:max-h-none md:w-[340px] md:border-t-0 md:border-l md:p-5">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-wider text-[#F4C430]">
            {map.yearLabel}
          </p>
          <h2 className="mt-0.5 font-serif text-xl font-bold leading-tight text-white">
            {map.title}
          </h2>
          <p className="mt-1 text-[11px] text-white/60">{map.creator}</p>
        </div>
        <p className="text-[13px] leading-relaxed">{map.summary}</p>
        <ul className="list-disc space-y-1.5 pl-4 text-[12px] leading-relaxed text-[#E8DFCA]/85 marker:text-[#F4C430]">
          {map.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
        <div className="mt-auto flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={() => onFly(map.camera)}
            className="cursor-pointer rounded-lg border border-[#F4C430]/70 bg-[#F4C430]/20 px-3 py-2 text-[12px] font-semibold text-[#F4C430] transition hover:bg-[#F4C430] hover:text-[#0B101B]"
          >
            ⌖ Fly 3D Globe to This Map’s Region
          </button>
          <a
            href={wikiUrl(map.wikiSlug)}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-center text-[12px] font-semibold text-white transition hover:bg-white/15"
          >
            Read on Wikipedia ↗
          </a>
          <p className="text-[10px] text-white/45">
            Image: Wikimedia Commons. Scroll or pinch to zoom, drag to pan.
          </p>
        </div>
      </aside>

      <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3 flex gap-1.5">
        <button type="button" onClick={() => onStep(-1)} aria-label="Previous map" className={LIGHTBOX_BUTTON}>
          ←
        </button>
        <button type="button" onClick={() => onStep(1)} aria-label="Next map" className={LIGHTBOX_BUTTON}>
          →
        </button>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close map"
        className={`${LIGHTBOX_BUTTON} absolute top-[max(0.75rem,env(safe-area-inset-top))] right-3 md:right-[352px]`}
      >
        ✕
      </button>
    </div>
  );
};

/* ============================================================================
 * DRAWER
 * ========================================================================== */

export interface MapsOverlayDrawerProps {
  isOpen: boolean;
  onClose: () => void;

  mapVisualStyle: MapVisualStyle;
  onChangeMapStyle: (style: MapVisualStyle) => void;

  /** State from `useHistoricalOverlays`. */
  overlays: HistoricalOverlaysState;
  activeYear: number;
  onFlyToCamera: (camera: MapOverlayCamera) => void;
  /** Opacity multiplier for the visible overlays. Defaults to 1. */
  overlayOpacity?: number;
  /** The Overlay Intensity slider appears only when this handler is set. */
  onChangeOverlayOpacity?: (val: number) => void;
  /** Opens a shared Wikipedia viewer. Without it, summaries expand in place. */
  onOpenWiki?: (slug: string, title: string) => void;

  showTordesillasBorder: boolean;
  onToggleTordesillasBorder: () => void;
  showWindGyres: boolean;
  onToggleWindGyres: () => void;
  terrainEnabled: boolean;
  onToggleTerrain: () => void;
  showGeoPhotoPins: boolean;
  onToggleGeoPhotoPins: () => void;
  /** The Wikipedia dots row appears only when this handler is set. */
  showWikiDots?: boolean;
  onToggleWikiDots?: () => void;

  /** Ice sheets and land bridges. The switch appears only when its handler is set. */
  showPaleogeography?: boolean;
  onTogglePaleogeography?: () => void;
  /** `paleoPhaseLabel` from `useGlobeOverlay`. */
  paleoPhaseLabel?: string | null;
  /** Borders that follow the year. The switch appears only when its handler is set. */
  dynamicBorders?: boolean;
  onToggleDynamicBorders?: () => void;
}

/** Drag distance, in pixels, that dismisses the phone bottom sheet. */
const SHEET_DISMISS_PX = 90;

export const MapsOverlayDrawer: React.FC<MapsOverlayDrawerProps> = ({
  isOpen,
  onClose,
  mapVisualStyle,
  onChangeMapStyle,
  overlays,
  activeYear,
  onFlyToCamera,
  overlayOpacity = 1,
  onChangeOverlayOpacity,
  onOpenWiki,
  showTordesillasBorder,
  onToggleTordesillasBorder,
  showWindGyres,
  onToggleWindGyres,
  terrainEnabled,
  onToggleTerrain,
  showGeoPhotoPins,
  onToggleGeoPhotoPins,
  showWikiDots = false,
  onToggleWikiDots,
  showPaleogeography = false,
  onTogglePaleogeography,
  paleoPhaseLabel = null,
  dynamicBorders = false,
  onToggleDynamicBorders,
}) => {
  const [openMapIndex, setOpenMapIndex] = useState<number | null>(null);
  const [sheetDrag, setSheetDrag] = useState(0);
  const dragStartRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const closeLightbox = useCallback(() => setOpenMapIndex(null), []);
  const stepLightbox = useCallback((delta: 1 | -1) => {
    const count = ARCHIVAL_HISTORICAL_MAPS.length;
    setOpenMapIndex((i) => (i === null ? i : (i + delta + count) % count));
  }, []);

  if (!isOpen) return null;

  const { visibleIds, eraIds, autoSync } = overlays;
  const eraTitles = eraIds.map((id) => OVERLAY_META_BY_ID.get(id)?.title).join(', ');

  const flyTo = (camera: MapOverlayCamera) => {
    setOpenMapIndex(null);
    onFlyToCamera(camera);
    // On a phone the sheet covers the globe, so get it out of the way.
    if (isPhoneViewport()) onClose();
  };

  const endSheetDrag = () => {
    if (dragStartRef.current === null) return;
    dragStartRef.current = null;
    if (sheetDrag > SHEET_DISMISS_PX) onClose();
    setSheetDrag(0);
  };

  const globeLayers: GlobeLayerToggle[] = [
    {
      label: 'Tordesillas & Zaragoza Meridians',
      hint: 'The 1494 and 1529 lines dividing Spain and Portugal',
      color: '#10B981',
      checked: showTordesillasBorder,
      onToggle: onToggleTordesillasBorder,
    },
    {
      label: 'Ocean Wind Gyres & Currents',
      hint: 'Trade winds, Volta do Mar, and Kuroshio',
      color: '#38BDF8',
      checked: showWindGyres,
      onToggle: onToggleWindGyres,
    },
    {
      label: '3D Mountain Terrain',
      hint: 'Elevation model; turn off on slower devices',
      color: '#F4C430',
      checked: terrainEnabled,
      onToggle: onToggleTerrain,
    },
    ...(onToggleWikiDots
      ? [
          {
            label: 'Wikipedia Map Dots',
            hint: 'Articles plotted where they happened',
            color: '#E8DFCA',
            checked: showWikiDots,
            onToggle: onToggleWikiDots,
          },
        ]
      : []),
    {
      label: '3D Terrain Photo Pins',
      hint: 'Archival images floating above the terrain',
      color: '#FB923C',
      checked: showGeoPhotoPins,
      onToggle: onToggleGeoPhotoPins,
    },
  ];

  return (
    <>
      {/* Tap-to-dismiss area above the phone bottom sheet */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="pointer-events-auto fixed inset-0 z-40 bg-black/35 md:hidden"
      />

      <div
        role="dialog"
        aria-label="Maps and overlays"
        className="pointer-events-auto fixed inset-x-0 bottom-0 z-50 flex max-h-[80dvh] flex-col rounded-t-3xl border border-white/15 bg-[#080E1A]/95 text-[#E8DFCA] shadow-[0_24px_64px_rgba(0,0,0,0.8)] backdrop-blur-xl md:inset-x-auto md:top-[4.5rem] md:right-4 md:bottom-4 md:max-h-none md:w-[410px] md:rounded-2xl"
        style={sheetDrag ? { transform: `translateY(${sheetDrag}px)` } : undefined}
      >
        <header
          className="shrink-0 touch-none border-b border-white/10 px-4 pt-2 pb-3 md:touch-auto md:pt-3"
          onPointerDown={(e) => {
            if (!isPhoneViewport() || (e.target as HTMLElement).closest('button')) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragStartRef.current = e.clientY;
          }}
          onPointerMove={(e) => {
            if (dragStartRef.current === null) return;
            setSheetDrag(Math.max(0, e.clientY - dragStartRef.current));
          }}
          onPointerUp={endSheetDrag}
          onPointerCancel={endSheetDrag}
        >
          <div aria-hidden="true" className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/30 md:hidden" />
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-base font-bold tracking-wide text-white">
              🗺️ Maps &amp; Overlays
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close maps and overlays"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-sm transition hover:bg-white/15 hover:text-white"
            >
              ✕
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {(onTogglePaleogeography || onToggleDynamicBorders) && (
            <section>
              <SectionHeading title="Follow the timeline" hint={formatYear(activeYear)} />
              <ul className="divide-y divide-white/10 rounded-xl border border-white/15 bg-white/[0.05]">
                {onTogglePaleogeography && (
                  <TimelineSwitch
                    title="🧊 Ice Age Sheets & Land Bridges"
                    hint="Auto-renders Laurentide/Fennoscandian ice & Beringia/Sundaland/Doggerland ≤ 6,200 BCE"
                    color="#93C5FD"
                    checked={showPaleogeography}
                    onToggle={onTogglePaleogeography}
                    status={paleoPhaseLabel}
                  />
                )}
                {onToggleDynamicBorders && (
                  <TimelineSwitch
                    title="⏳ Year-Synced Dynamic Borders"
                    hint="Expands & contracts empires within active overlays as you scrub years"
                    color="#F4C430"
                    checked={dynamicBorders}
                    onToggle={onToggleDynamicBorders}
                  />
                )}
              </ul>
            </section>
          )}

          <BasemapSection value={mapVisualStyle} onChange={onChangeMapStyle} />

          <section>
            <SectionHeading
              title="Historical overlays"
              hint={visibleIds.length ? `${visibleIds.length} on` : undefined}
            />
            <div
              className={`mb-2 rounded-xl border p-3 transition ${
                autoSync
                  ? 'border-[#F4C430]/70 bg-[#F4C430]/10'
                  : 'border-[#F4C430]/30 bg-[#F4C430]/[0.05]'
              }`}
            >
              <div className="flex items-center gap-3">
                <p className="flex-1 text-[12px] font-semibold leading-snug text-white">
                  ✨ Auto-Sync Map Overlay to Current Era
                </p>
                <Toggle
                  checked={autoSync}
                  color="#F4C430"
                  label="Auto-sync map overlay to current era"
                  onChange={overlays.toggleAutoSync}
                />
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#E8DFCA]/80">
                <span className="font-mono text-[#F4C430]">{formatYear(activeYear)}</span>
                {' → '}
                {eraTitles || 'No overlay covers this year'}
              </p>
            </div>
            {visibleIds.length > 0 && onChangeOverlayOpacity && (
              <div className="mb-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5">
                <OverlayIntensitySlider value={overlayOpacity} onChange={onChangeOverlayOpacity} />
              </div>
            )}
            <ul className="space-y-2">
              {HISTORICAL_OVERLAY_META.map((meta) => {
                const isVisible = visibleIds.includes(meta.id);
                return (
                  <OverlayRow
                    key={meta.id}
                    meta={meta}
                    isVisible={isVisible}
                    isAuto={autoSync && eraIds.includes(meta.id)}
                    dynamicBorders={dynamicBorders}
                    onToggle={() => overlays.toggleOverlay(meta.id)}
                    onFly={() => {
                      if (!isVisible) overlays.toggleOverlay(meta.id);
                      flyTo(meta.defaultCamera);
                    }}
                    onOpenWiki={onOpenWiki}
                  />
                );
              })}
            </ul>
          </section>

          <section>
            <SectionHeading title="Globe layers" />
            <ul className="divide-y divide-white/10 rounded-xl border border-white/10 bg-white/[0.03]">
              {globeLayers.map((layer) => (
                <li key={layer.label} className="flex items-center gap-3 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-white">{layer.label}</p>
                    <p className="text-[10px] text-white/50">{layer.hint}</p>
                  </div>
                  <Toggle
                    checked={layer.checked}
                    color={layer.color}
                    label={layer.label}
                    onChange={layer.onToggle}
                  />
                </li>
              ))}
            </ul>
          </section>

          <section>
            <SectionHeading
              title="Archival maps vault"
              hint={`${ARCHIVAL_HISTORICAL_MAPS.length} maps`}
            />
            <div className="grid grid-cols-2 gap-2">
              {ARCHIVAL_HISTORICAL_MAPS.map((map, index) => (
                <button
                  key={map.id}
                  type="button"
                  onClick={() => setOpenMapIndex(index)}
                  className="group cursor-pointer overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] text-left transition hover:border-[#F4C430]/70"
                >
                  <ArchivalImageFrame
                    src={map.thumbUrl}
                    alt={`${map.title}, ${map.yearLabel}`}
                    loading="lazy"
                    className="h-24 w-full"
                    imgClassName="group-hover:scale-105"
                  />
                  <span className="block p-2">
                    <span className="block font-mono text-[10px] text-[#F4C430]">
                      {map.yearLabel}
                    </span>
                    <span className="block text-[11px] font-semibold leading-snug text-white">
                      {map.title}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      {openMapIndex !== null && (
        <ArchivalMapLightbox
          map={ARCHIVAL_HISTORICAL_MAPS[openMapIndex]}
          onClose={closeLightbox}
          onStep={stepLightbox}
          onFly={flyTo}
        />
      )}
    </>
  );
};

/* ============================================================================
 * FLOATING LEGEND
 * ========================================================================== */

export interface ActiveMapOverlayLegendProps {
  /** State from `useHistoricalOverlays`. */
  overlays: HistoricalOverlaysState;
  onOpenDrawer?: () => void;
  /** Opacity multiplier for the visible overlays. Defaults to 1. */
  overlayOpacity?: number;
  /** The Overlay Intensity slider appears only when this handler is set. */
  onChangeOverlayOpacity?: (val: number) => void;
  /** Replaces the default position classes. */
  positionClassName?: string;
  /** `paleoPhaseLabel` from `useGlobeOverlay`. Shows a pill, even with no overlay on. */
  paleoPhaseLabel?: string | null;
  /** Marks the legend, and adds the colors of border stages, when borders follow the year. */
  dynamicBorders?: boolean;
  /**
   * Accepted so that one set of timeline props fits the drawer and the legend. The
   * switches themselves live in the drawer.
   */
  showPaleogeography?: boolean;
  onTogglePaleogeography?: () => void;
  onToggleDynamicBorders?: () => void;
}

/** Compact legend for what is on the globe. Renders nothing for an unchanged globe. */
export const ActiveMapOverlayLegend: React.FC<ActiveMapOverlayLegendProps> = ({
  overlays,
  onOpenDrawer,
  overlayOpacity = 1,
  onChangeOverlayOpacity,
  // Phone: centered under the top bar. Larger: under the camera controls, clear of
  // the story panel, the timeline, and the globe.
  positionClassName = 'fixed z-20 top-[3.75rem] left-1/2 -translate-x-1/2 md:top-[9.5rem] md:right-4 md:left-auto md:w-[19rem] md:translate-x-0',
  paleoPhaseLabel = null,
  dynamicBorders = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(() => !isPhoneViewport());
  const active = overlays.visibleIds
    .map((id) => OVERLAY_META_BY_ID.get(id))
    .filter((meta): meta is HistoricalOverlayMeta => Boolean(meta));

  if (active.length === 0 && !paleoPhaseLabel) return null;

  const cardClassName = `pointer-events-auto max-md:w-max max-w-[calc(100vw-1.25rem)] rounded-2xl border border-white/15 bg-[#090F1C]/90 text-[10px] text-[#E8DFCA] shadow-xl backdrop-blur-xl ${positionClassName}`;
  const openDrawerButton = onOpenDrawer && (
    <button
      type="button"
      onClick={onOpenDrawer}
      aria-label="Open maps and overlays"
      title="Open Maps & Overlays"
      className="shrink-0 cursor-pointer rounded-lg px-1.5 py-1 transition hover:bg-white/15"
    >
      🗺️
    </button>
  );

  if (active.length === 0) {
    return (
      <div className={cardClassName}>
        <div className="flex items-center gap-1 p-1.5">
          <div className="min-w-0 flex-1">
            {paleoPhaseLabel && <PaleoPhasePill label={paleoPhaseLabel} />}
          </div>
          {openDrawerButton}
        </div>
      </div>
    );
  }

  const heading =
    active.length === 1 ? active[0].title : `${active.length} map overlays`;

  return (
    <div className={cardClassName}>
      <div className="flex items-center gap-1.5 py-1.5 pr-1.5 pl-3">
        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          aria-expanded={isExpanded}
          title={isExpanded ? 'Collapse legend' : 'Expand legend'}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
        >
          {!isExpanded && (
            <span aria-hidden="true" className="flex shrink-0 gap-0.5">
              {active
                .flatMap((meta) => visibleLegendItems(meta, dynamicBorders))
                .slice(0, 5)
                .map((item) => (
                  <span
                    key={item.label}
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                ))}
            </span>
          )}
          <span className="truncate text-[11px] font-semibold text-white" title={heading}>
            {heading}
          </span>
          {overlays.autoSync && (
            <span className="shrink-0 rounded-full bg-[#F4C430]/20 px-1.5 font-semibold text-[#F4C430]">
              Auto
            </span>
          )}
          {dynamicBorders && (
            <span
              role="img"
              aria-label="Borders follow the selected year"
              title="Borders follow the selected year"
              className="shrink-0"
            >
              ⏳
            </span>
          )}
          <span aria-hidden="true" className="shrink-0 text-white/60">
            {isExpanded ? '▴' : '▾'}
          </span>
        </button>
        {openDrawerButton}
        <button
          type="button"
          onClick={overlays.clear}
          className="shrink-0 cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2 py-1 font-semibold whitespace-nowrap transition hover:bg-white/20 hover:text-white"
        >
          ✕ Clear Overlay
        </button>
      </div>

      {paleoPhaseLabel && (
        <div className="px-1.5 pb-1.5">
          <PaleoPhasePill label={paleoPhaseLabel} />
        </div>
      )}

      {isExpanded && (
        <div className="max-h-[30dvh] space-y-1.5 overflow-y-auto border-t border-white/10 px-3 py-2">
          {onChangeOverlayOpacity && (
            <OverlayIntensitySlider value={overlayOpacity} onChange={onChangeOverlayOpacity} />
          )}
          {active.map((meta) => (
            <div key={meta.id}>
              {active.length > 1 && (
                <p className="mb-0.5 font-semibold text-white/60">{meta.title}</p>
              )}
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {visibleLegendItems(meta, dynamicBorders).map((item) => (
                  <LegendSwatch key={item.label} item={item} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
