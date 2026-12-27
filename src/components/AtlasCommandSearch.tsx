import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { HistoricalEvent, POWER_META } from '../data/timelineData';
import {
  SpanishAmericasWikiEntry,
  WIKI_CATEGORY_META,
} from '../data/spanishAmericasWikiArchive';
// Types only: the overlay and genealogy modules hold map geometry, so their data
// loads the first time the palette opens.
import type { GuidedDocumentaryEpisode } from '../data/guidedDocumentaryEpisodes';
import type { HomininSpecies, HumanMigrationRoute } from '../data/humanGenealogyData';
import { registerOpenPalette } from '../hooks/useCommandSearchShortcut';
import { normalizeWikiSlug } from '../utils/wikiAutoLinker';
import { nearbyYearSpan } from '../utils/timelineScale';
import { formatAtlasYear, parseYearSpan } from './SimultaneousWorldPanel';

/**
 * Search and table of contents for the whole atlas.
 *
 * ```tsx
 * const [isSearchOpen, setIsSearchOpen] = useState(false);
 * const openSearch = useCallback(() => setIsSearchOpen(true), []);
 * useCommandSearchShortcut(openSearch); // ⌘K, Ctrl+K, and /
 *
 * <AtlasCommandSearch isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} … />
 * ```
 *
 * Every action closes the palette first, then calls its handler. Map overlays, genealogy,
 * episodes, and tools appear only when their props are passed.
 */
export interface AtlasCommandSearchProps {
  isOpen: boolean;
  onClose: () => void;
  events: HistoricalEvent[];
  activeIndex: number;
  wikiArchive: SpanishAmericasWikiEntry[];
  /** Receives an index into `events`. */
  onSelectChapterIndex: (index: number) => void;
  onSelectWikiEntry: (entry: SpanishAmericasWikiEntry) => void;
  onOpenWikiSlug: (slug: string, title?: string) => void;
  onActivateOverlayId?: (overlayId: string) => void;
  /** `routeId` is a migration route ID or a hominin ID. The globe overlay draws both. */
  onSelectMigrationRoute?: (
    routeId: string,
    flyTarget?: { lng: number; lat: number; zoom: number }
  ) => void;
  /** Panels to list with the guided episodes. Pass a stable array. */
  tools?: SearchTool[];
  onPlayEpisode?: (episode: GuidedDocumentaryEpisode) => void;
  /** Defaults to `HISTORICAL_OVERLAY_META`. */
  overlaysMeta?: OverlaySearchMeta[];
  /** Defaults to `HOMININ_SPECIES` followed by `HUMAN_MIGRATION_ROUTES`. */
  genealogyItems?: GenealogySearchItem[];
}

export interface SearchTool {
  id: string;
  icon: string;
  title: string;
  detail: string;
  /** Other words that people may type for it */
  keywords: string;
  onOpen: () => void;
}

export interface OverlaySearchMeta {
  id: string;
  title: string;
  eraLabel: string;
  description: string;
  icon: string;
  color: string;
  wikiSlug?: string;
  legendItems?: { label: string }[];
}

export type GenealogySearchItem = HomininSpecies | HumanMigrationRoute;

/* -------------------------------------------------------------------------- */
/* Text matching                                                              */
/* -------------------------------------------------------------------------- */

const FOLDED_CHARS: Record<string, string> = {
  '’': "'", '‘': "'", 'ʼ': "'", 'ʻ': "'", '“': '"', '”': '"',
  '–': '-', '—': '-', '\u00a0': ' ', ø: 'o', Ø: 'o', ł: 'l', Ł: 'l', ı: 'i',
};

/**
 * Lowercases and drops accents, one character for one, so an index into the folded
 * text is also an index into the original.
 */
export const fold = (text: string) =>
  text
    .replace(/[^\x00-\x7f]/g, (c) => FOLDED_CHARS[c] ?? c.normalize('NFD')[0])
    .toLowerCase();

const isWordChar = (char: string | undefined) =>
  char !== undefined && /[\p{L}\p{N}]/u.test(char);

/** 1 for a whole word, less for the start of a word, and least for the middle of one. */
function matchQuality(folded: string, token: string): number {
  let best = 0;
  for (let i = folded.indexOf(token); i !== -1; i = folded.indexOf(token, i + 1)) {
    if (!isWordChar(folded[i - 1])) {
      if (!isWordChar(folded[i + token.length])) return 1;
      // `ai` means AI long before it means Buenos Aires.
      best = token.length > 2 ? 0.75 : 0.3;
    } else if (token.length >= 4) {
      best = Math.max(best, 0.35);
    }
  }
  return best;
}

interface YearTerm {
  from: number;
  to: number;
  /** Digits as typed, for text such as `Boeing 737`. Null when an era rules that out. */
  digits: string | null;
}

interface ParsedQuery {
  tokens: string[];
  years: YearTerm[];
}

const STOP_WORDS = new Set(['a', 'an', 'and', 'at', 'in', 'of', 'on', 'the', 'to']);
const YEAR_TERM =
  /(?:^|\s)(?:c\.\s*|ad\s+)?(\d{1,3}(?:,\d{3})+|\d{1,7}|\d+\.\d+(?=k|m|\s*million\s*bc))(k|m|\s*million(?=\s*bc))?(s?)(?:\s*(bce|bc|ce|ad))?(?=\s|$)/g;

/** Reads years in any common form: `1492`, `300,000 BCE`, `65k bc`, `3.3m bc`, `476 CE`, `1940s`. */
export function parseQuery(query: string): ParsedQuery {
  const folded = fold(query.normalize('NFC'))
    .replace(/\b(wwii|ww ii|world war (?:ii|2|two)|second world war)\b/g, 'ww2')
    .replace(/\b(wwi|ww i|world war (?:i|1|one)|first world war)\b/g, 'ww1')
    .trim();
  const years: YearTerm[] = [];
  const rest = folded.replace(YEAR_TERM, (match, digits, unit, plural, era) => {
    const scale = unit ? (unit === 'k' ? 1000 : 1_000_000) : 1;
    const value = Math.round(Number(digits.replace(/,/g, '')) * scale);
    // `Apollo 11` and `Voyager 2` aren't years.
    if (value === 0 || (!era && value < 100)) return match;
    // A bare number later than today can only be a BCE date.
    const isBce = era ? era.startsWith('b') : value > 2026;
    const year = isBce ? -value : value;
    const decade = plural && !isBce && value % 10 === 0 ? (value % 100 === 0 ? 99 : 9) : 0;
    years.push({ from: year, to: year + decade, digits: era || unit ? null : digits });
    return ' ';
  });
  const words = rest.split(/\s+/).filter(Boolean);
  const tokens = words.filter((word) => !STOP_WORDS.has(word));
  return { tokens: tokens.length + years.length > 0 ? tokens : words, years };
}

/* -------------------------------------------------------------------------- */
/* Index                                                                      */
/* -------------------------------------------------------------------------- */

type ItemKind = 'chapter' | 'wiki' | 'overlay' | 'genealogy' | 'tool';

type ItemTarget =
  | { kind: 'chapter'; index: number }
  | { kind: 'wiki'; entry: SpanishAmericasWikiEntry }
  | { kind: 'overlay'; id: string }
  | { kind: 'genealogy'; item: GenealogySearchItem }
  | { kind: 'tool'; tool: SearchTool }
  | { kind: 'tool'; episode: GuidedDocumentaryEpisode };

