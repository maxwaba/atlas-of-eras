import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson';
import type { Citation, FlyTarget, LngLat } from './humanGenealogyData';

/**
 * Sequenced ancient human genomes and the two uniparental family trees, for
 * AncientDnaHaplogroupPanel and the globe overlay.
 *
 * Source
 * - Specimen codes, coordinates, dates, sex, and haplogroups come from the Allen Ancient DNA
 *   Resource v62.0 (Mallick et al. 2024, Scientific Data 11:182, Harvard Dataverse
 *   10.7910/DVN/FFIDCW), read from the Poseidon project's copy (poseidon-framework/aadr-archive).
 * - `haplogroupFromPaper` marks a call that AADR leaves blank and the cited paper reports.
 * - `aadrFlag` marks a genome that AADR rates as questionable or critical, for reasons such as
 *   low coverage or possible contamination.
 *
 * Conventions
 * - `year` is the median of AADR's date range. Negative means BCE.
 * - A Y haplogroup is the ISOGG name with its terminal mutation, such as `J2b1 (J-M205)`.
 * - `yBranchId` and `mtBranchId` point at the deepest node of this file's trees that contains the
 *   haplogroup, so a sample can sit on an inner node.
 * - Ages in the trees are rounded and carry wide error bars. Y-DNA ages follow Karmin et al. 2015
 *   and YFull, and mtDNA ages follow Behar et al. 2012 and Llamas et al. 2016.
 * - Haplogroups trace one paternal or one maternal line. They don't measure overall ancestry and
 *   don't define a people.
 * - Paths are generalized. Their longitudes run past ±180 where they cross the antimeridian.
 */

/* ============================================================================
 * TYPES
 * ========================================================================== */

export type AncientDnaMacroRegion =
  | 'Africa'
  | 'Europe & Iberia'
  | 'Near East & Levant'
  | 'Steppe & Central Asia'
  | 'East, South Asia & Oceania'
  | 'Americas';

export interface AncientDnaSite {
  siteName: string;
  region: string;
  macroRegion: AncientDnaMacroRegion;
  culture: string;
  wikiSlug: string;
  lng: number;
  lat: number;
}

export interface AncientDnaSample extends AncientDnaSite {
  id: string;
  /** Specimen code or the name that the specimen is known by. */
  sampleId: string;
  /** Individual ID in AADR v62.0. Null when the specimen isn't in that release. */
  aadrId: string | null;
  year: number;
  dateLabel: string;
  sex: 'M' | 'F';
  /** Null for women, and for men whose Y chromosome has too little coverage. */
  yHaplogroup: string | null;
  yBranchId: string | null;
  mtHaplogroup: string;
  mtBranchId: string;
  ancestrySummary: string;
  citation: Citation;
  haplogroupFromPaper?: true;
  aadrFlag?: 'questionable' | 'critical';
}

export type PhylogenyTree = 'y' | 'mt';

export interface HaplogroupNode {
  id: string;
  parentId: string | null;
  label: string;
  definingMutation: string;
  /** Approximate age, in thousands of years. */
  ageKa: number;
  originLabel: string;
  originCoord: LngLat;
  color: string;
  story: string;
  dispersalPath: LngLat[];
  /** Further corridors of the same branch. */
  sidePaths?: LngLat[][];
  wikiSlug: string;
}

/* ============================================================================
 * DIG SITES
 * ========================================================================== */

const site = (
  siteName: string,
  region: string,
  macroRegion: AncientDnaMacroRegion,
  culture: string,
  wikiSlug: string,
  lng: number,
  lat: number
): AncientDnaSite => ({ siteName, region, macroRegion, culture, wikiSlug, lng, lat });

const SITE = {
  taforalt: site('Taforalt Cave', 'Oriental, Morocco', 'Africa', 'Iberomaurusian', 'Taforalt', -2.411, 34.808),
  shumlaka: site('Shum Laka', 'Grassfields, Cameroon', 'Africa', 'Stone to Metal Age foragers', 'Shum_Laka', 10.078, 5.859),
  mota: site('Mota Cave', 'Gamo Highlands, Ethiopia', 'Africa', 'Later Stone Age foragers', 'Gamo_people', 38.208, 6.797),
  ballito: site('Ballito Bay', 'KwaZulu-Natal, South Africa', 'Africa', 'Later Stone Age hunter-gatherers', 'Ballito', 31.243, -29.479),
  hora: site('Hora Mountain', 'Mzimba, Malawi', 'Africa', 'Later Stone Age hunter-gatherers', 'Late_Stone_Age', 33.642, -11.66),
  kisese: site('Kisese II Rockshelter', 'Kondoa, Tanzania', 'Africa', 'Later Stone Age hunter-gatherers', 'Kondoa_Rock-Art_Sites', 35.812, -4.492),
  luxmanda: site('Luxmanda', 'Mbulu Plateau, Tanzania', 'Africa', 'Savanna Pastoral Neolithic', 'Savanna_Pastoral_Neolithic', 35.318, -4.256),
  naishi: site('Naishi Rockshelter', 'Rift Valley, Kenya', 'Africa', 'Pastoral Neolithic', 'Pastoral_Neolithic', 36.081, -0.458),
  njoro: site('Njoro River Cave', 'Rift Valley, Kenya', 'Africa', 'Elmenteitan herders', 'Elmenteitan', 35.917, -0.389),
  deloraine: site('Deloraine Farm', 'Rift Valley, Kenya', 'Africa', 'Pastoral Iron Age', 'Bantu_expansion', 35.809, -0.183),
  xaro: site('Xaro', 'Okavango Panhandle, Botswana', 'Africa', 'Early Iron Age farmers', 'Bantu_peoples', 21.888, -18.415),
  manda: site('Manda Island', 'Lamu Archipelago, Kenya', 'Africa', 'Swahili city-states', 'Manda_Island', 41.021, -2.103),
  kilwa: site('Kilwa', 'Southern coast of Tanzania', 'Africa', 'Swahili city-states', 'Kilwa_Kisiwani', 39.31, -8.575),
  iam: site('Ifri n’Amr o’Moussa', 'Khémisset, Morocco', 'Africa', 'Early Neolithic Maghreb', 'Prehistoric_North_Africa', -5.93, 33.884),
  skhirat: site('Skhirat-Rouazi', 'Atlantic coast, Morocco', 'Africa', 'Middle Neolithic herders', 'Skhirat', -6.877, 33.882),
  kulub: site('Kulubnarti', 'Batn el-Hajar, Sudan', 'Africa', 'Christian Nubia', 'Kulubnarti', 30.664, 21.07),
  pinarbasi: site('Pınarbaşı', 'Konya Plain, Türkiye', 'Near East & Levant', 'Epipaleolithic Anatolia', 'Epipalaeolithic_Near_East', 33.033, 37.483),
  satsurblia: site('Satsurblia Cave', 'Imereti, Georgia', 'Near East & Levant', 'Caucasus hunter-gatherers', 'Satsurblia_Cave', 42.582, 42.406),
  kotias: site('Kotias Klde', 'Imereti, Georgia', 'Near East & Levant', 'Caucasus hunter-gatherers', 'Caucasus_hunter-gatherer', 43.28, 42.28),
  raqefet: site('Raqefet Cave', 'Mount Carmel, Israel', 'Near East & Levant', 'Natufian', 'Raqefet_Cave', 35.067, 32.65),
  nemrik: site('Nemrik 9', 'Northern Iraq', 'Near East & Levant', 'Pre-Pottery Neolithic A', 'Nemrik_9', 42.852, 36.72),
  ganjdareh: site('Ganj Dareh', 'Zagros Mountains, Iran', 'Near East & Levant', 'Early Neolithic goat herders', 'Ganj_Dareh', 48.116, 34.45),
  ainghazal: site('ʿAin Ghazal', 'Amman, Jordan', 'Near East & Levant', 'Pre-Pottery Neolithic', 'Ayn_Ghazal_(archaeological_site)', 35.976, 31.988),
  cayonu: site('Çayönü', 'Upper Tigris, Türkiye', 'Near East & Levant', 'Pre-Pottery Neolithic', 'Çayönü', 39.753, 38.215),
  baja: site('Baʿja', 'Near Petra, Jordan', 'Near East & Levant', 'Late Pre-Pottery Neolithic B', 'Pre-Pottery_Neolithic_B', 35.462, 30.415),
  barcin: site('Barcın Höyük', 'Marmara, Türkiye', 'Near East & Levant', 'Anatolian Neolithic farmers', 'Early_European_Farmers', 29.608, 40.304),
  peqiin: site('Peqiʿin Cave', 'Upper Galilee, Israel', 'Near East & Levant', 'Late Chalcolithic', 'Peki%27in', 35.331, 32.974),
  areni: site('Areni-1 Cave', 'Vayots Dzor, Armenia', 'Near East & Levant', 'Chalcolithic Armenia', 'Areni-1_cave', 45.203, 39.732),
  arslantepe: site('Arslantepe', 'Malatya, Türkiye', 'Near East & Levant', 'Early Bronze Age', 'Arslantepe', 38.361, 38.382),
  ebla: site('Ebla (Tell Mardikh)', 'Idlib, Syria', 'Near East & Levant', 'Early to Middle Bronze Age Syria', 'Ebla', 36.798, 35.798),
  megiddo: site('Megiddo', 'Jezreel Valley, Israel', 'Near East & Levant', 'Bronze Age Canaanite', 'Tel_Megiddo', 35.017, 32.585),
  megiddoia: site('Megiddo', 'Jezreel Valley, Israel', 'Near East & Levant', 'Iron Age Levant', 'Tel_Megiddo', 35.017, 32.585),
  sidon: site('Sidon, College Site', 'Lebanon', 'Near East & Levant', 'Middle Bronze Age Canaanite', 'Sidon', 35.371, 33.562),
  yehud: site('Yehud', 'Central Israel', 'Near East & Levant', 'Middle Bronze Age Canaanite', 'Canaan', 34.891, 32.032),
  hazor: site('Hazor', 'Upper Galilee, Israel', 'Near East & Levant', 'Bronze Age Canaanite', 'Tel_Hazor', 35.57, 33.02),
  alalakh: site('Alalakh (Tell Atchana)', 'Hatay, Türkiye', 'Near East & Levant', 'Middle to Late Bronze Age', 'Alalakh', 36.385, 36.238),
  ashkba: site('Ashkelon', 'Southern coast, Israel', 'Near East & Levant', 'Bronze Age Canaanite', 'Ashkelon', 34.567, 31.667),
  baqah: site('Baqʿah Valley', 'Balqa, Jordan', 'Near East & Levant', 'Late Bronze Age Canaanite', 'Balqa_Governorate', 35.83, 32.08),
  ashkia: site('Ashkelon', 'Southern coast, Israel', 'Near East & Levant', 'Iron Age Philistine', 'Philistines', 34.567, 31.667),
  abel: site('Abel Beth Maacah', 'Upper Galilee, Israel', 'Near East & Levant', 'Iron Age Levant', 'Abel-beth-maachah', 35.58, 33.26),
  hasanlu: site('Hasanlu Tepe', 'Northwest Iran', 'Near East & Levant', 'Iron Age Hasanlu', 'Teppe_Hasanlu', 45.459, 37.005),
  abusir: site('Abusir el-Meleq', 'Middle Egypt', 'Near East & Levant', 'Third Intermediate Period Egypt', 'Abusir_el-Meleq', 31.2, 29.9),
  qornet: site('Qornet ed-Deir', 'Mount Lebanon', 'Near East & Levant', 'Roman and Byzantine Lebanon', 'Phoenicia_under_Roman_rule', 35.776, 34.052),
  qarassa: site('Tell Qarassa', 'Southern Syria', 'Near East & Levant', 'Umayyad period', 'Umayyad_Caliphate', 36.42, 32.83),
  sidoncru: site('Sidon crusader burial pits', 'Lebanon', 'Near East & Levant', 'Crusader period', 'Lordship_of_Sidon', 35.398, 33.561),
  zlaty: site('Zlatý kůň', 'Koněprusy, Czechia', 'Europe & Iberia', 'Initial Upper Paleolithic', 'Zlatý_kůň_woman', 14.066, 49.916),
  bacho: site('Bacho Kiro Cave', 'Lovech, Bulgaria', 'Europe & Iberia', 'Initial Upper Paleolithic', 'Bacho_Kiro_Cave', 24.43, 42.948),
  oase: site('Peștera cu Oase', 'Banat, Romania', 'Europe & Iberia', 'Initial Upper Paleolithic', 'Peștera_cu_Oase', 21.832, 45.016),
  kostenki: site('Kostenki 14 (Markina Gora)', 'Don River, Russia', 'Europe & Iberia', 'Early Upper Paleolithic', 'Kostyonki–Borshchyovo', 39.3, 51.23),
  goyet: site('Goyet Caves', 'Wallonia, Belgium', 'Europe & Iberia', 'Aurignacian', 'Goyet_Caves', 5.008, 50.446),
  bacho2: site('Bacho Kiro Cave', 'Lovech, Bulgaria', 'Europe & Iberia', 'Upper Paleolithic', 'Bacho_Kiro_Cave', 24.43, 42.948),
  sunghir: site('Sunghir', 'Vladimir, Russia', 'Europe & Iberia', 'Mid Upper Paleolithic', 'Sungir', 40.502, 56.176),
  vestonice: site('Dolní Věstonice II', 'Moravia, Czechia', 'Europe & Iberia', 'Gravettian', 'Dolní_Věstonice_(archaeological_site)', 16.652, 48.878),
  miron: site('El Mirón Cave', 'Cantabria, Spain', 'Europe & Iberia', 'Magdalenian', 'Red_Lady_of_El_Mirón', -3.45, 43.24),
  villabruna: site('Riparo Villabruna', 'Dolomites, Italy', 'Europe & Iberia', 'Epigravettian', 'Ripari_Villabruna', 12.21, 46.15),
  bichon: site('Grotte du Bichon', 'Jura, Switzerland', 'Europe & Iberia', 'Azilian hunter-gatherers', 'Grotte_du_Bichon', 6.87, 47.1),
  cheddar: site('Gough’s Cave', 'Somerset, England', 'Europe & Iberia', 'British Mesolithic', 'Cheddar_Man', -2.766, 51.282),
  loschbour: site('Loschbour rock shelter', 'Heffingen, Luxembourg', 'Europe & Iberia', 'Western hunter-gatherers', 'Loschbour_man', 6.4, 49.81),
  karelia: site('Yuzhny Oleny Ostrov', 'Lake Onega, Russia', 'Europe & Iberia', 'Eastern hunter-gatherers', 'Eastern_hunter-gatherer', 35.261, 61.938),
  brana: site('La Braña-Arintero', 'León, Spain', 'Europe & Iberia', 'Iberian Mesolithic', 'Western_hunter-gatherer', -5.378, 42.911),
  motala: site('Kanaljorden, Motala', 'Östergötland, Sweden', 'Europe & Iberia', 'Scandinavian hunter-gatherers', 'Scandinavian_hunter-gatherer', 15.046, 58.535),
  chaves: site('Cueva de Chaves', 'Huesca, Spain', 'Europe & Iberia', 'Cardial Early Neolithic', 'Cardium_pottery', -0.138, 42.215),
  trocs: site('Cova de Els Trocs', 'Huesca, Spain', 'Europe & Iberia', 'Early Neolithic Iberia', 'Cardium_pottery', 0.5, 42.5),
  ajvide: site('Ajvide', 'Gotland, Sweden', 'Europe & Iberia', 'Pitted Ware', 'Pitted_Ware_culture', 18.206, 57.287),
  halberstadt: site('Halberstadt', 'Saxony-Anhalt, Germany', 'Europe & Iberia', 'Linear Pottery (LBK)', 'Linear_Pottery_culture', 11.047, 51.896),
  varna: site('Varna Necropolis', 'Black Sea coast, Bulgaria', 'Europe & Iberia', 'Varna Chalcolithic', 'Varna_Necropolis', 27.864, 43.213),
  iceman: site('Tisenjoch, Ötztal Alps', 'South Tyrol, Italy', 'Europe & Iberia', 'Alpine Copper Age', 'Ötzi', 10.8, 46.769),
  newgrange: site('Newgrange', 'County Meath, Ireland', 'Europe & Iberia', 'Irish passage-tomb Neolithic', 'Newgrange', -6.476, 53.695),
  valencina: site('PP4-Montelirio, Valencina', 'Seville, Spain', 'Europe & Iberia', 'Iberian Copper Age', 'Valencina_de_la_Concepción', -6.059, 37.411),
  yeseras: site('Camino de las Yeseras', 'Madrid, Spain', 'Europe & Iberia', 'Iberian Bell Beaker', 'Bell_Beaker_culture', -3.506, 40.44),
  isbister: site('Isbister Chambered Cairn', 'Orkney, Scotland', 'Europe & Iberia', 'Orcadian Neolithic', 'Tomb_of_the_Eagles', -2.917, 58.805),
  esperstedt: site('Esperstedt', 'Saxony-Anhalt, Germany', 'Europe & Iberia', 'Corded Ware', 'Corded_Ware_culture', 11.68, 51.42),
  amesbury: site('Amesbury Down', 'Wiltshire, England', 'Europe & Iberia', 'Bell Beaker', 'Amesbury_Archer', -1.773, 51.168),
  humanejos: site('Humanejos', 'Madrid, Spain', 'Europe & Iberia', 'Iberian Bell Beaker', 'Bell_Beaker_culture', -3.76, 40.22),
  crete: site('Hagios Charalambos Cave', 'Lasithi, Crete', 'Europe & Iberia', 'Minoan', 'Minoan_civilization', 25.441, 35.177),
  bastida: site('La Bastida', 'Murcia, Spain', 'Europe & Iberia', 'El Argar Bronze Age', 'Argaric_culture', -1.562, 37.763),
  betxi: site('Lloma de Betxí', 'Valencia, Spain', 'Europe & Iberia', 'Valencian Bronze Age', 'Lloma_de_Betxí', -0.51, 39.527),
  pylos: site('Palace of Nestor', 'Pylos, Greece', 'Europe & Iberia', 'Mycenaean', 'Palace_of_Nestor', 21.695, 37.027),
  tollense: site('Tollense battlefield', 'Mecklenburg, Germany', 'Europe & Iberia', 'Nordic Bronze Age', 'Tollense_valley_battlefield', 13.31, 53.74),
  aritges: site('Es Forat de ses Aritges', 'Menorca, Spain', 'Europe & Iberia', 'Late Bronze Age Menorca', 'Naveta', 3.862, 40.005),
  lovosice: site('Lovosice', 'Bohemia, Czechia', 'Europe & Iberia', 'Hallstatt', 'Hallstatt_culture', 14.05, 50.51),
  angorrilla: site('La Angorrilla', 'Seville, Spain', 'Europe & Iberia', 'Tartessian Iron Age', 'Tartessos', -5.978, 37.518),
  etruscan: site('Campiglia dei Foci', 'Tuscany, Italy', 'Europe & Iberia', 'Etruscan', 'Etruscan_civilization', 11.074, 43.413),
  hoya: site('La Hoya', 'Álava, Spain', 'Europe & Iberia', 'Celtiberian Iron Age', 'Laguardia,_Álava', -2.586, 42.565),
  ibiza: site('Ca’s Molí', 'Ibiza, Spain', 'Europe & Iberia', 'Punic Ibiza', 'Puig_des_Molins', 1.301, 38.981),
  empuries: site('Empúries', 'Girona, Spain', 'Europe & Iberia', 'Greek colony of Emporion', 'Empúries', 3.108, 42.133),
  isolasacra: site('Isola Sacra necropolis', 'Portus, Rome, Italy', 'Europe & Iberia', 'Imperial Rome', 'Isola_Sacra_Necropolis', 12.319, 41.748),
  anas: site('Via Ostiense burials (ANAS)', 'Rome, Italy', 'Europe & Iberia', 'Imperial Rome', 'Demography_of_the_Roman_Empire', 12.469, 41.834),
  granadaroman: site('Plaza Einstein', 'Granada, Spain', 'Europe & Iberia', 'Late Roman Hispania', 'Hispania', -3.609, 37.178),
  horta: site('Pla de l’Horta', 'Girona, Spain', 'Europe & Iberia', 'Visigothic Hispania', 'Visigothic_Kingdom', 2.815, 42.017),
  heslerton: site('West Heslerton', 'North Yorkshire, England', 'Europe & Iberia', 'Early Anglo-Saxon', 'Anglo-Saxon_settlement_of_Britain', -0.606, 54.171),
  avar: site('Kunpeszér', 'Danube–Tisza plain, Hungary', 'Europe & Iberia', 'Early Avar elite', 'Pannonian_Avars', 19.378, 47.219),
  salme: site('Salme ship burial', 'Saaremaa, Estonia', 'Europe & Iberia', 'Early Viking Age', 'Salme_ships', 22.25, 58.17),
  algyo: site('Algyő', 'Southern Hungary', 'Europe & Iberia', 'Hungarian Conquest elite', 'Hungarian_conquest_of_the_Carpathian_Basin', 20.347, 46.477),
  granadaislam: site('Calle Panaderos', 'Granada, Spain', 'Europe & Iberia', 'Al-Andalus', 'Al-Andalus', -3.592, 37.183),
  tenerife: site('Tenerife', 'Canary Islands, Spain', 'Europe & Iberia', 'Guanche', 'Guanches', -16.606, 28.269),
  grancanaria: site('Gran Canaria', 'Canary Islands, Spain', 'Europe & Iberia', 'Guanche', 'Guanches', -15.6, 27.967),
  sigtuna: site('Sigtuna', 'Uppland, Sweden', 'Europe & Iberia', 'Late Viking Age', 'Sigtuna', 17.724, 59.617),
  sagunto: site('Carrer Sagunt', 'Valencia, Spain', 'Europe & Iberia', 'Islamic Balansiya', 'Taifa_of_Valencia', -0.377, 39.47),
  erfurt: site('Erfurt medieval Jewish cemetery', 'Thuringia, Germany', 'Europe & Iberia', 'Medieval Ashkenazi', 'Ashkenazi_Jews', 11.027, 50.979),
  tornaalta: site('Torna Alta necropolis', 'Granada, Spain', 'Europe & Iberia', 'Nasrid and Morisco Granada', 'Emirate_of_Granada', -3.547, 36.951),
  ustishim: site('Ust’-Ishim', 'Irtysh River, Siberia', 'Steppe & Central Asia', 'Initial Upper Paleolithic', 'Ust\'-Ishim_man', 71.1, 57.7),
  yana: site('Yana RHS', 'Arctic Siberia, Russia', 'Steppe & Central Asia', 'Ancient North Siberians', 'Yana_Rhinoceros_Horn_Site', 135.42, 70.72),
  malta: site('Mal’ta', 'Lake Baikal region, Russia', 'Steppe & Central Asia', 'Mal’ta–Buret’, Ancient North Eurasian', 'Mal\'ta–Buret\'_culture', 103.5, 52.9),
  afontova: site('Afontova Gora', 'Yenisei River, Russia', 'Steppe & Central Asia', 'Ancient North Eurasian', 'Afontova_Gora', 92.866, 56.016),
  shamanka: site('Shamanka II', 'Lake Baikal, Russia', 'Steppe & Central Asia', 'Kitoi hunter-gatherers', 'Lake_Baikal', 103.703, 51.698),
  khvalynsk: site('Khvalynsk II', 'Middle Volga, Russia', 'Steppe & Central Asia', 'Khvalynsk Eneolithic', 'Khvalynsk_culture', 48.078, 52.353),
  unakoz: site('Unakozovskaya Cave', 'Adygea, North Caucasus', 'Steppe & Central Asia', 'Caucasus Eneolithic', 'Adygea', 40.219, 44.251),
  sarazm: site('Sarazm', 'Zeravshan Valley, Tajikistan', 'Steppe & Central Asia', 'Chalcolithic Central Asia', 'Sarazm', 67.461, 39.507),
  botai: site('Botai', 'Northern Kazakhstan', 'Steppe & Central Asia', 'Botai horse herders', 'Botai_culture', 67.648, 53.306),
  yamnaya: site('Lopatino I', 'Samara, Russia', 'Steppe & Central Asia', 'Yamnaya', 'Yamnaya_culture', 50.664, 53.64),
  afanasievo: site('Ust’-Kuyum', 'Altai Mountains, Russia', 'Steppe & Central Asia', 'Afanasievo', 'Afanasievo_culture', 85.972, 51.497),
  gonur: site('Gonur Depe', 'Margiana, Turkmenistan', 'Steppe & Central Asia', 'Oxus Civilization (BMAC)', 'Gonur_Depe', 62.034, 38.212),
  xiaohe: site('Xiaohe Cemetery', 'Tarim Basin, Xinjiang', 'Steppe & Central Asia', 'Xiaohe Bronze Age', 'Xiaohe_Cemetery', 88.672, 40.336),
  sintashta: site('Kamenny Ambar 5', 'Southern Urals, Russia', 'Steppe & Central Asia', 'Sintashta', 'Sintashta_culture', 60.467, 52.817),
  srubnaya: site('Novosyolki', 'Middle Volga, Russia', 'Steppe & Central Asia', 'Srubnaya', 'Srubnaya_culture', 48.17, 54.746),
  khovsgol: site('Arbulag', 'Khövsgöl, Mongolia', 'Steppe & Central Asia', 'Deer Stone–Khirigsuur', 'Deer_stones_culture', 99.727, 49.657),
  berel: site('Berel', 'Altai, Kazakhstan', 'Steppe & Central Asia', 'Pazyryk Scythians', 'Pazyryk_culture', 86.371, 49.343),
  kolomak: site('Kolomak hillfort', 'Kharkiv, Ukraine', 'Steppe & Central Asia', 'Scythian', 'Scythians', 35.278, 49.865),
  xiongnu: site('Ikh-Tamir', 'Arkhangai, Mongolia', 'Steppe & Central Asia', 'Xiongnu Empire', 'Xiongnu', 101.353, 48.018),
  karadjigach: site('Kara-Djigach', 'Chüy Valley, Kyrgyzstan', 'Steppe & Central Asia', 'Church of the East traders', 'Black_Death', 74.686, 42.806),
  tianyuan: site('Tianyuan Cave', 'Near Beijing, China', 'East, South Asia & Oceania', 'East Asian Upper Paleolithic', 'Tianyuan_man', 115.871, 39.658),
  dushan: site('Dushan Cave', 'Guangxi, China', 'East, South Asia & Oceania', 'Southern East Asian foragers', 'Guangxi', 107.13, 23.6),
  devil: site('Devil’s Gate Cave', 'Primorye, Russia', 'East, South Asia & Oceania', 'Amur Neolithic', 'Chertovy_Vorota_Cave', 135.583, 44.55),
  panninge: site('Leang Panninge', 'South Sulawesi, Indonesia', 'East, South Asia & Oceania', 'Toalean foragers', 'South_Sulawesi', 119.699, -4.974),
  odake: site('Odake shell midden', 'Toyama, Japan', 'East, South Asia & Oceania', 'Early Jōmon', 'Jōmon_people', 137.167, 36.721),
  ikawazu: site('Ikawazu shell midden', 'Aichi, Japan', 'East, South Asia & Oceania', 'Late Jōmon', 'Jōmon_people', 137.294, 35.018),
  rakhigarhi: site('Rakhigarhi', 'Haryana, India', 'East, South Asia & Oceania', 'Mature Harappan', 'Rakhigarhi', 76.113, 29.288),
  guacha: site('Gua Cha', 'Kelantan, Malaysia', 'East, South Asia & Oceania', 'Hoabinhian', 'Hoabinhian', 101.77, 5.017),
  pingliangtai: site('Pingliangtai', 'Henan, China', 'East, South Asia & Oceania', 'Longshan', 'Longshan_culture', 114.922, 33.709),
  manbac: site('Man Bac', 'Ninh Bình, Vietnam', 'East, South Asia & Oceania', 'Phùng Nguyên Neolithic', 'Phùng_Nguyên_culture', 105.983, 20.133),
  jiaozuo: site('Jiaozuoniecun', 'Henan, China', 'East, South Asia & Oceania', 'Shang-period Central Plains', 'Shang_dynasty', 113.919, 33.872),
  teouma: site('Teouma', 'Efate, Vanuatu', 'East, South Asia & Oceania', 'Lapita', 'Teouma', 168.37, -17.786),
  loebanr: site('Loebanr', 'Swat Valley, Pakistan', 'East, South Asia & Oceania', 'Gandhara Grave culture', 'Gandhara_grave_culture', 72.402, 34.751),
  naton: site('Naton Beach', 'Tumon Bay, Guam', 'East, South Asia & Oceania', 'Unai period', 'History_of_Guam', 144.807, 13.52),
  chokhopani: site('Chokhopani', 'Mustang, Nepal', 'East, South Asia & Oceania', 'Early Himalayan settlers', 'Mustang_District', 83.67, 28.72),
  hanben: site('Blihun (Hanben)', 'Yilan, Taiwan', 'East, South Asia & Oceania', 'Iron Age Taiwan', 'Prehistory_of_Taiwan', 121.766, 24.388),
  gaya: site('Daeseong-dong tombs', 'Gimhae, South Korea', 'East, South Asia & Oceania', 'Gaya, Three Kingdoms period', 'Kaya_confederacy', 128.88, 35.24),
  barham: site('Barham Forest', 'Murray River, Australia', 'East, South Asia & Oceania', 'Aboriginal Australian', 'Aboriginal_Australians', 144.389, -35.822),
  iwade: site('Iwade cave tombs', 'Ishikawa, Japan', 'East, South Asia & Oceania', 'Kofun', 'Kofun_period', 136.702, 36.619),
  roopkund: site('Roopkund Lake', 'Uttarakhand, India', 'East, South Asia & Oceania', 'Himalayan travelers', 'Roopkund', 79.737, 30.247),
  tonga: site('Tongatapu', 'Tonga', 'East, South Asia & Oceania', 'Ancestral Polynesian', 'Tongatapu', -175.116, -21.18),
  raiatea: site('Raʻiātea', 'Society Islands', 'East, South Asia & Oceania', 'Eastern Polynesian', 'Raʻiātea', -151.405, -16.799),
  anzick: site('Anzick site', 'Montana, United States', 'Americas', 'Clovis', 'Anzick-1', -110.661, 45.993),
  usr: site('Upward Sun River', 'Tanana Valley, Alaska', 'Americas', 'Ancient Beringian', 'Upward_Sun_River_site', -145.7, 64.22),
  spirit: site('Spirit Cave', 'Nevada, United States', 'Americas', 'Early Holocene Great Basin', 'Spirit_Cave_mummy', -118.62, 39.41),
  capelinha: site('Capelinha shell mound', 'Ribeira Valley, São Paulo, Brazil', 'Americas', 'Early Holocene riverine sambaqui', 'Midden', -48.2, -24.85),
  sumidouro: site('Sumidouro Cave', 'Lagoa Santa, Brazil', 'Americas', 'Lagoa Santa foragers', 'Lagoa_Santa,_Minas_Gerais', -43.94, -19.54),
  lapa: site('Lapa do Santo', 'Minas Gerais, Brazil', 'Americas', 'Lagoa Santa foragers', 'Lapa_do_Santo', -44.038, -19.477),
  mayahak: site('Mayahak Cab Pek', 'Toledo, Belize', 'Americas', 'Early Holocene foragers', 'Archaic_period_(North_America)', -88.905, 16.497),
  cuncaicha: site('Cuncaicha', 'Pucuncho Basin, Peru', 'Americas', 'High Andes foragers', 'Coropuna', -72.608, -15.389),
  kennewick: site('Columbia River, Kennewick', 'Washington, United States', 'Americas', 'Early Holocene Columbia Plateau', 'Kennewick_Man', -119.136, 46.211),
  lauricocha: site('Lauricocha', 'Huánuco, Peru', 'Americas', 'Early Andean hunter-gatherers', 'Lauricocha_culture', -76.667, -10.322),
  arroyo: site('Arroyo Seco 2', 'Buenos Aires Province, Argentina', 'Americas', 'Pampas hunter-gatherers', 'Pampas', -60.244, -38.361),
  bigbar: site('Big Bar', 'British Columbia, Canada', 'Americas', 'Northern Plateau', 'Interior_Salish_languages', -121.77, 51.3),
  rieles: site('Los Rieles', 'Coquimbo coast, Chile', 'Americas', 'Pacific coast foragers', 'Los_Vilos', -71.5, -31.92),
  saqqaq: site('Qeqertasussuk', 'Disko Bay, Greenland', 'Americas', 'Saqqaq Paleo-Inuit', 'Saqqaq_culture', -53.494, 69.281),
  dorset: site('Englee', 'Newfoundland, Canada', 'Americas', 'Middle Dorset', 'Dorset_culture', -56.1, 50.8),
  brujo: site('El Brujo', 'North coast of Peru', 'Americas', 'Moche', 'El_Brujo', -79.305, -7.915),
  toluquilla: site('Toluquilla', 'Sierra Gorda, Mexico', 'Americas', 'Epiclassic Sierra Gorda', 'Sierra_Gorda', -99.469, 21.412),
  chichen: site('Chichén Itzá', 'Yucatán, Mexico', 'Americas', 'Maya', 'Chichen_Itza', -88.569, 20.683),
  tiwanaku: site('Tiwanaku', 'La Paz, Bolivia', 'Americas', 'Tiwanaku state', 'Tiwanaku', -68.667, -16.55),
  akapana: site('Akapana platform, Tiwanaku', 'La Paz, Bolivia', 'Americas', 'Tiwanaku state', 'Akapana', -68.672, -16.556),
  preacher: site('Preacher’s Cave', 'Eleuthera, Bahamas', 'Americas', 'Lucayan Taíno', 'Lucayan_people', -76.733, 25.51),
  chaco: site('Pueblo Bonito, Chaco Canyon', 'New Mexico, United States', 'Americas', 'Ancestral Puebloan', 'Pueblo_Bonito', -107.95, 36.05),
  canimar: site('Canímar Abajo', 'Matanzas, Cuba', 'Americas', 'Archaic Age Caribbean', 'Guanahatabey', -81.497, 23.038),
  yamana: site('Puerto Williams', 'Beagle Channel, Chile', 'Americas', 'Yaghan (Yámana)', 'Yahgan_people', -67.591, -54.879),
  lucier: site('Lucier site', 'Southwestern Ontario, Canada', 'Americas', 'Great Lakes Woodland', 'Woodland_period', -83.067, 42.217),
  andres: site('Andrés', 'Southeast Dominican Republic', 'Americas', 'Ceramic Age Taíno', 'Taíno', -69.64, 18.44),
  union: site('La Unión', 'Puerto Plata, Dominican Republic', 'Americas', 'Ceramic Age Taíno', 'Taíno', -70.692, 19.795),
  chumash: site('Santa Rosa Island', 'California, United States', 'Americas', 'Island Chumash', 'Chumash_people', -120.192, 34.002),
  machu: site('Machu Picchu (San Sebastián, Cusco)', 'Cusco, Peru', 'Americas', 'Late Horizon Inca', 'Machu_Picchu', -72.426, -13.235),
  campeche: site('Campeche plaza cemetery', 'Campeche, Mexico', 'Americas', 'Early colonial New Spain', 'Campeche_(city)', -90.46, 20.24),
};

