import type {
  Feature,
  FeatureCollection,
  LineString,
  Point,
  Polygon,
} from 'geojson';
import type { WikiLinkRef } from './timelineData';

/**
 * Human genealogy, ancient DNA, and migration data for GenealogyExplorerModal
 * and the globe overlay.
 *
 * Conventions
 * - Deep dates use "years ago". Dates after about 10,000 BCE use BCE and CE.
 * - Percentages are the published averages of the cited samples, not of whole
 *   nations. They describe groups of volunteers, never what one person "is".
 * - Haplogroups trace one paternal (Y-DNA) or one maternal (mtDNA) line. They
 *   don't measure overall ancestry and don't define a people.
 * - Longitudes run past ±180 where a path crosses the antimeridian, like the
 *   Pacific routes in timelineData.
 */

export type LngLat = [lng: number, lat: number];

export interface Citation {
  label: string;
  doi: string;
}

export interface FlyTarget {
  lng: number;
  lat: number;
  zoom: number;
}

export interface FossilSite {
  name: string;
  place: string;
  dateLabel: string;
  note: string;
  lng: number;
  lat: number;
  wikiSlug: string;
}

export interface HomininSpecies {
  /** Also a valid `activeRouteId` for buildGenealogyMigrationGeoJSON. */
  id: string;
  name: string;
  nickname: string;
  dateLabel: string;
  /** Thousands of years ago, for the comparison timeline. */
  startKa: number;
  endKa: number;
  color: string;
  rangeLabel: string;
  summary: string;
  dnaHeadline: string;
  dnaDetail: string;
  keyFacts: string[];
  /** Open questions, shown next to the claim they qualify. */
  debate?: string;
  sites: FossilSite[];
  /** Approximate known range, drawn as unclosed outer rings. */
  range: LngLat[][];
  flyTarget: FlyTarget;
  wikiLinks: WikiLinkRef[];
  citations: Citation[];
}

export type CorridorDomain = 'overland' | 'maritime';

export interface MigrationCorridor {
  id: string;
  label: string;
  domain: CorridorDomain;
  coordinates: LngLat[];
}

export type MigrationEra = 'deep' | 'peopling' | 'farming' | 'historical';

export interface HumanMigrationRoute {
  id: string;
  name: string;
  era: MigrationEra;
  dateLabel: string;
  /** Approximate start and end years. Negative means BCE. */
  startYear: number;
  endYear: number;
  color: string;
  summary: string;
  legacy: string;
  debate?: string;
  yDna: string[];
  mtDna: string[];
  corridors: MigrationCorridor[];
  sites: FossilSite[];
  flyTarget: FlyTarget;
  wikiLinks: WikiLinkRef[];
  citations: Citation[];
}

export interface IberianAncestralLayer {
  id: string;
  order: number;
  name: string;
  period: string;
  color: string;
  /** Published or modeled range for present-day Iberians, in percent. */
  lowPct: number | null;
  highPct: number | null;
  shareLabel: string;
  confidence: 'high' | 'medium' | 'low';
  /** What the percentage measures, so the bars aren't read as one total. */
  measure: string;
  summary: string;
  geography: string;
  haplogroups: string[];
  relatedRouteId: string | null;
  wikiLinks: WikiLinkRef[];
  citations: Citation[];
}

export type AncestryKey = 'european' | 'indigenous' | 'african' | 'asian';

export interface AdmixtureSample {
  label: string;
  /** Percentages as published. Rounding can move the total by a point or two. */
  shares: Partial<Record<AncestryKey, number>>;
  source: Citation;
}

export interface AmericasAdmixtureProfile {
  id: string;
  name: string;
  subtitle: string;
  color: string;
  samples: AdmixtureSample[];
  narrative: string[];
  foundingPeoples: string[];
  highlight: string;
  flyTarget: FlyTarget;
  relatedRouteId: string | null;
  wikiLinks: WikiLinkRef[];
  citations: Citation[];
}

export interface GeneticPrinciple {
  id: string;
  stat: string;
  title: string;
  body: string;
  wikiLinks: WikiLinkRef[];
  citations: Citation[];
}

export interface RegionalAncestry {
  id: string;
  name: string;
  color: string;
  summary: string;
  threads: string[];
  wikiLinks: WikiLinkRef[];
}

export interface AdaptiveTrait {
  id: string;
  gene: string;
  title: string;
  body: string;
  wikiLinks: WikiLinkRef[];
  citations: Citation[];
}

export type ArchaicSource = 'neanderthal' | 'denisovan' | 'desert';

export interface VariantFrequency {
  label: string;
  /** Published frequency in percent. Equal values mean one estimate, not a range. */
  lowPct: number;
  highPct: number;
}

/** DNA from Neanderthals or Denisovans that living people carry, or lack. */
export interface ArchaicIntrogressedGene {
  id: string;
  gene: string;
  title: string;
  source: ArchaicSource;
  carriers: string;
  color: string;
  headline: string;
  summary: string;
  keyFacts: string[];
  frequencies: VariantFrequency[];
  /** What the frequencies measure and which study they come from. */
  frequencyNote: string | null;
  /** Limits of the evidence, shown next to the claim they qualify. */
  debate: string;
  relatedHomininId: string;
  wikiLinks: WikiLinkRef[];
  citations: Citation[];
}

export interface DiasporaDestination {
  place: string;
  detail: string;
  wikiSlug: string;
}

export interface IberianRegionalProfile {
  id: string;
  name: string;
  subtitle: string;
  color: string;
  headline: string;
  /** What the headline measures, and in whom. */
  measure: string;
  summary: string;
  keyFacts: string[];
  americasLink: string;
  destinations: DiasporaDestination[];
  debate: string;
  haplogroups: string[];
  /** Rough outer rings for the locator map, which clips them to the coastline. */
  area: LngLat[][];
  labelAt: LngLat;
  relatedRouteId: string | null;
  wikiLinks: WikiLinkRef[];
  citations: Citation[];
}

/**
 * Maternal (mtDNA) and paternal (Y-DNA) lineages for one place. The people
 * sampled differ from the people behind the genome-wide bars, so each side keeps
 * its own label and source.
 */
export interface AmericasLineageRecord {
  profileId: string;
  /** Applies only to this AdmixtureSample label. Omitted when it fits the profile. */
  sampleLabel?: string;
  maternal: AdmixtureSample | null;
  paternal: AdmixtureSample | null;
  /** What the unlabeled part of a bar holds, when a study didn't break it down. */
  maternalGap?: string;
  paternalGap?: string;
  summary: string;
  /** Studies that support the summary but have no bar. */
  summarySources?: Citation[];
}

const w = (title: string, slug?: string): WikiLinkRef => ({
  title,
  slug: slug ?? title.replace(/ /g, '_'),
});

const cite = (label: string, doi: string): Citation => ({ label, doi });

const CITE = {
  olalde2019: cite('Olalde et al., Science 2019', '10.1126/science.aav4040'),
  bycroft2019: cite('Bycroft et al., Nature Communications 2019', '10.1038/s41467-018-08272-w'),
  carrion2026: cite('Carrión et al., Cell 2026', '10.1016/j.cell.2026.09.052'),
  adams2008: cite('Adams et al., AJHG 2008', '10.1016/j.ajhg.2008.11.007'),
  soleMorata2017: cite('Solé-Morata et al., Scientific Reports 2017', '10.1038/s41598-017-07710-x'),
  haak2015: cite('Haak et al., Nature 2015', '10.1038/nature14317'),
  olalde2018: cite('Olalde et al., Nature 2018', '10.1038/nature25738'),
  olalde2014: cite('Olalde et al., Nature 2014', '10.1038/nature12960'),
  posth2023: cite('Posth et al., Nature 2023', '10.1038/s41586-023-05726-0'),
  hofmanova2016: cite('Hofmanová et al., PNAS 2016', '10.1073/pnas.1523951113'),
  feldman2019: cite('Feldman et al., Nature Communications 2019', '10.1038/s41467-019-09209-7'),
  brace2019: cite('Brace et al., Nature Ecology & Evolution 2019', '10.1038/s41559-019-0871-9'),
  meyer2016: cite('Meyer et al., Nature 2016', '10.1038/nature17405'),
  prufer2017: cite('Prüfer et al., Science 2017', '10.1126/science.aao1887'),
  green2010: cite('Green et al., Science 2010', '10.1126/science.1188021'),
  chen2020: cite('Chen et al., Cell 2020', '10.1016/j.cell.2020.01.012'),
  sumer2025: cite('Sümer et al., Nature 2025', '10.1038/s41586-024-08420-x'),
  sankararaman2014: cite('Sankararaman et al., Nature 2014', '10.1038/nature12961'),
  higham2014: cite('Higham et al., Nature 2014', '10.1038/nature13621'),
  slon2018: cite('Slon et al., Nature 2018', '10.1038/s41586-018-0455-x'),
  chen2019: cite('Chen et al., Nature 2019', '10.1038/s41586-019-1139-x'),
  huerta2014: cite('Huerta-Sánchez et al., Nature 2014', '10.1038/nature13408'),
  fu2025: cite('Fu et al., Cell 2025', '10.1016/j.cell.2025.05.040'),
  larena2021: cite('Larena et al., Current Biology 2021', '10.1016/j.cub.2021.07.022'),
  rizal2020: cite('Rizal et al., Nature 2020', '10.1038/s41586-019-1863-2'),
  sutikna2016: cite('Sutikna et al., Nature 2016', '10.1038/nature17179'),
  detroit2019: cite('Détroit et al., Nature 2019', '10.1038/s41586-019-1067-9'),
  berger2015: cite('Berger et al., eLife 2015', '10.7554/eLife.09560'),
  durvasula2020: cite('Durvasula & Sankararaman, Science Advances 2020', '10.1126/sciadv.aax5097'),
  ragsdale2023: cite('Ragsdale et al., Nature 2023', '10.1038/s41586-023-06055-y'),
  schlebusch2017: cite('Schlebusch et al., Science 2017', '10.1126/science.aao6266'),
  tishkoff2009: cite('Tishkoff et al., Science 2009', '10.1126/science.1172257'),
  bergstrom2020: cite('Bergström et al., Science 2020', '10.1126/science.aay5012'),
  clarkson2017: cite('Clarkson et al., Nature 2017', '10.1038/nature22968'),
  raghavan2014: cite('Raghavan et al., Nature 2014', '10.1038/nature12736'),
  raghavanArctic2014: cite('Raghavan et al., Science 2014', '10.1126/science.1255832'),
  flegontov2019: cite('Flegontov et al., Nature 2019', '10.1038/s41586-019-1251-y'),
  narasimhan2019: cite('Narasimhan et al., Science 2019', '10.1126/science.aat7487'),
  reich2009: cite('Reich et al., Nature 2009', '10.1038/nature08365'),
  yang2020: cite('Yang et al., Science 2020', '10.1126/science.aba0909'),
  skoglund2016: cite('Skoglund et al., Nature 2016', '10.1038/nature19844'),
  ioannidis2020: cite('Ioannidis et al., Nature 2020', '10.1038/s41586-020-2487-2'),
  fortesLima2024: cite('Fortes-Lima et al., Nature 2024', '10.1038/s41586-023-06770-6'),
  bennett2021: cite('Bennett et al., Science 2021', '10.1126/science.abg7586'),
  morenoMayar2018: cite('Moreno-Mayar et al., Science 2018', '10.1126/science.aav2621'),
  fernandes2021: cite('Fernandes et al., Nature 2021', '10.1038/s41586-020-03053-2'),
  chacon2018: cite('Chacón-Duque et al., Nature Communications 2018', '10.1038/s41467-018-07748-z'),
  velez2012: cite('Velez et al., Human Genetics 2012', '10.1007/s00439-011-1072-z'),
  sutton2006: cite('Sutton et al., Annals of Human Biology 2006', '10.1080/03014460500475870'),
  bedford2012: cite('Bedford, EJHG 2012', '10.1038/ejhg.2011.200'),
  silvaZolezzi2009: cite('Silva-Zolezzi et al., PNAS 2009', '10.1073/pnas.0903045106'),
  ziyatdinov2023: cite('Ziyatdinov et al., Nature 2023', '10.1038/s41586-023-06595-3'),
  ruizLinares2014: cite('Ruiz-Linares et al., PLOS Genetics 2014', '10.1371/journal.pgen.1004572'),
  healy2017: cite('Healy et al., PLOS ONE 2017', '10.1371/journal.pone.0185503'),
  klimentidis2009: cite('Klimentidis et al., AJPA 2009', '10.1002/ajpa.20945'),
  via2011: cite('Via et al., PLOS ONE 2011', '10.1371/journal.pone.0016513'),
  marcheco2014: cite('Marcheco-Teruel et al., PLOS Genetics 2014', '10.1371/journal.pgen.1004488'),
  dAtanasio2020: cite('D’Atanasio et al., Genome Biology and Evolution 2020', '10.1093/gbe/evaa176'),
  martinezCruzado2005: cite('Martínez-Cruzado et al., AJPA 2005', '10.1002/ajpa.20108'),
  morenoEstrada2013: cite('Moreno-Estrada et al., PLOS Genetics 2013', '10.1371/journal.pgen.1003925'),
  homburger2015: cite('Homburger et al., PLOS Genetics 2015', '10.1371/journal.pgen.1005602'),
  norris2018: cite('Norris et al., BMC Genomics 2018', '10.1186/s12864-018-5195-7'),
  salzanoSans2014: cite('Salzano & Sans, Genetics and Molecular Biology 2014', '10.1590/s1415-47572014000200003'),
  harris2018: cite('Harris et al., PNAS 2018', '10.1073/pnas.1720798115'),
  heinz2013: cite('Heinz et al., FSI: Genetics 2013', '10.1016/j.fsigen.2013.05.012'),
  eyheramendy2015: cite('Eyheramendy et al., Nature Communications 2015', '10.1038/ncomms7472'),
  avena2012: cite('Avena et al., PLOS ONE 2012', '10.1371/journal.pone.0034695'),
  pena2011: cite('Pena et al., PLOS ONE 2011', '10.1371/journal.pone.0017063'),
  nunes2025: cite('Nunes et al., Science 2025', '10.1126/science.adl3564'),
  wang2008: cite('Wang et al., PLOS Genetics 2008', '10.1371/journal.pgen.1000037'),
  lewontin50: cite('Edge et al., Phil. Trans. R. Soc. B 2022', '10.1098/rstb.2020.0405'),
  rosenberg2002: cite('Rosenberg et al., Science 2002', '10.1126/science.1078311'),
  lamason2005: cite('Lamason et al., Science 2005', '10.1126/science.1116238'),
  jablonski2000: cite('Jablonski & Chaplin, J. Human Evolution 2000', '10.1006/jhev.2000.0403'),
  evershed2022: cite('Evershed et al., Nature 2022', '10.1038/s41586-022-05010-7'),
  piel2010: cite('Piel et al., Nature Communications 2010', '10.1038/ncomms1104'),
  zeberg2020: cite('Zeberg & Pääbo, Nature 2020', '10.1038/s41586-020-2818-3'),
  yi2010: cite('Yi et al., Science 2010', '10.1126/science.1190371'),
  dannemann2016: cite('Dannemann et al., AJHG 2016', '10.1016/j.ajhg.2015.11.015'),
  sams2016: cite('Sams et al., Genome Biology 2016', '10.1186/s13059-016-1098-6'),
  zhou2021: cite('Zhou et al., Nature Medicine 2021', '10.1038/s41591-021-01281-1'),
  deschamps2016: cite('Deschamps et al., AJHG 2016', '10.1016/j.ajhg.2015.11.014'),
  dannemannKelso2017: cite('Dannemann & Kelso, AJHG 2017', '10.1016/j.ajhg.2017.09.010'),
  vernot2014: cite('Vernot & Akey, Science 2014', '10.1126/science.1245938'),
  vernot2016: cite('Vernot et al., Science 2016', '10.1126/science.aad9416'),
  sankararaman2016: cite('Sankararaman et al., Current Biology 2016', '10.1016/j.cub.2016.03.037'),
  reilly2022: cite('Reilly et al., Current Biology 2022', '10.1016/j.cub.2022.08.027'),
  racimo2017: cite('Racimo et al., Molecular Biology and Evolution 2017', '10.1093/molbev/msw283'),
  sigma2014: cite('SIGMA Type 2 Diabetes Consortium, Nature 2014', '10.1038/nature12828'),
  atkinson2018: cite('Atkinson et al., Cell 2018', '10.1016/j.cell.2018.06.048'),
  rodriguezVarela2017: cite('Rodríguez-Varela et al., Current Biology 2017', '10.1016/j.cub.2017.09.059'),
  serrano2023: cite('Serrano et al., Nature Communications 2023', '10.1038/s41467-023-40198-w'),
  fregel2009: cite('Fregel et al., BMC Evolutionary Biology 2009', '10.1186/1471-2148-9-181'),
  fregel2015: cite('Fregel et al., EJHG 2015', '10.1038/ejhg.2014.251'),
  garciaOlivares2023: cite('García-Olivares et al., iScience 2023', '10.1016/j.isci.2022.105907'),
  boydBowman1956: cite('Boyd-Bowman, PMLA 1956', '10.2307/460533'),
  boydBowman1976: cite('Boyd-Bowman, Hispanic American Historical Review 1976', '10.1215/00182168-56.4.580'),
  bryc2010: cite('Bryc et al., PNAS 2010', '10.1073/pnas.0914618107'),
  mathias2016: cite('Mathias et al., Nature Communications 2016', '10.1038/ncomms12522'),
  mendizabal2008: cite('Mendizabal et al., BMC Evolutionary Biology 2008', '10.1186/1471-2148-8-213'),
  vilar2014: cite('Vilar et al., AJPA 2014', '10.1002/ajpa.22569'),
  bodner2021: cite('Bodner et al., Genes 2021', '10.3390/genes12091453'),
  martinezCortes2012: cite('Martínez-Cortés et al., J. Human Genetics 2012', '10.1038/jhg.2012.67'),
  merriwether1997: cite('Merriwether et al., AJPA 1997', '10.1002/(sici)1096-8644(199702)102:2<153::aid-ajpa1>3.0.co;2-#'),
  carvajal2000: cite('Carvajal-Carmona et al., AJHG 2000', '10.1016/s0002-9297(07)62956-5'),
  conley2017: cite('Conley et al., G3 2017', '10.1534/g3.117.1118'),
  gomezCarballa2012: cite('Gómez-Carballa et al., AJPA 2012', '10.1002/ajpa.21629'),
  castroGuerra2011: cite('Castro de Guerra et al., Human Biology 2011', '10.3378/027.083.0302'),
  martinez2007: cite('Martínez et al., Human Biology 2007', '10.1353/hub.2007.0032'),
  corach2010: cite('Corach et al., Annals of Human Genetics 2010', '10.1111/j.1469-1809.2009.00556.x'),
  vieiraMachado2016: cite('Vieira-Machado et al., Genetics and Molecular Biology 2016', '10.1590/1678-4685-gmb-2015-0273'),
  alvesSilva2000: cite('Alves-Silva et al., AJHG 2000', '10.1086/303004'),
  carvalhoSilva2001: cite('Carvalho-Silva et al., AJHG 2001', '10.1086/316931'),
} satisfies Record<string, Citation>;

export const ANCESTRY_META: Record<AncestryKey, { label: string; color: string }> = {
  european: { label: 'European', color: '#F4C430' },
  indigenous: { label: 'Indigenous American', color: '#FF7B39' },
  african: { label: 'African', color: '#34D399' },
  asian: { label: 'East Asian', color: '#A78BFA' },
};

export const ARCHAIC_SOURCE_META: Record<ArchaicSource, { label: string; color: string }> = {
  neanderthal: { label: 'From Neanderthals', color: '#5CE1E6' },
  denisovan: { label: 'From Denisovans or a close relative', color: '#A78BFA' },
  desert: { label: 'Where archaic DNA is missing', color: '#94A3B8' },
};

export const MIGRATION_ERA_META: Record<MigrationEra, { label: string; color: string }> = {
  deep: { label: 'Deep origins', color: '#F4C430' },
  peopling: { label: 'First peopling', color: '#5CE1E6' },
  farming: { label: 'Farmers, herders & sailors', color: '#34D399' },
  historical: { label: 'Historical migrations', color: '#FF7B39' },
};

/* ============================================================================
 * TAB 1. ARCHAIC HOMININS & INTERBREEDING
 * ========================================================================== */

