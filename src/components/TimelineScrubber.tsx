import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  EventSeverity,
  HistoricalEvent,
  POWER_META,
  SPANISH_REIGN_SPANS,
  SpanishReignSpan,
  TIMELINE_CANVAS_MILESTONES,
  TimelineMilestoneNote,
} from '../data/timelineData';
import { CAMPAIGN_SUB_TIMELINES } from '../data/campaignSubTimelines';
import {
  THEMATIC_PATHWAYS,
  ThematicPathwayId,
} from '../data/educationalData';
import {
  ALL_WIKI_ARCHIVE,
  SpanishAmericasWikiEntry,
  WIKI_CATEGORY_META,
} from '../data/spanishAmericasWikiArchive';
import {
  formatYearShort,
  nearbyYearSpan,
  normToYear,
  stepYear,
  yearToNorm,
} from '../utils/timelineScale';
import { OpenWikiSlug, wikiArticleUrl } from '../utils/wikiAutoLinker';

interface TimelineScrubberProps {
  events: HistoricalEvent[];
  activeIndex: number;
  selectedYear: number;
  onSelectYear: (year: number) => void;
  onSelectIndex: (index: number) => void;
  onSelectWikiEntry?: (entry: SpanishAmericasWikiEntry) => void;
  /** Opens the in-app Wikipedia reader */
  onOpenWikiSlug: OpenWikiSlug;
  activePathway: ThematicPathwayId;
  onChangePathway: (pathway: ThematicPathwayId) => void;
  activeSubStageId?: string | null;
  onSelectSubStage?: (stageId: string | null) => void;
  isAutoTour: boolean;
  onToggleAutoTour: () => void;
  onFlyToMilestone?: (milestone: TimelineMilestoneNote) => void;
}

/** Labels under the timeline. `className` hides the ones that need a wider screen. */
const SCALE_TICKS: { year: number; label: string; className?: string }[] = [
  { year: -3300000, label: '3.3M BC' },
  { year: -300000, label: '300k BC', className: 'hidden xl:block' },
  { year: -65000, label: '65k BC', className: 'hidden xl:block' },
  { year: -3500, label: '3500 BC', className: 'hidden sm:block' },
  { year: 1, label: '1 CE' },
  { year: 800, label: '800', className: 'hidden sm:block' },
  { year: 1492, label: '1492' },
  { year: 1610, label: '1610', className: 'hidden sm:block' },
  { year: 1750, label: '1750' },
  { year: 1821, label: '1821', className: 'hidden lg:block' },
  { year: 1914, label: '1914' },
  { year: 1945, label: '1945', className: 'hidden sm:block' },
  { year: 1969, label: '1969' },
  { year: 1991, label: '1991', className: 'hidden sm:block' },
  { year: 2026, label: '2026' },
];

const SEVERITY_BADGE: Record<EventSeverity, { label: string; color: string }> = {
  exploration: { label: 'Voyage & Science', color: '#D4AF37' },
  trade: { label: 'Trade & Economy', color: '#72EFDD' },
  conquest: { label: 'Conquest', color: '#C1121F' },
  atrocity: { label: 'Forced Removal / Atrocity', color: '#FF2A3B' },
  uprising: { label: 'Uprising', color: '#FF4D4D' },
};

function getReignForYear(year: number): SpanishReignSpan {
  for (let i = 0; i < SPANISH_REIGN_SPANS.length; i++) {
    const r = SPANISH_REIGN_SPANS[i];
    const next = SPANISH_REIGN_SPANS[i + 1];
    if (year >= r.startYear && (!next || year < next.startYear)) {
      return r;
    }
  }
  return SPANISH_REIGN_SPANS[SPANISH_REIGN_SPANS.length - 1];
}

