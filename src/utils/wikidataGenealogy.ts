/**
 * Family trees and dynasties from Wikidata, with curated offline seeds.
 *
 * - `searchWikidataPeople` finds people by name through the Wikidata Action API.
 * - `fetchWikidataLineageGraph` reads three ancestor generations, spouses, and children in one
 *   SPARQL request, and falls back to a curated seed when Wikidata can't answer.
 * - `getInstantLineageGraph` returns what is already in memory, so a tree can draw before the
 *   request finishes.
 * - `buildWikidataLineageGeoJSON` turns a graph into an overlay for `AtlasGlobe`.
 *
 * Both endpoints allow cross-origin requests and need no API key. Years follow the Atlas
 * convention: -69 is 69 BCE, and there is no year 0.
 */
import type { Feature, LineString, Point, Polygon } from 'geojson';
import type { CustomOverlayGeoJSON } from '../components/AtlasGlobe';

export interface LineagePersonNode {
  qid: string;
  name: string;
  description?: string;
  birthYear?: number | null;
  deathYear?: number | null;
  /** Replaces `birthYear` on screen when sources disagree or only give a century. */
  birthText?: string;
  deathText?: string;
  birthPlace?: string;
  /** [lng, lat]. Null when Wikidata names only a country, which has no useful point. */
  birthCoord?: [number, number] | null;
  deathPlace?: string;
  deathCoord?: [number, number] | null;
  dynasty?: string;
  imageUrl?: string;
  /** English Wikipedia title with underscores, decoded. */
  wikiSlug?: string;
  fatherQid?: string | null;
  motherQid?: string | null;
  /** Adoptive, foster, and step-parents. `fatherQid` and `motherQid` never hold these. */
  adoptiveParentQids?: string[];
  /** Can name people who aren't in the graph's `nodes`. The same applies to `childQids`. */
  spouseQids: string[];
  childQids: string[];
  /**
   * 0 is the focal person and spouses, 1 to 3 are parents to great-grandparents, and -1 is
   * children. Someone related along two lines gets the closest generation, so draw ancestors
   * by following `fatherQid` and `motherQid` instead of grouping on this number.
   */
  generation: number;
}

export interface LineageGraph {
  rootQid: string;
  nodes: Record<string, LineagePersonNode>;
  source: 'wikidata-live' | 'curated-seed';
}

export interface WikidataPersonHit {
  qid: string;
  name: string;
  description?: string;
  birthYear: number | null;
  deathYear: number | null;
  birthText?: string;
  deathText?: string;
  wikiSlug?: string;
  /** Parents, spouses, and children recorded on Wikidata. */
  relativeCount: number;
}

export interface LineageFigure {
  qid: string;
  name: string;
  role: string;
}

export const MAX_ANCESTOR_GENERATIONS = 3;

const QID = /^Q\d+$/;
const byQid = (a: string, b: string) => Number(a.slice(1)) - Number(b.slice(1));
const unique = (qids: string[]) => [...new Set(qids)];

/* -------------------------------------------------------------------------- */
/* Dates                                                                      */
/* -------------------------------------------------------------------------- */

interface WikidataDate {
  year: number | null;
  /** Set when the year alone would claim more than the source does. */
  text?: string;
}

/** Wikibase precision codes. Larger is finer. */
const PRECISION = { millennium: 6, century: 7, decade: 8, year: 9, day: 11 };
const JULIAN_CALENDAR = 'Q1985786';

const ordinal = (n: number) => {
  const tail = n % 100;
  const suffix = tail > 10 && tail < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
  return `${n}${suffix}`;
};

export const formatLineageYear = (year: number) =>
  year < 0 ? `${-year} BCE` : year < 500 ? `${year} CE` : `${year}`;

/** `year` is in Atlas numbering, where -69 is 69 BCE. */
function describeDate(year: number, precision: number): WikidataDate | null {
  if (precision >= PRECISION.year) return { year };
  const era = year < 0 ? ' BCE' : '';
  const size = Math.abs(year);
  if (precision === PRECISION.decade) {
    return { year, text: `${Math.floor(size / 10) * 10}s${era}` };
  }
  // A century is stored as an arbitrary year inside it, so the number itself means nothing.
  if (precision === PRECISION.century) {
    return { year: null, text: `${ordinal(Math.ceil(size / 100))} century${era}` };
  }
  if (precision === PRECISION.millennium) {
    return { year: null, text: `${ordinal(Math.ceil(size / 1000))} millennium${era}` };
  }
  return null;
}

/** Merges rival dates, such as 742 and 748 for the birth of Charlemagne. */
function combineDates(dates: (WikidataDate | null)[]): WikidataDate | null {
  const known = dates.filter((d): d is WikidataDate => d !== null);
  const exact = known.filter((d) => d.year !== null && !d.text);
  if (exact.length === 0) {
    return known.find((d) => d.year !== null) ?? known[0] ?? null;
  }
  const years = [...new Set(exact.map((d) => d.year as number))].sort((a, b) => a - b);
  if (years.length === 1) return { year: years[0] };
  if (years.length > 2) return { year: years[0], text: `c. ${formatLineageYear(years[0])}` };
  const [first, second] = years;
  return {
    year: first,
    text:
      first < 0 && second < 0
        ? `${-first} or ${-second} BCE`
        : `${first} or ${formatLineageYear(second)}`,
  };
}

/**
 * Reads a date from the query service, which differs from the Action API in two ways. Dates
 * precise to the year or finer count 1 BCE as year 0, and Julian days arrive converted to
 * Gregorian, which can move a late-December death into the next year.
 */
function parseSparqlDate(value: string, precision: number, calendar: string): WikidataDate | null {
  const match = /^([+-]?\d+)-(\d\d)-(\d\d)T/.exec(value);
  if (!match) return null;
  let year = Number(match[1]);
  if (precision < PRECISION.year) return describeDate(year, precision);
  if (precision === PRECISION.day && calendar === JULIAN_CALENDAR) {
    const shift = Math.floor(year / 100) - Math.floor(year / 400) - 2;
    const julianDay = Number(match[3]) - shift;
    if (match[2] === '01' && julianDay < 1) year -= 1;
    if (match[2] === '12' && julianDay > 31) year += 1;
  }
  return describeDate(year <= 0 ? year - 1 : year, precision);
}

/** "1451–1504", "69–30 BCE", "63 BCE – 14 CE", "born 742 or 748", or "dates unknown". */
export function formatLifespan(
  person: Pick<LineagePersonNode, 'birthYear' | 'deathYear' | 'birthText' | 'deathText'>
): string {
  const { birthYear, deathYear } = person;
  const birth = person.birthText ?? (birthYear != null ? formatLineageYear(birthYear) : null);
  const death = person.deathText ?? (deathYear != null ? formatLineageYear(deathYear) : null);
  if (birth && death) {
    if (birth === death) return birth;
    if (person.birthText || person.deathText) return `${birth} – ${death}`;
    if (birthYear! < 0 && deathYear! < 0) return `${-birthYear!}–${death}`;
    return birthYear! < 0 ? `${birth} – ${death}` : `${birthYear}–${death}`;
  }
  if (birth) return `born ${birth}`;
  return death ? `died ${death}` : 'dates unknown';
}

/* -------------------------------------------------------------------------- */
/* Requests                                                                   */
/* -------------------------------------------------------------------------- */

const ACTION_API = 'https://www.wikidata.org/w/api.php';
const SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql';
const TIMEOUT_MS = 12_000;

const abortError = () => new DOMException('The request was cancelled.', 'AbortError');

/** Rejects with an `AbortError` only when the caller aborts, never when the timeout fires. */
async function fetchJson<T>(url: string, accept: string, signal?: AbortSignal): Promise<T> {
  if (signal?.aborted) throw abortError();
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: accept } });
    if (response.status === 429) {
      const seconds = Number(response.headers.get('Retry-After'));
      const wait = seconds > 0 ? `${seconds} seconds` : 'a minute';
      throw new Error(`Wikidata is limiting requests. Try again in ${wait}.`);
    }
    if (!response.ok) throw new Error(`Wikidata answered with error ${response.status}.`);
    return (await response.json()) as T;
  } catch (error) {
    if (signal?.aborted) throw abortError();
    if (controller.signal.aborted) {
      throw new Error(`Wikidata didn’t answer within ${TIMEOUT_MS / 1000} seconds.`);
    }
    // `fetch` rejects with a bare TypeError when the device is offline.
    if (error instanceof TypeError) throw new Error('Wikidata can’t be reached. Check the connection.');
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

const slugToName = (slug: string) => slug.replace(/_/g, ' ').replace(/ \([^)]*\)$/, '');

/* -------------------------------------------------------------------------- */
/* Person search                                                              */
/* -------------------------------------------------------------------------- */

interface ActionSnak {
  datavalue?: { value: { id?: string; time?: string; precision?: number } };
}
interface ActionStatement {
  rank: 'preferred' | 'normal' | 'deprecated';
  mainsnak: ActionSnak;
}
interface ActionEntity {
  claims?: Record<string, ActionStatement[]>;
  labels?: Record<string, { value: string }>;
  descriptions?: Record<string, { value: string }>;
  sitelinks?: { enwiki?: { title: string } };
}

/** Humans, biblical figures, people whose existence is debated, legendary figures, and gods. */
const PERSON_CLASSES = new Set([
  'Q5',
  'Q20643955',
  'Q21070568',
  'Q13002315',
  'Q4271324',
  'Q22988604',
  'Q178885',
]);

function bestStatements(entity: ActionEntity, property: string): ActionStatement[] {
  const statements = entity.claims?.[property] ?? [];
  const preferred = statements.filter((s) => s.rank === 'preferred');
  return preferred.length ? preferred : statements.filter((s) => s.rank === 'normal');
}

/** The Action API already writes 69 BCE as -0069, so the year needs no correction. */
const actionDate = (entity: ActionEntity, property: string) =>
  combineDates(
    bestStatements(entity, property).map(({ mainsnak }) => {
      const { time, precision } = mainsnak.datavalue?.value ?? {};
      const year = Number(/^[+-]\d+/.exec(time ?? '')?.[0] ?? NaN);
      return year && precision ? describeDate(year, precision) : null;
    })
  );

export async function searchWikidataPeople(
  query: string,
  signal?: AbortSignal
): Promise<WikidataPersonHit[]> {
  const search = query.trim();
  if (!search) return [];
  const request = <T>(params: Record<string, string>) =>
    fetchJson<T>(
      `${ACTION_API}?${new URLSearchParams({ format: 'json', origin: '*', ...params })}`,
      'application/json',
      signal
    );

  const { search: hits = [] } = await request<{ search?: { id: string; label?: string }[] }>({
    action: 'wbsearchentities',
    language: 'en',
    uselang: 'en',
    type: 'item',
    limit: '15',
    search,
  });
  if (hits.length === 0) return [];

  const { entities = {} } = await request<{ entities?: Record<string, ActionEntity> }>({
    action: 'wbgetentities',
    ids: hits.map((hit) => hit.id).join('|'),
    props: 'claims|descriptions|labels|sitelinks',
    // Names that are the same in most languages are stored under `mul`, not `en`.
    languages: 'en|mul',
    sitefilter: 'enwiki',
  });

  return hits.flatMap(({ id, label }) => {
    const entity = entities[id];
    const isPerson =
      entity &&
      bestStatements(entity, 'P31').some((s) =>
        PERSON_CLASSES.has(s.mainsnak.datavalue?.value.id ?? '')
      );
    if (!isPerson) return [];
    const birth = actionDate(entity, 'P569');
    const death = actionDate(entity, 'P570');
    const wikiSlug = entity.sitelinks?.enwiki?.title.replace(/ /g, '_');
    return [
      {
        qid: id,
        name:
          (wikiSlug && slugToName(wikiSlug)) ||
          entity.labels?.en?.value ||
          entity.labels?.mul?.value ||
          label ||
          id,
        description: entity.descriptions?.en?.value,
        birthYear: birth?.year ?? null,
        deathYear: death?.year ?? null,
        birthText: birth?.text,
        deathText: death?.text,
        wikiSlug,
        relativeCount: ['P22', 'P25', 'P26', 'P40'].reduce(
          (sum, property) => sum + bestStatements(entity, property).length,
          0
        ),
      },
    ];
  });
}

/* -------------------------------------------------------------------------- */
/* Lineage query                                                              */
/* -------------------------------------------------------------------------- */

/** Ramesses II and Genghis Khan have dozens of recorded children. */
const MAX_SPOUSES_AND_CHILDREN = 120;
const NAME_LANGUAGES = ['en', 'mul', 'es', 'fr', 'de', 'pt'];

/**
 * Returns one row per fact instead of one row per person. Joining every optional property in a
 * single row multiplies rival dates by houses by places, which ran past the 60-second limit.
 * `WITH … INCLUDE` makes the service find the people first, and brings it under a second.
 */
function lineageQuery(root: string, generations: number): string {
  const parent = '(wdt:P22|wdt:P25)';
  const ancestors = Array.from(
    { length: generations },
    (_, i) => `UNION { wd:${root} ${Array(i + 1).fill(parent).join('/')} ?p }`
  ).join('\n    ');
  const label = (subject: string) =>
    `OPTIONAL { ${subject} rdfs:label ?l FILTER(LANG(?l) IN ("en", "mul")) }`;
  const parents = (property: string, key: string) =>
    `{ ?p p:${property} ?s . ?s ps:${property} ?v ; wikibase:rank ?m . FILTER(?m != wikibase:DeprecatedRank)
    BIND(EXISTS { ?s a wikibase:BestRank } AS ?n) OPTIONAL { ?s pq:P1039/rdfs:label ?l FILTER(LANG(?l) = "en") } BIND("${key}" AS ?k) }`;
  const date = (property: string, key: string) =>
    `{ ?p p:${property} ?s . ?s a wikibase:BestRank ; psv:${property} ?t . ?t wikibase:timeValue ?v ; wikibase:timePrecision ?n ; wikibase:timeCalendarModel ?m . BIND("${key}" AS ?k) }`;
  const place = (property: string, key: string) =>
    `{ ?p wdt:${property} ?v . ${label('?v')} OPTIONAL { ?v wdt:P625 ?c }
    BIND(EXISTS { VALUES ?t { wd:Q6256 wd:Q3624078 wd:Q3024240 wd:Q3336843 } ?v wdt:P31 ?t } AS ?n) BIND("${key}" AS ?k) }`;
  const value = (property: string, key: string) =>
    `{ ?p wdt:${property} ?v . BIND("${key}" AS ?k) }`;

  return `SELECT ?p ?k ?v ?l ?c ?n ?m WITH {
  SELECT DISTINCT ?p WHERE {
    { VALUES ?p { wd:${root} } }
    ${ancestors}
    UNION { wd:${root} (p:P22|p:P25) ?s . ?s pq:P1039 ?role ; (ps:P22|ps:P25) ?p }
    UNION { SELECT DISTINCT ?p WHERE {
      { wd:${root} (wdt:P26|wdt:P40) ?p } UNION { ?p ${parent} wd:${root} }
    } LIMIT ${MAX_SPOUSES_AND_CHILDREN} }
  }
} AS %people WHERE {
  INCLUDE %people
  ${[
    `{ VALUES ?t { ${[...PERSON_CLASSES].map((qid) => `wd:${qid}`).join(' ')} } ?p wdt:P31 ?t . BIND(?t AS ?v) BIND("person" AS ?k) }`,
    parents('P22', 'father'),
    parents('P25', 'mother'),
    value('P26', 'spouse'),
    value('P40', 'child'),
    value('P18', 'image'),
    date('P569', 'birth'),
    date('P570', 'death'),
    place('P19', 'birthPlace'),
    place('P20', 'deathPlace'),
    `{ ?p wdt:P53 ?v . ${label('?v')} BIND("dynasty" AS ?k) }`,
    `{ ?p rdfs:label ?v FILTER(LANG(?v) IN (${NAME_LANGUAGES.map((l) => `"${l}"`).join(', ')})) BIND("name" AS ?k) }`,
    `{ ?p schema:description ?v FILTER(LANG(?v) = "en") BIND("description" AS ?k) }`,
    `{ ?v schema:about ?p ; schema:isPartOf <https://en.wikipedia.org/> . BIND("wiki" AS ?k) }`,
  ].join('\n  UNION ')}
}`;
}

interface SparqlTerm {
  value: string;
  'xml:lang'?: string;
}
type SparqlRow = Partial<Record<'p' | 'k' | 'v' | 'l' | 'c' | 'n' | 'm', SparqlTerm>>;

/** Null for literals and for the placeholder Wikidata uses when a parent is known to be unknown. */
const entityId = (term?: SparqlTerm): string | null => {
  const id = term?.value.split('/entity/')[1] ?? '';
  return QID.test(id) ? id : null;
};

function parsePoint(wkt?: string): [number, number] | null {
  const match = /^Point\((-?[\d.]+) (-?[\d.]+)\)/i.exec(wkt ?? '');
  return match ? [Number(match[1]), Number(match[2])] : null;
}

/** `Special:FilePath` redirects to a thumbnail, so the page needs no image-info request. */
function commonsImage(fileUrl: string): string {
  const file = decodeURIComponent(fileUrl.split('/').pop() ?? '');
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=240`;
}

function parsePlace(rows: SparqlRow[]): { name?: string; coord: [number, number] | null } {
  const options = rows
    .map((row) => ({
      qid: entityId(row.v),
      name: row.l?.value,
      isEnglish: row.l?.['xml:lang'] === 'en',
      coord: row.n?.value === 'true' ? null : parsePoint(row.c?.value),
    }))
    .filter((o): o is typeof o & { qid: string } => Boolean(o.qid && o.name))
    .sort(
      (a, b) =>
        Number(Boolean(b.coord)) - Number(Boolean(a.coord)) ||
        byQid(a.qid, b.qid) ||
        Number(b.isEnglish) - Number(a.isEnglish)
    );
  return { name: options[0]?.name, coord: options[0]?.coord ?? null };
}

/** Genealogy imports use "NN" for a person who is known only by position in the tree. */
const PLACEHOLDER_NAME = /^N\.? ?N\b/;

function parseLineage(rows: SparqlRow[]): Map<string, LineagePersonNode> {
  const facts = new Map<string, Map<string, SparqlRow[]>>();
  for (const row of rows) {
    const qid = entityId(row.p);
    if (!qid || !row.k) continue;
    const person = facts.get(qid) ?? new Map<string, SparqlRow[]>();
    facts.set(qid, person);
    person.set(row.k.value, [...(person.get(row.k.value) ?? []), row]);
  }

  // Wikidata often lists several houses per person. The one the relatives share reads best.
  const houseCounts = new Map<string, number>();
  for (const person of facts.values()) {
    for (const house of new Set(person.get('dynasty')?.map((r) => entityId(r.v)))) {
      if (house) houseCounts.set(house, (houseCounts.get(house) ?? 0) + 1);
    }
  }

  const people = new Map<string, LineagePersonNode>();
  for (const [qid, person] of facts) {
    const get = (key: string) => person.get(key) ?? [];
    // Some parents are entered as a whole people, such as "Tepanec" for the mother of Itzcoatl.
    if (get('person').length === 0) continue;
    const ids = (key: string) =>
      unique(get(key).flatMap((row) => entityId(row.v) ?? [])).sort(byQid);
    const isAdoptive = (row: SparqlRow) => /adopt|foster|step/i.test(row.l?.value ?? '');
    const birthParent = (key: string) =>
      get(key)
        .filter((row) => row.n?.value === 'true' && !isAdoptive(row))
        .flatMap((row) => entityId(row.v) ?? [])
        .sort(byQid)[0] ?? null;
    const date = (key: string) =>
      combineDates(
        get(key).map((row) =>
          parseSparqlDate(row.v!.value, Number(row.n?.value), entityId(row.m) ?? '')
        )
      );

    const article = get('wiki')[0]?.v?.value.split('/wiki/')[1];
    const wikiSlug = article && decodeURIComponent(article);
    const names = new Map(get('name').map((row) => [row.v!['xml:lang'], row.v!.value]));
    // Article titles beat labels, which anyone can edit unseen: Cyrus the Great's was "ไทย".
    const name = wikiSlug
      ? slugToName(wikiSlug)
      : NAME_LANGUAGES.map((language) => names.get(language)).find(Boolean) ?? `Unnamed (${qid})`;
    if (PLACEHOLDER_NAME.test(name)) continue;

    const birth = date('birth');
    const death = date('death');
    const birthPlace = parsePlace(get('birthPlace'));
    const deathPlace = parsePlace(get('deathPlace'));
    const house = get('dynasty')
      .filter((row) => row.l)
      .sort((a, b) => {
        const [x, y] = [entityId(a.v) ?? '', entityId(b.v) ?? ''];
        return (houseCounts.get(y) ?? 0) - (houseCounts.get(x) ?? 0) || byQid(x, y);
      })[0];
    const image = get('image').map((row) => row.v!.value).sort()[0];

    people.set(qid, {
      qid,
      name,
      description: get('description')[0]?.v?.value,
      birthYear: birth?.year ?? null,
      deathYear: death?.year ?? null,
      birthText: birth?.text,
      deathText: death?.text,
      birthPlace: birthPlace.name,
      birthCoord: birthPlace.coord,
      deathPlace: deathPlace.name,
      deathCoord: deathPlace.coord,
      dynasty: house?.l?.value,
      imageUrl: image && commonsImage(image),
      wikiSlug,
      fatherQid: birthParent('father'),
      motherQid: birthParent('mother'),
      adoptiveParentQids: unique(
        [...get('father'), ...get('mother')]
          .filter(isAdoptive)
          .flatMap((row) => entityId(row.v) ?? [])
      ),
      spouseQids: ids('spouse'),
      childQids: ids('child'),
      generation: 0,
    });
  }

  // Many children name their parent without the parent naming them back.
  for (const child of people.values()) {
    for (const qid of [child.fatherQid, child.motherQid, ...(child.adoptiveParentQids ?? [])]) {
      const parent = qid ? people.get(qid) : undefined;
      if (parent && !parent.childQids.includes(child.qid)) parent.childQids.push(child.qid);
    }
  }
  return people;
}