/* ============================================================================
 * PAPERS
 * ========================================================================== */

const PAPER = {
  vandeLoosdrechtScience2018: { label: 'van de Loosdrecht et al. 2018, Science', doi: '10.1126/science.aar8380' },
  LipsonNature2020: { label: 'Lipson et al. 2020, Nature', doi: '10.1038/s41586-020-1929-1' },
  LipsonSawchukNature2022: { label: 'Lipson et al. 2022, Nature', doi: '10.1038/s41586-022-04430-9' },
  LlorenteScience2015: { label: 'Gallego Llorente et al. 2015, Science', doi: '10.1126/science.aad2879' },
  SchlebuschScience2017: { label: 'Schlebusch et al. 2017, Science', doi: '10.1126/science.aao6266' },
  SkoglundCell2017: { label: 'Skoglund et al. 2017, Cell', doi: '10.1016/j.cell.2017.08.049' },
  PrendergastLipsonSawchukScience2019: { label: 'Prendergast et al. 2019, Science', doi: '10.1126/science.aaw6275' },
  WangSciAdv2020: { label: 'Wang et al. 2020, Science Advances', doi: '10.1126/sciadv.aaz0183' },
  BrielleFleisherWynneJonesNature2023: { label: 'Brielle et al. 2023, Nature', doi: '10.1038/s41586-023-05754-w' },
  esNature2023: { label: 'Simões et al. 2023, Nature', doi: '10.1038/s41586-023-06166-6' },
  SirakNatureCommunications2021: { label: 'Sirak et al. 2021, Nature Communications', doi: '10.1038/s41467-021-27356-8' },
  FeldmanNatureCommunications2019: { label: 'Feldman et al. 2019, Nature Communications', doi: '10.1038/s41467-019-09209-7' },
  JonesNatureCommunications2015: { label: 'Jones et al. 2015, Nature Communications', doi: '10.1038/ncomms9912' },
  LazaridisNature2016: { label: 'Lazaridis et al. 2016, Nature', doi: '10.1038/nature19310' },
  LazaridisPattersonAnthonyBioRxiv2024: { label: 'Lazaridis et al. 2022, Science', doi: '10.1126/science.abm4247' },
  LazaridisAlpaslanRoodenbergScience2022: { label: 'Lazaridis et al. 2022, Science', doi: '10.1126/science.abm4247' },
  NarasimhanPattersonScience2019: { label: 'Narasimhan et al. 2019, Science', doi: '10.1126/science.aat7487' },
  kScienceAdvances2022: { label: 'Altınışık et al. 2022, Science Advances', doi: '10.1126/sciadv.abo3609' },
  MathiesonNature2015: { label: 'Mathieson et al. 2015, Nature', doi: '10.1038/nature16152' },
  HarneyMayNatureCommunications2018: { label: 'Harney et al. 2018, Nature Communications', doi: '10.1038/s41467-018-05649-9' },
  SkourtaniotiCell2020: { label: 'Skourtanioti et al. 2020, Cell', doi: '10.1016/j.cell.2020.04.044' },
  AgranatTamirWaldmanCell2020: { label: 'Agranat-Tamir et al. 2020, Cell', doi: '10.1016/j.cell.2020.04.024' },
  HaberAJHG2017: { label: 'Haber et al. 2017, AJHG', doi: '10.1016/j.ajhg.2017.06.013' },
  IngmanStockhammerPLoS2021: { label: 'Ingman et al. 2021, PLOS ONE', doi: '10.1371/journal.pone.0241883' },
  FeldmanScienceAdvances2019: { label: 'Feldman et al. 2019, Science Advances', doi: '10.1126/sciadv.aax0061' },
  ScheunemannNatureCommunications2017: { label: 'Schuenemann et al. 2017, Nature Communications', doi: '10.1038/ncomms15694' },
  HaberAJHG2018: { label: 'Haber et al. 2019, AJHG', doi: '10.1016/j.ajhg.2019.03.015' },
  SrigyanValdioseraCommBio2022: { label: 'Srigyan et al. 2022, Communications Biology', doi: '10.1038/s42003-022-03508-4' },
  PrueferNatureEcologyEvolution2021: { label: 'Prüfer et al. 2021, Nature Ecology & Evolution', doi: '10.1038/s41559-021-01443-x' },
  HajdinjakNature2021: { label: 'Hajdinjak et al. 2021, Nature', doi: '10.1038/s41586-021-03335-3' },
  fuEtAl2015Nature: { label: 'Fu et al. 2015, Nature', doi: '10.1038/nature14558' },
  OrlandoScience2014: { label: 'Seguin-Orlando et al. 2014, Science', doi: '10.1126/science.aaa0114' },
  FuNature2016: { label: 'Fu et al. 2016, Nature', doi: '10.1038/nature17993' },
  SikoraScience2017: { label: 'Sikora et al. 2017, Science', doi: '10.1126/science.aao1807' },
  PosthYuNature2023: { label: 'Posth et al. 2023, Nature', doi: '10.1038/s41586-023-05726-0' },
  BraceDiekmannNatureEcologyEvolution2019: { label: 'Brace et al. 2019, Nature Ecology & Evolution', doi: '10.1038/s41559-019-0871-9' },
  LazaridisNature2014: { label: 'Lazaridis et al. 2014, Nature', doi: '10.1038/nature13673' },
  olaldeEtAl2014Nature: { label: 'Olalde et al. 2014, Nature', doi: '10.1038/nature12960' },
  VillalbaMoucoCurrentBiology2019: { label: 'Villalba-Mouco et al. 2019, Current Biology', doi: '10.1016/j.cub.2019.02.006' },
  SkoglundScience2014: { label: 'Skoglund et al. 2014, Science', doi: '10.1126/science.1253448' },
  LipsonNature2017: { label: 'Lipson et al. 2017, Nature', doi: '10.1038/nature24476' },
  MathiesonNature2018: { label: 'Mathieson et al. 2018, Nature', doi: '10.1038/nature25778' },
  WangKrauseCellGenomics2023: { label: 'Wang et al. 2023, Cell Genomics', doi: '10.1016/j.xgen.2023.100377' },
  CassidyNature2020: { label: 'Cassidy et al. 2020, Nature', doi: '10.1038/s41586-020-2378-6' },
  VillalbaMoucoSciAdv2021: { label: 'Villalba-Mouco et al. 2021, Science Advances', doi: '10.1126/sciadv.abi7038' },
  OlaldeScience2019: { label: 'Olalde et al. 2019, Science', doi: '10.1126/science.aav4040' },
  OlaldeNature2018: { label: 'Olalde et al. 2018, Nature', doi: '10.1038/nature25738' },
  PattersonNature2021: { label: 'Patterson et al. 2021, Nature', doi: '10.1038/s41586-021-04287-4' },
  LazaridisNature2017: { label: 'Lazaridis et al. 2017, Nature', doi: '10.1038/nature23310' },
  WegmannCurBio2020: { label: 'Burger et al. 2020, Current Biology', doi: '10.1016/j.cub.2020.08.033' },
  DamgaardNature2018: { label: 'de Barros Damgaard et al. 2018, Nature', doi: '10.1038/s41586-018-0094-2' },
  PosthScienceAdvances2021: { label: 'Posth et al. 2021, Science Advances', doi: '10.1126/sciadv.abi7673' },
  ZallouaScientificReports2018: { label: 'Zalloua et al. 2018, Scientific Reports', doi: '10.1038/s41598-018-35667-y' },
  AntonioGaoMootsScience2019: { label: 'Antonio et al. 2019, Science', doi: '10.1126/science.aay6826' },
  GretzingerNature2022: { label: 'Gretzinger et al. 2022, Nature', doi: '10.1038/s41586-022-05247-2' },
  MarotiTorokCurrBio2022: { label: 'Maróti et al. 2022, Current Biology', doi: '10.1016/j.cub.2022.04.093' },
  MargaryanNature2020: { label: 'Margaryan et al. 2020, Nature', doi: '10.1038/s41586-020-2688-8' },
  RodriguezVarelaCurrentBiology2017: { label: 'Rodríguez-Varela et al. 2017, Current Biology', doi: '10.1016/j.cub.2017.09.059' },
  KrzewinskaCurrentBiology2018: { label: 'Krzewińska et al. 2018, Current Biology', doi: '10.1016/j.cub.2018.06.053' },
  WaldmanCell2022: { label: 'Waldman et al. 2022, Cell', doi: '10.1016/j.cell.2022.11.002' },
  FuNature2014: { label: 'Fu et al. 2014, Nature', doi: '10.1038/nature13810' },
  SikoraNature2019: { label: 'Sikora et al. 2019, Nature', doi: '10.1038/s41586-019-1279-z' },
  RaghavanNature2013: { label: 'Raghavan et al. 2013, Nature', doi: '10.1038/nature12736' },
  DamgaardScience2018: { label: 'de Barros Damgaard et al. 2018, Science', doi: '10.1126/science.aar7711' },
  WangNatureCommunications2019: { label: 'Wang et al. 2019, Nature Communications', doi: '10.1038/s41467-018-08220-8' },
  ZhangNature2021: { label: 'Zhang et al. 2021, Nature', doi: '10.1038/s41586-021-04052-7' },
  JeongPNAS2018: { label: 'Jeong et al. 2018, PNAS', doi: '10.1073/pnas.1813608115' },
  UnterlanderNatureCommunications2017: { label: 'Unterländer et al. 2017, Nature Communications', doi: '10.1038/ncomms14615' },
  JarveCurrentBiology2019: { label: 'Järve et al. 2019, Current Biology', doi: '10.1016/j.cub.2019.06.019' },
  SpyrouNature2022: { label: 'Spyrou et al. 2022, Nature', doi: '10.1038/s41586-022-04800-3' },
  YangCurrentBiology2017: { label: 'Yang et al. 2017, Current Biology', doi: '10.1016/j.cub.2017.09.030' },
  WangCell2021: { label: 'Wang et al. 2021, Cell', doi: '10.1016/j.cell.2021.05.018' },
  CarlhoffBrummNature2021: { label: 'Carlhoff et al. 2021, Nature', doi: '10.1038/s41586-021-03823-6' },
  CookeNakagomeSciAdv2021: { label: 'Cooke et al. 2021, Science Advances', doi: '10.1126/sciadv.abh2419' },
  McCollScience2018: { label: 'McColl et al. 2018, Science', doi: '10.1126/science.aat3628' },
  ShindeNarasimhanCell2019: { label: 'Shinde et al. 2019, Cell', doi: '10.1016/j.cell.2019.08.048' },
  NingNatureCommunications2020: { label: 'Ning et al. 2020, Nature Communications', doi: '10.1038/s41467-020-16557-2' },
  LipsonScience2018: { label: 'Lipson et al. 2018, Science', doi: '10.1126/science.aat3188' },
  LipsonCurrentBiology2020: { label: 'Lipson et al. 2020, Current Biology', doi: '10.1016/j.cub.2020.09.035' },
  LiuScience2022: { label: 'Liu et al. 2022, Science', doi: '10.1126/science.abm6536' },
  LiuJeongNatComm2022: { label: 'Liu et al. 2022, Nature Communications', doi: '10.1038/s41467-022-28827-2' },
  WangNature2021: { label: 'Wang et al. 2021, Nature', doi: '10.1038/s41586-021-03336-2' },
  GelabertCurrBio2022: { label: 'Gelabert et al. 2022, Current Biology', doi: '10.1016/j.cub.2022.06.004' },
  WrightSciAdv2018: { label: 'Wright et al. 2018, Science Advances', doi: '10.1126/sciadv.aau5064' },
  HarneyNatureCommunications2019: { label: 'Harney et al. 2019, Nature Communications', doi: '10.1038/s41467-019-11357-9' },
  PosthNatureEcologyEvolution2018: { label: 'Posth et al. 2018, Nature Ecology & Evolution', doi: '10.1038/s41559-018-0498-2' },
  RasmussenNature2014: { label: 'Rasmussen et al. 2014, Nature', doi: '10.1038/nature13025' },
  MorenoMayarNature2017: { label: 'Moreno-Mayar et al. 2018, Nature', doi: '10.1038/nature25173' },
  MorenoMayarScience2018: { label: 'Moreno-Mayar et al. 2018, Science', doi: '10.1126/science.aav2621' },
  FerrazNatEcoEvo2023: { label: 'Ferraz et al. 2023, Nature Ecology & Evolution', doi: '10.1038/s41559-023-02114-9' },
  PosthNakatsukaCell2018: { label: 'Posth et al. 2018, Cell', doi: '10.1016/j.cell.2018.10.027' },
  RasmussenNature2015: { label: 'Rasmussen et al. 2015, Nature', doi: '10.1038/nature14625' },
  RasmussenNature2010: { label: 'Rasmussen et al. 2010, Nature', doi: '10.1038/nature08835' },
  RaghavanScience2014: { label: 'Raghavan et al. 2014, Science', doi: '10.1126/science.1255832' },
  NakatsukaCell2020: { label: 'Nakatsuka et al. 2020, Cell', doi: '10.1016/j.cell.2020.04.015' },
  IslasScience2023: { label: 'Villa-Islas et al. 2023, Science', doi: '10.1126/science.add6142' },
  BarqueraKrauseNature2024: { label: 'Barquera et al. 2024, Nature', doi: '10.1038/s41586-024-07509-7' },
  PopovicBacaSciAdv2021: { label: 'Popović et al. 2021, Science Advances', doi: '10.1126/sciadv.abg7261' },
  SchroederPNAS2018: { label: 'Schroeder et al. 2018, PNAS', doi: '10.1073/pnas.1716839115' },
  KennettNatureCommunications2017: { label: 'Kennett et al. 2017, Nature Communications', doi: '10.1038/ncomms14115' },
  NagelePosthScience2020: { label: 'Nägele et al. 2020, Science', doi: '10.1126/science.aba8697' },
  delaFuentePNAS2018: { label: 'de la Fuente et al. 2018, PNAS', doi: '10.1073/pnas.1715688115' },
  ScheibScience2018: { label: 'Scheib et al. 2018, Science', doi: '10.1126/science.aar6851' },
  FernandesSirakNature2020: { label: 'Fernandes et al. 2020, Nature', doi: '10.1038/s41586-020-03053-2' },
  NakatsukaNature2023: { label: 'Nakatsuka et al. 2023, Nature', doi: '10.1038/s41586-023-06771-5' },
  TieslerSedigAntiquity2022: { label: 'Tiesler et al. 2022, Antiquity', doi: '10.15184/aqy.2022.79' },
} satisfies Record<string, Citation>;

/* ============================================================================
 * GENOMES
 * ========================================================================== */

