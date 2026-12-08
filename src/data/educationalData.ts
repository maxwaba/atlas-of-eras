export type ThematicPathwayId =
  | 'all'
  | 'origins-first-civs'
  | 'rome-and-spain'
  | 'new-mexico'
  | 'silver-trade'
  | 'indigenous-resistance'
  | 'tech-navigation';

export interface ThematicPathway {
  id: ThematicPathwayId;
  label: string;
  shortLabel: string;
  color: string;
  description: string;
  eventIds: string[];
}

export const THEMATIC_PATHWAYS: ThematicPathway[] = [
  {
    id: 'all',
    label: 'All 50 Chapters',
    shortLabel: 'All (50)',
    color: '#E8DFCA',
    description: 'Complete chronological atlas from 300,000 BCE to 1969 CE.',
    eventIds: [],
  },
  {
    id: 'origins-first-civs',
    label: 'Origins, Boats & 1st Civs',
    shortLabel: '🌍 Origins & 1st Civs',
    color: '#34D399',
    description:
      'Follow Homo sapiens out of Africa, open-ocean boat migrations to Australia & the Americas, Beringia, and all six cradles of civilization.',
    eventIds: [
      'human-evolution-out-of-africa',
      'boat-migrations-sunda-sahul',
      'beringia-kelp-highway-americas',
      'fertile-crescent-sumer-3500bce',
      'ancient-egypt-nile-3100bce',
      'americas-first-civilizations-3000bce',
      'indus-valley-harappa-2600bce',
      'ancient-china-yellow-river-2070bce',
    ],
  },
  {
    id: 'rome-and-spain',
    label: 'Rome & Creation of Spain',
    shortLabel: '🏛️ Rome & Spain',
    color: '#C1121F',
    description:
      'Trace how Roman Hispania, Visigothic Toledo, Al-Andalus, and the 1469–1492 union of Castile & Aragón created modern Spain.',
    eventIds: [
      'roman-hispania-218bce',
      'roman-empire-height-117ce',
      'visigothic-toledo-476ce',
      'al-andalus-cordoba-711',
      'creation-of-spain-1469',
      'columbus-1492',
    ],
  },
  {
    id: 'new-mexico',
    label: 'Deep New Mexico',
    shortLabel: '🏜️ New Mexico',
    color: '#FF7B39',
    description:
      'Step deep into New Mexico: Coronado’s Tiguex War (1540), Oñate & Acoma Sky City (1598), Santa Fe (1610), and Popé’s Pueblo Revolt (1680).',
    eventIds: [
      'coronado-southwest-1540',
      'onate-acoma-1598',
      'santa-fe-1610',
      'pueblo-revolt-1680',
      'comanche-apache-wars-1706',
      'adelsverein-texas-1844',
    ],
  },
  {
    id: 'silver-trade',
    label: 'Silver & Global Trade',
    shortLabel: '🪙 Silver & Trade',
    color: '#5CE1E6',
    description:
      'Follow how New World gold, Potosí silver, Manila galleons, and transatlantic finance reshaped the world economy.',
    eventIds: [
      'caravel-and-sails-1400',
      'tordesillas-1494',
      'cortes-tenochtitlan-1519',
      'pizarro-inca-1532',
      'potosi-silver-1545',
      'drake-british-1577',
      'british-atlantic-1607',
      'japan-spain-hasekura-1613',
      'louisiana-purchase-1803',
    ],
  },
  {
    id: 'indigenous-resistance',
    label: 'Indigenous Empires & Resistance',
    shortLabel: '🛡️ Resistance',
    color: '#FF6B6B',
    description:
      'Center Indigenous sovereignty, diplomacy, and resistance from Ayiti and Tenochtitlan to Vilcabamba, Ohkay Owingeh, and Oklahoma.',
    eventIds: [
      'canary-islands-1402',
      'aztec-purepecha-tlaxcala-1478',
      'conquest-of-hispaniola-1493',
      'laws-of-burgos-1512',
      'cortes-tenochtitlan-1519',
      'inca-civil-war-1529',
      'pizarro-inca-1532',
      'coronado-southwest-1540',
      'vilcabamba-1572',
      'onate-acoma-1598',
      'beaver-wars-haudenosaunee-1640',
      'pueblo-revolt-1680',
      'comanche-apache-wars-1706',
      'lakota-plains-wars-1776',
      'trail-of-tears-1830',
    ],
  },
  {
    id: 'tech-navigation',
    label: 'Tech, Ships & Science',
    shortLabel: '⛵ Tech & Ships',
    color: '#F4C430',
    description:
      'Explore how Chinese gunpowder, triangular lateen sails, chinampas, quipu computers, galleons, Humboldt’s ocean science, and Saturn V changed history.',
    eventIds: [
      'invention-of-gunpowder-850',
      'caravel-and-sails-1400',
      'columbus-1492',
      'balboa-ponce-1513',
      'magellan-elcano-1519',
      'cortes-tenochtitlan-1519',
      'pizarro-inca-1532',
      'drake-british-1577',
      'humboldt-voyage-1799',
      'trail-of-tears-1830',
      'apollo-11-moon-1969',
    ],
  },
];

