import React, { useEffect, useRef, useState } from 'react';
import {
  ColonialPower,
  HistoricalEvent,
  MapVisualStyle,
  POWER_META,
  PowerFilterState,
  ROUTE_COLORS,
  RouteCategoryKey,
  RouteCategoryState,
} from '../data/timelineData';

interface CompassHUDProps {
  event: HistoricalEvent;
  bearing: number;
  pitch: number;
  zoom: number;
  activeShipCount: number;
  mapVisualStyle: MapVisualStyle;
  onChangeMapStyle: (style: MapVisualStyle) => void;
  routeCategories: RouteCategoryState;
  onToggleRouteCategory: (key: RouteCategoryKey) => void;
  onSetAllRoutes: (enabled: boolean) => void;
  powerFilters: PowerFilterState;
  onTogglePower: (power: ColonialPower) => void;
  showSeaLanes: boolean;
  onToggleSeaLanes: () => void;
  showTordesillasBorder: boolean;
  onToggleTordesillasBorder: () => void;
  showWindGyres: boolean;
  onToggleWindGyres: () => void;
  showGeoPhotoPins: boolean;
  onToggleGeoPhotoPins: () => void;
  activeEmpireExhibit: 'aztec' | 'inca' | 'systems' | null;
  onOpenEmpireExhibit: (empire: 'aztec' | 'inca' | 'systems' | null) => void;
  showMoonViewer: boolean;
  onToggleMoonViewer: () => void;
  terrainEnabled: boolean;
  onToggleTerrain: () => void;
  onRecenter: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleTilt: () => void;
  onOrbitLeft: () => void;
  onOrbitRight: () => void;
  onResetNorth: () => void;
}

const ROUTE_CATEGORY_ITEMS: {
  key: RouteCategoryKey;
  label: string;
  color: string;
}[] = [
  {
    key: 'exploration',
    label: 'Exploration & Science',
    color: ROUTE_COLORS.exploration,
  },
  {
    key: 'slave_trade',
    label: 'Slave Trade & Trail of Tears',
    color: ROUTE_COLORS.slave_trade,
  },
  {
    key: 'conquest_uprising',
    label: 'Conquests & Uprisings',
    color: ROUTE_COLORS.uprising,
  },
  {
    key: 'silver_trade',
    label: 'Silver, Riches & Purchases',
    color: ROUTE_COLORS.silver_trade,
  },
];

const POWER_KEYS: ColonialPower[] = [
  'spain',
  'portugal',
  'britain',
  'france',
  'netherlands',
  'germany',
  'usa',
  'ussr',
  'world',
];