export const ANCIENT_DNA_SAMPLES: AncientDnaSample[] = [
  {
    ...SITE.taforalt, id: 'adna-taf015', sampleId: 'TAF015', aadrId: 'TAF015',
    year: -12550, dateLabel: '13,200–11,900 BCE', sex: 'M',
    yHaplogroup: 'E1b1b1a1 (E-M78)', yBranchId: 'y-E-M78', mtHaplogroup: 'U6a1b', mtBranchId: 'mt-U6',
    ancestrySummary: 'About two thirds of the ancestry at Taforalt matches Levantine Natufians and about one third is related to sub-Saharan Africans. His E-M78 and U6 lines are both still common in North Africa.',
    citation: PAPER.vandeLoosdrechtScience2018,
  },
  {
    ...SITE.taforalt, id: 'adna-taf014', sampleId: 'TAF014', aadrId: 'TAF014',
    year: -12550, dateLabel: '13,200–11,900 BCE', sex: 'M',
    yHaplogroup: 'E1b1b (E-M215)', yBranchId: 'y-E1b1b', mtHaplogroup: 'M1b', mtBranchId: 'mt-M',
    ancestrySummary: 'Buried in the same cave cemetery, with the M1 maternal line. M1 is the African branch of a mostly Asian haplogroup and points to an early return into Africa.',
    citation: PAPER.vandeLoosdrechtScience2018,
  },
  {
    ...SITE.taforalt, id: 'adna-taf009', sampleId: 'TAF009', aadrId: 'TAF009',
    year: -12271, dateLabel: '12,800–12,100 BCE', sex: 'M',
    yHaplogroup: 'E1b1b1a (E-L539)', yBranchId: 'y-E1b1b', mtHaplogroup: 'U6a6b', mtBranchId: 'mt-U6',
    ancestrySummary: 'A member of the same group. The Taforalt genomes show no detectable ancestry from Ice Age Europe, even though Iberia is close by.',
    citation: PAPER.vandeLoosdrechtScience2018,
  },
  {
    ...SITE.shumlaka, id: 'adna-shum-laka-2-se-ii', sampleId: 'Shum Laka 2/SE II', aadrId: 'I10871',
    year: -5963, dateLabel: '6060–5890 BCE', sex: 'M',
    yHaplogroup: 'A00', yBranchId: 'y-A00', mtHaplogroup: 'L0a2a1', mtBranchId: 'mt-L0',
    ancestrySummary: 'A boy who carried A00, the oldest known branch of the paternal tree. His closest living relatives are rainforest hunter-gatherers, not the Bantu-speaking peoples who live around the site today.',
    citation: PAPER.LipsonNature2020, haplogroupFromPaper: true,
  },
  {
    ...SITE.shumlaka, id: 'adna-shum-laka-4-a', sampleId: 'Shum Laka 4/A', aadrId: 'I10873',
    year: -1147, dateLabel: '1220–1050 BCE', sex: 'M',
    yHaplogroup: 'B2b (B-M112)', yBranchId: 'y-B', mtHaplogroup: 'L1c2a1b', mtBranchId: 'mt-L1',
    ancestrySummary: 'He lived 5,000 years after the first burials at the shelter and still had the same rainforest-related ancestry. His B2b and L1c lines remain frequent among Central African foragers.',
    citation: PAPER.LipsonSawchukNature2022,
  },
  {
    ...SITE.mota, id: 'adna-mota-bayira', sampleId: 'Mota (Bayira)', aadrId: 'mota',
    year: -2520, dateLabel: '2580–2460 BCE', sex: 'M',
    yHaplogroup: 'E1b1a2b2 (E-Y175024)', yBranchId: 'y-E1b1a', mtHaplogroup: 'L3x2a', mtBranchId: 'mt-L3',
    ancestrySummary: 'The first whole genome recovered from ancient Africa. He lived before West Eurasian ancestry spread through the Horn, and his closest living relatives are the Ari of southwest Ethiopia.',
    citation: PAPER.LlorenteScience2015,
  },
  {
    ...SITE.ballito, id: 'adna-ballito-bay-a', sampleId: 'Ballito Bay A', aadrId: 'baa001',
    year: 62, dateLabel: '38 BCE–120 CE', sex: 'M',
    yHaplogroup: 'A1b', yBranchId: 'y-A1b', mtHaplogroup: 'L0d2c1', mtBranchId: 'mt-L0',
    ancestrySummary: 'A boy whose genome has no farmer or herder ancestry. It helped move the deepest known split between living human populations back to between 350,000 and 260,000 years ago.',
    citation: PAPER.SchlebuschScience2017, aadrFlag: 'questionable',
  },
  {
    ...SITE.hora, id: 'adna-i19529', sampleId: 'I19529', aadrId: 'I19529',
    year: -13550, dateLabel: '15,000–12,000 BCE', sex: 'M',
    yHaplogroup: 'B2b (B-Y18023)', yBranchId: 'y-B', mtHaplogroup: 'L5b', mtBranchId: 'mt-L2-6',
    ancestrySummary: 'One of the oldest human genomes from sub-Saharan Africa. Foragers at Hora mixed eastern, southern, and central African ancestry, then stayed local for thousands of years.',
    citation: PAPER.LipsonSawchukNature2022,
  },
  {
    ...SITE.hora, id: 'adna-i2967', sampleId: 'I2967', aadrId: 'I2967',
    year: -6068, dateLabel: '6220–5920 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'L0a2', mtBranchId: 'mt-L0',
    ancestrySummary: 'She lived at the same mountain several thousand years later. Hunter-gatherers like her left little trace in people who live in Malawi today.',
    citation: PAPER.SkoglundCell2017,
  },
  {
    ...SITE.kisese, id: 'adna-i8821', sampleId: 'I8821', aadrId: 'I8821',
    year: -5120, dateLabel: '5220–5000 BCE', sex: 'M',
    yHaplogroup: 'B2b1a (B-M8498)', yBranchId: 'y-B', mtHaplogroup: 'L5b2', mtBranchId: 'mt-L2-6',
    ancestrySummary: 'A forager from a painted rockshelter. His genome falls on a gradient of ancestry that ran from Ethiopia to southern Africa before farming.',
    citation: PAPER.LipsonSawchukNature2022,
  },
  {
    ...SITE.luxmanda, id: 'adna-i3726', sampleId: 'I3726', aadrId: 'I3726',
    year: -1073, dateLabel: '1200–937 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'L2a1+143+@16309', mtBranchId: 'mt-L2',
    ancestrySummary: 'A child from an early herding settlement. About 38% of the genome is related to the first farmers of the Levant, which traces how livestock keepers moved south.',
    citation: PAPER.SkoglundCell2017,
  },
  {
    ...SITE.naishi, id: 'adna-i8758', sampleId: 'I8758', aadrId: 'I8758',
    year: -548, dateLabel: '750–404 BCE', sex: 'M',
    yHaplogroup: 'A1b1b2b (A-Y92096)', yBranchId: 'y-A1b', mtHaplogroup: 'L0a2d', mtBranchId: 'mt-L0',
    ancestrySummary: 'An early herder of the Rift Valley, with ancestry from Northeast Africa, the Levant or North Africa, and local East African foragers.',
    citation: PAPER.PrendergastLipsonSawchukScience2019, aadrFlag: 'questionable',
  },
  {
    ...SITE.njoro, id: 'adna-i10719', sampleId: 'I10719', aadrId: 'I10719',
    year: -19, dateLabel: '91 BCE–24 CE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'L3h1a2a', mtBranchId: 'mt-L3',
    ancestrySummary: 'She belonged to a cave cremation cemetery used by Elmenteitan herders. The L3 line here is the same trunk that gave rise to every maternal lineage outside Africa.',
    citation: PAPER.PrendergastLipsonSawchukScience2019,
  },
  {
    ...SITE.deloraine, id: 'adna-i8802', sampleId: 'I8802', aadrId: 'I8802',
    year: 939, dateLabel: '893–990 CE', sex: 'M',
    yHaplogroup: 'E1b1a1a1a1a3 (E-Y27258)', yBranchId: 'y-E1b1a', mtHaplogroup: 'L5b1', mtBranchId: 'mt-L2-6',
    ancestrySummary: 'A West African-related newcomer. He is one of the earliest people in the Rift Valley with ancestry like that of today’s Bantu speakers, at a site with early evidence of grain farming.',
    citation: PAPER.PrendergastLipsonSawchukScience2019,
  },
  {
    ...SITE.xaro, id: 'adna-xar001', sampleId: 'XAR001', aadrId: 'XAR001',
    year: 850, dateLabel: '700–1000 CE', sex: 'M',
    yHaplogroup: 'E1b1a1a1a1c1a1a3a1d1 (E-Z1649)', yBranchId: 'y-E1b1a', mtHaplogroup: 'L3e1a2', mtBranchId: 'mt-L3',
    ancestrySummary: 'His ancestry combines Bantu-speaking farmers with the older foragers and herders of the Kalahari, about 1,100 years ago.',
    citation: PAPER.WangSciAdv2020,
  },
  {
    ...SITE.manda, id: 'adna-i7942', sampleId: 'I7942', aadrId: 'I7942',
    year: 1543, dateLabel: '1457–1626 CE', sex: 'M',
    yHaplogroup: 'J2b2a2 (J-Z2432)', yBranchId: 'y-J2', mtHaplogroup: 'L2d1a', mtBranchId: 'mt-L2',
    ancestrySummary: 'A Swahili man with an African maternal line and a paternal line typical of Southwest Asia. Across the coastal towns, African ancestry came mostly from women and Persian-related ancestry mostly from men.',
    citation: PAPER.BrielleFleisherWynneJonesNature2023,
  },
  {
    ...SITE.kilwa, id: 'adna-i8816', sampleId: 'I8816', aadrId: 'I8816',
    year: 1450, dateLabel: '1300–1600 CE', sex: 'M',
    yHaplogroup: 'J2a2a1a1a2a (J-Y25795)', yBranchId: 'y-J2', mtHaplogroup: 'L2a1h', mtBranchId: 'mt-L2',
    ancestrySummary: 'From the trading town that Ibn Battuta visited in 1331. He shows the same pattern of an African maternal line and a Southwest Asian paternal line.',
    citation: PAPER.BrielleFleisherWynneJonesNature2023,
  },
  {
    ...SITE.iam, id: 'adna-iam004', sampleId: 'IAM004', aadrId: 'iam004',
    year: -4852, dateLabel: '4940–4790 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'U6a7', mtBranchId: 'mt-U6',
    ancestrySummary: 'She used early farming-era pottery but descended entirely from local Iberomaurusian foragers, so the first Neolithic here spread as ideas and not as migrants.',
    citation: PAPER.esNature2023,
  },
  {
    ...SITE.skhirat, id: 'adna-skh001', sampleId: 'SKH001', aadrId: 'skh001',
    year: -4405, dateLabel: '4470–4340 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'M1a1b', mtBranchId: 'mt-M',
    ancestrySummary: 'Her ancestry is related to the Neolithic Levant. It marks the arrival of herders who may have brought early Afroasiatic languages.',
    citation: PAPER.esNature2023,
  },
  {
    ...SITE.kulub, id: 'adna-i6139', sampleId: 'I6139', aadrId: 'I6139',
    year: 727, dateLabel: '669–820 CE', sex: 'M',
    yHaplogroup: 'E1b1b1a1b2 (E-V22)', yBranchId: 'y-E-M78', mtHaplogroup: 'K1a19', mtBranchId: 'mt-K',
    ancestrySummary: 'A Christian Nubian. The community had roughly 43% Nilotic-related ancestry and the rest from Egypt and the Levant.',
    citation: PAPER.SirakNatureCommunications2021,
  },
  {
    ...SITE.kulub, id: 'adna-i6141', sampleId: 'I6141', aadrId: 'I6141',
    year: 860, dateLabel: '772–957 CE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'L2a1+143+16189 (16192)', mtBranchId: 'mt-L2',
    ancestrySummary: 'She was buried in cemetery R. People in the two Kulubnarti cemeteries lived in different conditions but came from one genetic population.',
    citation: PAPER.SirakNatureCommunications2021,
  },
  {
    ...SITE.pinarbasi, id: 'adna-zbc-pinarbasi', sampleId: 'ZBC (Pınarbaşı)', aadrId: 'ZBC_IPB001',
    year: -13461, dateLabel: '13,600–13,300 BCE', sex: 'M',
    yHaplogroup: 'C1a2 (C-V20)', yBranchId: 'y-C', mtHaplogroup: 'K2b', mtBranchId: 'mt-K',
    ancestrySummary: 'The only genome so far from an Anatolian hunter-gatherer of this age. Later Anatolian farmers descend mostly from people like him.',
    citation: PAPER.FeldmanNatureCommunications2019,
  },
  {
    ...SITE.satsurblia, id: 'adna-satsurblia', sampleId: 'Satsurblia', aadrId: 'SATP',
    year: -11332, dateLabel: '11,500–11,200 BCE', sex: 'M',
    yHaplogroup: 'J1 (J-FT34521)', yBranchId: 'y-J1', mtHaplogroup: 'K3', mtBranchId: 'mt-K',
    ancestrySummary: 'A Caucasus hunter-gatherer from the end of the Ice Age. People like him split from the ancestors of western hunter-gatherers about 45,000 years ago.',
    citation: PAPER.JonesNatureCommunications2015,
  },
  {
    ...SITE.kotias, id: 'adna-kotias-kk1', sampleId: 'Kotias (KK1)', aadrId: 'KK1',
    year: -7728, dateLabel: '7940–7600 BCE', sex: 'M',
    yHaplogroup: 'J2a1 (J-Y12379)', yBranchId: 'y-J2', mtHaplogroup: 'H13c', mtBranchId: 'mt-H',
    ancestrySummary: 'People like him supplied close to half of the ancestry of the Yamnaya herders, who later carried it across Europe and into Asia.',
    citation: PAPER.JonesNatureCommunications2015,
  },
  {
    ...SITE.raqefet, id: 'adna-natufian-i1072', sampleId: 'Natufian I1072', aadrId: 'I1072',
    year: -10750, dateLabel: '12,000–9500 BCE', sex: 'M',
    yHaplogroup: 'E1b1b (E-Z830)', yBranchId: 'y-E1b1b', mtHaplogroup: 'N1b', mtBranchId: 'mt-N',
    ancestrySummary: 'The Natufians were among the first people to settle in one place, before farming. His E1b1b line is still one of the main paternal lines from the Levant to the Horn of Africa.',
    citation: PAPER.LazaridisNature2016,
  },
  {
    ...SITE.raqefet, id: 'adna-natufian-i1685', sampleId: 'Natufian I1685', aadrId: 'I1685',
    year: -10750, dateLabel: '12,000–9500 BCE', sex: 'M',
    yHaplogroup: 'E1b1b (E-Z830)', yBranchId: 'y-E1b1b', mtHaplogroup: 'J2a2', mtBranchId: 'mt-J',
    ancestrySummary: 'Buried in the cave where residue of a 13,000-year-old beer-like drink was found. About half of Natufian ancestry comes from an early branch called Basal Eurasian.',
    citation: PAPER.LazaridisPattersonAnthonyBioRxiv2024, aadrFlag: 'questionable',
  },
  {
    ...SITE.nemrik, id: 'adna-i6457', sampleId: 'I6457', aadrId: 'I6457',
    year: -8750, dateLabel: '9500–8000 BCE', sex: 'M',
    yHaplogroup: 'J', yBranchId: 'y-IJ', mtHaplogroup: 'U1a1', mtBranchId: 'mt-U',
    ancestrySummary: 'One of the first genomes from the Neolithic of Mesopotamia. His ancestry falls between Anatolia, the Levant, and the Zagros.',
    citation: PAPER.LazaridisAlpaslanRoodenbergScience2022,
  },
  {
    ...SITE.ganjdareh, id: 'adna-i1945', sampleId: 'I1945', aadrId: 'I1945',
    year: -7850, dateLabel: '8000–7700 BCE', sex: 'M',
    yHaplogroup: 'R2 (R-Y3399)', yBranchId: 'y-R', mtHaplogroup: 'J1', mtBranchId: 'mt-J',
    ancestrySummary: 'He came from a village with some of the earliest evidence of goat herding. Farmers of the Zagros were a separate population from those of Anatolia and the Levant.',
    citation: PAPER.NarasimhanPattersonScience2019,
  },
  {
    ...SITE.ainghazal, id: 'adna-i1710', sampleId: 'I1710', aadrId: 'I1710',
    year: -7615, dateLabel: '7740–7520 BCE', sex: 'M',
    yHaplogroup: 'E1b1b1a1 (E-M78)', yBranchId: 'y-E-M78', mtHaplogroup: 'T1a2', mtBranchId: 'mt-T',
    ancestrySummary: 'From the town that made the famous plaster statues. The first farmers of the southern Levant descended mostly from Natufians, with added Anatolian-related ancestry.',
    citation: PAPER.LazaridisNature2016,
  },
  {
    ...SITE.ainghazal, id: 'adna-i1699', sampleId: 'I1699', aadrId: 'I1699',
    year: -6750, dateLabel: '6800–6700 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'R0a2', mtBranchId: 'mt-R',
    ancestrySummary: 'She lived in the last phase of the town, almost 1,000 years later, with ancestry much like that of earlier residents.',
    citation: PAPER.LazaridisNature2016,
  },
  {
    ...SITE.cayonu, id: 'adna-cay007', sampleId: 'ÇAY007', aadrId: 'cay007',
    year: -7425, dateLabel: '7590–7190 BCE', sex: 'M',
    yHaplogroup: 'J2a1a (J-L26)', yBranchId: 'y-J2', mtHaplogroup: 'K1a3', mtBranchId: 'mt-K',
    ancestrySummary: 'Çayönü mixed ancestry from the Zagros, the Levant, and Anatolia, so farming in the Upper Tigris grew at a crossroads.',
    citation: PAPER.kScienceAdvances2022,
  },
  {
    ...SITE.baja, id: 'adna-baj001', sampleId: 'BAJ001', aadrId: 'BAJ001_BAJ001',
    year: -6900, dateLabel: '7100–6700 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'N1b1a', mtBranchId: 'mt-N',
    ancestrySummary: 'From a steep canyon village near Petra. Her genome links farmers of southern Jordan with those of ʿAin Ghazal.',
    citation: PAPER.FeldmanNatureCommunications2019,
  },
  {
    ...SITE.barcin, id: 'adna-i1583', sampleId: 'I1583', aadrId: 'I1583',
    year: -6323, dateLabel: '6420–6230 BCE', sex: 'M',
    yHaplogroup: 'G2a2a1a2 (G-Z6484)', yBranchId: 'y-G2a', mtHaplogroup: 'K1a2', mtBranchId: 'mt-K',
    ancestrySummary: 'Farmers from this region moved into Europe and contributed most of the ancestry of Neolithic Europeans. G2a was their most common paternal line.',
    citation: PAPER.LazaridisAlpaslanRoodenbergScience2022,
  },
  {
    ...SITE.barcin, id: 'adna-i0708', sampleId: 'I0708', aadrId: 'I0708',
    year: -6151, dateLabel: '6220–6070 BCE', sex: 'M',
    yHaplogroup: 'J2a1 (J-Z6050)', yBranchId: 'y-J2', mtHaplogroup: 'N1b1a', mtBranchId: 'mt-N',
    ancestrySummary: 'He lived in the same village but carried J2a, a reminder that one community held several paternal lines.',
    citation: PAPER.MathiesonNature2015,
  },
  {
    ...SITE.peqiin, id: 'adna-i1166', sampleId: 'I1166', aadrId: 'I1166',
    year: -4000, dateLabel: '4500–3500 BCE', sex: 'M',
    yHaplogroup: 'T1a1a1 (T-Y4119)', yBranchId: 'y-T1a', mtHaplogroup: 'R0a', mtBranchId: 'mt-R',
    ancestrySummary: 'He came from a cave with hundreds of burials in decorated ossuaries. The group fits as a mix of about 57% Levant Neolithic, 26% Anatolian, and 17% Iranian-related ancestry.',
    citation: PAPER.HarneyMayNatureCommunications2018,
  },
  {
    ...SITE.peqiin, id: 'adna-i1155', sampleId: 'I1155', aadrId: 'I1155',
    year: -4000, dateLabel: '4500–3500 BCE', sex: 'M',
    yHaplogroup: 'T1a1a (T-L208)', yBranchId: 'y-T1a', mtHaplogroup: 'K1a+150', mtBranchId: 'mt-K',
    ancestrySummary: 'Almost every man tested at Peqiʿin carried T1a, which is uncommon today. Blue-eye variants were also frequent in the group.',
    citation: PAPER.HarneyMayNatureCommunications2018,
  },
  {
    ...SITE.peqiin, id: 'adna-i1154', sampleId: 'I1154', aadrId: 'I1154',
    year: -4000, dateLabel: '4500–3500 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'T2c1c1', mtBranchId: 'mt-T',
    ancestrySummary: 'A woman from the same cave. Later Bronze Age people of the region don’t descend mainly from this community.',
    citation: PAPER.HarneyMayNatureCommunications2018,
  },
  {
    ...SITE.areni, id: 'adna-areni-1-i1407', sampleId: 'Areni-1 (I1407)', aadrId: 'I1407',
    year: -3925, dateLabel: '4350–3500 BCE', sex: 'M',
    yHaplogroup: 'L1a1 (L-Y31961)', yBranchId: 'y-K', mtHaplogroup: 'H', mtBranchId: 'mt-H',
    ancestrySummary: 'From the cave with the oldest known winery and leather shoe. His ancestry combines sources from the Caucasus, Anatolia, and eastern European hunter-gatherers.',
    citation: PAPER.LazaridisNature2016,
  },
  {
    ...SITE.arslantepe, id: 'adna-art011', sampleId: 'ART011', aadrId: 'ART011',
    year: -2690, dateLabel: '2860–2510 BCE', sex: 'M',
    yHaplogroup: 'J2a1a1a2b2a3b1a1b (J-Y17946)', yBranchId: 'y-J2', mtHaplogroup: 'T2c1', mtBranchId: 'mt-T',
    ancestrySummary: 'A man from an early center of palaces and metal weapons in the Upper Euphrates, with ancestry shared from Anatolia to the Caucasus.',
    citation: PAPER.SkourtaniotiCell2020,
  },
  {
    ...SITE.ebla, id: 'adna-etm012', sampleId: 'ETM012', aadrId: 'ETM012',
    year: -2520, dateLabel: '2570–2470 BCE', sex: 'M',
    yHaplogroup: 'J1a2a1a2d2b (J-Z1853)', yBranchId: 'y-J1', mtHaplogroup: 'T2c1+146', mtBranchId: 'mt-T',
    ancestrySummary: 'He lived at Ebla close to the age of its royal archives. By then, northern Levantine cities shared ancestry with both the Zagros and the southern Levant.',
    citation: PAPER.SkourtaniotiCell2020,
  },
  {
    ...SITE.megiddo, id: 'adna-i4521', sampleId: 'I4521', aadrId: 'I4521',
    year: -2244, dateLabel: '2340–2150 BCE', sex: 'M',
    yHaplogroup: 'J2b1 (J-M205)', yBranchId: 'y-J2', mtHaplogroup: 'H20a', mtBranchId: 'mt-H',
    ancestrySummary: 'An Intermediate Bronze Age man, buried before Megiddo’s great Canaanite palaces. His J2b line was also present in Yehud and Sidon in later centuries.',
    citation: PAPER.AgranatTamirWaldmanCell2020,
  },
  {
    ...SITE.megiddo, id: 'adna-i10093', sampleId: 'I10093', aadrId: 'I10093',
    year: -1800, dateLabel: '1900–1700 BCE', sex: 'M',
    yHaplogroup: 'J1a2a1a2d2b (J-Z2324)', yBranchId: 'y-J1', mtHaplogroup: 'N1b1', mtBranchId: 'mt-N',
    ancestrySummary: 'A Canaanite of Megiddo. People related to him contributed at least half of the ancestry of many groups today, both Jewish communities and Arabic-speaking peoples of the Levant.',
    citation: PAPER.AgranatTamirWaldmanCell2020,
  },
  {
    ...SITE.megiddo, id: 'adna-i10100', sampleId: 'I10100', aadrId: 'I10100',
    year: -1598, dateLabel: '1690–1530 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'T2', mtBranchId: 'mt-T',
    ancestrySummary: 'Her genome has extra ancestry from the Caucasus or Zagros. It shows that people from the north were still arriving in Canaanite cities in the Bronze Age.',
    citation: PAPER.AgranatTamirWaldmanCell2020,
  },
  {
    ...SITE.megiddoia, id: 'adna-i4517', sampleId: 'I4517', aadrId: 'I4517',
    year: -1001, dateLabel: '1110–923 BCE', sex: 'M',
    yHaplogroup: 'J1a2a1a2d2b2b2 (J-Y3081)', yBranchId: 'y-J1', mtHaplogroup: 'K1a', mtBranchId: 'mt-K',
    ancestrySummary: 'An Iron Age man of Megiddo. His ancestry stays close to that of Bronze Age Canaanites, so the change of era here was not a change of population.',
    citation: PAPER.AgranatTamirWaldmanCell2020,
  },
  {
    ...SITE.sidon, id: 'adna-sidon-ers1790733', sampleId: 'Sidon ERS1790733', aadrId: 'ERS1790733',
    year: -1825, dateLabel: '1950–1690 BCE', sex: 'M',
    yHaplogroup: 'J1a2a1a2d2b (J-Z2331)', yBranchId: 'y-J1', mtHaplogroup: 'N1a3a', mtBranchId: 'mt-N',
    ancestrySummary: 'A Canaanite man with J1. The five Sidon genomes are about half local Neolithic Levantine and half related to Chalcolithic Iran.',
    citation: PAPER.HaberAJHG2017, aadrFlag: 'questionable',
  },
  {
    ...SITE.sidon, id: 'adna-sidon-ers1790732', sampleId: 'Sidon ERS1790732', aadrId: 'ERS1790732',
    year: -1700, dateLabel: '1800–1600 BCE', sex: 'M',
    yHaplogroup: 'J2b (J-Z534)', yBranchId: 'y-J2', mtHaplogroup: 'HV1b1', mtBranchId: 'mt-HV',
    ancestrySummary: 'A second Canaanite man, with J2. J1 and J2 are still the most common paternal lines among Lebanese men.',
    citation: PAPER.HaberAJHG2017, aadrFlag: 'questionable',
  },
  {
    ...SITE.sidon, id: 'adna-sidon-ers1790730', sampleId: 'Sidon ERS1790730', aadrId: 'ERS1790730',
    year: -1700, dateLabel: '1800–1600 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'K1a2', mtBranchId: 'mt-K',
    ancestrySummary: 'A Canaanite woman. The study estimated that present-day Lebanese derive most of their ancestry from people like her.',
    citation: PAPER.HaberAJHG2017,
  },
  {
    ...SITE.yehud, id: 'adna-i7003', sampleId: 'I7003', aadrId: 'I7003',
    year: -1775, dateLabel: '2000–1550 BCE', sex: 'M',
    yHaplogroup: 'J2b1 (J-M205)', yBranchId: 'y-J2', mtHaplogroup: 'N1b1a2', mtBranchId: 'mt-N',
    ancestrySummary: 'A Canaanite man from the coastal plain. Bronze Age sites from Hazor to Baqʿah share very similar ancestry.',
    citation: PAPER.AgranatTamirWaldmanCell2020,
  },
  {
    ...SITE.hazor, id: 'adna-i3965', sampleId: 'I3965', aadrId: 'I3965',
    year: -1700, dateLabel: '1800–1600 BCE', sex: 'M',
    yHaplogroup: 'J1a2a1a2d2b2b2 (J-Z27681)', yBranchId: 'y-J1', mtHaplogroup: 'HV1b3', mtBranchId: 'mt-HV',
    ancestrySummary: 'From the largest Canaanite city of the southern Levant. His J1 branch is the one that later became frequent across the Levant and Arabia.',
    citation: PAPER.AgranatTamirWaldmanCell2020,
  },
  {
    ...SITE.hazor, id: 'adna-i3966', sampleId: 'I3966', aadrId: 'I3966',
    year: -1700, dateLabel: '1800–1600 BCE', sex: 'M',
    yHaplogroup: 'E1b1b1b2a1a1a1a1f (E-Y6720)', yBranchId: 'y-E1b1b', mtHaplogroup: 'R0a2', mtBranchId: 'mt-R',
    ancestrySummary: 'He carried E1b1b1b2, the same paternal branch as the Natufians 9,000 years earlier, so some local male lines lasted through every change of era.',
    citation: PAPER.AgranatTamirWaldmanCell2020,
  },
  {
    ...SITE.alalakh, id: 'adna-ala120', sampleId: 'ALA120', aadrId: 'ALA120',
    year: -1600, dateLabel: '2000–1200 BCE', sex: 'M',
    yHaplogroup: 'J2a1a1a2b2a3b1a1b (J-Y17946)', yBranchId: 'y-J2', mtHaplogroup: 'H92', mtBranchId: 'mt-H',
    ancestrySummary: 'A resident of a kingdom between Mesopotamia, Anatolia, and the sea. Most people at Alalakh had shared northern Levantine ancestry.',
    citation: PAPER.IngmanStockhammerPLoS2021,
  },
  {
    ...SITE.alalakh, id: 'adna-ala019-lady-in-the-well', sampleId: 'ALA019 (Lady in the Well)', aadrId: 'ALA019',
    year: -1564, dateLabel: '1620–1510 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'H2a3', mtBranchId: 'mt-H',
    ancestrySummary: 'Her body was found at the bottom of a well with healed injuries. Her ancestry matches Bronze Age Central Asia, more than 2,000 km away.',
    citation: PAPER.SkourtaniotiCell2020,
  },
  {
    ...SITE.ashkba, id: 'adna-ash034', sampleId: 'ASH034', aadrId: 'ASH034',
    year: -1600, dateLabel: '1700–1500 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'U3b1a', mtBranchId: 'mt-U',
    ancestrySummary: 'She lived at Ashkelon before the Philistines. Her ancestry is that of other Bronze Age Canaanites.',
    citation: PAPER.FeldmanScienceAdvances2019,
  },
  {
    ...SITE.baqah, id: 'adna-i3706', sampleId: 'I3706', aadrId: 'I3706',
    year: -1354, dateLabel: '1420–1280 BCE', sex: 'M',
    yHaplogroup: 'J1a2a1a2d2b2b2 (J-Y3442)', yBranchId: 'y-J1', mtHaplogroup: 'L0f2b', mtBranchId: 'mt-L0',
    ancestrySummary: 'A man from east of the Jordan River with J1 and an L0f maternal line. L0f comes from East Africa and hints at contact along the Nile and Red Sea.',
    citation: PAPER.AgranatTamirWaldmanCell2020,
  },
  {
    ...SITE.ashkia, id: 'adna-ash067', sampleId: 'ASH067', aadrId: 'ASH067',
    year: -1256, dateLabel: '1380–1130 BCE', sex: 'M',
    yHaplogroup: 'R1b1a1b (R-M269)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'H92', mtBranchId: 'mt-H',
    ancestrySummary: 'An infant buried under a house floor soon after the Philistines arrived. The R1b line and part of the ancestry come from southern Europe, most likely the Aegean region.',
    citation: PAPER.FeldmanScienceAdvances2019,
  },
  {
    ...SITE.ashkia, id: 'adna-ash068', sampleId: 'ASH068', aadrId: 'ASH068',
    year: -1217, dateLabel: '1370–1120 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'T1a1', mtBranchId: 'mt-T',
    ancestrySummary: 'Another infant of the first Philistine generations, with a large European-related share of ancestry.',
    citation: PAPER.FeldmanScienceAdvances2019,
  },
  {
    ...SITE.ashkia, id: 'adna-ash008', sampleId: 'ASH008', aadrId: 'ASH008',
    year: -1145, dateLabel: '1260–1020 BCE', sex: 'M',
    yHaplogroup: 'J1a2a1a2d2b2b2 (J-Y2919)', yBranchId: 'y-J1', mtHaplogroup: 'H2c', mtBranchId: 'mt-H',
    ancestrySummary: 'From Ashkelon’s Iron Age cemetery. Within about two centuries, mixing with local people had almost erased the European-related signal.',
    citation: PAPER.FeldmanScienceAdvances2019,
  },
  {
    ...SITE.abel, id: 'adna-i2201', sampleId: 'I2201', aadrId: 'I2201',
    year: -939, dateLabel: '1010–836 BCE', sex: 'M',
    yHaplogroup: 'T1a1a1b2b2b1a1a2 (T-CTS6280)', yBranchId: 'y-T1a', mtHaplogroup: 'X2', mtBranchId: 'mt-X2',
    ancestrySummary: 'An Iron Age man from a town on the border between Israel, Aram, and Phoenicia. His T1a line had been present in Galilee since the Chalcolithic.',
    citation: PAPER.AgranatTamirWaldmanCell2020, aadrFlag: 'questionable',
  },
  {
    ...SITE.hasanlu, id: 'adna-i4353', sampleId: 'I4353', aadrId: 'I4353',
    year: -961, dateLabel: '1050–900 BCE', sex: 'M',
    yHaplogroup: 'J2a1a1b1a1a (J-PF5252)', yBranchId: 'y-J2', mtHaplogroup: 'HV1a\'b\'c', mtBranchId: 'mt-HV',
    ancestrySummary: 'He lived at the citadel of Hasanlu before its destruction by fire around 800 BCE.',
    citation: PAPER.LazaridisAlpaslanRoodenbergScience2022,
  },
  {
    ...SITE.abusir, id: 'adna-jk2134', sampleId: 'JK2134', aadrId: 'JK2134',
    year: -659, dateLabel: '787–546 BCE', sex: 'M',
    yHaplogroup: 'J1a2a1a2d2b (J-Z2331)', yBranchId: 'y-J1', mtHaplogroup: 'J1d', mtBranchId: 'mt-J',
    ancestrySummary: 'One of the first three genome-wide datasets from Egyptian mummies. They are closest to ancient people of the Levant and Anatolia, with less sub-Saharan ancestry than Egyptians today.',
    citation: PAPER.ScheunemannNatureCommunications2017, aadrFlag: 'critical',
  },
  {
    ...SITE.abusir, id: 'adna-jk2911', sampleId: 'JK2911', aadrId: 'JK2911',
    year: -652, dateLabel: '779–544 BCE', sex: 'M',
    yHaplogroup: 'J2b1 (J-M205)', yBranchId: 'y-J2', mtHaplogroup: 'M1a1', mtBranchId: 'mt-M',
    ancestrySummary: 'A second mummy from the same cemetery, with the M1 maternal line that is also found at Taforalt and in the Horn of Africa.',
    citation: PAPER.ScheunemannNatureCommunications2017,
  },
  {
    ...SITE.qornet, id: 'adna-qed-2', sampleId: 'QED-2', aadrId: 'QED-2',
    year: 340, dateLabel: '250–416 CE', sex: 'M',
    yHaplogroup: 'T1a1a1b2b2b1a1a1 (T-CTS9882)', yBranchId: 'y-T1a', mtHaplogroup: 'T1', mtBranchId: 'mt-T',
    ancestrySummary: 'A Roman-era villager of Mount Lebanon. Local ancestry continued from the Bronze Age, with an added component that arrived after 1000 BCE.',
    citation: PAPER.HaberAJHG2018,
  },
  {
    ...SITE.qarassa, id: 'adna-syr005', sampleId: 'syr005', aadrId: 'syr005',
    year: 717, dateLabel: '666–768 CE', sex: 'M',
    yHaplogroup: 'J1a2a1a2d2b2b2c4d (J-Y4348)', yBranchId: 'y-J1', mtHaplogroup: 'J2a2a1a1', mtBranchId: 'mt-J',
    ancestrySummary: 'Buried in early Muslim fashion in the Umayyad period. The genome resembles those of Bedouins and Saudis today more than those of the site’s earlier residents.',
    citation: PAPER.SrigyanValdioseraCommBio2022, aadrFlag: 'questionable',
  },
  {
    ...SITE.sidoncru, id: 'adna-si-41', sampleId: 'SI-41', aadrId: 'SI-41',
    year: 1240, dateLabel: '1184–1273 CE', sex: 'M',
    yHaplogroup: 'R1b1a1b1a1a2a (R-DF27)', yBranchId: 'y-R1b-DF27', mtHaplogroup: 'HV0a', mtBranchId: 'mt-HV',
    ancestrySummary: 'A western European buried with other crusaders in the 1200s. His R-DF27 line is most frequent in Iberia.',
    citation: PAPER.HaberAJHG2018,
  },
  {
    ...SITE.sidoncru, id: 'adna-si-42', sampleId: 'SI-42', aadrId: 'SI-42',
    year: 1225, dateLabel: '1159–1283 CE', sex: 'M',
    yHaplogroup: 'T1a2 (T-FGC23008)', yBranchId: 'y-T1a', mtHaplogroup: 'J1b1a1', mtBranchId: 'mt-J',
    ancestrySummary: 'A local Near Easterner who was buried in the same pit, probably on the crusader side. The crusaders left almost no trace in present-day Lebanese.',
    citation: PAPER.HaberAJHG2018,
  },
  {
    ...SITE.zlaty, id: 'adna-zlaty-kun', sampleId: 'Zlatý kůň', aadrId: 'ZKU002',
    year: -43050, dateLabel: 'More than 45,000 years ago', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'N', mtBranchId: 'mt-N',
    ancestrySummary: 'One of the oldest modern human genomes from Europe. Her group left no detectable descendants, and long Neanderthal segments show that the mixing happened not long before she lived.',
    citation: PAPER.PrueferNatureEcologyEvolution2021, aadrFlag: 'questionable',
  },
  {
    ...SITE.bacho, id: 'adna-bacho-kiro-f6-620', sampleId: 'Bacho Kiro F6-620', aadrId: 'BachoKiro_F6_620',
    year: -41156, dateLabel: '42,000–40,600 BCE', sex: 'M',
    yHaplogroup: 'F (F-M89)', yBranchId: 'y-F', mtHaplogroup: 'M', mtBranchId: 'mt-M',
    ancestrySummary: 'He had a Neanderthal ancestor only a few generations back. His group is more closely related to later East Asians than to later Europeans.',
    citation: PAPER.HajdinjakNature2021, haplogroupFromPaper: true,
  },
  {
    ...SITE.oase, id: 'adna-oase-1', sampleId: 'Oase 1', aadrId: 'Oase1',
    year: -38032, dateLabel: '40,000–35,800 BCE', sex: 'M',
    yHaplogroup: 'F', yBranchId: 'y-F', mtHaplogroup: 'N', mtBranchId: 'mt-N',
    ancestrySummary: 'Neanderthals contributed 6–9% of his genome, more than in any other modern human. One Neanderthal ancestor lived only four to six generations before him.',
    citation: PAPER.fuEtAl2015Nature, haplogroupFromPaper: true,
  },
  {
    ...SITE.kostenki, id: 'adna-kostenki-14', sampleId: 'Kostenki 14', aadrId: 'Kostenki14',
    year: -36102, dateLabel: '37,400–34,700 BCE', sex: 'M',
    yHaplogroup: 'C1b (C-K281)', yBranchId: 'y-C', mtHaplogroup: 'U2', mtBranchId: 'mt-U',
    ancestrySummary: 'His genome already combines the main ancestries of later Upper Paleolithic Europeans, so they were in place 38,000 years ago.',
    citation: PAPER.OrlandoScience2014, aadrFlag: 'questionable',
  },
  {
    ...SITE.goyet, id: 'adna-goyet-q116-1', sampleId: 'Goyet Q116-1', aadrId: 'GoyetQ116-1',
    year: -33258, dateLabel: '33,700–32,800 BCE', sex: 'M',
    yHaplogroup: 'C1a', yBranchId: 'y-C', mtHaplogroup: 'M', mtBranchId: 'mt-M',
    ancestrySummary: 'An Aurignacian man. His ancestry vanished during the Gravettian, then returned with the Magdalenians after the Ice Age. The maternal line M is almost absent from Europe today.',
    citation: PAPER.FuNature2016, haplogroupFromPaper: true,
  },
  {
    ...SITE.bacho2, id: 'adna-bacho-kiro-bk-1653', sampleId: 'Bacho Kiro BK-1653', aadrId: 'BachoKiro_BK1653',
    year: -32998, dateLabel: '33,300–32,700 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'U8', mtBranchId: 'mt-U',
    ancestrySummary: 'She lived 10,000 years after the first people at the cave and belonged to a different population, close to the ancestors of later Europeans.',
    citation: PAPER.HajdinjakNature2021, haplogroupFromPaper: true, aadrFlag: 'questionable',
  },
  {
    ...SITE.sunghir, id: 'adna-sunghir-2', sampleId: 'Sunghir 2', aadrId: 'Sunghir2',
    year: -32679, dateLabel: '33,800–31,500 BCE', sex: 'M',
    yHaplogroup: 'C1a2 (C-Y37020)', yBranchId: 'y-C', mtHaplogroup: 'U2', mtBranchId: 'mt-U',
    ancestrySummary: 'A boy buried with thousands of mammoth-ivory beads. The Sunghir group were not close relatives, so these hunters avoided inbreeding by marrying across a wide network.',
    citation: PAPER.SikoraScience2017,
  },
  {
    ...SITE.vestonice, id: 'adna-dlv005', sampleId: 'DLV005', aadrId: 'DLV005',
    year: -29065, dateLabel: '29,200–28,900 BCE', sex: 'M',
    yHaplogroup: 'IJ', yBranchId: 'y-IJ', mtHaplogroup: 'U5', mtBranchId: 'mt-U5',
    ancestrySummary: 'From the mammoth hunters who made the Venus of Dolní Věstonice. The Věstonice group spread across central and southern Europe and then disappeared at the peak of the Ice Age.',
    citation: PAPER.PosthYuNature2023,
  },
  {
    ...SITE.miron, id: 'adna-el-miron-red-lady', sampleId: 'El Mirón (Red Lady)', aadrId: 'ElMiron',
    year: -16825, dateLabel: '16,900–16,700 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'U5b', mtBranchId: 'mt-U5',
    ancestrySummary: 'A woman buried with red ochre. She carries ancestry like that of Goyet Q116-1, about 16,000 years after him, which shows that it survived the Ice Age in the southwest.',
    citation: PAPER.FuNature2016,
  },
  {
    ...SITE.villabruna, id: 'adna-villabruna', sampleId: 'Villabruna', aadrId: 'Villabruna',
    year: -12071, dateLabel: '12,300–11,900 BCE', sex: 'M',
    yHaplogroup: 'R1b (R-L754)', yBranchId: 'y-R1b', mtHaplogroup: 'U5b2b', mtBranchId: 'mt-U5',
    ancestrySummary: 'His type of ancestry replaced most earlier hunter-gatherers in Europe as the climate warmed. His R1b is a side branch and not the ancestor of the R-M269 in Europe today.',
    citation: PAPER.FuNature2016, haplogroupFromPaper: true,
  },
  {
    ...SITE.bichon, id: 'adna-bichon', sampleId: 'Bichon', aadrId: 'Bichon',
    year: -11748, dateLabel: '11,800–11,600 BCE', sex: 'M',
    yHaplogroup: 'I2a1a1 (I-CTS595)', yBranchId: 'y-I2a', mtHaplogroup: 'U5b1h', mtBranchId: 'mt-U5',
    ancestrySummary: 'A young hunter found with the skeleton of a brown bear and a flint point in its spine. He carried I2a and U5b, the typical lines of western hunter-gatherers.',
    citation: PAPER.JonesNatureCommunications2015,
  },
  {
    ...SITE.cheddar, id: 'adna-cheddar-man', sampleId: 'Cheddar Man', aadrId: 'I6767',
    year: -8330, dateLabel: '8610–7970 BCE', sex: 'M',
    yHaplogroup: 'I2a1b2 (I-S2555)', yBranchId: 'y-I2a', mtHaplogroup: 'U5b1+16189+@16192', mtBranchId: 'mt-U5',
    ancestrySummary: 'Britain’s oldest nearly complete skeleton. DNA predicts blue or green eyes and dark to black skin.',
    citation: PAPER.BraceDiekmannNatureEcologyEvolution2019,
  },
  {
    ...SITE.loschbour, id: 'adna-loschbour', sampleId: 'Loschbour', aadrId: 'Loschbour',
    year: -6075, dateLabel: '6220–5990 BCE', sex: 'M',
    yHaplogroup: 'I2a1a2 (I-M423)', yBranchId: 'y-I2a', mtHaplogroup: 'U5b1a', mtBranchId: 'mt-U5',
    ancestrySummary: 'A reference genome for western hunter-gatherers, one of the three main ancestries of present-day Europeans.',
    citation: PAPER.LazaridisNature2014, haplogroupFromPaper: true,
  },
  {
    ...SITE.karelia, id: 'adna-karelia-i0061', sampleId: 'Karelia (I0061)', aadrId: 'I0061',
    year: -6500, dateLabel: '7050–5950 BCE', sex: 'M',
    yHaplogroup: 'R1a', yBranchId: 'y-R1a', mtHaplogroup: 'C1', mtBranchId: 'mt-C1',
    ancestrySummary: 'An eastern hunter-gatherer. He pairs an early R1a line with maternal C1, a haplogroup otherwise found in Asia and the Americas.',
    citation: PAPER.MathiesonNature2015,
  },
  {
    ...SITE.brana, id: 'adna-la-brana-1', sampleId: 'La Braña 1', aadrId: null,
    year: -5908, dateLabel: 'c. 5900 BCE', sex: 'M',
    yHaplogroup: 'C1a2 (C-V20)', yBranchId: 'y-C', mtHaplogroup: 'U5b2c1', mtBranchId: 'mt-U5',
    ancestrySummary: 'The first genome of a Mesolithic European. He had dark skin and blue eyes, a combination that is rare today. His brother was buried in the same cave.',
    citation: PAPER.olaldeEtAl2014Nature, haplogroupFromPaper: true,
  },
  {
    ...SITE.motala, id: 'adna-motala-i0017', sampleId: 'Motala I0017', aadrId: 'I0017',
    year: -5674, dateLabel: '5720–5630 BCE', sex: 'M',
    yHaplogroup: 'I2a1a2 (I-M423)', yBranchId: 'y-I2a', mtHaplogroup: 'U2e1', mtBranchId: 'mt-U',
    ancestrySummary: 'Scandinavian hunter-gatherers mixed western and eastern hunter-gatherer ancestry. Skulls at this site had been mounted on wooden stakes.',
    citation: PAPER.MathiesonNature2015,
  },
  {
    ...SITE.chaves, id: 'adna-cha001', sampleId: 'CHA001', aadrId: 'CHA001',
    year: -5177, dateLabel: '5310–5050 BCE', sex: 'M',
    yHaplogroup: 'I2a1a2 (I-L161)', yBranchId: 'y-I2a', mtHaplogroup: 'HV0+195', mtBranchId: 'mt-HV',
    ancestrySummary: 'One of the first farmers of Iberia. The ancestry came along the Mediterranean coast from Anatolia, but his I2a line came from local hunter-gatherers.',
    citation: PAPER.VillalbaMoucoCurrentBiology2019,
  },
  {
    ...SITE.trocs, id: 'adna-i0413', sampleId: 'I0413', aadrId: 'I0413',
    year: -5193, dateLabel: '5300–5060 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'V', mtBranchId: 'mt-V',
    ancestrySummary: 'From a cave high in the Pyrenees that early farmers used. Most of her ancestry came from Anatolian farmers, and V is still found across Iberia.',
    citation: PAPER.MathiesonNature2015,
  },
  {
    ...SITE.ajvide, id: 'adna-ajvide-52', sampleId: 'Ajvide 52', aadrId: 'Ajvide52',
    year: -2750, dateLabel: '2900–2600 BCE', sex: 'M',
    yHaplogroup: 'I2 (I-P37)', yBranchId: 'y-IJ', mtHaplogroup: 'V', mtBranchId: 'mt-V',
    ancestrySummary: 'A seal hunter of the Baltic. His people descended mostly from hunter-gatherers and lived near farming communities for centuries.',
    citation: PAPER.SkoglundScience2014,
  },
  {
    ...SITE.halberstadt, id: 'adna-i2014', sampleId: 'I2014', aadrId: 'I2014',
    year: -4996, dateLabel: '5200–4850 BCE', sex: 'M',
    yHaplogroup: 'G (G-P287)', yBranchId: 'y-F', mtHaplogroup: 'N1a1a1a3', mtBranchId: 'mt-N',
    ancestrySummary: 'A farmer of the first villages in central Europe. N1a was common among them and is very rare in Europe today.',
    citation: PAPER.LipsonNature2017,
  },
  {
    ...SITE.varna, id: 'adna-ani159', sampleId: 'ANI159', aadrId: 'ANI159-ANI181',
    year: -4616, dateLabel: '4710–4510 BCE', sex: 'M',
    yHaplogroup: 'G2a2b2b2 (G-PH488)', yBranchId: 'y-G2a', mtHaplogroup: 'T2b2b', mtBranchId: 'mt-T',
    ancestrySummary: 'From the cemetery with the oldest known worked gold treasure. Most people here descended from Anatolian farmers, and a few already had steppe ancestry.',
    citation: PAPER.MathiesonNature2018,
  },
  {
    ...SITE.iceman, id: 'adna-otzi', sampleId: 'Ötzi', aadrId: 'iceman',
    year: -3245, dateLabel: '3370–3100 BCE', sex: 'M',
    yHaplogroup: 'G2a (G-L91)', yBranchId: 'y-G2a', mtHaplogroup: 'K1f', mtBranchId: 'mt-K',
    ancestrySummary: 'About 90% of his ancestry came from Anatolian farmers, an unusually high share. His maternal line, K1f, has never been found in a living person.',
    citation: PAPER.WangKrauseCellGenomics2023, haplogroupFromPaper: true,
  },
  {
    ...SITE.newgrange, id: 'adna-newgrange-ng10', sampleId: 'Newgrange NG10', aadrId: 'NG10',
    year: -3201, dateLabel: '3340–3030 BCE', sex: 'M',
    yHaplogroup: 'I2a1b1a1a1 (I-Y3709)', yBranchId: 'y-I2a', mtHaplogroup: 'U5b1+16189+16192', mtBranchId: 'mt-U5',
    ancestrySummary: 'He was buried in the most elaborate chamber, and his parents were first-degree relatives. Such unions are known from royal dynasties, which suggests a ruling elite.',
    citation: PAPER.CassidyNature2020,
  },
  {
    ...SITE.valencina, id: 'adna-vlba016', sampleId: 'VLBA016', aadrId: 'VLBA016',
    year: -2800, dateLabel: '3300–2300 BCE', sex: 'M',
    yHaplogroup: 'I2a1a2 (I-L161)', yBranchId: 'y-I2a', mtHaplogroup: 'Not determined (low coverage)', mtBranchId: 'mt-MRCA',
    ancestrySummary: 'From a megasite of ivory, gold, and amber. Before 2500 BCE, men in Iberia carried mostly I2a and G2a lines, with no steppe ancestry.',
    citation: PAPER.VillalbaMoucoSciAdv2021, haplogroupFromPaper: true,
  },
  {
    ...SITE.yeseras, id: 'adna-i4246', sampleId: 'I4246', aadrId: 'I4246',
    year: -2259, dateLabel: '2400–2150 BCE', sex: 'M',
    yHaplogroup: 'E1b1b1a (E-V1039)', yBranchId: 'y-E1b1b', mtHaplogroup: 'M1a1b1', mtBranchId: 'mt-M',
    ancestrySummary: 'A man with North African ancestry in Copper Age Madrid. He shows contact across the Strait of Gibraltar long before the historical period.',
    citation: PAPER.OlaldeScience2019,
  },
  {
    ...SITE.isbister, id: 'adna-i2630', sampleId: 'I2630', aadrId: 'I2630',
    year: -2521, dateLabel: '2620–2460 BCE', sex: 'M',
    yHaplogroup: 'I2a1a2 (I-L161)', yBranchId: 'y-I2a', mtHaplogroup: 'K1a4', mtBranchId: 'mt-K',
    ancestrySummary: 'From the Tomb of the Eagles. Neolithic Britons descended from Mediterranean farmers, and Beaker-period migrants later replaced about 90% of their ancestry.',
    citation: PAPER.OlaldeNature2018,
  },
  {
    ...SITE.esperstedt, id: 'adna-i0104', sampleId: 'I0104', aadrId: 'I0104',
    year: -2408, dateLabel: '2560–2290 BCE', sex: 'M',
    yHaplogroup: 'R1a1a1 (R-M417)', yBranchId: 'y-R1a', mtHaplogroup: 'U4b1a1a1', mtBranchId: 'mt-U',
    ancestrySummary: 'Corded Ware people had about 75% steppe ancestry, the first strong proof of a mass migration from the steppe into central Europe.',
    citation: PAPER.MathiesonNature2015,
  },
  {
    ...SITE.amesbury, id: 'adna-amesbury-archer', sampleId: 'Amesbury Archer', aadrId: 'I14200',
    year: -2378, dateLabel: '2470–2240 BCE', sex: 'M',
    yHaplogroup: 'R1b1a1b1a1a2b1 (R-SK2111)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'K1b1a', mtBranchId: 'mt-K',
    ancestrySummary: 'The richest Beaker burial in Britain. Isotopes in his teeth show that he grew up near the Alps.',
    citation: PAPER.PattersonNature2021, aadrFlag: 'critical',
  },
  {
    ...SITE.humanejos, id: 'adna-i6539', sampleId: 'I6539', aadrId: 'I6539',
    year: -2250, dateLabel: '2500–2000 BCE', sex: 'M',
    yHaplogroup: 'R1b1a1b1a1a2 (R-P312)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'T2b3+151', mtBranchId: 'mt-T',
    ancestrySummary: 'A Beaker man with steppe ancestry, buried at a site where others had none. Newcomers and local people lived side by side.',
    citation: PAPER.OlaldeNature2018,
  },
  {
    ...SITE.crete, id: 'adna-minoan-i0070', sampleId: 'Minoan I0070', aadrId: 'I0070',
    year: -2050, dateLabel: '2400–1700 BCE', sex: 'M',
    yHaplogroup: 'J2a1a1a2b1b (J-Y151557)', yBranchId: 'y-J2', mtHaplogroup: 'H13a1a', mtBranchId: 'mt-H',
    ancestrySummary: 'Minoans took at least three quarters of their ancestry from the first farmers of the Aegean, plus a share related to the Caucasus and Iran.',
    citation: PAPER.LazaridisNature2017,
  },
  {
    ...SITE.bastida, id: 'adna-bas024', sampleId: 'BAS024', aadrId: 'BAS024',
    year: -2079, dateLabel: '2190–1980 BCE', sex: 'M',
    yHaplogroup: 'R1b1a1b1a1a2 (R-P312)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'K1a+195', mtBranchId: 'mt-K',
    ancestrySummary: 'From the fortified El Argar town. Almost every man of this culture carried R1b-P312, the parent of R-DF27, after steppe-derived lines had replaced local ones.',
    citation: PAPER.VillalbaMoucoSciAdv2021,
  },
  {
    ...SITE.betxi, id: 'adna-i3997', sampleId: 'I3997', aadrId: 'I3997',
    year: -1692, dateLabel: '1870–1540 BCE', sex: 'M',
    yHaplogroup: 'R1b1a1b1a1a2a (R-Z195)', yBranchId: 'y-R1b-DF27', mtHaplogroup: 'K1a2b', mtBranchId: 'mt-K',
    ancestrySummary: 'He carries R-Z195, a branch of R-DF27. By 2000 BCE, nearly all of Iberia’s earlier male lines had been replaced, along with about 40% of its overall ancestry.',
    citation: PAPER.OlaldeScience2019, aadrFlag: 'questionable',
  },
  {
    ...SITE.pylos, id: 'adna-i19364', sampleId: 'I19364', aadrId: 'I19364',
    year: -1135, dateLabel: '1200–1070 BCE', sex: 'M',
    yHaplogroup: 'R1b1a1b (R-M269)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'X', mtBranchId: 'mt-N',
    ancestrySummary: 'A Mycenaean from the palace of Pylos. Mycenaeans were close to Minoans, with an added share of steppe ancestry of about 10%.',
    citation: PAPER.LazaridisAlpaslanRoodenbergScience2022,
  },
  {
    ...SITE.pylos, id: 'adna-i13510', sampleId: 'I13510', aadrId: 'I13510',
    year: -1328, dateLabel: '1360–1290 BCE', sex: 'M',
    yHaplogroup: 'G (G-P287)', yBranchId: 'y-F', mtHaplogroup: 'H7', mtBranchId: 'mt-H',
    ancestrySummary: 'He lived at the same palace. Pylos shows no difference in steppe ancestry between elite and ordinary burials.',
    citation: PAPER.LazaridisAlpaslanRoodenbergScience2022,
  },
  {
    ...SITE.tollense, id: 'adna-wez15', sampleId: 'WEZ15', aadrId: 'WEZ15',
    year: -1250, dateLabel: '1300–1200 BCE', sex: 'M',
    yHaplogroup: 'I2a1b1a1b1a1a (I-Y3672)', yBranchId: 'y-I2a', mtHaplogroup: 'U2e1a1', mtBranchId: 'mt-U',
    ancestrySummary: 'A fighter from Europe’s oldest known large battlefield. The warriors look like one northern European population, and few of them could digest milk as adults.',
    citation: PAPER.WegmannCurBio2020,
  },
  {
    ...SITE.aritges, id: 'adna-efa006', sampleId: 'EFA006', aadrId: 'EFA006',
    year: -1100, dateLabel: '1200–1000 BCE', sex: 'M',
    yHaplogroup: 'R1b1a1b1a1a2 (R-P312)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'K1a4a1', mtBranchId: 'mt-K',
    ancestrySummary: 'From a Bronze Age burial cave on Menorca. Steppe-derived R1b lines had reached the Balearic Islands by this time.',
    citation: PAPER.VillalbaMoucoSciAdv2021,
  },
  {
    ...SITE.lovosice, id: 'adna-da111', sampleId: 'DA111', aadrId: 'DA111',
    year: -802, dateLabel: '909–592 BCE', sex: 'M',
    yHaplogroup: 'R1b1a1b1a1a2b1 (R-S14469)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'H6a1a', mtBranchId: 'mt-H',
    ancestrySummary: 'A man of early Iron Age Bohemia, in the culture linked to the first Celtic elites.',
    citation: PAPER.DamgaardNature2018,
  },
  {
    ...SITE.angorrilla, id: 'adna-i12171', sampleId: 'I12171', aadrId: 'I12171',
    year: -658, dateLabel: '779–549 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'J1c1b', mtBranchId: 'mt-J',
    ancestrySummary: 'She lived in the orbit of Tartessos, where local people traded with Phoenician colonies for silver.',
    citation: PAPER.PattersonNature2021,
  },
  {
    ...SITE.etruscan, id: 'adna-cam001', sampleId: 'CAM001', aadrId: 'CAM001',
    year: -647, dateLabel: '775–544 BCE', sex: 'M',
    yHaplogroup: 'R1b1a1b1a1a2 (R-P312)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'H1at1', mtBranchId: 'mt-H',
    ancestrySummary: 'Etruscans had the same ancestry as their Italic neighbors, even though their language was not Indo-European. The data don’t support a recent migration from Anatolia.',
    citation: PAPER.PosthScienceAdvances2021,
  },
  {
    ...SITE.hoya, id: 'adna-i3759', sampleId: 'I3759', aadrId: 'I3759',
    year: -272, dateLabel: '361–173 BCE', sex: 'M',
    yHaplogroup: 'I2a1a1a1 (I-Z2049)', yBranchId: 'y-I2a', mtHaplogroup: 'H1', mtBranchId: 'mt-H',
    ancestrySummary: 'A man of a walled Iron Age town. Iberians and Celtiberians had more northern or central European ancestry than Bronze Age Iberians.',
    citation: PAPER.OlaldeScience2019,
  },
  {
    ...SITE.ibiza, id: 'adna-ms10614', sampleId: 'MS10614', aadrId: 'MS10614',
    year: -267, dateLabel: '368–165 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'T2b', mtBranchId: 'mt-T',
    ancestrySummary: 'The first genome from Punic Ibiza. The study found that present-day islanders don’t descend mainly from these settlers.',
    citation: PAPER.ZallouaScientificReports2018,
  },
  {
    ...SITE.empuries, id: 'adna-i8208', sampleId: 'I8208', aadrId: 'I8208',
    year: -276, dateLabel: '376–201 BCE', sex: 'M',
    yHaplogroup: 'J2a1a1a2b2 (J-Z1847)', yBranchId: 'y-J2', mtHaplogroup: 'H33', mtBranchId: 'mt-H',
    ancestrySummary: 'One of the Greek colonists. The town’s residents fall into two groups, one like people of the Aegean and one like local Iberians.',
    citation: PAPER.OlaldeScience2019,
  },
  {
    ...SITE.empuries, id: 'adna-i8206', sampleId: 'I8206', aadrId: 'I8206',
    year: -153, dateLabel: '340–57 BCE', sex: 'M',
    yHaplogroup: 'R1b1a1b1a1a2 (R-P312)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'H7a1', mtBranchId: 'mt-H',
    ancestrySummary: 'He belongs to the second group at Empúries, with local Iberian ancestry and R1b.',
    citation: PAPER.OlaldeScience2019,
  },
  {
    ...SITE.isolasacra, id: 'adna-r39', sampleId: 'R39', aadrId: 'R39',
    year: 152, dateLabel: '81–210 CE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'J2b1c1', mtBranchId: 'mt-J',
    ancestrySummary: 'She was buried beside Rome’s harbor. In the Imperial period, the ancestry of the city shifted strongly toward the eastern Mediterranean.',
    citation: PAPER.AntonioGaoMootsScience2019,
  },
  {
    ...SITE.anas, id: 'adna-r70', sampleId: 'R70', aadrId: 'R70',
    year: 200, dateLabel: '100–300 CE', sex: 'M',
    yHaplogroup: 'G2a2b2a (G-P303)', yBranchId: 'y-G2a', mtHaplogroup: 'T1a', mtBranchId: 'mt-T',
    ancestrySummary: 'His ancestry is closest to the Levant. Of 48 Imperial-period Romans in the study, only two had mostly western European ancestry.',
    citation: PAPER.AntonioGaoMootsScience2019,
  },
  {
    ...SITE.granadaroman, id: 'adna-i3983', sampleId: 'I3983', aadrId: 'I3983',
    year: 400, dateLabel: '261–531 CE', sex: 'M',
    yHaplogroup: 'J2a1a1a2b2a2b3a (J-L210)', yBranchId: 'y-J2', mtHaplogroup: 'H4a1c2', mtBranchId: 'mt-H',
    ancestrySummary: 'He had substantial North African ancestry, centuries before the Islamic period. Southern Iberia was linked to the Maghreb throughout Roman times.',
    citation: PAPER.OlaldeScience2019,
  },
  {
    ...SITE.horta, id: 'adna-i12032', sampleId: 'I12032', aadrId: 'I12032',
    year: 558, dateLabel: '416–700 CE', sex: 'M',
    yHaplogroup: 'R1b1a1b1a (R-L51)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'C4a1a+195', mtBranchId: 'mt-C',
    ancestrySummary: 'A Visigothic-period man with central or eastern European ancestry. His maternal line, C4a1a, comes from Asia.',
    citation: PAPER.OlaldeScience2019,
  },
  {
    ...SITE.horta, id: 'adna-i12031', sampleId: 'I12031', aadrId: 'I12031',
    year: 558, dateLabel: '416–700 CE', sex: 'M',
    yHaplogroup: 'E1b1b1a1b1 (E-PF6784)', yBranchId: 'y-E-M78', mtHaplogroup: 'H1e2', mtBranchId: 'mt-H',
    ancestrySummary: 'He was buried in the same cemetery. Most people there descended from local Hispano-Romans, so the Visigothic kingdom left a small genetic footprint.',
    citation: PAPER.OlaldeScience2019,
  },
  {
    ...SITE.heslerton, id: 'adna-i11583', sampleId: 'I11583', aadrId: 'I11583',
    year: 500, dateLabel: '400–600 CE', sex: 'M',
    yHaplogroup: 'R1b1a1b1a1a (R-U106)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'H1c1', mtBranchId: 'mt-H',
    ancestrySummary: 'An early Anglo-Saxon. In eastern England, about three quarters of ancestry in this period came from across the North Sea.',
    citation: PAPER.GretzingerNature2022,
  },
  {
    ...SITE.avar, id: 'adna-kfp-6', sampleId: 'KFP-6', aadrId: 'KFP-6',
    year: 645, dateLabel: '630–660 CE', sex: 'M',
    yHaplogroup: 'N1a1a1a1a3a2 (N-Y16221)', yBranchId: 'y-N1c', mtHaplogroup: 'H1a3', mtBranchId: 'mt-H',
    ancestrySummary: 'An Avar noble. The first Avar elite came from the eastern steppe, and the journey of several thousand kilometers took only a generation or two.',
    citation: PAPER.MarotiTorokCurrBio2022,
  },
  {
    ...SITE.salme, id: 'adna-vk483', sampleId: 'VK483', aadrId: 'VK483',
    year: 759, dateLabel: '674–877 CE', sex: 'M',
    yHaplogroup: 'I1a2a1a1d1a1a (I-Y3000)', yBranchId: 'y-I1', mtHaplogroup: 'H16', mtBranchId: 'mt-H',
    ancestrySummary: 'One of four brothers who died together on a raid from Sweden and were buried in their ship, a generation before the attack on Lindisfarne.',
    citation: PAPER.MargaryanNature2020,
  },
  {
    ...SITE.salme, id: 'adna-vk481', sampleId: 'VK481', aadrId: 'VK481',
    year: 750, dateLabel: '700–800 CE', sex: 'M',
    yHaplogroup: 'N1a1a1a1a1a1a (N-L550)', yBranchId: 'y-N1c', mtHaplogroup: 'T2a1a', mtBranchId: 'mt-T',
    ancestrySummary: 'A crew member from the same ship. His N line is common today around the eastern Baltic.',
    citation: PAPER.MargaryanNature2020,
  },
  {
    ...SITE.algyo, id: 'adna-agy-92', sampleId: 'AGY-92', aadrId: 'AGY-92',
    year: 941, dateLabel: '892–992 CE', sex: 'M',
    yHaplogroup: 'N1a1a1a1a4a2 (N-PH1896)', yBranchId: 'y-N1c', mtHaplogroup: 'D4j5a', mtBranchId: 'mt-D4',
    ancestrySummary: 'One of the Magyars who settled the Carpathian Basin. His N line and Asian maternal D4 trace back toward the Urals and beyond.',
    citation: PAPER.MarotiTorokCurrBio2022,
  },
  {
    ...SITE.granadaislam, id: 'adna-i7427', sampleId: 'I7427', aadrId: 'I7427',
    year: 950, dateLabel: '900–1000 CE', sex: 'M',
    yHaplogroup: 'E1b1a1a1 (E-V43)', yBranchId: 'y-E1b1a', mtHaplogroup: 'H1+16189', mtBranchId: 'mt-H',
    ancestrySummary: 'A man of Islamic Granada with a sub-Saharan African paternal line and an Iberian maternal line, which are two threads of al-Andalus in one person.',
    citation: PAPER.OlaldeScience2019,
  },
  {
    ...SITE.tenerife, id: 'adna-gun012', sampleId: 'gun012', aadrId: 'gun012',
    year: 626, dateLabel: '593–660 CE', sex: 'M',
    yHaplogroup: 'E1b1b1b1a1 (E-FT76699)', yBranchId: 'y-E-M81', mtHaplogroup: 'U6b1a', mtBranchId: 'mt-U6',
    ancestrySummary: 'A Guanche man with E-M81 and U6b1a. U6b1 is found almost only in the Canary Islands and in people who descend from them.',
    citation: PAPER.RodriguezVarelaCurrentBiology2017, aadrFlag: 'critical',
  },
  {
    ...SITE.tenerife, id: 'adna-gun011', sampleId: 'gun011', aadrId: 'gun011',
    year: 813, dateLabel: '704–887 CE', sex: 'M',
    yHaplogroup: 'E1b1b1b1a1 (E-PF2546)', yBranchId: 'y-E-M81', mtHaplogroup: 'T2c1d2', mtBranchId: 'mt-T',
    ancestrySummary: 'Guanches came from Amazigh North Africa. Present-day Canary Islanders keep an estimated 16–31% of their ancestry.',
    citation: PAPER.RodriguezVarelaCurrentBiology2017,
  },
  {
    ...SITE.grancanaria, id: 'adna-gun008', sampleId: 'gun008', aadrId: 'gun008',
    year: 936, dateLabel: '884–994 CE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'L3b1a', mtBranchId: 'mt-L3',
    ancestrySummary: 'A woman from Gran Canaria with an L3b line, which shows that the first settlers already had some sub-Saharan maternal ancestry.',
    citation: PAPER.RodriguezVarelaCurrentBiology2017,
  },
  {
    ...SITE.sigtuna, id: 'adna-84001-sigtuna', sampleId: '84001 (Sigtuna)', aadrId: 'vik_84001',
    year: 986, dateLabel: '895–1033 CE', sex: 'M',
    yHaplogroup: 'N1a1a1a1a1a1a7a (N-Y4339)', yBranchId: 'y-N1c', mtHaplogroup: 'H2a2a1g', mtBranchId: 'mt-H',
    ancestrySummary: 'He was buried in one of Sweden’s first towns. About half of the people tested in Sigtuna had grown up elsewhere.',
    citation: PAPER.KrzewinskaCurrentBiology2018,
  },
  {
    ...SITE.sagunto, id: 'adna-i12644', sampleId: 'I12644', aadrId: 'I12644',
    year: 1200, dateLabel: '1100–1300 CE', sex: 'M',
    yHaplogroup: 'E1b1b1b1a1 (E-PF2546)', yBranchId: 'y-E-M81', mtHaplogroup: 'U4a2', mtBranchId: 'mt-U',
    ancestrySummary: 'He lived in Islamic Valencia. His E-M81 line is the main paternal line of Amazigh peoples.',
    citation: PAPER.OlaldeScience2019,
  },
  {
    ...SITE.sagunto, id: 'adna-i12649', sampleId: 'I12649', aadrId: 'I12649',
    year: 1200, dateLabel: '1100–1300 CE', sex: 'M',
    yHaplogroup: 'E1b1b1b1a1 (E-CTS4236)', yBranchId: 'y-E-M81', mtHaplogroup: 'H13a1a', mtBranchId: 'mt-H',
    ancestrySummary: 'A second man with E-M81 in the same cemetery. North African ancestry was widespread here, then fell sharply after the expulsion of the Moriscos in 1609.',
    citation: PAPER.OlaldeScience2019,
  },
  {
    ...SITE.erfurt, id: 'adna-i13861', sampleId: 'I13861', aadrId: 'I13861',
    year: 1325, dateLabel: '1250–1400 CE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'K1a1b1a', mtBranchId: 'mt-K',
    ancestrySummary: 'She carried K1a1b1a, a founder line shared by about one third of the Erfurt group. It descends from one woman who lived not long before them.',
    citation: PAPER.WaldmanCell2022,
  },
  {
    ...SITE.erfurt, id: 'adna-i13866', sampleId: 'I13866', aadrId: 'I13866',
    year: 1325, dateLabel: '1250–1400 CE', sex: 'M',
    yHaplogroup: 'J1a2a1a2d2b (J-ZS2622)', yBranchId: 'y-J1', mtHaplogroup: 'K1a1b1a', mtBranchId: 'mt-K',
    ancestrySummary: 'His J1 branch is closely related to those of Canaanites at Megiddo and Hazor. Medieval Ashkenazi ancestry combined Levantine, southern European, and eastern European sources.',
    citation: PAPER.WaldmanCell2022,
  },
  {
    ...SITE.erfurt, id: 'adna-i13864', sampleId: 'I13864', aadrId: 'I13864',
    year: 1325, dateLabel: '1250–1400 CE', sex: 'M',
    yHaplogroup: 'J2a1a1a2b2a2b3a2a (J-Y15223)', yBranchId: 'y-J2', mtHaplogroup: 'H3p', mtBranchId: 'mt-H',
    ancestrySummary: 'He belonged to a community that had already passed through a severe bottleneck. Disease variants known in Ashkenazi Jews today were present in the group.',
    citation: PAPER.WaldmanCell2022,
  },
  {
    ...SITE.erfurt, id: 'adna-i13865', sampleId: 'I13865', aadrId: 'I13865',
    year: 1325, dateLabel: '1250–1400 CE', sex: 'M',
    yHaplogroup: 'R1b1a1b1b (R-Y19847)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'L2a1l2a', mtBranchId: 'mt-L2',
    ancestrySummary: 'He carried the rare African-derived L2a1l2a, a maternal line that is still found among Ashkenazi Jews. Erfurt held two subgroups, one with more eastern European ancestry.',
    citation: PAPER.WaldmanCell2022,
  },
  {
    ...SITE.tornaalta, id: 'adna-i3810', sampleId: 'I3810', aadrId: 'I3810',
    year: 1550, dateLabel: '1500–1600 CE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'L2e1', mtBranchId: 'mt-L2',
    ancestrySummary: 'She lived in Granada around the end of Muslim rule. Her maternal line and part of her ancestry come from Africa.',
    citation: PAPER.OlaldeScience2019,
  },
  {
    ...SITE.ustishim, id: 'adna-ust-ishim', sampleId: 'Ust’-Ishim', aadrId: 'UstIshim',
    year: -42416, dateLabel: '44,000–41,000 BCE', sex: 'M',
    yHaplogroup: 'K2', yBranchId: 'y-K', mtHaplogroup: 'R', mtBranchId: 'mt-R',
    ancestrySummary: 'One of the oldest high-quality genomes of a modern human. His long Neanderthal segments date the mixing to about 60,000–50,000 years ago.',
    citation: PAPER.FuNature2014,
  },
  {
    ...SITE.yana, id: 'adna-yana-1', sampleId: 'Yana 1', aadrId: 'Yana1',
    year: -29900, dateLabel: '30,200–29,500 BCE', sex: 'M',
    yHaplogroup: 'P', yBranchId: 'y-P', mtHaplogroup: 'U2\'3\'4\'7\'8\'9', mtBranchId: 'mt-U',
    ancestrySummary: 'He lived above the Arctic Circle before the peak of the Ice Age. The Ancient North Siberians are a sister group to the people of Mal’ta.',
    citation: PAPER.SikoraNature2019, aadrFlag: 'questionable',
  },
  {
    ...SITE.malta, id: 'adna-malta-ma-1', sampleId: 'Mal’ta MA-1', aadrId: 'MA1',
    year: -22370, dateLabel: '22,600–22,200 BCE', sex: 'M',
    yHaplogroup: 'R', yBranchId: 'y-R', mtHaplogroup: 'U', mtBranchId: 'mt-U',
    ancestrySummary: 'A boy whose population contributed 14–38% of the ancestry of Indigenous Americans, and later reached Europe through the steppe.',
    citation: PAPER.RaghavanNature2013, aadrFlag: 'questionable',
  },
  {
    ...SITE.afontova, id: 'adna-afontova-gora-3', sampleId: 'Afontova Gora 3', aadrId: 'AfontovaGora3',
    year: -16086, dateLabel: '16,300–15,900 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'R1b', mtBranchId: 'mt-R',
    ancestrySummary: 'A young woman related to the Mal’ta boy. She is the earliest known carrier of a variant linked to blond hair in Europeans.',
    citation: PAPER.FuNature2016,
  },
  {
    ...SITE.shamanka, id: 'adna-da248', sampleId: 'DA248', aadrId: 'DA248',
    year: -5696, dateLabel: '5760–5630 BCE', sex: 'M',
    yHaplogroup: 'N1a2 (N-F1360)', yBranchId: 'y-K', mtHaplogroup: 'C4', mtBranchId: 'mt-C',
    ancestrySummary: 'A fisher and hunter of Lake Baikal. His ancestry is mostly Northeast Asian, with a small Ancient North Eurasian share.',
    citation: PAPER.DamgaardScience2018,
  },
  {
    ...SITE.khvalynsk, id: 'adna-khvalynsk-i0433', sampleId: 'Khvalynsk I0433', aadrId: 'I0433',
    year: -4611, dateLabel: '4700–4540 BCE', sex: 'M',
    yHaplogroup: 'R1a (R-M459)', yBranchId: 'y-R1a', mtHaplogroup: 'U5a1i', mtBranchId: 'mt-U5',
    ancestrySummary: 'A man of the Volga copper trade, about 1,500 years before the Yamnaya, whose ancestry forms part of theirs.',
    citation: PAPER.MathiesonNature2015,
  },
  {
    ...SITE.khvalynsk, id: 'adna-khvalynsk-i0434', sampleId: 'Khvalynsk I0434', aadrId: 'I0434',
    year: -4975, dateLabel: '5200–4850 BCE', sex: 'M',
    yHaplogroup: 'Q (Q-L472)', yBranchId: 'y-Q-M242', mtHaplogroup: 'U4', mtBranchId: 'mt-U',
    ancestrySummary: 'He carried Q, a line now most frequent in Siberia and the Americas, on the edge of Europe.',
    citation: PAPER.MathiesonNature2015,
  },
  {
    ...SITE.unakoz, id: 'adna-i2056', sampleId: 'I2056', aadrId: 'I2056',
    year: -4516, dateLabel: '4610–4450 BCE', sex: 'M',
    yHaplogroup: 'J2a1a1a2b2a3b1a (J-Y11200)', yBranchId: 'y-J2', mtHaplogroup: 'R1a', mtBranchId: 'mt-R',
    ancestrySummary: 'His ancestry runs from the southern Caucasus and Anatolia. The mountains divided these farmers from the steppe herders to the north for a long time.',
    citation: PAPER.WangNatureCommunications2019,
  },
  {
    ...SITE.sarazm, id: 'adna-i4290', sampleId: 'I4290', aadrId: 'I4290',
    year: -3500, dateLabel: '3700–3300 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'W6', mtBranchId: 'mt-N',
    ancestrySummary: 'She lived in an early town that linked the Zeravshan Valley to Iran and the steppe through metal and lapis.',
    citation: PAPER.NarasimhanPattersonScience2019,
  },
  {
    ...SITE.botai, id: 'adna-botai-14', sampleId: 'Botai 14', aadrId: 'BOT14',
    year: -3387, dateLabel: '3520–3110 BCE', sex: 'M',
    yHaplogroup: 'R1b1a1a1 (R-M478)', yBranchId: 'y-R1b', mtHaplogroup: 'K1b2', mtBranchId: 'mt-K',
    ancestrySummary: 'His people left some of the earliest evidence of horse keeping, which is still debated. They are not the ancestors of the Yamnaya. Modern horses come from a different region as well.',
    citation: PAPER.DamgaardScience2018,
  },
  {
    ...SITE.yamnaya, id: 'adna-yamnaya-i0429', sampleId: 'Yamnaya I0429', aadrId: 'I0429',
    year: -3124, dateLabel: '3340–2920 BCE', sex: 'M',
    yHaplogroup: 'R1b1a1b1b3 (R-Y20993)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'T2c1a2', mtBranchId: 'mt-T',
    ancestrySummary: 'He carried R-Z2103, the main Yamnaya paternal line and a sister of the R1b branch in western Europe. Yamnaya ancestry later spread from Ireland to Mongolia.',
    citation: PAPER.MathiesonNature2015,
  },
  {
    ...SITE.afanasievo, id: 'adna-i2071', sampleId: 'I2071', aadrId: 'I2071',
    year: -2990, dateLabel: '3090–2920 BCE', sex: 'M',
    yHaplogroup: 'R1b1a1b1b (R-M12149)', yBranchId: 'y-R1b-M269', mtHaplogroup: 'H6a1b', mtBranchId: 'mt-H',
    ancestrySummary: 'Almost identical to the Yamnaya in ancestry, but 3,000 km farther east. His people brought herding to the Altai.',
    citation: PAPER.NarasimhanPattersonScience2019,
  },
  {
    ...SITE.gonur, id: 'adna-gonur-i1784', sampleId: 'Gonur I1784', aadrId: 'I1784',
    year: -2110, dateLabel: '2200–2030 BCE', sex: 'M',
    yHaplogroup: 'J1a2a1b1a (J-ZS6592)', yBranchId: 'y-J1', mtHaplogroup: 'U7a2', mtBranchId: 'mt-U',
    ancestrySummary: 'A man of the Oxus Civilization. Its people descended from earlier farmers of Iran and Turan, with little steppe ancestry before 2000 BCE.',
    citation: PAPER.NarasimhanPattersonScience2019,
  },
  {
    ...SITE.xiaohe, id: 'adna-xiaohe-l5209', sampleId: 'Xiaohe L5209', aadrId: 'L5209',
    year: -1950, dateLabel: '2050–1850 BCE', sex: 'M',
    yHaplogroup: 'R1b', yBranchId: 'y-R1b', mtHaplogroup: 'C4', mtBranchId: 'mt-C',
    ancestrySummary: 'One of the famous Tarim mummies. Despite an appearance once called Western, the group was a local population with mostly Ancient North Eurasian ancestry.',
    citation: PAPER.ZhangNature2021,
  },
  {
    ...SITE.sintashta, id: 'adna-sintashta-i0984', sampleId: 'Sintashta I0984', aadrId: 'I0984',
    year: -1920, dateLabel: '2020–1780 BCE', sex: 'M',
    yHaplogroup: 'R1a1a1b2a2 (R-Z2124)', yBranchId: 'y-R1a', mtHaplogroup: 'T2e2', mtBranchId: 'mt-T',
    ancestrySummary: 'From the culture that built the first known spoked-wheel chariots. His R-Z93 branch of R1a later spread into Central and South Asia.',
    citation: PAPER.NarasimhanPattersonScience2019,
  },
  {
    ...SITE.srubnaya, id: 'adna-i0232', sampleId: 'I0232', aadrId: 'I0232',
    year: -1525, dateLabel: '1850–1200 BCE', sex: 'M',
    yHaplogroup: 'R1a1a1 (R-Z93)', yBranchId: 'y-R1a', mtHaplogroup: 'U5a1f2', mtBranchId: 'mt-U5',
    ancestrySummary: 'A herder of the Late Bronze Age steppe, with ancestry from steppe pastoralists and European farmers.',
    citation: PAPER.NarasimhanPattersonScience2019,
  },
  {
    ...SITE.khovsgol, id: 'adna-ars001', sampleId: 'ARS001', aadrId: 'ARS001',
    year: -930, dateLabel: '1050–816 BCE', sex: 'M',
    yHaplogroup: 'Q1b1a3 (Q-L330)', yBranchId: 'y-Q-M242', mtHaplogroup: 'D4', mtBranchId: 'mt-D4',
    ancestrySummary: 'His people drank the milk of sheep, goats, and cattle, though they had almost no western steppe ancestry. Herding came here as a practice, not a migration.',
    citation: PAPER.JeongPNAS2018,
  },
  {
    ...SITE.berel, id: 'adna-berel-i0563', sampleId: 'Berel I0563', aadrId: 'I0563',
    year: -350, dateLabel: '400–300 BCE', sex: 'M',
    yHaplogroup: 'R1a1a1b2a2a3 (R-S23592)', yBranchId: 'y-R1a', mtHaplogroup: 'C4a1a+195', mtBranchId: 'mt-C',
    ancestrySummary: 'From the frozen Pazyryk tombs. Eastern Scythians mixed western steppe and East Asian ancestry in roughly equal parts.',
    citation: PAPER.UnterlanderNatureCommunications2017,
  },
  {
    ...SITE.kolomak, id: 'adna-mj-34', sampleId: 'MJ-34', aadrId: 'MJ-34',
    year: -281, dateLabel: '386–198 BCE', sex: 'M',
    yHaplogroup: 'R1a1a1 (R-Z94)', yBranchId: 'y-R1a', mtHaplogroup: 'W3a1', mtBranchId: 'mt-N',
    ancestrySummary: 'A Scythian of the forest-steppe. Scythian groups shared art and weapons, yet had varied ancestry.',
    citation: PAPER.JarveCurrentBiology2019,
  },
  {
    ...SITE.xiongnu, id: 'adna-da39', sampleId: 'DA39', aadrId: 'DA39',
    year: 8, dateLabel: '150 BCE–125 CE', sex: 'M',
    yHaplogroup: 'R1a1a1b2a2a (R-YP413)', yBranchId: 'y-R1a', mtHaplogroup: 'N9a2a', mtBranchId: 'mt-N',
    ancestrySummary: 'A man of the first nomad empire. The Xiongnu brought together people from across the eastern steppe and beyond.',
    citation: PAPER.DamgaardNature2018,
  },
  {
    ...SITE.karadjigach, id: 'adna-bsk002', sampleId: 'BSK002', aadrId: 'BSK002',
    year: 1338, dateLabel: '1338–1339 CE', sex: 'M',
    yHaplogroup: 'Q1b1a3a (Q-YP771)', yBranchId: 'y-Q-M242', mtHaplogroup: 'T1a1b1', mtBranchId: 'mt-T',
    ancestrySummary: 'He was buried in a cemetery with tombstones that blame a “pestilence” in 1338–1339. Plague DNA from this cemetery sits at the root of the Black Death.',
    citation: PAPER.SpyrouNature2022,
  },
  {
    ...SITE.tianyuan, id: 'adna-tianyuan', sampleId: 'Tianyuan', aadrId: 'Tianyuan',
    year: -37615, dateLabel: '38,900–36,100 BCE', sex: 'M',
    yHaplogroup: 'K2b', yBranchId: 'y-K', mtHaplogroup: 'B', mtBranchId: 'mt-R',
    ancestrySummary: 'The first ancient genome from China. He was already closer to present-day East Asians than to Europeans.',
    citation: PAPER.YangCurrentBiology2017,
  },
  {
    ...SITE.dushan, id: 'adna-dushan-1', sampleId: 'Dushan 1', aadrId: 'Dushan4_1',
    year: -6757, dateLabel: '7020–6640 BCE', sex: 'M',
    yHaplogroup: 'O2a2a1a2a1a1 (O-F1275)', yBranchId: 'y-O-M175', mtHaplogroup: 'B4a1e', mtBranchId: 'mt-B4',
    ancestrySummary: 'His genome mixes the ancestry of southern China’s coast with an old, unmixed Guangxi lineage. B4a and O both later spread with Austronesian speakers.',
    citation: PAPER.WangCell2021,
  },
  {
    ...SITE.devil, id: 'adna-devils-gate-neo239', sampleId: 'Devil’s Gate NEO239', aadrId: 'NEO239',
    year: -5593, dateLabel: '5710–5480 BCE', sex: 'M',
    yHaplogroup: 'C2a (C-L1373)', yBranchId: 'y-C', mtHaplogroup: 'D4m', mtBranchId: 'mt-D4',
    ancestrySummary: 'A fisher and hunter of the Amur region. The Ulchi, who still live nearby, are among the closest living relatives of his people.',
    citation: PAPER.SikoraNature2019,
  },
  {
    ...SITE.panninge, id: 'adna-leang-panninge', sampleId: 'Leang Panninge', aadrId: 'GUP001',
    year: -5300, dateLabel: '5350–5250 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'M1', mtBranchId: 'mt-M',
    ancestrySummary: 'A young forager who died about 7,300 years ago. About half of her ancestry relates to Papuans and Aboriginal Australians and half to a previously unknown Asian group.',
    citation: PAPER.CarlhoffBrummNature2021, aadrFlag: 'questionable',
  },
  {
    ...SITE.odake, id: 'adna-odake-jpod181', sampleId: 'Odake JpOd181', aadrId: 'JpOd181',
    year: -3874, dateLabel: '3970–3800 BCE', sex: 'M',
    yHaplogroup: 'D1a2a1 (D-CTS6609)', yBranchId: 'y-D', mtHaplogroup: 'N9b1', mtBranchId: 'mt-N',
    ancestrySummary: 'Jōmon people carried D1a2a, a paternal line found today mostly in Japan, where about one man in three has it.',
    citation: PAPER.CookeNakagomeSciAdv2021,
  },
  {
    ...SITE.ikawazu, id: 'adna-ikawazu-ik002', sampleId: 'Ikawazu IK002', aadrId: 'IK002',
    year: -832, dateLabel: '897–803 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'N9b1', mtBranchId: 'mt-N',
    ancestrySummary: 'A Jōmon woman with ancestry related to Hoabinhian foragers of Southeast Asia. Her lineage split early from other East Asians.',
    citation: PAPER.McCollScience2018,
  },
  {
    ...SITE.rakhigarhi, id: 'adna-rakhigarhi-i6113', sampleId: 'Rakhigarhi I6113', aadrId: 'I6113',
    year: -2350, dateLabel: '2800–1900 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'U2b2', mtBranchId: 'mt-U',
    ancestrySummary: 'The first genome from the Indus Civilization. She had Iranian-related and South Asian forager ancestry but no steppe ancestry.',
    citation: PAPER.ShindeNarasimhanCell2019,
  },
  {
    ...SITE.guacha, id: 'adna-gua-cha-ma911', sampleId: 'Gua Cha Ma911', aadrId: 'Ma911',
    year: -2353, dateLabel: '2460–2210 BCE', sex: 'M',
    yHaplogroup: 'D', yBranchId: 'y-D', mtHaplogroup: 'M21b1a', mtBranchId: 'mt-M',
    ancestrySummary: 'A Hoabinhian forager. The Jahai and other peoples of the Malay Peninsula are his closest living relatives.',
    citation: PAPER.McCollScience2018,
  },
  {
    ...SITE.pingliangtai, id: 'adna-pingliangtai-310', sampleId: 'Pingliangtai 310', aadrId: 'PLTM310',
    year: -2138, dateLabel: '2280–2030 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'D4b1a', mtBranchId: 'mt-D4',
    ancestrySummary: 'She lived in one of China’s first planned, walled towns. Her millet-farming population is a main ancestor of Han Chinese.',
    citation: PAPER.NingNatureCommunications2020,
  },
  {
    ...SITE.manbac, id: 'adna-man-bac-i0626', sampleId: 'Man Bac I0626', aadrId: 'I0626',
    year: -1900, dateLabel: '2200–1600 BCE', sex: 'M',
    yHaplogroup: 'O2a (O-IMS-JST002611)', yBranchId: 'y-O-M175', mtHaplogroup: 'B5a1a', mtBranchId: 'mt-R',
    ancestrySummary: 'A member of a mixed community where rice farmers from southern China met local foragers. The mix resembles that of Austroasiatic speakers today.',
    citation: PAPER.LipsonScience2018,
  },
  {
    ...SITE.jiaozuo, id: 'adna-jiaozuoniecun-23', sampleId: 'Jiaozuoniecun 23', aadrId: 'JXNTM23',
    year: -1382, dateLabel: '1500–1260 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'C4a1a2', mtBranchId: 'mt-C',
    ancestrySummary: 'She lived in Henan in the age of the Shang dynasty. Rice farmers from the south had added to the ancestry of Yellow River millet farmers by then.',
    citation: PAPER.NingNatureCommunications2020,
  },
  {
    ...SITE.teouma, id: 'adna-teouma-i5266', sampleId: 'Teouma I5266', aadrId: 'I5266',
    year: -1000, dateLabel: '1250–750 BCE', sex: 'M',
    yHaplogroup: 'O1a2 (O-M110)', yBranchId: 'y-O-M175', mtHaplogroup: 'B4a1a1a1', mtBranchId: 'mt-B4a1a1',
    ancestrySummary: 'From the oldest cemetery in the Pacific Islands. The first settlers of Remote Oceania came from Taiwan and the Philippines with almost no Papuan ancestry.',
    citation: PAPER.LipsonCurrentBiology2020,
  },
  {
    ...SITE.teouma, id: 'adna-teouma-i5951', sampleId: 'Teouma I5951', aadrId: 'I5951',
    year: -870, dateLabel: '970–770 BCE', sex: 'M',
    yHaplogroup: 'O1a1a1a (O-F140)', yBranchId: 'y-O-M175', mtHaplogroup: 'B4a1a1a', mtBranchId: 'mt-B4a1a1',
    ancestrySummary: 'A second Lapita man. B4a1a1, called the Polynesian motif, is carried by most Polynesians today.',
    citation: PAPER.LipsonCurrentBiology2020,
  },
  {
    ...SITE.loebanr, id: 'adna-loebanr-i10000', sampleId: 'Loebanr I10000', aadrId: 'I10000',
    year: -900, dateLabel: '1000–800 BCE', sex: 'M',
    yHaplogroup: 'L1a (L-M2533)', yBranchId: 'y-K', mtHaplogroup: 'U7a', mtBranchId: 'mt-U',
    ancestrySummary: 'People of the Swat Valley were among the first in South Asia with steppe ancestry, which arrived between 2000 and 1000 BCE.',
    citation: PAPER.NarasimhanPattersonScience2019,
  },
  {
    ...SITE.naton, id: 'adna-naton-i18445', sampleId: 'Naton I18445', aadrId: 'I18445',
    year: -743, dateLabel: '795–592 BCE', sex: 'M',
    yHaplogroup: 'O2a2b2a2b (O-AM01750)', yBranchId: 'y-O-M175', mtHaplogroup: 'E2a', mtBranchId: 'mt-M',
    ancestrySummary: 'From an early community of the Mariana Islands. Guam was reached across 2,000 km of open sea, on a different route from Lapita.',
    citation: PAPER.LiuScience2022,
  },
  {
    ...SITE.chokhopani, id: 'adna-chokhopani-cne1', sampleId: 'Chokhopani CNE1', aadrId: 'CNE1',
    year: -700, dateLabel: '850–550 BCE', sex: 'M',
    yHaplogroup: 'O2a2b1a1a1a4a (O-CTS1642)', yBranchId: 'y-O-M175', mtHaplogroup: 'A17', mtBranchId: 'mt-N',
    ancestrySummary: 'An early resident of the high Himalaya, with ancestry close to that of Tibetans.',
    citation: PAPER.LiuJeongNatComm2022,
  },
  {
    ...SITE.hanben, id: 'adna-hanben-i3612', sampleId: 'Hanben I3612', aadrId: 'I3612',
    year: 150, dateLabel: '100–200 CE', sex: 'M',
    yHaplogroup: 'O2a2b2a2b (O-AM01750)', yBranchId: 'y-O-M175', mtHaplogroup: 'E1a1a1', mtBranchId: 'mt-M',
    ancestrySummary: 'An Iron Age man of Taiwan’s east coast. His people are closely related to living Indigenous Taiwanese and to Austronesian speakers across the Pacific.',
    citation: PAPER.WangNature2021,
  },
  {
    ...SITE.gaya, id: 'adna-gaya-akg-10203', sampleId: 'Gaya AKG_10203', aadrId: 'AKG_10203',
    year: 400, dateLabel: '300–500 CE', sex: 'M',
    yHaplogroup: 'D (D-CTS11577)', yBranchId: 'y-D', mtHaplogroup: 'D4e2', mtBranchId: 'mt-D4',
    ancestrySummary: 'From the royal cemetery of a trading confederacy. Korea’s Three Kingdoms population still included some Jōmon-related ancestry.',
    citation: PAPER.GelabertCurrBio2022,
  },
  {
    ...SITE.barham, id: 'adna-kp2', sampleId: 'KP2', aadrId: 'KP2',
    year: 410, dateLabel: '400–500 CE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'S2a1a', mtBranchId: 'mt-N',
    ancestrySummary: 'Her remains were returned to her community, and the research was done with Aboriginal partners. The study showed that DNA can guide the return of ancestors to their Country.',
    citation: PAPER.WrightSciAdv2018,
  },
  {
    ...SITE.iwade, id: 'adna-iwade-jpiw32', sampleId: 'Iwade JpIw32', aadrId: 'JpIw32',
    year: 571, dateLabel: '541–603 CE', sex: 'M',
    yHaplogroup: 'O2a2b1a1a1a4a1 (O-Y67478)', yBranchId: 'y-O-M175', mtHaplogroup: 'B5a2a1b', mtBranchId: 'mt-R',
    ancestrySummary: 'A man of the Kofun period, when a third ancestry from East Asia joined those of the Jōmon and Yayoi.',
    citation: PAPER.CookeNakagomeSciAdv2021,
  },
  {
    ...SITE.roopkund, id: 'adna-roopkund-i3342', sampleId: 'Roopkund I3342', aadrId: 'I3342',
    year: 851, dateLabel: '772–950 CE', sex: 'M',
    yHaplogroup: 'H1a1a4b (H-Z4361)', yBranchId: 'y-H', mtHaplogroup: 'M3a2', mtBranchId: 'mt-M',
    ancestrySummary: 'One of a group of South Asian travelers, perhaps pilgrims, who died at a lake 5,000 m above sea level.',
    citation: PAPER.HarneyNatureCommunications2019,
  },
  {
    ...SITE.roopkund, id: 'adna-roopkund-i3345', sampleId: 'Roopkund I3345', aadrId: 'I3345',
    year: 1826, dateLabel: '1682–1937 CE', sex: 'M',
    yHaplogroup: 'R1a1a1b1a2b3a (R-Y2608)', yBranchId: 'y-R1a', mtHaplogroup: 'H1+152', mtBranchId: 'mt-H',
    ancestrySummary: 'He died there around 1800, a thousand years after the first group. His ancestry is typical of the eastern Mediterranean, and nobody knows why he was there.',
    citation: PAPER.HarneyNatureCommunications2019,
  },
  {
    ...SITE.tonga, id: 'adna-tongatapu-lha001', sampleId: 'Tongatapu LHA001', aadrId: 'LHA001',
    year: 1106, dateLabel: '1034–1182 CE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'B4a1a1', mtBranchId: 'mt-B4a1a1',
    ancestrySummary: 'A Polynesian woman who lived shortly before or during the settling of Aotearoa, Hawaiʻi, and Rapa Nui from the central Pacific.',
    citation: PAPER.PosthNatureEcologyEvolution2018,
  },
  {
    ...SITE.raiatea, id: 'adna-raiatea-tap003', sampleId: 'Raʻiātea TAP003', aadrId: 'TAP003',
    year: 1584, dateLabel: '1508–1654 CE', sex: 'M',
    yHaplogroup: 'C1b2a1 (C-M208)', yBranchId: 'y-C', mtHaplogroup: 'B4a1a1c', mtBranchId: 'mt-B4a1a1',
    ancestrySummary: 'His maternal line comes from Asia by way of Taiwan, and his paternal line comes from New Guinea. That pairing is typical of Polynesians.',
    citation: PAPER.PosthNatureEcologyEvolution2018,
  },
  {
    ...SITE.anzick, id: 'adna-anzick-1', sampleId: 'Anzick-1', aadrId: 'Anzick',
    year: -10762, dateLabel: '10,800–10,700 BCE', sex: 'M',
    yHaplogroup: 'Q1b1a2b (Q-FGC47595)', yBranchId: 'y-Q-M242', mtHaplogroup: 'D4h3a', mtBranchId: 'mt-D4h3a',
    ancestrySummary: 'A small boy buried with more than 100 Clovis tools. His people are close to the ancestors of most Indigenous peoples of Central and South America. He was reburied in 2014.',
    citation: PAPER.RasmussenNature2014, aadrFlag: 'questionable',
  },
  {
    ...SITE.usr, id: 'adna-upward-sun-river-1', sampleId: 'Upward Sun River 1', aadrId: 'USR1',
    year: -9475, dateLabel: '9700–9250 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'C1', mtBranchId: 'mt-C1',
    ancestrySummary: 'A baby girl named Xach’itee’aanenh T’eede Gaay, “sunrise child-girl”. She belonged to the Ancient Beringians, who split from other Native Americans about 20,000 years ago.',
    citation: PAPER.MorenoMayarNature2017,
  },
  {
    ...SITE.spirit, id: 'adna-spirit-cave-ahur-2064', sampleId: 'Spirit Cave (AHUR 2064)', aadrId: 'AHUR_2064',
    year: -9012, dateLabel: '9230–8820 BCE', sex: 'M',
    yHaplogroup: 'Q1b1a1a (Q-M848)', yBranchId: 'y-Q-M3', mtHaplogroup: 'D1', mtBranchId: 'mt-D1',
    ancestrySummary: 'The oldest known natural mummy. His DNA showed that he is an ancestor of Native Americans, and the Fallon Paiute-Shoshone Tribe reburied him in 2018.',
    citation: PAPER.MorenoMayarScience2018,
  },
  {
    ...SITE.capelinha, id: 'adna-luzio-cap007', sampleId: 'Luzio (CAP007)', aadrId: 'CAP007',
    year: -8424, dateLabel: '8550–8300 BCE', sex: 'M',
    yHaplogroup: 'Q1b1a1a (Q-M3)', yBranchId: 'y-Q-M3', mtHaplogroup: 'C1d1', mtBranchId: 'mt-C1',
    ancestrySummary: 'The oldest skeleton from São Paulo State’s shell mounds. His genome shows that he descended from the same founders as other Indigenous Americans.',
    citation: PAPER.FerrazNatEcoEvo2023,
  },
  {
    ...SITE.sumidouro, id: 'adna-sumidouro-7', sampleId: 'Sumidouro 7', aadrId: 'Sumidouro7',
    year: -8240, dateLabel: '8340–7980 BCE', sex: 'M',
    yHaplogroup: 'Q1b1a1a (Q-M848)', yBranchId: 'y-Q-M3', mtHaplogroup: 'D1', mtBranchId: 'mt-D1',
    ancestrySummary: 'From the caves where Peter Lund dug in the 1840s. Despite their distinctive skulls, the Lagoa Santa people are ancestral Native Americans.',
    citation: PAPER.MorenoMayarScience2018,
  },
  {
    ...SITE.lapa, id: 'adna-lapa-do-santo-cp23', sampleId: 'Lapa do Santo CP23', aadrId: 'CP23',
    year: -7650, dateLabel: '8250–7050 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'D4h3a', mtBranchId: 'mt-D4h3a',
    ancestrySummary: 'She carried D4h3a, the same rare maternal line as Anzick-1, far to the south.',
    citation: PAPER.PosthNakatsukaCell2018,
  },
  {
    ...SITE.lapa, id: 'adna-lapa-do-santo-cp25', sampleId: 'Lapa do Santo CP25', aadrId: 'CP25',
    year: -7651, dateLabel: '7730–7590 BCE', sex: 'M',
    yHaplogroup: 'Q1b1a1a (Q-M848)', yBranchId: 'y-Q-M3', mtHaplogroup: 'A2', mtBranchId: 'mt-A2',
    ancestrySummary: 'People at this site had ancestry linked to Clovis-related groups. Later South Americans have much less of it, so another wave followed.',
    citation: PAPER.PosthNakatsukaCell2018,
  },
  {
    ...SITE.mayahak, id: 'adna-mayahak-cab-pek-i3443', sampleId: 'Mayahak Cab Pek I3443', aadrId: 'I3443',
    year: -7351, dateLabel: '7470–7190 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'D4h3a', mtBranchId: 'mt-D4h3a',
    ancestrySummary: 'She lived in Belize 6,000 years before Maya cities. D4h3a appears here again, along the route south.',
    citation: PAPER.PosthNakatsukaCell2018,
  },
  {
    ...SITE.cuncaicha, id: 'adna-cuncaicha-cp29', sampleId: 'Cuncaicha CP29', aadrId: 'CP29',
    year: -7055, dateLabel: '7290–6820 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'A2ao', mtBranchId: 'mt-A2',
    ancestrySummary: 'She lived at about 4,500 m above sea level, one of the highest early settlements known.',
    citation: PAPER.PosthNakatsukaCell2018,
  },
  {
    ...SITE.kennewick, id: 'adna-kennewick-man', sampleId: 'Kennewick Man', aadrId: 'kennewick',
    year: -6802, dateLabel: '7250–6390 BCE', sex: 'M',
    yHaplogroup: 'Q1b1a1a (Q-M848)', yBranchId: 'y-Q-M3', mtHaplogroup: 'X2a', mtBranchId: 'mt-X2a',
    ancestrySummary: 'Called the Ancient One. DNA linked him to tribes of the Columbia Plateau after years in court, and he was reburied in 2017.',
    citation: PAPER.RasmussenNature2015, aadrFlag: 'critical',
  },
  {
    ...SITE.lauricocha, id: 'adna-lauricocha-i0038', sampleId: 'Lauricocha I0038', aadrId: 'I0038',
    year: -6675, dateLabel: '6780–6570 BCE', sex: 'M',
    yHaplogroup: 'Q1b1a2a (Q-Z781)', yBranchId: 'y-Q-M242', mtHaplogroup: 'A2+(64)+16129', mtBranchId: 'mt-A2',
    ancestrySummary: 'An early highlander of central Peru. Ancestry in the Andes shows long continuity from about 9,000 years ago.',
    citation: PAPER.PosthNakatsukaCell2018,
  },
  {
    ...SITE.arroyo, id: 'adna-arroyo-seco-i2230', sampleId: 'Arroyo Seco I2230', aadrId: 'I2230',
    year: -6624, dateLabel: '7030–6430 BCE', sex: 'M',
    yHaplogroup: 'Q1b1a2 (Q-CTS2730)', yBranchId: 'y-Q-M242', mtHaplogroup: 'C1b', mtBranchId: 'mt-C1',
    ancestrySummary: 'A hunter of the Pampas. His group is related to later people of the Southern Cone.',
    citation: PAPER.PosthNakatsukaCell2018,
  },
  {
    ...SITE.arroyo, id: 'adna-arroyo-seco-i7086', sampleId: 'Arroyo Seco I7086', aadrId: 'I7086',
    year: -5808, dateLabel: '5970–5720 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'D1g', mtBranchId: 'mt-D1',
    ancestrySummary: 'She carried D1g, a branch that began in the Southern Cone and is still found there.',
    citation: PAPER.PosthNakatsukaCell2018,
  },
  {
    ...SITE.bigbar, id: 'adna-big-bar-19651', sampleId: 'Big Bar (19651)', aadrId: '19651',
    year: -3716, dateLabel: '3800–3640 BCE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'A2', mtBranchId: 'mt-A2',
    ancestrySummary: 'Her lineage split from other Native Americans before the northern and southern branches formed.',
    citation: PAPER.MorenoMayarScience2018,
  },
  {
    ...SITE.rieles, id: 'adna-los-rieles-i1753', sampleId: 'Los Rieles I1753', aadrId: 'I1753',
    year: -3145, dateLabel: '3360–2930 BCE', sex: 'M',
    yHaplogroup: 'Q1b1a1a (Q-M3)', yBranchId: 'y-Q-M3', mtHaplogroup: 'C1b', mtBranchId: 'mt-C1',
    ancestrySummary: 'He came from the Pacific coast of Chile, where an older burial at the same site links to Anzick-1.',
    citation: PAPER.PosthNakatsukaCell2018,
  },
  {
    ...SITE.saqqaq, id: 'adna-inuk-saqqaq', sampleId: 'Inuk (Saqqaq)', aadrId: 'Inuk',
    year: -1935, dateLabel: '2220–1650 BCE', sex: 'M',
    yHaplogroup: 'Q1a1b (Q-Z36017)', yBranchId: 'y-Q-M242', mtHaplogroup: 'D2a1', mtBranchId: 'mt-D4',
    ancestrySummary: 'The first ancient human genome ever published, from a tuft of hair. His people crossed from Siberia separately from the ancestors of Native Americans and Inuit.',
    citation: PAPER.RasmussenNature2010,
  },
  {
    ...SITE.dorset, id: 'adna-dorset-marc1491', sampleId: 'Dorset MARC1491', aadrId: 'MARC1491',
    year: 400, dateLabel: '1–800 CE', sex: 'M',
    yHaplogroup: 'Q1a1b (Q-Z36017)', yBranchId: 'y-Q-M242', mtHaplogroup: 'D2a1', mtBranchId: 'mt-D4',
    ancestrySummary: 'Paleo-Inuit lived in the eastern Arctic for about 4,000 years with little mixing, until the Thule ancestors of Inuit arrived.',
    citation: PAPER.RaghavanScience2014,
  },
  {
    ...SITE.brujo, id: 'adna-moche-i2238', sampleId: 'Moche I2238', aadrId: 'I2238',
    year: 400, dateLabel: '200–600 CE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'D1', mtBranchId: 'mt-D1',
    ancestrySummary: 'She lived near the Moche ceremonial center where the Lady of Cao was buried. North coast ancestry remained distinct from that of the highlands.',
    citation: PAPER.NakatsukaCell2020,
  },
  {
    ...SITE.toluquilla, id: 'adna-toluquilla-2417q', sampleId: 'Toluquilla 2417Q', aadrId: '2417Q',
    year: 769, dateLabel: '671–867 CE', sex: 'M',
    yHaplogroup: 'Q1b1a1a (Q-M3)', yBranchId: 'y-Q-M3', mtHaplogroup: 'B2l', mtBranchId: 'mt-B2',
    ancestrySummary: 'From a hilltop town on the northern edge of Mesoamerica. The population stayed the same through a severe drought about 1,100 years ago.',
    citation: PAPER.IslasScience2023,
  },
  {
    ...SITE.chichen, id: 'adna-chichen-itza-ych001', sampleId: 'Chichén Itzá YCH001', aadrId: 'YCH001',
    year: 889, dateLabel: '773–976 CE', sex: 'M',
    yHaplogroup: 'Q1b1a1a', yBranchId: 'y-Q-M3', mtHaplogroup: 'B2l', mtBranchId: 'mt-B2',
    ancestrySummary: 'One of 64 boys buried in an underground chamber near the Sacred Cenote. Many were close relatives, and two pairs were identical twins.',
    citation: PAPER.BarqueraKrauseNature2024,
  },
  {
    ...SITE.tiwanaku, id: 'adna-tiwanaku-i0977', sampleId: 'Tiwanaku I0977', aadrId: 'I0977',
    year: 960, dateLabel: '900–1025 CE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'C1c', mtBranchId: 'mt-C1',
    ancestrySummary: 'A resident of the city by Lake Titicaca. Its core population shows continuity with the people of the area before and after the state.',
    citation: PAPER.NakatsukaCell2020,
  },
  {
    ...SITE.akapana, id: 'adna-akapana-tw008', sampleId: 'Akapana TW008', aadrId: 'TW008',
    year: 929, dateLabel: '778–989 CE', sex: 'M',
    yHaplogroup: 'Q1b1a1a (Q-M3)', yBranchId: 'y-Q-M3', mtHaplogroup: 'B2', mtBranchId: 'mt-B2',
    ancestrySummary: 'From an offering at the Akapana platform. People placed there came from several regions, one with Amazonian ancestry.',
    citation: PAPER.PopovicBacaSciAdv2021,
  },
  {
    ...SITE.preacher, id: 'adna-preachers-cave-pc537', sampleId: 'Preacher’s Cave PC537', aadrId: 'PC537',
    year: 957, dateLabel: '892–1022 CE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'B2', mtBranchId: 'mt-B2',
    ancestrySummary: 'The first high-quality ancient genome from the Caribbean. She was a Lucayan, and Puerto Ricans today carry ancestry closely related to hers.',
    citation: PAPER.SchroederPNAS2018,
  },
  {
    ...SITE.chaco, id: 'adna-chaco-i2715-room-33', sampleId: 'Chaco I2715 (Room 33)', aadrId: 'I2715',
    year: 1007, dateLabel: '991–1025 CE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'B2y1', mtBranchId: 'mt-B2',
    ancestrySummary: 'She was buried in Room 33. Nine people buried in this room over about 330 years shared the maternal line B2y1, which points to power passing through mothers.',
    citation: PAPER.KennettNatureCommunications2017,
  },
  {
    ...SITE.chaco, id: 'adna-chaco-i2716-room-33', sampleId: 'Chaco I2716 (Room 33)', aadrId: 'I2716',
    year: 1016, dateLabel: '992–1034 CE', sex: 'M',
    yHaplogroup: 'Q1b1a2 (Q-CTS2730)', yBranchId: 'y-Q-M242', mtHaplogroup: 'B2y1', mtBranchId: 'mt-B2',
    ancestrySummary: 'A man of the same dynasty. He received his place through the maternal line that he shares with the others in Room 33.',
    citation: PAPER.KennettNatureCommunications2017,
  },
  {
    ...SITE.canimar, id: 'adna-canimar-abajo-cao001', sampleId: 'Canímar Abajo CAO001', aadrId: 'CAO001',
    year: 1101, dateLabel: '1035–1159 CE', sex: 'M',
    yHaplogroup: 'Q1b1a1a (Q-M848)', yBranchId: 'y-Q-M3', mtHaplogroup: 'C1d1', mtBranchId: 'mt-C1',
    ancestrySummary: 'Archaic Age Cubans descended from an earlier migration than the Taíno. Almost no trace of them remains today.',
    citation: PAPER.NagelePosthScience2020,
  },
  {
    ...SITE.yamana, id: 'adna-yaghan-ipy10', sampleId: 'Yaghan IPY10', aadrId: 'IPY10',
    year: 1175, dateLabel: '1048–1266 CE', sex: 'M',
    yHaplogroup: 'Q1b1a1a (Q-M3)', yBranchId: 'y-Q-M3', mtHaplogroup: 'C1b', mtBranchId: 'mt-C1',
    ancestrySummary: 'One of the sea nomads of the southern tip of the Americas. Living Yaghan and Kawésqar people descend from the same population.',
    citation: PAPER.delaFuentePNAS2018,
  },
  {
    ...SITE.lucier, id: 'adna-lucier-ck-03', sampleId: 'Lucier CK-03', aadrId: 'CK-03',
    year: 1283, dateLabel: '1223–1384 CE', sex: 'M',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'X2a1c', mtBranchId: 'mt-X2a',
    ancestrySummary: 'He carried X2a, a maternal line that is found only in northern North America. Coverage is too low to place his Y chromosome.',
    citation: PAPER.ScheibScience2018, aadrFlag: 'questionable',
  },
  {
    ...SITE.andres, id: 'adna-andres-i8549', sampleId: 'Andrés I8549', aadrId: 'I8549',
    year: 1262, dateLabel: '1228–1280 CE', sex: 'M',
    yHaplogroup: 'Q1b1a1a (Q-M3)', yBranchId: 'y-Q-M3', mtHaplogroup: 'A2+(64)', mtBranchId: 'mt-A2',
    ancestrySummary: 'A Taíno man. The ancestors of the Taíno came from northern South America, and people of the Caribbean today still carry their DNA.',
    citation: PAPER.FernandesSirakNature2020,
  },
  {
    ...SITE.union, id: 'adna-la-union-i7970', sampleId: 'La Unión I7970', aadrId: 'I7970',
    year: 1350, dateLabel: '1309–1403 CE', sex: 'M',
    yHaplogroup: 'Q1b1a1a (Q-M848)', yBranchId: 'y-Q-M3', mtHaplogroup: 'C1b2', mtBranchId: 'mt-C1',
    ancestrySummary: 'He lived on the north coast of Hispaniola about 150 years before Columbus landed there. C1b2 is still common in Puerto Rico and the Dominican Republic.',
    citation: PAPER.FernandesSirakNature2020,
  },
  {
    ...SITE.chumash, id: 'adna-chumash-i2706', sampleId: 'Chumash I2706', aadrId: 'I2706',
    year: 1329, dateLabel: '1277–1391 CE', sex: 'M',
    yHaplogroup: 'Q1b1a (Q-L54)', yBranchId: 'y-Q-M242', mtHaplogroup: 'A2', mtBranchId: 'mt-A2',
    ancestrySummary: 'An islander of the Santa Barbara Channel. The Chumash region shows thousands of years of genetic continuity.',
    citation: PAPER.NakatsukaNature2023,
  },
  {
    ...SITE.machu, id: 'adna-inca-era-i1743', sampleId: 'Inca-era I1743', aadrId: 'I1743',
    year: 1455, dateLabel: '1430–1485 CE', sex: 'M',
    yHaplogroup: 'Q1b1a1a (Q-M3)', yBranchId: 'y-Q-M3', mtHaplogroup: 'A2+(64)', mtBranchId: 'mt-A2',
    ancestrySummary: 'AADR files him under Machu Picchu, and the original study calls the group San Sebastián, Cusco. A separate 2023 study of 34 people buried at Machu Picchu found that they came from across the Inca Empire.',
    citation: PAPER.NakatsukaCell2020,
  },
  {
    ...SITE.campeche, id: 'adna-campeche-i10861', sampleId: 'Campeche I10861', aadrId: 'I10861',
    year: 1610, dateLabel: '1540–1680 CE', sex: 'M',
    yHaplogroup: 'Q1b1a1a1e2 (Q-Y12421)', yBranchId: 'y-Q-M3', mtHaplogroup: 'B2+16278', mtBranchId: 'mt-B2',
    ancestrySummary: 'A Maya man buried in one of the first colonial cemeteries in the Americas. Most of the ten people sequenced were local Maya.',
    citation: PAPER.TieslerSedigAntiquity2022,
  },
  {
    ...SITE.campeche, id: 'adna-campeche-i8558', sampleId: 'Campeche I8558', aadrId: 'I8558',
    year: 1610, dateLabel: '1540–1680 CE', sex: 'M',
    yHaplogroup: 'I2a1b1a2b1a1b (I-Y15788)', yBranchId: 'y-I2a', mtHaplogroup: 'X2d2', mtBranchId: 'mt-X2',
    ancestrySummary: 'A European man in the same cemetery, with lines that are common in Europe.',
    citation: PAPER.TieslerSedigAntiquity2022,
  },
  {
    ...SITE.campeche, id: 'adna-campeche-i10860', sampleId: 'Campeche I10860', aadrId: 'I10860',
    year: 1610, dateLabel: '1540–1680 CE', sex: 'F',
    yHaplogroup: null, yBranchId: null, mtHaplogroup: 'L3e2b+152', mtBranchId: 'mt-L3',
    ancestrySummary: 'A woman of African ancestry, among the first Africans brought to New Spain. Her L3e2b line is common in West and Central Africa.',
    citation: PAPER.TieslerSedigAntiquity2022,
  },
];

