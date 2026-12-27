import React, {
  lazy,
  Suspense,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useDraggableWindow } from '../hooks/useDraggableWindow';
import type { AncientDnaHaplogroupPanelProps } from './AncientDnaHaplogroupPanel';
import type { WikidataDynastyExplorerProps } from './WikidataDynastyExplorer';
import { useIsDesktop } from './WikiPortalPopover';
import {
  WikiInlineLink,
  WikiRichText,
  wikiArticleUrl,
  type OpenWikiSlug,
} from '../utils/wikiAutoLinker';
import type { WikiLinkRef } from '../data/timelineData';
import {
  ADAPTIVE_TRAITS,
  AMERICAS_ADMIXTURE_NOTE,
  AMERICAS_ADMIXTURE_PROFILES,
  AMERICAS_LINEAGE_NOTE,
  AMERICAS_LINEAGES,
  ANCESTRY_META,
  ARCHAIC_GENES_NOTE,
  ARCHAIC_INTROGRESSED_GENES,
  ARCHAIC_SOURCE_META,
  COLONIAL_SEX_BIAS_TEXT,
  GENETIC_PRINCIPLES,
  HOMININ_SPECIES,
  HUMAN_MIGRATION_ROUTES,
  IBERIA_MAP_OUTLINE,
  IBERIAN_ANCESTRAL_LAYERS,
  IBERIAN_LAYERS_NOTE,
  IBERIAN_REGIONAL_PROFILES,
  IBERIAN_REGIONS_NOTE,
  MIGRATION_ERA_META,
  REGIONAL_ANCESTRIES,
  type AdmixtureSample,
  type AmericasAdmixtureProfile,
  type AmericasLineageRecord,
  type AncestryKey,
  type ArchaicIntrogressedGene,
  type ArchaicSource,
  type Citation,
  type FlyTarget,
  type HomininSpecies,
  type HumanMigrationRoute,
  type IberianAncestralLayer,
  type IberianRegionalProfile,
  type LngLat,
  type MigrationEra,
} from '../data/humanGenealogyData';

// Both hold large data sets of their own, so they load with their tab.
const WikidataDynastyExplorer = lazy(() => import('./WikidataDynastyExplorer'));
const AncientDnaHaplogroupPanel = lazy(() => import('./AncientDnaHaplogroupPanel'));

export type GenealogyTabId =
  | 'hominins'
  | 'routes'
  | 'descent'
  | 'populations'
  | 'dynasties'
  | 'ancient-dna';

export interface GenealogyExplorerModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Tab to open on. Without it, the modal returns to the last one, or to the route on the globe. */
  initialTab?: GenealogyTabId;
  /** Wikidata ID of the person that the dynasties tab opens on, or null */
  initialLineageQid?: string | null;
  /** Year on the atlas timeline, negative for BCE. The ancient DNA list can filter by it. */
  selectedYear?: number;
  /** Wikidata ID of the person whose family is on the globe, or null */
  plottedLineageQid?: string | null;
  /** Draws a family on the globe, or clears it with `(null, null)`. The modal closes after a plot. */
  onPlotLineageOnGlobe?: WikidataDynastyExplorerProps['onPlotLineageOnGlobe'];
  /** ID of the ancient DNA plot on the globe, or null */
  activeDnaPlotId?: string | null;
  /** Draws dig sites on the globe, or clears them with null. The modal closes after a plot. */
  onPlotDnaOnGlobe?: AncientDnaHaplogroupPanelProps['onPlotOnGlobe'];
  /** Whether the reader's own family tree is on the globe */
  isPersonalTreeOnGlobe?: boolean;
  /** Opens the GEDCOM importer. Without it, the button for it is hidden. */
  onOpenPersonalGedcom?: () => void;
  /** A route or hominin id from humanGenealogyData, or null. */
  activeMigrationRouteId: string | null;
  /**
   * Puts a route or hominin range on the globe, or clears it with null. Draw it
   * with `buildGenealogyMigrationGeoJSON(routeId)`. The modal closes itself after
   * a non-null selection, so the globe is visible.
   */
  onSelectMigrationRouteOnGlobe: (
    routeId: string | null,
    flyTarget?: { lng: number; lat: number; zoom: number }
  ) => void;
  onOpenWikiSlug: (slug: string, title?: string) => void;
}

const TABS: { id: GenealogyTabId; label: string }[] = [
  { id: 'hominins', label: 'Ancient humans' },
  { id: 'routes', label: 'Migration routes' },
  { id: 'descent', label: 'Spanish & Latin American descent' },
  { id: 'populations', label: 'World populations' },
  { id: 'dynasties', label: '🌳 Historical Dynasties' },
  { id: 'ancient-dna', label: '🧬 Ancient DNA & Haplogroups' },
];

/* -------------------------------------------------------------------------- */
/* Shared pieces                                                              */
/* -------------------------------------------------------------------------- */

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h4 className="font-serif text-[16px] font-semibold text-[#F4C430]">
    {children}
  </h4>
);

const WikiChips: React.FC<{
  links: WikiLinkRef[];
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ links, onOpenWikiSlug }) => (
  <ul className="flex flex-wrap gap-2">
    {links.map((link) => (
      <li key={link.slug} className="max-w-full">
        <a
          href={wikiArticleUrl(link.slug)}
          target="_blank"
          rel="noopener noreferrer"
          title={`Read about ${link.title} on Wikipedia`}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            onOpenWikiSlug(link.slug, link.title);
          }}
          className="flex min-h-[44px] items-center gap-2 rounded-full border border-[#5CE1E6]/30 bg-[#5CE1E6]/[0.07] px-3.5 font-sans text-[13.5px] font-medium text-[#CFF6F8] transition hover:border-[#5CE1E6]/80 hover:bg-[#5CE1E6]/15 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6] md:min-h-[34px]"
        >
          <span aria-hidden="true" className="font-serif font-bold text-[#5CE1E6]/70">
            W
          </span>
          <span className="truncate">{link.title}</span>
        </a>
      </li>
    ))}
  </ul>
);

/** Older DOIs contain `<`, `>`, and `#`, which would otherwise cut the link short. */
const doiUrl = (doi: string) =>
  `https://doi.org/${encodeURI(doi).replace(/#/g, '%23')}`;

const Sources: React.FC<{ citations: Citation[] }> = ({ citations }) => (
  <p className="font-sans text-[12.5px] leading-relaxed text-[#E8DFCA]/60">
    Sources:{' '}
    {citations.map((c, i) => (
      <React.Fragment key={c.doi}>
        {i > 0 && ' · '}
        <a
          href={doiUrl(c.doi)}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-white/25 underline-offset-2 transition hover:text-[#5CE1E6]"
        >
          {c.label}
        </a>
      </React.Fragment>
    ))}
  </p>
);

const DebateNote: React.FC<{
  children: string;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ children, onOpenWikiSlug }) => (
  <p className="rounded-xl bg-white/[0.045] px-4 py-3 font-sans text-[14px] leading-relaxed text-[#E8DFCA]/85">
    <strong className="font-semibold text-[#F5EFE0]">Still debated. </strong>
    <WikiRichText text={children} onOpenWikiSlug={onOpenWikiSlug} />
  </p>
);

const ListRow: React.FC<{
  isSelected: boolean;
  color: string;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ isSelected, color, onClick, children }) => (
  <button
    type="button"
    aria-current={isSelected ? 'true' : undefined}
    onClick={onClick}
    className={`block min-h-[52px] w-full rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6] ${
      isSelected ? '' : 'border-transparent hover:bg-white/[0.05]'
    }`}
    style={
      isSelected
        ? { borderColor: `${color}80`, backgroundColor: `${color}17` }
        : undefined
    }
  >
    {children}
  </button>
);

/** Hides a pinned figure and its caption after the reader folds it on a phone. */
const FOLDABLE = 'group-data-[folded=true]/detail:hidden';

/**
 * Keeps a map or chart in view on phones while the text scrolls below it. Place it directly
 * inside the scrolling column, because a sticky box can't leave its parent. Short landscape
 * screens have no room to pin it. Desktop shows the figure in the text or the list instead.
 */
const PinnedFigure: React.FC<{ top: 'top-0' | 'top-11'; children: React.ReactNode }> = ({
  top,
  children,
}) => (
  <div
    data-pinned-figure
    className={`sticky ${top} z-10 -mx-4 border-b border-white/10 bg-[#070D19]/95 px-4 py-2 backdrop-blur-md md:hidden [@media(max-height:500px)]:static ${FOLDABLE}`}
  >
    {children}
  </div>
);

const FoldButton: React.FC<{
  figure: 'map' | 'chart';
  isFolded: boolean;
  onToggle: () => void;
}> = ({ figure, isFolded, onToggle }) => (
  <button
    type="button"
    aria-expanded={!isFolded}
    aria-label={`${isFolded ? 'Show' : 'Hide'} the ${figure}`}
    onClick={onToggle}
    className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg px-2 font-sans text-[14px] font-semibold text-[#E8DFCA] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6]"
  >
    {figure === 'map' ? 'Map' : 'Chart'}
    <span aria-hidden="true">{isFolded ? '▾' : '▴'}</span>
  </button>
);

/** Two panes from 768px up. On phones, the list opens the detail as a page. */
const ListDetail: React.FC<{
  list: React.ReactNode;
  detail: React.ReactNode;
  /** Item IDs in the order of the list. Phones step through them from the detail page. */
  ids: string[];
  selectedId: string;
  onStep: (id: string) => void;
  /** Set when the detail has a `PinnedFigure`, so phones can fold it. */
  figure?: 'map' | 'chart';
  isDetailOpen: boolean;
  onBack: () => void;
  backLabel: string;
}> = ({ list, detail, ids, selectedId, onStep, figure, isDetailOpen, onBack, backLabel }) => {
  const [isFolded, setIsFolded] = useState(false);
  const index = ids.indexOf(selectedId);
  return (
    <div className="flex min-h-0 flex-1">
      <div
        className={`${
          isDetailOpen ? 'hidden' : 'block'
        } w-full overflow-y-auto overscroll-contain p-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:block md:w-[350px] md:shrink-0 md:border-r md:border-white/[0.08]`}
      >
        {list}
      </div>
      <div
        key={selectedId}
        data-folded={isFolded}
        className={`${
          isDetailOpen ? 'block' : 'hidden'
        } group/detail min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain md:block`}
      >
        <div className="sticky top-0 z-20 flex h-[45px] items-center border-b border-white/[0.08] bg-[#0A1322]/95 px-2 backdrop-blur-md md:hidden">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 px-2 font-sans text-[14px] font-semibold text-[#5CE1E6]"
          >
            <span aria-hidden="true">←</span>
            <span className="truncate">{backLabel}</span>
          </button>
          {figure && (
            <FoldButton
              figure={figure}
              isFolded={isFolded}
              onToggle={() => setIsFolded((v) => !v)}
            />
          )}
          {([[-1, 'Previous', '‹'], [1, 'Next', '›']] as const).map(([step, label, arrow]) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              disabled={!ids[index + step]}
              onClick={() => onStep(ids[index + step])}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg font-sans text-[24px] leading-none text-[#5CE1E6] disabled:opacity-30"
            >
              <span aria-hidden="true">{arrow}</span>
            </button>
          ))}
        </div>
        <div className="space-y-6 px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4 md:px-7 md:pt-6">
          {detail}
        </div>
      </div>
    </div>
  );
};

const DetailHeading: React.FC<{
  title: string;
  lead: string;
  color: string;
  children?: React.ReactNode;
}> = ({ title, lead, color, children }) => (
  <header>
    <h3 className="font-serif text-[25px] font-semibold leading-tight text-[#FBF6E9] md:text-[29px]">
      {title}
    </h3>
    <p className="mt-1.5 flex items-start gap-2.5 font-sans text-[14px] leading-snug text-[#E8DFCA]/80">
      <span
        aria-hidden="true"
        className="mt-[7px] h-[3px] w-6 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      {lead}
    </p>
    {children}
  </header>
);

/** Switches between the views inside one tab. */
function ViewToggle<T extends string>({
  label,
  views,
  value,
  onChange,
  isHiddenOnPhone,
}: {
  label: string;
  views: { id: T; label: string }[];
  value: T;
  onChange: (view: T) => void;
  isHiddenOnPhone: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`${
        isHiddenOnPhone ? 'hidden md:flex' : 'grid grid-cols-2 md:flex'
      } shrink-0 gap-1 border-b border-white/[0.08] px-3 py-2`}
    >
      {views.map((view) => (
        <button
          key={view.id}
          type="button"
          aria-pressed={value === view.id}
          onClick={() => onChange(view.id)}
          className={`min-h-[44px] rounded-lg px-2 font-sans text-[14px] font-semibold leading-tight transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6] md:min-h-[36px] md:px-4 ${
            value === view.id
              ? 'bg-white/[0.12] text-white'
              : 'text-[#E8DFCA]/70 hover:text-white'
          }`}
        >
          {view.label}
        </button>
      ))}
    </div>
  );
}

const FactList: React.FC<{
  facts: string[];
  color: string;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ facts, color, onOpenWikiSlug }) => (
  <ul className="mt-2.5 max-w-[72ch] space-y-2">
    {facts.map((fact) => (
      <li
        key={fact}
        className="flex gap-3 font-sans text-[14.5px] leading-relaxed text-[#E8DFCA]/90"
      >
        <span
          aria-hidden="true"
          className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
        />
        <span className="min-w-0">
          <WikiRichText text={fact} onOpenWikiSlug={onOpenWikiSlug} />
        </span>
      </li>
    ))}
  </ul>
);

