import React, { useDeferredValue, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useDraggableWindow } from '../hooks/useDraggableWindow';
import { OpenWikiSlug, WikiInlineLink, WikiRichText, wikiArticleUrl } from '../utils/wikiAutoLinker';
import {
  AlphabetMorphCanvas,
  ArchaicGreekSign,
  AtlatlCanvas,
  GREEK_VOWELS,
  INDUSTRY_STEPS,
  IndustryId,
  Ledger,
  LetterId,
  LithicToolkitCanvas,
  MAX_WORD_LENGTH,
  RebusCanvas,
  ROMAN_LETTERS,
  SCRIPT_SIGNS,
  STAGE_COUNT,
  ScriptTile,
  SignArt,
  SignArtId,
  StageGlyph,
  THROW_SPEEDS,
  TOKEN_KINDS,
  TokenIcon,
  TokenKind,
  TokenLedgerCanvas,
  cleanInput,
  egyptianBlocks,
  furnaceHeat,
  meltingPoint,
  romanLettersFor,
  throwRange,
  toAkkadian,
  toEgyptian,
  toGreek,
  toOldPersian,
  toPhoenician,
} from './WritingEvolutionCanvases';

export type ActiveWritingLabTab = 'alphabet' | 'cradles' | 'stone-age';

export interface WritingAndPrehistoryModalProps {
  isOpen: boolean;
  initialTab?: ActiveWritingLabTab;
  onClose: () => void;
  onSelectChapterId?: (chapterId: string) => void;
  onOpenWikiSlug: (slug: string, title?: string) => void;
}

const TABS: { id: ActiveWritingLabTab; icon: string; label: string; shortLabel: string }[] = [
  { id: 'alphabet', icon: '🔤', label: 'Ox head to A', shortLabel: 'Alphabet' },
  { id: 'cradles', icon: '🏺', label: 'Clay tokens to poetry', shortLabel: 'Writing' },
  { id: 'stone-age', icon: '🪨', label: 'Stone tools and brains', shortLabel: 'Tools' },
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
const RANGE = 'h-11 w-full min-w-0 cursor-pointer accent-[#F4C430] md:h-8';
const pickStyle = (active: boolean) =>
  active ? 'border-[#F4C430]/70 bg-[#F4C430]/15' : 'border-white/10 bg-white/[0.035] hover:border-white/30';

/** Pins a bar to the top of the scroll area and covers the text that passes under it. */
const PINNED_BAR =
  "sticky top-0 z-20 -mx-3 border-b border-white/10 bg-[#080E1A]/95 px-3 py-2 backdrop-blur-md after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-3 after:bg-gradient-to-b after:from-[#080E1A]/80 after:to-transparent after:content-['']";
/** A canvas takes 30% of a phone screen. Short landscape screens have no room to pin it. */
const PINNED_CANVAS = '[&>canvas]:!h-[clamp(190px,30dvh,300px)] [@media(max-height:500px)]:relative';

/**
 * Keeps a canvas in view on phones while its controls scroll below it. Put the stage directly
 * inside the column that holds those controls, because a sticky box can't leave its parent.
 */
const StickyStage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div data-lab-stage className={useIsDesktop() ? undefined : `${PINNED_BAR} ${PINNED_CANVAS}`}>
    {children}
  </div>
);

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h4 className="font-serif text-[17px] font-semibold leading-snug text-[#FBF6E9]">{children}</h4>
);

const Prose: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="font-sans text-[14.5px] leading-relaxed text-[#E8DFCA]/90">{children}</p>
);

const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="font-sans text-[13px] leading-snug text-[#E8DFCA]/70">{children}</p>
);