export const HOMININ_SPECIES: HomininSpecies[] = [
  {
    id: 'hominin-sapiens',
    name: 'Homo sapiens',
    nickname: 'Modern humans',
    dateLabel: 'About 300,000 years ago to today',
    startKa: 300,
    endKa: 0,
    color: '#F4C430',
    rangeLabel: 'Early range: Africa. Now worldwide.',
    summary:
      'Our species took shape across Africa, not in one birthplace. Fossils from Morocco, South Africa, and Ethiopia show modern faces, braincases, and tools appearing at different times and places in populations that kept exchanging genes.',
    dnaHeadline: 'Everyone alive shares African ancestors',
    dnaDetail:
      'The deepest split among living people, between the ancestors of southern African Khoe-San groups and everyone else, is estimated at 350,000–260,000 years ago. All mitochondrial lines meet in one woman, and all Y chromosomes meet in one man, who both lived in Africa. They were not a couple and not the only people alive.',
    keyFacts: [
      'Jebel Irhoud, Morocco: skulls dated to about 300,000 years ago with modern faces and long, archaic braincases.',
      'Florisbad, South Africa: a partial skull dated to about 259,000 years ago.',
      'Omo Kibish, Ethiopia: fossils at least 233,000 years old with a globular braincase.',
      'Earlier dispersals reached Israel by about 180,000 years ago, but almost all non-African ancestry comes from a later one, after 70,000 years ago.',
    ],
    debate:
      'Researchers still argue over how connected the early African populations were, and which fossils count as Homo sapiens.',
    sites: [
      { name: 'Jebel Irhoud', place: 'Morocco', dateLabel: 'About 300,000 years ago', note: 'Earliest known Homo sapiens fossils', lng: -8.87, lat: 31.85, wikiSlug: 'Jebel_Irhoud' },
      { name: 'Florisbad', place: 'South Africa', dateLabel: 'About 259,000 years ago', note: 'Early modern or transitional skull', lng: 26.07, lat: -28.77, wikiSlug: 'Florisbad_Skull' },
      { name: 'Omo Kibish', place: 'Ethiopia', dateLabel: 'At least 233,000 years ago', note: 'Oldest widely accepted modern anatomy in East Africa', lng: 35.98, lat: 5.4, wikiSlug: 'Omo_remains' },
      { name: 'Herto', place: 'Ethiopia', dateLabel: 'About 160,000 years ago', note: 'Skulls that people cut and polished after death', lng: 40.55, lat: 10.25, wikiSlug: 'Herto_Man' },
    ],
    range: [
      [[-17, 14.5], [-13, 27], [-9.5, 31], [-5.5, 35.2], [10, 36.8], [20, 31.5], [32, 31], [36.5, 22], [43, 11.8], [50.8, 11.5], [41, -2], [40, -14], [33, -27], [26, -33.8], [18.5, -34], [12.5, -17], [13.5, -6], [9.2, 4.5], [-8, 4.8]],
    ],
    flyTarget: { lng: 15, lat: 6, zoom: 2.4 },
    wikiLinks: [
      w('Human evolution'),
      w('Early modern human'),
      w('Recent African origin of modern humans'),
      w('Mitochondrial Eve'),
      w('Y-chromosomal Adam'),
      w('Jebel Irhoud'),
      w('Omo remains'),
      w('Khoisan'),
    ],
    citations: [CITE.schlebusch2017, CITE.ragsdale2023],
  },
  {
    id: 'hominin-neanderthal',
    name: 'Homo neanderthalensis',
    nickname: 'Neanderthals',
    dateLabel: 'About 430,000 to 40,000 years ago',
    startKa: 430,
    endKa: 40,
    color: '#5CE1E6',
    rangeLabel: 'Iberia to the Altai Mountains',
    summary:
      'Neanderthals lived across Europe and western Asia for almost 400,000 years. They hunted large game, controlled fire, cared for injured companions, and in some places buried their dead. Spain holds both the oldest Neanderthal DNA and some of the last places they lived.',
    dnaHeadline: '1.5–2.4% of the genome in people with Eurasian ancestry',
    dnaDetail:
      'Almost everyone alive carries some Neanderthal DNA. People with European, Asian, Oceanian, or Indigenous American ancestry carry about 2%. African genomes carry less, mostly brought back by later migrations from Eurasia. The main mixing happened 50,000–45,000 years ago. Together, living people preserve a large part of the Neanderthal genome in scattered pieces.',
    keyFacts: [
      'Sima de los Huesos, Atapuerca (Burgos, Spain): nuclear DNA about 430,000 years old, the oldest recovered from any hominin, places these people on the early Neanderthal line.',
      'El Sidrón Cave (Asturias, Spain): 13 individuals, likely one family group. Their DNA suggests that women moved between bands.',
      'Immune genes: inherited variants affect how we detect viruses and bacteria, including Toll-like receptors.',
      'Skin and hair: Neanderthal DNA is common near genes for keratin, the protein that toughens skin, hair, and nails.',
      'Body clock: some inherited variants are associated with being a morning person.',
      'Not all of it helps. One inherited segment on chromosome 3 raises the risk of severe COVID-19.',
    ],
    debate:
      'Gorham’s Cave in Gibraltar has been dated as late as 28,000 years ago. Improved radiocarbon work puts the end of the Neanderthals near 40,000 years ago across Europe, so a late southern Iberian refuge remains disputed.',
    sites: [
      { name: 'Sima de los Huesos', place: 'Atapuerca, Burgos, Spain', dateLabel: 'About 430,000 years ago', note: 'Oldest hominin nuclear DNA', lng: -3.52, lat: 42.35, wikiSlug: 'Sima_de_los_Huesos_hominins' },
      { name: 'El Sidrón Cave', place: 'Asturias, Spain', dateLabel: 'About 49,000 years ago', note: 'Likely family group of 13', lng: -5.33, lat: 43.39, wikiSlug: 'Sidrón_Cave' },
      { name: 'Gorham’s Cave', place: 'Gibraltar', dateLabel: 'Late dates disputed', note: 'Possible final refuge', lng: -5.34, lat: 36.12, wikiSlug: "Gorham's_Cave" },
      { name: 'Feldhofer Grotto', place: 'Neander Valley, Germany', dateLabel: 'About 40,000 years ago', note: 'The 1856 find that named the species', lng: 6.94, lat: 51.23, wikiSlug: 'Neanderthal_1' },
      { name: 'Krapina', place: 'Croatia', dateLabel: 'About 130,000 years ago', note: 'Remains of dozens of people', lng: 15.86, lat: 46.16, wikiSlug: 'Krapina_Neanderthal_site' },
      { name: 'Vindija Cave', place: 'Croatia', dateLabel: 'About 50,000 years ago', note: 'High-coverage genome of a woman', lng: 16.07, lat: 46.3, wikiSlug: 'Vindija_Cave' },
      { name: 'Shanidar Cave', place: 'Kurdistan Region, Iraq', dateLabel: 'About 50,000 years ago', note: 'Evidence of care for a disabled man', lng: 44.22, lat: 36.8, wikiSlug: 'Shanidar_Cave' },
    ],
    range: [
      [[-9.4, 43], [-9.2, 37.2], [-5.4, 36], [2, 41], [9, 41.5], [16, 37.8], [23, 36.6], [28, 36.8], [35, 31.5], [44, 33.5], [52, 36.5], [66, 38.2], [76, 45], [86, 50], [84, 53], [62, 53.5], [46, 52.5], [30, 52.5], [14, 53.2], [4, 52], [-1, 51.8], [-5, 50.2], [-2, 47.5], [-1.6, 43.6]],
    ],
    flyTarget: { lng: 16, lat: 44, zoom: 3 },
    wikiLinks: [
      w('Neanderthal'),
      w('Neanderthal genetics'),
      w('Neanderthal extinction'),
      w('Interbreeding between archaic and modern humans'),
      w('Archaeological site of Atapuerca'),
      w('Sima de los Huesos hominins'),
      w('El Sidrón Cave', 'Sidrón_Cave'),
      w('Gorham’s Cave', "Gorham's_Cave"),
      w('Neanderthals in Gibraltar'),
      w('Shanidar Cave'),
      w('Vindija Cave'),
      w('Mousterian'),
    ],
    citations: [CITE.meyer2016, CITE.green2010, CITE.prufer2017, CITE.sankararaman2014, CITE.chen2020, CITE.sumer2025, CITE.higham2014],
  },
  {
    id: 'hominin-denisovan',
    name: 'Denisovans',
    nickname: 'Homo longi, in some proposals',
    dateLabel: 'About 285,000 to 32,000 years ago',
    startKa: 285,
    endKa: 32,
    color: '#A78BFA',
    rangeLabel: 'Siberia, the Tibetan Plateau, and East and Southeast Asia',
    summary:
      'Scientists identified Denisovans from DNA before they knew what one looked like. A finger bone from Denisova Cave gave the first genome in 2010. In 2025, DNA and proteins from a massive skull found at Harbin, China, finally gave the group a face.',
    dnaHeadline: '3–5% in Papuans and Aboriginal Australians',
    dnaDetail:
      'Denisovan ancestry is highest in Oceania and the Philippines. Estimates for Papuans and Indigenous Australians run from about 2% to 5%, depending on the method, and the Ayta Magbukon of Luzon carry 30–40% more than that. People with East Asian or Indigenous American ancestry carry about 0.1–0.2%. Several distinct Denisovan populations contributed, so mixing happened more than once.',
    keyFacts: [
      '“Denny” (Denisova 11): a teenage girl who lived about 90,000 years ago had a Neanderthal mother and a Denisovan father.',
      'EPAS1: Tibetans inherited a Denisovan version of this gene that keeps blood from thickening at high altitude.',
      'Baishiya Karst Cave, Tibetan Plateau: a jaw at least 160,000 years old shows that Denisovans lived at 3,280 m long before modern humans did.',
      'Harbin cranium: at least 146,000 years old, linked to Denisovans in 2025 by mitochondrial DNA from dental plaque and by proteins.',
    ],
    debate:
      'Whether to call the Denisovans Homo longi, or treat them as a population without a species name, is unsettled.',
    sites: [
      { name: 'Denisova Cave', place: 'Altai Mountains, Russia', dateLabel: 'About 200,000 to 50,000 years ago', note: 'First Denisovan genome, and Denny', lng: 84.68, lat: 51.4, wikiSlug: 'Denisova_Cave' },
      { name: 'Baishiya Karst Cave', place: 'Gansu, Tibetan Plateau', dateLabel: 'At least 160,000 years ago', note: 'Xiahe mandible and sediment DNA', lng: 102.57, lat: 35.45, wikiSlug: 'Baishiya_Karst_Cave' },
      { name: 'Harbin cranium', place: 'Heilongjiang, China', dateLabel: 'At least 146,000 years ago', note: 'Nearly complete skull', lng: 126.6, lat: 45.8, wikiSlug: 'Denisovan' },
    ],
    range: [
      [[82, 51.5], [90, 54], [108, 53], [127, 49.5], [131, 43.5], [122, 37], [121.5, 30], [120.8, 23], [109, 12], [103, 11.5], [97.5, 18], [91, 27.5], [82, 33], [84, 45]],
    ],
    flyTarget: { lng: 104, lat: 38, zoom: 2.8 },
    wikiLinks: [
      w('Denisovan'),
      w('Denisova Cave'),
      w('Denny (hybrid hominin)'),
      w('Baishiya Karst Cave'),
      w('Xiahe mandible'),
      w('EPAS1'),
      w('High-altitude adaptation in humans'),
      w('Aeta people'),
    ],
    citations: [CITE.slon2018, CITE.huerta2014, CITE.chen2019, CITE.fu2025, CITE.larena2021, CITE.bergstrom2020],
  },
  {
    id: 'hominin-erectus',
    name: 'Homo erectus',
    nickname: 'The first long-distance traveler',
    dateLabel: 'About 1.9 million to 110,000 years ago',
    startKa: 1900,
    endKa: 110,
    color: '#FF7B39',
    rangeLabel: 'Africa, the Caucasus, China, and Java',
    summary:
      'Homo erectus had long legs, body proportions like ours, and a brain that grew over time. It was the first hominin known to spread widely beyond Africa, and it lasted about six times as long as our species has so far.',
    dnaHeadline: 'No DNA recovered so far',
    dnaDetail:
      'Fossils this old and warm rarely keep DNA. Denisovans carry traces from a “superarchaic” group that split off very early, and some researchers suspect a population related to Homo erectus.',
    keyFacts: [
      'Dmanisi, Georgia: skulls about 1.8 million years old, the oldest well-documented hominins outside Africa.',
      'Turkana Boy, Kenya: a skeleton about 1.5 million years old shows a tall, slender build.',
      'Zhoukoudian, China: “Peking Man” lived there roughly 780,000–400,000 years ago.',
      'Ngandong, Java: the last known population lived 117,000–108,000 years ago.',
    ],
    debate:
      'Some researchers put the African fossils in a separate species, Homo ergaster, and the Dmanisi fossils in Homo georgicus.',
    sites: [
      { name: 'Dmanisi', place: 'Georgia', dateLabel: 'About 1.8 million years ago', note: 'Earliest hominins outside Africa', lng: 44.34, lat: 41.34, wikiSlug: 'Dmanisi_hominins' },
      { name: 'Turkana Boy', place: 'Kenya', dateLabel: 'About 1.5 million years ago', note: 'Most complete early skeleton', lng: 35.8, lat: 4.0, wikiSlug: 'Turkana_Boy' },
      { name: 'Zhoukoudian', place: 'Beijing, China', dateLabel: 'About 780,000 to 400,000 years ago', note: 'Peking Man', lng: 115.92, lat: 39.69, wikiSlug: 'Zhoukoudian_Peking_Man_Site' },
      { name: 'Ngandong', place: 'Java, Indonesia', dateLabel: '117,000 to 108,000 years ago', note: 'Last known Homo erectus', lng: 111.45, lat: -7.38, wikiSlug: 'Solo_Man' },
    ],
    range: [
      [[26, -30], [23.5, -22], [31, -8], [32, 6], [38, 13], [43, 11.5], [41, 2], [39, -9], [32.5, -27]],
      [[42.5, 40.3], [46.5, 40.3], [46.5, 42.6], [42.5, 42.6]],
      [[106.5, 34], [111, 24], [118, 29.5], [117, 40.6], [112, 40.5]],
      [[105.6, -6.7], [114.2, -8.4], [113.8, -7.4], [108.3, -6.6]],
    ],
    flyTarget: { lng: 76, lat: 18, zoom: 2 },
    wikiLinks: [
      w('Homo erectus'),
      w('Homo ergaster'),
      w('Dmanisi hominins'),
      w('Peking Man'),
      w('Java Man'),
      w('Solo Man'),
      w('Turkana Boy'),
      w('Acheulean'),
    ],
    citations: [CITE.rizal2020],
  },
  {
    id: 'hominin-floresiensis',
    name: 'Homo floresiensis',
    nickname: 'The “hobbit”',
    dateLabel: 'About 100,000 to 60,000 years ago (bones)',
    startKa: 190,
    endKa: 50,
    color: '#34D399',
    rangeLabel: 'Flores, Indonesia',
    summary:
      'Adults stood about 1.1 m tall with a brain the size of a chimpanzee’s, yet they made stone tools and lived among pygmy elephants and Komodo dragons on an island that never connected to Asia.',
    dnaHeadline: 'No DNA recovered so far',
    dnaDetail:
      'Attempts to extract DNA from the tropical cave deposits have failed. The short-statured people who live near the cave today show no sign of ancestry from this species.',
    keyFacts: [
      'Bones from Liang Bua date to about 100,000–60,000 years ago, and stone tools to about 190,000–50,000 years ago.',
      'Fossils from Mata Menge show that small hominins already lived on Flores about 700,000 years ago.',
      'Island dwarfism of an early Homo erectus population is the leading explanation.',
    ],
    debate:
      'Some analyses place its ancestors closer to Homo habilis, which would mean an even older, unknown dispersal from Africa.',
    sites: [
      { name: 'Liang Bua', place: 'Flores, Indonesia', dateLabel: 'About 100,000 to 60,000 years ago', note: 'Type site and the LB1 skeleton', lng: 120.46, lat: -8.53, wikiSlug: 'Liang_Bua' },
    ],
    range: [[[119.8, -8.85], [121.6, -8.9], [123, -8.4], [122.7, -8.1], [120.4, -8.25]]],
    flyTarget: { lng: 121, lat: -8.6, zoom: 6 },
    wikiLinks: [w('Homo floresiensis'), w('Liang Bua'), w('Insular dwarfism'), w('Flores'), w('Wallace Line')],
    citations: [CITE.sutikna2016],
  },
  {
    id: 'hominin-luzonensis',
    name: 'Homo luzonensis',
    nickname: 'Callao Cave hominins',
    dateLabel: 'At least 67,000 years ago',
    startKa: 134,
    endKa: 50,
    color: '#F472B6',
    rangeLabel: 'Luzon, Philippines',
    summary:
      'Thirteen teeth and small bones from at least three individuals mix modern-looking molars with curved toe and finger bones that recall much older climbing hominins. Luzon was always an island, so their ancestors crossed the sea.',
    dnaHeadline: 'No DNA recovered so far',
    dnaDetail:
      'The Ayta Magbukon, who live on the same island, carry the highest known level of Denisovan ancestry. Whether Homo luzonensis had any connection to Denisovans is unknown.',
    keyFacts: [
      'A foot bone found in 2007 is at least 67,000 years old.',
      'Butchered rhinoceros bones at Kalinga show hominins on Luzon by about 700,000 years ago.',
      'Named as a new species in 2019.',
    ],
    sites: [
      { name: 'Callao Cave', place: 'Cagayan, Luzon', dateLabel: 'At least 67,000 years ago', note: 'Type site', lng: 121.82, lat: 17.7, wikiSlug: 'Callao_Cave' },
    ],
    range: [[[119.9, 16.2], [120.6, 14.2], [121.6, 14.4], [122.2, 16.2], [122.1, 18.4], [120.7, 18.4]]],
    flyTarget: { lng: 121.3, lat: 16.8, zoom: 5.5 },
    wikiLinks: [w('Homo luzonensis'), w('Callao Cave'), w('Luzon'), w('Aeta people')],
    citations: [CITE.detroit2019, CITE.larena2021],
  },
  {
    id: 'hominin-naledi',
    name: 'Homo naledi',
    nickname: 'Rising Star hominins',
    dateLabel: 'About 335,000 to 236,000 years ago',
    startKa: 335,
    endKa: 236,
    color: '#FBBF24',
    rangeLabel: 'South Africa',
    summary:
      'Homo naledi had a brain about a third the size of ours, with modern-looking hands and feet. It lived in southern Africa at the same time as the earliest Homo sapiens, which shows how crowded the human family tree was.',
    dnaHeadline: 'No DNA recovered so far',
    dnaDetail: 'Researchers have not extracted usable DNA from the fossils.',
    keyFacts: [
      'More than 1,500 fossils from at least 15 people came from one chamber of the Rising Star cave system.',
      'It is the largest assemblage of a single hominin species found in Africa.',
    ],
    debate:
      'The discovery team argues that Homo naledi deliberately placed its dead in the cave and made engravings. Many specialists say the evidence is not strong enough.',
    sites: [
      { name: 'Rising Star Cave', place: 'Gauteng, South Africa', dateLabel: 'About 335,000 to 236,000 years ago', note: 'Dinaledi Chamber', lng: 27.71, lat: -26.02, wikiSlug: 'Rising_Star_Cave' },
    ],
    range: [[[26.4, -27], [29, -27], [29, -25], [26.4, -25]]],
    flyTarget: { lng: 27.71, lat: -26.02, zoom: 5.5 },
    wikiLinks: [w('Homo naledi'), w('Rising Star Cave'), w('Cradle of Humankind')],
    citations: [CITE.berger2015],
  },
  {
    id: 'hominin-ghost-africa',
    name: 'African “ghost” lineage',
    nickname: 'Known only from DNA patterns',
    dateLabel: 'Mixing within roughly the past 125,000 years',
    startKa: 700,
    endKa: 30,
    color: '#94A3B8',
    rangeLabel: 'Inferred in West Africa. No fossils identified.',
    summary:
      'Some West African genomes contain stretches that look too different to come from known human populations. One explanation is mixing with an archaic group that no one has matched to a fossil.',
    dnaHeadline: '2–19% in four West African populations, in one model',
    dnaDetail:
      'A 2020 study of Yoruba, Esan, Mende, and Gambian genomes estimated that 2–19% of ancestry came from a population that split off before Neanderthals and modern humans separated.',
    keyFacts: [
      'Neanderthal and Denisovan genomes don’t match these segments.',
      'Warm, wet climates destroy DNA quickly, so ancient genomes from the region are rare.',
      'The Iwo Eleru skull from Nigeria, about 13,000–16,000 years old, keeps some archaic features.',
    ],
    debate:
      'A 2023 study explains the same patterns without any archaic group. In that model, two or more loosely connected early human populations in Africa split and merged over hundreds of thousands of years. Treat the percentages as one hypothesis.',
    sites: [
      { name: 'Iwo Eleru', place: 'Ondo State, Nigeria', dateLabel: 'About 13,000 to 16,000 years ago', note: 'Late skull with archaic features', lng: 5.13, lat: 7.44, wikiSlug: 'Iho_Eleru' },
    ],
    range: [[[-16.8, 14.6], [-13, 8.8], [-7.6, 4.9], [3, 6.6], [9, 5], [13.5, 7], [13.5, 13], [0, 15.5]]],
    flyTarget: { lng: -1, lat: 9.5, zoom: 3.6 },
    wikiLinks: [
      w('Interbreeding between archaic and modern humans'),
      w('Ghost population'),
      w('Iho Eleru'),
      w('Yoruba people'),
      w('Mende people'),
    ],
    citations: [CITE.durvasula2020, CITE.ragsdale2023],
  },
];

/* ----------------------------------------------------------------------------
 * Archaic genes in living people
 * -------------------------------------------------------------------------- */

export const ARCHAIC_GENES_NOTE =
  'Almost everyone carries some archaic DNA. These are the variants with the best evidence for an effect. Most do a small amount, and none makes a person more or less human.';

export const ARCHAIC_INTROGRESSED_GENES: ArchaicIntrogressedGene[] = [
  {
    id: 'gene-epas1',
    gene: 'EPAS1',
    title: 'Breathing thin air in Tibet',
    source: 'denisovan',
    carriers: 'Tibetans, and a small share of Han Chinese',
    color: '#A78BFA',
    headline: 'A Denisovan-like gene keeps blood from thickening at high altitude',
    summary:
      'At high altitude, most people make more red blood cells. Over time that thickens the blood and strains the heart. Tibetans carry a version of EPAS1 that limits the rise in hemoglobin. In 2014, researchers found that the DNA around it matches the Denisovan genome so closely that only interbreeding explains it.',
    keyFacts: [
      'Much of the Tibetan Plateau stands more than 4,000 m above sea level, where the oxygen pressure is about 40% lower than at sea level.',
      'One EPAS1 variant differs in frequency by 78 percentage points between Tibetans and Han Chinese, the fastest change reported for any human gene when it was found in 2010.',
      'A worldwide search found the full haplotype only in Tibetans, in Denisovans, and at very low frequency in Han Chinese.',
    ],
    frequencies: [],
    frequencyNote: null,
    debate:
      'The donors were Denisovans or close relatives of theirs. The one high-coverage Denisovan genome comes from Siberia, not Tibet, so the exact group is unknown.',
    relatedHomininId: 'hominin-denisovan',
    wikiLinks: [w('EPAS1'), w('High-altitude adaptation in humans'), w('Tibetan Plateau'), w('Tibetans'), w('Polycythemia')],
    citations: [CITE.huerta2014, CITE.yi2010],
  },
  {
    id: 'gene-tlr',
    gene: 'TLR1 · TLR6 · TLR10',
    title: 'Sensors for bacteria and fungi',
    source: 'neanderthal',
    carriers: 'People across Eurasia and the Americas',
    color: '#5CE1E6',
    headline: 'Three archaic versions of one immune cluster entered our genome',
    summary:
      'Toll-like receptors sit on immune cells and recognize bacteria, fungi, and parasites. Three neighboring genes, TLR1, TLR6, and TLR10, carry two Neanderthal-like versions and one Denisovan-like version in living people. Neanderthals had faced Eurasian germs for hundreds of thousands of years before modern humans arrived.',
    keyFacts: [
      'The archaic versions change how strongly immune cells switch these genes on.',
      'The same variants are associated with greater resistance to microbes and with more allergic disease.',
      'Innate immunity genes as a group carry more Neanderthal ancestry than other protein-coding genes.',
    ],
    frequencies: [
      { label: 'Populations in Asia', lowPct: 21.7, highPct: 53.5 },
      { label: 'Populations in Europe', lowPct: 14.8, highPct: 39.3 },
    ],
    frequencyNote:
      'Share of chromosomes with any of the three archaic versions, across 1000 Genomes populations (Dannemann et al. 2016). In Europe, the highest values are in Tuscany and Iberia.',
    debate:
      'High frequencies suggest natural selection, but researchers can’t name the disease that drove it.',
    relatedHomininId: 'hominin-neanderthal',
    wikiLinks: [w('Toll-like receptor'), w('TLR1', 'Toll-like_receptor_1'), w('TLR6', 'Toll-like_receptor_6'), w('TLR10', 'Toll-like_receptor_10'), w('Innate immune system')],
    citations: [CITE.dannemann2016, CITE.deschamps2016],
  },
  {
    id: 'gene-oas1',
    gene: 'OAS1 · OAS2 · OAS3',
    title: 'An alarm for RNA viruses',
    source: 'neanderthal',
    carriers: 'Most populations outside sub-Saharan Africa',
    color: '#38BDF8',
    headline: 'Neanderthals returned a virus defense that our ancestors had lost',
    summary:
      'OAS proteins detect the RNA of invading viruses and help cells destroy it. The Neanderthal version of this cluster includes a form of OAS1 that encodes a more active protein. That form is ancient and still exists in Africa, but the people who left Africa had lost it. Interbreeding brought it back.',
    keyFacts: [
      'Its frequency in Europe rose faster than chance predicts, which points to natural selection.',
      'In a 2021 study of people with European ancestry, the Neanderthal form of OAS1 was linked to milder COVID-19.',
      'A different Neanderthal segment, on chromosome 3, has the opposite effect and raises the risk of severe COVID-19.',
    ],
    frequencies: [{ label: 'Europeans', lowPct: 38, highPct: 38 }],
    frequencyNote: 'Approximate share of chromosomes with the Neanderthal haplotype (Sams et al. 2016).',
    debate:
      'Nobody knows which past epidemics favored this haplotype. COVID-19 is far too recent to explain its spread.',
    relatedHomininId: 'hominin-neanderthal',
    wikiLinks: [w('OAS1'), w('Innate immune system'), w('Neanderthal genetics'), w('Interbreeding between archaic and modern humans')],
    citations: [CITE.sams2016, CITE.zhou2021, CITE.zeberg2020],
  },
  {
    id: 'gene-skin-keratin',
    gene: 'BNC2 · OCA2 · keratin genes',
    title: 'Skin, hair, and northern light',
    source: 'neanderthal',
    carriers: 'BNC2 mostly in Europe, OCA2 mostly in East Asia',
    color: '#FBBF24',
    headline: 'Neanderthal DNA is concentrated near genes for skin and hair',
    summary:
      'Two 2014 studies found unusually high Neanderthal ancestry near genes that build skin and hair, including those for keratin filaments. Around BNC2, which is associated with skin pigmentation and freckling, about 70% of European chromosomes carry a Neanderthal haplotype. Around OCA2, which affects skin, hair, and eye color, East Asians carry one most often.',
    keyFacts: [
      'Keratin toughens skin, hair, and nails, so these variants may have helped with cold, sunlight, water loss, or germs.',
      'Neanderthal ancestry doesn’t mean pale skin. Inherited variants include some linked to lighter skin and others linked to darker skin.',
      'Most of the variation in human skin color comes from other genes. Light skin became common in Europe long after Neanderthals disappeared.',
    ],
    frequencies: [
      { label: 'BNC2 in Europeans', lowPct: 70, highPct: 70 },
      { label: 'OCA2 in East Asians', lowPct: 60, highPct: 60 },
      { label: 'OCA2 in Europeans, South Asians, and Melanesians', lowPct: 20, highPct: 30 },
    ],
    frequencyNote: 'Approximate share of chromosomes with the Neanderthal haplotype (reviewed in Reilly et al. 2022).',
    debate:
      'The link to northern sunlight is a hypothesis. The studies show that these segments spread, not which advantage spread them.',
    relatedHomininId: 'hominin-neanderthal',
    wikiLinks: [w('BNC2', 'Zinc_finger_protein_basonuclin-2'), w('OCA2', 'P_protein'), w('Keratin'), w('Human skin color'), w('Neanderthal genetics')],
    citations: [CITE.sankararaman2014, CITE.vernot2014, CITE.dannemannKelso2017, CITE.reilly2022],
  },
  {
    id: 'gene-tbx15-wars2',
    gene: 'TBX15 · WARS2',
    title: 'Body fat and Arctic cold',
    source: 'denisovan',
    carriers: 'Inuit in Greenland, Indigenous Americans, and many East Asians',
    color: '#818CF8',
    headline: 'A Denisovan-like segment is very common in Indigenous Americans',
    summary:
      'This segment shows the second-strongest signal of natural selection found in Greenlandic Inuit. It closely resembles the Denisovan genome, and it affects how fat is distributed around the body. TBX15 also helps form brown fat, which burns energy to make heat.',
    keyFacts: [
      'It is common well beyond the Arctic, so selection may have begun in Asia or Beringia, before people spread through the Americas.',
      'In a Lima sample chosen for high Indigenous ancestry, 98% of chromosomes carry it.',
      'The segment changes how active both genes are in several tissues, including fat under the skin.',
    ],
    frequencies: [
      { label: 'Indigenous Americans', lowPct: 89.1, highPct: 89.1 },
      { label: 'Central Asia and Siberia', lowPct: 64.8, highPct: 64.8 },
      { label: 'East Asia', lowPct: 46.4, highPct: 46.4 },
      { label: 'Oceania', lowPct: 20.4, highPct: 20.4 },
      { label: 'Africa', lowPct: 1.1, highPct: 1.1 },
    ],
    frequencyNote: 'Frequency of the marker rs2298080 in the Simons Genome Diversity Project (Racimo et al. 2017).',
    debate:
      'Cold adaptation is a strong candidate explanation, not a proven one. Nobody has shown that carriers produce more heat.',
    relatedHomininId: 'hominin-denisovan',
    wikiLinks: [w('TBX15'), w('WARS2', 'Tryptophan–tRNA_ligase,_mitochondrial'), w('Brown adipose tissue'), w('Thermogenesis'), w('Greenlandic Inuit'), w('Beringia')],
    citations: [CITE.racimo2017],
  },
  {
    id: 'gene-slc16a11',
    gene: 'SLC16A11',
    title: 'From Neanderthals to Mexico and the Andes',
    source: 'neanderthal',
    carriers: 'Indigenous Americans and Latin Americans',
    color: '#FF7B39',
    headline: 'A Neanderthal haplotype crossed Beringia and is now common in Latin America',
    summary:
      'This gene is active in the liver and affects how cells handle fat. A study of 8,214 Mexicans and other Latin Americans found a version with four changes to the protein. It matches a Neanderthal genome from the Altai Mountains. The ancestors of Indigenous Americans carried it from Asia, and their descendants passed it to Mestizo families across Spanish America.',
    keyFacts: [
      'Each copy is associated with about a 20% higher risk of type 2 diabetes. Many other genes, diet, income, and access to care also shape that risk.',
      'It is rare or absent in European and African samples, so earlier studies of mostly European volunteers missed it.',
      'Latin Americans don’t have more Neanderthal ancestry overall. They carry about 2%, like other people outside Africa.',
    ],
    frequencies: [
      { label: 'Indigenous American samples', lowPct: 50, highPct: 50 },
      { label: 'Mexican Americans', lowPct: 26, highPct: 26 },
      { label: 'East Asian samples', lowPct: 10, highPct: 10 },
      { label: 'European Americans', lowPct: 2, highPct: 2 },
    ],
    frequencyNote: 'Approximate share of chromosomes with the haplotype. For Indigenous American samples, 50% is the upper end (SIGMA Consortium 2014).',
    debate:
      'Why it became so common is unknown. It might have helped people survive scarce food, or it might have spread by chance in a small founding population.',
    relatedHomininId: 'hominin-neanderthal',
    wikiLinks: [w('SLC16A11', 'Monocarboxylate_transporter_11'), w('Type 2 diabetes'), w('Beringia'), w('Genetic history of the Indigenous peoples of the Americas'), w('Mestizo')],
    citations: [CITE.sigma2014],
  },
  {
    id: 'gene-archaic-deserts',
    gene: 'FOXP2 region · X chromosome',
    title: 'The archaic “deserts”',
    source: 'desert',
    carriers: 'Everyone, in the same places',
    color: '#94A3B8',
    headline: 'Some parts of our genome have almost no archaic DNA',
    summary:
      'Archaic DNA isn’t spread evenly. Long stretches called deserts have almost none in any population studied. Natural selection probably removed archaic variants that worked poorly in modern human bodies. One of the largest deserts, on chromosome 7, contains FOXP2, a gene tied to speech and language.',
    keyFacts: [
      'Four stretches of at least 10 million DNA letters lack both Neanderthal and Denisovan ancestry. The one with FOXP2 spans 108–128 million on chromosome 7.',
      'The X chromosome has about one-fifth of the Neanderthal ancestry found on other chromosomes.',
      'Genes most active in the testes have less archaic DNA, a sign that some sons of mixed parents may have been less fertile.',
      'Deserts also hold more genes active in the developing cortex and the adult striatum than chance predicts.',
    ],
    frequencies: [],
    frequencyNote: null,
    debate:
      'This doesn’t show that Neanderthals couldn’t speak. They had the same two protein changes in FOXP2 that we do, and a 2018 study found no recent selection on the gene. The desert holds many other genes, and changes in chromosome structure could explain part of the pattern.',
    relatedHomininId: 'hominin-neanderthal',
    wikiLinks: [w('FOXP2'), w('X chromosome'), w('Origin of language'), w('Introgression'), w('Interbreeding between archaic and modern humans')],
    citations: [CITE.sankararaman2014, CITE.vernot2016, CITE.sankararaman2016, CITE.atkinson2018],
  },
];

