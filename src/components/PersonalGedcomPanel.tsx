/**
 * Imports a personal GEDCOM family tree and maps its migrations, on this device only.
 *
 *   const [familyOverlay, setFamilyOverlay] = useState<CustomOverlayGeoJSON | null>(null);
 *
 *   <PersonalGedcomPanel
 *     isOpen={isFamilyTreeOpen}
 *     onClose={() => setIsFamilyTreeOpen(false)}
 *     selectedYear={selectedYear}
 *     onSelectYear={setSelectedYear}
 *     isOnGlobe={familyOverlay !== null}
 *     onPlotOnGlobe={(geojson, camera) => {
 *       setFamilyOverlay(geojson);
 *       if (camera) globeRef.current?.flyToCamera(camera);
 *     }}
 *     onOpenWikiSlug={handleOpenWikiSlug}
 *   />
 *
 * Keep the panel mounted after it closes. It holds the tree in memory, and while the tree is on
 * the globe, it sends a new overlay each time the timeline year changes what's visible.
 */
import React, { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CustomOverlayGeoJSON, FlyToCameraTarget } from './AtlasGlobe';
import { useIsDesktop } from './WikiPortalPopover';
import { useDraggableWindow } from '../hooks/useDraggableWindow';
import { WikiInlineLink, type OpenWikiSlug } from '../utils/wikiAutoLinker';
import {
  DEFAULT_MAX_GENERATIONS,
  SAMPLE_ATLANTIC_NEW_MEXICO_GEDCOM,
  buildPersonalGedcomGlobeGeoJSON,
  decodeGedcomBytes,
  describeRelationship,
  foldPlaceName,
  formatGedcomYear,
  generationColor,
  getAncestryCamera,
  getEventPlace,
  getExtent,
  greatCircleArc,
  groupByBirthplace,
  isBornBy,
  legProgress,
  listUnmatchedPlaces,
  parseGedcomText,
  resolveUnmatchedPlacesViaWikidata,
  summarizeGedcomTree,
  traceAncestry,
  withResolvedPlaces,
  type AncestorNode,
  type AncestryTrace,
  type GedcomEvent,
  type GedcomIndividual,
  type MigrationLeg,
  type ParsedGedcomTree,
} from '../utils/gedcomFamilyMapper';

export interface PersonalGedcomPanelProps {
  isOpen: boolean;
  onClose: () => void;
  /** Year on the atlas timeline, negative for BCE. */
  selectedYear?: number;
  /** Adds a year slider to the panel, which covers the timeline on phones. */
  onSelectYear?: (year: number) => void;
  /** Whether the overlay from `onPlotOnGlobe` is on the globe now. */
  isOnGlobe: boolean;
  /**
   * Puts the family on the globe, or removes it with `null`. The camera comes only with the
   * reader's own request. Updates from the timeline leave the view where it is.
   */
  onPlotOnGlobe: (geojson: CustomOverlayGeoJSON | null, camera?: FlyToCameraTarget) => void;
  onOpenWikiSlug?: OpenWikiSlug;
}

type LngLat = [number, number];

/** Deeper than any real file, so it stands for "all generations". */
const ALL_GENERATIONS = 200;
/** Cards that render at first, and that each `Show more` adds. */
const PAGE_SIZE = 120;
const MAX_PICKER_RESULTS = 40;

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]';
const SECONDARY_BUTTON = `min-h-[44px] rounded-xl border border-white/20 bg-white/[0.04] px-4 py-2 font-sans text-[14px] font-semibold leading-snug text-[#F5EFE0] transition hover:border-[#5CE1E6]/70 hover:text-white disabled:opacity-50 ${FOCUS_RING}`;
const PRIMARY_BUTTON = `min-h-[48px] w-full rounded-xl bg-[#F4C430] px-4 py-2.5 font-sans text-[14.5px] font-bold leading-snug text-[#0A101C] shadow-[0_6px_22px_rgba(244,196,48,0.28)] transition hover:bg-[#FFD75E] disabled:opacity-50 ${FOCUS_RING}`;
const FIELD =
  'block h-12 w-full min-w-0 rounded-xl border border-white/20 bg-[#101B30] px-3 font-sans text-[16px] font-semibold text-[#FBF6E9] transition hover:border-[#5CE1E6]/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6]';

