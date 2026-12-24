import React, { useEffect, useRef, useState } from 'react';
import type { PerformanceTier } from '../hooks/usePerformanceProfile';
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
  /** True while the explorer is open or a migration route is on the globe */
  isGenealogyActive: boolean;
  onOpenGenealogy: () => void;
  isMapsOpen: boolean;
  activeOverlayCount: number;
  onOpenMaps: () => void;
  isWikiOpen: boolean;
  onOpenWikiReader: () => void;
  isSearchOpen: boolean;
  onOpenSearch: () => void;
  isScienceLabOpen: boolean;
  onOpenScienceLab: () => void;
  isWritingLabOpen: boolean;
  onOpenWritingLab: () => void;
  showWikiPins: boolean;
  onToggleWikiPins: () => void;
  performanceTier: PerformanceTier;
  onChangePerformanceTier: (tier: PerformanceTier) => void;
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

const BASEMAP_STYLES: { id: MapVisualStyle; label: string }[] = [
  { id: 'johnny-harris', label: 'Satellite 3D' },
  { id: 'dark-editorial', label: 'Dark Atlas' },
  { id: 'physical-relief', label: 'Physical Relief' },
  { id: 'vintage-parchment', label: 'Parchment' },
];

const PERFORMANCE_TIERS: { id: PerformanceTier; label: string; hint: string }[] = [
  { id: 'auto', label: 'Auto', hint: 'Matches the detail level to this device' },
  { id: 'high', label: 'High', hint: 'Sharpest map and 3D terrain; uses more battery' },
  { id: 'saver', label: 'Saver', hint: 'Lower resolution and no terrain; saves battery' },
];

const SEARCH_CHORD =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl+K';

/** Widths where the labels fit beside the compass. Tailwind needs each class name in full. */
const LABEL_CLASSES = {
  primary: { label: 'min-[1440px]:inline', badge: 'min-[1440px]:static' },
  secondary: { label: 'min-[1800px]:inline', badge: 'min-[1800px]:static' },
};