/** Corridor geometry, generated from waypoints with land_water_helper.mjs. */
const CORRIDOR_PATHS: Record<string, LngLat[]> = {
  'pan-africa-south': [
    [36, 5.4], [36.37, 3.12], [36.74, 0.84], [36.8, -1.3], [36.22, -3.71], [35.3, -6],
    [34.22, -8.46], [33, -11], [32.06, -13.19], [31.08, -15.48], [30, -17.5], [28.56, -19.38],
    [27, -21], [25.21, -22.45], [23.5, -24], [22.17, -26.3], [21, -28.8],
  ],
  'pan-africa-west': [
    [36, 5.4], [34.02, 5.24], [32.03, 5.07], [30, 5], [27.72, 5.1], [25.37, 5.3], [23, 5.5],
    [20.48, 5.64], [17.92, 5.78], [15.5, 6], [12.73, 6.42], [10, 7], [7.71, 7.61], [5.32, 8.33],
    [3, 9], [0.97, 9.54], [-1.01, 10.05], [-3, 10.5], [-5, 10.87], [-7, 11.19], [-9, 11.5],
  ],
  'pan-africa-north': [
    [36, 5.4], [34.95, 7.58], [33.89, 9.77], [33, 12], [32.58, 14.45], [32.32, 16.95], [31.5, 19],
    [29.8, 20.37], [27.55, 21.29], [25, 22], [22.68, 22.37], [20.05, 22.48], [17.28, 22.51],
    [14.54, 22.63], [12, 23], [9.32, 23.79], [6.75, 24.8], [4.29, 25.91], [2, 27], [-0.33, 28.23],
    [-2.47, 29.48], [-4.5, 30.5], [-6.73, 31.25], [-8.87, 31.85],
  ],
  'levant': [
    [39.5, 10.5], [37.52, 11.91], [35.53, 13.32], [34, 15], [33.19, 17.2], [32.84, 19.68],
    [32.6, 22], [32.29, 24.35], [32.2, 26.5], [32.32, 28.42], [32.56, 29.39], [32.46, 29.47],
    [32.38, 29.55], [32.38, 29.73], [32.48, 29.84], [32.62, 29.88], [32.8, 30], [33.69, 30.65],
    [34.6, 31.2], [34.96, 31.93], [35.3, 32.7], [36.09, 33.6], [37, 34.5],
  ],
  'ooa-coastal': [
    [39.5, 10.5], [41.16, 11.05], [42.6, 11.7], [43.14, 12.34], [43.2, 12.56], [43.14, 12.62],
    [43.1, 12.73], [43.07, 12.83], [43.03, 12.85], [43, 12.87], [43.7, 13], [45.4, 13.91],
    [47.5, 14.8], [49.3, 15.53], [51.22, 16.29], [53, 17.2], [55.4, 18.81], [57, 20.7],
    [56.71, 22.59], [56.2, 24.5], [56.3, 25.69], [56.42, 26.32], [56.37, 26.34], [57.3, 27.4],
    [59.17, 26.9], [61.5, 25.9], [64.03, 25.94], [66.5, 25.8], [68.63, 24.54], [70.42, 22.93],
    [70.5, 22.8], [72.04, 21.21], [72.09, 21.26], [72.11, 21.3], [72.13, 21.34], [72.15, 21.38],
    [72.17, 21.42], [72.21, 21.46], [73.4, 19], [74.36, 16.45], [75.2, 13.8], [76.3, 10.78],
    [77.4, 9], [78.17, 10.28], [79, 12.5], [80.06, 15], [80.06, 15.2], [80.1, 15.32],
    [80.17, 15.46], [80.23, 15.59], [80.3, 15.72], [82, 17.5], [83.55, 19.16], [85.3, 20.71],
    [87, 22], [88.8, 23.27], [90.5, 23.8], [92.1, 22.63], [93.6, 20.8], [95.1, 19.22], [96.5, 17.5],
    [96.89, 16.99], [97.94, 15.31], [99, 13], [99.16, 10.99], [99.19, 10.35], [99.16, 10.3],
    [99.18, 10.08], [99.18, 10.04], [99.3, 9], [100.29, 6.94], [101.5, 5], [102.36, 3.57],
    [103.2, 2.2],
  ],
  'cro-magnon': [
    [35.2, 32.8], [36.13, 34.73], [36.5, 36.5], [35.05, 37.9], [33, 39], [31.42, 39.77], [30, 40.4],
    [29.58, 40.71], [29.36, 40.82], [29.16, 40.95], [29.06, 41.02], [28.6, 41.2], [27.07, 42.05],
    [25.4, 42.95], [23.94, 43.6], [22.5, 44.3], [21.01, 45.38], [19.5, 46.5], [17.91, 47.46],
    [16.2, 48.2], [14.06, 48.6], [12, 48.7], [10.89, 48.62], [9.8, 48.4], [7.93, 47.78], [6, 47],
    [4.44, 46.27], [3, 45.6], [1.95, 45.27], [1, 44.9], [0.22, 44.24], [-0.6, 43.6], [-2.02, 43.26],
    [-3.5, 43.1], [-4.46, 42.99], [-5.38, 42.9],
  ],
  'ane-east': [
    [74.5, 50], [77.09, 50.31], [79.72, 50.59], [82.28, 50.93], [84.7, 51.4], [87.24, 52.26],
    [89.61, 53.27], [92, 54], [94.39, 54.31], [96.79, 54.37], [99, 54.2], [101.22, 53.4],
    [103.5, 52.85], [105.63, 53.35], [108, 54.41], [110.51, 55.73], [113, 57], [115.2, 58.03],
    [117.48, 59.13], [119.76, 60.25], [121.96, 61.39], [124, 62.5], [126.54, 64.01],
    [128.87, 65.52], [131, 67], [133.28, 68.76], [135.4, 70.5],
  ],
  'ane-west': [
    [84.7, 51.4], [82.36, 52.22], [80.02, 53.09], [77.67, 53.94], [75.33, 54.67], [73, 55.2],
    [70.23, 55.52], [67.46, 55.6], [64.71, 55.56], [62, 55.5], [59.44, 55.43], [56.9, 55.3],
    [54.41, 55.15], [52, 55], [49.22, 54.71], [46.53, 54.41], [44, 54.5], [41.91, 55.13],
    [39.96, 56.06], [38, 57],
  ],
  'east-asia': [
    [97.5, 20.5], [99.75, 21.53], [102, 22.5], [104.27, 23.18], [106.5, 24], [108.91, 25.52],
    [111, 27.5], [112, 29.17], [112.77, 31.05], [113.5, 33], [114.17, 35.29], [114.81, 37.66],
    [115.9, 39.7], [117.94, 41.22], [120.51, 42.36], [123, 43.5], [125.41, 44.61], [127.76, 45.71],
    [129, 47], [127.99, 49.17], [126, 51.5],
  ],
  'americas-interior': [
    [160, 66], [162.43, 66.13], [164.88, 66.28], [167.32, 66.42], [169.71, 66.53], [172, 66.6],
    [174.34, 66.63], [176.59, 66.61], [178.79, 66.57], [181, 66.5], [184.05, 66.35],
    [187.07, 66.15], [189.6, 66], [189.84, 66.02], [189.99, 66.04], [190.25, 66.05],
    [190.23, 66.09], [190.27, 66.06], [190.25, 66.1], [192.05, 65.73], [192.14, 65.69],
    [192.28, 65.72], [192.57, 65.85], [195.04, 65.8], [197.96, 65.67], [201, 65.5], [203.68, 65.34],
    [206.48, 65.17], [209.3, 64.94], [212, 64.6], [214.34, 64.19], [216.61, 63.69], [218.82, 63.13],
    [221, 62.5], [223.73, 61.56], [226.4, 60.51], [229, 59.5], [231.37, 58.65], [233.68, 57.82],
    [236, 57], [238.42, 56.26], [240.83, 55.52], [243, 54.5], [244.73, 53.17], [246.25, 51.6],
    [247.5, 50], [248.5, 48.05], [249.34, 46], [250.23, 44.27], [251.18, 42.45], [252, 40.5],
    [252.53, 38.05], [252.91, 35.45], [253.6, 33], [254.93, 30.93], [256.57, 29], [258, 27],
    [258.86, 24.77], [259.53, 22.47], [260.5, 20.5], [262.6, 18.64], [265, 17.2], [267.23, 16.04],
    [269.5, 15], [271.83, 14.06], [274, 12.9], [275.62, 10.69], [277.2, 8.8], [278.84, 8.75],
    [280.42, 8.9], [280.51, 8.98], [280.67, 9.03], [280.79, 9.02], [280.9, 9.01], [281.03, 8.94],
    [281.16, 8.88], [282.16, 7.92], [283.5, 6.5], [284.43, 4.07], [284.5, 1.5], [283.04, -0.25],
    [281.5, -2], [281.33, -4.41], [281.8, -7], [282.61, -9.83], [284, -12.5], [285.71, -14.03],
    [287.77, -15.39], [289.5, -17], [290.69, -19.11], [291.52, -21.5], [292, -24], [292.05, -26.16],
    [291.81, -28.42], [291.41, -30.72], [291, -33], [290.51, -35.26], [289.9, -37.52],
    [289.34, -39.76], [289, -42], [288.99, -44.84], [289.25, -47.67], [289.5, -50.5],
  ],
  'anatolia-danube': [
    [32.8, 37.7], [31.23, 39.02], [29.8, 40.2], [29.03, 40.64], [28.9, 40.58], [28.81, 40.53],
    [28.4, 41.2], [27.02, 41.8], [25.5, 42.4], [23.97, 43.08], [22.5, 43.8], [21.33, 44.45],
    [20.3, 45.2], [19.57, 46.27], [18.8, 47.3], [17.51, 47.99], [16, 48.5], [14.03, 49.04],
    [12, 49.5], [10.24, 49.92], [8.5, 50.2], [6.6, 50.24], [4.8, 50], [3.51, 49.46], [2.3, 48.8],
  ],
  'steppe-west': [
    [43, 47.5], [41, 47.62], [39, 47.74], [37, 47.8], [34.95, 47.79], [32.91, 47.73], [31, 47.6],
    [28.98, 47.25], [27, 47], [24.49, 47.24], [22, 47.8], [20, 48.63], [18, 49.5], [15.53, 50.27],
    [13, 50.7], [10.73, 50.51], [8.5, 50], [6.18, 49.4], [4, 48.5], [2.11, 47.09], [0.5, 45.5],
    [-0.47, 44.31], [-1.4, 43.2], [-2.62, 42.39], [-3.7, 41.5], [-4.2, 40.08], [-4.5, 38.5],
  ],
  'steppe-south-asia': [
    [48, 50], [50.53, 50.76], [53.07, 51.6], [55.58, 52.27], [58, 52.5], [60.87, 52.13],
    [63.64, 51.26], [66, 50], [67.79, 48.53], [69.27, 46.77], [70, 45], [69.31, 42.7], [68, 40.5],
    [66.99, 38.93], [66.5, 37.5], [67.67, 35.95], [69.5, 34.7], [71, 34.2], [72.5, 33.7],
    [74.03, 32.45], [75.5, 31], [77, 29.65], [78.5, 28.3],
  ],
  'yellow-river-south': [
    [113.5, 34.8], [113.01, 32.37], [112.5, 30], [112.13, 27.91], [111.5, 26], [110.13, 24.38],
    [108.5, 23], [107.01, 22.06], [105.8, 21], [105.54, 19.05], [105.5, 17], [105.04, 15.71],
    [104.5, 14.5],
  ],
  'yellow-river-tibet': [
    [113.5, 34.8], [111.45, 34.63], [109.4, 34.45], [107.5, 34.5], [105.44, 35.25], [103.5, 35.8],
    [101.5, 35.15], [99.5, 34], [97.25, 32.47], [95, 31], [93.05, 30.23], [91.1, 29.6],
  ],
  'yangtze-coast': [
    [120.2, 30.4], [119.28, 28.66], [118.5, 27], [118.16, 25.92], [117.9, 24.9],
  ],
  'bantu-east': [
    [11, 6.5], [13.47, 5.73], [16, 5], [17.96, 4.59], [19.98, 4.23], [22, 3.8], [24.09, 3.26],
    [26.17, 2.65], [28, 2], [29.56, 1.25], [31, 0.4], [32.98, -0.63], [34.6, -2], [35.13, -4.33],
    [35, -7], [34.44, -9.78], [33.6, -12.5], [32.79, -14.8], [32, -17], [31.36, -18.98],
    [30.9, -21], [30.92, -23.5], [31, -26], [30.7, -27.93], [30.3, -29.8],
  ],
  'bantu-west': [
    [11, 6.5], [11.22, 4.76], [11.5, 3], [11.91, 1], [12.5, -1], [13.5, -2.98], [14.5, -5],
    [15.04, -7.23], [15.5, -9.5], [16.13, -11.79], [17, -14], [18.27, -16.17], [20, -18],
    [21.79, -18.86], [23.9, -19.43], [26, -20],
  ],
  'arctic': [
    [178, 67.5], [180.01, 67.27], [182.01, 67.04], [184, 66.8], [185.1, 66.69], [185.18, 66.61],
    [185.42, 66.56], [186.96, 66.33], [189.7, 66], [189.85, 66.01], [190, 66.03], [190.23, 66.04],
    [190.22, 66.1], [190.26, 66.08], [192, 65.68], [192.04, 65.73], [192.14, 65.69],
    [192.29, 65.72], [192.78, 65.86], [193.12, 65.96], [193.83, 66.15], [193.88, 66.14],
    [193.92, 66.12], [193.97, 66.11], [195.34, 66.55], [195.49, 66.58], [198.11, 67.35], [201, 68],
    [203.6, 68.54], [206.33, 69.09], [209.14, 69.55], [212, 69.8], [214.51, 69.76], [217.07, 69.53],
    [219.68, 69.19], [222.32, 68.85], [225, 68.6], [227.44, 68.45], [229.92, 68.33],
    [232.43, 68.22], [234.96, 68.13], [237.49, 68.06], [240, 68], [243.05, 67.93], [246.02, 67.7],
    [249.22, 67.83], [250.16, 67.86], [250.2, 67.84], [250.26, 67.8], [252.2, 67.86], [255, 68],
    [255.43, 68.1], [255.48, 68.07], [255.53, 68.05], [255.57, 68.05], [255.62, 68.03],
    [255.66, 68.03], [258.01, 68.61], [258.26, 68.66], [258.26, 68.75], [260.78, 68.9],
    [261.01, 68.94], [263.01, 68.8], [263.87, 69.18], [263.83, 69.22], [263.8, 69.27],
    [263.76, 69.3], [263.72, 69.32], [265.08, 69.6], [266.55, 71.1], [266.75, 71.45],
    [266.7, 71.46], [266.64, 71.5], [266.59, 71.51], [266.55, 71.52], [266.5, 71.53],
    [268.05, 72.84], [268.56, 73.2], [268.68, 73.29], [269.05, 73.53], [269.6, 73.81],
    [269.57, 73.87], [272.7, 74.63], [275, 75.5], [275.19, 75.64], [275.23, 75.65], [275.29, 75.65],
    [275.34, 75.65], [275.4, 75.65], [275.44, 75.66], [277.04, 76.81], [279, 78], [281.43, 78.83],
    [282.38, 78.96], [282.51, 78.97], [284, 79.2], [284.72, 79.05], [284.88, 79.04],
    [285.03, 79.04], [285.18, 79.04], [285.32, 79.04], [285.45, 79.06], [287.33, 78.39],
    [289.5, 78], [290.98, 77.5], [291.09, 77.51], [291.26, 77.58], [291.44, 77.61], [291.58, 77.57],
    [291.71, 77.55], [291.82, 77.54], [292.5, 76.9], [294.85, 76.55], [297.83, 76.29],
    [300.76, 75.97], [303, 75.4], [304.41, 74.45], [305.5, 73.3], [306.87, 71.75], [307.12, 71.62],
    [307.17, 71.47], [307.41, 71.2], [307.56, 71.2], [307.72, 71.17], [307.86, 71.13], [308, 70.2],
    [308.26, 70.03], [308.35, 70.01], [308.53, 69.99], [308.66, 70.02], [308.7, 69.87],
    [308.95, 69.56], [308.97, 69.27], [309.07, 69.22], [309.06, 69.12], [309.5, 68.4],
  ],
  'visigoths': [
    [26.5, 45.5], [26.73, 43.38], [26.5, 41.7], [25.01, 41.15], [23.2, 41.3], [21.88, 42.26],
    [20.5, 43.5], [18.17, 44.78], [15.7, 45.6], [13.74, 45.72], [13.49, 45.73], [12, 45],
    [12.22, 43.31], [12.6, 42], [11.92, 42.9], [10.8, 44.2], [9.32, 44.59], [7.7, 44.6],
    [6.26, 44.29], [4.8, 43.9], [3.1, 43.73], [1.4, 43.6], [-0.06, 43.54], [-1.4, 43.2],
    [-2.76, 41.74], [-4, 39.9],
  ],
  'suebi': [
    [8.5, 50], [6.19, 49.92], [4, 49.5], [1.96, 47.94], [0.3, 46], [-0.46, 44.47], [-1.3, 43.2],
    [-3.29, 42.71], [-5.5, 42.5], [-6.99, 42.05], [-8.4, 41.55],
  ],
  'umayyad': [
    [36.3, 33.5], [35.87, 32.45], [35.3, 31.5], [34.11, 30.77], [32.8, 30.3], [32.03, 30.08],
    [31.2, 30], [29.26, 30.28], [27, 30.8], [24.31, 31.61], [21.5, 32.2], [19.97, 31.87],
    [19.93, 31.84], [19.97, 31.81], [19.93, 31.78], [19.97, 31.75], [20.01, 31.73], [19.97, 31.7],
    [17.4, 31.07], [15.5, 31.2], [13.68, 32.41], [12.77, 32.81], [12.65, 32.8], [12.52, 32.82],
    [12.39, 32.83], [12.25, 32.87], [12.11, 32.94], [10.98, 33.77], [10.88, 33.89], [10.76, 33.88],
    [10.1, 35.6], [7.87, 35.95], [5.46, 35.79], [3, 35.5], [0.03, 34.88], [-3, 34.12], [-5, 34.1],
    [-5.47, 34.86], [-5.6, 35.7], [-5.61, 36.03], [-5.6, 36.25], [-5.26, 37.01], [-4.8, 37.9],
    [-4.4, 38.89], [-4, 39.9],
  ],
  'amazigh': [
    [-7.5, 31.5], [-5.99, 32.83], [-5, 34.1], [-5.28, 34.9], [-5.7, 35.6], [-5.77, 35.8],
    [-5.83, 35.78], [-5.89, 35.78], [-5.7, 36.25], [-5.83, 37.5], [-6.2, 38.9], [-6.97, 39.98],
    [-7.9, 41],
  ],
  'sahul-north': [
    [118.3, -0.5], [118.722, 0.484], [119.3, 1.3], [120.523, 1.6], [122, 1.7], [123.949, 2.262],
    [125.6, 2.4], [126.106, 1.613], [126.4, 0.6], [126.637, -0.23], [127, -0.9], [127.944, -1.144],
    [129, -1.2], [129.619, -1.302], [130.2, -1.4],
  ],
  'sahul-south': [
    [114, -6], [115.476, -6.768], [117, -7.4], [118.74, -7.642], [120.5, -7.7], [122.058, -7.682],
    [123.5, -7.7], [124.463, -7.896], [125.4, -8.1], [126.665, -8.06], [127.8, -8.2],
    [128.315, -8.957], [128.8, -9.8], [129.738, -10.348], [130.8, -10.7], [131.748, -10.839],
    [132.7, -10.9],
  ],
  'kelp-highway': [
    [161, 52.4], [162.235, 52.98], [163.504, 53.546], [164.742, 53.879], [166, 54.2],
    [167.245, 53.751], [168.464, 53.289], [169.751, 52.651], [171, 52], [172.927, 51.468],
    [174.934, 51.064], [177, 50.8], [179.31, 50.698], [181.686, 50.755], [184, 50.9],
    [186.058, 51.101], [188.062, 51.378], [190, 51.7], [191.275, 51.978], [192.565, 52.242],
    [193.775, 52.527], [195, 52.8], [197.013, 53.202], [199, 53.6], [201.248, 54.012],
    [203.5, 54.6], [204.625, 55.164], [205.782, 55.718], [206.872, 56.364], [208, 57],
    [209.923, 58.236], [212, 59.2], [214.218, 59.463], [215.455, 59.421], [216.688, 59.367],
    [219, 59], [220.348, 58.58], [221.664, 58.147], [222.854, 57.479], [224, 56.8],
    [224.886, 55.785], [225.726, 54.764], [226.637, 53.635], [227.5, 52.5], [228.729, 51.696],
    [229.915, 50.88], [231.313, 50.102], [232.665, 49.308], [233.65, 48.408], [234.6, 47.5],
    [234.815, 46.137], [235.019, 44.773], [235.009, 43.387], [235, 42], [235.525, 39.928],
    [236.3, 38], [237.406, 36.064], [238.8, 34.3], [240.711, 32.908], [242.5, 31.5],
    [243.302, 29.823], [244, 28], [244.685, 26.832], [245.356, 25.66], [246.185, 24.582],
    [247, 23.5], [248.656, 22.165], [250.5, 21], [251.673, 20.24], [252.835, 19.473],
    [254.173, 18.741], [255.5, 18], [257.469, 17.2], [259.649, 16.467], [261.88, 15.75], [264, 15],
    [265.23, 14.544], [266.454, 14.082], [267.64, 13.613], [268.822, 13.139], [269.913, 12.572],
    [271, 12], [272.794, 10.551], [274.422, 8.931], [276, 7.6], [277.845, 6.755], [279.5, 6],
    [280.778, 5.08], [281.5, 4], [280.66, 2.489], [279.4, 0.8], [278.949, -0.983], [278.7, -2.8],
    [278.339, -4.359], [278.3, -6], [279.123, -8.054], [279.836, -9.189], [280.553, -10.323],
    [281.373, -11.413], [282.2, -12.5], [283.135, -13.643], [284.079, -14.783], [284.561, -15.177],
    [284.709, -15.331], [285.412, -15.792], [286.005, -16.149], [286.852, -16.448],
    [287.721, -17.526], [288.6, -18.6], [288.882, -19.775], [289.169, -20.949], [289.159, -22.221],
    [289.148, -23.492], [289.025, -24.746], [288.9, -26], [288.698, -27.21], [288.492, -28.419],
    [288.181, -29.612], [287.863, -30.804], [287.2, -33], [286.761, -34.134], [286.31, -35.267],
    [285.6, -37.4], [285.508, -39.498], [285.6, -41.6],
  ],
  'cardial-sea': [
    [30.8, 36.5], [30.636, 36.397], [30.613, 36.361], [30.593, 36.33], [30.576, 36.303],
    [30.551, 36.278], [30.282, 36.2], [29.49, 36.128], [28.4, 36.1], [27.989, 35.945],
    [27.811, 35.825], [26.947, 35.993], [25.5, 35.95], [24.309, 35.93], [23.2, 36],
    [22.351, 36.214], [21.5, 36.5], [20.296, 36.974], [19, 37.3], [17.504, 36.991], [16, 36.6],
    [14.699, 36.57], [13.5, 36.8], [12.505, 37.355], [11.7, 38.2], [11.218, 39.834], [10.8, 41.4],
    [10.229, 41.917], [9.75, 42.3], [9.674, 42.525], [9.65, 42.75], [9.664, 43.04], [9.6, 43.3],
    [8.757, 43.517], [7.6, 43.5], [6.567, 43.115], [5.5, 42.9], [4.616, 42.747], [3.8, 42.5],
    [3.094, 41.726], [2.4, 41.1], [1.356, 40.411], [0.5, 39.7], [0.393, 39.1], [0.3, 38.5],
    [-0.342, 37.797], [-1.2, 37.2], [-2.063, 36.799], [-2.216, 36.674], [-3, 36.5],
    [-4.163, 36.148], [-5.3, 36], [-5.588, 35.934], [-6.149, 36.186], [-6.8, 36.6], [-8.09, 36.613],
    [-9.2, 36.8], [-9.499, 37.605], [-9.6, 38.6],
  ],
  'austronesian-core': [
    [121.7, 22.8], [121.76, 21.416], [121.883, 20.877], [121.869, 20.749], [121.9, 20],
    [122.411, 18.26], [122.9, 16.5], [124.011, 14.737], [125.2, 12.9], [125.605, 12.244],
    [126.209, 10.493], [126.606, 9.247], [127, 8], [127.294, 5.788], [127.8, 3.8], [129.173, 2.3],
    [131, 1.2], [132.199, 0.942], [133.398, 0.683], [134.699, 0.492], [136, 0.3], [137.357, -0.26],
    [138.715, -0.82], [140.107, -1.31], [141.5, -1.8], [143.54, -1.885], [145.629, -1.712],
    [147.5, -1.6], [149.121, -1.604], [150.6, -1.8], [152.257, -2.483], [153.8, -3.4],
    [154.924, -4.302], [156, -5.2], [157.157, -5.942], [158.4, -6.6], [160.033, -7.148],
    [161.6, -7.8], [162.66, -8.79], [163.6, -10], [164.723, -11.74], [166, -13.6],
    [167.322, -15.111], [168.841, -16.611], [170.5, -17.8], [171.826, -18.261], [173.158, -18.712],
    [174.577, -18.961], [176, -19.2], [178.029, -19.629], [180.095, -19.963], [182, -19.8],
    [183.179, -18.911], [184.345, -18.014], [185.428, -17.01], [186.5, -16], [188.149, -15.169],
    [190, -14.8], [191.926, -15.082], [194.163, -15.813], [195.363, -16.228], [196.569, -16.637],
    [197.783, -16.922], [199, -17.2], [200.35, -17.302], [201.702, -17.394], [203.108, -17.388],
    [204.513, -17.372], [205.94, -17.324], [207.367, -17.265], [208.784, -17.237], [210.2, -17.2],
  ],
  'polynesia-hawaii': [
    [210.4, -17], [210.928, -15.897], [211.45, -14.792], [212.027, -13.703], [212.599, -12.613],
    [213.076, -11.495], [213.549, -10.377], [213.775, -9.189], [214, -8], [213.892, -6.783],
    [213.784, -5.566], [213.43, -4.279], [213.077, -2.992], [212.577, -1.664], [212.077, -0.336],
    [211.531, 1.005], [210.985, 2.346], [210.493, 3.673], [210, 5], [209.543, 6.353],
    [209.084, 7.706], [208.609, 9.065], [208.13, 10.424], [207.644, 11.787], [207.153, 13.15],
    [206.665, 14.514], [206.171, 15.877], [205.689, 17.239], [205.2, 18.6],
  ],
  'polynesia-rapa-nui': [
    [210.93, -17.8], [212.248, -18.196], [213.572, -18.582], [214.946, -18.973], [216.326, -19.353],
    [217.718, -19.755], [219.117, -20.147], [220.554, -20.579], [222, -21], [223.344, -21.447],
    [224.697, -21.883], [226.079, -22.38], [227.47, -22.865], [228.877, -23.366],
    [230.295, -23.855], [231.716, -24.316], [233.147, -24.764], [234.569, -25.139], [236, -25.5],
    [237.413, -25.764], [238.832, -26.015], [240.258, -26.203], [241.688, -26.377],
    [243.122, -26.521], [244.559, -26.651], [245.994, -26.785], [247.433, -26.904],
    [248.865, -27.059], [250.3, -27.2],
  ],
  'polynesia-aotearoa': [
    [209.8, -18], [208.682, -18.452], [207.558, -18.897], [205.321, -19.758], [204.201, -20.228],
    [203.074, -20.69], [201.941, -21.249], [200.8, -21.8], [199.739, -22.429], [198.668, -23.051],
    [197.594, -23.767], [196.508, -24.476], [195.428, -25.239], [194.334, -25.995],
    [193.255, -26.766], [192.161, -27.529], [191.088, -28.269], [190, -29], [188.911, -29.749],
    [187.806, -30.488], [186.678, -31.285], [185.53, -32.071], [184.425, -32.836],
    [183.301, -33.591], [182.282, -34.243], [181.248, -34.887], [179.5, -35.8], [177.757, -36.317],
    [176.2, -36.6],
  ],
  'austronesian-madagascar': [
    [113.5, -5.4], [111.184, -5.514], [109, -5.6], [107.462, -5.529], [106.2, -5.6],
    [105.718, -5.92], [105.2, -6.3], [103, -6.916], [101.501, -7.21], [100, -7.5], [97.948, -7.896],
    [95.645, -8.315], [94.407, -8.527], [93.168, -8.736], [91.882, -8.939], [90.594, -9.138],
    [89.298, -9.321], [88, -9.5], [86.729, -9.646], [85.457, -9.787], [84.128, -9.908],
    [82.799, -10.023], [81.438, -10.132], [80.076, -10.236], [78.706, -10.346], [77.336, -10.451],
    [75.983, -10.577], [74.628, -10.697], [73.315, -10.851], [72, -11], [70.529, -11.238],
    [69.056, -11.469], [67.575, -11.76], [66.09, -12.043], [64.645, -12.337], [63.196, -12.623],
    [61.833, -12.869], [60.468, -13.108], [59.235, -13.257], [58, -13.4], [56.63, -13.341],
    [55.261, -13.275], [54.022, -13.131], [52.785, -12.981], [51.2, -13.2], [50.859, -13.958],
    [50.8, -14.8], [50.74, -15.265], [50.7, -15.7],
  ],
  'sephardic-ottoman': [
    [0.1, 39.2], [1.528, 38.794], [1.574, 38.659], [3, 38.2], [4.971, 37.811], [7, 37.6],
    [8.848, 37.748], [10.5, 37.8], [11.377, 37.444], [12.2, 37], [13.281, 36.549], [14.5, 36.2],
    [16.42, 36.14], [18.5, 36.2], [20.751, 36.004], [22.7, 36], [23.452, 36.287], [24, 36.7],
    [24.32, 37.15], [24.392, 37.284], [24.548, 37.36], [24.52, 37.6], [24.569, 37.828],
    [24.62, 38.03], [24.806, 38.207], [24.95, 38.4], [24.769, 38.908], [24.35, 39.4],
    [23.709, 39.589], [23.1, 39.75], [22.897, 40.009], [22.75, 40.3],
  ],
  'sephardic-amsterdam': [
    [-9.6, 38.6], [-9.817, 39.854], [-10.042, 41.108], [-10, 43.5], [-9.171, 44.681],
    [-8.307, 45.856], [-7.174, 46.834], [-6, 47.8], [-4.284, 48.887], [-2.5, 49.7],
    [-0.467, 50.305], [1.4, 50.9], [2.37, 51.597], [3.2, 52.2], [3.807, 52.363], [4.4, 52.45],
  ],
  'iberian-new-spain': [
    [-6.6, 36.6], [-8.286, 35.359], [-10, 34], [-11.424, 32.593], [-12.885, 31.033], [-14.4, 29.6],
    [-15.507, 28.768], [-16.597, 27.928], [-17.806, 27.219], [-19, 26.5], [-20.849, 25.288],
    [-21.895, 24.6], [-22.929, 23.904], [-24.063, 23.195], [-25.185, 22.477], [-26.378, 21.809],
    [-27.56, 21.133], [-28.785, 20.571], [-30, 20], [-31.174, 19.591], [-32.341, 19.174],
    [-33.589, 18.83], [-34.831, 18.478], [-36.12, 18.188], [-37.405, 17.889], [-38.705, 17.638],
    [-40.001, 17.379], [-41.279, 17.156], [-42.554, 16.925], [-43.778, 16.716], [-45, 16.5],
    [-46.289, 16.295], [-47.575, 16.082], [-48.878, 15.906], [-50.178, 15.722], [-51.437, 15.578],
    [-52.695, 15.426], [-55.008, 15.2], [-57, 15.05], [-59.343, 14.969], [-61.25, 15.04],
    [-62.418, 15.167], [-63.5, 15.4], [-64.67, 15.911], [-66, 16.4], [-67.416, 16.436],
    [-68.832, 16.462], [-70.416, 16.437], [-72, 16.4], [-74.031, 16.543], [-76.06, 16.774],
    [-78, 17.2], [-79.318, 17.743], [-80.644, 18.278], [-81.817, 18.943], [-83, 19.6],
    [-84.435, 20.778], [-85.9, 21.8], [-87.13, 22.155], [-88.367, 22.5], [-89.684, 22.505],
    [-91, 22.5], [-92.247, 21.853], [-93.483, 21.197], [-94.699, 20.303], [-95.9, 19.4],
  ],
  'portuguese-brazil': [
    [-9.6, 38.5], [-11.063, 36.863], [-12.526, 35.227], [-14, 33.5], [-14.836, 32.478],
    [-15.653, 31.451], [-16.496, 30.374], [-17.321, 29.291], [-17.611, 28.718], [-19, 27],
    [-19.775, 25.973], [-20.536, 24.942], [-21.349, 23.868], [-22.148, 22.789], [-22.897, 21.667],
    [-23.635, 20.541], [-24.222, 19.371], [-24.8, 18.2], [-24.901, 17.128], [-24.892, 16.991],
    [-24.832, 16.882], [-25.489, 15.749], [-25.671, 14.465], [-25.851, 13.181], [-25.983, 11.877],
    [-26.113, 10.572], [-26.307, 9.286], [-26.5, 8], [-26.754, 6.717], [-27.007, 5.433],
    [-27.271, 4.138], [-27.535, 2.843], [-27.853, 1.588], [-28.17, 0.332], [-28.585, -0.834],
    [-29, -2], [-29.658, -3.276], [-30.317, -4.552], [-31.093, -5.724], [-31.872, -6.895],
    [-32.684, -7.948], [-33.5, -9], [-35.096, -10.499], [-36.746, -11.821], [-37.9, -13.3],
    [-37.967, -14.581], [-38.034, -15.861], [-38.017, -17.181], [-38, -18.5], [-38.527, -19.869],
    [-39.064, -21.236], [-39.827, -22.22], [-40.6, -23.2], [-41.813, -23.363], [-43.1, -23.2],
  ],
  'africa-angola-rio': [
    [12.9, -8.9], [11.635, -9.421], [10.367, -9.938], [9.103, -10.459], [7.834, -10.976],
    [6.42, -11.491], [5, -12], [2.787, -12.679], [1.579, -13.017], [0.368, -13.35],
    [-0.909, -13.685], [-2.19, -14.014], [-3.501, -14.348], [-4.816, -14.675], [-6.127, -15.009],
    [-7.443, -15.336], [-8.719, -15.672], [-10, -16], [-11.254, -16.342], [-12.512, -16.676],
    [-13.773, -17.023], [-15.038, -17.363], [-16.298, -17.711], [-17.563, -18.05],
    [-18.817, -18.392], [-20.075, -18.725], [-21.315, -19.056], [-22.559, -19.379],
    [-23.777, -19.694], [-25, -20], [-26.372, -20.354], [-27.75, -20.697], [-29.144, -21.058],
    [-30.545, -21.408], [-31.902, -21.745], [-33.265, -22.071], [-34.525, -22.352],
    [-35.79, -22.623], [-38, -23], [-39.344, -23.095], [-40.69, -23.179], [-41.895, -23.194],
    [-43.1, -23.2],
  ],
  'africa-benin-bahia': [
    [2.3, 6.1], [0.587, 5.091], [-1.127, 4.082], [-3, 3], [-5.033, 1.813], [-6.128, 1.171],
    [-7.223, 0.529], [-8.387, -0.121], [-9.552, -0.77], [-10.776, -1.385], [-12, -2],
    [-13.226, -2.521], [-14.453, -3.04], [-15.768, -3.528], [-17.085, -4.015], [-18.437, -4.494],
    [-19.79, -4.97], [-21.126, -5.461], [-22.464, -5.95], [-23.731, -6.477], [-25, -7],
    [-26.436, -7.724], [-27.877, -8.443], [-29.307, -9.243], [-30.743, -10.038], [-32.05, -10.766],
    [-33.363, -11.489], [-35.5, -12.5], [-36.998, -12.933], [-38.3, -13.2],
  ],
  'africa-senegambia-caribbean': [
    [-17.8, 14.4], [-19.01, 14.36], [-20.22, 14.314], [-21.42, 14.271], [-22.619, 14.222],
    [-23.824, 14.181], [-25.029, 14.133], [-26.254, 14.098], [-27.479, 14.056], [-28.74, 14.031],
    [-30, 14], [-31.455, 13.993], [-32.909, 13.977], [-34.411, 13.987], [-35.913, 13.987],
    [-37.438, 14.002], [-38.963, 14.008], [-40.485, 14.018], [-42.008, 14.019], [-43.504, 14.014],
    [-45, 14], [-46.515, 13.974], [-48.029, 13.939], [-49.629, 13.9], [-51.229, 13.85],
    [-52.772, 13.805], [-54.314, 13.751], [-55.657, 13.71], [-56.999, 13.661], [-59, 13.6],
    [-60.1, 13.568], [-61.1, 13.55], [-62.45, 13.627], [-63.801, 13.696], [-65.401, 13.653],
    [-67, 13.6], [-69.09, 13.107], [-71.302, 12.356], [-71.294, 12.43], [-71.339, 12.451],
    [-71.381, 12.471], [-71.425, 12.487], [-71.466, 12.502], [-71.619, 12.519], [-73.563, 11.502],
    [-74.004, 11.417], [-74.785, 11.174], [-75.8, 10.7],
  ],
};