/* -------------------------------------------------------------------------- */
/* Curated seeds                                                              */
/* -------------------------------------------------------------------------- */

export type SeedRegion = 'iberia' | 'americas' | 'ancient' | 'world' | 'europe';

export const SEED_REGIONS: { id: SeedRegion; label: string }[] = [
  { id: 'iberia', label: 'Iberia & Brazil' },
  { id: 'americas', label: 'The Americas' },
  { id: 'ancient', label: 'Ancient world' },
  { id: 'world', label: 'Africa & Asia' },
  { id: 'europe', label: 'Europe' },
];

export interface CuratedSeedLineage {
  id: string;
  title: string;
  dynasty: string;
  region: SeedRegion;
  /** Flagship people. Pass any of them to `getSeedLineageGraph`. */
  qids: string[];
}

/** Dynasties that open without a request. Moving to anyone in them also works offline. */
export const CURATED_SEED_LINEAGES: CuratedSeedLineage[] = [
  {
    id: 'trastamara',
    title: 'Isabella & Ferdinand',
    dynasty: 'House of Trastámara',
    region: 'iberia',
    qids: ['Q45859', 'Q12860'],
  },
  {
    id: 'habsburg',
    title: 'Charles V',
    dynasty: 'Habsburg, Burgundy & Trastámara',
    region: 'iberia',
    qids: ['Q32500', 'Q34417'],
  },
  {
    id: 'braganza-aviz',
    title: 'Pedro II & Manuel I',
    dynasty: 'Houses of Braganza & Aviz',
    region: 'iberia',
    qids: ['Q156774', 'Q191231'],
  },
  {
    id: 'mexica',
    title: 'Moctezuma II',
    dynasty: 'Mexica tlatoque of Tenochtitlan',
    region: 'americas',
    qids: ['Q141791', 'Q465561'],
  },
  {
    id: 'inca',
    title: 'Atahualpa & Huayna Capac',
    dynasty: 'Hanan Cusco Inca',
    region: 'americas',
    qids: ['Q311433', 'Q179577', 'Q332049'],
  },
  {
    id: 'onate-tolosa',
    title: 'Oñate & Tolosa',
    dynasty: 'Cortés and Moctezuma lines in New Mexico',
    region: 'americas',
    qids: ['Q6077821', 'Q2040026'],
  },
  {
    id: 'bolivar',
    title: 'Simón Bolívar',
    dynasty: 'Bolívar family of Caracas',
    region: 'americas',
    qids: ['Q8605'],
  },
  {
    id: 'ptolemies',
    title: 'Cleopatra',
    dynasty: 'Ptolemaic dynasty',
    region: 'ancient',
    qids: ['Q635'],
  },
  {
    id: 'ramessides',
    title: 'Ramesses II',
    dynasty: 'Nineteenth Dynasty of Egypt',
    region: 'ancient',
    qids: ['Q1523'],
  },
  {
    id: 'achaemenids',
    title: 'Cyrus the Great',
    dynasty: 'Achaemenid dynasty',
    region: 'ancient',
    qids: ['Q8423'],
  },
  {
    id: 'julio-claudians',
    title: 'Augustus',
    dynasty: 'Julio-Claudian dynasty',
    region: 'ancient',
    qids: ['Q1405', 'Q1048'],
  },
  {
    id: 'kongo',
    title: 'Afonso I of Kongo',
    dynasty: 'Lukeni kanda',
    region: 'world',
    qids: ['Q383455'],
  },
  {
    id: 'mongols',
    title: 'Genghis & Kublai Khan',
    dynasty: 'Borjigin',
    region: 'world',
    qids: ['Q720', 'Q7523'],
  },
  {
    id: 'ayyubids',
    title: 'Saladin',
    dynasty: 'Ayyubid dynasty',
    region: 'world',
    qids: ['Q8581'],
  },
  {
    id: 'ottomans',
    title: 'Suleiman the Magnificent',
    dynasty: 'Ottoman dynasty',
    region: 'world',
    qids: ['Q8474'],
  },
  {
    id: 'tokugawa',
    title: 'Tokugawa Ieyasu',
    dynasty: 'Tokugawa & Matsudaira clans',
    region: 'world',
    qids: ['Q171977'],
  },
  {
    id: 'carolingians',
    title: 'Charlemagne',
    dynasty: 'Carolingian dynasty',
    region: 'europe',
    qids: ['Q3044'],
  },
  {
    id: 'aquitaine',
    title: 'Eleanor of Aquitaine',
    dynasty: 'Aquitaine & Plantagenet',
    region: 'europe',
    qids: ['Q178525'],
  },
  {
    id: 'romanov-ascania',
    title: 'Catherine the Great',
    dynasty: 'Ascania & Holstein-Gottorp-Romanov',
    region: 'europe',
    qids: ['Q36450'],
  },
  {
    id: 'hanover-coburg',
    title: 'Queen Victoria',
    dynasty: 'Hanover & Saxe-Coburg and Gotha',
    region: 'europe',
    qids: ['Q9439', 'Q152245'],
  },
  {
    id: 'darwin-wedgwood',
    title: 'Charles Darwin',
    dynasty: 'Darwin–Wedgwood family',
    region: 'europe',
    qids: ['Q1035', 'Q242147'],
  },
];

/**
 * One person per line, separated by `|`:
 * QID, name, birth, death, birthplace, deathplace, dynasty, Wikipedia slug, Commons image,
 * father, mother, spouses, adoptive parents, description.
 *
 * - Birth and death are `year` or `year:text to show`, such as `742:742 or 748`.
 * - Places are `name@lng,lat`. Those without a point are too vague to map.
 * - A slug of `=` is the name with underscores.
 *
 * Exported from Wikidata on 2026-12-26, then reviewed for errors. Corrections include Axayacatl's
 * father (Tezozomoc, son of Itzcoatl, not the lord of Azcapotzalco) and the removal of disputed
 * children, such as Rumiñawi for Huayna Capac and Elizabeth Temkina for Catherine the Great.
 */
