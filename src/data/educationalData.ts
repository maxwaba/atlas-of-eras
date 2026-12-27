import { FOCUS_EXPANSION_SCALE_ANCHORS } from './chaptersFocusExpansion';
import { IBERIAN_SCALE_ANCHORS } from './chaptersIberianAmericas';
import { LEVANT_SCALE_ANCHORS } from './chaptersLevantHistory';
import { MODERN_SCALE_ANCHORS } from './chaptersModernDeepDives';
import { PREHISTORY_SCALE_ANCHORS } from './chaptersPrehistoryDeepDive';
import { WORLD_EXPANSION_SCALE_ANCHORS } from './chaptersWorldExpansion';
import { WORLD_SCALE_ANCHORS } from './chaptersWorldHistory';

export type ThematicPathwayId =
  | 'all'
  | 'prehistory-and-writing'
  | 'origins-first-civs'
  | 'rome-and-spain'
  | 'levant-israel-palestine'
  | 'iberian-americas'
  | 'new-mexico'
  | 'ww2-ussr'
  | 'space-internet-ai'
  | 'indigenous-resistance'
  | 'silver-trade'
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
    label: 'All Chapters',
    shortLabel: 'All Chapters',
    color: '#E8DFCA',
    description:
      'Complete chronological atlas from 3.3 million BCE to 2026 CE.',
    eventIds: [],
  },
  {
    id: 'prehistory-and-writing',
    label: 'Prehistory & Invention of Writing',
    shortLabel: '📜 Prehistory & Writing',
    color: '#E0A458',
    description:
      'Follow 3.3 million years of stone tools, fire, cave art, and farming to the clay tokens, hieroglyphs, oracle bones, and alphabets that recorded speech, and to the scholars who learned to read them again.',
    eventIds: [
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
      'fertile-crescent-sumer-3500bce',
      'clay-tokens-uruk-invention-of-cuneiform-3300bce',
      'egyptian-hieroglyphs-abydos-papyrus-3250bce',
      'megalithic-europe-antequera-newgrange-stonehenge-3200bce',
      'ancient-egypt-nile-3100bce',
      'wheel-horse-yamnaya-steppe-expansion-3300bce',
      'americas-first-civilizations-3000bce',
      'indus-valley-harappa-2600bce',
      'undeciphered-scripts-indus-linear-a-2400bce',
      'ancient-china-yellow-river-2070bce',
      'proto-sinaitic-invention-of-the-alphabet-1850bce',
      'bronze-age-tin-trade-uluburun-nebra-1600bce',
      'shang-oracle-bones-paper-east-asian-writing-1250bce',
      'bronze-age-collapse-phoenicians',
      'mesoamerican-writing-olmec-zapotec-maya-quipus-900bce',
      'constantinople-1453-gutenberg-press',
      'deciphering-lost-scripts-rosetta-behistun-knorosov-1822',
    ],
  },
  {
    id: 'origins-first-civs',
    label: 'Origins, DNA & 1st Civs',
    shortLabel: '🌍 Origins, DNA & 1st Civs',
    color: '#34D399',
    description:
      'Follow Lucy, Homo erectus, Neanderthals, Denisovans, and Homo sapiens, the first ocean crossings, the start of farming, the first cities and scripts from Sumer to Cahokia, and Darwin’s account of how species change.',
    eventIds: [
      'dawn-of-stone-tools-lucy-oldowan-3300000bce',
      'homo-erectus-fire-acheulean-first-dispersal-1800000bce',
      'human-evolution-out-of-africa',
      'neanderthals-denisovans-interbreeding',
      'boat-migrations-sunda-sahul',
      'beringia-kelp-highway-americas',
      'neolithic-agricultural-revolution',
      'global-crop-domestication-cradles-7500bce',
      'fertile-crescent-sumer-3500bce',
      'clay-tokens-uruk-invention-of-cuneiform-3300bce',
      'ancient-egypt-nile-3100bce',
      'wheel-horse-yamnaya-steppe-expansion-3300bce',
      'americas-first-civilizations-3000bce',
      'polynesian-austronesian-voyaging',
      'indus-valley-harappa-2600bce',
      'ancient-china-yellow-river-2070bce',
      'babylon-hammurabi-assyria',
      'bronze-age-collapse-phoenicians',
      'achaemenid-persia-cyrus-persepolis-550bce',
      'classic-maya-teotihuacan',
      'cahokia-mississippian-mounds-1050',
      'polynesian-aotearoa-rapa-nui-hawaii-1200',
      'darwin-beagle-pasteur-germ-theory-1831',
      'human-genome-crispr-mrna-climate',
    ],
  },
  {
    id: 'rome-and-spain',
    label: 'Rome & Creation of Spain',
    shortLabel: '🏛️ Rome & Spain',
    color: '#C1121F',
    description:
      'Trace how Hannibal’s war, Roman Hispania, Visigothic Toledo, Al-Andalus, and the 1469–1492 union of Castile & Aragón created modern Spain.',
    eventIds: [
      'roman-hispania-218bce',
      'punic-wars-hannibal-scipio-218bce',
      'julius-caesar-augustus-pax-romana-49bce',
      'origins-spread-christianity',
      'roman-empire-height-117ce',
      'visigothic-toledo-476ce',
      'rise-of-islam-abbasid-baghdad',
      'al-andalus-cordoba-711',
      'creation-of-spain-1469',
      'columbus-1492',
    ],
  },
  {
    id: 'levant-israel-palestine',
    label: 'Levant, Roman Judea & Israel–Palestine',
    shortLabel: '🕊️ Levant & Israel–Palestine',
    color: '#60A5FA',
    description:
      'Follow one small region for 3,200 years: Canaan, ancient Israel and Judah, Persian and Roman rule, the caliphates, the Crusades, Ottoman and British Mandate Palestine, and the Israeli–Palestinian conflict from 1948 to 2026.',
    eventIds: [
      'proto-sinaitic-invention-of-the-alphabet-1850bce',
      'bronze-age-collapse-phoenicians',
      'ancient-israel-judah-first-second-temple-1000bce',
      'achaemenid-persia-cyrus-persepolis-550bce',
      'alexander-hellenistic-world',
      'origins-spread-christianity',
      'roman-judea-temple-destruction-bar-kokhba-diaspora-70ce',
      'rise-of-islam-abbasid-baghdad',
      'crusades-mediterranean-republics',
      'ottoman-suleiman-vienna-lepanto-1520',
      'world-war-i-1914-flu',
      'british-mandate-zionism-balfour-partition-1917',
      'ww2-holocaust-shoah-nuremberg-1941',
      'israel-arab-wars-suez-camp-david-1948',
      'oslo-accords-intifadas-gaza-israel-palestine-1993',
    ],
  },
  {
    id: 'iberian-americas',
    label: 'Spain & Portugal in the Americas',
    shortLabel: '👑 Spain & Portugal in Americas',
    color: '#F4C430',
    description:
      'Cross the full Iberian arc: Atlantic islands, conquest, silver, Brazilian sugar and gold, slavery, independence, the last Spanish colonies in 1898, and the Amazon rubber boom.',
    eventIds: [
      'canary-islands-1402',
      'portugal-atlantic-islands-azores-1419',
      'creation-of-spain-1469',
      'aztec-purepecha-tlaxcala-1478',
      'columbus-1492',
      'conquest-of-hispaniola-1493',
      'tordesillas-1494',
      'cabral-arrival-brazil-1500',
      'laws-of-burgos-1512',
      'balboa-ponce-1513',
      'middle-passage-1518',
      'magellan-elcano-1519',
      'cortes-tenochtitlan-1519',
      'conquest-maya-yucatan-guatemala-1524',
      'portugal-kongo-afonso-sao-tome-1483',
      'cabeza-de-vaca-1527',
      'german-welser-1528',
      'inca-civil-war-1529',
      'pizarro-inca-1532',
      'brazil-capitanias-salvador-sugar-1534',
      'new-granada-muisca-el-dorado-1536',
      'rio-de-la-plata-buenos-aires-asuncion-1536',
      'coronado-southwest-1540',
      'valdivia-lautaro-mapuche-arauco-war-1541',
      'de-soto-orellana-amazon-descent-1541',
      'new-laws-1542',
      'potosi-silver-1545',
      'zacatecas-silver-chichimeca-war-1546',
      'brazil-south-atlantic-slave-trade-1550',
      'montesinos-las-casas-valladolid-1550',
      'legazpi-urdaneta-tornaviaje-1565',
      'menendez-st-augustine-florida-1565',
      'vilcabamba-1572',
      'onate-acoma-1598',
      'quilombo-dos-palmares-zumbi-1605',
      'maroon-republics-yanga-palenque-jesuit-guarani-1609',
      'santa-fe-1610',
      'japan-spain-hasekura-1613',
      'iberian-union-dutch-brazil-war-1630',
      'caribbean-buccaneers-suriname-maroons-1655',
      'pueblo-revolt-1680',
      'colonia-sacramento-banda-oriental-1680',
      'sor-juana-baroque-new-spain-enlightenment-1689',
      'bandeirantes-minas-gerais-gold-1695',
      'comanche-apache-wars-1706',
      'cartagena-de-indias-blas-de-lezo-bourbon-1741',
      'lisbon-earthquake-pombal-guarani-1755',
      'alta-california-1769',
      'tupac-amaru-ii-andean-rebellion-1780',
      'inconfidencia-mineira-conjuration-1789',
      'balmis-global-smallpox-vaccine-expedition-1803',
      'portuguese-royal-court-rio-1808',
      'independence-1810',
      'mexican-independence-hidalgo-morelos-guerrero-1810',
      'empire-of-brazil-independence-lei-aurea-1822',
      'cabanagem-farroupilha-regency-brazil-1835',
      'paraguayan-war-triple-alliance-1864',
      'spanish-american-war-1898',
      'amazon-rubber-boom-manaus-sao-paulo-immigration-1890',
    ],
  },
  {
    id: 'new-mexico',
    label: 'Deep New Mexico',
    shortLabel: '🏜️ Deep New Mexico',
    color: '#FF7B39',
    description:
      'Step deep into New Mexico: White Sands footprints, Coronado, Oñate & Acoma, Santa Fe, the Pueblo Revolt, Comanchería, the 1848–1853 U.S. cessions, the Navajo Code Talkers, the 1945 Trinity Test, and Microsoft’s 1975 start in Albuquerque.',
    eventIds: [
      'beringia-kelp-highway-americas',
      'coronado-southwest-1540',
      'onate-acoma-1598',
      'santa-fe-1610',
      'pueblo-revolt-1680',
      'comanche-apache-wars-1706',
      'german-migration-1844',
      'ww2-ultra-enigma-partisans-code-talkers-1941',
      'ww2-dday-normandy-manhattan-vjday-1944',
      'computing-silicon-valley-microprocessor-pc-1958',
    ],
  },
  {
    id: 'ww2-ussr',
    label: 'WWII & USSR',
    shortLabel: '⚔️ WWII & USSR',
    color: '#EF4444',
    description:
      'Follow the Soviet Union from the 1917 revolution to its 1991 collapse, World War II from Shanghai and Warsaw to Berlin and Tokyo Bay, and the Cold War’s conflicts in Korea, Vietnam, and the Middle East.',
    eventIds: [
      'world-war-i-1914-flu',
      'ussr-october-revolution-civil-war-1917',
      'ussr-nep-avant-garde-korenizatsiya-1921',
      'ussr-stalin-five-year-plans-gulag-1928',
      'great-depression-new-deal-fascism-1929',
      'computing-turing-colossus-eniac-transistor-1936',
      'ww2-sino-japanese-war-asia-1937',
      'ww2-blitzkrieg-poland-france-britain-1939',
      'ww2-winter-war-norway-1939',
      'ww2-barbarossa-moscow-eastern-front-1941',
      'ww2-holocaust-shoah-nuremberg-1941',
      'ww2-pearl-harbor-midway-guadalcanal-1941',
      'ussr-great-patriotic-war-stalingrad-berlin-1941',
      'ww2-north-africa-el-alamein-italy-1942',
      'ww2-ultra-enigma-partisans-code-talkers-1941',
      'ww2-dday-normandy-manhattan-vjday-1944',
      'ww2-burma-hump-submarines-manchuria-1944',
      'israel-arab-wars-suez-camp-david-1948',
      'ussr-atomic-project-cold-war-cuban-missiles-1949',
      'korean-war-inchon-dmz-1950',
      'space-sputnik-gagarin-vostok-1957',
      'ussr-khrushchev-thaw-hungary-berlin-wall-1956',
      'ussr-superpower-stagnation-afghan-war-1964',
      'vietnam-war-dien-bien-phu-saigon-1954',
      'space-n1-moon-duel-lunokhod-rovers-1969',
      'ussr-prague-spring-detente-solidarity-1968',
      'ussr-chernobyl-glasnost-collapse-1986',
    ],
  },
  {
    id: 'space-internet-ai',
    label: 'Space, Internet & AI',
    shortLabel: '🚀 Space, Internet & AI',
    color: '#22D3EE',
    description:
      'Go from Turing’s 1936 paper through Sputnik, Apollo, ARPANET, and the Web to Transformers and AI agents.',
    eventIds: [
      'computing-turing-colossus-eniac-transistor-1936',
      'ww2-ultra-enigma-partisans-code-talkers-1941',
      'ai-turing-test-dartmouth-perceptrons-1950',
      'space-sputnik-gagarin-vostok-1957',
      'computing-silicon-valley-microprocessor-pc-1958',
      'space-mercury-gemini-leonov-race-1961',
      'space-apollo-8-earthrise-lunar-science-1968',
      'apollo-11-moon-1969',
      'internet-arpanet-tcpip-1969',
      'space-n1-moon-duel-lunokhod-rovers-1969',
      'space-stations-voyager-shuttle-iss-1971',
      'space-planetary-probes-venera-viking-cassini-1975',
      'internet-public-key-crypto-rsa-https-1976',
      'ai-backprop-expert-systems-deep-blue-1986',
      'internet-world-wide-web-cern-fiber-1989',
      'internet-wikipedia-cloud-smartphone-era-2001',
      'internet-social-graph-streaming-sovereignty-2004',
      'ai-alexnet-gpus-alphago-2012',
      'space-mars-spacex-jwst-artemis-2012',
      'ai-transformers-attention-alphafold-2017',
      'ai-reinforcement-learning-robotics-autonomy-1992',
      'ai-llms-chatgpt-multimodal-agents-2022',
      'ai-science-nobel-2024-alignment-governance-2024',
    ],
  },
  {
    id: 'indigenous-resistance',
    label: 'Resistance & Freedom',
    shortLabel: '🛡️ Resistance & Freedom',
    color: '#FF6B6B',
    description:
      'Center Indigenous and African-descended resistance, from the Canaries, Tenochtitlan, Palmares, and Araucanía to Haiti, the U.S. civil rights movement, and the end of apartheid, alongside the revolutions of 1848 and Zapata’s Mexico.',
    eventIds: [
      'canary-islands-1402',
      'aztec-purepecha-tlaxcala-1478',
      'conquest-of-hispaniola-1493',
      'laws-of-burgos-1512',
      'middle-passage-1518',
      'cortes-tenochtitlan-1519',
      'conquest-maya-yucatan-guatemala-1524',
      'portugal-kongo-afonso-sao-tome-1483',
      'inca-civil-war-1529',
      'pizarro-inca-1532',
      'coronado-southwest-1540',
      'valdivia-lautaro-mapuche-arauco-war-1541',
      'de-soto-orellana-amazon-descent-1541',
      'zacatecas-silver-chichimeca-war-1546',
      'brazil-south-atlantic-slave-trade-1550',
      'montesinos-las-casas-valladolid-1550',
      'menendez-st-augustine-florida-1565',
      'vilcabamba-1572',
      'onate-acoma-1598',
      'quilombo-dos-palmares-zumbi-1605',
      'maroon-republics-yanga-palenque-jesuit-guarani-1609',
      'beaver-wars-haudenosaunee-1640',
      'caribbean-buccaneers-suriname-maroons-1655',
      'pueblo-revolt-1680',
      'comanche-apache-wars-1706',
      'lisbon-earthquake-pombal-guarani-1755',
      'captain-cook-pacific-chronometer-australia-1768',
      'lakota-plains-wars-1776',
      'tupac-amaru-ii-andean-rebellion-1780',
      'haitian-revolution-1791',
      'mexican-independence-hidalgo-morelos-guerrero-1810',
      'empire-of-brazil-independence-lei-aurea-1822',
      'trail-of-tears-1830',
      'cabanagem-farroupilha-regency-brazil-1835',
      'revolutions-1848-german-italian-unification-1848',
      'us-civil-war-emancipation',
      'amazon-rubber-boom-manaus-sao-paulo-immigration-1890',
      'mexican-revolution-zapata-1910',
      'india-independence-decolonization-1947',
      'civil-rights-apartheid-human-rights',
    ],
  },
  {
    id: 'silver-trade',
    label: 'Global Trade & Navigation',
    shortLabel: '🪙 Global Trade & Navigation',
    color: '#5CE1E6',
    description:
      'Follow Phoenician ships, the Silk Road, treasure fleets, Potosí silver, and Manila galleons to the Suez Canal, the oil shocks, and today’s container ports.',
    eventIds: [
      'polynesian-austronesian-voyaging',
      'bronze-age-collapse-phoenicians',
      'qin-unification-han-silk-road',
      'sui-grand-canal-reunification-china-589',
      'khmer-angkor-chola-indian-ocean',
      'crusades-mediterranean-republics',
      'aksum-swahili-kilwa-great-zimbabwe-330',
      'cahokia-mississippian-mounds-1050',
      'polynesian-aotearoa-rapa-nui-hawaii-1200',
      'mali-empire-mansa-musa-timbuktu',
      'caravel-and-sails-1400',
      'zheng-he-ming-treasure-fleets',
      'portugal-atlantic-islands-azores-1419',
      'dias-vasco-da-gama-india-1488',
      'columbus-1492',
      'tordesillas-1494',
      'cabral-arrival-brazil-1500',
      'magellan-elcano-1519',
      'cortes-tenochtitlan-1519',
      'portugal-kongo-afonso-sao-tome-1483',
      'pizarro-inca-1532',
      'brazil-capitanias-salvador-sugar-1534',
      'potosi-silver-1545',
      'zacatecas-silver-chichimeca-war-1546',
      'legazpi-urdaneta-tornaviaje-1565',
      'drake-british-1577',
      'safavid-isfahan-russian-siberia-fur-march-1581',
      'dutch-golden-age-voc-amsterdam-batavia-1602',
      'tokugawa-edo-japan',
      'british-atlantic-1607',
      'japan-spain-hasekura-1613',
      'caribbean-buccaneers-suriname-maroons-1655',
      'colonia-sacramento-banda-oriental-1680',
      'bandeirantes-minas-gerais-gold-1695',
      'cartagena-de-indias-blas-de-lezo-bourbon-1741',
      'high-qing-dynasty-kangxi-qianlong-1683',
      'captain-cook-pacific-chronometer-australia-1768',
      'louisiana-purchase-1803',
      'opium-wars-taiping-qing',
      'suez-scramble-for-africa-panama',
      'amazon-rubber-boom-manaus-sao-paulo-immigration-1890',
      'modern-china-deng-globalization',
      'iranian-revolution-oil-shocks-1979',
      'european-union-maastricht-globalization-1992',
      'september-11-financial-crisis-arab-spring-2001',
    ],
  },
  {
    id: 'tech-navigation',
    label: 'Tech, Ships & Science',
    shortLabel: '⛵ Tech & Science',
    color: '#FB923C',
    description:
      'Explore how stone tools, farming, metal trade, paper, printing, gunpowder, lateen sails, the telescope, vaccines, steam, electricity, and gene editing changed history.',
    eventIds: [
      'dawn-of-stone-tools-lucy-oldowan-3300000bce',
      'neolithic-agricultural-revolution',
      'bronze-age-tin-trade-uluburun-nebra-1600bce',
      'shang-oracle-bones-paper-east-asian-writing-1250bce',
      'gupta-golden-age-india',
      'sui-grand-canal-reunification-china-589',
      'tang-song-printing-compass',
      'invention-of-gunpowder-850',
      'caravel-and-sails-1400',
      'hundred-years-war-joan-of-arc-1337',
      'constantinople-1453-gutenberg-press',
      'italian-renaissance-florence-venice-1434',
      'columbus-1492',
      'balboa-ponce-1513',
      'magellan-elcano-1519',
      'cortes-tenochtitlan-1519',
      'ottoman-suleiman-vienna-lepanto-1520',
      'pizarro-inca-1532',
      'scientific-revolution-galileo-newton',
      'drake-british-1577',
      'sor-juana-baroque-new-spain-enlightenment-1689',
      'european-enlightenment-encyclopedie-1689',
      'industrial-revolution-steam-rail',
      'captain-cook-pacific-chronometer-australia-1768',
      'humboldt-voyage-1799',
      'balmis-global-smallpox-vaccine-expedition-1803',
      'darwin-beagle-pasteur-germ-theory-1831',
      'meiji-restoration-japan-1868',
      'suez-scramble-for-africa-panama',
      'second-industrial-electricity-wright-flyer-1879',
      'ww2-ultra-enigma-partisans-code-talkers-1941',
      'apollo-11-moon-1969',
      'space-planetary-probes-venera-viking-cassini-1975',
      'human-genome-crispr-mrna-climate',
      'ai-science-nobel-2024-alignment-governance-2024',
    ],
  },
];

