import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { WikiInlineLink, WikiRichText, type OpenWikiSlug } from '../utils/wikiAutoLinker';
import type { Citation, FlyTarget } from '../data/humanGenealogyData';
import {
  ANCIENT_DNA_REGION_COLORS,
  ANCIENT_DNA_SAMPLES,
  PHYLOGENY_BY_TREE,
  ancientDnaFlyTarget,
  buildAncientDnaGlobeGeoJSON,
  filterAncientDnaSamples,
  getHaplogroupNode,
  haplogroupLineage,
  type AncientDnaFilter,
  type AncientDnaGlobeGeoJSON,
  type AncientDnaMacroRegion,
  type AncientDnaSample,
  type HaplogroupNode,
  type PhylogenyTree,
} from '../data/ancientDnaAndHaplogroups';

/**
 * Ancient DNA explorer: the paternal and maternal family trees, and a list of
 * sequenced genomes. It fills its parent, which must be a flex column with a
 * bounded height, such as a tab panel of GenealogyExplorerModal.
 *
 *   const [dnaPlot, setDnaPlot] = useState<AncientDnaPlot | null>(null);
 *
 *   <AncientDnaHaplogroupPanel
 *     currentYear={selectedYear}
 *     activePlotId={dnaPlot?.id ?? null}
 *     onPlotOnGlobe={(plot) => {
 *       setDnaPlot(plot);
 *       if (plot) { flyTo(plot.flyTarget); closeModal(); }
 *     }}
 *     onOpenWikiSlug={openWikiSlug}
 *   />
 *   <AtlasGlobe customOverlayGeoJSON={dnaPlot?.geojson} … />
 */

export interface AncientDnaPlot {
  id: string;
  title: string;
  sampleCount: number;
  geojson: AncientDnaGlobeGeoJSON;
  flyTarget: FlyTarget;
}

export interface AncientDnaHaplogroupPanelProps {
  /** Year on the app's timeline. Negative means BCE. Without it, the timeline filter is hidden. */
  currentYear?: number;
  /** ID of the ancient DNA plot that the globe shows now, or null. */
  activePlotId?: string | null;
  /** Puts a plot on the globe, or removes it with null. */
  onPlotOnGlobe: (plot: AncientDnaPlot | null) => void;
  onOpenWikiSlug: OpenWikiSlug;
}

type ViewId = 'tree' | 'genomes';

const PAGE_SIZE = 24;
const TREE_LIST_SIZE = 8;

const REGIONS = Object.keys(ANCIENT_DNA_REGION_COLORS) as AncientDnaMacroRegion[];

const TREE_LABELS: Record<PhylogenyTree, { short: string; optgroup: string }> = {
  y: { short: 'Paternal Y-DNA', optgroup: 'Paternal (Y-DNA)' },
  mt: { short: 'Maternal mtDNA', optgroup: 'Maternal (mtDNA)' },
};

const DATA_SOURCES: Citation[] = [
  { label: 'AADR v62.0, Harvard Dataverse', doi: '10.7910/DVN/FFIDCW' },
  { label: 'Mallick et al. 2024, Scientific Data', doi: '10.1038/s41597-024-03031-7' },
];

const AGE_SOURCES: Record<PhylogenyTree, Citation[]> = {
  y: [{ label: 'Karmin et al. 2015, Genome Research', doi: '10.1101/gr.186684.114' }],
  mt: [
    { label: 'Behar et al. 2012, AJHG', doi: '10.1016/j.ajhg.2012.03.002' },
    { label: 'Llamas et al. 2016, Science Advances', doi: '10.1126/sciadv.1501385' },
  ],
};

const formatYear = (year: number): string =>
  year < 0
    ? `${year <= -10000 ? Math.abs(year).toLocaleString('en-US') : Math.abs(year)} BCE`
    : `${year} CE`;

const formatAge = (ageKa: number): string => Math.round(ageKa * 1000).toLocaleString('en-US');

const countGenomes = (count: number): string => `${count} ${count === 1 ? 'genome' : 'genomes'}`;

const wikiTitle = (slug: string): string => slug.replace(/_/g, ' ');

const doiUrl = (doi: string): string => `https://doi.org/${encodeURI(doi).replace(/#/g, '%23')}`;

const createPlot = (id: string, title: string, filter: AncientDnaFilter): AncientDnaPlot => ({
  id,
  title,
  sampleCount: filterAncientDnaSamples(filter).length,
  geojson: buildAncientDnaGlobeGeoJSON(filter),
  flyTarget: ancientDnaFlyTarget(filter),
});