const corridor = (
  id: string,
  label: string,
  domain: CorridorDomain
): MigrationCorridor => ({ id, label, domain, coordinates: CORRIDOR_PATHS[id] });

/* ============================================================================
 * TAB 2. MIGRATION ROUTES & HAPLOGROUPS
 *
 * Corridors are schematic. They join dated sites and modeled gene flow, and no
 * group walked one exact line. Overland paths follow land (with short straits)
 * and sea paths stay on water, checked with land_water_helper.mjs.
 * ========================================================================== */

export const HUMAN_MIGRATION_ROUTES: HumanMigrationRoute[] = [
  {
    id: 'pan-african-deep-lineages',
    name: 'Pan-African deep lineages',
    era: 'deep',
    dateLabel: 'About 300,000 to 70,000 years ago',
    startYear: -300000,
    endYear: -70000,
    color: '#F4C430',
    summary:
      'Early Homo sapiens populations spread, separated, and met again across Africa for more than 200,000 years. The oldest branches of both the maternal and paternal family trees are still found there.',
    legacy:
      'Khoe-San peoples of southern Africa carry the oldest maternal branches (L0d and L0k). The oldest known paternal branch, A00, turned up in Cameroon and in an African American family’s DNA test.',
    yDna: ['A00', 'A', 'B'],
    mtDna: ['L0', 'L1', 'L2', 'L3 (origin)'],
    corridors: [
      corridor('pan-africa-south', 'East Africa to the Cape', 'overland'),
      corridor('pan-africa-west', 'East Africa to West Africa', 'overland'),
      corridor('pan-africa-north', 'Across a green Sahara to the Maghreb', 'overland'),
    ],
    sites: [
      { name: 'Omo Kibish', place: 'Ethiopia', dateLabel: 'At least 233,000 years ago', note: 'Early modern anatomy', lng: 35.98, lat: 5.4, wikiSlug: 'Omo_remains' },
      { name: 'Jebel Irhoud', place: 'Morocco', dateLabel: 'About 300,000 years ago', note: 'Earliest known Homo sapiens fossils', lng: -8.87, lat: 31.85, wikiSlug: 'Jebel_Irhoud' },
      { name: 'Blombos Cave', place: 'South Africa', dateLabel: 'About 100,000 to 70,000 years ago', note: 'Engraved ochre and shell beads', lng: 21.22, lat: -34.41, wikiSlug: 'Blombos_Cave' },
    ],
    flyTarget: { lng: 18, lat: 2, zoom: 2.5 },
    wikiLinks: [w('Haplogroup L0'), w('Haplogroup L1'), w('Haplogroup L2'), w('Haplogroup A (Y-DNA)'), w('Haplogroup A-L1085'), w('Khoisan'), w('San peoples'), w('African humid period')],
    citations: [CITE.schlebusch2017, CITE.ragsdale2023, CITE.tishkoff2009],
  },
  {
    id: 'early-levant-dispersal',
    name: 'Early dispersals to the Levant',
    era: 'deep',
    dateLabel: 'About 194,000 to 90,000 years ago',
    startYear: -192000,
    endYear: -88000,
    color: '#FBBF24',
    summary:
      'Small groups of modern humans reached the eastern Mediterranean during wet periods, long before the dispersal that peopled the rest of the world.',
    legacy:
      'These groups left little or no trace in people alive today, but early modern humans did pass DNA to Neanderthals more than 200,000 years ago.',
    yDna: ['No ancient DNA recovered'],
    mtDna: ['No ancient DNA recovered'],
    corridors: [corridor('levant', 'Nile Valley and Sinai', 'overland')],
    sites: [
      { name: 'Misliya Cave', place: 'Israel', dateLabel: 'About 177,000 to 194,000 years ago', note: 'Early modern jaw outside Africa', lng: 34.97, lat: 32.74, wikiSlug: 'Misliya_Cave' },
      { name: 'Skhul and Qafzeh', place: 'Israel', dateLabel: 'About 120,000 to 90,000 years ago', note: 'Some of the earliest burials', lng: 35.32, lat: 32.69, wikiSlug: 'Skhul_and_Qafzeh_hominins' },
    ],
    flyTarget: { lng: 35, lat: 24, zoom: 3.6 },
    wikiLinks: [w('Skhul and Qafzeh hominins'), w('Misliya Cave'), w('Early human migrations'), w('Northern route out of Africa', 'Recent_African_origin_of_modern_humans')],
    citations: [CITE.chen2020],
  },
  {
    id: 'out-of-africa-southern-coastal',
    name: 'Out of Africa: southern coastal dispersal',
    era: 'peopling',
    dateLabel: 'About 70,000 to 50,000 years ago',
    startYear: -68000,
    endYear: -48000,
    color: '#5CE1E6',
    summary:
      'A population of perhaps a few thousand people left northeast Africa, crossed into Arabia, and spread along the shores of the Indian Ocean. Nearly all ancestry outside Africa comes from this dispersal.',
    legacy:
      'Every maternal line outside Africa before recent centuries descends from two branches of L3, called M and N. The Neanderthal DNA that all non-Africans share entered this population 50,000–45,000 years ago.',
    debate:
      'A northern exit through Sinai is also plausible, and rising seas have drowned most of the coastal evidence.',
    yDna: ['CT', 'C', 'D', 'F'],
    mtDna: ['L3', 'M', 'N', 'R'],
    corridors: [corridor('ooa-coastal', 'Bab-el-Mandeb to Sundaland', 'overland')],
    sites: [
      { name: 'Bab-el-Mandeb', place: 'Red Sea', dateLabel: 'About 70,000 to 60,000 years ago', note: 'Strait narrowed by low sea level', lng: 43.33, lat: 12.6, wikiSlug: 'Bab_al-Mandab_Strait' },
      { name: 'Jwalapuram', place: 'Andhra Pradesh, India', dateLabel: 'About 74,000 years ago', note: 'Stone tools below and above Toba ash', lng: 78.13, lat: 15.32, wikiSlug: 'Jwalapuram' },
      { name: 'Tam Pa Ling', place: 'Laos', dateLabel: 'At least 46,000 years ago', note: 'Early modern human bones', lng: 103.41, lat: 20.21, wikiSlug: 'Tam_Pa_Ling_Cave' },
    ],
    flyTarget: { lng: 68, lat: 15, zoom: 2.7 },
    wikiLinks: [w('Recent African origin of modern humans'), w('Southern dispersal'), w('Haplogroup L3'), w('Haplogroup M (mtDNA)'), w('Haplogroup N (mtDNA)'), w('Haplogroup CT'), w('Bab al-Mandab Strait'), w('Youngest Toba eruption')],
    citations: [CITE.sumer2025, CITE.bergstrom2020],
  },
  {
    id: 'sunda-to-sahul-first-mariners',
    name: 'Sunda to Sahul: the first mariners',
    era: 'peopling',
    dateLabel: 'About 65,000 to 50,000 years ago',
    startYear: -63000,
    endYear: -48000,
    color: '#22D3EE',
    summary:
      'Even with low sea levels, open water always separated Asia from Sahul, the joined landmass of Australia and New Guinea. People crossed it island by island, with at least one gap of about 90 km.',
    legacy:
      'Aboriginal Australians and Papuans belong to some of the oldest continuous populations outside Africa. Their ancestors also met Denisovans, who contributed about 2–5% of their DNA.',
    debate:
      'Tools at Madjedbebe date to about 65,000 years ago. DNA-based estimates favor arrival nearer 50,000 years ago, so the early date is debated.',
    yDna: ['C1b', 'K2b (S and M)'],
    mtDna: ['M42a', 'N13', 'O', 'P', 'Q', 'S'],
    corridors: [
      corridor('sahul-north', 'Northern route: Sulawesi to New Guinea', 'maritime'),
      corridor('sahul-south', 'Southern route: Flores and Timor to Arnhem Land', 'maritime'),
    ],
    sites: [
      { name: 'Madjedbebe', place: 'Arnhem Land, Australia', dateLabel: 'About 65,000 years ago (debated)', note: 'Ground axes and ochre', lng: 132.89, lat: -12.5, wikiSlug: 'Madjedbebe' },
      { name: 'Leang Tedongnge', place: 'Sulawesi, Indonesia', dateLabel: 'At least 45,500 years ago', note: 'Painting of a warty pig', lng: 119.65, lat: -4.95, wikiSlug: 'Caves_in_the_Maros-Pangkep_karst' },
      { name: 'Lake Mungo', place: 'New South Wales, Australia', dateLabel: 'About 40,000 years ago', note: 'Early cremation and ochre burial', lng: 143.05, lat: -33.75, wikiSlug: 'Lake_Mungo_remains' },
    ],
    flyTarget: { lng: 126, lat: -6, zoom: 3.6 },
    wikiLinks: [w('Sahul'), w('Sundaland'), w('Wallacea'), w('Madjedbebe'), w('Aboriginal Australians'), w('Papuans', 'Indigenous_people_of_New_Guinea'), w('Lake Mungo remains')],
    citations: [CITE.clarkson2017, CITE.larena2021],
  },
  {
    id: 'ancestral-east-asia',
    name: 'Into East Asia',
    era: 'peopling',
    dateLabel: 'About 50,000 to 40,000 years ago',
    startYear: -48000,
    endYear: -38000,
    color: '#A78BFA',
    summary:
      'People moving north from Southeast Asia, and possibly others crossing Siberia, settled East Asia. A man buried near Beijing 40,000 years ago already carried ancestry close to that of living East Asians.',
    legacy:
      'This branch gave rise to most ancestry in East and Southeast Asia and to the larger share of Indigenous American ancestry.',
    yDna: ['K2b', 'C2', 'D', 'N', 'O'],
    mtDna: ['B', 'F', 'M7', 'D4', 'A'],
    corridors: [corridor('east-asia', 'Southeast Asia to the Amur', 'overland')],
    sites: [
      { name: 'Tianyuan Cave', place: 'Beijing, China', dateLabel: 'About 40,000 years ago', note: 'Oldest East Asian genome', lng: 115.87, lat: 39.66, wikiSlug: 'Tianyuan_man' },
      { name: 'Minatogawa', place: 'Okinawa, Japan', dateLabel: 'About 20,000 years ago', note: 'Island settlers', lng: 127.76, lat: 26.13, wikiSlug: 'Minatogawa_Man' },
    ],
    flyTarget: { lng: 112, lat: 34, zoom: 3 },
    wikiLinks: [w('Tianyuan man'), w('Ancestral East Asian', 'Ancient_East_Eurasians'), w('Genetic history of East Asians'), w('Haplogroup O-M175'), w('Haplogroup D (Y-DNA)', 'Haplogroup_D-CTS3946'), w('Jōmon people')],
    citations: [CITE.yang2020, CITE.bergstrom2020],
  },
  {
    id: 'cro-magnon-western-hunter-gatherers',
    name: 'Cro-Magnons & Western Hunter-Gatherers',
    era: 'peopling',
    dateLabel: 'About 47,000 years ago to 5000 BCE',
    startYear: -45000,
    endYear: -5000,
    color: '#60A5FA',
    summary:
      'Modern humans moved up the Danube and along the Mediterranean while Neanderthals still lived in Europe. Ice Age groups came and went. After 14,000 years ago, Western Hunter-Gatherers spread over most of the continent, while an older Magdalenian lineage survived in Iberia.',
    legacy:
      'La Braña 1 (León, Spain) and Cheddar Man (England) likely had dark skin and blue or light eyes. Europeans today carry roughly 10–20% of this ancestry.',
    debate:
      'La Braña 1 belonged to paternal haplogroup C1a2, not to I, the line most common among later hunter-gatherers. Predicting pigment from ancient DNA carries real uncertainty.',
    yDna: ['C1a2 (La Braña 1)', 'I', 'I2a (Cheddar Man)'],
    mtDna: ['U5b', 'U5a', 'U8', 'M (early)'],
    corridors: [corridor('cro-magnon', 'Levant, Danube, and Cantabria', 'overland')],
    sites: [
      { name: 'Bacho Kiro Cave', place: 'Bulgaria', dateLabel: 'About 45,000 years ago', note: 'Neanderthal ancestors only generations back', lng: 25.43, lat: 42.95, wikiSlug: 'Bacho_Kiro_Cave' },
      { name: 'Cro-Magnon', place: 'Dordogne, France', dateLabel: 'About 31,000 years ago', note: 'The find that gave the popular name', lng: 1.01, lat: 44.94, wikiSlug: 'Cro-Magnon_rock_shelter' },
      { name: 'El Mirón Cave', place: 'Cantabria, Spain', dateLabel: 'About 18,700 years ago', note: 'The “Red Lady”', lng: -3.45, lat: 43.25, wikiSlug: 'Red_Lady_of_El_Mirón' },
      { name: 'La Braña', place: 'León, Spain', dateLabel: 'About 7,000 years ago', note: 'First complete Mesolithic European genome', lng: -5.38, lat: 42.9, wikiSlug: 'Western_hunter-gatherer' },
      { name: 'Cheddar Man', place: 'Somerset, England', dateLabel: 'About 8300 BCE', note: 'Britain’s oldest near-complete skeleton', lng: -2.77, lat: 51.28, wikiSlug: 'Cheddar_Man' },
    ],
    flyTarget: { lng: 12, lat: 45, zoom: 3.4 },
    wikiLinks: [w('Cro-Magnon'), w('Western hunter-gatherer'), w('Cheddar Man'), w('Red Lady of El Mirón'), w('Magdalenian'), w('Haplogroup I-M170'), w('Haplogroup U (mtDNA)', 'Haplogroup_U'), w('Cave of Altamira')],
    citations: [CITE.olalde2014, CITE.posth2023, CITE.brace2019],
  },
  {
    id: 'ancient-north-eurasians',
    name: 'Ancient North Eurasians',
    era: 'peopling',
    dateLabel: 'About 32,000 to 15,000 years ago',
    startYear: -30000,
    endYear: -13000,
    color: '#818CF8',
    summary:
      'Mammoth hunters of Ice Age Siberia left descendants on both sides of the world. The genome of a boy buried at Mal’ta near Lake Baikal, about 24,000 years ago, connects them.',
    legacy:
      'An estimated 14–38% of Indigenous American ancestry, and a large part of Steppe ancestry in Europeans and South Asians, comes from this population. That is why Europeans and Native Americans share more DNA than geography suggests.',
    yDna: ['P1 (Yana)', 'R* (Mal’ta boy)', 'Q'],
    mtDna: ['U', 'U2', 'R'],
    corridors: [
      corridor('ane-east', 'Altai, Baikal, and the Arctic coast', 'overland'),
      corridor('ane-west', 'West to the Volga', 'overland'),
    ],
    sites: [
      { name: 'Yana RHS', place: 'Arctic Siberia', dateLabel: 'About 31,000 years ago', note: 'Life above the Arctic Circle', lng: 135.42, lat: 70.72, wikiSlug: 'Yana_Rhinoceros_Horn_Site' },
      { name: 'Mal’ta', place: 'Lake Baikal, Russia', dateLabel: 'About 24,000 years ago', note: 'The MA-1 genome', lng: 103.52, lat: 52.85, wikiSlug: "Mal'ta–Buret'_culture" },
    ],
    flyTarget: { lng: 95, lat: 57, zoom: 2.7 },
    wikiLinks: [w('Ancient North Eurasian'), w('Mal’ta–Buret’ culture', "Mal'ta–Buret'_culture"), w('Yana Rhinoceros Horn Site'), w('Haplogroup R (Y-DNA)'), w('Haplogroup Q-M242'), w('Eastern hunter-gatherer')],
    citations: [CITE.raghavan2014],
  },
  {
    id: 'beringia-peopling-of-the-americas',
    name: 'Beringia & the Kelp Highway',
    era: 'peopling',
    dateLabel: 'About 23,000 to 14,000 years ago',
    startYear: -21000,
    endYear: -12000,
    color: '#FF7B39',
    summary:
      'People from Siberia lived in or near Beringia, then moved south by boat along the Pacific coast and later through the ice-free corridor. They reached southern Chile by about 14,500 years ago.',
    legacy:
      'Most Indigenous peoples of the Americas descend from this founding population. Its maternal lines, A2, B2, C1, and D1, still run through hundreds of millions of people from Alaska to Argentina, including many who identify as Mestizo, Chicano, or Latino.',
    debate:
      'Footprints at White Sands, New Mexico, date to about 23,000–21,000 years ago. Critics questioned the first dates, and later tests on pollen and quartz supported them. The rare haplogroup X2a also came from Siberia, not from Europe.',
    yDna: ['Q-M242', 'Q-M3', 'Q-Z780', 'C2 (later, northern)'],
    mtDna: ['A2', 'B2', 'C1', 'D1', 'D4h3a', 'X2a'],
    corridors: [
      corridor('kelp-highway', 'Kelp Highway: Pacific coast by boat', 'maritime'),
      corridor('americas-interior', 'Beringia, the ice-free corridor, and south to Patagonia', 'overland'),
    ],
    sites: [
      { name: 'White Sands footprints', place: 'New Mexico, USA', dateLabel: 'About 23,000 to 21,000 years ago', note: 'Human tracks beside an Ice Age lake', lng: -106.33, lat: 32.78, wikiSlug: 'White_Sands_footprints' },
      { name: 'Monte Verde', place: 'Chile', dateLabel: 'About 14,500 years ago', note: 'Camp with preserved wood and plants', lng: -73.2, lat: -41.5, wikiSlug: 'Monte_Verde' },
      { name: 'Anzick-1', place: 'Montana, USA', dateLabel: 'About 12,700 years ago', note: 'Genome of a Clovis child', lng: -110.66, lat: 46, wikiSlug: 'Anzick-1' },
      { name: 'Hoyo Negro (Naia)', place: 'Yucatán, Mexico', dateLabel: 'About 13,000 years ago', note: 'mtDNA haplogroup D1', lng: -87.49, lat: 20.18, wikiSlug: 'Naia_(skeleton)' },
      { name: 'Lagoa Santa (Luzia)', place: 'Minas Gerais, Brazil', dateLabel: 'About 11,500 years ago', note: 'Early South American skeleton', lng: -43.93, lat: -19.6, wikiSlug: 'Luzia_Woman' },
    ],
    flyTarget: { lng: -128, lat: 38, zoom: 2.2 },
    wikiLinks: [w('Peopling of the Americas'), w('Beringia'), w('Coastal migration (Americas)'), w('White Sands footprints'), w('Genetic history of the Indigenous peoples of the Americas'), w('Haplogroup Q-M242'), w('Haplogroup X (mtDNA)'), w('Monte Verde'), w('Clovis culture')],
    citations: [CITE.bennett2021, CITE.raghavan2014, CITE.morenoMayar2018],
  },
  {
    id: 'anatolian-neolithic-farmers',
    name: 'Anatolian Neolithic farmers',
    era: 'farming',
    dateLabel: 'About 7000 to 5000 BCE',
    startYear: -7000,
    endYear: -5000,
    color: '#34D399',
    summary:
      'Farming families from Anatolia and the Aegean carried wheat, sheep, cattle, and pottery into Europe along two roads: up the Danube, and by sea along the northern Mediterranean to Iberia.',
    legacy:
      'This is the largest single source of Iberian ancestry, and it is higher still in Sardinia. Ötzi the Iceman carried it almost unmixed with Steppe ancestry.',
    yDna: ['G2a', 'H2', 'I2a (absorbed)'],
    mtDna: ['N1a', 'K1a', 'T2', 'J1c', 'H', 'X2b'],
    corridors: [
      corridor('cardial-sea', 'Cardial Ware route by sea to Iberia', 'maritime'),
      corridor('anatolia-danube', 'Danube route to central Europe', 'overland'),
    ],
    sites: [
      { name: 'Çatalhöyük', place: 'Türkiye', dateLabel: 'About 7100 BCE', note: 'Large early farming town', lng: 32.83, lat: 37.67, wikiSlug: 'Çatalhöyük' },
      { name: 'Cova de l’Or', place: 'Valencia, Spain', dateLabel: 'About 5500 BCE', note: 'Shell-impressed Cardial pottery', lng: -0.36, lat: 38.86, wikiSlug: 'Cardium_pottery' },
      { name: 'Ötzi', place: 'Ötztal Alps', dateLabel: 'About 3230 BCE', note: 'More than 90% farmer ancestry', lng: 10.84, lat: 46.78, wikiSlug: 'Ötzi' },
    ],
    flyTarget: { lng: 14, lat: 42, zoom: 3.5 },
    wikiLinks: [w('Early European Farmers'), w('Anatolian hunter-gatherers', 'Anatolian_hunter-gatherers'), w('Cardium pottery'), w('Linear Pottery culture'), w('Neolithic Europe'), w('Haplogroup G-M201'), w('Ötzi')],
    citations: [CITE.hofmanova2016, CITE.feldman2019, CITE.olalde2019],
  },
  {
    id: 'yamnaya-steppe-pastoralists',
    name: 'Yamnaya & Bell Beaker expansion',
    era: 'farming',
    dateLabel: 'About 3300 to 2000 BCE',
    startYear: -3300,
    endYear: -2000,
    color: '#F87171',
    summary:
      'Herders from the grasslands north of the Black Sea spread west with wagons, cattle, and probably early Indo-European languages. Their descendants in the Corded Ware and Bell Beaker cultures reached the Atlantic and Iberia.',
    legacy:
      'By about 2000 BCE, newcomers with Steppe ancestry had replaced about 40% of Iberia’s ancestry and nearly 100% of its Y chromosomes. The paternal line R1b-DF27 dates from this time and is carried by about 40% of Iberian men and up to 70% of Basque men.',
    debate:
      'Yamnaya men mostly carried R1b-Z2103, a sister of the western European lines. How male lines were replaced, through violence, status, disease, or marriage customs, is unknown.',
    yDna: ['R1b-Z2103 (Yamnaya)', 'R1b-L51 to DF27 (Iberia)', 'R1a-M417 (Corded Ware)'],
    mtDna: ['U5a', 'U4', 'W', 'I', 'T1a', 'H'],
    corridors: [corridor('steppe-west', 'Pontic–Caspian steppe to Iberia', 'overland')],
    sites: [
      { name: 'Pontic–Caspian steppe', place: 'Ukraine and southern Russia', dateLabel: 'About 3300 BCE', note: 'Yamnaya heartland', lng: 38, lat: 47.8, wikiSlug: 'Yamnaya_culture' },
      { name: 'El Argar', place: 'Almería, Spain', dateLabel: 'About 2200 BCE', note: 'Bronze Age state with Steppe-derived male lines', lng: -1.91, lat: 37.25, wikiSlug: 'Argaric_culture' },
      { name: 'Stonehenge region', place: 'Wiltshire, England', dateLabel: 'About 2400 BCE', note: 'Beaker migrants replaced about 90% of Britain’s ancestry', lng: -1.826, lat: 51.179, wikiSlug: 'Amesbury_Archer' },
    ],
    flyTarget: { lng: 18, lat: 47, zoom: 3.2 },
    wikiLinks: [w('Yamnaya culture'), w('Western Steppe Herders'), w('Bell Beaker culture'), w('Corded Ware culture'), w('Steppe theory'), w('Haplogroup R1b'), w('Haplogroup R-DF27'), w('Haplogroup R1a'), w('Proto-Indo-Europeans')],
    citations: [CITE.haak2015, CITE.olalde2018, CITE.olalde2019, CITE.soleMorata2017],
  },
  {
    id: 'steppe-to-south-asia',
    name: 'Steppe herders to South Asia',
    era: 'farming',
    dateLabel: 'About 2000 to 1000 BCE',
    startYear: -2000,
    endYear: -1000,
    color: '#FB7185',
    summary:
      'Descendants of Steppe herders moved through Central Asia and mixed with the people of the declining Indus cities. They likely brought early Indo-Aryan languages.',
    legacy:
      'Most South Asians today descend from mixtures of two ancestral populations, one with Steppe ancestry and one without. Neither exists in unmixed form.',
    yDna: ['R1a-Z93'],
    mtDna: ['M (mostly local)', 'U2', 'R'],
    corridors: [corridor('steppe-south-asia', 'Volga, Oxus, and Indus', 'overland')],
    sites: [
      { name: 'Sintashta', place: 'Chelyabinsk Oblast, Russia', dateLabel: 'About 2000 BCE', note: 'Earliest known chariots', lng: 60.19, lat: 52.49, wikiSlug: 'Sintashta' },
      { name: 'Swat Valley', place: 'Pakistan', dateLabel: 'About 1200 BCE', note: 'Graves with Steppe ancestry', lng: 72.36, lat: 34.75, wikiSlug: 'Gandhara_grave_culture' },
    ],
    flyTarget: { lng: 68, lat: 40, zoom: 3 },
    wikiLinks: [w('Indo-Aryan migrations'), w('Genetics and archaeogenetics of South Asia'), w('Sintashta culture'), w('Haplogroup R-Z93', 'Haplogroup_R1a'), w('Indus Valley Civilisation')],
    citations: [CITE.narasimhan2019, CITE.reich2009],
  },
  {
    id: 'yellow-yangtze-farmers',
    name: 'Yellow River & Yangtze farmers',
    era: 'farming',
    dateLabel: 'About 6000 to 1000 BCE',
    startYear: -6000,
    endYear: -1000,
    color: '#E879F9',
    summary:
      'Millet farmers of the Yellow River and rice farmers of the Yangtze grew quickly and spread their crops, languages, and genes across East and Southeast Asia and up to the Tibetan Plateau.',
    legacy:
      'Haplogroup O is now carried by most men in China, Korea, Vietnam, and much of Southeast Asia. Tibetans combine Yellow River farmer ancestry with older plateau ancestry that includes the Denisovan EPAS1 variant.',
    yDna: ['O-M122', 'O-M95', 'O-M119'],
    mtDna: ['D4', 'B4', 'F1', 'M7'],
    corridors: [
      corridor('yellow-river-south', 'Yellow River to mainland Southeast Asia', 'overland'),
      corridor('yellow-river-tibet', 'Yellow River to the Tibetan Plateau', 'overland'),
      corridor('yangtze-coast', 'Yangtze to the Taiwan Strait', 'overland'),
    ],
    sites: [
      { name: 'Banpo', place: 'Xi’an, China', dateLabel: 'About 4700 BCE', note: 'Yangshao millet village', lng: 109.05, lat: 34.27, wikiSlug: 'Banpo' },
      { name: 'Hemudu', place: 'Zhejiang, China', dateLabel: 'About 5000 BCE', note: 'Early rice farming', lng: 121.35, lat: 29.96, wikiSlug: 'Hemudu_culture' },
    ],
    flyTarget: { lng: 107, lat: 28, zoom: 3.4 },
    wikiLinks: [w('Yangshao culture'), w('Hemudu culture'), w('Haplogroup O-M175'), w('Sino-Tibetan languages'), w('Neolithic China', 'List_of_Neolithic_cultures_of_China'), w('History of rice cultivation')],
    citations: [CITE.yang2020],
  },
  {
    id: 'austronesian-polynesian-expansion',
    name: 'Austronesian & Polynesian expansion',
    era: 'farming',
    dateLabel: 'About 3000 BCE to 1250 CE',
    startYear: -3000,
    endYear: 1250,
    color: '#2DD4BF',
    summary:
      'Sailors from Taiwan settled the Philippines, Indonesia, and the Pacific in outrigger and double-hulled canoes. They reached Madagascar in the west and Rapa Nui in the east, the widest spread of any language family before 1500.',
    legacy:
      'The maternal “Polynesian motif” (B4a1a1a) marks this voyage from the Bismarck Sea to Hawaii. Many Polynesian men carry paternal lines picked up in New Guinea. Polynesians and people from what is now Colombia met and had children around 1200 CE.',
    yDna: ['O-M119', 'O-M122', 'C1b (from Near Oceania)'],
    mtDna: ['B4a1a1 (Polynesian motif)', 'E'],
    corridors: [
      corridor('austronesian-core', 'Taiwan to Samoa and Tahiti', 'maritime'),
      corridor('polynesia-hawaii', 'Tahiti to Hawaii', 'maritime'),
      corridor('polynesia-rapa-nui', 'Tahiti to Rapa Nui', 'maritime'),
      corridor('polynesia-aotearoa', 'Society Islands to Aotearoa New Zealand', 'maritime'),
      corridor('austronesian-madagascar', 'Borneo to Madagascar', 'maritime'),
    ],
    sites: [
      { name: 'Teouma', place: 'Vanuatu', dateLabel: 'About 1000 BCE', note: 'Lapita cemetery with ancient DNA', lng: 168.38, lat: -17.79, wikiSlug: 'Teouma' },
      { name: 'Taputapuātea', place: 'Raʻiātea, French Polynesia', dateLabel: 'About 1000 CE', note: 'Sacred center of eastern Polynesia', lng: -151.37, lat: -16.84, wikiSlug: 'Taputapuatea_marae' },
      { name: 'Rapa Nui', place: 'Chile', dateLabel: 'About 1200 CE', note: 'Eastern edge of Polynesia', lng: -109.35, lat: -27.12, wikiSlug: 'Easter_Island' },
    ],
    flyTarget: { lng: 178, lat: -8, zoom: 2 },
    wikiLinks: [w('Austronesian peoples'), w('Lapita culture'), w('Polynesian navigation'), w('Haplogroup B (mtDNA)'), w('Polynesians'), w('Malagasy peoples'), w('Pre-Columbian contact theories', 'Pre-Columbian_transoceanic_contact_theories'), w('Māori people')],
    citations: [CITE.skoglund2016, CITE.ioannidis2020],
  },
  {
    id: 'bantu-expansion',
    name: 'Bantu expansion',
    era: 'farming',
    dateLabel: 'About 3000 BCE to 1000 CE',
    startYear: -3000,
    endYear: 1000,
    color: '#A3E635',
    summary:
      'Farmers from the borderland of Nigeria and Cameroon spread across central, eastern, and southern Africa over 4,000 years, first with yams and oil palm and later with iron and cattle.',
    legacy:
      'More than 300 million people speak Bantu languages today. Because the slave trade took so many people from Bantu-speaking Angola and Kongo, this expansion also shapes ancestry in Brazil, Colombia, Cuba, and the United States.',
    yDna: ['E1b1a (E-M2)', 'B2a'],
    mtDna: ['L2a', 'L3e', 'L3b', 'L0a', 'L1c'],
    corridors: [
      corridor('bantu-east', 'Great Lakes to KwaZulu-Natal', 'overland'),
      corridor('bantu-west', 'Congo Basin to Angola and Botswana', 'overland'),
    ],
    sites: [
      { name: 'Shum Laka', place: 'Cameroon', dateLabel: 'About 6000 to 1000 BCE', note: 'Rock shelter near the homeland, with ancient DNA', lng: 10.08, lat: 5.86, wikiSlug: 'Shum_Laka' },
      { name: 'Great Zimbabwe', place: 'Zimbabwe', dateLabel: 'About 1100 to 1450 CE', note: 'Capital built by Bantu-speaking Shona', lng: 30.93, lat: -20.27, wikiSlug: 'Great_Zimbabwe' },
    ],
    flyTarget: { lng: 22, lat: -8, zoom: 2.9 },
    wikiLinks: [w('Bantu expansion'), w('Bantu peoples'), w('Haplogroup E-M2'), w('Shum Laka'), w('Nok culture'), w('Kingdom of Kongo')],
    citations: [CITE.fortesLima2024, CITE.tishkoff2009],
  },
  {
    id: 'paleo-inuit-thule-arctic',
    name: 'Paleo-Inuit & Thule across the Arctic',
    era: 'farming',
    dateLabel: 'About 3000 BCE to 1300 CE',
    startYear: -3000,
    endYear: 1300,
    color: '#BAE6FD',
    summary:
      'A later migration from Siberia settled the North American Arctic as far as Greenland. After about 1000 CE, Thule whalers, the ancestors of today’s Inuit, spread east from Alaska.',
    legacy:
      'The Paleo-Inuit way of life disappeared by about 1300 CE. Paleo-Inuit ancestry partly survives in Na-Dene-speaking peoples, including the Diné (Navajo) and Apache of the Southwest.',
    yDna: ['Q', 'C2'],
    mtDna: ['D2a', 'A2a', 'A2b', 'D4b1a'],
    corridors: [corridor('arctic', 'Chukotka to Greenland', 'overland')],
    sites: [
      { name: 'Saqqaq', place: 'Disko Bay, Greenland', dateLabel: 'About 2000 BCE', note: 'First ancient human genome sequenced (2010)', lng: -51.94, lat: 70.01, wikiSlug: 'Saqqaq_culture' },
      { name: 'Cape Krusenstern', place: 'Alaska, USA', dateLabel: 'From about 3000 BCE', note: 'Beach ridges with 5,000 years of settlement', lng: -163.5, lat: 67.41, wikiSlug: 'Cape_Krusenstern_National_Monument' },
    ],
    flyTarget: { lng: -110, lat: 70, zoom: 2.6 },
    wikiLinks: [w('Paleo-Inuit', 'Paleo-Eskimo'), w('Thule people'), w('Saqqaq culture'), w('Dorset culture'), w('Inuit'), w('Na-Dene languages')],
    citations: [CITE.raghavanArctic2014, CITE.flegontov2019],
  },
  {
    id: 'visigoths-suebi-to-hispania',
    name: 'Visigoths & Suebi into Hispania',
    era: 'historical',
    dateLabel: '376 to 585 CE',
    startYear: 376,
    endYear: 585,
    color: '#94A3B8',
    summary:
      'Suebi, Vandals, and Alans crossed the Rhine and entered Hispania in 409. Visigoths followed from Gaul and ruled most of the peninsula from Toledo until 711.',
    legacy:
      'Germanic kings changed law, names, and politics more than ancestry. Ancient DNA shows individual migrants from central and northern Europe living among a Hispano-Roman population that stayed largely continuous.',
    yDna: ['I1', 'R1b-U106'],
    mtDna: ['No distinctive lineage'],
    corridors: [
      corridor('visigoths', 'Visigoths: Danube, Rome, Toulouse, Toledo', 'overland'),
      corridor('suebi', 'Suebi: Rhine to Braga', 'overland'),
    ],
    sites: [
      { name: 'Toledo', place: 'Spain', dateLabel: '6th century to 711', note: 'Visigothic capital', lng: -4.03, lat: 39.86, wikiSlug: 'Visigothic_Kingdom' },
      { name: 'Braga', place: 'Portugal', dateLabel: '409 to 585', note: 'Capital of the Suebi', lng: -8.42, lat: 41.55, wikiSlug: 'Kingdom_of_the_Suebi' },
    ],
    flyTarget: { lng: 9, lat: 44, zoom: 3.7 },
    wikiLinks: [w('Visigoths'), w('Visigothic Kingdom'), w('Suebi'), w('Kingdom of the Suebi'), w('Vandals'), w('Alans'), w('Migration Period'), w('Haplogroup I-M253')],
    citations: [CITE.carrion2026, CITE.olalde2019],
  },
  {
    id: 'amazigh-arab-al-andalus',
    name: 'Amazigh & Arab migration to al-Andalus',
    era: 'historical',
    dateLabel: '711 to 1492 CE',
    startYear: 711,
    endYear: 1492,
    color: '#10B981',
    summary:
      'Mostly Amazigh (Berber) soldiers under Tariq ibn Ziyad crossed the Strait of Gibraltar in 711. Settlers from North Africa and smaller numbers of Arabs and Syrians followed, and many Iberians converted to Islam.',
    legacy:
      'Present-day Spaniards carry 0–11% northwest African ancestry, dated mainly to 860–1120 CE. It is highest in the west, including Galicia, and close to zero among Basques.',
    yDna: ['E-M81 (Amazigh)', 'J1 (Arab)'],
    mtDna: ['U6', 'M1', 'L'],
    corridors: [
      corridor('amazigh', 'Atlas Mountains to western Iberia', 'overland'),
      corridor('umayyad', 'Damascus to Córdoba and Toledo', 'overland'),
    ],
    sites: [
      { name: 'Guadalete', place: 'Cádiz, Spain', dateLabel: '711', note: 'Defeat of King Roderic', lng: -5.95, lat: 36.6, wikiSlug: 'Battle_of_Guadalete' },
      { name: 'Córdoba', place: 'Andalusia, Spain', dateLabel: '756 to 1031', note: 'Umayyad capital', lng: -4.78, lat: 37.88, wikiSlug: 'Umayyad_state_of_Córdoba' },
      { name: 'Granada', place: 'Andalusia, Spain', dateLabel: '1238 to 1492', note: 'Last Muslim-ruled state in Iberia', lng: -3.59, lat: 37.18, wikiSlug: 'Emirate_of_Granada' },
    ],
    flyTarget: { lng: 4, lat: 35, zoom: 3.7 },
    wikiLinks: [w('Al-Andalus'), w('Berbers'), w('Tariq ibn Ziyad'), w('Haplogroup E-M81', 'Haplogroup_E-M215'), w('Haplogroup J-M267'), w('Moors'), w('Morisco'), w('Expulsion of the Moriscos')],
    citations: [CITE.bycroft2019, CITE.adams2008],
  },
  {
    id: 'sephardic-diaspora',
    name: 'Sephardic diaspora',
    era: 'historical',
    dateLabel: '1391 to 1700 CE',
    startYear: 1391,
    endYear: 1700,
    color: '#C4B5FD',
    summary:
      'Massacres in 1391, the Alhambra Decree of 1492, and forced conversion in Portugal in 1497 scattered Iberian Jews. Many went to North Africa and the Ottoman Empire, and later to Amsterdam. Others stayed as New Christians (conversos), and some of them sailed to the Americas despite legal bans.',
    legacy:
      'About 23% of 6,500 Latin Americans in one study showed more than 5% ancestry related to Sephardic, eastern, or southern Mediterranean people, probably in large part from conversos.',
    yDna: ['J2', 'J1', 'E1b1b', 'G', 'T'],
    mtDna: ['T2e (Sephardic motif)', 'HV', 'K1a'],
    corridors: [
      corridor('sephardic-ottoman', 'Valencia to Thessaloniki', 'maritime'),
      corridor('sephardic-amsterdam', 'Lisbon to Amsterdam', 'maritime'),
    ],
    sites: [
      { name: 'Toledo', place: 'Spain', dateLabel: 'Until 1492', note: 'Synagogue of El Tránsito', lng: -4.03, lat: 39.855, wikiSlug: 'Synagogue_of_El_Tránsito' },
      { name: 'Thessaloniki', place: 'Greece', dateLabel: 'From 1492', note: 'Ladino-speaking majority for centuries', lng: 22.94, lat: 40.64, wikiSlug: 'History_of_the_Jews_in_Thessaloniki' },
      { name: 'Amsterdam', place: 'Netherlands', dateLabel: 'From about 1600', note: 'Portuguese Synagogue', lng: 4.905, lat: 52.367, wikiSlug: 'Portuguese_Synagogue_(Amsterdam)' },
    ],
    flyTarget: { lng: 8, lat: 42, zoom: 3.5 },
    wikiLinks: [w('Sephardic Jews'), w('Alhambra Decree'), w('Converso'), w('Crypto-Judaism'), w('New Christian'), w('Judaeo-Spanish'), w('Spanish Inquisition'), w('Portuguese Inquisition')],
    citations: [CITE.chacon2018, CITE.adams2008, CITE.bedford2012],
  },
  {
    id: 'iberian-atlantic-migration',
    name: 'Spanish & Portuguese settlers to the Americas',
    era: 'historical',
    dateLabel: '1492 to 1820 CE',
    startYear: 1492,
    endYear: 1820,
    color: '#EAB308',
    summary:
      'Andalusians, Extremadurans, and Castilians led the early Spanish migration, joined later by Basques, Galicians, and Canary Islanders. Portuguese settlers came mostly from Minho, Lisbon, Madeira, and the Azores.',
    legacy:
      'Most early settlers were men. Across Latin America, European ancestry is much higher in paternal lines than in maternal ones, a record of conquest, coercion, and unequal power as well as marriage.',
    yDna: ['R1b-DF27', 'E-M81', 'J2', 'I2'],
    mtDna: ['H', 'U5', 'J', 'T', 'U6 (Canaries)'],
    corridors: [
      corridor('iberian-new-spain', 'Seville, Canaries, Caribbean, Veracruz', 'maritime'),
      corridor('portuguese-brazil', 'Lisbon, Cape Verde, Salvador, Rio', 'maritime'),
    ],
    sites: [
      { name: 'Seville', place: 'Spain', dateLabel: '1503 to 1717', note: 'Casa de Contratación licensed passengers', lng: -5.99, lat: 37.38, wikiSlug: 'Casa_de_Contratación' },
      { name: 'Santo Domingo', place: 'Dominican Republic', dateLabel: 'From 1496', note: 'First lasting European city in the Americas', lng: -69.93, lat: 18.47, wikiSlug: 'Santo_Domingo' },
      { name: 'Salvador', place: 'Bahia, Brazil', dateLabel: 'From 1549', note: 'First capital of Brazil', lng: -38.51, lat: -12.97, wikiSlug: 'Salvador,_Bahia' },
    ],
    flyTarget: { lng: -45, lat: 15, zoom: 2.3 },
    wikiLinks: [w('Spanish colonization of the Americas'), w('Colonial Brazil'), w('Mestizo'), w('Casta'), w('Canary Islanders'), w('Criollo people'), w('Extremadura')],
    citations: [CITE.wang2008, CITE.chacon2018, CITE.homburger2015],
  },
  {
    id: 'african-diaspora-forced-migration',
    name: 'Forced African migration to the Americas',
    era: 'historical',
    dateLabel: '1501 to 1866 CE',
    startYear: 1501,
    endYear: 1866,
    color: '#4ADE80',
    summary:
      'Slave traders forced about 12.5 million Africans onto ships, and about 10.7 million survived the crossing. Brazil received the most, followed by the Caribbean and Spanish mainland ports such as Cartagena and Veracruz.',
    legacy:
      'Ancestry from Angola and Kongo is common in Brazil’s southeast, and Yoruba and Fon ancestry in Bahia. Enslaved Africans and their descendants are founding ancestors in every country of Latin America, including those that long denied it.',
    yDna: ['E1b1a (E-M2)', 'E-M33', 'B2'],
    mtDna: ['L1', 'L2', 'L3'],
    corridors: [
      corridor('africa-angola-rio', 'Luanda to Rio de Janeiro', 'maritime'),
      corridor('africa-benin-bahia', 'Bight of Benin to Salvador', 'maritime'),
      corridor('africa-senegambia-caribbean', 'Senegambia to the Caribbean and Cartagena', 'maritime'),
    ],
    sites: [
      { name: 'Luanda', place: 'Angola', dateLabel: '1576 to the 1860s', note: 'Largest embarkation port', lng: 13.23, lat: -8.81, wikiSlug: 'Luanda' },
      { name: 'Ouidah', place: 'Benin', dateLabel: '17th to 19th centuries', note: 'Major port of the Bight of Benin', lng: 2.09, lat: 6.36, wikiSlug: 'Ouidah' },
      { name: 'Valongo Wharf', place: 'Rio de Janeiro, Brazil', dateLabel: '1811 to 1831', note: 'About 900,000 people landed', lng: -43.187, lat: -22.897, wikiSlug: 'Valongo_Wharf' },
      { name: 'Cartagena', place: 'Colombia', dateLabel: '16th to 18th centuries', note: 'Main slave port of Spanish South America', lng: -75.55, lat: 10.42, wikiSlug: 'Cartagena,_Colombia' },
    ],
    flyTarget: { lng: -25, lat: 0, zoom: 2.4 },
    wikiLinks: [w('Atlantic slave trade'), w('Middle Passage'), w('African diaspora in the Americas'), w('Afro-Brazilians'), w('Yoruba people'), w('Valongo Wharf'), w('Palmares (quilombo)')],
    citations: [CITE.fortesLima2024, CITE.nunes2025],
  },
];

