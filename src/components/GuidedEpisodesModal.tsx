/**
 * Guided Episodes: `GuidedEpisodesModal` picks an episode, and `GuidedEpisodePlayerBar` plays it.
 *
 * The parent owns the open state, the playing episode, and the voiceover setting:
 *
 *   <GuidedEpisodesModal
 *     isOpen={isEpisodesOpen}
 *     onClose={() => setIsEpisodesOpen(false)}
 *     onPlayEpisode={setPlayingEpisode}
 *     isVoiceoverOn={isVoiceoverOn}
 *     onVoiceoverChange={setIsVoiceoverOn}
 *     onOpenWikiSlug={handleOpenWikiSlug}
 *   />
 *   {playingEpisode && (
 *     <GuidedEpisodePlayerBar
 *       episode={playingEpisode}
 *       isVoiceoverOn={isVoiceoverOn}
 *       onVoiceoverChange={setIsVoiceoverOn}
 *       onActivateStop={handleActivateStop}
 *       onExit={() => setPlayingEpisode(null)}
 *     />
 *   )}
 *
 * `onActivateStop` runs once for each stop, including the first. In App.tsx, it needs to:
 * 1. Open `stop.chapterId` with `goToChapter`, which also clears the campaign stage.
 * 2. Set the stage to `stop.subStageId ?? null`, after step 1.
 * 3. Set the vantage preset, and show exactly the overlays in `stop.overlayIds`.
 * 4. If `stop.camera` is set, pass it to `flyToCamera` after the globe's own chapter flight
 *    starts. That flight starts in an effect, which overrides a call in the same tick, so use a
 *    50 ms timeout.
 *
 * Hide the story drawer, the timeline, and the other HUD panels while an episode plays, as the
 * auto tour does, or pass their height as `bottomInsetPx`.
 */
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CAMPAIGN_SUB_TIMELINES } from '../data/campaignSubTimelines';
import {
  GUIDED_DOCUMENTARY_EPISODES,
  getEpisodeSeconds,
  type GuidedDocumentaryEpisode,
  type GuidedEpisodeStop,
} from '../data/guidedDocumentaryEpisodes';
import { getChapterGallery } from '../data/historicalImagery';
import { TIMELINE_EVENTS } from '../data/timelineData';
import { useDraggableWindow } from '../hooks/useDraggableWindow';
import { WikiRichText, type OpenWikiSlug } from '../utils/wikiAutoLinker';
import { ArchivalImageFrame } from './ArchivalImageFrame';
import { useIsDesktop } from './WikiPortalPopover';

/* -------------------------------------------------------------------------- */
/* Shared pieces                                                              */
/* -------------------------------------------------------------------------- */

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6]';

const ICON_PATHS = {
  play: 'M7 4.5v15l12.5-7.5z',
  pause: 'M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z',
  previous: 'M5 5h2.5v14H5zM19 5v14L8.5 12z',
  next: 'M16.5 5H19v14h-2.5zM5 5v14l10.5-7z',
  replay: 'M12 5V1.5L6.5 6.5 12 11.5V8a5 5 0 1 1-5 5H4a8 8 0 1 0 8-8z',
  soundOn:
    'M3 9v6h4l5 4.5v-15L7 9zM14.5 8.2v7.6a4.3 4.3 0 0 0 0-7.6zM14.5 3.6v2.2a6.6 6.6 0 0 1 0 12.4v2.2a8.7 8.7 0 0 0 0-16.8z',
  soundOff:
    'M3 9v6h4l5 4.5v-15L7 9zM21.5 9.9l-1.4-1.4-2.1 2.1-2.1-2.1-1.4 1.4 2.1 2.1-2.1 2.1 1.4 1.4 2.1-2.1 2.1 2.1 1.4-1.4-2.1-2.1z',
};