/* -------------------------------------------------------------------------- */
/* Shared pieces                                                              */
/* -------------------------------------------------------------------------- */

const FOCUS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]';

const GOLD_BUTTON = `min-h-[46px] rounded-xl bg-[#F4C430] px-4 font-sans text-[14.5px] font-bold leading-tight text-[#0A101C] shadow-[0_6px_22px_rgba(244,196,48,0.28)] transition hover:bg-[#FFD75E] disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`;

const QUIET_BUTTON = `min-h-[44px] rounded-xl border border-white/20 bg-white/[0.05] px-4 font-sans text-[14px] font-semibold text-[#E8DFCA] transition hover:border-[#5CE1E6]/70 hover:text-[#5CE1E6] ${FOCUS}`;

const FIELD = `h-[46px] w-full min-w-0 rounded-xl border border-white/15 bg-[#0D1626] px-3 font-sans text-[16px] text-[#FBF6E9] placeholder:text-[#E8DFCA]/45 focus:border-[#5CE1E6]/70 md:h-[42px] md:text-[14px] ${FOCUS}`;

function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: React.ReactNode }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-1">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={`min-h-[44px] min-w-0 rounded-lg px-2 font-sans text-[14px] font-semibold leading-tight transition md:min-h-[38px] ${FOCUS} ${
            value === option.id
              ? 'bg-white/[0.12] text-white'
              : 'text-[#E8DFCA]/70 hover:text-white'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

const SourceLink: React.FC<{ citation: Citation; className?: string }> = ({
  citation,
  className = '',
}) => (
  <a
    href={doiUrl(citation.doi)}
    target="_blank"
    rel="noopener noreferrer"
    className={`rounded-sm underline decoration-white/25 underline-offset-[3px] transition hover:text-[#5CE1E6] hover:decoration-[#5CE1E6] ${FOCUS} ${className}`}
  >
    {citation.label}
  </a>
);

const Sources: React.FC<{ citations: Citation[]; children: React.ReactNode }> = ({
  citations,
  children,
}) => (
  <p className="max-w-[72ch] font-sans text-[12.5px] leading-relaxed text-[#E8DFCA]/65">
    {children} Sources:{' '}
    {citations.map((citation, i) => (
      <React.Fragment key={citation.doi}>
        {i > 0 && '; '}
        <SourceLink citation={citation} />
      </React.Fragment>
    ))}
    .
  </p>
);

const HaplogroupChip: React.FC<{
  kind: 'Y' | 'mt';
  name: string;
  branchId: string;
  onSelectBranch: (id: string) => void;
}> = ({ kind, name, branchId, onSelectBranch }) => {
  const node = getHaplogroupNode(branchId);
  return (
    <button
      type="button"
      onClick={() => onSelectBranch(branchId)}
      title={`Show ${node?.label ?? name} in the tree`}
      className={`flex min-h-[44px] min-w-0 max-w-full items-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] px-3 text-left font-sans text-[13px] text-[#FBF6E9] transition hover:border-[#5CE1E6]/70 md:min-h-[32px] md:px-2.5 ${FOCUS}`}
    >
      <span
        aria-hidden="true"
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: node?.color }}
      />
      <span className="shrink-0 text-[#E8DFCA]/65">{kind === 'Y' ? 'Y-DNA' : 'mtDNA'}</span>
      <span className="min-w-0 font-semibold [overflow-wrap:anywhere]">{name}</span>
    </button>
  );
};

const FLAG_TEXT = {
  questionable: 'AADR rates this genome as questionable, so treat its details with care.',
  critical: 'AADR rates this genome as critical quality, so treat its details with care.',
};