const SEED_PEOPLE = `
Q297278|John II of Castile|1405|1454|Toro@-5.39,41.52|Valladolid@-4.73,41.65|House of Trastámara|=|1881, Indumentaria española documentos para su estudio, desde la época visigoda hasta nuestros dias, D. Juan II, siglo XV, Francisco Aznar (cropped).jpg|Q312104|Q231150|Q470403||
Q470403|Isabella of Portugal, Queen of Castile|1428|1496|Kingdom of Portugal|Arévalo@-4.72,41.07|House of Aviz|=|Rogier van der Weyden (workshop of) - Portrait of Isabella of Portugal.jpg|Q964858|Q443460|Q297278||
Q312104|Henry III of Castile|1379|1406|Burgos@-3.7,42.34|Toledo@-4.03,39.87|House of Trastámara|=|Enrique III de Castilla (Museo del Prado).jpg|Q310421|Q2016585|Q231150||
Q231150|Catherine of Lancaster|1373|1418|Hertford@-0.08,51.8|Valladolid@-4.73,41.65|House of Lancaster|=|Catalina-de-Lancaster.jpg|Q193752|Q237018|Q312104||
Q964858|John, Constable of Portugal|1400|1442|Santarém@-8.69,39.24|Alcácer do Sal@-8.51,38.37|House of Aviz|=|John of Reguengos (St. Vincent Panels).jpg|Q201575|Q236911|Q443460||
Q443460|Isabel of Barcelos|1402|1465|Barcelos@-8.62,41.53|Arévalo@-4.72,41.07|House of Braganza|=|D. Isabel de Barcelos (1402-1465) - Genealogia de D. Manuel Pereira, 3.º conde da Feira (1534).png|Q964618|Q4877265|Q964858||
Q310421|John I of Castile|1358|1390|Épila@-1.28,41.6|Alcalá de Henares@-3.36,40.48|House of Trastámara|=|(Juan I) Virgen de Tobed (cropped).jpg|||Q2016585||
Q2016585|Eleanor of Aragon, Queen of Castile|1358|1382|El Puig de Santa Maria@-0.31,39.59|Cuéllar@-4.31,41.4|House of Aragon|=|Sepulcro de la reina Leonor de Aragón, esposa de Juan I, rey de Castilla y León, y madre de Enrique III de Castilla y León, y de Fernando I el de Antequera, rey de Aragón. Catedral de Toledo.jpg|||Q310421||
Q193752|John of Gaunt|1340|1399|Ghent@3.73,51.05|Leicester Castle@-1.14,52.63|House of Lancaster|=|Johnofgaunt.jpg|||Q237018||
Q237018|Constance of Castile, Duchess of Lancaster|1354|1394|Castrojeriz@-4.14,42.29|Leicester Castle@-1.14,52.63|Castilian House of Burgundy|=|Constanza Castile (1354-94).jpg|||Q193752||
Q201575|John I of Portugal|1357|1433|Lisbon@-9.14,38.71|Lisbon@-9.14,38.71|House of Aviz|=|Anoniem - Koning Johan I van Portugal (1450-1500) - Lissabon Museu Nacional de Arte Antiga 19-10-2010 16-12-61.jpg|||Q236911||
Q236911|Philippa of Lancaster|1360|1415|Leicester Castle@-1.14,52.63|Monastery of São Dinis de Odivelas@-9.18,38.79|House of Lancaster|=|Filipa de Lencastre, Rainha de Portugal - The Portuguese Genealogy (Genealogia dos Reis de Portugal).png|Q193752||Q201575||
Q964618|Afonso I, Duke of Braganza|1377|1461|Estremoz@-7.59,38.84|Chaves@-7.47,41.74|House of Braganza|=|Afonso first Duke of Braganza.png|Q201575||Q4877265||
Q4877265|Beatriz Pereira de Alvim|1380|1414|Minho@-8.43,41.55|Chaves@-7.47,41.74||=|D. Beatriz Pereira de Alvim (1380-1412) - Genealogia de D. Manuel Pereira, 3.º conde da Feira (1534).png|||Q964618||
Q45859|Isabella I of Castile|1451|1504|Madrigal de las Altas Torres@-5,41.09|Medina del Campo@-4.92,41.31|House of Trastámara|=|IsabellaofCastile02.jpg|Q297278|Q470403|Q12860||queen of the Crown of Castile, from 1474 to 1504; first queen of a dynastically-united Spain, from 1479 to 1504 (1451–1504)
Q12860|Ferdinand II of Aragon|1452|1516|Sos del Rey Católico@-1.22,42.49|Madrigalejo@-5.62,39.14|House of Trastámara|=|Michel Sittow 004.jpg|Q312328|Q236921|Q45859 Q236902||King of Aragon, Sicily, Naples, and Valencia (1452-1516)
Q229816|Maria of Aragon, Queen of Portugal|1482|1517|Córdoba@-4.78,37.89|Lisbon@-9.14,38.71|House of Trastámara|=|D. Maria de Aragão (pormenor, vitral da Capela-mor da Igreja de Santa Maria da Vitória) - 1510-1513.png|Q12860|Q45859|Q191231||
Q171136|Joanna of Castile|1479|1555|Toledo@-4.03,39.87|Tordesillas@-5,41.5|House of Trastámara|=|Johanna I van Castilië.JPG|Q12860|Q45859|Q157098||
Q466305|Isabella of Aragon, Queen of Portugal|1470|1498|Dueñas@-4.55,41.88|Zaragoza@-0.88,41.65|House of Trastámara|=|Infanta Isabel de Trastámara.jpg|Q12860|Q45859|Q191231||
Q162819|Catherine of Aragon|1485|1536|Alcalá de Henares@-3.36,40.48|Kimbolton Castle@-0.39,52.3|House of Trastámara|=|Catherine of Aragon (1485-1536).jpg|Q12860|Q45859|||
Q381871|John, Prince of Asturias|1478|1497|Seville@-5.99,37.39|Salamanca@-5.66,40.97|House of Trastámara|=|Joan d'Aragó i de Castella.jpg|Q12860|Q45859|||
Q312328|John II of Aragon|1398|1479|Medina del Campo@-4.92,41.31|Barcelona@2.18,41.38|House of Trastámara|=|Ariosto, after - John II of Aragon.jpg|Q47412|Q253830|Q236921||
Q236921|Juana Enríquez|1425|1468|Torrelobatón@-5.03,41.65|Tarragona@1.25,41.12|House of Enríquez|=|Juana Enríquez.png|Q2091708|Q3306494|Q312328||
Q47412|Ferdinand I of Aragon|1380|1416|Medina del Campo@-4.92,41.31|Igualada@1.62,41.58|House of Trastámara|=|Ferran d'Antequera al retaule Sancho de Rojas (detall).jpg|Q310421|Q2016585|Q253830||
Q253830|Eleanor of Alburquerque|1374|1435|Aldeadávila de la Ribera@-6.62,41.22|Medina del Campo@-4.92,41.31|House of Trastámara|=|Eleanor queen.jpg|Q2314898|Q440112|Q47412||
Q2091708|Fadrique Enríquez|1399|1473||Medina de Rioseco@-5.04,41.88|House of Enríquez|Fadrique_Enríquez_(died_1473)||Q1975522|Q5953897|Q3306494||
Q3306494|Marina Fernández de Córdoba|1394|1431|||House of Enríquez|=||Q5806096|Q5919731|Q2091708||
Q2314898|Sancho of Castile, Count of Alburquerque|1342|1374|Seville@-5.99,37.39|Burgos@-3.7,42.34|Castilian House of Burgundy|=||||Q440112||
Q440112|Beatrice of Portugal, Countess of Alburquerque|1347|1381|Coimbra@-8.43,40.21|Ledesma@-6,41.09|Portuguese House of Burgundy|=|Beatriz de Portugal, Condessa de Alburquerque - The Portuguese Genealogy (Genealogia dos Reis de Portugal).png|||Q2314898||
Q1975522|Alfonso Enríquez|1354|1429|Guadalcanal@-5.82,38.09|Guadalupe@-5.33,39.45|House of Enríquez|=||||Q5953897||
Q5953897|Juana de Mendoza y Ayala|1352|1431|Guadalajara@-3.17,40.63|Palencia@-4.53,42.02|House of Mendoza|||||Q1975522||
Q5806096|Diego Fernández de Córdoba|1355|1435|Kingdom of Córdoba|Córdoba@-4.78,37.89|House of Córdoba|Diego_Fernández_de_Córdoba_(died_1435)||||Q5919731||
Q5919731|Inés de Ayala y Toledo|:14th century|1453|Toledo@-4.03,39.87|||||||Q5806096||
Q236902|Germaine of Foix|1488|1536|Mazères@1.68,43.25|Marines@-0.56,39.68|House of Foix|=|Germaine de Foix1.jpg|||Q12860||
Q2712060|Alonso de Aragón|1470|1520|Cervera@1.27,41.67|Lécera@-0.71,41.2||=|Pabellón San-Martín medallón 19 Alonso de Aragón.JPG|Q12860||||
Q157098|Philip the Handsome|1478|1506|Bruges@3.22,51.21|Burgos@-3.7,42.34|House of Habsburg|=|Maître de la légende de Sainte Marie-Madeleine - Philippe le Beau, INV 2085 ; C 324 (cropped).jpg|Q150726|Q157073|Q171136||
Q150726|Maximilian I, Holy Roman Emperor|1459|1519|Wiener Neustadt@16.25,47.82|Wels@14.02,48.15|House of Habsburg|=|Albrecht Dürer - Portrait of Maximilian I - Google Art Project.jpg|Q150966|Q161149|Q157073||
Q157073|Mary of Burgundy|1457|1482|Brussels@4.36,50.84|Bruges@3.22,51.21|House of Valois|=|Château de Beauregard - Galerie des Illustres 77 - Marie de Bourgogne.jpg|Q151120|Q466300|Q150726||
Q150966|Frederick III, Holy Roman Emperor|1415|1493|Innsbruck@11.39,47.27|Linz@14.29,48.31|House of Habsburg|=|Hans Burgkmair d. Ä. (zugeschr.) - Bildnis Kaiser Friedrich III.jpg|||Q161149||
Q161149|Eleanor of Portugal, Holy Roman Empress|1434|1467|Torres Vedras@-9.26,39.09|Wiener Neustadt@16.25,47.82|House of Aviz|=|Hans Burgkmair d. Ä. 006.jpg|Q294607|Q241245|Q150966||
Q151120|Charles the Bold|1433|1477|Dijon@5.04,47.32|Nancy@6.18,48.69|House of Valois|=|Charles the Bold 1460.jpg|||Q466300||
Q466300|Isabella of Bourbon|1436:1436 or 1437|1465||St. Michael's Abbey@4.39,51.22|House of Bourbon|=|Isabella of Bourbon Flemish School Hospice Comtesse.jpg|||Q151120||
Q32500|Charles V, Holy Roman Emperor|1500|1558|Ghent@3.73,51.05|Monastery of Yuste@-5.74,40.11|House of Habsburg|=|Portrait of Charles V, Holy Roman Emperor, seated (1500–1558), formerly attributed to Titian (Alte Pinakothek, Munich).jpg|Q157098|Q171136|Q331575||Holy Roman Emperor from 1519 to 1556 (1500–1558)
Q331575|Isabella of Portugal|1503|1539|Lisbon@-9.14,38.71|Toledo@-4.03,39.87|House of Aviz|=|La emperatriz Isabel de Portugal, por Tiziano.jpg|Q191231|Q229816|Q32500||
Q34417|Philip II of Spain|1527|1598|Valladolid@-4.72,41.66|El Escorial@-4.15,40.59|Spanish House of Habsburg|=|Portrait of Philip II of Spain by Sofonisba Anguissola - 002b.jpg|Q32500|Q331575|||
Q159660|Maria of Austria, Holy Roman Empress|1528|1603|Madrid@-3.7,40.42|Convent of Las Descalzas Reales@-3.71,40.42|House of Habsburg|=|Infanta Maria of Spain.jpg|Q32500|Q331575|||
Q307815|Margaret of Parma|1522|1586|Oudenaarde@3.6,50.85|Ortona@14.4,42.36|House of Habsburg|=|MargarethevonParma01.jpg|Q32500||||
Q157107|John of Austria|1547|1578|Regensburg@12.08,49.02|Namur@4.87,50.47|House of Habsburg|=|John of Austria portrait.jpg|Q32500||||
Q170264|Joanna of Austria, Princess of Portugal|1535|1573|Madrid@-3.7,40.42|El Escorial@-4.15,40.59|House of Habsburg|=|Portrait of Joanna of Austria, Princess of Portugal - Sofonisba Anguissola.jpg|Q32500|Q331575|||
Q6137930|Tadea della Penna|1523||Bologna@11.34,44.49|Rome@12.48,41.89||=||Q32500||||
Q351751|Axayacatl|1449:c. 1449|1481|Tenochtitlan@-99.13,19.43|Tenochtitlan@-99.13,19.43||=|Axayacatl.jpg|Q3985399|Q2869609|||
Q2869609|Atotoztli II|:15th century|||||=|Généalogie des seigneurs de Tenochtitlan - fragment - Atotoztli.jpg|Q13702|Q5096054|Q3985399||
Q13702|Moctezuma I|1398|1469|Tenochtitlan@-99.13,19.43|Tenochtitlan@-99.13,19.43||=|Huehuemoteuczoma mendoza.jpg|||Q5096054||
Q5096054|Chichimecacihuatzin I||||||=||||Q13702||
Q141791|Moctezuma II|1466:c. 1466|1520|Tenochtitlan@-99.13,19.43|Tenochtitlan@-99.13,19.43||=|Moctezuma Xocoyotzin.png|Q351751||Q7701203 Q7810713||9th tlatoani of Tenochtitlan and ruler of the Aztec Triple Alliance (1466-1520)
Q7701203|Teotlalco|:15th century|||||=||Q6787657||Q141791||
Q7810713|Tlapalizquixochtzin||1520||||=||||Q141791||
Q465561|Isabel Moctezuma|1509:c. 1509|1550|Tenochtitlan@-99.13,19.43||Moctezuma family|=|Mosaico de Isabel Tecuichpo en la estación Pantitlán del Metro de la Ciudad de México 03.jpg|Q141791|Q7701203|Q297050 Q315628 Q1710390||1509-1550 daughter of Moctezuma II and Teotlalco
Q3898692|Pedro Moctezuma|1510|1570||||=||Q141791||||
Q5099294|Chimalpopoca|1480:1480s|1520:1520s|||Moctezuma family|Chimalpopoca_(son_of_Moctezuma)||Q141791||||
Q7810704|Tlaltecatzin|||||Moctezuma family|=||Q141791||||
Q6787657|Matlaccohuatl||||||=|Aztec drums.jpg|||||
Q297050|Cuauhtémoc|1495|1525|Tenochtitlan@-99.13,19.43|Itzamkanac@-90.84,18.12||=|Relieve de Cuauhtémoc (Jesús F. Contreras), Patio Jesús F. Contreras, Aguascalientes.jpg|||Q465561||
Q315628|Cuitláhuac|1476|1520|Tenochtitlan@-99.13,19.43|Tenochtitlan@-99.13,19.43||=|Cuitlahuac2.jpg|Q351751||Q465561||
Q1710390|Juan Cano de Saavedra|1502|1572|Cáceres@-6,39.67|Seville@-5.99,37.39||=||||Q465561||
Q965442|Leonor Cortés Moctezuma|1528|1594||||=||Q7326|Q465561|Q9016169||
Q318072|Itzcoatl|1380:c. 1380|1440|Tenochtitlan@-99.13,19.43|Tenochtitlan@-99.13,19.43||=|Itzcoatl.jpg|Q335525||Q16845307||
Q16845307|Huacaltzintli||||||=|TenochtitlanGenealog.png||Q4677974|Q318072||
Q335525|Acamapichtli|:14th century|1395|Tenochtitlan@-99.13,19.43|Tenochtitlan@-99.13,19.43||=|Acamapichtli, - 1387, 1395 o 1403, retrato anónimo (~1541).png|Q7098377|Q4817451|||
Q4677974|Acxocueitl|:14th century|:15th century||||=|TenochtitlanGenealog.png|||||
Q7098377|Opochtli Iztahuatzin|:14th century|:14th century|Tenochtitlan@-99.13,19.43|||||||Q4817451||
Q4817451|Atotoztli I|:14th century|:14th century||||=|Princesa Atotoztli de Culhuacan.jpg|||Q7098377||
Q3985399|Tezozomoc||||||Tezozomoc_(son_of_Itzcoatl)||Q318072|Q16845307|Q2869609||Mexica prince, son of Itzcoatl and father of three tlatoque
Q311433|Huayna Capac|1464:1464 or 1465|1525:1525 or 1527|Tumebamba@-79,-2.91|Quito@-78.51,-0.22|Hanan Cusco dynasty|=|Brooklyn Museum - Huayna Capac, Twelfth Inca.jpg|Q311415|Q25039587|Q20058789 Q23585232 Q23585272||13th Inca Emperor
Q311415|Topa Inca Yupanqui|1441|1493|Cusco@-71.98,-13.52|Chinchero@-72.06,-13.4|Hanan Cusco dynasty|=|Brooklyn Museum - Tupac Yupanqui, Eleventh Inca, 1 of 14 Portraits of Inca Kings - overall.jpg|Q213758||Q25039587||
Q25039587|Mama Ocllo Coya|:15th century|1493||||=||Q213758||Q311415||
Q213758|Pachacuti|1418:c. 1418|1471|Cusco@-71.98,-13.52|Cusco@-71.98,-13.52|Hanan Cusco dynasty|=|Brooklyn Museum - Pachacuti, Tenth Inca, 1 of 14 Portraits of Inca Kings (cropped).jpg|Q377964||||11th Inca Emperor
Q179577|Atahualpa|1500:c. 1500|1533|Cusco or Quito (debated)@-71.98,-13.52|Cajamarca@-78.52,-7.16|Hanan Cusco dynasty|=|Atahuallpa, Inca XIIII From Berlin Ethnologisches Museum, Staatliche Museen, Berlin, Germany.png|Q311433||Q5795126 Q23064364||Last Incan emperor
Q5795126|Cuxirimay Ocllo|:16th century|:16th century|Cusco Department@-72.11,-13.26|||=||||Q179577||
Q23064364|Coya Asarpay|:16th century|1533||||=||Q311433||Q179577||
Q377964|Viracocha Inca|:15th century|1448|||Hanan Cusco dynasty|=|Brooklyn Museum - Viracocha, Eighth Inca, 1 of 14 Portraits of Inca Kings - overall.jpg|Q377927||||
Q20058789|Quilago|1490|1515|Ibarra@-78.13,0.36|||=||||Q311433||
Q23585232|Coya Cusirimay|:15th century|||||=||Q311415|Q25039587|Q311433||
Q23585272|Rahua Ocllo|:15th century|||||=||Q311415|Q25039587|Q311433||
Q332049|Manco Inca Yupanqui|1500:1500 or 1515|1544:1544 or 1545|Cusco@-71.98,-13.52|Vilcabamba@-73.21,-12.9|Hanan Cusco dynasty|=|POMA0400v.jpg|Q311433||Q5194598||17th Inca Emperor under the crown of Spain and 1st Emperor Inca of the Kingdom of Vilcabamba
Q5194598|Cura Ocllo|:16th century|1539|Cusco@-71.98,-13.52|||=|Estatua de Ñusta Kura Oqllo, Ollantaytambo.jpg|Q311433||Q332049||
Q213749|Huáscar|1490|1532|Peru|Mollebamba District@-77.97,-8.17|Hanan Cusco dynasty|=|Brooklyn Museum - Huascar, Thirteenth Inca, 1 of 14 Portraits of Inca Kings - overall.jpg|Q311433|Q23585272|||
Q1396437|Paullu Inca|1518|1549|Cusco@-71.98,-13.52|Cusco@-71.98,-13.52||=|Paullu 1838.jpg|Q311433||||
Q5640299|Quispe Sisa|1518:1518 or 1520|1559:1559 or 1570|Huaylas District@-77.91,-8.87|Lima@-77.04,-12.06||=||Q311433||||
Q377927|Yawar Waqaq|1360|1410|Cusco@-71.98,-13.52|Cusco@-71.98,-13.52|Hanan Cusco dynasty|=|Brooklyn Museum - Yahuar Huacac Yupanqui, Seventh Inca, 1 of 14 Portraits of Inca Kings - overall.jpg|Q377942||||
Q377942|Inca Roca|1330|1380|Cusco@-71.98,-13.52|Cusco@-71.98,-13.52|Hanan Cusco dynasty|=|Brooklyn Museum - Inca Roca, Sixth Inca, 1 of 14 Portraits of Inca Kings.jpg|||||
Q467934|Sayri Túpac|1535|1561|Peru|Cusco@-71.98,-13.52||=|Hurtado de Mendoza and Sayri Tupac Inka.jpg|Q332049|Q5194598|Q5795069||
Q5795069|Cusi Huarcay|1531|1586|Cusco@-71.98,-13.52|Cusco@-71.98,-13.52||=|Matrimonio de Martín de Loyola con doña Beatriz Ñusta, y de Don Juan Borja con Lorenza Ñusta (Cusi Huarcay).jpg|Q332049|Q5194598|Q467934||
Q296269|Túpac Amaru|1545|1572|Vilcabamba@-73.21,-12.9|Cusco@-71.98,-13.52||=|TupacamaruI.JPG|Q332049||||
Q381752|Titu Cusi|1526|1571|Cusco@-71.98,-13.52|Vilcabamba@-73.21,-12.9||=|SAHUARAURA p118 - TTUPAC AMARO.jpg|Q332049|Q5194598|||
Q920150|Cristóbal de Oñate|1504|1567|Vitoria, Álava@-2.67,42.85|New Spain@-99.13,19.43||=||Q116479956|Q116479959|||
Q116479960|Catalina de Salazar y de la Cadena||||||||Q2836421|Q116479962|||
Q116479956|Juan Pérez de Oñate||||||||Q116479957|Q116479958|||
Q116479959|Osana González de San Llorent||||||||||||
Q2836421|Gonzalo de Salazar|1492|1564|Granada@-3.6,37.17|New Spain@-99.13,19.43||=||||||
Q116479962|Catalina de La Cadena Maluenda|1497|||||||||||
Q116479957|Pedro de Baeza, Señor de Narriahondo||||||||||||
Q116479958|Osana Martinez de San Vicente||||||||||||
Q2040026|Juan de Oñate|1550:1550 or 1552|1626|Pánuco, Zacatecas@-102.46,22.98|Guadalcanal@-5.82,38.09||=|NEW MEXICO San Juan Pueblo DonJuan De Onate First Govenor of New Spain.jpg|Q920150|Q116479960|Q6077821||Spanish Conquistador, explorer, and colonial governor
Q6077821|Isabel de Tolosa Cortés de Moctezuma|1568|1620|Mexico City@-99.14,19.35|||=||Q9016169|Q965442|Q2040026||Spanish noble
Q9016169|Juan de Tolosa||:16th century|Tolosa@-2.07,43.14|||=||||Q965442||
Q7326|Hernán Cortés|1485|1547|Medellín@-5.96,38.96|Castilleja de la Cuesta@-6.05,37.39||=|Hernán Cortés, Toledo.jpg|Q50824534|Q101402678|||
Q50824534|Martín Cortés de Monroy|1449|||||||||||
Q101402678|Catalina Pizarro Altamirano|1450|||||||||||
Q939|Pedro I of Brazil|1798|1834|Palace of Queluz@-9.26,38.75|Queluz@-9.25,38.76|House of Braganza|=|DpedroI-brasil-full.jpg|Q676301|Q233603|Q84239||
Q84239|Maria Leopoldina of Austria|1797|1826|Hofburg Palace@16.37,48.21|Rio de Janeiro@-43.23,-22.91|House of Habsburg-Lorraine|=|LeopoldinaInfo.jpg|Q130834|Q164504|Q939||
Q676301|John VI of Portugal|1767|1826|Queluz@-9.25,38.76|Lisbon@-9.14,38.71|House of Braganza|=|Retrato D. Joao (Henri-François Riesener).jpg|Q964094|Q773874|Q233603||
Q233603|Carlota Joaquina of Spain|1775|1830|Aranjuez@-3.6,40.03|Queluz@-9.25,38.76|Spanish House of Bourbon|=|Carlota Joaquina by Taunay 1817.jpg|Q183226|Q229854|Q676301||
Q130834|Francis II, Holy Roman Emperor|1768|1835|Florence@11.25,43.77|Vienna@16.37,48.21|House of Habsburg-Lorraine|=|Francis II, Holy Roman Emperor by Friedrich von Amerling 003.jpg|Q151321|Q229826|Q164504||
Q164504|Maria Theresa of Naples and Sicily|1772|1807|Naples@14.25,40.84|Vienna@16.37,48.21|House of Bourbon|=|Maria Teresa di Borbone-Napoli.jpg|Q312325|Q158229|Q130834||
Q964094|Peter III of Portugal|1717|1786|Lisbon@-9.14,38.71|Queluz@-9.25,38.76|House of Braganza|=|Infante D. Pedro de Bragança (futuro Rei D. Pedro III), c. 1760-70 - Vieira Lusitano (Palácio Nacional de Queluz).png|||Q773874||
Q773874|Maria I of Portugal|1734|1816|Lisbon@-9.14,38.71|Rio de Janeiro@-43.21,-22.91|House of Braganza|=|D. Maria I, Rainha de Portugal - Giuseppe Troni, atribuído.png|||Q964094||
Q183226|Charles IV of Spain|1748|1819|Portici@14.34,40.82|Rome@12.48,41.89|Spanish House of Bourbon|=|Carlos IV de rojo.jpg|||Q229854||
Q229854|Maria Luisa of Parma|1751|1819|Parma@10.33,44.8|Rome@12.48,41.89|House of Bourbon-Parma|=|María Luisa de Parma, reina de España.jpg|||Q183226||
Q151321|Leopold II, Holy Roman Emperor|1747|1792|Vienna@16.37,48.21|Vienna@16.37,48.21|House of Habsburg-Lorraine|=|Porträt Leopold II in Krönungsornat.png|||Q229826||
Q229826|Maria Luisa of Spain|1745|1792|Portici@14.34,40.82|Vienna@16.37,48.21|House of Bourbon|=|Mengs - Maria Luisa of Spain, later Holy Roman Empress, Prado.jpg|||Q151321||
Q312325|Ferdinand I of the Two Sicilies|1751|1825|Naples@14.25,40.84|Naples@14.25,40.84|House of Bourbon-Two Sicilies|=|FerdinandITwoSicilies.jpg|||Q158229||
Q158229|Maria Carolina of Austria|1752|1814|Schönbrunn Palace@16.31,48.18|Hetzendorf@16.3,48.17|House of Habsburg-Lorraine|=|Jean-Étienne Liotard, L'Archiduchesse Marie-Antoinette d'Autriche, future Reine de France, à l'âge de 7 ans (1762) - 01.jpg|||Q312325||
Q156774|Pedro II of Brazil|1825|1891|Rio de Janeiro@-43.23,-22.91|Paris@2.35,48.86|House of Braganza|=|Pedro II circa 1887b transparent.png|Q939|Q84239|Q209353||2nd and final Emperor of Brazil (r. 1831–89)
Q209353|Teresa Cristina of the Two Sicilies|1822|1889|Naples@14.25,40.84|Porto@-8.61,41.15|House of Braganza|=|Imperatriz Teresa Cristina, Nadar, 1888.jpg|||Q156774||
Q254654|Princess Leopoldina of Brazil|1847|1871|Rio de Janeiro@-43.21,-22.91|Vienna@16.37,48.21|House of Braganza|=|Princess leopoldina around 1864.jpg|Q156774|Q209353|||
Q464449|Isabel, Princess Imperial of Brazil|1846|1921|Rio de Janeiro@-43.21,-22.91|Château d'Eu@1.42,50.05|House of Braganza|=|Isabel Princess Imperial of Brazil c 1887.jpg|Q156774|Q209353|||
Q2459965|Pedro Afonso, Prince Imperial of Brazil|1848|1850|Rio de Janeiro@-43.21,-22.91|Imperial Palace of Santa Cruz@-43.69,-22.91|House of Braganza|=|A imperatriz e filhos (cropped).jpg|Q156774|Q209353|||
Q2628240|Afonso, Prince Imperial of Brazil|1845|1847|Rio de Janeiro@-43.21,-22.91|Quinta da Boa Vista@-43.22,-22.91|House of Braganza|=|Afonso 01 1846.png|Q156774|Q209353|||
Q375141|Ferdinand, Duke of Viseu|1433|1470|Almeirim@-8.63,39.21|Setúbal@-8.89,38.52|House of Aviz|=|Infante d fernando.jpg|Q294607|Q241245|Q2721041||
Q2721041|Beatriz of Portugal, Duchess of Viseu|1430|1506|Portugal|Kingdom of Portugal|House of Aviz|=|Infanta d Beatriz.jpg|Q964858|Q443460|Q375141||
Q294607|Edward, King of Portugal|1391|1438|Viseu@-7.91,40.66|Tomar@-8.42,39.6|House of Aviz|=|Edward of Portugal – Juan Caramuel's 'Philippus Prudens'.jpg|Q201575|Q236911|Q241245||
Q241245|Eleanor of Aragon, Queen of Portugal|1402|1445|Medina del Campo@-4.92,41.31|Toledo@-4.03,39.87|House of Trastámara|=|D. Leonor de Aragão, Rainha de Portugal - The Portuguese Genealogy (Genealogia dos Reis de Portugal).png|Q47412|Q253830|Q294607||
Q191231|Manuel I of Portugal|1469|1521|Alcochete@-8.96,38.76|Lisbon@-9.14,38.71|House of Aviz|=|Fons Vitae (c. 1515-1517) - Colijn de Coter (attributed) (cropped).png|Q375141|Q2721041|Q156045 Q229816 Q466305||King of Portugal from 1495 to 1521
Q156045|Eleanor of Austria|1498|1558|Leuven@4.7,50.88|Talavera la Real@-6.77,38.88|House of Habsburg|=|Joos van Cleve - Eleonore of Austria - Musée Condé.jpg|Q157098|Q171136|Q191231||
Q216789|John III of Portugal|1502|1557|Castle of Saint George@-9.13,38.71|Ribeira Palace@-9.14,38.71|House of Aviz|=|D. João III - Cristóvão Lopes (attrib).png|Q191231|Q229816|||
Q2536398|Duarte, Duke of Guimarães|1515|1540|Lisbon@-9.14,38.71|Lisbon@-9.14,38.71|House of Aviz|Duarte,_Duke_of_Guimarães_(1515–1540)|Don Duarte del Portogallo (cropped).jpg|Q191231|Q229816|||
Q621453|Beatrice of Portugal, Duchess of Savoy|1504|1538|Lisbon@-9.14,38.71|Nice@7.27,43.7|House of Aviz|=|Portrait of Beatrice of Portugal, Duchess of Savoy, 17th century.jpg|Q191231|Q229816|||
Q2140032|Infante Ferdinand, Duke of Guarda|1507|1534|Abrantes@-8.2,39.46|Abrantes@-8.2,39.46|House of Aviz|=|Fernando - Guarda & Trancoso.jpg|Q191231|Q229816|||
Q383491|Cardinal-Infante Afonso of Portugal|1509|1540|Évora@-7.91,38.57|Lisbon@-9.14,38.71|House of Aviz|=|Cardeal Infante D. Afonso -.jpg|Q191231|Q229816|||
Q2241324|Luís of Portugal, Duke of Beja|1506|1555|Abrantes@-8.2,39.46|Marvila@-9.1,38.75|House of Aviz|=|Portrait of Infante Luis, Duke of Beja, Belem Collection.JPG|Q191231|Q229816|||
Q222123|Henry, King of Portugal|1512|1580|Lisbon@-9.14,38.71|Almeirim@-8.63,39.22|House of Aviz|=|Cardeal D. Henrique (Galeria dos Arcebispos de Braga).png|Q191231|Q229816|||
Q1522957|João I of Kongo|1440|1506:1506 or 1509|Kingdom of Kongo|M'banza-Kongo@14.25,-6.27|Lukeni kanda|=|Jean Roy de Congo.jpg|Q956910||Q110269814||
Q110269814|Leonor Nzinga Nlaza||||||=||||Q1522957||
Q956910|Nkuwu a Ntinu of Kongo|1422||||Lukeni kanda|=||Q6702512||||
Q6702512|Lukeni lua Nimi|:14th century|1420|||Lukeni kanda|=|Lukeni Lua Nimi-2 (1) (1).jpg|||||
Q383455|Afonso I of Kongo|1456:c. 1456|1542:1542 or 1543|M'banza-Kongo@14.25,-6.27|M'banza-Kongo@14.25,-6.27||=|Coat of arms of Kongo.svg|Q1522957|Q110269814|||Ruler of the Kingdom of Kongo from 1509 to 1542/43
Q2412791|Pedro I of Kongo|1478|1566|M'banza-Kongo@14.25,-6.27|M'banza-Kongo@14.25,-6.27||=||Q383455||||
Q1606358|Henrique of Kongo|1495:c. 1495|1531||||Henrique_of_Kongo_(bishop)||Q383455||||
Q5952796|Juan Vicente Bolívar y Ponte|1726|1786|La Victoria@-67.33,10.23|Caracas@-66.91,10.51||=|Juan Vicente Bolívar.jpg|Q5953047||Q6004854||
Q6004854|María de la Concepción Palacios y Blanco|1758|1792|Caracas@-66.91,10.51|Caracas@-66.91,10.51||=|María de la Concepción Palacios y Blanco.jpg|Q20015606||Q5952796||
Q5953047|Juan de Bolívar y Martínez de Villegas|1665|1731|San Mateo@-67.42,10.21|Villa de Cura@-67.49,10.04||||Q106779374||||
Q20015606|Feliciano Palacios y Sojo|1730|1789|Caracas@-66.91,10.51|Caracas@-66.91,10.51||||||||
Q106779374|Luis de Bolívar y Rebolledo|1627|1702|Caracas@-66.91,10.51|San Mateo@-67.42,10.21||||||||
Q8605|Simón Bolívar|1783|1830|Caracas@-66.91,10.51|Santa Marta@-74.18,11.23||=|Simón Bolívar by Acevedo Bernal, 1922.jpg|Q5952796|Q6004854|Q6004714||Venezuelan statesman and military officer (1783–1830)
Q6004714|María Teresa Rodríguez del Toro y Alaysa|1781|1802|Madrid@-3.7,40.42|Casa del Vínculo y del Retorno@-66.91,10.51||=|Matrimonio de Simón Bolívar by Tito Salas, 1921.jpg|||Q8605||
Q299428|Cambyses I||-559||Pasargadae@53.18,30.2|Achaemenid dynasty|=|Pasargadae, Irán, 2016-09-24, DD 12.jpg|Q295225||Q271260||
Q271260|Mandane of Media||-559|Ecbatana@48.52,34.81|Persis@52,30||=||Q271527||Q299428||
Q295225|Cyrus I||-580||Anshan@52.41,30.01|Achaemenid dynasty|=|Cyrus I seal.png|Q310095||||
Q271527|Astyages|:7th century BCE|-550|Ecbatana@48.52,34.81|Parthia Satrapy||=|King Astyages submitting to Cyrus.jpg|Q297855||||
Q310095|Teispes||-640|||Achaemenid dynasty|=||||||
Q297855|Cyaxares|:7th century BCE|-585|Ecbatana@48.52,34.81|||=|Qyzqapan tomb relief 2.jpg|||||
Q8423|Cyrus the Great|-600:c. 600 BCE|-530|Anshan@52.41,30.01|Syr Darya@60.87,46.15|Achaemenid dynasty|=|Great Men and Famous Women Volume 1 - Cyrus the Great.png|Q299428|Q271260|Q442401 Q482131||founder of the Achaemenid Empire (559–529 BC)
Q442401|Cassandane|:6th century BCE|-537||Achaemenid Empire||=||||Q8423||
Q482131|Amytis|||Ecbatana@48.52,34.81|Takht-e Soleyman@47.23,36.6||Amytis_(daughter_of_Astyages)||Q271527||Q8423||
Q233359|Atossa|-550|-475|Pasargadae@53.18,30.2|Iran|Achaemenid dynasty|=|Achaemenid prince's head 2.jpg|Q8423|Q442401|Q182483 Q242267||
Q182483|Cambyses II|-559|-522|Ecbatana@48.52,34.81|Ecbatana@48.52,34.81|Achaemenid dynasty|=|Cambyses II of Persia.jpg|Q8423|Q442401|Q233359||
Q242267|Bardiya||-522|Pasargadae@53.18,30.2|Pasargadae@53.18,30.2|Achaemenid dynasty|=|Gaumata portrait on the Behistun inscription.jpg|Q8423|Q442401|Q233359||
Q262739|Artystone|:6th century BCE|:5th century BCE|||Achaemenid dynasty|=||Q8423|Q442401|||
Q39991|Ptolemy XII Auletes|-117|-51|Cyprus|Alexandria@29.89,31.2|Ptolemaic dynasty|=|Ptolemy XII Auletes Louvre Ma3449.jpg|Q3340||Q40242||
Q40242|Cleopatra V|-100:100 or 95 BCE|-57|||Ptolemaic dynasty|=|Ra80-HDD-b.jpg|Q3345|Q231688|Q39991||
Q3340|Ptolemy IX Soter|-142|-81|||Ptolemaic dynasty|=|Head of a Ptolemy - Getty Museum (83.AA.330).jpg|Q3350|Q40003|Q40027||
Q3345|Ptolemy X Alexander I|-140:140 or 139 BCE|-88:88 or 87 BCE|||Ptolemaic dynasty|=|Ptolemy X Alexander I Louvre Ma970.jpg|Q3350|Q40003|Q40027 Q231688||
Q231688|Berenice III|-120:c. 120 BCE|||Alexandria@29.89,31.2|Ptolemaic dynasty|=|Berenice und Selene.jpg|Q3340|Q40027|Q3345||
Q3350|Ptolemy VIII Physcon|-182|-116|||Ptolemaic dynasty|=|Silver tetradrachm, Ptolemy VIII Euergetes II, 145-116 BC.jpg|||Q40003||
Q40003|Cleopatra III|-161|-101|||Ptolemaic dynasty|=|Cleopatra-III-at-Kom-Ombo.jpg|||Q3350||
Q40027|Cleopatra Selene of Syria|-135:135 or 131 BCE|-69||Seleucia at the Zeugma@38.09,37.44|Ptolemaic dynasty|=|Jugate coin of Cleopatra Selene I and Antiochus XIII.png|Q3350|Q40003|Q3340 Q3345||
Q635|Cleopatra|-69|-30|Alexandria@29.89,31.2|Alexandria@29.89,31.2|Ptolemaic dynasty|=|Kleopatra-VII.-Altes-Museum-Berlin1.jpg|Q39991|Q40242|Q39938 Q40017 Q51673||Queen of Ptolemaic Kingdom of Egypt from 51 to 30 BCE
Q39938|Ptolemy XIII Theos Philopator|-62:62 or 61 BCE|-47|Egypt|Nile, Egypt|Ptolemaic dynasty|=|Portrait of Ptolemy XIII Theos Philopator.jpg|Q39991||Q635||
Q40017|Ptolemy XIV Philopator|-60:60 or 59 BCE|-44|||Ptolemaic dynasty|=|Ptolemy XIV.jpg|Q39991||Q635||
Q51673|Mark Antony|-83|-30|Rome@12.48,41.89|Alexandria@29.89,31.2||=|M Antonius.jpg|||Q635||
Q40058|Cleopatra Selene II|-40|-5|Alexandria@29.89,31.2|Cherchell@2.19,36.61|Ptolemaic dynasty|=|Cleopatra Selene II bust, Cherchell, Algeria, 3.jpg|Q51673|Q635|||
Q39589|Caesarion|-47|-30|Alexandria@29.89,31.2|Alexandria@29.89,31.2|Ptolemaic dynasty|=|Caesarion.jpg|Q1048|Q635|||
Q350246|Ptolemy Philadelphus|-36||Antioch@36.15,36.2||Ptolemaic dynasty|Ptolemy_Philadelphus_(son_of_Cleopatra)|Gilded silver plate from Aquileia.jpg|Q51673|Q635|||
Q351538|Alexander Helios|-40||Alexandria@29.89,31.2|Rome@12.48,41.89|Ptolemaic dynasty|=|Bronze statuette of a boy in Eastern dress MET DT7206.jpg|Q51673|Q635|||
Q363084|Gaius Octavius|-100|-59|Velletri@12.78,41.67|Nola@14.53,40.93|Octavii Rufi|Gaius_Octavius_(father_of_Augustus)|Head Gaius Octavius Glyptothek Munich.jpg|Q11923628||Q231696||
Q231696|Atia|-85|-43|Ancient Rome||Atii Balbi|Atia_(mother_of_Augustus)|Atia Balba Caesonia.jpg|Q285148|Q241143|Q363084||
Q11923628|Gaius Octavius|||Ancient Rome||Octavii Rufi|||Q11923627||||
Q285148|Marcus Atius Balbus|-105|-52|Ariccia@12.67,41.72||Atii Balbi|=||Q12286061|Q654576|Q241143||
Q241143|Julia Minor|:2nd century BCE||Ancient Rome||Julii Caesares|Julia_Minor_(grandmother_of_Augustus)|Julia Minor, sister of Caesar.jpg|Q314710|Q232725|Q285148||
Q11923627|Gaius Octavius|||Ancient Rome|||Gaius_Octavius_(tribune_216_BC)||||||
Q12286061|Marcus Atius Balbus|-148|-87|Ariccia@12.67,41.72|Rome@12.48,41.89|Atii Balbi|||||Q654576||
Q654576|Pompeia|:2nd century BCE||Ancient Rome|||Pompeia_(sister_of_Pompeius_Strabo)||||Q12286061||
Q314710|Gaius Julius Caesar|-130:130s BCE|-85|||Julii Caesares|Gaius_Julius_Caesar_(governor_of_Asia)|G J Caesar-pater.jpg|||Q232725||
Q232725|Aurelia|-119|-54|Ancient Rome||Aurelii Cottae|Aurelia_(mother_of_Caesar)|Aurelia Cotta.jpg|||Q314710||
Q1048|Julius Caesar|-100|-44|Suburra@12.5,41.9|Theatre of Pompey@12.47,41.9|Julii Caesares|=|Retrato de Julio César (26724093101) (cropped).jpg|Q314710|Q232725|||
Q1405|Augustus|-63|14|Rome@12.48,41.89|Nola@14.53,40.93|Julio-Claudian dynasty|=|Augustus of Prima Porta (inv. 2290).jpg|Q363084|Q231696|Q233444 Q237618 Q469701|Q1048|first emperor of the Roman Empire and founder of the Julio-Claudian dynasty
Q233444|Scribonia|-70|16|Rome@12.48,41.89|Rhegion@15.64,38.11|Scribonia gens|Scribonia_(wife_of_Octavian)|А.Корадинни нач. XVIII в. "Скрибония, жена Императора Августа".JPG|||Q1405||
Q237618|Claudia|||Ancient Rome||Claudii Pulchri|Claudia_(wife_of_Octavian)|Clodia Pulchra.jpg|||Q1405||
Q469701|Livia|-59:59 or 58 BCE|29|Rome@12.48,41.89|Rome@12.48,41.89|Julio-Claudian dynasty|=|Antica roma, testa di livia, in marmo, da fayoum, copia del I secolo dc di un originale del 27-23 ac ca., IN 1444.jpg|||Q1405||
Q2259|Julia the Elder|-39|14|Rome@12.48,41.89|Reggio Calabria@15.65,38.11|Julio-Claudian dynasty|=|-0020 Altes Museum Mädchenkopf anagoria.JPG|Q1405|Q233444|Q1407||
Q1407|Tiberius|-42|37|Rome@12.48,41.89|Miseno@14.09,40.79|Julio-Claudian dynasty|=|(Venice) Tiberius Portrait of the 'Imperium Maius' type in Museo Archeologico Nazionale.jpg||Q469701|Q2259|Q1405|
Q298162|Gaius Caesar|-20|4|Rome@12.48,41.89|Limyra@30.17,36.34|Julio-Claudian dynasty|=|8089 - Roma - Ara Pacis - Caio Cesare - Foto Giovanni Dall'Orto - 28-Mar-2008.jpg||Q2259||Q1405|
Q313735|Lucius Caesar|-17|2|Rome@12.48,41.89|Marseille@5.38,43.3|Julio-Claudian dynasty|=|8091 - Roma - Ara Pacis - Lucio Cesare - Foto Giovanni Dall'Orto - 28-Mar-2008.jpg||Q2259||Q1405|
Q325906|Agrippa Postumus|-12|14|Rome@12.48,41.89|Pianosa@10.08,42.58|Julio-Claudian dynasty|=|P1080702 Louvre Agrippa Postumus MND1961 rwk.JPG||Q2259||Q1405|
Q157918|Seti I|-1323|-1279|Avaris@31.82,30.79|Ancient Egypt|Nineteenth Dynasty of Egypt|=|Pharaoh Seti I, detail of a wall painting from the Tomb of Seti I at the Valley of the Kings, Western Thebes, Egypt. Neues Museum.jpg|Q1526|Q299633|Q270381||
Q270381|Tuya|-1325|-1258||Thebes@32.61,25.72|Nineteenth Dynasty of Egypt|Tuya_(queen)|Queen Tuya.jpg|||Q157918||
Q1526|Ramesses I||-1290|Avaris@31.82,30.79||Nineteenth Dynasty of Egypt|=|StatueHeadOfParamessu-TitledFrontalView-RamessesI MuseumOfFineArtsBoston.png|Q1303195||Q299633||
Q299633|Sitre|:14th century BCE|:13th century BCE||Egypt|Nineteenth Dynasty of Egypt|=|Drawing Sitre Petrie.png|||Q1526||
Q1303195|Seti|:14th century BCE|||||Seti_(commander)||||||
Q1523|Ramesses II|-1303|-1213||Pi-Ramesses@31.83,30.8|Nineteenth Dynasty of Egypt|=|Colossal bust of Ramesses II in the British Museum.jpg|Q157918|Q270381|Q210535 Q256446 Q256430 Q260813||Egyptian third pharaoh of the Nineteenth Dynasty
Q210535|Nefertari|-1290|-1255|Akhmim@31.75,26.56|Valley of the Queens@32.59,25.73|Nineteenth Dynasty of Egypt|=|Tomb of Nefertari (52785688763).jpg|||Q1523||
Q256430|Maathorneferure|:13th century BCE|:13th century BCE|Hattusa@34.62,40.02|Faiyum@30.83,29.3|Nineteenth Dynasty of Egypt|=|Maathorneferure.jpg|||Q1523||
Q256446|Isetnofret|:13th century BCE||Egypt|Faiyum@30.83,29.3|Nineteenth Dynasty of Egypt|=|Isetnofret.jpg|||Q1523||
Q158043|Merneptah|:13th century BCE|-1203|||Nineteenth Dynasty of Egypt|=|King Merenptah-E 25474-IMG 0416-gradient.jpg|Q1523|Q256446|||
Q467825|Khaemweset|-1281|-1225|||Nineteenth Dynasty of Egypt|=|Standing statue of Khaemweset in the British Museum.jpg|Q1523|Q256446|||
Q260813|Meritamen||:13th century BCE|Egypt|Thebes@32.61,25.72|Nineteenth Dynasty of Egypt|=|Meritamen1.jpg|Q1523|Q210535|Q1523||
Q481666|Amun-her-khepeshef|:13th century BCE|:13th century BCE|Memphis@31.25,29.84||Nineteenth Dynasty of Egypt|=|Louxor Amonherkhepechef 0805.jpg|Q1523|Q210535|||
Q81212|Pepin the Short|714:714 or 715|768|Liège@5.57,50.64|Saint-Denis@2.35,48.94|Carolingian dynasty|=|Amiel - Pepin the Short.jpg|Q3301|Q469702|Q266751||
Q266751|Bertrada of Laon|725:725 or 726|783|Laon@3.62,49.56|Choisy-au-Bac@2.88,49.44|Carolingian dynasty|=|Bertrada Broadfoot of Laon Berthe au Grand Pied Versailles.jpg|Q984685|Q2386336|Q81212||
Q3301|Charles Martel|688|741|Herstal@5.63,50.66|Quierzy@3.14,49.57|Carolingian dynasty|=|Charles Martel 01.jpg|Q91392|Q465882|Q469702||
Q469702|Rotrude of Hesbaye|690|725||||=||Q16034275||Q3301||
Q984685|Charibert of Laon|696|:8th century||||=||Q2694187|Q266215|Q2386336||
Q2386336|Gisela de Laon||||||||||Q984685||
Q91392|Pepin of Herstal|645|714|Herstal@5.63,50.66|Jupille-sur-Meuse@5.63,50.65|Carolingian dynasty|=|St Hubert of Liège offers his services to Pepin of Heristal.jpg|||Q465882||
Q465882|Alpaida|:7th century|714:714 or 718|Pays de Liège|Orp-le-Grand@4.99,50.7||=|Auguste Chauvin - Le banquet de Jupille après restauration en 1996.jpg|||Q91392||
Q16034275|Lambert, Count of Hesbaye|669:669 or 677|741||||=||||||
Q2694187|Martin of Laon|660|704|||Arnulfings|Martin_(Austrasian_duke)||||Q266215||
Q266215|Bertrada of Prüm|660:660 or 670|721||||=||||Q2694187||
Q3044|Charlemagne|742:742 or 748|814|Francia|Aachen@6.08,50.78|Carolingian dynasty|=|Charlemagne denier Mayence 812 814.jpg|Q81212|Q266751|Q234410 Q241165 Q261866 Q263474||king of Franks, regarded as the first Holy Roman Emperor (747–814) (742-814)
Q234410|Hildegard|758|783|Swabia@10,48.4|Thionville@6.17,49.36||Hildegard_(queen)|Hildegard 1499.jpg|||Q3044||
Q241165|Fastrada|765|794|Ingelheim am Rhein@8.06,49.97|Frankfurt@8.68,50.11||=||||Q3044||
Q261866|Luitgard|776|800||Tours@0.69,47.39||Luitgard_(Frankish_queen)||||Q3044||
Q263474|Desiderata of the Lombards|754|776|Pavia@9.15,45.19|||=|Lodovico Pogliaghi - Desiderata coming back to her father Desiderius, 771.jpg|||Q3044||
Q43974|Louis the Pious|778|840|Chasseneuil-du-Poitou@0.37,46.65|Ingelheim am Rhein@8.06,49.97|Carolingian dynasty|=|Ludwik I Pobożny.jpg|Q3044|Q234410|||
Q299645|Pepin of Italy|777|810||Milan@9.19,45.47|Carolingian dynasty|=|Pépin d'Italie.jpg|Q3044|Q234410|||
Q302212|Pepin the Hunchback|770|811:811 or 813||Prüm Abbey@6.43,50.21|Carolingian dynasty|=|Carlo e pipino.jpg|Q3044||||
Q723791|Drogo of Metz|801|855||Luxeuil Abbey@6.38,47.82|Carolingian dynasty|=|De H. Drogo tijdens de Drogo-ommegang.jpg|Q3044||||
Q23930962|Ruodhaid|784||||Carolingian dynasty|Ruodhaid_(daughter_of_Charlemagne)|5f200ae0a32e58e87700d95bd0c359a3|Q3044||||
Q269691|Rotrude|775|810|||Carolingian dynasty|Rotrude_(daughter_of_Charlemagne)||Q3044|Q234410|||
Q827676|Bertha||:9th century|||Carolingian dynasty|Bertha_(daughter_of_Charlemagne)||Q3044|Q234410|||
Q283107|Charles the Younger|772|811||Bavaria@11.39,49.08|Carolingian dynasty|=||Q3044|Q234410|||
Q453121|William X of Aquitaine|1099|1137|Toulouse@1.44,43.6|Santiago de Compostela@-8.53,42.88|Ramnulfids|=|Guillaume X d'Aquitaine.jpg|Q5351|Q3048073|Q507801||
Q507801|Aénor de Châtellerault|1103|1130|Châtellerault@0.55,46.82|Talmont-Saint-Hilaire@-1.62,46.47||=||Q3437872|Q5216054|Q453121||
Q5351|William IX of Aquitaine|1071|1126||Poitiers@0.34,46.58|Ramnulfids|=|BnF ms. 12473 fol. 128 - Guillaume IX d'Aquitaine (1).jpg|Q462896|Q5761624|Q3048073||
Q3048073|Philippa of Toulouse||1118||Royal abbey of Fontevraud@0.05,47.18|House of Toulouse|=||Q960730|Q53637650|Q5351||
Q3437872|Aimery I, Viscount of Châtellerault|1077|1151||||=||Q9662155|Q56285200|Q5216054||
Q5216054|Dangereuse of L'Île-Bouchard|1079|1151||||=||Q9649542|Q61466727|Q3437872||
Q462896|William VIII of Aquitaine|1024:1024 or 1027|1086|Poitiers@0.34,46.58|Chizé@-0.35,46.12|Ramnulfids|=|TombeauG8poitiersface.jpg|||Q5761624||
Q5761624|Hildegarde of Burgundy|1056|1104|||House of Burgundy|=||||Q462896||
Q960730|William IV of Toulouse|1045|1094|County of Toulouse||House of Toulouse|=||||Q53637650||
Q53637650|Emma of Mortain||||||||||Q960730||
Q9662155|Boson II de Châtellerault|1050|1092|Châtellerault@0.55,46.82|Châtellerault@0.55,46.82||||||Q56285200||
Q56285200|Alienor de Thouars|||Thouars@-0.22,46.98|||||||Q9662155||
Q9649542|Barthélemy de l'Ile Bouchard|1050|1087|L'Île-Bouchard@0.42,47.12|L'Île-Bouchard@0.42,47.12||||||Q61466727||
Q61466727|Gerberge de Blaison|1053|1082||||||||Q9649542||
Q178525|Eleanor of Aquitaine|1122:1122 or 1124|1204|Poitiers@0.34,46.58|Poitiers@0.34,46.58|Ramnulfids|=|Queen Eleanor (Frederick Sandys, 1858).jpg|Q453121|Q507801|Q102140 Q134259||Queen consort of France; Queen consort of England; suo jure Duchess of Aquitaine; patroness
Q102140|Henry II of England|1133|1189|Le Mans@0.2,48|Chinon Castle@0.24,47.17|House of Plantagenet|=|Henry II of England.png|||Q178525||
Q134259|Louis VII of France|1120|1180|Paris@2.35,48.86|Paris@2.35,48.86|Capetian dynasty|=|Louis VII le Jeune.jpg|||Q178525||
Q129308|John, King of England|1166|1216|Oxford@-1.26,51.76|Newark Castle@-0.81,53.08|House of Plantagenet|=|King John hunting - Statutes of England (14th C), f.116 - BL Cotton MS Claudius D II.jpg|Q102140|Q178525|||
Q232144|Eleanor of England, Queen of Castile|1161|1214|Domfront@-0.64,48.59|Burgos@-3.7,42.34|House of Plantagenet|=|EleonoraAngl.jpg|Q102140|Q178525|||
Q235484|Matilda of England, Duchess of Saxony|1156|1189|Windsor Castle@-0.6,51.48|Brunswick@10.52,52.27|House of Plantagenet|=|Matylda England.jpg|Q102140|Q178525|||
Q236293|Marie of France, Countess of Champagne|1145|1198|Kingdom of France|Meaux@2.89,48.96|Capetian dynasty|=|MarieChampagne.jpg|Q134259|Q178525|||
Q235418|Joan of England, Queen of Sicily|1165|1199|Château d'Angers@-0.56,47.47|Rouen@1.1,49.44|House of Plantagenet|=|Richard I and Joan greeting Philip Augustus.jpg|Q102140|Q178525|||
Q314550|Geoffrey II of Brittany|1158|1186|London@-0.13,51.51|Paris@2.35,48.86|House of Plantagenet|=|Sceau de Geoffroi II - Duc de Bretagne.png|Q102140|Q178525|||
Q42305|Richard I of England|1157|1199|Oxford@-1.26,51.76|Châlus@0.98,45.66|House of Plantagenet|=|Richard I of England in the Brief Abridgement of the Chronicles of England.jpg|Q102140|Q178525|||
Q235637|Alix of France|1150|1190:1190s|||Capetian dynasty|=||Q134259|Q178525|||
Q573157|Yesugei|1134|1171|Khamag Mongol|Khamag Mongol|Borjigin|=|Yesugeï enthroned (Bibliothèque nationale de France, Supplément Persan 1113 f.36v).jpg|Q3635286||Q378676||
Q378676|Hö'elün|1142|1210|Khamag Mongol|Mongolia||=|Hö'elün, wife of Yesugei (Bibliothèque nationale de France, Supplément Persan 1113 f.36v).jpg|||Q573157||
Q3635286|Bartan Baator|1120|1161|||Borjigin||Bartan Bahadur, his wife and family members, Jâmiʿ al-tevârîkḫ, Institute of Oriental Studies of the Academy of Sciences of Uzbekistan 1620, f.49r.jpg|Q982445||||
Q982445|Khabul Khan|1085|1147|||Borjigin|=|Kabul Khan enthroned (Bibliothèque nationale de France, Supplément Persan 1113 f.22v).jpg|||||
Q720|Genghis Khan|1162:c. 1162|1227|Delüün Boldog@111.62,49.02|Yinchuan@106.23,38.49|Borjigin|=|YuanEmperorAlbumGenghisPortrait.jpg|Q573157|Q378676|Q234805 Q4177255 Q4177257 Q4502265||founder and first khan of the Mongol Empire (1162–1227)
Q234805|Börte|1161|1230|Khentii Province@110.5,48|Avarga@109.15,47.09|Onggirat|=||Q7067660||Q720||
Q4177255|Yesugen|1165|1218||||=|YuanEmpressAlbumTaji.jpg|||Q720||
Q4177257|Yesui|1161|1228||||=||||Q720||
Q4502265|Khulan Khatun|1164|1215||||=|YuanEmpressAlbumJiyatu.jpg|||Q720||
Q7517|Tolui|1191|1232|Khamag Mongol|Ji@116.38,39.89|Borjigin|=|Tolui Khan.jpg|Q720|Q234805|Q271016||
Q7519|Ögedei Khan|1186|1241|Khamag Mongol|Mongol Empire|Borjigin|=|YuanEmperorAlbumOgedeiPortrait.jpg|Q720|Q234805|||
Q186581|Jochi|1182:c. 1182|1227||Cumania|Borjigin|=|Juchi Khan.JPG|Q720|Q234805|||
Q487543|Chagatai Khan|1183|1242|Mongolia|Almaliq@80.53,44.24|Borjigin|=|Chagatai Khan.JPG|Q720|Q234805|||
Q7199764|Checheyigen|1187|1253|||Borjigin|=||Q720|Q234805|||
Q2770270|Alakhai Bekhi|1191|:13th century|||Borjigin|=||Q720|Q234805|||
Q1914424|Qojin|1179|:13th century|||Borjigin|=||Q720|Q234805|||
Q17032401|Al-Altan|1196|1246|||Borjigin|=||Q720||||
Q271016|Sorghaghtani Beki|1190|1252|Mongol Empire|||=|Sorkhagtani bekhi.jpg|Q23953751|Q140373575|Q7517||
Q23953751|Jakha Gambhu|1150|1204|||Keraites||YuanEmperorAlbumOgedeiPortrait.jpg|Q55656492||Q140373575||
Q140373575|Wasai|1153|1199||||||||Q23953751||
Q7067660|Dei Sechen|1136|1191|||Onggirat|=||||||
Q55656492|Cyriacus Buyruk Khan|:12th century|1165||||=||||||
Q7523|Kublai Khan|1215|1294|Mongol Empire|Beijing@116.41,39.9|Borjigin|=|YuanEmperorAlbumKhubilaiPortrait.jpg|Q7517|Q271016|Q846131 Q6961425||founding emperor of the Yuan dynasty, grandson of Genghis Khan (1215–1294)
Q846131|Chabi|1216|1281||||=|YuanEmpressAlbumChabi.jpg|||Q7523||
Q6961425|Nambui|1240|1293|||Onggirat|=||||Q7523||
Q6727705|Toghon|:13th century|1301||Yangzhou@119.44,32.39|Borjigin|Toghon_(son_of_Kublai)|Đền thờ Đức Thánh Trần, Quận 1, tháng 12 năm 2021 (phù điêu Thoát Hoan chui ống đồng) (1).jpg|Q7523||||
Q1036575|Zhenjin|1243|1286|||Borjigin|=||Q7523|Q846131|||
Q7072194|Manggala|1242|1280|||Borjigin|=||Q7523|Q846131|||
Q6720948|Princess Jeguk|1259|1297|Mongol Empire|Goryeo||=||Q7523||||
Q735636|Najm al-Din Ayyub|1113|1173|Dvin@44.58,40||Ayyubid dynasty|=|مولد صلاح الدين.jpg|Q13379709||Q87417492||
Q87417492|Sitt al-Mulk Fatma Khatun||||||||||Q735636||
Q13379709|Shadhi ibn Marwan||||||||||||
Q8581|Saladin|1137:1137 or 1138|1193|Tikrit@43.69,34.6|Damascus@36.29,33.51|Ayyubid dynasty|=|Al-Nasir I Salah al-Din Yusuf (Saladin). AH 564-589 (1169-1193 CE) Æ Dirham (30.1mm, 13.28 g, 6h). Without mint-name. Dated AH 586 (AD 1190-91). Sultan sitting facing, cross-legged, on high-backed throne (obverse).jpg|Q735636|Q87417492|Q6084969||Sultan of Egypt and founder of the Ayyubid dynasty (1137–1193)
Q6084969|Ismat ad-Din Khatun||1185||Damascus@36.29,33.51||=||||Q8581||
Q287039|Al-Zahir Ghazi|1172|1216|||Ayyubid dynasty|=|Ayyubid Az Zahir 1204 Aleppo.jpg|Q8581||||
Q249058|Al-Aziz Uthman|1171|1198|Cairo@31.24,30.04||Ayyubid dynasty|=|Dinastia ayyubide, monete in oro di imad al-din uthman, 1193-1198 ca., 01.jpg|Q8581||||
Q767220|Al-Afdal ibn Salah ad-Din|1169|1225|Cairo@31.24,30.04|Samosata@38.47,37.56|Ayyubid dynasty|=||Q8581||||
Q494660|Selim I|1470|1520|Amasya@35.83,40.65|Çorlu@27.8,41.16|Ottoman dynasty|=|Selim I. Semailname (Millet Library, Ali Emîrî Collection, History, MS no. 1216).jpg|Q165983|Q3562673|Q2425979||
Q2425979|Hafsa Sultan|1479|1534||Istanbul@28.96,41.01|Ottoman dynasty|=|BustOfAyseHafsaSultan ManisaTurkey.jpg|||Q494660||
Q165983|Bayezid II|1447|1512|Didymoteicho@26.5,41.35|Istanbul@28.96,41.01|Ottoman dynasty|=|Sultan bayezid II, Shāhnāma-i Malik-i Āhī, calligrapher and painter Darwish Mahmud b. Abdullah nakkash, Istanbul, ca. 1495, tSMK, H. 1123, fol. 14a.jpg|Q34503|Q2690022|||
Q3562673|Gülbahar Hatun|1450|1505|Yazlık@39.63,40.79|Trabzon@39.72,41.01|Ottoman dynasty|Gülbahar_Hatun_(mother_of_Selim_I)|Trebisonda, moschea di Gülbahar Hatun, completata nel 1514 da selim in onore di sua madre, esterno, mausoleo 02.jpg|||||
Q34503|Mehmed II|1432|1481|Edirne@26.57,41.67|Gebze@29.43,40.8|Ottoman dynasty|=|Mehmed II. Semailname (Millet Library, Ali Emîrî Collection, History, MS no. 1216).jpg|||||
Q2690022|Gülbahar Hatun||1492||Istanbul@28.96,41.01|Ottoman dynasty|Gülbahar_Hatun_(mother_of_Bayezid_II)|Favorita Anne 1480 Gülbahar Hatun.jpg|||||
Q8474|Suleiman the Magnificent|1494|1566|Trabzon@39.72,41.01|Szigetvár@17.8,46.05|Ottoman dynasty|=|Suleiman I. Semailname (Millet Library, Ali Emîrî Collection, History, MS no. 1216).jpg|Q494660|Q2425979|Q59080 Q255809 Q3180968||the tenth and greatest Sultan of Ottoman Empire (1520–1566)
Q59080|Mahidevran|1500|1581||Bursa@29.08,40.19|Ottoman dynasty|=|Mahidevran Turbesi3.jpg|||Q8474||
Q255809|Hürrem Sultan|1504:c. 1504|1558|Rohatyn@24.62,49.42|Istanbul@28.98,41.01|Ottoman dynasty|=|Haseki Hürrem Sultan (Roxelana).jpg|||Q8474||
Q3180968|Gülfem Hatun||1561|Balkans@22,42|Istanbul@28.98,41.01|Ottoman dynasty|=||||Q8474||
Q161872|Selim II|1524|1574|Istanbul@28.96,41.01|Istanbul@28.96,41.01|Ottoman dynasty|=|Selim II. Semailname (Millet Library, Ali Emîrî Collection, History, MS no. 1216).jpg|Q8474|Q255809|||
Q2606870|Şehzade Bayezid|1525|1561|Istanbul@28.98,41.01|Qazvin@50,36.29|Ottoman dynasty|Şehzade_Bayezid_(son_of_Suleiman_the_Magnificent)|Şehzade Bayezid.jpg|Q8474|Q255809|||
Q80764|Mihrimah Sultan|1522|1578|Istanbul@28.96,41.01|Istanbul@28.96,41.01|Ottoman dynasty|Mihrimah_Sultan_(daughter_of_Suleiman_the_Magnificent)|İmparator Süleyman’ın Kızı Cameria (Mihrimah Sultan).jpg|Q8474|Q255809|||
Q1251392|Şehzade Mustafa|1515|1553||Ereğli@34.05,37.51|Ottoman dynasty|Şehzade_Mustafa_(son_of_Suleiman_the_Magnificent)|Mustafa (detail) with his father Süleyman in 1548. Sulaymannama, 477b.jpg|Q8474|Q59080|||
Q2991195|Şehzade Mehmed|1521|1543|Istanbul@28.96,41.01|Manisa@27.43,38.61|Ottoman dynasty|Şehzade_Mehmed_(son_of_Suleiman_the_Magnificent)|Hunername 170a Mustafa (cropped).jpg|Q8474|Q255809|||
Q4809153|Şehzade Cihangir|1531|1553|Istanbul@28.96,41.01|Aleppo@37.16,36.2|Ottoman dynasty|=||Q8474|Q255809|||
Q6003966|Şehzade Abdullah|1523|1526|Istanbul@28.96,41.01|||Şehzade_Abdullah_(son_of_Suleiman_the_Magnificent)||Q8474||||
Q3180990|Raziye Sultan|||Manisa@27.43,38.61|Istanbul@28.96,41.01|Ottoman dynasty|=||Q8474|Q59080|||
Q157009|Prince Edward, Duke of Kent and Strathearn|1767|1820|Buckingham Palace@-0.14,51.5|Sidmouth@-3.24,50.68|House of Hanover|=|Edward, Duke of Kent and Strathearn by Sir William Beechey.jpg|Q127318|Q161159|Q58067||
Q58067|Princess Victoria of Saxe-Coburg-Saalfeld|1786|1861|Coburg@10.96,50.26|Frogmore House@-0.59,51.47|House of Saxe-Coburg and Gotha|=|Richard Rothwell (1800-68) - Victoria, Duchess of Kent (1788-1861) - RCIN 402489 - Royal Collection.jpg|Q455554|Q61489|Q157009||
Q127318|George III|1738|1820|Norfolk House@-0.13,51.51|Windsor Castle@-0.6,51.48|House of Hanover|=|Allan Ramsay (1713-84) - George III (1738-1820) - RCIN 405307 - Royal Collection.jpg|Q165349|Q76967|Q161159||
Q161159|Charlotte of Mecklenburg-Strelitz|1744|1818|Mirow@12.8,53.27|London@-0.13,51.51|House of Mecklenburg|=|Charlotte gainsborough.jpg|Q699743|Q389473|Q127318||
Q455554|Francis, Duke of Saxe-Coburg-Saalfeld|1750|1806|Ehrenburg Palace@10.97,50.26|Coburg@10.96,50.26|House of Wettin|=|William Essex - Francis, Duke of Saxe-Coburg-Saalfeld - Royal Collection RCIN 421648.png|Q61431|Q370107|Q61489||
Q61489|Countess Augusta Reuss of Ebersdorf|1757|1831|Saalburg-Ebersdorf@11.7,50.49|Coburg@10.96,50.26|House of Wettin|=|William Corden the Younger (1819-1900) - Augusta, Duchess of Saxe-Coburg-Saalfeld (1757-1831) - RCIN 406489 - Royal Collection.jpg|Q571460|Q2291709|Q455554||
Q165349|Frederick, Prince of Wales|1707|1751|Hanover@9.74,52.37|Leicester House@-0.13,51.51|House of Hanover|=|Hudson - Frederick, Prince of Wales.jpg|||Q76967||
Q76967|Princess Augusta of Saxe-Gotha|1719|1772|Gotha@10.7,50.95|London@-0.13,51.51|House of Wettin|=|Augusta of Saxe-Gotha, Princess of Wales by Charles Philips cropped.jpg|||Q165349||
Q699743|Duke Charles Louis Frederick of Mecklenburg|1708|1752|Strelitz-Alt@13.1,53.33|Mirow@12.8,53.27|House of Mecklenburg|=|Charles Louis Frederick zu Mecklenburg-Mirow.jpg|||Q389473||
Q389473|Princess Elisabeth Albertine of Saxe-Hildburghausen|1713|1761|Hildburghausen@10.73,50.43|Ahlden@9.55,52.76|House of Wettin|=|Elizabeth Albertine of Saxe-Hildburghausen.jpg|||Q699743||
Q61431|Ernest Frederick, Duke of Saxe-Coburg-Saalfeld|1724|1800|Saalfeld@11.35,50.65|Coburg@10.96,50.26|House of Wettin|=|Ernest Frederick, Duke of Saxe-Coburg-Saalfeld - Veste Coburg.png|||Q370107||
Q370107|Princess Sophie Antoinette of Brunswick-Wolfenbüttel|1724|1802|Wolfenbüttel@10.54,52.16|Coburg@10.96,50.26|House of Welf|=|Sophia Antonia of Brunswick-Wolfenbüttel - Royal Collection.png|||Q61431||
Q571460|Heinrich XXIV, Count Reuss of Ebersdorf|1724|1779|Ebersdorf@11.67,50.48|Ebersdorf@11.67,50.48|House of Reuss|=|Reuß-Ebersdorf, Heinrich XXIV. 1765, Inventarnummer 2.2. 793.jpg|||Q2291709||
Q2291709|Countess Karoline Ernestine of Erbach-Schönberg|1727|1796|Gedern@9.2,50.42|Ebersdorf@11.67,50.48|Erbach|=|Countess Karoline Ernestine of Erbach-Schönberg (1727–1796).jpg|||Q571460||
Q9439|Queen Victoria|1819|1901|London@-0.13,51.51|Osborne House@-1.27,50.75|House of Hanover|=|Queen Victoria by Bassano.jpg|Q157009|Q58067|Q152245||Queen of the United Kingdom from 1837 to 1901 (1819–1901)
Q152245|Prince Albert of Saxe-Coburg and Gotha|1819|1861|Rosenau Castle@11.02,50.3|Windsor Castle@-0.6,51.48|House of Saxe-Coburg and Gotha|=|Portrait of Prince Albert (by Roger Fenton) – Royal Collection – unframed (detail) FXD.jpg|Q58770|Q235671|Q9439||Consort of Queen Victoria from 1840 to 1861 (1819–1861)
Q116728|Victoria, Princess Royal|1840|1901|London@-0.13,51.51|Schlosshotel Kronberg@8.51,50.19|House of Saxe-Coburg and Gotha|=|Empress Viktoria of Germany (1840-1901).png|Q152245|Q9439|||
Q155566|Princess Alice of the United Kingdom|1843|1878|Buckingham Palace@-0.14,51.5|Darmstadt@8.65,49.87|House of Saxe-Coburg and Gotha|=|Alice, Princess Louis of Hesse.jpg|Q152245|Q9439|||
Q20875|Edward VII|1841|1910|Buckingham Palace@-0.14,51.5|London@-0.13,51.51|House of Saxe-Coburg and Gotha|=|King-Edward-VII (cropped).jpg|Q152245|Q9439|||
Q158143|Alfred, Duke of Saxe-Coburg and Gotha|1844|1900|Windsor Castle@-0.6,51.48|Rosenau Castle@11.02,50.3|House of Saxe-Coburg and Gotha|=|Alfred duke of Edinburgh.jpg|Q152245|Q9439|||
Q160539|Princess Helena of the United Kingdom|1846|1923|London@-0.13,51.51|London@-0.13,51.51|House of Saxe-Coburg and Gotha|=|Helena, Princess Christian of Schleswig-Holstein, 1887.jpg|Q152245|Q9439|||
Q158140|Princess Beatrice of the United Kingdom|1857|1944|Buckingham Palace@-0.14,51.5|Brantridge Park@-0.16,51.06|House of Saxe-Coburg and Gotha|=|Princess Beatrice 1886.jpg|Q152245|Q9439|||
Q160558|Prince Arthur, Duke of Connaught and Strathearn|1850|1942|Buckingham Palace@-0.14,51.5|Bagshot Park Mansion@-0.7,51.37|House of Saxe-Coburg and Gotha|=|Prince Arthur, 1st Duke of Connaught and Strathearn.jpg|Q152245|Q9439|||
Q160541|Prince Leopold, Duke of Albany|1853|1884|Buckingham Palace@-0.14,51.5|Cannes@7.02,43.55|House of Saxe-Coburg and Gotha|=|Prince Leopold, Duke of Albany.png|Q152245|Q9439|||
Q58770|Ernest I of Saxe-Coburg and Gotha|1784|1844|Coburg@10.96,50.26|Gotha@10.7,50.95|House of Wettin|=|Ernst I, Duke of Saxe-Coburg and Gotha - Dawe 1818-19.jpg|Q455554|Q61489|Q235671||
Q235671|Princess Louise of Saxe-Gotha-Altenburg|1800|1831|Gotha@10.7,50.95|Paris@2.35,48.86|House of Wettin|Princess_Louise_of_Saxe-Gotha-Altenburg_(1800–1831)|Princess Louise of Saxe-Gotha-Altenburg (1800–1831).jpg|Q62262|Q61781|Q58770||
Q62262|Augustus, Duke of Saxe-Gotha-Altenburg|1772|1822|Gotha@10.7,50.95|Gotha@10.7,50.95|House of Wettin|=|Ludwig Doell - Porträt des Herzogs August von Sachsen-Gotha-Altenburg (1812).jpg|Q213698|Q63603|Q61781||
Q61781|Duchess Louise Charlotte of Mecklenburg-Schwerin|1779|1801|Schwerin@11.42,53.63|Gotha@10.7,50.95|House of Mecklenburg|=|Louisa Charlotte, Princess of Mecklenburg-Schwerin, later Duchess of Saxe-Gotha (1779-1801).png|Q58025|Q433341|Q62262||
Q213698|Ernest II of Saxe-Gotha-Altenburg|1745|1804|Gotha@10.7,50.95|Gotha@10.7,50.95|House of Wettin|=|Ernst-II 1775.jpg|||Q63603||
Q63603|Princess Charlotte of Saxe-Meiningen|1751|1827|Frankfurt@8.68,50.11|Genoa@8.93,44.41|House of Wettin|=|Charlotte Amalie of Saxe-Meiningen.jpg|||Q213698||
Q58025|Frederick Francis I|1756|1837|Schwerin@11.42,53.63|Ludwigslust@11.5,53.33|House of Mecklenburg|=|Rudolph Suhrlandt - Friedrich Franz I, Grand Duke of Mecklenburg-Schwerin.jpg|||Q433341||
Q433341|Princess Louise of Saxe-Gotha-Altenburg|1756|1808|Stadtroda@11.73,50.86|Ludwigslust@11.5,53.33|House of Wettin|Princess_Louise_of_Saxe-Gotha-Altenburg_(1756–1808)|Attributed to Friederike Lisiewski - Louise, Grand Duchess of Mecklenburg-Schwerin.jpg|||Q58025||
Q699473|Christian Augustus, Prince of Anhalt-Zerbst|1690|1747|Dornburg@11.88,52.03|Zerbst@12.08,51.97|House of Ascania|=|Christian August of Anhalt-Zerbst, 1725 (Antoine Pesne).jpg|Q67776|Q60829561|Q61826||
Q61826|Duchess Joanna Elisabeth of Holstein-Gottorp|1712|1760|Gottorf Castle@9.54,54.51|Paris@2.35,48.86|House of Holstein-Gottorp|=|Johanna Elisabeth Fürstin von Anhalt-Zerbst-Dornburg.jpg|Q62259|Q2670667|Q699473||
Q67776|John Louis I of Anhalt-Dornburg|1656|1704|Zerbst@12.08,51.97|Dornburg@11.88,52.03|House of Ascania|=||Q65878|Q2325434|Q60829561||
Q60829561|Christine Eleonore von Zeutsch|1666|1699||Dornburg/Saale@11.67,51.01||||Q101508948|Q101509035|Q67776||
Q62259|Christian Augustus of Holstein-Gottorp, Prince of Eutin|1673|1726|Gottorf Castle@9.54,54.51|Hamburg@10,53.55|House of Holstein-Gottorp|=|Christian August fyrstebiskop af Lybek.jpg|Q505976|Q2308926|Q2670667||
Q2670667|Princess Albertina Frederica of Baden-Durlach|1682|1755|Durlach@8.47,49|Hamburg@10,53.55|House of Zähringen|=|Fredrika Albertina, 1682-1755, hertiginna (Balthasar Denner) - Nationalmuseum - 16012.tif|Q62231|Q3629556|Q62259||
Q65878|John VI of Anhalt-Zerbst|1621|1667|Zerbst@12.08,51.97|Zerbst@12.08,51.97|House of Ascania|=|Johan III, 1621-67, hertig av Anahlt-Zerbst - Nationalmuseum - 14714.tif|||Q2325434||
Q2325434|Sophie Augusta of Holstein-Gottorp|1630|1680|Gottorf Castle@9.54,54.51|Coswig@12.46,51.88|House of Holstein-Gottorp|=|Sophie auguste.jpg|||Q65878||
Q101508948|Georg Vollrath von Zeutsch||1689||||||||||
Q101509035|Christine von Weissenbach||||||||||||
Q505976|Christian Albert, Duke of Holstein-Gottorp|1641|1694|Gottorf Castle@9.54,54.51|Gottorf Castle@9.54,54.51|House of Holstein-Gottorp|=|Christian Albrecht von Holstein-Gottorf.jpg|||Q2308926||
Q2308926|Princess Frederica Amalia of Denmark|1649|1704|Copenhagen@12.57,55.68|Kiel@10.14,54.32|House of Oldenburg|=|Fredrika Amalia, 1649-1704, prinsessa av Danmark, hertiginna av Holstein-Gottorp (Juriaen Ovens) - Nationalmuseum - 15929.tif|||Q505976||
Q62231|Frederick VII of Baden-Durlach|1647|1709|Ueckermünde@14.03,53.73|Karlsburg Castle@8.47,49|House of Zähringen|=|Friedrich VII von Baden-Durlach.png|||Q3629556||
Q3629556|Augusta Marie of Holstein-Gottorp|1649|1728|Gottorf Castle@9.54,54.51|Durlach@8.47,49|House of Holstein-Gottorp|=|Augusta Maria v Holstein-Gottorf.png|||Q62231||
Q36450|Catherine the Great|1729|1796|Szczecin@14.56,53.42|Tsarskoye Selo@30.42,59.72|House of Ascania|=|Catherine II after Roslin, Rokotov (1780s, Kunsthistorisches Museum).jpg|Q699473|Q61826|Q151789||eighth Emperor of Russia, called the Great, r. 1762–1796 (lived 1729-1796)
Q151789|Peter III of Russia|1728|1762|Kiel@10.14,54.32|Ropsha Palace@29.86,59.72|Holstein-Gottorp-Romanov|=|Coronation portrait of Peter III of Russia -1761.JPG|||Q36450||
Q15189|Paul I of Russia|1754|1801|Saint Petersburg@30.32,59.95|Saint Petersburg@30.32,59.95|Holstein-Gottorp-Romanov|=|Borovikovskiy PtPavla1GRM.jpg|Q151789|Q36450|||
Q1064935|Matsudaira Hirotada|1526|1549||Okazaki@137.17,34.95||=||Q1041434|Q106313257|Q5366163||
Q5366163|Odai no Kata|1528|1602||||=|伝通院.jpg|Q1188498|Q5360150|Q1064935||
Q1041434|Matsudaira Kiyoyasu|1511|1535|Mikawa Province@137.4,35.03|Moriyama Castle@136.95,35.2|Matsudaira clan|=|Matsudaira Kiyoyasu.jpg|Q11239118||Q5360150 Q106313257||
Q106313257|Haruhime||||||||Q11530469||Q1041434||
Q1188498|Mizuno Tadamasa|1493|1543||||=|Mizuno Tadamasa01.jpg|||Q5360150||
Q5360150|Keyouin|1492|1560|||||華陽院.jpg|||Q1041434 Q1188498||
Q11239118|Matsudaira Nobutada|1490|1531||||=||||||
Q11530469|Matsudaira Masayasu||1525||||||||||
Q171977|Tokugawa Ieyasu|1543|1616|Okazaki Castle@137.16,34.96|Sunpu Castle@138.38,34.98|Tokugawa clan|=|Tokugawa Ieyasu2.JPG|Q1064935|Q5366163|Q838180 Q1045995 Q4415657 Q6470026||founder and first shogun of the Tokugawa shogunate of Japan (1543–1616)
Q838180|Asahi no kata|1543|1590||||=|Asahi hime.jpg|||Q171977||
Q1045995|Lady Saigō|1552|1589|Nishikawa Castle@137.46,34.84|Sunpu Castle@138.38,34.98||=|Saigo-no-Tsubone2.JPG|||Q171977||
Q4415657|Lady Tsukiyama|1542|1579|||Tokugawa clan|=|築山殿.jpg|||Q171977||
Q6470026|Lady Chaa|:16th century|1621||||=||||Q171977||
Q1133680|Tokugawa Yorifusa|1603|1661|Fushimi Castle@135.78,34.94|Edo@139.77,35.68||=|Tokugawa Yorihusa.jpg|Q171977||||
Q1130929|Yūki Hideyasu|1574|1607|Hamamatsu Castle@137.72,34.71|Fukui@136.22,36.06||=|Yuki Hideyasu.jpg|Q171977||||
Q314464|Tokugawa Hidetada|1579|1632|Hamamatsu@137.73,34.71|Edo Castle@139.75,35.69|Tokugawa clan|=|Hidetada2.jpg|Q171977|Q1045995|||
Q3276029|Tokuhime|1565|1615|Mikawa Province@137.4,35.03|||Tokuhime_(Tokugawa)|Toku-hime.jpg|Q171977||||
Q1045763|Tokugawa Yorinobu|1602|1671|Fushimi Castle@135.78,34.94|Wakayama@135.17,34.23|Tokugawa clan|=|Tokugawa Yorinobu.jpg|Q171977||||
Q4489959|Kamehime|1560|1625|Sunpu|Kanō@136.76,35.4||=|紙本着色徳川亀姫像.jpg|Q171977|Q4415657|||
Q1136186|Tokugawa Yoshinao|1601|1650|Osaka@135.5,34.69|Edo@139.77,35.68|Tokugawa clan|=|Tokugawa Yoshinao.jpg|Q171977||||
Q1188704|Matsudaira Nobuyasu|1559|1579|Sunpu Castle@138.38,34.98|Futamata Castle@137.81,34.86|Matsudaira clan|=|Matsudaira Nobuyasu.jpg|Q171977|Q4415657|||
Q204473|Robert Darwin|1766|1848|Lichfield@-1.83,52.68|Shrewsbury@-2.75,52.71|Darwin–Wedgwood family|=|Robert Darwin.jpg|Q234050|Q76102837|Q7648718||
Q7648718|Susannah Darwin|1765|1817|Stoke-on-Trent@-2.18,53|Shrewsbury@-2.75,52.71|Darwin–Wedgwood family|=|Susannah Darwin nee Wedgwood.jpg|Q319331|Q47905425|Q204473||
Q234050|Erasmus Darwin|1731|1802|Elston Hall@-0.87,53.02|Breadsall Priory@-1.43,52.97|Darwin–Wedgwood family|=|Portrait of Erasmus Darwin by Joseph Wright of Derby (1792).jpg|Q18716284|Q76102840|Q76102837||
Q76102837|Mary Howard|1740|1770||||||Q76102842|Q76017540|Q234050||
Q319331|Josiah Wedgwood|1730|1795|Burslem@-2.19,53.04|Etruria@-2.2,53.02|Darwin–Wedgwood family|=|Bust of Josiah Wedgwood by Giovanni Fontana.jpg|Q7794951|Q76210055|Q47905425||
Q47905425|Sarah Wedgwood|1734|1815|Astbury@-2.23,53.15|Barlaston@-2.16,52.95|Darwin–Wedgwood family||Joshua Reynolds (1723-1792) - Sarah Wedgwood (1734–1815) - 5609 - V^A Wedgwood Collection.jpg|Q96077137|Q96077144|Q319331||
Q18716284|Robert Darwin of Elston|1682|1754|England||Darwin–Wedgwood family|=||||Q76102840||
Q76102840|Elizabeth Hill|1702|1797||||||||Q18716284||
Q76102842|Charles Howard|1707|1771||||||||Q76017540||
Q76017540|Penelope Foley|1708|1748||||||||Q76102842||
Q7794951|Thomas Wedgwood III|1685|1739|||Darwin–Wedgwood family|||||Q76210055||
Q76210055|Mary Stringer|1690|1766||||||||Q7794951||
Q96077137|Richard Wedgwood|1701|1782|||Darwin–Wedgwood family|||||Q96077144||
Q96077144|Susannah Irlam|1704|1759||||||||Q96077137||
Q1035|Charles Darwin|1809|1882|Shrewsbury@-2.76,52.71|Down House@0.05,51.33|Darwin–Wedgwood family|=|Charles Darwin portrait.jpg|Q204473|Q7648718|Q242147||English naturalist and biologist (1809–1882)
Q242147|Emma Darwin|1808|1896|Maer@-2.32,52.94|Downe@0.05,51.34|Darwin–Wedgwood family|=|Emma Darwin.jpg|Q3186048|Q75576235|Q1035||wife of Charles Darwin (1808-1896)
Q325016|George Darwin|1845|1912|Down House@0.05,51.33|Newnham Grange@0.11,52.2|Darwin–Wedgwood family|=|George Darwin sepia tone.jpg|Q1035|Q242147|||
Q1333425|Francis Darwin|1848|1925|Down House@0.05,51.33|Cambridge@0.12,52.21|Darwin–Wedgwood family|=|Darwin,Francis.jpg|Q1035|Q242147|||
Q1374840|Horace Darwin|1851|1928|Downe@0.05,51.34|Cambridge@0.12,52.21|Darwin–Wedgwood family|=|Horace Darwin.jpg|Q1035|Q242147|||
Q354352|Leonard Darwin|1850|1943|Downe@0.05,51.34|London@-0.13,51.51|Darwin–Wedgwood family|=|Leonard Darwin.jpg|Q1035|Q242147|||
Q6125346|William Erasmus Darwin|1839|1914||Sedbergh@-2.53,54.32|Darwin–Wedgwood family|=|William Darwin (cropped).jpg|Q1035|Q242147|||
Q4575814|Charles Waring Darwin|1856|1858|Down House@0.05,51.33|Down House@0.05,51.33|Darwin–Wedgwood family|Charles_Waring_Darwin_(infant)|Emma Darwin with Charles Waring Darwin.jpg|Q1035|Q242147|||
Q5251786|Anne Darwin|1841|1851|United Kingdom of Great Britain and Ireland|Great Malvern@-2.33,52.11|Darwin–Wedgwood family|=|Annie Darwin.jpg|Q1035|Q242147|||
Q6584933|Henrietta Litchfield|1843|1927|Down House@0.05,51.33|Gomshall@-0.45,51.22||=||Q1035|Q242147|||
Q3186048|Josiah Wedgwood II|1769|1843|Stoke-on-Trent@-2.18,53||Darwin–Wedgwood family|=|Josiah Wedgwood II.jpg|Q319331|Q47905425|Q75576235||
Q75576235|Elizabeth Allen|1764|1846|||||George Romney (1734-1802) - Elizabeth Allen (Mrs Josiah Wedgwood II) (1764–1846) - 5611 - V^A Wedgwood Collection.jpg|Q76210059|Q76334627|Q3186048||
Q76210059|John Bartlett Allen|1733|1803||||||Q76343863|Q76343865|Q76334627||
Q76334627|Elizabeth Hensleigh|1738|1790||||||Q96077209||Q76210059||
Q76343863|John Allen|1700|1752||||||||Q76343865||
Q76343865|Joan Bartlett|1700|1760||||||||Q76343863||
Q96077209|John Hensleigh|1706|1760||||||||||
Q104519228|María de Oñate y Cortés||||||||Q2040026|Q6077821|||
Q3609589|Alexey Bobrinsky|1762|1813|Saint Petersburg@30.32,59.95|Bogoroditsk@38.13,53.77|Bobrinsky||Alexey Bobrinsky by C.L.Christinec (c.1770, Hermitage).jpg||Q36450|||
`;