/* ============================================================================
 * PATERNAL TREE (Y-DNA)
 * ========================================================================== */

/** The first node is the root, and every parent comes before its children. */
export const Y_DNA_PHYLOGENY: HaplogroupNode[] = [
  {
    id: 'y-MRCA', parentId: null, label: 'Y-MRCA', definingMutation: 'Root of the paternal tree', ageKa: 254,
    originLabel: 'Africa, exact place unknown', originCoord: [18, 6], color: '#F4C430',
    story: 'The most recent man from whom every living man descends in an unbroken line of fathers. He was one of many people alive at the time, and the other paternal lines have since died out.',
    dispersalPath: [[18, 6], [25, 5], [30, 5]], wikiSlug: 'Y-chromosomal_Adam',
  },
  {
    id: 'y-A00', parentId: 'y-MRCA', label: 'A00', definingMutation: 'AF6 / L1284', ageKa: 254,
    originLabel: 'West-Central Africa', originCoord: [10.5, 5.9], color: '#FBBF24',
    story: 'The first branch to split from all others. It was discovered in 2013 through an African American man’s DNA test, is found today in western Cameroon, and appears in a boy buried at Shum Laka 8,000 years ago.',
    dispersalPath: [[18, 6], [14, 5.8], [10.5, 5.9]], wikiSlug: 'Haplogroup_A_(Y-DNA)',
  },
  {
    id: 'y-A1b', parentId: 'y-MRCA', label: 'A1b', definingMutation: 'P108', ageKa: 133,
    originLabel: 'Eastern or central Africa', originCoord: [30, 5], color: '#F59E0B',
    story: 'The parent of almost every living paternal line. Its African side branch, A1b1, is common among Khoe-San men of southern Africa and Nilotic peoples of the upper Nile.',
    dispersalPath: [[30, 5], [32, -6], [30, -16], [24, -27]], wikiSlug: 'Haplogroup_A_(Y-DNA)',
  },
  {
    id: 'y-BT', parentId: 'y-A1b', label: 'BT', definingMutation: 'M42 / M94', ageKa: 131,
    originLabel: 'Eastern Africa', originCoord: [35, 6], color: '#FB923C',
    story: 'Every paternal line except A descends from BT. It split into B, which stayed in Africa, and CT, which includes all lines outside Africa.',
    dispersalPath: [[30, 5], [35, 6]], wikiSlug: 'Haplogroup_BT',
  },
  {
    id: 'y-B', parentId: 'y-BT', label: 'B', definingMutation: 'M60', ageKa: 88,
    originLabel: 'Eastern or central Africa', originCoord: [31, 1], color: '#F97316',
    story: 'A line of African hunter-gatherers. It is frequent among the Mbuti, Baka, and Hadza, and in ancient foragers from Malawi, Tanzania, and Cameroon.',
    dispersalPath: [[35, 6], [31, 1], [24, 1], [14, 3]], sidePaths: [[[31, 1], [34.5, -5], [33.7, -12]]], wikiSlug: 'Haplogroup_B-M60',
  },
  {
    id: 'y-CT', parentId: 'y-BT', label: 'CT', definingMutation: 'M168', ageKa: 88,
    originLabel: 'Northeast Africa', originCoord: [38, 9], color: '#F87171',
    story: 'The trunk of the Out of Africa dispersal. All paternal lines native to Eurasia, Oceania, and the Americas descend from CT, as does E in Africa.',
    dispersalPath: [[35, 6], [38, 9], [37.5, 15], [34, 24], [34.5, 30], [38, 32]], wikiSlug: 'Haplogroup_CT',
  },
  {
    id: 'y-DE', parentId: 'y-CT', label: 'DE', definingMutation: 'M1 (YAP)', ageKa: 69,
    originLabel: 'Northeast Africa or Southwest Asia', originCoord: [36, 18], color: '#FB7185',
    story: 'DE links two distant branches: D in Tibet, Japan, and the Andaman Islands, and E in Africa. Whether it arose in Africa or in Asia is an open question.',
    dispersalPath: [[38, 9], [37, 13.5], [36, 18]], wikiSlug: 'Haplogroup_DE',
  },
  {
    id: 'y-D', parentId: 'y-DE', label: 'D', definingMutation: 'CTS3946', ageKa: 65,
    originLabel: 'Asia', originCoord: [98, 30], color: '#E879F9',
    story: 'An early line in East Asia, now common only at its edges. About half of Tibetan men and a third of Japanese men carry it. In Japan it comes from the Jōmon.',
    dispersalPath: [[36, 18], [38, 28], [47, 31], [60, 31], [74, 28], [88, 27], [98, 30], [108, 34], [118, 36], [127, 36.5], [137, 36]], wikiSlug: 'Haplogroup_D-M174',
  },
  {
    id: 'y-E', parentId: 'y-DE', label: 'E', definingMutation: 'M96', ageKa: 65,
    originLabel: 'Eastern Africa', originCoord: [37, 8], color: '#EF4444',
    story: 'The most common paternal haplogroup in Africa. Its two main branches took different routes: E1b1a west and south, and E1b1b north.',
    dispersalPath: [[36, 18], [36, 13], [37, 8]], wikiSlug: 'Haplogroup_E-M96',
  },
  {
    id: 'y-E1b1a', parentId: 'y-E', label: 'E1b1a', definingMutation: 'V38 (includes M2)', ageKa: 39,
    originLabel: 'Eastern Africa, expanded from West Africa', originCoord: [10, 8], color: '#F05252',
    story: 'E-M2, its main branch, spread with Bantu-speaking farmers from the Cameroon–Nigeria border across half of Africa. It is also the most common paternal line in the African diaspora of the Americas.',
    dispersalPath: [[37, 8], [25, 11], [10, 8], [12, 4], [18, -3], [25, -10], [30, -19], [31, -27]], sidePaths: [[[18, -3], [29, -2], [36, -4], [38.5, -8]]], wikiSlug: 'Haplogroup_E-V38',
  },
  {
    id: 'y-E1b1b', parentId: 'y-E', label: 'E1b1b', definingMutation: 'M215', ageKa: 39,
    originLabel: 'Horn of Africa', originCoord: [41, 9], color: '#F43F5E',
    story: 'The paternal line of the Iberomaurusians of Morocco and the Natufians of the Levant. Its branches are common today in the Horn, North Africa, the Near East, and the Balkans, and it is a major line among both Jewish and Arab men.',
    dispersalPath: [[37, 8], [41, 9], [38.5, 15], [34, 22], [32, 29], [35.3, 32]], wikiSlug: 'Haplogroup_E-M215',
  },
  {
    id: 'y-E-M78', parentId: 'y-E1b1b', label: 'E-M78', definingMutation: 'M78 (E1b1b1a1)', ageKa: 20,
    originLabel: 'Northeast Africa', originCoord: [29, 25], color: '#FDA4AF',
    story: 'Found in Morocco 14,500 years ago and in farmers of ʿAin Ghazal. One branch, E-V13, later became frequent in the Balkans and Greece.',
    dispersalPath: [[34, 22], [29, 25], [31, 30.5], [35.5, 32.5], [36.5, 37], [30, 39], [23, 41]], sidePaths: [[[29, 25], [18, 29], [7, 33.5], [-2.4, 34.7]]], wikiSlug: 'Haplogroup_E-V68',
  },
  {
    id: 'y-E-M81', parentId: 'y-E1b1b', label: 'E-M81', definingMutation: 'M81 (E1b1b1b1a)', ageKa: 14,
    originLabel: 'Maghreb', originCoord: [-5, 33], color: '#FCA5A5',
    story: 'The main paternal line of Amazigh peoples. Although the branch is old, nearly all its living carriers share one ancestor from only 2,000–3,000 years ago. It reached the Canary Islands with the Guanches and Iberia in several periods.',
    dispersalPath: [[32, 29], [20, 30.5], [9, 33.5], [1, 34.5], [-5, 33], [-9, 30], [-13, 28.2], [-16.5, 28.3]], sidePaths: [[[-5, 33], [-5.5, 36.3], [-3.6, 37.2], [-0.5, 39.4]]], wikiSlug: 'Haplogroup_E-Z827',
  },
  {
    id: 'y-CF', parentId: 'y-CT', label: 'CF', definingMutation: 'P143', ageKa: 69,
    originLabel: 'Southwest Asia', originCoord: [45, 28], color: '#5CE1E6',
    story: 'The ancestor of about nine in ten paternal lines outside Africa. It split into C and F within a few thousand years, a sign of rapid spread.',
    dispersalPath: [[38, 32], [45, 28]], wikiSlug: 'Haplogroup_CF',
  },
  {
    id: 'y-C', parentId: 'y-CF', label: 'C', definingMutation: 'M130', ageKa: 66,
    originLabel: 'South or Southwest Asia', originCoord: [75, 22], color: '#2DD4BF',
    story: 'One of the first lines across Eurasia. It appears in Ice Age Europe at Goyet and Sunghir and in Mesolithic Spain, and today is common in Mongolia, Kazakhstan, Polynesia, and Aboriginal Australia.',
    dispersalPath: [[45, 28], [56, 29], [66, 27], [75, 22], [87, 24], [98, 24], [106, 30], [112, 39], [106, 47]], sidePaths: [[[45, 28], [40, 37], [31, 47], [20, 48], [5, 49], [-5, 43]], [[98, 24], [102, 5], [111, -7.4], [124, -9.5], [132, -14]]], wikiSlug: 'Haplogroup_C-M130',
  },
  {
    id: 'y-F', parentId: 'y-CF', label: 'F', definingMutation: 'M89', ageKa: 66,
    originLabel: 'South or Southwest Asia', originCoord: [73, 25], color: '#38BDF8',
    story: 'The parent of G, H, I, J, and K, and so of most men alive today. A basal form was carried by a man at Bacho Kiro 43,000 years ago.',
    dispersalPath: [[45, 28], [54, 31], [64, 30], [73, 25]], wikiSlug: 'Haplogroup_F-M89',
  },
  {
    id: 'y-G2a', parentId: 'y-F', label: 'G2a', definingMutation: 'P15', ageKa: 21,
    originLabel: 'Anatolia or the Caucasus', originCoord: [37, 38.5], color: '#A3E635',
    story: 'The signature line of Europe’s first farmers, carried from Anatolia as far as Spain and Germany. Ötzi had it. It is rare in most of Europe today and frequent in the Caucasus.',
    dispersalPath: [[73, 25], [60, 33], [48, 35], [37, 38.5], [29, 40.3], [22, 43], [16, 47.5], [10, 49]], sidePaths: [[[22, 43], [15, 41], [9, 44.5], [3, 43], [-1, 41]]], wikiSlug: 'Haplogroup_G-M201',
  },
  {
    id: 'y-H', parentId: 'y-F', label: 'H', definingMutation: 'L901', ageKa: 48,
    originLabel: 'South Asia', originCoord: [77, 18], color: '#4ADE80',
    story: 'A line that is centered on India, where about a quarter of men carry it. Romani men brought it to Europe about 1,000 years ago, and a rare early branch came with Neolithic farmers.',
    dispersalPath: [[73, 25], [77, 18], [79, 11]], wikiSlug: 'Haplogroup_H_(Y-DNA)',
  },
  {
    id: 'y-IJ', parentId: 'y-F', label: 'IJ', definingMutation: 'M429', ageKa: 47,
    originLabel: 'Southwest Asia', originCoord: [47, 35], color: '#60A5FA',
    story: 'The common source of Europe’s I and the Near East’s J. The split between them is about 43,000 years old, close to the arrival of modern humans in Europe.',
    dispersalPath: [[73, 25], [62, 32], [53, 35], [47, 35]], wikiSlug: 'Haplogroup_IJ',
  },
  {
    id: 'y-I1', parentId: 'y-IJ', label: 'I1', definingMutation: 'M253', ageKa: 27,
    originLabel: 'Europe, expanded from Scandinavia', originCoord: [14, 57.5], color: '#93C5FD',
    story: 'The most common line in Sweden. All living carriers descend from one man of about 4,600 years ago. It spread with Germanic-speaking peoples and Vikings.',
    dispersalPath: [[47, 35], [38, 40], [27, 43], [20, 49], [11, 53], [10, 56.5], [14, 57.5]], sidePaths: [[[10, 56.5], [6.5, 52.5], [0, 52.5]]], wikiSlug: 'Haplogroup_I-M253',
  },
  {
    id: 'y-I2a', parentId: 'y-IJ', label: 'I2a', definingMutation: 'L460', ageKa: 22,
    originLabel: 'Southern or southeastern Europe', originCoord: [20, 45], color: '#818CF8',
    story: 'The main paternal line of western hunter-gatherers. It survived the arrival of farmers, rose again in the megalith builders of the west, and is frequent today in the western Balkans and Sardinia.',
    dispersalPath: [[47, 35], [38, 40], [27, 43], [20, 45], [12, 47], [5, 48], [-1, 52.5], [-7, 53.3]], sidePaths: [[[5, 48], [1, 43], [-4, 40]]], wikiSlug: 'Haplogroup_I-M438',
  },
  {
    id: 'y-J1', parentId: 'y-IJ', label: 'J1', definingMutation: 'M267', ageKa: 32,
    originLabel: 'Caucasus, Zagros, or northern Mesopotamia', originCoord: [43, 37.5], color: '#FDE047',
    story: 'It appears in Caucasus foragers 13,000 years ago and in Canaanites of Megiddo, Hazor, and Sidon. Today it is the most common line on the Arabian Peninsula and is frequent among Levantine Arabs and Jews, including many men of Cohen tradition.',
    dispersalPath: [[47, 35], [43, 37.5], [39.5, 35.5], [36, 32.5], [38, 28], [43, 23], [45, 16]], sidePaths: [[[36, 32.5], [31, 30], [20, 30.3], [8, 34]]], wikiSlug: 'Haplogroup_J-M267',
  },
  {
    id: 'y-J2', parentId: 'y-IJ', label: 'J2', definingMutation: 'M172', ageKa: 32,
    originLabel: 'Northern Mesopotamia, Zagros, or Caucasus', originCoord: [44, 36.5], color: '#FACC15',
    story: 'It spread with farmers, herders, and later cities from the Fertile Crescent to Greece, Italy, and India. Minoans, Canaanites, and medieval Ashkenazi Jews all carried it.',
    dispersalPath: [[47, 35], [44, 36.5], [37, 37.5], [30, 38.5], [23, 39.5], [16.5, 40.7], [12.5, 42]], sidePaths: [[[44, 36.5], [52, 33], [62, 30], [72, 26]], [[37, 37.5], [35.5, 33]]], wikiSlug: 'Haplogroup_J-M172',
  },
  {
    id: 'y-K', parentId: 'y-F', label: 'K', definingMutation: 'M9', ageKa: 47,
    originLabel: 'Southwest or South Asia', originCoord: [68, 33], color: '#A78BFA',
    story: 'An explosive split that produced L, T, N, O, P, and the main lines of New Guinea. The Ust’-Ishim man and the Tianyuan man stand close to its base.',
    dispersalPath: [[73, 25], [71, 29], [68, 33]], wikiSlug: 'Haplogroup_K-M9',
  },
  {
    id: 'y-T1a', parentId: 'y-K', label: 'T1a', definingMutation: 'M70', ageKa: 27,
    originLabel: 'Near East', originCoord: [42, 35], color: '#C4B5FD',
    story: 'Uncommon today, but carried by nearly every man in the Chalcolithic cave of Peqiʿin and by Neolithic farmers in Morocco. It is most frequent now in parts of the Horn of Africa.',
    dispersalPath: [[68, 33], [56, 34], [47, 34], [42, 35], [35.5, 33], [33.8, 29.5], [36, 17], [43, 10]], sidePaths: [[[33.8, 29.5], [20, 30.3], [8, 34], [-6, 34]]], wikiSlug: 'Haplogroup_T-M184',
  },
  {
    id: 'y-N1c', parentId: 'y-K', label: 'N1c', definingMutation: 'TAT / M46 (N1a1)', ageKa: 14,
    originLabel: 'Northeast Asia', originCoord: [115, 48], color: '#D8B4FE',
    story: 'It crossed all of northern Eurasia, from the Amur region to the Baltic, together with the spread of Uralic languages. It is the main line of Finnish and Yakut men, and some Vikings and Magyars carried it.',
    dispersalPath: [[68, 33], [80, 43], [98, 43], [115, 48], [108, 56], [85, 60], [62, 61], [42, 62], [27, 62]], sidePaths: [[[108, 56], [122, 61], [130, 62]]], wikiSlug: 'Haplogroup_N-M231',
  },
  {
    id: 'y-O-M175', parentId: 'y-K', label: 'O', definingMutation: 'M175', ageKa: 37,
    originLabel: 'Southern China or Southeast Asia', originCoord: [110, 26], color: '#C084FC',
    story: 'The paternal line of most men in East and Southeast Asia. It grew with millet and rice farming, and Austronesian sailors took it to Taiwan, the Philippines, and Vanuatu.',
    dispersalPath: [[68, 33], [80, 27.5], [96, 25], [110, 26], [118, 25.5], [121, 23.8], [121, 16], [124.5, 8], [120, -3]], sidePaths: [[[110, 26], [113, 34], [116, 40], [127, 37.5]]], wikiSlug: 'Haplogroup_O-M175',
  },
  {
    id: 'y-P', parentId: 'y-K', label: 'P', definingMutation: 'P295 / M45', ageKa: 45,
    originLabel: 'Southeast or Central Asia, shown here in the Altai', originCoord: [87, 50], color: '#F9A8D4',
    story: 'The parent of Q and R. The two Yana men, who lived in the Arctic 32,000 years ago, belonged to P1, just before Q and R separated.',
    dispersalPath: [[68, 33], [71, 41], [79, 47], [87, 50]], sidePaths: [[[87, 50], [105, 58], [125, 67], [135.4, 70.7]]], wikiSlug: 'Haplogroup_P1_(Y-DNA)',
  },
  {
    id: 'y-Q-M242', parentId: 'y-P', label: 'Q', definingMutation: 'M242', ageKa: 32,
    originLabel: 'South Siberia', originCoord: [92, 53], color: '#F472B6',
    story: 'The founding paternal line of the Americas. The Anzick child carried it, as did Paleo-Inuit of Greenland, who came in a separate migration. It is still found across Siberia.',
    dispersalPath: [[87, 50], [92, 53], [105, 58], [122, 62], [142, 65], [160, 66.5], [178, 66.5], [190, 65.6]], wikiSlug: 'Haplogroup_Q-M242',
  },
  {
    id: 'y-Q-M3', parentId: 'y-Q-M242', label: 'Q-M3', definingMutation: 'M3', ageKa: 15,
    originLabel: 'Beringia or North America', originCoord: [-150, 64.5], color: '#EC4899',
    story: 'The most common paternal line of Indigenous Americans, from Kennewick Man to the Taíno, Tiwanaku, and Patagonia. Most of its branches formed in a few centuries as people spread south.',
    dispersalPath: [[190, 65.6], [200, 65], [210, 64.5], [225, 61], [237, 54], [245, 46], [255, 35], [260, 20], [268, 15.5], [277.5, 8.8], [284, 3], [282, -6], [289, -16], [292, -30], [290, -46]], sidePaths: [[[284, 3], [293, 8], [298.7, 10.4], [298.5, 16], [289.5, 18.8], [282, 22]], [[289, -16], [302, -14], [316, -19.5]]], wikiSlug: 'Haplogroup_Q-M3',
  },
  {
    id: 'y-R', parentId: 'y-P', label: 'R', definingMutation: 'M207', ageKa: 32,
    originLabel: 'South Siberia', originCoord: [103.5, 52.9], color: '#34D399',
    story: 'The Mal’ta boy, who lived near Lake Baikal 24,000 years ago, is the oldest known carrier. His people were the Ancient North Eurasians. R2, a side branch, spread to Iran and India.',
    dispersalPath: [[87, 50], [96, 52.5], [103.5, 52.9], [88, 55.5], [70, 55], [54, 54]], wikiSlug: 'Haplogroup_R_(Y-DNA)',
  },
  {
    id: 'y-R1a', parentId: 'y-R', label: 'R1a', definingMutation: 'M420', ageKa: 23,
    originLabel: 'Eastern Europe', originCoord: [40, 54], color: '#10B981',
    story: 'Eastern hunter-gatherers carried it before it spread with Corded Ware people into Europe and with Sintashta-related herders to Central and South Asia. Today it is frequent from Poland to northern India.',
    dispersalPath: [[54, 54], [40, 54], [24, 52], [12, 51.5]], sidePaths: [[[40, 54], [60, 53], [68, 46], [67, 39], [72, 34.7], [77, 28.5]]], wikiSlug: 'Haplogroup_R1a',
  },
  {
    id: 'y-R1b', parentId: 'y-R', label: 'R1b', definingMutation: 'M343', ageKa: 23,
    originLabel: 'Western Eurasia', originCoord: [49, 51], color: '#6EE7B7',
    story: 'It reached Italy by 14,000 years ago with the Villabruna man. Other side branches lived on among the Botai, in the Tarim Basin, and as R-V88 in Chad and Cameroon.',
    dispersalPath: [[54, 54], [49, 51], [43, 47.5]], sidePaths: [[[43, 47.5], [30, 47], [20, 46], [12.2, 46.2]]], wikiSlug: 'Haplogroup_R1b',
  },
  {
    id: 'y-R1b-M269', parentId: 'y-R1b', label: 'R1b-M269', definingMutation: 'M269', ageKa: 13,
    originLabel: 'Pontic–Caspian steppe', originCoord: [43, 47.5], color: '#22D3EE',
    story: 'The most common line in western Europe. One branch, Z2103, belonged to Yamnaya men, and its sister L51 spread west with Bell Beaker people. Within a few centuries it replaced most earlier paternal lines in Britain and Iberia.',
    dispersalPath: [[43, 47.5], [33, 48], [24, 47], [17, 48.2], [10, 49.5], [4, 50], [-1.5, 52]], sidePaths: [[[43, 47.5], [56, 51.5], [72, 52.5], [86, 50.8]]], wikiSlug: 'Haplogroup_R-M269',
  },
  {
    id: 'y-R1b-DF27', parentId: 'y-R1b-M269', label: 'R1b-DF27', definingMutation: 'DF27 (branch of P312)', ageKa: 4.5,
    originLabel: 'Northern Iberia or southwest France', originCoord: [0.5, 43], color: '#67E8F9',
    story: 'The main paternal line of Spain, Portugal, and the Basque Country, from the Bronze Age onward. Spanish and Portuguese men later carried it to Latin America, where it is one of the most common lines.',
    dispersalPath: [[10, 49.5], [5, 47], [0.5, 43], [-3.5, 41.5], [-5.5, 38]], sidePaths: [[[0.5, 43], [1.5, 41.7], [-0.5, 39.5]]], wikiSlug: 'Haplogroup_R-M269',
  },
];