const GenomeCard: React.FC<{
  sample: AncientDnaSample;
  isPlotted: boolean;
  onPlot: () => void;
  onSelectBranch: (id: string) => void;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ sample, isPlotted, onPlot, onSelectBranch, onOpenWikiSlug }) => {
  const notes = [
    sample.aadrId === null && 'Not in AADR v62.0. Details come from the cited paper.',
    sample.aadrId !== null &&
      sample.haplogroupFromPaper &&
      'AADR leaves a haplogroup blank here. The one shown comes from published work.',
    sample.aadrFlag && FLAG_TEXT[sample.aadrFlag],
  ].filter(Boolean);
  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-white/10 bg-[#0D1626] p-4">
      <header className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="font-serif text-[18px] font-semibold leading-tight text-[#FBF6E9] [overflow-wrap:anywhere]">
            {sample.sampleId}
          </h4>
          <p className="mt-1 font-sans text-[13.5px] leading-snug text-[#E8DFCA]/80">
            {sample.siteName}, {sample.region}
          </p>
        </div>
        <span
          className="shrink-0 rounded-md border border-white/12 px-2 py-0.5 font-sans text-[12.5px] text-[#E8DFCA]/80"
          title="Genetic sex"
        >
          {sample.sex === 'M' ? 'Male' : 'Female'}
        </span>
      </header>
      <p className="flex items-start gap-2 font-sans text-[13.5px] leading-snug text-[#E8DFCA]">
        <span
          aria-hidden="true"
          className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: ANCIENT_DNA_REGION_COLORS[sample.macroRegion] }}
        />
        <span className="min-w-0">
          <span className="font-semibold text-[#F4C430]">{sample.dateLabel}</span> · {sample.culture}
        </span>
      </p>
      <div className="flex min-w-0 flex-wrap gap-2">
        {sample.yHaplogroup && sample.yBranchId && (
          <HaplogroupChip
            kind="Y"
            name={sample.yHaplogroup}
            branchId={sample.yBranchId}
            onSelectBranch={onSelectBranch}
          />
        )}
        <HaplogroupChip
          kind="mt"
          name={sample.mtHaplogroup}
          branchId={sample.mtBranchId}
          onSelectBranch={onSelectBranch}
        />
      </div>
      <p className="font-sans text-[14px] leading-relaxed text-[#E8DFCA]/90">
        {sample.ancestrySummary}
      </p>
      {notes.length > 0 && (
        <p className="font-sans text-[12.5px] leading-snug text-[#FBBF24]/90">{notes.join(' ')}</p>
      )}
      <footer className="mt-auto flex min-w-0 flex-wrap items-center gap-x-4 border-t border-white/[0.08] pt-2 font-sans text-[13px] text-[#E8DFCA]/75 md:gap-y-1.5 md:pt-3">
        <SourceLink
          citation={sample.citation}
          className="inline-flex min-h-[44px] items-center md:min-h-0"
        />
        <WikiInlineLink
          slug={sample.wikiSlug}
          title={wikiTitle(sample.wikiSlug)}
          onOpenWikiSlug={onOpenWikiSlug}
          className="inline-flex min-h-[44px] items-center md:min-h-0"
        >
          {wikiTitle(sample.wikiSlug)}
        </WikiInlineLink>
        <button
          type="button"
          aria-pressed={isPlotted}
          onClick={onPlot}
          className={`min-h-[44px] rounded-sm font-semibold text-[#F4C430] transition hover:text-[#FFD75E] md:ml-auto md:min-h-0 ${FOCUS}`}
        >
          {isPlotted ? 'Remove from globe' : 'Show on globe'}
        </button>
      </footer>
    </article>
  );
};

/* -------------------------------------------------------------------------- */
/* Tree figure                                                                */
/* -------------------------------------------------------------------------- */

/** Width of an element, kept up to date. */
function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      if (element.clientWidth > 0) setWidth(element.clientWidth);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

const TREE_PAD_X = 14;
/** Room to the right of the youngest branch for its label and the genome count. */
const TREE_LABEL_SPACE = 116;
const YOUNGEST_KA = 4;
const AGE_TICKS_KA = [200, 100, 50, 20, 10, 5];

interface PlacedNode {
  node: HaplogroupNode;
  x: number;
  y: number;
  level: number;
}

/**
 * Gives each branch its own row, in depth-first order, and places it across by age on
 * a logarithmic scale. Every child sits at least MIN_STEP to the right of its parent.
 */
function layOutTree(nodes: HaplogroupNode[], width: number, rowHeight: number) {
  const MIN_STEP = 10;
  const scale = (ageKa: number) =>
    TREE_PAD_X +
    ((width - TREE_PAD_X - TREE_LABEL_SPACE) * Math.log(nodes[0].ageKa / ageKa)) /
      Math.log(nodes[0].ageKa / YOUNGEST_KA);
  const placed = new Map<string, PlacedNode>();
  const visit = (node: HaplogroupNode, parent?: PlacedNode) => {
    const place: PlacedNode = {
      node,
      x: Math.max(scale(node.ageKa), parent ? parent.x + MIN_STEP : 0),
      y: (placed.size + 0.5) * rowHeight,
      level: parent ? parent.level + 1 : 1,
    };
    placed.set(node.id, place);
    nodes.filter((child) => child.parentId === node.id).forEach((child) => visit(child, place));
  };
  visit(nodes[0]);
  return { placed, scale };
}

function elbow(from: PlacedNode, to: PlacedNode): string {
  const r = Math.min(7, to.x - from.x);
  return `M${from.x} ${from.y}V${to.y - r}Q${from.x} ${to.y} ${from.x + r} ${to.y}H${to.x}`;
}