function parseSeedPeople(): Map<string, LineagePersonNode> {
  const people = new Map<string, LineagePersonNode>();
  for (const line of SEED_PEOPLE.trim().split('\n')) {
    const [qid, name, birth, death, born, died, house, slug, image, father, mother, spouses, adoptive, description] =
      line.split('|');
    const place = (field: string) => {
      const [label, coord] = field.split('@');
      return {
        name: label || undefined,
        coord: coord ? (coord.split(',').map(Number) as [number, number]) : null,
      };
    };
    // "742:742 or 748" is a year with the text to show, and ":13th century BCE" is text alone.
    const date = (field: string) => {
      const [year, text] = field.split(':');
      return { year: year ? Number(year) : null, text: text || undefined };
    };
    const [b, d, from, to] = [date(birth), date(death), place(born), place(died)];
    people.set(qid, {
      qid,
      name,
      description: description || undefined,
      birthYear: b.year,
      deathYear: d.year,
      birthText: b.text,
      deathText: d.text,
      birthPlace: from.name,
      birthCoord: from.coord,
      deathPlace: to.name,
      deathCoord: to.coord,
      dynasty: house || undefined,
      imageUrl: image ? commonsImage(encodeURIComponent(image)) : undefined,
      wikiSlug: slug === '=' ? name.replace(/ /g, '_') : slug || undefined,
      fatherQid: father || null,
      motherQid: mother || null,
      adoptiveParentQids: adoptive ? adoptive.split(' ') : [],
      spouseQids: spouses ? spouses.split(' ') : [],
      childQids: [],
      generation: 0,
    });
  }
  for (const person of people.values()) {
    for (const qid of [person.fatherQid, person.motherQid, ...(person.adoptiveParentQids ?? [])]) {
      const parent = qid ? people.get(qid) : undefined;
      if (parent && !parent.childQids.includes(person.qid)) parent.childQids.push(person.qid);
    }
  }
  return people;
}

