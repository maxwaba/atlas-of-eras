import { LEVANT_CHAPTER_GALLERIES } from './chaptersLevantHistory';
import { FOCUS_EXPANSION_GALLERIES } from './galleriesFocusExpansion';
import { IBERIAN_CHAPTER_GALLERIES } from './galleriesIberianAmericas';
import { MODERN_CHAPTER_GALLERIES } from './galleriesModernDeepDives';
import { PREHISTORY_CHAPTER_GALLERIES } from './galleriesPrehistoryDeepDive';
import { WORLD_EXPANSION_GALLERIES } from './galleriesWorldExpansion';
import { WORLD_CHAPTER_GALLERIES } from './galleriesWorldHistory';

export interface ArchivalImage {
  url: string;
  highResUrl: string;
  title: string;
  caption: string;
}

const LEGACY_CHAPTER_GALLERIES: Record<string, ArchivalImage[]> = {
  "human-evolution-out-of-africa": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Jean-Jacques_Hublin_at_Jebel_Irhoud.jpg/330px-Jean-Jacques_Hublin_at_Jebel_Irhoud.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/3a/Jean-Jacques_Hublin_at_Jebel_Irhoud.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Jebel Irhoud Site (Morocco · ~300,000 BCE)",
      "caption": "Excavation where the oldest known Homo sapiens fossils were discovered"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Early_migrations_mercator.svg/330px-Early_migrations_mercator.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Early_migrations_mercator.svg/1280px-Early_migrations_mercator.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Global Homo sapiens Migration Routes",
      "caption": "Dispersal out of Africa across Eurasia, Australia (Sahul), and into the Americas"
    }
  ],
  "boat-migrations-sunda-sahul": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Early_migrations_mercator.svg/330px-Early_migrations_mercator.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Early_migrations_mercator.svg/1280px-Early_migrations_mercator.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Wallacea to Sahul & Pacific Sea Migrations",
      "caption": "First open-ocean watercraft crossings (~65,000 BCE) and Austronesian outrigger routes"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Taiwanese_aborigines.JPG/330px-Taiwanese_aborigines.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/0/08/Taiwanese_aborigines.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Austronesian Homeland (Taiwan)",
      "caption": "Linguistic and maritime origin of the Austronesian expansion across the Pacific and Indian Oceans"
    }
  ],
  "beringia-kelp-highway-americas": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Beringia_land_bridge-noaagov.gif/330px-Beringia_land_bridge-noaagov.gif?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/52/Beringia_land_bridge-noaagov.gif?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Beringia Ice-Age Land Bridge (NOAA)",
      "caption": "Exposed landmass linking Siberia and Alaska when sea levels stood 120 m lower"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cf/White_Sands_National_Park_visitor_center_and_native_plant_garden%2C_New_Mexico%2C_United_States.jpg/330px-White_Sands_National_Park_visitor_center_and_native_plant_garden%2C_New_Mexico%2C_United_States.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/c/cf/White_Sands_National_Park_visitor_center_and_native_plant_garden%2C_New_Mexico%2C_United_States.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "White Sands, New Mexico (~23,000–21,000 BCE)",
      "caption": "Tularosa Basin where fossilized Ice-Age human footprints pushed back the peopling of the Americas"
    }
  ],
  "fertile-crescent-sumer-3500bce": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6b/Ziggarat_of_Ur_001.jpg/330px-Ziggarat_of_Ur_001.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/6b/Ziggarat_of_Ur_001.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Great Ziggurat of Ur (Mesopotamia · c. 2100 BCE)",
      "caption": "Stepped mud-brick temple built by King Ur-Nammu in ancient Sumer"
    }
  ],
  "ancient-egypt-nile-3100bce": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e7/Great_Pyramid_of_Giza_-_Pyramid_of_Khufu.jpg/330px-Great_Pyramid_of_Giza_-_Pyramid_of_Khufu.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/e/e7/Great_Pyramid_of_Giza_-_Pyramid_of_Khufu.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Great Pyramid of Giza (c. 2560 BCE)",
      "caption": "Oldest of the Seven Wonders of the Ancient World, engineered along the Nile"
    }
  ],
  "americas-first-civilizations-3000bce": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Mayor_Pyramid_and_circular_enclosure._Caral%2C_Peru.jpg/330px-Mayor_Pyramid_and_circular_enclosure._Caral%2C_Peru.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Mayor_Pyramid_and_circular_enclosure._Caral%2C_Peru.jpg/3840px-Mayor_Pyramid_and_circular_enclosure._Caral%2C_Peru.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Caral-Supe Pyramid & Sunken Plaza (Peru · ~3000 BCE)",
      "caption": "Oldest known city in the Americas, contemporary with Egypt’s Old Kingdom"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/San_Lorenzo_Monument_4_crop.jpg/330px-San_Lorenzo_Monument_4_crop.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/31/San_Lorenzo_Monument_4_crop.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Olmec Colossal Basalt Head (San Lorenzo, Veracruz)",
      "caption": "20-ton basalt ruler portrait sculpted by Mesoamerica’s Mother Culture (~1200 BCE)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Tikal_3.jpg/330px-Tikal_3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/7/75/Tikal_3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Classic Maya Pyramids of Tikal (Guatemala)",
      "caption": "Limestone temples rising above the Petén rainforest canopy"
    }
  ],
  "indus-valley-harappa-2600bce": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/03/Mohenjodaro_-_view_of_the_stupa_mound.JPG/330px-Mohenjodaro_-_view_of_the_stupa_mound.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/0/03/Mohenjodaro_-_view_of_the_stupa_mound.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Mohenjo-daro (Indus Valley · c. 2500 BCE)",
      "caption": "Planned baked-brick metropolis with indoor plumbing and covered municipal drains"
    }
  ],
  "ancient-china-yellow-river-2070bce": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/Orakelknochen.JPG/330px-Orakelknochen.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/c/c9/Orakelknochen.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Shang Dynasty Oracle Bone (Anyang · c. 1200 BCE)",
      "caption": "Earliest surviving Chinese writing, inscribed on ox shoulder blades and turtle plastrons"
    }
  ],
  "roman-hispania-218bce": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Aqueduct_of_Segovia_08.jpg/330px-Aqueduct_of_Segovia_08.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/f/f4/Aqueduct_of_Segovia_08.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Roman Aqueduct of Segovia (c. 1st Century CE)",
      "caption": "20,400 unmortared granite blocks engineered by Rome to carry mountain spring water 15 km into Segovia"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Temple_of_Diana_in_M%C3%A9rida_%28cropped_2%29.jpg/330px-Temple_of_Diana_in_M%C3%A9rida_%28cropped_2%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/39/Temple_of_Diana_in_M%C3%A9rida_%28cropped_2%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Temple of Diana, Augusta Emerita (Mérida)",
      "caption": "Imperial Roman temple in Lusitania’s capital, founded in 25 BCE for Augustus’s retired legionaries"
    }
  ],
  "roman-empire-height-117ce": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/Roman_Empire_Trajan_117AD.png/330px-Roman_Empire_Trajan_117AD.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/0/00/Roman_Empire_Trajan_117AD.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Roman Empire at Its Greatest Extent (117 CE)",
      "caption": "Territorial peak under Hispania-born Emperor Trajan spanning 5 million km² across Europe, North Africa, and the Middle East"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Traianus_Glyptothek_Munich_72.jpg/330px-Traianus_Glyptothek_Munich_72.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b2/Traianus_Glyptothek_Munich_72.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Emperor Trajan (Born in Italica, Hispania)",
      "caption": "First Roman emperor born outside Italy (near modern Seville), celebrated as Optimus Princeps"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Colosseo_2020.jpg/330px-Colosseo_2020.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Colosseo_2020.jpg/3840px-Colosseo_2020.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "The Colosseum (Flavian Amphitheatre, Rome)",
      "caption": "Monumental heart of imperial Rome, connected to Hispania via Mediterranean amphora trade lanes"
    }
  ],
  "visigothic-toledo-476ce": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Leovigild_CNG_97-722237_%28obverse%29.jpg/330px-Leovigild_CNG_97-722237_%28obverse%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/1/1a/Leovigild_CNG_97-722237_%28obverse%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Gold Tremissis of Visigothic King Leovigild",
      "caption": "Coin struck by the Toledo monarchy that unified post-Roman Iberia under a single royal court"
    }
  ],
  "al-andalus-cordoba-711": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/Mezquita_de_C%C3%B3rdoba_desde_el_aire_%28C%C3%B3rdoba%2C_Espa%C3%B1a%29.jpg/330px-Mezquita_de_C%C3%B3rdoba_desde_el_aire_%28C%C3%B3rdoba%2C_Espa%C3%B1a%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/Mezquita_de_C%C3%B3rdoba_desde_el_aire_%28C%C3%B3rdoba%2C_Espa%C3%B1a%29.jpg/3840px-Mezquita_de_C%C3%B3rdoba_desde_el_aire_%28C%C3%B3rdoba%2C_Espa%C3%B1a%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Great Mosque–Cathedral of Córdoba (Begun 785 CE)",
      "caption": "Iconic Umayyad architectural monument of Al-Andalus, later incorporating a Renaissance cathedral at its core"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/89/Al-Andalus732.svg/330px-Al-Andalus732.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/89/Al-Andalus732.svg/960px-Al-Andalus732.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Al-Andalus & The Northern Iberian Frontier (c. 732)",
      "caption": "Umayyad Iberia and the small northern Kingdom of Asturias where the centuries-long frontier struggle began"
    }
  ],
  "invention-of-gunpowder-850": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c2/Chinese_Gunpowder_Formula.JPG/330px-Chinese_Gunpowder_Formula.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/c/c2/Chinese_Gunpowder_Formula.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Wujing Zongyao (1044 CE) — First Written Gunpowder Formula",
      "caption": "Northern Song Dynasty military treatise compiled in Kaifeng recording the earliest surviving formulas for black powder (huǒyào)"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/4/48/%E6%A2%A8%E8%8A%B1%E9%8E%97.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/4/48/%E6%A2%A8%E8%8A%B1%E9%8E%97.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Chinese Fire Lance (Huǒqiāng · Song–Ming Illustration)",
      "caption": "Gunpowder-filled tube lashed to a spear shaft—direct ancestor of all barrel firearms and cannons"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/Black_Powder-1.JPG/330px-Black_Powder-1.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/e/ee/Black_Powder-1.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Black Powder (Huǒyào: Saltpeter, Charcoal & Sulfur)",
      "caption": "Discovered by 9th-century Tang Daoist alchemists seeking an elixir of immortality, then refined into high-nitrate propellant"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Dictionnaire_raisonn%C3%A9_du_mobilier_fran%C3%A7ais_de_l%E2%80%99%C3%A9poque_carlovingienne_%C3%A0_la_Renaissance%2C_tome_6_-_357.png/330px-Dictionnaire_raisonn%C3%A9_du_mobilier_fran%C3%A7ais_de_l%E2%80%99%C3%A9poque_carlovingienne_%C3%A0_la_Renaissance%2C_tome_6_-_357.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/f/f1/Dictionnaire_raisonn%C3%A9_du_mobilier_fran%C3%A7ais_de_l%E2%80%99%C3%A9poque_carlovingienne_%C3%A0_la_Renaissance%2C_tome_6_-_357.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Early Metal Hand Cannon Evolution",
      "caption": "From 13th-century Chinese cast-bronze hand-guns (huǒchòng) to late medieval European siege and naval artillery"
    }
  ],
  "creation-of-spain-1469": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/La_Rendici%C3%B3n_de_Granada_-_Pradilla.jpg/330px-La_Rendici%C3%B3n_de_Granada_-_Pradilla.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/La_Rendici%C3%B3n_de_Granada_-_Pradilla.jpg/3840px-La_Rendici%C3%B3n_de_Granada_-_Pradilla.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "The Capitulation of Granada (January 2, 1492)",
      "caption": "Francisco Pradilla’s painting of Emir Boabdil surrendering the keys of Granada to Ferdinand and Isabella"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Dawn_Charles_V_Palace_Alhambra_Granada_Andalusia_Spain.jpg/330px-Dawn_Charles_V_Palace_Alhambra_Granada_Andalusia_Spain.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Dawn_Charles_V_Palace_Alhambra_Granada_Andalusia_Spain.jpg/3840px-Dawn_Charles_V_Palace_Alhambra_Granada_Andalusia_Spain.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "The Alhambra of Granada",
      "caption": "Nasrid hilltop palace complex overlooking Granada—seat of the last Muslim emirate in Iberia"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/Ferdinand_of_Aragon%2C_Isabella_of_Castile_%28cropped%29.jpg/330px-Ferdinand_of_Aragon%2C_Isabella_of_Castile_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/f/f7/Ferdinand_of_Aragon%2C_Isabella_of_Castile_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Ferdinand II of Aragón & Isabella I of Castile",
      "caption": "Wedding portrait of the Catholic Monarchs whose 1469 union forged the Crown of Spain"
    }
  ],
  "aztec-purepecha-tlaxcala-1478": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bd/Tarascan_aztec_states.png/330px-Tarascan_aztec_states.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/bd/Tarascan_aztec_states.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Purépecha (Tarascan) & Aztec Empires (c. 1519)",
      "caption": "Rival Mesoamerican superpowers separated by heavily fortified frontier towns at Taximaroa and Acámbaro"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/4thYacatatztztz.JPG/330px-4thYacatatztztz.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/4thYacatatztztz.JPG/3840px-4thYacatatztztz.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Yácata Pyramids of Tzintzuntzan (Michoacán)",
      "caption": "Ceremonial capital of the Purépecha Empire overlooking Lake Pátzcuaro"
    }
  ],
  "japan-spain-hasekura-1613": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b4/Hasekura_in_Rome.JPG/330px-Hasekura_in_Rome.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b4/Hasekura_in_Rome.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Samurai Diplomat Hasekura Tsunenaga (1615)",
      "caption": "Oil portrait by Claude Deruet showing Hasekura in ceremonial samurai attire during his embassy via Mexico to Spain and Rome"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/HasekuraWithShipDetail.jpg/330px-HasekuraWithShipDetail.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/88/HasekuraWithShipDetail.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Galleon San Juan Bautista (Built in Sendai, 1613)",
      "caption": "500-ton Western-style galleon built in Japan that carried 180 Japanese travelers across the Pacific to Acapulco"
    }
  ],
  "beaver-wars-haudenosaunee-1640": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Champlain%27s_Battle_with_the_Iroquois%2C_Ticonderoga%2C_July%2C_1609_%28NYPL_b12647398-79471%29_%28cropped%29.tiff/lossy-page1-330px-Champlain%27s_Battle_with_the_Iroquois%2C_Ticonderoga%2C_July%2C_1609_%28NYPL_b12647398-79471%29_%28cropped%29.tiff.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Champlain%27s_Battle_with_the_Iroquois%2C_Ticonderoga%2C_July%2C_1609_%28NYPL_b12647398-79471%29_%28cropped%29.tiff/lossy-page1-1280px-Champlain%27s_Battle_with_the_Iroquois%2C_Ticonderoga%2C_July%2C_1609_%28NYPL_b12647398-79471%29_%28cropped%29.tiff.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "1609 Clash at Ticonderoga (Beaver Wars Era)",
      "caption": "Algonquian, Wendat, and French forces facing Haudenosaunee warriors at the opening of the 17th-century fur-trade wars"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Flag_of_the_Iroquois_Confederacy.svg/330px-Flag_of_the_Iroquois_Confederacy.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Flag_of_the_Iroquois_Confederacy.svg/500px-Flag_of_the_Iroquois_Confederacy.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Hiawatha Belt of the Haudenosaunee Confederacy",
      "caption": "Wampum symbol uniting the Mohawk, Oneida, Onondaga, Cayuga, and Seneca nations"
    }
  ],
  "comanche-apache-wars-1706": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Comancheria.png/330px-Comancheria.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d8/Comancheria.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Territorial Extent of Comanchería (18th–19th Century)",
      "caption": "Mounted equestrian empire dominating the Southern Great Plains from Colorado and Kansas to Texas and New Mexico"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8a/Mac_silverhorn_drumming.jpg/330px-Mac_silverhorn_drumming.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/8a/Mac_silverhorn_drumming.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Southern Plains Cultural Heritage",
      "caption": "Living Comanche and Southern Plains musical and ceremonial traditions"
    }
  ],
  "lakota-plains-wars-1776": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Needles_Highway_05.jpg/330px-Needles_Highway_05.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Needles_Highway_05.jpg/3840px-Needles_Highway_05.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Pahá Sápa (The Black Hills, South Dakota)",
      "caption": "Sacred mountain homeland claimed by Lakota bands in 1776 as they expanded west of the Missouri River"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/En-chief-sitting-bull.jpg/330px-En-chief-sitting-bull.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/57/En-chief-sitting-bull.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Hunkpapa Lakota Leadership (Tatanka Iyotake)",
      "caption": "Lakota political and spiritual leadership that unified Northern Plains nations"
    }
  ],
  "caravel-and-sails-1400": [
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/6/64/LaPinta.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/64/LaPinta.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Iberian Caravel (La Pinta Replica)",
      "caption": "Fast, nimble 50–100 ton Iberian caravel built for oceanic exploration and shallow coastal rivers"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/71/Rigging-lateen-sail.svg/330px-Rigging-lateen-sail.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/71/Rigging-lateen-sail.svg/330px-Rigging-lateen-sail.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Triangular Lateen Sail Rigging",
      "caption": "Long diagonal yard supporting a triangular fore-and-aft airfoil sail that trims close to the ship's centerline"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Beating_to_windward.svg/960px-Beating_to_windward.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Beating_to_windward.svg/960px-Beating_to_windward.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Tacking in a Zigzag Upwind",
      "caption": "Alternating port and starboard tacks outside the ±45° no-sail zone to reach an upwind destination"
    }
  ],
  "canary-islands-1402": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/At_Candelaria%2C_Tenerife_2022_118.jpg/960px-At_Candelaria%2C_Tenerife_2022_118.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/af/At_Candelaria%2C_Tenerife_2022_118.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Guanches",
      "caption": "native inhabitants of the Canary Islands"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/e/e5/AlonsoFernandezdeLugo.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/e/e5/AlonsoFernandezdeLugo.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Alonso Fernández de Lugo",
      "caption": "Andalusian military man and administrator"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/5/54/Jean_de_B%C3%A9thencourt.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/54/Jean_de_B%C3%A9thencourt.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Jean de Béthencourt",
      "caption": "French explorer"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/e/eb/AcentejoBattle.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/e/eb/AcentejoBattle.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "First Battle of Acentejo",
      "caption": "1494 Spanish defeat"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Roque_Cinchado_und_Teide.jpg/960px-Roque_Cinchado_und_Teide.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a5/Roque_Cinchado_und_Teide.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Teide",
      "caption": "volcano on Tenerife in the Canary Islands"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/28/Islas_Canarias_%28real_location%29_in_Spain.svg/960px-Islas_Canarias_%28real_location%29_in_Spain.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/28/Islas_Canarias_%28real_location%29_in_Spain.svg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Conquest of the Canary Islands",
      "caption": "conquest which took place between 1402 and 1496"
    }
  ],
  "columbus-1492": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c2/Portrait_of_a_Man%2C_Said_to_be_Christopher_Columbus.jpg/960px-Portrait_of_a_Man%2C_Said_to_be_Christopher_Columbus.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/c/c2/Portrait_of_a_Man%2C_Said_to_be_Christopher_Columbus.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Christopher Columbus",
      "caption": "Italian navigator, explorer, and colonist (1451–1506)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/Kolumbus-Santa-Maria.jpg/960px-Kolumbus-Santa-Maria.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b5/Kolumbus-Santa-Maria.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Santa María (ship)",
      "caption": "carrack used by Christopher Columbus"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c2/Estatua_de_Ag%C3%BCeyban%C3%A1_II%2C_El_Bravo%2C_en_el_Parque_Monumento_a_Ag%C3%BCeyban%C3%A1_II%2C_El_Bravo%2C_en_Ponce%2C_Puerto_Rico_%28DSC02672C%29.jpg/960px-Estatua_de_Ag%C3%BCeyban%C3%A1_II%2C_El_Bravo%2C_en_el_Parque_Monumento_a_Ag%C3%BCeyban%C3%A1_II%2C_El_Bravo%2C_en_Ponce%2C_Puerto_Rico_%28DSC02672C%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/c/c2/Estatua_de_Ag%C3%BCeyban%C3%A1_II%2C_El_Bravo%2C_en_el_Parque_Monumento_a_Ag%C3%BCeyban%C3%A1_II%2C_El_Bravo%2C_en_Ponce%2C_Puerto_Rico_%28DSC02672C%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Taíno",
      "caption": "indigenous people of the Caribbean and Florida"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Landing_of_Columbus_%282%29_%28cropped%29.jpg/960px-Landing_of_Columbus_%282%29_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/57/Landing_of_Columbus_%282%29_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Landing of Columbus",
      "caption": "painting by John Vanderlyn"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/Viajes_de_colon_en2.svg/960px-Viajes_de_colon_en2.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/23/Viajes_de_colon_en2.svg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Voyages of Christopher Columbus",
      "caption": "1492–1504 voyages to the Americas; beginning of the Columbian exchange"
    }
  ],
  "conquest-of-hispaniola-1493": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/81/Columbus_landing_on_Hispaniola%2C_Dec._6%2C_1492%3B_greeted_by_Arawak_Indians.jpg/960px-Columbus_landing_on_Hispaniola%2C_Dec._6%2C_1492%3B_greeted_by_Arawak_Indians.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/81/Columbus_landing_on_Hispaniola%2C_Dec._6%2C_1492%3B_greeted_by_Arawak_Indians.jpg",
      "title": "Theodor de Bry Engraving: Landing on Hispaniola (1594)",
      "caption": "16th-century copperplate engraving depicting Spanish arrival on Ayiti/Hispaniola and first contact with Taíno communities"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/89/Americae_Pars_Qvarta_17.jpg/960px-Americae_Pars_Qvarta_17.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/89/Americae_Pars_Qvarta_17.jpg",
      "title": "Theodor de Bry: Spanish Conquest Engraving (Americae Pars Quarta, 1594)",
      "caption": "16th-century plate from de Bry’s America series illustrating the early Caribbean conquest"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Americae_Pars_Qvarta_23.jpg/960px-Americae_Pars_Qvarta_23.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/1/17/Americae_Pars_Qvarta_23.jpg",
      "title": "Theodor de Bry: Conquest & Gold Tribute (Americae Pars Quarta, 1594)",
      "caption": "Copperplate engraving documenting forced labor and colonial conflict in the early Spanish Indies"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/b/b9/Vida_y_viajes_de_Crist%C3%B3bal_Col%C3%B3n-1852-Honores_Tributados_%C3%A0_la_Reina_Anacaona_%28cropped%29.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b9/Vida_y_viajes_de_Crist%C3%B3bal_Col%C3%B3n-1852-Honores_Tributados_%C3%A0_la_Reina_Anacaona_%28cropped%29.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Queen Anacaona of Jaragua",
      "caption": "Taíno cacica, poet, and stateswoman betrayed by Gov. Nicolás de Ovando during the 1503 Jaragua massacre"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a9/Bartolom%C3%A9_de_las_Casas_%281552%29_Brevisima_relaci%C3%B3n_de_la_destrucci%C3%B3n_de_las_Indias.png/960px-Bartolom%C3%A9_de_las_Casas_%281552%29_Brevisima_relaci%C3%B3n_de_la_destrucci%C3%B3n_de_las_Indias.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a9/Bartolom%C3%A9_de_las_Casas_%281552%29_Brevisima_relaci%C3%B3n_de_la_destrucci%C3%B3n_de_las_Indias.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Brevísima relación de la destrucción de las Indias (1552)",
      "caption": "Eyewitness indictment by Bartolomé de las Casas chronicling the hawk's-bell gold quotas and Hispaniola massacres"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/3/38/Nicol%C3%A1s_de_Ovando_y_C%C3%A1ceres.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/38/Nicol%C3%A1s_de_Ovando_y_C%C3%A1ceres.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Governor Nicolás de Ovando",
      "caption": "Royal governor (1502–1509) who institutionalized the encomienda system and ordered the Jaragua and Higüey campaigns"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Enriquillo-IMG184.JPG/960px-Enriquillo-IMG184.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b2/Enriquillo-IMG184.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Cacique Enriquillo (Guarocuya)",
      "caption": "Taíno leader who waged a victorious 14-year guerrilla war (1519–1533) in the Bahoruco mountains"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bd/Maison_du_gouverneur_Don_Diego_Colomb.jpg/960px-Maison_du_gouverneur_Don_Diego_Colomb.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/bd/Maison_du_gouverneur_Don_Diego_Colomb.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Alcázar de Colón (Santo Domingo, c. 1510)",
      "caption": "Fortified viceregal palace built with coerced Taíno and African labor overlooking the Ozama River"
    }
  ],
  "tordesillas-1494": [
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/b/bc/Treaty_of_Tordesillas.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/bc/Treaty_of_Tordesillas.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Treaty of Tordesillas",
      "caption": "treaty dividing territory between Portugal and Spain"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9c/Cantino_planisphere_%281502%29.jpg/960px-Cantino_planisphere_%281502%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/9/9c/Cantino_planisphere_%281502%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Cantino planisphere",
      "caption": "earliest surviving map showing Portuguese Discoveries in the east and west"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/e/e4/Juan-de-la-cosa.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/e/e4/Juan-de-la-cosa.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Juan de la Cosa",
      "caption": "Basque navigator from Castile (died 1510)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/1500_map_by_Juan_de_la_Cosa_rotated.jpg/960px-1500_map_by_Juan_de_la_Cosa_rotated.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/4/4a/1500_map_by_Juan_de_la_Cosa_rotated.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Map of Juan de la Cosa",
      "caption": "World map made in 1500"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/6/62/Francisco_Hernandez_Giron_2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/62/Francisco_Hernandez_Giron_2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Encomienda",
      "caption": "labour system used in various former Spanish colonial territories"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Fray_Bartolom%C3%A9_de_las_Casas.jpg/960px-Fray_Bartolom%C3%A9_de_las_Casas.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b9/Fray_Bartolom%C3%A9_de_las_Casas.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Bartolomé de las Casas",
      "caption": "Spanish Dominican friar, historian, and social reformer (1474–1566)"
    }
  ],
  "laws-of-burgos-1512": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bf/Monumento_Fray_Antonio_de_Montesinos_SD_08_2019_7873.jpg/960px-Monumento_Fray_Antonio_de_Montesinos_SD_08_2019_7873.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/bf/Monumento_Fray_Antonio_de_Montesinos_SD_08_2019_7873.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Fray Antonio de Montesinos (1511 Sermon)",
      "caption": "Dominican friar whose 1511 Santo Domingo sermon sparked the 1512 Junta of Burgos"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Fray_Bartolom%C3%A9_de_las_Casas.jpg/960px-Fray_Bartolom%C3%A9_de_las_Casas.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b9/Fray_Bartolom%C3%A9_de_las_Casas.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Bartolomé de las Casas",
      "caption": "Condemned the 1512 Laws of Burgos as 'a complete fallacy of human rights'"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/6/62/Francisco_Hernandez_Giron_2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/62/Francisco_Hernandez_Giron_2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "The Encomienda System",
      "caption": "Forced Indigenous labor and tribute in metals, maize, wheat, and livestock under Spanish encomenderos"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Michel_Sittow_004.jpg/960px-Michel_Sittow_004.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/2d/Michel_Sittow_004.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "King Ferdinand II of Aragon",
      "caption": "Promulgated the 35 ordinances of the Laws of Burgos on December 27, 1512"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/FP_Burgos_Cathedral_2026_-_West_Fa%C3%A7ade.jpg/960px-FP_Burgos_Cathedral_2026_-_West_Fa%C3%A7ade.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/8e/FP_Burgos_Cathedral_2026_-_West_Fa%C3%A7ade.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Burgos, Crown of Castile",
      "caption": "Royal seat where theologians and jurists drafted the first colonial labor code in 1512"
    }
  ],
  "balboa-ponce-1513": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Retrato_de_Vasco_Nu%C3%B1ez_de_Balboa_%281475-1517%29_-_An%C3%B3nimo.jpg/960px-Retrato_de_Vasco_Nu%C3%B1ez_de_Balboa_%281475-1517%29_-_An%C3%B3nimo.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/68/Retrato_de_Vasco_Nu%C3%B1ez_de_Balboa_%281475-1517%29_-_An%C3%B3nimo.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Vasco Núñez de Balboa",
      "caption": "Spanish explorer, governor, and conquistador"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/7/77/Juan_Ponce_de_Le%C3%B3n.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/7/77/Juan_Ponce_de_Le%C3%B3n.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Juan Ponce de León",
      "caption": "Spanish explorer and conquistador"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/1/19/Golfstrom.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/1/19/Golfstrom.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Gulf Stream",
      "caption": "Atlantic ocean current"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Aerial_view_of_the_Castillo_de_San_Marcos%2C_St._Augustine%2C_FL_2025-05-20.jpg/960px-Aerial_view_of_the_Castillo_de_San_Marcos%2C_St._Augustine%2C_FL_2025-05-20.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a2/Aerial_view_of_the_Castillo_de_San_Marcos%2C_St._Augustine%2C_FL_2025-05-20.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "St. Augustine, Florida",
      "caption": "city in St. Johns County, Florida, United States"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Calusa-Chiefdom-Map.svg/960px-Calusa-Chiefdom-Map.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/4/40/Calusa-Chiefdom-Map.svg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Calusa",
      "caption": "Native American people who lived on the coast and along the inner waterways of Florida's southwest coast"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5d/Map_of_Dari%C3%A9n_Gap-en.svg/960px-Map_of_Dari%C3%A9n_Gap-en.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/5d/Map_of_Dari%C3%A9n_Gap-en.svg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Darién Gap",
      "caption": "break in the Pan-American Highway consisting of a large swath of undeveloped swampland and forest"
    }
  ],
  "middle-passage-1518": [
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/1/16/Slave_Auction_Ad.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/1/16/Slave_Auction_Ad.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Atlantic slave trade",
      "caption": "slave trade across the Atlantic Ocean during the early modern period (late 15th century to the early 19th century)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/82/Slaveshipposter.jpg/960px-Slaveshipposter.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/82/Slaveshipposter.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Middle Passage",
      "caption": "stage in the Atlantic triangular slave trade"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/d/d7/1713_Asiento_contract.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d7/1713_Asiento_contract.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Asiento de Negros",
      "caption": "monopoly on the hunting of slaves in Africa and Spanish America granted by Spain to England"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/b/ba/Olaudah_Equiano_-_Project_Gutenberg_eText_15399_%28cropped%29.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/ba/Olaudah_Equiano_-_Project_Gutenberg_eText_15399_%28cropped%29.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Olaudah Equiano",
      "caption": "Black British abolitionist and writer (c. 1745 – 1797)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/62_-_Carthag%C3%A8ne_-_D%C3%A9cembre_2008.jpg/960px-62_-_Carthag%C3%A8ne_-_D%C3%A9cembre_2008.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/bc/62_-_Carthag%C3%A8ne_-_D%C3%A9cembre_2008.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Castillo San Felipe de Barajas",
      "caption": "castle in Colombia"
    }
  ],
  "magellan-elcano-1519": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6b/Detail_from_a_map_of_Ortelius_-_Magellan%27s_ship_Victoria.png/960px-Detail_from_a_map_of_Ortelius_-_Magellan%27s_ship_Victoria.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/6b/Detail_from_a_map_of_Ortelius_-_Magellan%27s_ship_Victoria.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Magellan expedition",
      "caption": "16th-century Spanish maritime expedition"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/9/9c/Ferdinand_Magellan.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/9/9c/Ferdinand_Magellan.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Ferdinand Magellan",
      "caption": "Portuguese explorer in the service of Spain"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/28/Juan_Sebasti%C3%A1n_Elcano%2C_anonymous_19th_century_painting.jpg/960px-Juan_Sebasti%C3%A1n_Elcano%2C_anonymous_19th_century_painting.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/28/Juan_Sebasti%C3%A1n_Elcano%2C_anonymous_19th_century_painting.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Juan Sebastián Elcano",
      "caption": "Castillian Basque sailor, explorer, and circumnavigator with the Magellan Expedition"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Nao_Victoria.jpg/960px-Nao_Victoria.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/4/43/Nao_Victoria.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Victoria (ship)",
      "caption": "Spanish ship, the first ship to successfully circumnavigate the world"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/8/8c/Antonio_pigafetta.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/8c/Antonio_pigafetta.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Antonio Pigafetta",
      "caption": "Venetian diplomat, historian, and explorer of the Pacific and Chile"
    }
  ],
  "cortes-tenochtitlan-1519": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Conquista-de-M%C3%A9xico-por-Cort%C3%A9s-Tenochtitlan-Painting.png/960px-Conquista-de-M%C3%A9xico-por-Cort%C3%A9s-Tenochtitlan-Painting.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/20/Conquista-de-M%C3%A9xico-por-Cort%C3%A9s-Tenochtitlan-Painting.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Spanish conquest of the Aztec Empire",
      "caption": "16th-century Spanish invasion of Mesoamerica"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/Aztec_Warrior_kills_a_Spanish_Conquistador.jpg/960px-Aztec_Warrior_kills_a_Spanish_Conquistador.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/37/Aztec_Warrior_kills_a_Spanish_Conquistador.jpg",
      "title": "Florentine Codex (c. 1577): Mexica Warrior vs. Conquistador",
      "caption": "16th-century Indigenous Nahua ink drawing from Book XII of the Florentine Codex"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6b/Lienzo_de_Tlaxcala_panel_28.jpg/960px-Lienzo_de_Tlaxcala_panel_28.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/6b/Lienzo_de_Tlaxcala_panel_28.jpg",
      "title": "Lienzo de Tlaxcala (c. 1552): Battle Drawing",
      "caption": "16th-century Tlaxcalan pictorial chronicle illustrating allied Indigenous warriors and Spanish cavalry"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/Momento_en_el_que_Hern%C3%A1n_Cort%C3%A9s_es_capturado_en_la_batalla_de_Colhuacatonco%2C_en_el_Lienzo_de_Tlaxcala.jpg/960px-Momento_en_el_que_Hern%C3%A1n_Cort%C3%A9s_es_capturado_en_la_batalla_de_Colhuacatonco%2C_en_el_Lienzo_de_Tlaxcala.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/4/44/Momento_en_el_que_Hern%C3%A1n_Cort%C3%A9s_es_capturado_en_la_batalla_de_Colhuacatonco%2C_en_el_Lienzo_de_Tlaxcala.jpg",
      "title": "Lienzo de Tlaxcala: Battle of Colhuacatonco",
      "caption": "Indigenous chronicle drawing depicting Mexica warriors seizing Hernán Cortés during the Tenochtitlan siege"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/The_Florentine_Codex-_The_Conquest_of_Mexico.png/960px-The_Florentine_Codex-_The_Conquest_of_Mexico.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/ab/The_Florentine_Codex-_The_Conquest_of_Mexico.png",
      "title": "Florentine Codex Book XII: Conquest of Mexico",
      "caption": "Original Nahua tlacuiloque manuscript illustrations of the 1519–1521 campaign"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Vista_completa_de_Tenochtitl%C3%A1n.jpg/960px-Vista_completa_de_Tenochtitl%C3%A1n.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/0/07/Vista_completa_de_Tenochtitl%C3%A1n.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Tenochtitlan",
      "caption": "former city-state in the Valley of Mexico"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/0/06/Retrato_de_Hern%C3%A1n_Cort%C3%A9s.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/0/06/Retrato_de_Hern%C3%A1n_Cort%C3%A9s.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Hernán Cortés",
      "caption": "Spanish conquistador"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/MOM_D093_Donna_Marina_%28La_Malinche%29.jpg/960px-MOM_D093_Donna_Marina_%28La_Malinche%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/e/ee/MOM_D093_Donna_Marina_%28La_Malinche%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "La Malinche",
      "caption": "Nahua woman who was the interpreter, advisor, and intermediary to Hernán Cortés"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/b/bd/Codex_florentino_51_9.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/bd/Codex_florentino_51_9.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Florentine Codex",
      "caption": "Book XII Nahua eyewitness account of the Conquest of Mexico"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Zempoala-06.jpg/960px-Zempoala-06.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b8/Zempoala-06.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Cempoala (Totonac Capital, Veracruz)",
      "caption": "First major Indigenous city-state to ally with Cortés against Tenochtitlan"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Lienzo_de_tlaxcala_full_SD.jpg/960px-Lienzo_de_tlaxcala_full_SD.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/31/Lienzo_de_tlaxcala_full_SD.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Lienzo de Tlaxcala (16th c.)",
      "caption": "Tlaxcalan pictorial chronicle documenting the alliance and battles"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Aztec_Empire_1519_map-fr.svg/960px-Aztec_Empire_1519_map-fr.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Aztec_Empire_1519_map-fr.svg/1920px-Aztec_Empire_1519_map-fr.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Aztec Triple Alliance & Independent Tlaxcala (1519)",
      "caption": "Political geography of Central Mexico on the eve of Cortés’s inland march"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/%27La_Conquista_de_Cholula%27_ca._1670-1730._Workshop_of_Los_Gonzalez_%281670-1730%29_-_Museo_Franz_Mayer_-_Mexico_2024_%282%29.jpg/960px-%27La_Conquista_de_Cholula%27_ca._1670-1730._Workshop_of_Los_Gonzalez_%281670-1730%29_-_Museo_Franz_Mayer_-_Mexico_2024_%282%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/3d/%27La_Conquista_de_Cholula%27_ca._1670-1730._Workshop_of_Los_Gonzalez_%281670-1730%29_-_Museo_Franz_Mayer_-_Mexico_2024_%282%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "La Conquista de Cholula (c. 1670)",
      "caption": "Enconchado painting depicting the October 1519 Cholula Massacre"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Volcanes_DF.JPG/960px-Volcanes_DF.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/c/c5/Volcanes_DF.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Paso de Cortés (Popocatépetl & Iztaccíhuatl)",
      "caption": "12,100-foot volcanic mountain pass overlooking the Valley of Mexico"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Moctezuma_Mendoza.jpg/960px-Moctezuma_Mendoza.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/c/ca/Moctezuma_Mendoza.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Huey Tlatoani Moctezuma II",
      "caption": "Codex Mendoza portrait of the Mexica Emperor who met Cortés on Nov 8, 1519"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/The_Sad_Night_%28Noche_Triste%29_%28Conquest_of_Mexico%29_Painting.jpg/960px-The_Sad_Night_%28Noche_Triste%29_%28Conquest_of_Mexico%29_Painting.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/56/The_Sad_Night_%28Noche_Triste%29_%28Conquest_of_Mexico%29_Painting.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "La Noche Triste (June 30, 1520)",
      "caption": "Night retreat across the broken Tacuba Causeway under Mexica canoe assault"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Battle_of_Otumba_%28Conquest_of_Mexico%29_Painting.jpg/960px-Battle_of_Otumba_%28Conquest_of_Mexico%29_Painting.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b9/Battle_of_Otumba_%28Conquest_of_Mexico%29_Painting.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Battle of Otumba (July 7, 1520)",
      "caption": "Desperate breakout battle opening the retreat road back to Tlaxcala"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Relieve_de_Cuauht%C3%A9moc_%28Jes%C3%BAs_F._Contreras%29_09.jpg/960px-Relieve_de_Cuauht%C3%A9moc_%28Jes%C3%BAs_F._Contreras%29_09.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/9/9e/Relieve_de_Cuauht%C3%A9moc_%28Jes%C3%BAs_F._Contreras%29_09.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Emperor Cuauhtémoc",
      "caption": "Final Mexica Tlatoani captured at Tlatelolco on August 13, 1521"
    }
  ],
  "cabeza-de-vaca-1527": [
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/1/16/Cabeza_de_Vaca1.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/1/16/Cabeza_de_Vaca1.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Álvar Núñez Cabeza de Vaca",
      "caption": "Spanish explorer of the New World"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/Panfilo_de_Narvaez.jpg/960px-Panfilo_de_Narvaez.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d5/Panfilo_de_Narvaez.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Narváez expedition",
      "caption": "16th-century Spanish journey of exploration in North America"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/7/70/Wohngebiet_Karankawa.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/7/70/Wohngebiet_Karankawa.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Karankawa people",
      "caption": "ethnicity in the United States"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/3/3f/Galveston_island_0001.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/3f/Galveston_island_0001.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Galveston Island",
      "caption": "barrier island on the Texas Gulf Coast in the United States"
    }
  ],
  "german-welser-1528": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Bartholom%C3%A4us_V._Welser.jpg/960px-Bartholom%C3%A4us_V._Welser.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/55/Bartholom%C3%A4us_V._Welser.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Bartholomeus Welser V",
      "caption": "German banker"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/a/a1/Philipp-von-Hutten.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a1/Philipp-von-Hutten.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Philipp von Hutten",
      "caption": "German explorer"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/9/96/Federman_nicolas2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/9/96/Federman_nicolas2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Nikolaus Federmann",
      "caption": "German explorer, conquistador and chronicler at the service of the crown of Castilla"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Portrait_of_Charles_V%2C_Holy_Roman_Emperor%2C_seated_%281500%E2%80%931558%29%2C_formerly_attributed_to_Titian_%28Alte_Pinakothek%2C_Munich%29.jpg/960px-Portrait_of_Charles_V%2C_Holy_Roman_Emperor%2C_seated_%281500%E2%80%931558%29%2C_formerly_attributed_to_Titian_%28Alte_Pinakothek%2C_Munich%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/6f/Portrait_of_Charles_V%2C_Holy_Roman_Emperor%2C_seated_%281500%E2%80%931558%29%2C_formerly_attributed_to_Titian_%28Alte_Pinakothek%2C_Munich%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Charles V, Holy Roman Emperor",
      "caption": "Holy Roman Emperor from 1519 to 1556 (1500–1558)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Laguna_de_Guatavita_centro_de_la_leyenda_del_Dorado.jpg/960px-Laguna_de_Guatavita_centro_de_la_leyenda_del_Dorado.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b2/Laguna_de_Guatavita_centro_de_la_leyenda_del_Dorado.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "El Dorado",
      "caption": "South American myth"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Klein-Venedig_Locator.svg/960px-Klein-Venedig_Locator.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/8f/Klein-Venedig_Locator.svg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Klein-Venedig",
      "caption": "German colony in part of the territory of present-day Venezuela"
    }
  ],
  "inca-civil-war-1529": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/John_Harris_Valda_-_Huscar_and_Atahualpa_fighting_over_the_Inca_Empire.jpg/330px-John_Harris_Valda_-_Huscar_and_Atahualpa_fighting_over_the_Inca_Empire.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/4/41/John_Harris_Valda_-_Huscar_and_Atahualpa_fighting_over_the_Inca_Empire.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "War of the Two Brothers (Huáscar vs. Atahualpa)",
      "caption": "Illustration of the devastating 1529–1532 Inca Civil War along the Andean Qhapaq Ñan"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6b/Waskhar_portrait.jpg/330px-Waskhar_portrait.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/6b/Waskhar_portrait.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Sapa Inca Huáscar of Cusco",
      "caption": "Crowned in Cusco after Huayna Capac’s death from smallpox; captured at Quipaipan in 1532"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/2/29/Atahuallpa%2C_Inca_XIIII_From_Berlin_Ethnologisches_Museum%2C_Staatliche_Museen%2C_Berlin%2C_Germany.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/29/Atahuallpa%2C_Inca_XIIII_From_Berlin_Ethnologisches_Museum%2C_Staatliche_Museen%2C_Berlin%2C_Germany.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Atahualpa (Commander of the Northern Quito Army)",
      "caption": "Victor of the civil war at Ambato and Quipaipan—captured by Pizarro at Cajamarca just weeks later"
    }
  ],
  "pizarro-inca-1532": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/La_Captura_de_Atahualpa_-_Juan_Lepiani_1920s.png/960px-La_Captura_de_Atahualpa_-_Juan_Lepiani_1920s.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/e/ef/La_Captura_de_Atahualpa_-_Juan_Lepiani_1920s.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Spanish conquest of the Inca Empire",
      "caption": "1532 period of Spanish conquest in South America"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/f/f4/Atawallpa_Pizarro_tinkuy.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/f/f4/Atawallpa_Pizarro_tinkuy.jpg",
      "title": "Guamán Poma (1615): Atahualpa & Pizarro at Cajamarca",
      "caption": "Andean chronicler Felipe Guamán Poma de Ayala’s ink drawing of the 1532 Cajamarca encounter"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/5/51/Cajamarca_in_1615_by_Guam%C3%A1n_Poma.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/51/Cajamarca_in_1615_by_Guam%C3%A1n_Poma.jpg",
      "title": "Guamán Poma (1615): Plaza of Cajamarca",
      "caption": "Early 17th-century ink drawing of Cajamarca from Nueva Corónica y Buen Gobierno"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/2/29/Atahuallpa%2C_Inca_XIIII_From_Berlin_Ethnologisches_Museum%2C_Staatliche_Museen%2C_Berlin%2C_Germany.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/29/Atahuallpa%2C_Inca_XIIII_From_Berlin_Ethnologisches_Museum%2C_Staatliche_Museen%2C_Berlin%2C_Germany.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Atahualpa",
      "caption": "Last Incan emperor"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Portrait_of_Francisco_Pizarro.jpg/960px-Portrait_of_Francisco_Pizarro.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/9/91/Portrait_of_Francisco_Pizarro.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Francisco Pizarro",
      "caption": "Spanish conquistador who conquered the Inca Empire"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d7/Vista_Calle_Suecia.jpg/960px-Vista_Calle_Suecia.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d7/Vista_Calle_Suecia.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Cusco",
      "caption": "historic city of Peru, capital of the Department of Cusco"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/2/25/Felipe_Guam%C3%A1n_Poma_de_Ayala.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/25/Felipe_Guam%C3%A1n_Poma_de_Ayala.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Felipe Guaman Poma de Ayala",
      "caption": "Incan scholar and chronicler of the Andean conquest"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/Los_13_de_la_Isla_del_Gallo.jpg/960px-Los_13_de_la_Isla_del_Gallo.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a4/Los_13_de_la_Isla_del_Gallo.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Los Trece de la Isla del Gallo (1527)",
      "caption": "Pizarro drawing the line in the sand before sailing south to sight Inca Tumbes"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/John_Harris_Valda_-_Huscar_and_Atahualpa_fighting_over_the_Inca_Empire.jpg/960px-John_Harris_Valda_-_Huscar_and_Atahualpa_fighting_over_the_Inca_Empire.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/4/41/John_Harris_Valda_-_Huscar_and_Atahualpa_fighting_over_the_Inca_Empire.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "The Inca Civil War (Huáscar vs. Atahualpa)",
      "caption": "Succession war triggered by smallpox that fractured Tawantinsuyu right before Pizarro’s arrival"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Cajamarca_cuarto_del_rescate.jpg/960px-Cajamarca_cuarto_del_rescate.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/6f/Cajamarca_cuarto_del_rescate.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "El Cuarto del Rescate (Ransom Room, Cajamarca)",
      "caption": "Inca stone chamber filled with 13,420 lbs of gold and 26,000 lbs of silver for Atahualpa’s ransom"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Inca_road_system.jpg/960px-Inca_road_system.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Inca_road_system.jpg/3840px-Inca_road_system.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Qhapaq Ñan (Royal Inca Road Network)",
      "caption": "40,000 km mountain highway network connecting Cajamarca, Huánuco Pampa, Jauja, and Cusco"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG/960px-Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG/3840px-Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Coricancha (Temple of the Sun, Cusco)",
      "caption": "Stripped of 700 solid-gold wall plates upon Pizarro’s entry into Cusco in November 1533"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/60/Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG/960px-Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/60/Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG/3840px-Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Sacsayhuamán Megalithic Fortress",
      "caption": "Centerpiece of Manco Inca’s 1536–1537 siege of Cusco"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/POMA0402v.jpg/960px-POMA0402v.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a3/POMA0402v.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Siege of Cusco (Guamán Poma, 1615)",
      "caption": "1615 Andean chronicle illustration of Manco Inca’s armies besieging the Spaniards in Cusco"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/SAHUARAURA_p108_MANCO_INCA.jpg/960px-SAHUARAURA_p108_MANCO_INCA.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/c/c3/SAHUARAURA_p108_MANCO_INCA.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Sapa Inca Manco Inca Yupanqui",
      "caption": "Leader of the 1536 Great Rebellion and founder of the Neo-Inca state of Vilcabamba"
    }
  ],
  "coronado-southwest-1540": [
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/4/43/Coronado-Remington_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/4/43/Coronado-Remington_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Francisco Vázquez de Coronado",
      "caption": "Led 300+ Spanish soldiers and 1,000+ Indigenous allies into New Mexico (1540–1542)"
    },
    {
      "url": "images/coronado-vault-map.png",
      "highResUrl": "images/coronado-vault-map.png",
      "title": "Coronado Main & Secondary Routes (1540–1542)",
      "caption": "Reference map from Research/Spain/Timeline.canvas showing Zuni, Grand Canyon, Tiguex, Palo Duro & Quivira"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/29/New_Mexico_-_Zunia_Pueblo_-_NARA_-_68144905_%28cropped%29.jpg/960px-New_Mexico_-_Zunia_Pueblo_-_NARA_-_68144905_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/29/New_Mexico_-_Zunia_Pueblo_-_NARA_-_68144905_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Zuni Pueblo (Near Gallup, NM)",
      "caption": "First Pueblo nation attacked by Coronado’s army at Hawikuh in July 1540"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/6/6b/Hawikuh_church.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/6b/Hawikuh_church.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Hawikuh Ruins",
      "caption": "Zuni ancestral town stormed by Coronado’s expedition"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Canyon_River_Tree_%28165872763%29.jpeg/960px-Canyon_River_Tree_%28165872763%29.jpeg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/31/Canyon_River_Tree_%28165872763%29.jpeg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Grand Canyon (Cárdenas Detachment)",
      "caption": "Reached by García López de Cárdenas with Hopi guides in autumn 1540"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Frederic_Remington_-_Coronado%27s_March.jpg/960px-Frederic_Remington_-_Coronado%27s_March.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/7/79/Frederic_Remington_-_Coronado%27s_March.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Tiguex War & March to Quivira",
      "caption": "Brutal Rio Grande winter occupation followed by the 1541 Great Plains trek"
    }
  ],
  "new-laws-1542": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e1/Leyes_Nuevas1.jpg/960px-Leyes_Nuevas1.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/e/e1/Leyes_Nuevas1.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Leyes Nuevas (New Laws of 1542)",
      "caption": "Royal ordinances for the 'Good Treatment and Preservation of the Indians' ending hereditary encomiendas"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Portrait_of_Charles_V%2C_Holy_Roman_Emperor%2C_seated_%281500%E2%80%931558%29%2C_formerly_attributed_to_Titian_%28Alte_Pinakothek%2C_Munich%29.jpg/960px-Portrait_of_Charles_V%2C_Holy_Roman_Emperor%2C_seated_%281500%E2%80%931558%29%2C_formerly_attributed_to_Titian_%28Alte_Pinakothek%2C_Munich%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/6f/Portrait_of_Charles_V%2C_Holy_Roman_Emperor%2C_seated_%281500%E2%80%931558%29%2C_formerly_attributed_to_Titian_%28Alte_Pinakothek%2C_Munich%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "King Charles I / Emperor Charles V (r. 1516–1556)",
      "caption": "Signed the New Laws of November 20, 1542 in Barcelona under pressure from Las Casas"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Fray_Bartolom%C3%A9_de_las_Casas.jpg/960px-Fray_Bartolom%C3%A9_de_las_Casas.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b9/Fray_Bartolom%C3%A9_de_las_Casas.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Bartolomé de las Casas",
      "caption": "Presented firsthand accounts of encomienda atrocities to Charles V's royal council in 1542"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/AntonioMendoza.jpg/960px-AntonioMendoza.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b6/AntonioMendoza.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Viceroy Antonio de Mendoza",
      "caption": "Sponsored Coronado’s expedition and suspended enforcement of key New Laws clauses in New Spain"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/3/39/Nu%C3%B1ez_Vela1.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/39/Nu%C3%B1ez_Vela1.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Viceroy Blasco Núñez Vela",
      "caption": "First Viceroy of Peru, overthrown and killed in 1546 by encomenderos rebelling against the New Laws"
    }
  ],
  "potosi-silver-1545": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Cerro_ricco.jpg/960px-Cerro_ricco.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d1/Cerro_ricco.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Cerro Rico",
      "caption": "mountain in the Andes near the Bolivian city of Potosí"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/15/Vista_de_la_Villa_Imperial_de_Potos%C3%AD.jpg/960px-Vista_de_la_Villa_Imperial_de_Potos%C3%AD.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/1/15/Vista_de_la_Villa_Imperial_de_Potos%C3%AD.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Potosí",
      "caption": "city ​​in Bolivia"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/01/Reyes_Cat%C3%B3licos_8_reales_28829.jpg/960px-Reyes_Cat%C3%B3licos_8_reales_28829.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/0/01/Reyes_Cat%C3%B3licos_8_reales_28829.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Spanish dollar",
      "caption": "former coin of the Spanish Empire"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9c/16th_century_Portuguese_Spanish_trade_routes.png/960px-16th_century_Portuguese_Spanish_trade_routes.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/9/9c/16th_century_Portuguese_Spanish_trade_routes.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Spanish treasure fleet",
      "caption": "convoy system used by the Spanish Empire from 1566 to 1790"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e5/Sevilla_Nuestra_Se%C3%B1ora_de_Atocha_Archivo_General_de_Indias_21-03-2011_11-24-15.jpg/960px-Sevilla_Nuestra_Se%C3%B1ora_de_Atocha_Archivo_General_de_Indias_21-03-2011_11-24-15.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/e/e5/Sevilla_Nuestra_Se%C3%B1ora_de_Atocha_Archivo_General_de_Indias_21-03-2011_11-24-15.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Nuestra Señora de Atocha",
      "caption": "sailing ship"
    }
  ],
  "vilcabamba-1572": [
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/6/68/TupacamaruI.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/68/TupacamaruI.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Túpac Amaru",
      "caption": "4th and last Inca Emperor of the Kingdom of Vilcabamba"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/SAHUARAURA_p108_MANCO_INCA.jpg/960px-SAHUARAURA_p108_MANCO_INCA.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/c/c3/SAHUARAURA_p108_MANCO_INCA.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Manco Inca Yupanqui",
      "caption": "17th Inca Emperor under the crown of Spain and 1st Emperor Inca of the Kingdom of Vilcabamba"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/8/83/Francisco_de_Toledo_Virrey.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/83/Francisco_de_Toledo_Virrey.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Francisco de Toledo",
      "caption": "Viceroy of Peru (1515-1582)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Espiritu_Pampa_Archaeological_site_-_overgrown_house.jpg/960px-Espiritu_Pampa_Archaeological_site_-_overgrown_house.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/d/dd/Espiritu_Pampa_Archaeological_site_-_overgrown_house.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Vilcabamba, Peru",
      "caption": "the capital of the Neo-Inca State"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Lima%2C_Peru%E2%80%A6the_Plaza_de_Armas_de_Lima_by_day_%288444360764%29.jpg/960px-Lima%2C_Peru%E2%80%A6the_Plaza_de_Armas_de_Lima_by_day_%288444360764%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/7/7e/Lima%2C_Peru%E2%80%A6the_Plaza_de_Armas_de_Lima_by_day_%288444360764%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Plaza Mayor, Lima",
      "caption": "cultural heritage site in Peru"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/82/Banner_of_the_Inca_Empire.svg/960px-Banner_of_the_Inca_Empire.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/82/Banner_of_the_Inca_Empire.svg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Neo-Inca State",
      "caption": "1537–1572 rump state of the Inca Empire"
    }
  ],
  "drake-british-1577": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7d/Gheeraerts_Francis_Drake_1591.jpg/960px-Gheeraerts_Francis_Drake_1591.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/7/7d/Gheeraerts_Francis_Drake_1591.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Francis Drake",
      "caption": "English sailor and privateer (c. 1540 – 1596)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0f/Francis-drake-galleon-southwark-london-uk.jpg/960px-Francis-drake-galleon-southwark-london-uk.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/0/0f/Francis-drake-galleon-southwark-london-uk.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Golden Hind",
      "caption": "1577 galleon, flagship of Francis Drake's circumnavigation"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2b/Drake_CA_1590.jpg/960px-Drake_CA_1590.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/2b/Drake_CA_1590.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "New Albion",
      "caption": "historical name of the United States Pacific coast"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/Darnley_stage_3.jpg/960px-Darnley_stage_3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/af/Darnley_stage_3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Elizabeth I",
      "caption": "Queen of England and Ireland from 1558 to 1603 (1533–1603)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Armadaroute.jpg/960px-Armadaroute.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/2e/Armadaroute.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Spanish Armada",
      "caption": "fleet of Spanish ships, intended to attack England in 1588"
    }
  ],
  "onate-acoma-1598": [
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/f/f3/Acoma_New_Mexico_1846_-_1847.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/f/f3/Acoma_New_Mexico_1846_-_1847.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "1599 Acoma massacre",
      "caption": "1599 massacre of Acoma Puebloans by Spanish soldiers"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/29/Acoma_Pueblo_Sky_City_2.jpg/960px-Acoma_Pueblo_Sky_City_2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/29/Acoma_Pueblo_Sky_City_2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Acoma Pueblo",
      "caption": "Native American pueblo in Cibola County, New Mexico, United States"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/Equestrian_statue_of_Juan_de_O%C3%B1ate.jpg/960px-Equestrian_statue_of_Juan_de_O%C3%B1ate.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a4/Equestrian_statue_of_Juan_de_O%C3%B1ate.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Juan de Oñate",
      "caption": "Spanish Conquistador, explorer, and colonial governor"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/8/80/CaminoRealAdentro.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/80/CaminoRealAdentro.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Camino Real de Tierra Adentro",
      "caption": "northernmost of Mexico City‘s four \"royal roads\""
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/80/El_morro_view.JPG/960px-El_morro_view.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/80/El_morro_view.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "El Morro National Monument",
      "caption": "national monument in the United States"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/CSMLMZZAC002.JPG/960px-CSMLMZZAC002.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/8f/CSMLMZZAC002.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Zacatecas (city)",
      "caption": "city in Zacatecas Municipality, Zacatecas State, Mexico"
    }
  ],
  "british-atlantic-1607": [
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/a/a1/British_in_the_Americas.PNG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a1/British_in_the_Americas.PNG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "British colonization of the Americas",
      "caption": "colonization of the Americas by the British Empire"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/5/5f/Jamestownzuniga.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/5f/Jamestownzuniga.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Jamestown",
      "caption": "fort and town established in the Virginia Colony"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/JamestownShips.jpg/960px-JamestownShips.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/38/JamestownShips.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Susan Constant",
      "caption": "Historic ship"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/9/9d/Copyrighted_and_Published_by_A_S_Burbank%2C_The_Mayflower_at_Sea_%28NBY_21340%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/9/9d/Copyrighted_and_Published_by_A_S_Burbank%2C_The_Mayflower_at_Sea_%28NBY_21340%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Mayflower",
      "caption": "sailing ship carrying English and Dutch Pilgrims from England to North America"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/9/9e/Powhatan_john_smith_map.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/9/9e/Powhatan_john_smith_map.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Powhatan (Native American leader)",
      "caption": "Paramount chief of Tsenacommacah (1549-1618)"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/6/66/Appletons%27_Hudson_Henry_-_Half_Moon.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/66/Appletons%27_Hudson_Henry_-_Half_Moon.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Halve Maen & Fort Nassau (Albany, NY, 1609–1614)",
      "caption": "Dutch exploration up the Hudson River leading to the 1614 Fort Nassau trading post in Albany"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/Seven_Years%27_War_Collage.jpg/960px-Seven_Years%27_War_Collage.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/30/Seven_Years%27_War_Collage.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Seven Years' War",
      "caption": "global war among European powers (1756–1763)"
    }
  ],
  "santa-fe-1610": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Palace_of_the_Governors.jpg/960px-Palace_of_the_Governors.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/8d/Palace_of_the_Governors.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Santa Fe, New Mexico",
      "caption": "capital city of the U.S. state of New Mexico and seat of Santa Fe County"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/NewMexicoPalaceSantaFe.jpg/960px-NewMexicoPalaceSantaFe.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/e/ef/NewMexicoPalaceSantaFe.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Palace of the Governors",
      "caption": "building in Santa Fe"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/San_Miguel_Chapel.jpg/960px-San_Miguel_Chapel.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/ab/San_Miguel_Chapel.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "San Miguel Mission",
      "caption": "historic adobe church"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/0/0e/Pecos-pueblo-mission-church.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/0/0e/Pecos-pueblo-mission-church.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Pecos National Historical Park",
      "caption": "National Historical Park in New Mexico, United States"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/f/fd/Salinas_Pueblo_Missions_National_Monument_ruins.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/f/fd/Salinas_Pueblo_Missions_National_Monument_ruins.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Salinas Pueblo Missions National Monument",
      "caption": "National Monument of the United States in New Mexico"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/MtBlancaEast.jpg/960px-MtBlancaEast.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/4/41/MtBlancaEast.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Sangre de Cristo Mountains",
      "caption": "subrange of the Rocky Mountains New Mexico and Colorado in the United States"
    }
  ],
  "pueblo-revolt-1680": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/U.S._Capitol_Po%E2%80%99pay_Statue.jpg/960px-U.S._Capitol_Po%E2%80%99pay_Statue.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/5a/U.S._Capitol_Po%E2%80%99pay_Statue.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Po'pay",
      "caption": "Tewa religious leader"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Taos_Pueblo_2017-05-05.jpg/960px-Taos_Pueblo_2017-05-05.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/4/4f/Taos_Pueblo_2017-05-05.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Taos Pueblo",
      "caption": "ancient Tiwa pueblo in Taos County, New Mexico, United States"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/San_Juan_Bautista_Church_at_Ohkay_Owingeh_Pueblo.JPG/960px-San_Juan_Bautista_Church_at_Ohkay_Owingeh_Pueblo.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/8b/San_Juan_Bautista_Church_at_Ohkay_Owingeh_Pueblo.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Ohkay Owingeh, New Mexico",
      "caption": "census-designated place in Rio Arriba County, New Mexico, United States"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Bandelier_Kiva.jpg/960px-Bandelier_Kiva.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/6/65/Bandelier_Kiva.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Kiva",
      "caption": "room used by Puebloans for religious rituals and political meetings"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/99/3415R_San_Ildefonso_Pueblo_Locator_Map.svg/960px-3415R_San_Ildefonso_Pueblo_Locator_Map.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/9/99/3415R_San_Ildefonso_Pueblo_Locator_Map.svg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "San Ildefonso Pueblo, New Mexico",
      "caption": "federally recognized Native American Nation"
    }
  ],
  "french-mississippi-1682": [
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/c/c5/Cavelier_de_la_salle.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/c/c5/Cavelier_de_la_salle.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "René-Robert Cavelier, Sieur de La Salle",
      "caption": "17th-century French explorer and fur trader in North America"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Bullock_Museum_La_Belle_Reconstruction_Side_2016.jpg/960px-Bullock_Museum_La_Belle_Reconstruction_Side_2016.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/8f/Bullock_Museum_La_Belle_Reconstruction_Side_2016.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "La Belle (ship)",
      "caption": "ship"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Pere_Marquette_close-up.jpg/960px-Pere_Marquette_close-up.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/59/Pere_Marquette_close-up.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Jacques Marquette",
      "caption": "French Jesuit and explorer (1637–1675)"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/a/ac/Jean-Baptiste_Le_Moyne%2C_Sieur_de_Bienville.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/ac/Jean-Baptiste_Le_Moyne%2C_Sieur_de_Bienville.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Jean-Baptiste Le Moyne de Bienville",
      "caption": "French-Canadian colonizer, governor of Louisiana, brother of Pierre Le Moyne d'Iberville"
    }
  ],
  "alta-california-1769": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/SpanishMissionsinCA.png/960px-SpanishMissionsinCA.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/3d/SpanishMissionsinCA.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Spanish missions in California",
      "caption": "18th to 19th-century Catholic religious outposts in California"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Engraving_of_Jun%C3%ADpero_Serra_%281787%29_%28cropped%29.jpg/960px-Engraving_of_Jun%C3%ADpero_Serra_%281787%29_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/0/07/Engraving_of_Jun%C3%ADpero_Serra_%281787%29_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Junípero Serra",
      "caption": "Christian missionary"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/2/21/Retrat_Gaspar_de_Portol%C3%A0_%28Lleida%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/21/Retrat_Gaspar_de_Portol%C3%A0_%28Lleida%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Gaspar de Portolá",
      "caption": "explorer and soldier in New Spain"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/16_21_0440_carmel_mission_%28cropped%29_%28cropped%29.jpg/960px-16_21_0440_carmel_mission_%28cropped%29_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/d/dd/16_21_0440_carmel_mission_%28cropped%29_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Mission San Carlos Borromeo de Carmelo",
      "caption": "Spanish mission in Carmel Valley, California"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Mission_San_Diego_de_Alcal%C3%A1_-_church.jpg/960px-Mission_San_Diego_de_Alcal%C3%A1_-_church.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a0/Mission_San_Diego_de_Alcal%C3%A1_-_church.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Mission San Diego de Alcalá",
      "caption": "Spanish mission in San Diego, California"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/e/ef/Aerial_view_-_Presidio-whole.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/e/ef/Aerial_view_-_Presidio-whole.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Presidio of San Francisco",
      "caption": "place in California listed on National Register of Historic Places"
    }
  ],
  "humboldt-voyage-1799": [
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/3/36/Stieler%2C_Joseph_Karl_-_Alexander_von_Humboldt_-_1843.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/3/36/Stieler%2C_Joseph_Karl_-_Alexander_von_Humboldt_-_1843.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Alexander von Humboldt",
      "caption": "Prussian geographer, naturalist and explorer (1769–1859)"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/5/5a/Bonpland_Aim%C3%A9_1773-1858.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/5a/Bonpland_Aim%C3%A9_1773-1858.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Aimé Bonpland",
      "caption": "French physician, botanist and explorer (1773-1858)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/be/Chimborazo%2C_aspecto_norte%2C_Ecuador._%2826354503702%29.jpg/960px-Chimborazo%2C_aspecto_norte%2C_Ecuador._%2826354503702%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/b/be/Chimborazo%2C_aspecto_norte%2C_Ecuador._%2826354503702%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Chimborazo",
      "caption": "volcano and highest mountain in Ecuador"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/Canal_do_Cassiquiare.jpg/960px-Canal_do_Cassiquiare.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/c/c9/Canal_do_Cassiquiare.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Casiquiare canal",
      "caption": "river in Venezuela"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/a/af/Humboldt_current.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/af/Humboldt_current.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Humboldt Current",
      "caption": "cold, low-salinity eastern boundary current that flows north along the western coast of South America from southern Chile to northern Peru"
    }
  ],
  "louisiana-purchase-1803": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Louisiana_Purchase.png/960px-Louisiana_Purchase.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/57/Louisiana_Purchase.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Louisiana Purchase",
      "caption": "1803 acquisition by the U.S. of France's claim to the territory of Louisiana"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/Incendie_de_la_Plaine_du_Cap._Massacre_des_Blancs_par_les_esclaves_noirs_r%C3%A9volt%C3%A9s._France_militaire._Martinet_et_Masson.jpg/960px-Incendie_de_la_Plaine_du_Cap._Massacre_des_Blancs_par_les_esclaves_noirs_r%C3%A9volt%C3%A9s._France_militaire._Martinet_et_Masson.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/4/44/Incendie_de_la_Plaine_du_Cap._Massacre_des_Blancs_par_les_esclaves_noirs_r%C3%A9volt%C3%A9s._France_militaire._Martinet_et_Masson.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Haitian Revolution",
      "caption": "1791 slave revolt in the French colony of Saint-Domingue"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/2/23/Toussaint_Louverture_-_Girardin.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/2/23/Toussaint_Louverture_-_Girardin.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Toussaint Louverture",
      "caption": "Haitian national hero (1743–1803)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/Jacques-Louis_David_-_The_Emperor_Napoleon_in_His_Study_at_the_Tuileries_-_Google_Art_Project.jpg/960px-Jacques-Louis_David_-_The_Emperor_Napoleon_in_His_Study_at_the_Tuileries_-_Google_Art_Project.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/50/Jacques-Louis_David_-_The_Emperor_Napoleon_in_His_Study_at_the_Tuileries_-_Google_Art_Project.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Napoleon",
      "caption": "French military leader, French Emperor 1804–1814 and again in 1815 (1769–1821)"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/8/85/Lewis_and_Clark.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/85/Lewis_and_Clark.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Lewis and Clark Expedition",
      "caption": "American overland expedition to the Pacific coast"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Detail_Lewis_%26_Clark_at_Three_Forks.jpg/960px-Detail_Lewis_%26_Clark_at_Three_Forks.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/f/fd/Detail_Lewis_%26_Clark_at_Three_Forks.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Sacagawea",
      "caption": "Native American woman & companion to Lewis and Clark at age 16"
    }
  ],
  "independence-1810": [
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/e/e5/Congreso_de_C%C3%BAcuta.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/e/e5/Congreso_de_C%C3%BAcuta.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Spanish American wars of independence",
      "caption": "1808–1833 armed conflicts in the Americas between Spain and independence movements"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Sim%C3%B3n_Bol%C3%ADvar._Toro_Moreno%2C_Luis._1922%2C_Legislative_Palace%2C_La_Paz.png/960px-Sim%C3%B3n_Bol%C3%ADvar._Toro_Moreno%2C_Luis._1922%2C_Legislative_Palace%2C_La_Paz.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/8/87/Sim%C3%B3n_Bol%C3%ADvar._Toro_Moreno%2C_Luis._1922%2C_Legislative_Palace%2C_La_Paz.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Simón Bolívar",
      "caption": "Venezuelan statesman and military officer (1783–1830)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Jos%C3%A9_de_San_Mart%C3%ADn_%28retrato%2C_c.1828%29.jpg/960px-Jos%C3%A9_de_San_Mart%C3%ADn_%28retrato%2C_c.1828%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d1/Jos%C3%A9_de_San_Mart%C3%ADn_%28retrato%2C_c.1828%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "José de San Martín",
      "caption": "Argentine general and independence leader (1778–1850)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ad/General%C3%ADsimo_Miguel_Hidalgo_y_Costilla.png/960px-General%C3%ADsimo_Miguel_Hidalgo_y_Costilla.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/ad/General%C3%ADsimo_Miguel_Hidalgo_y_Costilla.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Miguel Hidalgo y Costilla",
      "caption": "Catholic priest, leader of the Mexican War of Independence"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/df/Batalla_de_Ayacucho_by_Mart%C3%ADn_Tovar_y_Tovar_%281827_-_1902%29.jpg/960px-Batalla_de_Ayacucho_by_Mart%C3%ADn_Tovar_y_Tovar_%281827_-_1902%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/d/df/Batalla_de_Ayacucho_by_Mart%C3%ADn_Tovar_y_Tovar_%281827_-_1902%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Battle of Ayacucho",
      "caption": "1824 battle of the Peruvian War of Independence"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/0/04/Lord_Cochrane%2C_by_James_Ramsay.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/0/04/Lord_Cochrane%2C_by_James_Ramsay.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Thomas Cochrane, 10th Earl of Dundonald",
      "caption": "British Royal Navy admiral (1775-1860)"
    }
  ],
  "trail-of-tears-1830": [
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/e/ed/TrailofTearsMemorial-3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/e/ed/TrailofTearsMemorial-3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Trail of Tears",
      "caption": "forced displacement of Five Civilized Tribes"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/0/06/John_Ross_of_the_Cherokee.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/0/06/John_Ross_of_the_Cherokee.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "John Ross (Cherokee chief)",
      "caption": "1st principal chief of the Cherokee Nation (1790–1866)"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/9/96/Adams_onis_map.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/9/96/Adams_onis_map.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Adams–Onís Treaty",
      "caption": "Treaty between the United States and Spain, ceding Florida to the U.S. (1819)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/03/George_Catlin_-_Os-ce-o-l%C3%A1%2C_The_Black_Drink%2C_a_Warrior_of_Great_Distinction_-_1985.66.301_-_Smithsonian_American_Art_Museum.jpg/960px-George_Catlin_-_Os-ce-o-l%C3%A1%2C_The_Black_Drink%2C_a_Warrior_of_Great_Distinction_-_1985.66.301_-_Smithsonian_American_Art_Museum.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/0/03/George_Catlin_-_Os-ce-o-l%C3%A1%2C_The_Black_Drink%2C_a_Warrior_of_Great_Distinction_-_1985.66.301_-_Smithsonian_American_Art_Museum.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Osceola",
      "caption": "Billy Powell, leader of the Seminole in Florida (1804-1838)"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/48/Choctaw-Nation.png/960px-Choctaw-Nation.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/4/48/Choctaw-Nation.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Choctaw Trail of Tears",
      "caption": "attempted 1830s removal of Choctaw from present-day Alabama, Arkansas, Mississippi, and Louisiana"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Great_Seal_of_the_United_States_%28obverse%29.svg/960px-Great_Seal_of_the_United_States_%28obverse%29.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/5/5c/Great_Seal_of_the_United_States_%28obverse%29.svg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Indian Removal Act",
      "caption": "law signed on May 28, 1830 by President Andrew Jackson"
    }
  ],
  "german-migration-1844": [
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/0/09/Carl_zu_solms.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/0/09/Carl_zu_solms.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Prince Carl of Solms-Braunfels",
      "caption": "German prince and Commissioner-General of the Adelsverein in Texas (1812–1875)"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/c/c7/John_O._Meusebach.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/c/c7/John_O._Meusebach.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "John O. Meusebach",
      "caption": "German pioneer and architect of the 1847 Meusebach–Comanche Treaty (1812–1897)"
    },
    {
      "url": "https://upload.wikimedia.org/wikipedia/commons/c/cc/Schurz_1860.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/c/cc/Schurz_1860.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Forty-eighters (Carl Schurz)",
      "caption": "German democratic revolutionaries of 1848 who emigrated to the United States"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Comanche_Indian_Treaty_historical_marker.jpg/960px-Comanche_Indian_Treaty_historical_marker.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/d/dd/Comanche_Indian_Treaty_historical_marker.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Meusebach–Comanche Treaty",
      "caption": "1847 peace accord between German settlers and the Penateka Comanche"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/Gadsden_Purchase_Cities.svg/960px-Gadsden_Purchase_Cities.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/9/94/Gadsden_Purchase_Cities.svg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Gadsden Purchase",
      "caption": "1853 southern borderland purchase from Mexico by the United States"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f9/Adelsverein_Logo_1845.png/960px-Adelsverein_Logo_1845.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/f/f9/Adelsverein_Logo_1845.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
      "title": "Mainzer Adelsverein Seal (1845)",
      "caption": "Seal of the Society for the Protection of German Immigrants in Texas"
    }
  ],
  "apollo-11-moon-1969": [
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/A_Man_on_the_Moon%2C_AS11-40-5903_%28cropped%29.jpg/330px-A_Man_on_the_Moon%2C_AS11-40-5903_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/A_Man_on_the_Moon%2C_AS11-40-5903_%28cropped%29.jpg/3840px-A_Man_on_the_Moon%2C_AS11-40-5903_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Buzz Aldrin at Tranquility Base (July 20, 1969)",
      "caption": "Photographed by Neil Armstrong—with Armstrong and Lunar Module Eagle reflected in Aldrin’s gold visor"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Apollo_11_Launch_-_GPN-2000-000630.jpg/330px-Apollo_11_Launch_-_GPN-2000-000630.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/1/16/Apollo_11_Launch_-_GPN-2000-000630.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Saturn V Liftoff — Pad 39A (July 16, 1969)",
      "caption": "Five F-1 engines generate 7.5 million pounds of thrust lifting Apollo 11 from Kennedy Space Center"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cf/Aldrin_Looks_Back_at_Tranquility_Base_-_GPN-2000-001102.jpg/330px-Aldrin_Looks_Back_at_Tranquility_Base_-_GPN-2000-001102.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cf/Aldrin_Looks_Back_at_Tranquility_Base_-_GPN-2000-001102.jpg/3840px-Aldrin_Looks_Back_at_Tranquility_Base_-_GPN-2000-001102.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "title": "Tranquility Base & Lunar Module Eagle",
      "caption": "View across Mare Tranquillitatis showing Eagle, scientific instruments, and astronaut bootprints"
    },
    {
      "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a8/NASA-Apollo8-Dec24-Earthrise.jpg/330px-NASA-Apollo8-Dec24-Earthrise.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
      "highResUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a8/NASA-Apollo8-Dec24-Earthrise.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled",
      "title": "Earthrise from Lunar Orbit (Apollo 8, 1968)",
      "caption": "Bill Anders’ iconic photograph of Earth rising above the barren lunar horizon seven months before Apollo 11"
    }
  ]
};

export const CHAPTER_GALLERIES: Record<string, ArchivalImage[]> = {
  ...LEGACY_CHAPTER_GALLERIES,
  ...WORLD_CHAPTER_GALLERIES,
  ...IBERIAN_CHAPTER_GALLERIES,
  ...MODERN_CHAPTER_GALLERIES,
  ...WORLD_EXPANSION_GALLERIES,
  ...FOCUS_EXPANSION_GALLERIES,
  ...PREHISTORY_CHAPTER_GALLERIES,
  ...LEVANT_CHAPTER_GALLERIES,
};

export function getChapterGallery(eventId: string): ArchivalImage[] {
  return CHAPTER_GALLERIES[eventId] ?? [];
}