interface SearchField {
  text: string;
  folded: string;
  weight: number;
  /** Shown before the excerpt when this field is the only reason for a match. */
  label?: string;
  /** Prose mentions too many years to count as a match for one. */
  isProse?: boolean;
}

export interface SearchItem {
  key: string;
  target: ItemTarget;
  title: string;
  dateLabel: string;
  detail: string;
  badge: string;
  color: string;
  year: number | null;
  span: [number, number] | null;
  importance: number;
  wiki: { slug: string; title?: string } | null;
  fields: SearchField[];
  focuses: Set<FocusId>;
}

const field = (
  text: string,
  weight: number,
  extra: Pick<SearchField, 'label' | 'isProse'> = {}
): SearchField => ({ text, folded: fold(text), weight, ...extra });

const slugWords = (slug: string) => normalizeWikiSlug(slug).replace(/_/g, ' ');

/** Names that people type but the atlas text spells another way. */
function aliasesFor(folded: string): string {
  const aliases: string[] = [];
  if (/\bworld war ii\b/.test(folded)) aliases.push('ww2');
  if (/\bworld war i\b|\bgreat war\b|\bworld-war-i\b/.test(folded)) aliases.push('ww1');
  if (/\bsoviet\b/.test(folded)) aliases.push('ussr russia');
  if (/\bussr\b/.test(folded)) aliases.push('soviet russia');
  return aliases.join(' ');
}

export type FocusId =
  | 'all'
  | 'origins'
  | 'ancient'
  | 'spain'
  | 'portugal'
  | 'ww2'
  | 'ussr'
  | 'space'
  | 'internet'
  | 'ai';

export const FOCUS_PILLS: { id: FocusId; label: string }[] = [
  { id: 'all', label: 'All Eras' },
  { id: 'origins', label: '🦴 Origins & DNA' },
  { id: 'ancient', label: '🏛️ Ancient & Medieval' },
  { id: 'spain', label: '👑 Spain' },
  { id: 'portugal', label: '🇵🇹 Portugal & Brazil' },
  { id: 'ww2', label: '⚔️ WWII' },
  { id: 'ussr', label: '☭ USSR' },
  { id: 'space', label: '🚀 Space Race' },
  { id: 'internet', label: '🌐 Internet' },
  { id: 'ai', label: '🧠 AI' },
];

const FOCUS_WORDS = {
  origins:
    /\b(dna|genomes?|genetics?|hominins?|neanderthals?|denisovans?|homo|paleolithic|admixture|beringia)\b/,
  spain:
    /\b(spain|spanish|hispan\w*|iberian?|castil\w*|catalonia|andalus\w*|al-andalus|visigoth\w*|seville|toledo|granada|madrid|viceroyalt\w*|encomienda)\b/,
  spanishAmericas:
    /\b(mexico|peru|colombia|cuba|chile|argentina|bolivia|venezuela|ecuador|guatemala|paraguay|puerto rico|philippines)\b/,
  portugal:
    /\b(por|portug\w*|brazil\w*|luso|lisbon|azores|madeira|angola|goa|macau|cabral|vasco da gama)\b/,
  ww2: /\b(ww2|world war ii|nazi|holocaust|axis|d-day|hiroshima|pearl harbor)\b/,
  ussr: /\b(ussr|soviets?|stalin\w*|lenin|gulag|bolshevik|kremlin|chernobyl|warsaw pact|iron curtain)\b/,
  space:
    /\b(space\w*|cosmodrome|apollo|sputnik|gagarin|vostok|soyuz|moon|lunar|mars|orbit\w*|rockets?|v-2|satellites?|nasa|jet propulsion|iss|hubble|webb telescope|voyager|artemis|shuttle|baikonur)\b/,
  internet:
    /\b(internet|arpanet|tcp\w*|world wide web|web|www|cern|e-?mail|wikipedia|browser|linux|smartphones?|iphone|cloud|fiber|cables?|silicon valley|microprocessor|personal computer|computing|transistor|microsoft|apple|mother of all demos)\b/,
  ai: /\b(ai|artificial intelligence|neural|machine learning|deep learning|deep blue|deepmind|turing|perceptrons?|dartmouth|shakey|transformers|attention is all|alexnet|imagenet|alphago|alphafold|gpt\S*|chatgpt|openai|llms?|language models?|nvidia|gpus?|tsmc|asml|chips?|semiconductors?)\b/,
};

/**
 * Sorts an item by rules instead of a list of IDs, so chapters added later land under
 * the right pills. `text` is the item's folded ID, title, era, and region.
 */
function classify(
  kind: ItemKind,
  text: string,
  year: number | null,
  power: HistoricalEvent['power'] | null
): Set<FocusId> {
  const found = new Set<FocusId>(['all']);
  const add = (id: FocusId, matches: boolean) => {
    if (matches) found.add(id);
  };
  const isPin = kind === 'wiki';
  const isAfter = (from: number) => year === null || year >= from;
  add(
    'origins',
    kind === 'genealogy' ||
      (year !== null && year <= -9000) ||
      FOCUS_WORDS.origins.test(text)
  );
  add('ancient', year !== null && year > -10000 && year < 1400);
  // IDs that start with `w-` belong to the archive of the Spanish presence in the Americas.
  add(
    'spain',
    power === 'spain' ||
      (!power || power === 'world' ? FOCUS_WORDS.spain.test(text) : false) ||
      (isPin && isAfter(1492) && /^w-/.test(text)) ||
      (isPin && /^world-esp-/.test(text) && FOCUS_WORDS.spanishAmericas.test(text))
  );
  add('portugal', power === 'portugal' || FOCUS_WORDS.portugal.test(text));
  add(
    'ww2',
    FOCUS_WORDS.ww2.test(text) ||
      (kind === 'chapter' && year !== null && year >= 1939 && year <= 1945)
  );
  add('ussr', power === 'ussr' || (isAfter(1917) && FOCUS_WORDS.ussr.test(text)));
  add('space', isAfter(1926) && FOCUS_WORDS.space.test(text));
  add('internet', isAfter(1936) && FOCUS_WORDS.internet.test(text));
  add('ai', isAfter(1936) && FOCUS_WORDS.ai.test(text));
  return found;
}

export function buildChapterItems(events: HistoricalEvent[]): SearchItem[] {
  return events.map((event, index) => {
    const { assets, power } = event;
    const { label, shortLabel, color } = POWER_META[power];
    const voyages = event.routes.flatMap(({ name, vessel }) =>
      vessel ? [vessel.character, vessel.vesselName, name] : [name]
    );
    const headline = [event.title, event.chapterTitle, event.era, event.region].join(' ');
    return {
      key: `chapter-${event.id}`,
      target: { kind: 'chapter', index },
      title: event.title,
      dateLabel: event.yearDisplay,
      detail: event.region,
      badge: `${event.chapterNumber}`,
      color,
      year: event.year,
      span: parseYearSpan(event.yearDisplay),
      importance: event.importance,
      wiki: { slug: assets.wikiSlug },
      fields: [
        field(event.title, 10),
        field(event.chapterTitle, 8, { label: 'Chapter' }),
        field(event.region, 7),
        field(event.yearDisplay, 6),
        ...voyages.map((name) => field(name, 6, { label: 'Voyage' })),
        field(event.era, 5, { label: 'Era' }),
        field(slugWords(assets.wikiSlug), 5, { label: 'Wikipedia' }),
        ...(assets.relatedWiki ?? []).map((link) =>
          field(link.title, 4.5, { label: 'Related' })
        ),
        field(event.viceroyalty, 4, { label: 'Polity' }),
        field(`${label} ${shortLabel}`, 4, { label: 'Power' }),
        field(`${event.id.replace(/-/g, ' ')} ${aliasesFor(fold(headline))}`, 4),
        field(event.summary, 2, { isProse: true }),
      ],
      focuses: classify('chapter', fold(`${event.id} ${headline}`), event.year, power),
    };
  });
}