let seedPeopleCache: Map<string, LineagePersonNode> | null = null;
const seedPeople = () => (seedPeopleCache ??= parseSeedPeople());

/* -------------------------------------------------------------------------- */
/* Graphs                                                                     */
/* -------------------------------------------------------------------------- */

/** Everyone read from Wikidata since the page loaded, so climbing a generation is instant. */
const livePeople = new Map<string, LineagePersonNode>();
const liveGraphs = new Map<string, LineageGraph>();

/** Seeds were reviewed and corrected, so they win. Wikidata fills the gaps and adds relatives. */
function knownPerson(qid: string): LineagePersonNode | undefined {
  const seed = seedPeople().get(qid);
  const live = livePeople.get(qid);
  if (!seed || !live) return seed ?? live;
  const hasBirth = seed.birthYear != null || seed.birthText;
  const hasDeath = seed.deathYear != null || seed.deathText;
  return {
    ...live,
    name: seed.name,
    description: seed.description ?? live.description,
    ...(hasBirth && { birthYear: seed.birthYear, birthText: seed.birthText }),
    ...(hasDeath && { deathYear: seed.deathYear, deathText: seed.deathText }),
    ...(seed.birthPlace && { birthPlace: seed.birthPlace, birthCoord: seed.birthCoord }),
    ...(seed.deathPlace && { deathPlace: seed.deathPlace, deathCoord: seed.deathCoord }),
    dynasty: seed.dynasty ?? live.dynasty,
    imageUrl: seed.imageUrl ?? live.imageUrl,
    wikiSlug: seed.wikiSlug ?? live.wikiSlug,
    fatherQid: seed.fatherQid ?? live.fatherQid,
    motherQid: seed.motherQid ?? live.motherQid,
    adoptiveParentQids: unique([
      ...(seed.adoptiveParentQids ?? []),
      ...(live.adoptiveParentQids ?? []),
    ]),
    spouseQids: unique([...seed.spouseQids, ...live.spouseQids]),
    childQids: unique([...seed.childQids, ...live.childQids]),
  };
}

