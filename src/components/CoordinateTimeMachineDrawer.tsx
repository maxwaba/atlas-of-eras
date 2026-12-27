import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MobileSheetDetent, usePhoneViewport, useSheetTopInset, useSpringSheet } from '../hooks/useSpringSheet';
import {
  buildCoordinatePinGeoJSON,
  CoordinateDnaSample,
  CoordinateHistory,
  CoordinateRecord,
  CoordinateRecordCategory,
  formatCoordinate,
  queryCoordinateHistory,
  TIME_MACHINE_RADII_KM,
  TimeMachineRadiusKm,
} from '../utils/coordinateTimeMachine';
import type { OpenWikiSlug } from '../utils/wikiAutoLinker';
import type { CustomOverlayGeoJSON, FlyToCameraTarget } from './AtlasGlobe';

/* ============================================================================
 * "WHAT HAPPENED RIGHT HERE?" DRAWER
 *
 * A side panel on larger screens and a bottom sheet on phones. Load it with `lazy`, because
 * it pulls in the geometry of every map overlay. Wiring, in `App.tsx`:
 *
 *   <CoordinateTimeMachineDrawer
 *     isOpen={isTimeMachineOpen}
 *     onClose={() => setIsTimeMachineOpen(false)}
 *     coordinate={pin}
 *     onChangeCoordinate={setPin}
 *     mapCenter={cameraTelemetry}
 *     onSelectChapterIndex={handleSelectIndex}
 *     onSelectSubStage={setActiveSubStageId}
 *     onSelectYear={handleSelectYear}
 *     onFlyToCamera={handleFlyToCamera}
 *     onOpenWikiSlug={handleOpenWikiSlug}
 *     onChangeGlobeOverlay={setPinOverlay}
 *   />
 *
 * `mapCenter` with `onChangeCoordinate` adds a button that drops the pin at the center of the
 * globe, so the panel works before the globe itself reports clicks. Merge the overlay from
 * `onChangeGlobeOverlay` into `customOverlayGeoJSON` to draw the pin and its radius.
 * ========================================================================== */

export interface CoordinateTimeMachineDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  /** The pin. Null asks the reader to drop one. */
  coordinate: { lng: number; lat: number } | null;
  onChangeCoordinate?: (coordinate: { lng: number; lat: number }) => void;
  mapCenter?: { lng: number; lat: number } | null;
  /** Receives an index into `TIMELINE_EVENTS`. The chapter brings its own year and view. */
  onSelectChapterIndex: (index: number) => void;
  /** Called after `onSelectChapterIndex`, for a stage of that chapter's campaign. */
  onSelectSubStage?: (stageId: string) => void;
  onSelectYear: (year: number) => void;
  onFlyToCamera?: (camera: FlyToCameraTarget) => void;
  onOpenWikiSlug: OpenWikiSlug;
  /** Receives the pin and its radius for the globe, and null when the drawer closes. */
  onChangeGlobeOverlay?: (overlay: CustomOverlayGeoJSON | null) => void;
  ancientDnaSamples?: readonly CoordinateDnaSample[];
}

const CATEGORIES: { id: CoordinateRecordCategory; label: string }[] = [
  { id: 'chapter', label: '📖 Chapters' },
  { id: 'route', label: '⛵ Routes' },
  { id: 'territory', label: '👑 Territories' },
  { id: 'landmark', label: '📍 Landmarks' },
  { id: 'stage', label: '⚑ Campaigns' },
  { id: 'origins', label: '🦴 Fossils & migrations' },
  { id: 'dna', label: '🧬 Ancient DNA' },
];

const PAGE_SIZE = 40;
/** Zoom levels that show the whole radius. */
const RADIUS_ZOOM: Record<TimeMachineRadiusKm, number> = { 250: 5, 600: 3.8, 1500: 2.6 };
const SHEET_PEEK_PX = 92;
const SHEET_HALF_RATIO = 0.52;

/**
 * The map center that puts `target` in the middle of the strip between the top bar and the
 * phone sheet, on a globe with north up.
 */