/** Icon button in the top bar. Primary buttons show their labels first as the window widens. */
const ActionPill: React.FC<{
  icon: string;
  label: string;
  title: string;
  isActive?: boolean;
  badge?: string | number | null;
  priority?: keyof typeof LABEL_CLASSES;
  isExpanded?: boolean;
  className?: string;
  onClick: () => void;
}> = ({
  icon,
  label,
  title,
  isActive = false,
  badge,
  priority = 'secondary',
  isExpanded,
  className = '',
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-label={label}
    aria-expanded={isExpanded}
    className={`relative flex h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 text-[11px] font-semibold uppercase tracking-wider transition max-sm:min-w-8 max-sm:flex-1 max-sm:px-1 ${
      isActive
        ? 'border-[#F4C430]/70 bg-[#F4C430]/20 text-[#F4C430]'
        : 'border-white/10 bg-white/5 text-[#E8DFCA] hover:bg-white/15 hover:text-white'
    } ${className}`}
  >
    <span aria-hidden="true" className="text-[15px] leading-none">
      {icon}
    </span>
    <span className={`hidden ${LABEL_CLASSES[priority].label}`}>{label}</span>
    {badge ? (
      <span
        className={`absolute top-0 right-0 min-w-4 rounded-full bg-[#F4C430] px-1 text-center font-mono text-[9px] font-bold text-[#0B101B] ${LABEL_CLASSES[priority].badge}`}
      >
        {badge}
      </span>
    ) : null}
  </button>
);

const LayerToggle: React.FC<{
  label: string;
  hint: string;
  /** Background class for the "on" state */
  activeClass: string;
  checked: boolean;
  onToggle: () => void;
}> = ({ label, hint, activeClass, checked, onToggle }) => (
  <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
    <div>
      <p className="text-[11px] font-semibold text-white">{label}</p>
      <p className="text-[10px] text-white/50">{hint}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
        checked ? activeClass : 'bg-white/20'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-[#0B101B] shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

export const CompassHUD: React.FC<CompassHUDProps> = React.memo(({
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
  isGenealogyActive,
  onOpenGenealogy,
  isMapsOpen,
  activeOverlayCount,
  onOpenMaps,
  isWikiOpen,
  onOpenWikiReader,
  isSearchOpen,
  onOpenSearch,
  isScienceLabOpen,
  onOpenScienceLab,
  isWritingLabOpen,
  onOpenWritingLab,
  showWikiPins,
  onToggleWikiPins,
  performanceTier,
  onChangePerformanceTier,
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

  const handleCopyLink = () => {
    if (!navigator.clipboard) return;
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 1800);
      })
      .catch(() => {});
  };

  const handleToggleEmpires = () =>
    onOpenEmpireExhibit(
      activeEmpireExhibit ? null : event.id === 'pizarro-inca-1532' ? 'inca' : 'aztec'
    );

  /** Opens a panel from the phone-only shortcuts in the Layers popover. */
  const openFromLayers = (open: () => void) => () => {
    setIsLayersOpen(false);
    open();
  };

  return (
    // One flex row holds both cards, so they can never overlap. On phones the toolbar
    // buttons share the width and scroll sideways only below 360 px; on wider screens the brand text truncates.
    <div
      className={`pointer-events-none fixed inset-x-2.5 top-2.5 flex items-start justify-between gap-2 sm:inset-x-3 sm:top-3 md:inset-x-4 md:top-4 ${
        isLayersOpen ? 'z-40' : 'z-30'
      }`}
    >
      {/* Top-Left Brand & Interactive Google-Earth Reset-North Gimbal Compass */}
      <div
        data-topbar="brand"
        className="pointer-events-auto flex shrink-0 items-center gap-1.5 rounded-2xl border border-white/15 bg-[#090F1C]/85 px-2 py-1.5 shadow-xl backdrop-blur-md sm:max-w-[26rem] sm:min-w-0 sm:shrink sm:gap-2.5 sm:px-3 sm:py-2 md:gap-3.5 md:px-4 md:py-2.5"
      >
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
        className="flex min-w-0 flex-col items-end gap-2 max-sm:flex-1 sm:shrink-0"
      >
        <div
          data-topbar="toolbar"
          className="pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto overscroll-x-contain rounded-xl border border-white/15 bg-[#090F1C]/85 p-1 shadow-xl backdrop-blur-md [scrollbar-width:none] max-sm:w-full max-sm:max-w-sm sm:gap-1.5 sm:p-1.5 md:backdrop-blur-xl [&::-webkit-scrollbar]:hidden"
        >
          <ActionPill
            icon="🔍"
            label="Search"
            title={`Search chapters, places, maps, and migrations (${SEARCH_CHORD} or /)`}
            priority="primary"
            isActive={isSearchOpen}
            onClick={onOpenSearch}
          />
          {showSeaLanes && activeShipCount > 0 && (
            <button
              type="button"
              onClick={() => setIsLayersOpen((v) => !v)}
              title="Active documented vessels & expeditions moving in this era"
              className="hidden h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#5CE1E6]/30 bg-[#5CE1E6]/10 px-2.5 text-[10px] font-semibold tracking-wider text-[#5CE1E6] transition hover:bg-[#5CE1E6]/20 min-[1440px]:flex"
            >
              <span>⛵</span>
              <span>
                {activeShipCount} {activeShipCount === 1 ? 'Voyage' : 'Voyages'}
              </span>
            </button>
          )}

          <ActionPill
            icon="🧬"
            label="Genealogy"
            title="Open the Genealogy Explorer: ancient humans, migrations & ancestry"
            priority="primary"
            isActive={isGenealogyActive}
            onClick={onOpenGenealogy}
          />
          <ActionPill
            icon="🗺️"
            label="Maps"
            title="Open Maps & Overlays: basemaps, historical borders & archival maps"
            priority="primary"
            isActive={isMapsOpen || activeOverlayCount > 0}
            badge={activeOverlayCount}
            onClick={onOpenMaps}
          />
          <ActionPill
            icon="📚"
            label="Wiki"
            title="Search and read Wikipedia inside the atlas"
            priority="primary"
            isActive={isWikiOpen}
            onClick={onOpenWikiReader}
          />
          <ActionPill
            icon="🔬"
            label="Labs"
            title="Open the Science Labs: simulate orbits, internet packets, and AI attention"
            priority="primary"
            isActive={isScienceLabOpen}
            onClick={onOpenScienceLab}
          />
          <ActionPill
            icon="📜"
            label="Writing"
            title="Prehistory & Invention of Writing Lab — Ox-Head to A, Clay Tokens & 3.3M-Year Stone Toolkit"
            priority="primary"
            isActive={isWritingLabOpen}
            onClick={onOpenWritingLab}
          />
          <ActionPill
            icon="🏛️"
            label="Empires"
            title="Open Aztec, Inca & Global Systems Museum Exhibits"
            isActive={Boolean(activeEmpireExhibit)}
            className="max-sm:hidden"
            onClick={handleToggleEmpires}
          />
          <ActionPill
            icon="🌕"
            label="Moon"
            title="Open Interactive 3D Moon & Apollo 11 Landing Sites"
            isActive={showMoonViewer}
            className="max-sm:hidden"
            onClick={onToggleMoonViewer}
          />
          <ActionPill
            icon="🎚️"
            label="Layers"
            title="Basemap, routes, empires, and performance settings"
            isActive={isLayersOpen}
            isExpanded={isLayersOpen}
            onClick={() => setIsLayersOpen((v) => !v)}
          />
          <ActionPill
            icon={copiedLink ? '✓' : '🔗'}
            label={copiedLink ? 'Copied' : 'Share'}
            title="Copy shareable link to this chapter & year"
            isActive={copiedLink}
            className="max-sm:hidden"
            onClick={handleCopyLink}
          />
          <ActionPill
            icon="⌖"
            label="Recenter"
            title="Fly camera back to active chapter"
            onClick={onRecenter}
          />
        </div>

        {/* Granular Map Style, Powers, Route Categories, Ships & 3D Terrain Popover */}
        {isLayersOpen ? (
          <div className="pointer-events-auto max-h-[72dvh] w-[min(20rem,calc(100vw-1.25rem))] overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-[#080E1A]/95 p-3.5 text-xs text-[#E8DFCA] shadow-2xl backdrop-blur-xl sm:w-80">
            {/* On phones the top bar has no room for these three buttons */}
            <div className="mb-3 grid grid-cols-3 gap-1.5 sm:hidden">
              {[
                { label: '🏛️ Empires', run: openFromLayers(handleToggleEmpires) },
                { label: '🌕 Moon', run: openFromLayers(onToggleMoonViewer) },
                { label: copiedLink ? '✓ Copied' : '🔗 Share', run: handleCopyLink },
              ].map(({ label, run }) => (
                <button
                  key={label}
                  type="button"
                  onClick={run}
                  className="min-h-11 cursor-pointer rounded-xl border border-white/15 bg-white/5 text-[11px] font-semibold text-white transition hover:bg-white/15"
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Map Visual Style Selector */}
            <div className="mb-2.5">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
                Globe Basemap Style
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl bg-white/5 p-1">
                {BASEMAP_STYLES.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    aria-pressed={mapVisualStyle === style.id}
                    onClick={() => onChangeMapStyle(style.id)}
                    className={`min-h-9 cursor-pointer rounded-lg py-1.5 text-[10.5px] font-semibold transition ${
                      mapVisualStyle === style.id
                        ? 'bg-[#F4C430]/20 text-[#F4C430] ring-1 ring-[#F4C430]/40'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-2.5">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
                Performance Mode
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-white/5 p-1">
                {PERFORMANCE_TIERS.map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    aria-pressed={performanceTier === tier.id}
                    title={tier.hint}
                    onClick={() => onChangePerformanceTier(tier.id)}
                    className={`min-h-9 cursor-pointer rounded-lg py-1.5 text-[10.5px] font-semibold transition ${
                      performanceTier === tier.id
                        ? 'bg-[#34D399]/20 text-[#34D399] ring-1 ring-[#34D399]/40'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[10px] text-white/50">
                {PERFORMANCE_TIERS.find((tier) => tier.id === performanceTier)?.hint}
              </p>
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
              <LayerToggle
                label="Sailing Ships & Sea Lanes"
                hint="Treasure fleets & character voyages"
                activeClass="bg-[#5CE1E6]"
                checked={showSeaLanes}
                onToggle={onToggleSeaLanes}
              />
              <LayerToggle
                label="Wikipedia Map Dots"
                hint="Articles plotted where they happened"
                activeClass="bg-[#E8DFCA]"
                checked={showWikiPins}
                onToggle={onToggleWikiPins}
              />
              <LayerToggle
                label="1494 Tordesillas Division"
                hint="Pin Spain / Portugal hemisphere border"
                activeClass="bg-[#10B981]"
                checked={showTordesillasBorder}
                onToggle={onToggleTordesillasBorder}
              />
              <LayerToggle
                label="Global Wind & Ocean Gyres"
                hint="Trade winds, Volta do Mar & Kuroshio"
                activeClass="bg-[#38BDF8]"
                checked={showWindGyres}
                onToggle={onToggleWindGyres}
              />
              <LayerToggle
                label="3D Map Photo Pins"
                hint="Floating archival images on terrain"
                activeClass="bg-[#F4C430]"
                checked={showGeoPhotoPins}
                onToggle={onToggleGeoPhotoPins}
              />
              <LayerToggle
                label="3D Terrain Relief"
                hint="Turn off for a smoother map on phones"
                activeClass="bg-[#F4C430]"
                checked={terrainEnabled}
                onToggle={onToggleTerrain}
              />
            </div>
          </div>
        ) : (
          <>
            {/* Powers Legend Strip */}
            <div className="pointer-events-auto hidden items-center gap-2.5 rounded-xl border border-white/10 bg-[#090F1C]/78 px-3 py-1.5 text-[10px] text-[#E8DFCA]/85 backdrop-blur-md xl:flex">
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
              className="pointer-events-auto hidden items-center gap-1 rounded-xl border border-white/15 bg-[#090F1C]/82 p-1 text-[11px] text-[#E8DFCA] shadow-lg backdrop-blur-xl md:flex"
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
    </div>
  );
});

CompassHUD.displayName = 'CompassHUD';