/** `child>parent` claims on Wikidata that historians doubt or reject. */
const UNPROVEN_CHILDREN = new Set([
  'Q5171260>Q32500', // Cornelis de Hooghe, who claimed Charles V as his father
  'Q531056>Q12860', // Alonso de Estrada, Ferdinand II
  'Q981509>Q311433', // Rumiñawi, Huayna Capac
  'Q557609>Q8423', // Gaumata, who impersonated a son of Cyrus
  'Q443473>Q1523', // Henutmire, more likely a sister of Ramesses II
  'Q4468059>Q36450', // Elizabeth Temkina, Catherine the Great
]);

function collectGraph(
  rootQid: string,
  generations: number,
  source: LineageGraph['source'],
  lookUp: (qid: string) => LineagePersonNode | undefined
): LineageGraph | null {
  const root = lookUp(rootQid);
  if (!root) return null;
  const nodes: Record<string, LineagePersonNode> = {};
  const add = (qid: string | null | undefined, generation: number) => {
    const person = qid && !nodes[qid] ? lookUp(qid) : undefined;
    if (person) nodes[person.qid] = { ...person, generation };
    return person;
  };

  add(rootQid, 0);
  let row = [root];
  for (let generation = 1; generation <= generations; generation += 1) {
    row = row.flatMap((person) =>
      [person.fatherQid, person.motherQid].flatMap((qid) => add(qid, generation) ?? [])
    );
  }
  root.adoptiveParentQids?.forEach((qid) => add(qid, 1));
  // A curated parent overrules a different one on Wikidata.
  const childQids = root.childQids.filter((qid) => {
    const seed = seedPeople().get(qid);
    const parents = [seed?.fatherQid, seed?.motherQid, ...(lookUp(qid)?.adoptiveParentQids ?? [])];
    const isRefuted = seed?.fatherQid && seed.motherQid && !parents.includes(rootQid);
    return !isRefuted && !UNPROVEN_CHILDREN.has(`${qid}>${rootQid}`);
  });
  nodes[rootQid].childQids = childQids;
  childQids.forEach((qid) => add(qid, -1));
  root.spouseQids.forEach((qid) => add(qid, 0));
  return { rootQid, nodes, source };
}

/** The offline tree around anyone in the curated seeds, or null. */
export const getSeedLineageGraph = (
  rootQid: string,
  maxAncestorGens = MAX_ANCESTOR_GENERATIONS
): LineageGraph | null =>
  collectGraph(rootQid, maxAncestorGens, 'curated-seed', (qid) => seedPeople().get(qid));

/** True when `fetchWikidataLineageGraph` can answer without a request. */
export const isLineageCached = (rootQid: string, maxAncestorGens = MAX_ANCESTOR_GENERATIONS) =>
  liveGraphs.has(`${rootQid}:${maxAncestorGens}`);

/**
 * Everything already known around a person, without a request. The tree can be missing relatives
 * until `fetchWikidataLineageGraph` finishes. Returns null for someone not seen yet.
 */
export function getInstantLineageGraph(
  rootQid: string,
  maxAncestorGens = MAX_ANCESTOR_GENERATIONS
): LineageGraph | null {
  const cached = liveGraphs.get(`${rootQid}:${maxAncestorGens}`);
  if (cached) return cached;
  const source = livePeople.has(rootQid) ? 'wikidata-live' : 'curated-seed';
  return collectGraph(rootQid, maxAncestorGens, source, knownPerson);
}

/**
 * Reads a family tree from Wikidata and keeps it in memory. When the request fails and the
 * person is in the curated seeds, resolves with that seed, so check `source`. Otherwise it
 * rejects with a message for readers. Aborting `signal` always rejects with an `AbortError`.
 */