/* ============================================================================
 * TAB 3. SPANISH & PORTUGUESE DESCENT
 * ========================================================================== */

export const IBERIAN_LAYERS_NOTE =
  'These layers overlap, so they don’t add up to 100%. The first three describe deep prehistory in a three-part model. The later layers arrived in people who already carried that mix, and each study measures them differently.';

export const IBERIAN_ANCESTRAL_LAYERS: IberianAncestralLayer[] = [
  {
    id: 'iberian-hunter-gatherers',
    order: 1,
    name: 'Ice Age hunter-gatherers',
    period: 'About 40,000 years ago to 5500 BCE',
    color: '#60A5FA',
    lowPct: 10,
    highPct: 15,
    shareLabel: 'About 10–15%',
    confidence: 'medium',
    measure: 'Genome-wide share in three-source models',
    summary:
      'Iberia sheltered people through the Ice Age. The “Red Lady” of El Mirón and later foragers kept a Magdalenian lineage that vanished elsewhere, while La Braña 1 in León shows Western Hunter-Gatherer ancestry from beyond the Pyrenees. Farmers later absorbed these groups, and their share rose again around 4000 BCE.',
    geography: 'Present across the peninsula, and slightly higher in the north.',
    haplogroups: ['Y: I2a, C1a2', 'mtDNA: U5b'],
    relatedRouteId: 'cro-magnon-western-hunter-gatherers',
    wikiLinks: [w('Red Lady of El Mirón'), w('Western hunter-gatherer'), w('Cave of Altamira'), w('Magdalenian'), w('Prehistoric Iberia')],
    citations: [CITE.olalde2019, CITE.olalde2014, CITE.posth2023],
  },
  {
    id: 'iberian-anatolian-farmers',
    order: 2,
    name: 'Anatolian farmers',
    period: 'About 5700 to 3000 BCE',
    color: '#34D399',
    lowPct: 50,
    highPct: 55,
    shareLabel: 'About 50–55%',
    confidence: 'medium',
    measure: 'Genome-wide share in three-source models',
    summary:
      'Families with roots in Anatolia sailed along the Mediterranean with sheep, wheat, and pottery pressed with cockle shells. They built Iberia’s first villages and, later, the megaliths of Antequera and the walled town of Los Millares. They remain the largest source of Iberian ancestry.',
    geography: 'High everywhere, as in the rest of southern Europe.',
    haplogroups: ['Y: G2a, I2a', 'mtDNA: K1a, J1c, H, T2'],
    relatedRouteId: 'anatolian-neolithic-farmers',
    wikiLinks: [w('Early European Farmers'), w('Cardium pottery'), w('Los Millares'), w('Dolmen of Menga'), w('Neolithic Europe')],
    citations: [CITE.olalde2019, CITE.haak2015, CITE.hofmanova2016],
  },
  {
    id: 'iberian-steppe-bell-beaker',
    order: 3,
    name: 'Steppe & Bell Beaker newcomers',
    period: 'About 2500 to 2000 BCE',
    color: '#F87171',
    lowPct: 25,
    highPct: 30,
    shareLabel: 'About 25–30%',
    confidence: 'medium',
    measure: 'Genome-wide Steppe share in three-source models',
    summary:
      'People from central Europe with Steppe ancestry arrived and, by about 2000 BCE, had replaced about 40% of Iberia’s ancestry and nearly 100% of its male lines. Their Y-DNA line R1b-DF27 still dominates. Celtiberians, Lusitanians, Iberians, and the ancestors of the Basques all descend from this mixture.',
    geography:
      'Present-day Basques look like a typical Iron Age Iberian population that missed the later Roman-era and North African mixing. Their language, Euskara, is older than the Celtic and Latin around it, so calling them Celtiberian would be wrong.',
    haplogroups: ['Y: R1b-DF27 (about 40% of men, up to 70% of Basque men)', 'mtDNA: mostly local'],
    relatedRouteId: 'yamnaya-steppe-pastoralists',
    wikiLinks: [w('Bell Beaker culture'), w('Haplogroup R-DF27'), w('Celtiberians'), w('Iberians'), w('Lusitanians'), w('Origin of the Basques'), w('Basque language'), w('Argaric culture')],
    citations: [CITE.olalde2019, CITE.soleMorata2017, CITE.haak2015],
  },
  {
    id: 'iberian-phoenician-greek-roman',
    order: 4,
    name: 'Phoenicians, Greeks & Roman Hispania',
    period: 'About 900 BCE to 472 CE',
    color: '#F4C430',
    lowPct: 5,
    highPct: 25,
    shareLabel: 'About 5–25%, depending on the model',
    confidence: 'low',
    measure: 'Genome-wide shift toward Italy and the eastern Mediterranean',
    summary:
      'Phoenicians founded Gadir (Cádiz), and Greeks founded Emporion (Empúries). Rome then ruled for more than six centuries, from 218 BCE. Ancient DNA from Roman-era cemeteries shows many people with eastern Mediterranean and North African ancestry, especially in the center and south.',
    geography: 'Strongest in the south and along the Mediterranean coast. Close to absent in many Basques.',
    haplogroups: ['Y: J2, E-V13, R1b-U152', 'mtDNA: varied'],
    relatedRouteId: null,
    wikiLinks: [w('Hispania'), w('Cádiz'), w('Empúries'), w('Romanization of Hispania'), w('Trajan'), w('Hadrian'), w('Phoenicia'), w('Carthaginian Iberia')],
    citations: [CITE.carrion2026, CITE.olalde2019],
  },
  {
    id: 'iberian-visigoths-suebi',
    order: 5,
    name: 'Visigoths, Suebi & Vandals',
    period: '409 to 711 CE',
    color: '#94A3B8',
    lowPct: 1,
    highPct: 5,
    shareLabel: 'Likely a few percent',
    confidence: 'low',
    measure: 'Rough genome-wide range. No agreed estimate exists',
    summary:
      'The Suebi ruled Galicia and northern Portugal, and the Visigoths ruled from Toledo. A 2026 study of 301 ancient genomes found migrants from central and northern Europe, including siblings buried about 725 km apart, but the Hispano-Roman population stayed largely continuous.',
    geography: 'No clear regional peak. Surnames such as Rodríguez and Fernández preserve Gothic personal names, not proof of Gothic descent.',
    haplogroups: ['Y: I1, R1b-U106 (both uncommon)'],
    relatedRouteId: 'visigoths-suebi-to-hispania',
    wikiLinks: [w('Visigothic Kingdom'), w('Kingdom of the Suebi'), w('Vandals'), w('Alans'), w('Spanish naming customs')],
    citations: [CITE.carrion2026, CITE.olalde2019],
  },
  {
    id: 'iberian-sephardic',
    order: 6,
    name: 'Sephardic Jews & conversos',
    period: 'Roman era to 1492 and after',
    color: '#C4B5FD',
    lowPct: null,
    highPct: null,
    shareLabel: 'About 20% of male lines in one study (disputed)',
    confidence: 'low',
    measure: 'Paternal lines only, not genome-wide ancestry',
    summary:
      'Jewish communities lived in Iberia for more than 1,000 years. After the violence of 1391 and the expulsion of 1492, many converted and stayed. A 2008 study assigned 19.8% of Iberian Y chromosomes a Sephardic-like source, and its authors warned that older Mediterranean migrations could explain part of that figure.',
    geography: 'Converso families settled across Spain, Portugal, the Canaries, and Latin America, where the same ancestry appears from Mexico to Brazil.',
    haplogroups: ['Y: J2, J1, E1b1b, G, T', 'mtDNA: T2e'],
    relatedRouteId: 'sephardic-diaspora',
    wikiLinks: [w('Sephardic Jews'), w('Alhambra Decree'), w('Converso'), w('Crypto-Judaism'), w('Maimonides'), w('Golden Age of Jewish culture in Spain')],
    citations: [CITE.adams2008, CITE.chacon2018, CITE.bedford2012],
  },
  {
    id: 'iberian-al-andalus',
    order: 7,
    name: 'Amazigh & Arab al-Andalus',
    period: '711 to 1492 CE',
    color: '#10B981',
    lowPct: 0,
    highPct: 11,
    shareLabel: '0–11%, by region',
    confidence: 'high',
    measure: 'Northwest African genome-wide share in 1,413 Spaniards',
    summary:
      'Almost 800 years of Muslim-ruled states brought settlers from Morocco and Algeria and smaller numbers from Arabia and Syria. Genetic dating puts most of the mixing between 860 and 1120 CE. Andalusian and Extremaduran emigrants carried this ancestry to the Americas from the first voyages.',
    geography:
      'Highest in the west (up to about 11%), including Galicia, Portugal, and Extremadura. Lowest in the Basque Country and the northeast. Galicia is a surprise, because it spent little time under Muslim rule. Later resettlement probably explains it.',
    haplogroups: ['Y: E-M81 (Amazigh), J1 (Arab)', 'mtDNA: U6, L'],
    relatedRouteId: 'amazigh-arab-al-andalus',
    wikiLinks: [w('Al-Andalus'), w('Berbers'), w('Umayyad state of Córdoba'), w('Morisco'), w('Mudéjar'), w('Emirate of Granada'), w('Arabic influence on the Spanish language', 'Influence_of_Arabic_on_Spanish')],
    citations: [CITE.bycroft2019, CITE.adams2008],
  },
];