const Prose: React.FC<{
  text: string;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ text, onOpenWikiSlug }) => (
  <p className="max-w-[68ch] font-sans text-[15px] leading-[1.7] text-[#E8DFCA]/95">
    <WikiRichText text={text} onOpenWikiSlug={onOpenWikiSlug} />
  </p>
);

const NAVIGATION_BUTTON =
  'min-h-[44px] rounded-xl border border-white/20 bg-white/[0.05] px-4 font-sans text-[14px] font-semibold text-[#E8DFCA] transition hover:border-[#5CE1E6]/70 hover:text-[#5CE1E6]';

interface GlobeControls {
  activeId: string | null;
  show: (id: string, flyTarget: FlyTarget) => void;
  clear: () => void;
}

const GlobeButtons: React.FC<{
  id: string;
  flyTarget: FlyTarget;
  globe: GlobeControls;
}> = ({ id, flyTarget, globe }) => (
  <div className="flex flex-wrap gap-2">
    <button
      type="button"
      onClick={() => globe.show(id, flyTarget)}
      className="min-h-[46px] rounded-xl bg-[#F4C430] px-5 font-sans text-[14.5px] font-bold text-[#0A101C] shadow-[0_6px_22px_rgba(244,196,48,0.28)] transition hover:bg-[#FFD75E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4C430]"
    >
      <span aria-hidden="true">🗺️</span> Show on 3D Globe & Fly
    </button>
    {globe.activeId === id && (
      <button type="button" onClick={globe.clear} className={NAVIGATION_BUTTON}>
        Remove from globe
      </button>
    )}
  </div>
);

/* -------------------------------------------------------------------------- */
/* Locator map                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Land mask on a 2° grid, one hex string per row, from 83°N to 57°S. Each bit is
 * one cell, starting at 179°W.
 */
const LAND_ROWS = [
  '0000000000001f001ffc0000000000000000000000000',
  '000000000031dfbfffffe000000004a00040000000000',
  '00000000021ef0ffffff0000f0000000003c000000000',
  '000000030023c3ffffff8000200000000007000000000',
  '00000000a82fc007ffff00000000030003ffc001c8000',
  '0000000e88f7f003fffa0000000004007ffffcc000000',
  '80180001fc37fe00fffa00000000041defffffeffd801',
  '00fffafe76dcaf00fff800001ff021ec7ffffffffffff',
  'e07fffffffff83c1ff8000007ffebffdfffffffffffff',
  '31fffffffffd1f80f801e000f9ebfffffffffffffffff',
  '00fffffffff8034078000003e7fffffffffffffffffff',
  '01fdffffffe01e0038000003e7ffffffffffffffff2f0',
  '007807ffffe01e4000000086e3ffffffffffffff80200',
  '001002fffff80fe000000180c7fffffffffffffe00e00',
  '0000017fffff9ff80000038207fffffffffffffe00e00',
  '0000007fffffdffc000006c7ffffffffffffffff40800',
  '0000003ffffffffc000000ffffffffffffffffff40000',
  '00000007ffffffc60000007fffffffffffffffff00000',
  '0000000fffffffc10000007ffffbeffffffffffe40000',
  '0000000fffffff600000007f7f97cffffffffffc00000',
  '0000000ffffffe00000007f19f03cffffffffff8c0000',
  '0000000ffffff800000003c26f7fe7ffffffffe000000',
  '0000000ffffff000000007c025ffc7fffffff84080000',
  '00000007fffff0000000018345ffe7fffffffe6300000',
  '00000003fffff000000001fe022ffffffffffc4f00000',
  '00000001ffffc000000003ff000ffffffffffc1800000',
  '00000000ffff8000000007ffef7ffffffffffe0000000',
  '000000003fc04000000007ffffdfdffffffffe0000000',
  '000000005f80400000001fffffefe7fffffffc0000000',
  '000000002f80000000001fffffe7f01ffffff80000000',
  '000000000780c00000003ffffff7ff0ffffff20000000',
  '000000000786100000003ffffffbfe07f8ff000000000',
  '0000000003cc030000003ffffff9fe03f07e800000000',
  '0000000000fc000000003ffffffdf801e05f020000000',
  '00000000000f000000007ffffffde001c01f020000000',
  '000000000003000000003ffffffe8001c01f820000000',
  '000000000001070000003fffffff3000c013008000000',
  '000000000000aff000001fffffffe0008012000000000',
  '0000000000001ff800000fffffffe0002000008000000',
  '0000000000001fff00000607ffffc000002c180000000',
  '0000000000001fff80000001ffff80000014380000000',
  '0000000000003fff80000001ffff0000001cfa0000000',
  '0000000000003fffe0000003fffe0000000c781800000',
  '0000000000003ffffc000001fffc00000006742b80000',
  '0000000000007fffff000000fffc000000020001e0000',
  '0000000000003fffff800000fffc00000001e001f0800',
  '0000000000001fffff000000fffc000000000880d0200',
  '0000000000001ffffe0000007ffc00000000000000000',
  '0000000000000ffffe000000fffc20000000001c40000',
  '0000000000000ffffc000000fffc20000000007c60040',
  '00000000000003fffc000000fff8e000000001ffe0000',
  '00000000000001fffc000000fff0e000000001ffe0000',
  '00000000000001fffc0000007ff0c00000000ffff8080',
  '00000000000001fff00000007ff0c00000001ffff8000',
  '00000000000001ffc00000007fe0c00000001ffffc000',
  '00000000000001ffc00000003fc0000000001ffffe000',
  '00000000000003ff800000003fc0000000001ffffe000',
  '00000000000003ff000000001f80000000000ffffe000',
  '00000000000003ff000000001f00000000000f07fc000',
  '00000000000003f8000000000000000000000803f8000',
  '00000000000007fc000000000000000000000000f8004',
  '00000000000007e000000000000000000000000000006',
  '00000000000007a00000000000000000000000003000c',
  '00000000000003c000000000000000000000000010018',
  '000000000000078000000000000000000000000000030',
  '000000000000078000000000000000000000000000000',
  '0000000000000f0000000000000000080000000000000',
  '000000000000060000000000000000000000000000000',
  '000000000000030000000000000000000000000000000',
  '000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000',
];
const CELL = 2;
const TOP_LAT = 83;

function isLandCell(column: number, row: number): boolean {
  const wrapped = ((column % 180) + 180) % 180;
  const nibble = parseInt(LAND_ROWS[row]?.[wrapped >> 2] ?? '0', 16);
  return ((nibble >> (3 - (wrapped & 3))) & 1) === 1;
}

const MAP_RATIO = 2.1;

/** Bounds in map units, where x is longitude and y is negated latitude. */
function fitBounds(points: LngLat[]) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => -p[1]);
  const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
  const centerY = (Math.min(...ys) + Math.max(...ys)) / 2;
  const spanX = (Math.max(...xs) - Math.min(...xs)) * 1.2;
  const spanY = (Math.max(...ys) - Math.min(...ys)) * 1.3;
  const width = Math.min(330, Math.max(64, spanX, spanY * MAP_RATIO));
  const height = width / MAP_RATIO;
  return { x: centerX - width / 2, y: centerY - height / 2, width, height };
}

