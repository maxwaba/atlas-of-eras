import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ColonialPower,
  HistoricalEvent,
  POWER_META,
  ROUTE_CORRIDORS,
  WikiLinkRef,
} from '../data/timelineData';
import { ArchivalImage, getChapterGallery } from '../data/historicalImagery';
import {
  CHAPTER_SCALE_ANCHORS,
  HISTORICAL_GLOSSARY,
  THEN_VS_NOW_BY_CHAPTER,
} from '../data/educationalData';
import { resolveRouteShipClassInfo } from '../three/Fleet3DRenderer';
import { ArchivalImageFrame } from './ArchivalImageFrame';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { SimultaneousWorldPanel } from './SimultaneousWorldPanel';
import type { ActiveScienceLabTab } from './ModernSystemsLabModal';
import type { ActiveWritingLabTab } from './WritingAndPrehistoryModal';
import type { SpanishAmericasWikiEntry } from '../data/spanishAmericasWikiArchive';
import { useDraggableWindow } from '../hooks/useDraggableWindow';
import { useNarration } from '../hooks/useNarration';
import { getChapterScienceLab, getChapterWritingLab } from '../utils/chapterScienceLab';
import {
  OpenWikiSlug,
  WikiRichText,
  encodeWikiSlug,
  normalizeWikiSlug,
  segmentWikiText,
  wikiArticleUrl,
} from '../utils/wikiAutoLinker';

interface StoryDrawerProps {
  event: HistoricalEvent;
  events: HistoricalEvent[];
  wikiArchive: SpanishAmericasWikiEntry[];
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onRecenter: () => void;
  onFocusRoute: (routeId: string) => void;
  /** Opens the in-app Wikipedia reader */
  onOpenWikiSlug: OpenWikiSlug;
  /** Receives an index into `events`. */
  onSelectChapterIndex: (index: number) => void;
  onSelectWikiEntry: (entry: SpanishAmericasWikiEntry) => void;
  /** A sideways swipe on the collapsed phone drawer calls these. */
  onStepPrev?: () => void;
  onStepNext?: () => void;
  onOpenScienceLab?: (tab: ActiveScienceLabTab) => void;
  onOpenWritingLab?: (tab: ActiveWritingLabTab) => void;
}

interface WikiSummary {
  title: string;
  extract: string;
  thumbnail?: { source: string };
  content_urls?: { desktop?: { page?: string } };
}

type DrawerTab = 'narrative' | 'gallery' | 'sources' | 'wiki' | 'video';
type Perspective = 'spanish' | 'counter';

const SWIPE_MIN_PX = 56;
/** How much farther sideways than vertically a touch must travel to count as a swipe. */
const SWIPE_RATIO = 1.8;

interface LabCardCopy {
  icon: string;
  title: string;
  detail: string;
}

const SCIENCE_LAB_CARDS: Record<ActiveScienceLabTab, LabCardCopy> = {
  space: {
    icon: '🚀',
    title: 'Fly the orbits yourself',
    detail: 'Set the burn for Sputnik 1, Vostok 1, Apollo 11, and Voyager.',
  },
  internet: {
    icon: '🌐',
    title: 'Cut a cable, watch packets reroute',
    detail: 'Break links on ARPANET and the undersea fiber network.',
  },
  ai: {
    icon: '🧠',
    title: 'See what a Transformer attends to',
    detail: 'Explore self-attention, next-word odds, and scaling laws.',
  },
};

const WRITING_LAB_CARDS: Record<ActiveWritingLabTab, LabCardCopy> = {
  alphabet: {
    icon: '🐂',
    title: 'Watch an ox head become the letter A',
    detail: 'Follow 23 letters from Egyptian signs to Roman capitals, then write your name.',
  },
  cradles: {
    icon: '🏺',
    title: 'Turn clay tokens into writing',
    detail: 'Seal a token envelope, solve rebus puzzles, and compare early scripts.',
  },
  'stone-age': {
    icon: '🪨',
    title: 'Strike the first stone tools',
    detail: 'Knap 3.3 million years of toolkits and compare the brains behind them.',
  },
};

/** Tailwind needs each class name in full. */
const LAB_CARD_TONES = {
  cyan: {
    card: 'border-[#5CE1E6]/40 from-[#5CE1E6]/[0.16] to-[#F4C430]/[0.08] hover:border-[#5CE1E6]/80',
    text: 'text-[#5CE1E6]',
  },
  amber: {
    card: 'border-[#E0A458]/45 from-[#E0A458]/[0.2] to-[#5CE1E6]/[0.06] hover:border-[#E0A458]/90',
    text: 'text-[#F0BC78]',
  },
};

