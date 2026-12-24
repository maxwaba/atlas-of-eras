import React, { useId, useMemo, useState } from 'react';
import { HistoricalEvent, POWER_META } from '../data/timelineData';
import {
  SpanishAmericasWikiEntry,
  WIKI_CATEGORY_META,
} from '../data/spanishAmericasWikiArchive';
import { OpenWikiSlug, normalizeWikiSlug } from '../utils/wikiAutoLinker';

/**
 * "Meanwhile Across Earth": what else was happening when the open chapter began.
 *
 * Sits in the normal flow of StoryDrawer. The parent keeps it mounted across
 * chapters, so a reader who collapses the card finds it collapsed on the next one.
 */
export interface SimultaneousWorldPanelProps {
  activeEvent: HistoricalEvent;
  events: HistoricalEvent[];
  wikiArchive: SpanishAmericasWikiEntry[];
  /** Receives an index into `events`. */
  onSelectChapterIndex: (index: number) => void;
  onSelectWikiEntry: (entry: SpanishAmericasWikiEntry) => void;
  onOpenWikiSlug: OpenWikiSlug;
}

/* -------------------------------------------------------------------------- */
/* Years                                                                      */
/* -------------------------------------------------------------------------- */

const CURRENT_YEAR = 2026;

/** There is no year 0: 1 BCE is followed by 1 CE. */
export function yearsBetween(from: number, to: number): number {
  const ordinal = (year: number) => (year < 0 ? year + 1 : year);
  return ordinal(to) - ordinal(from);
}

export function formatAtlasYear(year: number): string {
  if (year < 0) return `${Math.abs(year).toLocaleString('en-US')} BCE`;
  return year < 1000 ? `${year} CE` : `${year}`;
}

const YEAR_SPAN =
  /^(?:c\.\s*)?([\d,.]+M?)\s*(BCE|CE)?\s*[–—-]\s*(?:c\.\s*)?(?:([\d,.]+M?)\s*(BCE|CE)?|(today|present|now))/i;

/** Reads labels such as `c. 1.9M–400,000 BCE`. Returns null for a single date. */
export function parseYearSpan(label: string): [start: number, end: number] | null {
  const match = YEAR_SPAN.exec(label.trim());
  if (!match) return null;
  const [, from, fromEra, to, toEra, openEnd] = match;
  const signed = (digits: string, era: string | undefined) =>
    Math.round(Number(digits.replace(/[,M]/gi, '')) * (/M$/i.test(digits) ? 1_000_000 : 1)) *
    (era?.toUpperCase() === 'BCE' ? -1 : 1);
  // `3500–1750 BCE` names the era once, for both ends.
  const start = signed(from, fromEra ?? toEra);
  const end = openEnd ? CURRENT_YEAR : signed(to, toEra);
  return end >= start ? [start, end] : null;
}

/** Half-width, in years, of the window that counts as "the same moment". */
export function contemporaryWindow(year: number): number {
  if (year < -1000000) return 900000;
  if (year < -300000) return 250000;
  if (year < -100000) return 80000;
  if (year < -50000) return 40000;
  if (year < -30000) return 20000;
  if (year < -15000) return 10000;
  if (year < -8000) return 2500;
  if (year < -300) return 600;
  if (year < 1400) return 90;
  if (year < 1900) return 15;
  return 4;
}

/* -------------------------------------------------------------------------- */
/* Ranking                                                                    */
/* -------------------------------------------------------------------------- */

const CHAPTER_SLOTS = 4;
const PIN_SLOTS = 2;

interface Place {
  lat: number;
  lng: number;
}

type ContemporaryBase = {
  /** Signed years from the open chapter's start. */
  delta: number;
  /** Outside the window, but its dates cover the year the open chapter begins. */
  isUnderWay: boolean;
};

export type Contemporary = ContemporaryBase &
  (
    | { kind: 'chapter'; event: HistoricalEvent; index: number }
    | { kind: 'landmark'; entry: SpanishAmericasWikiEntry }
  );