export function buildWikiItems(archive: SpanishAmericasWikiEntry[]): SearchItem[] {
  return [...archive]
    .sort((a, b) => a.year - b.year)
    .map((entry) => {
      const { label, color } = WIKI_CATEGORY_META[entry.category];
      const dateLabel = formatAtlasYear(entry.year);
      const headline = `${entry.title} ${entry.region}`;
      return {
        key: `wiki-${entry.id}`,
        target: { kind: 'wiki', entry },
        title: entry.title,
        dateLabel,
        detail: entry.region,
        badge: 'W',
        color,
        year: entry.year,
        span: null,
        importance: 1,
        wiki: { slug: entry.wikiSlug, title: entry.title },
        fields: [
          field(entry.title, 10),
          field(entry.region, 7),
          field(dateLabel, 6),
          field(slugWords(entry.wikiSlug), 6, { label: 'Article' }),
          field(label, 3, { label: 'Topic' }),
          field(`${entry.id.replace(/-/g, ' ')} ${aliasesFor(fold(headline))}`, 3),
          field(entry.blurb, 2, { isProse: true }),
        ],
        focuses: classify('wiki', fold(`${entry.id} ${headline}`), entry.year, null),
      };
    });
}

/** Names drawn on a map that its title, legend, and description leave out. */
const OVERLAY_PLACE_NAMES: Record<string, string> = {
  'cradles-of-writing-agriculture':
    'Sumer cuneiform, Egyptian hieroglyphs, Shang oracle bones, Olmec, Zapotec & Maya scripts, Proto-Sinaitic, Göbekli Tepe, Stonehenge, Newgrange, Carnac',
};

export function buildOverlayItems(overlays: OverlaySearchMeta[]): SearchItem[] {
  return overlays.map((overlay) => {
    const span = parseYearSpan(overlay.eraLabel);
    const legend = (overlay.legendItems ?? []).map((item) => item.label);
    const text = [overlay.id, overlay.title, ...legend].join(' ');
    return {
      key: `overlay-${overlay.id}`,
      target: { kind: 'overlay', id: overlay.id },
      title: overlay.title,
      dateLabel: overlay.eraLabel,
      detail: overlay.description,
      badge: overlay.icon,
      color: overlay.color,
      year: span?.[0] ?? null,
      span,
      importance: 2,
      wiki: overlay.wikiSlug ? { slug: overlay.wikiSlug } : null,
      fields: [
        field(overlay.title, 10),
        field(overlay.eraLabel, 6),
        ...legend.map((label) => field(label, 6, { label: 'Legend' })),
        field(OVERLAY_PLACE_NAMES[overlay.id] ?? '', 5, { label: 'On the map' }),
        field(`${overlay.id.replace(/-/g, ' ')} map overlay ${aliasesFor(fold(text))}`, 4),
        field(overlay.description, 3, { isProse: true }),
      ],
      focuses: classify('overlay', fold(text), span?.[0] ?? null, null),
    };
  });
}

export function buildGenealogyItems(items: GenealogySearchItem[]): SearchItem[] {
  return items.map((item) => {
    const isHominin = 'nickname' in item;
    const start = isHominin ? -item.startKa * 1000 : item.startYear;
    // Our own species is still here, but it shouldn't match every year ever typed.
    const end = isHominin ? (item.endKa === 0 ? start : -item.endKa * 1000) : item.endYear;
    const haplogroups = isHominin ? [] : [...item.yDna, ...item.mtDna];
    return {
      key: `genealogy-${item.id}`,
      target: { kind: 'genealogy', item },
      title: item.name,
      dateLabel: item.dateLabel,
      detail: isHominin ? item.nickname : item.summary,
      badge: isHominin ? '🦴' : '🧬',
      color: item.color,
      year: start,
      span: [start, end],
      importance: 2,
      wiki: item.wikiLinks[0] ? { slug: item.wikiLinks[0].slug } : null,
      fields: [
        field(item.name, 10),
        ...(isHominin ? [field(item.nickname, 7), field(item.rangeLabel, 5)] : []),
        field(item.dateLabel, 5),
        ...item.sites.map((site) => field(`${site.name}, ${site.place}`, 6, { label: 'Site' })),
        ...haplogroups.map((name) => field(name, 5, { label: 'Haplogroup' })),
        ...item.wikiLinks.map((link) => field(link.title, 4.5, { label: 'Related' })),
        field(
          `${item.id.replace(/-/g, ' ')} ${isHominin ? 'hominin human species' : 'human migration route'} dna genealogy`,
          4
        ),
        field(item.summary, 2, { isProse: true }),
      ],
      focuses: classify('genealogy', fold(`${item.id} ${item.name}`), start, null),
    };
  });
}

export function buildToolItems(tools: SearchTool[]): SearchItem[] {
  return tools.map((tool) => ({
    key: `tool-${tool.id}`,
    target: { kind: 'tool', tool },
    title: tool.title,
    dateLabel: 'Interactive tool',
    detail: tool.detail,
    badge: tool.icon,
    color: '#A5B4FC',
    year: null,
    span: null,
    importance: 2,
    wiki: null,
    fields: [field(tool.title, 10), field(tool.keywords, 6), field(tool.detail, 3)],
    focuses: classify('tool', fold(`${tool.title} ${tool.keywords}`), null, null),
  }));
}

export function buildEpisodeItems(episodes: GuidedDocumentaryEpisode[]): SearchItem[] {
  return episodes.map((episode) => ({
    key: `episode-${episode.id}`,
    target: { kind: 'tool', episode },
    title: episode.shortTitle,
    dateLabel: episode.eraLabel,
    detail: `Guided episode in ${episode.stops.length} stops. ${episode.summary}`,
    badge: '🎬',
    color: episode.accentColor,
    year: null,
    span: null,
    importance: 2,
    wiki: null,
    fields: [
      field(episode.shortTitle, 10),
      field(episode.title, 8),
      field('guided documentary episode audio narrated tour', 6),
      ...episode.stops.map((stop) => field(stop.headline, 4, { label: 'Stop' })),
      field(episode.summary, 3, { isProse: true }),
    ],
    focuses: classify('tool', fold(`${episode.id} ${episode.title}`), null, null),
  }));
}

/** The atlas data never changes at run time, so each array is indexed once. */
function cachedIndex<T>(build: (source: T[]) => SearchItem[]) {
  const cache = new WeakMap<T[], SearchItem[]>();
  return (source: T[]) => {
    let items = cache.get(source);
    if (!items) {
      items = build(source);
      cache.set(source, items);
    }
    return items;
  };
}

const chapterItems = cachedIndex(buildChapterItems);
const wikiItems = cachedIndex(buildWikiItems);
const overlayItems = cachedIndex(buildOverlayItems);
const genealogyItemsFor = cachedIndex(buildGenealogyItems);
const toolItems = cachedIndex(buildToolItems);
const episodeItems = cachedIndex(buildEpisodeItems);