/* ----------------------------------------------------------------------------
 * Regions of Iberia and the Canary Islands
 * -------------------------------------------------------------------------- */

/** Simplified from the public domain Natural Earth 1:50m coastline. */
export const IBERIA_MAP_OUTLINE: LngLat[] = [
  [-1.79, 43.41], [-2.34, 43.33], [-2.88, 43.45], [-3.05, 43.37], [-3.6, 43.52], [-4.52, 43.42], [-5.85, 43.65], [-7.06, 43.55],
  [-7.7, 43.76], [-8.26, 43.58], [-8.25, 43.44], [-8.36, 43.4], [-8.87, 43.33], [-9.18, 43.17], [-9.24, 42.98], [-8.93, 42.8],
  [-9.03, 42.59], [-8.81, 42.64], [-8.73, 42.41], [-8.82, 42.29], [-8.69, 42.27], [-8.89, 42.11], [-8.88, 41.95], [-8.78, 41.94],
  [-8.89, 41.76], [-8.76, 41.7], [-8.68, 40.75], [-8.84, 40.12], [-9.15, 39.54], [-9.37, 39.34], [-9.48, 38.8], [-9.36, 38.7],
  [-9.14, 38.74], [-8.79, 39.08], [-8.94, 39], [-9.02, 38.75], [-9.25, 38.66], [-9.21, 38.45], [-8.8, 38.52], [-8.67, 38.42],
  [-8.88, 38.45], [-8.81, 37.43], [-9, 37.03], [-8.6, 37.12], [-7.83, 37.01], [-6.86, 37.28], [-6.88, 37.19], [-6.4, 36.83],
  [-6.22, 36.91], [-6.41, 36.73], [-6.38, 36.64], [-6.04, 36.19], [-5.63, 36.03], [-5.36, 36.13], [-5.17, 36.42], [-4.67, 36.51],
  [-4.37, 36.72], [-2.79, 36.71], [-2.45, 36.83], [-2.19, 36.75], [-1.64, 37.39], [-1.33, 37.56], [-0.72, 37.63], [-0.81, 37.77],
  [-0.52, 38.32], [0.2, 38.76], [-0.13, 38.97], [-0.33, 39.42], [-0.08, 39.88], [0.6, 40.61], [0.86, 40.69], [0.71, 40.82],
  [1.03, 41.06], [2.08, 41.29], [3.15, 41.86], [3.25, 41.94], [3.17, 42.26], [3.31, 42.29], [3.21, 42.43], [2.5, 42.35],
  [1.95, 42.4], [1.45, 42.6], [0.7, 42.8], [0, 42.7], [-0.55, 42.8], [-1.3, 43.05], [-1.55, 43.28],
];

export const IBERIAN_REGIONS_NOTE =
  'Four regions that shaped the Americas. Differences between them are small. People from any two parts of Iberia share almost all of their ancestry.';

