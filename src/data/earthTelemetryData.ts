import { clampYear, formatYearShort, MAX_YEAR, MIN_YEAR, normToYear, yearToNorm } from '../utils/timelineScale';

/* ============================================================================
 * EARTH & HUMANITY TELEMETRY, 3.7 MILLION BCE TO 2026 CE
 *
 * `getEarthTelemetryAtYear(year)` returns the world population, the global sea level, and
 * the CO₂ in the air for a year. `TELEMETRY_SPARKLINE_POINTS` holds the same curves, sampled
 * along the timeline scale, and `telemetryPath` turns one into SVG path data.
 *
 * Each curve joins published milestones with straight lines (population in log space). Ice
 * age milestones keep the peaks and troughs of the source, so a year between two of them is
 * an estimate.
 *
 * Population
 *   To 10,000 BCE   Kremer 1993 (doi:10.2307/2118405). Before 1 million BCE there is no
 *                   census of any kind, so those values are an order of magnitude.
 *   From 9000 BCE   HYDE 3.3 (method: Klein Goldewijk et al. 2017,
 *                   doi:10.5194/essd-9-927-2017), and UN World Population Prospects 2024
 *                   from 1950, both by way of Our World in Data. The years 1 to 117 sit up to 4% below HYDE, toward the lower
 *                   estimates. HYDE has no value between 1300 and 1400, so the depth of the
 *                   Black Death is a rounded mid-range of published losses.
 *
 * Sea level, in meters against the year 1900
 *   Pliocene        Dumitru et al. 2019 (doi:10.1038/s41586-019-1543-2) for the warm highs
 *   2.7–0.8 Ma      Rounded long-term means. Seas rose and fell about every 41,000 years.
 *   From 796 ka     Spratt & Lisiecki 2016 (doi:10.5194/cp-12-1079-2016). The two warmest
 *                   highs follow the coral record in Dutton et al. 2015
 *                   (doi:10.1126/science.aaa4019).
 *   From 21,000 BCE Lambeck et al. 2014 (doi:10.1073/pnas.1411762111), rounded
 *   From 1900       IPCC AR6 (0.20 m from 1901 to 2018), then satellite altimetry
 *
 * CO₂, in parts per million
 *   Pliocene        Boron isotopes: Martínez-Botí et al. 2015 (doi:10.1038/nature14145) and
 *                   de la Vega et al. 2020 (doi:10.1038/s41598-020-67154-8)
 *   2.7–0.8 Ma      Rounded long-term means from boron isotopes
 *   From 804 ka     Antarctic ice cores, including EPICA Dome C: Bereiter et al. 2015
 *                   (doi:10.1002/2014GL061957), averaged over 1,000 years, then over 50
 *   From 1959       Mauna Loa, then the NOAA global mean from 1980. The last full year,
 *                   2025, stands in for 2026.
 * ========================================================================== */

type Anchor = readonly [year: number, value: number];

const POPULATION: readonly Anchor[] = [
  [MIN_YEAR, 50_000],
  [-2000000, 90_000],
  [-1000000, 125_000],
  [-300000, 1_000_000],
  [-25000, 3_340_000],
  [-10000, 4_000_000],
  [-9000, 5_690_000],
  [-8000, 7_310_000],
  [-7000, 9_650_000],
  [-6000, 13_300_000],
  [-5000, 19_200_000],
  [-4000, 28_900_000],
  [-3000, 44_600_000],
  [-2000, 72_700_000],
  [-1000, 111_000_000],
  [1, 225_000_000],
  [117, 230_000_000],
  [200, 241_000_000],
  [300, 228_000_000],
  [400, 242_000_000],
  [500, 253_000_000],
  [600, 272_000_000],
  [800, 286_000_000],
  [1000, 323_000_000],
  [1100, 398_000_000],
  [1200, 445_000_000],
  [1300, 456_000_000],
  [1346, 460_000_000],
  [1350, 410_000_000],
  [1353, 400_000_000],
  [1400, 442_000_000],
  [1500, 503_000_000],
  [1600, 516_000_000],
  [1700, 595_000_000],
  [1750, 753_000_000],
  [1804, 1_000_000_000],
  [1850, 1_276_000_000],
  [1863, 1_309_000_000],
  [1875, 1_375_000_000],
  [1885, 1_466_000_000],
  [1900, 1_627_000_000],
  [1920, 1_895_000_000],
  [1930, 2_072_000_000],
  [1940, 2_292_000_000],
  [1950, 2_493_000_000],
  [1960, 3_015_000_000],
  [1970, 3_695_000_000],
  [1980, 4_448_000_000],
  [1990, 5_328_000_000],
  [2000, 6_172_000_000],
  [2010, 7_022_000_000],
  [2020, 7_887_000_000],
  [2023, 8_092_000_000],
  [MAX_YEAR, 8_250_000_000],
];