const formatCount = (count: number, singular: string, plural = `${singular}s`) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? singular : plural}`;
const shortPlace = (label: string) => label.split(',')[0];

/* -------------------------------------------------------------------------- */
/* Preview map                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Coastlines from Natural Earth (public domain), simplified to 0.2°. The path is in tenths of
 * a degree, with latitude pointing down. It ships with the panel, so that the preview doesn't
 * ask a tile server for the places in someone's family tree.
 */
const LAND_PATH = [
  'M-677 538l27 9-5 5-9 0-6-3-11 7-29-5-23-11-14-12 36 13 8-12 10-4 7 1zM-585 511l8 4-3 4-14 3-4',
  '-4-9 5-5-5 12-6 9 3zM703 497l-16 1 2-12 16 5zM1454 408l10 3 19-2 1 12-5 11-3-3-7 7-9-1-13-23 0',
  '-5zM1730 409l2 4 8-4 2 4 0 5-15 16 4 5-16 3-9 17-13 7-9 0-17-4-2-3 5-8 35-21 16-20 7-5zM1746',
  ' 362l7 10 1-7 4 3 2 8 8 3 17-2-5 15-8-1-12 22-8 4-1-3-4-1 5-8-3-6-11-4 1-4 7-3 1-14-21-29 17 8',
  'zM1671 222l-4 2-12-7-15-16 10 4zM1784 173l3 3-1 6-12 0-1-5 4-3zM501 136l3 21-2 3-3-6-2 3 1 12',
  '-27 80-17 7-14-6-7-22 1-15 5-1 5-11-4-27 4-12 19-4 14-12 2-9 4 1 9-18zM1436 138l3 7 7-3 8 8 10',
  ' 40 24 14 9 19 4-2 4 5 2-2 2 11 20 18 2 8 0 12 5 8-7 35-4 10-8 4-14 27-3 17-6 4-11 0-20 12-14',
  '-6 1-5-14 9-30-8-6-6-4-13-15-5 3-5-2-7-5 7-9 2 11-17-1-7-14 12-4 8-8-4 0-6-11-11 2-2-30-11-52',
  ' 7-19 8-5 9-38 1-19 11-14-1-16-8 0-6 7-3 1-11-12-37-13-24 5 4-4-9 8 7-8-19 7-26 1 7 4-7 21-11',
  ' 42-10 13-15 1-9 7-9 4 9 5-2-4-5 3-5 5 2 1-7 13-14 4 1 10-5 13 11 12 1-2-6 12-19 20-4 0-5-8-3',
  ' 6-2 29 11 12-3 5 5-10 9-5 17 47 27 7-3 8-24-2-13 6-27 4-3 3 5 7 16zM1244 101l-9 1 5-9 19-9 14',
  ' 0-22 10zM1179 81l10 2 2 4-18 3-6 0 4-5zM1229 81l-1 5-15 3-14-1 0-4 21 1zM1086 68l19 1 3-4 18',
  ' 4 4 7 15 2 12 6-11 4-11-5-29-2-41-7-2-5-9 0 7-10 12 1 12 4zM1559 68l-7-3-5-15 13 15zM1520 55l',
  '-23 8-14-6 1-3 14 1 2-5 2 5 6 0 8-7-1-6 6-1 2 8zM1305 31l3 8-8-5-14 0-7 0 2-6zM1531 45l-3 3-4',
  '-10-17-11 2-2 13 7zM1341 12l3 16 11 6 8-11 11-6 9 0 63 22 12 10 2 6 16 6 3 5-9 1 2 7 9 6 6 11',
  ' 6 0 0 4 15 8-8 4-21-6-19-20-13-5-14 6 1 8-8 3-16-2-9-8-10-2-2 3-13 0 4-8 7-3-8-19-27-9-15-10',
  '-7 6-2-8-8-5 18-3-1-3-15 0-4-6-9-2-4-5 19-5 16 4zM1252 -14l-8 10-7 2-35 0-2 7 9 9 6-4 18-4 0 5',
  '-5-2-13 10 10 13-2 3 9 12 0 6-6 3-4-3 5-8-10 4-2-3 1-4-7-6 1-10-7 3 1 26-6 2-4-3 3-9-2-10-4 0',
  '-3-7 12-34 9-7 20 4 12 0 10-7zM1287 -11l-1 8-5-1-1 7 4 5-3 1-4-6-3-13 2-8 3-4 1 6 6 1zM1058',
  ' 59l-11 0-21-17-33-44-7-16-32-32-1-5 22 3 31 31 11 0 21 20-4 8 10 4 5 12 7 1 5 7zM1179 -18l11',
  ' 9-12 1-3 16-9 7-5 25-1-3-11 4-4-6-12-4-12 4-4-5-15-1-1-13-10-11-1-9 1-9 6-7 7 3 8-2 2-8 16-4',
  ' 37-38 4 0 6 9 15 6-1 4-7 0 2 5-7 4-6 9 7 9zM1264 -84l1 12-3 9-4-10-4 5 3 8-3 4-12-6-3-7 3-5-6',
  '-4-3 4-5-1-7 6 2-11 12-7 3 5 8-3 2-5 7 0-1-8 8 5zM812 -62l-9 2-4-8-2-14 4-16 7 5 10 18-2 10zM',
  '-609 -101l-10 0 2-7 8-1zM1240 -103l-10 13-6-7 4-6 1-6 6 0-2 6 8-9zM1185 -93l-13 9 18-20 5-10 2',
  ' 8zM1219 -119l12 3-5 9-6 3zM1255 -122l3 12-8-3 3 9-5 3 0-7-3-1-2-6 6 1 0-4-6-8 9 1zM1215 -131l',
  '-2 9-10-13 9 1zM1213 -185l6 3 3-3 3 14-2 8-6 4 0 16 10 0 13 5 1 13-8-5-4-6-2 4-7-6-14-1 4-6-3',
  '-3-1 4-5-6-2-14 4 4 4-25zM-769 -179l-3 2-11-5 5-3 14 3 2 3zM-726 -199l26 3 17 10-4 4-23-1-4 7',
  '-10-6-15 2-6-3 1-4 17 3 4-3-5-8-6-1zM1103 -187l-8 5-8-3-1-9 16-7 6 0 2 4zM-1555 -191l-4 0 0-12',
  ' 11 8zM-797 -228l4 4 10-1 18 13 9 2-1 3 15 4-8 4-28 0 7-5-10-3-6-9-6 0-25-6-4-2 4-2-10-1-13 8',
  '-9 0 12-9 15-4zM1212 -228l-5 8-5-8-1-8 6-9 8-8 5 3zM1346 -341l2 3-6 6-4-3-8 8-6-3 5-11 6 2 4-5',
  'zM346 -357l-7 5 1 2-10 4-7-5zM237 -357l5 3 21 1-1 3-15 1-12-4zM155 -382l-4 16-13-5-14-5 2-5z',
  'M92 -412l6 7-1 13-9 3-4-3-2-18zM1410 -371l-4 8 2 5-5 7-13 4-18 1-14 11-7-3 0-8-41 7 10 8-7 16',
  '-6 5-5-4 2-9-6-3-4-7 10-3 22-18 20-3 11 2 10-18 7 5 20-14 7-12-2-12 4-6 11-2 5 14 0 8-9 10zM96',
  ' -422l-4 8-4-2-3-7 9-7zM1439 -442l7 2 7-4 2 11-14 3-9 10-16-7-5 11-11 0-2-10 5-7 11-1 6-22zM',
  '-637 -466l17 2-9 4-12-4-3-3 4-3zM-1235 -485l-22-3-13-10-11-2-3-8 26 5zM-561 -507l-7 9 7-4 6 3',
  '-3 3 23 4-3 7 7-2 5 12-5 8-11-1 2-8-2-2-12 9-6 0 7-5-10-2-30 0-1-3 6-4-4-2 8-6 10-16 15-9 5 0z',
  'M-1327 -540l10-1-3 11 8 8-4 0-15-12-1-8zM1436 -507l11 17-15-3-6 14 9 11 0 7-8-6-6 7-2-29 2-7 1',
  '-14-6-9 1-14 9-5-4-4 5-2zM-68 -523l-18 6-14-1 8-11-5-10 21-12 9-1 10 6-5 7 2 7zM127 -556l-6 8',
  '-11-6-1-4 15-3zM-1530 -571l-10 4-5-3-2-5 9-3 12-1 5 3zM-30 -586l-11 10 21-1-2 8-9 9 10 1 10 13',
  ' 7 1 9 16 12 2-1 6-5 3 3 5-8 5-36 1-6 5-22 0 15-10 9-2-16-2-3-4 11-3-6-5 2-7 15 1 2-6-7-6-12-2',
  '-3-3 4-4-3-3-6 5 0-10-5-5 3-10 8-8zM-819 -627l-12 5-9-3 7-4zM-1717 -638l30 5-8 3-21-3zM-852 ',
  '-657l2 5 5-2 29 9 0 5 15 3-9 3-15-3-6-4-24 10-4-5-13 1 8-5 5-17zM-145 -665l-2 7 11 7-13 7-38 9',
  '-41-5 10-4-22-5 18-2 0-3-21-2 6-7 16-1 15 7 15-6 13 3 16-5zM-759 -671l-11 0-2-5 4-5 9-2 8 3 0',
  ' 4zM-1750 -666l7 3-3-8 27 2 20 9-10 5-16 1-1 9-4 2-30-6-2-5-22 0-5-3 2-4-12 2 5 5-6 4 0-40 51',
  ' 18zM-956 -691l-7 3-21-2-14-4 9-3 7-4zM1800 -708l-11 0-2-3 13-4zM-1787 -709l-13 1 0-7 10-1 14',
  ' 3zM-905 -695l-1 10 14-8 12 7-3 7 9 7 18-16 1-11 29 2 13 5 1 5-8 6 7 5-1 5-19 7-14 1-11-3-15',
  ' 18-12 7-14 1-8 4-1 6-11 2-13 8-10 11-5 20 15 1 9 17 14-2 59 20 27 2-1 8 3 10 7 11 15 10 8-3 5',
  '-11-5-15-7-6 16-4 17-14-1-7-7-9-12-7 12-11-8-24 7-3 27 4 9-2 24 13 18 0 3 21 9 2 8 6 14-6 16',
  '-15 32 33-4 7 22 11 23 6 4 8 11 5 1 12-31 10-12 9-64 0-8 7-13 4-26 23 8-2 16-13 21-8 15-1 9 5',
  '-9 6 6 19 13 5 17-2 10-11 1 7 6 4-44 16-12 8-7-1-1-9 18-8-27 2 1 3-31 11-6 7-1 7 3 5 4 0-1-3 3',
  ' 2-1 3-37 7 18 0-21 1-3 3 3 1-2 7-7 8-6-6 4 11-8 12 2-7-5-4-1-9 0 11-7-1 7 3 6 23-7 8-27 13-22',
  ' 21 0 14 12 31-3 17-8 0-5-7-12-20 2-7-2-5-12-10-10 5-13-8-28 1-4 1 4 9-10 2-7 0-7-6-22 0-28 14',
  '-8 9 3 15-8 35 16 31 19 12 24-6 12-6 5-17 32-5 3 7-8 12-2 13-5-2-1 20-5 6 8 2 31-3 16 7 2 10-6',
  ' 32 16 21 8 2 18-8 28 10 11-8 2-12 6-5 15-1 16-12 7 3-3 6-5 1 3 10-5 5 4 8 4 0 3-8-4-11 12-4-1',
  '-4 4-4 3 7 7 1 7 8 20 0 13 5 6-5 24-1-8 3 3 5 16 5 1 8 16 6 6 7 0 5 14 8 31 2 11 4 12 12 4 0 8',
  ' 23 5 2 1 7-8 8 3 3 18 1 0 10 8-6 29 10 5 5-2 6 12-3 19 5 15 0 28 19 16 3 4 4 5 18-4 17-36 41',
  '-6 48-5 17-10 13-1 10-9 5-2 6-26 4-30 15-9 10-4 28-18 23-16 12-15 22-11 6-13-1-16-4-6-6-1 5 13',
  ' 9-2 7 7 4-1 5-9 13-15 5-31 1 2 19-6 3-11 2-9-4-4 3 1 10 7 3 5-4 3 6-17 9-4 15-9 0-8 6-3 7 10',
  ' 7 10 2-4 9-12 6-6 12-13 8 3 11 6 5-13 0-13 6-2 9-4 1-35-16-4-7 3-6-5-6-1-17 4-10 11-8-15-3 9',
  '-8 3-17 12 4 5-21-7-3-3 13-6-2 6-33 5-6-4-21 4-1 18-47-1-35 6-13 8-62-1-16-2-15-10-5-1-4-45-28',
  '-4-8 1-3-35-63-14-11 3-4-5-10 16-20-2-5-4 5-6-5 1-11 3-2 5-17 12-6-1-3 4-1 2-8 5-1 8-11-4-3 0',
  '-26-7-8-2-6 2-2-9-7-5 1-9 8 5 6-9 3-2-6-4 1-2-4-12 0-6-3-1-7-14-10-1 5-6-3 0-9-2-1 2-2-20-18 4',
  '-1-2-3-10 1-27-7-22-17-13-6-19 5-69-26-20-16-2-5 3-1 1-9-7-14-24-24-9-4 0-8-29-26-9-22-8-4-9-2',
  ' 1 16 31 35 9 24 5 0 8 9-6 6-3-6-19-13-1-13-28-17 5 0 4-9-13-10-18-34-12-10-21-6-38-57 2-17-3',
  '-8 6-27-8-27 16 2 5 9 3-3-5-16-28-14-18-4-6-9 1-6-12-5-2-8-12-7 0-5-15-7-2-9-13-8-6-9-25-1-33',
  '-13-27-6-14 1-31-9-11 2 2 7-37 8-2-5 5-10 11-3-3-3-34 19 7 5-9 8-21 7-3 4-15 5-3 5-64 16-1-2',
  ' 31-13 12-1 29-16 7-13-15 1-6 4-6-5-3 3-4-5-16 4 1-9-6-4-13 2-15-7-1-6-7-4 15-16 15 0 8-4 15-3',
  '-2-4-5-2 7-4-20 5-22-1-14-3-17-10 36-9 8 0-1 5 21 0-37-19-14-4 6-5 18 0 12-5 3-5 10-4 38-5 15',
  '-6 15 3 8 4 21-1-1 2 16 2 71 2 71 13 21-7 15 1 31-7 7 4 7-2 3-5 23 10 14-7 1 8 16-5 12 1 39 8',
  ' 24 1 13 5-14 5 18 2 36-3 10 6 11-5-10-4 6-4 20-1 19 8 11-1 17 5 31-2-2-6 9-2 16 4 0 9 6-8 8 0',
  ' 5-10-23-10 1-11 12-7 23 6 14 11-9 5zM-1142 -731l-5 4 23-3 13 5 12-5 9 4 8 9 5-4-7-10 9-1 21 5',
  ' 9 17 35 10-1 4-16 1 6 4-3 3-47-3-62 6-6-5-22-2-12-8 49-4-55-1-5-4 23-4-33-3 15-11 27-6zM-1045',
  ' -734l-9 6-15-7 3-1zM-763 -731l0 3-35 0-11-5 1-4 4-1 23 1zM-866 -732l8 7 9-8 26-5 17 11-1 6 29',
  '-6 36 9 1 5 19-3 10 7 33 8 9 9-18 5 39 9 15 9 15 0-3 7-17 12-28-14-13 1-1 6 28 13 6 10-3 7-38',
  '-10 26 18-48-10-12-5 3-3-29-10 0 3-29 2-9-4 7-7 39-2-3-3 16-15-2-4-19-9-21-3 7-2-28-11-23 5-74',
  '-7-8-4 10-4-14 0-3-10 8-9 10-4 26-3zM-1004 -738l30 0 3 3-10 5 16 4-2 9-17 4-41-12 0-3 21 1-11',
  '-7zM1436 -732l-36-1 8-5 13-1zM-932 -728l-11 8-11-1-6-8 0-5 5-5 10-2 40 2-15 9zM-1205 -714l-26',
  ' 5-5-4-23-6 20-18-10-6 34-1 39 2 21 7-37 10-13 7zM1507 -751l-11 4-35-5 3-3zM-936 -750l-6 4-14',
  '-1-12-2 5-5 14-2zM1451 -756l-8 8-53 2-20-7 5-6 13-2zM-985 -767l8 4-5 13-27-1 0-5-16 0-1-7zM',
  '-1082 -762l4 4 19-2 2 5-6 5-74 6-2-3 21-5-45 2-14-2 23-13 63 10-14-9 9-4 11 1zM575 -707l-38-1',
  '-3-4-18-3-1-5 10-2-1-6 20-8-9-1 24-9-3-5 56-12 70-6 7 4-73 12-31 10-31 19 2 9zM-947 -771l31 3',
  ' 9 4-3 3 18 5 81-1 10 4 3 4-7 2-77 3-42-4-5-11-10-4-32-5 4-4zM-1162 -776l-1 7-8 4-44 6-14-2 38',
  '-14zM1070 -770l2 5 39-2 30 9-2 5-45 11 27 4 9-2 5 7 21-5 32 2 2 5 42 1 1-7 37 1 16 6 5 6-6 4',
  ' 12 8 16 4 10-10 16 4 17-3 19 4 7-3 17 1-8-9 14-4 90 6 9 6 26 8 60-1 8 4-1 8 12 3 69-2 18 9 12',
  '-3-8-7 5-4 52 2 29 5 14 4 0 40-13 5-13-1 9 5 12 15-3 3-18-2-37 8-30 14-4 4-14-7-26 8-5-4-9 5',
  '-14-2-15 17 1 4 11 2-1 14-10 1-4 8 4 4-17 6-4 11-15 2-3 11-14 9-14-44 5-14 9-6 0-4 16-3 53-30',
  ' 8-15-12 1-6 9-26 11-8-13-26 4-25 16 8 7-37 3 0-7-15-2-13 5-30-1-33 3-71 43 16 1 5 6 10 2 6-5',
  ' 11 1 14 11 1 9-8 10-5 28-19 21-33 29-14 6-6 0-6-5-23 14-3 10-22 11-1 6 9 6 12 18 0 12-4 5-26',
  ' 7 1-13-5-10 8-2-7-8-5-2-4 2-6-4 5-6 1-9-10-3-32 10 5-5-2-4 8-6-6-5-26 16-10 1-5 5 6 6 8 2 0 5',
  ' 8 2 11-7 16 4 1 6-14 2-19 18 10 5 17 27 0 8-6 2 8 9-4 16-6 1-24 36-28 17-11 1-6 5-4-3-6 4-24',
  ' 7-4 11-5 0-3-7 3-4-14-3-18 10-8 9-2 7 17 24 15 14 4 19-1 17-40 31-4-6 3-7-16-7-9-16-9-4-9 0 2',
  '-8-9 0-9 42 7 0 6 18 25 19 4 6 1 21 7 15-7 1-21-16-12-25-1-12-16-19-2 6-1-6 6-30-4-6 1-11-13',
  '-38-18 12-12-3 3-13-2-9-8-12 2-3-6-2-7-8-10-21-9 0-2 10-13-3-1 4-19 2 0 8-5 5-14 7-29 25 0 4',
  '-19 7-3 8 3 21-4 9 0 17-6 1-4 8 3 3-9 3-8 9-9-9-17-38-5-19-9-14-9-54-14 6-7-1-13-12 4-4-3-3-19',
  '-11-10-15-49 3-41-6-4-13-5-1-18 6-32-14-14-22-5 1-7-3-3 4-6-1 8 23 14 10-1 8 7 11 2-12 6 2-2',
  ' 12 4 6 22-1 24-23 0 15 4 7 19 6 11 13-13 19-7 2-1 13-11 3-3 7-10 3 0 4-29 8-2 8-26 9-9 7-31 7',
  '-6 6-15 1-9-26 0-16-17-27-18-18 0-13-6-11-10-6-6-13-18-25-5 0 3-14-10 19-15-23 17 38 16 22-2 8',
  ' 14 11 6 34 9 6 9 21 40 35 0 4-6 3 14 13 5 0 65-16-5 28-20 39-20 24-35 26-15 20-13 9-16 33 1 6',
  ' 6 3-2 17 13 23 3 39-13 20-21 9-26 22-1 7 9 16-1 20-29 16 3 5-7 26-40 40-24 11-32 0-25 9-17-7',
  '-5-15 3-2 0-7-30-46-9-50-4-4-13-27-8-9-2-14 9-32 11-15 1-13-8-15 3-6-13-36-31-39 10-42-4-6-5-2',
  '-4-9-26 5-16-20-24 2-39 14-26-5-29 9-15-5-34-25-5-5-3-11-16-20-18-13-1-14-9-11 11-14 4-20-2-20',
  '-8-9 1-9 7-8 3-10 9-8 7-18 18-17 9-1 21-18-2-13 5-14 24-15 10-17 37 6 37-14 38-1 10-4 21 2 11',
  '-5 7 2 0 5 9-2-5 5 3 7-1 9-7 5 2 5 6 0 6 7 37 8 5 9 34 11 10-7-3-8 3-4 14-6 14 2 3 4 17 3 3 3',
  ' 13 0 24 7 21-7 7 2 3 5 2-4 16 3 8-5 14-31 1-12-3-5 4-4-15-1-7 6-15 1-8-5-11-1-2 4-7 2-10-6-11',
  ' 0-13-15 5-8-6-5 11-9 15-1 4-7 19 1 24-9 17 0 31 11 21-1 12-5 1-5-2-6-48-26 7-2 8-8-5-4 14-7',
  '-41 10 0 6 15 2-2 4-24 7-6-2 2-4-10-3 11-6-3-2-16-2 0-4-10 1-11 16-8 1-2 12-9 11 4 10 9 3-2 2',
  '-12 1-12 8-3-6-12-1-12 2 7 6-5 1-6 0-5-5-2 2 8 11-4 2 10 8 0 5-9-2 3 5-6 1 4 9-7 0-8-4-6-15-17',
  '-20 1-14-35-18-8-7-3-9-6-1-3 4-3-3 2-5-8-1-8 3 0 8 3 5 25 21 8 0 3 3-3 2 26 13-2 4-14-6-5 6 8',
  ' 4-1 5-5 1-5 8-4 1 4-11-7-10-33-17-16-12-3-10-13-5-24 13-19-3-15 3-1 12-9 7-13 2-11 17 4 6-8',
  ' 11-7 2-7 7-23 0-10 8-5-1-6-9-24 0 1-14-7-4 7-21-2-18-4-4 14-7 61 3 5-6 2-20-18-16-15-4-1-7 13',
  '-2 17 3-3-12 9 5 23-8 3-8 22-7 9-15 24-6 10 2 7-5-7-15 0-10 4-6 21-6-3 8 6 4-12 10 2 9 11 2-1',
  ' 4 16-5 16 7 35-11 21 5 2-5 14-3-2-16 5-6 9-4 8 8 8 0 3-14-10-2-1-6 26-4 21 1 11-5-10-5-52 7',
  '-16-9 2-10-4-9 4-6 39-19-1-4-14-5-17 3-10 7 2 6-36 17-7 14 17 12-9 11-11 3-9 26-12-1-6 8-12 0',
  '-19-35-6-6-20 12-14 2-13-5-7-34 55-25 43-33 44-20 38-4 15-8 37-2 31 7-13 3 11 6 10-3 82 20 8 4',
  ' 0 7-11 5-16 3-52-6 16 7 1 15 21 6 1-5-6-5 7-3 24 6 8-3-6-7 23-10 18 4 6-7-8-6 5-6-7-6 28 3 5',
  ' 6-12 1 0 6 7 3 16-2 2-6 56-14 8 1-10 6 12 1 41-8 11 6 12-6-11-6 6-4 29 4 50 14 7-5-11-8-12-1',
  ' 4-4-6-11 18-9 7-9 34 0 2 6-10 8 7 3 3 7-2 14 11 6-24 21 11 1 15-6 12-10-6-5 4-7-11-1-2-5 8-10',
  '-13-8 18-7-2-7 5-1 5 6-4 10 11 1-5-7 17-4 21 0 18 5-9-8-1-10 63-3-8-6 12-6 57-7 3-2 35 1 22-5',
  ' 19 0 12-9 24-4 17 3-14 3zM491 -413l5 7 8 3-8 1-7 14 3 12 16 7 15 2 16-5 0-18-8-3 3-7-7 0 2-9',
  ' 10 3 8-4-10-11-8 2-1 8-3-17-12-3-10-15 10 1 0-7 17-1 2-9-2-7-18-1-35 14-10 10 9 9-1 7zM-1102 ',
  '-777l-19 3-14-3 8-4 28 1zM247 -779l-22 5-18-3 7-2-6-4 21-2 4 4zM-958 -781l-15 2-8-2-5-8 30 5zM',
  '-1001 -783l4 4-16-1-39-4 10-3-12-2-1-4 20 1 27 4zM1051 -783l-57 4 19-13 8-1 33 6zM183 -797l32',
  ' 7-25 4-5 8-9 2-5 8-12 0-21-6 9-3-15-3-20-9-8-8 28-3 5 3 14 0 4-3 15-1zM254 -804l20 3-15 6-29',
  ' 1-45-5-11-4 31-3zM511 -805l-35 5-11-2 6-4-23 0 35-2 2 3 15-4 15 2zM999 -789l-49-1-17-4-8-7-13',
  '-2 47-10 43 15zM-870 -797l12 4-32 10-18 1-21-1-11-5 1-3 8-3-30-3-6-5 14-7 10-1-4-2 23-1 13 6',
  ' 33 4zM-685 -831l48 2 19 3-1 2-58 9 22 0-40 9-17 8-57 5 14 1-7 2 8 5-44 13 19 2 0 2-27 6-89-3',
  '-1-5 18-2-5-7 33 4-13-7-17-2 26-6 3-3-14-4-4-6 35 2 16-4-58 0-18-4-22-10 61-8 23 4 8-6 31-2zM',
  '-271 -835l63 8-19 4-87 3 35-1 31 3 19-3 8 4-11 5 74-7 30 2 6 4-46 9-32 2 23 1-20 13 0 12 12 6',
  '-32 4 19 5 2 9-11 0 13 9-22 1 12 4-4 3-28 2 13 7 0 4-20-4-5 3 27 8 3 8-17 2-20-9 3 6-12 6 41 1',
  '-54 16-41 4-24 14-22 7-34 5-9 7 0 7-5 6-16 8 4 8-10 18-14 1-15-9-20 0-9-5-7-10-17-12-7-16-14-9',
  ' 4-7-7-4 10-12 15-3 6-12-26 6-12-3-1-7 4-5 30 2-26-9-18-2 11-9-26-21-13-4 0-4-27-6-72 0-29-9',
  ' 46-4-42-2-23-4 1-4 75-10 4-4-27-3 58-12-5-5 24-2 62-2 11 3 26-5 59 7-24-5 1-4 34-6 35 0 13-3',
  ' 35-1z',
].join('');

const MAP_RATIO = 2;
/** Tenths of a degree. Narrower views would show a blank map with no coast in it. */
const MIN_MAP_WIDTH = 340;
const LABEL_HEIGHT = 17;
/** More than a map of this size can fit. */
const MAX_LABELS = 80;

interface MapView {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface MapFrame {
  view: MapView;
  /** Moves a longitude to the copy of the world that the view is on. */
  shift: (lng: number) => number;
}

/** Fits every birthplace and every full route, so that the view holds still as years pass. */
function frameTrace(trace: AncestryTrace): MapFrame {
  const places = trace.nodes.flatMap(({ place }) => place ?? []);
  const arcs = trace.legs.map((leg) => greatCircleArc(leg.from, leg.to, leg.bow));
  const [west, east] = getExtent(arcs.flat().map(([lng]) => lng));
  const anchor = arcs.length > 0 ? (west + east) / 2 : (places[0]?.lng ?? 0);
  const shift = (lng: number) => lng + 360 * Math.round((anchor - lng) / 360);
  const points: LngLat[] = places.map((place) => [shift(place.lng), place.lat]);
  for (const arc of arcs) {
    const offset = shift(arc[arc.length >> 1][0]) - arc[arc.length >> 1][0];
    for (const [lng, lat] of arc) points.push([lng + offset, lat]);
  }
  if (points.length === 0) points.push([-30, 30]);
  const [left, right] = getExtent(points.map(([lng]) => lng * 10));
  const [top, bottom] = getExtent(points.map(([, lat]) => -lat * 10));
  const width = Math.min(3600, Math.max(MIN_MAP_WIDTH, (right - left) * 1.22, (bottom - top) * 1.35 * MAP_RATIO));
  const height = width / MAP_RATIO;
  return {
    view: { x: (left + right - width) / 2, y: (top + bottom - height) / 2, width, height },
    shift,
  };
}

function useElementWidth(ref: React.RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(360);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const overlaps = (a: Box, b: Box) =>
  a.left < b.left + b.width &&
  b.left < a.left + a.width &&
  a.top < b.top + b.height &&
  b.top < a.top + a.height;

/** Tries each side of every marker, and leaves out labels that fit on none of them. */
function placeLabels(
  markers: { key: string; label: string; x: number; y: number }[],
  width: number,
  height: number
): Map<string, Box> {
  const taken: Box[] = markers.map(({ x, y }) => ({ left: x - 5, top: y - 5, width: 10, height: 10 }));
  const placed = new Map<string, Box>();
  markers.slice(0, MAX_LABELS).forEach(({ key, label, x, y }, i) => {
    const size = { width: label.length * 6.9 + 4, height: LABEL_HEIGHT };
    const middle = y - LABEL_HEIGHT / 2;
    const centered = Math.max(2, Math.min(width - 2 - size.width, x - size.width / 2));
    const options: Box[] = [
      { ...size, left: x + 8, top: middle },
      { ...size, left: x - 8 - size.width, top: middle },
      { ...size, left: centered, top: y - 8 - LABEL_HEIGHT },
      { ...size, left: centered, top: y + 8 },
    ];
    const box = options.find(
      (option) =>
        option.left >= 2 &&
        option.top >= 2 &&
        option.left + option.width <= width - 2 &&
        option.top + option.height <= height - 2 &&
        !taken.some((other, j) => j !== i && overlaps(option, other))
    );
    if (!box) return;
    taken.push(box);
    placed.set(key, box);
  });
  return placed;
}

const MigrationMap: React.FC<{
  trace: AncestryTrace;
  year: number | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  isCompact: boolean;
}> = ({ trace, year, selectedId, onSelect, isCompact }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(boxRef);
  const height = width / MAP_RATIO;
  const { view, shift } = useMemo(() => frameTrace(trace), [trace]);
  const groups = useMemo(() => groupByBirthplace(trace, year), [trace, year]);
  const isSelectedLeg = (leg: MigrationLeg) => leg.parentId === selectedId || leg.childId === selectedId;

  const markers = groups.map((group) => ({
    ...group,
    label: shortPlace(group.place.label),
    x: ((shift(group.place.lng) * 10 - view.x) / view.width) * width,
    y: ((-group.place.lat * 10 - view.y) / view.height) * height,
    isSelected: group.people.some(({ individual }) => individual.id === selectedId),
  }));
  const labels = placeLabels(
    [...markers].sort((a, b) => Number(b.isSelected) - Number(a.isSelected)),
    width,
    height
  );

  const paths = useMemo(
    () =>
      trace.legs.flatMap((leg) => {
        const progress = legProgress(leg, year);
        if (progress === 0) return [];
        const middle = greatCircleArc(leg.from, leg.to, leg.bow, 0.5).pop()?.[0] ?? leg.from.lng;
        const offset = shift(middle) - middle;
        const d = greatCircleArc(leg.from, leg.to, leg.bow, progress)
          .map(([lng, lat], i) => `${i === 0 ? 'M' : 'L'}${((lng + offset) * 10).toFixed(1)} ${(-lat * 10).toFixed(1)}`)
          .join('');
        const isUncertain =
          leg.isBridged || [leg.from, leg.to].some((p) => p.isApproximate || p.precision !== 'town');
        return [{ leg, d, isUncertain }];
      }),
    [trace, year, shift]
  );
  // The oldest moves come first, so that nearer generations draw on top of them.
  const orderedPaths = [...paths]
    .reverse()
    .sort((a, b) => Number(isSelectedLeg(a.leg)) - Number(isSelectedLeg(b.leg)));

  return (
    <div
      ref={boxRef}
      className="relative mx-auto w-full overflow-hidden rounded-2xl border border-white/10 bg-[#050A14]"
      // On short phones, a narrower map leaves more room for the cards below it.
      style={{ aspectRatio: MAP_RATIO, maxWidth: isCompact ? `${25 * MAP_RATIO}dvh` : undefined }}
    >
      <svg
        viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label={`Map of ${formatCount(groups.length, 'birthplace')} and ${formatCount(paths.length, 'move')} between them`}
      >
        {[-3600, 0, 3600]
          .filter((x) => view.x < x + 1800 && view.x + view.width > x - 1800)
          .map((x) => (
            <path
              key={x}
              d={LAND_PATH}
              transform={`translate(${x} 0)`}
              fill="#1C2A44"
              stroke="#33466B"
              strokeWidth={0.8}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        {orderedPaths.map(({ leg, d, isUncertain }) => (
          <path
            key={leg.id}
            d={d}
            fill="none"
            stroke={generationColor(leg.generation)}
            strokeWidth={isSelectedLeg(leg) ? 3.5 : 2}
            strokeOpacity={selectedId === null || isSelectedLeg(leg) ? 0.95 : 0.4}
            strokeLinecap="round"
            strokeDasharray={isUncertain ? '4 5' : undefined}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>

      {/* Reversed, so that nearer generations stay on top where markers crowd together. */}
      {[...markers].reverse().map(({ key, place, people, x, y, isSelected }) => (
        <button
          key={key}
          type="button"
          title={`${place.label}: ${people.map((p) => p.individual.name).join(', ')}`}
          aria-label={`${place.label}, ${formatCount(people.length, 'person', 'people')} born here`}
          onClick={() => onSelect(people[0].individual.id)}
          className={`absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full ${isSelected ? 'z-10' : ''} ${FOCUS_RING}`}
          style={{ left: x, top: y }}
        >
          <span
            className={`rounded-full border-2 border-[#050A14] ${isSelected ? 'h-4 w-4 ring-2 ring-white' : 'h-3 w-3'}`}
            style={{ backgroundColor: generationColor(people[0].generation) }}
          />
        </button>
      ))}
      {markers.map(({ key, label }) => {
        const box = labels.get(key);
        return box ? (
          <span
            key={key}
            aria-hidden="true"
            className="pointer-events-none absolute whitespace-nowrap text-center font-sans text-[12.5px] font-semibold leading-[17px] text-[#FBF6E9]"
            style={{ ...box, textShadow: '0 0 3px #050A14, 0 0 3px #050A14, 0 1px 2px #050A14' }}
          >
            {label}
          </span>
        ) : null;
      })}
      {year !== null && (
        <span className="pointer-events-none absolute bottom-1.5 left-2 rounded-md bg-[#050A14]/80 px-1.5 font-sans text-[15px] font-bold tabular-nums text-[#F4C430]">
          {formatGedcomYear(year)}
        </span>
      )}
    </div>
  );
};