interface Candidate {
  item: Contemporary;
  place: Place;
  power: HistoricalEvent['power'] | null;
  score: number;
}

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Great-circle distance in degrees, 0 to 180. */
export function angularDistance(a: Place, b: Place): number {
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const cosine =
    Math.sin(lat1) * Math.sin(lat2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.cos(toRadians(a.lng - b.lng));
  return (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
}

/** The camera can sit off-center to clear the HUD, so prefer the landmark itself. */
const placeOf = (event: HistoricalEvent): Place => event.beaconCoord ?? event.camera;

/** 0 next door, 1 from a quarter of the globe away. */
const farness = (a: Place, b: Place) => Math.min(angularDistance(a, b) / 90, 1);

/** Takes the best candidate, then the best one that is also far from those already taken. */
function pickSpread(
  candidates: Candidate[],
  count: number,
  taken: Candidate[]
): Candidate[] {
  const pool = [...candidates];
  const picked: Candidate[] = [];
  while (picked.length < count && pool.length > 0) {
    const others = [...taken, ...picked];
    const value = ({ score, place, power }: Candidate) => {
      if (others.length === 0) return score;
      const spread = Math.min(...others.map((o) => farness(place, o.place)));
      const repeatsPower =
        power !== null && power !== 'world' && others.some((o) => o.power === power);
      return score + spread - (repeatsPower ? 0.3 : 0);
    };
    let best = 0;
    pool.forEach((candidate, i) => {
      if (value(candidate) > value(pool[best])) best = i;
    });
    picked.push(...pool.splice(best, 1));
  }
  return picked;
}

const byYear = (a: Candidate, b: Candidate) => a.item.delta - b.item.delta;

export interface ContemporaryWorld {
  window: number;
  /** Chapters first. Landmarks take the slots that chapters can't fill. */
  main: Contemporary[];
  /** Nearest-year Wikipedia pins, none of them repeated from `main`. */
  pins: Contemporary[];
}

export function findContemporaries(
  activeEvent: HistoricalEvent,
  events: HistoricalEvent[],
  wikiArchive: SpanishAmericasWikiEntry[]
): ContemporaryWorld {
  const { year } = activeEvent;
  const here = placeOf(activeEvent);
  const window = contemporaryWindow(year);

  const chapters: Candidate[] = [];
  events.forEach((event, index) => {
    if (event.id === activeEvent.id) return;
    const delta = yearsBetween(year, event.year);
    const isInWindow = Math.abs(delta) <= window;
    const span = parseYearSpan(event.yearDisplay);
    const length = span ? yearsBetween(span[0], span[1]) : 0;
    // A chapter that covers thousands of years says little about one moment.
    const isUnderWay =
      !isInWindow &&
      span !== null &&
      span[0] <= year &&
      span[1] >= year &&
      length <= window * 40;
    if (!isInWindow && !isUnderWay) return;
    const closeness = isInWindow
      ? 1 - Math.abs(delta) / (window * 2)
      : 0.3 * (1 - length / (window * 40));
    const place = placeOf(event);
    chapters.push({
      item: { kind: 'chapter', event, index, delta, isUnderWay },
      place,
      power: event.power,
      score:
        farness(here, place) +
        closeness * 0.6 +
        (event.power === activeEvent.power ? 0 : 0.25) +
        event.importance * 0.04,
    });
  });
  const pickedChapters = pickSpread(chapters, CHAPTER_SLOTS, []);

  // Never repeat an article that a listed chapter is about. One that a chapter only
  // links to covers the same story, so it ranks below everything else.
  const usedSlugs = new Set<string>();
  const linkedSlugs = new Set<string>();
  const noteSlugs = ({ assets }: HistoricalEvent) => {
    usedSlugs.add(normalizeWikiSlug(assets.wikiSlug));
    assets.relatedWiki?.forEach((link) => linkedSlugs.add(normalizeWikiSlug(link.slug)));
  };
  noteSlugs(activeEvent);
  pickedChapters.forEach(({ item }) => {
    if (item.kind === 'chapter') noteSlugs(item.event);
  });

  const landmarks = (closenessWeight: number): Candidate[] =>
    wikiArchive.flatMap((entry) => {
      const delta = yearsBetween(year, entry.year);
      if (Math.abs(delta) > window) return [];
      const slug = normalizeWikiSlug(entry.wikiSlug);
      if (usedSlugs.has(slug)) return [];
      return {
        item: { kind: 'landmark' as const, entry, delta, isUnderWay: false },
        place: entry,
        power: null,
        score:
          farness(here, entry) +
          (1 - Math.abs(delta) / (window * 2)) * closenessWeight -
          (linkedSlugs.has(slug) ? 3 : 0),
      };
    });

  const fillers = pickSpread(
    landmarks(0.6),
    CHAPTER_SLOTS - pickedChapters.length,
    pickedChapters
  );
  fillers.forEach(({ item }) => {
    if (item.kind === 'landmark') usedSlugs.add(normalizeWikiSlug(item.entry.wikiSlug));
  });
  // For these the year matters more than the distance.
  const pins = pickSpread(landmarks(2), PIN_SLOTS, [...pickedChapters, ...fillers]);

  return {
    window,
    main: [...pickedChapters.sort(byYear), ...fillers.sort(byYear)].map((c) => c.item),
    pins: pins.sort(byYear).map((c) => c.item),
  };
}

/* -------------------------------------------------------------------------- */
/* Labels                                                                     */
/* -------------------------------------------------------------------------- */

/** Early dates are estimates, so their gaps are rounded and marked `c.` */
export function describeDelta(activeYear: number, item: Contemporary): string {
  if (item.isUnderWay) return 'Under way';
  const isEstimate = activeYear < 1000;
  if (item.delta === 0) return isEstimate ? 'About the same time' : 'Same year';
  const gap = Math.abs(item.delta);
  const step = gap >= 10000 ? 1000 : gap >= 1000 ? 100 : 10;
  const years = isEstimate && gap >= 20 ? Math.round(gap / step) * step : gap;
  return `${isEstimate ? 'c. ' : ''}${years.toLocaleString('en-US')} ${
    years === 1 ? 'yr' : 'yrs'
  } ${item.delta > 0 ? 'later' : 'earlier'}`;
}

/** Some labels already start with `c.`, and `APR 22, 1500` is an exact date. */
const circa = (label: string) =>
  /^(c\.|[a-z]{3,9}\s+\d)/i.test(label) ? label : `c. ${label}`;

const ContemporaryRow: React.FC<{
  item: Contemporary;
  activeYear: number;
  onJump: () => void;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ item, activeYear, onJump, onOpenWikiSlug }) => {
  const isChapter = item.kind === 'chapter';
  const { title, region } = isChapter ? item.event : item.entry;
  const source = isChapter
    ? POWER_META[item.event.power]
    : WIKI_CATEGORY_META[item.entry.category];
  const label = isChapter ? POWER_META[item.event.power].shortLabel : source.label;
  const dateLabel = isChapter
    ? item.event.yearDisplay
    : formatAtlasYear(item.entry.year);

  return (
    <li className="flex items-stretch overflow-hidden rounded-lg border border-white/10 bg-black/30 transition hover:border-[#F4C430]/50">
      <button
        type="button"
        onClick={onJump}
        title={isChapter ? 'Open this chapter' : 'Show this place on the globe'}
        className="group min-w-0 flex-1 cursor-pointer px-2.5 py-2 text-left transition hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#5CE1E6]"
      >
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: source.color }}
          />
          <span className="shrink-0 font-mono text-[10px] font-bold text-[#F4C430]">
            {describeDelta(activeYear, item)}
          </span>
          <span className="min-w-0 flex-1 truncate text-[10px] text-[#E8DFCA]/65">
            {dateLabel}
          </span>
          <span className="shrink-0 rounded border border-white/15 px-1.5 text-[10px] font-semibold text-[#E8DFCA]/80 transition group-hover:border-[#F4C430]/60 group-hover:text-[#F4C430]">
            Jump ⌖
          </span>
        </span>
        <span className="mt-1 line-clamp-2 font-serif text-[12px] font-bold text-white transition group-hover:text-[#F4C430]">
          {title}
        </span>
        <span className="block truncate text-[10.5px] text-[#E8DFCA]/70">
          <span style={{ color: source.color }}>{label}</span> · {region}
        </span>
      </button>
      <button
        type="button"
        onClick={() =>
          isChapter
            ? onOpenWikiSlug(item.event.assets.wikiSlug)
            : onOpenWikiSlug(item.entry.wikiSlug, item.entry.title)
        }
        aria-label={`Read about ${title} on Wikipedia, in the atlas`}
        title="Read the Wikipedia summary"
        className="grid w-11 shrink-0 cursor-pointer place-items-center border-l border-white/10 font-serif text-sm font-bold text-[#5CE1E6] transition hover:bg-[#5CE1E6]/15 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#5CE1E6]"
      >
        W
      </button>
    </li>
  );
};