export async function fetchWikidataLineageGraph(
  rootQid: string,
  maxAncestorGens = MAX_ANCESTOR_GENERATIONS,
  signal?: AbortSignal
): Promise<LineageGraph> {
  if (!QID.test(rootQid)) throw new Error(`“${rootQid}” isn’t a Wikidata ID.`);
  const generations = Math.min(Math.max(1, Math.round(maxAncestorGens)), 5);
  const key = `${rootQid}:${generations}`;
  const cached = liveGraphs.get(key);
  if (cached) return cached;
  try {
    const { results } = await fetchJson<{ results: { bindings: SparqlRow[] } }>(
      `${SPARQL_ENDPOINT}?${new URLSearchParams({
        format: 'json',
        query: lineageQuery(rootQid, generations),
      })}`,
      'application/sparql-results+json',
      signal
    );
    const people = parseLineage(results.bindings);
    if (!people.has(rootQid)) throw new Error('Wikidata has no person with this ID.');
    people.forEach((person, qid) => livePeople.set(qid, person));
    const graph = collectGraph(rootQid, generations, 'wikidata-live', knownPerson)!;
    liveGraphs.set(key, graph);
    return graph;
  } catch (error) {
    if (signal?.aborted) throw error;
    const seed = getSeedLineageGraph(rootQid, generations);
    if (seed) return seed;
    throw error;
  }
}

const foldText = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ʼ’‘]/g, "'").toLowerCase();

/** Matches people in the curated seeds, so search works offline and while typing. */
export function searchSeedPeople(query: string, limit = 6): LineagePersonNode[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return [...seedPeople().values()]
    .filter((person) => {
      const name = foldText(person.name);
      return words.every((word) => name.includes(word));
    })
    .sort((a, b) => b.childQids.length - a.childQids.length)
    .slice(0, limit);
}

/* -------------------------------------------------------------------------- */
/* Chapters                                                                   */
/* -------------------------------------------------------------------------- */

/** Wikidata IDs, looked up from English Wikipedia titles. */
const FIGURE_QIDS = {
  'Abbas the Great': 'Q171349',
  'Abd al-Rahman I': 'Q29000',
  'Abd al-Rahman III': 'Q190418',
  'Abraham Lincoln': 'Q91',
  'Afonso I of Kongo': 'Q383455',
  'Agustín de Iturbide': 'Q133808',
  Akbar: 'Q8597',
  "Al-Ma'mun": 'Q61056',
  'Alan Turing': 'Q7251',
  'Alexander the Great': 'Q8409',
  'Alexander von Humboldt': 'Q6694',
  'Alfonso XIII': 'Q18363',
  'Andrew Jackson': 'Q11817',
  'Antonio de Mendoza': 'Q441300',
  'Archduke Franz Ferdinand': 'Q43063',
  Ashoka: 'Q8589',
  Ashurbanipal: 'Q171191',
  Atahualpa: 'Q179577',
  Augustus: 'Q1405',
  Axayacatl: 'Q351751',
  'Bartholomeus Welser': 'Q75686',
  'Bartholomew Columbus': 'Q186138',
  'Blas de Lezo': 'Q881760',
  'Carlota Joaquina of Spain': 'Q233603',
  'Catherine the Great': 'Q36450',
  'Chandragupta II': 'Q844536',
  'Chandragupta Maurya': 'Q188541',
  Charlemagne: 'Q3044',
  'Charles Darwin': 'Q1035',
  'Charles II of Spain': 'Q36174',
  'Charles III of Spain': 'Q36234',
  'Charles IV of Spain': 'Q183226',
  'Charles V': 'Q32500',
  'Charles VII of France': 'Q133372',
  'Christopher Columbus': 'Q7322',
  Cleopatra: 'Q635',
  'Constantine XI Palaiologos': 'Q37142',
  'Constantine the Great': 'Q8413',
  "Cosimo de' Medici": 'Q48544',
  'Crazy Horse': 'Q44555',
  'Cristóbal de Oñate': 'Q920150',
  'Cuauhtémoc': 'Q297050',
  'Cyrus the Great': 'Q8423',
  'Daoguang Emperor': 'Q334351',
  'Darius the Great': 'Q44387',
  'Date Masamune': 'Q311183',
  'Eleanor of Aquitaine': 'Q178525',
  'Elizabeth I': 'Q7207',
  'Emiliano Zapata': 'Q41718',
  'Emperor Meiji': 'Q174231',
  'Emperor Taizong of Tang': 'Q9701',
  'Emperor Wen of Sui': 'Q7418',
  'Emperor Wu of Han': 'Q7225',
  'Emperor Yang of Sui': 'Q7419',
  'Erik the Red': 'Q172345',
  'Ferdinand II of Aragon': 'Q12860',
  'Ferdinand Magellan': 'Q1496',
  'Francisco I. Madero': 'Q216766',
  'Francisco Pizarro': 'Q44741',
  'Francisco Solano López': 'Q37677',
  'Franklin D. Roosevelt': 'Q8007',
  'Frederick the Great': 'Q33550',
  'Fu Hao': 'Q270018',
  'Galileo Galilei': 'Q307',
  'Genghis Khan': 'Q720',
  'George II of Great Britain': 'Q131981',
  'George III': 'Q127318',
  'George V': 'Q269412',
  'George Washington': 'Q23',
  'Giuseppe Garibaldi': 'Q539',
  Hadrian: 'Q1427',
  Hammurabi: 'Q36359',
  Hannibal: 'Q36456',
  'Harun al-Rashid': 'Q131002',
  'Henry III of Castile': 'Q312104',
  'Henry V of England': 'Q131581',
  'Hernán Cortés': 'Q7326',
  'Herod the Great': 'Q51672',
  'Huayna Capac': 'Q311433',
  'Hurrem Sultan': 'Q255809',
  'Huáscar': 'Q213749',
  'Isabel Moctezuma': 'Q465561',
  'Isabel de Tolosa Cortés Moctezuma': 'Q6077821',
  'Isabel, Princess Imperial of Brazil': 'Q464449',
  'Isabella I of Castile': 'Q45859',
  "Isma'il Pasha": 'Q159378',
  'Ivan the Terrible': 'Q7996',
  'James Cook': 'Q7324',
  'James VI and I': 'Q79972',
  'Jawaharlal Nehru': 'Q1047',
  'Jean de Béthencourt': 'Q447602',
  'Jean-François Champollion': 'Q260',
  'Jean-Jacques Dessalines': 'Q212068',
  'Joan of Arc': 'Q7226',
  'Johannes Kepler': 'Q8963',
  'John I of Portugal': 'Q201575',
  'John II of Portugal': 'Q217637',
  'John III of Portugal': 'Q216789',
  'John Maurice of Nassau': 'Q321492',
  'John Ross': 'Q984347',
  'John VI of Portugal': 'Q676301',
  'Joseph I of Portugal': 'Q1058391',
  'José Martí': 'Q103285',
  'José Rizal': 'Q1500',
  'José de San Martín': 'Q134160',
  'Juan Ponce de León': 'Q185974',
  'Juan de Oñate': 'Q2040026',
  'Juan de Tolosa': 'Q9016169',
  'Julius Caesar': 'Q1048',
  'Justinian I': 'Q41866',
  'Kangxi Emperor': 'Q17790',
  Khufu: 'Q161904',
  'Kublai Khan': 'Q7523',
  'Kʼinich Janaab Pakal I': 'Q371384',
  'Leif Erikson': 'Q42838',
  'Leonardo da Vinci': 'Q762',
  'Leopold II of Belgium': 'Q12967',
  Liuvigild: 'Q313065',
  "Lorenzo de' Medici": 'Q177854',
  'Louis Pasteur': 'Q529',
  'Louis XIV': 'Q7742',
  'Louis XV': 'Q7738',
  'Louis XVI': 'Q7732',
  'Mahatma Gandhi': 'Q1001',
  'Manco Inca Yupanqui': 'Q332049',
  'Mansa Musa': 'Q309333',
  'Manuel I of Portugal': 'Q191231',
  'Maria I of Portugal': 'Q773874',
  'Marie Antoinette': 'Q47365',
  'Mark Antony': 'Q51673',
  'Marquis of Pombal': 'Q319511',
  'Martin Luther': 'Q9554',
  'Martin Luther King Jr.': 'Q8027',
  'Mary Wollstonecraft': 'Q101638',
  'Maurice, Prince of Orange': 'Q164062',
  'Mehmed II': 'Q34503',
  'Micaela Bastidas': 'Q3826495',
  'Miguel Hidalgo y Costilla': 'Q55636',
  'Moctezuma II': 'Q141791',
  'Mohammad Reza Pahlavi': 'Q128245',
  'Mumtaz Mahal': 'Q231693',
  Napoleon: 'Q517',
  'Nelson Mandela': 'Q8023',
  'Nicholas II': 'Q40787',
  Olympias: 'Q223134',
  'Otto von Bismarck': 'Q8442',
  'Pedro I of Brazil': 'Q939',
  'Pedro II of Brazil': 'Q156774',
  'Pedro de Alvarado': 'Q210900',
  'Pedro Álvares Cabral': 'Q174432',
  'Pepin the Short': 'Q81212',
  Pericles: 'Q80398',
  'Philip II of Macedon': 'Q130650',
  'Philip II of Spain': 'Q34417',
  'Philip III of Spain': 'Q34464',
  'Philip IV of Spain': 'Q691402',
  'Philip V of Spain': 'Q170467',
  Pocahontas: 'Q193406',
  'Prince Carl of Solms-Braunfels': 'Q215154',
  'Prince Henry the Navigator': 'Q182897',
  'Qianlong Emperor': 'Q19133',
  'Qin Shi Huang': 'Q7192',
  'Queen Victoria': 'Q9439',
  'Quispe Sisa': 'Q5640299',
  'Rajendra Chola I': 'Q211483',
  'Ramesses II': 'Q1523',
  'Reccared I': 'Q313057',
  'Richard I of England': 'Q42305',
  'Robert E. Lee': 'Q165557',
  Saladin: 'Q8581',
  Samudragupta: 'Q1133363',
  'Scipio Africanus': 'Q2253',
  'Selim II': 'Q161872',
  'Shah Jahan': 'Q83672',
  'Simón Bolívar': 'Q8605',
  'Sitting Bull': 'Q43527',
  'Suleiman the Magnificent': 'Q8474',
  'Suryavarman II': 'Q313298',
  Theodora: 'Q204843',
  'Thomas Jefferson': 'Q11812',
  'Tokugawa Iemitsu': 'Q314481',
  'Tokugawa Ieyasu': 'Q171977',
  'Tokugawa Yoshinobu': 'Q287657',
  'Toussaint Louverture': 'Q205783',
  Trajan: 'Q1425',
  'Túpac Amaru': 'Q296269',
  'Túpac Amaru II': 'Q315937',
  'Vasco da Gama': 'Q7328',
  'Victor Emmanuel II of Italy': 'Q168691',
  'Vladimir Lenin': 'Q1394',
  Voltaire: 'Q9068',
  'Wilhelm II': 'Q2677',
  'William the Silent': 'Q78454',
  'Wu Ding': 'Q369159',
  'Wu Zetian': 'Q9738',
  'Xerxes I': 'Q129165',
  'Yongle Emperor': 'Q9965',
  'Álvar Núñez Cabeza de Vaca': 'Q250763',
} as const;

type Figure = [name: keyof typeof FIGURE_QIDS, role: string];