export const CompassHUD: React.FC<CompassHUDProps> = ({
  event,
  bearing,
  pitch,
  zoom,
  activeShipCount,
  mapVisualStyle,
  onChangeMapStyle,
  routeCategories,
  onToggleRouteCategory,
  onSetAllRoutes,
  powerFilters,
  onTogglePower,
  showSeaLanes,
  onToggleSeaLanes,
  showTordesillasBorder,
  onToggleTordesillasBorder,
  showWindGyres,
  onToggleWindGyres,
  showGeoPhotoPins,
  onToggleGeoPhotoPins,
  activeEmpireExhibit,
  onOpenEmpireExhibit,
  showMoonViewer,
  onToggleMoonViewer,
  terrainEnabled,
  onToggleTerrain,
  onRecenter,
  onZoomIn,
  onZoomOut,
  onToggleTilt,
  onOrbitLeft,
  onOrbitRight,
  onResetNorth,
}) => {
  const [isLayersOpen, setIsLayersOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const accent = event.atmosphere.lightAccent;

  const enabledRouteCount = Object.values(routeCategories).filter(Boolean).length;
  const allRoutesEnabled = enabledRouteCount === ROUTE_CATEGORY_ITEMS.length;
  const is3DTilted = pitch > 20;

  useEffect(() => {
    if (!isLayersOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsLayersOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLayersOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLayersOpen]);

  return (
    <>
      {/* Top-Left Brand & Interactive Google-Earth Reset-North Gimbal Compass */}
      <div className="pointer-events-auto fixed top-2.5 left-2.5 z-30 flex max-w-[44vw] items-center gap-1.5 rounded-2xl border border-white/15 bg-[#090F1C]/85 px-2 py-1.5 shadow-xl backdrop-blur-xl sm:top-3 sm:left-3 sm:max-w-none sm:gap-2.5 sm:px-3 sm:py-2 md:top-4 md:left-4 md:gap-3.5 md:px-4 md:py-2.5">
        <button
          type="button"
          onClick={onResetNorth}
          className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/[0.04] transition hover:scale-105 hover:border-[#F4C430]/70 sm:h-9 sm:w-9 md:h-11 md:w-11"
          style={{ perspective: '180px' }}
          title={`Bearing: ${Math.round(bearing)}° · Pitch: ${Math.round(
            pitch
          )}° — Click to Reset North`}
          aria-label="Reset camera North"
        >
          <svg
            viewBox="0 0 40 40"
            className="h-6 w-6 transition-transform duration-75 sm:h-7 sm:w-7 md:h-9 md:w-9"
            style={{
              transform: `rotateX(${Math.min(pitch * 0.65, 45)}deg) rotateZ(${-bearing}deg)`,
            }}
          >
            <circle
              cx="20"
              cy="20"
              r="17"
              fill="none"
              stroke="rgba(232,223,202,0.28)"
              strokeWidth="1"
            />
            <polygon points="20,4 23.5,20 20,17.5 16.5,20" fill={accent} />
            <polygon
              points="20,36 23.5,20 20,22.5 16.5,20"
              fill="rgba(232,223,202,0.5)"
            />
            <circle cx="20" cy="20" r="2" fill="#FFFFFF" />
          </svg>
          <span className="pointer-events-none absolute -top-1 text-[8px] font-bold tracking-widest text-white/75">
            N
          </span>
        </button>

        <div className="hidden min-w-0 text-xs leading-tight sm:block">
          <div className="flex items-center gap-1.5 md:gap-2">
            <span className="truncate font-serif text-xs font-bold tracking-wider text-white md:text-sm">
              ATLAS OF ERAS
            </span>
            <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/80">
              {zoom.toFixed(1)}x
            </span>
          </div>
          <p className="mt-0.5 truncate text-[10px] text-[#E8DFCA]/75 md:text-[11px]">
            {event.viceroyalty}
          </p>
        </div>
      </div>

      {/* Top-Right Fleet Counter, Layers Popover & Google Earth 3D Camera Controls */}
      <div
        ref={popoverRef}
        className="pointer-events-auto fixed top-2.5 right-2.5 z-30 flex flex-col items-end gap-2 sm:top-3 sm:right-3 md:top-4 md:right-4"
      >
        <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#090F1C]/85 p-1 shadow-xl backdrop-blur-xl sm:gap-1.5 sm:p-1.5 md:gap-2">
          {showSeaLanes && activeShipCount > 0 && (
            <button
              type="button"
              onClick={() => setIsLayersOpen((v) => !v)}
              title="Active documented vessels & expeditions moving in this era"
              className="hidden items-center gap-1.5 rounded-lg border border-[#5CE1E6]/30 bg-[#5CE1E6]/10 px-2.5 py-1.5 text-[10px] font-semibold tracking-wider text-[#5CE1E6] transition hover:bg-[#5CE1E6]/20 lg:flex"
            >
              <span>⛵</span>
              <span>
                {activeShipCount} {activeShipCount === 1 ? 'Voyage' : 'Voyages'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              onOpenEmpireExhibit(
                activeEmpireExhibit
                  ? null
                  : event.id === 'pizarro-inca-1532'
                  ? 'inca'
                  : 'aztec'
              )
            }
            title="Open Aztec, Inca & Global Systems Museum Exhibits"
            className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold uppercase tracking-wider transition sm:px-2.5 sm:py-1.5 sm:text-[11px] ${
              activeEmpireExhibit
                ? 'border-[#F4C430]/70 bg-[#F4C430]/20 text-[#F4C430]'
                : 'border-white/10 bg-white/5 text-[#E8DFCA] hover:bg-white/15 hover:text-white'
            }`}
          >
            <span>🏛️</span>
            <span className="hidden sm:inline">Empires</span>
          </button>

          <button
            type="button"
            onClick={onToggleMoonViewer}
            title="Open Interactive 3D Moon & Apollo 11 Landing Sites"
            className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold uppercase tracking-wider transition sm:px-2.5 sm:py-1.5 sm:text-[11px] ${
              showMoonViewer
                ? 'border-[#F4C430]/70 bg-[#F4C430]/20 text-[#F4C430]'
                : 'border-white/10 bg-white/5 text-[#E8DFCA] hover:bg-white/15 hover:text-white'
            }`}
          >
            <span>🌕</span>
            <span className="hidden sm:inline">Moon</span>
          </button>

          <button
            type="button"
            onClick={() => setIsLayersOpen((v) => !v)}
            aria-expanded={isLayersOpen}
            className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-semibold uppercase tracking-wider transition sm:px-2.5 sm:py-1.5 sm:text-[11px] md:px-3 ${
              isLayersOpen || enabledRouteCount > 0
                ? 'bg-white/15 text-white'
                : 'text-white/55 hover:text-white/85'
            }`}
          >
            <span>Layers</span>
            <span className="hidden rounded bg-white/15 px-1.5 py-0.5 font-mono text-[9px] text-[#E8DFCA] sm:inline sm:text-[10px]">
              {enabledRouteCount}/4
            </span>
            <span className="text-[9px] opacity-75">{isLayersOpen ? '▴' : '▾'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && navigator.clipboard) {
                navigator.clipboard.writeText(window.location.href).catch(() => {});
                setCopiedLink(true);
                window.setTimeout(() => setCopiedLink(false), 1800);
              }
            }}
            title="Copy shareable link to this chapter & year"
            className={`cursor-pointer rounded-lg border px-2 py-1 text-[10px] font-semibold uppercase tracking-wider transition sm:px-2.5 sm:py-1.5 sm:text-[11px] ${
              copiedLink
                ? 'border-[#34D399]/70 bg-[#34D399]/20 text-[#34D399]'
                : 'border-white/10 bg-white/5 text-[#E8DFCA] hover:bg-white/15 hover:text-white'
            }`}
          >
            {copiedLink ? '✓ Copied' : '🔗'}
          </button>

          <button
            type="button"
            onClick={onRecenter}
            aria-label="Recenter camera"
            title="Fly camera back to active chapter"
            className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#E8DFCA] transition hover:bg-white/15 sm:px-2.5 sm:py-1.5 md:px-3"
          >
            <span className="hidden sm:inline">Recenter</span>
            <span className="sm:hidden">⌖</span>
          </button>
        </div>

        {/* Granular Map Style, Powers, Route Categories, Ships & 3D Terrain Popover */}
        {isLayersOpen ? (
          <div className="max-h-[72dvh] w-[min(20rem,calc(100vw-1.25rem))] overflow-y-auto rounded-2xl border border-white/15 bg-[#080E1A]/95 p-3.5 text-xs text-[#E8DFCA] shadow-2xl backdrop-blur-xl sm:w-80">
            {/* Map Visual Style Selector */}
            <div className="mb-2.5">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
                Globe Basemap Style
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl bg-white/5 p-1">
                <button
                  type="button"
                  onClick={() => onChangeMapStyle('johnny-harris')}
                  className={`rounded-lg py-1.5 text-[10.5px] font-semibold transition ${
                    mapVisualStyle === 'johnny-harris'
                      ? 'bg-[#F4C430]/20 text-[#F4C430] ring-1 ring-[#F4C430]/40'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  Satellite 3D
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMapStyle('dark-editorial')}
                  className={`rounded-lg py-1.5 text-[10.5px] font-semibold transition ${
                    mapVisualStyle === 'dark-editorial'
                      ? 'bg-white/15 text-white ring-1 ring-white/25'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  Dark Relief
                </button>
              </div>
            </div>

            <div className="my-2.5 border-t border-white/10" />

            {/* Powers Filter */}
            <div className="mb-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
                Empires & Powers
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {POWER_KEYS.map((pKey) => {
                  const meta = POWER_META[pKey];
                  const active = powerFilters[pKey];
                  return (
                    <button
                      key={pKey}
                      type="button"
                      onClick={() => onTogglePower(pKey)}
                      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${
                        active
                          ? 'border-white/20 bg-white/10 text-white'
                          : 'border-white/5 bg-white/[0.02] text-white/40 hover:text-white/70'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: meta.color,
                          opacity: active ? 1 : 0.3,
                        }}
                      />
                      <span>{meta.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="my-2.5 border-t border-white/10" />

            {/* Route Categories */}
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
                Route Categories
              </span>
              <button
                type="button"
                onClick={() => onSetAllRoutes(!allRoutesEnabled)}
                className="text-[10px] font-semibold uppercase tracking-wider text-[#F4C430] transition hover:text-white"
              >
                {allRoutesEnabled ? 'Hide All' : 'Show All'}
              </button>
            </div>

            <div className="space-y-1.5">
              {ROUTE_CATEGORY_ITEMS.map((item) => {
                const active = routeCategories[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onToggleRouteCategory(item.key)}
                    role="switch"
                    aria-checked={active}
                    className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-1.5 text-left transition ${
                      active
                        ? 'border-white/15 bg-white/[0.06] text-white'
                        : 'border-transparent bg-white/[0.02] text-white/45 hover:bg-white/[0.05] hover:text-white/75'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: item.color,
                          opacity: active ? 1 : 0.35,
                          boxShadow: active ? `0 0 8px ${item.color}` : 'none',
                        }}
                      />
                      <span className="text-[11px] font-medium">{item.label}</span>
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[9px] uppercase ${
                        active
                          ? 'bg-white/15 text-white'
                          : 'bg-white/5 text-white/40'
                      }`}
                    >
                      {active ? 'On' : 'Off'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="my-2.5 border-t border-white/10" />

            {/* Live Ships & 3D Terrain Toggles */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                <div>
                  <p className="text-[11px] font-semibold text-white">
                    Sailing Ships & Sea Lanes
                  </p>
                  <p className="text-[10px] text-white/50">
                    Treasure fleets & character voyages
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showSeaLanes}
                  onClick={onToggleSeaLanes}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    showSeaLanes ? 'bg-[#5CE1E6]' : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-[#0B101B] shadow transition-transform ${
                      showSeaLanes ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                <div>
                  <p className="text-[11px] font-semibold text-white">
                    1494 Tordesillas Division
                  </p>
                  <p className="text-[10px] text-white/50">
                    Pin Spain / Portugal hemisphere border
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showTordesillasBorder}
                  onClick={onToggleTordesillasBorder}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    showTordesillasBorder ? 'bg-[#10B981]' : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-[#0B101B] shadow transition-transform ${
                      showTordesillasBorder ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                <div>
                  <p className="text-[11px] font-semibold text-white">
                    Global Wind &amp; Ocean Gyres
                  </p>
                  <p className="text-[10px] text-white/50">
                    Trade winds, Volta do Mar &amp; Kuroshio
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showWindGyres}
                  onClick={onToggleWindGyres}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    showWindGyres ? 'bg-[#38BDF8]' : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-[#0B101B] shadow transition-transform ${
                      showWindGyres ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                <div>
                  <p className="text-[11px] font-semibold text-white">
                    3D Map Photo Pins
                  </p>
                  <p className="text-[10px] text-white/50">
                    Floating archival images on terrain
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showGeoPhotoPins}
                  onClick={onToggleGeoPhotoPins}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    showGeoPhotoPins ? 'bg-[#F4C430]' : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-[#0B101B] shadow transition-transform ${
                      showGeoPhotoPins ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                <div>
                  <p className="text-[11px] font-semibold text-white">
                    3D Terrain Relief
                  </p>
                  <p className="text-[10px] text-white/50">
                    Disable for lower-end GPUs
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={terrainEnabled}
                  onClick={onToggleTerrain}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    terrainEnabled ? 'bg-[#F4C430]' : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-[#0B101B] shadow transition-transform ${
                      terrainEnabled ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Powers Legend Strip */}
            <div className="hidden items-center gap-2.5 rounded-xl border border-white/10 bg-[#090F1C]/78 px-3 py-1.5 text-[10px] text-[#E8DFCA]/85 backdrop-blur-md lg:flex">
              {POWER_KEYS.map((pKey) => (
                <span
                  key={pKey}
                  className={`flex items-center gap-1.5 transition-opacity ${
                    powerFilters[pKey] ? 'opacity-100' : 'opacity-35 line-through'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: POWER_META[pKey].color }}
                  />
                  {POWER_META[pKey].shortLabel}
                </span>
              ))}
            </div>

            {/* Google Earth 3D Navigation Gizmo Pod */}
            <div
              className="hidden items-center gap-1 rounded-xl border border-white/15 bg-[#090F1C]/82 p-1 text-[11px] text-[#E8DFCA] shadow-lg backdrop-blur-xl md:flex"
              title="Google Earth Controls — Left-drag: Pan · Right / Shift / Middle-drag: 3D Tilt & Orbit · Scroll: Zoom"
            >
              <button
                type="button"
                onClick={onOrbitLeft}
                className="rounded-lg px-2 py-1 text-xs text-white/80 transition hover:bg-white/15 hover:text-white"
                title="Orbit camera left (or Shift + Drag)"
                aria-label="Orbit camera left"
              >
                ⟲
              </button>
              <button
                type="button"
                onClick={onToggleTilt}
                className={`rounded-lg px-2 py-1 font-mono text-[10px] font-bold transition ${
                  is3DTilted
                    ? 'bg-[#F4C430]/20 text-[#F4C430]'
                    : 'bg-white/10 text-white/80 hover:text-white'
                }`}
                title="Toggle 3D Horizon Tilt / 2D Top-Down View"
              >
                {is3DTilted ? '3D' : '2D'}
              </button>
              <button
                type="button"
                onClick={onOrbitRight}
                className="rounded-lg px-2 py-1 text-xs text-white/80 transition hover:bg-white/15 hover:text-white"
                title="Orbit camera right (or Shift + Drag)"
                aria-label="Orbit camera right"
              >
                ⟳
              </button>
              <span className="mx-0.5 h-4 w-px bg-white/15" />
              <button
                type="button"
                onClick={onZoomOut}
                className="rounded-lg px-2 py-1 font-mono text-xs font-bold text-white/80 transition hover:bg-white/15 hover:text-white"
                title="Zoom out"
                aria-label="Zoom out"
              >
                −
              </button>
              <button
                type="button"
                onClick={onZoomIn}
                className="rounded-lg px-2 py-1 font-mono text-xs font-bold text-white/80 transition hover:bg-white/15 hover:text-white"
                title="Zoom in"
                aria-label="Zoom in"
              >
                +
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
};
