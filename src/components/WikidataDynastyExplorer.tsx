/**
 * Search, climb, and map historical family trees from Wikidata.
 *
 * Drop it into a flex column that has a height, such as a `GenealogyExplorerModal` tab panel:
 *
 *   <WikidataDynastyExplorer
 *     initialQid={lineageQid}                 // a `getChapterLineageFigures` QID, or null
 *     plottedRootQid={plottedRootQid}         // whose family the globe shows, or null
 *     onPlotLineageOnGlobe={(overlay, qid) => {
 *       setPlottedRootQid(qid);
 *       setCustomOverlay(overlay?.geojson ?? null);
 *       if (overlay?.flyTarget) globeRef.current?.flyToCamera(overlay.flyTarget);
 *     }}
 *     onOpenWikiSlug={openWikiSlug}
 *   />
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useIsDesktop } from './WikiPortalPopover';
import { wikiArticleUrl, type OpenWikiSlug } from '../utils/wikiAutoLinker';
import {
  buildWikidataLineageGeoJSON,
  CURATED_SEED_LINEAGES,
  fetchWikidataLineageGraph,
  formatLifespan,
  GENERATION_META,
  generationColor,
  getInstantLineageGraph,
  isLineageCached,
  MAX_ANCESTOR_GENERATIONS,
  searchSeedPeople,
  searchWikidataPeople,
  SEED_REGIONS,
  type LineageGraph,
  type LineageOverlay,
  type LineagePersonNode,
  type WikidataPersonHit,
} from '../utils/wikidataGenealogy';

export interface WikidataDynastyExplorerProps {
  /** Person to open first. A new value starts a new trail. */
  initialQid?: string | null;
  /** Root of the family on the globe. Keep it outside this component, which unmounts on close. */
  plottedRootQid?: string | null;
  /** Draws a family on the globe, or clears it with `(null, null)`. */
  onPlotLineageOnGlobe: (overlay: LineageOverlay | null, rootQid: string | null) => void;
  onOpenWikiSlug: OpenWikiSlug;
}

const DEFAULT_QID = CURATED_SEED_LINEAGES[0].qids[0];
const MAX_TRAIL = 12;

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6]';
const SECONDARY_BUTTON = `flex min-h-[46px] items-center justify-center rounded-xl border border-white/20 bg-white/[0.05] px-4 text-center font-sans text-[14px] font-semibold text-[#E8DFCA] transition hover:border-[#5CE1E6]/70 hover:text-[#5CE1E6] ${FOCUS_RING}`;

type OpenPerson = (qid: string) => void;

/* -------------------------------------------------------------------------- */
/* Loading a person                                                           */
/* -------------------------------------------------------------------------- */

type LineageStatus = 'loading' | 'live' | 'offline' | 'error';

/** Shows what is in memory at once, then swaps in the full tree when Wikidata answers. */
function useLineage(rootQid: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    qid: string;
    graph?: LineageGraph;
    error?: string;
  } | null>(null);

  useEffect(() => {
    if (isLineageCached(rootQid)) return;
    const controller = new AbortController();
    setResult(null);
    fetchWikidataLineageGraph(rootQid, MAX_ANCESTOR_GENERATIONS, controller.signal).then(
      (graph) => {
        if (!controller.signal.aborted) setResult({ qid: rootQid, graph });
      },
      (error: Error) => {
        if (!controller.signal.aborted) setResult({ qid: rootQid, error: error.message });
      }
    );
    return () => controller.abort();
  }, [rootQid, attempt]);

  const current = result?.qid === rootQid ? result : null;
  const instant = useMemo(() => getInstantLineageGraph(rootQid), [rootQid]);
  const graph = current?.graph ?? instant;
  const status: LineageStatus = current?.error
    ? 'error'
    : current?.graph
      ? current.graph.source === 'curated-seed'
        ? 'offline'
        : 'live'
      : isLineageCached(rootQid)
        ? 'live'
        : 'loading';
  return { graph, status, error: current?.error, retry: () => setAttempt((n) => n + 1) };
}

const personName = (qid: string) =>
  getInstantLineageGraph(qid, 1)?.nodes[qid]?.name ?? 'Loading…';

/* -------------------------------------------------------------------------- */
/* Search and curated dynasties                                               */
/* -------------------------------------------------------------------------- */