/* -------------------------------------------------------------------------- */
/* Search                                                                     */
/* -------------------------------------------------------------------------- */

function yearScore(item: SearchItem, { from, to }: YearTerm) {
  if (item.year === null) return { score: 0, isNearby: false };
  if (item.year >= from && item.year <= to) return { score: 12, isNearby: false };
  const [start, end] = item.span ?? [item.year, item.year];
  if (start <= to && end >= from) {
    // A chapter about a few years says more about one of them than a chapter on an age.
    return { score: 9 - Math.min(6, Math.log10(end - start + 1) * 2), isNearby: false };
  }
  const gap = start > to ? start - to : from - end;
  const reach = nearbyYearSpan(from);
  return { score: gap <= reach ? 2 * (1 - gap / (reach + 1)) : 0, isNearby: true };
}

function scoreItem(item: SearchItem, { tokens, years }: ParsedQuery) {
  let total = 0;
  let isNearby = false;
  for (const token of tokens) {
    let best = 0;
    for (const { folded, weight } of item.fields) {
      if (weight > best) best = Math.max(best, weight * matchQuality(folded, token));
    }
    if (best === 0) return null;
    total += best;
  }
  for (const term of years) {
    const byYear = yearScore(item, term);
    const byText = term.digits
      ? Math.max(
          ...item.fields.map((f) =>
            f.isProse ? 0 : f.weight * 0.6 * matchQuality(f.folded, term.digits!)
          )
        )
      : 0;
    if (byYear.score === 0 && byText === 0) return null;
    total += Math.max(byYear.score, byText);
    isNearby ||= byYear.isNearby && byText === 0;
  }
  total /= tokens.length + years.length;
  const title = item.fields[0].folded;
  if (tokens.length > 0 && title.startsWith(tokens[0])) total += 1;
  if (tokens.length > 1) {
    const phrase = tokens.join(' ');
    const holder = item.fields.find((f) => f.folded.includes(phrase));
    if (holder) total += holder.weight * 0.3;
  }
  return { score: total + item.importance * 0.3, isNearby };
}

export interface SearchHit {
  item: SearchItem;
  score: number;
}

/** Best match first. Neighboring years appear only when no item covers the year itself. */
export function searchItems(items: SearchItem[], query: ParsedQuery): SearchHit[] {
  const hits = items.flatMap((item) => {
    const result = scoreItem(item, query);
    return result ? [{ item, ...result }] : [];
  });
  const exact = hits.filter((hit) => !hit.isNearby);
  return (exact.length > 0 ? exact : hits).sort((a, b) => b.score - a.score);
}

const EXCERPT_LENGTH = 180;
/** Characters kept before the match. Few enough that a phone still shows the match. */
const EXCERPT_LEAD = 14;

/** The passage that matched, when the title, date, and place don't explain the match. */
function findExcerpt(item: SearchItem, tokens: string[]) {
  const shown = fold(`${item.title} ${item.dateLabel} ${item.detail}`);
  const hidden = tokens.find((token) => matchQuality(shown, token) === 0);
  if (!hidden) return null;
  const source = item.fields
    .filter((f) => (f.label || f.isProse) && matchQuality(f.folded, hidden) > 0)
    .sort((a, b) => b.weight - a.weight)[0];
  if (!source) return null;
  const at = source.folded.indexOf(hidden);
  const cut = at > EXCERPT_LEAD * 2 ? source.text.indexOf(' ', at - EXCERPT_LEAD) + 1 : 0;
  const start = Math.min(cut, at);
  const text = source.text.slice(start, start + EXCERPT_LENGTH);
  return { label: source.label, text: `${start > 0 ? '…' : ''}${text}` };
}

const Highlighted: React.FC<{ text: string; tokens: string[] }> = ({ text, tokens }) => {
  if (tokens.length === 0) return <>{text}</>;
  const folded = fold(text);
  const isLit = new Array<boolean>(text.length).fill(false);
  for (const token of tokens) {
    for (let i = folded.indexOf(token); i !== -1; i = folded.indexOf(token, i + 1)) {
      if (token.length < 4 && isWordChar(folded[i - 1])) continue;
      isLit.fill(true, i, i + token.length);
    }
  }
  const parts: React.ReactNode[] = [];
  for (let start = 0; start < text.length; ) {
    let end = start;
    while (end < text.length && isLit[end] === isLit[start]) end++;
    const part = text.slice(start, end);
    parts.push(
      isLit[start] ? (
        <mark key={start} className="rounded-sm bg-[#F4C430]/25 text-[#FFE08A]">
          {part}
        </mark>
      ) : (
        part
      )
    );
    start = end;
  }
  return <>{parts}</>;
};

/** Finds the article that best fits a free-text query. Null means there isn't one. */
async function findWikipediaArticle(
  query: string,
  signal: AbortSignal
): Promise<string | null> {
  const params = new URLSearchParams({
    action: 'query',
    list: 'search',
    srsearch: query,
    srlimit: '1',
    srnamespace: '0',
    srprop: '',
    format: 'json',
    formatversion: '2',
    origin: '*',
  });
  const response = await fetch(`https://en.wikipedia.org/w/api.php?${params}`, { signal });
  if (!response.ok) throw new Error(`Wikipedia returned HTTP ${response.status}`);
  const data: { query?: { search?: { title: string }[] } } = await response.json();
  return data.query?.search?.[0]?.title ?? null;
}

/* -------------------------------------------------------------------------- */
/* Eras                                                                       */
/* -------------------------------------------------------------------------- */

interface Era {
  id: string;
  icon: string;
  name: string;
  range: string;
  color: string;
  /** First year of the era. Each one runs until the next begins. */
  from: number;
}

const ERAS: Era[] = [
  { id: 'early-stone-age', icon: '🪨', name: 'Early Stone Age', range: '3.7M–300,000 BCE', color: '#E0A458', from: -Infinity },
  { id: 'origins', icon: '🦴', name: 'Human Origins', range: '300,000–10,000 BCE', color: '#34D399', from: -300000 },
  { id: 'first-cities', icon: '🏺', name: 'First Civilizations', range: '10,000–500 BCE', color: '#F4C430', from: -9999 },
  { id: 'classical', icon: '🏛️', name: 'Classical World', range: '500 BCE – 500 CE', color: '#F87171', from: -500 },
  { id: 'medieval', icon: '🏰', name: 'Medieval World', range: '500–1400', color: '#A78BFA', from: 500 },
  { id: 'exploration', icon: '⛵', name: 'Age of Exploration', range: '1400–1599', color: '#E09F3E', from: 1400 },
  { id: 'empires', icon: '👑', name: 'Global Empires', range: '1600–1774', color: '#10B981', from: 1600 },
  { id: 'revolutions', icon: '⚙️', name: 'Revolutions & Steam', range: '1775–1913', color: '#FF7B39', from: 1775 },
  { id: 'world-wars', icon: '⚔️', name: 'World Wars', range: '1914–1945', color: '#FB7185', from: 1914 },
  { id: 'cold-war', icon: '🚀', name: 'Cold War & Space', range: '1946–1991', color: '#5CE1E6', from: 1946 },
  { id: 'connected', icon: '🌐', name: 'Connected World', range: '1992–2026', color: '#38BDF8', from: 1992 },
];

