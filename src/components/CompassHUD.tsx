import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { PerformanceTier } from '../hooks/usePerformanceProfile';
import {
  MobileSheetDetent,
  usePhoneViewport,
  useSheetTopInset,
  useSpringSheet,
} from '../hooks/useSpringSheet';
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
import type { VantagePreset } from '../utils/cameraVantage';
import type { ShareOutcome } from '../utils/pwaAndShare';
import { EarthTelemetryPill } from './EarthTelemetryPill';

interface CompassHUDProps {
  event: HistoricalEvent;
  /** Timeline year, negative for BCE */
  selectedYear: number;
  onSelectYear: (year: number) => void;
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
  /** True while the explorer is open or something from it is on the globe */
  isGenealogyActive: boolean;
  onOpenGenealogy: () => void;
  /** True while the reader's own family tree is open or on the globe */
  isPersonalTreeActive: boolean;
  onOpenPersonalGedcom: () => void;
  isEpisodesOpen: boolean;
  onOpenEpisodes: () => void;
  /** True while the "What happened right here?" panel is open */
  isSpotOpen: boolean;
  onToggleSpot: () => void;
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
  /** Camera height above Earth. If omitted, the HUD remembers the last choice itself. */
  vantagePreset?: VantagePreset;
  /** The altitude controls appear only when this is set. */
  onChangeVantagePreset?: (preset: VantagePreset) => void;
  /** Shares the current view. The Share button then says if the link was copied. */
  onShare: () => Promise<ShareOutcome>;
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

/** The non-breaking hyphen keeps "Close‑Up" on one line in the narrow phone selector. */
const VANTAGE_PRESETS: {
  id: VantagePreset;
  icon: string;
  label: string;
  shortLabel: string;
  hint: string;
}[] = [
  { id: 'orbital', icon: '🛰️', label: 'High Orbit', shortLabel: 'High', hint: 'Curved 3D planet' },
  { id: 'regional', icon: '🦅', label: 'Regional', shortLabel: 'Mid', hint: 'Whole region' },
  { id: 'closeup', icon: '⛰️', label: 'Terrain Close‑Up', shortLabel: 'Low', hint: '3D landscape' },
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
  onClick: () => void;
}> = ({
  icon,
  label,
  title,
  isActive = false,
  badge,
  priority = 'secondary',
  isExpanded,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-label={label}
    aria-expanded={isExpanded}
    className={`relative flex h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 text-[11px] font-semibold uppercase tracking-wider transition ${
      isActive
        ? 'border-[#F4C430]/70 bg-[#F4C430]/20 text-[#F4C430]'
        : 'border-white/10 bg-white/5 text-[#E8DFCA] hover:bg-white/15 hover:text-white'
    }`}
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
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors before:absolute before:inset-x-0 before:-inset-y-2.5 ${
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

const CompassNeedle: React.FC<{
  bearing: number;
  pitch: number;
  accent: string;
  className: string;
}> = ({ bearing, pitch, accent, className }) => (
  <svg
    viewBox="0 0 40 40"
    aria-hidden="true"
    className={`transition-transform duration-75 ${className}`}
    style={{
      transform: `rotateX(${Math.min(pitch * 0.65, 45)}deg) rotateZ(${-bearing}deg)`,
    }}
  >
    <circle cx="20" cy="20" r="17" fill="none" stroke="rgba(232,223,202,0.28)" strokeWidth="1" />
    <polygon points="20,4 23.5,20 20,17.5 16.5,20" fill={accent} />
    <polygon points="20,36 23.5,20 20,22.5 16.5,20" fill="rgba(232,223,202,0.5)" />
    <circle cx="20" cy="20" r="2" fill="#FFFFFF" />
  </svg>
);

const PHONE_ICON_BUTTON =
  'flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 text-lg leading-none transition duration-100 active:scale-95 active:bg-white/20';

const PHONE_SECTION_TITLE = 'text-[11px] font-bold uppercase tracking-[0.14em] text-white/65';

const FeatureCard: React.FC<{
  icon: string;
  title: string;
  subtitle: string;
  isActive: boolean;
  badge?: number;
  className?: string;
  onClick: () => void;
}> = ({ icon, title, subtitle, isActive, badge, className = '', onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex min-w-0 cursor-pointer flex-col items-start rounded-2xl border p-3 text-left transition duration-100 active:scale-[0.97] active:bg-white/15 ${
      isActive ? 'border-[#F4C430]/60 bg-[#F4C430]/10' : 'border-white/10 bg-white/[0.04]'
    } ${className}`}
  >
    <span className="flex w-full items-center justify-between">
      <span aria-hidden="true" className="text-2xl leading-none">
        {icon}
      </span>
      {badge ? (
        <span className="rounded-full bg-[#F4C430] px-2 font-mono text-[10px] font-bold text-[#0B101B]">
          {badge} on
        </span>
      ) : null}
    </span>
    <span className="mt-2 text-[13px] font-bold leading-snug text-white">{title}</span>
    <span className="mt-0.5 text-[10px] leading-snug text-[#E8DFCA]/70">{subtitle}</span>
  </button>
);

/**
 * The phone's Explore & Tools sheet. It springs in when mounted and calls `onClosed` after it
 * has sprung out. `children` receives the function that starts closing it.
 */
const PhoneExploreSheet: React.FC<{
  /** `hadFocus` is false if the panel that replaced this sheet already took the focus. */
  onClosed: (hadFocus: boolean) => void;
  children: (close: () => void) => React.ReactNode;
}> = ({ onClosed, children }) => {
  // Here `peek` has no height, so it means closed.
  const [detent, setOwnDetent] = useState<MobileSheetDetent>('peek');
  const frameRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const topInsetPx = useSheetTopInset(frameRef);
  const { sheetRef, handleProps, setDetent, isDragging, backdropOpacity } = useSpringSheet({
    detent,
    onDetentChange: setOwnDetent,
    peekHeight: 0,
    halfRatio: 0.88,
    fullRatio: 0.88,
    topInsetPx,
    scrollRef,
    onRest: (settled) => {
      if (settled === 'peek') onClosed(Boolean(sheetRef.current?.contains(document.activeElement)));
    },
  });
  const close = () => setDetent('peek');

  useEffect(() => {
    setOwnDetent('half');
    sheetRef.current?.focus({ preventScroll: true });
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDetent('peek');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setDetent, sheetRef]);

  // A portal, because the top bar's own layer sits below the story sheet and the timeline.
  return createPortal(
    <div
      ref={frameRef}
      className={`fixed inset-0 z-[45] overflow-hidden pt-[calc(env(safe-area-inset-top)+0.5rem)] ${
        // The globe takes touches again as soon as the sheet starts to leave.
        detent === 'peek' ? 'pointer-events-none' : ''
      }`}
    >
      <div
        aria-hidden="true"
        onClick={close}
        className="absolute inset-0 bg-black transition-opacity duration-300 motion-reduce:transition-none"
        style={{ opacity: backdropOpacity }}
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="Explore and tools"
        tabIndex={-1}
        className="pointer-events-auto absolute inset-x-0 mx-auto flex max-w-lg flex-col overflow-hidden rounded-t-3xl border border-b-0 border-white/15 bg-[#080E1A]/95 text-xs text-[#E8DFCA] shadow-2xl backdrop-blur-2xl select-none focus:outline-none"
      >
        <div
          {...handleProps}
          className={`shrink-0 px-4 pt-2 pb-2 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
          <div
            className={`mx-auto h-[5px] rounded-full transition-all duration-200 ${
              isDragging ? 'w-12 bg-white/70' : 'w-9 bg-white/35'
            }`}
          />
          <div className="mt-1 flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold text-white">Explore</h2>
            <button
              type="button"
              onClick={close}
              aria-label="Close Explore"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-base text-white/80 transition duration-100 active:scale-95 active:bg-white/25"
            >
              ✕
            </button>
          </div>
        </div>
        <div
          ref={scrollRef}
          data-explore-body
          className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-none px-4 pt-1 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]"
        >
          {children(close)}
        </div>
      </div>
    </div>,
    document.body
  );
};

export const CompassHUD: React.FC<CompassHUDProps> = React.memo(({
  event,
  selectedYear,
  onSelectYear,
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
  isPersonalTreeActive,
  onOpenPersonalGedcom,
  isEpisodesOpen,
  onOpenEpisodes,
  isSpotOpen,
  onToggleSpot,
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
  vantagePreset,
  onChangeVantagePreset,
  onShare,
}) => {
  const isPhone = usePhoneViewport();
  const [isLayersOpen, setIsLayersOpen] = useState(false);
  const [isExploreOpen, setIsExploreOpen] = useState(false);
  const [ownVantage, setOwnVantage] = useState<VantagePreset>('orbital');
  const exploreButtonRef = useRef<HTMLButtonElement | null>(null);
  const [shareOutcome, setShareOutcome] = useState<ShareOutcome | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const accent = event.atmosphere.lightAccent;

  const enabledRouteCount = Object.values(routeCategories).filter(Boolean).length;
  const allRoutesEnabled = enabledRouteCount === ROUTE_CATEGORY_ITEMS.length;
  // The same limit as `toggleTilt` on the globe, so the label shows what a press will change.
  const is3DTilted = pitch > 25;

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

  const share = async () => {
    const outcome = await onShare();
    if (outcome === 'shared') return;
    setShareOutcome(outcome);
    window.setTimeout(() => setShareOutcome(null), 1800);
  };

  const vantage = vantagePreset ?? ownVantage;
  const vantageMeta = VANTAGE_PRESETS.find((preset) => preset.id === vantage)!;
  const nextVantage =
    VANTAGE_PRESETS[(VANTAGE_PRESETS.indexOf(vantageMeta) + 1) % VANTAGE_PRESETS.length];
  const changeVantage = (preset: VantagePreset) => {
    setOwnVantage(preset);
    onChangeVantagePreset?.(preset);
  };

  const handleToggleEmpires = () =>
    onOpenEmpireExhibit(
      activeEmpireExhibit ? null : event.id === 'pizarro-inca-1532' ? 'inca' : 'aztec'
    );

  /** The same settings fill the desktop Layers popover and the end of the phone Explore sheet. */
  const layerSettings = (
    <>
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
              className={`min-h-9 cursor-pointer rounded-lg py-1.5 max-md:min-h-11 text-[10.5px] font-semibold transition ${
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
              className={`min-h-9 cursor-pointer rounded-lg py-1.5 max-md:min-h-11 text-[10.5px] font-semibold transition ${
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
                aria-pressed={active}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition max-md:min-h-10 max-md:px-3.5 ${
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
          className="text-[10px] font-semibold uppercase tracking-wider text-[#F4C430] transition hover:text-white max-md:min-h-10 max-md:px-2"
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
              className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-1.5 text-left transition max-md:min-h-11 ${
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
    </>
  );

  if (isPhone) {
    const hasActiveFeature =
      activeOverlayCount > 0 ||
      isGenealogyActive ||
      isPersonalTreeActive ||
      showMoonViewer ||
      activeEmpireExhibit !== null;

    return (
      <div
        className="pointer-events-none fixed inset-x-2.5 top-0 z-30 flex justify-center pt-[max(0.5rem,env(safe-area-inset-top))]"
      >
        <div
          data-topbar="toolbar"
          className="pointer-events-auto flex w-full max-w-md items-center gap-1 rounded-2xl border border-white/15 bg-[#090F1C]/90 p-0.5 text-[#E8DFCA] shadow-xl backdrop-blur-md"
        >
          <button
            type="button"
            data-topbar="brand"
            onClick={onRecenter}
            aria-label={`Fly back to ${event.title}`}
            className="flex h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl pr-1 pl-1.5 text-left transition duration-100 active:scale-[0.98] active:bg-white/10"
          >
            <span className="relative shrink-0" style={{ perspective: '180px' }}>
              <CompassNeedle bearing={bearing} pitch={pitch} accent={accent} className="h-8 w-8" />
              {activeOverlayCount > 0 && (
                <span
                  title={`${activeOverlayCount} map overlays on the globe`}
                  className="absolute -top-1 -right-1.5 min-w-4 rounded-full bg-[#F4C430] px-1 text-center font-mono text-[9px] font-bold text-[#0B101B]"
                >
                  {activeOverlayCount}
                </span>
              )}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[9px] font-bold tracking-wide" style={{ color: accent }}>
                {event.era}
              </span>
              <span className="block truncate text-[11px] font-semibold text-white">
                {event.viceroyalty}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search"
            className={PHONE_ICON_BUTTON}
          >
            🔍
          </button>

          {onChangeVantagePreset && (
            <button
              type="button"
              onClick={() => changeVantage(nextVantage.id)}
              aria-label={`Earth perspective: ${vantageMeta.label}. Switch to ${nextVantage.label}`}
              className={PHONE_ICON_BUTTON}
            >
              {vantageMeta.icon}
            </button>
          )}

          <button
            type="button"
            ref={exploreButtonRef}
            onClick={() => setIsExploreOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={isExploreOpen}
            className="relative flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#F4C430]/45 bg-[#F4C430]/15 px-3 text-[12px] font-bold text-[#F4C430] transition duration-100 active:scale-95 active:bg-[#F4C430]/30"
          >
            <span aria-hidden="true">☰</span>
            Explore
            {hasActiveFeature && (
              <span
                data-active-dot
                className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[#5CE1E6] shadow-[0_0_6px_#5CE1E6]"
              />
            )}
          </button>
        </div>

        {isExploreOpen && (
          <PhoneExploreSheet
            onClosed={(hadFocus) => {
              setIsExploreOpen(false);
              if (hadFocus) exploreButtonRef.current?.focus({ preventScroll: true });
            }}
          >
            {(close) => {
              const openPanel = (open: () => void) => () => {
                close();
                open();
              };
              return (
                <div className="space-y-5">
                  <section>
                    <h3 className={`mb-1.5 ${PHONE_SECTION_TITLE}`}>
                      👥 Earth Population, Sea Level &amp; CO₂
                    </h3>
                    <EarthTelemetryPill
                      year={selectedYear}
                      onSelectYear={onSelectYear}
                      className="min-h-11 w-full justify-center"
                    />
                  </section>

                  <section>
                    <div className="flex items-center justify-between">
                      <h3 className={PHONE_SECTION_TITLE}>Earth Perspective</h3>
                      <button
                        type="button"
                        onClick={onResetNorth}
                        className="min-h-10 cursor-pointer px-2 text-[11px] font-semibold text-[#F4C430] active:text-white"
                      >
                        Face north
                      </button>
                    </div>
                    {onChangeVantagePreset && (
                      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-white/5 p-1">
                        {VANTAGE_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            aria-pressed={vantage === preset.id}
                            onClick={() => {
                              // Closes so the move is visible right away.
                              changeVantage(preset.id);
                              close();
                            }}
                            className={`flex min-w-0 cursor-pointer flex-col items-center rounded-xl px-1 py-2 text-center transition duration-100 active:scale-[0.97] ${
                              vantage === preset.id
                                ? 'bg-[#F4C430]/20 text-[#F4C430] ring-1 ring-[#F4C430]/50'
                                : 'text-white/85 active:bg-white/10'
                            }`}
                          >
                            <span aria-hidden="true" className="text-xl leading-none">
                              {preset.icon}
                            </span>
                            <span className="mt-1 text-[11px] font-bold">{preset.label}</span>
                            <span className="text-[9px] opacity-70">{preset.hint}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="grid grid-cols-2 gap-2">
                    <FeatureCard
                      icon="🎬"
                      title="Guided Documentary Episodes"
                      subtitle="9 narrated journeys that fly you from chapter to chapter"
                      isActive={isEpisodesOpen}
                      className="col-span-2"
                      onClick={openPanel(onOpenEpisodes)}
                    />
                    <FeatureCard
                      icon="📍"
                      title="What Happened Right Here?"
                      subtitle="Tap any spot for its whole history"
                      isActive={isSpotOpen}
                      onClick={openPanel(onToggleSpot)}
                    />
                    <FeatureCard
                      icon="📂"
                      title="My Family Tree (.ged)"
                      subtitle="Map your ancestors. The file stays on this device"
                      isActive={isPersonalTreeActive}
                      onClick={openPanel(onOpenPersonalGedcom)}
                    />
                    <FeatureCard
                      icon="🗺️"
                      title="Maps & Ice Age"
                      subtitle="Historical borders and archival maps"
                      isActive={isMapsOpen || activeOverlayCount > 0}
                      badge={activeOverlayCount}
                      onClick={openPanel(onOpenMaps)}
                    />
                    <FeatureCard
                      icon="🧬"
                      title="Genealogy & DNA"
                      subtitle="Ancient humans, dynasties, and migrations"
                      isActive={isGenealogyActive}
                      onClick={openPanel(onOpenGenealogy)}
                    />
                    <FeatureCard
                      icon="📜"
                      title="Writing & Prehistory Lab"
                      subtitle="Alphabets, clay tokens, stone tools"
                      isActive={isWritingLabOpen}
                      onClick={openPanel(onOpenWritingLab)}
                    />
                    <FeatureCard
                      icon="🔬"
                      title="Modern Science Labs"
                      subtitle="Orbits, the internet, and AI"
                      isActive={isScienceLabOpen}
                      onClick={openPanel(onOpenScienceLab)}
                    />
                    <FeatureCard
                      icon="📚"
                      title="Wikipedia Archive"
                      subtitle="Search and read articles here"
                      isActive={isWikiOpen}
                      onClick={openPanel(onOpenWikiReader)}
                    />
                    <div className="flex flex-col gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5">
                      {[
                        {
                          label: '🏛️ Aztec',
                          isActive: activeEmpireExhibit === 'aztec',
                          open: () => onOpenEmpireExhibit('aztec'),
                        },
                        {
                          label: '⛰️ Inca',
                          isActive: activeEmpireExhibit === 'inca',
                          open: () => onOpenEmpireExhibit('inca'),
                        },
                        { label: '🌕 Moon', isActive: showMoonViewer, open: onToggleMoonViewer },
                      ].map(({ label, isActive, open }) => (
                        <button
                          key={label}
                          type="button"
                          aria-pressed={isActive}
                          onClick={openPanel(open)}
                          className={`min-h-10 flex-1 cursor-pointer rounded-xl border px-3 text-left text-[12px] font-bold transition duration-100 active:scale-[0.97] active:bg-white/20 ${
                            isActive
                              ? 'border-[#F4C430]/60 bg-[#F4C430]/15 text-[#F4C430]'
                              : 'border-white/10 bg-white/5 text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </section>

                  <button
                    type="button"
                    onClick={share}
                    className="min-h-12 w-full cursor-pointer rounded-2xl border border-[#5CE1E6]/50 bg-[#5CE1E6]/15 text-sm font-bold text-[#CFF6F8] transition duration-100 active:scale-[0.98] active:bg-[#5CE1E6]/30"
                  >
                    {shareOutcome === 'copied'
                      ? '✓ Link Copied'
                      : shareOutcome === 'failed'
                      ? 'Couldn’t Copy the Link'
                      : '📤 Share This Era'}
                  </button>

                  <section>
                    <h3 className={`mb-2 ${PHONE_SECTION_TITLE}`}>Map Style & Layers</h3>
                    {layerSettings}
                  </section>
                </div>
              );
            }}
          </PhoneExploreSheet>
        )}
      </div>
    );
  }

  return (
    // One flex row holds both cards, so they can never overlap. The brand text truncates.
    <div
      className={`pointer-events-none fixed inset-x-4 top-4 flex items-start justify-between gap-2 ${
        isLayersOpen ? 'z-40' : 'z-30'
      }`}
    >
      {/* Top-Left Brand & Interactive Google-Earth Reset-North Gimbal Compass */}
      <div
        data-topbar="brand"
        className="pointer-events-auto flex max-w-[26rem] min-w-0 items-center gap-3.5 rounded-2xl border border-white/15 bg-[#090F1C]/85 px-4 py-2.5 shadow-xl backdrop-blur-md"
      >
        <button
          type="button"
          onClick={onResetNorth}
          className="relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/[0.04] transition hover:scale-105 hover:border-[#F4C430]/70"
          style={{ perspective: '180px' }}
          title={`Bearing: ${Math.round(bearing)}° · Pitch: ${Math.round(
            pitch
          )}° — Click to Reset North`}
          aria-label="Reset camera North"
        >
          <CompassNeedle bearing={bearing} pitch={pitch} accent={accent} className="h-9 w-9" />
          <span className="pointer-events-none absolute -top-1 text-[8px] font-bold tracking-widest text-white/75">
            N
          </span>
        </button>

        <div className="min-w-0 text-xs leading-tight">
          <div className="flex items-center gap-2">
            <span className="truncate font-serif text-sm font-bold tracking-wider text-white">
              ATLAS OF ERAS
            </span>
            <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/80">
              {zoom.toFixed(1)}x
            </span>
          </div>
          <p className="mt-0.5 truncate text-[10px] text-[#E8DFCA]/75">
            {event.viceroyalty}
          </p>
        </div>
      </div>

      {/* Top-Right Fleet Counter, Layers Popover & Google Earth 3D Camera Controls */}
      <div
        ref={popoverRef}
        className="flex shrink-0 flex-col items-end gap-2"
      >
        <div
          data-topbar="toolbar"
          className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto overscroll-x-contain rounded-xl border border-white/15 bg-[#090F1C]/85 p-1.5 shadow-xl backdrop-blur-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
            icon="🎬"
            label="Episodes"
            title="Play a guided documentary episode"
            isActive={isEpisodesOpen}
            onClick={onOpenEpisodes}
          />
          <ActionPill
            icon="📍"
            label="Spot"
            title="What happened right here? Click any spot on the globe, or Shift+click at any time"
            isActive={isSpotOpen}
            onClick={onToggleSpot}
          />
          <ActionPill
            icon="🧬"
            label="Genealogy"
            title="Open the Genealogy Explorer: ancient humans, migrations, dynasties & ancient DNA"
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
            onClick={handleToggleEmpires}
          />
          <ActionPill
            icon="🌕"
            label="Moon"
            title="Open Interactive 3D Moon & Apollo 11 Landing Sites"
            isActive={showMoonViewer}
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
            icon={shareOutcome === 'copied' ? '✓' : shareOutcome === 'failed' ? '✕' : '🔗'}
            label={shareOutcome === 'copied' ? 'Copied' : shareOutcome === 'failed' ? 'Failed' : 'Share'}
            title="Copy shareable link to this chapter & year"
            isActive={shareOutcome === 'copied'}
            onClick={share}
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
          <div className="pointer-events-auto max-h-[72dvh] w-80 overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-[#080E1A]/95 p-3.5 text-xs text-[#E8DFCA] shadow-2xl backdrop-blur-xl">
            {layerSettings}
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

            {/* Google Earth 3D Navigation Gizmo Pod, with the telemetry below it, or beside it
                where the story drawer leaves room */}
            <div className="flex flex-col items-end gap-2 xl:flex-row-reverse xl:items-center">
              <div
                className="pointer-events-auto flex items-center gap-1 rounded-xl border border-white/15 bg-[#090F1C]/82 p-1 text-[11px] text-[#E8DFCA] shadow-lg backdrop-blur-xl"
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
                {onChangeVantagePreset && (
                  <>
                    <span className="mx-0.5 h-4 w-px bg-white/15" />
                    <div role="group" aria-label="Earth perspective" className="flex gap-0.5">
                      {VANTAGE_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          aria-pressed={vantage === preset.id}
                          aria-label={preset.label}
                          title={`${preset.label}: ${preset.hint}`}
                          onClick={() => changeVantage(preset.id)}
                          className={`flex items-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-bold transition ${
                            vantage === preset.id
                              ? 'bg-[#F4C430]/20 text-[#F4C430]'
                              : 'text-white/75 hover:bg-white/15 hover:text-white'
                          }`}
                        >
                          <span aria-hidden="true">{preset.icon}</span>
                          {/* Narrow windows have no room beside the story drawer */}
                          <span className="hidden lg:inline">{preset.shortLabel}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              <EarthTelemetryPill
                year={selectedYear}
                onSelectYear={onSelectYear}
                className="!min-h-8"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
});

CompassHUD.displayName = 'CompassHUD';
