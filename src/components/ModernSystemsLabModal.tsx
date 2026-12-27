import React, { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useDraggableWindow } from '../hooks/useDraggableWindow';
import { OpenWikiSlug, WikiInlineLink, WikiRichText, wikiArticleUrl } from '../utils/wikiAutoLinker';
import {
  AttentionArcsCanvas,
  AttentionHeadId,
  AttentionMatrixCanvas,
  KEY_DIMENSION,
  NETWORK_TOPOLOGIES,
  NetworkLabCanvas,
  NetworkSimulation,
  NetworkSnapshot,
  NetworkTopologyId,
  PACKET_COLORS,
  ReadingOrderCanvas,
  SPACE_MISSIONS,
  SpaceLabCanvas,
  SpaceMissionId,
  SpaceView,
  TEACHING_SENTENCES,
  computeAttention,
  nextWordScores,
  planFlight,
  prefersReducedMotion,
  softmax,
  splitMessage,
} from './ModernSystemsCanvases';

export type ActiveScienceLabTab = 'space' | 'internet' | 'ai';

export interface ModernSystemsLabModalProps {
  isOpen: boolean;
  initialTab?: ActiveScienceLabTab;
  onClose: () => void;
  onSelectChapterId?: (chapterId: string) => void;
  onOpenWikiSlug: (slug: string, title?: string) => void;
}

const TABS: { id: ActiveScienceLabTab; icon: string; label: string; shortLabel: string }[] = [
  { id: 'space', icon: '🚀', label: 'Orbits and Moon shots', shortLabel: 'Space' },
  { id: 'internet', icon: '🌐', label: 'Packets and cables', shortLabel: 'Internet' },
  { id: 'ai', icon: '🧠', label: 'Attention and scaling', shortLabel: 'AI' },
];

const DESKTOP_QUERY = '(min-width: 768px)';
const subscribeDesktop = (listener: () => void) => {
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
};
const useIsDesktop = () =>
  useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true
  );

/* ==========================================================================
 * SHARED PIECES
 * ======================================================================== */

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6]';
const CARD = 'rounded-2xl border border-white/10 bg-white/[0.035]';
const QUIET_BUTTON = `inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.05] px-3.5 font-sans text-[14px] font-semibold text-[#E8DFCA] transition hover:border-white/35 hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-40 md:min-h-[38px] ${FOCUS_RING}`;
const PRIMARY_BUTTON = `inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#F4C430] px-5 font-sans text-[14.5px] font-bold text-[#0A101C] shadow-[0_6px_22px_rgba(244,196,48,0.25)] transition hover:bg-[#FFD75E] disabled:opacity-50 ${FOCUS_RING}`;

/** The site's display font has no lowercase letters, which formulas need. */
const FORMULA = "font-['Georgia',serif] text-[#F4C430]";

/** Pins the stage to the top of the scroll area and covers the text that passes under it. */
const PINNED_STAGE =
  "sticky top-0 z-20 -mx-3 border-b border-white/10 bg-[#080E1A]/95 px-3 py-2 backdrop-blur-md after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-3 after:bg-gradient-to-b after:from-[#080E1A]/80 after:to-transparent after:content-['']";
/** The stage takes 34% of a phone screen. Short landscape screens have no room to pin it. */
const PINNED_CANVAS = '[&>canvas]:!h-[clamp(190px,32dvh,320px)] [@media(max-height:500px)]:relative';

/**
 * Keeps a simulation in view on phones while its controls scroll below it. Put the stage
 * directly inside the column that holds those controls, because a sticky box can't leave its
 * parent.
 */
const StickyStage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div data-lab-stage className={useIsDesktop() ? undefined : `${PINNED_STAGE} ${PINNED_CANVAS}`}>
    {children}
  </div>
);

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h4 className="font-serif text-[17px] font-semibold leading-snug text-[#FBF6E9]">{children}</h4>
);

const Prose: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="font-sans text-[14.5px] leading-relaxed text-[#E8DFCA]/90">{children}</p>
);

interface SegmentedProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

function Segmented<T extends string | number>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex min-w-0 flex-wrap rounded-xl border border-white/10 bg-white/[0.04] p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`min-h-[40px] flex-auto whitespace-nowrap rounded-[10px] px-2.5 font-sans text-[13.5px] font-semibold transition md:min-h-[34px] md:px-3 ${FOCUS_RING} ${
            option.value === value
              ? 'bg-[#5CE1E6]/20 text-[#CFF6F8]'
              : 'text-[#E8DFCA]/70 hover:text-white'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

const Toggle: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  note?: string;
}> = ({ checked, onChange, label, note }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 text-left font-sans transition hover:border-white/25 ${FOCUS_RING}`}
  >
    <span
      aria-hidden="true"
      className={`relative h-6 w-10 shrink-0 rounded-full transition ${checked ? 'bg-[#34D399]' : 'bg-white/20'}`}
    >
      <span
        className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${checked ? 'left-5' : 'left-1'}`}
      />
    </span>
    <span className="min-w-0">
      <span className="block text-[14px] font-semibold leading-snug text-[#F5EFE0]">{label}</span>
      {note && <span className="block text-[13px] leading-snug text-[#E8DFCA]/70">{note}</span>}
    </span>
  </button>
);

const WikiChips: React.FC<{ links: [slug: string, title: string][]; onOpenWikiSlug: OpenWikiSlug }> = ({
  links,
  onOpenWikiSlug,
}) => (
  <ul className="flex flex-wrap gap-2" aria-label="Wikipedia articles">
    {links.map(([slug, title]) => (
      <li key={slug} className="max-w-full">
        <a
          href={wikiArticleUrl(slug)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            onOpenWikiSlug(slug, title);
          }}
          className={`flex min-h-[44px] items-center gap-2 rounded-full border border-[#5CE1E6]/30 bg-[#5CE1E6]/[0.07] px-3.5 font-sans text-[13.5px] font-medium text-[#CFF6F8] transition hover:border-[#5CE1E6]/80 hover:bg-[#5CE1E6]/15 hover:text-white md:min-h-[34px] ${FOCUS_RING}`}
        >
          <span aria-hidden="true" className="font-serif font-bold text-[#5CE1E6]/70">
            W
          </span>
          <span className="truncate">{title}</span>
        </a>
      </li>
    ))}
  </ul>
);

const TONES = {
  good: { icon: '✓', color: '#34D399' },
  warn: { icon: '!', color: '#F4C430' },
  bad: { icon: '✕', color: '#FF6B6B' },
};

interface LabProps {
  onOpenWikiSlug: OpenWikiSlug;
  /** Closes the lab and opens a chapter on the globe. */
  onJump?: (chapterId: string) => void;
}

const JumpButton: React.FC<{ onJump?: (chapterId: string) => void; chapterId: string; label: string }> = ({
  onJump,
  chapterId,
  label,
}) =>
  onJump ? (
    <button type="button" onClick={() => onJump(chapterId)} className={`${PRIMARY_BUTTON} w-full !px-3 !text-[13.5px]`}>
      <span aria-hidden="true">⌖</span> {label}
    </button>
  ) : null;

/* ==========================================================================
 * LAB 1: SPACE
 * ======================================================================== */

interface MissionCopy {
  id: SpaceMissionId;
  name: string;
  year: string;
  chapterId: string;
  burnLabel: string;
  burnNote: string;
  presetLabel: string;
  facts: [label: string, value: string][];
  story: string[];
}