const TreeFigure: React.FC<{
  tree: PhylogenyTree;
  selectedId: string;
  onSelect: (id: string) => void;
}> = ({ tree, selectedId, onSelect }) => {
  const nodes = PHYLOGENY_BY_TREE[tree];
  const [stageRef, width] = useWidth<HTMLDivElement>(360);
  const rowRefs = useRef(new Map<string, SVGGElement>());
  const rowHeight = width < 480 ? 36 : 28;

  const { placed, scale } = useMemo(
    () => layOutTree(nodes, width, rowHeight),
    [nodes, width, rowHeight]
  );
  const counts = useMemo(
    () =>
      new Map(nodes.map((n) => [n.id, filterAncientDnaSamples({ branchId: n.id }).length] as const)),
    [nodes]
  );
  const ticks = AGE_TICKS_KA.filter((ka) => ka < nodes[0].ageKa);
  const rows = [...placed.values()];
  const height = rows.length * rowHeight;
  const lineage = new Set(haplogroupLineage(selectedId).map((n) => n.id));
  const selectedY = placed.get(selectedId)?.y ?? 0;

  // Scrolls only this stage. scrollIntoView would also move the panel around it.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const margin = rowHeight * 1.5;
    if (
      selectedY < stage.scrollTop + margin ||
      selectedY > stage.scrollTop + stage.clientHeight - margin
    ) {
      stage.scrollTop = selectedY - stage.clientHeight / 2;
    }
  }, [selectedY, rowHeight, stageRef]);

  const moveTo = (id: string | null | undefined) => {
    if (!id) return;
    onSelect(id);
    rowRefs.current.get(id)?.focus({ preventScroll: true });
  };

  const handleKeyDown = (event: React.KeyboardEvent, { node }: PlacedNode) => {
    const index = rows.findIndex((row) => row.node.id === node.id);
    const targets: Record<string, string | null | undefined> = {
      ArrowDown: rows[index + 1]?.node.id,
      ArrowUp: rows[index - 1]?.node.id,
      ArrowLeft: node.parentId,
      ArrowRight: nodes.find((child) => child.parentId === node.id)?.id,
      Home: rows[0].node.id,
      End: rows[rows.length - 1].node.id,
      Enter: node.id,
      ' ': node.id,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    moveTo(targets[event.key]);
  };

  const branches = rows.flatMap((row) => {
    const parent = row.node.parentId ? placed.get(row.node.parentId) : undefined;
    return parent ? [{ row, path: elbow(parent, row), isLit: lineage.has(row.node.id) }] : [];
  });

  return (
    <>
      <svg
        aria-hidden="true"
        width={width}
        height={22}
        className="block border-b border-white/[0.08] font-sans"
      >
        {ticks.map((ka) => (
          <text
            key={ka}
            x={scale(ka)}
            y={15}
            fontSize={11}
            textAnchor={ka === 5 ? 'start' : 'middle'}
            dx={ka === 5 ? -7 : 0}
            fill="#E8DFCA"
            fillOpacity={0.7}
          >
            {ka}k{ka === 5 ? ' years ago' : ''}
          </text>
        ))}
        <text x={width - 8} y={15} fontSize={11} textAnchor="end" fill="#E8DFCA" fillOpacity={0.7}>
          Genomes
        </text>
      </svg>
      <div
        ref={stageRef}
        className="h-[36dvh] overflow-y-auto overflow-x-hidden overscroll-contain md:h-auto md:min-h-0 md:flex-1 [@media(max-height:500px)]:h-[60dvh] md:[@media(max-height:500px)]:h-auto"
      >
        <svg
          role="tree"
          aria-label={`${TREE_LABELS[tree].short} family tree`}
          width={width}
          height={height}
          className="block font-sans"
        >
          {ticks.map((ka) => (
            <line
              key={ka}
              x1={scale(ka)}
              x2={scale(ka)}
              y1={0}
              y2={height}
              stroke="#FFFFFF"
              strokeOpacity={0.06}
            />
          ))}
          {/* The lit lineage goes last, so that it covers the dim branches. */}
          {[...branches]
            .sort((a, b) => Number(a.isLit) - Number(b.isLit))
            .map(({ row, path, isLit }) => (
              <path
                key={row.node.id}
                d={path}
                fill="none"
                stroke={isLit ? row.node.color : '#E8DFCA'}
                strokeOpacity={isLit ? 1 : 0.28}
                strokeWidth={isLit ? 2.6 : 1.3}
              />
            ))}
          {rows.map((row) => {
            const { node, x, y, level } = row;
            const isSelected = node.id === selectedId;
            const count = counts.get(node.id) ?? 0;
            return (
              <g
                key={node.id}
                ref={(element) => {
                  if (element) rowRefs.current.set(node.id, element);
                  else rowRefs.current.delete(node.id);
                }}
                role="treeitem"
                aria-level={level}
                aria-selected={isSelected}
                aria-label={`${node.label}, about ${formatAge(node.ageKa)} years old, ${countGenomes(count)}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => onSelect(node.id)}
                onKeyDown={(event) => handleKeyDown(event, row)}
                className="group/row cursor-pointer outline-none"
              >
                <rect
                  x={2}
                  y={y - rowHeight / 2 + 1}
                  width={Math.max(0, width - 4)}
                  height={rowHeight - 2}
                  rx={7}
                  fill={node.color}
                  className={`${
                    isSelected ? 'opacity-[0.16]' : 'opacity-0 group-hover/row:opacity-[0.08]'
                  } group-focus-visible/row:opacity-30`}
                />
                {isSelected && <circle cx={x} cy={y} r={9} fill={node.color} fillOpacity={0.35} />}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 5.5 : 4.5}
                  fill={node.color}
                  stroke="#080E1A"
                  strokeWidth={1.5}
                />
                <text
                  x={x + 12}
                  y={y}
                  dy="0.35em"
                  fontSize={13.5}
                  fontWeight={isSelected ? 700 : 600}
                  fill={isSelected ? '#FFFFFF' : lineage.has(node.id) ? '#FBF6E9' : '#D8CFBA'}
                  stroke="#080E1A"
                  strokeWidth={3}
                  paintOrder="stroke"
                >
                  {node.label}
                </text>
                <text
                  x={width - 8}
                  y={y}
                  dy="0.35em"
                  fontSize={12}
                  textAnchor="end"
                  fill="#E8DFCA"
                  fillOpacity={0.75}
                >
                  {count}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </>
  );
};

/* -------------------------------------------------------------------------- */
/* View 1: tree                                                               */
/* -------------------------------------------------------------------------- */

const Fact: React.FC<{ term: string; children: React.ReactNode; isWide?: boolean }> = ({
  term,
  children,
  isWide,
}) => (
  <div className={`min-w-0 ${isWide ? 'col-span-2' : ''}`}>
    <dt className="font-sans text-[12.5px] text-[#E8DFCA]/65">{term}</dt>
    <dd className="mt-0.5 font-sans text-[14.5px] font-semibold leading-snug text-[#FBF6E9] [overflow-wrap:anywhere]">
      {children}
    </dd>
  </div>
);

interface PlotControls {
  activePlotId: string | null;
  togglePlot: (id: string, title: string, filter: AncientDnaFilter) => void;
}

const TreeView: React.FC<{
  tree: PhylogenyTree;
  onChangeTree: (tree: PhylogenyTree) => void;
  selectedId: string;
  onSelectBranch: (id: string) => void;
  onBrowseBranch: (id: string) => void;
  plots: PlotControls;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ tree, onChangeTree, selectedId, onSelectBranch, onBrowseBranch, plots, onOpenWikiSlug }) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const node = getHaplogroupNode(selectedId) ?? PHYLOGENY_BY_TREE[tree][0];
  const samples = useMemo(
    () => filterAncientDnaSamples({ branchId: node.id }).sort((a, b) => a.year - b.year),
    [node.id]
  );
  const plotId = `adna-branch-${node.id}`;
  const isPlotted = plots.activePlotId === plotId;

  // The phone layout scrolls the outer element, and the desktop layout scrolls the details.
  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: 0 });
    detailRef.current?.scrollTo({ top: 0 });
  }, [node.id]);

  return (
    <div
      ref={scrollerRef}
      className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain md:flex md:overflow-hidden"
    >
      <div className="sticky top-0 z-10 border-b border-white/10 bg-[#080E1A] md:static md:flex md:min-w-0 md:flex-1 md:flex-col md:border-b-0 md:border-r [@media(max-height:500px)]:static">
        <div className="px-3 py-1.5">
          <Segments
            label="Family tree"
            value={tree}
            onChange={onChangeTree}
            options={[
              { id: 'y', label: TREE_LABELS.y.short },
              { id: 'mt', label: TREE_LABELS.mt.short },
            ]}
          />
        </div>
        <TreeFigure key={tree} tree={tree} selectedId={node.id} onSelect={onSelectBranch} />
      </div>

      <div
        ref={detailRef}
        className="min-w-0 space-y-5 px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4 md:w-[46%] md:max-w-[520px] md:shrink-0 md:overflow-y-auto md:overscroll-contain md:px-6 md:pt-5"
      >
        <header>
          <h3 className="flex items-center gap-3 font-serif text-[25px] font-semibold leading-tight text-[#FBF6E9]">
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 rounded-full"
              style={{ backgroundColor: node.color, boxShadow: `0 0 14px ${node.color}` }}
            />
            {node.parentId ? `Haplogroup ${node.label}` : wikiTitle(node.wikiSlug)}
          </h3>
        </header>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Fact term="Mutation age">About {formatAge(node.ageKa)} years</Fact>
          <Fact term="Sequenced carriers here">{countGenomes(samples.length)}</Fact>
          <Fact term="Likely origin" isWide>
            {node.originLabel}
          </Fact>
          <Fact term={node.parentId ? 'Defining mutation' : 'Position'} isWide>
            {node.definingMutation}
          </Fact>
        </dl>

        <button
          type="button"
          onClick={() =>
            plots.togglePlot(plotId, `Haplogroup ${node.label}`, { branchId: node.id })
          }
          className={`${isPlotted ? QUIET_BUTTON : GOLD_BUTTON} w-full md:w-auto`}
        >
          {isPlotted ? (
            'Remove from globe'
          ) : (
            <>
              <span aria-hidden="true">🧬</span> Plot Haplogroup & Dig Sites on 3D Globe
            </>
          )}
        </button>

        <p className="max-w-[68ch] font-sans text-[15px] leading-[1.7] text-[#E8DFCA]/95">
          <WikiRichText text={node.story} onOpenWikiSlug={onOpenWikiSlug} />
        </p>
        <p className="font-sans text-[14px]">
          <WikiInlineLink
            slug={node.wikiSlug}
            title={wikiTitle(node.wikiSlug)}
            onOpenWikiSlug={onOpenWikiSlug}
            className="inline-flex min-h-[44px] items-center md:min-h-0"
          >
            {wikiTitle(node.wikiSlug)} on Wikipedia
          </WikiInlineLink>
        </p>

        <section className="space-y-3">
          <h4 className="font-serif text-[17px] font-semibold text-[#F4C430]">
            Skeletons on this branch
          </h4>
          {samples.length === 0 && (
            <p className="font-sans text-[14px] text-[#E8DFCA]/80">
              No genome in this selection carries {node.label}.
            </p>
          )}
          {samples.slice(0, TREE_LIST_SIZE).map((sample) => (
            <GenomeCard
              key={sample.id}
              sample={sample}
              isPlotted={plots.activePlotId === sample.id}
              onPlot={() => plots.togglePlot(sample.id, sample.sampleId, { sampleIds: [sample.id] })}
              onSelectBranch={onSelectBranch}
              onOpenWikiSlug={onOpenWikiSlug}
            />
          ))}
          {samples.length > TREE_LIST_SIZE && (
            <button
              type="button"
              onClick={() => onBrowseBranch(node.id)}
              className={`${QUIET_BUTTON} w-full`}
            >
              Browse all {countGenomes(samples.length)}
            </button>
          )}
        </section>

        <Sources citations={[...DATA_SOURCES, ...AGE_SOURCES[tree]]}>
          Ages and origins are estimates with wide margins, and routes are generalized. A haplogroup
          traces one {tree === 'y' ? 'paternal' : 'maternal'} line and says little about a person’s
          overall ancestry.
        </Sources>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* View 2: genomes                                                            */
/* -------------------------------------------------------------------------- */

interface GenomeFilters {
  query: string;
  macroRegion: AncientDnaMacroRegion | '';
  branchId: string;
  isSynced: boolean;
}

const NO_FILTERS: GenomeFilters = { query: '', macroRegion: '', branchId: '', isSynced: false };

const BranchOptions: React.FC<{ tree: PhylogenyTree }> = ({ tree }) => (
  <optgroup label={TREE_LABELS[tree].optgroup}>
    {PHYLOGENY_BY_TREE[tree].map((node) => (
      <option key={node.id} value={node.id}>
        {node.parentId ? node.label : `Any ${tree === 'y' ? 'Y-DNA' : 'mtDNA'} line`}
      </option>
    ))}
  </optgroup>
);

const GenomesView: React.FC<{
  filters: GenomeFilters;
  onChangeFilters: (filters: GenomeFilters) => void;
  currentYear?: number;
  plots: PlotControls;
  onSelectBranch: (id: string) => void;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ filters, onChangeFilters, currentYear, plots, onSelectBranch, onOpenWikiSlug }) => {
  const fieldId = useId();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const { query, macroRegion, branchId } = filters;
  const maxYear = filters.isSynced && currentYear !== undefined ? currentYear : null;

  const filter = useMemo<AncientDnaFilter>(
    () => ({ query, macroRegion: macroRegion || null, branchId: branchId || null, maxYear }),
    [query, macroRegion, branchId, maxYear]
  );
  const samples = useMemo(
    () => filterAncientDnaSamples(filter).sort((a, b) => a.year - b.year),
    [filter]
  );
  const siteCount = useMemo(() => new Set(samples.map((s) => `${s.lng},${s.lat}`)).size, [samples]);
  const plotId = `adna-filter-${JSON.stringify(filter)}`;
  const isPlotted = plots.activePlotId === plotId;
  const isFiltered = Boolean(query || macroRegion || branchId || filters.isSynced);

  useEffect(() => setVisibleCount(PAGE_SIZE), [filter]);

  const change = (patch: Partial<GenomeFilters>) => onChangeFilters({ ...filters, ...patch });

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
      <div className="grid min-w-0 gap-2.5 px-4 pt-4 md:grid-cols-3 md:px-6">
        <div className="min-w-0">
          <label htmlFor={`${fieldId}-q`} className="sr-only">
            Search genomes
          </label>
          <input
            id={`${fieldId}-q`}
            type="search"
            value={query}
            onChange={(e) => change({ query: e.target.value })}
            placeholder="Search name, site, or haplogroup"
            autoComplete="off"
            className={FIELD}
          />
        </div>
        <div className="grid min-w-0 grid-cols-2 gap-2.5 md:col-span-2">
          <select
            aria-label="Region"
            value={macroRegion}
            onChange={(e) => change({ macroRegion: e.target.value as GenomeFilters['macroRegion'] })}
            className={FIELD}
          >
            <option value="">All regions</option>
            {REGIONS.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>
          <select
            aria-label="Haplogroup"
            value={branchId}
            onChange={(e) => change({ branchId: e.target.value })}
            className={FIELD}
          >
            <option value="">All haplogroups</option>
            <BranchOptions tree="y" />
            <BranchOptions tree="mt" />
          </select>
        </div>
        {currentYear !== undefined && (
          <button
            type="button"
            role="switch"
            aria-checked={filters.isSynced}
            onClick={() => change({ isSynced: !filters.isSynced })}
            className={`flex min-h-[46px] min-w-0 items-center gap-3 rounded-xl border px-3 text-left font-sans text-[14px] font-medium leading-snug transition md:col-span-3 md:min-h-[42px] md:justify-self-start md:pr-5 ${FOCUS} ${
              filters.isSynced
                ? 'border-[#34D399]/70 bg-[#34D399]/10 text-[#D5F7E9]'
                : 'border-white/15 bg-[#0D1626] text-[#E8DFCA] hover:border-[#34D399]/50'
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
                filters.isSynced ? 'justify-end bg-[#34D399]' : 'bg-white/20'
              }`}
            >
              <span className="h-4 w-4 rounded-full bg-[#080E1A]" />
            </span>
            <span className="min-w-0">
              <span aria-hidden="true">⏳</span> Sync up to current timeline year{' '}
              <span className="whitespace-nowrap">({formatYear(currentYear)})</span>
            </span>
          </button>
        )}
      </div>

      <div className="sticky top-0 z-10 mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-white/10 bg-[#080E1A] px-4 py-2.5 md:px-6">
        <p aria-live="polite" className="font-sans text-[14px] font-semibold text-[#FBF6E9]">
          {countGenomes(samples.length)}
          <span className="font-normal text-[#E8DFCA]/70">
            {' '}
            at {siteCount} {siteCount === 1 ? 'site' : 'sites'}
          </span>
        </p>
        {isFiltered && (
          <button
            type="button"
            onClick={() => onChangeFilters(NO_FILTERS)}
            className={`min-h-[44px] rounded-sm font-sans text-[14px] font-semibold text-[#5CE1E6] hover:text-white md:min-h-0 ${FOCUS}`}
          >
            Clear filters
          </button>
        )}
        <button
          type="button"
          disabled={samples.length === 0}
          onClick={() => plots.togglePlot(plotId, countGenomes(samples.length), filter)}
          className={`${isPlotted ? QUIET_BUTTON : GOLD_BUTTON} w-full md:ml-auto md:w-auto`}
        >
          {isPlotted ? (
            'Remove from globe'
          ) : (
            <>
              <span aria-hidden="true">🧬</span> Plot these dig sites on 3D globe
            </>
          )}
        </button>
      </div>

      <div className="space-y-5 px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4 md:px-6">
        {samples.length === 0 ? (
          <p className="py-8 text-center font-sans text-[15px] text-[#E8DFCA]/80">
            No genome matches these filters.
          </p>
        ) : (
          <div className="grid min-w-0 gap-3 md:grid-cols-2">
            {samples.slice(0, visibleCount).map((sample) => (
              <GenomeCard
                key={sample.id}
                sample={sample}
                isPlotted={plots.activePlotId === sample.id}
                onPlot={() => plots.togglePlot(sample.id, sample.sampleId, { sampleIds: [sample.id] })}
                onSelectBranch={onSelectBranch}
                onOpenWikiSlug={onOpenWikiSlug}
              />
            ))}
          </div>
        )}
        {samples.length > visibleCount && (
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            className={`${QUIET_BUTTON} w-full`}
          >
            Show {Math.min(PAGE_SIZE, samples.length - visibleCount)} more
          </button>
        )}
        <Sources citations={DATA_SOURCES}>
          This is a selection from the Allen Ancient DNA Resource, which holds many thousands of
          ancient genomes. Each card links to the study that published the genome.
        </Sources>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Panel                                                                      */
/* -------------------------------------------------------------------------- */

const VIEW_OPTIONS: { id: ViewId; label: React.ReactNode }[] = [
  {
    id: 'tree',
    label: (
      <>
        <span aria-hidden="true">🌿</span> <span className="hidden md:inline">Y-DNA & mtDNA </span>
        Phylogeny Tree
      </>
    ),
  },
  {
    id: 'genomes',
    label: (
      <>
        <span aria-hidden="true">🦴</span> {ANCIENT_DNA_SAMPLES.length}{' '}
        <span className="hidden md:inline">Sequenced </span>Ancient Genomes
        <span className="hidden md:inline"> (AADR v62)</span>
      </>
    ),
  },
];

export const AncientDnaHaplogroupPanel: React.FC<AncientDnaHaplogroupPanelProps> = ({
  currentYear,
  activePlotId = null,
  onPlotOnGlobe,
  onOpenWikiSlug,
}) => {
  const [view, setView] = useState<ViewId>('tree');
  const [tree, setTree] = useState<PhylogenyTree>('y');
  const [selected, setSelected] = useState<Record<PhylogenyTree, string>>({ y: 'y-CT', mt: 'mt-L3' });
  const [filters, setFilters] = useState<GenomeFilters>(NO_FILTERS);

  const selectBranch = (id: string) => {
    const branchTree: PhylogenyTree = id.startsWith('mt-') ? 'mt' : 'y';
    setSelected((current) => ({ ...current, [branchTree]: id }));
    setTree(branchTree);
    setView('tree');
  };

  const plots: PlotControls = {
    activePlotId,
    togglePlot: (id, title, filter) =>
      onPlotOnGlobe(activePlotId === id ? null : createPlot(id, title, filter)),
  };

  return (
    <section
      aria-label="Ancient DNA and haplogroups"
      className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col bg-[#080E1A] text-[#E8DFCA]"
    >
      <div className="shrink-0 border-b border-white/[0.08] px-3 py-1.5">
        <Segments label="View" value={view} onChange={setView} options={VIEW_OPTIONS} />
      </div>
      {/* The plotted branch or filter may no longer be the one selected here, for example after
          the modal reopens, so clearing the globe can't depend on the selection. */}
      {activePlotId !== null && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#34D399]/[0.07] px-4 font-sans text-[13.5px] text-[#D5F7E9] md:py-1.5">
          <span className="min-w-0">Dig sites are on the globe</span>
          <button
            type="button"
            onClick={() => onPlotOnGlobe(null)}
            className={`min-h-[44px] shrink-0 rounded-sm font-semibold text-[#5CE1E6] transition hover:text-white md:min-h-0 ${FOCUS}`}
          >
            Clear globe
          </button>
        </div>
      )}
      {view === 'tree' ? (
        <TreeView
          tree={tree}
          onChangeTree={setTree}
          selectedId={selected[tree]}
          onSelectBranch={selectBranch}
          onBrowseBranch={(branchId) => {
            setFilters({ ...NO_FILTERS, branchId });
            setView('genomes');
          }}
          plots={plots}
          onOpenWikiSlug={onOpenWikiSlug}
        />
      ) : (
        <GenomesView
          filters={filters}
          onChangeFilters={setFilters}
          currentYear={currentYear}
          plots={plots}
          onSelectBranch={selectBranch}
          onOpenWikiSlug={onOpenWikiSlug}
        />
      )}
    </section>
  );
};

export default AncientDnaHaplogroupPanel;