const MapCaption: React.FC<{ trace: AncestryTrace; year: number | null }> = ({ trace, year }) => {
  const located = trace.nodes.filter((node) => node.place);
  const born = located.filter((node) => isBornBy(node, year));
  if (year !== null && born.length === 0 && located.length > 0) {
    const [first] = [...located].sort((a, b) => (a.birthYear ?? 0) - (b.birthYear ?? 0));
    return (
      <p className="mt-1.5 font-sans text-[13px] leading-snug text-[#E8DFCA]/85">
        No ancestors yet in {formatGedcomYear(year)}. The first on the map is{' '}
        {first.individual.name}, born in {formatGedcomYear(first.birthYear ?? 0)}.
      </p>
    );
  }
  const last = trace.generationCount - 1;
  return (
    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 font-sans text-[13px] leading-snug text-[#E8DFCA]/85">
      <span>
        {year === null ? '' : `${born.length} of `}
        {formatCount(located.length, 'person', 'people')} on the map
      </span>
      {last > 0 && (
        <span className="flex items-center gap-1.5">
          Root
          <span
            aria-hidden="true"
            className="h-2 w-16 rounded-full"
            style={{
              background: `linear-gradient(90deg, ${Array.from({ length: last + 1 }, (_, g) => generationColor(g)).join()})`,
            }}
          />
          {formatCount(last, 'generation')} back
        </span>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Ancestor & migration cards                                                 */
/* -------------------------------------------------------------------------- */

function generationTitle(generation: number): string {
  if (generation === 0) return 'Root person';
  if (generation === 1) return 'Parents';
  if (generation === 2) return 'Grandparents';
  return generation === 3 ? 'Great-grandparents' : `${generation - 2}× great-grandparents`;
}

function lifeYears({ birth, baptism, death, burial }: GedcomIndividual): string {
  const from = birth?.date?.year ?? baptism?.date?.year;
  const to = death?.date?.year ?? burial?.date?.year;
  if (!from && !to) return 'No dates';
  return `${from ? formatGedcomYear(from) : '?'} – ${to ? formatGedcomYear(to) : ''}`.trim();
}

/** For example, `Born about 1560 in Toledo, Spain`. */
const EventLine: React.FC<{ tree: ParsedGedcomTree; verb: string; event: GedcomEvent }> = ({
  tree,
  verb,
  event,
}) => {
  const place = getEventPlace(tree, event);
  const isExact = place && !place.isApproximate && !place.isGuess;
  return (
    <span className="block break-words">
      {verb} {event.date?.display}
      {event.place && ` in ${isExact ? place.label : event.place}`}
      {event.place && !isExact && (
        <span className="text-[#F4C430]">
          {place
            ? place.isApproximate
              ? ` (mapped to ${place.label})`
              : ` (best guess: ${place.label})`
            : ' (not on the map)'}
        </span>
      )}
    </span>
  );
};

const Card: React.FC<{
  color: string;
  isSelected: boolean;
  isFaded: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ color, isSelected, isFaded, onClick, children }) => (
  <button
    type="button"
    aria-pressed={isSelected}
    onClick={onClick}
    className={`flex w-full min-w-0 gap-3 rounded-xl border px-3 py-2.5 text-left font-sans text-[13.5px] leading-snug text-[#E8DFCA]/85 transition ${FOCUS_RING} ${
      isSelected
        ? 'border-[#5CE1E6]/80 bg-[#5CE1E6]/10'
        : 'border-white/10 bg-white/[0.03] hover:border-white/30'
    } ${isFaded ? 'opacity-50' : ''}`}
  >
    <span
      aria-hidden="true"
      className="mt-1 h-3 w-3 shrink-0 rounded-full"
      style={{ backgroundColor: color }}
    />
    <span className="min-w-0 flex-1">{children}</span>
  </button>
);

const CardName: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="block break-words text-[15px] font-semibold text-[#FBF6E9]">{children}</span>
);

const AncestorCard: React.FC<{
  tree: ParsedGedcomTree;
  node: AncestorNode;
  year: number | null;
  isSelected: boolean;
  onSelect: () => void;
}> = ({ tree, node, year, isSelected, onSelect }) => {
  const { individual, birthYear, isYearEstimated } = node;
  const { birth, baptism, death } = individual;
  return (
    <Card
      color={generationColor(node.generation)}
      isSelected={isSelected}
      isFaded={!isBornBy(node, year)}
      onClick={onSelect}
    >
      <CardName>{individual.name}</CardName>
      <span className="block text-[#5CE1E6]">{describeRelationship(node)}</span>
      {birth && <EventLine tree={tree} verb="Born" event={birth} />}
      {!birth?.place && baptism && <EventLine tree={tree} verb="Baptized" event={baptism} />}
      {isYearEstimated && birthYear !== null && (
        <span className="block">Born around {formatGedcomYear(birthYear)}, estimated from relatives</span>
      )}
      {!birth?.place && !baptism?.place && <span className="block">No birthplace in the file</span>}
      {death && (death.date || death.place) && <EventLine tree={tree} verb="Died" event={death} />}
    </Card>
  );
};

function moveTiming({ timing, departYear, arriveYear }: MigrationLeg): string {
  if (timing === 'record' && arriveYear !== null) {
    return `By ${formatGedcomYear(arriveYear)}, from a dated record`;
  }
  if (departYear !== null && arriveYear !== null && departYear < arriveYear) {
    return `Between ${formatGedcomYear(departYear)} and ${formatGedcomYear(arriveYear)}, from birth dates`;
  }
  return 'Date unknown';
}

const MoveCard: React.FC<{
  tree: ParsedGedcomTree;
  leg: MigrationLeg;
  year: number | null;
  isSelected: boolean;
  onSelect: () => void;
}> = ({ tree, leg, year, isSelected, onSelect }) => {
  const nameOf = (id: string) => tree.individuals.get(id)?.name ?? 'Unknown name';
  const km = Math.round(leg.distanceKm);
  return (
    <Card
      color={generationColor(leg.generation)}
      isSelected={isSelected}
      isFaded={legProgress(leg, year) === 0}
      onClick={onSelect}
    >
      <CardName>
        {leg.from.label} → {leg.to.label}
      </CardName>
      <span className="block break-words">
        {nameOf(leg.parentId)}, {leg.isBridged ? 'ancestor' : 'parent'} of {nameOf(leg.childId)}
      </span>
      <span className="block text-[#5CE1E6]">
        {moveTiming(leg)} · {`${km.toLocaleString('en-US')}\u00a0km`}
      </span>
    </Card>
  );
};

type CardView = 'ancestors' | 'moves';

const CardList: React.FC<{
  tree: ParsedGedcomTree;
  trace: AncestryTrace;
  year: number | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
}> = ({ tree, trace, year, selectedId, onSelect }) => {
  const [view, setView] = useState<CardView>('ancestors');
  const [limit, setLimit] = useState(PAGE_SIZE);
  useEffect(() => setLimit(PAGE_SIZE), [trace, view]);

  const views: { id: CardView; label: string; count: number }[] = [
    { id: 'ancestors', label: 'Pedigree', count: trace.nodes.length },
    { id: 'moves', label: 'Migrations', count: trace.legs.length },
  ];
  const total = view === 'ancestors' ? trace.nodes.length : trace.legs.length;

  return (
    <section aria-label="Ancestors and migrations" className="space-y-3">
      <div role="group" aria-label="Choose a list" className="grid grid-cols-2 gap-1 rounded-xl bg-white/[0.05] p-1">
        {views.map(({ id, label, count }) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            onClick={() => setView(id)}
            className={`min-h-[44px] rounded-lg px-2 font-sans text-[14px] font-semibold transition ${FOCUS_RING} ${
              view === id ? 'bg-[#5CE1E6]/15 text-[#CFF6F8]' : 'text-[#E8DFCA]/75 hover:text-white'
            }`}
          >
            {label} ({count.toLocaleString('en-US')})
          </button>
        ))}
      </div>

      {view === 'ancestors' && (
        <div className="grid gap-2 md:grid-cols-2">
          {trace.nodes.slice(0, limit).map((node, i, nodes) => (
            <React.Fragment key={node.individual.id}>
              {node.generation !== nodes[i - 1]?.generation && (
                <h3 className="mt-2 font-serif text-[16px] font-semibold text-[#F4C430] md:col-span-2">
                  {generationTitle(node.generation)}
                </h3>
              )}
              <AncestorCard
                tree={tree}
                node={node}
                year={year}
                isSelected={node.individual.id === selectedId}
                onSelect={() => onSelect(node.individual.id)}
              />
            </React.Fragment>
          ))}
        </div>
      )}
      {view === 'moves' &&
        (total === 0 ? (
          <p className="font-sans text-[14px] leading-relaxed text-[#E8DFCA]/85">
            Every ancestor with a known birthplace was born in the same place.
          </p>
        ) : (
          <div className="grid gap-2 md:grid-cols-2">
            {trace.legs.slice(0, limit).map((leg) => (
              <MoveCard
                key={leg.id}
                tree={tree}
                leg={leg}
                year={year}
                isSelected={leg.parentId === selectedId}
                onSelect={() => onSelect(leg.parentId)}
              />
            ))}
          </div>
        ))}
      {total > limit && (
        <button type="button" onClick={() => setLimit(limit + PAGE_SIZE)} className={`${SECONDARY_BUTTON} w-full`}>
          Show more ({(total - limit).toLocaleString('en-US')} left)
        </button>
      )}
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* Controls                                                                   */
/* -------------------------------------------------------------------------- */

const Stats: React.FC<{ tree: ParsedGedcomTree }> = ({ tree }) => {
  const summary = useMemo(() => summarizeGedcomTree(tree), [tree]);
  const { earliestYear, latestYear } = summary;
  const items = [
    ['People', summary.individualCount.toLocaleString('en-US')],
    ['Families', summary.familyCount.toLocaleString('en-US')],
    [
      'Years',
      earliestYear === null || latestYear === null
        ? 'None'
        : `${formatGedcomYear(earliestYear)}–${formatGedcomYear(latestYear)}`,
    ],
    ['Places mapped', `${summary.locatedPlaceCount.toLocaleString('en-US')} of ${summary.placeCount.toLocaleString('en-US')}`],
  ];
  return (
    <dl className="grid grid-cols-2 gap-2">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0 rounded-xl bg-white/[0.045] px-3 py-2 font-sans">
          <dt className="text-[13px] text-[#E8DFCA]/75">{label}</dt>
          <dd className="break-words text-[17px] font-semibold leading-snug text-[#FBF6E9]">{value}</dd>
        </div>
      ))}
    </dl>
  );
};

const RootPicker: React.FC<{
  tree: ParsedGedcomTree;
  rootId: string;
  onChange: (id: string) => void;
}> = ({ tree, rootId, onChange }) => {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const deferredQuery = useDeferredValue(query);

  const people = useMemo(
    () =>
      isOpen
        ? [...tree.individuals.values()].map((person) => ({
            person,
            text: `${foldPlaceName(person.name)} ${lifeYears(person)}`,
          }))
        : [],
    [tree, isOpen]
  );
  const { results, total } = useMemo(() => {
    const words = foldPlaceName(deferredQuery).split(' ');
    const matches = people.filter(({ text }) => words.every((word) => text.includes(word)));
    return { results: matches.slice(0, MAX_PICKER_RESULTS), total: matches.length };
  }, [people, deferredQuery]);

  const close = () => {
    setIsOpen(false);
    setQuery('');
    setActiveIndex(0);
  };
  const choose = (personId: string) => {
    onChange(personId);
    close();
    inputRef.current?.blur();
  };
  const moveTo = (index: number) => {
    const next = Math.max(0, Math.min(results.length - 1, index));
    setActiveIndex(next);
    document.getElementById(`${id}-option-${next}`)?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <div
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <label htmlFor={`${id}-input`} className="mb-1 block font-sans text-[13px] font-semibold text-[#E8DFCA]/80">
        Root person
      </label>
      <input
        ref={inputRef}
        id={`${id}-input`}
        type="text"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={isOpen && results.length > 0 ? `${id}-option-${activeIndex}` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder="Search by name or year"
        value={isOpen ? query : (tree.individuals.get(rootId)?.name ?? '')}
        onFocus={() => setIsOpen(true)}
        onClick={() => setIsOpen(true)}
        onChange={(e) => {
          setIsOpen(true);
          setQuery(e.target.value);
          setActiveIndex(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') moveTo(activeIndex + 1);
          else if (e.key === 'ArrowUp') moveTo(activeIndex - 1);
          else if (e.key === 'Enter' && results[activeIndex]) choose(results[activeIndex].person.id);
          else if (e.key === 'Escape' && isOpen) {
            // The first press closes the list, and the next one closes the panel.
            e.stopPropagation();
            close();
          } else return;
          e.preventDefault();
        }}
        className={`${FIELD} truncate`}
      />
      {isOpen && (
        <div className="mt-1.5 overflow-hidden rounded-xl border border-white/20 bg-[#101B30]">
          <ul
            id={`${id}-list`}
            role="listbox"
            aria-label="People in the file"
            className="max-h-[248px] overflow-y-auto overscroll-contain p-1"
          >
            {results.map(({ person }, i) => (
              <li
                key={person.id}
                id={`${id}-option-${i}`}
                role="option"
                aria-selected={person.id === rootId}
                // Keeps the focus in the field, so that the list is still there for the click.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(person.id)}
                className={`flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 font-sans text-[14.5px] leading-snug hover:bg-white/10 ${
                  i === activeIndex ? 'bg-white/10' : ''
                } ${person.id === rootId ? 'text-[#F4C430]' : 'text-[#F5EFE0]'}`}
              >
                <span className="min-w-0 break-words">{person.name}</span>
                <span className="shrink-0 text-[13px] tabular-nums text-[#E8DFCA]/75">{lifeYears(person)}</span>
              </li>
            ))}
          </ul>
          {(total === 0 || total > results.length) && (
            <p className="border-t border-white/10 px-3 py-2 font-sans text-[13px] text-[#E8DFCA]/80">
              {total === 0
                ? 'No one in the file matches.'
                : `Showing ${results.length} of ${total.toLocaleString('en-US')} people. Type a name to narrow the list.`}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

const GenerationSelect: React.FC<{
  depth: number;
  value: number;
  onChange: (generations: number) => void;
}> = ({ depth, value, onChange }) => {
  const choices = Array.from({ length: Math.max(0, Math.min(depth, 13) - 2) }, (_, i) => i + 2);
  return (
    <label className="block font-sans text-[13px] font-semibold text-[#E8DFCA]/80">
      Generations
      <select
        value={value >= depth ? ALL_GENERATIONS : value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`${FIELD} mt-1`}
      >
        {choices.map((count) => (
          <option key={count} value={count}>
            {count} generations
          </option>
        ))}
        <option value={ALL_GENERATIONS}>{depth === 1 ? '1 generation' : `All ${depth} generations`}</option>
      </select>
    </label>
  );
};

const TimelineToggle: React.FC<{
  trace: AncestryTrace;
  isOn: boolean;
  onToggle: () => void;
  selectedYear: number | undefined;
  onSelectYear?: (year: number) => void;
}> = ({ trace, isOn, onToggle, selectedYear, onSelectYear }) => {
  const years = trace.nodes.flatMap(({ birthYear }) => birthYear ?? []);
  const [first, last] = getExtent(years);
  if (selectedYear === undefined || years.length === 0) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5">
      <button
        type="button"
        role="switch"
        aria-checked={isOn}
        onClick={onToggle}
        className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg text-left font-sans text-[14px] font-semibold leading-snug text-[#F5EFE0] ${FOCUS_RING}`}
      >
        <span className="min-w-0">⏳ Animate with Atlas Timeline Year</span>
        <span
          aria-hidden="true"
          className={`relative h-6 w-11 shrink-0 rounded-full transition ${isOn ? 'bg-[#34D399]' : 'bg-white/20'}`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${isOn ? 'left-[22px]' : 'left-0.5'}`}
          />
        </span>
      </button>
      {isOn && onSelectYear && (
        <label className="flex min-h-[44px] items-center gap-3 pb-1 font-sans text-[14px] font-semibold tabular-nums text-[#F4C430]">
          <span className="sr-only">Timeline year</span>
          <input
            type="range"
            min={first - 1}
            max={last}
            value={Math.max(first - 1, Math.min(last, selectedYear))}
            // There is no year 0.
            onChange={(e) => onSelectYear(Number(e.target.value) || 1)}
            className="h-6 min-w-0 flex-1 accent-[#F4C430]"
          />
          {formatGedcomYear(selectedYear)}
        </label>
      )}
      {isOn && !onSelectYear && (
        <p className="pb-2 font-sans text-[13px] leading-snug text-[#E8DFCA]/80">
          Showing {formatGedcomYear(selectedYear)}. Close the panel and move the timeline to change the year.
        </p>
      )}
    </div>
  );
};

type LookupState =
  | { status: 'idle' }
  | { status: 'running'; done: number; total: number }
  | { status: 'finished'; message: string };

const PlaceLookup: React.FC<{
  tree: ParsedGedcomTree;
  trace: AncestryTrace;
  onChangeTree: (tree: ParsedGedcomTree) => void;
}> = ({ tree, trace, onChangeTree }) => {
  const [state, setState] = useState<LookupState>({ status: 'idle' });
  const controllerRef = useRef<AbortController | null>(null);
  useEffect(() => () => controllerRef.current?.abort(), []);

  // Only places that affect this map. The rest of the file doesn't need a lookup.
  const unmatched = useMemo(() => {
    const events = trace.nodes.flatMap(({ individual }) => [
      individual.birth?.place ? individual.birth : individual.baptism,
      ...individual.immigrations,
    ]);
    return listUnmatchedPlaces(tree, events.flatMap((event) => event?.place ?? []));
  }, [tree, trace]);

  const lookUp = async () => {
    const controller = new AbortController();
    controllerRef.current = controller;
    let progress = { done: 0, total: unmatched.length };
    setState({ status: 'running', ...progress });
    try {
      const found = await resolveUnmatchedPlacesViaWikidata(
        unmatched.map(({ place }) => place),
        controller.signal,
        (done, total) => {
          progress = { done, total };
          setState({ status: 'running', done, total });
        }
      );
      if (controller.signal.aborted) return;
      const isComplete = progress.done === progress.total;
      setState({
        status: 'finished',
        message: `Found ${found.size} of ${formatCount(unmatched.length, 'place')}.${
          isComplete ? '' : ' Wikidata stopped answering partway. Wait a minute, then try again.'
        }`,
      });
      if (found.size > 0) onChangeTree(withResolvedPlaces(tree, found));
    } catch (error) {
      if (controller.signal.aborted) return;
      const isOffline = error instanceof TypeError;
      setState({
        status: 'finished',
        message: isOffline
          ? 'Couldn’t reach Wikidata. Check your connection, then try again.'
          : error instanceof Error
            ? error.message
            : 'The lookup failed.',
      });
    }
  };

  if (unmatched.length === 0 && state.status !== 'finished') return null;
  return (
    <section aria-label="Places without an exact match" className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 font-sans text-[13.5px] leading-relaxed text-[#E8DFCA]/90">
      {state.status === 'finished' && <p role="status">{state.message}</p>}
      {unmatched.length > 0 && (
        <>
          <p>
            {formatCount(unmatched.length, 'birthplace or arrival place', 'birthplaces and arrival places')}{' '}
            {unmatched.length === 1 ? 'isn’t' : 'aren’t'} in the built-in gazetteer.
          </p>
          <details>
            <summary className={`min-h-[44px] cursor-pointer content-center rounded-lg font-semibold text-[#5CE1E6] ${FOCUS_RING}`}>
              See what a lookup sends
            </summary>
            <p className="mb-1.5">
              Only this text goes to wikidata.org. People, dates, and the file stay on this device.
            </p>
            <ul className="max-h-[180px] list-disc space-y-0.5 overflow-y-auto pl-5">
              {[...new Set(unmatched.map(({ query }) => query))].map((query) => (
                <li key={query} className="break-words">
                  {query}
                </li>
              ))}
            </ul>
          </details>
          {state.status === 'running' ? (
            <button
              type="button"
              onClick={() => {
                controllerRef.current?.abort();
                setState({ status: 'idle' });
              }}
              className={`${SECONDARY_BUTTON} w-full tabular-nums`}
            >
              Looking up {state.done} of {state.total}. Cancel
            </button>
          ) : (
            <button type="button" onClick={lookUp} className={`${SECONDARY_BUTTON} w-full`}>
              🌐 Geocode remaining towns via Wikidata
            </button>
          )}
        </>
      )}
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* Import screen                                                              */
/* -------------------------------------------------------------------------- */

const PrivacyBadge: React.FC = () => (
  <p className="rounded-xl border border-[#34D399]/40 bg-[#34D399]/10 px-3 py-2 font-sans text-[13.5px] font-semibold leading-snug text-[#A7F3D0]">
    🔒 100% Private In-Browser — Your file never leaves your device
  </p>
);

const ImportScreen: React.FC<{
  isReading: boolean;
  isDragging: boolean;
  error: string | null;
  onPickFile: () => void;
  onLoadSample: () => void;
}> = ({ isReading, isDragging, error, onPickFile, onLoadSample }) => (
  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
    <div className="mx-auto max-w-[640px] space-y-4 px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-3 md:py-7">
      <p className="font-sans text-[15px] leading-relaxed text-[#E8DFCA]/95">
        Open a GEDCOM file to see where your ancestors were born and how each generation moved.
      </p>
      <PrivacyBadge />
      {error && (
        <p role="alert" className="rounded-xl border border-[#F87171]/50 bg-[#F87171]/10 px-3 py-2 font-sans text-[14px] leading-relaxed text-[#FECACA]">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={isReading}
        onClick={onPickFile}
        className={`flex min-h-[170px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-6 text-center font-sans transition ${FOCUS_RING} ${
          isDragging
            ? 'border-[#5CE1E6] bg-[#5CE1E6]/15'
            : 'border-[#F4C430]/50 bg-[#F4C430]/[0.05] hover:border-[#F4C430] hover:bg-[#F4C430]/10'
        }`}
      >
        <span className="text-[17px] font-semibold text-[#FBF6E9]">
          {isReading ? 'Reading the file…' : isDragging ? 'Drop the file to open it' : 'Choose a .ged file'}
        </span>
        <span className="text-[14px] text-[#E8DFCA]/80">
          {isReading ? 'Large trees can take a few seconds.' : 'Or drag one here.'}
        </span>
      </button>
      <button type="button" disabled={isReading} onClick={onLoadSample} className={`${SECONDARY_BUTTON} w-full`}>
        ✨ Load Sample Atlantic & New Mexico Family Tree
      </button>
      <section className="space-y-2 pt-1 font-sans text-[14px] leading-relaxed text-[#E8DFCA]/85">
        <h3 className="font-serif text-[16px] font-semibold text-[#F4C430]">Where to get a GEDCOM file</h3>
        <p>
          Ancestry, MyHeritage, WikiTree, MacFamilyTree, and Gramps can each export a tree as GEDCOM.
          FamilySearch has no export of its own, so use a program that syncs with it, such as RootsMagic.
        </p>
        <p>
          The file isn’t saved anywhere. When you reload the page, the atlas forgets it. The globe still
          loads background map tiles for the areas that you look at.
        </p>
      </section>
    </div>
  </div>
);

/** Articles on the real events behind the invented sample family. */
const SAMPLE_READING: [slug: string, label: string][] = [
  ['Converso', 'Conversos'],
  ['Safed', 'Safed'],
  ['Nueva_Galicia', 'Nueva Galicia'],
  ['Juan_Páez_Hurtado', 'Juan Páez Hurtado'],
  ['Santa_Fe_de_Nuevo_México', 'Colonial New Mexico'],
  ['1900_Galveston_hurricane', 'The Galveston hurricane of 1900'],
];

/* -------------------------------------------------------------------------- */
/* Panel                                                                      */
/* -------------------------------------------------------------------------- */

interface LoadedFile {
  name: string;
  tree: ParsedGedcomTree;
  isSample: boolean;
}

function parseFile(name: string, buffer: ArrayBuffer): ParsedGedcomTree {
  const [a, b] = new Uint8Array(buffer);
  if ((a === 0x50 && b === 0x4b) || (a === 0x1f && b === 0x8b)) {
    throw new Error(`${name} is a compressed file. Unzip it, then open the .ged file inside.`);
  }
  const tree = parseGedcomText(decodeGedcomBytes(buffer));
  if (tree.individuals.size === 0) {
    throw new Error(`${name} has no people in it that this importer can read. Check that it’s a GEDCOM export.`);
  }
  return tree;
}

export const PersonalGedcomPanel: React.FC<PersonalGedcomPanelProps> = ({
  isOpen,
  onClose,
  selectedYear,
  onSelectYear,
  isOnGlobe,
  onPlotOnGlobe,
  onOpenWikiSlug,
}) => {
  // This state outlives the dialog, so that the tree is still there when it reopens.
  const [file, setFile] = useState<LoadedFile | null>(null);
  const [rootId, setRootId] = useState('');
  const [maxGenerations, setMaxGenerations] = useState(DEFAULT_MAX_GENERATIONS);
  const [isAnimated, setIsAnimated] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latestReadRef = useRef(0);

  const tree = file?.tree ?? null;
  const year = isAnimated ? (selectedYear ?? null) : null;
  const trace = useMemo(
    () => (tree ? traceAncestry(tree, rootId, maxGenerations) : null),
    [tree, rootId, maxGenerations]
  );
  const overlay = useMemo(
    () => (tree ? buildPersonalGedcomGlobeGeoJSON(tree, rootId, { maxGenerations, upToYear: year }) : null),
    [tree, rootId, maxGenerations, year]
  );

  // Keeps the globe in step with the timeline and the settings, also while the dialog is closed.
  const sentOverlayRef = useRef<CustomOverlayGeoJSON | null>(null);
  const onPlotRef = useRef(onPlotOnGlobe);
  onPlotRef.current = onPlotOnGlobe;
  useEffect(() => {
    if (!isOnGlobe || !overlay || sentOverlayRef.current === overlay) return;
    sentOverlayRef.current = overlay;
    onPlotRef.current(overlay);
  }, [isOnGlobe, overlay]);

  const load = async (name: string, isSample: boolean, read: () => Promise<ParsedGedcomTree>) => {
    const readId = ++latestReadRef.current;
    setIsReading(true);
    setError(null);
    try {
      const loaded = await read();
      if (readId !== latestReadRef.current) return;
      setFile({ name, tree: loaded, isSample });
      setRootId(loaded.suggestedRootId ?? '');
      setMaxGenerations(DEFAULT_MAX_GENERATIONS);
      setSelectedId(null);
    } catch (cause) {
      if (readId !== latestReadRef.current) return;
      setError(cause instanceof Error ? cause.message : `Couldn’t read ${name}.`);
    }
    setIsReading(false);
  };
  const openFile = (picked: File) =>
    load(picked.name, false, async () => {
      const buffer = await picked.arrayBuffer();
      // Parsing blocks the page, so let the "Reading" message paint first.
      await new Promise((resolve) => setTimeout(resolve, 40));
      return parseFile(picked.name, buffer);
    });
  const openSample = () =>
    load('Sample family tree', true, async () => parseGedcomText(SAMPLE_ATLANTIC_NEW_MEXICO_GEDCOM));
  const forgetFile = () => {
    latestReadRef.current += 1;
    sentOverlayRef.current = null;
    if (isOnGlobe) onPlotOnGlobe(null);
    setFile(null);
    setSelectedId(null);
    setError(null);
  };

  if (!isOpen) return null;

  const plot = () => {
    if (!overlay || !trace) return;
    const camera = getAncestryCamera(trace, Math.min(window.innerWidth, window.innerHeight));
    sentOverlayRef.current = overlay;
    onPlotOnGlobe(overlay, camera ?? undefined);
    onClose();
  };

  return createPortal(
    <PanelShell onClose={onClose} onDropFile={openFile}>
      {({ isDragging, pickFile, isDesktop }) => {
        if (!file || !trace || !tree) {
          return (
            <ImportScreen
              isReading={isReading}
              isDragging={isDragging}
              error={error}
              onPickFile={pickFile}
              onLoadSample={openSample}
            />
          );
        }
        const depth = traceAncestry(tree, rootId, ALL_GENERATIONS).generationCount;
        const hasPlaces = trace.nodes.some(({ place }) => place);

        const map = (
          <>
            <MigrationMap
              trace={trace}
              year={year}
              selectedId={selectedId}
              onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
              isCompact={!isDesktop}
            />
            <MapCaption trace={trace} year={year} />
          </>
        );
        const controls = (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <p className="min-w-0 flex-1 truncate font-sans text-[15px] font-semibold text-[#FBF6E9]" title={file.name}>
                {isReading ? 'Reading the file…' : file.name}
              </p>
              <button type="button" onClick={pickFile} className={SECONDARY_BUTTON}>
                Replace
              </button>
              <button type="button" onClick={forgetFile} className={SECONDARY_BUTTON}>
                Remove
              </button>
            </div>
            {error && (
              <p role="alert" className="rounded-xl border border-[#F87171]/50 bg-[#F87171]/10 px-3 py-2 font-sans text-[14px] leading-relaxed text-[#FECACA]">
                {error}
              </p>
            )}
            <PrivacyBadge />
            <Stats tree={tree} />
            {tree.warnings.map((warning) => (
              <p key={warning} className="font-sans text-[13.5px] leading-relaxed text-[#F4C430]">
                {warning}
              </p>
            ))}
            <RootPicker
              tree={tree}
              rootId={rootId}
              onChange={(id) => {
                setRootId(id);
                setSelectedId(null);
              }}
            />
            <GenerationSelect depth={depth} value={maxGenerations} onChange={setMaxGenerations} />
            <TimelineToggle
              trace={trace}
              isOn={isAnimated}
              onToggle={() => setIsAnimated(!isAnimated)}
              selectedYear={selectedYear}
              onSelectYear={onSelectYear}
            />
            <PlaceLookup
              key={`${file.name}|${rootId}`}
              tree={tree}
              trace={trace}
              onChangeTree={(next) => setFile({ ...file, tree: next })}
            />
            {file.isSample && (
              <p className="font-sans text-[13.5px] leading-relaxed text-[#E8DFCA]/85">
                This family is invented, but its moves follow real ones. Read about{' '}
                {SAMPLE_READING.map(([slug, label], i) => (
                  <React.Fragment key={slug}>
                    {i > 0 && (i === SAMPLE_READING.length - 1 ? ', and ' : ', ')}
                    <WikiInlineLink slug={slug} title={slug.replace(/_/g, ' ')} onOpenWikiSlug={onOpenWikiSlug}>
                      {label}
                    </WikiInlineLink>
                  </React.Fragment>
                ))}
                .
              </p>
            )}
          </div>
        );
        const cards = (
          <CardList
            tree={tree}
            trace={trace}
            year={year}
            selectedId={selectedId}
            onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
          />
        );
        const actions = (
          <div className="shrink-0 space-y-2 border-t border-white/10 bg-[#070D19] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
            {!hasPlaces && (
              <p className="font-sans text-[13.5px] leading-snug text-[#F4C430]">
                No birthplace in this line has a position. Choose another root person.
              </p>
            )}
            <button type="button" disabled={!hasPlaces} onClick={plot} className={PRIMARY_BUTTON}>
              🌍 Plot My Family Migrations on 3D Globe
            </button>
            {isOnGlobe && (
              <button type="button" onClick={() => onPlotOnGlobe(null)} className={`${SECONDARY_BUTTON} w-full`}>
                Remove from the globe
              </button>
            )}
          </div>
        );

        return isDesktop ? (
          <div className="flex min-h-0 flex-1">
            <div className="flex w-[370px] shrink-0 flex-col border-r border-white/10">
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{controls}</div>
              {actions}
            </div>
            <div className="min-w-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pb-8 pt-4">
              <div>{map}</div>
              {cards}
            </div>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-4 pb-6">
              {/* A sticky box can't leave its parent, so it sits directly in the scrolling column.
                  Short landscape screens have no room to pin it. */}
              <div className="sticky top-0 z-20 -mx-4 border-b border-white/10 bg-[#070D19] px-4 py-2 [@media(max-height:500px)]:static">
                {map}
              </div>
              <div className="space-y-5 pt-3">
                {controls}
                {cards}
              </div>
            </div>
            {actions}
          </>
        );
      }}
    </PanelShell>,
    document.body
  );
};

const PanelShell: React.FC<{
  onClose: () => void;
  onDropFile: (file: File) => void;
  children: (state: { isDragging: boolean; pickFile: () => void; isDesktop: boolean }) => React.ReactNode;
}> = ({ onClose, onDropFile, children }) => {
  const id = useId();
  const isDesktop = useIsDesktop();
  const { panelStyle, dragHandleProps } = useDraggableWindow();
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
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

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-5"
      // Without these handlers, a dropped file would replace the whole atlas.
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const [dropped] = e.dataTransfer.files;
        if (dropped) onDropFile(dropped);
      }}
    >
      <button
        type="button"
        aria-label="Close the family tree"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/60"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        tabIndex={-1}
        data-draggable-panel
        onKeyDown={(e) => {
          // The timeline steps through chapters on arrow keys pressed on window.
          if (e.key.startsWith('Arrow')) e.stopPropagation();
        }}
        className="relative flex h-[100dvh] w-full max-w-[1200px] flex-col overflow-hidden border-[#F4C430]/40 bg-[#070D19] text-[#E8DFCA] shadow-[0_24px_64px_rgba(0,0,0,0.85)] outline-none md:h-[min(900px,calc(100dvh-40px))] md:rounded-2xl md:border"
        style={isDesktop ? panelStyle : undefined}
      >
        <header
          {...(isDesktop ? dragHandleProps : {})}
          className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:cursor-grab md:pt-3"
        >
          <h2
            id={`${id}-title`}
            className="min-w-0 flex-1 truncate font-serif text-[19px] font-semibold tracking-wide text-[#FBF6E9] md:text-[22px]"
          >
            My family tree
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/[0.04] font-sans text-[16px] text-[#E8DFCA] transition hover:border-[#F4C430]/60 hover:text-[#F4C430] md:h-9 md:w-9 ${FOCUS_RING}`}
          >
            ✕
          </button>
        </header>
        {/* No `accept` filter: iOS doesn't know the .ged type and would gray the files out. */}
        <input
          ref={inputRef}
          type="file"
          aria-label="GEDCOM file"
          tabIndex={-1}
          className="hidden"
          onChange={(e) => {
            const picked = e.target.files?.[0];
            // Lets the reader pick the same file again.
            e.target.value = '';
            if (picked) onDropFile(picked);
          }}
        />
        {children({ isDragging, pickFile: () => inputRef.current?.click(), isDesktop })}
      </div>
    </div>
  );
};

export default PersonalGedcomPanel;