function centerAboveSheet(
  target: { lng: number; lat: number },
  zoom: number,
  topInsetPx: number,
  sheetPx: number
): { lng: number; lat: number } {
  const offsetPx = (sheetPx - topInsetPx) / 2;
  const toRad = Math.PI / 180;
  // MapLibre enlarges the globe with latitude, to match the scale of a flat map there.
  const radiusPx = (512 * 2 ** zoom) / (2 * Math.PI) / Math.cos(target.lat * toRad);
  const shiftDeg = Math.asin(Math.min(0.9, Math.max(0, offsetPx) / radiusPx)) / toRad;
  return { lng: target.lng, lat: Math.max(-80, target.lat - shiftDeg) };
}

const formatKm = (km: number) => `${Math.round(km).toLocaleString('en-US')} km`;

function describeDistance({ category, distanceKm, direction }: CoordinateRecord): string {
  if (category === 'territory') return 'Over this spot';
  return direction ? `${formatKm(distanceKm)} ${direction}` : 'Right here';
}

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="text-[10px] font-bold tracking-[0.05em] text-[#5CE1E6] uppercase">{children}</h3>
);

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#5CE1E6]';

const RecordCard: React.FC<{
  record: CoordinateRecord;
  onJump: (record: CoordinateRecord) => void;
  onOpenWikiSlug: OpenWikiSlug;
}> = React.memo(({ record, onJump, onOpenWikiSlug }) => (
  <li
    className="rounded-xl border border-l-[3px] border-white/10 bg-white/[0.04] p-3 [contain-intrinsic-size:auto_170px] [content-visibility:auto]"
    style={{ borderLeftColor: record.color }}
  >
    <div className="flex items-start justify-between gap-2">
      <p className="min-w-0 text-[11px] font-bold text-[#F4C430]">
        <span aria-hidden="true">{record.icon}</span> {record.dateLabel}
      </p>
      <span className="shrink-0 rounded-full border border-white/15 bg-black/30 px-2 font-mono text-[10px] text-[#E8DFCA]">
        {describeDistance(record)}
      </span>
    </div>
    <h4 className="mt-1 font-serif text-[14.5px] leading-snug font-bold break-words text-white">
      {record.title}
    </h4>
    <p className="mt-0.5 text-[10.5px] break-words text-[#E8DFCA]/65">{record.subtitle}</p>
    {record.detail && (
      <p className="mt-1.5 line-clamp-3 text-[11px] text-[#E8DFCA]/85">{record.detail}</p>
    )}
    <div className="mt-2 flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={() => onJump(record)}
        className={`min-h-9 cursor-pointer rounded-lg border border-[#F4C430]/45 bg-[#F4C430]/10 px-2.5 text-[11px] font-semibold text-[#F4C430] transition hover:bg-[#F4C430]/25 ${focusRing}`}
      >
        {record.chapterIndex === null ? '⌖ Jump to Year & Place' : '⌖ Jump to Chapter & Year'}
      </button>
      {record.wikiSlug && (
        <button
          type="button"
          onClick={() => onOpenWikiSlug(record.wikiSlug!)}
          aria-label={`Read about ${record.title} on Wikipedia, in the atlas`}
          className={`min-h-9 cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2.5 text-[11px] font-semibold text-[#CFF6F8] transition hover:bg-white/15 hover:text-white ${focusRing}`}
        >
          📚 Read Wiki
        </button>
      )}
    </div>
  </li>
));
RecordCard.displayName = 'RecordCard';