export const IBERIAN_REGIONAL_PROFILES: IberianRegionalProfile[] = [
  {
    id: 'region-western-iberia',
    name: 'Galicia & Portugal',
    subtitle: 'The Atlantic west',
    color: '#34D399',
    headline: 'Up to about 11% North African ancestry, the highest in Iberia',
    measure:
      'Northwest African share of the genome in Bycroft et al. 2019, which measured 0–11% across 1,413 people from Spain.',
    summary:
      'Galicians and Portuguese form one genetic group in the largest study of the peninsula. Its main divisions run from north to south, like the languages and kingdoms of about 1300 CE, and they ignore the modern border between Spain and Portugal. Christian kingdoms expanded southward in parallel strips, and each strip kept its own speech and its own ancestry.',
    keyFacts: [
      'Galicia’s North African share is a surprise, because most of Galicia spent little or no time under Muslim rule. Movement between Portugal and Galicia in later centuries is the likely explanation.',
      'Genetic dating puts most of the mixing between 860 and 1120 CE, in the first half of Muslim rule.',
      'Families in Galicia differ over very short distances. The study could separate some groups that live less than 10 km apart.',
    ],
    americasLink:
      'Portuguese settlers from Minho, the Azores, and Madeira founded colonial Brazil. Galicians emigrated later, and in very large numbers, to Argentina, Uruguay, Cuba, and Brazil between about 1850 and 1960. In much of Latin America, “gallego” became a word for any Spaniard.',
    destinations: [],
    debate:
      'The Suebi ruled this area from 409 to 585 CE, but no study has isolated a Suebi share in people today.',
    haplogroups: ['Y: R1b-DF27, E-M81 (Amazigh)', 'mtDNA: H, U6 (North African, uncommon)'],
    area: [
      [[-7.03, 44.5], [-7.03, 43.55], [-7, 43], [-6.8, 42.5], [-6.9, 41.95], [-6.55, 41.95], [-6.2, 41.6], [-6.5, 41.2], [-6.9, 41], [-6.8, 40.4], [-7, 40.2], [-6.95, 39.7], [-7.5, 39.65], [-7.3, 39.2], [-7, 38.9], [-7.25, 38.6], [-7.3, 38.4], [-7, 38.1], [-7.4, 37.8], [-7.5, 37.5], [-7.4, 37.1], [-7.4, 36.3], [-10.6, 36.3], [-10.6, 44.5]],
    ],
    labelAt: [-8.15, 40.9],
    relatedRouteId: 'amazigh-arab-al-andalus',
    wikiLinks: [w('Galicia (Spain)'), w('Portugal'), w('Galician–Portuguese'), w('Kingdom of the Suebi'), w('Kingdom of Galicia'), w('Castro culture'), w('Genetic history of the Iberian Peninsula')],
    citations: [CITE.bycroft2019, CITE.olalde2019],
  },
  {
    id: 'region-basque-navarre',
    name: 'Basque Country & Navarre',
    subtitle: 'The western Pyrenees',
    color: '#F87171',
    headline: 'The closest living match to Iron Age Iberians',
    measure:
      'Comparison with 271 ancient Iberian genomes (Olalde et al. 2019). North African ancestry here is among the lowest in Spain.',
    summary:
      'Basques aren’t a relic of the Ice Age. They carry the same three ancestries as other Iberians: hunter-gatherers, Anatolian farmers, and Steppe newcomers. What sets them apart is what came later. They took in little of the Roman-era and North African ancestry that reached the rest of the peninsula.',
    keyFacts: [
      'Up to 70% of Basque men carry the paternal line R1b-DF27, which arrived with Steppe ancestry in the Bronze Age.',
      'Their language, Euskara, has no known living relative and was spoken before Latin and probably before Celtic reached the area.',
      'Basque-like ancestry spread south into the rest of Spain between about 1190 and 1514 CE, during the Reconquista.',
    ],
    americasLink:
      'Basques were a small share of emigrants but an influential one. They worked as sailors, shipbuilders, miners, and merchants, and their surnames are common in Chile, Argentina, Colombia, and northern Mexico. From 1728, a Basque company controlled Venezuela’s cacao trade.',
    destinations: [],
    debate:
      'Steppe ancestry and Indo-European languages usually spread together, but the Basques have one without the other. Nobody has a full explanation.',
    haplogroups: ['Y: R1b-DF27 (up to 70% of men)', 'mtDNA: H, U5b, J1c'],
    area: [
      [[-3.4, 44], [-3.4, 43.2], [-3, 42.9], [-2.9, 42.5], [-2.5, 42.5], [-2.3, 42.4], [-1.9, 42.2], [-1.7, 41.95], [-1.3, 41.95], [-1.3, 42.4], [-0.75, 42.8], [-0.7, 43.1], [-1.3, 43.3], [-1.6, 44]],
    ],
    labelAt: [-2.1, 42.92],
    relatedRouteId: 'yamnaya-steppe-pastoralists',
    wikiLinks: [w('Basque Country (greater region)'), w('Navarre'), w('Origin of the Basques'), w('Basque language'), w('Haplogroup R-DF27'), w('Vasconic languages'), w('Guipuzcoan Company of Caracas')],
    citations: [CITE.olalde2019, CITE.bycroft2019, CITE.soleMorata2017],
  },
  {
    id: 'region-western-andalusia-extremadura',
    name: 'Western Andalusia & Extremadura',
    subtitle: 'Seville, Huelva, Cádiz, Badajoz & Cáceres',
    color: '#F4C430',
    headline: 'A leading source of early settlers and conquistadors',
    measure:
      'Based on emigration records, not DNA. Passenger lists are incomplete, so the shares are approximate.',
    summary:
      'Columbus sailed from Palos de la Frontera in Huelva, and for more than 200 years ships for the Indies cleared through Seville or Cádiz. Andalusia sent more of the earliest settlers than any other region. Extremadura, a thinly settled frontier, sent many conquistadors, including Hernán Cortés from Medellín and Francisco Pizarro from Trujillo.',
    keyFacts: [
      'In a 2025 count by economic historians Leticia Arroyo Abad and José-Antonio Espín-Sánchez, the provinces of Seville, Cádiz, and Badajoz supplied more than 40% of colonial-era emigrants with a known origin.',
      'After Granada fell in 1492 and the Moriscos were expelled from 1609, settlers from the north moved in. People in southern Spain today carry less North African ancestry than people buried there in the Muslim period.',
      'A genetic cluster that spans Portugal and Andalusia shows Iberia’s strongest trace of sub-Saharan African ancestry. Seville and Lisbon both had large African communities by the 1500s.',
    ],
    americasLink:
      'Early Andalusian settlers shaped Caribbean and coastal Spanish, including the use of “s” where northern Spain says “th”. Their mix of Iberian, Roman-era, North African, and some Sephardic ancestry is the main European source in the oldest colonial populations.',
    destinations: [],
    debate:
      'Many people traveled without a license, or gave Seville as home because they had lived there while they waited for a ship.',
    haplogroups: ['Y: R1b-DF27, J2, E-M81', 'mtDNA: H, U6 and L (uncommon)'],
    area: [
      [[-7, 40.2], [-6, 40.25], [-5.4, 40.1], [-5.35, 39.6], [-5, 39.3], [-4.7, 39], [-5.1, 38.6], [-5.5, 38.2], [-5.4, 38], [-5.1, 37.6], [-4.7, 37.3], [-5, 37], [-5.4, 36.9], [-5.3, 36.5], [-5.3, 35.8], [-7.4, 35.8], [-7.4, 37.1], [-7.5, 37.5], [-7.4, 37.8], [-7, 38.1], [-7.3, 38.4], [-7.25, 38.6], [-7, 38.9], [-7.3, 39.2], [-7.5, 39.65], [-6.95, 39.7]],
    ],
    labelAt: [-6.1, 38.45],
    relatedRouteId: 'iberian-atlantic-migration',
    wikiLinks: [w('Andalusia'), w('Extremadura'), w('Casa de Contratación'), w('Seville'), w('Palos de la Frontera'), w('Trujillo, Spain'), w('Andalusian Spanish'), w('Spanish diaspora')],
    citations: [CITE.boydBowman1956, CITE.boydBowman1976, CITE.bycroft2019, CITE.olalde2019],
  },
  {
    id: 'region-canary-islands',
    name: 'Canary Islands',
    subtitle: 'Guanches, Castilians & Portuguese',
    color: '#5CE1E6',
    headline: '16–31% Indigenous Canarian ancestry, across the genome',
    measure:
      'Estimated from two present-day people from Gran Canaria (Rodríguez-Varela et al. 2017), so read it as a rough guide.',
    summary:
      'The islands’ first people, often called Guanches, came from North Africa and were related to the Amazigh. Castile conquered the islands between 1402 and 1496. War, disease, and enslavement killed many, but Indigenous women in particular have descendants throughout the islands. The Canaries then became the last stop before the Americas, and Canarian families became some of Spain’s most important colonists.',
    keyFacts: [
      'Mother’s line: a 2023 study of 896 islanders traced more than 60% of maternal lines to the Indigenous people. An earlier estimate was 42%.',
      'The Canarian maternal line U6b1a occurs in about 10% of islanders, and in 44% of people on La Gomera.',
      'Father’s line: the Amazigh line E-M81 fell from about 27% of Indigenous remains to 8% of men today, because European men replaced most Indigenous men.',
      'Among European maternal sources, Portugal and Galicia left the clearest mark.',
    ],
    americasLink:
      'Canarian emigrants, called Isleños, often left as whole families, unlike most early Spanish settlers. Their DNA is traceable. In a study of 245 Cubans, most of the North African (U6) maternal lines belonged to the Canarian branch U6b1.',
    destinations: [
      { place: 'Cuba', detail: 'Arrivals from the 1500s into the 1900s, many to grow tobacco', wikiSlug: 'Canary_Islanders' },
      { place: 'Dominican Republic', detail: '97 families founded San Carlos de Tenerife, now part of Santo Domingo, in 1684', wikiSlug: 'San_Carlos,_Distrito_Nacional' },
      { place: 'Puerto Rico', detail: 'Family settlement through the 1700s and 1800s', wikiSlug: 'Isleños' },
      { place: 'Venezuela', detail: 'Colonial settlers, then a large wave in the 1900s', wikiSlug: 'Spanish_immigration_to_Venezuela' },
      { place: 'Montevideo, Uruguay', detail: 'Among the first families to settle the city, in the 1720s', wikiSlug: 'Montevideo' },
      { place: 'San Antonio, Texas', detail: '16 families founded the town’s first civil government in 1731', wikiSlug: 'History_of_San_Antonio' },
      { place: 'St. Bernard Parish, Louisiana', detail: 'About 2,000 people settled in Louisiana between 1778 and 1783', wikiSlug: 'Isleños_(Louisiana)' },
    ],
    debate:
      'Estimates of Indigenous ancestry vary by method and by island. “Guanche” strictly means the people of Tenerife, though many writers use it for all the islands.',
    haplogroups: ['Y: E-M81 (Amazigh), R1b (European)', 'mtDNA: U6b1a, H1cf, T2c1d2, L3b1a (Indigenous Canarian)'],
    area: [
      [[-16.33, 28.38], [-16.42, 28.15], [-16.54, 28.03], [-16.66, 28.01], [-16.91, 28.34], [-16.52, 28.41], [-16.32, 28.56], [-16.12, 28.58], [-16.12, 28.53]],
      [[-13.72, 28.91], [-13.78, 28.85], [-13.86, 28.87], [-13.82, 29.01], [-13.54, 29.14], [-13.46, 29.24], [-13.42, 29.2], [-13.48, 29.01], [-13.55, 28.96]],
      [[-14.2, 28.17], [-14.33, 28.06], [-14.49, 28.1], [-14.23, 28.22], [-13.95, 28.74], [-13.86, 28.74], [-13.83, 28.69], [-13.93, 28.25]],
      [[-15.4, 28.15], [-15.39, 27.87], [-15.44, 27.81], [-15.56, 27.75], [-15.71, 27.78], [-15.81, 27.89], [-15.81, 27.99], [-15.68, 28.15], [-15.42, 28.16]],
      [[-17.18, 28.02], [-17.27, 28.04], [-17.32, 28.12], [-17.26, 28.2], [-17.13, 28.16], [-17.1, 28.08]],
      [[-17.89, 27.81], [-17.98, 27.65], [-18.14, 27.73], [-18.16, 27.76], [-18.04, 27.77], [-17.92, 27.85]],
      [[-17.83, 28.49], [-18, 28.76], [-17.93, 28.84], [-17.8, 28.85], [-17.74, 28.79], [-17.76, 28.57]],
    ],
    labelAt: [-15.8, 28.4],
    relatedRouteId: 'iberian-atlantic-migration',
    wikiLinks: [w('Canary Islands'), w('Guanches'), w('Canary Islanders'), w('Isleños'), w('Isleños (Louisiana)'), w('Conquest of the Canary Islands'), w('La Gomera'), w('Silbo Gomero'), w('Haplogroup U')],
    citations: [CITE.rodriguezVarela2017, CITE.serrano2023, CITE.garciaOlivares2023, CITE.fregel2015, CITE.fregel2009, CITE.mendizabal2008],
  },
];

export const AMERICAS_ADMIXTURE_NOTE =
  'Each bar shows the average of one group of volunteers. Within every country, individuals range from almost entirely one ancestry to almost entirely another, and cities, regions, and studies differ.';

export const AMERICAS_ADMIXTURE_PROFILES: AmericasAdmixtureProfile[] = [
  {
    id: 'admixture-mexico',
    name: 'Mexico',
    subtitle: 'Indigenous, Spanish & Afro-Mexican roots',
    color: '#34D399',
    samples: [
      { label: 'Mestizos from 6 states', shares: { indigenous: 55.2, european: 41.8, african: 1.8, asian: 1.2 }, source: CITE.silvaZolezzi2009 },
      { label: 'CANDELA volunteers', shares: { indigenous: 56, european: 37, african: 5 }, source: CITE.ruizLinares2014 },
    ],
    highlight:
      'Aguirre Beltrán’s classic estimates put about 20,600 Africans beside 6,600 Europeans in New Spain in 1570. Other historians count far more Europeans.',
    narrative: [
      'Ancestry changes from north to south. In one study, European ancestry averaged 61.6% in Sonora and 28.5% in Guerrero. Indigenous ancestry is highest in the center and south, home of Nahua, Maya, Otomí, Zapotec, and Mixtec peoples.',
      'Indigenous ancestry in Mexican Mestizos also matches local peoples. Someone from Yucatán tends to share DNA with the Maya, and someone from Sonora with northwestern groups.',
      'Africans worked in Mexico’s mines, sugar mills, and cities. Their descendants blended into the wider population, and Afro-Mexican communities remain on the Costa Chica and in Veracruz. The 2020 census counted about 2.5 million Afro-Mexicans.',
    ],
    foundingPeoples: ['Nahua', 'Maya', 'Otomí', 'Zapotec', 'Mixtec', 'Purépecha', 'Andalusians', 'Castilians', 'Extremadurans', 'Kongo and Senegambian Africans', 'Manila galleon Asians'],
    flyTarget: { lng: -100, lat: 21, zoom: 4.2 },
    relatedRouteId: 'iberian-atlantic-migration',
    wikiLinks: [w('Mestizos in Mexico'), w('Afro-Mexicans'), w('Nahuas'), w('Maya peoples'), w('Zapotec peoples'), w('Gaspar Yanga'), w('Casta'), w('Indigenous peoples of Mexico')],
    citations: [CITE.silvaZolezzi2009, CITE.ruizLinares2014, CITE.ziyatdinov2023],
  },
  {
    id: 'admixture-new-mexico',
    name: 'New Mexico & the Southwest',
    subtitle: 'Nuevomexicanos, Genízaros & Pueblo neighbors',
    color: '#F4C430',
    samples: [
      { label: 'New Mexican Hispanics and Latinos', shares: { european: 72.9, indigenous: 25.8, african: 1.3 }, source: CITE.healy2017 },
    ],
    highlight:
      'By the late 1700s, Genízaros and their descendants made up almost one-third of New Mexico’s population.',
    narrative: [
      'A small founder population arrived with Juan de Oñate in 1598 and Diego de Vargas after 1692. It lived in relative isolation for two centuries and mixed with Pueblo, Apache, Diné, and Plains peoples. Tlaxcalans from central Mexico settled the Barrio de Analco in Santa Fe.',
      'Genízaros were Indigenous captives raised in Hispanic households. Their descendants founded Abiquiú and other villages. In a study of 170 New Mexicans, Hispanic participants tended to underestimate how much Indigenous ancestry they had.',
      'Some founding families had converso ancestors, and the Inquisition tried Governor Bernardo López de Mendizábal and his wife for secret Judaism in the 1660s. A disease variant common in Jewish populations (BRCA1 185delAG) appears in the San Luis Valley. A 2006 Y-DNA study found no more Jewish ancestry than in Spain itself, so the extent of crypto-Jewish descent is still debated.',
    ],
    foundingPeoples: ['Pueblo peoples', 'Diné (Navajo)', 'Apache', 'Genízaros', 'Tlaxcalans', 'Castilians', 'Andalusians', 'Mexican Mestizos', 'Conversos'],
    flyTarget: { lng: -106, lat: 35.7, zoom: 5.6 },
    relatedRouteId: 'sephardic-diaspora',
    wikiLinks: [w('Hispanos of New Mexico'), w('Genízaro'), w('Pueblo peoples'), w('Pueblo Revolt'), w('Juan de Oñate'), w('Diego de Vargas'), w('Tlaxcaltec'), w('Crypto-Judaism'), w('San Luis Valley'), w('Abiquiú, New Mexico')],
    citations: [CITE.healy2017, CITE.klimentidis2009, CITE.sutton2006, CITE.velez2012],
  },
  {
    id: 'admixture-caribbean',
    name: 'Hispanic Caribbean',
    subtitle: 'Puerto Rico, Cuba & the Dominican Republic',
    color: '#5CE1E6',
    samples: [
      { label: 'Puerto Rico', shares: { european: 63.7, african: 21.2, indigenous: 15.2 }, source: CITE.via2011 },
      { label: 'Cuba', shares: { european: 72, african: 20, indigenous: 8 }, source: CITE.marcheco2014 },
    ],
    highlight:
      '61.3% of Puerto Ricans in an island-wide survey carry an Indigenous maternal line, though colonial records declared the Taíno extinct.',
    narrative: [
      'Taíno women survived conquest, forced labor, and epidemics, and their maternal lines persist. About a third of Cubans carry one. “Paper genocide” describes how censuses erased people who were still there.',
      'Ancient DNA from the islands shows that the ancestors of the Taíno came from South America and that present-day islanders still carry some of their ancestry.',
      'Canary Islanders shaped the Spanish side, and brought some Indigenous Canarian (Guanche) DNA. West and Central African ancestry is highest in eastern Puerto Rico, eastern Cuba, and the Dominican Republic. In a study of 182 Dominicans, 38% of paternal lines were African, 59% European or North African, and 3% Indigenous, while maternal lines were mostly African.',
    ],
    foundingPeoples: ['Taíno', 'Canary Islanders', 'Andalusians', 'Yoruba', 'Kongo', 'Akan', 'Mandinka'],
    flyTarget: { lng: -72, lat: 19.5, zoom: 4.8 },
    relatedRouteId: 'african-diaspora-forced-migration',
    wikiLinks: [w('Taíno'), w('Afro-Cubans'), w('Afro–Puerto Ricans'), w('Dominican Republic'), w('Canary Islanders'), w('Guanches'), w('Santería'), w('Anacaona')],
    citations: [CITE.martinezCruzado2005, CITE.via2011, CITE.marcheco2014, CITE.dAtanasio2020, CITE.fernandes2021, CITE.morenoEstrada2013],
  },
  {
    id: 'admixture-colombia-venezuela',
    name: 'Colombia & Venezuela',
    subtitle: 'Andes, plains & two African coasts',
    color: '#FBBF24',
    samples: [
      { label: 'Colombia (CANDELA)', shares: { european: 60, indigenous: 29, african: 11 }, source: CITE.ruizLinares2014 },
      { label: 'Chocó, Pacific Colombia', shares: { african: 76, european: 13, indigenous: 11 }, source: CITE.norris2018 },
      { label: 'Central-western Venezuela', shares: { european: 59, indigenous: 25, african: 16 }, source: CITE.salzanoSans2014 },
      { label: 'North-central Venezuela', shares: { european: 38, african: 38, indigenous: 24 }, source: CITE.salzanoSans2014 },
    ],
    highlight:
      'Two Colombian regions a few hundred kilometers apart, Medellín and Chocó, average 7% and 76% African ancestry.',
    narrative: [
      'Muisca, Zenú, Wayuu, and Carib-speaking peoples met Andalusian, Basque, and Canarian settlers. Cartagena was the main slave port of Spanish South America.',
      'Antioquia grew from a small founder group. Its male lines are mostly European and its female lines mostly Indigenous, one of the clearest examples of unequal colonial mixing.',
      'Of the five countries in one large study, Colombia showed the highest Sephardic-related ancestry among people who carry any substantial amount: about 10% on average.',
    ],
    foundingPeoples: ['Muisca', 'Zenú', 'Wayuu', 'Carib-speaking peoples', 'Andalusians', 'Basques', 'Canary Islanders', 'Conversos', 'Kongo', 'Akan'],
    flyTarget: { lng: -71, lat: 7, zoom: 4.4 },
    relatedRouteId: 'african-diaspora-forced-migration',
    wikiLinks: [w('Muisca'), w('Wayuu people'), w('Afro-Colombians'), w('San Basilio de Palenque'), w('Paisa people'), w('Cartagena, Colombia'), w('Afro-Venezuelans'), w('Benkos Biohó')],
    citations: [CITE.ruizLinares2014, CITE.norris2018, CITE.salzanoSans2014, CITE.chacon2018],
  },
  {
    id: 'admixture-andes',
    name: 'Peru, Ecuador & Bolivia',
    subtitle: 'The Quechua and Aymara Andes',
    color: '#FB7185',
    samples: [
      { label: 'Peru', shares: { indigenous: 68.3, european: 26, african: 3.2, asian: 2.5 }, source: CITE.homburger2015 },
      { label: 'Lima (1000 Genomes)', shares: { indigenous: 80, european: 18, african: 2 }, source: CITE.norris2018 },
      { label: 'Ecuador', shares: { indigenous: 50.1, european: 40.8, african: 6.8, asian: 2.3 }, source: CITE.homburger2015 },
    ],
    highlight:
      'Peru and Bolivia have some of the highest Indigenous ancestry in the Americas. Millions of people still speak Quechua and Aymara.',
    narrative: [
      'Andean populations were large, organized under the Inca Empire, and lived at altitudes that newcomers found hard to settle. Indigenous ancestry rises with elevation. Bolivians also average well over half Indigenous ancestry.',
      'Coastal valleys such as Chincha and El Carmen are centers of Afro-Peruvian culture, and Esmeraldas is the center of Afro-Ecuadorian life.',
      'Chinese laborers (from 1849) and Japanese immigrants (from 1899) added the Tusán and Nikkei communities, among the largest Asian-descended populations in Latin America.',
    ],
    foundingPeoples: ['Quechua', 'Aymara', 'Mochica', 'Cañari', 'Amazonian peoples', 'Castilians', 'Extremadurans', 'West and Central Africans', 'Cantonese', 'Okinawans'],
    flyTarget: { lng: -73, lat: -11, zoom: 4.1 },
    relatedRouteId: 'beringia-peopling-of-the-americas',
    wikiLinks: [w('Quechua people'), w('Aymara people'), w('Afro-Peruvians', 'Black_Peruvians'), w('Japanese Peruvians'), w('Chinese Peruvians'), w('Inca Empire'), w('Afro-Ecuadorians'), w('High-altitude adaptation in humans')],
    citations: [CITE.homburger2015, CITE.harris2018, CITE.norris2018, CITE.heinz2013],
  },
  {
    id: 'admixture-southern-cone',
    name: 'Chile, Argentina & Uruguay',
    subtitle: 'A colonial core reshaped by mass immigration',
    color: '#818CF8',
    samples: [
      { label: 'Chile', shares: { european: 57.2, indigenous: 38.7, african: 2.5, asian: 1.7 }, source: CITE.homburger2015 },
      { label: 'Argentina', shares: { european: 65, indigenous: 31, african: 4 }, source: CITE.avena2012 },
      { label: 'Argentina (second study)', shares: { european: 67.3, indigenous: 27.7, african: 3.6, asian: 1.4 }, source: CITE.homburger2015 },
    ],
    highlight:
      'Argentina’s image as a purely European nation doesn’t match its DNA: about 30% of ancestry in these samples is Indigenous.',
    narrative: [
      'Colonial Chile mixed Spanish settlers with Mapuche, Diaguita, and Aymara peoples. Argentina and Paraguay mixed with Guaraní, Quechua, and Pampas groups.',
      'Between about 1870 and 1930, millions of Italians, Galicians, Basques, and other Europeans arrived in Argentina and Uruguay, while Germans settled southern Chile. They joined, and did not replace, the older criollo population.',
      'Buenos Aires was about one-third African in the early 1800s. War, disease, immigration, and census choices made Afro-Argentines nearly invisible. Uruguay’s candombe drumming keeps that heritage in public view.',
    ],
    foundingPeoples: ['Mapuche', 'Guaraní', 'Diaguita', 'Charrúa', 'Castilians', 'Basques', 'Galicians', 'Italians', 'Germans', 'Kongo and Angolan Africans'],
    flyTarget: { lng: -66, lat: -34, zoom: 3.6 },
    relatedRouteId: 'iberian-atlantic-migration',
    wikiLinks: [w('Mapuche'), w('Guaraní people'), w('Italian Argentines'), w('Galicians'), w('German Chileans'), w('Afro-Argentines'), w('Charrúa'), w('Candombe'), w('Great European immigration wave to Argentina')],
    citations: [CITE.homburger2015, CITE.avena2012, CITE.eyheramendy2015],
  },
  {
    id: 'admixture-brazil',
    name: 'Brazil',
    subtitle: 'Portuguese, African & Indigenous foundations',
    color: '#4ADE80',
    samples: [
      { label: 'Bahia (Northeast)', shares: { european: 60.6, african: 30.3, indigenous: 9.1 }, source: CITE.pena2011 },
      { label: 'Pará (Amazon)', shares: { european: 69.7, indigenous: 19.4, african: 10.9 }, source: CITE.pena2011 },
      { label: 'Rio de Janeiro', shares: { european: 73.7, african: 18.9, indigenous: 7.4 }, source: CITE.pena2011 },
      { label: 'Rio Grande do Sul', shares: { european: 77.7, african: 12.7, indigenous: 9.6 }, source: CITE.pena2011 },
    ],
    highlight:
      'Brazil received about 4.9 million enslaved Africans, more than any other country, and has the largest African diaspora in the world.',
    narrative: [
      'Settlers came from Minho, Lisbon, Madeira, and the Azores. Enslaved people came from Angola and Kongo to Rio and Minas, and from the Bight of Benin, including Yoruba and Fon, to Bahia.',
      'Tupi-speaking peoples along the coast shaped the language, food, and place names of colonial Brazil. Many Brazilians of every color carry Indigenous or African maternal lines alongside European paternal ones.',
      'After 1870, millions of Italians, Portuguese, Spaniards, and Germans arrived, followed by Lebanese, Syrians, and, from 1908, Japanese. Brazil now has the largest Japanese-descended population outside Japan.',
    ],
    foundingPeoples: ['Tupi', 'Guarani', 'Jê-speaking peoples', 'Minho Portuguese', 'Azoreans', 'Kongo', 'Mbundu', 'Yoruba', 'Fon', 'Italians', 'Germans', 'Lebanese', 'Japanese'],
    flyTarget: { lng: -46, lat: -14, zoom: 3.3 },
    relatedRouteId: 'african-diaspora-forced-migration',
    wikiLinks: [w('Demographics of Brazil'), w('Afro-Brazilians'), w('Tupi people'), w('Indigenous peoples in Brazil'), w('Japanese Brazilians'), w('Italian Brazilians'), w('Lebanese Brazilians'), w('Candomblé'), w('Pardo Brazilians'), w('Quilombo')],
    citations: [CITE.pena2011, CITE.nunes2025, CITE.ruizLinares2014],
  },
  {
    id: 'admixture-dominican-republic',
    name: 'Dominican Republic & Hispaniola',
    subtitle: 'The first Spanish colony in the Americas',
    color: '#2DD4BF',
    samples: [
      { label: 'Dominicans in a New York asthma study (47 people)', shares: { european: 52, african: 38, indigenous: 9 }, source: CITE.mathias2016 },
    ],
    highlight:
      'Santo Domingo, settled in 1496, is where the mixing of the Indigenous, European, and African peoples of the Americas began.',
    narrative: [
      'Taíno people met the first Spanish colonists here, and the first enslaved Africans in Spanish America arrived in the early 1500s. The first sugar mill in the Americas opened on the island in 1516. An uprising of enslaved Wolof people followed in 1522.',
      'Hispaniola then split. France built a plantation colony in the west, which became Haiti, while the Spanish east stayed poor, rural, and more mixed. In one study, Haitians averaged 84% West African ancestry. Up to 22% of Dominicans carry an Indigenous maternal line, but almost no Haitians do.',
      'These 47 people may not represent the whole country, but an earlier study found a similar African average of 41.8%. African ancestry arrived in at least two waves. The older segments resemble coastal West Africa, and the longer, younger ones resemble West-Central Africa. Canary Islanders joined in the 1680s, and one of the 47 people carries a Canarian maternal line.',
    ],
    foundingPeoples: ['Taíno', 'Andalusians', 'Canary Islanders', 'Wolof', 'Kongo', 'Mandinka', 'Haitians'],
    flyTarget: { lng: -70.4, lat: 18.9, zoom: 6.4 },
    relatedRouteId: 'african-diaspora-forced-migration',
    wikiLinks: [w('Dominican Republic'), w('Hispaniola'), w('Mixed-race Dominicans'), w('Afro-Dominicans'), w('Captaincy General of Santo Domingo'), w('Taíno'), w('Maroons'), w('Haiti')],
    citations: [CITE.mathias2016, CITE.dAtanasio2020, CITE.morenoEstrada2013, CITE.bryc2010],
  },
  {
    id: 'admixture-chile',
    name: 'Chile',
    subtitle: 'Mapuche, Diaguita, Aymara & Spanish roots',
    color: '#F472B6',
    samples: [
      { label: 'Chileans, north to south (313 people)', shares: { european: 54.4, indigenous: 43.2, african: 2.4 }, source: CITE.eyheramendy2015 },
      { label: 'Chile (CANDELA, 1,561 people)', shares: { european: 49, indigenous: 48, african: 5 }, source: CITE.ruizLinares2014 },
      { label: 'Santiago (27 people)', shares: { european: 57.2, indigenous: 38.7, african: 2.5, asian: 1.7 }, source: CITE.homburger2015 },
    ],
    highlight:
      '88% of 659 newborns in three regions of Chile carry an Indigenous maternal line. In the 2017 census, about one Chilean in eight identified as Indigenous.',
    narrative: [
      'Spanish settlers and soldiers mixed with Indigenous families in the central valley from the 1540s. South of the Biobío River, the Mapuche stayed independent until the 1880s.',
      'Indigenous ancestry reflects local peoples: Aymara in the far north, Diaguita in the near north, and Mapuche and Huilliche in the south. European ancestry peaks in the central regions. African ancestry falls steadily from 3.9% in the north to 1.3% in the far south.',
      'Later immigrants included Basques in the 1700s, Germans around Valdivia and Osorno from the 1850s, and Croatians, Italians, and Palestinians after about 1880. Immigration to Chile was much smaller than immigration to Argentina.',
    ],
    foundingPeoples: ['Mapuche', 'Huilliche', 'Diaguita', 'Aymara', 'Castilians', 'Andalusians', 'Extremadurans', 'Basques', 'Germans', 'Croatians', 'Palestinians'],
    flyTarget: { lng: -71.5, lat: -36, zoom: 4 },
    relatedRouteId: 'iberian-atlantic-migration',
    wikiLinks: [w('Chileans'), w('Mapuche'), w('Huilliche people'), w('Diaguita'), w('Arauco War'), w('Afro-Chileans'), w('German Chileans'), w('Aymara people')],
    citations: [CITE.eyheramendy2015, CITE.homburger2015, CITE.ruizLinares2014, CITE.vieiraMachado2016],
  },
  {
    id: 'admixture-venezuela-caribbean',
    name: 'Venezuela & the Caribbean coast',
    subtitle: 'Cacao coast, Caracas & the Falcón hills',
    color: '#F97316',
    samples: [
      { label: 'North-central coast (106 people)', shares: { european: 38, african: 38, indigenous: 24 }, source: CITE.salzanoSans2014 },
      { label: 'Caracas, public maternity clinic (50 people)', shares: { european: 42, indigenous: 36, african: 21 }, source: CITE.martinez2007 },
      { label: 'Churuguara, Falcón (60 people)', shares: { european: 52, african: 28, indigenous: 20 }, source: CITE.salzanoSans2014 },
      { label: 'Isla de Toas, Zulia (232 people)', shares: { european: 63, indigenous: 26, african: 11 }, source: CITE.salzanoSans2014 },
    ],
    highlight:
      'About 80% of maternal lines are Indigenous in a study of Caracas and an Andean town. In a separate survey of 13 towns, almost all paternal lines are European.',
    narrative: [
      'Cacao plantations around Caracas and Barlovento depended on enslaved Africans, and the coast is still the center of Afro-Venezuelan culture. Carib- and Arawakan-speaking peoples, including the Caquetío, lived along the shore when the Spanish arrived.',
      'Ancestry follows social class as well as place. At a private clinic in Caracas, volunteers averaged 78% European and 6% African ancestry. At a public clinic in the same city, they averaged 42% and 21%.',
      'Canary Islanders came throughout the colonial period. After 1945, hundreds of thousands of Spaniards, Portuguese, and Italians arrived. These samples are small and use few genetic markers, so treat the numbers as approximate.',
    ],
    foundingPeoples: ['Caquetío', 'Carib-speaking peoples', 'Wayuu', 'Warao', 'Canary Islanders', 'Andalusians', 'Basques', 'Kongo', 'Portuguese', 'Italians'],
    flyTarget: { lng: -67.5, lat: 10.2, zoom: 5.8 },
    relatedRouteId: 'african-diaspora-forced-migration',
    wikiLinks: [w('Venezuelans'), w('Afro-Venezuelans'), w('Caquetio'), w('Warao people'), w('Yukpa people'), w('Guipuzcoan Company of Caracas'), w('Spanish immigration to Venezuela'), w('Caracas')],
    citations: [CITE.salzanoSans2014, CITE.martinez2007, CITE.gomezCarballa2012, CITE.castroGuerra2011, CITE.morenoEstrada2013],
  },
];

