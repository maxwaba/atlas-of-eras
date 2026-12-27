/**
 * Guided documentary episodes: ordered tours through existing Atlas chapters. The picker and
 * the player are in `components/GuidedEpisodesModal.tsx`.
 *
 * To add a stop, insert it in an episode's `stops` list. `defineEpisode` numbers the stops.
 *
 * - `subStageId` must belong to the campaign timeline of the same `chapterId`. The globe looks
 *   stages up by chapter, so it ignores a stage from another chapter.
 * - `narrationText` is read aloud. Write out "about", and avoid symbols and parentheses.
 * - `holdSeconds` is about one second for every 2.5 words of narration, plus 2 seconds.
 */
import type { VantagePreset } from '../utils/cameraVantage';
import type { MapOverlayCamera } from './historicalMapOverlays';
import type { HistoricalOverlayId } from './historicalOverlayEras';

export interface GuidedEpisodeStop {
  /** Position in the episode, starting at 1 */
  stopNumber: number;
  chapterId: string;
  subStageId?: string;
  /** Map overlays to show at this stop. An empty list means that no overlay depicts the period. */
  overlayIds: HistoricalOverlayId[];
  vantagePreset: VantagePreset;
  headline: string;
  /** Two to five spoken sentences */
  narrationText: string;
  /** How long the stop lasts without voiceover */
  holdSeconds: number;
  /** Replaces the chapter's dates when the narration covers a different period */
  dateLabel?: string;
  /** Set when the narration is about a place that the chapter's own camera doesn't show */
  camera?: MapOverlayCamera;
}

export interface GuidedDocumentaryEpisode {
  id: string;
  title: string;
  /** Fits on one line of a phone */
  shortTitle: string;
  eraLabel: string;
  summary: string;
  accentColor: string;
  /** An image from the gallery of one of the episode's chapters */
  cover: { chapterId: string; imageTitle: string };
  stops: GuidedEpisodeStop[];
}

type EpisodeDraft = Omit<GuidedDocumentaryEpisode, 'stops'> & {
  stops: Omit<GuidedEpisodeStop, 'stopNumber'>[];
};

const defineEpisode = ({ stops, ...episode }: EpisodeDraft): GuidedDocumentaryEpisode => ({
  ...episode,
  stops: stops.map((stop, i) => ({ stopNumber: i + 1, ...stop })),
});

/** Running time without voiceover. */
export const getEpisodeSeconds = (episode: GuidedDocumentaryEpisode): number =>
  episode.stops.reduce((total, stop) => total + stop.holdSeconds, 0);