/* ============================================================================
 * MATERNAL TREE (mtDNA)
 * ========================================================================== */

/** The first node is the root, and every parent comes before its children. */
export const MT_DNA_PHYLOGENY: HaplogroupNode[] = [
  {
    id: 'mt-MRCA', parentId: null, label: 'mt-MRCA', definingMutation: 'Root of the maternal tree', ageKa: 177,
    originLabel: 'Eastern or southern Africa', originCoord: [32, -7], color: '#F4C430',
    story: 'Mitochondrial Eve, the most recent woman from whom every living person descends in an unbroken line of mothers. She lived among many other women and never met the man at the root of the paternal tree.',
    dispersalPath: [[32, -7], [34.5, -3], [35, 0.5]], wikiSlug: 'Mitochondrial_Eve',
  },
  {
    id: 'mt-L0', parentId: 'mt-MRCA', label: 'L0', definingMutation: '263, 1048, 3516A', ageKa: 140,
    originLabel: 'Southern Africa', originCoord: [24, -21], color: '#FBBF24',
    story: 'The oldest branch of the maternal tree. L0d and L0k are the main lines of Khoe-San peoples, and the Ballito Bay boy carried L0d. L0a later spread with Bantu speakers.',
    dispersalPath: [[32, -7], [28, -14], [24, -21], [20.5, -29]], wikiSlug: 'Haplogroup_L0',
  },
  {
    id: 'mt-L1-6', parentId: 'mt-MRCA', label: 'L1–6', definingMutation: '146, 182, 4312', ageKa: 170,
    originLabel: 'Eastern Africa', originCoord: [35, 0.5], color: '#F59E0B',
    story: 'The sister branch of L0. Everyone who doesn’t carry L0 belongs to it, inside and outside Africa.',
    dispersalPath: [[32, -7], [35, 0.5]], wikiSlug: 'Macro-haplogroup_L',
  },
  {
    id: 'mt-L1', parentId: 'mt-L1-6', label: 'L1', definingMutation: '3666, 7055, 7389', ageKa: 130,
    originLabel: 'Central Africa', originCoord: [14, 3], color: '#FB923C',
    story: 'A line of Central and West Africa. L1c is most frequent among rainforest hunter-gatherers, and the later burials at Shum Laka belong to it.',
    dispersalPath: [[35, 0.5], [26, 2], [14, 3], [9.5, 7], [2, 8.5]], wikiSlug: 'Haplogroup_L1',
  },
  {
    id: 'mt-L2-6', parentId: 'mt-L1-6', label: 'L2–6', definingMutation: '152, 2758, 7146', ageKa: 130,
    originLabel: 'Eastern Africa', originCoord: [37, 5], color: '#F97316',
    story: 'The trunk that holds L2, L3, and three rarer lines, L4, L5, and L6. Ancient foragers of Malawi and Tanzania carried L5.',
    dispersalPath: [[35, 0.5], [37, 5]], wikiSlug: 'Macro-haplogroup_L',
  },
  {
    id: 'mt-L2', parentId: 'mt-L2-6', label: 'L2', definingMutation: '2416, 8206, 9221', ageKa: 89,
    originLabel: 'West or central Africa', originCoord: [-3, 12.5], color: '#EF4444',
    story: 'About a third of sub-Saharan Africans carry L2. It is a main maternal line of the African diaspora in the Americas, and a rare branch, L2a1l2a, is found among Ashkenazi Jews.',
    dispersalPath: [[37, 5], [22, 10], [8, 12], [-3, 12.5], [-13, 13.5]], sidePaths: [[[8, 12], [12, 5], [20, -6], [30, -20]]], wikiSlug: 'Haplogroup_L2',
  },
  {
    id: 'mt-L3', parentId: 'mt-L2-6', label: 'L3', definingMutation: '769, 1018, 16311', ageKa: 70,
    originLabel: 'Horn of Africa', originCoord: [41, 10], color: '#F87171',
    story: 'The pivot of the Out of Africa story. Two of its daughters, M and N, are the source of every maternal line native to Eurasia, Oceania, and the Americas. Its other branches are common across Africa.',
    dispersalPath: [[37, 5], [39.5, 8], [41, 10]], sidePaths: [[[37, 5], [22, 9], [10, 8], [0, 9]]], wikiSlug: 'Haplogroup_L3',
  },
  {
    id: 'mt-M', parentId: 'mt-L3', label: 'M', definingMutation: '489, 10400, 14783', ageKa: 50,
    originLabel: 'South Asia', originCoord: [78, 20], color: '#2DD4BF',
    story: 'The most frequent maternal haplogroup in South Asia and very common in East Asia and Oceania. Ice Age Europeans such as Goyet Q116-1 also had it, and M1 returned to Africa.',
    dispersalPath: [[41, 10], [44, 13.5], [51, 17], [57, 23], [66, 26.5], [78, 20], [90, 24.5], [99, 18], [102, 4.5]], sidePaths: [[[102, 4.5], [111, -7.4], [124, -9.5], [132, -14]]], wikiSlug: 'Haplogroup_M_(mtDNA)',
  },
  {
    id: 'mt-C', parentId: 'mt-M', label: 'C', definingMutation: '3552A, 9545, 11914', ageKa: 27,
    originLabel: 'Northeast Asia', originCoord: [106, 50], color: '#38BDF8',
    story: 'A line of Siberia and Mongolia. C4 was the main maternal line of the Xiaohe mummies of the Tarim Basin, and it reached Visigothic Spain by an unknown route.',
    dispersalPath: [[90, 24.5], [100, 30], [104, 40], [106, 50]], sidePaths: [[[106, 50], [95, 47], [88.7, 40.4]]], wikiSlug: 'Haplogroup_C_(mtDNA)',
  },
  {
    id: 'mt-C1', parentId: 'mt-C', label: 'C1', definingMutation: '290–291 deletion', ageKa: 17,
    originLabel: 'Northeast Asia or Beringia', originCoord: [-158, 66], color: '#60A5FA',
    story: 'Three of its branches, C1b, C1c, and C1d, are founding maternal lines of the Americas. The baby from Upward Sun River carried C1, and C1b2 is still common in Puerto Rico and the Dominican Republic, a direct link to Taíno women. Rare sister branches turn up in Asia, in Iceland, and in a Mesolithic man from Karelia.',
    dispersalPath: [[106, 50], [118, 58], [138, 64.5], [160, 66.5], [178, 66.5], [190, 65.6], [202, 66], [218, 63], [236, 54], [246, 44], [256, 33], [261, 19], [277.5, 8.8], [285, 4], [294, 8], [298.7, 10.4], [298.5, 16], [289.5, 18.8]], sidePaths: [[[285, 4], [283, -8], [291, -17], [292, -35], [290, -50]]], wikiSlug: 'Haplogroup_C_(mtDNA)',
  },
  {
    id: 'mt-D4', parentId: 'mt-M', label: 'D4', definingMutation: '3010, 8414, 14668', ageKa: 25,
    originLabel: 'Northern East Asia', originCoord: [120, 42], color: '#818CF8',
    story: 'The most frequent maternal line in Japan and Korea and common across northern China. Ancient people of the Yellow River and the Amur region carried it.',
    dispersalPath: [[90, 24.5], [103, 30], [112, 36.5], [120, 42]], sidePaths: [[[112, 36.5], [118, 37], [127, 37], [137, 36]]], wikiSlug: 'Haplogroup_D_(mtDNA)',
  },
  {
    id: 'mt-D1', parentId: 'mt-D4', label: 'D1', definingMutation: '2092, 16325', ageKa: 16,
    originLabel: 'Beringia', originCoord: [-152, 64.8], color: '#A78BFA',
    story: 'A founding line of the Americas, carried by Spirit Cave Man and the people of Lagoa Santa. The branch D1g formed in the Southern Cone and is still found there.',
    dispersalPath: [[120, 42], [130, 52], [145, 62], [165, 66], [178, 66.5], [190, 65.6], [208, 64.8], [228, 58], [240, 45], [250, 34], [260, 20], [268, 15.5], [277.5, 8.8], [283, 0], [283, -10], [290, -20], [290, -36], [289, -50]], sidePaths: [[[290, -20], [303, -16], [316, -19.5]]], wikiSlug: 'Haplogroup_D_(mtDNA)',
  },
  {
    id: 'mt-D4h3a', parentId: 'mt-D4', label: 'D4h3a', definingMutation: '3396, 9458, 16342', ageKa: 15,
    originLabel: 'Beringia or the Pacific coast', originCoord: [-131, 56.5], color: '#C4B5FD',
    story: 'A rare founding line. It links the Anzick child in Montana with early skeletons in Belize and Brazil, and it is found today mostly along the Pacific side of the Americas.',
    dispersalPath: [[120, 42], [135, 53], [158, 62], [178, 65.5], [190, 65.6], [204, 61.5], [220, 60], [229, 56.5], [236, 47], [238, 39], [244, 31.5], [255, 21], [268, 14.8], [277.5, 8.8], [280, -1], [284, -13], [290, -24], [288, -40], [287, -50]], sidePaths: [[[236, 47], [249, 46]]], wikiSlug: 'Haplogroup_D_(mtDNA)',
  },
  {
    id: 'mt-N', parentId: 'mt-L3', label: 'N', definingMutation: '8701, 9540, 10873', ageKa: 60,
    originLabel: 'Southwest Asia', originCoord: [46, 30], color: '#5CE1E6',
    story: 'The second great branch outside Africa. Zlatý kůň and Oase 1 carried early forms. N1a was typical of the first farmers of central Europe, and N9b of the Jōmon.',
    dispersalPath: [[41, 10], [38, 18], [34.5, 28.5], [39, 31.5], [46, 30]], wikiSlug: 'Haplogroup_N_(mtDNA)',
  },
  {
    id: 'mt-A2', parentId: 'mt-N', label: 'A2', definingMutation: '8027, 12007, 16111', ageKa: 16,
    originLabel: 'Beringia', originCoord: [-155, 66], color: '#F472B6',
    story: 'A founding line of the Americas and the most common one in Mexico and Central America. It is also the main maternal line of Inuit and of many Maya, past and present.',
    dispersalPath: [[46, 30], [62, 37], [82, 47], [104, 53], [125, 61], [150, 66], [178, 66.5], [190, 65.6], [205, 66], [225, 62], [240, 53], [253, 40], [258, 25], [262, 18.5], [271, 16]], sidePaths: [[[205, 66], [230, 67.5], [262, 67], [291, 69], [307, 69.5]], [[271, 16], [277.5, 8.8], [284, 3], [283, -8], [288, -15]]], wikiSlug: 'Haplogroup_A_(mtDNA)',
  },
  {
    id: 'mt-X2', parentId: 'mt-N', label: 'X2', definingMutation: '195, 1719', ageKa: 19,
    originLabel: 'Near East', originCoord: [42, 38], color: '#F9A8D4',
    story: 'A thinly spread line of the Near East, Europe, and North Africa. It is found among the Druze and in Neolithic tombs from Ireland to Anatolia.',
    dispersalPath: [[46, 30], [44, 35], [42, 38], [31, 40], [22, 44], [12, 48], [-1, 52.5]], wikiSlug: 'Haplogroup_X_(mtDNA)',
  },
  {
    id: 'mt-X2a', parentId: 'mt-X2', label: 'X2a', definingMutation: '8913, 12397, 14502', ageKa: 14,
    originLabel: 'North America', originCoord: [-95, 48], color: '#EC4899',
    story: 'It is found only in Indigenous peoples of northern North America, most often around the Great Lakes. Kennewick Man had an early form. Its genome-wide context points to Beringia, not to a crossing from Europe.',
    dispersalPath: [[42, 38], [62, 50], [90, 54], [120, 61], [150, 66], [178, 66.5], [190, 65.6], [210, 64.5], [232, 56], [241, 47], [253, 47.5], [265, 48], [277, 43.5]], wikiSlug: 'Haplogroup_X_(mtDNA)',
  },
  {
    id: 'mt-R', parentId: 'mt-N', label: 'R', definingMutation: '12705, 16223', ageKa: 57,
    originLabel: 'Southwest or South Asia', originCoord: [65, 28], color: '#A3E635',
    story: 'The parent of B, HV, JT, and U, and so of most Europeans and many Asians and Americans. The Ust’-Ishim man belonged to it 45,000 years ago.',
    dispersalPath: [[46, 30], [56, 29.5], [65, 28]], wikiSlug: 'Haplogroup_R_(mtDNA)',
  },
  {
    id: 'mt-B4', parentId: 'mt-R', label: 'B4', definingMutation: '9-bp deletion, 16217', ageKa: 44,
    originLabel: 'Southern China or Southeast Asia', originCoord: [108, 24], color: '#FACC15',
    story: 'A line that made two of the greatest journeys on Earth, overland to the Americas as B2 and by canoe into the Pacific as B4a1a1.',
    dispersalPath: [[65, 28], [78, 25], [92, 25], [108, 24]], wikiSlug: 'Haplogroup_B_(mtDNA)',
  },
  {
    id: 'mt-B2', parentId: 'mt-B4', label: 'B2', definingMutation: '3547, 4977, 6473', ageKa: 16,
    originLabel: 'Beringia', originCoord: [-150, 64.3], color: '#FDE047',
    story: 'A founding line of the Americas, frequent in the Southwest and the Andes. In Chaco Canyon, one B2y1 family held the richest tomb for more than three centuries.',
    dispersalPath: [[108, 24], [114, 35], [122, 47], [138, 60], [160, 66], [178, 66.5], [190, 65.6], [210, 64.3], [230, 56], [242, 43], [252, 36], [258, 24], [268, 15.5], [277.5, 8.8], [284, 2], [285, -10], [291.3, -16.5]], wikiSlug: 'Haplogroup_B_(mtDNA)',
  },
  {
    id: 'mt-B4a1a1', parentId: 'mt-B4', label: 'B4a1a1', definingMutation: '14022, then 16247', ageKa: 7,
    originLabel: 'Island Southeast Asia or Near Oceania', originCoord: [150.5, -5.7], color: '#FDBA74',
    story: 'The line of the Polynesian motif. Lapita sailors carried it to Vanuatu and Tonga by 900 BCE, and their descendants took it to Hawaiʻi, Rapa Nui, Aotearoa, and Madagascar.',
    dispersalPath: [[108, 24], [118, 25.3], [121, 23.8], [121.5, 16], [125.5, 7.5], [134, -2], [143, -4.5], [150.5, -5.7], [160.5, -9.5], [168.4, -17.7], [178, -17.8], [184.8, -21.2], [188.3, -13.8], [208.6, -16.8]], sidePaths: [[[188.3, -13.8], [204.5, 19.6]], [[208.6, -16.8], [230, -23.5], [250.6, -27.1]], [[208.6, -16.8], [190, -30], [176, -39]]], wikiSlug: 'Haplogroup_B_(mtDNA)',
  },
  {
    id: 'mt-HV', parentId: 'mt-R', label: 'HV', definingMutation: '14766', ageKa: 22,
    originLabel: 'Near East or Caucasus', originCoord: [45, 38.5], color: '#4ADE80',
    story: 'The parent of H and V. Other HV branches are found from Iran to Lebanon, and Canaanites at Sidon and Hazor carried two of them.',
    dispersalPath: [[65, 28], [55, 34], [45, 38.5]], sidePaths: [[[45, 38.5], [39, 36], [35.6, 33.2]]], wikiSlug: 'Haplogroup_HV',
  },
  {
    id: 'mt-H', parentId: 'mt-HV', label: 'H', definingMutation: '2706, 7028', ageKa: 13,
    originLabel: 'Near East', originCoord: [36, 38.5], color: '#22C55E',
    story: 'The most common maternal line in Europe, at about 40%. It grew with farmers and later migrations, and it is also widespread in the Near East and North Africa.',
    dispersalPath: [[45, 38.5], [36, 38.5], [27.5, 41.5], [20, 45], [12, 48.5], [3, 47.5], [-3.5, 41]], sidePaths: [[[12, 48.5], [6, 51.5], [-1.5, 52.5]]], wikiSlug: 'Haplogroup_H_(mtDNA)',
  },
  {
    id: 'mt-V', parentId: 'mt-HV', label: 'V', definingMutation: '4580, 15904', ageKa: 10,
    originLabel: 'Southern or central Europe', originCoord: [5, 45], color: '#86EFAC',
    story: 'A small European line that is most frequent among the Sámi of northern Scandinavia and is also found in Iberia and North Africa.',
    dispersalPath: [[45, 38.5], [32, 40], [22, 43.5], [13, 46.5], [5, 45], [-2.5, 42.8]], sidePaths: [[[13, 46.5], [20, 53], [25, 60.5], [25, 69]]], wikiSlug: 'Haplogroup_V_(mtDNA)',
  },
  {
    id: 'mt-JT', parentId: 'mt-R', label: 'JT', definingMutation: '11251, 15452A, 16126', ageKa: 50,
    originLabel: 'Near East', originCoord: [43, 33.5], color: '#34D399',
    story: 'The Near Eastern trunk of J and T. Both of its daughters were present in the Levant before farming began.',
    dispersalPath: [[65, 28], [53, 32], [43, 33.5]], wikiSlug: 'Haplogroup_JT',
  },
  {
    id: 'mt-J', parentId: 'mt-JT', label: 'J', definingMutation: '295, 13708, 16069', ageKa: 34,
    originLabel: 'Near East', originCoord: [38, 33.5], color: '#10B981',
    story: 'Natufians and early herders of Iran both carried it. Farmers took it to Europe, and it is frequent today in Arabia and the Levant.',
    dispersalPath: [[43, 33.5], [38, 33.5], [36.5, 37], [30, 39], [22, 42.5], [13, 47.5], [3, 48.5], [-2, 52.5]], sidePaths: [[[38, 33.5], [40, 27], [45, 20]]], wikiSlug: 'Haplogroup_J_(mtDNA)',
  },
  {
    id: 'mt-T', parentId: 'mt-JT', label: 'T', definingMutation: '709, 1888, 4917', ageKa: 25,
    originLabel: 'Near East', originCoord: [40, 36.5], color: '#6EE7B7',
    story: 'It reached Europe with the first farmers and again with steppe herders. People at ʿAin Ghazal, Ebla, Megiddo, and the Yamnaya kurgans all carried T lines.',
    dispersalPath: [[43, 33.5], [40, 36.5], [31, 39.5], [23, 43.5], [15, 49], [9, 51.5]], sidePaths: [[[40, 36.5], [44, 42], [48, 50]]], wikiSlug: 'Haplogroup_T_(mtDNA)',
  },
  {
    id: 'mt-U', parentId: 'mt-R', label: 'U', definingMutation: '11467, 12308, 12372', ageKa: 47,
    originLabel: 'Southwest Asia', originCoord: [48, 34], color: '#22D3EE',
    story: 'The main maternal haplogroup of Ice Age Europe and Siberia. Kostenki 14 and the Sunghir boys had U2, the Mal’ta boy a basal U, and the Rakhigarhi woman a South Asian U2b.',
    dispersalPath: [[65, 28], [56, 32], [48, 34]], sidePaths: [[[48, 34], [44, 42], [39.3, 51.2]], [[56, 32], [68, 48], [88, 54], [103.5, 52.9]]], wikiSlug: 'Haplogroup_U',
  },
  {
    id: 'mt-U5', parentId: 'mt-U', label: 'U5', definingMutation: '3197, 13617', ageKa: 30,
    originLabel: 'Europe', originCoord: [18, 48.5], color: '#67E8F9',
    story: 'The signature maternal line of European hunter-gatherers, from Dolní Věstonice to Cheddar Man and La Braña. It survives in about one in ten Europeans and is most common in the far north.',
    dispersalPath: [[48, 34], [42, 42], [31, 48], [18, 48.5], [6, 48], [-1, 43], [-5, 42.8]], sidePaths: [[[6, 48], [2, 50], [-2.5, 51.4]], [[18, 48.5], [23, 57], [26, 67]]], wikiSlug: 'Haplogroup_U',
  },
  {
    id: 'mt-U6', parentId: 'mt-U', label: 'U6', definingMutation: '3348, 16172', ageKa: 33,
    originLabel: 'North Africa, after a return from Southwest Asia', originCoord: [-4, 34], color: '#FDA4AF',
    story: 'Proof of an early return to Africa. Most people buried at Taforalt carried it 14,500 years ago, and U6b1a became the marker of the Guanches of the Canary Islands.',
    dispersalPath: [[48, 34], [37, 32.5], [31, 30.3], [20, 30.3], [9, 34], [-4, 34], [-9, 30], [-13, 28.2], [-16.5, 28.3]], sidePaths: [[[-4, 34], [-5.5, 36.3], [-7.5, 39]]], wikiSlug: 'Haplogroup_U',
  },
  {
    id: 'mt-K', parentId: 'mt-U', label: 'K', definingMutation: '10550, 11299, 14798', ageKa: 27,
    originLabel: 'Near East', originCoord: [39, 37.5], color: '#7DD3FC',
    story: 'A branch of U8 that spread with Anatolian farmers. Ötzi carried a lost form, K1f. About a third of Ashkenazi Jews carry one of a few K1a founder lines, and one of these was already common in medieval Erfurt.',
    dispersalPath: [[48, 34], [39, 37.5], [30, 39.5], [22, 42.5], [14, 47.5], [6, 48], [-1, 43]], sidePaths: [[[39, 37.5], [35.4, 33]]], wikiSlug: 'Haplogroup_K_(mtDNA)',
  },
];