export const TimelineScrubber: React.FC<TimelineScrubberProps> = React.memo(
  ({
    events,
    activeIndex,
    selectedYear,
    onSelectYear,
    onSelectIndex,
    onSelectWikiEntry,
    onOpenWikiSlug,
    activePathway,
    onChangePathway,
    activeSubStageId = null,
    onSelectSubStage,
    isAutoTour,
    onToggleAutoTour,
    onFlyToMilestone,
  }) => {
    const heatmapBarRef = useRef<HTMLDivElement | null>(null);
    const notesMenuRef = useRef<HTMLDivElement | null>(null);
    const dockRef = useRef<HTMLDivElement | null>(null);

    const [activeMilestone, setActiveMilestone] =
      useState<TimelineMilestoneNote | null>(null);
    const [hoveredReign, setHoveredReign] = useState<SpanishReignSpan | null>(
      null
    );
    const [isNotesDrawerOpen, setIsNotesDrawerOpen] = useState(false);
    const [isWikiListOpen, setIsWikiListOpen] = useState(false);
    const [wikiListFilter, setWikiListFilter] = useState<'era' | 'all'>('era');
    const [wikiSearch, setWikiSearch] = useState('');
    const [hoverHeatInfo, setHoverHeatInfo] = useState<{
      year: number;
      count: number;
      pct: number;
    } | null>(null);
    const [isScrubbing, setIsScrubbing] = useState(false);

    const activeEvent = events[activeIndex];
    const accent = activeEvent?.atmosphere.lightAccent ?? '#D4AF37';

    const pathwayObj = useMemo(
      () =>
        THEMATIC_PATHWAYS.find((p) => p.id === activePathway) ??
        THEMATIC_PATHWAYS[0],
      [activePathway]
    );

    const pathwayIndices = useMemo(() => {
      if (activePathway === 'all') {
        return events.map((_, i) => i);
      }
      const allowed = new Set(pathwayObj.eventIds);
      return events.reduce<number[]>((acc, ev, i) => {
        if (allowed.has(ev.id)) acc.push(i);
        return acc;
      }, []);
    }, [activePathway, pathwayObj, events]);

    const pathwayIndexSet = useMemo(
      () => new Set(pathwayIndices),
      [pathwayIndices]
    );

    const prevStepIndex = useMemo(() => {
      for (let i = pathwayIndices.length - 1; i >= 0; i--) {
        if (pathwayIndices[i] < activeIndex) return pathwayIndices[i];
      }
      return null;
    }, [pathwayIndices, activeIndex]);

    const nextStepIndex = useMemo(() => {
      for (let i = 0; i < pathwayIndices.length; i++) {
        if (pathwayIndices[i] > activeIndex) return pathwayIndices[i];
      }
      return null;
    }, [pathwayIndices, activeIndex]);

    // Build 110-column Activity Heatmap bins combining major chapters + Wikipedia archive entries
    const heatmapBins = useMemo(() => {
      const BIN_COUNT = 110;
      const bins = Array.from({ length: BIN_COUNT }, (_, i) => ({
        idx: i,
        startYear: normToYear(i / BIN_COUNT),
        endYear: normToYear((i + 1) / BIN_COUNT),
        weight: 0,
        count: 0,
        hasConflict: false,
      }));

      const allowedPathwayIds =
        activePathway === 'all' ? null : new Set(pathwayObj.eventIds);

      events.forEach((ev) => {
        if (allowedPathwayIds && !allowedPathwayIds.has(ev.id)) return;
        const binIdx = Math.min(
          BIN_COUNT - 1,
          Math.floor(yearToNorm(ev.year) * BIN_COUNT)
        );
        bins[binIdx].weight += ev.importance === 3 ? 2.6 : 1.6;
        bins[binIdx].count += 1;
        if (
          ev.severity === 'atrocity' ||
          ev.severity === 'conquest' ||
          ev.severity === 'uprising'
        ) {
          bins[binIdx].hasConflict = true;
        }
      });

      ALL_WIKI_ARCHIVE.forEach((entry) => {
        const binIdx = Math.min(
          BIN_COUNT - 1,
          Math.floor(yearToNorm(entry.year) * BIN_COUNT)
        );
        bins[binIdx].weight += 1.1;
        bins[binIdx].count += 1;
        if (entry.category === 'battle' || entry.category === 'uprising') {
          bins[binIdx].hasConflict = true;
        }
      });

      const maxW = Math.max(1, ...bins.map((b) => b.weight));
      return bins.map((b) => ({
        ...b,
        intensity: Math.min(1, b.weight / maxW),
      }));
    }, [events, activePathway, pathwayObj]);

    const nearbyWikiEntries = useMemo(() => {
      const q = wikiSearch.trim().toLowerCase();
      return ALL_WIKI_ARCHIVE.filter((entry) => {
        if (q) {
          return (
            entry.title.toLowerCase().includes(q) ||
            entry.region.toLowerCase().includes(q) ||
            String(entry.year).includes(q) ||
            entry.blurb.toLowerCase().includes(q)
          );
        }
        if (wikiListFilter === 'era') {
          return Math.abs(entry.year - selectedYear) <= nearbyYearSpan(selectedYear);
        }
        return true;
      });
    }, [selectedYear, wikiListFilter, wikiSearch]);

    const handleScrubClientX = (clientX: number) => {
      const bar = heatmapBarRef.current;
      if (!bar) return;
      const rect = bar.getBoundingClientRect();
      const norm = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      onSelectYear(normToYear(norm));
    };

    const activeReign = useMemo(
      () => getReignForYear(selectedYear),
      [selectedYear]
    );

    // Keyboard stepping with ArrowLeft / ArrowRight (follows active Thematic Pathway)
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        // Leave arrow keys to text fields and to any dialog on top of the timeline.
        if (
          e.target instanceof HTMLElement &&
          e.target.closest('input, textarea, select, [contenteditable="true"]')
        ) {
          return;
        }
        if (document.querySelector('[role="dialog"]')) return;
        if (e.key === 'ArrowRight' && nextStepIndex !== null) {
          e.preventDefault();
          onSelectIndex(nextStepIndex);
        } else if (e.key === 'ArrowLeft' && prevStepIndex !== null) {
          e.preventDefault();
          onSelectIndex(prevStepIndex);
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [prevStepIndex, nextStepIndex, onSelectIndex]);

    // Tells the other panels how much room the timeline takes, so they never sit under it.
    useEffect(() => {
      const dock = dockRef.current;
      if (!dock) return;
      const root = document.documentElement;
      const observer = new ResizeObserver(() =>
        root.style.setProperty('--timeline-height', `${dock.offsetHeight}px`)
      );
      observer.observe(dock);
      return () => observer.disconnect();
    }, []);

    // Close milestone/wiki panels on outside click
    useEffect(() => {
      if (!activeMilestone && !isNotesDrawerOpen && !isWikiListOpen) return;
      const onPointerDown = (e: MouseEvent) => {
        if (
          notesMenuRef.current &&
          !notesMenuRef.current.contains(e.target as Node)
        ) {
          setActiveMilestone(null);
          setIsNotesDrawerOpen(false);
          setIsWikiListOpen(false);
        }
      };
      window.addEventListener('mousedown', onPointerDown);
      return () => window.removeEventListener('mousedown', onPointerDown);
    }, [activeMilestone, isNotesDrawerOpen, isWikiListOpen]);

    if (!activeEvent) return null;

    const badge = SEVERITY_BADGE[activeEvent.severity];
    const powerMeta = POWER_META[activeEvent.power];

    return (
      <div
        ref={notesMenuRef}
        className="pointer-events-auto fixed bottom-2 left-1/2 z-30 w-[96vw] max-w-5xl -translate-x-1/2 pb-[env(safe-area-inset-bottom)] md:bottom-3.5 md:w-[94vw]"
      >
        {/* Floating Timeline-Only Context Milestone Card (from Research/Spain/Timeline.canvas) */}
        {activeMilestone && (
          <div
            className="mb-2 mx-auto max-w-md rounded-2xl border bg-[#080E1A]/95 p-3.5 text-left shadow-2xl backdrop-blur-xl sm:max-w-lg"
            style={{ borderColor: `${activeMilestone.color}66` }}
          >
            <div className="flex items-start gap-3">
              {activeMilestone.imageUrl && (
                <img
                  src={activeMilestone.imageUrl}
                  alt={activeMilestone.title}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="h-20 w-24 shrink-0 rounded-xl border border-white/15 object-cover object-top"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.15em]"
                    style={{ color: activeMilestone.color }}
                  >
                    {activeMilestone.yearLabel} ·{' '}
                    {POWER_META[activeMilestone.power].shortLabel} Timeline Note
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveMilestone(null)}
                    className="rounded px-1.5 py-0.5 text-xs text-white/60 hover:bg-white/10 hover:text-white"
                    aria-label="Close note"
                  >
                    ✕
                  </button>
                </div>
                <h4 className="mt-0.5 font-serif text-sm font-bold text-white">
                  {activeMilestone.title}
                </h4>
                <p className="mt-1 text-[11px] leading-relaxed text-[#E8DFCA]/85">
                  {activeMilestone.summary}
                </p>
                {onFlyToMilestone && (
                  <button
                    type="button"
                    onClick={() => {
                      onFlyToMilestone(activeMilestone);
                      setActiveMilestone(null);
                      setIsNotesDrawerOpen(false);
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#F4C430]/40 bg-[#F4C430]/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#F4C430] transition hover:bg-[#F4C430] hover:text-[#080E1A]"
                  >
                    <span>Fly Camera to Site ⌖</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Compact Mobile/Tablet Milestones List Popover */}
        {isNotesDrawerOpen && !activeMilestone && (
          <div className="mb-2 ml-auto max-w-sm rounded-2xl border border-white/15 bg-[#080E1A]/95 p-3 text-left shadow-2xl backdrop-blur-xl">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/65">
                Comparative Timeline Milestones
              </span>
              <button
                type="button"
                onClick={() => setIsNotesDrawerOpen(false)}
                className="text-xs text-white/60 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="space-y-1.5">
              {TIMELINE_CANVAS_MILESTONES.map((ms) => (
                <button
                  key={ms.id}
                  type="button"
                  onClick={() => setActiveMilestone(ms)}
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-left text-[11px] text-white transition hover:border-white/25 hover:bg-white/10"
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: ms.color }}
                    />
                    <span className="truncate font-medium">{ms.shortTag}</span>
                  </span>
                  <span className="ml-2 shrink-0 text-[10px] text-[#F4C430]">
                    View ⌖
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/*Hovered Reign Info Tooltip*/}
        {hoveredReign && !activeMilestone && (
          <div
            className="pointer-events-none mb-1.5 mx-auto max-w-lg rounded-xl border bg-[#080E1A]/95 px-3.5 py-2 text-left shadow-xl backdrop-blur-md"
            style={{ borderColor: `${hoveredReign.color}66` }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="font-serif text-xs font-bold"
                style={{ color: hoveredReign.color }}
              >
                {hoveredReign.icon ?? '👑'} {hoveredReign.monarch}
              </span>
              <span className="font-mono text-[10px] text-white/70">
                {hoveredReign.yearsLabel} · {hoveredReign.dynasty}
              </span>
            </div>
            <p className="mt-0.5 text-[10.5px] leading-snug text-[#E8DFCA]/85">
              {hoveredReign.note}
            </p>
          </div>
        )}

        {/* Geo-plotted Wikipedia archive, right above the timeline */}
        {isWikiListOpen && (
          <div className="mb-2 rounded-2xl border border-[#F4C430]/40 bg-[#080E1A]/96 p-3 text-left shadow-2xl backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#F4C430]">
                  📚 Wikipedia Archive · 3.7M BC – 2026
                </span>
                <span className="shrink-0 whitespace-nowrap rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-white/80">
                  {nearbyWikiEntries.length} / {ALL_WIKI_ARCHIVE.length}
                </span>
              </div>
              <div className="flex w-full items-center gap-1.5 sm:w-auto">
                <input
                  type="text"
                  value={wikiSearch}
                  onChange={(e) => setWikiSearch(e.target.value)}
                  placeholder="Filter year, city, battle..."
                  aria-label="Filter the Wikipedia archive"
                  className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/45 px-2 py-1 font-mono text-[10px] text-white placeholder-white/40 focus:border-[#F4C430]/60 focus:outline-none sm:w-48 sm:flex-none"
                />
                <button
                  type="button"
                  onClick={() => setWikiListFilter('era')}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-lg border px-2 py-1 font-mono text-[9.5px] font-bold transition ${
                    wikiListFilter === 'era' && !wikiSearch
                      ? 'border-[#F4C430]/60 bg-[#F4C430]/20 text-[#F4C430]'
                      : 'border-white/15 bg-white/5 text-white/65 hover:text-white'
                  }`}
                >
                  ±{nearbyYearSpan(selectedYear).toLocaleString()} yr ({formatYearShort(selectedYear)})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWikiSearch('');
                    setWikiListFilter('all');
                  }}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-lg border px-2 py-1 font-mono text-[9.5px] font-bold transition ${
                    wikiListFilter === 'all' && !wikiSearch
                      ? 'border-[#5CE1E6]/60 bg-[#5CE1E6]/20 text-[#5CE1E6]'
                      : 'border-white/15 bg-white/5 text-white/65 hover:text-white'
                  }`}
                >
                  All ({ALL_WIKI_ARCHIVE.length})
                </button>
                <button
                  type="button"
                  onClick={() => setIsWikiListOpen(false)}
                  className="cursor-pointer rounded-lg border border-white/15 bg-white/10 px-2 py-1 font-mono text-[10px] text-white/80 hover:text-white"
                  aria-label="Close Wikipedia Index"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="mt-2 grid max-h-52 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
              {nearbyWikiEntries.length === 0 ? (
                <p className="col-span-full py-4 text-center text-xs text-white/55">
                  {wikiSearch.trim()
                    ? `No entries match “${wikiSearch.trim()}”.`
                    : `No entries within ±${nearbyYearSpan(
                        selectedYear
                      ).toLocaleString()} years of ${formatYearShort(selectedYear)}.`}{' '}
                  Show{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setWikiSearch('');
                      setWikiListFilter('all');
                    }}
                    className="cursor-pointer text-[#F4C430] underline"
                  >
                    all {ALL_WIKI_ARCHIVE.length}
                  </button>{' '}
                  or move the timeline.
                </p>
              ) : (
                nearbyWikiEntries.map((entry) => {
                  const meta = WIKI_CATEGORY_META[entry.category];
                  return (
                    <div
                      key={entry.id}
                      className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.03] p-2 transition [contain-intrinsic-size:auto_7rem] [content-visibility:auto] hover:border-[#F4C430]/50 hover:bg-white/[0.06]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectYear(entry.year);
                          onSelectWikiEntry?.(entry);
                        }}
                        className="cursor-pointer text-left focus:outline-none"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className="shrink-0 font-mono text-[9.5px] font-bold"
                            style={{ color: meta.color }}
                          >
                            {formatYearShort(entry.year)} · {meta.label}
                          </span>
                          <span className="truncate font-mono text-[9px] text-white/50">
                            {entry.region}
                          </span>
                        </div>
                        <p className="mt-0.5 font-serif text-xs font-bold text-white">
                          {entry.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-[#E8DFCA]/80">
                          {entry.blurb}
                        </p>
                      </button>
                      <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-white/10 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectYear(entry.year);
                            onSelectWikiEntry?.(entry);
                          }}
                          className="cursor-pointer py-1 font-mono text-[9px] font-bold uppercase text-[#5CE1E6] hover:underline"
                        >
                          Plot &amp; Fly ⌖
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenWikiSlug(entry.wikiSlug, entry.title)}
                          aria-label={`Read ${entry.title}`}
                          className="cursor-pointer rounded-md border border-[#F4C430]/40 bg-[#F4C430]/15 px-2.5 py-1 font-mono text-[9px] font-bold uppercase text-[#F4C430] transition hover:bg-[#F4C430]/30"
                        >
                          Read
                        </button>
                        <a
                          href={wikiArticleUrl(entry.wikiSlug)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-1 font-mono text-[9px] font-bold text-[#F4C430] hover:underline"
                        >
                          Wikipedia ↗
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        <div ref={dockRef}>
        {/* Campaign sub-timeline bar, or comparative timeline notes */}
        {!activeMilestone && CAMPAIGN_SUB_TIMELINES[activeEvent.id] ? (
          <div className="mb-1.5 flex items-center gap-1.5 overflow-x-auto max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden rounded-xl border border-[#F4C430]/35 bg-[#080E1A]/95 px-2.5 py-1.5 shadow-xl backdrop-blur-xl">
            <span
              className="shrink-0 rounded-md px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#080E1A]"
              style={{
                backgroundColor:
                  CAMPAIGN_SUB_TIMELINES[activeEvent.id].accentColor,
              }}
            >
              Sub-Timeline
            </span>
            <button
              type="button"
              onClick={() => onSelectSubStage?.(null)}
              className={`shrink-0 cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-[9.5px] font-bold transition ${
                activeSubStageId === null
                  ? 'border-[#F4C430] bg-[#F4C430]/20 text-[#F4C430]'
                  : 'border-white/15 bg-white/5 text-white/70 hover:text-white'
              }`}
            >
              All Stages
            </button>
            {CAMPAIGN_SUB_TIMELINES[activeEvent.id].stages.map((st) => {
              const isSelected = activeSubStageId === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onSelectSubStage?.(st.id)}
                  title={`${st.dateLabel} — ${st.title}`}
                  className={`shrink-0 cursor-pointer rounded-full border px-2.5 py-0.5 text-[9.5px] font-semibold tracking-wide transition hover:scale-105 ${
                    isSelected
                      ? 'bg-white/15 text-white shadow-lg'
                      : 'bg-white/[0.03] text-[#E8DFCA]/80 hover:bg-white/10 hover:text-white'
                  }`}
                  style={{
                    borderColor: isSelected ? st.color : `${st.color}55`,
                    color: isSelected ? '#FFFFFF' : st.color,
                    boxShadow: isSelected ? `0 0 12px ${st.color}55` : 'none',
                  }}
                >
                  {st.shortLabel}
                </button>
              );
            })}
          </div>
        ) : (
          !activeMilestone && (
            <div className="mb-1.5 hidden items-center gap-1.5 overflow-x-auto whitespace-nowrap [scrollbar-width:none] xl:flex [&::-webkit-scrollbar]:hidden">
              <span className="shrink-0 rounded bg-[#080E1A]/90 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest text-white/65 backdrop-blur-md">
                Timeline Notes:
              </span>
              {TIMELINE_CANVAS_MILESTONES.map((ms) => (
                <button
                  key={ms.id}
                  type="button"
                  onClick={() => setActiveMilestone(ms)}
                  title={`${ms.title} — Click for details & Fly Camera`}
                  className="shrink-0 rounded-full border bg-[#080E1A]/95 px-2.5 py-0.5 text-[9.5px] font-semibold tracking-wide shadow-lg backdrop-blur-md transition hover:brightness-125"
                  style={{
                    borderColor: `${ms.color}66`,
                    color: ms.color,
                  }}
                >
                  {ms.shortTag}
                </button>
              ))}
            </div>
          )
        )}

        <div
          className="relative rounded-2xl border bg-[#0B101B]/90 px-3.5 py-2 shadow-2xl backdrop-blur-xl transition-all duration-700 md:px-5 md:py-2.5"
          style={{
            borderColor: `${accent}55`,
            boxShadow: `0 12px 40px -10px ${accent}33`,
          }}
        >
          {/* Top Status & Controls Row */}
          <div className="mb-1 flex flex-nowrap items-center justify-between gap-2 md:gap-3">
            <div className="flex min-w-0 items-center gap-1.5 md:gap-2">
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelectYear(stepYear(selectedYear, -1))}
                  className="h-8 w-8 cursor-pointer rounded border border-white/15 bg-white/5 font-mono text-[10px] font-bold text-white/80 hover:bg-white/15 hover:text-white md:h-auto md:w-auto md:px-1.5 md:py-0.5"
                  title="Step back" aria-label="Step back in time"
                >
                  −
                </button>
                <span
                  className="min-w-[50px] text-center font-serif text-sm font-bold tracking-wider transition-colors duration-300 sm:min-w-[74px] sm:text-lg md:text-xl"
                  style={{ color: accent }}
                >
                  {formatYearShort(selectedYear)}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectYear(stepYear(selectedYear, 1))}
                  className="h-8 w-8 cursor-pointer rounded border border-white/15 bg-white/5 font-mono text-[10px] font-bold text-white/80 hover:bg-white/15 hover:text-white md:h-auto md:w-auto md:px-1.5 md:py-0.5"
                  title="Step forward" aria-label="Step forward in time"
                >
                  +
                </button>
              </div>

              <span
                className="hidden shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider sm:inline-flex"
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

              {activeReign && (
                <button
                  type="button"
                  onMouseEnter={() => setHoveredReign(activeReign)}
                  onMouseLeave={() => setHoveredReign(null)}
                  onClick={() =>
                    setHoveredReign((prev) =>
                      prev?.id === activeReign.id ? null : activeReign
                    )
                  }
                  title={`${activeReign.monarch} (${activeReign.yearsLabel}): ${activeReign.note}`}
                  className="hidden shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-semibold tracking-wide transition hover:brightness-125 lg:inline-flex"
                  style={{
                    borderColor: `${activeReign.color}55`,
                    backgroundColor: `${activeReign.color}18`,
                    color: activeReign.color,
                  }}
                >
                  <span>{activeReign.icon ?? '👑'}</span>
                  <span>{activeReign.shortLabel}</span>
                </button>
              )}

              <span
                className="hidden shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider xl:inline-flex"
                style={{
                  borderColor: `${badge.color}66`,
                  backgroundColor: `${badge.color}1A`,
                  color: badge.color,
                }}
              >
                {badge.label}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsWikiListOpen((v) => !v)}
                className={`cursor-pointer rounded-lg border px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
                  isWikiListOpen
                    ? 'border-[#F4C430] bg-[#F4C430]/20 text-[#F4C430]'
                    : 'border-white/15 bg-white/5 text-[#E8DFCA] hover:bg-white/15'
                }`}
                title="Browse all geo-plotted Wikipedia entries (3.7M BC – 2026)"
              >
                <span>📚</span>
                <span className="ml-1 hidden sm:inline">
                  Wiki ({ALL_WIKI_ARCHIVE.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveMilestone(null);
                  setIsNotesDrawerOpen((v) => !v);
                }}
                className="hidden rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#E8DFCA] transition hover:bg-white/15 sm:inline-flex xl:hidden"
                title="Comparative first colonies & legal timeline milestones"
              >
                Notes ({TIMELINE_CANVAS_MILESTONES.length})
              </button>

              <button
                type="button"
                onClick={() => {
                  if (prevStepIndex !== null) onSelectIndex(prevStepIndex);
                }}
                disabled={prevStepIndex === null}
                className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs text-[#E8DFCA] transition hover:bg-white/10 disabled:opacity-30 md:px-2.5"
                aria-label="Previous event"
              >
                ←
              </button>

              <button
                type="button"
                onClick={onToggleAutoTour}
                className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider transition md:px-3"
                style={{
                  borderColor: isAutoTour ? accent : 'rgba(255,255,255,0.15)',
                  backgroundColor: isAutoTour
                    ? `${accent}26`
                    : 'rgba(255,255,255,0.05)',
                  color: isAutoTour ? accent : '#E8DFCA',
                }}
              >
                <span>{isAutoTour ? '❚❚' : '▶'}</span>
                <span className="hidden sm:inline">
                  {isAutoTour ? 'Pause Tour' : 'Documentary'}
                </span>
                <span className="sm:hidden">
                  {isAutoTour ? 'Pause' : 'Tour'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (nextStepIndex !== null) onSelectIndex(nextStepIndex);
                }}
                disabled={nextStepIndex === null}
                className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs text-[#E8DFCA] transition hover:bg-white/10 disabled:opacity-30 md:px-2.5"
                aria-label="Next event"
              >
                →
              </button>
            </div>
          </div>

          {/* Curated Museum Thematic Pathways Strip */}
          <div className="mb-1 flex items-center gap-1.5 overflow-x-auto pb-0.5 max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden">
            <span className="shrink-0 font-mono text-[8.5px] font-bold uppercase tracking-[0.16em] text-white/45">
              Pathway:
            </span>
            {THEMATIC_PATHWAYS.map((pw) => {
              const isSelected = activePathway === pw.id;
              return (
                <button
                  key={pw.id}
                  type="button"
                  title={pw.description}
                  onClick={() => {
                    onChangePathway(pw.id);
                    if (pw.id !== 'all') {
                      const allowed = new Set(pw.eventIds);
                      if (!allowed.has(activeEvent.id)) {
                        const firstIdx = events.findIndex((e) =>
                          allowed.has(e.id)
                        );
                        if (firstIdx !== -1) onSelectIndex(firstIdx);
                      }
                    }
                  }}
                  className={`shrink-0 cursor-pointer rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold transition ${
                    isSelected
                      ? 'bg-white/15 text-white'
                      : 'border-white/10 bg-white/[0.02] text-white/55 hover:border-white/25 hover:text-white'
                  }`}
                  style={
                    isSelected
                      ? {
                          borderColor: `${pw.color}AA`,
                          color: pw.color,
                          backgroundColor: `${pw.color}1C`,
                        }
                      : undefined
                  }
                >
                  {pw.shortLabel}
                </button>
              );
            })}
            {activePathway !== 'all' && (
              <span className="hidden truncate text-[9.5px] text-white/55 md:inline">
                — {pathwayObj.description}
              </span>
            )}
          </div>

          {/* 3D Z-Axis Rounded Chronometer Heatmap Barrel with Frosted Old-Clock Glass */}
          <div className="relative pt-1 pb-0.5" style={{ perspective: '900px' }}>
            {/* Hover Year & Density Tooltip */}
            {hoverHeatInfo && (
              <div
                className="pointer-events-none absolute -top-5 z-40 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#F4C430]/45 bg-[#080E1A]/95 px-2 py-0.5 font-mono text-[10px] font-bold text-white shadow-lg"
                style={{
                  left: `${Math.max(8, Math.min(92, hoverHeatInfo.pct))}%`,
                }}
              >
                {formatYearShort(hoverHeatInfo.year)} · {hoverHeatInfo.count}{' '}
                {hoverHeatInfo.count === 1 ? 'event' : 'events'}
              </div>
            )}
            <div
              ref={heatmapBarRef}
              onPointerDown={(e) => {
                setIsScrubbing(true);
                handleScrubClientX(e.clientX);
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const norm = Math.max(
                  0,
                  Math.min(1, (e.clientX - rect.left) / rect.width)
                );
                const yr = normToYear(norm);
                const binIdx = Math.min(
                  heatmapBins.length - 1,
                  Math.floor(norm * heatmapBins.length)
                );
                setHoverHeatInfo({
                  year: yr,
                  count: heatmapBins[binIdx]?.count ?? 0,
                  pct: norm * 100,
                });
                if (isScrubbing) {
                  handleScrubClientX(e.clientX);
                }
              }}
              onPointerUp={() => setIsScrubbing(false)}
              onPointerCancel={() => setIsScrubbing(false)}
              onPointerLeave={() => setHoverHeatInfo(null)}
              onWheel={(e) => {
                if (e.deltaY !== 0) {
                  onSelectYear(stepYear(selectedYear, e.deltaY > 0 ? 1 : -1));
                }
              }}
              style={{
                boxShadow:
                  'inset 0 10px 16px rgba(0,0,0,0.82), inset 0 -10px 16px rgba(0,0,0,0.88), inset 18px 0 26px rgba(0,0,0,0.72), inset -18px 0 26px rgba(0,0,0,0.72), 0 4px 18px rgba(0,0,0,0.6)',
              }}
              className="relative flex h-12 w-full touch-none cursor-ew-resize items-end gap-[2px] overflow-hidden rounded-full border border-[#D4AF37]/45 bg-[#060A14] px-3 pt-2 pb-1.5 select-none sm:h-14 sm:px-4 sm:pt-2.5 sm:pb-2"
              title="Drag, click, or scroll wheel to spin the 3D chronometer timeline year-by-year"
            >
              {/* Activity Heatmap Columns Curved Along the 3D Z-Axis Cylinder */}
              {heatmapBins.map((bin) => {
                const centerDist = Math.abs(
                  (bin.idx + 0.5) / heatmapBins.length - 0.5
                ) * 2; // 0 at center, 1 at left/right edges
                const zCurve = Math.cos(centerDist * Math.PI * 0.44); // 1 at center -> ~0.18 at edges
                const activeNorm = yearToNorm(selectedYear);
                const binNorm = (bin.idx + 0.5) / heatmapBins.length;
                const isNearPlayhead = Math.abs(binNorm - activeNorm) <= 0.025;
                const hPct =
                  bin.intensity > 0
                    ? Math.max(
                        18,
                        Math.round(
                          bin.intensity *
                            100 *
                            (0.65 + 0.35 * zCurve) *
                            (isNearPlayhead ? 1.18 : 1)
                        )
                      )
                    : 8;
                const bg =
                  bin.intensity === 0
                    ? 'rgba(255,255,255,0.08)'
                    : isNearPlayhead
                    ? '#FFF2B2'
                    : bin.intensity > 0.72
                    ? '#FF3B30'
                    : bin.intensity > 0.42
                    ? '#FF7B39'
                    : bin.hasConflict
                    ? '#F4C430'
                    : '#5CE1E6';
                return (
                  <div
                    key={bin.idx}
                    className="flex-1 rounded-t-sm transition-all duration-150"
                    style={{
                      height: `${Math.min(100, hPct)}%`,
                      backgroundColor: bg,
                      opacity: isNearPlayhead
                        ? 1
                        : (bin.intensity === 0
                            ? 0.22
                            : 0.4 + bin.intensity * 0.6) *
                          (0.45 + 0.55 * zCurve),
                      boxShadow:
                        isNearPlayhead && bin.intensity > 0
                          ? '0 0 10px rgba(244,196,48,0.9)'
                          : 'none',
                      transform: `scaleX(${(0.72 + 0.28 * zCurve).toFixed(2)})`,
                    }}
                  />
                );
              })}

              {/* 3D Cylindrical Z-Axis Edge Shading (Recedes Left & Right into Depth) */}
              <div
                className="pointer-events-none absolute inset-0 z-10 rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(4,7,14,0.88) 0%, rgba(4,7,14,0.34) 11%, transparent 26%, transparent 74%, rgba(4,7,14,0.34) 89%, rgba(4,7,14,0.88) 100%)',
                }}
              />

              {/* Frosted Domed Old-Clock Crystal Glass Lens + Specular Glint */}
              <div
                className="pointer-events-none absolute inset-0 z-20 rounded-full backdrop-blur-[1.2px]"
                style={{
                  background: [
                    'linear-gradient(180deg, rgba(255,250,236,0.22) 0%, rgba(235,244,255,0.09) 24%, rgba(255,255,255,0.02) 48%, rgba(8,14,26,0.28) 100%)',
                    'radial-gradient(ellipse 68% 42% at 50% 6%, rgba(255,252,240,0.24) 0%, transparent 75%)',
                  ].join(', '),
                  boxShadow:
                    'inset 0 1px 1px rgba(255,252,240,0.38), inset 0 -1px 2px rgba(212,175,55,0.3)',
                }}
              />

              {/* Antique Brass Chronometer Needle Playhead */}
              <div
                className="pointer-events-none absolute inset-y-0.5 z-30 flex -translate-x-1/2 flex-col items-center"
                style={{ left: `${yearToNorm(selectedYear) * 100}%` }}
              >
                <span className="h-1.5 w-2.5 rounded-b-sm bg-[#F4C430] shadow-[0_0_8px_#F4C430]" />
                <span className="w-[2px] flex-1 bg-gradient-to-b from-[#FFFDF7] via-[#F4C430] to-[#FFFDF7] shadow-[0_0_10px_#F4C430]" />
                <span className="h-1.5 w-2.5 rounded-t-sm bg-[#F4C430] shadow-[0_0_8px_#F4C430]" />
              </div>
            </div>

            {/* Clean Era Scale Benchmarks Below Heatmap */}
            <div className="relative mt-1 h-5 font-mono text-[9.5px] text-white/50">
              {SCALE_TICKS.map((tick, i) => (
                <button
                  key={tick.year}
                  type="button"
                  onClick={() => onSelectYear(tick.year)}
                  style={{ left: `${yearToNorm(tick.year) * 100}%` }}
                  className={`absolute top-0 cursor-pointer whitespace-nowrap transition hover:text-[#F4C430] ${
                    i === 0
                      ? ''
                      : i === SCALE_TICKS.length - 1
                      ? '-translate-x-full'
                      : '-translate-x-1/2'
                  } ${tick.className ?? ''}`}
                >
                  {tick.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        </div>
      </div>
    );
  }
);

TimelineScrubber.displayName = 'TimelineScrubber';