const SearchResult: React.FC<{
  person: Pick<WikidataPersonHit, 'name' | 'description'> &
    Parameters<typeof formatLifespan>[0];
  note: string;
  onClick: () => void;
}> = ({ person, note, onClick }) => (
  <li>
    <button
      type="button"
      onClick={onClick}
      className={`block min-h-[52px] w-full rounded-xl px-3 py-2 text-left transition hover:bg-white/[0.06] ${FOCUS_RING}`}
    >
      <span className="block font-sans text-[14.5px] font-semibold leading-snug text-[#FBF6E9]">
        {person.name}
      </span>
      <span className="block font-sans text-[13px] leading-snug text-[#E8DFCA]/75">
        {formatLifespan(person)} · {note}
      </span>
      {person.description && (
        <span className="line-clamp-2 font-sans text-[13px] leading-snug text-[#E8DFCA]/60">
          {person.description}
        </span>
      )}
    </button>
  </li>
);

const PersonSearch: React.FC<{
  query: string;
  onChangeQuery: (query: string) => void;
  onOpen: OpenPerson;
}> = ({ query, onChangeQuery, onOpen }) => {
  const search = query.trim();
  const [result, setResult] = useState<{
    search: string;
    hits: WikidataPersonHit[];
    error?: string;
  } | null>(null);
  const seeds = useMemo(() => searchSeedPeople(search), [search]);

  useEffect(() => {
    if (search.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchWikidataPeople(search, controller.signal).then(
        (hits) => {
          if (!controller.signal.aborted) setResult({ search, hits });
        },
        (error: Error) => {
          if (!controller.signal.aborted) setResult({ search, hits: [], error: error.message });
        }
      );
    }, 400);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  const current = result?.search === search ? result : null;
  const seedQids = new Set(seeds.map((person) => person.qid));
  const hits = current?.hits.filter((hit) => !seedQids.has(hit.qid)) ?? [];
  const isSearching = search.length >= 2 && !current;

  return (
    <div>
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center text-[15px] opacity-70"
        >
          🔍
        </span>
        {/* Safari on iPhone zooms the page when a focused input is smaller than 16 px. */}
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          aria-label="Search Wikidata for a historical person"
          placeholder="Search any person"
          value={query}
          onChange={(e) => onChangeQuery(e.target.value)}
          className="h-[46px] w-full rounded-xl border border-white/20 bg-[#080E1A] pl-10 pr-11 font-sans text-[16px] text-[#FBF6E9] outline-none transition placeholder:text-[#E8DFCA]/50 focus:border-[#5CE1E6]/80"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onChangeQuery('')}
            className={`absolute right-0 top-0 grid h-[46px] w-11 place-items-center rounded-xl font-sans text-[15px] text-[#E8DFCA]/70 hover:text-white ${FOCUS_RING}`}
          >
            ✕
          </button>
        )}
      </div>
      {search && (
        <div className="mt-2">
          <ul>
            {seeds.map((person) => (
              <SearchResult
                key={person.qid}
                person={person}
                note="opens offline"
                onClick={() => onOpen(person.qid)}
              />
            ))}
            {hits.map((hit) => (
              <SearchResult
                key={hit.qid}
                person={hit}
                note={
                  hit.relativeCount === 0
                    ? 'no relatives recorded'
                    : `${hit.relativeCount} ${hit.relativeCount === 1 ? 'relative' : 'relatives'}`
                }
                onClick={() => onOpen(hit.qid)}
              />
            ))}
          </ul>
          <p role="status" className="px-3 py-1.5 font-sans text-[13px] text-[#E8DFCA]/70">
            {isSearching
              ? 'Searching Wikidata…'
              : current?.error
                ? current.error
                : search.length >= 2 && seeds.length + hits.length === 0
                  ? `No people found for “${search}”. Try another spelling.`
                  : ''}
          </p>
        </div>
      )}
    </div>
  );
};