const MISSIONS: MissionCopy[] = [
  {
    id: 'sputnik',
    name: 'Sputnik 1',
    year: '1957',
    chapterId: 'space-sputnik-gagarin-vostok-1957',
    burnLabel: 'Speed above a circular orbit',
    burnNote: 'At 215 km, a circular orbit needs 7.78 km/s. Extra speed raises the far side of the orbit.',
    presetLabel: 'Sputnik’s orbit',
    facts: [
      ['Orbit', '215 × 939 km'],
      ['Period', '96.2 min'],
      ['Mass', '83.6 kg'],
      ['Radio', '20 and 40 MHz'],
    ],
    story: [
      'On October 4, 1957, Sergei Korolev’s R-7 rocket put Sputnik 1 into orbit from Baikonur. The rocket reached about 7.8 km/s over the ground, and Earth’s spin supplied another 0.2 km/s.',
      'A satellite is always falling. It moves sideways so fast that the ground curves away beneath it at the same rate. Lower the speed by 60 m/s, and the orbit dips into the atmosphere.',
    ],
  },
  {
    id: 'vostok',
    name: 'Vostok 1',
    year: '1961',
    chapterId: 'space-sputnik-gagarin-vostok-1957',
    burnLabel: 'Braking burn',
    burnNote: 'The engine fires against the direction of flight. The lab picks the landing point from the burn.',
    presetLabel: 'Land near Engels',
    facts: [
      ['Orbit', '181 × 327 km'],
      ['Flight', '108 min'],
      ['Braking burn', '42 s'],
      ['Ejection', '7 km up'],
    ],
    story: [
      'Yuri Gagarin circled Earth once on April 12, 1961. Near Angola, 8,000 km before the landing site, a 42-second burn lowered his orbit into the atmosphere.',
      'The burn removes less than 2% of the speed. Air does the rest: the capsule turns motion into heat, glows with plasma, and brakes at several times the force of gravity.',
    ],
  },
  {
    id: 'apollo',
    name: 'Apollo 11',
    year: '1969',
    chapterId: 'apollo-11-moon-1969',
    burnLabel: 'Translunar injection burn',
    burnNote: 'NASA measured 3,041 m/s. In this flat model of Earth and Moon, 3,040 m/s gives the free return.',
    presetLabel: 'Free return',
    facts: [
      ['S-IVB burn', '5 min 47 s'],
      ['Speed after', '10.8 km/s'],
      ['Coast', '3 days'],
      ['Lunar burn', '−889 m/s'],
    ],
    story: [
      'The third stage of the Saturn V fired a second time over the Pacific and stretched a 185 km parking orbit until it reached the Moon. If the engines had then failed, lunar gravity would have swung Apollo 11 around the far side and back to Earth.',
      'Behind the Moon, out of radio contact, the crew fired against the direction of flight and gave up that free ride home. Four days after launch, Neil Armstrong and Buzz Aldrin landed at Tranquility Base.',
      'One meter per second more or less moves the lunar pass by about 600 km, which is why crews carried fuel for course corrections.',
    ],
  },
  {
    id: 'voyager',
    name: 'Voyager',
    year: '1977',
    chapterId: 'space-stations-voyager-shuttle-iss-1971',
    burnLabel: 'Injection burn from parking orbit',
    burnNote: 'Escape takes 3,230 m/s from here: 11.0 km/s at 185 km, or 11.2 km/s from the ground.',
    presetLabel: 'Just reach Jupiter',
    facts: [
      ['Escape speed', '11.2 km/s'],
      ['Reach Jupiter', '14.1 km/s'],
      ['Alignment', 'every 175 years'],
      ['Launch', 'Aug and Sep 1977'],
    ],
    story: [
      'Above escape speed, the path no longer closes. It opens into a hyperbola, and the craft keeps some speed for the trip away from Earth.',
      'No rocket of 1977 could send a probe straight to Neptune in 12 years. In the late 1970s, though, the outer planets lined up so that each could pull a probe toward the next. Voyager 2 is still the only craft to have visited Uranus and Neptune. Voyager 1 crossed into interstellar space in 2012.',
    ],
  },
];

const SPACE_LINKS: [string, string][] = [
  ['Tsiolkovsky_rocket_equation', 'Tsiolkovsky rocket equation'],
  ['Hohmann_transfer_orbit', 'Hohmann transfer orbit'],
  ['Free-return_trajectory', 'Free-return trajectory'],
  ['Sputnik_1', 'Sputnik 1'],
  ['Vostok_1', 'Vostok 1'],
  ['Apollo_11', 'Apollo 11'],
  ['Grand_Tour_program', 'Grand Tour program'],
];