export const SimultaneousWorldPanel: React.FC<SimultaneousWorldPanelProps> =
  React.memo(
    ({
      activeEvent,
      events,
      wikiArchive,
      onSelectChapterIndex,
      onSelectWikiEntry,
      onOpenWikiSlug,
    }) => {
      const bodyId = useId();
      const [isOpen, setIsOpen] = useState(true);
      const { window, main, pins } = useMemo(
        () => findContemporaries(activeEvent, events, wikiArchive),
        [activeEvent, events, wikiArchive]
      );

      const renderRow = (item: Contemporary) => (
        <ContemporaryRow
          key={item.kind === 'chapter' ? item.event.id : item.entry.id}
          item={item}
          activeYear={activeEvent.year}
          onJump={() =>
            item.kind === 'chapter'
              ? onSelectChapterIndex(item.index)
              : onSelectWikiEntry(item.entry)
          }
          onOpenWikiSlug={onOpenWikiSlug}
        />
      );

      return (
        <section
          aria-label="Meanwhile across Earth"
          className="overflow-hidden rounded-xl border border-[#5CE1E6]/25 bg-gradient-to-b from-[#5CE1E6]/[0.07] to-white/[0.02]"
        >
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={bodyId}
            onClick={() => setIsOpen((v) => !v)}
            className="flex min-h-11 w-full cursor-pointer items-center gap-2 px-3 py-2 text-left transition hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#5CE1E6]"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#5CE1E6]">
                🌍 Meanwhile Across Earth
              </span>
              <span className="block truncate font-mono text-[10px] text-[#E8DFCA]/70">
                {circa(activeEvent.yearDisplay)} · within{' '}
                {window.toLocaleString('en-US')} years
              </span>
            </span>
            <span
              aria-hidden="true"
              className={`shrink-0 text-xs text-[#E8DFCA]/60 transition-transform ${
                isOpen ? 'rotate-180' : ''
              }`}
            >
              ▼
            </span>
          </button>

          <div id={bodyId} hidden={!isOpen} className="px-2.5 pb-2.5">
            {main.length > 0 && <ul className="space-y-1.5">{main.map(renderRow)}</ul>}
            {pins.length > 0 && (
              <>
                <p className="mt-2.5 mb-1.5 px-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#E8DFCA]/60">
                  Wikipedia pins near this year
                </p>
                <ul className="space-y-1.5">{pins.map(renderRow)}</ul>
              </>
            )}
            {main.length + pins.length === 0 && (
              <p className="px-0.5 text-[11px] text-[#E8DFCA]/70">
                Nothing else in the atlas falls within{' '}
                {window.toLocaleString('en-US')} years of this chapter.
              </p>
            )}
          </div>
        </section>
      );
    }
  );

SimultaneousWorldPanel.displayName = 'SimultaneousWorldPanel';

export default SimultaneousWorldPanel;