export const AMERICAS_LINEAGE_NOTE =
  'Mitochondrial DNA follows only your mother’s mother’s line, and the Y chromosome follows only your father’s father’s line. Each is one ancestor among thousands, so these bars show who the founders were, not how much ancestry people carry today.';

export const COLONIAL_SEX_BIAS_TEXT =
  'Across colonial Latin America, European ancestry came mostly from men, and Indigenous and African ancestry came mostly from women. Early ships from Spain and Portugal carried few women. Some couples married, but conquest, slavery, and the encomienda also gave colonists power over women who could not refuse. War, epidemics, and forced labor killed many Indigenous and African men. Most Iberian men carried the paternal line R1b, so it is the most common one in many Latin American countries today.';

const VENEZUELA_LINEAGES: Omit<AmericasLineageRecord, 'profileId'> = {
  maternal: { label: '350 people, Caracas and Pueblo Llano', shares: { indigenous: 80, african: 10, european: 10 }, source: CITE.gomezCarballa2012 },
  paternal: null,
  summary:
    'About 80% of maternal lines are Indigenous. A survey of 13 towns found that paternal lines are almost all European, with African ones concentrated in African-founded towns and almost no Indigenous ones, but its abstract gives no percentages.',
  summarySources: [CITE.castroGuerra2011],
};

/**
 * Published mtDNA and Y-DNA surveys, by profile. `null` means that no survey
 * with comparable percentages was found, not that the lineages are absent.
 */
export const AMERICAS_LINEAGES: AmericasLineageRecord[] = [
  {
    profileId: 'admixture-mexico',
    maternal: { label: '2,021 people across Mexico', shares: { indigenous: 89.9, european: 8, african: 2.1 }, source: CITE.bodner2021 },
    paternal: { label: '659 Mestizo men, 10 populations', shares: { european: 64.9, indigenous: 30.8, african: 4.2 }, source: CITE.martinezCortes2012 },
    summary:
      'Nine in ten maternal lines are Indigenous, and about two in three paternal lines are European. European paternal lines reach 95% in parts of the north and west, while Indigenous ones rise to 37–50% in the center and southeast.',
  },
  {
    profileId: 'admixture-new-mexico',
    maternal: { label: '450 Hispanic people, San Luis Valley, Colorado', shares: { indigenous: 85.1 }, source: CITE.merriwether1997 },
    maternalGap: 'other origins, not itemized',
    paternal: null,
    summary:
      'The San Luis Valley was settled from New Mexico in the 1800s. Its Hispanic families carry 85% Indigenous maternal lines but only about 33% Indigenous ancestry across the genome, a wide gap that points to Spanish fathers and Indigenous mothers.',
  },
  {
    profileId: 'admixture-caribbean',
    sampleLabel: 'Puerto Rico',
    maternal: { label: '800 people across the island', shares: { indigenous: 61.3, african: 27.2, european: 11.5 }, source: CITE.martinezCruzado2005 },
    paternal: { label: '121 men, southeast and Vieques', shares: { european: 85, african: 15 }, source: CITE.vilar2014 },
    summary:
      'Most Puerto Rican maternal lines are Taíno or other Indigenous lines, yet the study of men found no Indigenous paternal line at all.',
  },
  {
    profileId: 'admixture-caribbean',
    sampleLabel: 'Cuba',
    maternal: { label: '245 people', shares: { african: 45, indigenous: 33, european: 22 }, source: CITE.mendizabal2008 },
    paternal: { label: '132 men', shares: { european: 80, african: 20 }, source: CITE.mendizabal2008 },
    summary:
      'About 78% of Cuban maternal lines are African or Indigenous, while about 80% of paternal lines are European. The study found no Indigenous paternal lines.',
  },
  {
    profileId: 'admixture-colombia-venezuela',
    sampleLabel: 'Colombia (CANDELA)',
    maternal: { label: 'Antioquia', shares: { indigenous: 90 }, source: CITE.carvajal2000 },
    maternalGap: 'other origins, not itemized',
    paternal: { label: 'Antioquia', shares: { european: 94, african: 5, indigenous: 1 }, source: CITE.carvajal2000 },
    summary:
      'Antioquia shows one of the strongest contrasts ever measured: about 90% Indigenous maternal lines and 94% European paternal lines. Other parts of Colombia differ.',
  },
  {
    profileId: 'admixture-colombia-venezuela',
    sampleLabel: 'Chocó, Pacific Colombia',
    maternal: { label: 'Chocó', shares: { african: 81, indigenous: 19 }, source: CITE.conley2017 },
    paternal: { label: 'Chocó', shares: { african: 74, european: 21 }, source: CITE.conley2017 },
    paternalGap: 'Middle Eastern or North African, 5%',
    summary:
      'Chocó breaks the pattern. African lines dominate on both sides, because enslaved women and men were brought there in similar numbers and few Europeans settled.',
  },
  {
    profileId: 'admixture-andes',
    maternal: null,
    paternal: null,
    summary:
      'No national survey with comparable percentages turned up for Peru, Ecuador, or Bolivia. Smaller studies point the same way but less sharply. One reported Indigenous paternal lines in 44% of men in Pasco and Lima, far more than in most of Latin America.',
    summarySources: [CITE.vieiraMachado2016],
  },
  {
    profileId: 'admixture-southern-cone',
    maternal: { label: '246 men, 8 provinces of Argentina', shares: { indigenous: 53.7 }, source: CITE.corach2010 },
    maternalGap: 'mostly European, with less than 4% African',
    paternal: { label: '246 men, 8 provinces of Argentina', shares: { european: 94.1 }, source: CITE.corach2010 },
    paternalGap: 'Indigenous and African',
    summary:
      'More than half of Argentine maternal lines are Indigenous, even though 94% of paternal lines are European. Later immigration from Italy and Spain, also mostly male, probably widened the gap.',
  },
  {
    profileId: 'admixture-southern-cone',
    sampleLabel: 'Chile',
    maternal: { label: '659 newborns, 3 regions', shares: { indigenous: 88.2 }, source: CITE.vieiraMachado2016 },
    maternalGap: 'other origins, not itemized',
    paternal: { label: 'Newborn boys, 3 regions', shares: { indigenous: 8.5 }, source: CITE.vieiraMachado2016 },
    paternalGap: 'not Indigenous, and mostly European',
    summary:
      'Indigenous lines make up 88% of the maternal side and 8.5% of the paternal side, a tenfold difference in the same hospitals.',
  },
  {
    profileId: 'admixture-chile',
    maternal: { label: '659 newborns, 3 regions', shares: { indigenous: 88.2 }, source: CITE.vieiraMachado2016 },
    maternalGap: 'other origins, not itemized',
    paternal: { label: 'Newborn boys, 3 regions', shares: { indigenous: 8.5 }, source: CITE.vieiraMachado2016 },
    paternalGap: 'not Indigenous, and mostly European',
    summary:
      'Indigenous lines make up 88% of the maternal side and 8.5% of the paternal side, a tenfold difference in the same hospitals.',
  },
  {
    profileId: 'admixture-brazil',
    maternal: { label: '247 white Brazilians, 4 regions', shares: { european: 39, indigenous: 33, african: 28 }, source: CITE.alvesSilva2000 },
    paternal: { label: '200 white Brazilian men, 4 regions', shares: { african: 2.5 }, source: CITE.carvalhoSilva2001 },
    paternalGap: 'almost all European, none Indigenous',
    summary:
      'About 61% of maternal lines in white Brazilians are Indigenous or African. On the paternal side, only 2.5% are African and none are Indigenous. The mix varies by region: Indigenous maternal lines reach 54% in the North, and African ones reach 44% in the Northeast.',
  },
  {
    profileId: 'admixture-dominican-republic',
    maternal: { label: '47 Dominicans in New York', shares: { african: 64, indigenous: 21, european: 13 }, source: CITE.mathias2016 },
    maternalGap: 'Canarian, 2%',
    paternal: { label: '182 men in the Dominican Republic', shares: { european: 59, african: 38, indigenous: 3 }, source: CITE.dAtanasio2020 },
    summary:
      'Dominican maternal lines are mostly African, and paternal lines are mostly European. The European paternal share includes some North African lines, which could have come through Spain.',
  },
  { profileId: 'admixture-venezuela-caribbean', ...VENEZUELA_LINEAGES },
  { profileId: 'admixture-colombia-venezuela', sampleLabel: 'Central-western Venezuela', ...VENEZUELA_LINEAGES },
  { profileId: 'admixture-colombia-venezuela', sampleLabel: 'North-central Venezuela', ...VENEZUELA_LINEAGES },
];

/* ============================================================================
 * TAB 4. GLOBAL POPULATION GENETICS
 * ========================================================================== */

export const GENETIC_PRINCIPLES: GeneticPrinciple[] = [
  {
    id: 'shared-genome',
    stat: '99.9%',
    title: 'One species, nearly identical DNA',
    body: 'Any two people match at about 99.9% of single DNA letters. Humans vary less than chimpanzees do, because we all descend from a small and recent African population.',
    wikiLinks: [w('Human genetic variation'), w('Human genome'), w('Population bottleneck')],
    citations: [CITE.bergstrom2020],
  },
  {
    id: 'within-population',
    stat: '~85%',
    title: 'Most variation sits inside each population',
    body: 'In 1972 Richard Lewontin found that about 85% of human genetic variation occurs among people of the same local population, and only about 6% between the groups then called races. Later studies with other markers put the within-population share at 93–95%.',
    wikiLinks: [w('The Apportionment of Human Diversity'), w('Richard Lewontin'), w('Race and genetics')],
    citations: [CITE.lewontin50, CITE.rosenberg2002],
  },
  {
    id: 'clines',
    stat: 'Clines',
    title: 'Gradients, not borders',
    body: 'Traits and gene frequencies change gradually over distance. If you walked from Lisbon to Beijing, you would not find a line where one “race” ends and the next begins. Many small differences together can still hint at where someone’s ancestors lived, which is how ancestry tests work.',
    wikiLinks: [w('Cline (biology)'), w('Isolation by distance'), w('Genetic genealogy'), w('Race (human categorization)')],
    citations: [CITE.rosenberg2002],
  },
  {
    id: 'african-diversity',
    stat: 'Africa',
    title: 'The deepest diversity is African',
    body: 'African populations hold more genetic diversity than populations anywhere else. Most variation elsewhere is a subset of what left Africa, so two people from different parts of Africa can differ more than a European and an East Asian do.',
    wikiLinks: [w('Genetic history of Africa'), w('Founder effect'), w('Recent African origin of modern humans')],
    citations: [CITE.tishkoff2009, CITE.bergstrom2020],
  },
  {
    id: 'everyone-mixed',
    stat: 'Mixed',
    title: 'No population is “pure”',
    body: 'Ancient DNA shows that every present-day population formed from earlier ones that mixed, often several times. Ancestry describes history. It says nothing about anyone’s worth, ability, or right to belong.',
    wikiLinks: [w('Genetic admixture'), w('Archaeogenetics'), w('Scientific racism')],
    citations: [CITE.haak2015, CITE.narasimhan2019],
  },
];

export const REGIONAL_ANCESTRIES: RegionalAncestry[] = [
  {
    id: 'region-africa',
    name: 'Sub-Saharan Africa',
    color: '#F4C430',
    summary:
      'Home of the oldest human lineages. Four broad language and ancestry groupings, Khoe-San, Niger-Congo, Nilo-Saharan, and Afroasiatic, have mixed for thousands of years.',
    threads: ['Khoe-San foragers and herders of the south', 'Central African rainforest foragers', 'West Africans and the Bantu expansion', 'Nilotic herders and Afroasiatic speakers of the northeast'],
    wikiLinks: [w('Genetic history of Africa'), w('Khoisan'), w('Bantu peoples'), w('Nilotic peoples'), w('African Pygmies'), w('Haplogroup L0')],
  },
  {
    id: 'region-west-eurasia',
    name: 'Europe, the Middle East & North Africa',
    color: '#5CE1E6',
    summary:
      'Shaped by local foragers, the first farmers of the Fertile Crescent, and Steppe herders. The Mediterranean has moved people in every direction since.',
    threads: ['Western and Eastern Hunter-Gatherers', 'Anatolian, Levantine, and Iranian farmers', 'Steppe herders after 3000 BCE', 'Amazigh, Arab, Jewish, and Roman-era movement'],
    wikiLinks: [w('Genetic history of Europe'), w('Genetic history of the Middle East'), w('Genetic history of North Africa'), w('Genetic history of the Iberian Peninsula'), w('Early European Farmers'), w('Western Steppe Herders')],
  },
  {
    id: 'region-south-asia',
    name: 'South Asia',
    color: '#FB7185',
    summary:
      'Most groups descend from two ancestral mixtures, called Ancestral North Indian and Ancestral South Indian. Both include the people of the Indus civilization.',
    threads: ['Ancient Ancestral South Indians, among the first people out of Africa', 'Iranian-related ancestry in the Indus cities', 'Steppe herders after 2000 BCE', 'Marriage within caste and community, which kept groups distinct for the past 2,000 years'],
    wikiLinks: [w('Genetics and archaeogenetics of South Asia'), w('Indus Valley Civilisation'), w('Peopling of India'), w('Indo-Aryan migrations'), w('Dravidian peoples')],
  },
  {
    id: 'region-east-asia',
    name: 'East & Southeast Asia',
    color: '#A78BFA',
    summary:
      'Millet and rice farmers expanded from the Yellow River and Yangtze and mixed with older foragers from Japan to Malaysia.',
    threads: ['Tianyuan-related early East Asians', 'Yellow River and Yangtze farmers', 'Jōmon foragers and Yayoi farmers in Japan', 'Hòabìnhian foragers and later rice farmers in the south'],
    wikiLinks: [w('Genetic history of East Asians'), w('Jōmon people'), w('Yayoi people'), w('Hoabinhian'), w('Ainu people'), w('Haplogroup O-M175')],
  },
  {
    id: 'region-oceania',
    name: 'Oceania & Austronesia',
    color: '#2DD4BF',
    summary:
      'Aboriginal Australians and Papuans descend from the first mariners. Austronesian sailors arrived more than 45,000 years later and mixed with Papuan-related people on the way to Polynesia.',
    threads: ['First settlers of Sahul', 'Highest Denisovan ancestry in the world', 'Lapita voyagers from Taiwan and the Philippines', 'Contact with South America around 1200 CE'],
    wikiLinks: [w('Aboriginal Australians'), w('Papuans', 'Indigenous_people_of_New_Guinea'), w('Austronesian peoples'), w('Polynesians'), w('Melanesians'), w('Torres Strait Islanders')],
  },
  {
    id: 'region-americas',
    name: 'Indigenous Americas',
    color: '#FF7B39',
    summary:
      'Descendants of a Beringian founding population that joined East Asian and Ancient North Eurasian ancestry. It split into northern and southern branches soon after arrival and filled two continents within a few thousand years.',
    threads: ['Northern and southern Native American branches', 'Later Paleo-Inuit and Inuit arrivals in the Arctic', 'Population collapse after 1492 from disease, war, and enslavement', 'Continuity in more than 50 million Indigenous people and in Mestizo populations today'],
    wikiLinks: [w('Genetic history of the Indigenous peoples of the Americas'), w('Indigenous peoples of the Americas'), w('Population history of the Indigenous peoples of the Americas'), w('Beringia'), w('Inuit')],
  },
];

export const ADAPTIVE_TRAITS: AdaptiveTrait[] = [
  {
    id: 'trait-skin',
    gene: 'SLC24A5 · SLC45A2 · MC1R',
    title: 'Skin color follows sunlight',
    body: 'Dark skin protects against strong ultraviolet light, which destroys folate. Lighter skin helps make vitamin D where sunlight is weak. Light skin evolved separately in Europe and East Asia, and became common in Europe only within about the past 8,000 years. Skin color says little about the rest of the genome.',
    wikiLinks: [w('Human skin color'), w('SLC24A5'), w('Melanocortin 1 receptor'), w('Vitamin D')],
    citations: [CITE.lamason2005, CITE.jablonski2000],
  },
  {
    id: 'trait-lactase',
    gene: 'LCT / MCM6',
    title: 'Drinking milk as an adult',
    body: 'Most adults worldwide digest lactose poorly. Variants that keep the lactase enzyme active arose separately in Europe, East Africa, and Arabia. People drank milk for thousands of years before the European variant became common, and famine and disease may have driven its spread.',
    wikiLinks: [w('Lactase persistence'), w('Lactose intolerance'), w('MCM6')],
    citations: [CITE.evershed2022],
  },
  {
    id: 'trait-altitude',
    gene: 'EPAS1 · EGLN1',
    title: 'Life in thin air',
    body: 'Tibetans carry a Denisovan version of EPAS1 that keeps hemoglobin from rising too far. Andeans and Ethiopian highlanders adapted in other ways, an example of the same problem solved more than once.',
    wikiLinks: [w('EPAS1'), w('High-altitude adaptation in humans'), w('Tibetan people', 'Tibetans'), w('Quechua people')],
    citations: [CITE.huerta2014],
  },
  {
    id: 'trait-malaria',
    gene: 'HBB · G6PD · Duffy',
    title: 'Defense against malaria',
    body: 'One copy of the sickle cell variant protects against severe malaria, and two copies cause sickle cell disease. It is common wherever malaria was common, including West Africa, the Mediterranean, Arabia, and India, so it marks malaria, not race.',
    wikiLinks: [w('Sickle cell disease'), w('Human genetic resistance to malaria'), w('Duffy antigen system'), w('G6PD deficiency', 'Glucose-6-phosphate_dehydrogenase_deficiency')],
    citations: [CITE.piel2010],
  },
  {
    id: 'trait-archaic',
    gene: 'TLR1/6/10 · OAS1 · BNC2',
    title: 'Borrowed immunity',
    body: 'Modern humans who met Neanderthals gained immune genes already tuned to Eurasian germs. Some variants help against infections, and others raise the risk of allergy or severe COVID-19.',
    wikiLinks: [w('Neanderthal genetics'), w('Toll-like receptor'), w('Interbreeding between archaic and modern humans')],
    citations: [CITE.sankararaman2014, CITE.zeberg2020],
  },
];

/* ============================================================================
 * GLOBE OVERLAY
 * ========================================================================== */

export interface GenealogyGeoJSON {
  polygons: FeatureCollection<Polygon>;
  lines: FeatureCollection<LineString>;
  labels: FeatureCollection<Point>;
}

const closeRing = (ring: LngLat[]): LngLat[] => {
  const [first] = ring;
  const last = ring[ring.length - 1];
  return first[0] === last[0] && first[1] === last[1] ? ring : [...ring, first];
};

/**
 * Builds the globe overlay for one hominin range or migration route.
 *
 * - `buildGenealogyMigrationGeoJSON('bantu-expansion')` returns that route's
 *   corridors and sites. Hominin ids such as `'hominin-neanderthal'` return the
 *   range polygons and fossil sites.
 * - `buildGenealogyMigrationGeoJSON(null)` returns empty collections, so passing
 *   the current selection to `setData` clears the overlay when nothing is active.
 * - `buildGenealogyMigrationGeoJSON()` returns every range and route, with
 *   `isActive: false`.
 *
 * Feature properties: `id`, `name`, `color`, and `isActive` on every feature,
 * `domain` (`overland` or `maritime`) and `corridorId` on lines, and `kind`
 * (`title` or `site`), `label`, and `wikiSlug` on labels.
 */
export function buildGenealogyMigrationGeoJSON(
  activeRouteId?: string | null
): GenealogyGeoJSON {
  const polygons: Feature<Polygon>[] = [];
  const lines: Feature<LineString>[] = [];
  const labels: Feature<Point>[] = [];
  const isActive = typeof activeRouteId === 'string';
  const isIncluded = (id: string) =>
    activeRouteId === undefined || activeRouteId === id;

  const addLabels = (
    item: Pick<HomininSpecies | HumanMigrationRoute, 'id' | 'name' | 'color' | 'sites' | 'dateLabel' | 'wikiLinks'>,
    title: LngLat
  ) => {
    const base = { id: item.id, name: item.name, color: item.color, isActive };
    labels.push({
      type: 'Feature',
      properties: {
        ...base,
        kind: 'title',
        label: `${item.name}\n${item.dateLabel}`,
        wikiSlug: item.wikiLinks[0]?.slug ?? null,
      },
      geometry: { type: 'Point', coordinates: title },
    });
    for (const site of item.sites) {
      labels.push({
        type: 'Feature',
        properties: {
          ...base,
          kind: 'site',
          label: `${site.name}\n${site.dateLabel}`,
          wikiSlug: site.wikiSlug,
        },
        geometry: { type: 'Point', coordinates: [site.lng, site.lat] },
      });
    }
  };

  for (const hominin of HOMININ_SPECIES) {
    if (!isIncluded(hominin.id)) continue;
    for (const ring of hominin.range) {
      polygons.push({
        type: 'Feature',
        properties: {
          id: hominin.id,
          name: hominin.name,
          color: hominin.color,
          isActive,
        },
        geometry: { type: 'Polygon', coordinates: [closeRing(ring)] },
      });
    }
    addLabels(hominin, [hominin.flyTarget.lng, hominin.flyTarget.lat]);
  }

  for (const route of HUMAN_MIGRATION_ROUTES) {
    if (!isIncluded(route.id)) continue;
    for (const path of route.corridors) {
      lines.push({
        type: 'Feature',
        properties: {
          id: route.id,
          name: route.name,
          color: route.color,
          isActive,
          corridorId: path.id,
          label: path.label,
          domain: path.domain,
        },
        geometry: { type: 'LineString', coordinates: path.coordinates },
      });
    }
    const main = route.corridors[0].coordinates;
    addLabels(route, main[Math.floor(main.length / 2)]);
  }

  return {
    polygons: { type: 'FeatureCollection', features: polygons },
    lines: { type: 'FeatureCollection', features: lines },
    labels: { type: 'FeatureCollection', features: labels },
  };
}
