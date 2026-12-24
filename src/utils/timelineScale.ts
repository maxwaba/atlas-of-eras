/**
 * Maps years to positions on the timeline chronometer, from 3.3 million BCE (0) to
 * 2026 CE (1).
 *
 * The scale is linear between the anchors below. Later eras hold more chapters per year,
 * so they get more width per year.
 */

export const MIN_YEAR = -3300000;
export const MAX_YEAR = 2026;

const SCALE_ANCHORS: readonly (readonly [year: number, position: number])[] = [
  [MIN_YEAR, 0],
  [-300000, 0.055],
  [-10000, 0.135],
  [-3500, 0.195],
  [1, 0.285],
  [1400, 0.38],
  [1600, 0.5],
  [1800, 0.6],
  [1914, 0.69],
  [1992, 0.89],
  [MAX_YEAR, 1],
];

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export const clampYear = (year: number) => clamp(year, MIN_YEAR, MAX_YEAR);

function interpolate(value: number, from: 0 | 1, to: 0 | 1): number {
  const last = SCALE_ANCHORS.length - 1;
  let i = 1;
  while (i < last && value > SCALE_ANCHORS[i][from]) i++;
  const start = SCALE_ANCHORS[i - 1];
  const end = SCALE_ANCHORS[i];
  const t = clamp((value - start[from]) / (end[from] - start[from]), 0, 1);
  return start[to] + t * (end[to] - start[to]);
}

export function yearToNorm(year: number): number {
  return interpolate(year, 0, 1);
}

export function normToYear(position: number): number {
  // There is no year 0: 1 BCE is followed by 1 CE.
  return Math.round(interpolate(position, 1, 0)) || 1;
}

/** Years moved by one press of the − and + buttons or one wheel notch. */
export function yearStepFor(year: number): number {
  if (year < -1000000) return 100000;
  if (year < -100000) return 25000;
  if (year < -10000) return 5000;
  if (year < -500) return 100;
  if (year < 1400) return 25;
  return 1;
}

export function stepYear(year: number, direction: 1 | -1): number {
  return clampYear(year + direction * yearStepFor(year)) || direction;
}

/** Half-width, in years, of the window that counts as "near" a timeline year. */
export function nearbyYearSpan(year: number): number {
  if (year < -1000000) return 300000;
  if (year < -100000) return 75000;
  if (year < -10000) return 35000;
  if (year < -500) return 800;
  if (year < 1450) return 250;
  return 8;
}

export function formatYearShort(year: number): string {
  if (year <= -10000) {
    const thousands = Math.round(Math.abs(year) / 1000);
    // Compare after rounding, so 999,600 BCE reads "1M BC" and never "1000k BC".
    return thousands >= 1000
      ? `${(Math.abs(year) / 1_000_000).toFixed(1).replace(/\.0$/, '')}M BC`
      : `${thousands}k BC`;
  }
  if (year < 0) return `${Math.abs(year)} BC`;
  return `${year}`;
}