/** One swipeable row on phones, and a grouped list beside the tree from 768px up. */
const SeedDynasties: React.FC<{ rootQid: string; onOpen: OpenPerson }> = ({
  rootQid,
  onOpen,
}) => (
  <nav
    aria-label="Curated dynasties"
    className="-mx-3 flex gap-4 overflow-x-auto px-3 [scrollbar-width:none] md:mx-0 md:block md:space-y-4 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden"
  >
    {SEED_REGIONS.map((region) => (
      <section key={region.id} className="shrink-0">
        <h4 className="mb-1.5 font-sans text-[13px] font-semibold text-[#F4C430] md:px-3">
          {region.label}
        </h4>
        <ul className="flex gap-2 md:block md:space-y-0.5">
          {CURATED_SEED_LINEAGES.filter((seed) => seed.region === region.id).map((seed) => {
            const isOpen = seed.qids.includes(rootQid);
            return (
              <li key={seed.id} className="shrink-0">
                <button
                  type="button"
                  aria-current={isOpen ? 'true' : undefined}
                  onClick={() => onOpen(seed.qids[0])}
                  className={`block min-h-[44px] w-full whitespace-nowrap rounded-xl border px-3 py-1.5 text-left transition md:whitespace-normal ${FOCUS_RING} ${
                    isOpen
                      ? 'border-[#F4C430]/60 bg-[#F4C430]/[0.12]'
                      : 'border-white/15 bg-white/[0.04] hover:bg-white/[0.08] md:border-transparent md:bg-transparent'
                  }`}
                >
                  <span className="block font-sans text-[14px] font-semibold leading-snug text-[#FBF6E9]">
                    {seed.title}
                  </span>
                  <span className="hidden font-sans text-[13px] leading-snug text-[#E8DFCA]/65 md:block">
                    {seed.dynasty}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    ))}
  </nav>
);

/* -------------------------------------------------------------------------- */
/* Tree layout                                                                */
/* -------------------------------------------------------------------------- */

interface CardSize {
  width: number;
  height: number;
  columnGap: number;
  rowGap: number;
}
const DESKTOP_CARD: CardSize = { width: 146, height: 56, columnGap: 26, rowGap: 8 };
/** With eight great-grandparents, both parents still fit in the pinned stage beside the person. */
const PHONE_CARD: CardSize = { width: 156, height: 44, columnGap: 22, rowGap: 6 };
const HEADER_HEIGHT = 28;
const MAX_TREE_CHILDREN = 6;
const MAX_TREE_SPOUSES = 3;

interface TreeCard {
  /** Path from the focal person. An ancestor on two lines appears twice, so QIDs repeat. */
  key: string;
  person: LineagePersonNode | null;
  /** Text for a card without a person. */
  note?: string;
  role: string;
  color: string;
  x: number;
  /** Vertical center. */
  y: number;
}

interface TreeLayout {
  cards: TreeCard[];
  links: { key: string; path: string; color: string; isAdopted: boolean }[];
  headings: { label: string; color: string; x: number }[];
  width: number;
  height: number;
  focal: { x: number; y: number };
  /** Moves the links, which are drawn before the topmost card is known. */
  linkOffset: number;
}

const ANCESTOR_ROLES = [
  ['Father', 'Mother'],
  ['Grandfather', 'Grandmother'],
  ['Great-grandfather', 'Great-grandmother'],
];

const byBirth = (a: LineagePersonNode, b: LineagePersonNode) =>
  (a.birthYear ?? Infinity) - (b.birthYear ?? Infinity) || a.name.localeCompare(b.name);

const relativesOf = (graph: LineageGraph, qids: string[]) =>
  qids.flatMap((qid) => graph.nodes[qid] ?? []);

/** Children who had families of their own come first when the tree can't hold everyone. */
function pickChildren(children: LineagePersonNode[]) {
  const weight = (p: LineagePersonNode) =>
    Math.min(p.childQids.length, 5) + (p.wikiSlug ? 3 : 0) + (p.imageUrl ? 2 : 0);
  return [...children]
    .sort((a, b) => weight(b) - weight(a) || byBirth(a, b))
    .slice(0, MAX_TREE_CHILDREN)
    .sort(byBirth);
}

const curve = (x1: number, y1: number, x2: number, y2: number) => {
  const middle = (x1 + x2) / 2;
  return `M${x1} ${y1}C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`;
};

function layoutTree(graph: LineageGraph, isLoading: boolean, card: CardSize): TreeLayout {
  const column = card.width + card.columnGap;
  const row = card.height + card.rowGap;
  const root = graph.nodes[graph.rootQid];
  const children = relativesOf(graph, root.childQids);
  const shownChildren = pickChildren(children);
  const focalX = shownChildren.length > 0 ? column : 0;
  const cards: TreeCard[] = [];
  const links: TreeLayout['links'] = [];

  // Ancestors with no recorded parents take one row each. Everyone else centers on their parents.
  let nextRow = 0;
  let deepest = 1;
  const placeAncestors = (person: LineagePersonNode, generation: number, key: string): number => {
    const parents = [person.fatherQid, person.motherQid].map((qid) =>
      qid ? graph.nodes[qid] : undefined
    );
    // Only the focal person gets blank cards, so gaps further up don't crowd the tree.
    const slots = generation === 0 ? parents : parents.filter(Boolean);
    if (generation === MAX_ANCESTOR_GENERATIONS || slots.length === 0) {
      return nextRow++ * row;
    }
    const x = focalX + (generation + 1) * column;
    const { color } = GENERATION_META[generation + 1];
    deepest = Math.max(deepest, generation + 1);
    const placed = parents.flatMap((parent, side) => {
      if (!parent && generation > 0) return [];
      const cardKey = `${key}.${side}`;
      const y = parent
        ? placeAncestors(parent, generation + 1, cardKey)
        : nextRow++ * row;
      const role = ANCESTOR_ROLES[generation][side];
      const note = isLoading ? `Looking up the ${role.toLowerCase()}…` : `${role} not recorded`;
      cards.push({ key: cardKey, person: parent ?? null, note, role, color, x, y });
      return [{ key: cardKey, y }];
    });
    const y = (placed[0].y + placed[placed.length - 1].y) / 2;
    for (const parent of placed) {
      links.push({
        key: parent.key,
        path: curve(x - card.columnGap, y, x, parent.y),
        color,
        isAdopted: false,
      });
    }
    return y;
  };
  const focalY = placeAncestors(root, 0, 'root');

  cards.push({
    key: 'root',
    person: root,
    role: 'Focal person',
    color: GENERATION_META[0].color,
    x: focalX,
    y: focalY,
  });
  relativesOf(graph, root.spouseQids)
    .slice(0, MAX_TREE_SPOUSES)
    .forEach((spouse, i) => {
      const y = focalY + (i + 1) * row;
      const color = generationColor(graph, spouse);
      cards.push({ key: `spouse.${spouse.qid}`, person: spouse, role: 'Spouse', color, x: focalX, y });
      const x = focalX + card.width / 2;
      links.push({
        key: `spouse.${spouse.qid}`,
        path: `M${x} ${y - row + card.height / 2}V${y - card.height / 2}`,
        color,
        isAdopted: false,
      });
    });

  const childColor = GENERATION_META[-1].color;
  shownChildren.forEach((child, i) => {
    const y = focalY + (i - (shownChildren.length - 1) / 2) * row;
    const isAdopted = child.adoptiveParentQids?.includes(root.qid) ?? false;
    const key = `child.${child.qid}`;
    const role = isAdopted ? 'Adopted child' : 'Child';
    cards.push({ key, person: child, role, color: childColor, x: 0, y });
    links.push({
      key,
      path: curve(card.width, y, focalX, focalY),
      color: childColor,
      isAdopted,
    });
  });

  const top = Math.min(...cards.map((c) => c.y)) - card.height / 2;
  const bottom = Math.max(...cards.map((c) => c.y)) + card.height / 2;
  const headings = [
    ...(shownChildren.length > 0
      ? [
          {
            label:
              children.length > shownChildren.length
                ? `Children (${shownChildren.length} of ${children.length})`
                : `Children (${children.length})`,
            color: childColor,
            x: 0,
          },
        ]
      : []),
    ...Array.from({ length: deepest + 1 }, (_, generation) => ({
      label: generation === 0 ? 'Person & spouses' : GENERATION_META[generation].label,
      color: GENERATION_META[generation].color,
      x: focalX + generation * column,
    })),
  ];
  return {
    cards: cards.map((c) => ({ ...c, y: c.y - top })),
    links,
    headings,
    width: focalX + deepest * column + card.width,
    height: bottom - top,
    focal: { x: focalX, y: focalY - top },
    linkOffset: -top,
  };
}

/* -------------------------------------------------------------------------- */
/* Tree                                                                       */
/* -------------------------------------------------------------------------- */

/** "Charles V, Holy Roman Emperor" doesn't fit on a card, and "Charles V" is enough there. */
const shortName = (name: string) => (name.length > 24 ? name.split(',')[0] : name);

/** "13th c. BCE – 1203 BCE" fits on a card, and "13th century BCE – 1203 BCE" doesn't. */
const shortLifespan = (person: LineagePersonNode) =>
  formatLifespan(person)
    .replace(/ century/g, ' c.')
    .replace(/ millennium/g, ' mill.')
    .replace(/^born /, 'b. ')
    .replace(/^died /, 'd. ');

const TreePersonCard: React.FC<{
  card: TreeCard;
  size: CardSize;
  isFocal: boolean;
  onOpen: OpenPerson;
}> = ({ card, size, isFocal, onOpen }) => {
  const { person, color } = card;
  const style: React.CSSProperties = {
    left: card.x,
    top: card.y - size.height / 2,
    width: size.width,
    height: size.height,
  };
  const shape = 'absolute flex flex-col justify-center overflow-hidden rounded-lg px-2 text-left md:px-2.5';
  if (!person) {
    return (
      <div
        className={`${shape} border border-dashed border-white/25 font-sans text-[13px] leading-tight text-[#E8DFCA]/60`}
        style={style}
      >
        {card.note}
      </div>
    );
  }
  const text = (
    <>
      <span
        className={`truncate font-sans text-[13px] font-semibold leading-[1.2] md:line-clamp-2 md:whitespace-normal ${
          isFocal ? 'text-[#0A101C]' : 'text-[#FBF6E9]'
        }`}
      >
        {shortName(person.name)}
      </span>
      <span
        className={`truncate font-sans text-[12.5px] leading-tight ${
          isFocal ? 'text-[#0A101C]/80' : 'text-[#E8DFCA]/75'
        }`}
      >
        {shortLifespan(person)}
      </span>
    </>
  );
  if (isFocal) {
    return (
      <div aria-current="true" className={shape} style={{ ...style, backgroundColor: color }}>
        {text}
      </div>
    );
  }
  return (
    <button
      type="button"
      title={`${person.name} (${card.role.toLowerCase()})`}
      aria-label={`${card.role}: ${person.name}, ${formatLifespan(person)}. Open this family tree`}
      onClick={() => onOpen(person.qid)}
      className={`${shape} border bg-[#0F1A2E] transition hover:brightness-125 ${FOCUS_RING}`}
      style={{ ...style, borderColor: `${color}80` }}
    >
      {text}
    </button>
  );
};

const FamilyTree: React.FC<{
  graph: LineageGraph;
  isLoading: boolean;
  onOpen: OpenPerson;
}> = ({ graph, isLoading, onOpen }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const previous = useRef<{ rootQid: string; x: number; y: number } | null>(null);
  const size = useIsDesktop() ? DESKTOP_CARD : PHONE_CARD;
  const layout = useMemo(() => layoutTree(graph, isLoading, size), [graph, isLoading, size]);
  const { rootQid } = graph;
  const { x, y } = layout.focal;

  // A new person centers the tree. When Wikidata adds relatives to the same person, the focal
  // card stays where the reader left it.
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const last = previous.current;
    if (last?.rootQid === rootQid) {
      scroller.scrollLeft += x - last.x;
      scroller.scrollTop += y - last.y;
    } else {
      // Leaves the edge of the children's column in view, and both parents beside the person.
      scroller.scrollLeft = x - size.columnGap - 2;
      scroller.scrollTop = y + (HEADER_HEIGHT - scroller.clientHeight) / 2;
    }
    previous.current = { rootQid, x, y };
  }, [rootQid, x, y, size]);

  return (
    <div
      ref={scrollRef}
      role="group"
      aria-label="Family tree"
      className="max-h-[276px] overflow-auto overscroll-x-contain md:max-h-none [@media(max-height:500px)]:max-h-none"
    >
      <div className="relative mx-auto" style={{ width: layout.width }}>
        <div
          className="sticky top-0 z-10 bg-[#070D19]"
          style={{ height: HEADER_HEIGHT }}
        >
          {layout.headings.map((heading) => (
            <span
              key={heading.label}
              className="absolute top-1 truncate font-sans text-[13px] font-semibold"
              style={{ left: heading.x, width: size.width, color: heading.color }}
            >
              {heading.label}
            </span>
          ))}
        </div>
        <div className="relative" style={{ height: layout.height }}>
          <svg
            aria-hidden="true"
            width={layout.width}
            height={layout.height}
            className="absolute inset-0 overflow-visible"
          >
            <g
              fill="none"
              strokeWidth={1.75}
              strokeOpacity={0.6}
              transform={`translate(0 ${layout.linkOffset})`}
            >
              {layout.links.map((link) => (
                <path
                  key={link.key}
                  d={link.path}
                  stroke={link.color}
                  strokeDasharray={link.isAdopted ? '4 4' : undefined}
                />
              ))}
            </g>
          </svg>
          {layout.cards.map((card) => (
            <TreePersonCard
              key={card.key}
              card={card}
              size={size}
              isFocal={card.key === 'root'}
              onOpen={onOpen}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Detail                                                                     */
/* -------------------------------------------------------------------------- */

const Portrait: React.FC<{ person: LineagePersonNode }> = ({ person }) => {
  const [isBroken, setIsBroken] = useState(false);
  if (!person.imageUrl || isBroken) return null;
  return (
    <img
      src={person.imageUrl}
      alt={`Portrait of ${person.name}`}
      loading="lazy"
      onError={() => setIsBroken(true)}
      className="h-[132px] w-[104px] shrink-0 rounded-xl border border-white/15 bg-white/[0.04] object-cover object-top md:h-[168px] md:w-[132px]"
    />
  );
};

const RelativeChips: React.FC<{
  title: string;
  people: LineagePersonNode[];
  color: string;
  onOpen: OpenPerson;
}> = ({ title, people, color, onOpen }) =>
  people.length === 0 ? null : (
    <section>
      <h4 className="font-serif text-[16px] font-semibold" style={{ color }}>
        {title}
      </h4>
      <ul className="mt-2 flex flex-wrap gap-2">
        {people.map((person) => (
          <li key={person.qid} className="max-w-full">
            <button
              type="button"
              onClick={() => onOpen(person.qid)}
              className={`flex min-h-[44px] max-w-full items-baseline gap-2 rounded-full border bg-white/[0.04] px-3.5 py-2.5 font-sans text-[13.5px] transition hover:bg-white/[0.1] md:min-h-[36px] md:py-1.5 ${FOCUS_RING}`}
              style={{ borderColor: `${color}66` }}
            >
              <span className="truncate font-medium text-[#FBF6E9]">{person.name}</span>
              <span className="shrink-0 text-[#E8DFCA]/65">{formatLifespan(person)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

const PersonDetail: React.FC<{
  graph: LineageGraph;
  status: LineageStatus;
  plottedRootQid: string | null;
  onPlot: WikidataDynastyExplorerProps['onPlotLineageOnGlobe'];
  onOpen: OpenPerson;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ graph, status, plottedRootQid, onPlot, onOpen, onOpenWikiSlug }) => {
  const person = graph.nodes[graph.rootQid];
  const overlay = useMemo(() => buildWikidataLineageGeoJSON(graph), [graph]);
  const children = relativesOf(graph, person.childQids).sort(byBirth);
  const parents = relativesOf(
    graph,
    [person.fatherQid, person.motherQid].filter((qid): qid is string => Boolean(qid))
  );
  const facts = [
    ['Lived', formatLifespan(person)],
    ['Dynasty', person.dynasty],
    ['Born in', person.birthPlace],
    ['Died in', person.deathPlace],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  return (
    <div className="space-y-5">
      <div className="flex gap-4">
        <Portrait key={person.qid} person={person} />
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-[22px] font-semibold leading-tight text-[#FBF6E9] md:text-[27px]">
            {person.name}
          </h3>
          {person.description && (
            <p className="mt-1 font-sans text-[14px] leading-snug text-[#E8DFCA]/80">
              {person.description}
            </p>
          )}
          <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 font-sans text-[14px] leading-snug">
            {facts.map(([label, value]) => (
              <React.Fragment key={label}>
                <dt className="text-[#E8DFCA]/60">{label}</dt>
                <dd className="text-[#FBF6E9]">{value}</dd>
              </React.Fragment>
            ))}
          </dl>
        </div>
      </div>

      <div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!overlay.flyTarget}
            onClick={() => onPlot(overlay, graph.rootQid)}
            className="min-h-[46px] flex-[1_1_260px] rounded-xl bg-[#F4C430] px-4 py-2 font-sans text-[14.5px] font-bold leading-tight text-[#0A101C] shadow-[0_6px_22px_rgba(244,196,48,0.28)] transition hover:bg-[#FFD75E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4C430] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none md:flex-none"
          >
            <span aria-hidden="true">🌍</span> Plot Dynasty &amp; Birthplaces on 3D Globe
          </button>
          {plottedRootQid && (
            <button
              type="button"
              onClick={() => onPlot(null, null)}
              className={`${SECONDARY_BUTTON} flex-1 md:flex-none`}
            >
              Clear from Globe
            </button>
          )}
          {person.wikiSlug && (
            <a
              href={wikiArticleUrl(person.wikiSlug)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onOpenWikiSlug(person.wikiSlug!, person.name);
              }}
              className={`${SECONDARY_BUTTON} flex-1 whitespace-nowrap md:flex-none`}
            >
              <span aria-hidden="true" className="mr-1.5">
                📚
              </span>
              Wikipedia
            </a>
          )}
          <a
            href={`https://www.wikidata.org/wiki/${person.qid}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${SECONDARY_BUTTON} flex-1 whitespace-nowrap md:flex-none`}
          >
            Wikidata
            <span aria-hidden="true" className="ml-1">
              ↗
            </span>
          </a>
        </div>
        <p className="mt-2 font-sans text-[13px] leading-snug text-[#E8DFCA]/70">
          {overlay.summaryLabel}
          {plottedRootQid &&
            plottedRootQid !== graph.rootQid &&
            `. The globe shows the family of ${personName(plottedRootQid)}.`}
        </p>
      </div>

      <RelativeChips
        title="Parents"
        people={parents}
        color={GENERATION_META[1].color}
        onOpen={onOpen}
      />
      <RelativeChips
        title="Adoptive parents"
        people={relativesOf(graph, person.adoptiveParentQids ?? [])}
        color={GENERATION_META[1].color}
        onOpen={onOpen}
      />
      <RelativeChips
        title="Spouses"
        people={relativesOf(graph, person.spouseQids)}
        color={GENERATION_META[0].color}
        onOpen={onOpen}
      />
      <RelativeChips
        title={`Children (${children.length})`}
        people={children}
        color={GENERATION_META[-1].color}
        onOpen={onOpen}
      />

      <p className="font-sans text-[13px] leading-relaxed text-[#E8DFCA]/60">
        {status === 'live'
          ? 'Relatives come from Wikidata, which volunteers edit. '
          : 'This tree is a curated selection from Wikidata, not every known relative. '}
        Early and royal genealogies often rest on tradition, so treat distant links with care.
      </p>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Explorer                                                                   */
/* -------------------------------------------------------------------------- */

const Trail: React.FC<{ trail: string[]; onStep: (index: number) => void }> = ({
  trail,
  onStep,
}) => {
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    listRef.current?.scrollTo({ left: listRef.current.scrollWidth });
  }, [trail]);
  return (
    <nav aria-label="People you opened">
      <ol
        ref={listRef}
        className="flex items-center overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {trail.map((qid, i) => {
          const isLast = i === trail.length - 1;
          return (
            <li key={qid} className="flex shrink-0 items-center font-sans text-[13.5px]">
              {i > 0 && (
                <span aria-hidden="true" className="px-1 text-[#E8DFCA]/40">
                  ›
                </span>
              )}
              <button
                type="button"
                aria-current={isLast ? 'page' : undefined}
                disabled={isLast}
                onClick={() => onStep(i)}
                className={`min-h-[44px] whitespace-nowrap rounded-md px-1.5 md:min-h-[36px] ${FOCUS_RING} ${
                  isLast ? 'font-semibold text-[#F4C430]' : 'text-[#5CE1E6] hover:text-white'
                }`}
              >
                {shortName(personName(qid))}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export const WikidataDynastyExplorer: React.FC<WikidataDynastyExplorerProps> = ({
  initialQid,
  plottedRootQid = null,
  onPlotLineageOnGlobe,
  onOpenWikiSlug,
}) => {
  const [trail, setTrail] = useState([initialQid ?? plottedRootQid ?? DEFAULT_QID]);
  const [query, setQuery] = useState('');
  const [isFolded, setIsFolded] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);
  const rootQid = trail[trail.length - 1];
  const { graph, status, error, retry } = useLineage(rootQid);

  useEffect(() => {
    if (initialQid) setTrail([initialQid]);
  }, [initialQid]);

  // Someone further down a long page would otherwise land in the middle of the next person.
  const isFirstPerson = useRef(true);
  useEffect(() => {
    if (isFirstPerson.current) {
      isFirstPerson.current = false;
      return;
    }
    // Phones scroll the whole explorer, and wider screens scroll this section.
    sectionRef.current?.scrollIntoView({ block: 'start' });
    sectionRef.current?.scrollTo({ top: 0 });
  }, [rootQid]);

  const openRelative: OpenPerson = (qid) =>
    setTrail((path) => {
      const index = path.indexOf(qid);
      return index >= 0 ? path.slice(0, index + 1) : [...path, qid].slice(-MAX_TRAIL);
    });
  const openNew: OpenPerson = (qid) => {
    setQuery('');
    setTrail([qid]);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain md:flex-row md:overflow-hidden">
      <div className="shrink-0 space-y-3 p-3 md:w-[290px] md:overflow-y-auto md:overscroll-contain md:border-r md:border-white/[0.08]">
        <PersonSearch query={query} onChangeQuery={setQuery} onOpen={openNew} />
        {!query.trim() && <SeedDynasties rootQid={rootQid} onOpen={openNew} />}
      </div>

      <div
        ref={sectionRef}
        className="min-w-0 shrink-0 md:flex-1 md:shrink md:overflow-y-auto md:overscroll-contain"
      >
        <div className="border-t border-white/[0.08] px-3 md:border-t-0 md:px-6 md:pt-2">
          <Trail trail={trail} onStep={(i) => setTrail((path) => path.slice(0, i + 1))} />
        </div>

        {/* Pinned on phones, so the tree stays in reach while the details scroll below it. */}
        <div
          data-pinned-figure
          className="sticky top-0 z-10 border-b border-white/10 bg-[#070D19]/95 px-3 pb-2 backdrop-blur-md md:static md:border-b-0 md:bg-transparent md:px-6 md:backdrop-blur-none [@media(max-height:500px)]:static"
        >
          <div className="flex min-h-[44px] items-center gap-2 font-sans text-[13px] text-[#E8DFCA]/75 md:min-h-[32px]">
            <p role="status" className="min-w-0 flex-1 leading-snug">
              {status === 'loading' && 'Reading three generations from Wikidata…'}
              {status === 'live' && 'Live from Wikidata. Select any relative.'}
              {status === 'offline' && 'Wikidata didn’t answer, so this is the offline tree.'}
              {status === 'error' && error}
            </p>
            {(status === 'offline' || status === 'error') && (
              <button
                type="button"
                onClick={retry}
                className={`min-h-[44px] shrink-0 rounded-lg px-2 font-semibold text-[#5CE1E6] md:min-h-[32px] ${FOCUS_RING}`}
              >
                Try again
              </button>
            )}
            <button
              type="button"
              aria-expanded={!isFolded}
              aria-label={`${isFolded ? 'Show' : 'Hide'} the family tree`}
              onClick={() => setIsFolded((v) => !v)}
              className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-2 text-[14px] font-semibold text-[#E8DFCA] md:hidden ${FOCUS_RING}`}
            >
              Tree <span aria-hidden="true">{isFolded ? '▾' : '▴'}</span>
            </button>
          </div>
          <div className={isFolded ? 'hidden md:block' : ''}>
            {graph ? (
              <FamilyTree graph={graph} isLoading={status === 'loading'} onOpen={openRelative} />
            ) : (
              <div className="grid h-[200px] place-items-center rounded-xl border border-dashed border-white/15 px-6 text-center font-sans text-[14px] text-[#E8DFCA]/70">
                {status === 'loading' ? 'Building the family tree…' : 'No family tree to show.'}
              </div>
            )}
          </div>
        </div>

        {graph && (
          <div className="px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4 md:px-6">
            <PersonDetail
              graph={graph}
              status={status}
              plottedRootQid={plottedRootQid}
              onPlot={onPlotLineageOnGlobe}
              onOpen={openRelative}
              onOpenWikiSlug={onOpenWikiSlug}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default WikidataDynastyExplorer;