/* ============================================================================
 * LOOKUPS AND FILTERS
 * ========================================================================== */

export const PHYLOGENY_BY_TREE: Record<PhylogenyTree, HaplogroupNode[]> = {
  y: Y_DNA_PHYLOGENY,
  mt: MT_DNA_PHYLOGENY,
};

const NODE_BY_ID = new Map(
  [...Y_DNA_PHYLOGENY, ...MT_DNA_PHYLOGENY].map((node) => [node.id, node])
);

export const getHaplogroupNode = (id: string): HaplogroupNode | undefined => NODE_BY_ID.get(id);

/** The nodes from the root of the tree down to `id`, inclusive. */
export function haplogroupLineage(id: string): HaplogroupNode[] {
  const lineage: HaplogroupNode[] = [];
  for (let node = NODE_BY_ID.get(id); node; ) {
    lineage.unshift(node);
    node = node.parentId === null ? undefined : NODE_BY_ID.get(node.parentId);
  }
  return lineage;
}

/** True when `branchId` is `ancestorId` or sits below it. */
const isWithinBranch = (branchId: string | null, ancestorId: string): boolean =>
  branchId !== null && haplogroupLineage(branchId).some((node) => node.id === ancestorId);

export interface AncientDnaFilter {
  sampleIds?: readonly string[];
  macroRegion?: AncientDnaMacroRegion | null;
  /** A node ID from either tree. Matches the branch and everything below it. */
  branchId?: string | null;
  /** Keeps genomes that date to this year or earlier. */
  maxYear?: number | null;
  /** Every word must match the specimen, site, region, culture, haplogroups, or citation. */
  query?: string;
}

