/**
 * Which historical people each chapter offers a family tree for. It lives apart from
 * `wikidataGenealogy.ts`, so the story drawer can use it without loading the seed trees.
 */

export interface LineageFigure {
  qid: string;
  name: string;
  role: string;
}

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
