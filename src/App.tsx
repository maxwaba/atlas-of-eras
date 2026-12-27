import React, {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ColonialPower,
  DEFAULT_POWER_FILTERS,
  DEFAULT_ROUTE_CATEGORIES,
  MapVisualStyle,
  POWER_META,
  PowerFilterState,
  RouteCategoryKey,
  RouteCategoryState,
  TIMELINE_EVENTS,
  TimelineMilestoneNote,
} from './data/timelineData';
import {
  AtlasGlobe,
  AtlasGlobeHandle,
  CameraTelemetry,
  FlyToCameraTarget,
} from './components/AtlasGlobe';
import { CompassHUD } from './components/CompassHUD';
import { StoryDrawer } from './components/StoryDrawer';
import { TimelineScrubber } from './components/TimelineScrubber';
import { MiniGlobeInset } from './components/MiniGlobeInset';
import { ArchivalImageFrame } from './components/ArchivalImageFrame';
import { LazyPanel } from './components/LazyPanel';
import type { AncientDnaPlot } from './components/AncientDnaHaplogroupPanel';
import type { CustomOverlayGeoJSON } from './components/AtlasGlobe';
import type { SearchTool } from './components/AtlasCommandSearch';
import type { ActiveEmpireExhibit } from './components/EmpireMuseumExhibit';
import type { GenealogyTabId } from './components/GenealogyExplorerModal';
import type { ActiveScienceLabTab } from './components/ModernSystemsLabModal';
import type { ActiveWritingLabTab } from './components/WritingAndPrehistoryModal';
import { CAMPAIGN_SUB_TIMELINES } from './data/campaignSubTimelines';
import type { GuidedDocumentaryEpisode, GuidedEpisodeStop } from './data/guidedDocumentaryEpisodes';
import { getChapterGallery } from './data/historicalImagery';
import { THEMATIC_PATHWAYS, ThematicPathwayId } from './data/educationalData';
import {
  ALL_WIKI_ARCHIVE,
  SpanishAmericasWikiEntry,
} from './data/spanishAmericasWikiArchive';
import { useCommandSearchShortcut } from './hooks/useCommandSearchShortcut';
import { useGlobeOverlay } from './hooks/useGlobeOverlay';
import { useHeroImagePrefetch } from './hooks/useHeroImagePrefetch';
import { useHistoricalOverlays } from './hooks/useHistoricalOverlays';
import {
  PerformanceTier,
  usePerformanceProfile,
} from './hooks/usePerformanceProfile';
import {
  MobileSheetDetent,
  SHEET_PEEK_HEIGHT_PX,
  usePhoneViewport,
} from './hooks/useSpringSheet';
import type { VantagePreset } from './utils/cameraVantage';
import { getChapterScienceLab, getChapterWritingLab } from './utils/chapterScienceLab';
import type { CoordinateDnaSample } from './utils/coordinateTimeMachine';
import { shareAtlasMoment } from './utils/pwaAndShare';
import { clampYear } from './utils/timelineScale';
import type { LineageOverlay } from './utils/wikidataGenealogy';

const GenealogyExplorerModal = lazy(() => import('./components/GenealogyExplorerModal'));
const AtlasCommandSearch = lazy(() => import('./components/AtlasCommandSearch'));
const ModernSystemsLabModal = lazy(() => import('./components/ModernSystemsLabModal'));
const WritingAndPrehistoryModal = lazy(() =>
  import('./components/WritingAndPrehistoryModal').then((m) => ({ default: m.WritingAndPrehistoryModal }))
);
const WikiPortalPopover = lazy(() => import('./components/WikiPortalPopover'));
const EmpireMuseumExhibit = lazy(() =>
  import('./components/EmpireMuseumExhibit').then((m) => ({ default: m.EmpireMuseumExhibit }))
);
const Moon3DViewer = lazy(() =>
  import('./components/Moon3DViewer').then((m) => ({ default: m.Moon3DViewer }))
);
const MapsOverlayDrawer = lazy(() =>
  import('./components/MapsOverlayDrawer').then((m) => ({ default: m.MapsOverlayDrawer }))
);
const ActiveMapOverlayLegend = lazy(() =>
  import('./components/MapsOverlayDrawer').then((m) => ({ default: m.ActiveMapOverlayLegend }))
);

const PersonalGedcomPanel = lazy(() => import('./components/PersonalGedcomPanel'));
const CoordinateTimeMachineDrawer = lazy(() => import('./components/CoordinateTimeMachineDrawer'));
const GuidedEpisodesModal = lazy(() => import('./components/GuidedEpisodesModal'));
const GuidedEpisodePlayerBar = lazy(() =>
  import('./components/GuidedEpisodesModal').then((m) => ({ default: m.GuidedEpisodePlayerBar }))
);

const TOUR_STEP_MS = 7500;
/**
 * The globe starts its own flight to a chapter in an effect, which would override a flight
 * that starts in the same tick. An episode stop with its own camera waits this long.
 */
const EPISODE_CAMERA_DELAY_MS = 50;
/** Height of the phone timeline until it reports its own. */
const PHONE_TIMELINE_HEIGHT_PX = 95;
/** Safari throws after 100 history updates in 30 seconds, so URL updates wait for a pause. */
const URL_SYNC_DELAY_MS = 300;

/**
 * Headline numbers on the title screen. Most counts are typed in, because the modules that
 * hold them load on demand.
 */
const ATLAS_METRICS: { value: number; label: string }[] = [
  { value: TIMELINE_EVENTS.length, label: 'chapters' },
  { value: ALL_WIKI_ARCHIVE.length, label: 'mapped Wikipedia articles' },
  { value: Object.keys(CAMPAIGN_SUB_TIMELINES).length, label: 'campaign sub-timelines' },
  { value: 9, label: 'guided documentary episodes' },
  { value: 210, label: 'sequenced ancient genomes' },
  { value: 13, label: 'historical map overlays' },
  { value: 20, label: 'archival maps' },
  { value: 6, label: 'interactive Labs' },
];

/** The article is null when the reader opens on its search page. */
interface WikiReaderState {
  open: boolean;
  slug: string | null;
  title?: string;
}

/** The spot that the "What happened right here?" panel describes, if any. */
type SpotCoordinate = { lng: number; lat: number };

/** What the genealogy explorer opens on. An empty request returns to the last tab. */
interface GenealogyRequest {
  tab?: GenealogyTabId;
  lineageQid?: string;
}

/** Names something that a panel drew on the globe, with buttons to reopen the panel or clear it. */
const GlobePlotChip: React.FC<{
  label: string;
  openLabel: string;
  onOpen: () => void;
  onClear: () => void;
}> = ({ label, openLabel, onOpen, onClear }) => (
  <div
    data-globe-plot-chip
    className="pointer-events-auto flex max-w-full flex-wrap items-center gap-1.5 rounded-2xl border border-[#F4C430]/45 bg-[#090F1C]/90 px-3 py-1.5 text-[11px] font-semibold text-[#E8DFCA] shadow-xl backdrop-blur-md"
  >
    <span className="min-w-0 flex-1 truncate md:basis-full" title={label}>
      {label}
    </span>
    <button
      type="button"
      onClick={onOpen}
      className="min-h-8 shrink-0 cursor-pointer rounded-lg border border-[#F4C430]/45 bg-[#F4C430]/15 px-2 text-[#F4C430] transition hover:bg-[#F4C430]/30"
    >
      {openLabel}
    </button>
    <button
      type="button"
      onClick={onClear}
      className="min-h-8 shrink-0 cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2 transition hover:bg-white/20 hover:text-white"
    >
      ✕ Clear
    </button>
  </div>
);