/** Lowercase, without accents, so `otzi` finds Ötzi. */
const fold = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ʿʻ’']/g, '')
    .replace(/ı/g, 'i')
    .toLowerCase();

const SEARCH_TEXT = new Map(
  ANCIENT_DNA_SAMPLES.map((s) => [
    s.id,
    fold(
      [
        s.sampleId,
        s.aadrId,
        s.siteName,
        s.region,
        s.macroRegion,
        s.culture,
        s.yHaplogroup,
        NODE_BY_ID.get(s.yBranchId ?? '')?.label,
        s.mtHaplogroup,
        s.citation.label,
      ].join(' ')
    ),
  ])
);

export function filterAncientDnaSamples(filter: AncientDnaFilter = {}): AncientDnaSample[] {
  const { sampleIds, macroRegion, branchId, maxYear, query } = filter;
  const words = fold(query ?? '').split(/\s+/).filter(Boolean);
  return ANCIENT_DNA_SAMPLES.filter(
    (s) =>
      (!sampleIds || sampleIds.includes(s.id)) &&
      (!macroRegion || s.macroRegion === macroRegion) &&
      (!branchId || isWithinBranch(s.yBranchId, branchId) || isWithinBranch(s.mtBranchId, branchId)) &&
      (maxYear == null || s.year <= maxYear) &&
      words.every((word) => SEARCH_TEXT.get(s.id)?.includes(word))
  );
}