const LabCard: React.FC<{
  kicker: string;
  copy: LabCardCopy;
  tone: keyof typeof LAB_CARD_TONES;
  onClick: () => void;
}> = ({ kicker, copy, tone, onClick }) => (
  <button
    type="button"
    data-lab-card={tone}
    onClick={onClick}
    className={`group flex w-full cursor-pointer items-center gap-3 rounded-xl border bg-gradient-to-r px-3 py-2.5 text-left transition ${LAB_CARD_TONES[tone].card}`}
  >
    <span aria-hidden="true" className="text-xl leading-none">
      {copy.icon}
    </span>
    <span className="min-w-0 flex-1">
      <span
        className={`block text-[10px] font-bold uppercase tracking-[0.12em] ${LAB_CARD_TONES[tone].text}`}
      >
        {kicker}
      </span>
      <span className="block font-serif text-[13px] font-bold leading-snug text-white">
        {copy.title}
      </span>
      <span className="block text-[11px] leading-snug text-[#E8DFCA]/75">{copy.detail}</span>
    </span>
    <span
      aria-hidden="true"
      className={`shrink-0 transition-transform group-hover:translate-x-0.5 ${LAB_CARD_TONES[tone].text}`}
    >
      →
    </span>
  </button>
);

/** Most links to show when a chapter has no curated `relatedWiki` list */
const MAX_DERIVED_WIKI_LINKS = 6;

/** The chapter's own article first, then its curated links or the articles its summary mentions. */
function getChapterWikiLinks(event: HistoricalEvent): WikiLinkRef[] {
  const { wikiSlug, relatedWiki } = event.assets;
  const related: WikiLinkRef[] =
    relatedWiki ??
    segmentWikiText(event.summary, { excludeSlug: wikiSlug })
      .flatMap((seg) =>
        seg.kind === 'wiki'
          ? [{ slug: seg.slug, title: normalizeWikiSlug(seg.slug).replace(/_/g, ' ') }]
          : []
      )
      .slice(0, MAX_DERIVED_WIKI_LINKS);
  const primarySlug = normalizeWikiSlug(wikiSlug);
  return [
    { slug: wikiSlug, title: primarySlug.replace(/_/g, ' ') },
    ...related.filter((link) => normalizeWikiSlug(link.slug) !== primarySlug),
  ];
}