const chapterIndexById = (id: string) => TIMELINE_EVENTS.findIndex((e) => e.id === id);

function closestChapterIndex(year: number): number {
  let best = 0;
  TIMELINE_EVENTS.forEach((e, i) => {
    if (Math.abs(e.year - year) < Math.abs(TIMELINE_EVENTS[best].year - year)) best = i;
  });
  return best;
}

/** The next chapter in a pathway, or the previous one. Null at the end of the pathway. */
function pathwayStep(from: number, step: 1 | -1, pathway: ThematicPathwayId): number | null {
  const ids = THEMATIC_PATHWAYS.find((p) => p.id === pathway)?.eventIds;
  for (let i = from + step; TIMELINE_EVENTS[i]; i += step) {
    if (pathway === 'all' || ids?.includes(TIMELINE_EVENTS[i].id)) return i;
  }
  return null;
}

/** Stays true after the first true value, so a lazy panel keeps its state while closed. */
function useHasBeenTrue(value: boolean): boolean {
  const seen = useRef(value);
  if (value) seen.current = true;
  return seen.current;
}

export default function App() {
  const globeRef = useRef<AtlasGlobeHandle | null>(null);

  const initialParams = useRef(
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null
  );
  const initialYearParam = (() => {
    const year = Number(initialParams.current?.get('year') || NaN);
    return Number.isFinite(year) ? clampYear(Math.round(year)) || 1 : null;
  })();
  const initialChapterIdx = (() => {
    const linked = chapterIndexById(initialParams.current?.get('chapter') ?? '');
    if (linked !== -1) return linked;
    if (initialYearParam !== null) return closestChapterIndex(initialYearParam);
    return Math.max(0, chapterIndexById('caravel-and-sails-1400'));
  })();
  const initialYearVal = initialYearParam ?? TIMELINE_EVENTS[initialChapterIdx].year;

  const [hasEntered, setHasEntered] = useState(
    Boolean(
      initialParams.current?.get('chapter') ||
        initialParams.current?.get('year')
    )
  );
  const [activeIndex, setActiveIndex] = useState(initialChapterIdx);
  const [selectedYear, setSelectedYear] = useState<number>(initialYearVal);
  const [activeSubStageId, setActiveSubStageId] = useState<string | null>(null);
  const [mapVisualStyle, setMapVisualStyle] =
    useState<MapVisualStyle>('johnny-harris');
  const [routeCategories, setRouteCategories] = useState<RouteCategoryState>(
    DEFAULT_ROUTE_CATEGORIES
  );
  const [powerFilters, setPowerFilters] = useState<PowerFilterState>(
    DEFAULT_POWER_FILTERS
  );
  const [showSeaLanes, setShowSeaLanes] = useState(true);
  const [pinTordesillasBorder, setPinTordesillasBorder] = useState(false);
  const [showWindGyres, setShowWindGyres] = useState(false);
  const [showGeoPhotoPins, setShowGeoPhotoPins] = useState(true);
  const [activePathway, setActivePathway] = useState<ThematicPathwayId>('all');
  const [activeEmpireExhibit, setActiveEmpireExhibit] =
    useState<ActiveEmpireExhibit | null>(null);
  const [showMoonViewer, setShowMoonViewer] = useState(false);
  const [isGenealogyOpen, setIsGenealogyOpen] = useState(false);
  const [genealogyRequest, setGenealogyRequest] = useState<GenealogyRequest>({});
  const [activeMigrationRouteId, setActiveMigrationRouteId] = useState<string | null>(null);
  /** The Wikidata family on the globe */
  const [lineagePlot, setLineagePlot] = useState<{ qid: string; overlay: LineageOverlay } | null>(
    null
  );
  const [dnaPlot, setDnaPlot] = useState<AncientDnaPlot | null>(null);
  const [isGedcomOpen, setIsGedcomOpen] = useState(false);
  /** The reader's own family tree on the globe. It never leaves this device. */
  const [familyOverlay, setFamilyOverlay] = useState<CustomOverlayGeoJSON | null>(null);
  const [isSpotOpen, setIsSpotOpen] = useState(false);
  /** While true, the next click on the globe picks the spot. */
  const [isPinDropArmed, setIsPinDropArmed] = useState(false);
  const [spot, setSpot] = useState<SpotCoordinate | null>(null);
  const [spotOverlay, setSpotOverlay] = useState<CustomOverlayGeoJSON | null>(null);
  const [dnaSamples, setDnaSamples] = useState<CoordinateDnaSample[] | undefined>(undefined);
  const [isEpisodesOpen, setIsEpisodesOpen] = useState(false);
  const [playingEpisode, setPlayingEpisode] = useState<GuidedDocumentaryEpisode | null>(null);
  const [isVoiceoverOn, setIsVoiceoverOn] = useState(true);
  const [isMapsOpen, setIsMapsOpen] = useState(false);
  const [overlayOpacity, setOverlayOpacity] = useState(1);
  const [showPaleogeography, setShowPaleogeography] = useState(true);
  const [dynamicBorders, setDynamicBorders] = useState(true);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  /** The open lab, or null while the Science Labs are closed. */
  const [scienceLab, setScienceLab] = useState<ActiveScienceLabTab | null>(null);
  const [isWritingLabOpen, setIsWritingLabOpen] = useState(false);
  const [writingLabTab, setWritingLabTab] = useState<ActiveWritingLabTab>('alphabet');
  const [showWikiPins, setShowWikiPins] = useState(true);
  const [wikiReader, setWikiReader] = useState<WikiReaderState>({ open: false, slug: null });
  const [performanceTier, setPerformanceTier] = useState<PerformanceTier>('auto');
  const { recommendedDefaultTerrain } = usePerformanceProfile(performanceTier);
  const [terrainEnabled, setTerrainEnabled] = useState(recommendedDefaultTerrain);
  const [activeShipCount, setActiveShipCount] = useState(0);
  const [isDrawerCollapsed, setIsDrawerCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const isPhone = usePhoneViewport();
  /** Height of the story sheet on phones, which ignore `isDrawerCollapsed`. */
  const [mobileDetent, setMobileDetent] = useState<MobileSheetDetent>('peek');
  const [timelineHeight, setTimelineHeight] = useState(PHONE_TIMELINE_HEIGHT_PX);
  const [vantagePreset, setVantagePreset] = useState<VantagePreset>('orbital');
  const [isAutoTour, setIsAutoTour] = useState(false);
  const [recenterTick, setRecenterTick] = useState(0);
  const [cameraNavTick, setCameraNavTick] = useState(0);

  const activeEvent = TIMELINE_EVENTS[activeIndex];
  const showTordesillasBorder =
    activeEvent.id === 'tordesillas-1494' || pinTordesillasBorder;

  const overlays = useHistoricalOverlays(selectedYear, activeEvent);
  const { enableOverlay, setExactOverlays } = overlays;
  const globeOverlay = useGlobeOverlay(
    overlays.visibleIds,
    activeMigrationRouteId,
    overlayOpacity,
    {
      selectedYear,
      showPaleogeography,
      dynamicBorders,
      extraOverlays: [lineagePlot?.overlay.geojson, dnaPlot?.geojson, familyOverlay, spotOverlay],
    }
  );
  /** The tour and the episodes hide the HUD and play over the bare globe. */
  const isPlayback = isAutoTour || playingEpisode !== null;

  // The tour plays every chapter in order, whatever pathway is selected.
  const nextIndex = pathwayStep(activeIndex, 1, isAutoTour ? 'all' : activePathway);
  const prevIndex = pathwayStep(activeIndex, -1, activePathway);
  useHeroImagePrefetch(
    hasEntered && nextIndex !== null ? TIMELINE_EVENTS[nextIndex].id : null
  );

  const hasOpenedGenealogy = useHasBeenTrue(isGenealogyOpen);
  const hasOpenedGedcom = useHasBeenTrue(isGedcomOpen);
  const hasOpenedEpisodes = useHasBeenTrue(isEpisodesOpen);
  const hasOpenedMaps = useHasBeenTrue(isMapsOpen);
  const hasOpenedWiki = useHasBeenTrue(wikiReader.open);
  const hasOpenedWritingLab = useHasBeenTrue(isWritingLabOpen);

  // Keep shareable URL query synced with active chapter & year
  useEffect(() => {
    if (!hasEntered || typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.set('chapter', activeEvent.id);
      url.searchParams.set('year', String(selectedYear));
      window.history.replaceState({}, '', url.toString());
    }, URL_SYNC_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [hasEntered, activeEvent.id, selectedYear]);

  const [cameraTelemetry, setCameraTelemetry] = useState<CameraTelemetry>({
    bearing: 0,
    pitch: 18,
    zoom: 1.85,
    lng: -24,
    lat: 18,
  });

  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;

  /**
   * Opens a chapter, moves the timeline to its year, and flies there. By default the camera
   * keeps the reader's bearing and tilt; `useChapterView` applies the chapter's own.
   */
  const goToChapter = useCallback((idx: number, useChapterView = false) => {
    if (!TIMELINE_EVENTS[idx]) return;
    setActiveSubStageId(null);
    setActiveIndex(idx);
    setSelectedYear(TIMELINE_EVENTS[idx].year);
    if (useChapterView) setRecenterTick((t) => t + 1);
    else setCameraNavTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!isAutoTour) return;
    const timer = window.setTimeout(() => {
      if (activeIndex >= TIMELINE_EVENTS.length - 1) setIsAutoTour(false);
      else goToChapter(activeIndex + 1, true);
    }, TOUR_STEP_MS);
    return () => window.clearTimeout(timer);
  }, [isAutoTour, activeIndex, goToChapter]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isAutoTour) setIsAutoTour(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAutoTour]);

  const handleCameraMove = useCallback((telemetry: CameraTelemetry) => {
    setCameraTelemetry(telemetry);
  }, []);

  const handleSelectIndex = useCallback(
    (idx: number) => {
      // Selecting the active chapter again returns to its own view.
      goToChapter(idx, idx === activeIndexRef.current);
      const isApollo = TIMELINE_EVENTS[idx]?.id === 'apollo-11-moon-1969';
      if (isApollo) setActiveEmpireExhibit(null);
      setShowMoonViewer(isApollo);
      setIsAutoTour(false);
    },
    [goToChapter]
  );

  const handleStepNext = useCallback(() => {
    if (nextIndex !== null) handleSelectIndex(nextIndex);
  }, [nextIndex, handleSelectIndex]);

  const handleStepPrev = useCallback(() => {
    if (prevIndex !== null) handleSelectIndex(prevIndex);
  }, [prevIndex, handleSelectIndex]);

  const handleToggleRouteCategory = useCallback((key: RouteCategoryKey) => {
    setRouteCategories((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }, []);

  const handleSetAllRoutes = useCallback((enabled: boolean) => {
    setRouteCategories({
      exploration: enabled,
      slave_trade: enabled,
      conquest_uprising: enabled,
      silver_trade: enabled,
    });
  }, []);

  const handleTogglePower = useCallback((power: ColonialPower) => {
    setPowerFilters((prev) => ({
      ...prev,
      [power]: !prev[power],
    }));
  }, []);

  const handleToggleSeaLanes = useCallback(() => {
    setShowSeaLanes((v) => !v);
  }, []);

  const handleToggleTordesillasBorder = useCallback(() => {
    setPinTordesillasBorder((v) => !v);
  }, []);

  const handleToggleWindGyres = useCallback(() => {
    setShowWindGyres((v) => !v);
  }, []);

  const handleToggleGeoPhotoPins = useCallback(() => {
    setShowGeoPhotoPins((v) => !v);
  }, []);

  const handleTogglePaleogeography = useCallback(() => {
    setShowPaleogeography((v) => !v);
  }, []);

  const handleToggleDynamicBorders = useCallback(() => {
    setDynamicBorders((v) => !v);
  }, []);

  const handleToggleTerrain = useCallback(() => {
    setTerrainEnabled((v) => !v);
  }, []);

  const handleToggleWikiPins = useCallback(() => {
    setShowWikiPins((v) => !v);
  }, []);

  const handleChangePerformanceTier = useCallback(
    (tier: PerformanceTier) => {
      setPerformanceTier(tier);
      setTerrainEnabled(tier === 'auto' ? recommendedDefaultTerrain : tier === 'high');
    },
    [recommendedDefaultTerrain]
  );

  const handleOpenWikiSlug = useCallback((slug: string, title?: string) => {
    setWikiReader({ open: true, slug, title });
  }, []);

  const handleOpenWikiSearch = useCallback(() => {
    setWikiReader({ open: true, slug: null });
  }, []);

  const handleCloseWiki = useCallback(() => {
    setWikiReader((prev) => ({ ...prev, open: false }));
  }, []);

  /** At full height the phone sheet hides the globe, so lower it before the globe moves. */
  const uncoverGlobe = useCallback(() => {
    setMobileDetent((detent) => (detent === 'full' ? 'half' : detent));
  }, []);

  const handleFlyToCamera = useCallback(
    (camera: FlyToCameraTarget) => {
      uncoverGlobe();
      globeRef.current?.flyToCamera(camera);
    },
    [uncoverGlobe]
  );

  /** The route card takes the place of the open story sheet, and of the tour's caption. */
  const handleInspectRoute = useCallback(() => {
    setMobileDetent('peek');
    setIsAutoTour(false);
  }, []);

  const handleCloseSpot = useCallback(() => {
    setIsSpotOpen(false);
    setIsPinDropArmed(false);
  }, []);

  // The large panels share the screen, so opening one closes the others.
  const closeLargePanels = useCallback(() => {
    handleCloseSpot();
    setIsGedcomOpen(false);
    setIsEpisodesOpen(false);
    setActiveEmpireExhibit(null);
    setShowMoonViewer(false);
    setIsMapsOpen(false);
    setIsGenealogyOpen(false);
    setScienceLab(null);
    setIsWritingLabOpen(false);
  }, [handleCloseSpot]);

  const openGenealogyAt = useCallback(
    (request: GenealogyRequest) => {
      closeLargePanels();
      setGenealogyRequest(request);
      setIsGenealogyOpen(true);
    },
    [closeLargePanels]
  );

  const handleOpenGenealogy = useCallback(() => openGenealogyAt({}), [openGenealogyAt]);

  const handleOpenLineage = useCallback(
    (lineageQid?: string) => openGenealogyAt({ tab: 'dynasties', lineageQid }),
    [openGenealogyAt]
  );

  const handleOpenAncientDna = useCallback(
    () => openGenealogyAt({ tab: 'ancient-dna' }),
    [openGenealogyAt]
  );

  const handlePlotLineage = useCallback(
    (overlay: LineageOverlay | null, qid: string | null) => {
      setLineagePlot(overlay && qid ? { qid, overlay } : null);
      if (overlay?.flyTarget) handleFlyToCamera({ ...overlay.flyTarget, besideDrawer: true });
    },
    [handleFlyToCamera]
  );

  const handlePlotDna = useCallback(
    (plot: AncientDnaPlot | null) => {
      setDnaPlot(plot);
      if (plot) handleFlyToCamera({ ...plot.flyTarget, besideDrawer: true });
    },
    [handleFlyToCamera]
  );

  const handleOpenGedcom = useCallback(() => {
    closeLargePanels();
    setIsGedcomOpen(true);
  }, [closeLargePanels]);

  const handleCloseGedcom = useCallback(() => setIsGedcomOpen(false), []);

  const handlePlotFamily = useCallback(
    (geojson: CustomOverlayGeoJSON | null, camera?: FlyToCameraTarget) => {
      setFamilyOverlay(geojson);
      if (camera) handleFlyToCamera({ ...camera, besideDrawer: true });
    },
    [handleFlyToCamera]
  );

  const handleOpenSpot = useCallback(() => {
    closeLargePanels();
    setMobileDetent('peek');
    setSpot(null);
    setIsSpotOpen(true);
    setIsPinDropArmed(true);
  }, [closeLargePanels]);

  const handleInspectCoordinate = useCallback(
    (coordinate: SpotCoordinate) => {
      closeLargePanels();
      setMobileDetent('peek');
      setIsAutoTour(false);
      setSpot(coordinate);
      setIsSpotOpen(true);
    },
    [closeLargePanels]
  );

  /** The panel's own button picks a spot too, and then no click needs to. */
  const handleChangeSpot = useCallback((coordinate: SpotCoordinate) => {
    setSpot(coordinate);
    setIsPinDropArmed(false);
  }, []);

  useEffect(() => {
    if (!isSpotOpen || dnaSamples) return;
    let isStale = false;
    import('./data/ancientDnaAndHaplogroups')
      .then((m) => {
        if (isStale) return;
        setDnaSamples(
          m.ANCIENT_DNA_SAMPLES.map((sample) => ({
            id: sample.id,
            name: `${sample.sampleId}, ${sample.siteName}`,
            lng: sample.lng,
            lat: sample.lat,
            year: sample.year,
            dateLabel: sample.dateLabel,
            place: sample.region,
            summary: `${[
              sample.yHaplogroup && `Y-DNA ${sample.yHaplogroup}`,
              `mtDNA ${sample.mtHaplogroup}`,
            ]
              .filter(Boolean)
              .join(' · ')}. ${sample.ancestrySummary}`,
            color: m.ANCIENT_DNA_REGION_COLORS[sample.macroRegion],
            wikiSlug: sample.wikiSlug,
          }))
        );
      })
      .catch((error) => console.warn('Could not load the ancient genomes.', error));
    return () => {
      isStale = true;
    };
  }, [isSpotOpen, dnaSamples]);

  const handleOpenEpisodes = useCallback(() => {
    closeLargePanels();
    setIsEpisodesOpen(true);
  }, [closeLargePanels]);

  const handleCloseEpisodes = useCallback(() => setIsEpisodesOpen(false), []);

  const handlePlayEpisode = useCallback(
    (episode: GuidedDocumentaryEpisode) => {
      closeLargePanels();
      setMobileDetent('peek');
      setIsAutoTour(false);
      setPlayingEpisode(episode);
    },
    [closeLargePanels]
  );

  const episodeCameraTimer = useRef(0);
  const handleActivateStop = useCallback(
    (stop: GuidedEpisodeStop) => {
      window.clearTimeout(episodeCameraTimer.current);
      setIsAutoTour(false);
      goToChapter(chapterIndexById(stop.chapterId), true);
      // After `goToChapter`, which clears the stage.
      setActiveSubStageId(stop.subStageId ?? null);
      setVantagePreset(stop.vantagePreset);
      setExactOverlays(stop.overlayIds);
      const { camera } = stop;
      if (!camera) return;
      episodeCameraTimer.current = window.setTimeout(
        () => globeRef.current?.flyToCamera(camera),
        EPISODE_CAMERA_DELAY_MS
      );
    },
    [goToChapter, setExactOverlays]
  );

  const handleExitEpisode = useCallback(() => {
    window.clearTimeout(episodeCameraTimer.current);
    setPlayingEpisode(null);
  }, []);

  const handleCloseGenealogy = useCallback(() => setIsGenealogyOpen(false), []);

  const handleOpenMaps = useCallback(() => {
    closeLargePanels();
    setIsMapsOpen(true);
  }, [closeLargePanels]);

  const handleCloseMaps = useCallback(() => setIsMapsOpen(false), []);

  const handleOpenScienceLab = useCallback(
    (tab?: ActiveScienceLabTab) => {
      closeLargePanels();
      setScienceLab(
        tab ?? getChapterScienceLab(TIMELINE_EVENTS[activeIndexRef.current].id) ?? 'space'
      );
    },
    [closeLargePanels]
  );

  const handleOpenLabsFromToolbar = useCallback(
    () => handleOpenScienceLab(),
    [handleOpenScienceLab]
  );

  const handleCloseScienceLab = useCallback(() => setScienceLab(null), []);

  const handleOpenWritingLab = useCallback(
    (tab?: ActiveWritingLabTab) => {
      closeLargePanels();
      setWritingLabTab(
        tab ?? getChapterWritingLab(TIMELINE_EVENTS[activeIndexRef.current].id) ?? 'alphabet'
      );
      setIsWritingLabOpen(true);
    },
    [closeLargePanels]
  );

  const handleOpenWritingLabFromToolbar = useCallback(
    () => handleOpenWritingLab(),
    [handleOpenWritingLab]
  );

  const handleCloseWritingLab = useCallback(() => setIsWritingLabOpen(false), []);

  // The keyboard shortcut also works on the title screen and during the tour.
  const handleOpenSearch = useCallback(() => {
    setHasEntered(true);
    setIsAutoTour(false);
    handleExitEpisode();
    setIsSearchOpen(true);
  }, [handleExitEpisode]);
  useCommandSearchShortcut(handleOpenSearch);

  const handleCloseSearch = useCallback(() => setIsSearchOpen(false), []);

  const handleOpenEmpireExhibit = useCallback((empire: ActiveEmpireExhibit | null) => {
    setActiveEmpireExhibit(empire);
    if (empire) setShowMoonViewer(false);
  }, []);

  const handleCloseEmpireExhibit = useCallback(() => setActiveEmpireExhibit(null), []);
  const handleCloseMoonViewer = useCallback(() => setShowMoonViewer(false), []);

  const handleSelectMigrationRoute = useCallback(
    (routeId: string | null, flyTarget?: FlyToCameraTarget) => {
      setActiveMigrationRouteId(routeId);
      if (flyTarget) handleFlyToCamera(flyTarget);
    },
    [handleFlyToCamera]
  );

  const searchTools = useMemo<SearchTool[]>(
    () => [
      {
        id: 'spot',
        icon: '📍',
        title: 'What Happened Right Here?',
        detail: 'Pick any spot on the globe to list everything that ever happened near it',
        keywords: 'spot time machine coordinate pin place location nearby',
        onOpen: handleOpenSpot,
      },
      {
        id: 'dynasties',
        icon: '🌳',
        title: 'Historical Dynasties',
        detail: 'Climb the family trees of rulers and explorers, live from Wikidata',
        keywords: 'dynasty royal family tree lineage ancestors king queen emperor genealogy wikidata',
        onOpen: () => handleOpenLineage(),
      },
      {
        id: 'ancient-dna',
        icon: '🧬',
        title: 'Ancient DNA & Haplogroups',
        detail: '210 sequenced ancient genomes on the paternal and maternal family trees',
        keywords: 'aadr reich genome y-dna mtdna haplogroup phylogeny archaeogenetics',
        onOpen: handleOpenAncientDna,
      },
      {
        id: 'personal-gedcom',
        icon: '📂',
        title: 'My Family Tree (.ged)',
        detail: 'Map your own ancestors from a GEDCOM file, which stays on this device',
        keywords: 'gedcom ged personal family tree ancestry genealogy import migration',
        onOpen: handleOpenGedcom,
      },
    ],
    [handleOpenSpot, handleOpenLineage, handleOpenAncientDna, handleOpenGedcom]
  );

  // A search result that shows something on the globe also clears the panels that cover it.
  const handleSearchChapter = useCallback(
    (idx: number) => {
      closeLargePanels();
      handleSelectIndex(idx);
    },
    [closeLargePanels, handleSelectIndex]
  );

  const handleSearchOverlay = useCallback(
    async (overlayId: string) => {
      closeLargePanels();
      // The palette has already loaded this module.
      const { HISTORICAL_OVERLAY_META } = await import('./data/historicalMapOverlays');
      const overlay = HISTORICAL_OVERLAY_META.find((meta) => meta.id === overlayId);
      if (!overlay) return;
      enableOverlay(overlay.id);
      handleFlyToCamera(overlay.defaultCamera);
    },
    [closeLargePanels, enableOverlay, handleFlyToCamera]
  );

  const handleSearchMigration = useCallback(
    (routeId: string, flyTarget?: FlyToCameraTarget) => {
      closeLargePanels();
      handleSelectMigrationRoute(routeId, flyTarget);
    },
    [closeLargePanels, handleSelectMigrationRoute]
  );

  const handleLabChapter = useCallback(
    (chapterId: string) => goToChapter(chapterIndexById(chapterId), true),
    [goToChapter]
  );

  const handleRecenter = useCallback(() => {
    setActiveSubStageId(null);
    setRecenterTick((t) => t + 1);
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setIsDrawerCollapsed((v) => !v);
  }, []);

  const handleToggleAutoTour = useCallback(() => {
    if (!isAutoTour) goToChapter(activeIndexRef.current, true);
    setIsAutoTour(!isAutoTour);
  }, [isAutoTour, goToChapter]);

  const handleZoomIn = useCallback(() => {
    globeRef.current?.zoomBy(1.2);
  }, []);

  const handleZoomOut = useCallback(() => {
    globeRef.current?.zoomBy(-1.2);
  }, []);

  const handleToggleTilt = useCallback(() => {
    globeRef.current?.toggleTilt();
  }, []);

  const handleOrbitLeft = useCallback(() => {
    globeRef.current?.orbitBy(-35);
  }, []);

  const handleOrbitRight = useCallback(() => {
    globeRef.current?.orbitBy(35);
  }, []);

  const handleResetNorth = useCallback(() => {
    globeRef.current?.resetNorth();
  }, []);

  const handleFocusRoute = useCallback(
    (routeId: string) => {
      uncoverGlobe();
      globeRef.current?.flyToRouteById(routeId);
    },
    [uncoverGlobe]
  );

  const handleFlyToEmpire = useCallback(
    (empire: ActiveEmpireExhibit) => {
      if (empire === 'systems') setShowWindGyres(true);
      goToChapter(
        chapterIndexById(
          empire === 'aztec'
            ? 'cortes-tenochtitlan-1519'
            : empire === 'inca'
            ? 'pizarro-inca-1532'
            : 'potosi-silver-1545'
        ),
        true
      );
    },
    [goToChapter]
  );

  const handleToggleMoonViewer = useCallback(() => {
    setShowMoonViewer((v) => {
      const next = !v;
      if (next) setActiveEmpireExhibit(null);
      return next;
    });
  }, []);

  const handleJumpToApolloChapter = useCallback(() => {
    goToChapter(chapterIndexById('apollo-11-moon-1969'), true);
  }, [goToChapter]);

  const handleSelectYear = useCallback((year: number) => {
    // The globe glides along with the year. Leaving `cameraNavTick` alone keeps that glide
    // from turning into a flight to the closest chapter, which opens in the story drawer.
    setSelectedYear(year);
    const bestIdx = closestChapterIndex(year);
    const bestDiff = Math.abs(TIMELINE_EVENTS[bestIdx].year - year);
    // In deep time one pixel of the timeline covers tens of thousands of years.
    const snapSpan =
      year < -1000000
        ? 400000
        : year < -200000
        ? 150000
        : year < -10000
        ? 25000
        : year < -500
        ? 450
        : year < 1450
        ? 120
        : 12;
    if (bestDiff <= snapSpan) {
      setActiveSubStageId(null);
      setActiveIndex(bestIdx);
    }
  }, []);

  const handleSelectWikiEntry = useCallback(
    (entry: SpanishAmericasWikiEntry) => {
      setSelectedYear(entry.year);
      uncoverGlobe();
      globeRef.current?.flyToWikiEntry(entry);
    },
    [uncoverGlobe]
  );

  const handleSearchWikiEntry = useCallback(
    (entry: SpanishAmericasWikiEntry) => {
      closeLargePanels();
      handleSelectWikiEntry(entry);
    },
    [closeLargePanels, handleSelectWikiEntry]
  );

  const handleFlyToMilestone = useCallback(
    (milestone: TimelineMilestoneNote) => {
      globeRef.current?.flyToMilestone(milestone);
    },
    []
  );

  const handleShare = useCallback(
    () =>
      shareAtlasMoment({
        chapterTitle: activeEvent.title,
        yearDisplay: activeEvent.yearDisplay,
        summary: activeEvent.summary,
      }),
    [activeEvent]
  );

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#070D19] text-[#E8DFCA] select-none">
      <AtlasGlobe
        ref={globeRef}
        events={TIMELINE_EVENTS}
        activeIndex={activeIndex}
        selectedYear={selectedYear}
        onSelectIndex={handleSelectIndex}
        hasEntered={hasEntered}
        mapVisualStyle={mapVisualStyle}
        routeCategories={routeCategories}
        powerFilters={powerFilters}
        showSeaLanes={showSeaLanes}
        showTordesillasBorder={showTordesillasBorder}
        showWindGyres={showWindGyres}
        showGeoPhotoPins={showGeoPhotoPins}
        activeEmpireExhibit={activeEmpireExhibit}
        onOpenEmpireExhibit={handleOpenEmpireExhibit}
        activeSubStageId={activeSubStageId}
        onSelectSubStage={setActiveSubStageId}
        hideSubStageCard={isPhone && playingEpisode !== null}
        isDrawerCollapsed={(isPhone ? mobileDetent === 'peek' : isDrawerCollapsed) || isPlayback}
        phoneBottomInsetPx={timelineHeight + SHEET_PEEK_HEIGHT_PX}
        onInspectRoute={handleInspectRoute}
        vantagePreset={vantagePreset}
        terrainEnabled={terrainEnabled}
        recenterTick={recenterTick}
        cameraNavTick={cameraNavTick}
        onCameraMove={handleCameraMove}
        onActiveShipCountChange={setActiveShipCount}
        customOverlayGeoJSON={globeOverlay.geojson}
        showWikiPins={showWikiPins}
        extraWikiEntries={ALL_WIKI_ARCHIVE}
        onOpenWikiSlug={handleOpenWikiSlug}
        performanceTier={performanceTier}
        isPinDropArmed={isPinDropArmed}
        onInspectCoordinate={hasEntered && !playingEpisode ? handleInspectCoordinate : undefined}
      />

      {/* Documentary Mode 2.39:1 Letterbox Bars */}
      <div
        className={`pointer-events-none fixed inset-x-0 top-0 z-40 bg-black transition-all duration-700 ${
          isAutoTour ? 'h-[10vh]' : 'h-0'
        }`}
      />
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-black transition-all duration-700 ${
          isAutoTour ? 'h-[10vh]' : 'h-0'
        }`}
      />

      {/* Documentary Mode Lower-Third Caption */}
      {hasEntered && isAutoTour && (
        <div className="pointer-events-auto fixed right-6 bottom-[12.5vh] left-6 z-40 mx-auto flex max-w-4xl flex-col items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#080E1A]/90 px-5 py-4 backdrop-blur-xl sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-4">
            {getChapterGallery(activeEvent.id)[0] && (
              <ArchivalImageFrame
                src={getChapterGallery(activeEvent.id)[0].url}
                alt={getChapterGallery(activeEvent.id)[0].title}
                className="hidden h-24 w-36 shrink-0 rounded-xl border border-white/15 shadow-lg sm:block"
              />
            )}
            <div>
              <p
                className="font-mono text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ color: activeEvent.atmosphere.lightAccent }}
              >
                {activeEvent.yearDisplay} ·{' '}
                {POWER_META[activeEvent.power].shortLabel} · {activeEvent.region}
              </p>
              <h2 className="mt-1 font-serif text-xl font-bold text-white sm:text-2xl">
                {activeEvent.title}
              </h2>
              <p className="mt-1 text-xs text-[#E8DFCA]/85 sm:text-sm">
                {activeEvent.summary}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleAutoTour}
            className="shrink-0 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-white/20"
          >
            Exit Tour (Esc)
          </button>
        </div>
      )}

      {playingEpisode && (
        <LazyPanel>
          <GuidedEpisodePlayerBar
            episode={playingEpisode}
            isVoiceoverOn={isVoiceoverOn}
            onVoiceoverChange={setIsVoiceoverOn}
            onActivateStop={handleActivateStop}
            onExit={handleExitEpisode}
          />
        </LazyPanel>
      )}

      {/* Outside the HUD, because it holds the reader's family tree in memory. The tour and the
          episodes unmount the HUD, and a lost tree would have to be imported again. */}
      {hasOpenedGedcom && (
        <LazyPanel>
          <PersonalGedcomPanel
            isOpen={isGedcomOpen}
            onClose={handleCloseGedcom}
            selectedYear={selectedYear}
            onSelectYear={handleSelectYear}
            isOnGlobe={familyOverlay !== null}
            onPlotOnGlobe={handlePlotFamily}
            onOpenWikiSlug={handleOpenWikiSlug}
          />
        </LazyPanel>
      )}

      {/* Interactive HUD */}
      {hasEntered && !isPlayback && (
        <>
          <CompassHUD
            event={activeEvent}
            selectedYear={selectedYear}
            onSelectYear={handleSelectYear}
            bearing={cameraTelemetry.bearing}
            pitch={cameraTelemetry.pitch}
            zoom={cameraTelemetry.zoom}
            activeShipCount={activeShipCount}
            mapVisualStyle={mapVisualStyle}
            onChangeMapStyle={setMapVisualStyle}
            routeCategories={routeCategories}
            onToggleRouteCategory={handleToggleRouteCategory}
            onSetAllRoutes={handleSetAllRoutes}
            powerFilters={powerFilters}
            onTogglePower={handleTogglePower}
            showSeaLanes={showSeaLanes}
            onToggleSeaLanes={handleToggleSeaLanes}
            showTordesillasBorder={showTordesillasBorder}
            onToggleTordesillasBorder={handleToggleTordesillasBorder}
            showWindGyres={showWindGyres}
            onToggleWindGyres={handleToggleWindGyres}
            showGeoPhotoPins={showGeoPhotoPins}
            onToggleGeoPhotoPins={handleToggleGeoPhotoPins}
            activeEmpireExhibit={activeEmpireExhibit}
            onOpenEmpireExhibit={handleOpenEmpireExhibit}
            showMoonViewer={showMoonViewer}
            onToggleMoonViewer={handleToggleMoonViewer}
            isGenealogyActive={
              isGenealogyOpen ||
              activeMigrationRouteId !== null ||
              lineagePlot !== null ||
              dnaPlot !== null
            }
            onOpenGenealogy={handleOpenGenealogy}
            isPersonalTreeActive={isGedcomOpen || familyOverlay !== null}
            onOpenPersonalGedcom={handleOpenGedcom}
            isEpisodesOpen={isEpisodesOpen}
            onOpenEpisodes={handleOpenEpisodes}
            isSpotOpen={isSpotOpen}
            onToggleSpot={isSpotOpen ? handleCloseSpot : handleOpenSpot}
            isMapsOpen={isMapsOpen}
            activeOverlayCount={overlays.visibleIds.length}
            onOpenMaps={handleOpenMaps}
            isWikiOpen={wikiReader.open}
            onOpenWikiReader={handleOpenWikiSearch}
            isSearchOpen={isSearchOpen}
            onOpenSearch={handleOpenSearch}
            isScienceLabOpen={scienceLab !== null}
            onOpenScienceLab={handleOpenLabsFromToolbar}
            isWritingLabOpen={isWritingLabOpen}
            onOpenWritingLab={handleOpenWritingLabFromToolbar}
            showWikiPins={showWikiPins}
            onToggleWikiPins={handleToggleWikiPins}
            performanceTier={performanceTier}
            onChangePerformanceTier={handleChangePerformanceTier}
            terrainEnabled={terrainEnabled}
            onToggleTerrain={handleToggleTerrain}
            onRecenter={handleRecenter}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onToggleTilt={handleToggleTilt}
            onOrbitLeft={handleOrbitLeft}
            onOrbitRight={handleOrbitRight}
            onResetNorth={handleResetNorth}
            vantagePreset={vantagePreset}
            onChangeVantagePreset={setVantagePreset}
            onShare={handleShare}
          />

          <StoryDrawer
            event={activeEvent}
            events={TIMELINE_EVENTS}
            wikiArchive={ALL_WIKI_ARCHIVE}
            isCollapsed={isDrawerCollapsed}
            onToggleCollapse={handleToggleCollapse}
            mobileDetent={mobileDetent}
            onMobileDetentChange={setMobileDetent}
            phoneBottomInsetPx={timelineHeight}
            onRecenter={handleRecenter}
            onFocusRoute={handleFocusRoute}
            onOpenWikiSlug={handleOpenWikiSlug}
            onSelectChapterIndex={handleSelectIndex}
            onSelectWikiEntry={handleSelectWikiEntry}
            onStepPrev={handleStepPrev}
            onStepNext={handleStepNext}
            onOpenScienceLab={handleOpenScienceLab}
            onOpenWritingLab={handleOpenWritingLab}
            onOpenLineageQid={handleOpenLineage}
          />

          <MiniGlobeInset
            lng={cameraTelemetry.lng}
            lat={cameraTelemetry.lat}
            zoom={cameraTelemetry.zoom}
            accentColor={activeEvent.atmosphere.lightAccent}
            regionLabel={activeEvent.region}
            onRecenter={handleRecenter}
            isBelowStageCard={activeSubStageId !== null}
          />

          {/* What is drawn on the globe: under the top bar on phones, under the camera controls on larger screens */}
          <div
            className={`pointer-events-none fixed top-[calc(max(0.5rem,env(safe-area-inset-top))+3.65rem)] left-1/2 z-20 flex w-max max-w-[calc(100vw-1.25rem)] -translate-x-1/2 flex-col items-center gap-1.5 md:top-[9.5rem] md:right-4 md:left-auto md:w-[19rem] md:translate-x-0 md:items-stretch ${
              // The campaign stage card opens in the same corner, so make room beside it, or below it
              // on narrower screens. Its height there comes from `AtlasGlobe`.
              activeSubStageId
                ? 'md:max-xl:top-[calc(10.75rem+300px)] md:max-xl:max-h-[calc(100dvh_-_var(--timeline-height,11rem)_-_12.25rem_-_300px)] md:max-xl:overflow-y-auto md:max-xl:[@media(max-height:859px)]:top-[calc(10.75rem+220px)] md:max-xl:[@media(max-height:859px)]:max-h-[calc(100dvh_-_var(--timeline-height,11rem)_-_12.25rem_-_220px)] xl:right-[22.5rem]'
                : ''
            }`}
          >
            {activeMigrationRouteId && (
              <GlobePlotChip
                label={`🧬 ${globeOverlay.migrationName ?? 'Viewing Migration/Hominin Overlay'}`}
                openLabel="Open Genealogy"
                onOpen={handleOpenGenealogy}
                onClear={() => setActiveMigrationRouteId(null)}
              />
            )}
            {lineagePlot && (
              <GlobePlotChip
                label={`🌳 ${lineagePlot.overlay.summaryLabel}`}
                openLabel="Open Tree"
                onOpen={() => handleOpenLineage(lineagePlot.qid)}
                onClear={() => setLineagePlot(null)}
              />
            )}
            {dnaPlot && (
              <GlobePlotChip
                label={`🧬 ${dnaPlot.title}`}
                openLabel="Open Ancient DNA"
                onOpen={handleOpenAncientDna}
                onClear={() => setDnaPlot(null)}
              />
            )}
            {familyOverlay && (
              <GlobePlotChip
                label="📂 My family’s migrations"
                openLabel="Open Tree"
                onOpen={handleOpenGedcom}
                onClear={() => setFamilyOverlay(null)}
              />
            )}
            {(overlays.visibleIds.length > 0 || globeOverlay.paleoPhaseLabel) && (
              <LazyPanel>
                {/* Scrubbing the timeline can bring this up, so it loads without a notice. */}
                <Suspense fallback={null}>
                  <ActiveMapOverlayLegend
                    overlays={overlays}
                    onOpenDrawer={handleOpenMaps}
                    overlayOpacity={overlayOpacity}
                    onChangeOverlayOpacity={setOverlayOpacity}
                    positionClassName=""
                    showPaleogeography={showPaleogeography}
                    onTogglePaleogeography={handleTogglePaleogeography}
                    paleoPhaseLabel={globeOverlay.paleoPhaseLabel}
                    dynamicBorders={dynamicBorders}
                    onToggleDynamicBorders={handleToggleDynamicBorders}
                  />
                </Suspense>
              </LazyPanel>
            )}
          </div>

          {activeEmpireExhibit && (
            <LazyPanel>
              <EmpireMuseumExhibit
                empire={activeEmpireExhibit}
                onChangeEmpire={setActiveEmpireExhibit}
                onClose={handleCloseEmpireExhibit}
                onFlyToEmpire={handleFlyToEmpire}
                showWindGyres={showWindGyres}
                onToggleWindGyres={handleToggleWindGyres}
              />
            </LazyPanel>
          )}

          {showMoonViewer && (
            <LazyPanel>
              <Moon3DViewer
                onClose={handleCloseMoonViewer}
                onJumpToApolloChapter={handleJumpToApolloChapter}
              />
            </LazyPanel>
          )}

          {hasOpenedMaps && (
            <LazyPanel>
              <MapsOverlayDrawer
                isOpen={isMapsOpen}
                onClose={handleCloseMaps}
                mapVisualStyle={mapVisualStyle}
                onChangeMapStyle={setMapVisualStyle}
                overlays={overlays}
                activeYear={selectedYear}
                onFlyToCamera={handleFlyToCamera}
                overlayOpacity={overlayOpacity}
                onChangeOverlayOpacity={setOverlayOpacity}
                onOpenWiki={handleOpenWikiSlug}
                showTordesillasBorder={showTordesillasBorder}
                onToggleTordesillasBorder={handleToggleTordesillasBorder}
                showWindGyres={showWindGyres}
                onToggleWindGyres={handleToggleWindGyres}
                terrainEnabled={terrainEnabled}
                onToggleTerrain={handleToggleTerrain}
                showGeoPhotoPins={showGeoPhotoPins}
                onToggleGeoPhotoPins={handleToggleGeoPhotoPins}
                showWikiDots={showWikiPins}
                onToggleWikiDots={handleToggleWikiPins}
                showPaleogeography={showPaleogeography}
                onTogglePaleogeography={handleTogglePaleogeography}
                paleoPhaseLabel={globeOverlay.paleoPhaseLabel}
                dynamicBorders={dynamicBorders}
                onToggleDynamicBorders={handleToggleDynamicBorders}
              />
            </LazyPanel>
          )}

          {hasOpenedGenealogy && (
            <LazyPanel>
              <GenealogyExplorerModal
                isOpen={isGenealogyOpen}
                onClose={handleCloseGenealogy}
                initialTab={genealogyRequest.tab}
                initialLineageQid={genealogyRequest.lineageQid}
                selectedYear={selectedYear}
                plottedLineageQid={lineagePlot?.qid}
                onPlotLineageOnGlobe={handlePlotLineage}
                activeDnaPlotId={dnaPlot?.id}
                onPlotDnaOnGlobe={handlePlotDna}
                isPersonalTreeOnGlobe={familyOverlay !== null}
                onOpenPersonalGedcom={handleOpenGedcom}
                activeMigrationRouteId={activeMigrationRouteId}
                onSelectMigrationRouteOnGlobe={handleSelectMigrationRoute}
                onOpenWikiSlug={handleOpenWikiSlug}
              />
            </LazyPanel>
          )}

          {isSpotOpen && (
            <LazyPanel>
              <CoordinateTimeMachineDrawer
                isOpen
                onClose={handleCloseSpot}
                coordinate={spot}
                onChangeCoordinate={handleChangeSpot}
                mapCenter={cameraTelemetry}
                onSelectChapterIndex={handleSelectIndex}
                onSelectSubStage={setActiveSubStageId}
                onSelectYear={handleSelectYear}
                onFlyToCamera={handleFlyToCamera}
                onOpenWikiSlug={handleOpenWikiSlug}
                onChangeGlobeOverlay={setSpotOverlay}
                ancientDnaSamples={dnaSamples}
              />
            </LazyPanel>
          )}

          {hasOpenedEpisodes && (
            <LazyPanel>
              <GuidedEpisodesModal
                isOpen={isEpisodesOpen}
                onClose={handleCloseEpisodes}
                onPlayEpisode={handlePlayEpisode}
                isVoiceoverOn={isVoiceoverOn}
                onVoiceoverChange={setIsVoiceoverOn}
                onOpenWikiSlug={handleOpenWikiSlug}
              />
            </LazyPanel>
          )}

          {scienceLab && (
            <LazyPanel>
              <ModernSystemsLabModal
                isOpen
                initialTab={scienceLab}
                onClose={handleCloseScienceLab}
                onSelectChapterId={handleLabChapter}
                onOpenWikiSlug={handleOpenWikiSlug}
              />
            </LazyPanel>
          )}

          {hasOpenedWritingLab && (
            <LazyPanel>
              <WritingAndPrehistoryModal
                isOpen={isWritingLabOpen}
                initialTab={writingLabTab}
                onClose={handleCloseWritingLab}
                onSelectChapterId={handleLabChapter}
                onOpenWikiSlug={handleOpenWikiSlug}
              />
            </LazyPanel>
          )}

          {isSearchOpen && (
            <LazyPanel>
              <AtlasCommandSearch
                isOpen
                onClose={handleCloseSearch}
                events={TIMELINE_EVENTS}
                activeIndex={activeIndex}
                wikiArchive={ALL_WIKI_ARCHIVE}
                onSelectChapterIndex={handleSearchChapter}
                onSelectWikiEntry={handleSearchWikiEntry}
                onOpenWikiSlug={handleOpenWikiSlug}
                onActivateOverlayId={handleSearchOverlay}
                onSelectMigrationRoute={handleSearchMigration}
                tools={searchTools}
                onPlayEpisode={handlePlayEpisode}
              />
            </LazyPanel>
          )}

          {hasOpenedWiki && (
            <LazyPanel>
              <WikiPortalPopover
                slug={wikiReader.slug}
                title={wikiReader.title}
                isOpen={wikiReader.open}
                onClose={handleCloseWiki}
              />
            </LazyPanel>
          )}

          <TimelineScrubber
            events={TIMELINE_EVENTS}
            activeIndex={activeIndex}
            selectedYear={selectedYear}
            onSelectYear={handleSelectYear}
            onSelectIndex={handleSelectIndex}
            onSelectWikiEntry={handleSelectWikiEntry}
            onOpenWikiSlug={handleOpenWikiSlug}
            activePathway={activePathway}
            onChangePathway={setActivePathway}
            activeSubStageId={activeSubStageId}
            onSelectSubStage={setActiveSubStageId}
            isAutoTour={isAutoTour}
            onToggleAutoTour={handleToggleAutoTour}
            onFlyToMilestone={handleFlyToMilestone}
            onHeightChange={setTimelineHeight}
          />
        </>
      )}

      {/* Cinematic Intro Overlay */}
      {!hasEntered && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070D19]/55 px-6 text-center backdrop-blur-[2px]">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.35em] text-[#F4C430]">
            3.3 Million BCE – 2026 CE · Complete Interactive 3D Atlas of Human History
          </p>
          <h1 className="mt-3 font-serif text-5xl font-bold tracking-wider text-white drop-shadow-lg sm:text-7xl">
            ATLAS OF ERAS
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#FAF3E0]/90 drop-shadow sm:text-base">
            Explore human history on a 3D satellite globe, from the first stone tools and
            the invention of writing to Rome, the Iberian empires, both World Wars, the
            Space Race, the internet, and AI. Follow ships and migrations as they move,
            trace human ancestry, and see what else was happening across Earth at the
            same moment.
          </p>
          <ul className="mt-5 flex max-w-2xl flex-wrap justify-center gap-2 text-[11px] text-[#E8DFCA]">
            {ATLAS_METRICS.map(({ value, label }) => (
              <li
                key={label}
                className="rounded-full border border-white/15 bg-[#070D19]/70 px-3 py-1"
              >
                <strong className="font-mono text-[#F4C430]">{value}</strong> {label}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setHasEntered(true)}
            className="mt-8 rounded-full border border-[#F4C430]/75 bg-[#F4C430]/20 px-8 py-3 font-serif text-sm font-semibold uppercase tracking-[0.2em] text-[#F4C430] shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-[#F4C430] hover:text-[#070D19]"
          >
            Enter the Atlas
          </button>
        </div>
      )}
    </main>
  );
}
