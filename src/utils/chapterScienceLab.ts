import type { ActiveScienceLabTab } from '../components/ModernSystemsLabModal';
import type { ActiveWritingLabTab } from '../components/WritingAndPrehistoryModal';

/** The Science Lab that explains a chapter's subject, or null when none does. */
export function getChapterScienceLab(chapterId: string): ActiveScienceLabTab | null {
  if (/^(space|apollo)-/.test(chapterId)) return 'space';
  if (/^(computing|internet)-/.test(chapterId)) return 'internet';
  if (/^ai-/.test(chapterId)) return 'ai';
  return null;
}

const WRITING_LAB_CHAPTERS: Record<ActiveWritingLabTab, string[]> = {
  'stone-age': [
    'dawn-of-stone-tools-lucy-oldowan-3300000bce',
    'homo-erectus-fire-acheulean-first-dispersal-1800000bce',
    'middle-pleistocene-spears-wooden-architecture-476000bce',
    'human-evolution-out-of-africa',
    'neanderthals-denisovans-interbreeding',
    'symbolic-revolution-blombos-sulawesi-art-75000bce',
    'boat-migrations-sunda-sahul',
    'ice-age-cave-art-flutes-first-dogs-36000bce',
    'beringia-kelp-highway-americas',
    'paleolithic-pottery-natufians-younger-dryas-18000bce',
    'neolithic-agricultural-revolution',
    'global-crop-domestication-cradles-7500bce',
    'chalcolithic-varna-gold-otzi-iceman-4500bce',
    'megalithic-europe-antequera-newgrange-stonehenge-3200bce',
    'wheel-horse-yamnaya-steppe-expansion-3300bce',
    'bronze-age-tin-trade-uluburun-nebra-1600bce',
  ],
  cradles: [
    'fertile-crescent-sumer-3500bce',
    'clay-tokens-uruk-invention-of-cuneiform-3300bce',
    'egyptian-hieroglyphs-abydos-papyrus-3250bce',
    'ancient-egypt-nile-3100bce',
    'americas-first-civilizations-3000bce',
    'indus-valley-harappa-2600bce',
    'undeciphered-scripts-indus-linear-a-2400bce',
    'ancient-china-yellow-river-2070bce',
    'shang-oracle-bones-paper-east-asian-writing-1250bce',
    'mesoamerican-writing-olmec-zapotec-maya-quipus-900bce',
    'classic-maya-teotihuacan',
  ],
  alphabet: [
    'proto-sinaitic-invention-of-the-alphabet-1850bce',
    'bronze-age-collapse-phoenicians',
    'deciphering-lost-scripts-rosetta-behistun-knorosov-1822',
  ],
};

const WRITING_LAB_BY_CHAPTER = new Map(
  (Object.keys(WRITING_LAB_CHAPTERS) as ActiveWritingLabTab[]).flatMap((tab) =>
    WRITING_LAB_CHAPTERS[tab].map((chapterId) => [chapterId, tab] as const)
  )
);

/** The Writing and Prehistory Lab tab that suits a chapter, or null when none does. */
export function getChapterWritingLab(chapterId: string): ActiveWritingLabTab | null {
  return WRITING_LAB_BY_CHAPTER.get(chapterId) ?? null;
}