const LocatorMap: React.FC<{ item: HomininSpecies | HumanMigrationRoute }> = ({
  item,
}) => {
  const isDesktop = useIsDesktop();
  const { view, dots, unit, markers } = useMemo(() => {
    const shapes: LngLat[] =
      'range' in item
        ? item.range.flat()
        : item.corridors.flatMap((c) => c.coordinates);
    // Paths can run past ±180, but site longitudes don't. Shift each site to the
    // copy of the world that the shape is drawn on.
    const shapeXs = shapes.map((p) => p[0]);
    const middle = (Math.min(...shapeXs) + Math.max(...shapeXs)) / 2;
    const markers = item.sites.map((s): LngLat => [
      s.lng + 360 * Math.round((middle - s.lng) / 360),
      s.lat,
    ]);
    const bounds = fitBounds([...shapes, ...markers]);
    let path = '';
    const firstColumn = Math.floor((bounds.x + 180) / CELL);
    const lastColumn = Math.ceil((bounds.x + bounds.width + 180) / CELL);
    for (let row = 0; row < LAND_ROWS.length; row++) {
      const y = -(TOP_LAT - row * CELL);
      if (y < bounds.y - CELL || y > bounds.y + bounds.height + CELL) continue;
      for (let column = firstColumn; column <= lastColumn; column++) {
        if (isLandCell(column, row)) {
          path += `M${column * CELL - 179} ${y}h0`;
        }
      }
    }
    return { view: bounds, dots: path, unit: bounds.width / 100, markers };
  }, [item]);

  const hasSea =
    'corridors' in item && item.corridors.some((c) => c.domain === 'maritime');
  const hasLand =
    'corridors' in item && item.corridors.some((c) => c.domain === 'overland');

  const map = (
    <div
      className="relative mx-auto overflow-hidden rounded-2xl border border-white/[0.1] bg-[#050A14]"
      style={{
        aspectRatio: MAP_RATIO,
        // On short phones, a narrower map leaves more room for the text.
        maxWidth: isDesktop ? undefined : `${24 * MAP_RATIO}dvh`,
      }}
    >
      <svg
        viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label={`Map of ${item.name}`}
      >
        <path
          d={dots}
          fill="none"
          stroke="#33486B"
          strokeWidth={1.25}
          strokeLinecap="round"
        />
        {'range' in item
          ? item.range.map((ring, i) => (
              <polygon
                key={i}
                points={ring.map(([lng, lat]) => `${lng},${-lat}`).join(' ')}
                fill={item.color}
                fillOpacity={0.24}
                stroke={item.color}
                strokeWidth={2}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ))
          : item.corridors.map((c) => {
              const line = c.coordinates;
              const [endX, endLat] = line[line.length - 1];
              const [fromX, fromLat] = line[Math.max(0, line.length - 3)];
              const angle =
                (Math.atan2(-endLat + fromLat, endX - fromX) * 180) / Math.PI;
              return (
                <g key={c.id}>
                  <polyline
                    points={line.map(([lng, lat]) => `${lng},${-lat}`).join(' ')}
                    fill="none"
                    stroke={item.color}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={c.domain === 'maritime' ? '1 6' : undefined}
                    vectorEffect="non-scaling-stroke"
                  >
                    <title>{c.label}</title>
                  </polyline>
                  <path
                    d="M1.9 0 -0.9 1.2 -0.9 -1.2Z"
                    fill={item.color}
                    transform={`translate(${endX} ${-endLat}) rotate(${angle}) scale(${unit})`}
                  />
                </g>
              );
            })}
      </svg>
      {item.sites.map((site, i) => (
        <span
          key={site.name}
          title={site.name}
          aria-hidden="true"
          className="absolute grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-[#050A14] bg-[#FBF6E9] font-sans font-bold leading-none text-[#0A101C]"
          style={{
            fontSize: 11,
            left: `${((markers[i][0] - view.x) / view.width) * 100}%`,
            top: `${((-site.lat - view.y) / view.height) * 100}%`,
          }}
        >
          {i + 1}
        </span>
      ))}
    </div>
  );
  const caption =
    'range' in item
      ? 'Approximate known range. Numbers match the sites listed below.'
      : `Generalized paths. ${
          hasSea && hasLand
            ? 'Solid lines run over land, and dotted lines run by sea. '
            : ''
        }Numbers match the sites listed below.`;

  return isDesktop ? (
    <figure>
      {map}
      <figcaption className="mt-2 font-sans text-[12.5px] text-[#E8DFCA]/60">
        {caption}
      </figcaption>
    </figure>
  ) : (
    <>
      <PinnedFigure top="top-11">{map}</PinnedFigure>
      <p className={`!mt-2 font-sans text-[12.5px] text-[#E8DFCA]/60 ${FOLDABLE}`}>
        {caption}
      </p>
    </>
  );
};

const SiteList: React.FC<{
  item: HomininSpecies | HumanMigrationRoute;
  globe: GlobeControls;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ item, globe, onOpenWikiSlug }) => (
  <ol className="divide-y divide-white/[0.07]">
    {item.sites.map((site, i) => (
      <li key={site.name} className="flex items-center gap-3 py-2.5">
        <span
          aria-hidden="true"
          className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#FBF6E9] font-sans font-bold leading-none text-[#0A101C]"
          style={{ fontSize: 11 }}
        >
          {i + 1}
        </span>
        <div className="min-w-0 flex-1 font-sans leading-snug">
          <p className="text-[14.5px]">
            <WikiInlineLink
              slug={site.wikiSlug}
              title={site.name}
              onOpenWikiSlug={onOpenWikiSlug}
            >
              {site.name}
            </WikiInlineLink>
            <span className="text-[#E8DFCA]/60">, {site.place}</span>
          </p>
          <p className="mt-0.5 text-[13px] text-[#E8DFCA]/70">
            {site.dateLabel}. {site.note}.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            globe.show(item.id, { lng: site.lng, lat: site.lat, zoom: 5.5 })
          }
          aria-label={`Fly to ${site.name}`}
          className="min-h-[44px] shrink-0 rounded-lg px-3 font-sans text-[13.5px] font-semibold text-[#F4C430] transition hover:bg-[#F4C430]/10 md:min-h-[34px]"
        >
          Fly here
        </button>
      </li>
    ))}
  </ol>
);

/* -------------------------------------------------------------------------- */
/* Tab 1. Ancient humans                                                      */
/* -------------------------------------------------------------------------- */

const OLDEST_KA = 2000;
/** Compresses deep time, so that species from the last 100,000 years stay legible. */
const timePosition = (ka: number) => (1 - (ka / OLDEST_KA) ** 0.35) * 100;
const TIME_TICKS = [
  { ka: 2000, label: '2 million' },
  { ka: 500, label: '500,000' },
  { ka: 100, label: '100,000' },
  { ka: 0, label: 'Today' },
];

const HomininList: React.FC<{
  selectedId: string;
  onSelect: (id: string) => void;
}> = ({ selectedId, onSelect }) => (
  <>
    <p className="px-3 pt-1 font-sans text-[13px] text-[#E8DFCA]/70">
      When each group lived, in years ago. Recent time is stretched.
    </p>
    <div className="relative mx-3 mb-1 mt-2 h-5" aria-hidden="true">
      {TIME_TICKS.map(({ ka, label }, i) => (
        <span
          key={ka}
          className="absolute whitespace-nowrap font-sans text-[#E8DFCA]/60"
          style={{
            fontSize: 11.5,
            left: `${timePosition(ka)}%`,
            transform: `translateX(${
              i === 0 ? '0' : i === TIME_TICKS.length - 1 ? '-100%' : '-50%'
            })`,
          }}
        >
          {label}
        </span>
      ))}
    </div>
    <ul className="space-y-1">
      {HOMININ_SPECIES.map((h) => (
        <li key={h.id}>
          <ListRow
            isSelected={h.id === selectedId}
            color={h.color}
            onClick={() => onSelect(h.id)}
          >
            <span className="block font-sans text-[14.5px] font-semibold text-[#F5EFE0]">
              {h.name}
            </span>
            <span className="block font-sans text-[13px] text-[#E8DFCA]/65">
              {h.nickname}
            </span>
            <span className="relative mt-2 block h-2" title={h.dateLabel}>
              {TIME_TICKS.map(({ ka }) => (
                <span
                  key={ka}
                  className="absolute -bottom-1 -top-1 w-px bg-white/10"
                  style={{ left: `${timePosition(ka)}%` }}
                />
              ))}
              <span
                className="absolute inset-y-0 rounded-[4px]"
                style={{
                  left: `${timePosition(h.startKa)}%`,
                  right: `${100 - timePosition(h.endKa)}%`,
                  minWidth: 6,
                  backgroundColor: h.color,
                }}
              />
            </span>
          </ListRow>
        </li>
      ))}
    </ul>
  </>
);

const HomininDetail: React.FC<{
  hominin: HomininSpecies;
  globe: GlobeControls;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ hominin, globe, onOpenWikiSlug }) => (
  <>
    <DetailHeading
      title={hominin.name}
      lead={`${hominin.dateLabel}. ${hominin.rangeLabel}${
        hominin.rangeLabel.endsWith('.') ? '' : '.'
      }`}
      color={hominin.color}
    />
    <LocatorMap item={hominin} />
    <GlobeButtons id={hominin.id} flyTarget={hominin.flyTarget} globe={globe} />
    <Prose text={hominin.summary} onOpenWikiSlug={onOpenWikiSlug} />
    <section
      className="rounded-2xl border p-4 md:p-5"
      style={{
        borderColor: `${hominin.color}55`,
        backgroundColor: `${hominin.color}12`,
      }}
    >
      <h4 className="font-sans text-[18px] font-semibold leading-snug text-[#FBF6E9]">
        {hominin.dnaHeadline}
      </h4>
      <div className="mt-2">
        <Prose text={hominin.dnaDetail} onOpenWikiSlug={onOpenWikiSlug} />
      </div>
    </section>
    <section>
      <SectionTitle>What the evidence shows</SectionTitle>
      <FactList
        facts={hominin.keyFacts}
        color={hominin.color}
        onOpenWikiSlug={onOpenWikiSlug}
      />
    </section>
    {hominin.debate && (
      <DebateNote onOpenWikiSlug={onOpenWikiSlug}>{hominin.debate}</DebateNote>
    )}
    <section>
      <SectionTitle>Sites</SectionTitle>
      <SiteList item={hominin} globe={globe} onOpenWikiSlug={onOpenWikiSlug} />
    </section>
    <section className="space-y-3">
      <SectionTitle>Read more on Wikipedia</SectionTitle>
      <WikiChips links={hominin.wikiLinks} onOpenWikiSlug={onOpenWikiSlug} />
      <Sources citations={hominin.citations} />
    </section>
  </>
);

type HomininView = 'species' | 'genes';

const HOMININ_VIEWS: { id: HomininView; label: string }[] = [
  { id: 'species', label: 'Hominin species' },
  { id: 'genes', label: 'Their genes in us' },
];

const SOURCE_ORDER = Object.keys(ARCHAIC_SOURCE_META) as ArchaicSource[];

const GeneList: React.FC<{
  selectedId: string;
  onSelect: (id: string) => void;
}> = ({ selectedId, onSelect }) => (
  <>
    <p className="px-3 pb-2 pt-1 font-sans text-[13px] leading-relaxed text-[#E8DFCA]/70">
      {ARCHAIC_GENES_NOTE}
    </p>
    <div className="space-y-4">
      {SOURCE_ORDER.map((source) => (
        <section key={source}>
          <h4 className="px-3 pb-1 pt-1 font-serif text-[15px] font-semibold text-[#F4C430]">
            {ARCHAIC_SOURCE_META[source].label}
          </h4>
          <ul className="space-y-0.5">
            {ARCHAIC_INTROGRESSED_GENES.filter((g) => g.source === source).map(
              (gene) => (
                <li key={gene.id}>
                  <ListRow
                    isSelected={gene.id === selectedId}
                    color={gene.color}
                    onClick={() => onSelect(gene.id)}
                  >
                    <span className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-[7px] h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: gene.color }}
                      />
                      <span className="min-w-0">
                        <span className="block font-sans text-[14.5px] font-semibold leading-snug text-[#F5EFE0]">
                          {gene.title}
                        </span>
                        <span className="block font-sans text-[13px] italic leading-snug text-[#E8DFCA]/65">
                          {gene.gene}
                        </span>
                      </span>
                    </span>
                  </ListRow>
                </li>
              )
            )}
          </ul>
        </section>
      ))}
    </div>
  </>
);

const formatRange = (low: number, high: number) =>
  low === high ? `${low}%` : `${low}–${high}%`;

/** One bar per population on a shared 0–100% scale. A range fades to its upper end. */
const FrequencyBars: React.FC<{ gene: ArchaicIntrogressedGene }> = ({ gene }) => (
  <figure>
    <ul className="space-y-3">
      {gene.frequencies.map(({ label, lowPct, highPct }) => (
        <li key={label} title={`${label}: ${formatRange(lowPct, highPct)}`}>
          <p className="flex items-baseline justify-between gap-3 font-sans text-[14px] leading-snug text-[#E8DFCA]/90">
            <span>{label}</span>
            <strong className="shrink-0 font-semibold text-[#FBF6E9]">
              {formatRange(lowPct, highPct)}
            </strong>
          </p>
          <div className="relative mt-1.5 h-2.5 overflow-hidden rounded-[4px] bg-white/[0.06]">
            <span
              className="absolute inset-y-0 left-0 rounded-[4px] opacity-40"
              style={{ width: `${highPct}%`, backgroundColor: gene.color }}
            />
            <span
              className="absolute inset-y-0 left-0 rounded-[4px]"
              style={{ width: `${lowPct}%`, backgroundColor: gene.color }}
            />
          </div>
        </li>
      ))}
    </ul>
    <figcaption className="mt-3 max-w-[68ch] font-sans text-[13px] leading-relaxed text-[#E8DFCA]/65">
      {gene.frequencyNote}
    </figcaption>
  </figure>
);