const SpaceLab: React.FC<LabProps> = ({ onOpenWikiSlug, onJump }) => {
  const [missionId, setMissionId] = useState<SpaceMissionId>('apollo');
  const [burns, setBurns] = useState<Record<SpaceMissionId, number>>({
    sputnik: SPACE_MISSIONS.sputnik.burn.preset,
    vostok: SPACE_MISSIONS.vostok.burn.preset,
    apollo: SPACE_MISSIONS.apollo.burn.preset,
    voyager: SPACE_MISSIONS.voyager.burn.preset,
  });
  const [lunarBurn, setLunarBurn] = useState(true);
  const [rotatingFrame, setRotatingFrame] = useState(true);
  const [view, setView] = useState<SpaceView>('auto');
  const [paused, setPaused] = useState(prefersReducedMotion);
  const [speed, setSpeed] = useState(1);
  const [replayTick, setReplayTick] = useState(0);
  const sliderId = useId();

  const mission = MISSIONS.find((m) => m.id === missionId)!;
  const limits = SPACE_MISSIONS[missionId].burn;
  const burn = burns[missionId];
  const flight = useMemo(() => planFlight(missionId, burn, lunarBurn), [missionId, burn, lunarBurn]);
  const setBurn = (value: number) =>
    setBurns((all) => ({ ...all, [missionId]: Math.min(limits.max, Math.max(limits.min, value)) }));

  const views: { value: SpaceView; label: string }[] = [
    { value: 'auto', label: 'Follow' },
    { value: 'earth', label: 'Earth' },
    { value: 'system', label: 'Whole path' },
    ...(missionId === 'apollo' ? [{ value: 'moon' as const, label: 'Moon' }] : []),
    ...(missionId === 'voyager' ? [{ value: 'tour' as const, label: 'Grand Tour' }] : []),
  ];
  const tone = TONES[flight.outcome.tone];
  const sign = missionId === 'vostok' ? '−' : burn >= 0 ? '+' : '−';
  const isDesktop = useIsDesktop();

  const missionPicker = (
    <div key="missions" role="group" aria-label="Mission" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {MISSIONS.map((m) => (
        <button
          key={m.id}
          type="button"
          data-mission={m.id}
          aria-pressed={m.id === missionId}
          onClick={() => {
            setMissionId(m.id);
            setView('auto');
          }}
          className={`min-h-[48px] rounded-xl border px-3 py-1.5 text-left font-sans transition ${FOCUS_RING} ${
            m.id === missionId
              ? 'border-[#F4C430]/70 bg-[#F4C430]/15'
              : 'border-white/10 bg-white/[0.035] hover:border-white/30'
          }`}
        >
          <span
            className={`block text-[14.5px] font-semibold leading-tight ${
              m.id === missionId ? 'text-[#F4C430]' : 'text-[#F5EFE0]'
            }`}
          >
            {m.name}
          </span>
          <span className="block text-[13px] leading-tight text-[#E8DFCA]/70">{m.year}</span>
        </button>
      ))}
    </div>
  );
  // The keys let the flight continue when a phone turns and the order changes.
  const stage = (
    <StickyStage key="stage">
      <SpaceLabCanvas
        active
        flight={flight}
        view={view}
        rotatingFrame={rotatingFrame}
        paused={paused}
        speed={speed}
        replayTick={replayTick}
      />
    </StickyStage>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5">
      <div className="min-w-0 space-y-3">
        {isDesktop ? [missionPicker, stage] : [stage, missionPicker]}

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setPaused((v) => !v)} className={`${QUIET_BUTTON} min-w-[92px]`}>
            {paused ? '▶ Play' : '❚❚ Pause'}
          </button>
          <button
            type="button"
            onClick={() => {
              setReplayTick((n) => n + 1);
              setPaused(false);
            }}
            className={QUIET_BUTTON}
          >
            ↺ Replay
          </button>
          <Segmented
            label="Playback speed"
            value={speed}
            options={[1, 2, 4].map((s) => ({ value: s, label: `${s}×` }))}
            onChange={setSpeed}
          />
          <Segmented label="Camera" value={view} options={views} onChange={setView} />
        </div>

        <div className={`${CARD} space-y-3 p-3.5 md:p-4`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <label htmlFor={sliderId} className="font-sans text-[14.5px] font-semibold text-[#F5EFE0]">
              {mission.burnLabel}
            </label>
            <output htmlFor={sliderId} className="font-mono text-[16px] font-bold text-[#F4C430]">
              Δv = {sign}
              {Math.abs(burn).toLocaleString('en-US')} m/s
            </output>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={`Lower by ${limits.step} m/s`}
              onClick={() => setBurn(burn - limits.step)}
              className={`${QUIET_BUTTON} w-11 shrink-0 px-0 text-[18px]`}
            >
              −
            </button>
            <input
              id={sliderId}
              type="range"
              min={limits.min}
              max={limits.max}
              step={limits.step}
              value={burn}
              onChange={(e) => setBurn(Number(e.target.value))}
              className="h-11 min-w-0 flex-1 cursor-pointer accent-[#F4C430] md:h-8"
            />
            <button
              type="button"
              aria-label={`Raise by ${limits.step} m/s`}
              onClick={() => setBurn(burn + limits.step)}
              className={`${QUIET_BUTTON} w-11 shrink-0 px-0 text-[18px]`}
            >
              +
            </button>
          </div>
          <div
            role="status"
            data-outcome={flight.outcome.tone}
            className="flex gap-3 rounded-xl border bg-black/25 px-3 py-2.5 font-sans"
            style={{ borderColor: `${tone.color}66` }}
          >
            <span
              aria-hidden="true"
              className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[13px] font-bold text-[#0A101C]"
              style={{ backgroundColor: tone.color }}
            >
              {tone.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold leading-snug text-white">{flight.outcome.title}</span>
              <span className="block text-[14px] leading-snug text-[#E8DFCA]/85">{flight.outcome.detail}</span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <button
              type="button"
              disabled={burn === limits.preset}
              onClick={() => setBurn(limits.preset)}
              className={QUIET_BUTTON}
            >
              ↺ {mission.presetLabel}
            </button>
            <p className="min-w-0 flex-1 basis-56 font-sans text-[13px] leading-snug text-[#E8DFCA]/70">
              {mission.burnNote}
            </p>
          </div>
          {missionId === 'apollo' && (
            <div className="grid gap-2 sm:grid-cols-2">
              <Toggle
                checked={lunarBurn}
                onChange={setLunarBurn}
                label="Brake into lunar orbit"
                note={lunarBurn ? 'The green dashes show the free return' : 'Apollo swings around and comes home'}
              />
              <Toggle
                checked={rotatingFrame}
                onChange={setRotatingFrame}
                label="Hold the Moon still"
                note={rotatingFrame ? 'The path draws a figure 8' : 'The Moon moves along its orbit'}
              />
            </div>
          )}
        </div>
      </div>

      <aside className="min-w-0 space-y-4">
        <div className={`${CARD} space-y-3 p-4`}>
          <SectionTitle>
            {mission.name}, {mission.year}
          </SectionTitle>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 font-sans">
            {mission.facts.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-[13px] leading-tight text-[#E8DFCA]/65">{label}</dt>
                <dd className="text-[14.5px] font-semibold leading-snug text-[#F5EFE0]">{value}</dd>
              </div>
            ))}
          </dl>
          {mission.story.map((text) => (
            <Prose key={text}>
              <WikiRichText text={text} onOpenWikiSlug={onOpenWikiSlug} />
            </Prose>
          ))}
          <JumpButton onJump={onJump} chapterId={mission.chapterId} label="Jump to Space Race chapter on globe" />
        </div>
        <WikiChips links={SPACE_LINKS} onOpenWikiSlug={onOpenWikiSlug} />
      </aside>

      <div className="min-w-0 lg:col-span-2">
        <RocketEquationPanel onOpenWikiSlug={onOpenWikiSlug} />
      </div>
    </div>
  );
};

/* ---------- Rocket equation --------------------------------------------- */

const STANDARD_GRAVITY = 9.80665;

interface RocketStage {
  name: string;
  fuel: 'kerosene' | 'hydrogen';
  /** Specific impulse in vacuum, in seconds. */
  isp: number;
  /** Mass in tonnes when the burn starts and ends. */
  start: number;
  end: number;
}

/**
 * Saturn V masses come from NASA SP-4029 (Apollo 11). R-7 masses are published estimates for
 * the 8K71PS. The R-7 boosters and core burn together, so its first line covers both.
 */
const ROCKETS: { id: string; name: string; note: string; stages: RocketStage[] }[] = [
  {
    id: 'r7',
    name: 'Korolev’s R-7, 1957',
    note: '267 t at liftoff, 84 kg to orbit',
    stages: [
      { name: 'Boosters and core', fuel: 'kerosene', isp: 307, start: 267, end: 75.1 },
      { name: 'Core alone', fuel: 'kerosene', isp: 308, start: 61.5, end: 8.5 },
    ],
  },
  {
    id: 'saturn',
    name: 'Saturn V, Apollo 11, 1969',
    note: '2,938 t at liftoff, 44 t to the Moon',
    stages: [
      { name: 'S-IC', fuel: 'kerosene', isp: 304, start: 2938.3, end: 824.5 },
      { name: 'S-II', fuel: 'hydrogen', isp: 421, start: 650.4, end: 213.7 },
      { name: 'S-IVB, to orbit', fuel: 'hydrogen', isp: 421, start: 166.8, end: 135.4 },
      { name: 'S-IVB, to the Moon', fuel: 'hydrogen', isp: 421, start: 134.1, end: 63.0 },
    ],
  },
];
const KEROSENE_ISP = 304;
const FUEL_COLOR = { kerosene: '#FF8A4C', hydrogen: '#5CE1E6' };
const BAR_MAX_KM_S = 13;
const LOW_ORBIT_COST = 9.4;

const RocketEquationPanel: React.FC<{ onOpenWikiSlug: OpenWikiSlug }> = ({ onOpenWikiSlug }) => {
  const [allKerosene, setAllKerosene] = useState(false);
  const [selected, setSelected] = useState({ rocket: 1, stage: 3 });

  const rockets = ROCKETS.map((rocket) => {
    const stages = rocket.stages.map((stage) => {
      const swapped = allKerosene && stage.fuel === 'hydrogen';
      const exhaust = ((swapped ? KEROSENE_ISP : stage.isp) * STANDARD_GRAVITY) / 1000;
      return {
        ...stage,
        fuel: swapped ? ('kerosene' as const) : stage.fuel,
        exhaust,
        gain: exhaust * Math.log(stage.start / stage.end),
      };
    });
    return { ...rocket, stages, total: stages.reduce((sum, s) => sum + s.gain, 0) };
  });
  const active = rockets[selected.rocket].stages[selected.stage];

  return (
    <section className={`${CARD} space-y-4 p-4 md:p-5`}>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-6">
        <div className="min-w-0 space-y-2.5">
          <SectionTitle>Why rockets come in stages</SectionTitle>
          <Prose>
            <WikiInlineLink slug="Konstantin_Tsiolkovsky" onOpenWikiSlug={onOpenWikiSlug}>
              Konstantin Tsiolkovsky
            </WikiInlineLink>{' '}
            published the rule in 1903. A rocket’s change in speed depends on two things: how fast its exhaust
            leaves, and how much lighter it gets. Because the mass sits inside a logarithm, more fuel helps less and
            less. Dropping an empty stage resets the ratio.
          </Prose>
        </div>
        <div className="min-w-0 rounded-xl bg-black/25 p-3.5 text-center">
          <p className={`${FORMULA} text-[20px]`}>
            Δv = v<sub>e</sub> ln(m<sub>0</sub> / m<sub>f</sub>)
          </p>
          <p className="mt-2 font-sans text-[14px] font-semibold text-[#F5EFE0]">{active.name}</p>
          <p data-equation className="mt-0.5 font-mono text-[14px] leading-relaxed text-[#E8DFCA]">
            {active.exhaust.toFixed(2)} × ln({active.start.toLocaleString('en-US')} / {active.end.toLocaleString('en-US')})
            ={' '}
            <strong className="text-white">{active.gain.toFixed(2)} km/s</strong>
          </p>
          <p className="mt-1 font-sans text-[13px] text-[#E8DFCA]/65">Exhaust speed in km/s, masses in tonnes</p>
        </div>
      </div>

      <div className="space-y-4">
        {rockets.map((rocket, r) => (
          <div key={rocket.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 font-sans">
              <p className="text-[14.5px] font-semibold text-[#F5EFE0]">
                {rocket.name}
                <span className="font-normal text-[#E8DFCA]/65">, {rocket.note}</span>
              </p>
              <p className="text-[14.5px] font-semibold text-white">{rocket.total.toFixed(1)} km/s in total</p>
            </div>
            <div className="relative mt-1.5 h-11 rounded-lg bg-white/[0.04]">
              <div className="flex h-full gap-[2px]">
                {rocket.stages.map((stage, s) => {
                  const isActive = selected.rocket === r && selected.stage === s;
                  return (
                    <button
                      key={stage.name}
                      type="button"
                      aria-pressed={isActive}
                      aria-label={`${stage.name}: ${stage.gain.toFixed(2)} km/s, burns ${stage.fuel}`}
                      title={`${stage.name}: ${stage.gain.toFixed(2)} km/s`}
                      onClick={() => setSelected({ rocket: r, stage: s })}
                      className={`h-full overflow-hidden rounded-[5px] px-1 font-sans text-[13px] font-bold text-[#0A101C] transition-[width,opacity] duration-500 ${FOCUS_RING} ${
                        isActive ? 'opacity-100 ring-2 ring-white' : 'opacity-75 hover:opacity-100'
                      }`}
                      style={{
                        width: `${(stage.gain / BAR_MAX_KM_S) * 100}%`,
                        backgroundColor: FUEL_COLOR[stage.fuel],
                      }}
                    >
                      {/* Phones have no room for a number in a very short bar. */}
                      <span className={stage.gain < 1.2 ? 'max-sm:hidden' : undefined}>{stage.gain.toFixed(1)}</span>
                    </button>
                  );
                })}
              </div>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1 -top-1 w-0.5 bg-white"
                style={{ left: `${(LOW_ORBIT_COST / BAR_MAX_KM_S) * 100}%` }}
              />
            </div>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-sans text-[13px] text-[#E8DFCA]/80">
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-[3px]" style={{ backgroundColor: FUEL_COLOR.kerosene }} />
            Kerosene and liquid oxygen
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-[3px]" style={{ backgroundColor: FUEL_COLOR.hydrogen }} />
            Liquid hydrogen and liquid oxygen
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-0.5 bg-white" />
            Needed for low orbit, with gravity and drag losses: about 9.4 km/s
          </span>
        </div>
      </div>

      <div className="grid items-center gap-3 md:grid-cols-2">
        <Toggle
          checked={allKerosene}
          onChange={setAllKerosene}
          label="Give the Saturn V kerosene upper stages"
          note={
            allKerosene
              ? `The total drops to ${rockets[1].total.toFixed(1)} km/s: enough for orbit, not for the Moon`
              : 'Hydrogen exhaust leaves about 40% faster'
          }
        />
        <p className="font-sans text-[13px] leading-snug text-[#E8DFCA]/65">
          Values are ideal, with vacuum exhaust speeds. Real first stages gain less in thick air. Select a bar to see
          its numbers.
        </p>
      </div>
    </section>
  );
};

/* ==========================================================================
 * LAB 2: INTERNET
 * ======================================================================== */

interface NetworkCopy {
  name: string;
  years: string;
  chapterId: string;
  from: string;
  to: string;
  messages: { label: string; text: string }[];
  story: React.ReactNode[];
}

const NETWORK_LINKS: [string, string][] = [
  ['Packet_switching', 'Packet switching'],
  ['ARPANET', 'ARPANET'],
  ['Transmission_Control_Protocol', 'Transmission Control Protocol'],
  ['Paul_Baran', 'Paul Baran'],
  ['Donald_Davies', 'Donald Davies'],
  ['Vint_Cerf', 'Vint Cerf'],
  ['Robert_Kahn_(computer_scientist)', 'Bob Kahn'],
  ['Submarine_communications_cable', 'Submarine communications cable'],
];

const networkCopy = (open: OpenWikiSlug): Record<NetworkTopologyId, NetworkCopy> => {
  const link = (slug: string, text: string) => (
    <WikiInlineLink slug={slug} onOpenWikiSlug={open}>
      {text}
    </WikiInlineLink>
  );
  return {
    arpanet: {
      name: 'ARPANET',
      years: '1969–1977',
      chapterId: 'internet-arpanet-tcpip-1969',
      from: 'ucla',
      to: 'sri',
      messages: [
        { label: 'Charley Kline’s login, 1969', text: 'LOGIN' },
        { label: 'First keys on the first email, 1971', text: 'QWERTYUIOP' },
      ],
      story: [
        <>
          In the 1960s, {link('Paul_Baran', 'Paul Baran')} at RAND asked how a network could keep working after an
          attack. His answer was a mesh with no center: cut the message into blocks, and let each switch pass every
          block along the best path that is left. In Britain, {link('Donald_Davies', 'Donald Davies')} reached the
          same idea on his own and named the blocks packets.
        </>,
        <>
          On October 29, 1969, UCLA student Charley Kline typed “L” and “O” of LOGIN before the Stanford machine
          crashed. Each {link('ARPANET', 'ARPANET')} site had a switch, the{' '}
          {link('Interface_Message_Processor', 'Interface Message Processor')}, that kept a copy of every packet until
          the next switch confirmed it. Cut a line, and the last switch sends its copy another way.
        </>,
        <>
          The hosts of 1969 used an older protocol, NCP. {link('Vint_Cerf', 'Vint Cerf')} and{' '}
          {link('Robert_Kahn_(computer_scientist)', 'Bob Kahn')} published TCP in 1974, and ARPANET switched to TCP/IP
          on January 1, 1983.
        </>,
        <>
          The map is simplified. London joined in 1973 over a satellite link to Norway and a line across the North
          Sea, so one cut isolates it.
        </>,
      ],
    },
    subsea: {
      name: 'Undersea fiber',
      years: 'today',
      chapterId: 'internet-world-wide-web-cern-fiber-1989',
      from: 'sv',
      to: 'geneva',
      messages: [
        { label: 'Request for the first web page, 1991', text: 'GET /hypertext/WWW/TheProject.html' },
        { label: 'Samuel Morse’s telegram, 1844', text: 'What hath God wrought' },
      ],
      story: [
        <>
          Almost all data between continents crosses the sea floor in{' '}
          {link('Submarine_communications_cable', 'fiber-optic cables')} about as thick as a garden hose. Satellites
          carry a small share. Ships’ anchors and fishing gear break a cable somewhere on most weeks of the year.
        </>,
        <>
          Break one here and traffic moves to the next-best path. In 2008, cuts off Egypt slowed the internet from
          Cairo to Mumbai, because {link('SEA-ME-WE_4', 'SEA-ME-WE 4')} and its neighbor ran side by side.
        </>,
        <>
          The sea cables have no memory of what they lose. Recovery is the job of{' '}
          {link('Transmission_Control_Protocol', 'TCP')} at the two ends: number the packets, wait for an
          acknowledgment, and send again if none comes. Turn it off to see what the network does alone.
        </>,
        <>
          <WikiRichText text="Tim Berners-Lee ran the first web server at CERN." onOpenWikiSlug={open} /> The map is
          stretched around Europe so that its landing points stay readable.
        </>,
      ],
    },
  };
};

const PHASE_TEXT: Record<NetworkSnapshot['phase'], { text: string; tone: keyof typeof TONES | null }> = {
  idle: { text: 'Ready to send', tone: null },
  connecting: { text: 'Opening a connection: SYN, SYN-ACK, ACK', tone: null },
  sending: { text: 'Packets are on their way', tone: null },
  complete: { text: 'Message complete and in order', tone: 'good' },
  incomplete: { text: 'Message has gaps', tone: 'bad' },
  unreachable: { text: 'No path left. Repair a link', tone: 'bad' },
};

const CUSTOM = 'custom';
const DAMAGE_BUTTON = `${QUIET_BUTTON} flex-1 whitespace-nowrap max-sm:px-2 sm:flex-none`;

const NetworkSession: React.FC<
  LabProps & { topologyId: NetworkTopologyId; copy: NetworkCopy; networkPicker: React.ReactNode }
> = ({
  topologyId,
  copy,
  networkPicker,
  onOpenWikiSlug,
  onJump,
}) => {
  const topology = NETWORK_TOPOLOGIES[topologyId];
  const [from, setFrom] = useState(copy.from);
  const [to, setTo] = useState(copy.to);
  const [reliable, setReliable] = useState(true);
  const [loss, setLoss] = useState(0);
  const [messageChoice, setMessageChoice] = useState('0');
  const [customText, setCustomText] = useState('');
  const [simulation] = useState(
    () => new NetworkSimulation(topology, { from: copy.from, to: copy.to, reliable: true, loss: 0 })
  );
  const state = useSyncExternalStore(simulation.subscribe, simulation.getSnapshot);
  const lossId = useId();

  useEffect(() => {
    simulation.configure({ from, to, reliable, loss });
  }, [simulation, from, to, reliable, loss]);

  // The first message leaves on its own, so the map shows what it does.
  useEffect(() => {
    simulation.transmit();
  }, [simulation]);

  const message =
    messageChoice === CUSTOM ? customText.trim() || 'Hello, world' : copy.messages[Number(messageChoice)].text;
  const pieces = useMemo(() => splitMessage(message), [message]);
  const phase = PHASE_TEXT[state.phase];
  const phaseTone = phase.tone && TONES[phase.tone];
  const routeNames = state.route?.map((id) => simulation.nameOf(id));
  const isDesktop = useIsDesktop();

  const nodeSelect = (label: string, value: string, onChange: (id: string) => void, exclude: string) => (
    <label className="block min-w-0 font-sans">
      <span className="mb-1 block text-[13px] font-medium text-[#E8DFCA]/75">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`h-11 w-full min-w-0 rounded-xl border border-white/[0.14] bg-[#0B1626] px-2.5 text-[16px] text-[#F5EFE0] md:h-10 md:text-[14.5px] ${FOCUS_RING}`}
      >
        {topology.nodes
          .filter((n) => n.id !== exclude)
          .map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
      </select>
    </label>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5">
      <div className="min-w-0 space-y-3">
        <StickyStage>
          <NetworkLabCanvas active simulation={simulation} from={from} to={to} />
        </StickyStage>
        {!isDesktop && networkPicker}

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => simulation.transmit()} className={`${PRIMARY_BUTTON} w-full sm:w-auto`}>
            <span aria-hidden="true">📨</span> Transmit document
          </button>
          <button type="button" onClick={() => simulation.cutBusyLink()} className={DAMAGE_BUTTON}>
            <span aria-hidden="true" className="hidden sm:inline">
              ✂️
            </span>
            Cut busy link
          </button>
          <button type="button" onClick={() => simulation.randomDamage(2)} className={DAMAGE_BUTTON}>
            Random damage
          </button>
          <button
            type="button"
            disabled={state.down.length === 0}
            onClick={() => simulation.repairAll()}
            className={DAMAGE_BUTTON}
          >
            Repair all
          </button>
        </div>
        <p className="font-sans text-[14px] leading-snug text-[#E8DFCA]/80">
          Select any line on the map to cut it, and select it again to repair it. Select a site to switch it off.
        </p>

        <div className={`${CARD} space-y-3 p-3.5 md:p-4`}>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <SectionTitle>Reassembly at {simulation.nameOf(to)}</SectionTitle>
            <p
              role="status"
              data-phase={state.phase}
              className="font-sans text-[14px] font-semibold"
              style={{ color: phaseTone?.color ?? '#E8DFCA' }}
            >
              {phaseTone && <span aria-hidden="true">{phaseTone.icon} </span>}
              {phase.text}
            </p>
          </div>
          <ol className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {pieces.map((piece, seq) => {
              const order = state.arrivals[seq];
              const sends = state.sends[seq];
              return (
                <li
                  key={seq}
                  className="min-w-0 rounded-xl border px-2 py-1.5 transition-colors duration-300"
                  style={{
                    borderColor: order ? PACKET_COLORS[seq] : 'rgba(255,255,255,0.14)',
                    borderStyle: order ? 'solid' : 'dashed',
                    backgroundColor: order ? `${PACKET_COLORS[seq]}22` : 'transparent',
                  }}
                >
                  <span className="flex items-center gap-1.5 font-sans text-[13px] text-[#E8DFCA]/75">
                    <span
                      className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[4px] font-bold text-[#08101E]"
                      style={{ backgroundColor: PACKET_COLORS[seq] }}
                    >
                      {seq + 1}
                    </span>
                    <span className="truncate">{sends > 1 ? `sent ${sends}×` : `of 6`}</span>
                  </span>
                  <span
                    className={`mt-1 block truncate whitespace-pre font-mono text-[14px] font-semibold ${
                      order ? 'text-white' : 'text-white/25'
                    }`}
                    title={piece}
                  >
                    {order ? piece : '····'}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="font-sans text-[14px] leading-snug text-[#E8DFCA]/85">
            {routeNames ? (
              <>
                <span className="font-semibold text-[#34D399]">Best path, about {state.routeMs} ms:</span>{' '}
                {routeNames.join(' → ')}
              </>
            ) : (
              <span className="font-semibold text-[#FF6B6B]">
                No path from {simulation.nameOf(from)} to {simulation.nameOf(to)}
              </span>
            )}
          </p>
          <ul aria-label="Event log" className="h-[104px] space-y-0.5 overflow-hidden font-sans text-[13px] leading-[1.55]">
            {state.log.map((entry, i) => (
              <li
                key={entry.id}
                className="truncate"
                style={{
                  color: entry.tone === 'good' ? '#7FE5BE' : entry.tone === 'bad' ? '#FF9C9C' : '#E8DFCA',
                  opacity: 1 - i * 0.14,
                }}
              >
                {entry.text}
              </li>
            ))}
          </ul>
        </div>

        <div className={`${CARD} grid gap-3 p-3.5 sm:grid-cols-2 md:p-4`}>
          <div className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-4">
            {nodeSelect('From', from, setFrom, to)}
            {nodeSelect('To', to, setTo, from)}
            <label className="col-span-2 block min-w-0 font-sans">
              <span className="mb-1 block text-[13px] font-medium text-[#E8DFCA]/75">Message</span>
              <select
                value={messageChoice}
                onChange={(e) => {
                  setMessageChoice(e.target.value);
                  simulation.transmit();
                }}
                className={`h-11 w-full min-w-0 rounded-xl border border-white/[0.14] bg-[#0B1626] px-2.5 text-[16px] text-[#F5EFE0] md:h-10 md:text-[14.5px] ${FOCUS_RING}`}
              >
                {copy.messages.map((m, i) => (
                  <option key={m.text} value={i}>
                    {m.label}
                  </option>
                ))}
                <option value={CUSTOM}>Write your own</option>
              </select>
            </label>
          </div>
          {messageChoice === CUSTOM && (
            <input
              type="text"
              value={customText}
              maxLength={72}
              placeholder="Hello, world"
              aria-label="Your message"
              onChange={(e) => setCustomText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') simulation.transmit();
              }}
              className={`h-11 w-full min-w-0 rounded-xl border border-white/[0.14] bg-[#0B1626] px-3 text-[16px] text-[#F5EFE0] placeholder:text-white/35 sm:col-span-2 ${FOCUS_RING}`}
            />
          )}
          <Toggle
            checked={reliable}
            onChange={setReliable}
            label="Acknowledge and resend"
            note={reliable ? 'SYN and ACK packets keep both ends in step' : 'Lost packets stay lost'}
          />
          <div className="min-w-0">
            <label htmlFor={lossId} className="flex justify-between font-sans text-[14px] font-semibold text-[#F5EFE0]">
              Packets lost on the way <span className="font-mono text-[#F4C430]">{Math.round(loss * 100)}%</span>
            </label>
            <input
              id={lossId}
              type="range"
              min={0}
              max={20}
              step={1}
              value={Math.round(loss * 100)}
              onChange={(e) => setLoss(Number(e.target.value) / 100)}
              className="h-9 w-full cursor-pointer accent-[#F4C430]"
            />
          </div>
        </div>

        <details className={`${CARD} px-4 py-1`}>
          <summary className={`flex min-h-[44px] cursor-pointer items-center font-sans text-[14.5px] font-semibold text-[#F5EFE0] ${FOCUS_RING}`}>
            All links and their delays
          </summary>
          <ul className="grid gap-x-4 pb-3 sm:grid-cols-2">
            {topology.links.map((l) => {
              const isDown = state.down.includes(l.id);
              return (
                <li key={l.id} className="flex min-h-[46px] items-center gap-2 border-t border-white/[0.07] font-sans text-[14px]">
                  <span className={`min-w-0 flex-1 leading-snug ${isDown ? 'text-[#FF9C9C] line-through' : 'text-[#E8DFCA]'}`}>
                    {l.name}
                  </span>
                  <span className="shrink-0 text-[13px] text-[#E8DFCA]/65">{l.ms} ms</span>
                  <button
                    type="button"
                    data-link={l.id}
                    aria-label={`${isDown ? 'Repair' : 'Cut'} ${l.name}`}
                    onClick={() => simulation.toggle(l.id)}
                    className={`min-h-[40px] w-[68px] shrink-0 rounded-lg text-[13.5px] font-semibold transition hover:bg-white/10 ${FOCUS_RING} ${
                      isDown ? 'text-[#34D399]' : 'text-[#FF9C9C]'
                    }`}
                  >
                    {isDown ? 'Repair' : 'Cut'}
                  </button>
                </li>
              );
            })}
          </ul>
        </details>
      </div>

      <aside className="min-w-0 space-y-4">
        <div className={`${CARD} space-y-3 p-4`}>
          <SectionTitle>
            {copy.name}, {copy.years}
          </SectionTitle>
          {copy.story.map((paragraph, i) => (
            <Prose key={i}>{paragraph}</Prose>
          ))}
          <JumpButton onJump={onJump} chapterId={copy.chapterId} label="Jump to internet chapter on globe" />
        </div>
        <WikiChips links={NETWORK_LINKS} onOpenWikiSlug={onOpenWikiSlug} />
      </aside>
    </div>
  );
};

const InternetLab: React.FC<LabProps> = (props) => {
  const [topologyId, setTopologyId] = useState<NetworkTopologyId>('arpanet');
  const copy = useMemo(() => networkCopy(props.onOpenWikiSlug), [props.onOpenWikiSlug]);
  const isDesktop = useIsDesktop();
  const networkPicker = (
    <Segmented
      label="Network"
      value={topologyId}
      options={(['arpanet', 'subsea'] as const).map((id) => ({
        value: id,
        label: `${copy[id].name}, ${copy[id].years}`,
      }))}
      onChange={setTopologyId}
    />
  );
  // Phones show the picker below the pinned map, which the session owns.
  return (
    <div className="space-y-3">
      {isDesktop && networkPicker}
      <NetworkSession
        key={topologyId}
        topologyId={topologyId}
        copy={copy[topologyId]}
        networkPicker={networkPicker}
        {...props}
      />
    </div>
  );
};

/* ==========================================================================
 * LAB 3: ARTIFICIAL INTELLIGENCE
 * ======================================================================== */

const HEADS: Record<
  AttentionHeadId,
  { name: string; short: string; color: string; rgb: [number, number, number]; note: string }
> = {
  reference: {
    name: 'Head 1: what refers to what',
    short: '1. Reference',
    color: '#F4C430',
    rgb: [244, 196, 48],
    note: 'Links a word to the person, place, or idea it stands for.',
  },
  motion: {
    name: 'Head 2: movement and cause',
    short: '2. Movement',
    color: '#5CE1E6',
    rgb: [92, 225, 230],
    note: 'Links an action to where it starts, where it leads, and why.',
  },
  next: {
    name: 'Head 3: the next word',
    short: '3. Next word',
    color: '#34D399',
    rgb: [52, 211, 153],
    note: 'Looks back only, then scores what could come next.',
  },
};

const AI_LINKS: [string, string][] = [
  ['Transformer_(deep_learning)', 'Transformer'],
  ['Attention_(machine_learning)', 'Attention (machine learning)'],
  ['Attention_Is_All_You_Need', 'Attention Is All You Need'],
  ['Backpropagation', 'Backpropagation'],
  ['Large_language_model', 'Large language model'],
  ['Neural_scaling_law', 'Neural scaling law'],
  ['AlphaFold', 'AlphaFold'],
];

const percent = (p: number) => (p >= 0.0995 ? `${Math.round(p * 100)}%` : `${(p * 100).toFixed(1)}%`);

const AiLab: React.FC<LabProps> = ({ onOpenWikiSlug, onJump }) => {
  const [sentenceIndex, setSentenceIndex] = useState(0);
  const [head, setHead] = useState<AttentionHeadId>('reference');
  const sentence = TEACHING_SENTENCES[sentenceIndex];
  const [selected, setSelected] = useState(sentence.start.reference);
  const [hovered, setHovered] = useState<number | null>(null);
  const tokensRef = useRef<HTMLDivElement>(null);
  const isDesktop = useIsDesktop();

  const attention = useMemo(() => computeAttention(sentence, head), [sentence, head]);
  const words = useMemo(() => sentence.tokens.map((t) => t.text), [sentence]);
  const focus = hovered ?? selected;
  const row = attention.weights[focus];
  const style = HEADS[head];
  const strongest = row.map((weight, index) => ({ weight, index })).sort((a, b) => b.weight - a.weight);
  const best = strongest[0];

  const choose = (nextSentence: number, nextHead: AttentionHeadId) => {
    setSentenceIndex(nextSentence);
    setHead(nextHead);
    setHovered(null);
    setSelected(TEACHING_SENTENCES[nextSentence].start[nextHead]);
  };

  const matrix = (
    <>
      <StickyStage>
        <AttentionMatrixCanvas
          active
          tokens={words}
          weights={attention.weights}
          selected={focus}
          color={style.rgb}
          causal={head === 'next'}
          onSelect={(i) => {
            setSelected(i);
            setHovered(null);
          }}
        />
      </StickyStage>
      <p className="font-sans text-[13px] leading-snug text-[#E8DFCA]/70">
        Each row is one word asking, and each column is a word that answers. Every row adds up to 100%.
        {head === 'next' && ' The empty half is the causal mask: a word can’t see what comes after it.'}
      </p>
    </>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5">
      <div className="min-w-0 space-y-3">
        {!isDesktop && matrix}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Segmented
            label="Sentence"
            value={sentenceIndex}
            options={TEACHING_SENTENCES.map((s, i) => ({ value: i, label: s.title }))}
            onChange={(i) => choose(i, head)}
          />
          <Segmented
            label="Attention head"
            value={head}
            options={(['reference', 'motion', 'next'] as const).map((id) => ({ value: id, label: HEADS[id].short }))}
            onChange={(id) => choose(sentenceIndex, id)}
          />
        </div>

        <div className={`${CARD} bg-[#050C18] p-3 md:p-4`}>
          <p className="font-sans text-[15px] font-semibold text-[#F5EFE0]">{style.name}</p>
          <p className="font-sans text-[14px] leading-snug text-[#E8DFCA]/80">{style.note} Select any word.</p>
          <div
            ref={tokensRef}
            onPointerLeave={() => setHovered(null)}
            className="relative flex flex-wrap justify-center gap-x-1.5 gap-y-[38px] pb-2 pt-[60px] md:gap-x-2 md:gap-y-[46px] md:pt-[68px]"
          >
            <AttentionArcsCanvas
              active
              containerRef={tokensRef}
              weights={row}
              selected={focus}
              color={style.color}
              layoutKey={`${sentence.id}:${head}`}
            />
            {sentence.tokens.map((t, i) => {
              const weight = row[i];
              const masked = head === 'next' && i > focus;
              const isFocus = i === focus;
              return (
                <button
                  key={i}
                  type="button"
                  data-token={i}
                  aria-pressed={i === selected}
                  aria-label={`${t.text}, ${masked ? 'hidden' : `${percent(weight)} of attention`}`}
                  onClick={() => {
                    setSelected(i);
                    setHovered(null);
                  }}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') setHovered(i);
                  }}
                  className={`relative z-10 min-h-[46px] min-w-[38px] rounded-lg border px-1.5 pb-1 pt-1.5 font-sans transition-colors duration-200 md:px-2 ${FOCUS_RING}`}
                  style={{
                    backgroundColor: '#0B1626',
                    backgroundImage: `linear-gradient(rgba(${style.rgb.join(',')}, ${Math.min(0.62, weight * 0.8)}), rgba(${style.rgb.join(',')}, ${Math.min(0.62, weight * 0.8)}))`,
                    borderColor: isFocus ? '#FFFFFF' : weight > 0.05 ? style.color : 'rgba(255,255,255,0.14)',
                    opacity: masked ? 0.34 : 1,
                  }}
                >
                  <span className="block text-[15px] font-semibold leading-tight text-white">{t.text}</span>
                  <span className="block font-mono text-[13px] leading-tight text-[#E8DFCA]/85">
                    {masked ? '–' : weight < 0.005 ? '0%' : `${Math.round(weight * 100)}%`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {head === 'next' ? (
          <NextWordPanel key={`${sentence.id}:${focus}`} sentenceIndex={sentenceIndex} index={focus} />
        ) : (
          <div className={`${CARD} space-y-2 p-3.5 md:p-4`}>
            <p className="font-sans text-[15px] leading-snug text-[#E8DFCA]">
              <strong className="text-white">{words[focus]}</strong> gives{' '}
              <strong style={{ color: style.color }}>{percent(best.weight)}</strong> of its attention to{' '}
              <strong className="text-white">{best.index === focus ? 'itself' : words[best.index]}</strong>
              {strongest[1].weight > 0.08 && (
                <>
                  {' '}
                  and {percent(strongest[1].weight)} to{' '}
                  <strong className="text-white">
                    {strongest[1].index === focus ? 'itself' : words[strongest[1].index]}
                  </strong>
                </>
              )}
              .
            </p>
            <dl className="grid grid-cols-3 gap-2 text-center font-sans">
              {(
                [
                  ['Q · K', (attention.scores[focus][best.index] * Math.sqrt(KEY_DIMENSION)).toFixed(1), 'question meets label'],
                  [`÷ √${KEY_DIMENSION}`, attention.scores[focus][best.index].toFixed(2), 'keeps scores small'],
                  ['softmax', percent(best.weight), 'share of the total'],
                ] as const
              ).map(([label, value, note]) => (
                <div key={label} className="min-w-0 rounded-xl bg-black/30 px-1.5 py-2">
                  <dt className="text-[13px] text-[#E8DFCA]/75">{label}</dt>
                  <dd className="font-mono text-[17px] font-bold text-white">{value}</dd>
                  <dd className="text-[13px] leading-tight text-[#E8DFCA]/60">{note}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {isDesktop && matrix}
      </div>

      <aside className="min-w-0 space-y-4">
        <div className={`${CARD} space-y-3 p-4`}>
          <SectionTitle>How attention works</SectionTitle>
          <p className={`${FORMULA} rounded-xl bg-black/30 px-3 py-2.5 text-center text-[18px]`}>
            softmax(QK<sup>T</sup> / √d<sub>k</sub>) V
          </p>
          <Prose>
            Every word gets three lists of numbers. The query says what it is looking for, the key says what it offers,
            and the value is what it passes on. Where a query matches a key, more of the value flows.
          </Prose>
          <Prose>
            <WikiInlineLink slug="Ashish_Vaswani" onOpenWikiSlug={onOpenWikiSlug}>
              Ashish Vaswani
            </WikiInlineLink>{' '}
            and seven colleagues built a whole network from this step in{' '}
            <WikiInlineLink slug="Attention_Is_All_You_Need" onOpenWikiSlug={onOpenWikiSlug}>
              Attention Is All You Need
            </WikiInlineLink>
            , published in June 2017. It runs many heads side by side.{' '}
            <WikiInlineLink slug="Backpropagation" onOpenWikiSlug={onOpenWikiSlug}>
              Backpropagation
            </WikiInlineLink>{' '}
            sets the numbers during training.
          </Prose>
          <p className="rounded-xl border border-white/10 px-3 py-2.5 font-sans text-[13px] leading-snug text-[#E8DFCA]/75">
            This is a teaching model. The vectors and next-word scores are set by hand so that each head has a readable
            job. The arithmetic is real. Heads in trained models are often harder to interpret, and those models split
            text into smaller pieces than words.
          </p>
          <JumpButton
            onJump={onJump}
            chapterId="ai-transformers-attention-alphafold-2017"
            label="Jump to AI chapter on globe"
          />
        </div>
        <WikiChips links={AI_LINKS} onOpenWikiSlug={onOpenWikiSlug} />
      </aside>

      <div className="grid min-w-0 items-start gap-4 md:grid-cols-2 lg:col-span-2 lg:gap-5">
        <section className={`${CARD} min-w-0 space-y-3 p-4 md:p-5`}>
          <SectionTitle>One word at a time, or all at once</SectionTitle>
          <ReadingOrderCanvas active count={words.length} />
          <Prose>
            A{' '}
            <WikiInlineLink slug="Recurrent_neural_network" onOpenWikiSlug={onOpenWikiSlug}>
              recurrent network
            </WikiInlineLink>{' '}
            reads in order and squeezes everything so far into one memory. To link {words[focus]} with{' '}
            {words[best.index]},{' '}
            {best.index === focus
              ? 'it must carry the word through every later step'
              : `a clue has to survive ${Math.abs(best.index - focus)} ${Math.abs(best.index - focus) === 1 ? 'step' : 'steps'}`}
            . Attention compares every pair of words directly, in one step.
          </Prose>
          <Prose>
            Those comparisons don’t wait for each other, so graphics chips compute them in parallel. The price is
            memory: twice the text means four times the pairs.
          </Prose>
        </section>
        <ScalingPanel onOpenWikiSlug={onOpenWikiSlug} />
      </div>
    </div>
  );
};

/* ---------- Next-word probabilities ------------------------------------- */

const NextWordPanel: React.FC<{ sentenceIndex: number; index: number }> = ({ sentenceIndex, index }) => {
  const sentence = TEACHING_SENTENCES[sentenceIndex];
  const [temperature, setTemperature] = useSharedTemperature();
  const [draws, setDraws] = useState<number[]>([]);
  const sliderId = useId();
  const candidates = useMemo(() => nextWordScores(sentence, index), [sentence, index]);
  const chances = softmax(candidates.map((c) => c.score), temperature);
  const actual = sentence.tokens[index + 1]?.text;
  const prompt = sentence.tokens
    .slice(Math.max(0, index - 5), index + 1)
    .map((t) => t.text)
    .join(' ')
    .replace(/ ([,.])/g, '$1');

  const draw = () => {
    const counts = candidates.map(() => 0);
    for (let i = 0; i < 20; i++) {
      let roll = Math.random();
      let pick = 0;
      while (pick < chances.length - 1 && roll > chances[pick]) roll -= chances[pick++];
      counts[pick]++;
    }
    setDraws(counts);
  };

  return (
    <div className={`${CARD} space-y-3 p-3.5 md:p-4`} data-next-word>
      <p className="font-sans text-[15px] leading-snug text-[#E8DFCA]">
        After “{index > 5 && '… '}
        <strong className="text-white">{prompt}</strong>”, the five likeliest words are:
      </p>
      <ul className="space-y-1.5 font-sans">
        {candidates.map((candidate, i) => (
          <li key={candidate.word} className="flex items-center gap-2.5" title={`Score ${candidate.score.toFixed(1)}`}>
            <span className="w-[104px] shrink-0 truncate text-right text-[14.5px] font-semibold text-[#F5EFE0]">
              {candidate.word}
              {candidate.word === actual && (
                <span className="text-[#34D399]" title="The word in the sentence">
                  {' '}
                  ✓
                </span>
              )}
            </span>
            <span className="relative h-[22px] min-w-0 flex-1 rounded-[4px] bg-white/[0.05]">
              <span
                data-bar
                className="absolute inset-y-0 left-0 rounded-r-[4px] bg-[#34D399] transition-[width] duration-150"
                style={{ width: `${Math.max(0.4, chances[i] * 100)}%` }}
              />
            </span>
            <span className="w-[54px] shrink-0 text-right font-mono text-[14px] font-semibold text-white">
              {percent(chances[i])}
            </span>
            <span className="w-[34px] shrink-0 text-right font-mono text-[13px] text-[#E8DFCA]/70">
              {draws.length > 0 ? `×${draws[i]}` : ''}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-60">
          <label htmlFor={sliderId} className="flex justify-between font-sans text-[14px] font-semibold text-[#F5EFE0]">
            Temperature <span className="font-mono text-[#F4C430]">T = {temperature.toFixed(1)}</span>
          </label>
          <input
            id={sliderId}
            type="range"
            min={0.1}
            max={1.5}
            step={0.1}
            value={temperature}
            onChange={(e) => {
              setTemperature(Number(e.target.value));
              setDraws([]);
            }}
            className="h-9 w-full cursor-pointer accent-[#F4C430]"
          />
        </div>
        <button type="button" onClick={draw} className={QUIET_BUTTON}>
          Draw 20 words
        </button>
      </div>
      <p className="font-sans text-[13px] leading-snug text-[#E8DFCA]/70">
        {temperature <= 0.4
          ? 'Low temperature: the model almost always takes the top word.'
          : temperature >= 1.2
            ? 'High temperature: unlikely words get a real chance.'
            : 'Scores are divided by the temperature before softmax.'}{' '}
        Shares are among these five words. ✓ marks the word that the sentence uses.
      </p>
    </div>
  );
};

/** Keeps the temperature when the panel remounts for another word. */
let sharedTemperature = 1;
function useSharedTemperature(): [number, (value: number) => void] {
  const [value, setValue] = useState(sharedTemperature);
  return [
    value,
    (next) => {
      sharedTemperature = next;
      setValue(next);
    },
  ];
}

/* ---------- Scaling laws ------------------------------------------------ */

/** Parameters and training tokens, in billions, from each model's paper. */
const LANGUAGE_MODELS: { name: string; params: number; tokens: number; dx: number; dy: number; end?: boolean }[] = [
  { name: 'GPT-3', params: 175, tokens: 300, dx: -9, dy: 4, end: true },
  { name: 'Gopher', params: 280, tokens: 300, dx: 9, dy: 14 },
  { name: 'PaLM', params: 540, tokens: 780, dx: 9, dy: 4 },
  { name: 'Chinchilla', params: 70, tokens: 1400, dx: -9, dy: -6, end: true },
];
const CHART = { w: 360, h: 250, left: 52, right: 12, top: 12, bottom: 42 };
const X_RANGE: [number, number] = [5, 2000];
const Y_RANGE: [number, number] = [100, 40000];
const logScale = (value: number, [lo, hi]: [number, number]) => Math.log(value / lo) / Math.log(hi / lo);
const chartX = (params: number) => CHART.left + logScale(params, X_RANGE) * (CHART.w - CHART.left - CHART.right);
const chartY = (tokens: number) => CHART.h - CHART.bottom - logScale(tokens, Y_RANGE) * (CHART.h - CHART.top - CHART.bottom);
const formatBillions = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)} trillion` : `${Math.round(n)} billion`;

const ScalingPanel: React.FC<{ onOpenWikiSlug: OpenWikiSlug }> = ({ onOpenWikiSlug }) => {
  const [exponent, setExponent] = useState(23.8);
  const sliderId = useId();
  // Compute is about 6 × parameters × tokens, and the best balance is about 20 tokens each.
  const params = Math.sqrt(10 ** exponent / 120) / 1e9;
  const tokens = params * 20;
  const mantissa = 10 ** (exponent % 1);

  return (
    <section className={`${CARD} min-w-0 space-y-3 p-4 md:p-5`}>
      <SectionTitle>Bigger model, or more text?</SectionTitle>
      <svg
        viewBox={`0 0 ${CHART.w} ${CHART.h}`}
        role="img"
        aria-label={`Log scale chart of model size against training text. GPT-3, Gopher, and PaLM sit below the line of 20 tokens per parameter. Chinchilla sits on it. The best model for the selected compute has ${formatBillions(params)} parameters.`}
        className="mx-auto block h-auto w-full max-w-[480px] rounded-xl border border-white/10 bg-[#050C18]"
        fontFamily="Inter, system-ui, sans-serif"
      >
        {[10, 100, 1000].map((v) => (
          <g key={v}>
            <line x1={chartX(v)} x2={chartX(v)} y1={CHART.top} y2={CHART.h - CHART.bottom} stroke="#FFFFFF" strokeOpacity="0.08" />
            <text x={chartX(v)} y={CHART.h - CHART.bottom + 15} textAnchor="middle" fontSize="13" fill="#E8DFCA" fillOpacity="0.75">
              {v === 1000 ? '1T' : `${v}B`}
            </text>
          </g>
        ))}
        {[100, 1000, 10000].map((v) => (
          <g key={v}>
            <line x1={CHART.left} x2={CHART.w - CHART.right} y1={chartY(v)} y2={chartY(v)} stroke="#FFFFFF" strokeOpacity="0.08" />
            <text x={CHART.left - 7} y={chartY(v) + 4} textAnchor="end" fontSize="13" fill="#E8DFCA" fillOpacity="0.75">
              {v >= 1000 ? `${v / 1000}T` : `${v}B`}
            </text>
          </g>
        ))}
        <text x={(CHART.w + CHART.left) / 2} y={CHART.h - 7} textAnchor="middle" fontSize="13" fill="#E8DFCA">
          Parameters
        </text>
        <text transform={`translate(13 ${(CHART.h - CHART.bottom) / 2 + 6}) rotate(-90)`} textAnchor="middle" fontSize="13" fill="#E8DFCA">
          Training tokens
        </text>
        <line x1={chartX(5)} y1={chartY(100)} x2={chartX(2000)} y2={chartY(40000)} stroke="#34D399" strokeWidth="2" strokeDasharray="6 5" />
        <text
          transform={`translate(${chartX(1500)} ${chartY(30000) - 9}) rotate(${(-Math.atan2(chartY(100) - chartY(40000), chartX(2000) - chartX(5)) * 180) / Math.PI})`}
          textAnchor="end"
          fontSize="13"
          fill="#E8DFCA"
        >
          20 tokens per parameter
        </text>
        {LANGUAGE_MODELS.map((m) => (
          <g key={m.name}>
            <title>{`${m.name}: ${formatBillions(m.params)} parameters, ${formatBillions(m.tokens)} tokens`}</title>
            <circle cx={chartX(m.params)} cy={chartY(m.tokens)} r="14" fill="transparent" />
            <circle cx={chartX(m.params)} cy={chartY(m.tokens)} r="5" fill="#5CE1E6" stroke="#050C18" strokeWidth="2" />
            <text
              x={chartX(m.params) + m.dx}
              y={chartY(m.tokens) + m.dy}
              textAnchor={m.end ? 'end' : 'start'}
              fontSize="13"
              fontWeight="600"
              fill="#F5EFE0"
            >
              {m.name}
            </text>
          </g>
        ))}
        <circle cx={chartX(params)} cy={chartY(tokens)} r="10" fill="none" stroke="#F4C430" strokeWidth="2.5" />
      </svg>
      <div>
        <label htmlFor={sliderId} className="flex justify-between gap-3 font-sans text-[14px] font-semibold text-[#F5EFE0]">
          Training compute
          <span className="font-mono text-[#F4C430]">
            {mantissa.toFixed(1)} × 10<sup>{Math.floor(exponent + 1e-9)}</sup> operations
          </span>
        </label>
        <input
          id={sliderId}
          type="range"
          min={22}
          max={26}
          step={0.1}
          value={exponent}
          onChange={(e) => setExponent(Number(e.target.value))}
          className="h-9 w-full cursor-pointer accent-[#F4C430]"
        />
        <p role="status" className="font-sans text-[14px] leading-snug text-[#E8DFCA]">
          Best balance: <strong className="text-white">{formatBillions(params)} parameters</strong> trained on{' '}
          <strong className="text-white">{formatBillions(tokens)} tokens</strong>.
        </p>
      </div>
      <Prose>
        <WikiInlineLink slug="Neural_scaling_law" onOpenWikiSlug={onOpenWikiSlug}>
          Scaling laws
        </WikiInlineLink>{' '}
        show error falling along a smooth curve as models, text, and compute grow together. In 2022, DeepMind’s
        Chinchilla beat Gopher, a model four times its size, on about the same compute. It had read almost five times
        as much text.
      </Prose>
      <Prose>
        The same attention step also reads protein chains.{' '}
        <WikiInlineLink slug="AlphaFold" onOpenWikiSlug={onOpenWikiSlug}>
          AlphaFold
        </WikiInlineLink>{' '}
        2 used it in 2020 to predict how proteins fold.
      </Prose>
    </section>
  );
};

/* ==========================================================================
 * MODAL SHELL
 * ======================================================================== */

const LabPanel: React.FC<Omit<ModernSystemsLabModalProps, 'isOpen'>> = ({
  initialTab = 'space',
  onClose,
  onSelectChapterId,
  onOpenWikiSlug,
}) => {
  const id = useId();
  const [tab, setTab] = useState<ActiveScienceLabTab>(initialTab);
  const isDesktop = useIsDesktop();
  const { panelStyle, dragHandleProps } = useDraggableWindow();
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => setTab(initialTab), [initialTab]);
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [tab]);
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

  const moveTab = (step: number) => {
    const next = TABS[(TABS.findIndex((t) => t.id === tab) + step + TABS.length) % TABS.length];
    setTab(next.id);
    tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${next.id}"]`)?.focus({ preventScroll: true });
  };

  const jump = onSelectChapterId
    ? (chapterId: string) => {
        onSelectChapterId(chapterId);
        onClose();
      }
    : undefined;

  return (
    <div className="pointer-events-auto fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-5">
      <button
        type="button"
        aria-label="Close Science Labs"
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
        className="relative flex h-[100dvh] w-full max-w-[1200px] flex-col overflow-hidden border-[#F4C430]/40 bg-[#080E1A]/[0.98] text-[#E8DFCA] shadow-[0_24px_64px_rgba(0,0,0,0.85)] outline-none backdrop-blur-xl md:h-[min(900px,calc(100dvh-40px))] md:rounded-2xl md:border"
        style={isDesktop ? panelStyle : undefined}
      >
        <header
          {...(isDesktop ? dragHandleProps : {})}
          className="flex shrink-0 items-center gap-3 px-4 pb-1 pt-[max(0.5rem,env(safe-area-inset-top))] md:cursor-grab md:pt-3"
        >
          <span aria-hidden="true" className="hidden select-none font-mono text-[14px] text-[#E8DFCA]/35 md:block">
            ⋮⋮
          </span>
          <h2
            id={`${id}-title`}
            className="min-w-0 flex-1 truncate font-serif text-[19px] font-semibold tracking-wide text-[#FBF6E9] md:text-[22px]"
          >
            <span aria-hidden="true">🔬 </span>Science Labs
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/[0.14] bg-white/[0.04] font-sans text-[16px] text-[#E8DFCA] transition hover:border-[#F4C430]/60 hover:text-[#F4C430] md:h-9 md:w-9 ${FOCUS_RING}`}
          >
            ✕
          </button>
        </header>
        <div
          ref={tabsRef}
          role="tablist"
          aria-label="Labs"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') moveTab(1);
            else if (e.key === 'ArrowLeft') moveTab(-1);
          }}
          className="flex shrink-0 border-b border-white/[0.09] px-1 md:px-3"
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
              onClick={() => setTab(t.id)}
              className={`min-h-[46px] flex-1 whitespace-nowrap border-b-2 px-2 font-sans text-[14.5px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#5CE1E6] md:flex-none md:px-4 ${
                t.id === tab
                  ? 'border-[#F4C430] text-[#F4C430]'
                  : 'border-transparent text-[#E8DFCA]/70 hover:text-white'
              }`}
            >
              <span aria-hidden="true">{t.icon} </span>
              <span className="md:hidden">{t.shortLabel}</span>
              <span className="hidden md:inline">{t.label}</span>
            </button>
          ))}
        </div>
        <div
          ref={bodyRef}
          id={`${id}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${tab}`}
          className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-5 md:pb-[max(1.5rem,env(safe-area-inset-bottom))] md:pt-4"
        >
          {tab === 'space' && <SpaceLab onOpenWikiSlug={onOpenWikiSlug} onJump={jump} />}
          {tab === 'internet' && <InternetLab onOpenWikiSlug={onOpenWikiSlug} onJump={jump} />}
          {tab === 'ai' && <AiLab onOpenWikiSlug={onOpenWikiSlug} onJump={jump} />}
        </div>
      </div>
    </div>
  );
};

/**
 * Interactive labs for the Space Race, the internet, and AI. A closed modal renders nothing,
 * so its canvases and simulations stop completely.
 */
export const ModernSystemsLabModal: React.FC<ModernSystemsLabModalProps> = ({ isOpen, ...panel }) =>
  isOpen ? createPortal(<LabPanel {...panel} />, document.body) : null;

export default ModernSystemsLabModal;