const SEA_LEVEL: readonly Anchor[] = [
  [MIN_YEAR, 15],
  [-3380000, 15],
  [-3300000, -35], // Marine isotope stage M2, matched to the shoreline that the globe draws
  [-3205000, 17],
  [-3000000, 15],
  [-2750000, 0],
  [-2600000, -30],
  [-2000000, -40],
  [-1200000, -55],
  [-900000, -65],
  [-796000, -92],
  [-772000, -6],
  [-747000, -74],
  [-731000, -40],
  [-717000, -90],
  [-685000, -9],
  [-625000, -115],
  [-612000, -9],
  [-598000, -41],
  [-594000, -23],
  [-583000, -54],
  [-570000, -7],
  [-535000, -67],
  [-490000, -11],
  [-431000, -121],
  [-402000, 9],
  [-343000, -109],
  [-326000, -1],
  [-289000, -59],
  [-282000, -35],
  [-268000, -98],
  [-251000, -96],
  [-235000, -9],
  [-223000, -74],
  [-211000, -7],
  [-201000, -27],
  [-197000, -8],
  [-134000, -124],
  [-125000, 7],
  [-119000, 3],
  [-109000, -47],
  [-97000, -17],
  [-86000, -47],
  [-81000, -26],
  [-59000, -87],
  [-49000, -63],
  [-28000, -106],
  [-24000, -122],
  [-21000, -125],
  [-19000, -125],
  [-17000, -118],
  [-15000, -108],
  [-12700, -96],
  [-12000, -78], // Meltwater pulse 1A
  [-10900, -66],
  [-9700, -58],
  [-9000, -48],
  [-8000, -35],
  [-7000, -20],
  [-6000, -10],
  [-5000, -5],
  [-4000, -3],
  [-3000, -2],
  [-2000, -1],
  [-1000, -0.5],
  [1, 0],
  [1900, 0],
  [1950, 0.07],
  [1993, 0.13],
  [2010, 0.17],
  [MAX_YEAR, 0.24],
];

const CO2: readonly Anchor[] = [
  [MIN_YEAR, 380],
  [-3300000, 331],
  [-3205000, 371],
  [-3000000, 365],
  [-2700000, 320],
  [-2000000, 265],
  [-1200000, 245],
  [-900000, 235],
  [-804000, 207],
  [-785000, 267],
  [-738000, 184],
  [-720000, 219],
  [-716000, 190],
  [-690000, 241],
  [-665000, 174],
  [-607000, 259],
  [-595000, 216],
  [-587000, 248],
  [-582000, 209],
  [-565000, 254],
  [-533000, 194],
  [-488000, 248],
  [-460000, 191],
  [-407000, 285],
  [-361000, 186],
  [-333000, 294],
  [-318000, 233],
  [-315000, 273],
  [-292000, 206],
  [-288000, 235],
  [-270000, 185],
  [-263000, 228],
  [-251000, 195],
  [-241000, 280],
  [-224000, 203],
  [-212000, 251],
  [-205000, 228],
  [-200000, 251],
  [-167000, 184],
  [-126000, 280],
  [-115000, 274],
  [-86000, 221],
  [-82000, 247],
  [-62000, 198],
  [-57000, 229],
  [-47000, 202],
  [-44000, 220],
  [-29000, 187],
  [-26000, 191],
  [-23000, 182],
  [-21000, 185],
  [-19000, 190],
  [-16000, 190],
  [-15000, 200],
  [-14000, 220],
  [-13000, 231],
  [-11000, 241],
  [-10000, 254],
  [-9000, 266],
  [-8000, 263],
  [-6000, 260],
  [-4000, 264],
  [-3000, 269],
  [-2000, 273],
  [-1000, 276],
  [1, 277],
  [117, 278],
  [300, 281],
  [500, 277],
  [1000, 280],
  [1200, 284],
  [1300, 280],
  [1500, 283],
  [1610, 276],
  [1700, 277],
  [1800, 281],
  [1850, 286],
  [1890, 294],
  [1900, 296],
  [1920, 304],
  [1940, 311],
  [1950, 312],
  [1959, 316],
  [1970, 325.7],
  [1980, 338.9],
  [1990, 354.1],
  [2000, 369],
  [2005, 379],
  [2010, 388.8],
  [2015, 399.7],
  [2020, 412.4],
  [2025, 425.6],
  [MAX_YEAR, 425.6],
];