/** Keys are chapter IDs from `src/data`. The leading figure comes first. */
const CHAPTER_FIGURES: Record<string, Figure[]> = {
  'ancient-egypt-nile-3100bce': [
    ['Khufu', 'Builder of the Great Pyramid'],
    ['Ramesses II', 'Pharaoh of the New Kingdom'],
  ],
  'roman-hispania-218bce': [
    ['Scipio Africanus', 'Conqueror of Carthaginian Iberia'],
    ['Augustus', 'Completed the conquest of Hispania'],
  ],
  'roman-empire-height-117ce': [
    ['Trajan', 'Emperor born in Italica'],
    ['Hadrian', 'Successor to Trajan'],
  ],
  'visigothic-toledo-476ce': [
    ['Liuvigild', 'King who made Toledo the capital'],
    ['Reccared I', 'King who adopted Catholicism'],
  ],
  'al-andalus-cordoba-711': [
    ['Abd al-Rahman I', 'Founder of the Emirate of Córdoba'],
    ['Abd al-Rahman III', 'First Caliph of Córdoba'],
  ],
  'canary-islands-1402': [
    ['Henry III of Castile', 'Crown sponsor of the conquest'],
    ['Jean de Béthencourt', 'Norman conqueror'],
  ],
  'creation-of-spain-1469': [
    ['Isabella I of Castile', 'Queen of Castile'],
    ['Ferdinand II of Aragon', 'King of Aragon'],
  ],
  'aztec-purepecha-tlaxcala-1478': [
    ['Axayacatl', 'Tlatoani who fought the Purépecha'],
    ['Moctezuma II', 'Son of Axayacatl'],
  ],
  'columbus-1492': [
    ['Christopher Columbus', 'Admiral of the crossing'],
    ['Isabella I of Castile', 'Royal sponsor'],
  ],
  'conquest-of-hispaniola-1493': [
    ['Christopher Columbus', 'Governor of Hispaniola'],
    ['Bartholomew Columbus', 'Founder of Santo Domingo'],
  ],
  'tordesillas-1494': [
    ['John II of Portugal', 'King of Portugal at the treaty'],
    ['Isabella I of Castile', 'Queen of Castile at the treaty'],
    ['Ferdinand II of Aragon', 'King of Aragon at the treaty'],
  ],
  'laws-of-burgos-1512': [
    ['Ferdinand II of Aragon', 'King who issued the laws'],
  ],
  'balboa-ponce-1513': [
    ['Juan Ponce de León', 'Explorer of Florida'],
  ],
  'middle-passage-1518': [
    ['Charles V', 'King who licensed the voyages'],
  ],
  'magellan-elcano-1519': [
    ['Ferdinand Magellan', 'Captain general'],
    ['Charles V', 'Royal sponsor'],
  ],
  'cortes-tenochtitlan-1519': [
    ['Moctezuma II', 'Tlatoani of Tenochtitlan'],
    ['Hernán Cortés', 'Leader of the conquest'],
    ['Isabel Moctezuma', 'Daughter of Moctezuma II'],
    ['Cuauhtémoc', 'Last Mexica tlatoani'],
  ],
  'cabeza-de-vaca-1527': [
    ['Álvar Núñez Cabeza de Vaca', 'Survivor and chronicler'],
  ],
  'german-welser-1528': [
    ['Bartholomeus Welser', 'Banker of the colony'],
    ['Charles V', 'Grantor of the charter'],
  ],
  'inca-civil-war-1529': [
    ['Atahualpa', 'Victor of the war'],
    ['Huáscar', 'Rival Sapa Inca'],
    ['Huayna Capac', 'Father of both claimants'],
  ],
  'pizarro-inca-1532': [
    ['Atahualpa', 'Captive Sapa Inca'],
    ['Francisco Pizarro', 'Leader of the conquest'],
    ['Quispe Sisa', 'Daughter of Huayna Capac'],
  ],
  'coronado-southwest-1540': [
    ['Antonio de Mendoza', 'Viceroy who sponsored the expedition'],
  ],
  'new-laws-1542': [
    ['Charles V', 'King who issued the laws'],
  ],
  'potosi-silver-1545': [
    ['Philip II of Spain', 'King funded by Potosí silver'],
  ],
  'vilcabamba-1572': [
    ['Túpac Amaru', 'Last Sapa Inca of Vilcabamba'],
    ['Manco Inca Yupanqui', 'Founder of the Neo-Inca State'],
  ],
  'drake-british-1577': [
    ['Elizabeth I', 'Sponsor of the voyage'],
    ['Philip II of Spain', 'King whose silver Drake took'],
  ],
  'onate-acoma-1598': [
    ['Juan de Oñate', 'Colonizer of New Mexico'],
    ['Isabel de Tolosa Cortés Moctezuma', 'Descendant of Cortés and Moctezuma II'],
  ],
  'british-atlantic-1607': [
    ['Pocahontas', 'Daughter of Powhatan'],
    ['James VI and I', 'King who chartered Jamestown'],
  ],
  'santa-fe-1610': [
    ['Philip III of Spain', 'King at the founding'],
    ['Juan de Oñate', 'Previous governor'],
  ],
  'japan-spain-hasekura-1613': [
    ['Date Masamune', 'Sponsor of the embassy'],
    ['Tokugawa Ieyasu', 'Retired shogun'],
    ['Philip III of Spain', 'King who received Hasekura'],
  ],
  'pueblo-revolt-1680': [
    ['Charles II of Spain', 'King at the time of the revolt'],
  ],
  'french-mississippi-1682': [
    ['Louis XIV', 'King for whom Louisiana is named'],
  ],
  'alta-california-1769': [
    ['Charles III of Spain', 'King who ordered the expedition'],
  ],
  'lakota-plains-wars-1776': [
    ['Sitting Bull', 'Hunkpapa Lakota leader'],
    ['Crazy Horse', 'Oglala Lakota war leader'],
  ],
  'humboldt-voyage-1799': [
    ['Alexander von Humboldt', 'Naturalist'],
    ['Charles IV of Spain', 'King who issued the passport'],
  ],
  'louisiana-purchase-1803': [
    ['Napoleon', 'Seller'],
    ['Thomas Jefferson', 'Buyer'],
  ],
  'independence-1810': [
    ['Simón Bolívar', 'Liberator of the north'],
    ['José de San Martín', 'Liberator of the south'],
  ],
  'trail-of-tears-1830': [
    ['John Ross', 'Principal Chief of the Cherokee'],
    ['Andrew Jackson', 'Signer of the Removal Act'],
  ],
  'german-migration-1844': [
    ['Prince Carl of Solms-Braunfels', 'Leader of the Adelsverein colony'],
  ],
  'portugal-kongo-afonso-sao-tome-1483': [
    ['Afonso I of Kongo', 'Author of the 1526 letters'],
    ['Manuel I of Portugal', 'Royal correspondent'],
  ],
  'menendez-st-augustine-florida-1565': [
    ['Philip II of Spain', 'King who sent Menéndez'],
  ],
  'sor-juana-baroque-new-spain-enlightenment-1689': [
    ['Charles III of Spain', 'Sponsor of the botanical expeditions'],
  ],
  'balmis-global-smallpox-vaccine-expedition-1803': [
    ['Charles IV of Spain', 'Sponsor of the expedition'],
  ],
  'cabanagem-farroupilha-regency-brazil-1835': [
    ['Pedro II of Brazil', 'Child emperor under the Regency'],
    ['Giuseppe Garibaldi', 'Farroupilha fighter'],
  ],
  'paraguayan-war-triple-alliance-1864': [
    ['Francisco Solano López', 'President of Paraguay'],
    ['Pedro II of Brazil', 'Emperor of Brazil'],
  ],
  'portugal-atlantic-islands-azores-1419': [
    ['Prince Henry the Navigator', 'Sponsor of the voyages'],
    ['John I of Portugal', 'Founder of the House of Aviz'],
  ],
  'dias-vasco-da-gama-india-1488': [
    ['Vasco da Gama', 'Commander of the fleet'],
    ['Manuel I of Portugal', 'King who sent da Gama'],
  ],
  'cabral-arrival-brazil-1500': [
    ['Pedro Álvares Cabral', 'Commander of the armada'],
    ['Manuel I of Portugal', 'King who sent Cabral'],
  ],
  'brazil-capitanias-salvador-sugar-1534': [
    ['John III of Portugal', 'King who created the captaincies'],
  ],
  'iberian-union-dutch-brazil-war-1630': [
    ['John Maurice of Nassau', 'Governor of Dutch Brazil'],
    ['Philip IV of Spain', 'King of the Iberian Union'],
  ],
  'lisbon-earthquake-pombal-guarani-1755': [
    ['Marquis of Pombal', 'Chief minister'],
    ['Joseph I of Portugal', 'King during the earthquake'],
  ],
  'inconfidencia-mineira-conjuration-1789': [
    ['Maria I of Portugal', 'Queen during the conspiracy'],
  ],
  'portuguese-royal-court-rio-1808': [
    ['John VI of Portugal', 'Prince Regent'],
    ['Carlota Joaquina of Spain', 'Princess consort'],
    ['Maria I of Portugal', 'Queen'],
  ],
  'empire-of-brazil-independence-lei-aurea-1822': [
    ['Pedro I of Brazil', 'First emperor'],
    ['Pedro II of Brazil', 'Second emperor'],
    ['Isabel, Princess Imperial of Brazil', 'Signer of the Lei Áurea'],
  ],
  'conquest-maya-yucatan-guatemala-1524': [
    ['Pedro de Alvarado', 'Leader of the Guatemala conquest'],
  ],
  'zacatecas-silver-chichimeca-war-1546': [
    ['Juan de Tolosa', 'Founder of Zacatecas'],
    ['Cristóbal de Oñate', 'Co-founder of Zacatecas'],
    ['Isabel de Tolosa Cortés Moctezuma', 'Daughter of Juan de Tolosa'],
  ],
  'legazpi-urdaneta-tornaviaje-1565': [
    ['Philip II of Spain', 'King for whom the Philippines are named'],
  ],
  'cartagena-de-indias-blas-de-lezo-bourbon-1741': [
    ['Philip V of Spain', 'First Bourbon king of Spain'],
    ['Blas de Lezo', 'Defender of Cartagena'],
  ],
  'tupac-amaru-ii-andean-rebellion-1780': [
    ['Túpac Amaru II', 'Leader of the rebellion'],
    ['Micaela Bastidas', 'Commander and strategist'],
    ['Túpac Amaru', 'Claimed Inca ancestor'],
  ],
  'mexican-independence-hidalgo-morelos-guerrero-1810': [
    ['Miguel Hidalgo y Costilla', 'Leader of the 1810 uprising'],
    ['Agustín de Iturbide', 'Author of the Plan of Iguala'],
  ],
  'spanish-american-war-1898': [
    ['José Martí', 'Cuban independence leader'],
    ['José Rizal', 'Filipino national hero'],
    ['Alfonso XIII', 'King of Spain as a child'],
  ],
  'shang-oracle-bones-paper-east-asian-writing-1250bce': [
    ['Wu Ding', 'King who commissioned the oracle bones'],
    ['Fu Hao', 'Queen and general'],
  ],
  'deciphering-lost-scripts-rosetta-behistun-knorosov-1822': [
    ['Jean-François Champollion', 'Decipherer of hieroglyphs'],
    ['Darius the Great', 'King named at Behistun'],
  ],
  'achaemenid-persia-cyrus-persepolis-550bce': [
    ['Cyrus the Great', 'Founder of the empire'],
    ['Darius the Great', 'Builder of Persepolis'],
  ],
  'punic-wars-hannibal-scipio-218bce': [
    ['Hannibal', 'Carthaginian general'],
    ['Scipio Africanus', 'Victor at Zama'],
  ],
  'julius-caesar-augustus-pax-romana-49bce': [
    ['Julius Caesar', 'Dictator of Rome'],
    ['Cleopatra', 'Queen of Egypt'],
    ['Augustus', 'First emperor'],
    ['Mark Antony', 'Triumvir'],
  ],
  'sui-grand-canal-reunification-china-589': [
    ['Emperor Wen of Sui', 'Founder of the Sui'],
    ['Emperor Yang of Sui', 'Builder of the Grand Canal'],
  ],
  'hundred-years-war-joan-of-arc-1337': [
    ['Joan of Arc', 'Relief of Orléans'],
    ['Charles VII of France', 'King crowned at Reims'],
    ['Henry V of England', 'Victor at Agincourt'],
  ],
  'italian-renaissance-florence-venice-1434': [
    ["Lorenzo de' Medici", 'Patron of the arts'],
    ["Cosimo de' Medici", 'Founder of Medici power'],
    ['Leonardo da Vinci', 'Artist and engineer'],
  ],
  'ottoman-suleiman-vienna-lepanto-1520': [
    ['Suleiman the Magnificent', 'Ottoman sultan'],
    ['Hurrem Sultan', 'Consort of Suleiman'],
    ['Selim II', 'Sultan during Lepanto'],
  ],
  'safavid-isfahan-russian-siberia-fur-march-1581': [
    ['Abbas the Great', 'Safavid shah'],
    ['Ivan the Terrible', 'Tsar during the Siberian advance'],
  ],
  'dutch-golden-age-voc-amsterdam-batavia-1602': [
    ['Maurice, Prince of Orange', 'Stadtholder of Holland'],
    ['William the Silent', 'Leader of the Dutch Revolt'],
  ],
  'high-qing-dynasty-kangxi-qianlong-1683': [
    ['Kangxi Emperor', 'Qing emperor'],
    ['Qianlong Emperor', 'Grandson of the Kangxi Emperor'],
  ],
  'european-enlightenment-encyclopedie-1689': [
    ['Mary Wollstonecraft', 'Author of the Vindication'],
    ['Voltaire', 'Philosophe'],
    ['Catherine the Great', 'Patron of Diderot'],
  ],
  'captain-cook-pacific-chronometer-australia-1768': [
    ['James Cook', 'Commander of Endeavour'],
  ],
  'revolutions-1848-german-italian-unification-1848': [
    ['Giuseppe Garibaldi', 'Leader of the Thousand'],
    ['Victor Emmanuel II of Italy', 'First king of Italy'],
    ['Otto von Bismarck', 'Chancellor of the German Reich'],
  ],
  'darwin-beagle-pasteur-germ-theory-1831': [
    ['Charles Darwin', 'Author of On the Origin of Species'],
    ['Louis Pasteur', 'Germ theory pioneer'],
  ],
  'mexican-revolution-zapata-1910': [
    ['Emiliano Zapata', 'Leader of the Liberation Army of the South'],
    ['Francisco I. Madero', 'President of Mexico'],
  ],
  'great-depression-new-deal-fascism-1929': [
    ['Franklin D. Roosevelt', 'Author of the New Deal'],
  ],
  'iranian-revolution-oil-shocks-1979': [
    ['Mohammad Reza Pahlavi', 'Last shah of Iran'],
  ],
  'babylon-hammurabi-assyria': [
    ['Hammurabi', 'King of Babylon'],
    ['Ashurbanipal', 'King of Assyria'],
  ],
  'classical-greece-athens-persia': [
    ['Pericles', 'Athenian statesman'],
    ['Xerxes I', 'King who invaded Greece'],
  ],
  'alexander-hellenistic-world': [
    ['Alexander the Great', 'King of Macedon'],
    ['Philip II of Macedon', 'Father of Alexander'],
    ['Olympias', 'Mother of Alexander'],
  ],
  'maurya-ashoka-buddhism': [
    ['Ashoka', 'Maurya emperor'],
    ['Chandragupta Maurya', 'Founder of the Maurya Empire'],
  ],
  'qin-unification-han-silk-road': [
    ['Qin Shi Huang', 'First emperor'],
    ['Emperor Wu of Han', 'Sponsor of the Silk Road missions'],
  ],
  'origins-spread-christianity': [
    ['Herod the Great', 'King of Judea'],
    ['Constantine the Great', 'Convener of Nicaea'],
  ],
  'classic-maya-teotihuacan': [
    ['Kʼinich Janaab Pakal I', 'King of Palenque'],
  ],
  'gupta-golden-age-india': [
    ['Chandragupta II', 'Gupta emperor'],
    ['Samudragupta', 'Father of Chandragupta II'],
  ],
  'byzantine-justinian-constantinople': [
    ['Justinian I', 'Emperor'],
    ['Theodora', 'Empress'],
  ],
  'tang-song-printing-compass': [
    ['Emperor Taizong of Tang', 'Tang emperor'],
    ['Wu Zetian', 'Only empress regnant of China'],
  ],
  'rise-of-islam-abbasid-baghdad': [
    ['Harun al-Rashid', 'Abbasid caliph'],
    ["Al-Ma'mun", 'Patron of the House of Wisdom'],
  ],
  'viking-age-vinland': [
    ['Leif Erikson', 'Explorer of Vinland'],
    ['Erik the Red', 'Founder of Norse Greenland'],
  ],
  'charlemagne-carolingian-europe': [
    ['Charlemagne', 'Emperor of the Romans'],
    ['Pepin the Short', 'First Carolingian king'],
  ],
  'khmer-angkor-chola-indian-ocean': [
    ['Rajendra Chola I', 'Chola emperor'],
    ['Suryavarman II', 'Builder of Angkor Wat'],
  ],
  'crusades-mediterranean-republics': [
    ['Saladin', 'Sultan of Egypt and Syria'],
    ['Richard I of England', 'Leader of the Third Crusade'],
    ['Eleanor of Aquitaine', 'Queen on the Second Crusade'],
  ],
  'mongol-empire-pax-mongolica': [
    ['Genghis Khan', 'Founder of the empire'],
    ['Kublai Khan', 'Founder of the Yuan dynasty'],
  ],
  'mali-empire-mansa-musa-timbuktu': [
    ['Mansa Musa', 'Mansa of Mali'],
  ],
  'zheng-he-ming-treasure-fleets': [
    ['Yongle Emperor', 'Sponsor of the voyages'],
  ],
  'constantinople-1453-gutenberg-press': [
    ['Mehmed II', 'Conqueror of Constantinople'],
    ['Constantine XI Palaiologos', 'Last Byzantine emperor'],
  ],
  'protestant-reformation-westphalia': [
    ['Martin Luther', 'Author of the Ninety-five Theses'],
    ['Charles V', 'Emperor at the Diet of Worms'],
  ],
  'scientific-revolution-galileo-newton': [
    ['Galileo Galilei', 'Astronomer'],
    ['Johannes Kepler', 'Astronomer'],
  ],
  'mughal-india-akbar-taj-mahal': [
    ['Akbar', 'Mughal emperor'],
    ['Shah Jahan', 'Builder of the Taj Mahal'],
    ['Mumtaz Mahal', 'Empress buried in the Taj Mahal'],
  ],
  'tokugawa-edo-japan': [
    ['Tokugawa Ieyasu', 'First Tokugawa shogun'],
    ['Tokugawa Iemitsu', 'Shogun who closed the country'],
  ],
  'seven-years-war-global-1756': [
    ['Frederick the Great', 'King of Prussia'],
    ['George II of Great Britain', 'King of Great Britain'],
    ['Louis XV', 'King of France'],
  ],
  'american-revolution-constitution': [
    ['George Washington', 'Commander of the Continental Army'],
    ['George III', 'King of Great Britain'],
  ],
  'french-revolution-napoleon': [
    ['Louis XVI', 'King of France'],
    ['Marie Antoinette', 'Queen of France'],
    ['Napoleon', 'Emperor of the French'],
  ],
  'haitian-revolution-1791': [
    ['Toussaint Louverture', 'Leader of the revolution'],
    ['Jean-Jacques Dessalines', 'First ruler of Haiti'],
  ],
  'opium-wars-taiping-qing': [
    ['Queen Victoria', 'Queen during the wars'],
    ['Daoguang Emperor', 'Qing emperor'],
  ],
  'us-civil-war-emancipation': [
    ['Abraham Lincoln', 'President of the United States'],
    ['Robert E. Lee', 'Confederate general'],
  ],
  'meiji-restoration-japan-1868': [
    ['Emperor Meiji', 'Emperor restored to power'],
    ['Tokugawa Yoshinobu', 'Last Tokugawa shogun'],
  ],
  'suez-scramble-for-africa-panama': [
    ['Leopold II of Belgium', 'Ruler of the Congo Free State'],
    ["Isma'il Pasha", 'Khedive of Egypt'],
  ],
  'world-war-i-1914-flu': [
    ['Archduke Franz Ferdinand', 'Heir killed at Sarajevo'],
    ['Wilhelm II', 'Grandson of Queen Victoria'],
    ['Nicholas II', 'Tsar of Russia'],
    ['George V', 'Grandson of Queen Victoria'],
  ],
  'india-independence-decolonization-1947': [
    ['Mahatma Gandhi', 'Independence leader'],
    ['Jawaharlal Nehru', 'First prime minister of India'],
  ],
  'civil-rights-apartheid-human-rights': [
    ['Martin Luther King Jr.', 'Civil rights leader'],
    ['Nelson Mandela', 'President of South Africa'],
  ],
  'ussr-october-revolution-civil-war-1917': [
    ['Nicholas II', 'Last tsar of Russia'],
    ['Vladimir Lenin', 'Bolshevik leader'],
  ],
  'computing-turing-colossus-eniac-transistor-1936': [
    ['Alan Turing', 'Author of the universal machine'],
  ],
};

/** People to offer on a chapter page. Empty for chapters without a family tree to show. */
export const getChapterLineageFigures = (chapterId: string): LineageFigure[] =>
  (CHAPTER_FIGURES[chapterId] ?? []).map(([name, role]) => ({
    qid: FIGURE_QIDS[name],
    name,
    role,
  }));

/* -------------------------------------------------------------------------- */
/* Globe overlay                                                              */
/* -------------------------------------------------------------------------- */

export const GENERATION_META: Record<number, { label: string; color: string }> = {
  [-1]: { label: 'Children', color: '#34D399' },
  0: { label: 'Focal person', color: '#F4C430' },
  1: { label: 'Parents', color: '#5CE1E6' },
  2: { label: 'Grandparents', color: '#A5B4FC' },
  3: { label: 'Great-grandparents', color: '#FB923C' },
};
export const SPOUSE_COLOR = '#FDE9A9';

export const generationColor = (graph: LineageGraph, person: LineagePersonNode) =>
  person.generation === 0 && person.qid !== graph.rootQid
    ? SPOUSE_COLOR
    : (GENERATION_META[person.generation] ?? GENERATION_META[3]).color;

type Vector = [number, number, number];
type LngLat = [number, number];

const EARTH_RADIUS_KM = 6371;
const RADIANS = Math.PI / 180;

const toVector = ([lng, lat]: LngLat): Vector => [
  Math.cos(lat * RADIANS) * Math.cos(lng * RADIANS),
  Math.cos(lat * RADIANS) * Math.sin(lng * RADIANS),
  Math.sin(lat * RADIANS),
];
const normalize = (v: Vector): Vector => {
  const length = Math.hypot(...v) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
};
const toLngLat = ([x, y, z]: Vector): LngLat => [
  Math.atan2(y, x) / RADIANS,
  Math.atan2(z, Math.hypot(x, y)) / RADIANS,
];
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** Radians between two unit vectors. `atan2` stays exact for towns a few kilometers apart. */
const angleBetween = (a: Vector, b: Vector) =>
  Math.atan2(Math.hypot(...cross(a, b)), a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
const distanceKm = (a: LngLat, b: LngLat) =>
  angleBetween(toVector(a), toVector(b)) * EARTH_RADIUS_KM;

/** Lets longitudes run past ±180, as the other overlays do, so nothing crosses the whole map. */
const unwrap = (points: LngLat[], start = points[0][0]): LngLat[] => {
  let previous = start;
  return points.map(([lng, lat]) => {
    previous = lng + Math.round((previous - lng) / 360) * 360;
    return [previous, lat];
  });
};
const roundPoint = ([lng, lat]: LngLat): LngLat => [
  Math.round(lng * 1e4) / 1e4,
  Math.round(lat * 1e4) / 1e4,
];

function circle(center: LngLat, radiusKm: number): LngLat[] {
  const c = toVector(center);
  const east = normalize(cross([0, 0, 1], c));
  const north = cross(c, east);
  const radius = radiusKm / EARTH_RADIUS_KM;
  const ring = Array.from({ length: 49 }, (_, i) => {
    const turn = (i / 48) * 2 * Math.PI;
    const [e, n] = [Math.cos(turn) * Math.sin(radius), Math.sin(turn) * Math.sin(radius)];
    return toLngLat(
      c.map((v, axis) => v * Math.cos(radius) + east[axis] * e + north[axis] * n) as Vector
    );
  });
  const points = unwrap(ring, center[0]).map(roundPoint);
  points[48] = points[0];
  return points;
}

/**
 * A great circle bowed to its right-hand side. The bow keeps short hops from looking straight,
 * and separates two arcs that join the same towns in opposite directions.
 */
function arc(from: LngLat, to: LngLat): LngLat[] {
  const [a, b] = [toVector(from), toVector(to)];
  const angle = angleBetween(a, b);
  const side = normalize(cross(b, a));
  const steps = Math.min(96, Math.max(24, Math.round(angle / RADIANS) * 2));
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const [wa, wb] = [Math.sin((1 - t) * angle), Math.sin(t * angle)];
    const bow = Math.sin(Math.PI * t) * Math.min(angle, 0.6) * 0.16 * Math.sin(angle);
    return toLngLat(
      normalize(a.map((v, axis) => v * wa + b[axis] * wb + side[axis] * bow) as Vector)
    );
  });
  return unwrap(points, from[0]).map(roundPoint);
}

interface BirthCluster {
  center: LngLat;
  place: string;
  people: LineagePersonNode[];
}

export interface LineageOverlay {
  geojson: CustomOverlayGeoJSON;
  flyTarget: { lng: number; lat: number; zoom: number } | null;
  summaryLabel: string;
}

/**
 * Draws one circle and one label per birthplace, and an arc from each parent's birthplace to the
 * child's. When a birthplace in between is unknown, a dashed arc skips that generation. The first
 * polygons and labels belong to the focal person, so they win when labels collide.
 */
export function buildWikidataLineageGeoJSON(graph: LineageGraph): LineageOverlay {
  const { nodes, rootQid } = graph;
  const root = nodes[rootQid];
  const people = Object.values(nodes).sort(
    (a, b) =>
      Number(b.qid === rootQid) - Number(a.qid === rootQid) ||
      Math.abs(a.generation) - Math.abs(b.generation)
  );
  const placed = people.filter((p) => p.birthCoord);
  const empty: CustomOverlayGeoJSON = {
    polygons: { type: 'FeatureCollection', features: [] },
    lines: { type: 'FeatureCollection', features: [] },
    labels: { type: 'FeatureCollection', features: [] },
  };
  if (!root || placed.length === 0) {
    return {
      geojson: empty,
      flyTarget: null,
      summaryLabel: `${root?.name ?? 'This family'}: no recorded birthplaces to map`,
    };
  }

  // A spouse from another continent shouldn't shrink the rest of the family to a dot.
  const relatives = placed.filter((p) => p.qid === rootQid || p.generation !== 0);
  const framed = relatives.length > 0 ? relatives : placed;
  const middle = toLngLat(
    normalize(
      framed.reduce<Vector>(
        (sum, p) => toVector(p.birthCoord!).map((v, axis) => v + sum[axis]) as Vector,
        [0, 0, 0]
      )
    )
  );
  const reachKm = Math.max(...framed.map((p) => distanceKm(middle, p.birthCoord!)));
  const radiusKm = Math.min(75, Math.max(5, reachKm * 0.03));

  const clusters: BirthCluster[] = [];
  const clusterOf = new Map<string, BirthCluster>();
  for (const person of placed) {
    let cluster = clusters.find((c) => distanceKm(c.center, person.birthCoord!) < radiusKm * 1.5);
    if (!cluster) {
      cluster = { center: person.birthCoord!, place: person.birthPlace ?? '', people: [] };
      clusters.push(cluster);
    }
    cluster.people.push(person);
    clusterOf.set(person.qid, cluster);
  }

  const polygons = clusters.map<Feature<Polygon>>((cluster) => ({
    type: 'Feature',
    properties: {
      name: cluster.place,
      people: cluster.people.map((p) => p.name).join(', '),
      generation: cluster.people[0].generation,
      color: generationColor(graph, cluster.people[0]),
      opacity: cluster.people[0].qid === rootQid ? 0.42 : 0.28,
    },
    geometry: { type: 'Polygon', coordinates: [circle(cluster.center, radiusKm)] },
  }));

  const labels = clusters.map<Feature<Point>>((cluster) => {
    const [first, second] = cluster.people;
    const extra = cluster.people.length - 2;
    const names = [first.name, second?.name].filter(Boolean).join(' · ');
    return {
      type: 'Feature',
      properties: {
        label: `${names}${extra > 0 ? ` +${extra}` : ''}\n${cluster.place}`,
        color: generationColor(graph, first),
        size: first.qid === rootQid ? 14 : 11.5,
        qid: first.qid,
      },
      geometry: {
        type: 'Point',
        coordinates: roundPoint([
          cluster.center[0],
          cluster.center[1] - (radiusKm * 1.9) / (EARTH_RADIUS_KM * RADIANS),
        ]),
      },
    };
  });

  const lines = new Map<string, Feature<LineString>>();
  const connect = (child: LineagePersonNode, below: LineagePersonNode, seen: Set<string>) => {
    for (const qid of [below.fatherQid, below.motherQid]) {
      const parent = qid ? nodes[qid] : undefined;
      if (!parent || seen.has(parent.qid)) continue;
      const from = clusterOf.get(parent.qid);
      const to = clusterOf.get(child.qid)!;
      if (!from) {
        connect(child, parent, new Set([...seen, parent.qid]));
        continue;
      }
      const key = `${clusters.indexOf(from)}>${clusters.indexOf(to)}`;
      if (from === to || lines.has(key)) continue;
      lines.set(key, {
        type: 'Feature',
        properties: {
          label: `${parent.name} → ${child.name}`,
          color: generationColor(graph, parent),
          width: child.qid === rootQid ? 3 : 2.1,
          opacity: 0.92,
          dashed: below !== child,
        },
        geometry: { type: 'LineString', coordinates: arc(from.center, to.center) },
      });
    }
  };
  for (const person of placed) connect(person, person, new Set([person.qid]));

  // Fits the family into about 320 px, the width a phone has left beside its margins.
  const spanDegrees = Math.max(0.5, (reachKm * 2.3) / (EARTH_RADIUS_KM * RADIANS));
  const zoom = Math.log2((360 * 320) / (512 * spanDegrees));
  const missing = people.length - placed.length;
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return {
    geojson: {
      polygons: { type: 'FeatureCollection', features: polygons },
      lines: { type: 'FeatureCollection', features: [...lines.values()] },
      labels: { type: 'FeatureCollection', features: labels },
    },
    flyTarget: {
      lng: roundPoint(middle)[0],
      lat: roundPoint(middle)[1],
      zoom: Math.round(Math.min(7.5, Math.max(1.6, zoom)) * 10) / 10,
    },
    summaryLabel: `${root.name}: ${count(placed.length, 'person', 'people')} born in ${count(
      clusters.length,
      'place',
      'places'
    )}${missing > 0 ? ` · ${missing} without a recorded birthplace` : ''}`,
  };
}