function groupByEra(items: SearchItem[]): { era: Era; items: SearchItem[] }[] {
  return ERAS.map((era, i) => {
    const next = ERAS[i + 1]?.from ?? Infinity;
    return {
      era,
      items: items.filter(({ year }) => year !== null && year >= era.from && year < next),
    };
  }).filter((group) => group.items.length > 0);
}

/* -------------------------------------------------------------------------- */
/* Palette                                                                    */
/* -------------------------------------------------------------------------- */

type TabId = 'all' | ItemKind;

/** One line of the results that the arrow keys can reach. */
type Row =
  | { type: 'item'; id: string; item: SearchItem }
  | { type: 'more'; id: string; tab: ItemKind; count: number }
  | { type: 'live'; id: string };

interface Section {
  id: string;
  title: string;
  icon: string;
  note?: string;
  color: string;
  rows: Row[];
}

const KIND_META: Record<ItemKind, { title: string; icon: string; color: string }> = {
  chapter: { title: 'Chapters', icon: '📖', color: '#F4C430' },
  wiki: { title: 'Wikipedia Map Pins', icon: '📍', color: '#5CE1E6' },
  overlay: { title: 'Map Overlays', icon: '🗺️', color: '#FB923C' },
  genealogy: { title: 'Genealogy & DNA', icon: '🧬', color: '#34D399' },
  tool: { title: 'Episodes & Tools', icon: '🎬', color: '#A5B4FC' },
};
const KINDS: ItemKind[] = ['chapter', 'wiki', 'overlay', 'genealogy', 'tool'];

/** Results per group when several kinds match. */
const GROUP_PREVIEW = 6;
/** The pin list is long enough to slow down phones, so it grows as the reader scrolls. */
const PAGE_SIZE = 150;

/** Loads a module's data on first use. Null until it arrives, empty if it can't. */
function useDeferredData<T>(given: T[] | undefined, load: () => Promise<T[]>): T[] | null {
  const [loaded, setLoaded] = useState<T[] | null>(null);
  const loadRef = useRef(load);
  const isGiven = given !== undefined;
  useEffect(() => {
    if (isGiven) return;
    let isCurrent = true;
    const settle = (value: T[]) => {
      if (isCurrent) setLoaded(value);
    };
    loadRef.current().then(settle, () => settle([]));
    return () => {
      isCurrent = false;
    };
  }, [isGiven]);
  return given ?? loaded;
}

let overlayDefaults: OverlaySearchMeta[] | undefined;
const loadOverlays = async (): Promise<OverlaySearchMeta[]> =>
  (overlayDefaults ??= (await import('../data/historicalMapOverlays')).HISTORICAL_OVERLAY_META);

let genealogyDefaults: GenealogySearchItem[] | undefined;
const loadGenealogy = async (): Promise<GenealogySearchItem[]> => {
  if (!genealogyDefaults) {
    const data = await import('../data/humanGenealogyData');
    genealogyDefaults = [...data.HOMININ_SPECIES, ...data.HUMAN_MIGRATION_ROUTES];
  }
  return genealogyDefaults;
};

const loadEpisodes = async (): Promise<GuidedDocumentaryEpisode[]> =>
  (await import('../data/guidedDocumentaryEpisodes')).GUIDED_DOCUMENTARY_EPISODES;

const NO_ITEMS: SearchItem[] = [];

export const AtlasCommandSearch: React.FC<AtlasCommandSearchProps> = ({
  isOpen,
  ...rest
}) => (isOpen ? createPortal(<Palette {...rest} />, document.body) : null);