/** What the climate was doing, up to and including each year. */
const CLIMATE_NOTES: readonly (readonly [lastYear: number, note: string])[] = [
  [-3380001, 'Pliocene warmth: about 3 °C hotter than 1900, with little ice in the north'],
  [-3240000, 'The M2 cold spell: ice grows and seas drop for a few tens of thousands of years'],
  [-2750001, 'Mid-Pliocene warmth: the last time CO₂ stayed near 370 ppm before our own era'],
  [-2580001, 'CO₂ falls, and large ice sheets start to spread across the northern continents'],
  [-1200001, 'Early ice ages: ice advances and retreats about every 41,000 years'],
  [-800001, 'The ice age rhythm slows from about 41,000 to 100,000 years'],
  [-415001, 'Long ice ages with short, cool warm spells between them'],
  [-395001, 'A long interglacial (MIS 11): at its height, seas pass today’s level'],
  [-190001, 'Ice ages about every 100,000 years, each ended by a fast thaw'],
  [-130001, 'The penultimate ice age: ice covers much of northern Eurasia'],
  [-115001, 'The Eemian interglacial: warmer than 1900, with seas 6 to 9 m higher at the peak'],
  [-29001, 'The last ice age: cold, with abrupt warm swings around the North Atlantic'],
  [-17001, 'Last Glacial Maximum: ice covers Canada and Scandinavia, about 6 °C colder'],
  [-12701, 'The thaw begins: CO₂ climbs and the ice sheets start to retreat'],
  [-10901, 'Sudden warming: meltwater lifts the seas by more than 10 m in a few centuries'],
  [-9701, 'Younger Dryas: near-glacial cold returns to the north for 1,200 years'],
  [-6201, 'Early Holocene warmth: the last big ice sheets melt and coastlines flood'],
  [-3001, 'A green Sahara dries out, and rising seas slow down near today’s level'],
  [-251, 'A stable, slowly cooling Holocene: the climate in which cities grow'],
  [535, 'Roman-era warmth around the Mediterranean, with steady seas and CO₂'],
  [949, 'Late antique cooling after the great eruptions of 536 and 540'],
  [1250, 'Medieval warmth around the North Atlantic'],
  [1849, 'The Little Ice Age: cooler centuries, especially in the north'],
  [1949, 'Coal and cleared forests lift CO₂, which passes 300 ppm around 1912'],
  [1987, 'The Great Acceleration: oil, cars, and fertilizer send every curve up'],
  [MAX_YEAR, 'CO₂ is higher than at any time in about 3 million years, and seas are rising faster'],
];

export interface EarthTelemetry {
  /** People alive, or early hominins before about 300,000 BCE. */
  population: number;
  /** For example, `230M`. Starts with `~` before 10,000 BCE. */
  populationLabel: string;
  /** Global mean, in meters above (+) or below (−) the level of 1900. */
  seaLevelMeters: number;
  /** For example, `−125m`. */
  seaLevelLabel: string;
  co2Ppm: number;
  /** For example, `278 ppm`. */
  co2Label: string;
  climateNote: string;
}

function sample(anchors: readonly Anchor[], year: number, isLog = false): number {
  const next = anchors.findIndex(([anchorYear]) => anchorYear >= year);
  const [toYear, to] = anchors[next];
  if (toYear === year) return to;
  const [fromYear, from] = anchors[next - 1];
  const t = (year - fromYear) / (toYear - fromYear);
  return isLog ? from * (to / from) ** t : from + (to - from) * t;
}

const trimZeros = (digits: string) => digits.replace(/\.?0+$/, '');
const roundTo = (value: number, step: number) => Math.round(value / step) * step;

/** Rounds to what the sources support, because estimates before 1700 differ by 20% or more. */
function formatPopulation(population: number, year: number): string {
  const prefix = year < -10000 ? '~' : '';
  const millions = population / 1e6;
  if (millions >= 999.5) {
    const billions = (population / 1e9).toFixed(2);
    return `${prefix}${billions.replace(/0$/, '')}B`;
  }
  if (millions >= 100) return `${prefix}${roundTo(millions, year < 1700 ? 5 : 1)}M`;
  if (millions >= 10) return `${prefix}${Math.round(millions)}M`;
  if (millions >= 0.95) return `${prefix}${trimZeros(millions.toFixed(1))}M`;
  return `${prefix}${roundTo(population / 1000, 10)}k`;
}

function formatSeaLevel(meters: number): string {
  const rounded = Math.abs(meters) < 1.5 ? roundTo(meters, 0.1) : Math.round(meters);
  if (Math.abs(rounded) < 0.05) return '0m';
  return `${rounded > 0 ? '+' : '−'}${trimZeros(Math.abs(rounded).toFixed(1))}m`;
}