const WikiLinkStrip: React.FC<{
  links: WikiLinkRef[];
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ links, onOpenWikiSlug }) => (
  <div>
    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5CE1E6]">
      📚 Wikipedia Deep-Dive Links
    </p>
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {links.map((link, i) => (
        <span
          key={link.slug}
          className={`inline-flex max-w-full items-stretch overflow-hidden rounded-full border text-[11px] font-semibold ${
            i === 0
              ? 'border-[#5CE1E6]/60 bg-[#5CE1E6]/15 text-[#CFF6F8]'
              : 'border-white/15 bg-white/5 text-[#E8DFCA]'
          }`}
        >
          <a
            href={wikiArticleUrl(link.slug)}
            target="_blank"
            rel="noopener noreferrer"
            title={`Read “${link.title}” in the atlas (Ctrl/Cmd-click opens Wikipedia)`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              onOpenWikiSlug(link.slug, link.title);
            }}
            className="min-w-0 truncate py-1.5 pr-1.5 pl-3 transition hover:bg-white/10 hover:text-white"
          >
            {link.title}
          </a>
          <a
            href={wikiArticleUrl(link.slug)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${link.title} on Wikipedia in a new tab`}
            title="Open on Wikipedia in a new tab"
            className="shrink-0 border-l border-white/10 py-1.5 pr-2.5 pl-2 text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            ↗
          </a>
        </span>
      ))}
    </div>
  </div>
);

function getPrimaryPerspectiveLabel(power: ColonialPower): string {
  switch (power) {
    case 'spain':
      return 'Spanish / Crown';
    case 'portugal':
      return 'Portuguese / Crown';
    case 'britain':
      return 'British / Imperial';
    case 'france':
      return 'French / Primary';
    case 'netherlands':
      return 'Dutch / VOC-WIC';
    case 'germany':
      return 'German / Primary';
    case 'usa':
      return 'U.S. / Primary';
    case 'ussr':
      return 'Soviet / Primary';
    case 'world':
      return 'Historical / Primary';
  }
}

function getCounterPerspectiveLabel(power: ColonialPower): string {
  return power === 'world' ? 'Another perspective' : 'Indigenous / Counter';
}

export const StoryDrawer: React.FC<StoryDrawerProps> = React.memo(
  ({
    event,
    events,
    wikiArchive,
    isCollapsed,
    onToggleCollapse,
    onRecenter,
    onFocusRoute,
    onOpenWikiSlug,
    onSelectChapterIndex,
    onSelectWikiEntry,
    onStepPrev,
    onStepNext,
    onOpenScienceLab,
    onOpenWritingLab,
  }) => {
    const [activeTab, setActiveTab] = useState<DrawerTab>('narrative');
    const [perspective, setPerspective] = useState<Perspective>('spanish');
    const [compareSourcesMode, setCompareSourcesMode] = useState(false);
    const [heroImgIdx, setHeroImgIdx] = useState(0);
    const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
    const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
    const {
      panelStyle: drawerDragStyle,
      dragHandleProps: drawerDragProps,
      isDragging: isDrawerDragging,
      hasMoved: drawerHasMoved,
      resetPosition: resetDrawerPos,
    } = useDraggableWindow();
    const narration = useNarration(
      `${event.yearDisplay}. ${event.title}. ${event.summary}`,
      `${event.id}|${isCollapsed}`
    );
    const scienceLab = getChapterScienceLab(event.id);
    const writingLab = getChapterWritingLab(event.id);
    const tabBodyRef = useRef<HTMLDivElement | null>(null);
    const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

    const [wikiData, setWikiData] = useState<WikiSummary | null>(null);
    const [wikiLoading, setWikiLoading] = useState(false);
    const [wikiError, setWikiError] = useState<string | null>(null);

    const accent = event.atmosphere.lightAccent;
    const powerMeta = POWER_META[event.power];
    const vessels = event.routes.filter((r) => Boolean(r.vessel));

    const rawGallery = getChapterGallery(event.id);
    const gallery: ArchivalImage[] = rawGallery.filter(
      (img) => !failedUrls[img.url]
    );
    const scaleAnchor = CHAPTER_SCALE_ANCHORS[event.id] ?? null;
    const thenVsNowPairs = THEN_VS_NOW_BY_CHAPTER[event.id] ?? [];
    const wikiLinks = useMemo(() => getChapterWikiLinks(event), [event]);
    const isWikiTabOpen = activeTab === 'wiki';
    const primaryLabel =
      event.assets.spanishSource.perspectiveLabel ??
      getPrimaryPerspectiveLabel(event.power);
    const counterLabel =
      event.assets.indigenousOrCounterSource.perspectiveLabel ??
      getCounterPerspectiveLabel(event.power);

    // Start each chapter at its first image and the top of its text.
    useEffect(() => {
      setHeroImgIdx(0);
      setLightboxIdx(null);
      if (tabBodyRef.current) tabBodyRef.current.scrollTop = 0;
    }, [event.id]);

    // Lightbox keyboard navigation (Left / Right / Escape)
    useEffect(() => {
      if (lightboxIdx === null || gallery.length === 0) return;
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          setLightboxIdx(null);
        } else if (e.key === 'ArrowRight') {
          e.stopPropagation();
          setLightboxIdx((prev) =>
            prev === null ? 0 : (prev + 1) % gallery.length
          );
        } else if (e.key === 'ArrowLeft') {
          e.stopPropagation();
          setLightboxIdx((prev) =>
            prev === null ? 0 : (prev - 1 + gallery.length) % gallery.length
          );
        }
      };
      window.addEventListener('keydown', onKey, { capture: true });
      return () =>
        window.removeEventListener('keydown', onKey, { capture: true });
    }, [lightboxIdx, gallery.length]);

    useEffect(() => {
      if (!isWikiTabOpen) return;
      const controller = new AbortController();
      setWikiLoading(true);
      setWikiError(null);
      setWikiData(null);

      const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeWikiSlug(
        event.assets.wikiSlug
      )}`;

      fetch(url, { signal: controller.signal })
        .then((res) => {
          if (!res.ok) throw new Error('Wikipedia entry unavailable');
          return res.json();
        })
        .then((data: WikiSummary) => {
          setWikiData(data);
          setWikiLoading(false);
        })
        .catch((err) => {
          if (err.name === 'AbortError') return;
          setWikiError('Could not load live Wikipedia summary.');
          setWikiLoading(false);
        });

      return () => controller.abort();
    }, [event.assets.wikiSlug, isWikiTabOpen]);

    const safeHeroIdx =
      gallery.length > 0 ? Math.min(heroImgIdx, gallery.length - 1) : 0;
    const activeHeroImage = gallery[safeHeroIdx] ?? null;

    const handleImgError = (url: string) => {
      setFailedUrls((prev) => ({ ...prev, [url]: true }));
    };

    const handleSwipeStart = (e: React.TouchEvent) => {
      const canSwipe = isCollapsed && window.innerWidth < 768 && e.touches.length === 1;
      swipeStartRef.current = canSwipe
        ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
        : null;
    };

    const handleSwipeEnd = (e: React.TouchEvent) => {
      const start = swipeStartRef.current;
      swipeStartRef.current = null;
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      if (Math.abs(dx) <= SWIPE_MIN_PX || Math.abs(dx) <= Math.abs(dy) * SWIPE_RATIO) return;
      // Without this, a swipe that ends on the title could also count as a tap on it.
      if (e.cancelable) e.preventDefault();
      if (dx < 0) onStepNext?.();
      else onStepPrev?.();
    };

    const activeQuote =
      perspective === 'spanish'
        ? event.assets.spanishSource
        : event.assets.indigenousOrCounterSource;

    const youtubeWatchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(
      event.assets.youtubeId
    )}`;

    const tabs: { id: DrawerTab; label: string }[] = [
      { id: 'narrative', label: 'Story' },
      { id: 'gallery', label: `Images (${gallery.length})` },
      { id: 'sources', label: 'Quotes' },
      { id: 'wiki', label: 'Wiki' },
      { id: 'video', label: 'Video' },
    ];

    return (
      <>
        <aside
          data-draggable-panel
          style={drawerDragStyle}
          className={`pointer-events-auto fixed inset-x-2.5 bottom-[calc(var(--timeline-height,11rem)+env(safe-area-inset-bottom)+0.9rem)] z-30 sm:inset-x-3 md:inset-x-auto md:top-[5.25rem] md:bottom-auto md:left-4 md:flex md:max-h-[calc(100dvh-var(--timeline-height,13rem)-6.75rem)] md:w-[430px] md:flex-col lg:w-[465px] ${
            isDrawerDragging ? 'transition-none' : 'transition-all duration-500'
          } ${
            isCollapsed
              ? 'md:-translate-x-[calc(100%-3.25rem)]'
              : 'md:translate-x-0'
          }`}
        >
          <div
            className="relative flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-[#080E1A]/92 text-[#E8DFCA] shadow-2xl backdrop-blur-md md:backdrop-blur-xl"
            style={{ borderColor: `${accent}44` }}
          >
            {/* Draggable Window Grip Bar (Desktop only so phones keep maximum globe view) */}
            <div
              {...drawerDragProps}
              className={`hidden items-center justify-between border-b border-white/10 bg-white/[0.03] px-3.5 py-1.5 select-none md:flex ${
                isDrawerDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-white/45">
                <span className="tracking-tighter text-white/60">⋮⋮</span>
                <span>Drag Window</span>
              </span>
              {drawerHasMoved && (
                <button
                  type="button"
                  onClick={resetDrawerPos}
                  className="cursor-pointer rounded bg-white/10 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold uppercase text-[#F4C430] hover:bg-white/20"
                  title="Snap window back to default position"
                >
                  ↺ Dock
                </button>
              )}
            </div>

            {/* Header. On phones, a sideways swipe on the collapsed drawer changes the chapter. */}
            <div
              data-story-header
              onTouchStart={handleSwipeStart}
              onTouchEnd={handleSwipeEnd}
              onTouchCancel={() => {
                swipeStartRef.current = null;
              }}
              className={`flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3 md:p-4 ${
                isCollapsed ? 'max-md:touch-pan-y' : ''
              }`}
            >
              <button
                type="button"
                onClick={onRecenter}
                title="Click to fly camera to this chapter's 3D vantage point"
                className="group min-w-0 flex-1 text-left focus:outline-none"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider"
                    style={{
                      borderColor: `${powerMeta.color}55`,
                      backgroundColor: `${powerMeta.color}1A`,
                      color: powerMeta.color,
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: powerMeta.color }}
                    />
                    {powerMeta.shortLabel}
                  </span>
                  <span
                    className="truncate text-[10px] font-semibold uppercase tracking-[0.16em]"
                    style={{ color: accent }}
                  >
                    Ch. {event.chapterNumber} · {event.region} ⌖
                  </span>
                </div>

                <h2
                  className={`mt-1 font-serif font-bold leading-snug text-white transition group-hover:text-[#F4C430] ${
                    isCollapsed
                      ? 'truncate text-sm md:whitespace-normal md:text-lg'
                      : 'text-base md:text-lg'
                  }`}
                >
                  {event.title}
                </h2>
              </button>

              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-expanded={!isCollapsed}
                  className="min-h-9 cursor-pointer rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-white/80 transition hover:bg-white/15 hover:text-white md:min-h-0 md:px-2.5"
                  aria-label={
                    isCollapsed ? 'Expand story drawer' : 'Collapse story drawer'
                  }
                >
                  <span className="md:hidden">
                    {isCollapsed ? '▲ Story' : '▼ Hide'}
                  </span>
                  <span className="hidden md:inline">
                    {isCollapsed ? '→' : '←'}
                  </span>
                </button>
                {narration.isSupported && !isCollapsed && (
                  <button
                    type="button"
                    onClick={narration.toggle}
                    aria-pressed={narration.isSpeaking}
                    title={
                      narration.isSpeaking ? 'Stop reading aloud' : 'Read this chapter aloud'
                    }
                    className={`min-h-9 cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition md:min-h-0 ${
                      narration.isSpeaking
                        ? 'border-[#F4C430]/70 bg-[#F4C430]/20 text-[#F4C430]'
                        : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    {narration.isSpeaking ? '⏹ Stop' : '🔊 Listen'}
                  </button>
                )}
              </div>
            </div>

            {/* 5-Tab Bar */}
            <div
              className={`grid-cols-5 border-b border-white/10 bg-white/[0.02] text-[10px] font-semibold uppercase tracking-wider ${
                isCollapsed ? 'hidden md:grid' : 'grid'
              }`}
            >
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className="py-2.5 transition-colors"
                  style={{
                    color:
                      activeTab === tab.id ? accent : 'rgba(232,223,202,0.55)',
                    borderBottom:
                      activeTab === tab.id
                        ? `2px solid ${accent}`
                        : '2px solid transparent',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Body */}
            <div
              ref={tabBodyRef}
              data-tooltip-bounds
              className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-3.5 text-sm leading-relaxed max-h-[42dvh] md:max-h-none md:p-4 ${
                isCollapsed ? 'hidden md:block' : 'block'
              }`}
            >
              {activeTab === 'narrative' && (
                <div className="space-y-3.5">
                  {/* Archival Hero Image + Interactive Reference Filmstrip */}
                  {activeHeroImage && (
                    <div className="space-y-2">
                      <div className="group relative h-44 w-full overflow-hidden rounded-xl border border-white/15 bg-[#060B15] shadow-lg md:h-48">
                        <ArchivalImageFrame
                          src={activeHeroImage.url}
                          alt={activeHeroImage.title}
                          onError={() => handleImgError(activeHeroImage.url)}
                          onClick={() => setLightboxIdx(safeHeroIdx)}
                          className="h-full w-full cursor-zoom-in"
                          imgClassName="group-hover:scale-[1.03]"
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] bg-gradient-to-t from-black/92 via-black/55 to-transparent px-3 pt-6 pb-1.5">
                          <p className="truncate font-serif text-xs font-bold text-white">
                            {activeHeroImage.title}
                          </p>
                          <p className="truncate text-[10.5px] text-[#E8DFCA]/80">
                            {activeHeroImage.caption}
                          </p>
                        </div>

                        {/* Top-right Lightbox Expand & Counter */}
                        <button
                          type="button"
                          onClick={() => setLightboxIdx(safeHeroIdx)}
                          className="absolute top-2 right-2 z-[3] rounded-md border border-white/20 bg-black/65 px-2 py-0.5 font-mono text-[10px] text-white/90 backdrop-blur-md transition hover:bg-black/90"
                          title="Open full-screen archival lightbox"
                        >
                          {safeHeroIdx + 1}/{gallery.length} ⤢
                        </button>

                        {gallery.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setHeroImgIdx(
                                  (safeHeroIdx - 1 + gallery.length) %
                                    gallery.length
                                );
                              }}
                              className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full border border-white/20 bg-black/60 px-2 py-0.5 text-xs text-white opacity-0 backdrop-blur-md transition group-hover:opacity-100 hover:bg-black/85"
                              aria-label="Previous archival image"
                            >
                              ‹
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setHeroImgIdx(
                                  (safeHeroIdx + 1) % gallery.length
                                );
                              }}
                              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full border border-white/20 bg-black/60 px-2 py-0.5 text-xs text-white opacity-0 backdrop-blur-md transition group-hover:opacity-100 hover:bg-black/85"
                              aria-label="Next archival image"
                            >
                              ›
                            </button>
                          </>
                        )}
                      </div>

                      {/* Thumbnail Filmstrip */}
                      {gallery.length > 1 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                          {gallery.map((img, i) => (
                            <button
                              key={img.url}
                              type="button"
                              onClick={() => setHeroImgIdx(i)}
                              onDoubleClick={() => setLightboxIdx(i)}
                              title={`${img.title} — Click to preview, double-click to enlarge`}
                              className={`relative h-11 w-14 shrink-0 overflow-hidden rounded-lg border transition ${
                                i === safeHeroIdx
                                  ? 'border-[#F4C430] ring-1 ring-[#F4C430]/70 opacity-100'
                                  : 'border-white/10 opacity-55 hover:opacity-90'
                              }`}
                            >
                              <img
                                src={img.url}
                                alt={img.title}
                                loading="lazy"
                                onError={() => handleImgError(img.url)}
                                className="h-full w-full object-cover object-top"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {scienceLab && onOpenScienceLab && (
                    <LabCard
                      kicker="🔬 Interactive Science Lab"
                      copy={SCIENCE_LAB_CARDS[scienceLab]}
                      tone="cyan"
                      onClick={() => onOpenScienceLab(scienceLab)}
                    />
                  )}

                  {writingLab && onOpenWritingLab && (
                    <LabCard
                      kicker="📜 Writing & Prehistory Lab"
                      copy={WRITING_LAB_CARDS[writingLab]}
                      tone="amber"
                      onClick={() => onOpenWritingLab(writingLab)}
                    />
                  )}

                  {/* Museum Scale Anchor Plaque */}
                  {scaleAnchor && (
                    <div
                      className="rounded-xl border bg-white/[0.03] px-3 py-2"
                      style={{ borderColor: `${scaleAnchor.accent}55` }}
                    >
                      <p
                        className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em]"
                        style={{ color: scaleAnchor.accent }}
                      >
                        📏 Scale &amp; Context · {scaleAnchor.headline}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#E8DFCA]/85">
                        {scaleAnchor.comparison}
                      </p>
                    </div>
                  )}

                  <p className="text-[13px] leading-relaxed text-[#E8DFCA]/90 md:text-sm">
                    <WikiRichText
                      text={event.summary}
                      onOpenWikiSlug={onOpenWikiSlug}
                      glossaryTerms={HISTORICAL_GLOSSARY}
                    />
                  </p>

                  <WikiLinkStrip links={wikiLinks} onOpenWikiSlug={onOpenWikiSlug} />

                  {/* Interactive Then vs. Now Curtain Comparison Slider */}
                  {thenVsNowPairs.length > 0 && (
                    <BeforeAfterSlider {...thenVsNowPairs[0]} />
                  )}

                  {/* Interactive Click-to-Fly Voyages, Explorers & Cargo Manifest */}
                  {vessels.length > 0 && (
                    <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#5CE1E6]">
                          ⛵ Explorers, Routes & Cargo
                        </p>
                        <span className="text-[9px] uppercase tracking-wider text-white/45">
                          Click to Fly ⌖
                        </span>
                      </div>

                      {vessels.map((r) => {
                        const v = r.vessel!;
                        const vColor = POWER_META[v.power].color;
                        const corridor = ROUTE_CORRIDORS[r.id] ?? r.name;
                        const shipClassInfo = resolveRouteShipClassInfo(
                          r.id,
                          v.vesselKind,
                          v.power
                        );
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => onFocusRoute(r.id)}
                            className="group block w-full rounded-lg border border-white/10 bg-black/30 p-2.5 text-left text-xs transition hover:border-[#F4C430]/50 hover:bg-white/[0.06]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-serif font-bold text-white transition group-hover:text-[#F4C430]">
                                {v.character}
                              </span>
                              <span
                                className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] uppercase"
                                style={{
                                  backgroundColor: `${vColor}22`,
                                  color: vColor,
                                }}
                              >
                                Fly ⌖
                              </span>
                            </div>
                            <div
                              className="mt-1.5 rounded-md border px-2 py-1"
                              style={{
                                backgroundColor: `${shipClassInfo.accentColor}1A`,
                                borderColor: `${shipClassInfo.accentColor}55`,
                              }}
                            >
                              <p
                                className="font-mono text-[9.5px] font-extrabold uppercase tracking-wider"
                                style={{ color: shipClassInfo.accentColor }}
                              >
                                ⛵ {shipClassInfo.shipClass}
                              </p>
                              <p className="mt-0.5 text-[9.5px] leading-snug text-[#FFF8E7]/85">
                                {shipClassInfo.rigSummary}
                              </p>
                            </div>
                            <p className="mt-1 text-[10.5px] font-medium text-[#F4C430]/90">
                              {corridor}
                            </p>
                            <p className="mt-1 text-[10.5px] text-[#E8DFCA]/80">
                              <span className="text-white/50">Vessel:</span>{' '}
                              {v.vesselName}
                            </p>
                            <p className="mt-0.5 text-[10.5px] text-[#5CE1E6]/90">
                              <span className="text-white/50">Cargo:</span>{' '}
                              {v.cargoOrRiches}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-white/45">
                        Polity / Jurisdiction
                      </span>
                      <span className="font-medium text-white">
                        {event.viceroyalty}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-white/45">
                        {event.routes.length > 0
                          ? 'Route Distance'
                          : event.distanceNauticalMiles
                            ? 'Distance'
                            : 'Geographic Scope'}
                      </span>
                      <span className="font-mono font-medium text-white">
                        {event.distanceNauticalMiles
                          ? `${event.distanceNauticalMiles.toLocaleString()} nm`
                          : event.routes.length > 0
                            ? 'Continental'
                            : 'Site / Regional'}
                      </span>
                    </div>
                  </div>

                  <SimultaneousWorldPanel
                    activeEvent={event}
                    events={events}
                    wikiArchive={wikiArchive}
                    onSelectChapterIndex={onSelectChapterIndex}
                    onSelectWikiEntry={onSelectWikiEntry}
                    onOpenWikiSlug={onOpenWikiSlug}
                  />
                </div>
              )}

              {/* Dedicated Archival Reference Gallery Grid Tab */}
              {activeTab === 'gallery' && (
                <div className="space-y-3">
                  {thenVsNowPairs.length > 0 && (
                    <div className="space-y-2.5 border-b border-white/10 pb-3">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#F4C430]">
                        ↔ Interactive Before &amp; After Perspectives ({thenVsNowPairs.length})
                      </p>
                      {thenVsNowPairs.map((pair) => (
                        <BeforeAfterSlider key={pair.id} {...pair} />
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-white/60">
                      Archival Reference Plates ({gallery.length})
                    </p>
                    <span className="text-[10px] text-[#F4C430]">
                      Click any plate to enlarge ⤢
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {gallery.map((img, idx) => (
                      <button
                        key={img.url}
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className="group flex flex-col overflow-hidden rounded-xl border border-white/15 bg-black/35 text-left transition hover:border-[#F4C430]/60"
                      >
                        <ArchivalImageFrame
                          src={img.url}
                          alt={img.title}
                          loading="lazy"
                          onError={() => handleImgError(img.url)}
                          className="h-32 w-full"
                          imgClassName="group-hover:scale-[1.03]"
                        />
                        <div className="p-2">
                          <p className="truncate font-serif text-[11px] font-bold text-white">
                            {img.title}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#E8DFCA]/70">
                            {img.caption}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'sources' && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-white/55">
                      Primary Source View
                    </span>
                    <div className="flex rounded-lg border border-white/15 bg-white/5 p-0.5 font-mono text-[9px] font-bold uppercase">
                      <button
                        type="button"
                        onClick={() => setCompareSourcesMode(false)}
                        className={`cursor-pointer rounded-md px-2 py-0.5 transition ${
                          !compareSourcesMode
                            ? 'bg-white/15 text-white'
                            : 'text-white/55 hover:text-white'
                        }`}
                      >
                        Single
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompareSourcesMode(true)}
                        className={`cursor-pointer rounded-md px-2 py-0.5 transition ${
                          compareSourcesMode
                            ? 'bg-[#F4C430]/25 text-[#F4C430]'
                            : 'text-white/55 hover:text-white'
                        }`}
                      >
                        ⚖️ Side-by-Side
                      </button>
                    </div>
                  </div>

                  {!compareSourcesMode ? (
                    <>
                      <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/5 p-1 text-xs font-medium">
                        <button
                          type="button"
                          onClick={() => setPerspective('spanish')}
                          className={`rounded-lg py-1.5 transition ${
                            perspective === 'spanish'
                              ? 'bg-white/15 text-white'
                              : 'text-white/60 hover:text-white'
                          }`}
                          style={
                            perspective === 'spanish'
                              ? { color: powerMeta.color }
                              : undefined
                          }
                        >
                          {primaryLabel}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPerspective('counter')}
                          className={`rounded-lg py-1.5 transition ${
                            perspective === 'counter'
                              ? 'bg-[#C1121F]/25 text-[#FF6B6B]'
                              : 'text-white/60 hover:text-white'
                          }`}
                        >
                          {counterLabel}
                        </button>
                      </div>

                      <blockquote
                        className="rounded-xl border-l-2 bg-white/[0.03] p-3.5 font-serif text-sm italic text-white/95 md:p-4 md:text-[15px]"
                        style={{
                          borderColor:
                            perspective === 'spanish' ? powerMeta.color : '#C1121F',
                        }}
                      >
                        “<WikiRichText text={activeQuote.quote} onOpenWikiSlug={onOpenWikiSlug} />”
                      </blockquote>

                      <div className="text-xs text-white/65">
                        <p className="font-semibold text-white">
                          {activeQuote.author}
                        </p>
                        <p className="italic">{activeQuote.sourceTitle}</p>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {/* Imperial / European Voice */}
                        <div
                          className="rounded-xl border bg-white/[0.03] p-3"
                          style={{ borderColor: `${powerMeta.color}55` }}
                        >
                          <p
                            className="font-mono text-[9px] font-bold uppercase tracking-wider"
                            style={{ color: powerMeta.color }}
                          >
                            {primaryLabel}
                          </p>
                          <blockquote className="mt-1.5 font-serif text-[12px] leading-relaxed italic text-white/95">
                            “<WikiRichText text={event.assets.spanishSource.quote} onOpenWikiSlug={onOpenWikiSlug} />”
                          </blockquote>
                          <p className="mt-2 text-[10px] font-semibold text-white">
                            {event.assets.spanishSource.author}
                          </p>
                          <p className="text-[9.5px] italic text-white/60">
                            {event.assets.spanishSource.sourceTitle}
                          </p>
                        </div>

                        {/* Indigenous / Counter Voice */}
                        <div className="rounded-xl border border-[#C1121F]/55 bg-[#C1121F]/[0.06] p-3">
                          <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#FF6B6B]">
                            {counterLabel}
                          </p>
                          <blockquote className="mt-1.5 font-serif text-[12px] leading-relaxed italic text-white/95">
                            “<WikiRichText text={event.assets.indigenousOrCounterSource.quote} onOpenWikiSlug={onOpenWikiSlug} />”
                          </blockquote>
                          <p className="mt-2 text-[10px] font-semibold text-white">
                            {event.assets.indigenousOrCounterSource.author}
                          </p>
                          <p className="text-[9.5px] italic text-white/60">
                            {event.assets.indigenousOrCounterSource.sourceTitle}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#F4C430]/35 bg-[#F4C430]/[0.07] px-3 py-2">
                        <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#F4C430]">
                          🔍 Historian’s Corroboration Lens
                        </p>
                        <p className="mt-0.5 text-[10.5px] leading-snug text-[#E8DFCA]/85">
                          Compare who each author was writing for—and what they
                          gained or risked by describing{' '}
                          <strong className="text-white">{event.title}</strong>{' '}
                          this way.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'wiki' && (
                <div className="space-y-3">
                  <WikiLinkStrip links={wikiLinks} onOpenWikiSlug={onOpenWikiSlug} />
                  <button
                    type="button"
                    onClick={() => onOpenWikiSlug(wikiLinks[0].slug, wikiLinks[0].title)}
                    className="min-h-10 w-full cursor-pointer rounded-xl border border-[#5CE1E6]/50 bg-[#5CE1E6]/15 px-3 py-2 text-xs font-semibold text-[#CFF6F8] transition hover:bg-[#5CE1E6]/25 hover:text-white"
                  >
                    🔎 Open Interactive Wikipedia Reader &amp; Search
                  </button>

                  {wikiLoading && (
                    <div className="animate-pulse space-y-2 py-4">
                      <div className="h-32 w-full rounded-lg bg-white/10" />
                      <div className="h-3 w-3/4 rounded bg-white/10" />
                      <div className="h-3 w-full rounded bg-white/10" />
                    </div>
                  )}

                  {wikiError && (
                    <p className="text-xs text-red-400">{wikiError}</p>
                  )}

                  {wikiData && (
                    <>
                      {wikiData.thumbnail?.source && (
                        <ArchivalImageFrame
                          src={wikiData.thumbnail.source}
                          alt={wikiData.title}
                          className="h-44 w-full rounded-xl ring-1 ring-white/15 shadow-lg"
                        />
                      )}
                      <h3 className="font-serif text-base font-bold text-white">
                        {wikiData.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-[#E8DFCA]/85">
                        <WikiRichText
                          text={wikiData.extract}
                          onOpenWikiSlug={onOpenWikiSlug}
                          excludeSlug={event.assets.wikiSlug}
                        />
                      </p>
                      {wikiData.content_urls?.desktop?.page && (
                        <a
                          href={wikiData.content_urls.desktop.page}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4"
                          style={{ color: accent }}
                        >
                          Read full Wikipedia article ↗
                        </a>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Lazy-Loaded Curated Video Tab */}
              {activeTab === 'video' && (
                <div className="space-y-3">
                  <div className="aspect-video w-full overflow-hidden rounded-xl border border-white/15 bg-black shadow-lg">
                    <iframe
                      key={event.assets.youtubeId}
                      src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(
                        event.assets.youtubeId
                      )}?rel=0`}
                      title={event.assets.videoTitle}
                      loading="lazy"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  </div>

                  <div className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-serif text-sm font-bold leading-snug text-white">
                        {event.assets.videoTitle}
                      </p>
                      <p className="mt-0.5 text-[11px] text-white/55">
                        Curated Historical Overview · {event.assets.videoChannel}
                      </p>
                    </div>
                    <a
                      href={youtubeWatchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold transition hover:bg-white/15"
                      style={{ color: accent }}
                    >
                      YouTube ↗
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Full-Screen High-Resolution Archival Lightbox Modal */}
        {lightboxIdx !== null &&
          gallery[lightboxIdx] &&
          createPortal(
            <div
              onClick={() => setLightboxIdx(null)}
              className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-xl sm:p-8"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#080E1A] shadow-2xl"
              >
                {/* Top Bar */}
                <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3">
                  <div className="min-w-0">
                    <p
                      className="font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
                      style={{ color: accent }}
                    >
                      {event.yearDisplay} · {event.title} · Plate{' '}
                      {lightboxIdx + 1} of {gallery.length}
                    </p>
                    <h3 className="truncate font-serif text-base font-bold text-white sm:text-lg">
                      {gallery[lightboxIdx].title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={gallery[lightboxIdx].highResUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#E8DFCA] transition hover:bg-white/15"
                    >
                      Full Source ↗
                    </a>
                    <button
                      type="button"
                      onClick={() => setLightboxIdx(null)}
                      className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/25"
                    >
                      ✕ Close
                    </button>
                  </div>
                </div>

                {/* Main High-Res Plate */}
                <div className="relative flex min-h-0 flex-1 items-center justify-center bg-black/75 p-4">
                  <img
                    src={gallery[lightboxIdx].url}
                    alt={gallery[lightboxIdx].title}
                    className="max-h-[62vh] max-w-full rounded-lg object-contain shadow-2xl"
                  />

                  {gallery.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxIdx(
                            (lightboxIdx - 1 + gallery.length) % gallery.length
                          )
                        }
                        className="absolute top-1/2 left-4 -translate-y-1/2 rounded-full border border-white/25 bg-black/70 px-3.5 py-2 text-lg text-white transition hover:bg-black"
                        aria-label="Previous plate"
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxIdx((lightboxIdx + 1) % gallery.length)
                        }
                        className="absolute top-1/2 right-4 -translate-y-1/2 rounded-full border border-white/25 bg-black/70 px-3.5 py-2 text-lg text-white transition hover:bg-black"
                        aria-label="Next plate"
                      >
                        ›
                      </button>
                    </>
                  )}
                </div>

                {/* Caption & Filmstrip */}
                <div className="border-t border-white/10 bg-[#080E1A] px-5 py-3.5">
                  <p className="text-xs leading-relaxed text-[#E8DFCA]/90 sm:text-sm">
                    {gallery[lightboxIdx].caption}
                  </p>

                  {gallery.length > 1 && (
                    <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
                      {gallery.map((img, i) => (
                        <button
                          key={img.url}
                          type="button"
                          onClick={() => setLightboxIdx(i)}
                          className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg border transition ${
                            i === lightboxIdx
                              ? 'border-[#F4C430] ring-2 ring-[#F4C430]/60 opacity-100'
                              : 'border-white/15 opacity-50 hover:opacity-85'
                          }`}
                        >
                          <img
                            src={img.url}
                            alt={img.title}
                            className="h-full w-full object-cover object-top"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>,
            document.body
          )}
      </>
    );
  }
);

StoryDrawer.displayName = 'StoryDrawer';