const GeneDetail: React.FC<{
  gene: ArchaicIntrogressedGene;
  onOpenHominin: (id: string) => void;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ gene, onOpenHominin, onOpenWikiSlug }) => {
  const hominin = HOMININ_SPECIES.find((h) => h.id === gene.relatedHomininId);
  return (
    <>
      <DetailHeading title={gene.title} lead={gene.carriers} color={gene.color}>
        <p className="mt-1 font-sans text-[14px] italic text-[#5CE1E6]">
          {gene.gene}
        </p>
      </DetailHeading>
      <section
        className="rounded-2xl border p-4 md:p-5"
        style={{
          borderColor: `${gene.color}55`,
          backgroundColor: `${gene.color}12`,
        }}
      >
        <h4 className="font-sans text-[18px] font-semibold leading-snug text-[#FBF6E9]">
          {gene.headline}
        </h4>
        <div className="mt-2">
          <Prose text={gene.summary} onOpenWikiSlug={onOpenWikiSlug} />
        </div>
      </section>
      {gene.frequencies.length > 0 && (
        <section className="space-y-3">
          <SectionTitle>How common it is</SectionTitle>
          <FrequencyBars gene={gene} />
        </section>
      )}
      <section>
        <SectionTitle>What the evidence shows</SectionTitle>
        <FactList
          facts={gene.keyFacts}
          color={gene.color}
          onOpenWikiSlug={onOpenWikiSlug}
        />
      </section>
      <DebateNote onOpenWikiSlug={onOpenWikiSlug}>{gene.debate}</DebateNote>
      {hominin && (
        <button
          type="button"
          onClick={() => onOpenHominin(hominin.id)}
          className={`${NAVIGATION_BUTTON} py-2 text-left`}
        >
          Meet the {hominin.nickname === 'Neanderthals' ? 'Neanderthals' : hominin.name}
        </button>
      )}
      <section className="space-y-3">
        <SectionTitle>Read more on Wikipedia</SectionTitle>
        <WikiChips links={gene.wikiLinks} onOpenWikiSlug={onOpenWikiSlug} />
        <Sources citations={gene.citations} />
      </section>
    </>
  );
};

/* -------------------------------------------------------------------------- */
/* Tab 2. Migration routes                                                    */
/* -------------------------------------------------------------------------- */

const ERA_ORDER = Object.keys(MIGRATION_ERA_META) as MigrationEra[];