/** Drawn as SVG because phones replace characters such as ⏮ and ⏸ with color emoji. */
const Icon: React.FC<{ name: keyof typeof ICON_PATHS; size?: number }> = ({
  name,
  size = 20,
}) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="currentColor"
    className="shrink-0"
  >
    <path d={ICON_PATHS[name]} />
  </svg>
);

const CHAPTERS_BY_ID = new Map(TIMELINE_EVENTS.map((event) => [event.id, event]));

const getStopDate = ({ dateLabel, chapterId, subStageId }: GuidedEpisodeStop): string =>
  dateLabel ??
  CAMPAIGN_SUB_TIMELINES[chapterId]?.stages.find((stage) => stage.id === subStageId)
    ?.dateLabel ??
  CHAPTERS_BY_ID.get(chapterId)?.yearDisplay ??
  '';

const getEpisodeLength = (episode: GuidedDocumentaryEpisode): string =>
  `${episode.stops.length} stops · about ${Math.round(getEpisodeSeconds(episode) / 60)} min`;

const EpisodeCover: React.FC<{
  episode: GuidedDocumentaryEpisode;
  className: string;
  /** Hides the image from screen readers, for covers next to the episode's name */
  isDecorative?: boolean;
}> = ({ episode: { cover }, className, isDecorative }) => {
  const image = getChapterGallery(cover.chapterId).find((i) => i.title === cover.imageTitle);
  return image ? (
    <ArchivalImageFrame
      src={image.url}
      alt={isDecorative ? '' : image.title}
      loading="lazy"
      className={className}
    />
  ) : null;
};

const isSpeechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

/** iOS allows speech only after a tap has started some, so call this in the click handler. */
const unlockSpeech = () => {
  if (isSpeechSupported) window.speechSynthesis.speak(new SpeechSynthesisUtterance(''));
};

/* -------------------------------------------------------------------------- */
/* Episode picker                                                             */
/* -------------------------------------------------------------------------- */

export interface GuidedEpisodesModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The modal calls `onClose` right after this. */
  onPlayEpisode: (episode: GuidedDocumentaryEpisode) => void;
  isVoiceoverOn: boolean;
  onVoiceoverChange: (isOn: boolean) => void;
  onOpenWikiSlug: OpenWikiSlug;
}

export const GuidedEpisodesModal: React.FC<GuidedEpisodesModalProps> = ({
  isOpen,
  ...panelProps
}) => {
  // This state outlives the panel, so reopening returns to the same episode.
  const [selectedId, setSelectedId] = useState(GUIDED_DOCUMENTARY_EPISODES[0].id);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  if (!isOpen) return null;
  return createPortal(
    <EpisodesPanel
      {...panelProps}
      selectedId={selectedId}
      onSelect={(id) => {
        setSelectedId(id);
        setIsDetailOpen(true);
      }}
      isDetailOpen={isDetailOpen}
      onBack={() => setIsDetailOpen(false)}
    />,
    document.body
  );
};

const EpisodesPanel: React.FC<
  Omit<GuidedEpisodesModalProps, 'isOpen'> & {
    selectedId: string;
    onSelect: (id: string) => void;
    /** Phones show either the list or one episode. Larger screens show both. */
    isDetailOpen: boolean;
    onBack: () => void;
  }
