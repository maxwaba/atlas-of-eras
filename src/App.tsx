import React, { useCallback, useEffect, useRef, useState } from 'react';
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
} from './components/AtlasGlobe';
import { CompassHUD } from './components/CompassHUD';
import { StoryDrawer } from './components/StoryDrawer';
import { TimelineScrubber } from './components/TimelineScrubber';
import { MiniGlobeInset } from './components/MiniGlobeInset';
import { ArchivalImageFrame } from './components/ArchivalImageFrame';
import {
  ActiveEmpireExhibit,
  EmpireMuseumExhibit,
} from './components/EmpireMuseumExhibit';
import { Moon3DViewer } from './components/Moon3DViewer';
import { getChapterGallery } from './data/historicalImagery';
import { ThematicPathwayId } from './data/educationalData';
import { SpanishAmericasWikiEntry } from './data/spanishAmericasWikiArchive';

export default function App() {
  const globeRef = useRef<AtlasGlobeHandle | null>(null);

  const initialParams = useRef(
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null
  );
  const defaultCaravelIdx = Math.max(
    0,
    TIMELINE_EVENTS.findIndex((e) => e.id === 'caravel-and-sails-1400')
  );
  const initialChapterIdx = (() => {
    const ch = initialParams.current?.get('chapter');
    if (!ch) return defaultCaravelIdx;
    const found = TIMELINE_EVENTS.findIndex((e) => e.id === ch);
    return found !== -1 ? found : defaultCaravelIdx;
  })();
  const initialYearVal = (() => {
    const yr = initialParams.current?.get('year');
    if (yr !== null && yr !== undefined && !Number.isNaN(Number(yr))) {
      return Number(yr);
    }
    return TIMELINE_EVENTS[initialChapterIdx]?.year ?? 1400;
  })();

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
  const [terrainEnabled, setTerrainEnabled] = useState(true);
  const [activeShipCount, setActiveShipCount] = useState(0);
  const [isDrawerCollapsed, setIsDrawerCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const [isAutoTour, setIsAutoTour] = useState(false);
  const [recenterTick, setRecenterTick] = useState(0);
  const [cameraNavTick, setCameraNavTick] = useState(0);

  const activeEvent = TIMELINE_EVENTS[activeIndex];

  // Keep shareable URL query synced with active chapter & year
  useEffect(() => {
    if (!hasEntered || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('chapter', activeEvent.id);
    url.searchParams.set('year', String(selectedYear));
    window.history.replaceState({}, '', url.toString());
  }, [hasEntered, activeEvent.id, selectedYear]);

  const [cameraTelemetry, setCameraTelemetry] = useState<CameraTelemetry>({
    bearing: 0,
    pitch: 18,
    zoom: 1.85,
    lng: -24,
    lat: 18,
  });

  useEffect(() => {
    if (!isAutoTour) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        if (prev >= TIMELINE_EVENTS.length - 1) {
          setIsAutoTour(false);
          return prev;
        }
        return prev + 1;
      });
    }, 7500);

    return () => window.clearInterval(timer);
  }, [isAutoTour]);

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

  const handleSelectIndex = useCallback((idx: number) => {
    setActiveSubStageId(null);
    setActiveIndex((prev) => {
      if (prev === idx) {
        // Clicking the already-active node re-flies the camera to it!
        setRecenterTick((t) => t + 1);
      }
      return idx;
    });
    setCameraNavTick((t) => t + 1);
    const nextEv = TIMELINE_EVENTS[idx];
    if (nextEv) {
      setSelectedYear(nextEv.year);
    }
    if (nextEv?.id === 'apollo-11-moon-1969') {
      setActiveEmpireExhibit(null);
      setShowMoonViewer(true);
    } else {
      setShowMoonViewer(false);
    }
    setIsAutoTour(false);
  }, []);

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

  const handleToggleTerrain = useCallback(() => {
    setTerrainEnabled((v) => !v);
  }, []);

  const handleRecenter = useCallback(() => {
    setActiveSubStageId(null);
    setRecenterTick((t) => t + 1);
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setIsDrawerCollapsed((v) => !v);
  }, []);

  const handleToggleAutoTour = useCallback(() => {
    setIsAutoTour((v) => !v);
  }, []);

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

  const handleFocusRoute = useCallback((routeId: string) => {
    globeRef.current?.flyToRouteById(routeId);
  }, []);

  const handleFlyToEmpire = useCallback((empire: ActiveEmpireExhibit) => {
    const targetId =
      empire === 'aztec'
        ? 'cortes-tenochtitlan-1519'
        : empire === 'inca'
        ? 'pizarro-inca-1532'
        : 'potosi-silver-1545';
    if (empire === 'systems') {
      setShowWindGyres(true);
    }
    const idx = TIMELINE_EVENTS.findIndex((e) => e.id === targetId);
    if (idx !== -1) {
      setActiveSubStageId(null);
      setActiveIndex(idx);
      setRecenterTick((t) => t + 1);
    }
  }, []);

  const handleToggleMoonViewer = useCallback(() => {
    setShowMoonViewer((v) => {
      const next = !v;
      if (next) setActiveEmpireExhibit(null);
      return next;
    });
  }, []);

  const handleJumpToApolloChapter = useCallback(() => {
    const idx = TIMELINE_EVENTS.findIndex(
      (e) => e.id === 'apollo-11-moon-1969'
    );
    if (idx !== -1) {
      setActiveSubStageId(null);
      setActiveIndex(idx);
      setRecenterTick((t) => t + 1);
    }
  }, []);

  const handleSelectYear = useCallback((year: number) => {
    // Update selectedYear AND highlight the closest chapter on the globe & story drawer
    // WITHOUT yanking the user's chosen globe camera position or orientation!
    setSelectedYear(year);
    let bestIdx = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < TIMELINE_EVENTS.length; i++) {
      const diff = Math.abs(TIMELINE_EVENTS[i].year - year);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    const snapSpan =
      year < -10000 ? 25000 : year < -500 ? 450 : year < 1450 ? 120 : 12;
    if (bestDiff <= snapSpan) {
      setActiveSubStageId(null);
      setActiveIndex(bestIdx);
    }
  }, []);

  const handleSelectWikiEntry = useCallback(
    (entry: SpanishAmericasWikiEntry) => {
      setSelectedYear(entry.year);
      globeRef.current?.flyToWikiEntry(entry);
    },
    []
  );

  const handleFlyToMilestone = useCallback(
    (milestone: TimelineMilestoneNote) => {
      globeRef.current?.flyToMilestone(milestone);
    },
    []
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
        showTordesillasBorder={
          activeEvent.id === 'tordesillas-1494' || pinTordesillasBorder
        }
        showWindGyres={showWindGyres}
        showGeoPhotoPins={showGeoPhotoPins}
        activeEmpireExhibit={activeEmpireExhibit}
        onOpenEmpireExhibit={setActiveEmpireExhibit}
        activeSubStageId={activeSubStageId}
        onSelectSubStage={setActiveSubStageId}
        isDrawerCollapsed={isDrawerCollapsed || isAutoTour}
        terrainEnabled={terrainEnabled}
        recenterTick={recenterTick}
        cameraNavTick={cameraNavTick}
        onCameraMove={handleCameraMove}
        onActiveShipCountChange={setActiveShipCount}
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

      {/* Interactive HUD */}
      {hasEntered && !isAutoTour && (
        <>
          <CompassHUD
            event={activeEvent}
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
            showTordesillasBorder={
              activeEvent.id === 'tordesillas-1494' || pinTordesillasBorder
            }
            onToggleTordesillasBorder={handleToggleTordesillasBorder}
            showWindGyres={showWindGyres}
            onToggleWindGyres={handleToggleWindGyres}
            showGeoPhotoPins={showGeoPhotoPins}
            onToggleGeoPhotoPins={handleToggleGeoPhotoPins}
            activeEmpireExhibit={activeEmpireExhibit}
            onOpenEmpireExhibit={(emp) => {
              setActiveEmpireExhibit(emp);
              if (emp) setShowMoonViewer(false);
            }}
            showMoonViewer={showMoonViewer}
            onToggleMoonViewer={handleToggleMoonViewer}
            terrainEnabled={terrainEnabled}
            onToggleTerrain={handleToggleTerrain}
            onRecenter={handleRecenter}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onToggleTilt={handleToggleTilt}
            onOrbitLeft={handleOrbitLeft}
            onOrbitRight={handleOrbitRight}
            onResetNorth={handleResetNorth}
          />

          <StoryDrawer
            event={activeEvent}
            isCollapsed={isDrawerCollapsed}
            onToggleCollapse={handleToggleCollapse}
            onRecenter={handleRecenter}
            onFocusRoute={handleFocusRoute}
          />

          <MiniGlobeInset
            lng={cameraTelemetry.lng}
            lat={cameraTelemetry.lat}
            zoom={cameraTelemetry.zoom}
            accentColor={activeEvent.atmosphere.lightAccent}
            regionLabel={activeEvent.region}
            onRecenter={handleRecenter}
          />

          {activeEmpireExhibit && (
            <EmpireMuseumExhibit
              empire={activeEmpireExhibit}
              onChangeEmpire={setActiveEmpireExhibit}
              onClose={() => setActiveEmpireExhibit(null)}
              onFlyToEmpire={handleFlyToEmpire}
              showWindGyres={showWindGyres}
              onToggleWindGyres={handleToggleWindGyres}
            />
          )}

          {showMoonViewer && (
            <Moon3DViewer
              onClose={() => setShowMoonViewer(false)}
              onJumpToApolloChapter={handleJumpToApolloChapter}
            />
          )}

          <TimelineScrubber
            events={TIMELINE_EVENTS}
            activeIndex={activeIndex}
            selectedYear={selectedYear}
            onSelectYear={handleSelectYear}
            onSelectIndex={handleSelectIndex}
            onSelectWikiEntry={handleSelectWikiEntry}
            activePathway={activePathway}
            onChangePathway={setActivePathway}
            activeSubStageId={activeSubStageId}
            onSelectSubStage={setActiveSubStageId}
            isAutoTour={isAutoTour}
            onToggleAutoTour={handleToggleAutoTour}
            onFlyToMilestone={handleFlyToMilestone}
          />
        </>
      )}

      {/* Cinematic Intro Overlay */}
      {!hasEntered && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070D19]/55 px-6 text-center backdrop-blur-[2px]">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.35em] text-[#F4C430]">
            300,000 BCE — 1969 CE · Interactive 3D Documentary Atlas
          </p>
          <h1 className="mt-3 font-serif text-5xl font-bold tracking-wider text-white drop-shadow-lg sm:text-7xl">
            ATLAS OF ERAS
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#FAF3E0]/90 drop-shadow sm:text-base">
            Follow four centuries of live treasure fleets, documented explorer
            voyages, and rival empires across a 3D satellite globe—spanning
            Spanish silver armadas, German Welser &amp; Humboldt expeditions,
            British privateers &amp; colonies, French Louisiana, territorial
            purchases, and the Trail of Tears.
          </p>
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
