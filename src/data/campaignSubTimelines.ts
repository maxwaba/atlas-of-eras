import { IBERIAN_SUB_TIMELINES } from './subTimelinesIberian';
import { MODERN_SUB_TIMELINES } from './subTimelinesModern';

export interface CampaignSubStageImage {
  url: string;
  highResUrl: string;
  title: string;
  caption: string;
}

export interface CampaignSubStage {
  id: string;
  stepNumber: number;
  dateLabel: string;
  shortLabel: string;
  title: string;
  location: string;
  statBadge: string;
  color: string;
  summary: string;
  tacticalNote: string;
  camera: {
    lat: number;
    lng: number;
    zoom: number;
    pitch: number;
    bearing: number;
  };
  /** Accurate geographic leg coordinates [lng, lat][] highlighted on the 3D terrain */
  pathCoordinates: [number, number][];
  /** Key pinpoint markers along this stage */
  landmarks: { name: string; lng: number; lat: number }[];
  images: CampaignSubStageImage[];
}

export interface CampaignSubTimeline {
  eventId: string;
  campaignName: string;
  accentColor: string;
  stages: CampaignSubStage[];
}

const LEGACY_SUB_TIMELINES: Record<string, CampaignSubTimeline> = {
  'cortes-tenochtitlan-1519': {
    eventId: 'cortes-tenochtitlan-1519',
    campaignName: 'Bernal Díaz del Castillo: The Conquest of New Spain (1517–1568)',
    accentColor: '#FF453A',
    stages: [
      {
        id: 'cortes-0-cordova-grijalva',
        stepNumber: 1,
        dateLabel: '1517–1518',
        shortLabel: '1. Córdoba & Grijalva',
        title: 'Bernal Díaz’s First Expeditions: Yucatán & Gold of Mexico',
        location: 'Cape Catoche ➔ Champotón ➔ San Juan de Ulúa',
        statBadge: 'Bernal Díaz Ch. 1–18',
        color: '#A78BFA',
        summary:
          'Before Cortés ever sailed, foot soldier Bernal Díaz del Castillo joins Hernández de Córdoba (1517)—marveling at white stone Maya cities in Yucatán before half the crew is wounded in a ferocious Maya ambush at Champotón ("Bay of Evil Fight"). In 1518 under Juan de Grijalva, Díaz reaches Tabasco and Veracruz, trading glass beads for worked gold and hearing for the first time of "Culúa" and a rich inland emperor named Moctezuma.',
        tacticalNote:
          'Bernal Díaz opens The Conquest of New Spain with these two voyages to prove the ordinary foot soldiers discovered Mexico before Cortés took command.',
        camera: { lat: 20.1, lng: -90.6, zoom: 5.6, pitch: 44, bearing: -8 },
        pathCoordinates: [
          [-84.95, 21.86],
          [-87.1, 21.55],
          [-90.55, 20.9],
          [-90.72, 19.35],
          [-92.65, 18.54],
          [-96.13, 19.2],
        ],
        landmarks: [
          { name: 'Cape Catoche (First Stone Maya Cities, 1517)', lng: -87.1, lat: 21.55 },
          { name: 'Champotón ("Bay of Evil Fight", 1517)', lng: -90.72, lat: 19.35 },
          { name: 'San Juan de Ulúa (Grijalva Gold Trade, 1518)', lng: -96.13, lat: 19.2 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/The_Florentine_Codex-_The_Conquest_of_Mexico.png/960px-The_Florentine_Codex-_The_Conquest_of_Mexico.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/a/ab/The_Florentine_Codex-_The_Conquest_of_Mexico.png',
            title: 'First Coastal Contact in Mesoamerica (1517–1518)',
            caption: 'Córdoba and Grijalva’s voyages revealed stone cities and Moctezuma’s coastal envoys',
          },
        ],
      },
      {
        id: 'cortes-1-cozumel-malintzin',
        stepNumber: 2,
        dateLabel: 'FEB–MAR 1519',
        shortLabel: '2. Cozumel & Malintzin',
        title: 'Defiance of Cuba, Cozumel & Battle of Centla',
        location: 'Cozumel & Potonchán (Tabasco)',
        statBadge: '11 Ships · 508 Men',
        color: '#F4C430',
        summary:
          'Slipping out of Cuba against Gov. Velázquez’s orders, Cortés lands at Cozumel—rescuing shipwrecked Mayan-speaking friar Jerónimo de Aguilar—then defeats Chontal Maya forces at Centla (Potonchán), where he is given Malintzin (La Malinche), whose bilingual Nahuatl/Maya diplomacy becomes decisive.',
        tacticalNote:
          'Aguilar (Spanish↔Maya) + Malintzin (Maya↔Nahuatl) created the translation chain that let Cortés exploit anti-Aztec rivalries.',
        camera: { lat: 19.65, lng: -90.4, zoom: 5.8, pitch: 44, bearing: -10 },
        pathCoordinates: [
          [-84.95, 21.86],
          [-86.1, 21.1],
          [-86.82, 20.52],
          [-87.05, 21.55],
          [-88.6, 21.85],
          [-90.55, 21.35],
          [-91.55, 19.75],
          [-92.65, 18.54],
        ],
        landmarks: [
          { name: 'Cozumel (Aguilar Rescued)', lng: -86.94, lat: 20.51 },
          { name: 'Potonchán / Battle of Centla', lng: -92.65, lat: 18.54 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/MOM_D093_Donna_Marina_%28La_Malinche%29.jpg/330px-MOM_D093_Donna_Marina_%28La_Malinche%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/e/ee/MOM_D093_Donna_Marina_%28La_Malinche%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Malintzin (La Malinche)',
            caption: 'Nahua noblewoman and indispensable interpreter/strategist',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Lienzo_de_tlaxcala_full_SD.jpg/330px-Lienzo_de_tlaxcala_full_SD.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/3/31/Lienzo_de_tlaxcala_full_SD.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Lienzo de Tlaxcala (16th c.)',
            caption: 'Indigenous pictorial history of the conquest campaigns',
          },
        ],
      },
      {
        id: 'cortes-2-veracruz-cempoala',
        stepNumber: 3,
        dateLabel: 'APR–AUG 1519',
        shortLabel: '3. Veracruz & Cempoala',
        title: 'Founding Veracruz, Totonac Alliance & Scuttling the Ships',
        location: 'San Juan de Ulúa, Veracruz & Cempoala',
        statBadge: 'Ships Scuttled · 1st Ally',
        color: '#5CE1E6',
        summary:
          'Landing at Veracruz, Cortés founds a legal town council answering directly to Emperor Charles V, dispatches Moctezuma’s golden gifts to Europe, forges an anti-Mexica alliance with the Totonacs of Cempoala, and beaches/scuttles his ships so no soldier can mutiny back to Cuba.',
        tacticalNote:
          'Totonac leaders revealed that the Aztec Triple Alliance was a tribute empire ringed by resentful subject states.',
        camera: { lat: 19.32, lng: -96.55, zoom: 8.6, pitch: 52, bearing: -16 },
        pathCoordinates: [
          [-92.65, 18.54],
          [-94.45, 18.62],
          [-95.7, 19.05],
          [-96.13, 19.2],
          [-96.4, 19.45],
          [-96.91, 19.54],
        ],
        landmarks: [
          { name: 'Veracruz (Ships Scuttled)', lng: -96.13, lat: 19.2 },
          { name: 'Cempoala (Totonac Capital)', lng: -96.4, lat: 19.45 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Zempoala-06.jpg/330px-Zempoala-06.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/b/b8/Zempoala-06.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Cempoala (Veracruz)',
            caption: 'Totonac temple-city that allied with Cortés against Tenochtitlan',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Aztec_Empire_1519_map-fr.svg/330px-Aztec_Empire_1519_map-fr.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Aztec_Empire_1519_map-fr.svg/1920px-Aztec_Empire_1519_map-fr.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            title: 'Mesoamerica Political Map (1519)',
            caption: 'Triple Alliance surrounded by Totonac and Tlaxcalan rivals',
          },
        ],
      },
      {
        id: 'cortes-3-tlaxcala-alliance',
        stepNumber: 4,
        dateLabel: 'SEP 1519',
        shortLabel: '4. Tlaxcala Alliance',
        title: 'Sierra Madre Ascent & The Decisive Tlaxcalan Alliance',
        location: 'Xalapa ➔ Sierra Madre ➔ Tlaxcala',
        statBadge: '20,000+ Tlaxcalan Allies',
        color: '#8AC926',
        summary:
          'Marching inland up 8,000-foot mountain passes from Cempoala and Xalapa, Cortés enters the fiercely independent Nahua republic of Tlaxcala. After two weeks of brutal battles led by Xicotencatl the Younger nearly wipe out the Spaniards, Tlaxcala’s senate chooses a strategic alliance to topple their Mexica enemies.',
        tacticalNote:
          'Without Tlaxcalan soldiers, scouts, porters, and food supplies, the Spanish expedition would never have survived Central Mexico.',
        camera: { lat: 19.38, lng: -98.05, zoom: 8.8, pitch: 54, bearing: -12 },
        pathCoordinates: [
          [-96.91, 19.54],
          [-97.24, 19.57],
          [-97.58, 19.52],
          [-97.92, 19.39],
          [-98.24, 19.32],
        ],
        landmarks: [
          { name: 'Xalapa Mountain Climb', lng: -96.91, lat: 19.54 },
          { name: 'Tlaxcala (Allied Republic)', lng: -98.24, lat: 19.32 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Lienzo_de_tlaxcala_full_SD.jpg/330px-Lienzo_de_tlaxcala_full_SD.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/3/31/Lienzo_de_tlaxcala_full_SD.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Lienzo de Tlaxcala',
            caption: 'Tlaxcalan lords recording their decisive military role',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Aztec_Empire_1519_map-fr.svg/330px-Aztec_Empire_1519_map-fr.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Aztec_Empire_1519_map-fr.svg/1920px-Aztec_Empire_1519_map-fr.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            title: 'Independent Tlaxcala Enclave',
            caption: 'Encircled by the Aztec Empire for decades prior to 1519',
          },
        ],
      },
      {
        id: 'cortes-4-cholula-massacre',
        stepNumber: 5,
        dateLabel: 'OCT 1519',
        shortLabel: '5. Cholula Massacre',
        title: 'The Cholula Massacre at the Courtyard of Quetzalcoatl',
        location: 'Cholula (Puebla Valley)',
        statBadge: '~3,000–6,000 Killed',
        color: '#FF3B30',
        summary:
          'Entering the sacred pyramid city of Cholula—an Aztec ally—Cortés and thousands of Tlaxcalan warriors allege an ambush plot, seal the exits of the central courtyard, and slaughter thousands of unarmed nobles, priests, and citizens over two days, sending shockwaves straight to Moctezuma II.',
        tacticalNote:
          'Calculated state terror designed to intimidate neighboring Valley of Mexico altepetl (city-states) into submission.',
        camera: { lat: 19.06, lng: -98.33, zoom: 10.6, pitch: 54, bearing: -18 },
        pathCoordinates: [
          [-98.24, 19.32],
          [-98.27, 19.19],
          [-98.305, 19.063],
        ],
        landmarks: [
          { name: 'Great Pyramid & Courtyard of Cholula', lng: -98.305, lat: 19.063 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/%27La_Conquista_de_Cholula%27_ca._1670-1730._Workshop_of_Los_Gonzalez_%281670-1730%29_-_Museo_Franz_Mayer_-_Mexico_2024_%282%29.jpg/330px-%27La_Conquista_de_Cholula%27_ca._1670-1730._Workshop_of_Los_Gonzalez_%281670-1730%29_-_Museo_Franz_Mayer_-_Mexico_2024_%282%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/3/3d/%27La_Conquista_de_Cholula%27_ca._1670-1730._Workshop_of_Los_Gonzalez_%281670-1730%29_-_Museo_Franz_Mayer_-_Mexico_2024_%282%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'La Conquista de Cholula (c. 1670)',
            caption: 'Enconchado painting depicting the 1519 Cholula massacre',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/MOM_D093_Donna_Marina_%28La_Malinche%29.jpg/330px-MOM_D093_Donna_Marina_%28La_Malinche%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/e/ee/MOM_D093_Donna_Marina_%28La_Malinche%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Malintzin’s Warning at Cholula',
            caption: 'Spanish accounts credited Malintzin with uncovering the alleged plot',
          },
        ],
      },
      {
        id: 'cortes-5-paso-moctezuma',
        stepNumber: 6,
        dateLabel: 'NOV 8, 1519',
        shortLabel: '6. Paso de Cortés & Entry',
        title: 'Volcano Pass (12,100 ft) & Meeting Emperor Moctezuma II',
        location: 'Paso de Cortés ➔ Iztapalapa ➔ Tenochtitlan',
        statBadge: 'Pop. ~200,000–300,000',
        color: '#F4C430',
        summary:
          'Climbing between smoking Popocatépetl and snow-clad Iztaccíhuatl through Paso de Cortés (12,100 ft), the invaders behold the glistening island metropolis of Tenochtitlan on Lake Texcoco. On November 8, 1519, Moctezuma II greets Cortés on the Iztapalapa Causeway—only to be seized as a hostage days later.',
        tacticalNote:
          'Bernal Díaz del Castillo wrote that Tenochtitlan’s white towers rising from the lake looked "like an enchanted vision from Amadís of Gaul."',
        camera: { lat: 19.24, lng: -98.95, zoom: 9.2, pitch: 58, bearing: -32 },
        pathCoordinates: [
          [-98.305, 19.063],
          [-98.52, 19.08],
          [-98.647, 19.086],
          [-98.78, 19.12],
          [-98.94, 19.24],
          [-99.09, 19.35],
          [-99.1332, 19.4326],
        ],
        landmarks: [
          { name: 'Paso de Cortés (12,100 ft)', lng: -98.647, lat: 19.086 },
          { name: 'Iztapalapa Causeway Meeting', lng: -99.13, lat: 19.38 },
          { name: 'Tenochtitlan (Templo Mayor)', lng: -99.1332, lat: 19.4326 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Volcanes_DF.JPG/330px-Volcanes_DF.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/c/c5/Volcanes_DF.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Paso de Cortés Volcanoes',
            caption: 'Popocatépetl and Iztaccíhuatl framing the descent into the Valley of Mexico',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Moctezuma_Mendoza.jpg/330px-Moctezuma_Mendoza.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/c/ca/Moctezuma_Mendoza.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Huey Tlatoani Moctezuma II',
            caption: 'Codex Mendoza portrait of the ninth Mexica ruler',
          },
        ],
      },
      {
        id: 'cortes-6-tlatelolco-hostage',
        stepNumber: 7,
        dateLabel: 'NOV 1519–APR 1520',
        shortLabel: '7. Tlatelolco & Hostage',
        title: 'Inside Tenochtitlan: Tlatelolco Market, Templo Mayor & Moctezuma Seized',
        location: 'Axayácatl’s Palace, Tlatelolco Market & Templo Mayor',
        statBadge: '60,000-Person Market',
        color: '#5CE1E6',
        summary:
          'Quartered in Axayácatl’s palace, Bernal Díaz records the astonishing grandeur of Tenochtitlan: Moctezuma’s aviaries, botanical gardens, and the 60,000-person Tlatelolco marketplace—which veterans of Rome and Constantinople declared unmatched in the world. After discovering Axayácatl’s walled-up gold hoard and learning of a coastal clash at Nautla, Cortés boldly arrests Moctezuma II inside his own palace and rules through him for six tense months.',
        tacticalNote:
          'Bernal Díaz’s eyewitness chapter on Tlatelolco’s orderly markets, judges, and clean causeways remains the single richest surviving portrait of Tenochtitlan.',
        camera: { lat: 19.442, lng: -99.135, zoom: 11.4, pitch: 54, bearing: -14 },
        pathCoordinates: [
          [-99.1332, 19.4326],
          [-99.138, 19.452],
        ],
        landmarks: [
          { name: 'Axayácatl’s Palace (Moctezuma Held Hostage)', lng: -99.1332, lat: 19.4326 },
          { name: 'Great Market of Tlatelolco (60,000 Daily Traders)', lng: -99.138, lat: 19.452 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Vista_completa_de_Tenochtitl%C3%A1n.jpg/960px-Vista_completa_de_Tenochtitl%C3%A1n.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/0/07/Vista_completa_de_Tenochtitl%C3%A1n.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
            title: 'Tenochtitlan & Tlatelolco Island Metropolis',
            caption: 'Bernal Díaz: "Some of our soldiers asked whether the things we saw were not a dream"',
          },
        ],
      },
      {
        id: 'cortes-7-narvaez-cempoala',
        stepNumber: 8,
        dateLabel: 'MAY 1520',
        shortLabel: '8. Narváez & Toxcatl',
        title: 'Midnight Raid on Narváez at Cempoala & Alvarado’s Toxcatl Massacre',
        location: 'Cempoala (Veracruz) & Templo Mayor (Tenochtitlan)',
        statBadge: '266 Defeat 900+ · Smallpox Arrives',
        color: '#C084FC',
        summary:
          'Cuban Governor Velázquez sends 18 ships and 900+ men under Pánfilo de Narváez to arrest Cortés. Leaving Pedro de Alvarado with 80 men in Tenochtitlan, Cortés marches 266 veterans back to Cempoala, bribes Narváez’s scouts with gold, and storms his pyramid camp in a pouring midnight rain—blinding Narváez in one eye and absorbing his entire army and horses. Worse still, Narváez’s ships carry smallpox into Mexico, while back in Tenochtitlan Alvarado massacres unarmed Mexica nobles during the Toxcatl festival.',
        tacticalNote:
          'Victory over Narváez tripled Cortés’s Spanish manpower—while Alvarado’s Toxcatl massacre shattered the fragile truce in Tenochtitlan.',
        camera: { lat: 19.45, lng: -96.4, zoom: 8.8, pitch: 50, bearing: -18 },
        pathCoordinates: [
          [-99.1332, 19.4326],
          [-98.24, 19.32],
          [-96.91, 19.54],
          [-96.4, 19.45],
        ],
        landmarks: [
          { name: 'Cempoala Pyramids (Midnight Attack on Narváez)', lng: -96.4, lat: 19.45 },
          { name: 'Templo Mayor (Toxcatl Massacre by Alvarado)', lng: -99.1332, lat: 19.4326 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Zempoala-06.jpg/330px-Zempoala-06.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/b/b8/Zempoala-06.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Cempoala Temple Compound (May 1520)',
            caption: 'Site of Cortés’s midnight storming of Narváez’s headquarters',
          },
        ],
      },
      {
        id: 'cortes-6-noche-triste-otumba',
        stepNumber: 9,
        dateLabel: 'JUN–JUL 1520',
        shortLabel: '9. Noche Triste & Otumba',
        title: 'La Noche Triste Retreat & The Battle of Otumba',
        location: 'Tacuba Causeway ➔ Lake Zumpango ➔ Otumba',
        statBadge: '~600 Spanish · 4,000 Allies Lost',
        color: '#FF6B6B',
        summary:
          'After Pedro de Alvarado’s Toxcatl festival massacre triggers an all-out Mexica uprising led by Cuitláhuac (and Moctezuma’s death), Cortés flees across the broken Tacuba Causeway on June 30, 1520. Weighed down by looted gold, hundreds drown; the survivors circle north of Lake Texcoco and fight out of encirclement at Otumba (July 7).',
        tacticalNote:
          'A desperate cavalry charge at Otumba killed the Mexica standard-bearer (Cihuacoatl), opening the road back to refuge in Tlaxcala.',
        camera: { lat: 19.56, lng: -98.96, zoom: 9.2, pitch: 52, bearing: 14 },
        pathCoordinates: [
          [-99.1332, 19.4326],
          [-99.188, 19.455],
          [-99.23, 19.51],
          [-99.18, 19.69],
          [-98.95, 19.74],
          [-98.756, 19.699],
          [-98.48, 19.52],
          [-98.24, 19.32],
        ],
        landmarks: [
          { name: 'Tacuba Causeway (La Noche Triste)', lng: -99.188, lat: 19.455 },
          { name: 'Battle of Otumba (July 7, 1520)', lng: -98.756, lat: 19.699 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/The_Sad_Night_%28Noche_Triste%29_%28Conquest_of_Mexico%29_Painting.jpg/330px-The_Sad_Night_%28Noche_Triste%29_%28Conquest_of_Mexico%29_Painting.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/5/56/The_Sad_Night_%28Noche_Triste%29_%28Conquest_of_Mexico%29_Painting.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'La Noche Triste (June 30, 1520)',
            caption: 'Mexica war canoes attacking the fleeing Spanish column on the Tacuba Causeway',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Battle_of_Otumba_%28Conquest_of_Mexico%29_Painting.jpg/330px-Battle_of_Otumba_%28Conquest_of_Mexico%29_Painting.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/b/b9/Battle_of_Otumba_%28Conquest_of_Mexico%29_Painting.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Battle of Otumba (July 7, 1520)',
            caption: 'Spanish horsemen and Tlaxcalans breaking through the Mexica encirclement',
          },
        ],
      },
      {
        id: 'cortes-7-fall-tenochtitlan',
        stepNumber: 10,
        dateLabel: 'MAY–AUG 1521',
        shortLabel: '10. Fall of Tenochtitlan',
        title: '13 Lake Brigantines, Smallpox & Capture of Cuauhtémoc',
        location: 'Texcoco ➔ Lake Texcoco ➔ Tlatelolco',
        statBadge: 'Aug 13, 1521 · 93-Day Siege',
        color: '#FF3B30',
        summary:
          'Hauling 13 prefabricated cannon-armed brigantines over the mountains to Texcoco, Cortés and ~80,000+ Indigenous allies sever the Chapultepec Aqueduct and blockade the lake while a catastrophic smallpox epidemic kills Cuitláhuac and tens of thousands. After 93 days of house-to-house fighting, Emperor Cuauhtémoc is captured at Tlatelolco on August 13, 1521.',
        tacticalNote:
          'Over 100,000–240,000 Mexica perished from siege warfare, starvation, and smallpox; Mexico City was built directly atop Tenochtitlan’s ruins.',
        camera: { lat: 19.44, lng: -99.13, zoom: 10.6, pitch: 54, bearing: -16 },
        pathCoordinates: [
          [-98.24, 19.32],
          [-98.58, 19.44],
          [-98.882, 19.512],
          [-99.02, 19.47],
          [-99.1332, 19.4326],
          [-99.138, 19.452],
        ],
        landmarks: [
          { name: 'Texcoco (13 Brigantines Launched)', lng: -98.882, lat: 19.512 },
          { name: 'Tlatelolco (Capture of Cuauhtémoc)', lng: -99.138, lat: 19.452 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Conquista-de-M%C3%A9xico-por-Cort%C3%A9s-Tenochtitlan-Painting.png/330px-Conquista-de-M%C3%A9xico-por-Cort%C3%A9s-Tenochtitlan-Painting.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/2/20/Conquista-de-M%C3%A9xico-por-Cort%C3%A9s-Tenochtitlan-Painting.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Siege & Fall of Tenochtitlan (1521)',
            caption: 'Brigantines and causeway columns closing on the island capital',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Relieve_de_Cuauht%C3%A9moc_%28Jes%C3%BAs_F._Contreras%29_09.jpg/330px-Relieve_de_Cuauht%C3%A9moc_%28Jes%C3%BAs_F._Contreras%29_09.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/9/9e/Relieve_de_Cuauht%C3%A9moc_%28Jes%C3%BAs_F._Contreras%29_09.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Emperor Cuauhtémoc',
            caption: 'Final Mexica Tlatoani who led the 93-day defense of Tenochtitlan',
          },
        ],
      },
      {
        id: 'cortes-11-bernal-diaz-epilogue',
        stepNumber: 11,
        dateLabel: '1521–1568',
        shortLabel: '11. Honduras & True History',
        title: 'Torture of Cuauhtémoc, Honduras March & Bernal Díaz’s True History',
        location: 'Coyoacán ➔ Tabasco/Petén Jungle ➔ Antigua Guatemala',
        statBadge: 'Written at Age 80 (1568)',
        color: '#F4C430',
        summary:
          'When Tenochtitlan’s ruins yield far less gold than expected, Cortés’s men torture Cuauhtémoc’s feet over hot coals—yielding nothing. In 1524–26, Cortés drags Bernal Díaz and captive Cuauhtémoc on a disastrous 1,500-mile jungle march to Honduras, hanging Cuauhtémoc en route (1525) on thin treason rumors. Decades later as an aging encomendero in Guatemala, Bernal Díaz reads Gómara’s courtly biography crediting Cortés alone—and writes The Conquest of New Spain to give voice to the foot soldiers, Doña Marina, and Indigenous allies.',
        tacticalNote:
          'Bernal Díaz closes his book: "Of all the 550 soldiers who crossed from Cuba with Cortés, only five of us remain alive—old, poor, and scarred, yet witnesses to history."',
        camera: { lat: 16.5, lng: -92.5, zoom: 5.5, pitch: 44, bearing: 10 },
        pathCoordinates: [
          [-99.16, 19.35],
          [-94.45, 18.14],
          [-91.4, 17.85],
          [-89.89, 16.93],
          [-90.73, 14.56],
        ],
        landmarks: [
          { name: 'Coyoacán (Torture of Cuauhtémoc, 1521)', lng: -99.16, lat: 19.35 },
          { name: 'Itzamkanac (Execution of Cuauhtémoc, 1525)', lng: -91.4, lat: 17.85 },
          { name: 'Santiago de Guatemala (Bernal Díaz Writes Book)', lng: -90.73, lat: 14.56 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/Aztec_Warrior_kills_a_Spanish_Conquistador.jpg/960px-Aztec_Warrior_kills_a_Spanish_Conquistador.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/3/37/Aztec_Warrior_kills_a_Spanish_Conquistador.jpg',
            title: 'Eyewitness Legacy of the Conquest (Florentine Codex)',
            caption: 'Bernal Díaz’s blunt foot-soldier memoir remains paired with Indigenous codices as a primary pillar of the conquest',
          },
        ],
      },
    ],
  },

  'pizarro-inca-1532': {
    eventId: 'pizarro-inca-1532',
    campaignName: 'Pizarro Campaign Sub-Timeline (1526–1536)',
    accentColor: '#F4C430',
    stages: [
      {
        id: 'pizarro-1-isla-del-gallo',
        stepNumber: 1,
        dateLabel: '1526–1528',
        shortLabel: '1. Isla del Gallo',
        title: 'The Famous Thirteen & First Sighting of Inca Tumbes',
        location: 'Panama ➔ Isla del Gallo (Colombia) ➔ Tumbes',
        statBadge: 'Los Trece de la Fama',
        color: '#5CE1E6',
        summary:
          'After years of starvation along Colombia’s mangrove coast, Panama’s governor sends rescue ships to recall the expedition. On Isla del Gallo, Francisco Pizarro draws a line in the sand with his sword: "To the north lies Panama and poverty; to the south, Peru and riches." Thirteen men cross—and sail south to sight the walled Inca port of Tumbes.',
        tacticalNote:
          'Capturing a balsa-wood Inca trading raft off Ecuador loaded with silver, fine textiles, and emeralds proved the existence of Tawantinsuyu.',
        camera: { lat: 1.5, lng: -79.4, zoom: 5.8, pitch: 44, bearing: 10 },
        pathCoordinates: [
          [-79.52, 8.85],
          [-78.95, 6.2],
          [-78.66, 2.0],
          [-79.9, 0.9],
          [-81.1, -1.8],
          [-80.45, -3.57],
        ],
        landmarks: [
          { name: 'Isla del Gallo (Line in the Sand)', lng: -78.66, lat: 2.0 },
          { name: 'Tumbes (First Inca Port Sighted)', lng: -80.45, lat: -3.57 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/Los_13_de_la_Isla_del_Gallo.jpg/330px-Los_13_de_la_Isla_del_Gallo.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/a/a4/Los_13_de_la_Isla_del_Gallo.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Los Trece de la Isla del Gallo',
            caption: 'Juan Lepiani painting of Pizarro drawing the line in the sand (1527)',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/John_Harris_Valda_-_Huscar_and_Atahualpa_fighting_over_the_Inca_Empire.jpg/330px-John_Harris_Valda_-_Huscar_and_Atahualpa_fighting_over_the_Inca_Empire.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/4/41/John_Harris_Valda_-_Huscar_and_Atahualpa_fighting_over_the_Inca_Empire.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Inca Civil War (1529–1532)',
            caption: 'Smallpox killed Huayna Capac, triggering war between Huáscar and Atahualpa',
          },
        ],
      },
      {
        id: 'pizarro-2-tumbes-piura',
        stepNumber: 2,
        dateLabel: 'MAY–SEP 1532',
        shortLabel: '2. Tumbes & Piura',
        title: 'Landing in a Fractured Empire & Founding San Miguel de Piura',
        location: 'Tumbes ➔ San Miguel de Piura (Northern Peru)',
        statBadge: '168 Men · 62 Horses',
        color: '#F4C430',
        summary:
          'Returning with a royal charter from Charles V, 168 men, and 62 horses, Pizarro finds Tumbes burned by the devastating Inca Civil War between half-brothers Huáscar and Atahualpa. He founds Peru’s first Spanish settlement at San Miguel de Piura and recruits anti-Atahualpa coastal peoples.',
        tacticalNote:
          'Smallpox had already raced ahead of Pizarro from Panama into the Andes, killing Emperor Huayna Capac and shattering imperial unity.',
        camera: { lat: -4.85, lng: -80.45, zoom: 7.4, pitch: 48, bearing: 12 },
        pathCoordinates: [
          [-80.45, -3.57],
          [-80.72, -4.58],
          [-80.63, -5.19],
          [-79.88, -6.28],
          [-79.58, -6.92],
        ],
        landmarks: [
          { name: 'Tumbes (Ruined in Civil War)', lng: -80.45, lat: -3.57 },
          { name: 'San Miguel de Piura (1532)', lng: -80.63, lat: -5.19 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/John_Harris_Valda_-_Huscar_and_Atahualpa_fighting_over_the_Inca_Empire.jpg/330px-John_Harris_Valda_-_Huscar_and_Atahualpa_fighting_over_the_Inca_Empire.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/4/41/John_Harris_Valda_-_Huscar_and_Atahualpa_fighting_over_the_Inca_Empire.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Huáscar vs. Atahualpa',
            caption: 'Pizarro arrived days after Atahualpa’s generals captured Cusco',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Inca_road_system.jpg/330px-Inca_road_system.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Inca_road_system.jpg/3840px-Inca_road_system.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            title: 'Qhapaq Ñan (Inca Road Network)',
            caption: '40,000 km royal highway linking coastal deserts to the high Andes',
          },
        ],
      },
      {
        id: 'pizarro-3-andes-climb',
        stepNumber: 3,
        dateLabel: 'OCT–NOV 1532',
        shortLabel: '3. Andes Ascent',
        title: 'Climbing the 13,000-Foot Cordillera to Cajamarca',
        location: 'Zaña Valley ➔ Andean Passes ➔ Cajamarca',
        statBadge: '13,000 ft Mountain Climb',
        color: '#FF7B39',
        summary:
          'Leaving the coastal desert near Zaña, Pizarro leads horses and foot soldiers single-file up freezing, razor-narrow Inca stone stairways over 13,000-foot Andean ridges. Atahualpa—camped at Cajamarca with 40,000–80,000 battle-hardened veterans—lets the tiny column pass unopposed, confident he can trap them in the valley.',
        tacticalNote:
          'Spanish chroniclers admitted that a handful of Inca defenders rolling boulders in those passes could have annihilated the expedition.',
        camera: { lat: -7.08, lng: -78.95, zoom: 8.8, pitch: 56, bearing: 20 },
        pathCoordinates: [
          [-79.58, -6.92],
          [-79.31, -6.95],
          [-79.04, -7.01],
          [-78.78, -7.09],
          [-78.51, -7.16],
        ],
        landmarks: [
          { name: 'Zaña Valley Foothills', lng: -79.58, lat: -6.92 },
          { name: 'High Cordillera Pass (13,000 ft)', lng: -79.04, lat: -7.01 },
          { name: 'Cajamarca Valley', lng: -78.51, lat: -7.16 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Inca_road_system.jpg/330px-Inca_road_system.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Inca_road_system.jpg/3840px-Inca_road_system.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            title: 'Andean Qhapaq Ñan',
            caption: 'Stone-paved royal highways crossing the high Cordillera',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/29/Atahuallpa%2C_Inca_XIIII_From_Berlin_Ethnologisches_Museum%2C_Staatliche_Museen%2C_Berlin%2C_Germany.png/330px-Atahuallpa%2C_Inca_XIIII_From_Berlin_Ethnologisches_Museum%2C_Staatliche_Museen%2C_Berlin%2C_Germany.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/2/29/Atahuallpa%2C_Inca_XIIII_From_Berlin_Ethnologisches_Museum%2C_Staatliche_Museen%2C_Berlin%2C_Germany.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Sapa Inca Atahualpa',
            caption: 'Victorious commander of the northern armies camped near Cajamarca',
          },
        ],
      },
      {
        id: 'pizarro-4-cajamarca-ransom',
        stepNumber: 4,
        dateLabel: 'NOV 16, 1532–JUL 1533',
        shortLabel: '4. Cajamarca & Ransom',
        title: 'Ambush in Cajamarca Plaza & The Ransom Room',
        location: 'Cajamarca Plaza & El Cuarto del Rescate',
        statBadge: '13,420 lbs Gold · 26,000 lbs Silver',
        color: '#FF3B30',
        summary:
          'When Atahualpa enters Cajamarca’s enclosed plaza on a golden litter with ~6,000–7,000 unarmed ceremonial attendants, hidden Spanish cavalry, cannon, and steel swords erupt from the stone halls—massacring thousands and capturing the Emperor. After Inca artisans fill the Ransom Room with 13,420 lbs of gold and 26,000 lbs of silver, Pizarro executes Atahualpa by garrote on July 26, 1533.',
        tacticalNote:
          'Nine forges burned day and night for four months melting irreplaceable Andean gold-and-silver temple sculptures into uniform royal bars.',
        camera: { lat: -7.16, lng: -78.51, zoom: 11.4, pitch: 54, bearing: 16 },
        pathCoordinates: [
          [-78.56, -7.14],
          [-78.512, -7.157],
          [-78.46, -7.165],
        ],
        landmarks: [
          { name: 'Cajamarca Plaza & Ransom Room', lng: -78.512, lat: -7.157 },
          { name: 'Baños del Inca (Atahualpa’s Camp)', lng: -78.46, lat: -7.165 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/La_Captura_de_Atahualpa_-_Juan_Lepiani_1920s.png/330px-La_Captura_de_Atahualpa_-_Juan_Lepiani_1920s.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/e/ef/La_Captura_de_Atahualpa_-_Juan_Lepiani_1920s.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Capture of Atahualpa (Nov 16, 1532)',
            caption: 'Juan Lepiani painting of the ambush in Cajamarca’s walled plaza',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Cajamarca_cuarto_del_rescate.jpg/330px-Cajamarca_cuarto_del_rescate.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/6/6f/Cajamarca_cuarto_del_rescate.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'El Cuarto del Rescate (Ransom Room)',
            caption: 'Surviving Inca stone chamber in Cajamarca filled with gold and silver',
          },
        ],
      },
      {
        id: 'pizarro-5-qhapaq-nan-jauja',
        stepNumber: 5,
        dateLabel: 'AUG–NOV 1533',
        shortLabel: '5. Jauja & Vilcaconga',
        title: '900-Mile Qhapaq Ñan March via Jauja & Vilcaconga Ambush',
        location: 'Huamachuco ➔ Huánuco Pampa ➔ Jauja ➔ Vilcaconga',
        statBadge: '900 Miles Along Qhapaq Ñan',
        color: '#C084FC',
        summary:
          'Reinforced by Diego de Almagro and thousands of Huanca and Cañari allies, Pizarro marches 900 miles south along the stone-paved Qhapaq Ñan—seizing the vital Inca storehouse valley of Jauja. Approaching Cusco, General Quisquis’s Inca warriors ambush Hernando de Soto’s vanguard uphill at Vilcaconga, nearly breaking the column before Almagro’s midnight arrival.',
        tacticalNote:
          'Inca tambos (roadside supply depots) and suspension bridges built to unify Tawantinsuyu were seized to feed the advancing Spanish–Huanca column.',
        camera: { lat: -10.8, lng: -75.8, zoom: 6.4, pitch: 54, bearing: 18 },
        pathCoordinates: [
          [-78.51, -7.16],
          [-78.05, -7.82],
          [-77.45, -8.92],
          [-76.81, -9.89],
          [-76.12, -10.9],
          [-75.5, -11.78],
          [-74.22, -13.16],
          [-72.88, -13.63],
          [-72.47, -13.52],
          [-71.97, -13.52],
        ],
        landmarks: [
          { name: 'Huánuco Pampa (Inca Admin Center)', lng: -76.81, lat: -9.89 },
          { name: 'Jauja (Huanca Alliance & Granaries)', lng: -75.5, lat: -11.78 },
          { name: 'Vilcaconga Pass Ambush', lng: -72.47, lat: -13.52 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Inca_road_system.jpg/330px-Inca_road_system.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Inca_road_system.jpg/3840px-Inca_road_system.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            title: 'The Royal Inca Highway',
            caption: 'Engineered highland road linking Cajamarca, Jauja, and Cusco',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/SAHUARAURA_p108_MANCO_INCA.jpg/330px-SAHUARAURA_p108_MANCO_INCA.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/c/c3/SAHUARAURA_p108_MANCO_INCA.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Manco Inca Yupanqui',
            caption: 'Initially crowned by Pizarro before leading the great 1536 uprising',
          },
        ],
      },
      {
        id: 'pizarro-6-cusco-sacsayhuaman',
        stepNumber: 6,
        dateLabel: 'NOV 1533–1536',
        shortLabel: '6. Cusco & Sacsayhuamán',
        title: 'Sack of Coricancha & Manco Inca’s Great Siege of Cusco',
        location: 'Cusco, Coricancha & Sacsayhuamán Fortress',
        statBadge: '700 Gold Plates · 100K Siege',
        color: '#FF453A',
        summary:
          'On November 15, 1533, Pizarro enters Cusco—stripping 700 hammered gold sheets from the walls of the Coricancha (Temple of the Sun). In May 1536, Manco Inca escapes Spanish captivity and rallies ~100,000 Inca fighters, raining flaming sling stones from the megalithic fortress of Sacsayhuamán in a 10-month siege before retreating to found the Neo-Inca state at Vilcabamba.',
        tacticalNote:
          'Even after Sacsayhuamán fell, Manco Inca’s Neo-Inca kingdom in Vilcabamba resisted Spanish rule for 36 more years until 1572.',
        camera: { lat: -13.516, lng: -71.979, zoom: 11.8, pitch: 54, bearing: 14 },
        pathCoordinates: [
          [-72.47, -13.52],
          [-72.22, -13.49],
          [-71.982, -13.509],
          [-71.975, -13.52],
        ],
        landmarks: [
          { name: 'Sacsayhuamán Megalithic Fortress', lng: -71.982, lat: -13.509 },
          { name: 'Coricancha (Temple of the Sun)', lng: -71.975, lat: -13.52 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG/330px-Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG/3840px-Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            title: 'Coricancha (Temple of the Sun)',
            caption: 'Curved Inca ashlar stonework beneath the Spanish Santo Domingo convent',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/60/Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG/330px-Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/60/Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG/3840px-Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            title: 'Sacsayhuamán Fortress (1536 Siege)',
            caption: 'Cyclopean zigzag stone ramparts overlooking Cusco',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/POMA0402v.jpg/330px-POMA0402v.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/a/a3/POMA0402v.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Siege of Cusco (Guamán Poma, 1615)',
            caption: 'Indigenous Andean chronicle drawing of Manco Inca’s assault on Cusco',
          },
        ],
      },
      {
        id: 'pizarro-7-lima-ollantaytambo',
        stepNumber: 7,
        dateLabel: '1535–JAN 1537',
        shortLabel: '7. Lima & Ollantaytambo',
        title: 'Founding of Lima & Manco Inca’s Victory at Ollantaytambo',
        location: 'Lima (Pacific Coast) & Ollantaytambo Fortress (Sacred Valley)',
        statBadge: 'Manco Inca Defeats Cavalry',
        color: '#34D399',
        summary:
          'In January 1535, Pizarro founds Ciudad de los Reyes (Lima) on the Pacific coast to secure direct sea access to Panama. Two years later, Hernando Pizarro leads Spanish cavalry up the Sacred Valley to crush Manco Inca at Ollantaytambo—only for Manco’s forces to flood the valley plains via ancient irrigation canals, bogging down the horses and forcing a humiliating Spanish retreat.',
        tacticalNote:
          'Ollantaytambo was one of the rare pitched battles where Inca hydraulic engineering neutralized Spanish heavy cavalry completely.',
        camera: { lat: -13.258, lng: -72.263, zoom: 11.2, pitch: 54, bearing: 22 },
        pathCoordinates: [
          [-77.04, -12.04],
          [-74.22, -13.16],
          [-72.263, -13.258],
        ],
        landmarks: [
          { name: 'Lima (Ciudad de los Reyes, est. 1535)', lng: -77.04, lat: -12.04 },
          { name: 'Ollantaytambo Terraces & Flooded Plain', lng: -72.263, lat: -13.258 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Ollantaytambo_-_Heiliges_Tal.jpg/330px-Ollantaytambo_-_Heiliges_Tal.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/9/91/Ollantaytambo_-_Heiliges_Tal.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Ollantaytambo Fortress (Sacred Valley)',
            caption: 'Steep terraced Inca citadel where Manco Inca flooded the valley to defeat Hernando Pizarro (1537)',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/69/Bas%C3%ADlica_Catedral_Metropolitana_de_Lima_%28cropped%29.jpg/330px-Bas%C3%ADlica_Catedral_Metropolitana_de_Lima_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/6/69/Bas%C3%ADlica_Catedral_Metropolitana_de_Lima_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Cathedral of Lima (Founded 1535)',
            caption: 'Plaza Mayor of Lima, where Francisco Pizarro laid the foundation stone and is entombed',
          },
        ],
      },
      {
        id: 'pizarro-8-las-salinas-almagro',
        stepNumber: 8,
        dateLabel: 'APR–JUL 1538',
        shortLabel: '8. Las Salinas & Almagro',
        title: 'Conquistador Civil War: Battle of Las Salinas & Execution of Almagro',
        location: 'Las Salinas (South of Cusco)',
        statBadge: 'Pizarro vs. Almagro',
        color: '#FF7B39',
        summary:
          'Returning bitter and empty-handed from his brutal expedition into Chile, Pizarro’s longtime partner Diego de Almagro seizes Cusco claiming it falls inside his royal grant. On April 26, 1538, Hernando Pizarro’s arquebusiers defeat Almagro’s army at the Battle of Las Salinas outside Cusco—and Hernando has Almagro garroted in prison, turning the conquerors of Peru into blood enemies.',
        tacticalNote:
          'Both Spanish factions recruited thousands of Andean auxiliaries, plunging Peru into a decade of bloody conquistador civil wars.',
        camera: { lat: -13.55, lng: -71.93, zoom: 10.6, pitch: 50, bearing: -12 },
        pathCoordinates: [
          [-71.97, -13.52],
          [-71.93, -13.55],
          [-71.88, -13.58],
        ],
        landmarks: [
          { name: 'Battlefield of Las Salinas (Apr 26, 1538)', lng: -71.93, lat: -13.55 },
          { name: 'Cusco Prison (Execution of Almagro)', lng: -71.978, lat: -13.516 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Diego_de_Almagro.JPG/330px-Diego_de_Almagro.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/7/70/Diego_de_Almagro.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Diego de Almagro (c. 1475–1538)',
            caption: 'Co-conqueror of Peru executed by Hernando Pizarro after the Battle of Las Salinas',
          },
        ],
      },
      {
        id: 'pizarro-9-assassination-lima',
        stepNumber: 9,
        dateLabel: 'JUNE 26, 1541',
        shortLabel: '9. Pizarro Assassinated',
        title: 'Assassination of Francisco Pizarro in His Lima Palace',
        location: 'Governor’s Palace, Plaza Mayor, Lima',
        statBadge: '20 Assassins · End of Pizarro',
        color: '#FF2A3B',
        summary:
          'On Sunday, June 26, 1541, twenty heavily armed followers of Diego de Almagro’s son ("los de Chile") storm Pizarro’s palace in Lima after midday mass shouting "Death to the tyrant!" Though 63 years old and caught without armor, Pizarro kills two attackers with his sword before taking a fatal thrust to the throat—tracing a cross on the floor in his own blood as he dies.',
        tacticalNote:
          'Pizarro’s death triggered the rebellion of his brother Gonzalo Pizarro against the 1542 New Laws until royal troops restored Crown control in 1548.',
        camera: { lat: -12.045, lng: -77.03, zoom: 11.4, pitch: 48, bearing: 8 },
        pathCoordinates: [
          [-77.033, -12.047],
          [-77.029, -12.045],
        ],
        landmarks: [
          { name: 'Governor’s Palace, Plaza Mayor (Lima)', lng: -77.029, lat: -12.045 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/69/Bas%C3%ADlica_Catedral_Metropolitana_de_Lima_%28cropped%29.jpg/330px-Bas%C3%ADlica_Catedral_Metropolitana_de_Lima_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/6/69/Bas%C3%ADlica_Catedral_Metropolitana_de_Lima_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Plaza Mayor & Cathedral of Lima',
            caption: 'Site of Pizarro’s 1541 assassination and his marble sarcophagus inside the cathedral',
          },
        ],
      },
    ],
  },

  'coronado-southwest-1540': {
    eventId: 'coronado-southwest-1540',
    campaignName: 'Deep New Mexico: Coronado Expedition & Tiguex War (1540–1546)',
    accentColor: '#E09F3E',
    stages: [
      {
        id: 'nm-coronado-1-hawikuh',
        stepNumber: 1,
        dateLabel: 'JULY 7, 1540',
        shortLabel: '1. Hawikuh (Zuni)',
        title: 'Battle of Hawikuh: No Golden Cities of Cíbola',
        location: 'Hawikuh, Zuni Pueblo (Western New Mexico)',
        statBadge: 'First Armed Clash in NM',
        color: '#E09F3E',
        summary:
          'Expecting seven jeweled cities of gold, Coronado’s vanguard arrives starving at the terraced stone Zuni town of Hawikuh. Zuni defenders draw cornmeal lines across the ground warning the Spaniards not to cross; in the ensuing rooftop battle, Zuni stones knock Coronado unconscious before superior steel and arquebuses force Hawikuh’s evacuation.',
        tacticalNote:
          'Hawikuh shattered the myth of "Cíbola"—yet Coronado pushed east to the Río Grande in search of a new rumor called Quivira.',
        camera: { lat: 34.93, lng: -108.99, zoom: 9.8, pitch: 52, bearing: 14 },
        pathCoordinates: [
          [-109.5, 33.4],
          [-109.2, 34.2],
          [-108.99, 34.93],
        ],
        landmarks: [
          { name: 'Hawikuh (Zuni Pueblo)', lng: -108.99, lat: 34.93 },
          { name: 'El Morro / Inscription Rock', lng: -108.35, lat: 35.04 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/80/El_morro_view.JPG/330px-El_morro_view.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/8/80/El_morro_view.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'El Morro (Inscription Rock, New Mexico)',
            caption: 'Sandstone promontory and vital desert waterhole along the Zuni–Acoma–Río Grande corridor',
          },
        ],
      },
      {
        id: 'nm-coronado-2-tiguex-war',
        stepNumber: 2,
        dateLabel: 'WINTER 1540–41',
        shortLabel: '2. Tiguex War & Arenal',
        title: 'The Tiguex War: Siege of Moho & Burning at Arenal',
        location: 'Bernalillo / Middle Río Grande Valley (Tiwa Pueblos)',
        statBadge: '12 Tiwa Pueblos Destroyed',
        color: '#FF3B30',
        summary:
          'Wintering along the Río Grande near present-day Bernalillo, Coronado’s 1,500-person expedition evicts Tiwa families from Alcanfor, confiscates winter blankets, and triggers the Tiguex War—the first major European–Indigenous war in the American Southwest. At Arenal, Spanish soldiers burn surrendered Tiwa prisoners at the stake; Moho Pueblo endures an 80-day winter siege without water.',
        tacticalNote:
          'The atrocities of the Tiguex War led directly to Coronado’s 1544–1546 judicial indictment in Mexico City.',
        camera: { lat: 35.31, lng: -106.56, zoom: 10.2, pitch: 52, bearing: 18 },
        pathCoordinates: [
          [-108.99, 34.93],
          [-107.58, 34.9],
          [-106.56, 35.31],
        ],
        landmarks: [
          { name: 'Kuaua / Tiguex Pueblos (Bernalillo)', lng: -106.56, lat: 35.31 },
          { name: 'Sandia Mountains & Río Grande', lng: -106.45, lat: 35.21 },
        ],
        images: [
          {
            url: 'https://upload.wikimedia.org/wikipedia/commons/4/43/Coronado-Remington_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/4/43/Coronado-Remington_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Coronado’s March Across the Southwest',
            caption: 'Winter 1540–41 occupation of the Tiwa pueblos along the Middle Río Grande',
          },
        ],
      },
      {
        id: 'nm-coronado-3-pecos-quivira',
        stepNumber: 3,
        dateLabel: 'APR–OCT 1541',
        shortLabel: '3. Pecos & Quivira',
        title: 'Pecos Pueblo, El Turco & The Great Plains March to Quivira',
        location: 'Pecos Pueblo (NM) ➔ Llano Estacado ➔ Kansas',
        statBadge: 'El Turco’s Decoy Strategy',
        color: '#5CE1E6',
        summary:
          'At the mighty 2,000-person trading fortress of Pecos Pueblo (Cicúye), an enslaved Plains guide called "El Turco" tells Coronado tales of golden canoes in Quivira—deliberately luring the Spaniards out onto the trackless Llano Estacado buffalo plains to exhaust them. Reaching Wichita grass lodges in Kansas with no gold, Coronado has El Turco garroted and retreats to New Mexico.',
        tacticalNote:
          'Many historians view El Turco’s story as a deliberate Pecos–Plains strategy to get the destructive Spanish army out of the Río Grande valley.',
        camera: { lat: 35.55, lng: -105.69, zoom: 8.6, pitch: 48, bearing: 26 },
        pathCoordinates: [
          [-106.56, 35.31],
          [-105.69, 35.55],
          [-102.5, 35.2],
          [-98.2, 38.35],
        ],
        landmarks: [
          { name: 'Pecos Pueblo (Cicúye Gateway)', lng: -105.69, lat: 35.55 },
          { name: 'Quivira (Wichita Villages, KS)', lng: -98.2, lat: 38.35 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Pecos-pueblo-mission-church.jpg/330px-Pecos-pueblo-mission-church.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/0/0e/Pecos-pueblo-mission-church.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Pecos Pueblo & Mission Ruins (New Mexico)',
            caption: 'Major Pueblo–Plains trading gateway east of Santa Fe visited by Coronado in 1540–41',
          },
        ],
      },
    ],
  },

  'onate-acoma-1598': {
    eventId: 'onate-acoma-1598',
    campaignName: 'Deep New Mexico: Oñate, Ohkay Owingeh & Acoma Sky City (1598–1609)',
    accentColor: '#FF453A',
    stages: [
      {
        id: 'nm-onate-1-la-toma',
        stepNumber: 1,
        dateLabel: 'APR 30, 1598',
        shortLabel: '1. La Toma (El Paso)',
        title: 'Crossing the Río Grande & La Toma Proclamation',
        location: 'San Elizario / El Paso del Norte',
        statBadge: '500 Colonists · 83 Wagons',
        color: '#F4C430',
        summary:
          'Juan de Oñate leads ~500 colonists, soldiers, Franciscan friars, 83 ox-drawn wagons, and 7,000 cattle, sheep, and horses across the Chihuahuan Desert to the Río Grande near El Paso. On April 30, 1598, Oñate claims Nuevo México for Philip II—and colonists stage the first European theatrical play in what is now the United States.',
        tacticalNote:
          'This expedition established El Camino Real de Tierra Adentro—the 1,600-mile lifeline linking Mexico City to New Mexico for 250 years.',
        camera: { lat: 31.76, lng: -106.48, zoom: 8.8, pitch: 48, bearing: 10 },
        pathCoordinates: [
          [-106.09, 28.63],
          [-106.48, 31.76],
          [-106.9, 34.06],
        ],
        landmarks: [
          { name: 'El Paso del Norte (La Toma, Apr 1598)', lng: -106.48, lat: 31.76 },
          { name: 'Jornada del Muerto Desert Trail', lng: -106.95, lat: 33.25 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/80/El_morro_view.JPG/330px-El_morro_view.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/8/80/El_morro_view.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'El Morro — Oñate’s 1605 Inscription ("Pasó por aquí")',
            caption: 'Juan de Oñate carved the oldest European inscription in New Mexico into El Morro rock in 1605',
          },
        ],
      },
      {
        id: 'nm-onate-2-ohkay-owingeh',
        stepNumber: 2,
        dateLabel: 'JULY 1598',
        shortLabel: '2. Ohkay Owingeh Capital',
        title: 'First Spanish Capital at Ohkay Owingeh & San Gabriel',
        location: 'Ohkay Owingeh / Confluence of Río Grande & Río Chama',
        statBadge: 'First Capital of New Mexico',
        color: '#5CE1E6',
        summary:
          'Oñate establishes New Mexico’s first Spanish colonial headquarters at the Tewa pueblo of Ohkay Owingeh (renamed San Juan de los Caballeros), then moves colonists across the river into Yunque-Yunque (San Gabriel)—building New Mexico’s first colonial church and irrigation acequia while demanding corn and blanket tribute from surrounding pueblos.',
        tacticalNote:
          'San Gabriel served as New Mexico’s capital for 12 years until Governor Pedro de Peralta relocated the seat to Santa Fe in 1610.',
        camera: { lat: 36.054, lng: -106.071, zoom: 11.2, pitch: 52, bearing: 16 },
        pathCoordinates: [
          [-106.56, 35.31],
          [-106.071, 36.054],
        ],
        landmarks: [
          { name: 'Ohkay Owingeh & San Gabriel (1598 Capital)', lng: -106.071, lat: 36.054 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Taos_Pueblo_2017-05-05.jpg/330px-Taos_Pueblo_2017-05-05.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Taos_Pueblo_2017-05-05.jpg/3840px-Taos_Pueblo_2017-05-05.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            title: 'Northern Rio Grande Pueblo Architecture',
            caption: 'Multi-story adobe pueblos of northern New Mexico encountered by Oñate’s 1598 colonists',
          },
        ],
      },
      {
        id: 'nm-onate-3-acoma-assault',
        stepNumber: 3,
        dateLabel: 'JAN 21–24, 1599',
        shortLabel: '3. Acoma Sky City Siege',
        title: 'Assault & Massacre at Acoma Pueblo ("Sky City")',
        location: 'Acoma Mesa (365-ft Sandstone Monolith, 7,000 ft elev.)',
        statBadge: '~800 Killed · 500 Enslaved',
        color: '#FF2A3B',
        summary:
          'After Acoma defenders kill Juan de Zaldívar and 11 soldiers who demanded winter provisions atop the mesa in Dec 1598, his brother Vicente de Zaldívar returns with 70 soldiers and a bronze pedrero cannon. Scaling the sheer rear rock face under cover of night, Spaniards shell and burn the pueblo—killing ~800 Acoma people, enslaving 500, and severing one foot from 24 surviving men.',
        tacticalNote:
          'Shocked by testimony of the Acoma massacre, King Philip III stripped Oñate of office and banished him from New Mexico for life.',
        camera: { lat: 34.896, lng: -107.582, zoom: 13.7, pitch: 58, bearing: -22 },
        pathCoordinates: [
          [-106.071, 36.054],
          [-106.82, 35.15],
          [-107.582, 34.896],
        ],
        landmarks: [
          { name: 'Acoma Pueblo ("Sky City" Mesa)', lng: -107.582, lat: 34.896 },
        ],
        images: [
          {
            url: 'https://upload.wikimedia.org/wikipedia/commons/2/29/Acoma_Pueblo_Sky_City_2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/2/29/Acoma_Pueblo_Sky_City_2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Acoma Pueblo ("Sky City" Mesa)',
            caption: '365-foot sheer sandstone mesa rebuilt by the Acoma people after 1599',
          },
        ],
      },
    ],
  },

  'pueblo-revolt-1680': {
    eventId: 'pueblo-revolt-1680',
    campaignName: 'Deep New Mexico: Popé’s Pueblo Revolt & Reconquest (1675–1696)',
    accentColor: '#FF4D4D',
    stages: [
      {
        id: 'nm-revolt-1-1675-flogging',
        stepNumber: 1,
        dateLabel: '1675',
        shortLabel: '1. 1675 Kiva Arrests',
        title: 'Gov. Treviño’s 1675 Kiva Crackdown & Flogging of Popé',
        location: 'Santa Fe Plaza & Ohkay Owingeh',
        statBadge: '47 Spiritual Leaders Arrested',
        color: '#FF7B39',
        summary:
          'During severe drought and Apache raids, Governor Juan Francisco Treviño arrests 47 Pueblo spiritual leaders on charges of witchcraft—hanging three and publicly flogging the rest in Santa Fe Plaza, including Popé (Po’pay) of Ohkay Owingeh. Armed Tewa warriors march into Santa Fe demanding their release; freed, Popé moves to Taos Pueblo to organize a unified pan-Pueblo uprising.',
        tacticalNote:
          'Decades of forced tribute, slave obraje sweatshops, and banning of kiva ceremonies united historically independent pueblos.',
        camera: { lat: 36.438, lng: -105.546, zoom: 10.6, pitch: 52, bearing: 18 },
        pathCoordinates: [
          [-105.938, 35.687],
          [-106.071, 36.054],
          [-105.546, 36.438],
        ],
        landmarks: [
          { name: 'Taos Pueblo (Popé’s Planning Base)', lng: -105.546, lat: 36.438 },
          { name: 'Ohkay Owingeh (Popé’s Home Pueblo)', lng: -106.071, lat: 36.054 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/U.S._Capitol_Po%E2%80%99pay_Statue.jpg/330px-U.S._Capitol_Po%E2%80%99pay_Statue.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/U.S._Capitol_Po%E2%80%99pay_Statue.jpg/3840px-U.S._Capitol_Po%E2%80%99pay_Statue.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            title: 'Po’pay (Popé) of Ohkay Owingeh',
            caption: 'Sculpture by Jemez artist Cliff Fragua holding the knotted yucca countdown cord',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Taos_Pueblo_2017-05-05.jpg/330px-Taos_Pueblo_2017-05-05.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Taos_Pueblo_2017-05-05.jpg/3840px-Taos_Pueblo_2017-05-05.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            title: 'Taos Pueblo (Northern Planning Hub)',
            caption: 'From Taos, Popé coordinated messengers across 24+ pueblos speaking six distinct languages',
          },
        ],
      },
      {
        id: 'nm-revolt-2-siege-santa-fe',
        stepNumber: 2,
        dateLabel: 'AUG 10–21, 1680',
        shortLabel: '2. Siege of Santa Fe',
        title: 'Knotted Yucca Cords, Siege of Santa Fe & Spanish Expulsion',
        location: 'Palace of the Governors & Barrio de Analco, Santa Fe',
        statBadge: '2,500 Warriors · 12 Yrs Free',
        color: '#FF2A3B',
        summary:
          'When Spanish patrols capture two Tesuque runners carrying knotted yucca countdown cords on August 9, Pueblo leaders launch the revolt a day early. Over 2,500 warriors converge on Santa Fe, burn San Miguel Chapel in Analco, divert the Palace of the Governors’ water ditch, and force Governor Antonio de Otermín and ~1,000 survivors to abandon New Mexico and retreat 300 miles south to El Paso.',
        tacticalNote:
          'The 1680 Pueblo Revolt remains the single most successful Indigenous anticolonial uprising in North American history—and released thousands of Spanish horses onto the Great Plains.',
        camera: { lat: 35.687, lng: -105.938, zoom: 12.2, pitch: 54, bearing: 20 },
        pathCoordinates: [
          [-105.546, 36.438],
          [-105.938, 35.687],
          [-106.56, 35.31],
          [-106.48, 31.76],
        ],
        landmarks: [
          { name: 'Palace of the Governors (Besieged Aug 1680)', lng: -105.938, lat: 35.687 },
          { name: 'San Miguel Chapel (Barrio de Analco)', lng: -105.937, lat: 35.683 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Palace_of_the_Governors.jpg/960px-Palace_of_the_Governors.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/8/8d/Palace_of_the_Governors.jpg',
            title: 'Palace of the Governors (Santa Fe Plaza)',
            caption: 'Adobe complex where ~1,000 Spanish settlers were besieged without water in August 1680',
          },
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/San_Miguel_Chapel.jpg/330px-San_Miguel_Chapel.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/a/ab/San_Miguel_Chapel.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'San Miguel Chapel (Barrio de Analco, Santa Fe)',
            caption: 'Oldest church structure in the U.S. (c. 1610), burned during the August 1680 siege and rebuilt in 1710',
          },
        ],
      },
      {
        id: 'nm-revolt-3-vargas-1692-96',
        stepNumber: 3,
        dateLabel: '1692–1696',
        shortLabel: '3. Vargas & New Compromise',
        title: 'Diego de Vargas’s Return, Black Mesa Siege & 1696 Settlement',
        location: 'Santa Fe, Black Mesa (San Ildefonso) & Pecos',
        statBadge: 'Encomienda Abolished in NM',
        color: '#34D399',
        summary:
          'After 12 years of Pueblo independence, Diego de Vargas negotiates a peaceful 1692 entry—but when colonists return in December 1693, fierce fighting breaks out at Santa Fe (70 Pueblo defenders executed), followed by San Ildefonso’s 9-month stand atop Black Mesa and a second revolt in 1696. Crucially, Spain never restored encomienda forced labor in New Mexico and began tolerating Pueblo kiva religion alongside Catholic missions.',
        tacticalNote:
          'The 1680–1696 resistance permanently transformed colonial New Mexico—preserving Pueblo land grants, sovereign governments, and living ceremonies to this day.',
        camera: { lat: 35.89, lng: -106.11, zoom: 10.6, pitch: 52, bearing: 12 },
        pathCoordinates: [
          [-106.48, 31.76],
          [-105.938, 35.687],
          [-106.118, 35.895],
          [-105.69, 35.55],
        ],
        landmarks: [
          { name: 'Black Mesa (Tunyo — 9-Month Siege, 1694)', lng: -106.118, lat: 35.895 },
          { name: 'Pecos Pueblo (Allied & Frontier Hub)', lng: -105.69, lat: 35.55 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Pecos-pueblo-mission-church.jpg/330px-Pecos-pueblo-mission-church.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/0/0e/Pecos-pueblo-mission-church.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            title: 'Pecos Pueblo & Rebuilt Mission',
            caption: 'Post-1696 New Mexico saw the end of forced encomienda and a lasting Pueblo–Spanish coexistence',
          },
        ],
      },
    ],
  },

  'trail-of-tears-1830': {
    eventId: 'trail-of-tears-1830',
    campaignName: 'Trail of Tears — Where the Captives Came From (1831–1842)',
    accentColor: '#FF453A',
    stages: [
      {
        id: 'tot-1-choctaw',
        stepNumber: 1,
        dateLabel: '1831–1833',
        shortLabel: '1. Choctaw (MS)',
        title: 'First Removal: Choctaw Nation Seized from Mississippi',
        location: 'Nanih Waiya & Vicksburg, MS ➔ Arkansas ➔ Fort Towson, OK',
        statBadge: '~17,000 Removed · 2,500–6,000 Died',
        color: '#5CE1E6',
        summary:
          'Coerced into the 1830 Treaty of Dancing Rabbit Creek, the Choctaw were the first nation forced out of their ancestral central and southern Mississippi homelands. Driven west in freezing 1831 blizzards and cholera outbreaks through Vicksburg and Memphis, a Choctaw chief called it a "trail of tears and death."',
        tacticalNote:
          'Originating across central/southern Mississippi around the sacred mound Nanih Waiya, captives were marched and barged through flooded Arkansas bottomlands to SE Oklahoma.',
        camera: { lat: 33.4, lng: -91.2, zoom: 5.7, pitch: 44, bearing: -8 },
        pathCoordinates: [
          [-88.95, 32.92],
          [-89.95, 32.45],
          [-90.88, 32.35],
          [-91.45, 33.3],
          [-92.27, 34.75],
          [-93.75, 34.15],
          [-95.28, 34.01],
        ],
        landmarks: [
          { name: 'Nanih Waiya (Choctaw Homeland, MS)', lng: -88.95, lat: 32.92 },
          { name: 'Vicksburg Crossing (Mississippi R.)', lng: -90.88, lat: 32.35 },
          { name: 'Fort Towson (Choctaw Territory, OK)', lng: -95.28, lat: 34.01 },
        ],
        images: [
          {
            url: 'https://upload.wikimedia.org/wikipedia/commons/e/ed/TrailofTearsMemorial-3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/e/ed/TrailofTearsMemorial-3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
            title: 'Trail of Tears Memorial',
            caption: 'Honoring the ~60,000 displaced across the Five Southeastern Nations',
          },
          {
            url: 'https://upload.wikimedia.org/wikipedia/commons/9/96/Adams_onis_map.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/9/96/Adams_onis_map.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
            title: 'Southeastern Land Expansion (1819)',
            caption: 'U.S. acquisition of Florida and Deep South cotton lands drove removal',
          },
        ],
      },
      {
        id: 'tot-2-creek-muscogee',
        stepNumber: 2,
        dateLabel: '1834–1837',
        shortLabel: '2. Muscogee / Creek (AL)',
        title: 'Muscogee (Creek) Captives from Alabama & The Steamer Monmouth',
        location: 'Montgomery & Tuskegee, AL ➔ Memphis ➔ Mississippi/Arkansas R.',
        statBadge: '~20,000 Removed · 311 Drowned on Monmouth',
        color: '#F4C430',
        summary:
          'Following land fraud and the 1836 Creek War in Alabama and western Georgia, U.S. troops marched thousands of Muscogee men in iron shackles from Montgomery and Tuskegee to Memphis and Mobile. Packed onto overcrowded river steamboats, 311 Muscogee perished in October 1837 when the steamer Monmouth was rammed and sank on the Mississippi River.',
        tacticalNote:
          'Captives came from the fertile Coosa–Tallapoosa river valleys of central Alabama—prime cotton land immediately auctioned to planters.',
        camera: { lat: 33.8, lng: -89.4, zoom: 5.5, pitch: 44, bearing: -6 },
        pathCoordinates: [
          [-85.69, 32.42],
          [-86.3, 32.38],
          [-87.56, 33.21],
          [-88.65, 34.25],
          [-90.06, 35.15],
          [-91.08, 33.8],
          [-92.27, 34.75],
          [-94.43, 35.39],
          [-95.25, 35.8],
        ],
        landmarks: [
          { name: 'Montgomery / Tuskegee (Creek Origin, AL)', lng: -86.3, lat: 32.38 },
          { name: 'Memphis River Embarkation', lng: -90.06, lat: 35.15 },
          { name: 'Fort Gibson (Muscogee Arrival, OK)', lng: -95.25, lat: 35.8 },
        ],
        images: [
          {
            url: 'https://upload.wikimedia.org/wikipedia/commons/e/ed/TrailofTearsMemorial-3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/e/ed/TrailofTearsMemorial-3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
            title: 'Muscogee (Creek) Removal',
            caption: 'Over 3,500 Muscogee died during the forced marches and steamboat crossings',
          },
          {
            url: 'https://upload.wikimedia.org/wikipedia/commons/0/06/John_Ross_of_the_Cherokee.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/0/06/John_Ross_of_the_Cherokee.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
            title: 'Resistance to Removal',
            caption: 'Southeastern nations petitioned Congress and courts against forced exile',
          },
        ],
      },
      {
        id: 'tot-3-chickasaw',
        stepNumber: 3,
        dateLabel: '1837–1838',
        shortLabel: '3. Chickasaw (N. MS)',
        title: 'Chickasaw Removal from Northern Mississippi & W. Tennessee',
        location: 'Pontotoc & Tupelo, MS ➔ Memphis ➔ Little Rock ➔ OK',
        statBadge: '~6,000 Removed (1837–38)',
        color: '#C084FC',
        summary:
          'Negotiating to purchase their own wagons and supplies under the Treaty of Pontotoc Creek, ~6,000 Chickasaw people left northern Mississippi and western Tennessee through Memphis and Little Rock. Despite better preparation, spoiled contractor rations and smallpox killed hundreds along the march to Indian Territory.',
        tacticalNote:
          'Originating in the upland prairies of northern Mississippi (Pontotoc/Tupelo), Chickasaw families were forced to buy resettlement land inside Choctaw Territory.',
        camera: { lat: 34.8, lng: -91.5, zoom: 5.8, pitch: 44, bearing: -6 },
        pathCoordinates: [
          [-89.0, 34.25],
          [-90.06, 35.15],
          [-91.2, 34.95],
          [-92.27, 34.75],
          [-94.43, 35.39],
          [-95.8, 34.5],
        ],
        landmarks: [
          { name: 'Pontotoc (Chickasaw Homeland, MS)', lng: -89.0, lat: 34.25 },
          { name: 'Little Rock Transit Depot', lng: -92.27, lat: 34.75 },
        ],
        images: [
          {
            url: 'https://upload.wikimedia.org/wikipedia/commons/e/ed/TrailofTearsMemorial-3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/e/ed/TrailofTearsMemorial-3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
            title: 'Five Nations Dispossession',
            caption: 'Over 25 million acres across the Deep South cleared for plantation slavery',
          },
        ],
      },
      {
        id: 'tot-4-seminole',
        stepNumber: 4,
        dateLabel: '1835–1842',
        shortLabel: '4. Seminole (Florida)',
        title: 'Second Seminole War & Sea-to-River Deportation from Florida',
        location: 'Everglades & Fort Brooke (Tampa Bay) ➔ New Orleans ➔ Fort Gibson',
        statBadge: '~4,000 Captured · 7-Year War',
        color: '#8AC926',
        summary:
          'Acquired from Spain in the 1819 Adams–Onís Treaty, Florida became the scene of the longest and costliest Indian War in U.S. history. Led by Osceola and Black Seminole allies, fighters resisted in the swamps; captured Seminoles were held at Fort Brooke (Tampa Bay), shipped across the Gulf to New Orleans, and steamed up the Mississippi and Arkansas Rivers to Fort Gibson.',
        tacticalNote:
          'Several hundred Seminoles escaped deep into the Everglades and never surrendered—becoming the "Unconquered" Seminole Tribe of Florida.',
        camera: { lat: 29.8, lng: -88.2, zoom: 4.9, pitch: 42, bearing: -8 },
        pathCoordinates: [
          [-82.45, 27.94],
          [-84.5, 28.4],
          [-87.2, 29.1],
          [-89.3, 29.1],
          [-90.07, 29.95],
          [-91.18, 30.45],
          [-90.88, 32.35],
          [-91.08, 33.8],
          [-92.27, 34.75],
          [-94.43, 35.39],
          [-95.25, 35.8],
        ],
        landmarks: [
          { name: 'Fort Brooke / Tampa Bay (Seminole Stockade)', lng: -82.45, lat: 27.94 },
          { name: 'New Orleans River Transfer', lng: -90.07, lat: 29.95 },
          { name: 'Fort Gibson (Arrival, OK)', lng: -95.25, lat: 35.8 },
        ],
        images: [
          {
            url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/03/George_Catlin_-_Os-ce-o-l%C3%A1%2C_The_Black_Drink%2C_a_Warrior_of_Great_Distinction_-_1985.66.301_-_Smithsonian_American_Art_Museum.jpg/960px-George_Catlin_-_Os-ce-o-l%C3%A1%2C_The_Black_Drink%2C_a_Warrior_of_Great_Distinction_-_1985.66.301_-_Smithsonian_American_Art_Museum.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/0/03/George_Catlin_-_Os-ce-o-l%C3%A1%2C_The_Black_Drink%2C_a_Warrior_of_Great_Distinction_-_1985.66.301_-_Smithsonian_American_Art_Museum.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
            title: 'Osceola (Seminole Leader)',
            caption: 'George Catlin portrait painted shortly before Osceola’s death in captivity (1838)',
          },
          {
            url: 'https://upload.wikimedia.org/wikipedia/commons/9/96/Adams_onis_map.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/9/96/Adams_onis_map.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
            title: 'Adams–Onís Florida Cession (1819)',
            caption: 'Transfer of Spanish Florida to the U.S. opened the Seminole War era',
          },
        ],
      },
      {
        id: 'tot-5-cherokee',
        stepNumber: 5,
        dateLabel: '1838–1839',
        shortLabel: '5. Cherokee (GA/TN/NC)',
        title: 'Cherokee Stockades (New Echota & Red Clay) to Tahlequah',
        location: 'New Echota, GA & Red Clay, TN ➔ Nashville ➔ Illinois ➔ Tahlequah, OK',
        statBadge: '~16,000 Removed · ~4,000 Died',
        color: '#FF3B30',
        summary:
          'After gold was discovered in Dahlonega, Georgia (1829) and the fraudulent 1835 Treaty of New Echota was signed by a tiny minority, Gen. Winfield Scott’s 7,000 troops rounded up ~16,000 Cherokee from Georgia, Tennessee, North Carolina, and Alabama into disease-ridden stockades at Fort Cass (Charleston, TN) and Ross’s Landing (Chattanooga), forcing them west by winter overland march and river steamboats to Tahlequah, OK.',
        tacticalNote:
          'Even though the Cherokee won Worcester v. Georgia (1832) at the U.S. Supreme Court, federal and Georgia authorities enforced removal at bayonet point.',
        camera: { lat: 36.2, lng: -89.2, zoom: 5.5, pitch: 46, bearing: -8 },
        pathCoordinates: [
          [-84.91, 34.54],
          [-84.78, 35.16],
          [-86.78, 36.16],
          [-88.48, 37.36],
          [-89.52, 37.31],
          [-93.29, 37.21],
          [-94.97, 35.91],
        ],
        landmarks: [
          { name: 'New Echota (Cherokee Capital, GA)', lng: -84.91, lat: 34.54 },
          { name: 'Red Clay / Fort Cass Stockades (TN)', lng: -84.78, lat: 35.16 },
          { name: 'Tahlequah (Cherokee Nation, OK)', lng: -94.97, lat: 35.91 },
        ],
        images: [
          {
            url: 'https://upload.wikimedia.org/wikipedia/commons/0/06/John_Ross_of_the_Cherokee.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/0/06/John_Ross_of_the_Cherokee.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
            title: 'Principal Chief John Ross',
            caption: 'Led the Cherokee constitutional defense and organized the 1838 overland detachments',
          },
          {
            url: 'https://upload.wikimedia.org/wikipedia/commons/e/ed/TrailofTearsMemorial-3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
            highResUrl:
              'https://upload.wikimedia.org/wikipedia/commons/e/ed/TrailofTearsMemorial-3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
            title: 'Cherokee Trail of Tears',
            caption: 'Roughly one in four Cherokee perished from exposure, pneumonia, and dysentery',
          },
        ],
      },
    ],
  },
};

/** Chapter ID to its staged sub-timeline. */
export const CAMPAIGN_SUB_TIMELINES: Record<string, CampaignSubTimeline> = {
  ...LEGACY_SUB_TIMELINES,
  ...IBERIAN_SUB_TIMELINES,
  ...MODERN_SUB_TIMELINES,
};