> = ({
  onClose,
  onPlayEpisode,
  isVoiceoverOn,
  onVoiceoverChange,
  onOpenWikiSlug,
  selectedId,
  onSelect,
  isDetailOpen,
  onBack,
}) => {
  const titleId = useId();
  const isDesktop = useIsDesktop();
  const { panelStyle, dragHandleProps } = useDraggableWindow();
  const panelRef = useRef<HTMLDivElement>(null);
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

  const selected =
    GUIDED_DOCUMENTARY_EPISODES.find((episode) => episode.id === selectedId) ??
    GUIDED_DOCUMENTARY_EPISODES[0];

  const play = (episode: GuidedDocumentaryEpisode) => {
    if (isVoiceoverOn) unlockSpeech();
    onPlayEpisode(episode);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-5">
      <button
        type="button"
        aria-label="Close guided episodes"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/60"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-draggable-panel
        onKeyDown={(e) => {
          // The timeline steps through chapters on arrow keys pressed on window.
          if (e.key.startsWith('Arrow')) e.stopPropagation();
        }}
        className="relative flex h-[100dvh] w-full max-w-[1120px] flex-col overflow-hidden border-[#F4C430]/40 bg-[#070D19]/[0.98] text-[#E8DFCA] shadow-[0_24px_64px_rgba(0,0,0,0.85)] outline-none backdrop-blur-xl md:h-[min(860px,calc(100dvh-40px))] md:rounded-2xl md:border"
        style={isDesktop ? panelStyle : undefined}
      >
        <header
          {...(isDesktop ? dragHandleProps : {})}
          className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:cursor-grab md:py-3"
        >
          <h2
            id={titleId}
            className="min-w-0 flex-1 font-serif text-[19px] font-semibold tracking-wide text-[#FBF6E9] md:text-[22px]"
          >
            Guided episodes
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/[0.14] bg-white/[0.04] font-sans text-[16px] transition hover:border-[#F4C430]/60 hover:text-[#F4C430] md:h-9 md:w-9 ${FOCUS_RING}`}
          >
            ✕
          </button>
        </header>

        <div className="flex min-h-0 flex-1">
          <ul
            className={`${
              isDetailOpen ? 'hidden' : 'block'
            } w-full space-y-1 overflow-y-auto overscroll-contain p-2 pb-[max(1rem,env(safe-area-inset-bottom))] md:block md:w-[380px] md:shrink-0 md:border-r md:border-white/[0.08] md:p-3`}
          >
            {GUIDED_DOCUMENTARY_EPISODES.map((episode) => (
              <EpisodeRow
                key={episode.id}
                episode={episode}
                isSelected={episode.id === selected.id}
                onSelect={() => onSelect(episode.id)}
                onPlay={() => play(episode)}
              />
            ))}
          </ul>

          <div
            className={`${isDetailOpen ? 'flex' : 'hidden'} min-w-0 flex-1 flex-col md:flex`}
          >
            <button
              type="button"
              onClick={onBack}
              className={`flex min-h-[44px] shrink-0 items-center gap-2 border-b border-white/[0.08] px-4 font-sans text-[14px] font-semibold text-[#5CE1E6] md:hidden ${FOCUS_RING}`}
            >
              <span aria-hidden="true">←</span> All episodes
            </button>
            <EpisodeDetail
              key={selected.id}
              episode={selected}
              onOpenWikiSlug={onOpenWikiSlug}
            />
            <div className="flex shrink-0 items-center gap-3 border-t border-white/10 bg-[#0A1322] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:px-7">
              <button
                type="button"
                role="switch"
                aria-checked={isVoiceoverOn}
                onClick={() => onVoiceoverChange(!isVoiceoverOn)}
                className={`flex min-h-[48px] shrink-0 items-center gap-2 rounded-xl border px-3.5 font-sans text-[14px] font-semibold transition ${FOCUS_RING} ${
                  isVoiceoverOn
                    ? 'border-[#5CE1E6]/50 bg-[#5CE1E6]/10 text-[#CFF6F8]'
                    : 'border-white/20 bg-white/[0.04] text-[#E8DFCA]/80'
                }`}
              >
                <Icon name={isVoiceoverOn ? 'soundOn' : 'soundOff'} />
                Voice {isVoiceoverOn ? 'on' : 'off'}
              </button>
              <button
                type="button"
                onClick={() => play(selected)}
                className={`flex min-h-[48px] min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-[#F4C430] px-4 font-sans text-[15px] font-bold text-[#0A101C] shadow-[0_6px_22px_rgba(244,196,48,0.28)] transition hover:bg-[#FFD75E] md:ml-auto md:max-w-[260px] ${FOCUS_RING} focus-visible:outline-offset-2`}
              >
                <Icon name="play" /> Play Episode
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const EpisodeRow: React.FC<{
  episode: GuidedDocumentaryEpisode;
  isSelected: boolean;
  onSelect: () => void;
  onPlay: () => void;
}> = ({ episode, isSelected, onSelect, onPlay }) => (
  <li
    className={`flex items-center gap-1 rounded-xl border border-transparent pr-1.5 transition hover:bg-white/[0.05] ${
      isSelected ? 'md:border-white/15 md:bg-white/[0.07]' : ''
    }`}
  >
    <button
      type="button"
      aria-current={isSelected ? 'true' : undefined}
      onClick={onSelect}
      className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left ${FOCUS_RING}`}
    >
      <EpisodeCover
        episode={episode}
        isDecorative
        className="h-[62px] w-[78px] shrink-0 rounded-lg border border-white/10"
      />
      <span className="min-w-0">
        <span className="block font-serif text-[17px] font-semibold leading-tight text-[#FBF6E9]">
          {episode.shortTitle}
        </span>
        <span className="mt-1 block font-sans text-[13px]" style={{ color: episode.accentColor }}>
          {episode.eraLabel}
        </span>
        <span className="block font-sans text-[13px] text-[#E8DFCA]/65">
          {getEpisodeLength(episode)}
        </span>
      </span>
    </button>
    <button
      type="button"
      aria-label={`Play ${episode.shortTitle}`}
      onClick={onPlay}
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#F4C430]/50 bg-[#F4C430]/10 text-[#F4C430] transition hover:bg-[#F4C430] hover:text-[#0A101C] ${FOCUS_RING}`}
    >
      <Icon name="play" />
    </button>
  </li>
);

const EpisodeDetail: React.FC<{
  episode: GuidedDocumentaryEpisode;
  onOpenWikiSlug: OpenWikiSlug;
}> = ({ episode, onOpenWikiSlug }) => (
  <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
    <EpisodeCover episode={episode} className="h-[170px] w-full md:h-[220px]" />
    <div className="px-4 pb-8 pt-4 md:px-7 md:pt-5">
      <p className="font-sans text-[13.5px] font-semibold" style={{ color: episode.accentColor }}>
        {episode.eraLabel} · {getEpisodeLength(episode)}
      </p>
      <h3 className="mt-1.5 font-serif text-[23px] font-semibold leading-tight text-[#FBF6E9] md:text-[27px]">
        {episode.title}
      </h3>
      <p className="mt-3 max-w-[66ch] font-sans text-[15px] leading-relaxed text-[#E8DFCA]/90">
        {episode.summary}
      </p>
      <ol className="mt-6 space-y-5">
        {episode.stops.map((stop) => (
          <li key={stop.stopNumber} className="flex gap-3.5">
            <span
              aria-hidden="true"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full border font-sans text-[14px] font-semibold"
              style={{ borderColor: `${episode.accentColor}80`, color: episode.accentColor }}
            >
              {stop.stopNumber}
            </span>
            <div className="min-w-0">
              <h4 className="font-serif text-[17px] font-semibold leading-snug text-[#FBF6E9]">
                {stop.headline}
              </h4>
              <p className="font-sans text-[13px] text-[#E8DFCA]/65">{getStopDate(stop)}</p>
              <p className="mt-1.5 max-w-[66ch] font-sans text-[14.5px] leading-relaxed text-[#E8DFCA]/85">
                <WikiRichText text={stop.narrationText} onOpenWikiSlug={onOpenWikiSlug} />
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  </div>
);

/* -------------------------------------------------------------------------- */
/* Narration timing                                                           */
/* -------------------------------------------------------------------------- */

/** A piece of the narration. `start` and `end` are shares of the whole text, from 0 to 1. */
interface NarrationPart {
  text: string;
  start: number;
  end: number;
}

/** Chrome can cut off an utterance after about 15 seconds, so each one stays short. */
const MAX_UTTERANCE_CHARS = 200;
/** Two lines on a desktop and up to three on a phone */
const MAX_CAPTION_CHARS = 96;

/** Splits a long sentence into parts of similar length, after a comma where there is one. */
function splitSentence(sentence: string, maxChars: number): string[] {
  if (sentence.length <= maxChars) return [sentence];
  const target = sentence.length / Math.ceil(sentence.length / maxChars);
  let cut = -1;
  let bestCost = Infinity;
  for (const { index, 0: gap } of sentence.matchAll(/[,;:]? /g)) {
    const end = index + gap.length;
    if (end > maxChars) break;
    const cost = Math.abs(end - target) - (gap.length > 1 ? maxChars / 4 : 0);
    if (cost < bestCost) {
      bestCost = cost;
      cut = end;
    }
  }
  if (cut === -1) return [sentence];
  return [sentence.slice(0, cut), ...splitSentence(sentence.slice(cut), maxChars)];
}

function splitNarration(text: string, maxChars: number): NarrationPart[] {
  // The space after the punctuation keeps `3.5` and `1,000` whole.
  const sentences = text.match(/[\s\S]+?(?:[.!?][”’]*\s+|$)/g) ?? [text];
  let offset = 0;
  return sentences
    .flatMap((sentence) => splitSentence(sentence, maxChars))
    .map((part) => {
      const start = offset / text.length;
      offset += part.length;
      return { text: part, start, end: offset / text.length };
    });
}

const TICK_MS = 200;
/** Silence before the voice starts, while the globe begins to move */
const LEAD_IN_MS = 700;
const BETWEEN_STOPS_MS = 1200;
/** The voice counts as missing if it takes longer than this to start. */
const SPEECH_START_TIMEOUT_MS = 5000;
/** Slower than any normal voice, so only stalled speech reaches the limit */
const SLOWEST_SPEECH_MS_PER_CHAR = 200;
/** How far captions may run ahead of the last word that the browser reported */
const CAPTION_LEAD_CHARS = 25;

interface PlayerPosition {
  index: number;
  /** Share of the stop's narration that has played, from 0 to 1 */
  progress: number;
  /** Changes on every jump, so that returning to the same stop restarts it */
  visit: number;
}

/**
 * Plays an episode. A timer moves `progress` through each stop over `holdSeconds`. With
 * voiceover on, the timer waits for the voice at the end of each spoken part, and it takes
 * over completely if speech is missing, fails, or stalls.
 */
function useEpisodePlayback({
  stops,
  isVoiceoverOn,
  onVoiceFailure,
}: {
  stops: GuidedEpisodeStop[];
  isVoiceoverOn: boolean;
  onVoiceFailure: () => void;
}) {
  const [{ index, progress, visit }, setPosition] = useState<PlayerPosition>({
    index: 0,
    progress: 0,
    visit: 0,
  });
  const [isPlaying, setIsPlaying] = useState(true);
  const stop = stops[index];
  const isStopDone = progress >= 1;
  const isFinished = isStopDone && index === stops.length - 1;
  const isRunning = isPlaying && !isStopDone;

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const onVoiceFailureRef = useRef(onVoiceFailure);
  onVoiceFailureRef.current = onVoiceFailure;
  /** The timer can't move `progress` past this. */
  const limitRef = useRef(1);
  /** Browsers can discard an utterance that nothing refers to before it ends. */
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const goTo = useCallback((nextIndex: number) => {
    setPosition((prev) => ({ index: nextIndex, progress: 0, visit: prev.visit + 1 }));
  }, []);

  /** Moves forward only, so a late event can't rewind the captions. */
  const advanceTo = useCallback((getProgress: (current: number) => number) => {
    setPosition((prev) => {
      const next = Math.max(prev.progress, getProgress(prev.progress));
      return next === prev.progress ? prev : { ...prev, progress: next };
    });
  }, []);

  useEffect(() => {
    if (!isRunning || !isVoiceoverOn) return;
    if (!isSpeechSupported) {
      onVoiceFailureRef.current();
      return;
    }
    const synth = window.speechSynthesis;
    const { length } = stop.narrationText;
    const parts = splitNarration(stop.narrationText, MAX_UTTERANCE_CHARS);
    // `cancel()` fires events on old utterances, so each run ignores events after its cleanup.
    let isCurrent = true;
    let timer = 0;
    const fail = () => {
      if (isCurrent) onVoiceFailureRef.current();
    };
    const failAfter = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(fail, ms);
    };

    const speak = (partIndex: number) => {
      const part = parts[partIndex];
      if (!part) {
        advanceTo(() => 1);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(part.text);
      utterance.lang = 'en-US';
      utterance.rate = 0.96;
      utterance.onstart = () => {
        if (!isCurrent) return;
        // Stay short of the end, because reaching it finishes the stop.
        limitRef.current = part.end - 1 / length;
        failAfter(SPEECH_START_TIMEOUT_MS + part.text.length * SLOWEST_SPEECH_MS_PER_CHAR);
      };
      utterance.onboundary = ({ charIndex }) => {
        if (!isCurrent) return;
        const spoken = part.start + charIndex / length;
        limitRef.current = Math.min(part.end - 1 / length, spoken + CAPTION_LEAD_CHARS / length);
        advanceTo(() => spoken);
      };
      utterance.onend = () => {
        if (!isCurrent) return;
        advanceTo((current) => (partIndex < parts.length - 1 ? part.end : current));
        speak(partIndex + 1);
      };
      utterance.onerror = fail;
      utteranceRef.current = utterance;
      failAfter(SPEECH_START_TIMEOUT_MS);
      synth.speak(utterance);
    };

    synth.cancel();
    // After a pause, the voice repeats the part it was in, so the captions go back with it.
    const firstPart = parts.findIndex((part) => part.end > progressRef.current);
    const { start } = parts[firstPart];
    limitRef.current = start;
    setPosition((prev) => (prev.progress === start ? prev : { ...prev, progress: start }));
    timer = window.setTimeout(() => speak(firstPart), LEAD_IN_MS);
    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
      limitRef.current = 1;
      synth.cancel();
    };
  }, [isRunning, isVoiceoverOn, visit, stop, advanceTo]);

  useEffect(() => {
    if (!isRunning) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      // The cap keeps a laptop that wakes from sleep from skipping ahead.
      const seconds = Math.min(now - last, 1000) / 1000;
      last = now;
      advanceTo((current) => Math.min(limitRef.current, current + seconds / stop.holdSeconds));
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [isRunning, visit, stop, advanceTo]);

  useEffect(() => {
    if (!isPlaying || !isStopDone || isFinished) return;
    const timer = window.setTimeout(() => goTo(index + 1), BETWEEN_STOPS_MS);
    return () => window.clearTimeout(timer);
  }, [isPlaying, isStopDone, isFinished, index, goTo]);

  // Speech can outlive the page that started it.
  useEffect(() => {
    if (!isSpeechSupported) return;
    const onPageHide = () => {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    };
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, []);

  return { index, progress, visit, stop, isPlaying, setIsPlaying, isFinished, goTo };
}

/* -------------------------------------------------------------------------- */
/* Episode player                                                             */
/* -------------------------------------------------------------------------- */

export interface GuidedEpisodePlayerBarProps {
  episode: GuidedDocumentaryEpisode;
  isVoiceoverOn: boolean;
  /** Also called with `false` when the browser can't speak, and captions continue on a timer. */
  onVoiceoverChange: (isOn: boolean) => void;
  /** Called once for each stop, including the first */
  onActivateStop: (stop: GuidedEpisodeStop) => void;
  onExit: () => void;
  /** Space to leave below the bar, such as the height of the timeline */
  bottomInsetPx?: number;
}

/** Starts again from the first stop when `episode` changes. */
export const GuidedEpisodePlayerBar: React.FC<GuidedEpisodePlayerBarProps> = (props) => (
  <PlayerBar key={props.episode.id} {...props} />
);

const PlayerButton: React.FC<{
  label: string;
  icon: keyof typeof ICON_PATHS;
  onClick: () => void;
  isDisabled?: boolean;
}> = ({ label, icon, onClick, isDisabled }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    disabled={isDisabled}
    onClick={onClick}
    className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#E8DFCA] transition hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-30 ${FOCUS_RING}`}
  >
    <Icon name={icon} />
  </button>
);

const PlayerBar: React.FC<GuidedEpisodePlayerBarProps> = ({
  episode,
  isVoiceoverOn,
  onVoiceoverChange,
  onActivateStop,
  onExit,
  bottomInsetPx = 0,
}) => {
  const { stops, accentColor } = episode;
  const [hasVoiceFailed, setHasVoiceFailed] = useState(false);
  const { index, progress, visit, stop, isPlaying, setIsPlaying, isFinished, goTo } =
    useEpisodePlayback({
      stops,
      isVoiceoverOn,
      onVoiceFailure: () => {
        setHasVoiceFailed(true);
        onVoiceoverChange(false);
      },
    });

  // The parent can pass a new callback on every render without activating the stop again.
  const onActivateStopRef = useRef(onActivateStop);
  onActivateStopRef.current = onActivateStop;
  useEffect(() => {
    onActivateStopRef.current(stop);
  }, [stop, visit]);

  const barRef = useRef<HTMLElement>(null);
  useEffect(() => barRef.current?.focus({ preventScroll: true }), []);

  const captions = useMemo(
    () => splitNarration(stop.narrationText, MAX_CAPTION_CHARS),
    [stop]
  );
  const caption = captions.find((part) => part.end > progress) ?? captions[captions.length - 1];

  const playStop = (nextIndex: number) => {
    if (isVoiceoverOn) unlockSpeech();
    // Jumping back after the end plays again. Otherwise, a paused episode stays paused.
    if (isFinished) setIsPlaying(true);
    goTo(nextIndex);
  };
  const togglePlay = () => {
    if (isFinished) {
      playStop(0);
      return;
    }
    if (!isPlaying && isVoiceoverOn) unlockSpeech();
    setIsPlaying(!isPlaying);
  };
  const toggleVoiceover = () => {
    if (!isVoiceoverOn) unlockSpeech();
    setHasVoiceFailed(false);
    onVoiceoverChange(!isVoiceoverOn);
  };

  return (
    <section
      ref={barRef}
      tabIndex={-1}
      aria-label={`Guided episode: ${episode.shortTitle}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onExit();
        else if (e.key === 'ArrowRight' && index < stops.length - 1) playStop(index + 1);
        else if (e.key === 'ArrowLeft') playStop(Math.max(0, index - 1));
        else if (!e.key.startsWith('Arrow')) return;
        // The timeline also steps through chapters on arrow keys.
        e.stopPropagation();
        e.preventDefault();
      }}
      className="pointer-events-auto fixed inset-x-2 z-40 mx-auto max-w-[680px] rounded-2xl border border-[#F4C430]/35 bg-[#080E1A]/95 px-3 pb-2 pt-2 text-[#E8DFCA] shadow-[0_18px_48px_rgba(0,0,0,0.75)] outline-none backdrop-blur-xl md:px-5 md:pb-3 md:pt-3"
      style={{ bottom: `calc(max(0.5rem, env(safe-area-inset-bottom)) + ${bottomInsetPx}px)` }}
    >
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate font-sans text-[13px] text-[#E8DFCA]/70">
          <span className="font-semibold" style={{ color: accentColor }}>
            {getStopDate(stop)}
          </span>
          {' · '}
          {episode.shortTitle}
        </p>
        <button
          type="button"
          onClick={onExit}
          className={`-mr-1 flex h-11 shrink-0 items-center gap-1.5 rounded-lg px-2.5 font-sans text-[14px] font-semibold text-[#E8DFCA]/85 transition hover:bg-white/10 hover:text-white md:h-9 ${FOCUS_RING}`}
        >
          <span aria-hidden="true">✕</span> Exit
        </button>
      </div>

      <h2 className="font-serif text-[18px] font-semibold leading-tight text-[#FBF6E9] md:text-[21px]">
        {stop.headline}
      </h2>
      {/* The height is fixed so that the bar doesn't jump. Screen readers stay quiet while the voice reads. */}
      <p
        aria-live={isVoiceoverOn ? 'off' : 'polite'}
        className="mt-1.5 h-[4.5em] font-sans text-[15px] leading-[1.5] text-[#F5EFE0] md:h-[3em] md:text-[16px]"
      >
        {caption.text}
      </p>

      <div className="flex">
        {stops.map(({ stopNumber, headline }, i) => (
          <button
            key={stopNumber}
            type="button"
            aria-label={`Stop ${stopNumber}: ${headline}`}
            aria-current={i === index ? 'step' : undefined}
            title={headline}
            onClick={() => playStop(i)}
            className={`group flex h-9 min-w-0 items-center justify-center rounded transition-[flex-grow] duration-300 ${FOCUS_RING}`}
            style={{ flexGrow: i === index ? 2.5 : 1, flexBasis: 0 }}
          >
            <span
              className={`h-2 overflow-hidden rounded-full bg-white/20 transition group-hover:bg-white/45 ${
                i === index ? 'w-[88%]' : 'w-2'
              }`}
              style={i < index ? { backgroundColor: accentColor } : undefined}
            >
              {i === index && (
                <span
                  className="block h-full rounded-full transition-[width] duration-200 ease-linear"
                  style={{ width: `${progress * 100}%`, backgroundColor: accentColor }}
                />
              )}
            </span>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1">
        <PlayerButton
          label={index === 0 ? 'Restart this stop' : 'Previous stop'}
          icon="previous"
          onClick={() => playStop(Math.max(0, index - 1))}
        />
        <button
          type="button"
          aria-label={isFinished ? 'Replay the episode' : isPlaying ? 'Pause' : 'Play'}
          onClick={togglePlay}
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#F4C430] text-[#0A101C] transition hover:bg-[#FFD75E] ${FOCUS_RING} focus-visible:outline-offset-2`}
        >
          <Icon name={isFinished ? 'replay' : isPlaying ? 'pause' : 'play'} size={24} />
        </button>
        <PlayerButton
          label="Next stop"
          icon="next"
          isDisabled={index === stops.length - 1}
          onClick={() => playStop(index + 1)}
        />
        <p
          role="status"
          className="min-w-0 flex-1 px-1.5 font-sans text-[13px] leading-tight text-[#E8DFCA]/70"
        >
          {isFinished
            ? 'End of episode'
            : hasVoiceFailed
            ? 'Voice unavailable. Captions continue.'
            : `Stop ${stop.stopNumber} of ${stops.length}`}
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={isVoiceoverOn}
          aria-label="Voiceover"
          onClick={toggleVoiceover}
          className={`flex h-11 shrink-0 items-center gap-2 rounded-xl border px-3 font-sans text-[13.5px] font-semibold transition ${FOCUS_RING} ${
            isVoiceoverOn
              ? 'border-[#5CE1E6]/50 bg-[#5CE1E6]/10 text-[#CFF6F8]'
              : 'border-white/20 bg-white/[0.04] text-[#E8DFCA]/80'
          }`}
        >
          <Icon name={isVoiceoverOn ? 'soundOn' : 'soundOff'} />
          Voice {isVoiceoverOn ? 'on' : 'off'}
        </button>
      </div>
    </section>
  );
};

export default GuidedEpisodesModal;
