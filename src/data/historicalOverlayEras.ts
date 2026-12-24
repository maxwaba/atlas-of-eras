/**
 * Era rules for the historical map overlays. They live apart from the overlay geometry in
 * `historicalMapOverlays.ts`, so the first page load can use them without that module.
 */

export type HistoricalOverlayId =
  | 'hominin-ranges'
  | 'ancient-empires'
  | 'medieval-trade-networks'
  | 'pre-columbian-americas'
  | 'portuguese-global-empire'
  | 'iberian-americas-viceroyalties'
  | 'age-of-revolutions-19c'
  | 'ww2-theaters'
  | 'ussr-cold-war'
  | 'decolonization-chokepoints'
  | 'space-internet-ai-infra'
  | 'cartographic-graticule';

/** Whole hyphen-separated tokens, so `ai` never matches `trail` or `spain`. */
const MODERN_INFRA_EVENT_TOKENS = new Set([
  'space',
  'spacex',
  'starlink',
  'sputnik',
  'apollo',
  'moon',
  'iss',
  'satellite',
  'satellites',
  'arpanet',
  'internet',
  'web',
  'www',
  'ai',
  'llm',
  'gpt',
  'chatgpt',
  'semiconductor',
  'semiconductors',
]);

interface ChapterRule {
  /** Matches when the chapter ID contains any of these hyphen-separated tokens. */
  tokens: string[];
  /** First and last chapter years, inclusive. Tokens such as `india` recur across eras. */
  from: number;
  to: number;
  overlays: HistoricalOverlayId[];
}

/** Chapters whose subject outweighs their year. The first match wins. */
const CHAPTER_RULES: ChapterRule[] = [
  {
    tokens: ['roman', 'han'],
    from: -300,
    to: -207,
    overlays: ['ancient-empires'],
  },
  {
    tokens: ['aztec', 'inca', 'maya', 'cahokia', 'mississippian'],
    from: 250,
    to: 1493,
    overlays: ['pre-columbian-americas'],
  },
  // The Inca civil war ended in 1532, the year Pizarro reached Cajamarca.
  { tokens: ['inca'], from: 1494, to: 1531, overlays: ['pre-columbian-americas'] },
  {
    tokens: ['abbasid', 'tang', 'silk', 'constantinople'],
    from: 600,
    to: 1453,
    overlays: ['medieval-trade-networks'],
  },
  { tokens: ['mongol'], from: 1200, to: 1368, overlays: ['ancient-empires'] },
  {
    tokens: [
      'portugal',
      'portuguese',
      'gama',
      'cabral',
      'brazil',
      'palmares',
      'bandeirantes',
      'inconfidencia',
      'pombal',
    ],
    from: 1415,
    to: 1821,
    overlays: ['portuguese-global-empire'],
  },
  {
    tokens: ['revolution', 'independence', 'louisiana', 'lakota'],
    from: 1769,
    to: 1821,
    overlays: ['age-of-revolutions-19c'],
  },
  // The canal opened in 1869 and is a chokepoint today, so show both maps.
  {
    tokens: ['suez'],
    from: 1859,
    to: 1914,
    overlays: ['age-of-revolutions-19c', 'decolonization-chokepoints'],
  },
  {
    tokens: ['decolonization', 'apartheid', 'suez'],
    from: 1945,
    to: 1994,
    overlays: ['decolonization-chokepoints'],
  },
];

/**
 * Picks the overlays that suit a timeline year.
 *
 * A space, internet, or AI chapter always selects the infrastructure map. Otherwise, a
 * chapter that matches a rule in `CHAPTER_RULES` selects that rule's overlays, and the
 * year decides for the rest. Without a matching chapter, returns `[]` for years that no
 * overlay depicts: 9999–207 BCE and 1914–1936.
 */
export function resolveAutoEraOverlays(
  year: number,
  eventId?: string
): HistoricalOverlayId[] {
  const tokens = eventId?.toLowerCase().split('-') ?? [];
  if (tokens.some((token) => MODERN_INFRA_EVENT_TOKENS.has(token))) {
    return ['space-internet-ai-infra'];
  }
  const rule = CHAPTER_RULES.find(
    ({ from, to, tokens: subjects }) =>
      year >= from && year <= to && subjects.some((subject) => tokens.includes(subject))
  );
  if (rule) return rule.overlays;

  if (year >= 1992) return ['space-internet-ai-infra'];
  if (year >= 1946) return ['ussr-cold-war'];
  if (year >= 1937) return ['ww2-theaters'];
  if (year >= 1914) return [];
  if (year >= 1822) return ['age-of-revolutions-19c'];
  if (year >= 1494) return ['iberian-americas-viceroyalties'];
  if (year >= 1451) return ['pre-columbian-americas'];
  if (year >= 750) return ['medieval-trade-networks'];
  if (year >= -206) return ['ancient-empires'];
  if (year <= -10000) return ['hominin-ranges'];
  return [];
}