export interface ScaleAnchorPlaque {
  headline: string;
  comparison: string;
  accent: string;
}

export const CHAPTER_SCALE_ANCHORS: Record<string, ScaleAnchorPlaque> = {
  'human-evolution-out-of-africa': {
    headline: '~300,000 Years · One Shared Species',
    comparison: 'Homo sapiens spent 95% of human history as mobile foragers before the very first cities appeared.',
    accent: '#34D399',
  },
  'boat-migrations-sunda-sahul': {
    headline: '90+ km Open Ocean · ~65,000 BCE',
    comparison: 'Humans crossed deep Wallacean sea trenches to Australia 60,000+ years before the Egyptian pyramids.',
    accent: '#5CE1E6',
  },
  'beringia-kelp-highway-americas': {
    headline: 'Sea Level −120 m · 23,000 BCE in New Mexico',
    comparison: 'White Sands footprints and Monte Verde (Chile) show coastal boat migrants peopled two continents rapidly.',
    accent: '#5CE1E6',
  },
  'fertile-crescent-sumer-3500bce': {
    headline: 'First Writing & Cities · ~3500 BCE',
    comparison: 'Sumerian scribes invented cuneiform, the wheel, and the 60-minute hour we still use on clocks today.',
    accent: '#F4C430',
  },
  'ancient-egypt-nile-3100bce': {
    headline: '3,000 Years · 2.3 Million Stone Blocks',
    comparison: 'Cleopatra lived closer in time to the 1969 Apollo 11 Moon landing than to the building of the Great Pyramid.',
    accent: '#F4C430',
  },
  'americas-first-civilizations-3000bce': {
    headline: 'Caral-Supe (~3000 BCE) = Age of Giza',
    comparison: 'Peru’s Caral-Supe built monumental pyramids and quipus completely independently at the exact same time as Egypt.',
    accent: '#34D399',
  },
  'indus-valley-harappa-2600bce': {
    headline: '1,000+ Planned Cities · Covered Sewers',
    comparison: 'Mohenjo-daro had household plumbing and municipal drainage 4,000 years before modern London.',
    accent: '#5CE1E6',
  },
  'ancient-china-yellow-river-2070bce': {
    headline: '3,200+ Years of Continuous Script',
    comparison: 'Shang oracle-bone characters from Anyang (~1200 BCE) evolved directly into the Chinese script read today.',
    accent: '#F4C430',
  },
  'roman-hispania-218bce': {
    headline: '200 Years of Conquest · 650+ Years of Roman Rule',
    comparison: 'Rome ruled Hispania longer than the entire span from Columbus (1492) to today—leaving Latin, roads, and aqueducts.',
    accent: '#C1121F',
  },
  'roman-empire-height-117ce': {
    headline: '5 Million km² · ~65 Million People',
    comparison: 'Under Hispania-born Trajan & Hadrian, ~1 in 4 people on Earth lived inside the Roman Empire.',
    accent: '#F4C430',
  },
  'visigothic-toledo-476ce': {
    headline: '235 Years · First Unified Post-Roman Iberia',
    comparison: 'The Visigothic Liber Iudiciorum remained a foundation of Spanish civil law for over a thousand years.',
    accent: '#A78BFA',
  },
  'al-andalus-cordoba-711': {
    headline: 'Córdoba ~400,000 vs. Paris ~25,000 (c. 950 CE)',
    comparison: 'At its height, Umayyad Córdoba was roughly 15× larger than Paris or London and housed 70+ libraries.',
    accent: '#10B981',
  },
  'invention-of-gunpowder-850': {
    headline: '75% Saltpeter · 15% Charcoal · 10% Sulfur',
    comparison: 'Born from 9th-century Daoist immortality alchemy, huǒyào ("fire-drug") reshaped siege and naval warfare worldwide.',
    accent: '#FF7B39',
  },
  'creation-of-spain-1469': {
    headline: '1492: 3 World-Changing Events in 8 Months',
    comparison: 'Jan 2: Granada falls · Mar 31: Alhambra Decree · Aug 3: Columbus sails west from Palos.',
    accent: '#F4C430',
  },
  'caravel-and-sails-1400': {
    headline: '50–100 Tons · ~2 m Draft',
    comparison: 'Smaller than a modern tennis court, yet nimble enough to beat upwind against Atlantic trade winds.',
    accent: '#F4C430',
  },
  'columbus-1492': {
    headline: '33 Days Across the Atlantic',
    comparison: 'Riding the NE Trade Winds from La Gomera to Guanahani averaged ~100 nautical miles per day.',
    accent: '#F4C430',
  },
  'conquest-of-hispaniola-1493': {
    headline: '>99% Collapse in 27 Years',
    comparison: 'Ayiti’s Taíno population fell from ~500,000–1M+ (1492) to under 3,000 by 1519.',
    accent: '#FF3B30',
  },
  'tordesillas-1494': {
    headline: '180° Imperial Partition',
    comparison: 'Two Iberian monarchs divided the entire non-European globe along 46°37′W—before knowing Brazil’s size.',
    accent: '#10B981',
  },
  'magellan-elcano-1519': {
    headline: '270 Crew ➔ 18 Survivors',
    comparison: 'Only 1 of 5 ships (Nao Victoria) completed the 3-year, 42,000-mile first circumnavigation.',
    accent: '#5CE1E6',
  },
  'cortes-tenochtitlan-1519': {
    headline: 'Tenochtitlan ~250K vs. London ~50K',
    comparison: 'In 1519, the Mexica island capital was ~5× larger than London and rivaled Paris or Constantinople.',
    accent: '#F4C430',
  },
  'inca-civil-war-1529': {
    headline: '100,000+ Dead · Empire Split in Two',
    comparison: 'Smallpox killed Huayna Capac (~1527) and sparked the Huáscar–Atahualpa war right before Pizarro’s 168 men landed.',
    accent: '#FF6B6B',
  },
  'aztec-purepecha-tlaxcala-1478': {
    headline: '24,000 Mexica vs. Bronze-Armed Purépecha',
    comparison: 'Purépecha copper-bronze metallurgy and frontier fortresses inflicted the worst defeat in Aztec imperial history.',
    accent: '#FF7B39',
  },
  'beaver-wars-haudenosaunee-1640': {
    headline: '92 Years · Great Lakes to Ohio Valley',
    comparison: 'Ended by the 1701 Great Peace of Montreal—signed by 39 Indigenous nations and New France.',
    accent: '#4EA8DE',
  },
  'comanche-apache-wars-1706': {
    headline: '250,000+ sq mi · Mounted Plains Power',
    comparison: 'Comanchería eclipsed Spanish New Mexico in cavalry mobility, reshaping Texas and the Southern Plains.',
    accent: '#FF7B39',
  },
  'lakota-plains-wars-1776': {
    headline: 'Black Hills (1776) ➔ 1851 Fort Laramie',
    comparison: 'Over 10,000 Plains delegates met at Horse Creek in 1851 to negotiate boundaries across the northern buffalo range.',
    accent: '#5CE1E6',
  },
  'japan-spain-hasekura-1613': {
    headline: '180 Japanese · 7-Year Trans-Pacific Embassy',
    comparison: 'Samurai walked Mexico City’s Zócalo in 1614; ~700 Spaniards in Coria del Río still bear the surname "Japón" today.',
    accent: '#5CE1E6',
  },
  'pizarro-inca-1532': {
    headline: '168 Spaniards vs. 10–12 Million Inca',
    comparison: 'Smallpox, civil war, and Andean allies—not steel alone—fractured a 4,000-km mountain empire.',
    accent: '#5CE1E6',
  },
  'potosi-silver-1545': {
    headline: '~60% of the World’s Silver',
    comparison: 'Cerro Rico silver flowed from 13,420 ft in Bolivia to Seville, Amsterdam, and Ming China.',
    accent: '#5CE1E6',
  },
  'onate-acoma-1598': {
    headline: '365-Foot Sheer Sandstone Mesa',
    comparison: 'Acoma ("Sky City") has been continuously inhabited atop its mesa for over 900 years.',
    accent: '#FF453A',
  },
  'pueblo-revolt-1680': {
    headline: '12 Years of Pueblo Independence',
    comparison: 'Coordinated across 20+ towns speaking 6 languages via knotted yucca cords—expelling Spain until 1692.',
    accent: '#FF6B6B',
  },
  'louisiana-purchase-1803': {
    headline: '828,000 sq mi · ~3¢ per Acre',
    comparison: 'Financed via $15M in U.S. bonds underwritten by British & Dutch banks after Haiti defeated Napoleon.',
    accent: '#5CE1E6',
  },
  'trail-of-tears-1830': {
    headline: '~60,000 Displaced · 25M+ Acres Seized',
    comparison: 'Over 15,000 Cherokee, Muscogee, Choctaw, Chickasaw, and Seminole people died during removal.',
    accent: '#FF3B30',
  },
  'apollo-11-moon-1969': {
    headline: '384,400 km · 102 Hours to the Moon',
    comparison: 'Columbus took 33 days to cross 4,100 nm of Atlantic ocean; Saturn V crossed 207,559 nm of space in 4 days.',
    accent: '#F4C430',
  },
};