export const GUIDED_DOCUMENTARY_EPISODES: GuidedDocumentaryEpisode[] = [
  defineEpisode({
    id: 'ep-becoming-human',
    title: '3.3 Million Years of Becoming Human: Stone, Fire, Ice Bridges & Ancient DNA',
    shortTitle: 'Becoming Human',
    eraLabel: '3.3 million – 6500 BCE',
    summary:
      'Follow the first toolmakers, the spread of early humans across Asia, the people our ancestors met on the way, and the journeys that reached Australia and the Americas.',
    accentColor: '#34D399',
    cover: {
      chapterId: 'ice-age-cave-art-flutes-first-dogs-36000bce',
      imageTitle: 'Polychrome Bison, Altamira',
    },
    stops: [
      {
        chapterId: 'dawn-of-stone-tools-lucy-oldowan-3300000bce',
        subStageId: 'prehistory-1-lomekwi-olduvai-first-tools',
        overlayIds: [],
        vantagePreset: 'regional',
        headline: 'The first toolmakers',
        narrationText:
          'About 3.3 million years ago, beside Lake Turkana in Kenya, someone strikes sharp flakes from heavy blocks of stone. We don’t know who, because the tools are about half a million years older than the oldest known fossil of our own genus, Homo. Upright walking is older still: at Laetoli in Tanzania, footprints cross volcanic ash that fell about 3.66 million years ago.',
        holdSeconds: 27,
      },
      {
        chapterId: 'homo-erectus-fire-acheulean-first-dispersal-1800000bce',
        overlayIds: [],
        vantagePreset: 'orbital',
        headline: 'Out of Africa, the first time',
        narrationText:
          'By 1.8 million years ago, early humans live at Dmanisi in Georgia, and Homo erectus later reaches Java and China. In Africa, toolmakers shape two-sided hand axes, a design that lasts for more than a million years. Burned bone in South Africa’s Wonderwerk Cave records fire about a million years ago, although nobody knows whether these people could light one or only keep one burning.',
        holdSeconds: 28,
      },
      {
        chapterId: 'human-evolution-out-of-africa',
        overlayIds: ['hominin-ranges'],
        vantagePreset: 'orbital',
        headline: 'Our own species appears',
        narrationText:
          'By about 300,000 years ago, early members of our species live at Jebel Irhoud in Morocco, and later fossils appear in Ethiopia. No single valley is our birthplace; many researchers now see a web of connected populations across Africa. Roughly 70,000 to 50,000 years ago, small groups cross into Arabia and Eurasia, and most of the ancestry of people outside Africa today goes back to them.',
        holdSeconds: 29,
      },
      {
        chapterId: 'neanderthals-denisovans-interbreeding',
        overlayIds: ['hominin-ranges'],
        vantagePreset: 'orbital',
        headline: 'The humans we met',
        narrationText:
          'The travelers aren’t alone. Neanderthals already live from Iberia to Siberia, and a finger bone from Denisova Cave reveals another people, the Denisovans, identified first from their DNA. The groups meet and have children together, so most people with ancestry outside Africa still carry about one to two percent Neanderthal DNA.',
        holdSeconds: 22,
      },
      {
        chapterId: 'boat-migrations-sunda-sahul',
        overlayIds: ['hominin-ranges'],
        vantagePreset: 'orbital',
        headline: 'Across the open sea to Sahul',
        narrationText:
          'At least 50,000 years ago, and perhaps as early as 65,000, people reach Sahul, the continent that joined Australia and New Guinea. No land bridge ever spanned the gap, so they had to cross about 90 kilometers of open water. None of their boats survive, but Aboriginal Australians carry on one of the oldest continuous cultures on Earth.',
        holdSeconds: 25,
      },
      {
        chapterId: 'ice-age-cave-art-flutes-first-dogs-36000bce',
        overlayIds: ['hominin-ranges'],
        vantagePreset: 'regional',
        headline: 'Music and pictures in the Ice Age',
        narrationText:
          'In the caves of southern Germany, musicians play flutes of vulture bone and mammoth ivory about 40,000 years ago. At Chauvet in France, artists draw lions and rhinos in motion, and at Altamira in Spain, they use bulges in the ceiling to give bison their shape. During the same Ice Age, wolves that live near people become dogs.',
        holdSeconds: 25,
      },
      {
        chapterId: 'beringia-kelp-highway-americas',
        overlayIds: ['hominin-ranges'],
        vantagePreset: 'orbital',
        headline: 'A land bridge to the Americas',
        narrationText:
          'With so much water frozen into ice sheets, the sea falls about 120 meters, and a grassy plain called Beringia joins Siberia to Alaska. Footprints at White Sands in New Mexico, dated to between 23,000 and 21,000 years ago, suggest that people arrive before a route opens through the inland ice. Some may follow the Pacific coast, where kelp forests shelter seals, fish, and shellfish.',
        holdSeconds: 28,
      },
      {
        chapterId: 'neolithic-agricultural-revolution',
        overlayIds: ['cradles-of-writing-agriculture'],
        vantagePreset: 'regional',
        headline: 'The first farmers',
        narrationText:
          'As the ice retreats, foragers at Göbekli Tepe raise carved pillars up to five and a half meters tall, some 6,000 years before Stonehenge. In the same region, people begin to grow wheat and barley, while others independently domesticate rice in China, maize in Mexico, and potatoes in the Andes. Harvests feed villages and eventually cities, but the skeletons of early farmers also record harder work and new diseases.',
        holdSeconds: 30,
      },
    ],
  }),

  defineEpisode({
    id: 'ep-invention-of-writing',
    title: 'From Wet Clay to the Alphabet: How Humanity Invented & Deciphered Writing',
    shortTitle: 'The Invention of Writing',
    eraLabel: '3300 BCE – 1973 CE',
    summary:
      'See writing begin in accounting offices and royal tombs, shrink to fewer than 30 signs in the Sinai desert, start again in the Americas, and return to life when scholars learn to read it.',
    accentColor: '#F4C430',
    cover: {
      chapterId: 'deciphering-lost-scripts-rosetta-behistun-knorosov-1822',
      imageTitle: 'The Rosetta Stone',
    },
    stops: [
      {
        chapterId: 'clay-tokens-uruk-invention-of-cuneiform-3300bce',
        subStageId: 'writing-2-uruk-enheduanna',
        overlayIds: ['cradles-of-writing-agriculture'],
        vantagePreset: 'regional',
        headline: 'Uruk’s accountants',
        narrationText:
          'Writing begins with bookkeeping. In Uruk, about 3300 BCE, scribes press signs for barley and sheep into wet clay, and a name on several accounts, Kushim, may be the oldest personal name we can read. Once the sign for an arrow, pronounced tee, can also stand for the word for life, clay can record speech.',
        holdSeconds: 24,
      },
      {
        chapterId: 'egyptian-hieroglyphs-abydos-papyrus-3250bce',
        overlayIds: ['cradles-of-writing-agriculture'],
        vantagePreset: 'regional',
        headline: 'Labels in a royal tomb',
        narrationText:
          'At Abydos in Egypt, about 3250 BCE, small tags of bone and ivory label the goods in a ruler’s tomb with birds, elephants, and mountains. Hieroglyphs grow into a system that mixes sounds, whole words, and silent clues to meaning, while scribes write daily records in a quicker script, in ink on papyrus. Scholars still debate whether the idea came from Mesopotamia or arose on the Nile.',
        holdSeconds: 28,
      },
      {
        chapterId: 'undeciphered-scripts-indus-linear-a-2400bce',
        overlayIds: ['cradles-of-writing-agriculture'],
        vantagePreset: 'orbital',
        headline: 'Scripts nobody can read',
        narrationText:
          'Not every script has given up its meaning. The people of the Indus Valley leave signs on about 4,000 objects, and Minoan clerks on Crete write Linear A, but nobody today understands either one. The texts are short, no bilingual inscription has turned up, and the languages behind them are uncertain.',
        holdSeconds: 22,
      },
      {
        chapterId: 'proto-sinaitic-invention-of-the-alphabet-1850bce',
        overlayIds: ['cradles-of-writing-agriculture'],
        vantagePreset: 'regional',
        headline: 'An alphabet in the Sinai mines',
        narrationText:
          'About 1850 BCE, Canaanite workers at the turquoise mines of Serabit el-Khadem in Sinai put Egyptian pictures to a new use. The picture of a house, bet, stands for the sound b, and water, mem, stands for m. Fewer than 30 signs now do work that takes Egyptian scribes hundreds, and nearly every alphabet in use today descends from this idea.',
        holdSeconds: 27,
      },
      {
        chapterId: 'shang-oracle-bones-paper-east-asian-writing-1250bce',
        overlayIds: ['cradles-of-writing-agriculture'],
        vantagePreset: 'regional',
        headline: 'Questions carved in bone',
        narrationText:
          'At Anyang, diviners of the Shang kings heat ox bones and turtle shells until they crack, read the cracks as answers, and carve the questions beside them. About 160,000 inscribed pieces survive, the oldest known body of Chinese writing, and many of the characters have direct descendants in use today. In 105 CE, the court official Cai Lun presents an improved way to make paper.',
        holdSeconds: 28,
      },
      {
        chapterId: 'bronze-age-collapse-phoenicians',
        overlayIds: ['cradles-of-writing-agriculture'],
        vantagePreset: 'orbital',
        headline: 'Letters that travel by ship',
        narrationText:
          'After many Bronze Age palaces fall, sailors from Tyre, Sidon, and Byblos carry cedar, purple dye, and a script of 22 letters across the Mediterranean. Their letters record only consonants. By the eighth century BCE, Greeks turn some of them into vowels, and from the Greek alphabet come the Latin and Cyrillic letters.',
        holdSeconds: 23,
      },
      {
        chapterId: 'mesoamerican-writing-olmec-zapotec-maya-quipus-900bce',
        overlayIds: ['cradles-of-writing-agriculture'],
        vantagePreset: 'orbital',
        headline: 'Invented again in the Americas',
        narrationText:
          'With no contact with Asia, Africa, or Europe, people in Mesoamerica invent writing for themselves. Zapotec carvers set names and dates in stone at Monte Albán, and Maya scribes combine signs for words and syllables in folding books of bark paper. In 1562, the friar Diego de Landa burns Maya books at Maní, and only four Maya books are known to survive today.',
        holdSeconds: 27,
      },
      {
        chapterId: 'deciphering-lost-scripts-rosetta-behistun-knorosov-1822',
        overlayIds: ['cradles-of-writing-agriculture'],
        vantagePreset: 'orbital',
        headline: 'Reading the lost scripts again',
        narrationText:
          'In 1799, French soldiers at Rosetta find one decree written in hieroglyphs, Demotic, and Greek, and in 1822, Jean-François Champollion shows how the hieroglyphs work. Alice Kober and Michael Ventris unlock Linear B, and Yuri Knorozov argues that Maya signs can spell syllables. Each breakthrough lets people of the past be read in their own words.',
        holdSeconds: 24,
      },
    ],
  }),

  // Narration here states what is documented and names each side's own terms. Keep new stops to
  // the same standard, and keep the stops in chronological order.
  defineEpisode({
    id: 'ep-levant-israel-palestine',
    title:
      'Jerusalem & the Levant: From Ancient Canaan, Judah & Roman Judea to the Israel–Palestine Conflict',
    shortTitle: 'Jerusalem & the Levant',
    eraLabel: '1850 BCE – 2026 CE',
    summary:
      'Trace one small region through Canaanite, Israelite, Persian, Roman, Islamic, crusader, Ottoman, and British rule, to the war of 1948, the Oslo Accords, and the war in Gaza, and through the claims that Israelis and Palestinians still dispute.',
    accentColor: '#E6CCB2',
    cover: {
      chapterId: 'rise-of-islam-abbasid-baghdad',
      imageTitle: 'Dome of the Rock (Jerusalem · 691–692)',
    },
    stops: [
      {
        chapterId: 'proto-sinaitic-invention-of-the-alphabet-1850bce',
        overlayIds: ['cradles-of-writing-agriculture'],
        vantagePreset: 'regional',
        headline: 'Canaan, between two empires',
        dateLabel: 'c. 1850–1208 BCE',
        narrationText:
          'Between Egypt and Mesopotamia lies a land that ancient texts call Canaan, home to several peoples who speak related Semitic languages. About 1850 BCE, Canaanite workers in the Sinai mines write with signs that become the ancestor of the Phoenician, Hebrew, and Arabic scripts. About 1208 BCE, an Egyptian victory monument gives the earliest widely accepted mention of a people called Israel.',
        holdSeconds: 27,
      },
      {
        chapterId: 'ancient-israel-judah-first-second-temple-1000bce',
        overlayIds: ['cradles-of-writing-agriculture'],
        vantagePreset: 'regional',
        headline: 'Israel, Judah, and exile',
        dateLabel: 'c. 900–586 BCE',
        narrationText:
          'By the ninth century BCE, two kingdoms hold the hill country, Israel in the north and Judah around Jerusalem, with Philistine, Phoenician, Aramean, and Moabite neighbors. Assyria conquers Israel about 722 BCE. About 586 BCE, Babylon destroys Jerusalem and its First Temple and takes many Judeans into exile.',
        holdSeconds: 22,
      },
      {
        chapterId: 'achaemenid-persia-cyrus-persepolis-550bce',
        overlayIds: ['cradles-of-writing-agriculture'],
        vantagePreset: 'regional',
        headline: 'Return and a Second Temple',
        dateLabel: '539–63 BCE',
        camera: { lng: 40, lat: 32.5, zoom: 4.4, pitch: 34, bearing: 0 },
        narrationText:
          'In 539 BCE, Cyrus of Persia takes Babylon, and the Hebrew Bible credits him with letting Judean exiles go home. A Second Temple rises in Jerusalem, completed by tradition about 515 BCE. After Alexander’s conquest and a revolt against Seleucid rule, the Hasmonean dynasty governs Judea until Rome takes control in 63 BCE.',
        holdSeconds: 23,
      },
      {
        chapterId: 'origins-spread-christianity',
        overlayIds: ['ancient-empires'],
        vantagePreset: 'regional',
        headline: 'Jesus and the first Christians',
        dateLabel: 'c. 30–60 CE',
        narrationText:
          'About 30 CE, the Roman prefect Pontius Pilate has Jesus of Nazareth, a Jewish teacher, crucified in Jerusalem. His followers, Jews at first, believe that he rose from the dead. Within a generation they carry a new faith along Roman roads to Syria, Greece, and Rome itself.',
        holdSeconds: 21,
      },
      {
        chapterId: 'roman-judea-temple-destruction-bar-kokhba-diaspora-70ce',
        subStageId: 'judea-diaspora-2-revolt-qumran-masada',
        overlayIds: ['ancient-empires'],
        vantagePreset: 'regional',
        headline: 'The Second Temple burns',
        narrationText:
          'In 66 CE, Judea rises against Rome. Four years later, Titus takes Jerusalem, and the city and the Second Temple burn. The fortress of Masada falls in 73 or 74. With the Temple gone, rabbis begin to build a Judaism of study and prayer.',
        holdSeconds: 20,
      },
      {
        chapterId: 'roman-judea-temple-destruction-bar-kokhba-diaspora-70ce',
        subStageId: 'judea-diaspora-3-bar-kokhba-galilee',
        overlayIds: ['ancient-empires'],
        vantagePreset: 'regional',
        headline: 'Bar Kokhba, Galilee, and the diaspora',
        narrationText:
          'In 132, Judea revolts again, under Simon bar Kokhba. The war ends with heavy losses on both sides, Hadrian bars Jews from Jerusalem, and Judaea becomes Syria Palaestina. Many scholars read the new name as a punishment, though Greek writers had long called the region Palestine. Jewish life goes on in Galilee, where the Mishnah is compiled about 200, and in a diaspora that already reaches from Babylonia to Rome.',
        holdSeconds: 30,
      },
      {
        chapterId: 'rise-of-islam-abbasid-baghdad',
        overlayIds: ['ancient-empires'],
        vantagePreset: 'regional',
        headline: 'A city holy to three faiths',
        dateLabel: 'c. 638–1000 CE',
        camera: { lng: 36, lat: 31.5, zoom: 4.6, pitch: 34, bearing: 0 },
        narrationText:
          'About 638, Jerusalem surrenders to a Muslim army in the time of the caliph Umar. The Dome of the Rock, completed about 691, stands on a site holy to both Jews and Muslims, near the church that marks the tomb of Jesus for Christians. Over the following centuries, Arabic becomes the common language and Islam the majority faith, and Christian and Jewish communities remain.',
        holdSeconds: 28,
      },
      {
        chapterId: 'crusades-mediterranean-republics',
        overlayIds: ['medieval-trade-networks'],
        vantagePreset: 'regional',
        headline: 'Crusaders, Saladin, and Mamluks',
        narrationText:
          'In July 1099, crusaders storm Jerusalem and kill much of its Muslim and Jewish population. Saladin retakes the city in 1187, this time after a negotiated surrender. When Acre falls to the Mamluks in 1291, the crusader states on the coast come to an end, but pilgrims of three faiths keep coming to Jerusalem.',
        holdSeconds: 23,
      },
      {
        chapterId: 'british-mandate-zionism-balfour-partition-1917',
        overlayIds: [],
        vantagePreset: 'regional',
        headline: 'Ottoman rule to British Mandate',
        dateLabel: '1516–1939',
        narrationText:
          'The Ottoman Empire governs the region from 1516 for four centuries. From 1881, Jews fleeing pogroms in the Russian Empire found farm villages, and a movement, Zionism, seeks a national home in Palestine, where most people are Arabic-speaking Muslims and Christians and a Jewish minority has long lived. During World War I, Britain encourages Arab hopes for independence, and in 1917 it also backs a Jewish national home. Under the British Mandate, two national movements claim the same land, and in 1936 Arabs revolt against British rule and Jewish immigration.',
        holdSeconds: 38,
      },
      {
        chapterId: 'israel-arab-wars-suez-camp-david-1948',
        subStageId: 'levant-5-1948-independence-nakba',
        overlayIds: ['decolonization-chokepoints'],
        vantagePreset: 'regional',
        headline: 'Independence and Nakba',
        narrationText:
          'In November 1947, two years after the Holocaust, the United Nations votes to divide Palestine. Jewish leaders accept the plan, Palestinian and Arab leaders reject it, and civil war begins. In May 1948, Israel declares independence and survives an attack by five Arab armies. More than 700,000 Palestinians flee or are expelled, a loss they call the Nakba, or catastrophe. In the years that follow, hundreds of thousands of Jews leave or are driven from Arab countries, and most settle in Israel.',
        holdSeconds: 35,
      },
      {
        chapterId: 'israel-arab-wars-suez-camp-david-1948',
        subStageId: 'levant-6-1967-camp-david',
        overlayIds: ['decolonization-chokepoints'],
        vantagePreset: 'regional',
        headline: 'The 1967 war and Camp David',
        dateLabel: '1967–1982',
        narrationText:
          'In June 1967, with Egyptian troops in Sinai and the Straits of Tiran closed to its ships, Israel strikes first. In six days it takes the West Bank, East Jerusalem, Gaza, Sinai, and the Golan Heights, and about 300,000 Palestinians are displaced. Egypt and Syria attack in October 1973 to regain their land. The Camp David Accords lead to a treaty between Egypt and Israel in 1979, and Israel leaves Sinai by 1982.',
        holdSeconds: 31,
      },
      {
        chapterId: 'oslo-accords-intifadas-gaza-israel-palestine-1993',
        overlayIds: [],
        vantagePreset: 'regional',
        headline: 'Intifadas and the Oslo Accords',
        dateLabel: '1987–2005',
        narrationText:
          'In December 1987, Palestinians in Gaza and the West Bank rise against Israeli occupation. In 1993, Yitzhak Rabin and Yasser Arafat shake hands on the first Oslo Accord, which leads to a Palestinian Authority but leaves borders, Jerusalem, settlements, security, and refugees for later. Hamas bombings and an Israeli settler’s massacre in Hebron shake the talks, and a Jewish extremist kills Rabin in 1995. Talks fail in 2000, and the second intifada costs about 3,000 Palestinian and 1,000 Israeli lives.',
        holdSeconds: 34,
      },
      {
        chapterId: 'oslo-accords-intifadas-gaza-israel-palestine-1993',
        overlayIds: [],
        vantagePreset: 'regional',
        headline: 'October 7 and the war in Gaza',
        dateLabel: '2005–2026',
        camera: { lng: 34.36, lat: 31.4, zoom: 8.4, pitch: 46, bearing: 0 },
        narrationText:
          'Israel leaves Gaza in 2005, Hamas seizes it in 2007, and Israel and Egypt blockade it, while Israeli settlements in the West Bank keep growing. On October 7, 2023, a Hamas-led attack kills 1,195 people in Israel, most of them civilians, and takes 251 hostages. Israel’s war in Gaza kills more than 74,000 Palestinians, by the count of the Gaza Health Ministry, and displaces nearly everyone there. A ceasefire begins in October 2025, but killings continue, and statehood, borders, and security stay unresolved.',
        holdSeconds: 35,
      },
    ],
  }),

  defineEpisode({
    id: 'ep-rome-to-spain',
    title: 'Rome, Al-Andalus & the Forging of Iberia',
    shortTitle: 'Rome to Spain',
    eraLabel: '218 BCE – 1492 CE',
    summary:
      'Watch Iberia pass from Carthage to Rome, from Visigothic Toledo to Umayyad Córdoba, and on to the kingdoms that become Portugal and Spain.',
    accentColor: '#F87171',
    cover: {
      chapterId: 'al-andalus-cordoba-711',
      imageTitle: 'Great Mosque–Cathedral of Córdoba (Begun 785 CE)',
    },
    stops: [
      {
        chapterId: 'roman-hispania-218bce',
        overlayIds: ['ancient-empires'],
        vantagePreset: 'regional',
        headline: 'Rome lands at Emporion',
        dateLabel: '219–218 BCE',
        narrationText:
          'Southern Iberia, with its silver and its soldiers, belongs to the empire of Carthage. When Hannibal storms Saguntum, a city under Roman protection, war follows, and in 218 BCE Roman legions land at the Greek port of Emporion to cut his supply line. They come to win one war, and Rome stays for more than six centuries.',
        holdSeconds: 25,
      },
      {
        chapterId: 'punic-wars-hannibal-scipio-218bce',
        overlayIds: ['ancient-empires'],
        vantagePreset: 'regional',
        headline: 'Hannibal against Scipio',
        dateLabel: '218–202 BCE',
        narrationText:
          'Hannibal crosses the Pyrenees, the Rhône, and the Alps with war elephants, and at Cannae, in 216 BCE, he surrounds and destroys a larger Roman army. Rome answers in Iberia, where Scipio captures New Carthage, today’s Cartagena, in 209. Seven years later, he defeats Hannibal at Zama in North Africa.',
        holdSeconds: 22,
      },
      {
        chapterId: 'roman-empire-height-117ce',
        overlayIds: ['ancient-empires'],
        vantagePreset: 'orbital',
        headline: 'Emperors from Hispania',
        dateLabel: '19 BCE – 138 CE',
        narrationText:
          'Conquest takes two centuries, until the last major campaign in the north ends under Augustus in 19 BCE. By 117 CE, Trajan, born at Italica near modern Seville, rules from Britain to Mesopotamia, and Hadrian, whose family comes from the same town, succeeds him. Hispania sends Rome olive oil, fish sauce, and silver, and the Latin spoken there grows into Spanish, Portuguese, and Catalan.',
        holdSeconds: 28,
      },
      {
        chapterId: 'visigothic-toledo-476ce',
        overlayIds: ['ancient-empires'],
        vantagePreset: 'regional',
        headline: 'The Visigoths of Toledo',
        narrationText:
          'As Roman power in the west collapses, Visigothic kings make Toledo their capital and bring most of the peninsula under one crown. In 589, King Reccared leaves Arian Christianity for the Catholic church. A royal law code keeps Roman legal ideas in use for centuries, while kings and church councils impose harsh laws on the kingdom’s Jews.',
        holdSeconds: 25,
      },
      {
        chapterId: 'al-andalus-cordoba-711',
        overlayIds: ['medieval-trade-networks'],
        vantagePreset: 'regional',
        headline: 'Córdoba and al-Andalus',
        narrationText:
          'In 711, Tariq ibn Ziyad crosses the strait that still bears his name, Gibraltar, and most of Iberia becomes al-Andalus. By the tenth century, Umayyad Córdoba is one of the largest cities in Europe, known for its libraries, its scholars, and its Great Mosque. Muslims, Christians, and Jews live there under unequal laws, through long periods of cooperation and outbreaks of violence.',
        holdSeconds: 27,
      },
      {
        chapterId: 'portugal-atlantic-islands-azores-1419',
        overlayIds: ['portuguese-global-empire'],
        vantagePreset: 'orbital',
        headline: 'Portugal turns to the Atlantic',
        dateLabel: '1085–1460',
        narrationText:
          'The Christian kingdoms of the north push south: Toledo falls in 1085, Córdoba in 1236, and Seville in 1248. Portugal, a kingdom in its own right since the twelfth century, takes the last of its southern coast in 1249. From there, its captains reach Madeira and the Azores, and in 1444, 235 captives from West Africa are divided up for sale at Lagos.',
        holdSeconds: 28,
      },
      {
        chapterId: 'creation-of-spain-1469',
        overlayIds: ['medieval-trade-networks'],
        vantagePreset: 'regional',
        headline: 'Two crowns take Granada',
        narrationText:
          'In 1469, Isabella of Castile marries Ferdinand of Aragón, and their two crowns, which keep separate laws, act together. In January 1492, Granada, the last Muslim state in Iberia, surrenders, and within three months the monarchs order Jews to convert or leave. That same year, they send Columbus west across the Atlantic.',
        holdSeconds: 23,
      },
    ],
  }),

  defineEpisode({
    id: 'ep-iberian-americas',
    title: 'Crowns, Silver & Resistance: Spain and Portugal in the Americas',
    shortTitle: 'Iberian Americas',
    eraLabel: '1494 – 1824',
    summary:
      'Follow three centuries of conquest, forced labor, and silver, and the people who fought back, from the palm forests of Palmares to the plain of Ayacucho.',
    accentColor: '#FB923C',
    cover: { chapterId: 'potosi-silver-1545', imageTitle: 'Potosí' },
    stops: [
      {
        chapterId: 'tordesillas-1494',
        overlayIds: ['iberian-americas-viceroyalties'],
        vantagePreset: 'orbital',
        headline: 'A line through the Atlantic',
        narrationText:
          'In 1494, two years after Columbus lands in the Caribbean, Castile and Portugal agree on a line 370 leagues west of the Cape Verde Islands. Castile claims the lands to the west, and Portugal claims those to the east, which include the coast that becomes Brazil. Nobody asks the millions of people who already live there.',
        holdSeconds: 25,
      },
      {
        chapterId: 'cortes-tenochtitlan-1519',
        subStageId: 'cortes-7-fall-tenochtitlan',
        overlayIds: ['pre-columbian-americas'],
        vantagePreset: 'closeup',
        headline: 'The fall of Tenochtitlan',
        narrationText:
          'Hernán Cortés doesn’t take Tenochtitlan alone. Tens of thousands of Tlaxcalans and other rivals of the Mexica fight beside him, and smallpox kills the ruler Cuitláhuac and a great part of the city’s people. After a siege of about three months, the last emperor, Cuauhtémoc, is captured on August 13, 1521.',
        holdSeconds: 22,
      },
      {
        chapterId: 'pizarro-inca-1532',
        subStageId: 'pizarro-4-cajamarca-ransom',
        overlayIds: ['pre-columbian-americas'],
        vantagePreset: 'closeup',
        headline: 'Atahualpa’s ransom',
        narrationText:
          'In November 1532, the Inca ruler Atahualpa, who has just won a civil war, enters the plaza at Cajamarca with thousands of attendants. Francisco Pizarro’s 168 men attack from hiding, kill thousands of them, and take him prisoner. His people collect a room of gold and silver for his ransom, and the Spaniards execute him anyway in July 1533.',
        holdSeconds: 26,
      },
      {
        chapterId: 'potosi-silver-1545',
        overlayIds: ['iberian-americas-viceroyalties'],
        vantagePreset: 'orbital',
        headline: 'The mountain of silver',
        narrationText:
          'At Potosí, more than 4,000 meters up in the Andes, silver from one mountain changes the world economy. A forced labor draft called the mita sends Andean men into the mines, and enslaved Africans work in the mint. The silver sails to Seville and, on the Manila galleons, across the Pacific to pay for Chinese silk and porcelain.',
        holdSeconds: 25,
      },
      {
        chapterId: 'montesinos-las-casas-valladolid-1550',
        overlayIds: ['iberian-americas-viceroyalties'],
        vantagePreset: 'orbital',
        headline: 'A debate over conquest',
        narrationText:
          'In 1511, the friar Antonio de Montesinos tells the settlers of Santo Domingo that they live in mortal sin for what they do to the Taíno. Four decades later at Valladolid, Bartolomé de las Casas, who once held Indigenous laborers himself, argues against wars of conquest, and Juan Ginés de Sepúlveda defends them. The judges never issue a verdict.',
        holdSeconds: 25,
      },
      {
        chapterId: 'quilombo-dos-palmares-zumbi-1605',
        overlayIds: ['portuguese-global-empire'],
        vantagePreset: 'regional',
        headline: 'Palmares, a free state in Brazil',
        narrationText:
          'In Portuguese Brazil, enslaved Africans work the sugar mills, and many escape. In the palm forests of the Serra da Barriga, they build Palmares, a league of fortified towns that lasts for most of the seventeenth century. Its capital falls in 1694, and its leader Zumbi is killed on November 20, 1695, a date that Brazil now marks as a national holiday.',
        holdSeconds: 27,
      },
      {
        chapterId: 'tupac-amaru-ii-andean-rebellion-1780',
        overlayIds: ['iberian-americas-viceroyalties'],
        vantagePreset: 'regional',
        headline: 'The Andes rise',
        narrationText:
          'In 1780, José Gabriel Condorcanqui, who takes the name Túpac Amaru the Second, leads one of the largest uprisings in the history of Spanish America. His wife, Micaela Bastidas, runs its supplies and intelligence, and near La Paz, Túpac Katari and Bartolina Sisa lead an Aymara siege. The leaders are executed, and as many as 100,000 people die before the fighting ends.',
        holdSeconds: 27,
      },
      {
        chapterId: 'independence-1810',
        subStageId: 'independence-6-ayacucho',
        overlayIds: ['age-of-revolutions-19c'],
        vantagePreset: 'regional',
        headline: 'Independence at Ayacucho',
        narrationText:
          'After Napoleon forces Spain’s king from his throne in 1808, revolutions spread from Mexico to Buenos Aires. Armies under Simón Bolívar and José de San Martín cross the Andes, and at Ayacucho, on December 9, 1824, Antonio José de Sucre defeats the last major royalist army in South America. Brazil takes another path, and in 1822 it becomes an independent empire under a Portuguese prince.',
        holdSeconds: 28,
      },
    ],
  }),

  defineEpisode({
    id: 'ep-deep-new-mexico',
    title: 'Deep New Mexico: Ancestral Pueblos, Coronado, 1680 Revolt & Trinity',
    shortTitle: 'Deep New Mexico',
    eraLabel: '21,000 BCE – 1945 CE',
    summary:
      'Stay in one state for more than 20,000 years: Ice Age footprints, the great houses of Chaco, the Pueblo Revolt, and the first atomic explosion.',
    accentColor: '#FDA4AF',
    cover: { chapterId: 'pueblo-revolt-1680', imageTitle: 'Taos Pueblo' },
    stops: [
      {
        chapterId: 'beringia-kelp-highway-americas',
        overlayIds: ['hominin-ranges'],
        vantagePreset: 'regional',
        headline: 'Footprints at White Sands',
        dateLabel: 'c. 21,000–19,000 BCE',
        camera: { lng: -106.3, lat: 34, zoom: 4.6, pitch: 32, bearing: 0 },
        narrationText:
          'People walk along the shore of an Ice Age lake, and their footprints harden in what is now White Sands National Park. Tests on seeds, pollen, and quartz date the prints to between about 23,000 and 21,000 years ago, which makes them some of the oldest known signs of people in the Americas. A few researchers still question the dates, but the tracks clearly show adults and children, and the Ice Age animals that lived beside them.',
        holdSeconds: 34,
      },
      {
        chapterId: 'coronado-southwest-1540',
        overlayIds: ['pre-columbian-americas'],
        vantagePreset: 'regional',
        headline: 'The Ancestral Pueblo world',
        dateLabel: 'c. 850–1540',
        camera: { lng: -107.6, lat: 35.8, zoom: 5.4, pitch: 34, bearing: 0 },
        narrationText:
          'Long before any European arrives, farmers of maize, beans, and squash build towns across the Four Corners. From about 850 to 1150, Chaco Canyon is their great center, with stone houses several stories tall and straight roads across the desert. Drought and conflict push many families to move in the 1200s, and their descendants, among them the Pueblo, Hopi, and Zuni peoples, still live in the region.',
        holdSeconds: 29,
      },
      {
        chapterId: 'coronado-southwest-1540',
        subStageId: 'nm-coronado-2-tiguex-war',
        overlayIds: ['iberian-americas-viceroyalties'],
        vantagePreset: 'closeup',
        headline: 'Coronado and the Tiguex War',
        dateLabel: '1540–1541',
        narrationText:
          'Francisco Vázquez de Coronado expects golden cities and finds Hawikuh, a Zuni farming town, which he takes by force in July 1540. That winter, his army of Spaniards and Indigenous Mexican allies seizes blankets, food, and a whole village on the Rio Grande. The Tiwa people resist, and in the Tiguex War that follows, Spanish soldiers burn prisoners at the stake.',
        holdSeconds: 26,
      },
      {
        chapterId: 'onate-acoma-1598',
        subStageId: 'nm-onate-3-acoma-assault',
        overlayIds: ['iberian-americas-viceroyalties'],
        vantagePreset: 'closeup',
        headline: 'Oñate and Acoma',
        narrationText:
          'In 1598, Juan de Oñate leads colonists up the Camino Real and claims New Mexico for Spain. After Acoma warriors kill soldiers who demand supplies, his troops storm the mesa in January 1599 and kill about 800 people. Oñate sentences survivors to servitude and orders that 24 men each lose a foot, but the Acoma people rebuild, and they still live there today.',
        holdSeconds: 27,
      },
      {
        chapterId: 'santa-fe-1610',
        overlayIds: ['iberian-americas-viceroyalties'],
        vantagePreset: 'regional',
        headline: 'A capital at the end of the road',
        dateLabel: '1610–1675',
        narrationText:
          'Santa Fe becomes the capital in 1610, at the far end of a supply road from Mexico City. Franciscans build missions beside the pueblos, and governors and settlers demand labor, maize, and cloth. In 1675, officials arrest 47 Pueblo religious leaders for sorcery and have most of them whipped, among them a man from Ohkay Owingeh named Po’pay.',
        holdSeconds: 24,
      },
      {
        chapterId: 'pueblo-revolt-1680',
        subStageId: 'pueblo-countdown-3-siege',
        overlayIds: ['iberian-americas-viceroyalties'],
        vantagePreset: 'closeup',
        headline: 'The Pueblo Revolt',
        dateLabel: 'August 1680',
        narrationText:
          'In August 1680, runners carry knotted cords from town to town to count down the days to a joint uprising. Fighters from pueblos that speak unrelated languages surround Santa Fe, cut off its water, and force the Spanish to retreat to El Paso. For the next twelve years, Pueblo people govern their own land again.',
        holdSeconds: 24,
      },
      {
        chapterId: 'pueblo-revolt-1680',
        subStageId: 'nm-revolt-3-vargas-1692-96',
        overlayIds: ['iberian-americas-viceroyalties'],
        vantagePreset: 'closeup',
        headline: 'After the revolt',
        dateLabel: '1692–1696',
        narrationText:
          'In 1692, Diego de Vargas negotiates a peaceful entry into Santa Fe, but the return of colonists a year later brings fighting, and a second revolt breaks out in 1696. Spain never restores the encomienda, its system of forced tribute, in New Mexico, and it begins to tolerate Pueblo ceremonies. Nineteen pueblos in the state govern themselves today.',
        holdSeconds: 25,
      },
      {
        chapterId: 'ww2-dday-normandy-manhattan-vjday-1944',
        overlayIds: ['ww2-theaters'],
        vantagePreset: 'regional',
        headline: 'Trinity',
        dateLabel: 'July 16, 1945',
        camera: { lng: -106.475, lat: 34.2, zoom: 5.2, pitch: 36, bearing: 0 },
        narrationText:
          'At 5:29 in the morning on July 16, 1945, scientists from Los Alamos explode the first atomic bomb in the Jornada del Muerto, a desert that Spanish caravans once crossed. Families who live nearby receive no warning, before or after. Three weeks later, atomic bombs destroy Hiroshima and Nagasaki, and New Mexico’s downwinders spend decades asking the government to recognize the harm.',
        holdSeconds: 27,
      },
    ],
  }),

  defineEpisode({
    id: 'ep-world-war-2',
    title: 'World War II Across Every Theater (1939–1945)',
    shortTitle: 'World War II',
    eraLabel: '1937 – 1945',
    summary:
      'Move between China, the Atlantic, the Eastern Front, North Africa, Normandy, and the Pacific to see one war fought across the whole planet, and the genocide carried out behind its lines.',
    accentColor: '#FB7185',
    cover: {
      chapterId: 'ww2-dday-normandy-manhattan-vjday-1944',
      imageTitle: 'Into the Jaws of Death (June 6, 1944)',
    },
    stops: [
      {
        chapterId: 'ww2-sino-japanese-war-asia-1937',
        overlayIds: ['ww2-theaters'],
        vantagePreset: 'orbital',
        headline: 'The war begins in China',
        narrationText:
          'For China, the war begins in July 1937 at the Marco Polo Bridge, near Beijing. Japanese troops take Shanghai after three months and then Nanjing, where they murder an estimated 200,000 or more civilians and prisoners and rape tens of thousands of women and girls. The Chinese government fights on from Chongqing, and China’s resistance ties down more than a million Japanese troops until 1945.',
        holdSeconds: 28,
      },
      {
        chapterId: 'ww2-blitzkrieg-poland-france-britain-1939',
        overlayIds: ['ww2-theaters'],
        vantagePreset: 'regional',
        headline: 'Poland, Dunkirk, and Britain',
        narrationText:
          'On September 1, 1939, Germany invades Poland, and the Soviet Union invades from the east 16 days later. In May 1940, German tanks drive through the Ardennes and cut off the Allied armies, and ships and small boats rescue 338,000 troops from Dunkirk. France falls, but that summer the Royal Air Force denies Germany control of the sky, and the invasion of Britain never comes.',
        holdSeconds: 28,
      },
      {
        chapterId: 'ussr-great-patriotic-war-stalingrad-berlin-1941',
        overlayIds: ['ww2-theaters'],
        vantagePreset: 'regional',
        headline: 'The Eastern Front',
        narrationText:
          'On June 22, 1941, more than three million German and other Axis troops invade the Soviet Union. Leningrad starves through a siege of 872 days, and at Stalingrad, an encircled German army surrenders in February 1943. The Red Army then fights its way west to Berlin, in a war that kills about 27 million Soviet people.',
        holdSeconds: 24,
      },
      {
        chapterId: 'ww2-holocaust-shoah-nuremberg-1941',
        overlayIds: ['ww2-theaters'],
        vantagePreset: 'regional',
        headline: 'The Holocaust',
        narrationText:
          'Behind the front, Germany and its collaborators murder about six million Jews, two-thirds of the Jewish population of Europe, in mass shootings, ghettos, and killing centers such as Auschwitz-Birkenau. They also murder hundreds of thousands of Roma and Sinti, along with disabled people, Poles, and Soviet prisoners of war. In April 1943, fighters in the Warsaw Ghetto hold off the SS for nearly a month.',
        holdSeconds: 28,
      },
      {
        chapterId: 'ww2-pearl-harbor-midway-guadalcanal-1941',
        overlayIds: ['ww2-theaters'],
        vantagePreset: 'orbital',
        headline: 'Pearl Harbor to Guadalcanal',
        narrationText:
          'On December 7, 1941, Japanese aircraft attack Pearl Harbor and kill 2,403 Americans, and the United States enters the war. Six months later, codebreakers in Hawaii identify Midway as the next target, and American dive bombers wreck four Japanese aircraft carriers there. Six months of fighting on Guadalcanal then put Japan on the defensive.',
        holdSeconds: 23,
      },
      {
        chapterId: 'ww2-north-africa-el-alamein-italy-1942',
        overlayIds: ['ww2-theaters'],
        vantagePreset: 'orbital',
        headline: 'The Atlantic, the desert, and Italy',
        narrationText:
          'Britain survives on convoys, and German submarines hunt them until radar, aircraft, and codebreaking turn the campaign in May 1943. At El Alamein in Egypt, an army from Britain, Australia, New Zealand, India, South Africa, Greece, and Free France breaks the Axis line. The Allies clear North Africa, invade Sicily, and reach Rome on June 4, 1944.',
        holdSeconds: 25,
      },
      {
        chapterId: 'ww2-dday-normandy-manhattan-vjday-1944',
        subStageId: 'ww2tp-3-dday',
        overlayIds: ['ww2-theaters'],
        vantagePreset: 'closeup',
        headline: 'D-Day',
        dateLabel: 'June 1944 – May 1945',
        narrationText:
          'On June 6, 1944, nearly 7,000 vessels cross the Channel, and about 156,000 Allied troops land in Normandy by sea and air. Omaha Beach is the costliest, with more than 2,000 American casualties. Paris is free by August 25, American and Soviet soldiers meet on the Elbe the next April, and Germany surrenders in May 1945.',
        holdSeconds: 24,
      },
      {
        chapterId: 'ww2-dday-normandy-manhattan-vjday-1944',
        subStageId: 'ww2tp-5-tokyo-bay',
        overlayIds: ['ww2-theaters'],
        vantagePreset: 'closeup',
        headline: 'Hiroshima, Nagasaki, surrender',
        dateLabel: 'August – September 1945',
        narrationText:
          'In August 1945, American atomic bombs destroy Hiroshima and Nagasaki, killing an estimated 150,000 to 246,000 people, and the Soviet Union invades Manchuria. Emperor Hirohito announces the surrender by radio, and most Japanese people hear his voice for the first time. The signing aboard USS Missouri on September 2 ends a war in which 70 to 85 million people die.',
        holdSeconds: 26,
      },
    ],
  }),

  defineEpisode({
    id: 'ep-soviet-century',
    title: 'Red Star Rising & Falling: The 74-Year Arc of the USSR',
    shortTitle: 'The Soviet Century',
    eraLabel: '1917 – 1991',
    summary:
      'Go from bread marches in Petrograd to the last night of the red flag over the Kremlin, through famine, victory, orbit, and dissent.',
    accentColor: '#EF4444',
    cover: {
      chapterId: 'ussr-october-revolution-civil-war-1917',
      imageTitle: 'The Winter Palace after Its Capture (November 1917)',
    },
    stops: [
      {
        chapterId: 'ussr-october-revolution-civil-war-1917',
        subStageId: 'ussrarc-1-petrograd',
        overlayIds: [],
        vantagePreset: 'regional',
        headline: 'Two revolutions in one year',
        narrationText:
          'In March 1917, women textile workers in Petrograd strike for bread, soldiers refuse to keep firing on the crowds, and the tsar abdicates. In November, Lenin’s Bolsheviks seize power, and the civil war that follows kills an estimated 7 to 12 million people through fighting, hunger, and disease. In December 1922, four republics sign the treaty that creates the Soviet Union.',
        holdSeconds: 27,
      },
      {
        chapterId: 'ussr-stalin-five-year-plans-gulag-1928',
        overlayIds: [],
        vantagePreset: 'orbital',
        headline: 'Steel, famine, and terror',
        narrationText:
          'In 1928, Joseph Stalin orders the country to industrialize within a decade, and the steel city of Magnitogorsk rises on empty steppe. The state seizes grain from collectivized farms, and famine kills an estimated 3.5 to 5 million people in Ukraine, where it is called the Holodomor, and about 1.5 million in Kazakhstan. In 1937 and 1938, the secret police record more than 680,000 executions, and millions of prisoners pass through the Gulag.',
        holdSeconds: 31,
      },
      {
        chapterId: 'ussr-great-patriotic-war-stalingrad-berlin-1941',
        overlayIds: ['ww2-theaters'],
        vantagePreset: 'regional',
        headline: 'The Great Patriotic War',
        narrationText:
          'When Germany invades in June 1941, Soviet rail crews move more than 1,500 large factories east, out of reach. The Red Army holds a strip of ruins at Stalingrad, encircles the attackers, and fights its way to Berlin by May 1945. Victory costs about 27 million Soviet lives and leaves Soviet troops across Eastern Europe.',
        holdSeconds: 24,
      },
      {
        chapterId: 'ussr-atomic-project-cold-war-cuban-missiles-1949',
        overlayIds: ['ussr-cold-war'],
        vantagePreset: 'orbital',
        headline: 'The bomb and the Cuban crisis',
        narrationText:
          'In August 1949, the first Soviet atomic bomb ends the American nuclear monopoly. In October 1962, Soviet missiles in Cuba bring the two powers close to nuclear war, and aboard submarine B-59, Vasily Arkhipov refuses consent to launch a nuclear torpedo. The next day, Nikita Khrushchev agrees to withdraw the missiles, and Washington secretly agrees to remove its own from Turkey.',
        holdSeconds: 26,
      },
      {
        chapterId: 'space-sputnik-gagarin-vostok-1957',
        subStageId: 'spacerace-2-gagarin',
        overlayIds: ['ussr-cold-war'],
        vantagePreset: 'orbital',
        headline: 'Sputnik and Gagarin',
        narrationText:
          'In October 1957, a rocket from Sergei Korolev’s design bureau puts Sputnik, the first artificial satellite, into orbit. On April 12, 1961, Yuri Gagarin circles Earth once in 108 minutes and becomes the first human in space. Korolev, who survived the Gulag, stays unknown to the public until he dies in 1966.',
        holdSeconds: 22,
      },
      {
        chapterId: 'ussr-khrushchev-thaw-hungary-berlin-wall-1956',
        overlayIds: ['ussr-cold-war'],
        vantagePreset: 'regional',
        headline: 'A thaw and a wall',
        narrationText:
          'In 1956, Khrushchev tells a closed session of the Party that Stalin had tortured and killed loyal Communists, while prisoners return from the Gulag by the million. That autumn, Soviet tanks crush a revolution in Hungary, and about 2,500 Hungarians die. In August 1961, East Germany closes the border in Berlin, and at least 140 people are killed at the Wall over the next 28 years.',
        holdSeconds: 29,
      },
      {
        chapterId: 'ussr-superpower-stagnation-afghan-war-1964',
        overlayIds: ['ussr-cold-war'],
        vantagePreset: 'orbital',
        headline: 'Superpower and stagnation',
        narrationText:
          'Under Leonid Brezhnev, the Soviet Union matches American nuclear strength while its economy slows. Warsaw Pact tanks end the reforms of the Prague Spring in 1968, and censored writers pass typed copies of their work from hand to hand. In December 1979, Soviet columns enter Afghanistan, for a war that kills about 15,000 Soviet troops and an estimated 500,000 to 2 million Afghan civilians.',
        holdSeconds: 27,
      },
      {
        chapterId: 'ussr-chernobyl-glasnost-collapse-1986',
        overlayIds: ['ussr-cold-war'],
        vantagePreset: 'regional',
        headline: 'Chernobyl to the last red flag',
        narrationText:
          'In April 1986, a reactor explodes at Chernobyl, and officials wait 36 hours to evacuate the nearby city of Pripyat. Mikhail Gorbachev presses for openness and reform, and in 1989, about 2 million people join hands across Estonia, Latvia, and Lithuania, and the Berlin Wall opens. On December 25, 1991, Gorbachev resigns, the red flag comes down over the Kremlin, and 15 independent republics replace the Soviet Union.',
        holdSeconds: 29,
      },
    ],
  }),

  defineEpisode({
    id: 'ep-space-internet-ai',
    title: 'From Rocket Equations to Packet Switching & Frontier AI',
    shortTitle: 'Space, Internet & AI',
    eraLabel: '1903 – 2026',
    summary:
      'Connect three stories that share the same machines: the computers that guided Apollo, the network that grew out of the alarm over Sputnik, and the AI models that depend on faster chips and that network.',
    accentColor: '#22D3EE',
    cover: {
      chapterId: 'space-mars-spacex-jwst-artemis-2012',
      imageTitle: 'Webb’s First Deep Field (July 2022)',
    },
    stops: [
      {
        chapterId: 'computing-turing-colossus-eniac-transistor-1936',
        overlayIds: [],
        vantagePreset: 'regional',
        headline: 'A universal machine',
        narrationText:
          'In 1936, Alan Turing, aged 24, describes a machine that could carry out any computation if it had the right instructions. During World War II, Tommy Flowers builds Colossus to attack German ciphers, and in Philadelphia, six women program ENIAC, whose 18,000 vacuum tubes fill a room. In December 1947, a team at Bell Labs demonstrates the transistor, which later shrinks that room to a chip.',
        holdSeconds: 29,
      },
      {
        chapterId: 'space-sputnik-gagarin-vostok-1957',
        subStageId: 'spacerace-1-sputnik',
        overlayIds: ['space-internet-ai-infra'],
        vantagePreset: 'orbital',
        headline: 'The rocket equation takes flight',
        narrationText:
          'In 1903, the Russian schoolteacher Konstantin Tsiolkovsky publishes the equation that links a rocket’s speed to the fuel it burns. On October 4, 1957, Sergei Korolev’s team puts Sputnik into orbit, and anyone with a shortwave receiver can hear its beep. Alarm in Washington leads to NASA and to ARPA, the agency that later pays for the first version of the internet.',
        holdSeconds: 27,
      },
      {
        chapterId: 'apollo-11-moon-1969',
        overlayIds: ['space-internet-ai-infra'],
        vantagePreset: 'regional',
        headline: 'Apollo 11',
        narrationText:
          'On July 20, 1969, Neil Armstrong and Buzz Aldrin land on the Moon while Michael Collins orbits above them, and hundreds of millions of people watch live. A computer with about 4 kilobytes of working memory helps to guide them down. Margaret Hamilton leads the team at MIT that writes its flight software.',
        holdSeconds: 23,
      },
      {
        chapterId: 'internet-arpanet-tcpip-1969',
        subStageId: 'netwired-1-arpanet',
        overlayIds: ['space-internet-ai-infra'],
        vantagePreset: 'regional',
        headline: 'The first message is “LO”',
        narrationText:
          'Three months later, on October 29, 1969, UCLA student Charley Kline tries to log in to a computer 500 kilometers away, and the system crashes after two letters, L and O. ARPANET breaks messages into packets, an idea that Paul Baran and Donald Davies developed independently. In 1983, it switches to TCP/IP, the common language that joins separate networks into the internet.',
        holdSeconds: 26,
      },
      {
        chapterId: 'internet-world-wide-web-cern-fiber-1989',
        overlayIds: ['space-internet-ai-infra'],
        vantagePreset: 'orbital',
        headline: 'CERN gives the web away',
        narrationText:
          'At CERN, near Geneva, Tim Berners-Lee proposes a system of linked documents in 1989, and by the end of 1990 he has written the first browser and the first web server. In 1993, CERN puts the software in the public domain, so anyone can use it without paying for a license. Under the oceans, glass fiber replaces copper and carries the growing traffic.',
        holdSeconds: 28,
      },
      {
        chapterId: 'space-mars-spacex-jwst-artemis-2012',
        overlayIds: ['space-internet-ai-infra'],
        vantagePreset: 'orbital',
        headline: 'Reusable rockets and Webb',
        narrationText:
          'In December 2015, a SpaceX Falcon 9 booster returns from an orbital launch and lands upright, so the same rocket can fly again. The James Webb Space Telescope, launched in 2021, sees galaxies as they were less than 300 million years after the Big Bang. In April 2026, Artemis II carries four astronauts around the Moon, the first crew to go there since 1972.',
        holdSeconds: 28,
      },
      {
        chapterId: 'ai-transformers-attention-alphafold-2017',
        subStageId: 'airev-4-transformer',
        overlayIds: ['space-internet-ai-infra'],
        vantagePreset: 'orbital',
        headline: '“Attention Is All You Need”',
        dateLabel: '2012–2021',
        narrationText:
          'In 2012, a neural network called AlexNet, trained on two gaming graphics cards, beats every rival in a contest to recognize photographs. In 2017, eight researchers, most of them at Google, publish the Transformer, a design that compares every word in a passage with every other word at once. In 2020, AlphaFold 2 uses attention to predict the shapes of proteins, a breakthrough on a 50-year-old problem.',
        holdSeconds: 28,
      },
      {
        chapterId: 'ai-llms-chatgpt-multimodal-agents-2022',
        overlayIds: ['space-internet-ai-infra'],
        vantagePreset: 'orbital',
        headline: 'Frontier AI',
        narrationText:
          'On November 30, 2022, OpenAI releases ChatGPT, and within two months it has 100 million monthly users. Rivals follow from Anthropic, Google, Meta, and DeepSeek, and models learn to reason step by step, write software, and complete longer tasks. They depend on a narrow supply chain for advanced chips, and people still debate jobs, copyright, energy use, and safety.',
        holdSeconds: 25,
      },
    ],
  }),
];
