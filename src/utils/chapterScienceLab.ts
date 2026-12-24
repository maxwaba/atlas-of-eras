import type { ActiveScienceLabTab } from '../components/ModernSystemsLabModal';

/** The Science Lab that explains a chapter's subject, or null when none does. */
export function getChapterScienceLab(chapterId: string): ActiveScienceLabTab | null {
  if (/^(space|apollo)-/.test(chapterId)) return 'space';
  if (/^(computing|internet)-/.test(chapterId)) return 'internet';
  if (/^ai-/.test(chapterId)) return 'ai';
  return null;
}