export interface GlossaryEntry {
  term: string;
  definition: string;
}

export const HISTORICAL_GLOSSARY: GlossaryEntry[] = [
  {
    term: 'encomienda',
    definition:
      'Spanish crown grant rewarding colonists with forced Indigenous labor and tribute in gold or crops under the pretext of Catholic instruction.',
  },
  {
    term: 'repartimiento',
    definition:
      'Rotational forced-labor draft allocating Indigenous workers to colonial mines, farms, and public works.',
  },
  {
    term: 'mita',
    definition:
      'Inca rotational public-service labor tax (mit’a), later co-opted by Spain into a deadly forced silver-mining draft at Potosí.',
  },
  {
    term: 'caravel',
    definition:
      'Fast, shallow-draft 50–100 ton Iberian exploration ship rigged with triangular lateen sails capable of sailing upwind.',
  },
  {
    term: 'lateen',
    definition:
      'Triangular fore-and-aft sail mounted on a diagonal yard that acts like a vertical wing to generate upwind lift.',
  },
  {
    term: 'cacicazgos',
    definition:
      'Sovereign Taíno regional chiefdoms on Ayiti/Hispaniola (Marién, Maguá, Maguana, Jaragua, and Higüey) led by a cacique.',
  },
  {
    term: 'chinampas',
    definition:
      'Aztec raised agricultural islands built in Lake Texcoco with willow-root borders yielding 4–7 harvests per year.',
  },
  {
    term: 'quipu',
    definition:
      'Inca base-10 knotted-cord recording device used to track censuses, tribute, maize granaries, and labor without alphabetic writing.',
  },
  {
    term: 'asiento',
    definition:
      'Royal monopoly contract issued by the Spanish Crown licensing foreign merchants to traffic enslaved Africans into Spanish America.',
  },
  {
    term: 'volta do mar',
    definition:
      'Iberian "turn of the sea" navigation technique arcing wide into the mid-Atlantic to catch homeward westerly winds.',
  },
  {
    term: 'manila galleons',
    definition:
      'Massive 1,000–2,000 ton Spanish ships that sailed annually between Acapulco and Manila (1565–1815), trading Andean silver for Asian silk & porcelain.',
  },
  {
    term: 'pueblo',
    definition:
      'Sovereign multi-story adobe and stone towns of Indigenous nations across New Mexico and Arizona.',
  },
  {
    term: 'conversos',
    definition:
      'Sephardic Jews in Spain and Portugal who converted to Catholicism—often under coercion during the 1492 Alhambra Decree—some of whom emigrated to the Americas.',
  },
  {
    term: 'crypto-jewish',
    definition:
      'Referring to conversos ("Crypto-Jews") who publicly practiced Catholicism while quietly preserving Jewish customs in private, including on the remote northern frontier of New Spain.',
  },
  {
    term: 'pax romana',
    definition:
      'Two centuries of relative Mediterranean peace and infrastructure expansion (27 BCE – 180 CE) linking Hispania, Gaul, Italy, North Africa, and the Near East.',
  },
  {
    term: 'via augusta',
    definition:
      'The longest Roman paved highway in Hispania (~1,500 km), running from the Pyrenees through Tarraco and Corduba to Cádiz (Gades).',
  },
  {
    term: 'al-andalus',
    definition:
      'The Muslim-ruled territories of the Iberian Peninsula (711–1492 CE), renowned for Córdoba’s libraries, architecture, irrigation, and scientific scholarship.',
  },
  {
    term: 'reconquista',
    definition:
      'The 781-year series of military campaigns and frontier realignments (711–1492) by which northern Christian Iberian kingdoms expanded south to Granada.',
  },
  {
    term: 'convivencia',
    definition:
      'Historical term for periods of cultural, linguistic, and scholarly coexistence and exchange among Muslims, Christians, and Jews in medieval Iberia.',
  },
  {
    term: 'huǒyào',
    definition:
      'Literally "fire-drug" or "fire-medicine": the Chinese name for gunpowder, discovered by 9th-century Tang Daoist alchemists blending saltpeter, sulfur, and charcoal.',
  },
  {
    term: 'fire lances',
    definition:
      'Song Dynasty gunpowder tubes (huǒqiāng) mounted on spear shafts that shot flames and shrapnel—the direct technological ancestor of all barrel firearms.',
  },
];