/** Mounted only while open, so each search starts fresh. */
const Palette: React.FC<Omit<AtlasCommandSearchProps, 'isOpen'>> = ({
  onClose,
  events,
  activeIndex,
  wikiArchive,
  onSelectChapterIndex,
  onSelectWikiEntry,
  onOpenWikiSlug,
  onActivateOverlayId,
  onSelectMigrationRoute,
  tools,
  onPlayEpisode,
  overlaysMeta,
  genealogyItems,
}) => {
  const id = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<TabId>('all');
  const [focus, setFocus] = useState<FocusId>('all');
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [liveStatus, setLiveStatus] = useState<'idle' | 'loading' | 'none'>('idle');
  const trimmed = query.trim();

  /* ---- Results ---- */

  const overlays = useDeferredData(overlaysMeta, loadOverlays);
  const genealogy = useDeferredData(genealogyItems, loadGenealogy);
  const episodes = useDeferredData(undefined, loadEpisodes);
  const hasEpisodes = onPlayEpisode !== undefined;
  const hasTools = tools !== undefined || hasEpisodes;
  const hasOverlays = onActivateOverlayId !== undefined;
  const hasGenealogy = onSelectMigrationRoute !== undefined;
  const itemsByKind = useMemo<Record<ItemKind, SearchItem[]>>(
    () => ({
      chapter: chapterItems(events),
      wiki: wikiItems(wikiArchive),
      overlay: hasOverlays && overlays ? overlayItems(overlays) : NO_ITEMS,
      genealogy: hasGenealogy && genealogy ? genealogyItemsFor(genealogy) : NO_ITEMS,
      tool: [
        ...(tools ? toolItems(tools) : NO_ITEMS),
        ...(hasEpisodes && episodes ? episodeItems(episodes) : NO_ITEMS),
      ],
    }),
    [events, wikiArchive, overlays, genealogy, tools, episodes, hasOverlays, hasGenealogy, hasEpisodes]
  );
  const kinds = KINDS.filter(
    (kind) =>
      (kind !== 'overlay' || hasOverlays) &&
      (kind !== 'genealogy' || hasGenealogy) &&
      (kind !== 'tool' || hasTools)
  );

  const parsed = useMemo(() => parseQuery(trimmed), [trimmed]);
  const matches = useMemo(() => {
    const find = (kind: ItemKind): SearchHit[] => {
      const items = itemsByKind[kind].filter((item) => item.focuses.has(focus));
      return trimmed
        ? searchItems(items, parsed)
        : items.map((item) => ({ item, score: 0 }));
    };
    return {
      chapter: find('chapter'),
      wiki: find('wiki'),
      overlay: find('overlay'),
      genealogy: find('genealogy'),
      tool: find('tool'),
    };
  }, [itemsByKind, focus, trimmed, parsed]);

  const sections = useMemo<Section[]>(() => {
    const toRow = ({ item }: SearchHit): Row => ({ type: 'item', id: item.key, item });
    const byEra = (kind: ItemKind): Section[] =>
      groupByEra(matches[kind].map((hit) => hit.item)).map(({ era, items }) => ({
        id: `${kind}-${era.id}`,
        title: era.name,
        icon: era.icon,
        note: `${era.range} · ${items.length}`,
        color: era.color,
        rows: items.map((item) => ({ type: 'item', id: item.key, item })),
      }));
    const group = (kind: ItemKind, max: number): Section => {
      const hits = matches[kind];
      const rows = hits.slice(0, max).map(toRow);
      if (hits.length > max) {
        rows.push({ type: 'more', id: `more-${kind}`, tab: kind, count: hits.length });
      }
      const { title, icon, color } = KIND_META[kind];
      return { id: kind, title, icon, color, note: `${hits.length}`, rows };
    };

    const listed = kinds.filter((kind) => matches[kind].length > 0);
    if (tab !== 'all') {
      if (!listed.includes(tab)) return [];
      return !trimmed && (tab === 'chapter' || tab === 'wiki')
        ? byEra(tab)
        : [group(tab, Infinity)];
    }
    if (!trimmed) {
      return [
        ...byEra('chapter'),
        ...listed
          .filter((kind) => kind !== 'chapter')
          .reverse()
          .map((kind) => group(kind, GROUP_PREVIEW)),
      ];
    }
    // Chapters lead unless another kind fits the query much better.
    const strength = (kind: ItemKind) =>
      matches[kind][0].score + (kind === 'chapter' ? 2 : 0);
    return [...listed]
      .sort((a, b) => strength(b) - strength(a))
      .map((kind) => group(kind, listed.length === 1 ? Infinity : GROUP_PREVIEW));
    // `kinds` follows from the three flags.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matches, tab, trimmed, hasOverlays, hasGenealogy, hasTools]);

  const allRows = useMemo(() => sections.flatMap((section) => section.rows), [sections]);
  const matchCount = kinds.reduce((sum, kind) => sum + matches[kind].length, 0);
  const liveRow: Row | null = trimmed ? { type: 'live', id: 'live' } : null;
  // The table of contents lists every chapter, so the era cards always have a target.
  const shownCount = Math.min(allRows.length, Math.max(limit, events.length + 30));
  const navRows = [...allRows.slice(0, shownCount), ...(liveRow ? [liveRow] : [])];
  // While browsing, nothing is selected until the reader presses an arrow key.
  const activeRow = highlighted ?? (trimmed ? 0 : -1);
  const rowDomId = (row: Row) => `${id}-${row.id}`;

  useLayoutEffect(() => {
    setHighlighted(null);
    setLimit(PAGE_SIZE);
    scrollRef.current?.scrollTo({ top: 0 });
  }, [trimmed, tab, focus]);

  /* ---- Actions ---- */

  const act = (run: () => void) => {
    onClose();
    run();
  };

  const openTarget = ({ target }: SearchItem) =>
    act(() => {
      if (target.kind === 'chapter') onSelectChapterIndex(target.index);
      else if (target.kind === 'wiki') onSelectWikiEntry(target.entry);
      else if (target.kind === 'overlay') onActivateOverlayId?.(target.id);
      else if (target.kind === 'genealogy') {
        onSelectMigrationRoute?.(target.item.id, target.item.flyTarget);
      } else if ('episode' in target) onPlayEpisode?.(target.episode);
      else target.tool.onOpen();
    });

  const readArticle = ({ wiki }: SearchItem) => {
    if (wiki) act(() => onOpenWikiSlug(wiki.slug, wiki.title));
  };

  const liveRequest = useRef<AbortController | null>(null);
  useEffect(() => {
    setLiveStatus('idle');
    return () => liveRequest.current?.abort();
  }, [trimmed]);

  const searchWikipedia = async () => {
    liveRequest.current?.abort();
    const controller = new AbortController();
    liveRequest.current = controller;
    setLiveStatus('loading');
    let title: string | null;
    try {
      title = await findWikipediaArticle(trimmed, controller.signal);
    } catch {
      // Offline or rate-limited. The reader explains the problem and can retry.
      title = trimmed;
    }
    if (controller.signal.aborted) return;
    if (title === null) setLiveStatus('none');
    else {
      const article = title;
      act(() => onOpenWikiSlug(article, article));
    }
  };

  const openRandomChapter = () => {
    const isOther = ({ target }: SearchItem) =>
      target.kind === 'chapter' && target.index !== activeIndex;
    const inFocus = itemsByKind.chapter.filter(
      (item) => item.focuses.has(focus) && isOther(item)
    );
    const pool = inFocus.length > 0 ? inFocus : itemsByKind.chapter.filter(isOther);
    if (pool.length > 0) openTarget(pool[Math.floor(Math.random() * pool.length)]);
  };

  const runRow = (row: Row) => {
    if (row.type === 'item') openTarget(row.item);
    else if (row.type === 'more') setTab(row.tab);
    else void searchWikipedia();
  };

  /* ---- Keyboard and focus ---- */

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => registerOpenPalette(() => onCloseRef.current()), []);

  useLayoutEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    // On a touch screen the keyboard would cover the table of contents.
    const hasTouchKeyboard = window.matchMedia('(pointer: coarse)').matches;
    (hasTouchKeyboard ? panelRef : inputRef).current?.focus({ preventScroll: true });
    return () => previousFocus?.focus?.({ preventScroll: true });
  }, []);

  const moveHighlight = (step: 1 | -1) => {
    if (navRows.length === 0) return;
    const next = Math.max(0, Math.min(navRows.length - 1, activeRow + step));
    setHighlighted(next);
    if (next >= shownCount - 5) setLimit((n) => n + PAGE_SIZE);
    // React adds the new rows first, so the target always exists.
    requestAnimationFrame(() =>
      document.getElementById(rowDomId(navRows[next]))?.scrollIntoView({ block: 'nearest' })
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // The timeline steps through chapters on arrow keys pressed on window.
    e.stopPropagation();
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      moveHighlight(e.key === 'ArrowDown' ? 1 : -1);
    } else if (e.key === 'Enter' && e.target === inputRef.current) {
      e.preventDefault();
      const row = navRows[activeRow];
      if (!row) return;
      if (e.shiftKey && row.type === 'item') readArticle(row.item);
      else runRow(row);
    } else if (e.key === 'Tab') {
      const stops = panelRef.current?.querySelectorAll<HTMLElement>(
        'input, button:not([tabindex="-1"])'
      );
      if (!stops?.length) return;
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
      const isAtEdge =
        document.activeElement === edge || document.activeElement === panelRef.current;
      if (!isAtEdge) return;
      e.preventDefault();
      stops[e.shiftKey ? stops.length - 1 : 0].focus();
    } else if (e.key === '/' && e.target !== inputRef.current) {
      e.preventDefault();
      inputRef.current?.focus();
    }
  };

  /** Keeps the cursor in the search box when a mouse picks a filter. */
  const keepFocus = (e: React.MouseEvent) => e.preventDefault();

  /* ---- Rendering ---- */

  const isFiltering = trimmed !== '' || focus !== 'all';
  const tabs: { id: TabId; label: string }[] = [
    { id: 'all', label: 'All' },
    ...kinds.map((kind) => {
      const isCounted = kind === 'chapter' || kind === 'wiki' || isFiltering;
      return {
        id: kind,
        label: `${KIND_META[kind].title}${isCounted ? ` (${matches[kind].length})` : ''}`,
      };
    }),
  ];
  const eraCards =
    tab === 'all' && !trimmed
      ? sections.flatMap((section) => {
          const era = ERAS.find((e) => section.id === `chapter-${e.id}`);
          return era ? [{ era, sectionId: section.id, count: section.rows.length }] : [];
        })
      : [];
  const modifier = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl ';

  let rowIndex = 0;
  return (
    <div className="fixed inset-0 z-[110] flex justify-center font-sans md:p-5 md:pt-[9dvh]">
      <button
        type="button"
        aria-label="Close search"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/65 md:backdrop-blur-[2px]"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search the atlas"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#070D19]/[0.98] text-[#E8DFCA] shadow-[0_24px_64px_rgba(0,0,0,0.85)] outline-none backdrop-blur-xl md:h-[min(740px,82dvh)] md:max-w-2xl md:rounded-2xl md:border md:border-[#F4C430]/40"
      >
        {/* Search box */}
        <div className="flex shrink-0 items-center gap-1.5 border-b border-white/10 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 md:px-4">
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="shrink-0 text-[#F4C430]"
          >
            <circle cx="7" cy="7" r="4.6" />
            <path d="m10.6 10.6 3.4 3.4" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Search the atlas"
            aria-expanded="true"
            aria-haspopup="grid"
            aria-controls={`${id}-results`}
            aria-autocomplete="list"
            aria-activedescendant={
              navRows[activeRow] ? rowDomId(navRows[activeRow]) : undefined
            }
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder="Search a year, place, person, or ship"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 min-w-0 flex-1 bg-transparent px-1.5 text-[16px] text-[#F5EFE0] [color-scheme:dark] placeholder:text-[#E8DFCA]/50 focus:outline-none md:text-[17px]"
          />
          {query && (
            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="h-11 shrink-0 cursor-pointer rounded-lg px-3 text-[13px] font-semibold text-[#5CE1E6] transition hover:bg-white/10 md:h-9"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            aria-label="Close search"
            onClick={onClose}
            className="grid h-11 min-w-11 shrink-0 cursor-pointer place-items-center rounded-lg border border-white/15 bg-white/5 px-2 text-[#E8DFCA] transition hover:border-[#F4C430]/60 hover:text-[#F4C430] md:h-8 md:min-w-0"
          >
            <span className="md:hidden">✕</span>
            <span className="hidden font-mono text-[11px] md:inline">esc</span>
          </button>
        </div>

        {/* Filters */}
        <div className="shrink-0 border-b border-white/10">
          <div
            role="group"
            aria-label="Type of result"
            className="flex gap-0.5 overflow-x-auto px-2 [scrollbar-width:none] md:px-3 [&::-webkit-scrollbar]:hidden"
          >
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={t.id === tab}
                onMouseDown={keepFocus}
                onClick={() => setTab(t.id)}
                className={`min-h-11 min-w-11 shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-2.5 text-[13px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#5CE1E6] md:min-h-10 ${
                  t.id === tab
                    ? 'border-[#F4C430] text-[#F4C430]'
                    : 'border-transparent text-[#E8DFCA]/70 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div
            role="group"
            aria-label="Focus"
            className="flex gap-1.5 overflow-x-auto px-3 py-2 [scrollbar-width:none] md:flex-wrap md:px-4 [&::-webkit-scrollbar]:hidden"
          >
            {FOCUS_PILLS.map((pill) => (
              <button
                key={pill.id}
                type="button"
                aria-pressed={pill.id === focus}
                onMouseDown={keepFocus}
                onClick={() => setFocus(pill.id === focus ? 'all' : pill.id)}
                className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3 text-[12.5px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6] md:min-h-8 ${
                  pill.id === focus
                    ? 'border-[#F4C430] bg-[#F4C430]/20 text-[#FFE08A]'
                    : 'border-white/15 bg-white/5 text-[#E8DFCA]/85 hover:border-white/35 hover:text-white'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        <p role="status" className="sr-only">
          {liveStatus === 'none'
            ? 'Wikipedia has no matching article'
            : trimmed
              ? `${matchCount} ${matchCount === 1 ? 'result' : 'results'}`
              : ''}
        </p>

        {/* Results */}
        <div
          id={`${id}-results`}
          role="grid"
          aria-label={trimmed ? 'Search results' : 'Table of contents'}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div
            ref={scrollRef}
            role="presentation"
            onScroll={(e) => {
              const { scrollTop, clientHeight, scrollHeight } = e.currentTarget;
              if (shownCount < allRows.length && scrollTop + clientHeight > scrollHeight - 800) {
                setLimit(shownCount + PAGE_SIZE);
              }
            }}
            // Scrolling the results puts the on-screen keyboard away.
            onTouchMove={() => {
              if (document.activeElement === inputRef.current) inputRef.current?.blur();
            }}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
          >
            {eraCards.length > 1 && (
              <div
                role="presentation"
                className="grid grid-cols-2 gap-1.5 px-3 pt-3 pb-1 sm:grid-cols-5 md:px-4"
              >
                {eraCards.map(({ era, sectionId, count }) => (
                  <button
                    key={era.id}
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() =>
                      document
                        .getElementById(`${id}-section-${sectionId}`)
                        ?.scrollIntoView({ block: 'start', behavior: 'smooth' })
                    }
                    className="flex min-h-[52px] cursor-pointer flex-col justify-center rounded-xl border px-2.5 py-1.5 text-left transition hover:brightness-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6]"
                    style={{
                      borderColor: `${era.color}55`,
                      backgroundImage: `linear-gradient(135deg, ${era.color}2E, ${era.color}0A)`,
                    }}
                  >
                    <span className="flex w-full items-center justify-between text-[15px] leading-tight">
                      <span aria-hidden="true">{era.icon}</span>
                      <span
                        className="font-mono text-[11px] font-bold"
                        style={{ color: era.color }}
                      >
                        {count}
                      </span>
                    </span>
                    <span className="mt-0.5 text-[12px] font-semibold leading-tight text-[#F5EFE0]">
                      {era.name}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {sections.map((section) => {
              const firstIndex = rowIndex;
              rowIndex += section.rows.length;
              const rows = section.rows.slice(0, Math.max(0, shownCount - firstIndex));
              if (rows.length === 0) return null;
              const headingId = `${id}-section-${section.id}`;
              return (
                <div key={section.id} role="rowgroup" aria-labelledby={headingId}>
                  <div
                    id={headingId}
                    role="presentation"
                    className="sticky top-0 z-[1] flex items-baseline gap-2 border-b border-white/[0.07] bg-[#0B1424] px-3 py-1.5 md:px-4"
                  >
                    <span aria-hidden="true" className="text-[13px]">
                      {section.icon}
                    </span>
                    <span
                      className="font-serif text-[13px] font-semibold tracking-wide"
                      style={{ color: section.color }}
                    >
                      {section.title}
                    </span>
                    <span className="ml-auto shrink-0 font-mono text-[11px] text-[#E8DFCA]/60">
                      {section.note}
                    </span>
                  </div>
                  {rows.map((row, i) => {
                    const index = firstIndex + i;
                    const isActive = index === activeRow;
                    const highlight = () => {
                      if (!isActive) setHighlighted(index);
                    };
                    if (row.type !== 'item') {
                      return (
                        <PlainRow
                          key={row.id}
                          id={rowDomId(row)}
                          isActive={isActive}
                          onHighlight={highlight}
                          onRun={() => runRow(row)}
                        >
                          {row.type === 'more' &&
                            `Show all ${row.count} in ${KIND_META[row.tab].title} →`}
                        </PlainRow>
                      );
                    }
                    const { target } = row.item;
                    return (
                      <ResultRow
                        key={row.id}
                        id={rowDomId(row)}
                        item={row.item}
                        tokens={parsed.tokens}
                        isActive={isActive}
                        isCurrentChapter={
                          target.kind === 'chapter' && target.index === activeIndex
                        }
                        onHighlight={highlight}
                        onOpen={() => openTarget(row.item)}
                        onRead={() => readArticle(row.item)}
                      />
                    );
                  })}
                </div>
              );
            })}

            {sections.length === 0 && (
              <div role="presentation" className="px-6 py-12 text-center">
                <p className="font-serif text-[17px] font-semibold text-[#F5EFE0]">
                  {trimmed
                    ? `No matches for “${trimmed}”${matchCount > 0 ? ' in this tab' : ''}`
                    : 'Nothing here for this focus'}
                </p>
                <p className="mt-1.5 text-[13.5px] text-[#E8DFCA]/70">
                  {matchCount > 0
                    ? 'Another tab has matches.'
                    : trimmed
                      ? 'Check the spelling, or search Wikipedia instead.'
                      : 'Pick another tab or focus.'}
                </p>
                {(tab !== 'all' || focus !== 'all') && (
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => {
                      setTab('all');
                      setFocus('all');
                    }}
                    className="mt-4 min-h-11 cursor-pointer rounded-xl border border-[#F4C430]/50 bg-[#F4C430]/10 px-4 text-[13.5px] font-semibold text-[#F4C430] transition hover:bg-[#F4C430]/25"
                  >
                    {trimmed ? 'Search the whole atlas' : 'Show the whole atlas'}
                  </button>
                )}
              </div>
            )}
          </div>

          {liveRow && (
            <div role="rowgroup" className="shrink-0 border-t border-white/10 bg-[#0B1424]">
              <PlainRow
                id={rowDomId(liveRow)}
                isActive={activeRow === navRows.length - 1}
                onHighlight={() => setHighlighted(navRows.length - 1)}
                onRun={() => runRow(liveRow)}
              >
                {liveStatus === 'loading'
                  ? 'Searching Wikipedia…'
                  : liveStatus === 'none'
                    ? `Wikipedia has no article that matches “${trimmed}”.`
                    : `🔎 Search Live English Wikipedia for “${trimmed}”…`}
              </PlainRow>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center gap-3 border-t border-white/10 bg-[#0B1424] px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:px-4">
          <button
            type="button"
            onClick={openRandomChapter}
            className="min-h-11 flex-1 cursor-pointer rounded-xl border border-[#F4C430]/50 bg-[#F4C430]/10 px-3 text-[13px] font-semibold text-[#F4C430] transition hover:bg-[#F4C430]/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6] md:min-h-9 md:flex-none"
          >
            🎲 Surprise Me (Random Chapter)
          </button>
          <p
            aria-hidden="true"
            className="ml-auto hidden items-center gap-1.5 whitespace-nowrap text-[11px] text-[#E8DFCA]/60 md:flex"
          >
            <Key>↑</Key>
            <Key>↓</Key> move
            <Key>↵</Key> open
            <Key>⇧↵</Key> read
            <span className="text-white/20">|</span>
            <Key>{modifier}K</Key> or <Key>/</Key>
          </p>
        </div>
      </div>
    </div>
  );
};

const Key: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <kbd className="rounded border border-white/20 bg-white/5 px-1.5 py-0.5 font-mono text-[11px] text-[#E8DFCA]/85">
    {children}
  </kbd>
);

/** Rows highlight on mouse movement, so scrolling with the arrow keys under a still cursor doesn't. */
const PlainRow: React.FC<{
  id: string;
  isActive: boolean;
  onHighlight: () => void;
  onRun: () => void;
  children: React.ReactNode;
}> = ({ id, isActive, onHighlight, onRun, children }) => (
  <div id={id} role="row" aria-selected={isActive} onMouseMove={onHighlight}>
    <div role="gridcell">
      <button
        type="button"
        tabIndex={-1}
        onMouseDown={(e) => e.preventDefault()}
        onClick={onRun}
        className={`block min-h-11 w-full cursor-pointer truncate px-3 text-left text-[13.5px] font-semibold transition-colors md:px-4 ${
          isActive ? 'bg-[#5CE1E6]/20 text-white' : 'text-[#5CE1E6]'
        }`}
      >
        {children}
      </button>
    </div>
  </div>
);

const OPEN_LABELS: Record<ItemKind, { label: string; title: string }> = {
  chapter: { label: 'Open', title: 'Open this chapter' },
  wiki: { label: 'Fly ⌖', title: 'Plot and fly on the globe' },
  overlay: { label: 'Show', title: 'Show this overlay on the globe' },
  genealogy: { label: 'Fly ⌖', title: 'Show on the globe' },
  tool: { label: 'Open', title: 'Open this episode or tool' },
};

const ResultRow: React.FC<{
  id: string;
  item: SearchItem;
  tokens: string[];
  isActive: boolean;
  isCurrentChapter: boolean;
  onHighlight: () => void;
  onOpen: () => void;
  onRead: () => void;
}> = ({ id, item, tokens, isActive, isCurrentChapter, onHighlight, onOpen, onRead }) => {
  const open = OPEN_LABELS[item.target.kind];
  const excerpt = findExcerpt(item, tokens);
  return (
    <div
      id={id}
      role="row"
      aria-selected={isActive}
      onMouseMove={onHighlight}
      className={`flex scroll-mt-9 items-stretch border-l-2 transition-colors ${
        isActive ? 'border-[#F4C430] bg-[#F4C430]/[0.12]' : 'border-transparent'
      }`}
    >
      <div role="gridcell" className="min-w-0 flex-1">
        <button
          type="button"
          tabIndex={-1}
          title={open.title}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onOpen}
          className="flex min-h-[52px] w-full cursor-pointer items-center gap-3 py-1.5 pr-2 pl-2.5 text-left md:min-h-[48px] md:pl-3.5"
        >
          <span
            aria-hidden="true"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border font-mono text-[12px] font-bold"
            style={{
              color: item.color,
              borderColor: `${item.color}66`,
              backgroundColor: `${item.color}1A`,
            }}
          >
            {item.badge}
          </span>
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 text-[14px] font-semibold leading-snug text-[#F5EFE0] md:line-clamp-1">
              <Highlighted text={item.title} tokens={tokens} />
            </span>
            <span className="block truncate text-[12.5px] leading-snug text-[#E8DFCA]/65">
              <span className="font-mono text-[#F4C430]/90">{item.dateLabel}</span>
              {' · '}
              {excerpt ? (
                <>
                  {excerpt.label && `${excerpt.label}: `}
                  <Highlighted text={excerpt.text} tokens={tokens} />
                </>
              ) : (
                <Highlighted text={item.detail} tokens={tokens} />
              )}
            </span>
          </span>
          {isCurrentChapter ? (
            <span className="shrink-0 rounded-full bg-[#F4C430]/20 px-2 py-0.5 text-[11px] font-semibold text-[#FFE08A]">
              Open now
            </span>
          ) : (
            <span
              className={`hidden shrink-0 rounded-md border px-2 py-0.5 text-[11.5px] font-semibold md:inline ${
                isActive
                  ? 'border-[#F4C430]/60 text-[#F4C430]'
                  : 'border-white/15 text-[#E8DFCA]/60'
              }`}
            >
              {open.label}
            </span>
          )}
        </button>
      </div>
      {item.wiki && (
        <div role="gridcell" className="flex shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Read about ${item.title} on Wikipedia, in the atlas`}
            title="Read the Wikipedia summary"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onRead}
            className="flex w-12 cursor-pointer items-center justify-center gap-1 border-l border-white/[0.07] text-[12px] font-semibold text-[#5CE1E6] transition hover:bg-[#5CE1E6]/15 hover:text-white md:w-[74px]"
          >
            <span className="font-serif text-[15px] font-bold">W</span>
            <span className="hidden md:inline">Read</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default AtlasCommandSearch;
