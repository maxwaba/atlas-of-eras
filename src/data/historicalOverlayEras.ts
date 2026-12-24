/**
 * Era rules for the historical map overlays. They live apart from the overlay geometry in
 * `historicalMapOverlays.ts`, so the first page load can use them without that module.
 */

export type HistoricalOverlayId =
  | 'hominin-ranges'
  | 'ancient-empires'
  | 'iberian-americas-viceroyalties'
  | 'ww2-theaters'
  | 'ussr-cold-war'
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

/**
 * Picks the overlay that suits a timeline year. A space, internet, or AI
 * chapter always selects the infrastructure map. Returns `[]` for years that no
 * overlay depicts: 9999–207 BCE, 1369–1493, and 1822–1936.
 */
export function resolveAutoEraOverlays(
  year: number,
  eventId?: string
): HistoricalOverlayId[] {
  const isInfraEvent = eventId
    ?.toLowerCase()
    .split('-')
    .some((token) => MODERN_INFRA_EVENT_TOKENS.has(token));
  if (isInfraEvent || year >= 1992) return ['space-internet-ai-infra'];
  if (year <= -10000) return ['hominin-ranges'];
  if (year >= -206 && year <= 1368) return ['ancient-empires'];
  if (year >= 1494 && year <= 1821) return ['iberian-americas-viceroyalties'];
  if (year >= 1937 && year <= 1945) return ['ww2-theaters'];
  if (year >= 1946) return ['ussr-cold-war'];
  return [];
}