export interface ThenVsNowPair {
  id: string;
  title: string;
  beforeLabel: string;
  beforeUrl: string;
  afterLabel: string;
  afterUrl: string;
  caption: string;
}

/** Matching-perspective Before / After ("Then vs. Now") image comparison sliders (locations only) */
export const THEN_VS_NOW_BY_CHAPTER: Record<string, ThenVsNowPair[]> = {
  'cortes-tenochtitlan-1519': [
    {
      id: 'tn-tenochtitlan-zocalo',
      title: 'Tenochtitlan Sacred Precinct (1519) ➔ Mexico City Zócalo (Today)',
      beforeLabel: '1519 · TEMPLO MAYOR',
      beforeUrl:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Model_of_Tenochtitlan_Ceremonial_Center_Great_Temple_%289755406755%29.jpg/960px-Model_of_Tenochtitlan_Ceremonial_Center_Great_Temple_%289755406755%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      afterLabel: 'TODAY · ZÓCALO PLAZA',
      afterUrl:
        'https://upload.wikimedia.org/wikipedia/commons/5/5d/Z%C3%B3calo%2C_Ciudad_de_M%C3%A9xico_%2832846556446%29_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      caption: 'Matching aerial perspective: Mexico City’s Zócalo and Cathedral sit directly atop Tenochtitlan’s sacred precinct.',
    },
  ],
  'pizarro-inca-1532': [
    {
      id: 'tn-cajamarca',
      title: 'Cajamarca Ambush (1532) ➔ Surviving Ransom Room (Today)',
      beforeLabel: '1532 · CAJAMARCA',
      beforeUrl:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/La_Captura_de_Atahualpa_-_Juan_Lepiani_1920s.png/960px-La_Captura_de_Atahualpa_-_Juan_Lepiani_1920s.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      afterLabel: 'TODAY · RANSOM ROOM',
      afterUrl:
        'https://upload.wikimedia.org/wikipedia/commons/6/6f/Cajamarca_cuarto_del_rescate.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      caption: 'Slide from Juan Lepiani’s depiction of the 1532 capture to the surviving Inca stone Ransom Room in Cajamarca.',
    },
    {
      id: 'tn-cusco-sacsayhuaman',
      title: 'Siege of Cusco (1536) ➔ Sacsayhuamán Ramparts (Today)',
      beforeLabel: '1536 · SIEGE DRAWING',
      beforeUrl:
        'https://upload.wikimedia.org/wikipedia/commons/a/a3/POMA0402v.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      afterLabel: 'TODAY · SACSAYHUAMÁN',
      afterUrl:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/60/Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG/960px-Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      caption: 'Guamán Poma’s 1615 chronicle of Manco Inca’s assault vs. the megalithic ramparts overlooking Cusco today.',
    },
  ],
  'potosi-silver-1545': [
    {
      id: 'tn-potosi-cerro-rico',
      title: 'Cerro Rico de Potosí (1758 Painting) ➔ Modern Peak (Today)',
      beforeLabel: '1758 · VILLA IMPERIAL',
      beforeUrl:
        'https://upload.wikimedia.org/wikipedia/commons/1/15/Vista_de_la_Villa_Imperial_de_Potos%C3%AD.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      afterLabel: 'TODAY · CERRO RICO',
      afterUrl:
        'https://upload.wikimedia.org/wikipedia/commons/d/d1/Cerro_ricco.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      caption: 'Matching perspective of Potosí’s iconic red mountain—whose summit has sunk hundreds of feet from five centuries of tunneling.',
    },
  ],
  'onate-acoma-1598': [
    {
      id: 'tn-acoma-mesa',
      title: 'Acoma "Sky City" (1846 Sketch) ➔ Modern Acoma Mesa (Today)',
      beforeLabel: '1846 · MESA SKETCH',
      beforeUrl:
        'https://upload.wikimedia.org/wikipedia/commons/1/1d/Acoma_New_Mexico_1846_-_1847.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      afterLabel: 'TODAY · SKY CITY MESA',
      afterUrl:
        'https://upload.wikimedia.org/wikipedia/commons/2/29/Acoma_Pueblo_Sky_City_2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      caption: 'Matching wide-angle view of the 365-foot sheer sandstone monolith rebuilt by the Acoma people after 1599.',
    },
  ],
  'santa-fe-1610': [
    {
      id: 'tn-santa-fe-palace',
      title: 'Palace of the Governors (c. 1880s) ➔ Santa Fe Plaza (Today)',
      beforeLabel: 'c. 1880s · ADOBE FACADE',
      beforeUrl:
        'https://upload.wikimedia.org/wikipedia/commons/e/ef/NewMexicoPalaceSantaFe.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      afterLabel: 'TODAY · SANTA FE PLAZA',
      afterUrl:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Palace_of_the_Governors.jpg/960px-Palace_of_the_Governors.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      caption: 'Matching street-level facade of the 1610 Palace of the Governors—besieged during the 1680 Pueblo Revolt.',
    },
  ],
  'pueblo-revolt-1680': [
    {
      id: 'tn-pueblo-palace',
      title: 'Palace of the Governors (Historic) ➔ Modern Adobe Facade',
      beforeLabel: 'HISTORIC · SANTA FE',
      beforeUrl:
        'https://upload.wikimedia.org/wikipedia/commons/e/ef/NewMexicoPalaceSantaFe.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      afterLabel: 'TODAY · SANTA FE',
      afterUrl:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Palace_of_the_Governors.jpg/960px-Palace_of_the_Governors.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      caption: 'Gov. Antonio de Otermín and ~1,000 Spanish settlers were besieged inside this adobe complex in August 1680.',
    },
  ],
};