export interface ScaleAnchorPlaque {
  headline: string;
  comparison: string;
  accent: string;
}

const LEGACY_SCALE_ANCHORS: Record<string, ScaleAnchorPlaque> = {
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
  'canary-islands-1402': {
    headline: '94 Years · Trial Run for the Americas',
    comparison: 'The sugar, coerced-labor, and trade-wind methods tested here between 1402 and 1496 were later exported across the Atlantic.',
    accent: '#F4C430',
  },
  'laws-of-burgos-1512': {
    headline: '35 Ordinances · December 27, 1512',
    comparison: 'Issued one year after Montesinos’s 1511 sermon, the laws regulated the encomienda instead of ending it.',
    accent: '#FF6B6B',
  },
  'balboa-ponce-1513': {
    headline: 'One Year · Two Ocean Gateways',
    comparison: 'In 1513, Balboa reached the Pacific on foot and Ponce de León’s pilot logged the current that later carried treasure fleets home.',
    accent: '#5CE1E6',
  },
  'middle-passage-1518': {
    headline: '4,000 Captives · One 1518 Charter',
    comparison: 'Gorrevod’s license opened direct shipment from Africa, a traffic this chapter follows for 291 years, from 1517 to 1808.',
    accent: '#FF3B30',
  },
  'cabeza-de-vaca-1527': {
    headline: '2,400 Miles on Foot · 4 Survivors',
    comparison: 'They walked roughly the straight-line distance from Los Angeles to New York.',
    accent: '#F4C430',
  },
  'german-welser-1528': {
    headline: '18 Years of German Bank Rule',
    comparison: 'The Welsers of Augsburg received Venezuela after financing Charles V’s election as Holy Roman Emperor.',
    accent: '#8AC926',
  },
  'coronado-southwest-1540': {
    headline: '~350 Soldiers · 1,000+ Indigenous Allies',
    comparison: 'Mexica and Purépecha allies outnumbered the Spanish soldiers by almost 3 to 1.',
    accent: '#FF7B39',
  },
  'new-laws-1542': {
    headline: '4 Years From Decree to Backlash',
    comparison: 'By 1546, encomenderos in Peru had killed their own viceroy to block the laws, and Coronado had been cleared.',
    accent: '#FF6B6B',
  },
  'vilcabamba-1572': {
    headline: '36 Years of Neo-Inca Independence',
    comparison: 'An independent Inca state survived until 40 years after Pizarro captured Atahualpa in 1532.',
    accent: '#34D399',
  },
  'drake-british-1577': {
    headline: '4,700% Return · 26 Tons of Silver',
    comparison: 'Drake’s investors received about £47 for every £1, much of it from one captured galleon, the Cacafuego.',
    accent: '#FF7B39',
  },
  'british-atlantic-1607': {
    headline: '4 Footholds in 35 Years',
    comparison: 'Roanoke (1585), Jamestown (1607), Dutch Fort Nassau (1614), and the Mayflower landing (1620) all fall within one lifetime.',
    accent: '#FF7B39',
  },
  'santa-fe-1610': {
    headline: '32 Wagons · Once Every 3 Years',
    comparison: 'Mission supply caravans from Mexico City were the main scheduled link between Santa Fe and the rest of New Spain.',
    accent: '#F4C430',
  },
  'french-mississippi-1682': {
    headline: '36 Years From Claim to City',
    comparison: 'La Salle claimed the whole Mississippi basin in 1682, but France did not found New Orleans until 1718.',
    accent: '#4EA8DE',
  },
  'alta-california-1769': {
    headline: '21 Franciscan Missions',
    comparison: 'Spain launched the Sacred Expedition seven years before the American Declaration of Independence.',
    accent: '#F4C430',
  },
  'humboldt-voyage-1799': {
    headline: '60,000 Plant Specimens · 5 Years',
    comparison: 'Humboldt’s 24,000 nautical miles exceed one full lap of the equator, which is about 21,600.',
    accent: '#8AC926',
  },
  'independence-1810': {
    headline: '3 Centuries of Rule Undone in 18 Years',
    comparison: 'San Martín’s Army of the Andes crossed the high passes with about 5,200 people and 10,000 mules.',
    accent: '#FF6B6B',
  },
  'german-migration-1844': {
    headline: '5,300 Nautical Miles · Bremerhaven to Texas',
    comparison: 'The 1847 Meusebach–Comanche Treaty is remembered as one that neither side broke.',
    accent: '#8AC926',
  },
};

/** One scale-and-context plaque per chapter ID. */
export const CHAPTER_SCALE_ANCHORS: Record<string, ScaleAnchorPlaque> = {
  ...LEGACY_SCALE_ANCHORS,
  ...WORLD_SCALE_ANCHORS,
  ...IBERIAN_SCALE_ANCHORS,
  ...MODERN_SCALE_ANCHORS,
  ...WORLD_EXPANSION_SCALE_ANCHORS,
  ...FOCUS_EXPANSION_SCALE_ANCHORS,
  ...PREHISTORY_SCALE_ANCHORS,
  ...LEVANT_SCALE_ANCHORS,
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
        'https://upload.wikimedia.org/wikipedia/commons/f/f3/Acoma_New_Mexico_1846_-_1847.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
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
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Palace_of_the_Governors.jpg/960px-Palace_of_the_Governors.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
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
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Palace_of_the_Governors.jpg/960px-Palace_of_the_Governors.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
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