const StrataSection: React.FC<{
  strata: CoordinateRecord[];
  onJump: (record: CoordinateRecord) => void;
}> = ({ strata, onJump }) => (
  <section aria-label="Empires, homelands, and ice sheets over this spot" className="pt-3">
    <SectionTitle>Empires, Homelands &amp; Ice Sheets Over This Spot</SectionTitle>
    {strata.length > 0 ? (
      <ul className="-mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
        {strata.map((stratum) => (
          <li key={stratum.id} className="max-w-[16rem] shrink-0 md:max-w-full">
            <button
              type="button"
              onClick={() => onJump(stratum)}
              title={`Move the timeline to ${stratum.title}`}
              className={`flex h-full min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition hover:bg-white/10 ${focusRing}`}
              style={{ borderColor: `${stratum.color}80`, backgroundColor: `${stratum.color}14` }}
            >
              <span aria-hidden="true" className="shrink-0">
                {stratum.icon}
              </span>
              <span className="min-w-0">
                <span className="line-clamp-2 text-[11px] leading-snug font-semibold text-white">
                  {stratum.title}
                </span>
                <span className="block truncate font-mono text-[10px] text-[#E8DFCA]/75">
                  {stratum.dateLabel}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    ) : (
      <p className="mt-1.5 text-[11px] text-[#E8DFCA]/70">
        No territory or ice sheet on the atlas maps covers this spot.
      </p>
    )}
  </section>
);

const HistoryFeed: React.FC<{
  history: CoordinateHistory;
  onJump: (record: CoordinateRecord) => void;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ history, onJump, onOpenWikiSlug }) => {
  const { records, strata, counts, radiusKm } = history;
  const [chosen, setChosen] = useState<CoordinateRecordCategory | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  // A smaller radius can empty the chosen category.
  const category = chosen && counts[chosen] > 0 ? chosen : null;
  const visible = useMemo(
    () => (category ? records.filter((r) => r.category === category) : records),
    [records, category]
  );
  const choose = (next: CoordinateRecordCategory | null) => {
    setChosen(next);
    setLimit(PAGE_SIZE);
  };

  const chips = [
    { id: null, label: 'All', count: records.length },
    ...CATEGORIES.map((c) => ({ ...c, count: counts[c.id] })).filter((c) => c.count > 0),
  ];

  return (
    <>
      <StrataSection strata={strata} onJump={onJump} />
      <section aria-label="Everything nearby, oldest first" className="mt-4">
        <SectionTitle>Everything within {formatKm(radiusKm)}, oldest first</SectionTitle>
        <div
          role="group"
          hidden={records.length === 0}
          aria-label="Filter by category"
          className="sticky top-0 z-10 -mx-4 mt-1 flex gap-1.5 [&[hidden]]:hidden overflow-x-auto bg-[#080E1A] px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {chips.map(({ id, label, count }) => (
            <button
              key={label}
              type="button"
              aria-pressed={id === category}
              onClick={() => choose(id)}
              className={`min-h-9 shrink-0 cursor-pointer rounded-full border px-3 text-[11px] font-semibold whitespace-nowrap transition ${focusRing} ${
                id === category
                  ? 'border-[#F4C430] bg-[#F4C430]/20 text-[#F4C430]'
                  : 'border-white/15 bg-white/5 text-[#E8DFCA] hover:bg-white/15 hover:text-white'
              }`}
            >
              {label} <span className="font-mono opacity-75">{count}</span>
            </button>
          ))}
        </div>
        {visible.length > 0 ? (
          <ol className="space-y-2">
            {visible.slice(0, limit).map((record) => (
              <RecordCard key={record.id} record={record} onJump={onJump} onOpenWikiSlug={onOpenWikiSlug} />
            ))}
          </ol>
        ) : (
          <p className="mt-1.5 text-[11px] text-[#E8DFCA]/75">
            Nothing in the atlas falls within {formatKm(radiusKm)} of this spot. Try a wider radius.
          </p>
        )}
        {visible.length > limit && (
          <button
            type="button"
            onClick={() => setLimit((n) => n + PAGE_SIZE)}
            className={`mt-2 min-h-11 w-full cursor-pointer rounded-xl border border-white/15 bg-white/5 text-[11px] font-semibold text-[#E8DFCA] transition hover:bg-white/15 hover:text-white ${focusRing}`}
          >
            Show {Math.min(PAGE_SIZE, visible.length - limit)} more of {visible.length}
          </button>
        )}
      </section>
    </>
  );
};