const Segmented = <T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) => (
  <div role="group" aria-label={label} className="flex min-w-0 rounded-xl border border-white/10 bg-white/[0.04] p-0.5">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
        className={`min-h-[44px] flex-auto whitespace-nowrap rounded-[10px] px-2.5 font-sans text-[13.5px] font-semibold transition md:min-h-[34px] md:px-3 ${FOCUS_RING} ${
          option.value === value ? 'bg-[#5CE1E6]/20 text-[#CFF6F8]' : 'text-[#E8DFCA]/70 hover:text-white'
        }`}
      >
        {option.label}
      </button>
    ))}
  </div>
);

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
    <span aria-hidden="true" className={`relative h-6 w-10 shrink-0 rounded-full transition ${checked ? 'bg-[#34D399]' : 'bg-white/20'}`}>
      <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${checked ? 'left-5' : 'left-1'}`} />
    </span>
    <span className="min-w-0">
      <span className="block text-[14px] font-semibold leading-snug text-[#F5EFE0]">{label}</span>
      {note && <span className="block text-[13px] leading-snug text-[#E8DFCA]/70">{note}</span>}
    </span>
  </button>
);

type WikiPair = [slug: string, title: string];

/** Opens an article in the atlas reader, or in a new tab on a modified click. */
const wikiClick = (slug: string, title: string, onOpenWikiSlug: OpenWikiSlug) => (e: React.MouseEvent) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  onOpenWikiSlug(slug, title);
};

const WikiChips: React.FC<{ links: WikiPair[]; onOpenWikiSlug: OpenWikiSlug }> = ({ links, onOpenWikiSlug }) => (
  <ul className="flex flex-wrap gap-2" aria-label="Wikipedia articles">
    {links.map(([slug, title]) => (
      <li key={slug} className="max-w-full">
        <a
          href={wikiArticleUrl(slug)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={wikiClick(slug, title, onOpenWikiSlug)}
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

/** Local fonts first: Segoe UI Historic covers these scripts on Windows. */
const SCRIPT_FONT = {
  phoenician: "'Noto Sans Phoenician', 'Segoe UI Historic', sans-serif",
  egyptian: "'Noto Sans Egyptian Hieroglyphs', 'Segoe UI Historic', sans-serif",
  cuneiform: "'Noto Sans Cuneiform', 'Segoe UI Historic', sans-serif",
  persian: "'Noto Sans Old Persian', 'Segoe UI Historic', sans-serif",
  brahmi: "'Noto Sans Brahmi', 'Segoe UI Historic', sans-serif",
  ethiopic: "'Noto Sans Ethiopic', Kefa, Nyala, sans-serif",
  linearA: "'Noto Sans Linear A', sans-serif",
};

/* ==========================================================================
 * TAB 1: ALPHABET
 * ======================================================================== */

interface Relatives {
  ethiopic: string;
  hebrew: string;
  arabic: string;
  brahmi: string;
  devanagari: string;
  greek: string;
  cyrillic: string;
}

interface LetterCopy {
  id: LetterId;
  /** Semitic name and its meaning. */
  name: string;
  meaning: string;
  /** Egyptian sign usually matched with the letter. */
  model: string;
  /** Sound in Phoenician, Greek, and Latin. */
  sounds: [string, string, string];
  story: string[];
  /** Set when scholars don't agree on the picture. */
  doubt?: string;
  relatives: Relatives;
}

const family = (signs: string): Relatives => {
  const [ethiopic, hebrew, arabic, brahmi, devanagari, greek, cyrillic] = signs.split(' ').map((s) => (s === '-' ? '' : s));
  return { ethiopic, hebrew, arabic, brahmi, devanagari, greek, cyrillic };
};

const LETTERS: LetterCopy[] = [
  {
    id: 'A', name: 'ʾālep', meaning: 'ox', model: '𓃾', sounds: ['ʾ, a catch in the throat', 'a', 'a'],
    story: [
      'Canaanite speakers in Sinai drew an ox head for the first sound of their word for ox. Phoenician scribes laid the head on its side.',
      'Greek had no use for the throat catch, so Greeks gave the sign to the vowel a. A wine jug from Athens, about 740 BCE, still shows it on its side. Later writers stood it on its horns.',
    ],
    relatives: family('አ א ا 𑀅 अ Α А'),
  },
  {
    id: 'B', name: 'bēt', meaning: 'house', model: '𓉐', sounds: ['b', 'b', 'b'],
    story: [
      'The sign is the floor plan of a house with a doorway. Egyptians read it as pr. Canaanite speakers used their own word for house and kept only its first sound.',
      'The names of the first two letters, ʾālep and bēt, became the word alphabet.',
    ],
    relatives: family('በ ב ب 𑀩 ब Β Б'),
  },
  {
    id: 'C', name: 'gīmel', meaning: 'throwing stick', model: '𓌙', sounds: ['g', 'g', 'k'],
    story: [
      'Greeks wrote this letter for g. Etruscan had no separate g sound, so Etruscans used it for k.',
      'Romans learned it from them and wrote C for both sounds until about 230 BCE.',
    ],
    doubt: 'A later tradition links the name to the camel.',
    relatives: family('ገ ג ج 𑀕 ग Γ Г'),
  },
  {
    id: 'D', name: 'dālet', meaning: 'door', model: '𓉿', sounds: ['d', 'd', 'd'],
    story: [
      'A door leaf became a triangle in Phoenicia and Greece. The mouth of the river Nile took its name, delta, from the Greek shape.',
      'Western Greeks rounded one side, and Romans kept that form.',
    ],
    doubt: 'Some early inscriptions use a fish, dag, for this sound.',
    relatives: family('ደ ד د 𑀥 ध Δ Д'),
  },
  {
    id: 'E', name: 'hē', meaning: 'a cry of joy, perhaps', model: '𓀠', sounds: ['h', 'e', 'e'],
    story: [
      'A person with raised arms lost the head and turned into a comb with three teeth.',
      'Many Greek dialects used a different letter for h, so this sign was free for the vowel e.',
    ],
    doubt: 'The picture is clear, but the word behind it isn’t certain.',
    relatives: family('ሀ ה ه 𑀳 ह Ε Е'),
  },
  {
    id: 'F', name: 'wāw', meaning: 'hook or peg', model: '𓌉', sounds: ['w', 'w', 'f'],
    story: [
      'One Phoenician letter gave Latin five: F, U, V, W, and Y. Early Greeks split it into Ϝ for the consonant w and Υ for the vowel u.',
      'Athens soon dropped Ϝ. Etruscans and Romans kept it and used it for f.',
    ],
    doubt: 'The model may be a mace or a hook.',
    relatives: family('ወ ו و 𑀯 व Ϝ -'),
  },
  {
    id: 'G', name: 'gīmel', meaning: 'throwing stick', model: '𓌙', sounds: ['g', 'g', 'g'],
    story: [
      'G is a Roman invention. About 230 BCE, someone added a stroke to C to tell g from k. Plutarch credits a schoolmaster, Spurius Carvilius Ruga.',
      'The new letter took the seventh place in the alphabet, which Z had left empty.',
    ],
    relatives: family('ገ ג ج 𑀕 ग Γ Г'),
  },
  {
    id: 'H', name: 'ḥēt', meaning: 'fence or courtyard', model: '𓉗', sounds: ['ḥ, a rough h', 'h, later long e', 'h'],
    story: [
      'Athenians used this letter for h, as Romans did later. Greeks in Ionia didn’t pronounce h, so there the same sign became a long e.',
      'Athens adopted the Ionian alphabet in 403 BCE, and Greek Η has been a vowel since then.',
    ],
    doubt: 'Another view derives the shape from a twisted thread, 𓎛.',
    relatives: family('ሐ ח ح 𑀖 घ Η И'),
  },
  {
    id: 'I', name: 'yōd', meaning: 'arm and hand', model: '𓂝', sounds: ['y', 'i', 'i and y'],
    story: [
      'An arm with an open hand shrank to a zigzag and then to a single stroke. Greeks used it for the vowel i.',
      'J is a long form of I. Printers and scholars made it a separate letter in the 1500s and 1600s.',
    ],
    relatives: family('የ י ي 𑀬 य Ι І'),
  },
  {
    id: 'K', name: 'kāp', meaning: 'palm of the hand', model: '𓂧', sounds: ['k', 'k', 'k'],
    story: [
      'The spread fingers of a hand became the arms of K. The letter mirrored when Greeks changed their writing direction.',
      'Romans had C for the same sound and used K for a few words, such as Kalendae.',
    ],
    relatives: family('ከ כ ك 𑀓 क Κ К'),
  },
  {
    id: 'L', name: 'lāmed', meaning: 'ox goad or crook', model: '𓋿', sounds: ['l', 'l', 'l'],
    story: [
      'A herder’s stick with a hooked end turned upside down in Phoenicia.',
      'Early Athenians wrote L with the hook at the bottom, and so did the western Greeks who taught the Etruscans. Eastern Greeks drew it as Λ, which became the standard Greek form.',
    ],
    relatives: family('ለ ל ل 𑀮 ल Λ Л'),
  },
  {
    id: 'M', name: 'mēm', meaning: 'water', model: '𓈖', sounds: ['m', 'm', 'm'],
    story: [
      'The Egyptian ripple of water has many waves. Sinai writers cut it to about four, and Phoenicians gave the last one a long tail.',
      'In Egyptian, the same sign stood for n. The alphabet borrowed the picture, not the Egyptian sound.',
    ],
    relatives: family('መ מ م 𑀫 म Μ М'),
  },
  {
    id: 'N', name: 'nūn', meaning: 'snake, later fish', model: '𓆓', sounds: ['n', 'n', 'n'],
    story: [
      'The picture is a snake, naḥaš in Hebrew. Phoenicians called the letter nūn, which means fish.',
      'Its one wave and long tail straightened into the three strokes of N.',
    ],
    relatives: family('ነ נ ن 𑀦 न Ν Н'),
  },
  {
    id: 'O', name: 'ʿayin', meaning: 'eye', model: '𓁹', sounds: ['ʿ, a tight sound in the throat', 'o', 'o'],
    story: [
      'The eye lost its corners and pupil and became a circle. That circle has hardly changed in 3,000 years.',
      'Greek had no such throat sound, so the sign became the vowel o. Later Greeks opened the circle at the bottom to write long o, Ω.',
    ],
    relatives: family('ዐ ע ع 𑀏 ए Ο О'),
  },
  {
    id: 'P', name: 'pē', meaning: 'mouth', model: '𓂋', sounds: ['p', 'p', 'p'],
    story: [
      'Phoenicians wrote a simple hook. Greeks made it Π, at first with a short right leg.',
      'Italian writers curled the short leg back to the stem, which gave P.',
    ],
    doubt: 'Some scholars see a corner, not a mouth.',
    relatives: family('ፈ פ ف 𑀧 प Π П'),
  },
  {
    id: 'Q', name: 'qōp', meaning: 'cord on a stick, perhaps', model: '𓎗', sounds: ['q, a k far back in the throat', 'k before o and u', 'k before u'],
    story: [
      'Greek had no q sound and dropped the letter from words. It stayed in use as the number 90.',
      'Romans kept it for the sound kw and always wrote a V after it.',
    ],
    doubt: 'Other readings are a monkey and the eye of a needle.',
    relatives: family('ቀ ק ق 𑀔 ख Ϙ Ҁ'),
  },
  {
    id: 'R', name: 'rēš', meaning: 'head', model: '𓁶', sounds: ['r', 'r', 'r'],
    story: [
      'A head in profile became a loop on a stem. In Greek, that shape is still the letter rho, Ρ.',
      'Latin P closed its own loop, so Romans needed a difference. They kept the short leg that some Greeks had added, and made it longer.',
    ],
    relatives: family('ረ ר ر 𑀭 र Ρ Р'),
  },
  {
    id: 'S', name: 'šīn', meaning: 'bow or tooth', model: '𓐮', sounds: ['š, as in ship', 's', 's'],
    story: [
      'A wavy sign with two curves became the Phoenician W shape. Greeks turned it by 90° to make Σ.',
      'Romans rounded the zigzag into one curve.',
    ],
    doubt: 'Proposed pictures include a composite bow, a tooth, and the sun.',
    relatives: family('ሠ ש ش 𑀰 श Σ С'),
  },
  {
    id: 'T', name: 'tāw', meaning: 'mark', model: '𓏴', sounds: ['t', 't', 't'],
    story: [
      'Two crossed strokes are the simplest mark that a person can make. The Hebrew Bible uses the word tāw for a mark on the forehead.',
      'Greeks moved the crossbar to the top.',
    ],
    relatives: family('ተ ת ت 𑀢 त Τ Т'),
  },
  {
    id: 'V', name: 'wāw', meaning: 'hook or peg', model: '𓌉', sounds: ['w', 'u', 'u and w'],
    story: [
      'Romans wrote V for the vowel u and the consonant w, so IVLIVS is Julius.',
      'U became a separate letter in the 1500s and 1600s. W began as two V shapes side by side, which is why English calls it double u.',
    ],
    doubt: 'The model may be a mace or a hook.',
    relatives: family('ወ ו و 𑀯 व Υ У'),
  },
  {
    id: 'X', name: 'no Phoenician parent', meaning: 'an added Greek letter', model: '', sounds: ['none', 'kh, or ks in the west', 'ks'],
    story: [
      'Greeks added a few letters at the end of the Phoenician list. In the east, Χ stood for kh. In the west, it stood for ks.',
      'Etruscans and Romans learned a western Greek alphabet, so Latin X is ks.',
    ],
    doubt: 'Nobody knows where the shape came from.',
    relatives: family('- - - - - Χ Х'),
  },
  {
    id: 'Y', name: 'wāw', meaning: 'hook or peg', model: '𓌉', sounds: ['w', 'u, later ü', 'ü in Greek words'],
    story: [
      'Latin took this letter from Greek twice. The first time, it became V.',
      'In the 1st century BCE, Romans borrowed the Greek shape again to spell words such as symphonia.',
    ],
    doubt: 'The model may be a mace or a hook.',
    relatives: family('ወ ו و 𑀯 व Υ У'),
  },
  {
    id: 'Z', name: 'zayin', meaning: 'weapon, perhaps', model: '', sounds: ['z', 'zd or dz', 'z in Greek words'],
    story: [
      'Early Latin had no use for Z and dropped it. In the 1st century BCE, Romans brought it back for Greek words.',
      'By then G held the seventh place, so Z went to the end of the line.',
    ],
    doubt: 'No Egyptian model is agreed. The lab starts from the two parallel strokes seen in Sinai.',
    relatives: family('ዘ ז ز 𑀚 ज Ζ З'),
  },
];

const STAGES = [
  { place: 'Egypt', date: 'before 1850 BCE', short: 'model' },
  { place: 'Sinai', date: 'c. 1850 BCE', short: '1850 BCE' },
  { place: 'Byblos', date: 'c. 1050 BCE', short: '1050 BCE' },
  { place: 'Athens', date: 'c. 750 BCE', short: '750 BCE' },
  { place: 'Rome', date: 'c. 100 CE', short: '100 CE' },
];

const STAGE_NOTES = [
  'Egyptian hieroglyphs had signs for single consonants long before the alphabet, but scribes mixed them with hundreds of others.',
  'Workers who spoke a Semitic language took about two dozen pictures and used each one for the first sound of its name. Some scholars prefer a date nearer 1500 BCE.',
  'Phoenicians wrote 22 consonants from right to left. Traders carried the letters across the Mediterranean.',
  'Greeks learned the letters around 800 BCE, gave five of them to vowels, and changed direction at the end of each line before they settled on left to right.',
  'Romans had 23 letters. Carvers of Trajan’s Column, finished in 113 CE, set the model for capitals that printers still follow.',
];

const RELATIVE_SCRIPTS: {
  key: keyof Relatives;
  name: string;
  slug: string;
  stage: number;
  via: string;
  font?: string;
}[] = [
  { key: 'ethiopic', name: 'Ethiopic', slug: "Geʽez_script", stage: 1, via: 'via South Arabia', font: SCRIPT_FONT.ethiopic },
  { key: 'hebrew', name: 'Hebrew', slug: 'Hebrew_alphabet', stage: 2, via: 'via Aramaic' },
  { key: 'arabic', name: 'Arabic', slug: 'Arabic_alphabet', stage: 2, via: 'via Nabataean' },
  { key: 'devanagari', name: 'Devanagari', slug: 'Brahmi_script', stage: 2, via: 'via Brahmi' },
  { key: 'greek', name: 'Greek', slug: 'Greek_alphabet', stage: 3, via: 'from Phoenician' },
  { key: 'cyrillic', name: 'Cyrillic', slug: 'Cyrillic_script', stage: 3, via: 'via Greek' },
];

const ALPHABET_LINKS: WikiPair[] = [
  ['History_of_the_alphabet', 'History of the alphabet'],
  ['Proto-Sinaitic_script', 'Proto-Sinaitic script'],
  ['Phoenician_alphabet', 'Phoenician alphabet'],
  ['Acrophony', 'Acrophony'],
  ['Boustrophedon', 'Boustrophedon'],
  ['Dipylon_inscription', 'Dipylon inscription'],
  ["Trajan's_Column", 'Trajan’s Column'],
];

type MorphMode = 'letter' | 'word';

const MorphLab: React.FC<
  LabProps & {
    word: string;
    letterId: LetterId;
    mode: MorphMode;
    onMode: (mode: MorphMode) => void;
    onPickLetter: (id: LetterId) => void;
  }
> = ({
  word,
  letterId,
  mode,
  onMode,
  onPickLetter,
  onOpenWikiSlug,
  onJump,
}) => {
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reversed, setReversed] = useState(false);
  const sliderId = useId();
  const isDesktop = useIsDesktop();
  const copy = LETTERS.find((l) => l.id === letterId)!;
  const wordLetters = useMemo(() => [...word.replace(/ /g, '')].flatMap(romanLettersFor).slice(0, 14), [word]);
  const showWord = mode === 'word' && wordLetters.length > 0;
  const stage = Math.min(STAGE_COUNT - 1, Math.round(position));
  const go = (next: number) => {
    setPlaying(false);
    setPosition(next);
  };

  const letterPicker = (
    <div key="letters" role="group" aria-label="Letter" className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5 md:grid-cols-[repeat(23,minmax(0,1fr))] md:gap-1">
      {ROMAN_LETTERS.map((id) => (
        <button
          key={id}
          type="button"
          data-letter={id}
          aria-pressed={!showWord && id === letterId}
          onClick={() => onPickLetter(id)}
          className={`grid h-11 place-items-center rounded-lg border font-sans text-[17px] font-bold transition md:h-10 md:text-[15px] ${FOCUS_RING} ${pickStyle(!showWord && id === letterId)} ${
            !showWord && id === letterId ? 'text-[#F4C430]' : 'text-[#F5EFE0]'
          }`}
        >
          {id}
        </button>
      ))}
    </div>
  );
  const stageCanvas = (
    <StickyStage key="stage">
      <AlphabetMorphCanvas
        letters={showWord ? wordLetters : [letterId]}
        position={position}
        playing={playing}
        greekReversed={reversed}
        onScrub={go}
        onProgress={setPosition}
        onPlayEnd={() => {
          setPlaying(false);
          setPosition(STAGE_COUNT - 1);
        }}
      />
    </StickyStage>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5">
      <div className="min-w-0 space-y-3">
        {isDesktop ? [letterPicker, stageCanvas] : [stageCanvas, letterPicker]}

        <div className={`${CARD} p-2.5 md:p-3`}>
          <label htmlFor={sliderId} className="sr-only">
            Time, from the Egyptian model to the Roman letter
          </label>
          {/* The padding lines the slider up with the middle of the first and last button. */}
          <div className="px-[calc(10%-8px)]">
            <input
              id={sliderId}
              type="range"
              min={0}
              max={STAGE_COUNT - 1}
              step={0.01}
              value={position}
              aria-valuetext={`${STAGES[stage].place}, ${STAGES[stage].date}`}
              onChange={(e) => go(Number(e.target.value))}
              className={RANGE}
            />
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {STAGES.map((s, i) => (
              <button
                key={s.place}
                type="button"
                data-stage={i}
                aria-pressed={i === stage}
                onClick={() => go(i)}
                className={`flex min-h-[44px] min-w-0 flex-col items-center rounded-xl border px-0.5 py-1.5 font-sans transition ${FOCUS_RING} ${pickStyle(i === stage)}`}
              >
                <StageGlyph letter={showWord ? wordLetters[0] : letterId} stage={i} className={`h-9 w-9 md:h-10 md:w-10 ${i === stage ? 'text-[#F4C430]' : 'text-[#E8DFCA]/75'}`} />
                <span className="mt-1 text-[13px] font-semibold leading-tight text-[#F5EFE0]">{s.place}</span>
                <span className="text-[12px] leading-tight text-[#E8DFCA]/70">{s.short}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setPlaying((v) => !v)} className={`${PRIMARY_BUTTON} flex-1 sm:flex-none`}>
            {playing ? '❚❚ Pause' : '▶ Animate morph'}
          </button>
          <Segmented
            label="What to morph"
            value={showWord ? 'word' : 'letter'}
            options={[
              { value: 'letter', label: 'One letter' },
              { value: 'word', label: 'My word' },
            ]}
            onChange={onMode}
          />
        </div>
        <Toggle
          checked={reversed}
          onChange={(on) => {
            setReversed(on);
            go(3);
          }}
          label="Write the Greek line from right to left"
          note="Early Greeks turned at each line end, as an ox plows. They mirrored the letters on the way back."
        />
      </div>

      <div className="min-w-0 space-y-3">
        <section className={`${CARD} space-y-3 p-4`} aria-live="polite">
          {showWord ? (
            <>
              <SectionTitle>Your word, letter by letter</SectionTitle>
              <Prose>
                Each letter goes back to its own ancestor. Watch the order flip between Phoenicia and Greece, where lines
                changed from right to left to left to right.
              </Prose>
              <Note>J, U, and W are newer than Rome. The lab draws them as I, V, and two V shapes. X has no older ancestor here, so it appears with the Greeks.</Note>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <span aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-[#F4C430]/40 bg-[#F4C430]/10 text-[38px] leading-none text-[#F4C430]" style={{ fontFamily: SCRIPT_FONT.egyptian }}>
                  {copy.model || <StageGlyph letter={copy.id} stage={3} className="h-10 w-10" />}
                </span>
                <div className="min-w-0 font-sans">
                  <h4 className="text-[19px] font-bold leading-tight text-[#FBF6E9]">{copy.name}</h4>
                  <p className="text-[14.5px] leading-snug text-[#E8DFCA]">{copy.meaning}</p>
                  <p className="mt-0.5 text-[13px] leading-snug text-[#E8DFCA]/70">Ancestor of {copy.id}</p>
                </div>
              </div>
              <dl className="grid grid-cols-3 gap-1.5 font-sans">
                {(['Phoenician', 'Greek', 'Latin'] as const).map((label, i) => (
                  <div key={label} className={`rounded-lg border px-2 py-1.5 ${Math.max(0, stage - 2) === i && stage >= 1 ? 'border-[#5CE1E6]/50 bg-[#5CE1E6]/10' : 'border-white/10'}`}>
                    <dt className="text-[12.5px] text-[#E8DFCA]/70">{label}</dt>
                    <dd className="text-[13.5px] font-semibold leading-snug text-[#F5EFE0]">{copy.sounds[i]}</dd>
                  </div>
                ))}
              </dl>
              {copy.story.map((p) => (
                <Prose key={p}>
                  <WikiRichText text={p} onOpenWikiSlug={onOpenWikiSlug} />
                </Prose>
              ))}
              {copy.doubt && <Note>Open question: {copy.doubt}</Note>}
            </>
          )}
          <p className="border-l-2 border-[#5CE1E6]/50 pl-3 font-sans text-[13.5px] leading-snug text-[#E8DFCA]/90">
            <strong className="text-white">{STAGES[stage].place}, {STAGES[stage].date}.</strong> {STAGE_NOTES[stage]}
          </p>
        </section>
      </div>

      <section className={`${CARD} min-w-0 space-y-3 p-4 lg:col-span-2`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <SectionTitle>Living relatives</SectionTitle>
          <Note>Each script lights up when its branch leaves the main line.</Note>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {RELATIVE_SCRIPTS.map((script) => {
            const sign = copy.relatives[script.key];
            const lit = position >= script.stage - 0.25;
            return (
              <a
                key={script.key}
                href={wikiArticleUrl(script.slug)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={wikiClick(script.slug, script.name, onOpenWikiSlug)}
                className={`flex min-h-[64px] items-center gap-3 rounded-xl border px-3 py-2 font-sans transition duration-500 ${FOCUS_RING} ${
                  lit ? 'border-[#34D399]/50 bg-[#34D399]/10' : 'border-white/10 bg-white/[0.02] opacity-65'
                }`}
              >
                <span aria-hidden="true" className={`min-w-[34px] text-center text-[30px] leading-none ${lit ? 'text-[#A7F3D0]' : 'text-[#E8DFCA]/70'}`} style={{ fontFamily: script.font }}>
                  {sign || '–'}
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold leading-tight text-[#F5EFE0]">{script.name}</span>
                  <span className="block text-[12.5px] leading-tight text-[#E8DFCA]/70">
                    {!sign ? 'no match' : script.key === 'devanagari' ? (
                      <>
                        via Brahmi <span style={{ fontFamily: SCRIPT_FONT.brahmi }}>{copy.relatives.brahmi}</span>
                      </>
                    ) : script.via}
                  </span>
                </span>
              </a>
            );
          })}
        </div>
        <Note>
          Most scholars trace Brahmi to Aramaic, but the matches for single letters come from a proposal by Georg Bühler, and
          some are disputed.
        </Note>
        <WikiChips links={ALPHABET_LINKS} onOpenWikiSlug={onOpenWikiSlug} />
        {onJump && (
          <div className="grid gap-2 sm:grid-cols-2">
            <JumpButton onJump={onJump} chapterId="proto-sinaitic-invention-of-the-alphabet-1850bce" label="Sinai turquoise miners" />
            <JumpButton onJump={onJump} chapterId="bronze-age-collapse-phoenicians" label="Phoenician traders" />
            <JumpButton onJump={onJump} chapterId="classical-greece-athens-persia" label="Classical Athens" />
            <JumpButton onJump={onJump} chapterId="roman-empire-height-117ce" label="Trajan’s Rome" />
          </div>
        )}
      </section>
    </div>
  );
};

/* ---------- Name writer ------------------------------------------------- */

const SAMPLE_WORDS = ['ALEXANDER', 'IBERIA', 'CLEOPATRA', 'ATLAS'];

const CopyButton: React.FC<{ value: string; label: string }> = ({ value, label }) => {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const timer = window.setTimeout(() => setState('idle'), 1600);
    return () => window.clearTimeout(timer);
  }, [state]);
  return (
    <button
      type="button"
      aria-label={`Copy the ${label} text`}
      onClick={() => {
        const copied = navigator.clipboard?.writeText(value) ?? Promise.reject(new Error('No clipboard'));
        copied.then(() => setState('copied'), () => setState('failed'));
      }}
      className={`${QUIET_BUTTON} shrink-0 !px-3 !text-[13px]`}
    >
      {state === 'copied' ? '✓ Copied' : state === 'failed' ? 'Can’t copy' : 'Copy'}
    </button>
  );
};

const ScriptCard: React.FC<{
  title: string;
  subtitle: string;
  copyText: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, copyText, action, children }) => (
  <section className={`${CARD} flex min-w-0 flex-col gap-3 p-4`} data-script={title}>
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <SectionTitle>{title}</SectionTitle>
        <p className="font-sans text-[13px] leading-snug text-[#E8DFCA]/70">{subtitle}</p>
      </div>
      <CopyButton value={copyText} label={title} />
    </div>
    {action}
    {children}
  </section>
);

/** One small box per sign, with the typed letters above it. */
const TileRow: React.FC<{ tiles: ScriptTile[]; font: string; rtl?: boolean }> = ({ tiles, font, rtl }) => (
  <ol dir={rtl ? 'rtl' : 'ltr'} className="flex flex-wrap gap-1.5" aria-label={rtl ? 'Signs from right to left' : 'Signs from left to right'}>
    {tiles.map((tile, i) => (
      <li
        key={i}
        dir="ltr"
        className={`flex min-w-[46px] flex-col items-center rounded-lg border px-1.5 py-1 text-center font-sans ${
          tile.dropped ? 'border-dashed border-white/15 opacity-60' : tile.vowel ? 'border-[#34D399]/40 bg-[#34D399]/[0.07]' : 'border-white/10 bg-white/[0.04]'
        }`}
      >
        <span className={`text-[13px] font-bold leading-tight text-[#F4C430] ${tile.dropped ? 'line-through' : ''}`}>{tile.source || '+'}</span>
        <span aria-hidden="true" className="flex h-8 items-center text-[22px] leading-none text-[#FBF6E9]" style={{ fontFamily: font }}>
          {tile.sign || '·'}
        </span>
        <span className="max-w-[76px] text-[12px] leading-tight text-[#E8DFCA]/75">{tile.label}</span>
      </li>
    ))}
  </ol>
);