/* ============================================================================
 * GLOBE OVERLAY
 * ========================================================================== */

export const ANCIENT_DNA_REGION_COLORS: Record<AncientDnaMacroRegion, string> = {
  Africa: '#FB923C',
  'Near East & Levant': '#F4C430',
  'Europe & Iberia': '#5CE1E6',
  'Steppe & Central Asia': '#A78BFA',
  'East, South Asia & Oceania': '#34D399',
  Americas: '#F472B6',
};

export interface AncientDnaGlobeGeoJSON {
  polygons: FeatureCollection<Polygon>;
  lines: FeatureCollection<LineString>;
  labels: FeatureCollection<Point>;
}

/** Rounds the corners of a corridor with a Catmull-Rom spline through its points. */
function smoothPath(path: LngLat[]): LngLat[] {
  if (path.length < 3) return path;
  const STEPS = 6;
  const smooth: LngLat[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const [a, b, c, d] = [path[Math.max(0, i - 1)], path[i], path[i + 1], path[Math.min(path.length - 1, i + 2)]];
    for (let step = 0; step < STEPS; step++) {
      const t = step / STEPS;
      const at = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      smooth.push([+at(0).toFixed(3), +at(1).toFixed(3)]);
    }
  }
  smooth.push(path[path.length - 1]);
  return smooth;
}

/** The part of a branch's main corridor that leads to where its child sets out. */
function pathToChild(node: HaplogroupNode, child: HaplogroupNode): LngLat[] {
  const [lng, lat] = child.dispersalPath[0];
  const end = node.dispersalPath.findIndex((p) => p[0] === lng && p[1] === lat);
  return node.dispersalPath.slice(0, end + 1);
}

/** Longitude shrinks toward the poles. This keeps a marker round on the globe. */
const lngStretch = (lat: number): number => 1 / Math.max(0.2, Math.cos((lat * Math.PI) / 180));

function ringAround(lng: number, lat: number, radius: number, sides: number): LngLat[] {
  const ring = Array.from({ length: sides }, (_, i): LngLat => {
    const angle = (i / sides) * 2 * Math.PI;
    return [
      +(lng + radius * lngStretch(lat) * Math.cos(angle)).toFixed(4),
      +(lat + radius * Math.sin(angle)).toFixed(4),
    ];
  });
  return [...ring, ring[0]];
}

/**
 * Draws the dig sites that match `filter` and, for a `branchId`, the corridors of
 * that branch. Dashed lines show the route of its ancestors from the root.
 *
 * Labels start with two line breaks, which move the centered text below its marker.
 * `null` returns empty collections. An omitted or empty filter returns every site.
 */
export function buildAncientDnaGlobeGeoJSON(
  filter: AncientDnaFilter | null = {}
): AncientDnaGlobeGeoJSON {
  const polygons: Feature<Polygon>[] = [];
  const lines: Feature<LineString>[] = [];
  const labels: Feature<Point>[] = [];

  const branch = filter?.branchId ? NODE_BY_ID.get(filter.branchId) : undefined;
  if (branch) {
    // Dashed ancestors go first, so that the branch itself is on top.
    const lineage = haplogroupLineage(branch.id);
    lineage.slice(0, -1).forEach((node, i) => {
      const path = pathToChild(node, lineage[i + 1]);
      if (path.length < 2) return;
      lines.push({
        type: 'Feature',
        properties: { id: node.id, name: node.label, color: node.color, width: 2.4, opacity: 0.85, dashed: true, glow: false },
        geometry: { type: 'LineString', coordinates: smoothPath(path) },
      });
    });
    for (const path of [branch.dispersalPath, ...(branch.sidePaths ?? [])]) {
      lines.push({
        type: 'Feature',
        properties: { id: branch.id, name: branch.label, color: branch.color, width: 3.2, opacity: 0.95 },
        geometry: { type: 'LineString', coordinates: smoothPath(path) },
      });
    }
    labels.push({
      type: 'Feature',
      properties: {
        id: branch.id,
        label: `\n\n${branch.label} · about ${branch.ageKa * 1000 >= 10000 ? `${branch.ageKa},000` : (branch.ageKa * 1000).toLocaleString('en-US')} years old`,
        color: branch.color,
        size: 14,
      },
      geometry: { type: 'Point', coordinates: branch.originCoord },
    });
  }

  const sites = new Map<string, AncientDnaSample[]>();
  for (const sample of filter ? filterAncientDnaSamples(filter) : []) {
    const key = `${sample.lng},${sample.lat}`;
    sites.set(key, [...(sites.get(key) ?? []), sample]);
  }
  for (const [key, samples] of sites) {
    const { lng, lat, siteName, macroRegion } = samples[0];
    const color = branch?.color ?? ANCIENT_DNA_REGION_COLORS[macroRegion];
    const properties = { id: `adna-site-${key}`, name: siteName, color, sampleCount: samples.length };
    polygons.push({
      type: 'Feature',
      properties: { ...properties, opacity: 0.3 },
      geometry: {
        type: 'Polygon',
        coordinates: [ringAround(lng, lat, 0.27 + 0.03 * Math.min(samples.length, 6), 24)],
      },
    });
    // The disc is too small to see from far away, and the overlay has no circle layer. A small
    // ring with a wide stroke looks like a glowing dot. More sides would make its glow ragged.
    lines.push({
      type: 'Feature',
      properties: { ...properties, width: 6, opacity: 1 },
      geometry: { type: 'LineString', coordinates: ringAround(lng, lat, 0.12, 6) },
    });
    labels.push({
      type: 'Feature',
      properties: {
        ...properties,
        label: `\n\n${samples.length > 1 ? `${siteName} (${samples.length})` : siteName}`,
        color: '#FFF6E0',
        size: 11.5,
      },
      geometry: { type: 'Point', coordinates: [lng, lat] },
    });
  }

  return {
    polygons: { type: 'FeatureCollection', features: polygons },
    lines: { type: 'FeatureCollection', features: lines },
    labels: { type: 'FeatureCollection', features: labels },
  };
}

/** Frames the matching dig sites and, for a `branchId`, its corridors. */
export function ancientDnaFlyTarget(filter: AncientDnaFilter): FlyTarget {
  const branch = filter.branchId ? NODE_BY_ID.get(filter.branchId) : undefined;
  const points: LngLat[] = branch
    ? [branch.dispersalPath, ...(branch.sidePaths ?? [])].flat()
    : filterAncientDnaSamples(filter).map((s): LngLat => [s.lng, s.lat]);
  const vectors = points.map(([lng, lat]) => {
    const [x, y] = [(lng * Math.PI) / 180, (lat * Math.PI) / 180];
    return [Math.cos(y) * Math.cos(x), Math.cos(y) * Math.sin(x), Math.sin(y)];
  });
  const sum = [0, 1, 2].map((k) => vectors.reduce((total, v) => total + v[k], 0));
  const length = Math.hypot(...sum);
  if (length < 1e-6) return { lng: 20, lat: 25, zoom: 1.5 };
  const center = sum.map((value) => value / length);
  const reach = Math.max(
    ...vectors.map((v) => Math.acos(Math.min(1, v[0] * center[0] + v[1] * center[1] + v[2] * center[2])))
  );
  const degrees = (reach * 180) / Math.PI;
  return {
    lng: +((Math.atan2(center[1], center[0]) * 180) / Math.PI).toFixed(3),
    // A route around the Arctic has its center near the pole. Look at it from farther south.
    lat: +Math.min(48, Math.max(-48, (Math.asin(center[2]) * 180) / Math.PI)).toFixed(3),
    zoom: degrees > 50 ? 1.9 : degrees > 25 ? 2.2 : degrees > 12 ? 3 : degrees > 4 ? 4 : 5.2,
  };
}