/** Returns the state of Earth and humanity in a year. Negative years are BCE. */
export function getEarthTelemetryAtYear(year: number): EarthTelemetry {
  const at = clampYear(Number.isFinite(year) ? year : MAX_YEAR);
  const population = Math.round(sample(POPULATION, at, true));
  const seaLevelMeters = Math.round(sample(SEA_LEVEL, at) * 100) / 100 || 0;
  const co2Ppm = Math.round(sample(CO2, at) * 10) / 10;
  return {
    population,
    populationLabel: formatPopulation(population, at),
    seaLevelMeters,
    seaLevelLabel: formatSeaLevel(seaLevelMeters),
    co2Ppm,
    co2Label: `${Math.round(co2Ppm)} ppm`,
    climateNote: CLIMATE_NOTES.find(([lastYear]) => at <= lastYear)![1],
  };
}

/* ============================================================================
 * SPARKLINES
 * ========================================================================== */

export type TelemetrySeriesId = 'population' | 'seaLevel' | 'co2';

export interface TelemetrySparklinePoint {
  /** Position on the timeline scale, from 0 (3.7 million BCE) to 1 (2026). */
  norm: number;
  year: number;
  population: number;
  seaLevelMeters: number;
  co2Ppm: number;
}

export interface TelemetrySeries {
  id: TelemetrySeriesId;
  label: string;
  icon: string;
  color: string;
  /** Explains the vertical scale. */
  scaleNote: string;
  valueOf: (point: Omit<TelemetrySparklinePoint, 'norm' | 'year'>) => number;
  labelOf: (telemetry: EarthTelemetry) => string;
  /** Height of a value on the chart, from 0 (bottom) to 1 (top). */
  toHeight: (value: number) => number;
}

/** Straight-line scale between two values. */
const linear = (low: number, high: number) => (value: number) => (value - low) / (high - low);
const logPopulation = linear(Math.log(40_000), Math.log(10_000_000_000));

/** Every series has its own scale, so draw each one in its own lane. */
export const TELEMETRY_SERIES: readonly TelemetrySeries[] = [
  {
    id: 'population',
    label: 'Population',
    icon: '👥',
    color: '#F4C430',
    scaleNote: 'Logarithmic scale',
    valueOf: (p) => p.population,
    labelOf: (t) => t.populationLabel,
    toHeight: (value) => logPopulation(Math.log(value)),
  },
  {
    id: 'seaLevel',
    label: 'Sea level',
    icon: '🌊',
    color: '#5CE1E6',
    scaleNote: 'Against the level of 1900',
    valueOf: (p) => p.seaLevelMeters,
    labelOf: (t) => t.seaLevelLabel,
    toHeight: linear(-135, 25),
  },
  {
    id: 'co2',
    label: 'CO₂ in the air',
    icon: '🌡️',
    color: '#FB7185',
    scaleNote: 'Parts per million',
    valueOf: (p) => p.co2Ppm,
    labelOf: (t) => t.co2Label,
    toHeight: linear(165, 435),
  },
];

const UNIFORM_SAMPLES = 240;

/**
 * Even steps along the timeline, plus every milestone. Without the milestones, the steps
 * would skip the Last Glacial Maximum and the Black Death.
 */
export const TELEMETRY_SPARKLINE_POINTS: readonly TelemetrySparklinePoint[] = [
  ...new Set([
    ...Array.from({ length: UNIFORM_SAMPLES + 1 }, (_, i) => normToYear(i / UNIFORM_SAMPLES)),
    ...[POPULATION, SEA_LEVEL, CO2].flatMap((anchors) => anchors.map(([year]) => year)),
  ]),
]
  .sort((a, b) => a - b)
  .map((year) => {
    const { population, seaLevelMeters, co2Ppm } = getEarthTelemetryAtYear(year);
    return { norm: yearToNorm(year), year, population, seaLevelMeters, co2Ppm };
  });

/** SVG path data for one curve in a `width` by `height` box, with y pointing down. */
export function telemetryPath(series: TelemetrySeries, width: number, height: number): string {
  return TELEMETRY_SPARKLINE_POINTS.map((point, i) => {
    const x = (point.norm * width).toFixed(2);
    const y = ((1 - series.toHeight(series.valueOf(point))) * height).toFixed(2);
    return `${i === 0 ? 'M' : 'L'}${x} ${y}`;
  }).join('');
}

/** Year labels under the chart, far enough apart to fit a phone. */
export const TELEMETRY_AXIS_TICKS: readonly { norm: number; label: string }[] = [
  MIN_YEAR, -10000, 1, 1500, 1800, 1950, MAX_YEAR,
].map((year) => ({
  norm: yearToNorm(year),
  // The era on the next label covers this one too, and both don't fit.
  label: year === MIN_YEAR ? '3.7M' : year === 1 ? '1 CE' : formatYearShort(year),
}));