const RouteList: React.FC<{
  selectedId: string;
  activeId: string | null;
  onSelect: (id: string) => void;
}> = ({ selectedId, activeId, onSelect }) => (
  <div className="space-y-4">
    {ERA_ORDER.map((era) => (
      <section key={era}>
        <h4 className="px-3 pb-1 pt-1 font-serif text-[15px] font-semibold text-[#F4C430]">
          {MIGRATION_ERA_META[era].label}
        </h4>
        <ul className="space-y-0.5">
          {HUMAN_MIGRATION_ROUTES.filter((r) => r.era === era).map((route) => (
            <li key={route.id}>
              <ListRow
                isSelected={route.id === selectedId}
                color={route.color}
                onClick={() => onSelect(route.id)}
              >
                <span className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-[9px] h-[3px] w-5 shrink-0 rounded-full"
                    style={{ backgroundColor: route.color }}
                  />
                  <span className="min-w-0">
                    <span className="block font-sans text-[14.5px] font-semibold leading-snug text-[#F5EFE0]">
                      {route.name}
                    </span>
                    <span className="block font-sans text-[13px] leading-snug text-[#E8DFCA]/65">
                      {route.dateLabel}
                      {route.id === activeId && (
                        <span className="font-semibold text-[#5CE1E6]">
                          {' '}
                          · On the globe
                        </span>
                      )}
                    </span>
                  </span>
                </span>
              </ListRow>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </div>
);

const LineageList: React.FC<{ title: string; items: string[] }> = ({
  title,
  items,
}) => (
  <div>
    <h5 className="font-sans text-[13.5px] font-semibold text-[#E8DFCA]/75">
      {title}
    </h5>
    <ul className="mt-1.5 flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li
          key={item}
          className="rounded-md bg-white/[0.07] px-2 py-1 font-sans text-[13.5px] font-medium text-[#F5EFE0]"
        >
          {item}
        </li>
      ))}
    </ul>
  </div>
);

const RouteDetail: React.FC<{
  route: HumanMigrationRoute;
  globe: GlobeControls;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ route, globe, onOpenWikiSlug }) => (
  <>
    <DetailHeading title={route.name} lead={route.dateLabel} color={route.color} />
    <LocatorMap item={route} />
    <GlobeButtons id={route.id} flyTarget={route.flyTarget} globe={globe} />
    <Prose text={route.summary} onOpenWikiSlug={onOpenWikiSlug} />
    <section>
      <SectionTitle>Who carries this ancestry today</SectionTitle>
      <div className="mt-1.5">
        <Prose text={route.legacy} onOpenWikiSlug={onOpenWikiSlug} />
      </div>
    </section>
    {route.debate && (
      <DebateNote onOpenWikiSlug={onOpenWikiSlug}>{route.debate}</DebateNote>
    )}
    <section>
      <SectionTitle>Associated lineages</SectionTitle>
      <div className="mt-2 grid gap-4 sm:grid-cols-2">
        <LineageList title="Father’s line (Y-DNA)" items={route.yDna} />
        <LineageList title="Mother’s line (mtDNA)" items={route.mtDna} />
      </div>
      <p className="mt-2.5 max-w-[68ch] font-sans text-[13px] leading-relaxed text-[#E8DFCA]/60">
        A haplogroup follows one line among thousands of ancestors. It doesn’t
        define a people or measure anyone’s overall ancestry.
      </p>
    </section>
    <section>
      <SectionTitle>Sites</SectionTitle>
      <SiteList item={route} globe={globe} onOpenWikiSlug={onOpenWikiSlug} />
    </section>
    <section className="space-y-3">
      <SectionTitle>Read more on Wikipedia</SectionTitle>
      <WikiChips links={route.wikiLinks} onOpenWikiSlug={onOpenWikiSlug} />
      <Sources citations={route.citations} />
    </section>
  </>
);

/* -------------------------------------------------------------------------- */
/* Tab 3. Spanish and Latin American descent                                  */
/* -------------------------------------------------------------------------- */

const LAYER_AXIS_MAX = 60;

const LayerList: React.FC<{
  selectedId: string;
  onSelect: (id: string) => void;
}> = ({ selectedId, onSelect }) => (
  <>
    <p className="px-3 pt-1 font-sans text-[13px] leading-relaxed text-[#E8DFCA]/70">
      {IBERIAN_LAYERS_NOTE}
    </p>
    <div
      aria-hidden="true"
      className="mx-3 mt-3 flex justify-between font-sans text-[#E8DFCA]/60"
      style={{ fontSize: 11.5 }}
    >
      <span>0%</span>
      <span>30%</span>
      <span>60%</span>
    </div>
    <ol className="mt-1 space-y-1">
      {IBERIAN_ANCESTRAL_LAYERS.map((layer) => (
        <li key={layer.id}>
          <ListRow
            isSelected={layer.id === selectedId}
            color={layer.color}
            onClick={() => onSelect(layer.id)}
          >
            <span className="block font-sans text-[14.5px] font-semibold leading-snug text-[#F5EFE0]">
              {layer.name}
            </span>
            <span className="block font-sans text-[13px] leading-snug text-[#E8DFCA]/65">
              {layer.period}
            </span>
            {layer.lowPct !== null && layer.highPct !== null ? (
              <span className="relative mt-2 block h-2.5">
                {[0, 50, 100].map((left) => (
                  <span
                    key={left}
                    className="absolute -bottom-1 -top-1 w-px bg-white/10"
                    style={{ left: `${left}%` }}
                  />
                ))}
                <span
                  className="absolute inset-y-0 rounded-[4px]"
                  style={{
                    left: `${(layer.lowPct / LAYER_AXIS_MAX) * 100}%`,
                    width: `${
                      ((layer.highPct - layer.lowPct) / LAYER_AXIS_MAX) * 100
                    }%`,
                    backgroundColor: layer.color,
                    opacity: layer.confidence === 'low' ? 0.6 : 1,
                  }}
                />
              </span>
            ) : (
              <span className="mt-1.5 block" />
            )}
            <span className="mt-1.5 block font-sans text-[13px] leading-snug text-[#F5EFE0]/90">
              {layer.shareLabel}
            </span>
          </ListRow>
        </li>
      ))}
    </ol>
  </>
);

const CONFIDENCE_LABEL: Record<IberianAncestralLayer['confidence'], string> = {
  high: 'Measured directly in a large sample.',
  medium: 'Read it as an approximate range.',
  low: 'Uncertain, so treat it as a rough guide.',
};

const RelatedRouteButton: React.FC<{
  routeId: string | null;
  onOpenRoute: (id: string) => void;
}> = ({ routeId, onOpenRoute }) => {
  const route = HUMAN_MIGRATION_ROUTES.find((r) => r.id === routeId);
  if (!route) return null;
  return (
    <button
      type="button"
      onClick={() => onOpenRoute(route.id)}
      className={`${NAVIGATION_BUTTON} py-2 text-left`}
    >
      See the route: {route.name}
    </button>
  );
};

const LayerDetail: React.FC<{
  layer: IberianAncestralLayer;
  onOpenRoute: (id: string) => void;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ layer, onOpenRoute, onOpenWikiSlug }) => (
  <>
    <DetailHeading title={layer.name} lead={layer.period} color={layer.color} />
    <div
      className="rounded-2xl border p-4 md:p-5"
      style={{
        borderColor: `${layer.color}55`,
        backgroundColor: `${layer.color}12`,
      }}
    >
      <p className="font-sans text-[20px] font-semibold leading-snug text-[#FBF6E9]">
        {layer.shareLabel}
      </p>
      <p className="mt-1.5 font-sans text-[14px] leading-relaxed text-[#E8DFCA]/80">
        {layer.measure}. {CONFIDENCE_LABEL[layer.confidence]}
      </p>
    </div>
    <Prose text={layer.summary} onOpenWikiSlug={onOpenWikiSlug} />
    <section>
      <SectionTitle>Where it is strongest</SectionTitle>
      <div className="mt-1.5">
        <Prose text={layer.geography} onOpenWikiSlug={onOpenWikiSlug} />
      </div>
    </section>
    <LineageList title="Associated lineages" items={layer.haplogroups} />
    <RelatedRouteButton routeId={layer.relatedRouteId} onOpenRoute={onOpenRoute} />
    <section className="space-y-3">
      <SectionTitle>Read more on Wikipedia</SectionTitle>
      <WikiChips links={layer.wikiLinks} onOpenWikiSlug={onOpenWikiSlug} />
      <Sources citations={layer.citations} />
    </section>
  </>
);

/** Longitude scale that keeps shapes in proportion near 40°N. */
const LNG_SCALE = 0.77;
const mapPoints = (ring: LngLat[]) =>
  ring.map(([lng, lat]) => `${(lng * LNG_SCALE).toFixed(3)},${-lat}`).join(' ');

const CANARY_REGION_ID = 'region-canary-islands';

/** Clickable map of the regions. The list below it offers the same choices to the keyboard. */
const IberiaMap: React.FC<{
  selectedId: string;
  onSelect: (id: string) => void;
  /** Fits the map into a pinned figure, with larger numbers and no caption. */
  isCompact?: boolean;
}> = ({ selectedId, onSelect, isCompact }) => {
  const clipId = useId();
  const canaries = IBERIAN_REGIONAL_PROFILES.find((r) => r.id === CANARY_REGION_ID);
  const mainland = IBERIAN_REGIONAL_PROFILES.filter((r) => r.id !== CANARY_REGION_ID);
  const regionProps = (region: IberianRegionalProfile) => ({
    fill: region.color,
    fillOpacity: region.id === selectedId ? 0.85 : 0.35,
    onClick: () => onSelect(region.id),
    className: 'cursor-pointer transition-[fill-opacity] hover:[fill-opacity:0.65]',
  });
  const numberLabel = (region: IberianRegionalProfile, x: number, y: number) => (
    <g
      pointerEvents="none"
      transform={`translate(${x} ${y}) scale(${isCompact ? 1.45 : 1})`}
    >
      <circle r={0.36} fill="#FBF6E9" stroke="#050A14" strokeWidth={0.07} />
      <text
        y={0.155}
        textAnchor="middle"
        fill="#0A101C"
        className="font-sans font-bold"
        style={{ fontSize: 0.46 }}
      >
        {IBERIAN_REGIONAL_PROFILES.indexOf(region) + 1}
      </text>
    </g>
  );
  return (
    <figure className={isCompact ? undefined : 'mx-3 mb-3 mt-2'}>
      <svg
        viewBox="-7.75 -44.15 10.75 10.15"
        role="img"
        aria-label="Map of four regions: Galicia and Portugal, the Basque Country and Navarre, western Andalusia and Extremadura, and the Canary Islands"
        className={`block w-full rounded-2xl border border-white/[0.1] bg-[#050A14] ${
          isCompact ? 'h-[24dvh] min-h-[150px]' : ''
        }`}
      >
        <clipPath id={clipId}>
          <polygon points={mapPoints(IBERIA_MAP_OUTLINE)} />
        </clipPath>
        <polygon points={mapPoints(IBERIA_MAP_OUTLINE)} fill="#1C2A44" />
        <g clipPath={`url(#${clipId})`}>
          {mainland.map((region) =>
            region.area.map((ring, i) => (
              <polygon key={`${region.id}-${i}`} points={mapPoints(ring)} {...regionProps(region)}>
                <title>{region.name}</title>
              </polygon>
            ))
          )}
        </g>
        <polygon
          points={mapPoints(IBERIA_MAP_OUTLINE)}
          fill="none"
          stroke="#5B7299"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
          pointerEvents="none"
        />
        {mainland.map((region) => (
          <React.Fragment key={region.id}>
            {numberLabel(region, region.labelAt[0] * LNG_SCALE, -region.labelAt[1])}
          </React.Fragment>
        ))}
        {canaries && (
          // The islands lie about 1,000 km southwest, so they go in an inset.
          <g transform="translate(-1.6 -36.1)">
            <rect
              x={-0.15}
              y={-0.2}
              width={4.4}
              height={2.1}
              rx={0.15}
              fill="#0A1322"
              stroke="#33486B"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
              className="cursor-pointer"
              onClick={() => onSelect(canaries.id)}
            />
            <g transform="translate(14.2 29.35)">
              {canaries.area.map((ring, i) => (
                <polygon key={i} points={mapPoints(ring)} {...regionProps(canaries)}>
                  <title>{canaries.name}</title>
                </polygon>
              ))}
            </g>
            {numberLabel(canaries, 2.15, 0.45)}
          </g>
        )}
      </svg>
      {!isCompact && (
        <figcaption className="mt-2 font-sans text-[12.5px] leading-relaxed text-[#E8DFCA]/60">
          Approximate areas. The Canary Islands are shown closer than they are.
        </figcaption>
      )}
    </figure>
  );
};

const RegionList: React.FC<{
  selectedId: string;
  onSelect: (id: string) => void;
}> = ({ selectedId, onSelect }) => (
  <>
    <p className="px-3 pt-1 font-sans text-[13px] leading-relaxed text-[#E8DFCA]/70">
      {IBERIAN_REGIONS_NOTE}
    </p>
    <IberiaMap selectedId={selectedId} onSelect={onSelect} />
    <ol className="space-y-1">
      {IBERIAN_REGIONAL_PROFILES.map((region, i) => (
        <li key={region.id}>
          <ListRow
            isSelected={region.id === selectedId}
            color={region.color}
            onClick={() => onSelect(region.id)}
          >
            <span className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full font-sans font-bold leading-none text-[#0A101C]"
                style={{ fontSize: 11, backgroundColor: region.color }}
              >
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block font-sans text-[14.5px] font-semibold leading-snug text-[#F5EFE0]">
                  {region.name}
                </span>
                <span className="block font-sans text-[13px] leading-snug text-[#E8DFCA]/65">
                  {region.subtitle}
                </span>
                <span className="mt-1 block font-sans text-[13px] leading-snug text-[#F5EFE0]/90">
                  {region.headline}
                </span>
              </span>
            </span>
          </ListRow>
        </li>
      ))}
    </ol>
  </>
);

const RegionDetail: React.FC<{
  region: IberianRegionalProfile;
  onSelect: (id: string) => void;
  onOpenRoute: (id: string) => void;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ region, onSelect, onOpenRoute, onOpenWikiSlug }) => (
  <>
    <DetailHeading title={region.name} lead={region.subtitle} color={region.color} />
    {/* On desktop, the same map is in the list beside this text. */}
    <PinnedFigure top="top-11">
      <IberiaMap selectedId={region.id} onSelect={onSelect} isCompact />
    </PinnedFigure>
    <div
      className="rounded-2xl border p-4 md:p-5"
      style={{
        borderColor: `${region.color}55`,
        backgroundColor: `${region.color}12`,
      }}
    >
      <p className="font-sans text-[20px] font-semibold leading-snug text-[#FBF6E9]">
        {region.headline}
      </p>
      <p className="mt-1.5 max-w-[68ch] font-sans text-[14px] leading-relaxed text-[#E8DFCA]/80">
        {region.measure}
      </p>
    </div>
    <Prose text={region.summary} onOpenWikiSlug={onOpenWikiSlug} />
    <section>
      <SectionTitle>What the evidence shows</SectionTitle>
      <FactList
        facts={region.keyFacts}
        color={region.color}
        onOpenWikiSlug={onOpenWikiSlug}
      />
    </section>
    <section>
      <SectionTitle>The link to the Americas</SectionTitle>
      <div className="mt-1.5">
        <Prose text={region.americasLink} onOpenWikiSlug={onOpenWikiSlug} />
      </div>
      {region.destinations.length > 0 && (
        <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
          {region.destinations.map((destination) => (
            <li
              key={destination.place}
              className="border-t border-white/[0.08] py-2.5 font-sans leading-snug"
            >
              <p className="text-[14.5px]">
                <WikiInlineLink
                  slug={destination.wikiSlug}
                  title={destination.wikiSlug.replace(/_/g, ' ')}
                  onOpenWikiSlug={onOpenWikiSlug}
                >
                  {destination.place}
                </WikiInlineLink>
              </p>
              <p className="mt-0.5 text-[13px] text-[#E8DFCA]/75">
                {destination.detail}.
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
    <DebateNote onOpenWikiSlug={onOpenWikiSlug}>{region.debate}</DebateNote>
    <LineageList title="Associated lineages" items={region.haplogroups} />
    <RelatedRouteButton routeId={region.relatedRouteId} onOpenRoute={onOpenRoute} />
    <section className="space-y-3">
      <SectionTitle>Read more on Wikipedia</SectionTitle>
      <WikiChips links={region.wikiLinks} onOpenWikiSlug={onOpenWikiSlug} />
      <Sources citations={region.citations} />
    </section>
  </>
);

const ANCESTRY_ORDER: AncestryKey[] = ['european', 'indigenous', 'african', 'asian'];

const AncestryLegend: React.FC = () => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1.5 font-sans text-[13px] text-[#E8DFCA]/85">
    {ANCESTRY_ORDER.map((key) => (
      <li key={key} className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 rounded-[3px]"
          style={{ backgroundColor: ANCESTRY_META[key].color }}
        />
        {ANCESTRY_META[key].label}
      </li>
    ))}
  </ul>
);

const presentShares = (sample: AdmixtureSample) =>
  ANCESTRY_ORDER.flatMap((key) => {
    const value = sample.shares[key];
    return value ? [{ key, value }] : [];
  });

/** Drawn on a fixed 0–100 scale, so rounding gaps stay visible, not hidden. */
const AdmixtureBar: React.FC<{ sample: AdmixtureSample; height: number }> = ({
  sample,
  height,
}) => (
  <span
    className="flex w-full gap-[2px] overflow-hidden rounded-[4px] bg-white/[0.06]"
    style={{ height }}
  >
    {presentShares(sample).map(({ key, value }) => (
      <span
        key={key}
        title={`${ANCESTRY_META[key].label}: ${value}%`}
        className="h-full"
        style={{
          flex: `0 1 ${value}%`,
          backgroundColor: ANCESTRY_META[key].color,
        }}
      />
    ))}
  </span>
);

/** Thin labeled bars for a pinned chart. */
const CompactBars: React.FC<{ samples: AdmixtureSample[] }> = ({ samples }) => (
  <ul className="space-y-1.5">
    {samples.map((sample, i) => (
      <li key={i}>
        <span className="mb-1 block truncate font-sans text-[13px] font-semibold leading-tight text-[#F5EFE0]">
          {sample.label}
        </span>
        <AdmixtureBar sample={sample} height={12} />
      </li>
    ))}
  </ul>
);

const ProfileList: React.FC<{
  selectedId: string;
  onSelect: (id: string) => void;
}> = ({ selectedId, onSelect }) => (
  <>
    <div className="px-3 pb-3 pt-1">
      <AncestryLegend />
    </div>
    <ul className="space-y-1">
      {AMERICAS_ADMIXTURE_PROFILES.map((profile) => (
        <li key={profile.id}>
          <ListRow
            isSelected={profile.id === selectedId}
            color={profile.color}
            onClick={() => onSelect(profile.id)}
          >
            <span className="block font-sans text-[14.5px] font-semibold leading-snug text-[#F5EFE0]">
              {profile.name}
            </span>
            <span className="mb-2 block font-sans text-[13px] leading-snug text-[#E8DFCA]/65">
              {profile.subtitle}
            </span>
            <AdmixtureBar sample={profile.samples[0]} height={10} />
            <span className="mt-1 block font-sans text-[12.5px] text-[#E8DFCA]/60">
              {profile.samples[0].label}
            </span>
          </ListRow>
        </li>
      ))}
    </ul>
  </>
);

const ProfileDetail: React.FC<{
  profile: AmericasAdmixtureProfile;
  onCompare: (profileId: string) => void;
  onOpenRoute: (id: string) => void;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ profile, onCompare, onOpenRoute, onOpenWikiSlug }) => {
  const isDesktop = useIsDesktop();
  return (
    <>
      <DetailHeading
        title={profile.name}
        lead={profile.subtitle}
        color={profile.color}
      />
      {!isDesktop && (
        <PinnedFigure top="top-11">
          <div className="space-y-2">
            <AncestryLegend />
            <CompactBars samples={profile.samples} />
          </div>
        </PinnedFigure>
      )}
      <figure className="space-y-4">
        {isDesktop && <AncestryLegend />}
        {profile.samples.map((sample) => (
          <div key={sample.label}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 font-sans">
              <span className="text-[14.5px] font-semibold text-[#F5EFE0]">
                {sample.label}
              </span>
              <a
                href={doiUrl(sample.source.doi)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[12.5px] text-[#E8DFCA]/60 underline decoration-white/25 underline-offset-2 hover:text-[#5CE1E6]"
              >
                {sample.source.label}
              </a>
            </div>
            {isDesktop && (
              <div className="mt-1.5">
                <AdmixtureBar sample={sample} height={22} />
              </div>
            )}
            <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 font-sans text-[13.5px] text-[#E8DFCA]/85">
              {presentShares(sample).map(({ key, value }) => (
                <span key={key}>
                  {ANCESTRY_META[key].label}{' '}
                  <strong className="font-semibold text-[#FBF6E9]">{value}%</strong>
                </span>
              ))}
            </p>
          </div>
        ))}
        <figcaption className="max-w-[68ch] font-sans text-[13px] leading-relaxed text-[#E8DFCA]/65">
          {AMERICAS_ADMIXTURE_NOTE}
        </figcaption>
      </figure>
      <p className="max-w-[56ch] font-sans text-[18px] font-semibold leading-snug text-[#F4C430]">
        <WikiRichText text={profile.highlight} onOpenWikiSlug={onOpenWikiSlug} />
      </p>
      <div className="space-y-3">
        {profile.narrative.map((paragraph) => (
          <Prose
            key={paragraph}
            text={paragraph}
            onOpenWikiSlug={onOpenWikiSlug}
          />
        ))}
      </div>
      <section>
        <SectionTitle>Founding peoples</SectionTitle>
        <div className="mt-1.5">
          <Prose
            text={`${profile.foundingPeoples.join(', ')}.`}
            onOpenWikiSlug={onOpenWikiSlug}
          />
        </div>
      </section>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onCompare(profile.id)}
          className={`${NAVIGATION_BUTTON} py-2 text-left`}
        >
          <span aria-hidden="true">⚖️</span> Compare with another region
        </button>
        <RelatedRouteButton
          routeId={profile.relatedRouteId}
          onOpenRoute={onOpenRoute}
        />
      </div>
      <section className="space-y-3">
        <SectionTitle>Read more on Wikipedia</SectionTitle>
        <WikiChips links={profile.wikiLinks} onOpenWikiSlug={onOpenWikiSlug} />
        <Sources citations={profile.citations} />
      </section>
    </>
  );
};

/* Comparator --------------------------------------------------------------- */

/** One selectable sample: a profile plus the index of one of its samples. */
interface CompareChoice {
  profileId: string;
  sampleIndex: number;
}

const choiceKey = ({ profileId, sampleIndex }: CompareChoice) =>
  `${profileId}|${sampleIndex}`;

const parseChoice = (key: string): CompareChoice => {
  const [profileId, index] = key.split('|');
  return { profileId, sampleIndex: Number(index) };
};

const DEFAULT_COMPARISON: [CompareChoice, CompareChoice] = [
  { profileId: 'admixture-mexico', sampleIndex: 0 },
  { profileId: 'admixture-caribbean', sampleIndex: 0 },
];

const resolveChoice = ({ profileId, sampleIndex }: CompareChoice) => {
  const profile = findById(AMERICAS_ADMIXTURE_PROFILES, profileId);
  const sample = profile.samples[sampleIndex] ?? profile.samples[0];
  const records = AMERICAS_LINEAGES.filter((r) => r.profileId === profile.id);
  const lineage: AmericasLineageRecord | undefined =
    records.find((r) => r.sampleLabel === sample.label) ??
    records.find((r) => r.sampleLabel === undefined);
  return { profile, sample, lineage };
};

type ComparedSide = ReturnType<typeof resolveChoice>;

const CompareSelect: React.FC<{
  label: string;
  value: CompareChoice;
  other: CompareChoice;
  onChange: (choice: CompareChoice) => void;
}> = ({ label, value, other, onChange }) => (
  <label className="block min-w-0 flex-1 font-sans text-[13px] font-semibold text-[#E8DFCA]/75">
    {label}
    <select
      value={choiceKey(value)}
      onChange={(e) => onChange(parseChoice(e.target.value))}
      className="mt-1 block h-12 w-full min-w-0 truncate rounded-xl border border-white/20 bg-[#101B30] px-3 font-sans text-[16px] font-semibold text-[#FBF6E9] transition hover:border-[#5CE1E6]/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6] md:text-[15px]"
    >
      {AMERICAS_ADMIXTURE_PROFILES.map((profile) => (
        <optgroup key={profile.id} label={profile.name}>
          {profile.samples.map((sample, sampleIndex) => {
            const key = choiceKey({ profileId: profile.id, sampleIndex });
            return (
              <option key={key} value={key} disabled={key === choiceKey(other)}>
                {sample.label}
              </option>
            );
          })}
        </optgroup>
      ))}
    </select>
  </label>
);

const SourceLink: React.FC<{ source: Citation }> = ({ source }) => (
  <a
    href={doiUrl(source.doi)}
    target="_blank"
    rel="noopener noreferrer"
    className="underline decoration-white/25 underline-offset-2 transition hover:text-[#5CE1E6]"
  >
    {source.label}
  </a>
);

const LineageBar: React.FC<{
  title: string;
  sample: AdmixtureSample | null | undefined;
  gap?: string;
}> = ({ title, sample, gap }) => (
  <div>
    <h5 className="font-sans text-[14.5px] font-semibold text-[#F5EFE0]">
      {title}
    </h5>
    {sample ? (
      <>
        <div className="mt-1.5">
          <AdmixtureBar sample={sample} height={18} />
        </div>
        <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 font-sans text-[13.5px] text-[#E8DFCA]/85">
          {presentShares(sample)
            .sort((a, b) => b.value - a.value)
            .map(({ key, value }) => (
              <span key={key}>
                {LINEAGE_LABEL[key]}{' '}
                <strong className="font-semibold text-[#FBF6E9]">{value}%</strong>
              </span>
            ))}
          {gap && <span className="text-[#E8DFCA]/65">Rest: {gap}</span>}
        </p>
        <p className="mt-0.5 font-sans text-[12.5px] leading-snug text-[#E8DFCA]/60">
          {sample.label}. <SourceLink source={sample.source} />
        </p>
      </>
    ) : (
      <p className="mt-1.5 rounded-lg border border-dashed border-white/20 px-3 py-2 font-sans text-[13px] leading-snug text-[#E8DFCA]/70">
        No comparable published percentages found.
      </p>
    )}
  </div>
);

const LINEAGE_LABEL: Record<AncestryKey, string> = {
  european: 'European',
  indigenous: 'Indigenous',
  african: 'African',
  asian: 'East Asian',
};

const shareText = (sample: AdmixtureSample, key: AncestryKey) => {
  const value = sample.shares[key];
  return value === undefined ? 'Not reported' : `${value}%`;
};

const CompareTable: React.FC<{ sides: [ComparedSide, ComparedSide] }> = ({
  sides: [a, b],
}) => (
  <table className="w-full table-fixed border-collapse font-sans text-[14px] text-[#E8DFCA]/90">
    <caption className="sr-only">Genome-wide ancestry in both samples</caption>
    <thead>
      <tr className="align-bottom text-[13px] leading-snug text-[#E8DFCA]/70">
        <th scope="col" className="w-[31%] pb-2 pr-2 text-left font-semibold">
          Ancestry
        </th>
        {[a, b].map((side, i) => (
          <th key={i} scope="col" className="break-words px-1 pb-2 text-right font-semibold">
            {side.sample.label}
          </th>
        ))}
        <th scope="col" className="w-[21%] pb-2 pl-1 text-right font-semibold">
          Difference
        </th>
      </tr>
    </thead>
    <tbody>
      {ANCESTRY_ORDER.filter(
        (key) =>
          a.sample.shares[key] !== undefined || b.sample.shares[key] !== undefined
      ).map((key) => {
        const x = a.sample.shares[key];
        const y = b.sample.shares[key];
        return (
          <tr key={key} className="border-t border-white/[0.08]">
            <th scope="row" className="py-2 pr-2 text-left font-normal leading-snug">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: ANCESTRY_META[key].color }}
                />
                {LINEAGE_LABEL[key]}
              </span>
            </th>
            <td className="px-1 text-right font-semibold tabular-nums text-[#FBF6E9]">
              {shareText(a.sample, key)}
            </td>
            <td className="px-1 text-right font-semibold tabular-nums text-[#FBF6E9]">
              {shareText(b.sample, key)}
            </td>
            <td className="pl-1 text-right tabular-nums">
              {x !== undefined && y !== undefined
                ? `${Math.abs(x - y).toFixed(1).replace(/\.0$/, '')} pts`
                : '–'}
            </td>
          </tr>
        );
      })}
    </tbody>
  </table>
);

const CompareView: React.FC<{
  choices: [CompareChoice, CompareChoice];
  onChange: (choices: [CompareChoice, CompareChoice]) => void;
  onOpenProfile: (id: string) => void;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ choices, onChange, onOpenProfile, onOpenWikiSlug }) => {
  const isDesktop = useIsDesktop();
  const [isFolded, setIsFolded] = useState(false);
  const sides: [ComparedSide, ComparedSide] = [
    resolveChoice(choices[0]),
    resolveChoice(choices[1]),
  ];
  return (
    <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div className="mx-auto max-w-[980px] space-y-8 px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] md:px-8 md:pt-7">
        {!isDesktop && (
          <PinnedFigure top="top-0">
            <div className="flex items-center justify-between gap-2">
              <AncestryLegend />
              <FoldButton
                figure="chart"
                isFolded={isFolded}
                onToggle={() => setIsFolded((v) => !v)}
              />
            </div>
            {!isFolded && (
              <div className="mt-1.5">
                <CompactBars samples={sides.map((side) => side.sample)} />
              </div>
            )}
          </PinnedFigure>
        )}
        <section>
          <h3 className="font-serif text-[25px] font-semibold leading-tight text-[#FBF6E9] md:text-[30px]">
            Compare two regions side by side
          </h3>
          <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-end">
            <CompareSelect
              label="First region"
              value={choices[0]}
              other={choices[1]}
              onChange={(next) => onChange([next, choices[1]])}
            />
            <button
              type="button"
              onClick={() => onChange([choices[1], choices[0]])}
              className={`${NAVIGATION_BUTTON} self-start md:h-12 md:self-auto`}
            >
              <span aria-hidden="true">⇄</span> Swap
            </button>
            <CompareSelect
              label="Second region"
              value={choices[1]}
              other={choices[0]}
              onChange={(next) => onChange([choices[0], next])}
            />
          </div>
        </section>

        <section className="space-y-4">
          <SectionTitle>Ancestry across the whole genome</SectionTitle>
          {isDesktop && <AncestryLegend />}
          <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
            {sides.map(({ profile, sample }, i) => (
              <div key={i}>
                <p className="font-sans text-[15px] font-semibold leading-snug text-[#F5EFE0]">
                  {sample.label}
                </p>
                <p className="font-sans text-[12.5px] leading-snug text-[#E8DFCA]/60">
                  {profile.name}. <SourceLink source={sample.source} />
                </p>
                {isDesktop && (
                  <div className="mt-2">
                    <AdmixtureBar sample={sample} height={26} />
                  </div>
                )}
              </div>
            ))}
          </div>
          <CompareTable sides={sides} />
          <p className="max-w-[68ch] font-sans text-[13px] leading-relaxed text-[#E8DFCA]/65">
            {AMERICAS_ADMIXTURE_NOTE}
          </p>
        </section>

        <section className="space-y-4">
          <SectionTitle>Mothers’ lines and fathers’ lines</SectionTitle>
          <Prose text={COLONIAL_SEX_BIAS_TEXT} onOpenWikiSlug={onOpenWikiSlug} />
          <div className="grid gap-4 md:grid-cols-2">
            {sides.map(({ profile, sample, lineage }, i) => (
              <article
                key={i}
                className="space-y-4 rounded-2xl border border-white/[0.1] bg-white/[0.03] p-4"
              >
                <h4 className="font-sans text-[16px] font-semibold leading-snug text-[#FBF6E9]">
                  {sample.label}
                </h4>
                <LineageBar
                  title="Mother’s line (mtDNA)"
                  sample={lineage?.maternal}
                  gap={lineage?.maternalGap}
                />
                <LineageBar
                  title="Father’s line (Y-DNA)"
                  sample={lineage?.paternal}
                  gap={lineage?.paternalGap}
                />
                {lineage && (
                  <p className="font-sans text-[14.5px] leading-relaxed text-[#E8DFCA]/95">
                    <WikiRichText
                      text={lineage.summary}
                      onOpenWikiSlug={onOpenWikiSlug}
                    />
                  </p>
                )}
                {lineage?.summarySources && (
                  <Sources citations={lineage.summarySources} />
                )}
                <button
                  type="button"
                  onClick={() => onOpenProfile(profile.id)}
                  className={`${NAVIGATION_BUTTON} py-2 text-left`}
                >
                  Read about {profile.name}
                </button>
              </article>
            ))}
          </div>
          <p className="max-w-[68ch] font-sans text-[13px] leading-relaxed text-[#E8DFCA]/65">
            {AMERICAS_LINEAGE_NOTE}
          </p>
        </section>
      </div>
    </div>
  );
};

type DescentView = 'iberia' | 'regions' | 'americas' | 'compare';

const DESCENT_VIEWS: { id: DescentView; label: string }[] = [
  { id: 'iberia', label: 'Layers of Iberia' },
  { id: 'regions', label: 'Regions of Iberia' },
  { id: 'americas', label: 'The Americas' },
  { id: 'compare', label: '⚖️ Compare regions' },
];

/* -------------------------------------------------------------------------- */
/* Tab 4. World populations                                                   */
/* -------------------------------------------------------------------------- */

/** Lewontin 1972, from blood group and protein variants. */
const VARIATION_SHARES = [
  { label: 'Within one local population', value: 85.4, opacity: 1 },
  { label: 'Between populations in a region', value: 8.3, opacity: 0.6 },
  { label: 'Between regions of the world', value: 6.3, opacity: 0.32 },
];

const PopulationsTab: React.FC<{ onOpenWikiSlug: OpenWikiSlug }> = ({
  onOpenWikiSlug,
}) => (
  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
    <div className="mx-auto max-w-[980px] space-y-10 px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-5 md:px-8 md:pt-8">
      <section>
        <h3 className="max-w-[24ch] font-serif text-[26px] font-semibold leading-tight text-[#FBF6E9] md:text-[34px]">
          Most human variation is inside every population
        </h3>
        <figure className="mt-5">
          <div className="flex h-7 gap-[2px] overflow-hidden rounded-[4px]">
            {VARIATION_SHARES.map(({ label, value, opacity }) => (
              <span
                key={label}
                title={`${label}: ${value}%`}
                className="h-full bg-[#F4C430]"
                style={{ flex: `0 1 ${value}%`, opacity }}
              />
            ))}
          </div>
          <ul className="mt-3 flex flex-col gap-x-6 gap-y-1.5 font-sans text-[14px] text-[#E8DFCA]/85 sm:flex-row sm:flex-wrap">
            {VARIATION_SHARES.map(({ label, value, opacity }) => (
              <li key={label} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-[3px] bg-[#F4C430]"
                  style={{ opacity }}
                />
                {label}{' '}
                <strong className="font-semibold text-[#FBF6E9]">{value}%</strong>
              </li>
            ))}
          </ul>
          <figcaption className="mt-2 font-sans text-[13px] text-[#E8DFCA]/60">
            Richard Lewontin’s 1972 estimate, from blood groups and proteins.
          </figcaption>
        </figure>
      </section>

      <section className="divide-y divide-white/[0.08]">
        {GENETIC_PRINCIPLES.map((principle) => (
          <div
            key={principle.id}
            className="grid gap-x-8 gap-y-2 py-6 first:pt-0 md:grid-cols-[150px_1fr]"
          >
            <p className="font-serif text-[30px] font-semibold leading-none text-[#F4C430]">
              {principle.stat}
            </p>
            <div className="space-y-3">
              <h4 className="font-sans text-[17px] font-semibold text-[#FBF6E9]">
                {principle.title}
              </h4>
              <Prose text={principle.body} onOpenWikiSlug={onOpenWikiSlug} />
              <WikiChips
                links={principle.wikiLinks}
                onOpenWikiSlug={onOpenWikiSlug}
              />
              <Sources citations={principle.citations} />
            </div>
          </div>
        ))}
      </section>

      <section>
        <h3 className="font-serif text-[23px] font-semibold text-[#FBF6E9]">
          Regional histories
        </h3>
        <p className="mt-2 max-w-[68ch] font-sans text-[15px] leading-[1.7] text-[#E8DFCA]/85">
          These regions blend into each other. Each one describes shared history,
          not a separate kind of person.
        </p>
        <div className="mt-5 grid gap-x-8 gap-y-8 md:grid-cols-2">
          {REGIONAL_ANCESTRIES.map((region) => (
            <article key={region.id} className="space-y-3">
              <h4 className="flex items-center gap-2.5 font-sans text-[17px] font-semibold text-[#FBF6E9]">
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: region.color }}
                />
                {region.name}
              </h4>
              <Prose text={region.summary} onOpenWikiSlug={onOpenWikiSlug} />
              <ul className="space-y-1.5 font-sans text-[14px] leading-relaxed text-[#E8DFCA]/80">
                {region.threads.map((thread) => (
                  <li key={thread} className="flex gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: region.color }}
                    />
                    <span>
                      <WikiRichText text={thread} onOpenWikiSlug={onOpenWikiSlug} />
                    </span>
                  </li>
                ))}
              </ul>
              <WikiChips
                links={region.wikiLinks}
                onOpenWikiSlug={onOpenWikiSlug}
              />
            </article>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-serif text-[23px] font-semibold text-[#FBF6E9]">
          How bodies adapted
        </h3>
        <div className="mt-2 divide-y divide-white/[0.08]">
          {ADAPTIVE_TRAITS.map((trait) => (
            <article
              key={trait.id}
              className="grid gap-x-8 gap-y-2 py-5 md:grid-cols-[230px_1fr]"
            >
              <div>
                <h4 className="font-sans text-[16px] font-semibold text-[#FBF6E9]">
                  {trait.title}
                </h4>
                <p className="mt-1 font-sans text-[13.5px] italic text-[#5CE1E6]">
                  {trait.gene}
                </p>
              </div>
              <div className="space-y-3">
                <Prose text={trait.body} onOpenWikiSlug={onOpenWikiSlug} />
                <WikiChips
                  links={trait.wikiLinks}
                  onOpenWikiSlug={onOpenWikiSlug}
                />
                <Sources citations={trait.citations} />
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  </div>
);

/* -------------------------------------------------------------------------- */
/* Modal                                                                      */
/* -------------------------------------------------------------------------- */

const idsOf = (items: { id: string }[]) => items.map((item) => item.id);
/** Item IDs in the order in which each list shows them. */
const LIST_ORDER = {
  hominins: idsOf(HOMININ_SPECIES),
  genes: SOURCE_ORDER.flatMap((source) =>
    idsOf(ARCHAIC_INTROGRESSED_GENES.filter((g) => g.source === source))
  ),
  routes: ERA_ORDER.flatMap((era) =>
    idsOf(HUMAN_MIGRATION_ROUTES.filter((r) => r.era === era))
  ),
  layers: idsOf(IBERIAN_ANCESTRAL_LAYERS),
  regions: idsOf(IBERIAN_REGIONAL_PROFILES),
  profiles: idsOf(AMERICAS_ADMIXTURE_PROFILES),
};

const findById = <T extends { id: string }>(items: T[], id: string): T =>
  items.find((item) => item.id === id) ?? items[0];

export const GenealogyExplorerModal: React.FC<GenealogyExplorerModalProps> = ({
  isOpen,
  onClose,
  activeMigrationRouteId,
  onSelectMigrationRouteOnGlobe,
  onOpenWikiSlug,
  initialTab,
  initialLineageQid = null,
  selectedYear,
  plottedLineageQid = null,
  onPlotLineageOnGlobe,
  activeDnaPlotId = null,
  onPlotDnaOnGlobe,
  isPersonalTreeOnGlobe = false,
  onOpenPersonalGedcom,
}) => {
  // This state outlives the panel, so reopening returns to the same page.
  const [tab, setTab] = useState<GenealogyTabId>(initialTab ?? 'hominins');
  const [homininView, setHomininView] = useState<HomininView>('species');
  const [descentView, setDescentView] = useState<DescentView>('iberia');
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [homininId, setHomininId] = useState('hominin-neanderthal');
  const [routeId, setRouteId] = useState(HUMAN_MIGRATION_ROUTES[0].id);
  const [geneId, setGeneId] = useState(ARCHAIC_INTROGRESSED_GENES[0].id);
  const [regionId, setRegionId] = useState(IBERIAN_REGIONAL_PROFILES[0].id);
  const [comparison, setComparison] = useState(DEFAULT_COMPARISON);
  const [layerId, setLayerId] = useState(IBERIAN_ANCESTRAL_LAYERS[0].id);
  const [profileId, setProfileId] = useState(AMERICAS_ADMIXTURE_PROFILES[0].id);

  const openRoute = (id: string) => {
    setRouteId(id);
    setTab('routes');
    setIsDetailOpen(true);
  };
  const openHominin = (id: string) => {
    setHomininId(id);
    setHomininView('species');
    setTab('hominins');
    setIsDetailOpen(true);
  };
  const openProfile = (id: string) => {
    setProfileId(id);
    setDescentView('americas');
    setIsDetailOpen(true);
  };
  /** Puts a profile on the left and keeps the right side, unless both would match. */
  const compareProfile = (id: string) => {
    const first = { profileId: id, sampleIndex: 0 };
    setComparison(([a, b]) => [first, b.profileId === id ? a : b]);
    setDescentView('compare');
    setIsDetailOpen(false);
  };

  // Before the first paint, so that the tab from the last visit doesn't flash.
  useLayoutEffect(() => {
    if (!isOpen || !initialTab) return;
    setTab(initialTab);
    setIsDetailOpen(false);
  }, [isOpen, initialTab]);

  // Opening the modal while an item is on the globe opens that item, unless a tab was asked for.
  const hasRequestedTab = useRef(false);
  hasRequestedTab.current = initialTab !== undefined;
  useEffect(() => {
    if (!isOpen || !activeMigrationRouteId || hasRequestedTab.current) return;
    if (HUMAN_MIGRATION_ROUTES.some((r) => r.id === activeMigrationRouteId)) {
      openRoute(activeMigrationRouteId);
    } else if (HOMININ_SPECIES.some((h) => h.id === activeMigrationRouteId)) {
      openHominin(activeMigrationRouteId);
    }
  }, [isOpen, activeMigrationRouteId]);

  if (!isOpen) return null;

  const globe: GlobeControls = {
    activeId: activeMigrationRouteId,
    show: (id, flyTarget) => {
      onSelectMigrationRouteOnGlobe(id, flyTarget);
      onClose();
    },
    clear: () => onSelectMigrationRouteOnGlobe(null),
  };
  const selectWith = (setId: (id: string) => void) => (id: string) => {
    setId(id);
    setIsDetailOpen(true);
  };
  const closeDetail = () => setIsDetailOpen(false);

  return createPortal(
    <GenealogyPanel
      tab={tab}
      onChangeTab={(next) => {
        setTab(next);
        setIsDetailOpen(false);
      }}
      onClose={onClose}
      isPersonalTreeOnGlobe={isPersonalTreeOnGlobe}
      onOpenPersonalGedcom={onOpenPersonalGedcom}
    >
      {tab === 'hominins' && (
        <>
          <ViewToggle
            label="Choose a view"
            views={HOMININ_VIEWS}
            value={homininView}
            onChange={(view) => {
              setHomininView(view);
              setIsDetailOpen(false);
            }}
            isHiddenOnPhone={isDetailOpen}
          />
          {homininView === 'species' ? (
            <ListDetail
              list={
                <HomininList
                  selectedId={homininId}
                  onSelect={selectWith(setHomininId)}
                />
              }
              detail={
                <HomininDetail
                  hominin={findById(HOMININ_SPECIES, homininId)}
                  globe={globe}
                  onOpenWikiSlug={onOpenWikiSlug}
                />
              }
              ids={LIST_ORDER.hominins}
              selectedId={homininId}
              onStep={setHomininId}
              figure="map"
              isDetailOpen={isDetailOpen}
              onBack={closeDetail}
              backLabel="All ancient humans"
            />
          ) : (
            <ListDetail
              list={
                <GeneList selectedId={geneId} onSelect={selectWith(setGeneId)} />
              }
              detail={
                <GeneDetail
                  gene={findById(ARCHAIC_INTROGRESSED_GENES, geneId)}
                  onOpenHominin={openHominin}
                  onOpenWikiSlug={onOpenWikiSlug}
                />
              }
              ids={LIST_ORDER.genes}
              selectedId={geneId}
              onStep={setGeneId}
              isDetailOpen={isDetailOpen}
              onBack={closeDetail}
              backLabel="All genes"
            />
          )}
        </>
      )}
      {tab === 'routes' && (
        <ListDetail
          list={
            <RouteList
              selectedId={routeId}
              activeId={activeMigrationRouteId}
              onSelect={selectWith(setRouteId)}
            />
          }
          detail={
            <RouteDetail
              route={findById(HUMAN_MIGRATION_ROUTES, routeId)}
              globe={globe}
              onOpenWikiSlug={onOpenWikiSlug}
            />
          }
          ids={LIST_ORDER.routes}
          selectedId={routeId}
          onStep={setRouteId}
          figure="map"
          isDetailOpen={isDetailOpen}
          onBack={closeDetail}
          backLabel="All routes"
        />
      )}
      {tab === 'descent' && (
        <>
          <ViewToggle
            label="Choose a view"
            views={DESCENT_VIEWS}
            value={descentView}
            onChange={(view) => {
              setDescentView(view);
              setIsDetailOpen(false);
            }}
            isHiddenOnPhone={isDetailOpen}
          />
          {descentView === 'iberia' && (
            <ListDetail
              list={
                <LayerList
                  selectedId={layerId}
                  onSelect={selectWith(setLayerId)}
                />
              }
              detail={
                <LayerDetail
                  layer={findById(IBERIAN_ANCESTRAL_LAYERS, layerId)}
                  onOpenRoute={openRoute}
                  onOpenWikiSlug={onOpenWikiSlug}
                />
              }
              ids={LIST_ORDER.layers}
              selectedId={layerId}
              onStep={setLayerId}
              isDetailOpen={isDetailOpen}
              onBack={closeDetail}
              backLabel="All layers"
            />
          )}
          {descentView === 'regions' && (
            <ListDetail
              list={
                <RegionList
                  selectedId={regionId}
                  onSelect={selectWith(setRegionId)}
                />
              }
              detail={
                <RegionDetail
                  region={findById(IBERIAN_REGIONAL_PROFILES, regionId)}
                  onSelect={setRegionId}
                  onOpenRoute={openRoute}
                  onOpenWikiSlug={onOpenWikiSlug}
                />
              }
              ids={LIST_ORDER.regions}
              selectedId={regionId}
              onStep={setRegionId}
              figure="map"
              isDetailOpen={isDetailOpen}
              onBack={closeDetail}
              backLabel="All regions of Iberia"
            />
          )}
          {descentView === 'compare' && (
            <CompareView
              choices={comparison}
              onChange={setComparison}
              onOpenProfile={openProfile}
              onOpenWikiSlug={onOpenWikiSlug}
            />
          )}
          {descentView === 'americas' && (
            <ListDetail
              list={
                <ProfileList
                  selectedId={profileId}
                  onSelect={selectWith(setProfileId)}
                />
              }
              detail={
                <ProfileDetail
                  profile={findById(AMERICAS_ADMIXTURE_PROFILES, profileId)}
                  onCompare={compareProfile}
                  onOpenRoute={openRoute}
                  onOpenWikiSlug={onOpenWikiSlug}
                />
              }
              ids={LIST_ORDER.profiles}
              selectedId={profileId}
              onStep={setProfileId}
              figure="chart"
              isDetailOpen={isDetailOpen}
              onBack={closeDetail}
              backLabel="All regions"
            />
          )}
        </>
      )}
      {tab === 'populations' && (
        <PopulationsTab onOpenWikiSlug={onOpenWikiSlug} />
      )}
      {tab === 'dynasties' && (
        <Suspense fallback={<TabLoading />}>
          <WikidataDynastyExplorer
            initialQid={initialLineageQid}
            plottedRootQid={plottedLineageQid}
            onPlotLineageOnGlobe={(overlay, rootQid) => {
              onPlotLineageOnGlobe?.(overlay, rootQid);
              if (overlay) onClose();
            }}
            onOpenWikiSlug={onOpenWikiSlug}
          />
        </Suspense>
      )}
      {tab === 'ancient-dna' && (
        <Suspense fallback={<TabLoading />}>
          <AncientDnaHaplogroupPanel
            currentYear={selectedYear}
            activePlotId={activeDnaPlotId}
            onPlotOnGlobe={(plot) => {
              onPlotDnaOnGlobe?.(plot);
              if (plot) onClose();
            }}
            onOpenWikiSlug={onOpenWikiSlug}
          />
        </Suspense>
      )}
    </GenealogyPanel>,
    document.body
  );
};

const TabLoading: React.FC = () => (
  <p role="status" className="p-6 font-sans text-[14px] text-[#E8DFCA]/70">
    Loading…
  </p>
);

const GenealogyPanel: React.FC<{
  tab: GenealogyTabId;
  onChangeTab: (tab: GenealogyTabId) => void;
  onClose: () => void;
  isPersonalTreeOnGlobe: boolean;
  onOpenPersonalGedcom?: () => void;
  children: React.ReactNode;
}> = ({
  tab,
  onChangeTab,
  onClose,
  isPersonalTreeOnGlobe,
  onOpenPersonalGedcom,
  children,
}) => {
  const id = useId();
  const isDesktop = useIsDesktop();
  const { panelStyle, dragHandleProps } = useDraggableWindow();
  const panelRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    const previousFocus = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    tabsRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [tab]);

  const moveTab = (step: number) => {
    const index = TABS.findIndex((t) => t.id === tab);
    const next = TABS[(index + step + TABS.length) % TABS.length];
    onChangeTab(next.id);
    tabsRef.current
      ?.querySelector<HTMLElement>(`[data-tab="${next.id}"]`)
      ?.focus({ preventScroll: true });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-5">
      <button
        type="button"
        aria-label="Close human genealogy"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/60"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-labelledby={`${id}-title`}
        tabIndex={-1}
        data-draggable-panel
        onKeyDown={(e) => {
          // The timeline steps through chapters on arrow keys pressed on window.
          if (e.key.startsWith('Arrow')) e.stopPropagation();
        }}
        className="relative flex h-[100dvh] w-full max-w-[1200px] flex-col overflow-hidden border-[#F4C430]/40 bg-[#070D19]/[0.98] text-[#E8DFCA] shadow-[0_24px_64px_rgba(0,0,0,0.85)] outline-none backdrop-blur-xl md:h-[min(900px,calc(100dvh-40px))] md:rounded-2xl md:border"
        style={isDesktop ? panelStyle : undefined}
      >
        <header
          {...(isDesktop ? dragHandleProps : {})}
          className="flex shrink-0 items-center gap-3 px-4 pb-1 pt-[max(0.5rem,env(safe-area-inset-top))] md:cursor-grab md:pt-3"
        >
          <span
            aria-hidden="true"
            className="hidden select-none font-mono text-[14px] text-[#E8DFCA]/35 md:block"
          >
            ⋮⋮
          </span>
          <h2
            id={`${id}-title`}
            className="min-w-0 flex-1 font-serif text-[19px] font-semibold tracking-wide text-[#FBF6E9] md:text-[22px]"
          >
            Human genealogy
          </h2>
          {/* In the header, where it stays in reach however far the tabs scroll */}
          {onOpenPersonalGedcom && (
            <button
              type="button"
              onClick={onOpenPersonalGedcom}
              title={
                isPersonalTreeOnGlobe
                  ? 'Your family tree is on the globe'
                  : 'Import a GEDCOM file. It stays on this device.'
              }
              className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-lg border px-2.5 font-sans text-[13px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6] md:min-h-9 md:px-3 md:text-[14px] ${
                isPersonalTreeOnGlobe
                  ? 'border-[#34D399]/60 bg-[#34D399]/15 text-[#D5F7E9]'
                  : 'border-[#F4C430]/45 bg-[#F4C430]/10 text-[#F4C430] hover:bg-[#F4C430]/25'
              }`}
            >
              📂 My Family Tree <span className="hidden sm:inline">(.ged)</span>
            </button>
          )}
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/[0.14] bg-white/[0.04] font-sans text-[16px] text-[#E8DFCA] transition hover:border-[#F4C430]/60 hover:text-[#F4C430] md:h-9 md:w-9"
          >
            ✕
          </button>
        </header>

        <div
          ref={tabsRef}
          role="tablist"
          aria-label="Genealogy topics"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') moveTab(1);
            else if (e.key === 'ArrowLeft') moveTab(-1);
            else return;
            e.preventDefault();
          }}
          className="flex shrink-0 snap-x gap-1 overflow-x-auto scroll-smooth border-b border-white/[0.1] px-2 [scrollbar-width:none] md:px-3 [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`${id}-tab-${t.id}`}
              data-tab={t.id}
              aria-selected={t.id === tab}
              aria-controls={`${id}-panel`}
              tabIndex={t.id === tab ? 0 : -1}
              onClick={() => onChangeTab(t.id)}
              className={`min-h-[46px] shrink-0 snap-start whitespace-nowrap border-b-2 px-3.5 font-sans text-[14.5px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#5CE1E6] ${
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
          id={`${id}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${tab}`}
          className="flex min-h-0 flex-1 flex-col"
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export default GenealogyExplorerModal;