export const COLUMBIAN_EXCHANGE_DATA = {
  americasToOldWorld: [
    { item: 'Potatoes & Chuño (Andes)', impact: 'Doubled European & Chinese calorie output per acre; fueled global population boom' },
    { item: 'Maize, Squash & Beans', impact: 'Became staple crops across Africa, Southern Europe, and Asia' },
    { item: 'Tomatoes, Cacao & Chiles', impact: 'Transformed Italian, West African, Indian, and Sichuan cuisines' },
    { item: 'Andean Silver (~60% global)', impact: 'Financed European wars, triggered Price Revolution inflation, powered Ming tax reform' },
  ],
  oldWorldToAmericas: [
    { item: 'Smallpox, Measles & Typhus', impact: 'Killed an estimated 80–90% of Indigenous populations across the Americas (1492–1650)' },
    { item: 'Horses, Cattle & Pigs', impact: 'Reshaped Great Plains nations (Comanche/Lakota) and colonial ranching ecologies' },
    { item: 'Sugarcane & Coffee', impact: 'Drove the plantation complex & transatlantic trafficking of 12.5M+ enslaved Africans' },
    { item: 'Wheat, Iron & Gunpowder', impact: 'Altered Mesoamerican/Andean agriculture and colonial siege warfare' },
  ],
};

export const GLOBAL_SILVER_CHAIN = [
  { step: '1. Cerro Rico (Potosí, 13,420 ft)', detail: 'Mita forced labor extracts silver ore; mercury amalgam refined in royal mints', color: '#F4C430' },
  { step: '2. Llama Train ➔ Arica ➔ Callao ➔ Panama', detail: 'Armada del Mar del Sur carries silver bars north along the Pacific coast', color: '#5CE1E6' },
  { step: '3. Flota de Indias (Havana ➔ Seville)', detail: 'Armed treasure galleons ride the Gulf Stream & Westerlies to Spain & Amsterdam', color: '#FF7B39' },
  { step: '4. Manila Galleons (Acapulco ➔ Manila ➔ Ming China)', detail: '~1/3 of all American silver crosses the Pacific to buy silk, porcelain & spices', color: '#34D399' },
];