const DrawerPanel: React.FC<Omit<CoordinateTimeMachineDrawerProps, 'isOpen'>> = ({
  onClose,
  coordinate,
  onChangeCoordinate,
  mapCenter,
  onSelectChapterIndex,
  onSelectSubStage,
  onSelectYear,
  onFlyToCamera,
  onOpenWikiSlug,
  onChangeGlobeOverlay,
  ancientDnaSamples,
}) => {
  const isPhone = usePhoneViewport();
  const [radiusKm, setRadiusKm] = useState<TimeMachineRadiusKm>(600);
  const [history, setHistory] = useState<CoordinateHistory | null>(null);
  const [detent, setDetent] = useState<MobileSheetDetent>('half');
  const frameRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const flyFrameRef = useRef(0);
  const topInsetPx = useSheetTopInset(frameRef, isPhone);
  const { sheetRef, handleProps, isDragging, hiddenPx } = useSpringSheet({
    detent,
    onDetentChange: setDetent,
    peekHeight: SHEET_PEEK_PX,
    halfRatio: SHEET_HALF_RATIO,
    fullRatio: 0.9,
    topInsetPx,
    enabled: isPhone,
    scrollRef,
  });

  const lng = coordinate?.lng;
  const lat = coordinate?.lat;
  const hasPin = lng !== undefined && lat !== undefined;

  // The first search prepares every map, so let the panel appear before it runs.
  useEffect(() => {
    if (!hasPin) {
      setHistory(null);
      return;
    }
    const timer = window.setTimeout(
      () => setHistory(queryCoordinateHistory(lng, lat, radiusKm, { ancientDnaSamples })),
      0
    );
    return () => window.clearTimeout(timer);
  }, [hasPin, lng, lat, radiusKm, ancientDnaSamples]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [lng, lat]);

  // The parent may pass new functions on every render, and the effects below must not rerun.
  const callbacksRef = useRef({ onClose, onChangeGlobeOverlay });
  callbacksRef.current = { onClose, onChangeGlobeOverlay };

  useEffect(() => {
    callbacksRef.current.onChangeGlobeOverlay?.(
      hasPin ? buildCoordinatePinGeoJSON({ lng, lat }, radiusKm) : null
    );
  }, [hasPin, lng, lat, radiusKm]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') callbacksRef.current.onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const previousFocus = document.activeElement as HTMLElement | null;
    sheetRef.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      cancelAnimationFrame(flyFrameRef.current);
      callbacksRef.current.onChangeGlobeOverlay?.(null);
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, [sheetRef]);

  const flyTo = (target: { lng: number; lat: number }) => {
    const zoom = RADIUS_ZOOM[radiusKm];
    if (!isPhone) {
      onFlyToCamera?.({ lng: target.lng, lat: target.lat, zoom });
      return;
    }
    const sheetPx = detent === 'peek' ? SHEET_PEEK_PX : window.innerHeight * SHEET_HALF_RATIO;
    onFlyToCamera?.({ ...centerAboveSheet(target, zoom, topInsetPx, sheetPx), zoom, bearing: 0 });
  };
  const showPin = () => {
    if (!hasPin) return;
    if (detent === 'full') setDetent('half');
    flyTo({ lng, lat });
  };

  const jumpRef = useRef<(record: CoordinateRecord) => void>(() => {});
  jumpRef.current = (record) => {
    cancelAnimationFrame(flyFrameRef.current);
    // At full height the sheet hides the globe.
    if (detent === 'full') setDetent('half');
    if (record.chapterIndex !== null) {
      onSelectChapterIndex(record.chapterIndex);
      if (record.stageId) onSelectSubStage?.(record.stageId);
      return;
    }
    onSelectYear(record.startYear);
    // The globe glides toward a new year in the next frame, which would cancel a flight that
    // has already started. Fly in the frame after that.
    flyFrameRef.current = requestAnimationFrame(() => {
      flyFrameRef.current = requestAnimationFrame(() => flyTo(record.nearest));
    });
  };
  const handleJump = useCallback((record: CoordinateRecord) => jumpRef.current(record), []);

  const canUseMapCenter = Boolean(mapCenter && onChangeCoordinate);
  const pinMapCenter = () => {
    if (mapCenter) onChangeCoordinate?.({ lng: mapCenter.lng, lat: mapCenter.lat });
  };
  const headerButton = `grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-lg border border-white/15 bg-white/5 text-sm transition hover:bg-white/15 hover:text-white ${focusRing}`;

  return createPortal(
    <div
      ref={frameRef}
      className={
        isPhone
          ? 'pointer-events-none fixed inset-0 z-[45] overflow-hidden pt-[calc(env(safe-area-inset-top)+0.5rem)]'
          : 'pointer-events-none fixed top-[4.5rem] right-4 bottom-[calc(var(--timeline-height,13rem)+1.5rem)] z-50 flex w-[26rem] flex-col'
      }
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-label="What happened right here?"
        tabIndex={-1}
        onKeyDown={(e) => {
          // The timeline steps through chapters on arrow keys pressed on window.
          if (e.key.startsWith('Arrow')) e.stopPropagation();
        }}
        className={`pointer-events-auto flex flex-col overflow-hidden border border-white/15 bg-[#080E1A] text-[#E8DFCA] shadow-[0_24px_64px_rgba(0,0,0,0.8)] outline-none ${
          isPhone ? 'absolute inset-x-0 rounded-t-3xl border-b-0' : 'max-h-full min-h-0 rounded-2xl'
        }`}
      >
        <header
          {...(isPhone ? handleProps : undefined)}
          className={`shrink-0 px-4 pt-2 pb-2 md:pt-3 ${
            isPhone ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
          }`}
        >
          {isPhone && (
            <div
              aria-hidden="true"
              className={`mx-auto mb-1.5 h-[5px] rounded-full transition-all duration-200 ${
                isDragging ? 'w-12 bg-white/70' : 'w-9 bg-white/35'
              }`}
            />
          )}
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-[11px] font-bold text-[#F4C430] uppercase md:tracking-[0.1em]">
                What happened right here?
              </h2>
              <p className="truncate font-serif text-lg leading-snug font-bold text-white">
                {hasPin ? formatCoordinate(lng, lat) : 'Pick a spot on Earth'}
              </p>
            </div>
            {hasPin && onFlyToCamera && (
              <button
                type="button"
                onClick={showPin}
                aria-label="Show the pin on the globe"
                title="Show the pin on the globe"
                className={headerButton}
              >
                ⌖
              </button>
            )}
            {hasPin && canUseMapCenter && (
              <button
                type="button"
                onClick={pinMapCenter}
                aria-label="Move the pin to the map center"
                title="Move the pin to the map center"
                className={headerButton}
              >
                📌
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="Close" className={headerButton}>
              ✕
            </button>
          </div>
        </header>

        <div className="shrink-0 border-b border-white/10 px-4 pb-3">
          <div
            role="group"
            aria-label="Search radius"
            className="flex gap-1 rounded-xl border border-white/10 bg-black/30 p-1"
          >
            {TIME_MACHINE_RADII_KM.map((radius) => (
              <button
                key={radius}
                type="button"
                aria-pressed={radius === radiusKm}
                onClick={() => setRadiusKm(radius)}
                className={`min-h-9 flex-1 cursor-pointer rounded-lg font-mono text-[11px] font-semibold transition ${focusRing} ${
                  radius === radiusKm
                    ? 'bg-[#F4C430] text-[#080E1A]'
                    : 'text-[#E8DFCA]/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                {formatKm(radius)}
              </button>
            ))}
          </div>
          {!hasPin && canUseMapCenter && (
            <button
              type="button"
              onClick={pinMapCenter}
              className={`mt-1.5 min-h-9 w-full cursor-pointer rounded-lg border border-[#5CE1E6]/35 bg-[#5CE1E6]/10 text-[11px] font-semibold text-[#CFF6F8] transition hover:bg-[#5CE1E6]/20 ${focusRing}`}
            >
              📌 Drop the pin at the map center
            </button>
          )}
        </div>

        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4"
          style={{ paddingBottom: `calc(env(safe-area-inset-bottom) + ${hiddenPx + 16}px)` }}
        >
          {history ? (
            <HistoryFeed
              key={`${history.lng}|${history.lat}`}
              history={history}
              onJump={handleJump}
              onOpenWikiSlug={onOpenWikiSlug}
            />
          ) : (
            <p role="status" className="pt-3 text-[12px] text-[#E8DFCA]/80">
              {hasPin
                ? 'Searching 3.7 million years of history…'
                : `${isPhone ? 'Tap' : 'Click'} the globe to list every chapter, voyage, migration, empire, and ice sheet that ever passed over or near that spot. ${isPhone ? 'You can also press and hold anywhere on the globe.' : 'Shift+click works at any time.'}`}
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export const CoordinateTimeMachineDrawer: React.FC<CoordinateTimeMachineDrawerProps> = ({
  isOpen,
  ...panel
}) => (isOpen ? <DrawerPanel {...panel} /> : null);

export default CoordinateTimeMachineDrawer;