const signText = (tiles: ScriptTile[]) => tiles.map((t) => t.sign).join('');
const signCount = (words: ScriptTile[][]) => words.reduce((n, tiles) => n + tiles.filter((t) => t.sign).length, 0);
const fitSize = (count: number, max: number, min: number, room: number) => Math.max(min, Math.min(max, room / Math.max(1, count)));

const NameWriter: React.FC<{ word: string; onWord: (word: string) => void; onPickLetter: (id: LetterId) => void } & Pick<LabProps, 'onOpenWikiSlug'>> = ({
  word,
  onWord,
  onPickLetter,
  onOpenWikiSlug,
}) => {
  const inputId = useId();
  const isDesktop = useIsDesktop();
  const [matres, setMatres] = useState(false);
  const [cuneiform, setCuneiform] = useState<'akkadian' | 'persian'>('akkadian');
  const [rejected, setRejected] = useState(false);
  const shown = useDeferredValue(word);
  const words = useMemo(() => shown.split(' ').filter(Boolean), [shown]);
  const phoenician = useMemo(() => words.map((w) => toPhoenician(w, matres)), [words, matres]);
  const egyptian = useMemo(() => words.map(toEgyptian), [words]);
  const wedges = useMemo(() => words.map(cuneiform === 'akkadian' ? toAkkadian : toOldPersian), [words, cuneiform]);
  const greek = useMemo(() => words.map(toGreek), [words]);

  const letters = words.join('').length;
  const phoenicianCount = signCount(phoenician);
  const phoenicianText = phoenician.map(signText).join('𐤟');
  const wedgeText = wedges.map(signText).join(cuneiform === 'persian' ? '𐏐' : ' ');
  const wedgeFont = cuneiform === 'akkadian' ? SCRIPT_FONT.cuneiform : SCRIPT_FONT.persian;
  const greekSigns = greek.flatMap((tiles, i) => [...(i ? [''] : []), ...tiles.map((t) => t.sign)]);
  const usedVowels = new Set(greekSigns);
  // A long name fills several lines. A short one repeats, so that the second line shows the turn.
  const perLine = isDesktop ? 18 : 12;
  const greekLines =
    greekSigns.length > perLine
      ? Array.from({ length: Math.ceil(greekSigns.length / perLine) }, (_, i) => greekSigns.slice(i * perLine, (i + 1) * perLine))
      : [greekSigns, greekSigns];
  const greekSize = fitSize(greekLines[0].length, 44, 15, isDesktop ? 380 : 270);

  const nameInput = (
    <>
      <label htmlFor={inputId} className="sr-only">
        Name or word in Latin letters
      </label>
      <input
        id={inputId}
        type="text"
        value={word}
        maxLength={MAX_WORD_LENGTH}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="Type a name"
        onChange={(e) => {
          const cleaned = cleanInput(e.target.value);
          setRejected(e.target.value.trim() !== '' && cleaned.length < e.target.value.normalize('NFC').length);
          onWord(cleaned);
        }}
        className="min-h-[52px] w-full min-w-0 rounded-xl border border-[#F4C430]/45 bg-[#050C18] px-4 font-sans text-[20px] font-bold tracking-[0.06em] text-[#FBF6E9] outline-none placeholder:font-medium placeholder:tracking-normal placeholder:text-[#E8DFCA]/40 focus:border-[#F4C430] md:flex-1"
      />
    </>
  );
  const samples = (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Sample words">
      {SAMPLE_WORDS.map((sample) => (
        <button
          key={sample}
          type="button"
          aria-pressed={sample === word}
          onClick={() => {
            setRejected(false);
            onWord(sample);
          }}
          className={`${QUIET_BUTTON} flex-1 !px-3 !text-[13px] md:flex-none`}
        >
          {sample[0] + sample.slice(1).toLowerCase()}
        </button>
      ))}
    </div>
  );
  const note = (
    <Note>
      {rejected
        ? 'The converter reads the letters A to Z, so it left out the other characters.'
        : 'The lab respells the word sound by sound. Real scribes wrote their own language and often chose other signs.'}
    </Note>
  );

  return (
    <section className="space-y-3" aria-label="Write a name in ancient scripts">
      {isDesktop ? (
        <div className={`${CARD} space-y-3 p-5`}>
          <SectionTitle>Write any name in four ancient scripts</SectionTitle>
          <div className="flex items-center gap-2.5">
            {nameInput}
            {samples}
          </div>
          {note}
        </div>
      ) : (
        <>
          <SectionTitle>Write any name in four ancient scripts</SectionTitle>
          {/* Stays in view, so the cards below change as the visitor types. */}
          <div data-name-bar className={PINNED_BAR}>
            {nameInput}
          </div>
          {samples}
          {note}
        </>
      )}

      {words.length === 0 ? (
        <p className={`${CARD} p-6 text-center font-sans text-[15px] text-[#E8DFCA]/80`}>Type a name to see it in all four scripts.</p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          <ScriptCard title="Phoenician" subtitle="Consonants only, read from right to left" copyText={phoenicianText}>
            <div className="grid min-h-[92px] place-items-center rounded-xl border border-white/10 bg-gradient-to-b from-[#2E3238] to-[#1B1F26] px-3 py-3">
              <bdi dir="rtl" lang="phn" className="max-w-full text-center leading-[1.25] text-[#F4E3B0] [overflow-wrap:anywhere]" style={{ fontFamily: SCRIPT_FONT.phoenician, fontSize: fitSize(phoenicianCount, 50, 26, 330) }}>
                {phoenicianText}
              </bdi>
            </div>
            <p className="font-sans text-[14px] leading-snug text-[#E8DFCA]" role="status">
              <strong className="text-white">{letters} {letters === 1 ? 'letter becomes' : 'letters become'} {phoenicianCount} {phoenicianCount === 1 ? 'sign' : 'signs'}.</strong>{' '}
              {matres ? 'Three consonants now double as long vowels.' : 'Readers supplied the vowels from the context.'}
            </p>
            {phoenician.map((tiles, i) => (
              <TileRow key={i} tiles={tiles} font={SCRIPT_FONT.phoenician} rtl />
            ))}
            <Toggle checked={matres} onChange={setMatres} label="Add vowel helpers" note="Hebrew, Aramaic, and late Punic scribes let yōd, wāw, and ʾālep mark long vowels." />
          </ScriptCard>

          <ScriptCard title="Egyptian" subtitle="One-sound signs in a royal cartouche" copyText={egyptian.map(signText).join(' ')}>
            <div className="flex min-h-[92px] flex-wrap items-center justify-center gap-3 rounded-xl border border-white/10 bg-gradient-to-b from-[#2A2313] to-[#17130B] px-2 py-3">
              {egyptian.map((tiles, i) => {
                const blocks = egyptianBlocks(tiles);
                const size = fitSize(blocks.length, 40, 21, isDesktop ? 380 : 222);
                return (
                  <div key={i} className="flex max-w-full items-stretch" data-cartouche>
                    <div className="flex min-w-0 flex-wrap items-center justify-center rounded-[34px] border-[3px] border-[#F4C430] bg-[#F4C430]/[0.08] px-4 py-2 text-[#FFE9A8] shadow-[inset_0_0_0_2px_rgba(8,14,26,0.8),inset_0_0_0_3.5px_rgba(244,196,48,0.55)]">
                      {blocks.map((block, k) => (
                        <span key={k} aria-hidden="true" className="flex flex-col items-center justify-center" style={{ fontFamily: SCRIPT_FONT.egyptian, height: size * 1.3, padding: '0 2px' }}>
                          {block.map((sign, n) => (
                            <span key={n} style={{ fontSize: block.length > 1 ? size * 0.66 : size, lineHeight: block.length > 1 ? 0.92 : 1.2 }}>
                              {sign}
                            </span>
                          ))}
                        </span>
                      ))}
                    </div>
                    <span aria-hidden="true" className="my-1.5 ml-[3px] w-[4px] shrink-0 rounded bg-[#F4C430]" />
                  </div>
                );
              })}
            </div>
            <Prose>
              A{' '}
              <WikiInlineLink slug="Cartouche" onOpenWikiSlug={onOpenWikiSlug}>
                cartouche
              </WikiInlineLink>{' '}
              is a loop of rope around a king’s or queen’s name. Scribes stacked low signs to fill the space. The names of
              Ptolemy and Cleopatra helped Champollion read hieroglyphs in 1822.
            </Prose>
            {egyptian.map((tiles, i) => (
              <TileRow key={i} tiles={tiles} font={SCRIPT_FONT.egyptian} />
            ))}
            <Note>Egyptian had no signs of its own for l, e, or o. In foreign names, scribes used the lion, reed, and lasso signs for them.</Note>
          </ScriptCard>

          <ScriptCard
            title="Cuneiform"
            subtitle={cuneiform === 'akkadian' ? 'Syllable signs from Babylonia' : 'Persian signs from the time of Darius I'}
            copyText={wedgeText}
            action={
              <Segmented
                label="Cuneiform system"
                value={cuneiform}
                options={[
                  { value: 'akkadian', label: 'Babylonian' },
                  { value: 'persian', label: 'Old Persian' },
                ]}
                onChange={setCuneiform}
              />
            }
          >
            <div className="grid min-h-[92px] place-items-center rounded-xl border border-[#8A5A34]/60 bg-gradient-to-br from-[#D9A873] to-[#A87242] px-3 py-3 shadow-[inset_0_2px_10px_rgba(60,32,14,0.5)]">
              <span className="max-w-full text-center leading-[1.45] text-[#3A2110] [overflow-wrap:anywhere] [text-shadow:0_1px_0_rgba(255,232,196,0.6)]" style={{ fontFamily: wedgeFont, fontSize: fitSize(signCount(wedges), 42, 24, 300) }}>
                {wedgeText}
              </span>
            </div>
            <Prose>
              {cuneiform === 'akkadian'
                ? 'Sumerians invented these signs, and Babylonians used them for syllables. No sign stands for one consonant, so a scribe adds a vowel, shown in brackets. Babylonian astronomers wrote Alexander’s name as a-lek-sa-an-dar.'
                : 'Old Persian looks like cuneiform but works almost like an alphabet. Each sign is a consonant with a vowel, most often a. Darius I had it carved at Behistun about 520 BCE.'}
            </Prose>
            {wedges.map((tiles, i) => (
              <TileRow key={i} tiles={tiles} font={wedgeFont} />
            ))}
          </ScriptCard>

          <ScriptCard title="Archaic Greek" subtitle="Letters of Athens, about 750 to 500 BCE" copyText={greekSigns.map((s) => s || ' ').join('')}>
            <div role="img" aria-label={greekSigns.map((sign) => sign || ' ').join('')} className="space-y-1 overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-[#5A2A18] to-[#34170D] px-3 py-3 text-[#FFD9A0]">
              {greekLines.map((line, row) => {
                const mirrored = row % 2 === 1;
                return (
                  <div key={row} className="flex items-center gap-2">
                    <span className="w-5 shrink-0 font-sans text-[15px] text-[#FFD9A0]/70">{mirrored ? '←' : '→'}</span>
                    <div className={`flex min-w-0 flex-1 items-center ${mirrored ? 'flex-row-reverse' : ''}`}>
                      {line.map((sign, i) => (
                        <span key={i} style={{ width: greekSize, height: greekSize }} className={`shrink-0 ${sign && 'ΑΕΙΟΥ'.includes(sign) ? 'text-[#7CF0B9]' : ''}`}>
                          {sign && <ArchaicGreekSign sign={sign} mirrored={mirrored} className="h-full w-full" />}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            <Prose>
              Greek needs its vowels. Greeks took Phoenician letters for sounds that they didn’t have and used them for vowels,
              shown in green. It was the first alphabet to give each vowel a full letter.
            </Prose>
            <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3" aria-label="Vowels and the letters they came from">
              {GREEK_VOWELS.map((vowel) => {
                const used = usedVowels.has(vowel.sign);
                return (
                  <li key={vowel.sign}>
                    <button
                      type="button"
                      onClick={() => onPickLetter(vowel.letter)}
                      title={`Watch ${vowel.letter} change`}
                      className={`flex min-h-[48px] w-full items-center gap-2 rounded-lg border px-2 py-1 text-left font-sans transition hover:border-[#5CE1E6]/60 ${FOCUS_RING} ${
                        used ? 'border-[#34D399]/50 bg-[#34D399]/10' : 'border-white/10 bg-white/[0.03]'
                      }`}
                    >
                      <ArchaicGreekSign sign={vowel.sign} className={`h-6 w-6 shrink-0 ${used ? 'text-[#7CF0B9]' : 'text-[#E8DFCA]/60'}`} />
                      <span className="min-w-0 text-[13px] leading-tight text-[#E8DFCA]">
                        <span className="block font-semibold text-[#F5EFE0]">from {vowel.from}</span>
                        <span className="block text-[12px] text-[#E8DFCA]/70">{vowel.consonant}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <Note>In Athens, Η still stood for h until 403 BCE. Ionian Greeks used it for long e.</Note>
          </ScriptCard>
        </div>
      )}
    </section>
  );
};

const AlphabetLab: React.FC<LabProps> = ({ onOpenWikiSlug, onJump }) => {
  const [word, setWord] = useState('ALEXANDER');
  const [letterId, setLetterId] = useState<LetterId>('A');
  const [mode, setMode] = useState<MorphMode>('letter');
  const pick = (id: LetterId) => {
    setLetterId(id);
    setMode('letter');
  };
  const topRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={topRef} className="space-y-4">
      <MorphLab word={word} letterId={letterId} mode={mode} onMode={setMode} onPickLetter={pick} onOpenWikiSlug={onOpenWikiSlug} onJump={onJump} />
      <NameWriter
        word={word}
        onWord={setWord}
        onPickLetter={(id) => {
          pick(id);
          topRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }}
        onOpenWikiSlug={onOpenWikiSlug}
      />
    </div>
  );
};

/* ==========================================================================
 * TAB 2: CRADLES OF WRITING
 * ======================================================================== */

const TOKEN_COPY: Record<TokenKind, { name: string; goods: string }> = {
  cone: { name: 'Cone', goods: 'small measure of grain' },
  sphere: { name: 'Ball', goods: 'large measure of grain' },
  ovoid: { name: 'Egg shape', goods: 'jar of oil' },
  disk: { name: 'Disk with cross', goods: 'sheep' },
};
const MAX_TOKENS = 6;

const WRITING_STEPS = [
  {
    title: 'Tokens',
    date: 'from 8000 BCE',
    story: [
      'Farmers in the Near East counted goods with small clay shapes. One cone was one small measure of grain, and three cones were three.',
      'By about 3500 BCE, officials closed a deal by sealing the tokens in a hollow clay ball, called a bulla. The ball kept the count safe, but nobody could check it without breaking the clay.',
    ],
    links: [['Bulla_(seal)', 'Bulla'], ['Uruk', 'Uruk'], ['Denise_Schmandt-Besserat', 'Denise Schmandt-Besserat']] as WikiPair[],
  },
  {
    title: 'Marks',
    date: 'c. 3500 BCE',
    story: [
      'Someone pressed each token into the wet outside of the ball before closing it. Now the outside showed what was inside.',
      'That made the tokens unnecessary. A solid lump of clay with the same marks held the same facts, and it was easier to store. Flatten the ball to see the first tablet.',
    ],
    links: [['Clay_tablet', 'Clay tablet'], ['Cylinder_seal', 'Cylinder seal'], ['Uruk_period', 'Uruk period']] as WikiPair[],
  },
  {
    title: 'Signs',
    date: 'c. 3200 BCE',
    story: [
      'In the temple offices of Uruk, scribes stopped repeating a picture of a sheep five times. They pressed five number marks and drew the sheep once. Numbers and things had come apart.',
      'About nine in ten of the earliest tablets are accounts: barley, beer rations, herds, and workers. The rest are word lists for training scribes. Early signs were drawn lines. Pressed wedges replaced them over the next centuries.',
    ],
    links: [['Proto-cuneiform', 'Proto-cuneiform'], ['Cuneiform', 'Cuneiform'], ['Eanna', 'Eanna district']] as WikiPair[],
  },
  {
    title: 'Sounds',
    date: 'c. 3000 BCE on',
    story: [
      'A picture can show a sheep, but not “life,” “return,” or a person’s name. The rebus solves that: use a picture for its sound, and ignore what it shows.',
      'Once signs stood for sounds, scribes could write grammar. By about 2600 BCE, Sumerians were writing hymns and proverbs. Around 2300 BCE, the priestess Enheduanna became the first author known by name.',
    ],
    links: [['Rebus', 'Rebus'], ['Enheduanna', 'Enheduanna'], ['Instructions_of_Shuruppak', 'Instructions of Shuruppak'], ['Code_of_Ur-Nammu', 'Code of Ur-Nammu']] as WikiPair[],
  },
];

interface RebusTile {
  id: string;
  art: SignArtId;
  sound: string;
  picture: string;
}
interface RebusPuzzle {
  id: string;
  label: string;
  date: string;
  goal: string;
  hint: string;
  tiles: RebusTile[];
  answer: string[];
  spoken: string;
  meaning: string;
  after: string;
}

const REBUS_PUZZLES: RebusPuzzle[] = [
  {
    id: 'english',
    label: 'Warm-up',
    date: 'English',
    goal: 'Write “belief.” No picture can show it.',
    hint: 'Say the word slowly: be-lief.',
    tiles: [
      { id: 'sun', art: 'sun', sound: 'sun', picture: 'sun' },
      { id: 'leaf', art: 'leaf', sound: 'leaf', picture: 'leaf' },
      { id: 'mouth', art: 'mouth', sound: 'mouth', picture: 'mouth' },
      { id: 'bee', art: 'bee', sound: 'bee', picture: 'bee' },
    ],
    answer: ['bee', 'leaf'],
    spoken: 'bee + leaf = belief',
    meaning: 'An idea, written with an insect and a plant',
    after: 'The pictures no longer matter. Only their sounds do. Every full writing system rests on this step.',
  },
  {
    id: 'sumer',
    label: 'Sumer',
    date: 'c. 3000 BCE',
    goal: 'Write the name “Enlil gives life.” In Sumerian, ti means life.',
    hint: 'Start with the god. Then find the picture that sounds like ti.',
    tiles: [
      { id: 'barley', art: 'barley', sound: 'še', picture: 'barley' },
      { id: 'arrow', art: 'arrow', sound: 'ti', picture: 'arrow' },
      { id: 'enlil', art: 'star', sound: 'Enlil', picture: 'god’s name' },
      { id: 'reed', art: 'reed', sound: 'gi', picture: 'reed' },
    ],
    answer: ['enlil', 'arrow'],
    spoken: 'Enlil + ti',
    meaning: '“Enlil gives life,” a person’s name',
    after: 'Arrow and life were both ti in Sumerian. This name is the classic textbook example. Specialists still debate how often the earliest scribes wrote sounds in this way.',
  },
  {
    id: 'egypt',
    label: 'Egypt',
    date: 'c. 3100 BCE',
    goal: 'Write the name of King Narmer.',
    hint: 'Split the name in two: nar and mer.',
    tiles: [
      { id: 'owl', art: 'owl', sound: 'm', picture: 'owl' },
      { id: 'chisel', art: 'chisel', sound: 'mer', picture: 'chisel' },
      { id: 'mouth', art: 'mouth', sound: 'r', picture: 'mouth' },
      { id: 'catfish', art: 'catfish', sound: 'nar', picture: 'catfish' },
    ],
    answer: ['catfish', 'chisel'],
    spoken: 'nar + mer',
    meaning: 'Narmer, a king at the start of the First Dynasty',
    after: 'The Narmer Palette shows a catfish above a chisel inside a palace front. Neither has anything to do with the king. Together they say his name.',
  },
  {
    id: 'china',
    label: 'China',
    date: 'c. 1250 BCE',
    goal: 'Write the verb “to come,” lái today.',
    hint: 'One plant had nearly the same name in ancient Chinese.',
    tiles: [
      { id: 'foot', art: 'foot', sound: 'zhǐ', picture: 'foot' },
      { id: 'mouth', art: 'mouth', sound: 'kǒu', picture: 'mouth' },
      { id: 'wheat', art: 'wheat', sound: 'lái', picture: 'wheat plant' },
    ],
    answer: ['wheat'],
    spoken: '來 lái',
    meaning: '“To come,” written with a picture of wheat',
    after: 'Oracle-bone scribes borrowed the wheat sign, 來, for the verb. Wheat then got a longer sign, 麥. The sounds shown are modern Mandarin. The ancient ones differed.',
  },
  {
    id: 'maya',
    label: 'Maya',
    date: 'c. 700 CE',
    goal: 'Spell bahlam, “jaguar,” by sound alone.',
    hint: 'Use three syllables. The last vowel stays silent.',
    tiles: [
      { id: 'la', art: 'la', sound: 'la', picture: 'syllable' },
      { id: 'jaguar', art: 'jaguar', sound: 'BAHLAM', picture: 'jaguar head' },
      { id: 'ma', art: 'ma', sound: 'ma', picture: 'syllable' },
      { id: 'ba', art: 'ba', sound: 'ba', picture: 'syllable' },
    ],
    answer: ['ba', 'la', 'ma'],
    spoken: 'ba-la-m(a)',
    meaning: 'bahlam, “jaguar”',
    after: 'Maya scribes had a choice: the jaguar’s head for the whole word, the head plus ma as a reading hint, or the three syllables. Kings of Palenque used all three in the name K’inich Kan Bahlam.',
  },
];

/** Puzzle state. It lives above the builder because phones show the canvas in the pinned stage. */
const useRebus = () => {
  const [puzzleId, setPuzzleId] = useState('english');
  const [picks, setPicks] = useState<string[]>([]);
  const puzzle = REBUS_PUZZLES.find((p) => p.id === puzzleId)!;
  const full = picks.length === puzzle.answer.length;
  const solved = full && picks.every((id, i) => id === puzzle.answer[i]);
  const open = (id: string) => {
    setPuzzleId(id);
    setPicks([]);
  };
  return { puzzle, picks, setPicks, full, solved, open };
};

/** `stage` holds the canvas on desktop. Phones pin the canvas above this builder instead. */
const RebusBuilder: React.FC<ReturnType<typeof useRebus> & { stage: React.ReactNode }> = ({
  puzzle,
  picks,
  setPicks,
  full,
  solved,
  open,
  stage,
}) => {
  const next = REBUS_PUZZLES[(REBUS_PUZZLES.indexOf(puzzle) + 1) % REBUS_PUZZLES.length];

  return (
    <div className="space-y-3">
      <div role="group" aria-label="Rebus puzzle" className="grid grid-cols-5 gap-1.5">
        {REBUS_PUZZLES.map((p) => (
          <button
            key={p.id}
            type="button"
            data-puzzle={p.id}
            aria-pressed={p.id === puzzle.id}
            onClick={() => open(p.id)}
            className={`min-h-[48px] min-w-0 rounded-xl border px-1 py-1 text-center font-sans transition ${FOCUS_RING} ${pickStyle(p.id === puzzle.id)}`}
          >
            <span className="block text-[13.5px] font-semibold leading-tight text-[#F5EFE0]">{p.label}</span>
            <span className="hidden text-[12.5px] leading-tight text-[#E8DFCA]/70 sm:block">{p.date}</span>
          </button>
        ))}
      </div>
      <p className="font-sans text-[16px] font-semibold leading-snug text-[#FBF6E9]">{puzzle.goal}</p>
      {stage}
      <div className={`grid gap-2 ${puzzle.tiles.length === 3 ? 'grid-cols-3' : 'grid-cols-4'}`} role="group" aria-label="Signs to choose from">
        {puzzle.tiles.map((tile) => (
          <button
            key={tile.id}
            type="button"
            data-tile={tile.id}
            aria-pressed={picks.includes(tile.id)}
            disabled={solved}
            onClick={() =>
              setPicks((now) => (now.includes(tile.id) ? now.filter((id) => id !== tile.id) : now.length >= puzzle.answer.length ? [tile.id] : [...now, tile.id]))
            }
            className={`flex min-h-[96px] min-w-0 flex-col items-center rounded-xl border px-1 py-2 font-sans transition disabled:cursor-default ${FOCUS_RING} ${pickStyle(picks.includes(tile.id))}`}
          >
            <SignArt id={tile.art} className={`h-11 w-11 ${picks.includes(tile.id) ? 'text-[#F4C430]' : 'text-[#E8DFCA]'}`} />
            <span className="mt-1 max-w-full truncate text-[14px] font-bold leading-tight text-[#CFF6F8]">{tile.sound}</span>
            <span className="max-w-full text-center text-[12.5px] leading-tight text-[#E8DFCA]/70">{tile.picture}</span>
          </button>
        ))}
      </div>
      <div className="flex min-h-[44px] flex-wrap items-center gap-2" role="status">
        {solved ? (
          <>
            <p className="min-w-0 flex-1 basis-[260px] font-sans text-[14px] leading-snug text-[#E8DFCA]">
              <strong className="text-[#34D399]">✓ It reads.</strong> {puzzle.after}
            </p>
            <button type="button" onClick={() => open(next.id)} className={PRIMARY_BUTTON}>
              Next: {next.label} →
            </button>
          </>
        ) : (
          <>
            <p className="min-w-0 flex-1 font-sans text-[14px] leading-snug text-[#E8DFCA]">
              {full ? <strong className="text-[#FF8A6B]">✕ That doesn’t read right. </strong> : null}
              {puzzle.hint}
            </p>
            <button type="button" disabled={!picks.length} onClick={() => setPicks([])} className={QUIET_BUTTON}>
              Clear
            </button>
          </>
        )}
      </div>
      <Note>The lab draws the signs in a simplified form.</Note>
    </div>
  );
};

const TokenSimulator: React.FC<LabProps> = ({ onOpenWikiSlug, onJump }) => {
  const [step, setStep] = useState(0);
  const [ledger, setLedger] = useState<Ledger>({ cone: 3, sphere: 1, ovoid: 2, disk: 4 });
  const [sealed, setSealed] = useState(false);
  const [flattened, setFlattened] = useState(false);
  const [replay, setReplay] = useState(0);
  const [smoothed, setSmoothed] = useState(0);
  const rebus = useRebus();
  const isDesktop = useIsDesktop();
  const copy = WRITING_STEPS[step];
  const change = (kind: TokenKind, by: number) => setLedger((now) => ({ ...now, [kind]: Math.min(MAX_TOKENS, Math.max(0, now[kind] + by)) }));

  const stepPicker = (
    <div key="steps" role="group" aria-label="Step" className="grid grid-cols-4 gap-1.5 md:gap-2">
      {WRITING_STEPS.map((s, i) => (
        <button
          key={s.title}
          type="button"
          data-step={i}
          aria-pressed={i === step}
          onClick={() => setStep(i)}
          className={`min-h-[54px] min-w-0 rounded-xl border px-1.5 py-1.5 text-center font-sans transition md:px-3 md:text-left ${FOCUS_RING} ${pickStyle(i === step)}`}
        >
          <span className={`block text-[14px] font-semibold leading-tight ${i === step ? 'text-[#F4C430]' : 'text-[#F5EFE0]'}`}>
            {i + 1}. {s.title}
          </span>
          <span className="block text-[12.5px] leading-tight text-[#E8DFCA]/70">{s.date}</span>
        </button>
      ))}
    </div>
  );
  const stageCanvas = (
    <StickyStage key="stage">
      {step < 3 ? (
        <TokenLedgerCanvas step={step as 0 | 1 | 2} ledger={ledger} sealed={sealed} flattened={flattened} replay={replay} smoothed={smoothed} />
      ) : (
        <RebusCanvas
          key={rebus.puzzle.id}
          slots={rebus.puzzle.answer.length}
          picked={rebus.picks.map((id) => rebus.puzzle.tiles.find((t) => t.id === id)!)}
          solved={rebus.solved}
          spoken={rebus.puzzle.spoken}
          meaning={rebus.puzzle.meaning}
        />
      )}
    </StickyStage>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5">
      <div className="min-w-0 space-y-3">
        {!isDesktop ? [stageCanvas, stepPicker] : step < 3 ? [stepPicker, stageCanvas] : [stepPicker]}
        {step < 3 ? (
          <>
            <div className="flex flex-wrap gap-2">
              {step === 0 && (
                <button type="button" onClick={() => setSealed((v) => !v)} className={`${PRIMARY_BUTTON} flex-1 sm:flex-none`}>
                  {sealed ? 'Break it open' : 'Seal the ball'}
                </button>
              )}
              {step === 1 && (
                <button type="button" onClick={() => setFlattened((v) => !v)} className={`${PRIMARY_BUTTON} flex-1 sm:flex-none`}>
                  {flattened ? 'Back to a ball' : 'Flatten into a tablet'}
                </button>
              )}
              {step === 2 && (
                <button type="button" onClick={() => setSmoothed((n) => n + 1)} className={`${QUIET_BUTTON} flex-1 sm:flex-none`}>
                  Smooth out my wedges
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setReplay((n) => n + 1);
                  if (step === 0) setSealed(false);
                  if (step === 1) setFlattened(false);
                }}
                className={QUIET_BUTTON}
              >
                ↺ Replay
              </button>
              {step < 2 && (
                <button type="button" onClick={() => setStep(step + 1)} className={`${QUIET_BUTTON} sm:ml-auto`}>
                  Next step →
                </button>
              )}
              {step === 2 && (
                <button type="button" onClick={() => setStep(3)} className={`${QUIET_BUTTON} sm:ml-auto`}>
                  Write sounds →
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 xl:grid-cols-4" role="group" aria-label="Goods in the account">
              {TOKEN_KINDS.map((kind) => (
                <div key={kind} className={`${CARD} min-w-0 p-2`}>
                  <div className="flex items-center gap-2">
                    <TokenIcon kind={kind} className="h-10 w-10 shrink-0" />
                    <div className="min-w-0 font-sans">
                      <p className="text-[13.5px] font-semibold leading-tight text-[#F5EFE0]">{TOKEN_COPY[kind].name}</p>
                      <p className="text-[12.5px] leading-tight text-[#E8DFCA]/70">{TOKEN_COPY[kind].goods}</p>
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    <button type="button" aria-label={`Remove one: ${TOKEN_COPY[kind].goods}`} disabled={!ledger[kind]} onClick={() => change(kind, -1)} className={`${QUIET_BUTTON} w-11 !px-0 text-[18px]`}>
                      −
                    </button>
                    <output className="font-mono text-[17px] font-bold text-[#F4C430]">{ledger[kind]}</output>
                    <button type="button" aria-label={`Add one: ${TOKEN_COPY[kind].goods}`} disabled={ledger[kind] >= MAX_TOKENS} onClick={() => change(kind, 1)} className={`${QUIET_BUTTON} w-11 !px-0 text-[18px]`}>
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <RebusBuilder {...rebus} stage={isDesktop && stageCanvas} />
        )}
      </div>
      <section className={`${CARD} h-fit min-w-0 space-y-3 p-4`}>
        <p className="font-sans text-[13px] font-semibold text-[#5CE1E6]">Step {step + 1} of 4, {copy.date}</p>
        <SectionTitle>{['Count with clay', 'Press the tokens outside', 'Split number from thing', 'Write what no picture shows'][step]}</SectionTitle>
        {copy.story.map((p) => (
          <Prose key={p}>
            <WikiRichText text={p} onOpenWikiSlug={onOpenWikiSlug} />
          </Prose>
        ))}
        {step < 2 && <Note>Denise Schmandt-Besserat proposed this path from tokens to tablets. Many archaeologists accept the outline and question some of the details.</Note>}
        <WikiChips links={copy.links} onOpenWikiSlug={onOpenWikiSlug} />
        <JumpButton onJump={onJump} chapterId="clay-tokens-uruk-invention-of-cuneiform-3300bce" label="Visit Uruk on the globe" />
      </section>
    </div>
  );
};

/* ---------- Comparison -------------------------------------------------- */

/** Line drawings for scripts that Unicode doesn't cover, in a 100 × 100 box. */
const EXTRA_ART: Record<string, string[]> = {
  head: ['M30 92 L34 70 C20 66 22 56 18 52 L26 38 C24 16 44 8 58 10 C80 12 86 32 78 50 C74 60 72 66 74 92', 'M34 38 L46 36'],
  headTurned: ['M92 70 L70 66 C66 80 56 78 52 82 L38 74 C16 76 8 56 10 42 C12 20 32 14 50 22 C60 26 66 28 92 26', 'M38 66 L36 54'],
  indusFish: ['M50 8 C24 34 24 58 50 78 C76 58 76 34 50 8', 'M50 78 L30 94', 'M50 78 L70 94', 'M34 44 L20 38', 'M66 44 L80 38'],
  indusJar: ['M26 12 L20 20 L34 24 L34 80 C34 92 66 92 66 80 L66 24 L80 20 L74 12'],
  indusMan: ['M50 26 L50 60 L32 92', 'M50 60 L68 92', 'M22 52 L50 36 L78 52', 'M50 26 C40 26 40 8 50 8 C60 8 60 26 50 26'],
  indusWheel: ['M50 10 C78 10 90 30 90 50 C90 72 74 90 50 90 C26 90 10 72 10 50 C10 30 24 10 50 10', 'M50 10 L50 90', 'M15 30 L85 70', 'M85 30 L15 70'],
  indusComb: ['M20 20 L80 20', 'M20 20 L20 80', 'M40 20 L40 80', 'M60 20 L60 80', 'M80 20 L80 80'],
  elamHairy: ['M12 24 L88 24 L50 88 L12 24', 'M20 24 L16 8', 'M36 24 L34 8', 'M50 24 L50 8', 'M64 24 L66 8', 'M80 24 L84 8'],
  elamGrid: ['M14 14 L86 14 L86 86 L14 86 L14 14', 'M14 50 L86 50', 'M50 14 L50 86', 'M14 14 L86 86', 'M86 14 L14 86'],
  elamJar: ['M34 10 L66 10 L58 28 C84 40 84 84 50 90 C16 84 16 40 42 28 L34 10', 'M24 56 L76 56'],
  elamCount: ['M20 22 L32 22 L28 78 L24 78 L20 22', 'M46 22 L58 22 L54 78 L50 78 L46 22', 'M72 22 L84 22 L80 78 L76 78 L72 22'],
  rongoBird: ['M50 30 L46 62 L30 94', 'M46 62 L64 94', 'M50 34 L22 48 L18 66', 'M50 34 L78 46 L84 62', 'M50 30 C38 28 38 8 52 8 C62 8 66 16 80 22 C68 26 60 30 50 30'],
  rongoFish: ['M16 40 C34 14 70 18 82 46 C70 74 34 78 16 52 L4 66 L4 26 L16 40', 'M44 24 L50 8', 'M48 72 L54 90'],
  rongoMoon: ['M64 8 C22 14 22 86 64 92 C44 74 44 26 64 8'],
  rongoMan: ['M50 32 L50 64 L34 94 L24 92', 'M50 64 L68 94 L78 92', 'M50 38 L24 30 L20 10', 'M50 38 L76 30 L80 10', 'M40 32 L40 12 L60 12 L60 32 L40 32'],
};
const Drawing: React.FC<{ paths: string[]; className?: string; turned?: boolean }> = ({ paths, className, turned }) => (
  <svg viewBox="-4 -4 108 108" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" style={turned ? { transform: 'rotate(180deg)' } : undefined}>
    {paths.map((d, i) => (
      <path key={i} d={d} />
    ))}
  </svg>
);

const AnatomyCell: React.FC<{ tone?: 'meaning' | 'sound' | 'plain'; label: string; note: string; children: React.ReactNode }> = ({
  tone = 'plain',
  label,
  note,
  children,
}) => {
  const colors = { meaning: 'border-[#F4C430]/50 text-[#F4C430]', sound: 'border-[#5CE1E6]/50 text-[#5CE1E6]', plain: 'border-white/15 text-[#F5EFE0]' }[tone];
  return (
    <li className={`flex min-w-[82px] flex-1 flex-col items-center rounded-xl border bg-[#050C18]/70 px-2 py-2.5 text-center font-sans ${colors}`}>
      <span className="grid h-14 place-items-center text-[40px] leading-none">{children}</span>
      <span className="mt-1.5 text-[13.5px] font-bold leading-tight">{label}</span>
      <span className="text-[12.5px] leading-tight text-[#E8DFCA]/75">{note}</span>
    </li>
  );
};
const AnatomyRow: React.FC<{ children: React.ReactNode; label: string }> = ({ children, label }) => (
  <ul aria-label={label} className="flex flex-wrap gap-2">
    {children}
  </ul>
);
const ToneKey = () => (
  <p className="flex flex-wrap gap-x-4 font-sans text-[13px] text-[#E8DFCA]/80">
    <span><span aria-hidden="true" className="text-[#F4C430]">■</span> gives the meaning</span>
    <span><span aria-hidden="true" className="text-[#5CE1E6]">■</span> gives the sound</span>
  </p>
);
const ART = 'h-14 w-14';

/** Pendant cords with base-10 knots, and a top cord that holds their total. */
const QuipuLab: React.FC = () => {
  const [values, setValues] = useState([132, 45, 207]);
  const id = useId();
  const total = values.reduce((a, b) => a + b, 0);
  const cordColors = ['#E9C27A', '#C97B4A', '#8FB996'];
  const cord = (value: number, x: number, color: string, key: string, top = 34) => {
    const digits = [Math.floor(value / 1000), Math.floor(value / 100) % 10, Math.floor(value / 10) % 10, value % 10];
    const zones = [58, 108, 164, 216];
    return (
      <g key={key} stroke={color} fill="none" strokeWidth={3.2} strokeLinecap="round">
        <path d={`M${x} ${top} C${x + 3} 100 ${x - 3} 170 ${x} 262`} />
        {digits.map((digit, place) => {
          if (!digit) return null;
          const y = zones[place];
          if (place < 3) {
            return Array.from({ length: digit }, (_, i) => (
              <ellipse key={`${place}-${i}`} cx={x} cy={y + (i - (digit - 1) / 2) * 5.4} rx={5.4} ry={2.5} fill={color} stroke="#1A120A" strokeWidth={1} />
            ));
          }
          if (digit === 1) {
            return <path key="eight" d={`M${x} ${y - 8} C${x + 11} ${y - 4} ${x - 11} ${y + 4} ${x} ${y + 8} C${x + 11} ${y + 4} ${x - 11} ${y - 4} ${x} ${y - 8}`} strokeWidth={2.6} />;
          }
          return (
            <g key="long">
              <rect x={x - 5} y={y - digit * 2.7} width={10} height={digit * 5.4} rx={4} fill={color} stroke="#1A120A" strokeWidth={1} />
              {Array.from({ length: digit - 1 }, (_, i) => (
                <path key={i} d={`M${x - 5} ${y - digit * 2.7 + (i + 1) * 5.4 + 1} L${x + 5} ${y - digit * 2.7 + (i + 1) * 5.4 - 1}`} stroke="#1A120A" strokeWidth={1.1} />
              ))}
            </g>
          );
        })}
      </g>
    );
  };
  return (
    <div className="space-y-3">
      <svg viewBox="0 0 340 292" role="img" aria-label={`Quipu with cords for ${values.join(', ')}, and a total cord for ${total}.`} className="mx-auto block h-auto w-full max-w-[440px] rounded-xl border border-white/10 bg-[#050C18]" fontFamily="Inter, system-ui, sans-serif">
        {['1000s', '100s', '10s', '1s'].map((label, i) => (
          <g key={label}>
            <path d={`M48 ${[83, 136, 191][i] ?? 246} L330 ${[83, 136, 191][i] ?? 246}`} stroke="#fff" strokeOpacity={i < 3 ? 0.09 : 0} />
            <text x={42} y={[62, 112, 168, 220][i]} textAnchor="end" fontSize="13" fill="#E8DFCA" fillOpacity="0.8">
              {label}
            </text>
          </g>
        ))}
        <path d="M52 32 C130 38 240 28 332 33" stroke="#D8C39A" strokeWidth="7" fill="none" strokeLinecap="round" />
        {values.map((v, i) => cord(v, 90 + i * 66, cordColors[i], `c${i}`))}
        {cord(total, 296, '#F4C430', 'total')}
        {values.map((v, i) => (
          <text key={i} x={90 + i * 66} y={282} textAnchor="middle" fontSize="15" fontWeight="700" fill={cordColors[i]}>
            {v}
          </text>
        ))}
        <text x={296} y={282} textAnchor="middle" fontSize="15" fontWeight="700" fill="#F4C430">
          = {total}
        </text>
      </svg>
      <div className="grid gap-x-3 sm:grid-cols-3">
        {values.map((v, i) => (
          <div key={i}>
            <label htmlFor={`${id}-${i}`} className="flex justify-between font-sans text-[13.5px] font-semibold text-[#F5EFE0]">
              Cord {i + 1} <span className="font-mono" style={{ color: cordColors[i] }}>{v}</span>
            </label>
            <input id={`${id}-${i}`} type="range" min={0} max={999} value={v} onChange={(e) => setValues((now) => now.map((old, k) => (k === i ? Number(e.target.value) : old)))} className={RANGE} />
          </div>
        ))}
      </div>
      <Note>Single knots count hundreds and tens. In the ones place, a long knot has one turn per unit, and a figure eight means 1. A gap means 0.</Note>
    </div>
  );
};

/** Lines that turn upside down, as on the Rapa Nui tablets. */
const RongorongoLines: React.FC = () => {
  const [row, setRow] = useState(0);
  const signs = [EXTRA_ART.rongoBird, EXTRA_ART.rongoMoon, EXTRA_ART.rongoFish, EXTRA_ART.rongoMan, EXTRA_ART.rongoMoon];
  return (
    <div className="space-y-2.5">
      <div className="rounded-xl border border-[#7A4B2A] bg-gradient-to-b from-[#5B3820] to-[#3A2212] p-3 text-[#F3D9B1] transition-transform duration-700 motion-reduce:transition-none" style={{ transform: row ? 'rotate(180deg)' : undefined }}>
        {[1, 0].map((line) => (
          <div key={line} className={`flex justify-around py-1 transition-opacity ${line === row ? '' : 'opacity-40'}`} style={line ? { transform: 'rotate(180deg)' } : undefined}>
            {(line ? [...signs].reverse() : signs).map((paths, i) => (
              <Drawing key={i} paths={paths} className="h-11 w-11" />
            ))}
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setRow((r) => 1 - r)} className={`${QUIET_BUTTON} w-full`}>
        ↻ Turn the tablet to read the next line
      </button>
    </div>
  );
};

interface ScriptSystem {
  id: string;
  group: 'invented' | 'knots' | 'unread';
  name: string;
  place: string;
  date: string;
  facts: [label: string, value: string][];
  story: string;
  status: string;
  links: WikiPair[];
  chapterId: string;
  chapterLabel: string;
  anatomyTitle: string;
  anatomy: React.ReactNode;
}

const SYSTEMS: ScriptSystem[] = [
  {
    id: 'sumer', group: 'invented', name: 'Cuneiform', place: 'Mesopotamia', date: 'c. 3300 BCE',
    facts: [['Written on', 'Clay, with a cut reed'], ['Signs', 'About 900 at first, later about 600'], ['First use', 'Temple accounts'], ['Last use', 'About 75 CE']],
    story: 'Scribes turned the pictures by 90° and then built them from wedges, because a reed presses clay better than it draws. The system spread to at least 15 languages, including Akkadian, Hittite, and Elamite.',
    status: 'Read again since the 1850s, after Henry Rawlinson, Edward Hincks, and others worked from the Behistun inscription.',
    links: [['Cuneiform', 'Cuneiform'], ['Sumerian_language', 'Sumerian language'], ['Behistun_Inscription', 'Behistun Inscription']],
    chapterId: 'clay-tokens-uruk-invention-of-cuneiform-3300bce', chapterLabel: 'Sumer on the globe',
    anatomyTitle: 'How a head became wedges: sag, “head”',
    anatomy: (
      <AnatomyRow label="Stages of the sign for head">
        <AnatomyCell label="c. 3200 BCE" note="drawn picture"><Drawing paths={EXTRA_ART.head} className={ART} /></AnatomyCell>
        <AnatomyCell label="c. 2800 BCE" note="turned 90°"><Drawing paths={EXTRA_ART.headTurned} className={ART} /></AnatomyCell>
        <AnatomyCell label="c. 2100 BCE" note="pressed wedges"><span style={{ fontFamily: SCRIPT_FONT.cuneiform }}>𒊕</span></AnatomyCell>
      </AnatomyRow>
    ),
  },
  {
    id: 'egypt', group: 'invented', name: 'Hieroglyphs', place: 'Egypt', date: 'c. 3250 BCE',
    facts: [['Written on', 'Stone, bone, papyrus'], ['Signs', 'About 750 in common use'], ['First use', 'Tags on goods in a royal tomb'], ['Last use', '394 CE, at Philae']],
    story: 'The oldest signs come from tomb U-j at Abydos. Egypt traded with Mesopotamia at that time, so some scholars think that Egyptians knew of writing and built their own system. The signs themselves owe nothing to Sumer.',
    status: 'Read again since 1822, when Jean-François Champollion used the Rosetta Stone and Coptic.',
    links: [['Egyptian_hieroglyphs', 'Egyptian hieroglyphs'], ['Rosetta_Stone', 'Rosetta Stone'], ['Abydos,_Egypt', 'Abydos']],
    chapterId: 'egyptian-hieroglyphs-abydos-papyrus-3250bce', chapterLabel: 'Egypt on the globe',
    anatomyTitle: 'Sound signs plus a silent picture: miu, “cat”',
    anatomy: (
      <>
        <AnatomyRow label="Parts of the Egyptian word for cat">
          {([['𓏠', 'mi', 'milk jug in a net', 'sound'], ['𓇋', 'i', 'reed', 'sound'], ['𓅱', 'u', 'quail chick', 'sound'], ['𓃠', 'silent', 'shows a cat', 'meaning']] as const).map(([sign, label, note, tone]) => (
            <AnatomyCell key={sign} tone={tone} label={label} note={note}><span style={{ fontFamily: SCRIPT_FONT.egyptian }}>{sign}</span></AnatomyCell>
          ))}
        </AnatomyRow>
        <ToneKey />
      </>
    ),
  },
  {
    id: 'china', group: 'invented', name: 'Oracle-bone script', place: 'China', date: 'c. 1250 BCE',
    facts: [['Written on', 'Turtle shell and ox bone'], ['Signs', 'About 4,500, a third of them read'], ['First use', 'Questions to royal ancestors'], ['Last use', 'Still in use, as Chinese characters']],
    story: 'Diviners at the Shang court heated a shell until it cracked, read the crack, and cut the question beside it. The script was already complete, so earlier writing on wood or bamboo has probably rotted away.',
    status: 'Known to scholars since 1899, when Wang Yirong recognized writing on “dragon bones” sold as medicine.',
    links: [['Oracle_bone_script', 'Oracle bone script'], ['Shang_dynasty', 'Shang dynasty'], ['Yinxu', 'Yinxu']],
    chapterId: 'shang-oracle-bones-paper-east-asian-writing-1250bce', chapterLabel: 'Shang China on the globe',
    anatomyTitle: 'Meaning plus sound: hé, “river”',
    anatomy: (
      <>
        <AnatomyRow label="Parts of the Chinese character for river">
          <AnatomyCell tone="meaning" label="water" note="氵, from 水"><span lang="zh">氵</span></AnatomyCell>
          <AnatomyCell tone="sound" label="kě" note="sounds similar"><span lang="zh">可</span></AnatomyCell>
          <AnatomyCell label="hé, river" note="the whole sign"><span lang="zh">河</span></AnatomyCell>
        </AnatomyRow>
        <ToneKey />
        <Note>These are the modern forms. More than four in five characters today combine meaning and sound in this way.</Note>
      </>
    ),
  },
  {
    id: 'maya', group: 'invented', name: 'Maya and its forerunners', place: 'Mesoamerica', date: 'c. 900–300 BCE',
    facts: [['Written on', 'Stone, pottery, bark paper'], ['Signs', 'About 800, with 300 to 500 in use at a time'], ['First use', 'Names, dates, and rulers'], ['Last use', 'Late 1600s']],
    story: 'Olmec signs on the Cascajal Block may date to about 900 BCE, but the find is disputed. Zapotec texts follow by about 500 BCE, and Maya texts by about 300 BCE. Mesoamerica had no contact with the writing of the Old World.',
    status: 'Largely read since the 1950s to 1980s. Yuri Knorozov showed that many signs are syllables, and Tatiana Proskouriakoff showed that the texts record history.',
    links: [['Maya_script', 'Maya script'], ['Cascajal_Block', 'Cascajal Block'], ['Zapotec_script', 'Zapotec script'], ['Yuri_Knorozov', 'Yuri Knorozov']],
    chapterId: 'mesoamerican-writing-olmec-zapotec-maya-quipus-900bce', chapterLabel: 'Mesoamerica on the globe',
    anatomyTitle: 'A word sign with a sound hint: bahlam, “jaguar”',
    anatomy: (
      <>
        <AnatomyRow label="Parts of a Maya glyph block for jaguar">
          <AnatomyCell tone="meaning" label="BAHLAM" note="the whole word"><SignArt id="jaguar" className={ART} /></AnatomyCell>
          <AnatomyCell tone="sound" label="ma" note="it ends in m"><SignArt id="ma" className={ART} /></AnatomyCell>
        </AnatomyRow>
        <ToneKey />
      </>
    ),
  },
  {
    id: 'quipu', group: 'knots', name: 'Quipu', place: 'Andes', date: 'to the 1500s CE',
    facts: [['Made of', 'Cotton and camelid fiber'], ['Known today', 'About 1,000 cord sets'], ['Records', 'Census, tax, stores'], ['Peak', 'Inca Empire, 1400 to 1532']],
    story: 'The Inca ran an empire of about 10 million people without writing on a surface. Trained keepers tied numbers into cords in base 10. Leland Locke worked out the number knots in 1912.',
    status: 'The numbers can be read. Some cord sets don’t follow the number pattern and may hold names or stories. Those can’t be read yet.',
    links: [['Quipu', 'Quipu'], ['Inca_Empire', 'Inca Empire']],
    chapterId: 'pizarro-inca-1532', chapterLabel: 'The Inca on the globe',
    anatomyTitle: 'Tie your own numbers',
    anatomy: <QuipuLab />,
  },
  {
    id: 'indus', group: 'unread', name: 'Indus script', place: 'Pakistan and India', date: 'c. 2600–1900 BCE',
    facts: [['Written on', 'Stone seals, pottery, copper'], ['Signs', 'About 400'], ['Typical text', '5 signs'], ['Texts known', 'More than 4,000']],
    story: 'Merchants in Harappa and Mohenjo-daro stamped short lines of signs above a picture, often a one-horned animal. Most texts run from right to left.',
    status: 'Not read. The texts are short, no bilingual text exists, and nobody knows the language. Some scholars doubt that the signs record speech.',
    links: [['Indus_script', 'Indus script'], ['Harappa', 'Harappa'], ['Mohenjo-daro', 'Mohenjo-daro']],
    chapterId: 'indus-valley-harappa-2600bce', chapterLabel: 'The Indus cities on the globe',
    anatomyTitle: 'Common signs',
    anatomy: (
      <AnatomyRow label="Indus signs">
        {([['indusFish', 'fish', 'often repeated'], ['indusJar', 'jar', 'often ends a text'], ['indusMan', 'person', 'may carry a load'], ['indusWheel', 'wheel', 'or a sun'], ['indusComb', 'comb', 'or a harrow']] as const).map(([art, label, note]) => (
          <AnatomyCell key={art} label={label} note={note}><Drawing paths={EXTRA_ART[art]} className={ART} /></AnatomyCell>
        ))}
      </AnatomyRow>
    ),
  },
  {
    id: 'linear-a', group: 'unread', name: 'Linear A', place: 'Minoan Crete', date: 'c. 1800–1450 BCE',
    facts: [['Written on', 'Clay, stone vessels'], ['Signs', 'About 90 syllables, plus pictures'], ['Texts known', 'About 1,400'], ['Child script', 'Linear B, for Greek']],
    story: 'Minoan officials kept accounts of wine, grain, and people. Linear B borrowed many of the signs, and Michael Ventris read that script as early Greek in 1952.',
    status: 'Partly sounded out, not understood. With Linear B values, scholars can pronounce many words, but the language is unknown.',
    links: [['Linear_A', 'Linear A'], ['Linear_B', 'Linear B'], ['Michael_Ventris', 'Michael Ventris'], ['Minoan_civilization', 'Minoan civilization']],
    chapterId: 'undeciphered-scripts-indus-linear-a-2400bce', chapterLabel: 'Lost scripts on the globe',
    anatomyTitle: 'One word that scholars understand: ku-ro',
    anatomy: (
      <>
        <AnatomyRow label="The word ku-ro">
          <AnatomyCell tone="sound" label="ku" note="value from Linear B"><span style={{ fontFamily: SCRIPT_FONT.linearA }}>𐙂</span></AnatomyCell>
          <AnatomyCell tone="sound" label="ro" note="value from Linear B"><span style={{ fontFamily: SCRIPT_FONT.linearA }}>𐘁</span></AnatomyCell>
          <AnatomyCell tone="meaning" label="total" note="known from sums"><span className="font-mono text-[30px] font-bold">Σ</span></AnatomyCell>
        </AnatomyRow>
        <Note>ku-ro stands at the end of lists, next to a number that adds up the lines above it.</Note>
      </>
    ),
  },
  {
    id: 'elam', group: 'unread', name: 'Proto-Elamite', place: 'Iran', date: 'c. 3100–2900 BCE',
    facts: [['Written on', 'Clay'], ['Signs', 'More than 1,000, many of them rare'], ['Texts known', 'About 1,600'], ['Main site', 'Susa']],
    story: 'Susa took number signs and clay tablets from its neighbors in Uruk and then made its own word signs. After about two centuries, people stopped using the script.',
    status: 'Not read, apart from the numbers and a few goods. Many tablets look careless, which suggests that scribes had no strict school.',
    links: [['Proto-Elamite_script', 'Proto-Elamite script'], ['Susa', 'Susa'], ['Elam', 'Elam']],
    chapterId: 'undeciphered-scripts-indus-linear-a-2400bce', chapterLabel: 'Lost scripts on the globe',
    anatomyTitle: 'What a tablet entry holds',
    anatomy: (
      <AnatomyRow label="Parts of a Proto-Elamite entry">
        <AnatomyCell label="heading" note="“hairy triangle,” perhaps a household"><Drawing paths={EXTRA_ART.elamHairy} className={ART} /></AnatomyCell>
        <AnatomyCell label="unknown" note="perhaps a name"><Drawing paths={EXTRA_ART.elamGrid} className={ART} /></AnatomyCell>
        <AnatomyCell label="goods" note="a vessel"><Drawing paths={EXTRA_ART.elamJar} className={ART} /></AnatomyCell>
        <AnatomyCell label="3" note="readable number"><Drawing paths={EXTRA_ART.elamCount} className={ART} /></AnatomyCell>
      </AnatomyRow>
    ),
  },
  {
    id: 'rongorongo', group: 'unread', name: 'Rongorongo', place: 'Rapa Nui', date: 'before 1864 CE',
    facts: [['Written on', 'Wood'], ['Signs', 'About 120 basic shapes'], ['Texts known', 'About two dozen objects'], ['Reading order', 'Turn the tablet at each line']],
    story: 'Outsiders first described the tablets in 1864. Slave raids and disease had just killed most of the people who could explain them. In 2024, radiocarbon dates put the wood of one tablet at about 1500, before Europeans arrived in 1722.',
    status: 'Not read. If the carving is as old as that wood, Rongorongo could be another independent invention of writing.',
    links: [['Rongorongo', 'Rongorongo'], ['Easter_Island', 'Rapa Nui'], ['Decipherment_of_rongorongo', 'Decipherment of rongorongo']],
    chapterId: 'polynesian-aotearoa-rapa-nui-hawaii-1200', chapterLabel: 'Rapa Nui on the globe',
    anatomyTitle: 'Every second line is upside down',
    anatomy: <RongorongoLines />,
  },
];

const SYSTEM_GROUPS: { id: ScriptSystem['group']; title: string }[] = [
  { id: 'invented', title: 'Four inventions of writing' },
  { id: 'knots', title: 'Records without writing' },
  { id: 'unread', title: 'Scripts that nobody can read' },
];

const SystemExplorer: React.FC<LabProps> = ({ onOpenWikiSlug, onJump }) => {
  const [id, setId] = useState('sumer');
  const detailRef = useRef<HTMLElement>(null);
  const system = SYSTEMS.find((s) => s.id === id)!;
  return (
    <section className="space-y-3" aria-label="Compare writing systems">
      <div className="space-y-1">
        <SectionTitle>Who invented writing?</SectionTitle>
        <Prose>
          At least three peoples invented writing with no model to copy: Sumerians, Chinese, and Mesoamericans. Egypt is
          probably a fourth. Almost every other script descends from one of them or was made by people who had seen writing.
        </Prose>
      </div>
      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-5">
        <div className="space-y-3">
          {SYSTEM_GROUPS.map((group) => (
            <div key={group.id} role="group" aria-label={group.title}>
              <p className="mb-1.5 font-sans text-[13px] font-semibold text-[#5CE1E6]">{group.title}</p>
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:gap-1.5">
                {SYSTEMS.filter((s) => s.group === group.id).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    data-system={s.id}
                    aria-pressed={s.id === id}
                    onClick={() => {
                      setId(s.id);
                      if (!window.matchMedia('(min-width: 1024px)').matches)
                        requestAnimationFrame(() => detailRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
                    }}
                    className={`min-h-[52px] min-w-0 rounded-xl border px-3 py-1.5 text-left font-sans transition ${FOCUS_RING} ${pickStyle(s.id === id)}`}
                  >
                    <span className={`block text-[14px] font-semibold leading-tight ${s.id === id ? 'text-[#F4C430]' : 'text-[#F5EFE0]'}`}>{s.name}</span>
                    <span className="block text-[12.5px] leading-tight text-[#E8DFCA]/70">{s.place}, {s.date}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <article ref={detailRef} className={`${CARD} min-w-0 scroll-mt-2 space-y-4 p-4 md:p-5`} aria-live="polite">
          <div>
            <h4 className="font-serif text-[20px] font-semibold leading-tight text-[#FBF6E9]">{system.name}</h4>
            <p className="font-sans text-[14px] text-[#E8DFCA]/80">{system.place}, {system.date}</p>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <div className="min-w-0 space-y-3">
              <h5 className="font-sans text-[14.5px] font-bold text-[#F5EFE0]">{system.anatomyTitle}</h5>
              {system.anatomy}
            </div>
            <div className="min-w-0 space-y-3">
              <dl className="grid grid-cols-2 gap-2 font-sans">
                {system.facts.map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-white/10 px-2.5 py-1.5">
                    <dt className="text-[12.5px] text-[#E8DFCA]/70">{label}</dt>
                    <dd className="text-[14px] font-semibold leading-snug text-[#F5EFE0]">{value}</dd>
                  </div>
                ))}
              </dl>
              <Prose>
                <WikiRichText text={system.story} onOpenWikiSlug={onOpenWikiSlug} />
              </Prose>
              <p className={`border-l-2 pl-3 font-sans text-[14px] leading-snug text-[#E8DFCA] ${system.group === 'unread' ? 'border-[#FF8A6B]' : 'border-[#34D399]'}`}>{system.status}</p>
            </div>
          </div>
          <WikiChips links={system.links} onOpenWikiSlug={onOpenWikiSlug} />
          <JumpButton onJump={onJump} chapterId={system.chapterId} label={system.chapterLabel} />
        </article>
      </div>
    </section>
  );
};

const CradlesLab: React.FC<LabProps> = (props) => (
  <div className="space-y-6">
    <TokenSimulator {...props} />
    <SystemExplorer {...props} />
  </div>
);

/* ==========================================================================
 * TAB 3: STONE AGE
 * ======================================================================== */

interface Industry {
  id: IndustryId;
  name: string;
  shortName: string;
  dates: string;
  makers: string;
  /** Start and end, in years before 2000. */
  span: [number, number];
  /** Cutting edge from 1 kg of stone, in centimetres. */
  edge?: number;
  action: string;
  story: string[];
  milestones: [icon: string, text: string][];
  links: WikiPair[];
  chapterId: string;
  chapterLabel: string;
  brains: string[];
}

const INDUSTRIES: Industry[] = [
  {
    id: 'oldowan', name: 'Lomekwian and Oldowan', shortName: 'Core and flake', dates: '3.3–1.7 million years ago', makers: 'Australopiths and early Homo',
    span: [3300000, 1760000], edge: 8, action: 'Strike',
    story: [
      'Hit a cobble near its rim, and a sharp flake splits off. Two to four blows are enough. The flakes cut meat, and the heavy core breaks bones for marrow.',
      'The oldest stone tools come from Lomekwi 3 in Kenya, 3.3 million years ago. That is older than any known member of Homo.',
    ],
    milestones: [['🥩', 'Cut marks show that tool users ate meat and marrow from large animals.'], ['✋', 'Makers chose good stone and struck it at the right angle, under about 90°.']],
    links: [['Lomekwi', 'Lomekwi'], ['Oldowan', 'Oldowan'], ['Homo_habilis', 'Homo habilis'], ['Knapping', 'Knapping']],
    chapterId: 'dawn-of-stone-tools-lucy-oldowan-3300000bce', chapterLabel: 'Lucy and Lomekwi on the globe', brains: ['Australopithecus', 'Homo habilis'],
  },
  {
    id: 'acheulean', name: 'Acheulean handaxe', shortName: 'Handaxe', dates: '1.76 million–130,000 years ago', makers: 'Homo erectus and Homo heidelbergensis',
    span: [1760000, 300000], edge: 40, action: 'Strike',
    story: [
      'A handaxe takes 25 to 50 blows on both faces. The maker has to hold the finished shape in mind and work toward it, even when the stone breaks badly.',
      'People made the same teardrop from South Africa to Britain and India for more than 1.5 million years.',
    ],
    milestones: [
      ['🔥', 'Burned bone in Wonderwerk Cave shows fire use about 1 million years ago. At Barnham in England, people were making fire about 400,000 years ago.'],
      ['🧠', 'In brain scans, handaxe making uses areas that overlap with those for language and planning.'],
    ],
    links: [['Acheulean', 'Acheulean'], ['Hand_axe', 'Hand axe'], ['Homo_erectus', 'Homo erectus'], ['Control_of_fire_by_early_humans', 'Control of fire']],
    chapterId: 'homo-erectus-fire-acheulean-first-dispersal-1800000bce', chapterLabel: 'Homo erectus on the globe', brains: ['Homo erectus', 'Homo heidelbergensis'],
  },
  {
    id: 'mousterian', name: 'Levallois and Mousterian', shortName: 'Prepared core', dates: '300,000–40,000 years ago', makers: 'Neanderthals and early Homo sapiens',
    span: [300000, 45000], edge: 200, action: 'Strike',
    story: [
      'The maker shapes the whole core first, like the shell of a tortoise. One last blow frees a sharp point whose outline was planned from the start.',
      'Points went onto wooden shafts. Neanderthals fixed them with tar that they cooked from birch bark, the oldest known glue.',
    ],
    milestones: [['🏹', 'Hafting joins stone, wood, tar, and cord into one tool.'], ['🌳', 'Birch tar from Campitello in Italy is about 200,000 years old.']],
    links: [['Levallois_technique', 'Levallois technique'], ['Mousterian', 'Mousterian'], ['Neanderthal', 'Neanderthal'], ['Birch_tar', 'Birch tar']],
    chapterId: 'neanderthals-denisovans-interbreeding', chapterLabel: 'Neanderthals on the globe', brains: ['Neanderthal', 'Homo sapiens'],
  },
  {
    id: 'blades', name: 'Upper Paleolithic blades', shortName: 'Blades', dates: '45,000–12,000 years ago', makers: 'Homo sapiens',
    span: [45000, 11600], edge: 1200, action: 'Strike',
    story: [
      'From one prepared core, a skilled maker strikes dozens of long, thin blades. The same kilogram of flint now gives 10 to 12 meters of edge, up to 150 times the Oldowan figure.',
      'Blades became knives, scrapers, and drills for bone, antler, and ivory. Eyed needles made fitted fur clothing possible, and people lived through Siberian winters near −30 °C.',
    ],
    milestones: [['🪡', 'Eyed bone needles appear in Siberia about 40,000 years ago or earlier.'], ['🎯', 'The atlatl, a spear-thrower, works as a longer arm. The oldest sure examples are about 17,500 years old.'], ['🎨', 'Painted caves, carved figures, and bone flutes come from the same period.']],
    links: [['Upper_Paleolithic', 'Upper Paleolithic'], ['Prismatic_blade', 'Prismatic blade'], ['Spear-thrower', 'Spear-thrower'], ['Sewing_needle', 'Sewing needle']],
    chapterId: 'ice-age-cave-art-flutes-first-dogs-36000bce', chapterLabel: 'Ice Age Europe on the globe', brains: ['Homo sapiens'],
  },
  {
    id: 'neolithic', name: 'Neolithic polished stone', shortName: 'Polished axe', dates: '9600–4500 BCE', makers: 'First farmers',
    span: [11600, 7000], action: 'Grind',
    story: [
      'A flaked edge is sharp but brittle. Hours of grinding on wet sandstone give a tough edge that survives thousands of blows against a tree and can be sharpened again.',
      'Farmers cleared forest with these axes. They cut grain with flint and obsidian sickles, which still carry a gloss from the stems.',
    ],
    milestones: [['🌾', 'Sickle gloss is evidence of cereal harvests, first wild and then farmed.'], ['🏺', 'Pots let people boil grain and store food. Pottery is older in East Asia, about 20,000 years old in China.'], ['🧵', 'Looms and spindle weights show that people wove cloth.']],
    links: [['Neolithic', 'Neolithic'], ['Ground_stone', 'Ground stone'], ['Sickle-gloss', 'Sickle gloss'], ['Pottery', 'Pottery']],
    chapterId: 'neolithic-agricultural-revolution', chapterLabel: 'First farmers on the globe', brains: ['Homo sapiens'],
  },
  {
    id: 'metal', name: 'Copper and bronze', shortName: 'Metal', dates: '5000–1200 BCE', makers: 'Smiths of Eurasia',
    span: [7000, 3200], action: 'Pump',
    story: [
      'Charcoal fumes strip the oxygen from green malachite and leave copper. That works below copper’s melting point, but casting needs liquid metal at 1,085 °C.',
      'Smiths first added arsenic and later tin. About 10% tin roughly doubles the hardness and lowers the melting point. A blunt or broken tool goes back into the crucible.',
    ],
    milestones: [['⛏️', 'The oldest known copper smelting is at Belovode in Serbia, about 5000 BCE.'], ['🚢', 'Tin is rare, so bronze needed trade routes thousands of kilometers long.']],
    links: [['Chalcolithic', 'Chalcolithic'], ['Smelting', 'Smelting'], ['Bronze', 'Bronze'], ['Arsenical_bronze', 'Arsenical bronze'], ['Malachite', 'Malachite']],
    chapterId: 'bronze-age-tin-trade-uluburun-nebra-1600bce', chapterLabel: 'The Bronze Age on the globe', brains: ['Homo sapiens'],
  },
];

/** Typical adult braincase and usual range, in cubic centimetres. */
const BRAINS: { name: string; typical: number; low: number; high: number }[] = [
  { name: 'Australopithecus', typical: 450, low: 380, high: 550 },
  { name: 'Homo habilis', typical: 610, low: 510, high: 690 },
  { name: 'Homo erectus', typical: 950, low: 600, high: 1200 },
  { name: 'Homo heidelbergensis', typical: 1230, low: 1100, high: 1400 },
  { name: 'Neanderthal', typical: 1430, low: 1170, high: 1740 },
  { name: 'Homo sapiens', typical: 1350, low: 1050, high: 1750 },
];
const BRAIN_MAX = 1800;

const OLDEST = 3300000;
const NEWEST = 3200;
const sliderToYears = (v: number) => OLDEST * (NEWEST / OLDEST) ** (v / 1000);
const yearsToSlider = (years: number) => (Math.log(years / OLDEST) / Math.log(NEWEST / OLDEST)) * 1000;
const formatAgo = (years: number) =>
  years >= 1e6
    ? `${(years / 1e6).toFixed(2)} million years ago`
    : years > 12000
      ? `${(Math.round(years / 1000) * 1000).toLocaleString('en-US')} years ago`
      : `${Math.round((years - 2000) / 100) * 100} BCE`;

const StoneAgeLab: React.FC<LabProps> = ({ onOpenWikiSlug, onJump }) => {
  const [years, setYears] = useState(OLDEST);
  const [strikes, setStrikes] = useState<Record<IndustryId, number>>({ oldowan: 0, acheulean: 0, mousterian: 0, blades: 0, neolithic: 0, metal: 0 });
  const [tin, setTin] = useState(10);
  const [throws, setThrows] = useState(0);
  const sliderId = useId();
  const tinId = useId();
  // The slider rounds, so allow a small margin at each border.
  const industry = INDUSTRIES.find((i) => years > i.span[1] * 1.004) ?? INDUSTRIES[INDUSTRIES.length - 1];
  const total = INDUSTRY_STEPS[industry.id];
  const done = strikes[industry.id];
  const strike = () => setStrikes((now) => ({ ...now, [industry.id]: Math.min(total, now[industry.id] + 1) }));
  const setDone = (value: number) => setStrikes((now) => ({ ...now, [industry.id]: value }));
  const edge = industry.edge ? (industry.edge * done) / total : 0;
  const isDesktop = useIsDesktop();
  const formatEdge = (cm: number) => (cm >= 100 ? `${(cm / 100).toFixed(1)} m` : `${cm < 10 && cm % 1 ? cm.toFixed(1) : Math.round(cm)} cm`);

  const eraPicker = (
    <div className={`${CARD} p-3 md:p-4`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <label htmlFor={sliderId} className="font-sans text-[14.5px] font-semibold text-[#F5EFE0]">
          Travel through 3.3 million years
        </label>
        <output htmlFor={sliderId} className="font-sans text-[16px] font-bold text-[#F4C430]">{formatAgo(years)}</output>
      </div>
      <input
        id={sliderId}
        type="range"
        min={0}
        max={1000}
        value={Math.round(yearsToSlider(years))}
        aria-valuetext={`${formatAgo(years)}, ${industry.name}`}
        onChange={(e) => setYears(sliderToYears(Number(e.target.value)))}
        className={RANGE}
      />
      <div role="group" aria-label="Toolmaking tradition" className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
        {INDUSTRIES.map((i) => (
          <button
            key={i.id}
            type="button"
            data-industry={i.id}
            aria-pressed={i.id === industry.id}
            onClick={() => setYears(i.span[0])}
            className={`min-h-[50px] min-w-0 rounded-xl border px-2.5 py-1.5 text-left font-sans transition ${FOCUS_RING} ${pickStyle(i.id === industry.id)}`}
          >
            <span className={`block text-[14px] font-semibold leading-tight ${i.id === industry.id ? 'text-[#F4C430]' : 'text-[#F5EFE0]'}`}>{i.shortName}</span>
            <span className="block text-[12.5px] leading-tight text-[#E8DFCA]/70">{formatAgo(i.span[0]).replace(' million years ago', ' M years').replace(' years ago', ' years')}</span>
          </button>
        ))}
      </div>
    </div>
  );
  const stage = (
    <StickyStage>
      <LithicToolkitCanvas industry={industry.id} strikes={done} tin={tin} onStrike={strike} />
    </StickyStage>
  );
  const controls = (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={strike} disabled={done >= total} className={`${PRIMARY_BUTTON} flex-1 sm:flex-none`}>
          {industry.id === 'metal' && done >= total - 1 ? 'Pour' : industry.action}
        </button>
        <button type="button" onClick={() => setDone(total)} disabled={done >= total} className={QUIET_BUTTON}>
          Finish it
        </button>
        <button type="button" onClick={() => setDone(0)} disabled={!done} className={QUIET_BUTTON}>
          ↺ New {industry.id === 'metal' ? 'melt' : 'stone'}
        </button>
        <p role="status" className="w-full font-sans text-[14.5px] text-[#E8DFCA] sm:ml-auto sm:w-auto">
          {industry.edge ? (
            <>Edge so far: <strong className="text-[#F4C430]">{formatEdge(edge)}</strong> per kg</>
          ) : industry.id === 'neolithic' ? (
            <>Ground smooth: <strong className="text-[#F4C430]">{Math.round((done / total) * 100)}%</strong></>
          ) : (
            <>Furnace: <strong className="text-[#F4C430]">{furnaceHeat(Math.min(done, total - 1)).toLocaleString('en-US')} °C</strong></>
          )}
        </p>
      </div>

      {industry.id === 'metal' && (
        <div className={`${CARD} space-y-1 p-3.5`}>
          <label htmlFor={tinId} className="flex justify-between gap-3 font-sans text-[14.5px] font-semibold text-[#F5EFE0]">
            Tin in the melt <span className="font-mono text-[#F4C430]">{tin}%</span>
          </label>
          <input id={tinId} type="range" min={0} max={12} value={tin} onChange={(e) => setTin(Number(e.target.value))} className={RANGE} />
          <p className="font-sans text-[14px] leading-snug text-[#E8DFCA]" role="status">
            Melts at about <strong className="text-white">{meltingPoint(tin).toLocaleString('en-US')} °C</strong>. Hardness after casting: about{' '}
            <strong className="text-white">{(1 + tin * 0.11).toFixed(1)}×</strong> pure copper.
          </p>
          <Note>Rounded values. Hammering the edge hardens both metals further.</Note>
        </div>
      )}

      {industry.id === 'blades' && (
        <div className={`${CARD} space-y-2.5 p-3.5`}>
          <SectionTitle>A longer arm</SectionTitle>
          <AtlatlCanvas throws={throws} />
          <button type="button" onClick={() => setThrows((n) => n + 1)} className={`${PRIMARY_BUTTON} w-full sm:w-auto`}>
            Throw both
          </button>
          <Note>
            In a 2023 test, novices threw a javelin at {THROW_SPEEDS.hand} m/s and an atlatl dart at {THROW_SPEEDS.atlatl} m/s,
            about 1.7 times as fast. Without air resistance, that turns {Math.round(throwRange(THROW_SPEEDS.hand))} m into{' '}
            {Math.round(throwRange(THROW_SPEEDS.atlatl))} m. Experts throw darts faster than 20 m/s.
          </Note>
        </div>
      )}
    </>
  );
  const story = (
    <section className={`${CARD} h-fit min-w-0 space-y-3 p-4`} aria-live="polite">
      <div>
        <SectionTitle>{industry.name}</SectionTitle>
        <p className="font-sans text-[13.5px] leading-snug text-[#E8DFCA]/75">{industry.dates}<br />{industry.makers}</p>
      </div>
      {industry.story.map((p) => (
        <Prose key={p}>
          <WikiRichText text={p} onOpenWikiSlug={onOpenWikiSlug} />
        </Prose>
      ))}
      <ul className="space-y-2">
        {industry.milestones.map(([icon, note]) => (
          <li key={note} className="flex gap-2.5 font-sans text-[14px] leading-snug text-[#E8DFCA]">
            <span aria-hidden="true" className="text-[18px] leading-none">{icon}</span>
            <span>{note}</span>
          </li>
        ))}
      </ul>
      <WikiChips links={industry.links} onOpenWikiSlug={onOpenWikiSlug} />
      <JumpButton onJump={onJump} chapterId={industry.chapterId} label={industry.chapterLabel} />
    </section>
  );

  return (
    <div className="space-y-4">
      {isDesktop ? (
        <>
          {eraPicker}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5">
            <div className="min-w-0 space-y-3">
              {stage}
              {controls}
            </div>
            {story}
          </div>
        </>
      ) : (
        <>
          <div className="space-y-3">
            {stage}
            {eraPicker}
            {controls}
          </div>
          {story}
        </>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${CARD} min-w-0 space-y-3 p-4`}>
          <SectionTitle>Cutting edge from 1 kg of flint</SectionTitle>
          <ul className="space-y-2.5">
            {INDUSTRIES.map((i) => {
              const active = i.id === industry.id;
              const part = i.edge ? strikes[i.id] / INDUSTRY_STEPS[i.id] : 0;
              return (
                <li key={i.id} className={`font-sans ${active ? '' : 'opacity-75'}`}>
                  <div className="flex items-baseline justify-between gap-3 text-[14px]">
                    <span className={active ? 'font-bold text-[#F4C430]' : 'text-[#F5EFE0]'}>{i.shortName}</span>
                    <span className="text-right text-[13.5px] font-semibold text-[#F5EFE0]">
                      {i.edge ? `about ${i.edge.toLocaleString('en-US')} cm` : i.id === 'neolithic' ? 'one edge, resharpened for years' : 'recast and used again'}
                    </span>
                  </div>
                  {i.edge && (
                    <div className="relative mt-1 h-3 overflow-hidden rounded-full bg-white/[0.07]">
                      <div className="absolute inset-y-0 left-0 rounded-full bg-[#F4C430]/35" style={{ width: `${(i.edge / 1200) * 100}%`, minWidth: 4 }} />
                      <div className="absolute inset-y-0 left-0 rounded-full bg-[#F4C430] transition-[width] duration-500" style={{ width: `${(i.edge / 1200) * 100 * part}%` }} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <Note>
            The bright part of each bar is the edge that you have struck. The figures are rounded teaching values that follow
            André Leroi-Gourhan’s classic comparison. Real yields vary with the stone and the maker, and some experiments find
            a smaller gain from blades.
          </Note>
        </section>

        <section className={`${CARD} min-w-0 space-y-3 p-4`}>
          <SectionTitle>Brain size of the makers</SectionTitle>
          <ul className="space-y-2">
            {BRAINS.map((b) => {
              const active = industry.brains.includes(b.name);
              // Area on the page follows the two-thirds power of volume.
              const size = 44 * Math.cbrt(b.typical / 1430);
              return (
                <li key={b.name} className={`flex items-center gap-3 font-sans transition-opacity ${active ? '' : 'opacity-60'}`}>
                  <span className="grid h-10 w-12 shrink-0 place-items-center" aria-hidden="true">
                    <svg viewBox="0 0 100 80" width={size} fill={active ? '#FF9E8A' : '#A9A39A'} stroke="#080E1A" strokeWidth="4" strokeLinecap="round">
                      <path d="M12 46 C4 24 26 4 52 6 C80 6 98 26 94 46 C92 60 76 62 66 60 C64 72 52 74 46 64 C30 68 16 62 12 46" />
                      <path d="M30 22 C38 30 34 40 24 44 M52 10 C50 24 60 28 56 42 M74 18 C70 28 80 34 76 48 M40 56 C46 50 58 52 64 58" fill="none" />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2 text-[14px]">
                      <span className={`truncate ${active ? 'font-bold text-[#FFB9AA]' : 'text-[#F5EFE0]'}`}>{b.name}</span>
                      <span className="shrink-0 text-[13.5px] font-semibold text-[#F5EFE0]">about {b.typical.toLocaleString('en-US')} cm³</span>
                    </div>
                    <div className="relative mt-1 h-2.5 rounded-full bg-white/[0.07]" title={`Usual range ${b.low} to ${b.high} cm³`}>
                      <div className={`absolute inset-y-0 rounded-full ${active ? 'bg-[#FF9E8A]/50' : 'bg-white/25'}`} style={{ left: `${(b.low / BRAIN_MAX) * 100}%`, width: `${((b.high - b.low) / BRAIN_MAX) * 100}%` }} />
                      <div className={`absolute -inset-y-0.5 w-[4px] rounded ${active ? 'bg-[#FFD9CF]' : 'bg-white/70'}`} style={{ left: `${(b.typical / BRAIN_MAX) * 100}%` }} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <Note>
            Bars show the usual range, and the mark shows a typical adult. Bigger brains, better tools, cooked food, and larger
            groups probably drove each other. Size alone explains little: Neanderthal brains were as large as ours.
          </Note>
        </section>
      </div>
    </div>
  );
};

/* ==========================================================================
 * MODAL SHELL
 * ======================================================================== */

/** Loads small web fonts that hold only the signs in this lab, for devices without them. */
function useScriptFonts() {
  useEffect(() => {
    if (document.querySelector('link[data-writing-lab-font]')) return;
    const column = (key: keyof Relatives) => [...new Set(LETTERS.map((l) => l.relatives[key]))].join('');
    const models = LETTERS.map((l) => l.model).join('');
    const fonts: [family: string, signs: string][] = [
      ['Noto Sans Phoenician', SCRIPT_SIGNS.phoenician],
      ['Noto Sans Egyptian Hieroglyphs', [...new Set(`${SCRIPT_SIGNS.egyptian}${models}𓎛𓏠𓃠`)].join('')],
      ['Noto Sans Cuneiform', `${SCRIPT_SIGNS.akkadian}𒊕`],
      ['Noto Sans Old Persian', SCRIPT_SIGNS.persian],
      ['Noto Sans Brahmi', column('brahmi')],
      ['Noto Sans Ethiopic', column('ethiopic')],
      ['Noto Sans Linear A', '𐙂𐘁'],
    ];
    for (const [name, signs] of fonts) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.dataset.writingLabFont = name;
      link.href = `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}&text=${encodeURIComponent(signs)}&display=swap`;
      document.head.appendChild(link);
    }
  }, []);
}

/** Closes the phone sheet when the visitor drags its header down far enough, or flicks it. */
function useSwipeDownToClose(panelRef: React.RefObject<HTMLElement>, onClose: () => void): React.HTMLAttributes<HTMLElement> {
  const start = useRef<{ y: number; time: number } | null>(null);
  const movePanel = (offset: number | null) => {
    if (!panelRef.current) return;
    panelRef.current.style.translate = offset === null ? '' : `0 ${offset}px`;
    panelRef.current.style.transitionProperty = offset === null ? '' : 'none';
  };
  const release = () => {
    start.current = null;
    movePanel(null);
  };
  return {
    onPointerDown: (e) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
      start.current = { y: e.clientY, time: e.timeStamp };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e) => {
      if (start.current) movePanel(Math.max(0, e.clientY - start.current.y));
    },
    onPointerUp: (e) => {
      if (!start.current) return;
      const distance = e.clientY - start.current.y;
      const speed = distance / Math.max(1, e.timeStamp - start.current.time);
      release();
      if (distance > 120 || (distance > 40 && speed > 0.6)) onClose();
    },
    onPointerCancel: release,
  };
}

const LabPanel: React.FC<Omit<WritingAndPrehistoryModalProps, 'isOpen'>> = ({
  initialTab = 'alphabet',
  onClose,
  onSelectChapterId,
  onOpenWikiSlug,
}) => {
  const id = useId();
  const [tab, setTab] = useState<ActiveWritingLabTab>(initialTab);
  const isDesktop = useIsDesktop();
  const { panelStyle, dragHandleProps } = useDraggableWindow();
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const swipeProps = useSwipeDownToClose(panelRef, onClose);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useScriptFonts();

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
        aria-label="Close the Writing and Prehistory Lab"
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
          // The atlas listens on window for arrow keys and the search shortcut.
          if (e.key.startsWith('Arrow') || (e.target instanceof HTMLInputElement && e.target.type === 'text' && e.key !== 'Escape')) e.stopPropagation();
        }}
        className="relative flex h-[100dvh] w-full max-w-[1200px] flex-col overflow-hidden border-[#F4C430]/40 bg-[#080E1A]/[0.98] text-[#E8DFCA] shadow-[0_24px_64px_rgba(0,0,0,0.85)] outline-none backdrop-blur-xl max-md:transition-[translate] max-md:duration-200 motion-reduce:transition-none md:h-[min(900px,calc(100dvh-40px))] md:rounded-2xl md:border"
        style={isDesktop ? panelStyle : undefined}
      >
        <header
          {...(isDesktop ? dragHandleProps : swipeProps)}
          className="relative flex shrink-0 items-center gap-3 px-4 pb-1 pt-[max(0.5rem,env(safe-area-inset-top))] max-md:touch-none max-md:select-none md:cursor-grab md:pt-3"
        >
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-[max(0.25rem,calc(env(safe-area-inset-top)-0.375rem))] h-1 w-10 -translate-x-1/2 rounded-full bg-white/25 md:hidden"
          />
          <span aria-hidden="true" className="hidden select-none font-mono text-[14px] text-[#E8DFCA]/35 md:block">
            ⋮⋮
          </span>
          <h2
            id={`${id}-title`}
            className="min-w-0 flex-1 truncate font-serif text-[17px] font-semibold tracking-wide text-[#FBF6E9] md:text-[22px]"
          >
            <span aria-hidden="true">📜 </span>Writing &amp; Prehistory Lab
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
                t.id === tab ? 'border-[#F4C430] text-[#F4C430]' : 'border-transparent text-[#E8DFCA]/70 hover:text-white'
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
          className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-5 md:pb-[max(1.5rem,env(safe-area-inset-bottom))] md:pt-4"
        >
          {tab === 'alphabet' && <AlphabetLab onOpenWikiSlug={onOpenWikiSlug} onJump={jump} />}
          {tab === 'cradles' && <CradlesLab onOpenWikiSlug={onOpenWikiSlug} onJump={jump} />}
          {tab === 'stone-age' && <StoneAgeLab onOpenWikiSlug={onOpenWikiSlug} onJump={jump} />}
        </div>
      </div>
    </div>
  );
};

/**
 * Interactive labs for the alphabet, the invention of writing, and stone tools. A closed
 * modal renders nothing, so its canvases stop completely.
 */
export const WritingAndPrehistoryModal: React.FC<WritingAndPrehistoryModalProps> = ({ isOpen, ...panel }) =>
  isOpen ? createPortal(<LabPanel {...panel} />, document.body) : null;

export default WritingAndPrehistoryModal;
