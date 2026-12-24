/**
 * Automatic Wikipedia linking for any paragraph in the Atlas.
 *
 *   <WikiRichText
 *     text={event.narrative}
 *     onOpenWikiSlug={(slug, title) => setWikiSlug(slug)}
 *     glossaryTerms={HISTORICAL_GLOSSARY}   // optional
 *   />
 *
 * Links are real anchors: a plain click calls `onOpenWikiSlug`, and Ctrl-click,
 * Cmd-click, or middle-click opens the article on Wikipedia in a new tab.
 */
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';

export interface WikiEntityLink {
  phrase: string;
  slug: string;
}

export interface WikiGlossaryTerm {
  term: string;
  definition: string;
}

/**
 * Curated [phrase, canonical English Wikipedia title] pairs. Matching is
 * case-sensitive and prefers the longest phrase, so "Franz Ferdinand" wins over
 * "Ferdinand" and the common noun "transformer" stays unlinked.
 */
const ENTITY_PAIRS: [phrase: string, slug: string][] = [
  // ---- Human origins, archaic hominins & ancient DNA ----
  ['Homo sapiens', 'Human'],
  ['Neanderthals', 'Neanderthal'],
  ['Neanderthal', 'Neanderthal'],
  ['Denisovans', 'Denisovan'],
  ['Denisovan', 'Denisovan'],
  ['Homo erectus', 'Homo_erectus'],
  ['Homo floresiensis', 'Homo_floresiensis'],
  ['Homo luzonensis', 'Homo_luzonensis'],
  ['Homo naledi', 'Homo_naledi'],
  ['Homo heidelbergensis', 'Homo_heidelbergensis'],
  ['Homo antecessor', 'Homo_antecessor'],
  ['Homo longi', 'Denisovan'],
  ['Out of Africa', 'Recent_African_origin_of_modern_humans'],
  ['Jebel Irhoud', 'Jebel_Irhoud'],
  ['Omo Kibish', 'Omo_remains'],
  ['Sima de los Huesos', 'Sima_de_los_Huesos_hominins'],
  ['Atapuerca', 'Archaeological_site_of_Atapuerca'],
  ['El Sidrón', 'Sidrón_Cave'],
  ['Gorham’s Cave', "Gorham's_Cave"],
  ['Vindija Cave', 'Vindija_Cave'],
  ['Shanidar', 'Shanidar_Cave'],
  ['Denisova Cave', 'Denisova_Cave'],
  ['Baishiya Karst Cave', 'Baishiya_Karst_Cave'],
  ['Mal’ta', "Mal'ta–Buret'_culture"],
  ['Ancient North Eurasians', 'Ancient_North_Eurasian'],
  ['Ancient North Eurasian', 'Ancient_North_Eurasian'],
  ['Western Hunter-Gatherers', 'Western_hunter-gatherer'],
  ['Cheddar Man', 'Cheddar_Man'],
  ['Cro-Magnon', 'Cro-Magnon'],
  ['Lascaux', 'Lascaux'],
  ['Altamira', 'Cave_of_Altamira'],
  ['Göbekli Tepe', 'Göbekli_Tepe'],
  ['Çatalhöyük', 'Çatalhöyük'],
  ['Yamnaya', 'Yamnaya_culture'],
  ['Bell Beaker', 'Bell_Beaker_culture'],
  ['Corded Ware', 'Corded_Ware_culture'],
  ['Pontic–Caspian steppe', 'Pontic–Caspian_steppe'],
  ['Beringia', 'Beringia'],
  ['Bering Land Bridge', 'Beringia'],
  ['Clovis', 'Clovis_culture'],
  ['Monte Verde', 'Monte_Verde'],
  ['White Sands', 'White_Sands_National_Park'],
  ['Sahul', 'Sahul'],
  ['Sunda', 'Sundaland'],
  ['Sunda Strait', 'Sunda_Strait'],
  ['Wallacea', 'Wallacea'],
  ['Lapita', 'Lapita_culture'],
  ['Austronesian', 'Austronesian_peoples'],
  ['Polynesians', 'Polynesians'],
  ['Polynesian', 'Polynesians'],
  ['Rapa Nui', 'Easter_Island'],
  ['Bantu expansion', 'Bantu_expansion'],
  ['Bantu Expansion', 'Bantu_expansion'],
  ['Khoisan', 'Khoisan'],
  ['Mitochondrial Eve', 'Mitochondrial_Eve'],
  ['mtDNA', 'Mitochondrial_DNA'],
  ['mitochondrial DNA', 'Mitochondrial_DNA'],
  ['Y chromosome', 'Y_chromosome'],
  ['Y-DNA', 'Human_Y-chromosome_DNA_haplogroup'],
  ['Mestizo', 'Mestizo'],
  ['mestizo', 'Mestizo'],
  ['mestizos', 'Mestizo'],

  // ---- Early hominins, stone tools & prehistoric sites ----
  ['Australopithecus afarensis', 'Australopithecus_afarensis'],
  ['Australopithecus', 'Australopithecus'],
  ['Homo habilis', 'Homo_habilis'],
  ['Lomekwi', 'Lomekwi'],
  ['Laetoli', 'Laetoli'],
  ['Oldowan', 'Oldowan'],
  ['Acheulean', 'Acheulean'],
  ['Levallois', 'Levallois_technique'],
  ['Mousterian', 'Mousterian'],
  ['Olduvai Gorge', 'Olduvai_Gorge'],
  ['Olduvai', 'Olduvai_Gorge'],
  ['Wonderwerk Cave', 'Wonderwerk_Cave'],
  ['Kalambo Falls', 'Kalambo_Falls'],
  ['Schöningen', 'Schöningen_spears'],
  ['Blombos Cave', 'Blombos_Cave'],
  ['Chauvet', 'Chauvet_Cave'],
  ['Natufians', 'Natufian_culture'],
  ['Natufian', 'Natufian_culture'],
  ['Younger Dryas', 'Younger_Dryas'],
  ['Trypillia', 'Cucuteni–Trypillia_culture'],
  ['Varna', 'Varna_Necropolis'],
  ['Ötzi', 'Ötzi'],
  ['Newgrange', 'Newgrange'],
  ['Stonehenge', 'Stonehenge'],
  ['Carnac', 'Carnac_stones'],
  ['Nebra Sky Disc', 'Nebra_sky_disc'],
  ['Nebra sky disc', 'Nebra_sky_disc'],
  ['Uluburun shipwreck', 'Uluburun_shipwreck'],
  ['Uluburun', 'Uluburun_shipwreck'],

  // ---- Writing systems & decipherment ----
  ['Cuneiform', 'Cuneiform'],
  ['cuneiform', 'Cuneiform'],
  ['Egyptian hieroglyphs', 'Egyptian_hieroglyphs'],
  ['Hieroglyphs', 'Egyptian_hieroglyphs'],
  ['hieroglyphs', 'Egyptian_hieroglyphs'],
  ['Cretan hieroglyphs', 'Cretan_hieroglyphs'],
  ['Maya hieroglyphs', 'Maya_script'],
  ['Maya glyphs', 'Maya_script'],
  ['Maya script', 'Maya_script'],
  ['hieratic', 'Hieratic'],
  ['Demotic', 'Demotic_Egyptian_script'],
  ['Proto-Sinaitic script', 'Proto-Sinaitic_script'],
  ['Proto-Sinaitic', 'Proto-Sinaitic_script'],
  ['Serabit el-Khadem', 'Serabit_el-Khadim'],
  ['Serabit el-Khadim', 'Serabit_el-Khadim'],
  ['Phoenician alphabet', 'Phoenician_alphabet'],
  ['Phoenician script', 'Phoenician_alphabet'],
  ['Greek alphabet', 'Greek_alphabet'],
  ['Aramaic alphabet', 'Aramaic_alphabet'],
  ['Ugaritic alphabet', 'Ugaritic_alphabet'],
  ['Brahmi', 'Brahmi_script'],
  ['Oracle bone script', 'Oracle_bone_script'],
  ['oracle bone script', 'Oracle_bone_script'],
  ['Oracle bones', 'Oracle_bone'],
  ['oracle bones', 'Oracle_bone'],
  ['Zapotec script', 'Zapotec_script'],
  ['Cascajal Block', 'Cascajal_Block'],
  ['quipus', 'Quipu'],
  ['Linear A', 'Linear_A'],
  ['Linear B', 'Linear_B'],
  ['Phaistos Disc', 'Phaistos_Disc'],
  ['Proto-Elamite', 'Proto-Elamite_script'],
  ['Indus script', 'Indus_script'],
  ['Rosetta Stone', 'Rosetta_Stone'],
  ['Behistun Inscription', 'Behistun_inscription'],
  ['Behistun', 'Behistun_inscription'],
  ['Champollion', 'Jean-François_Champollion'],
  ['Michael Ventris', 'Michael_Ventris'],
  ['Alice Kober', 'Alice_Kober'],
  ['Knorozov', 'Yuri_Knorozov'],
  ['Knorosov', 'Yuri_Knorozov'],
  ['Enheduanna', 'Enheduanna'],
  ['Epic of Gilgamesh', 'Epic_of_Gilgamesh'],

  // ---- Ancient world ----
  ['Mesopotamia', 'Mesopotamia'],
  ['Sumerians', 'Sumer'],
  ['Sumer', 'Sumer'],
  ['Uruk', 'Uruk'],
  ['Babylon', 'Babylon'],
  ['Hammurabi', 'Hammurabi'],
  ['Assyria', 'Assyria'],
  ['Ancient Egypt', 'Ancient_Egypt'],
  ['Great Pyramid', 'Great_Pyramid_of_Giza'],
  ['Giza', 'Giza_pyramid_complex'],
  ['Tutankhamun', 'Tutankhamun'],
  ['Ramesses II', 'Ramesses_II'],
  ['Cleopatra', 'Cleopatra'],
  ['Nubia', 'Nubia'],
  ['Kingdom of Kush', 'Kingdom_of_Kush'],
  ['Indus Valley', 'Indus_Valley_Civilisation'],
  ['Mohenjo-daro', 'Mohenjo-daro'],
  ['Shang dynasty', 'Shang_dynasty'],
  ['Qin Shi Huang', 'Qin_Shi_Huang'],
  ['Great Wall', 'Great_Wall_of_China'],
  ['Han dynasty', 'Han_dynasty'],
  ['Confucius', 'Confucius'],
  ['Buddhism', 'Buddhism'],
  ['Ashoka', 'Ashoka'],
  ['Phoenicians', 'Phoenicia'],
  ['Phoenician', 'Phoenicia'],
  ['Carthage', 'Carthage'],
  ['Hannibal', 'Hannibal'],
  ['Minoan', 'Minoan_civilization'],
  ['Mycenaean', 'Mycenaean_Greece'],
  ['Athens', 'Classical_Athens'],
  ['Sparta', 'Sparta'],
  ['Alexander the Great', 'Alexander_the_Great'],
  ['Alexandria', 'Alexandria'],
  ['Achaemenid', 'Achaemenid_Empire'],
  ['Persepolis', 'Persepolis'],
  ['Silk Road', 'Silk_Road'],
  ['Roman Republic', 'Roman_Republic'],
  ['Roman Empire', 'Roman_Empire'],
  ['Hispania', 'Hispania'],
  ['Hispano-Roman', 'Hispania'],
  ['Lusitania', 'Lusitania'],
  ['Celtiberians', 'Celtiberians'],
  ['Celtiberian', 'Celtiberians'],
  ['Numantia', 'Numantia'],
  ['Julius Caesar', 'Julius_Caesar'],
  ['Augustus', 'Augustus'],
  ['Trajan', 'Trajan'],
  ['Hadrian', 'Hadrian'],
  ['Hadrian’s Wall', "Hadrian's_Wall"],
  ['Seneca the Younger', 'Seneca_the_Younger'],
  ['Pompeii', 'Pompeii'],
  ['Constantinople', 'Constantinople'],
  ['Teotihuacan', 'Teotihuacan'],
  ['Teotihuacán', 'Teotihuacan'],
  ['Olmecs', 'Olmecs'],
  ['Olmec', 'Olmecs'],
  ['Zapotec', 'Zapotec_civilization'],
  ['Chavín', 'Chavín_culture'],
  ['Nazca', 'Nazca_culture'],
  ['Moche', 'Moche_culture'],
  ['Tiwanaku', 'Tiwanaku'],
  ['Caral', 'Caral'],

  // ---- Medieval world ----
  ['Visigoths', 'Visigoths'],
  ['Visigothic', 'Visigothic_Kingdom'],
  ['Suebi', 'Suebi'],
  ['Vandals', 'Vandals'],
  ['Byzantine Empire', 'Byzantine_Empire'],
  ['Byzantine', 'Byzantine_Empire'],
  ['Umayyad', 'Umayyad_Caliphate'],
  ['Abbasid', 'Abbasid_Caliphate'],
  ['Al-Andalus', 'Al-Andalus'],
  ['al-Andalus', 'Al-Andalus'],
  ['Caliphate of Córdoba', 'Umayyad_state_of_Córdoba'],
  ['Almohad', 'Almohad_Caliphate'],
  ['Almoravid', 'Almoravid_dynasty'],
  ['Amazigh', 'Berbers'],
  ['Berbers', 'Berbers'],
  ['Berber', 'Berbers'],
  ['Moriscos', 'Morisco'],
  ['Reconquista', 'Reconquista'],
  ['Alhambra', 'Alhambra'],
  ['Granada War', 'Granada_War'],
  ['Emirate of Granada', 'Emirate_of_Granada'],
  ['El Cid', 'El_Cid'],
  ['Sephardic', 'Sephardic_Jews'],
  ['Sephardim', 'Sephardic_Jews'],
  ['Conversos', 'Converso'],
  ['conversos', 'Converso'],
  ['Alhambra Decree', 'Alhambra_Decree'],
  ['Spanish Inquisition', 'Spanish_Inquisition'],
  ['Charlemagne', 'Charlemagne'],
  ['Vikings', 'Vikings'],
  ['Viking', 'Vikings'],
  ['Leif Erikson', 'Leif_Erikson'],
  ['Vinland', 'Vinland'],
  ['L’Anse aux Meadows', "L'Anse_aux_Meadows"],
  ['Crusades', 'Crusades'],
  ['Saladin', 'Saladin'],
  ['Magna Carta', 'Magna_Carta'],
  ['Genghis Khan', 'Genghis_Khan'],
  ['Kublai Khan', 'Kublai_Khan'],
  ['Mongol Empire', 'Mongol_Empire'],
  ['Mongols', 'Mongols'],
  ['Marco Polo', 'Marco_Polo'],
  ['Ibn Battuta', 'Ibn_Battuta'],
  ['Mansa Musa', 'Mansa_Musa'],
  ['Mali Empire', 'Mali_Empire'],
  ['Timbuktu', 'Timbuktu'],
  ['Great Zimbabwe', 'Great_Zimbabwe'],
  ['Song dynasty', 'Song_dynasty'],
  ['Ming dynasty', 'Ming_dynasty'],
  ['Zheng He', 'Zheng_He'],
  ['Black Death', 'Black_Death'],
  ['Ottoman Empire', 'Ottoman_Empire'],
  ['Ottomans', 'Ottoman_Empire'],
  ['Mehmed II', 'Mehmed_II'],
  ['Johannes Gutenberg', 'Johannes_Gutenberg'],
  ['Gutenberg', 'Johannes_Gutenberg'],
  ['Leonardo da Vinci', 'Leonardo_da_Vinci'],
  ['Michelangelo', 'Michelangelo'],
  ['Renaissance', 'Renaissance'],
  ['Martin Luther', 'Martin_Luther'],
  ['Cahokia', 'Cahokia'],
  ['Angkor Wat', 'Angkor_Wat'],
  ['gunpowder', 'Gunpowder'],

  // ---- Iberian exploration, Portugal & Brazil ----
  ['Catholic Monarchs', 'Catholic_Monarchs_of_Spain'],
  ['Ferdinand II', 'Ferdinand_II_of_Aragon'],
  ['Ferdinand', 'Ferdinand_II_of_Aragon'],
  ['Isabella I', 'Isabella_I_of_Castile'],
  ['Isabella', 'Isabella_I_of_Castile'],
  ['Ferdinand III', 'Ferdinand_III_of_Castile'],
  ['Ferdinand VII', 'Ferdinand_VII'],
  ['Isabella II', 'Isabella_II'],
  ['Christopher Columbus', 'Christopher_Columbus'],
  ['Columbus', 'Christopher_Columbus'],
  ['Columbus, New Mexico', 'Columbus,_New_Mexico'],
  ['Santa María', 'Santa_María_(ship)'],
  ['Niña', 'Niña_(ship)'],
  ['Pinta', 'Pinta_(ship)'],
  ['caravel', 'Caravel'],
  ['caravels', 'Caravel'],
  ['galleon', 'Galleon'],
  ['galleons', 'Galleon'],
  ['Guanches', 'Guanches'],
  ['Canary Islands', 'Canary_Islands'],
  ['Henry the Navigator', 'Prince_Henry_the_Navigator'],
  ['Bartolomeu Dias', 'Bartolomeu_Dias'],
  ['Cape of Good Hope', 'Cape_of_Good_Hope'],
  ['Vasco da Gama', 'Vasco_da_Gama'],
  ['Pedro Álvares Cabral', 'Pedro_Álvares_Cabral'],
  ['Cabral', 'Pedro_Álvares_Cabral'],
  ['Amílcar Cabral', 'Amílcar_Cabral'],
  ['Afonso de Albuquerque', 'Afonso_de_Albuquerque'],
  ['Estado da Índia', 'Portuguese_India'],
  ['Elmina', 'Elmina_Castle'],
  ['Kingdom of Kongo', 'Kingdom_of_Kongo'],
  ['Portuguese Empire', 'Portuguese_Empire'],
  ['Colonial Brazil', 'Colonial_Brazil'],
  ['Tupi', 'Tupi_people'],
  ['bandeirantes', 'Bandeirantes'],
  ['Quilombo dos Palmares', 'Palmares_(quilombo)'],
  ['Palmares', 'Palmares_(quilombo)'],
  ['Zumbi', 'Zumbi'],
  ['Ouro Preto', 'Ouro_Preto'],
  ['Tiradentes', 'Tiradentes'],
  ['Marquis of Pombal', 'Sebastião_José_de_Carvalho_e_Melo,_1st_Marquis_of_Pombal'],
  ['Pedro I', 'Pedro_I_of_Brazil'],
  ['Pedro II', 'Pedro_II_of_Brazil'],
  ['Treaty of Tordesillas', 'Treaty_of_Tordesillas'],
  ['Tordesillas', 'Treaty_of_Tordesillas'],
  ['Treaty of Zaragoza', 'Treaty_of_Zaragoza'],
  ['Iberian Union', 'Iberian_Union'],
  ['Amerigo Vespucci', 'Amerigo_Vespucci'],
  ['Ferdinand Magellan', 'Ferdinand_Magellan'],
  ['Magellan', 'Ferdinand_Magellan'],
  ['Juan Sebastián Elcano', 'Juan_Sebastián_Elcano'],
  ['Strait of Magellan', 'Strait_of_Magellan'],

  // ---- Spanish Americas ----
  ['Taíno', 'Taíno'],
  ['Taínos', 'Taíno'],
  ['Hispaniola', 'Hispaniola'],
  ['Anacaona', 'Anacaona'],
  ['Hatuey', 'Hatuey'],
  ['Enriquillo', 'Enriquillo'],
  ['Santo Domingo', 'Santo_Domingo'],
  ['Antonio de Montesinos', 'Antonio_de_Montesinos'],
  ['Bartolomé de las Casas', 'Bartolomé_de_las_Casas'],
  ['Las Casas', 'Bartolomé_de_las_Casas'],
  ['Laws of Burgos', 'Laws_of_Burgos'],
  ['New Laws', 'New_Laws'],
  ['encomienda', 'Encomienda'],
  ['repartimiento', 'Repartimiento'],
  ['Vasco Núñez de Balboa', 'Vasco_Núñez_de_Balboa'],
  ['Juan Ponce de León', 'Juan_Ponce_de_León'],
  ['Hernán Cortés', 'Hernán_Cortés'],
  ['Cortés', 'Hernán_Cortés'],
  ['Malintzin', 'La_Malinche'],
  ['La Malinche', 'La_Malinche'],
  ['Moctezuma II', 'Moctezuma_II'],
  ['Moctezuma', 'Moctezuma_II'],
  ['Cuauhtémoc', 'Cuauhtémoc'],
  ['Tenochtitlan', 'Tenochtitlan'],
  ['Tlatelolco', 'Tlatelolco_(altepetl)'],
  ['Tlaxcalans', 'Tlaxcaltec'],
  ['Tlaxcala', 'Tlaxcala_(Nahua_state)'],
  ['Aztec Empire', 'Aztec_Empire'],
  ['Aztecs', 'Aztecs'],
  ['Aztec', 'Aztecs'],
  ['Mexica', 'Mexica'],
  ['Nahuatl', 'Nahuatl'],
  ['Nahua', 'Nahuas'],
  ['Florentine Codex', 'Florentine_Codex'],
  ['Maya', 'Maya_civilization'],
  ['chinampas', 'Chinampa'],
  ['chinampa', 'Chinampa'],
  ['New Spain', 'New_Spain'],
  ['Francisco Pizarro', 'Francisco_Pizarro'],
  ['Hernando Pizarro', 'Hernando_Pizarro'],
  ['Gonzalo Pizarro', 'Gonzalo_Pizarro'],
  ['Pizarro', 'Francisco_Pizarro'],
  ['Atahualpa', 'Atahualpa'],
  ['Huáscar', 'Huáscar'],
  ['Pachacuti', 'Pachacuti'],
  ['Manco Inca', 'Manco_Inca_Yupanqui'],
  ['Cusco', 'Cusco'],
  ['Cuzco', 'Cusco'],
  ['Tawantinsuyu', 'Inca_Empire'],
  ['Inca Empire', 'Inca_Empire'],
  ['Inca Civil War', 'Inca_Civil_War'],
  ['Inca Garcilaso de la Vega', 'Inca_Garcilaso_de_la_Vega'],
  ['Inca Garcilaso', 'Inca_Garcilaso_de_la_Vega'],
  ['Aztec Triple Alliance', 'Aztec_Empire'],
  ['Qhapaq Ñan', 'Inca_road_system'],
  ['Incas', 'Inca_Empire'],
  ['Inca', 'Inca_Empire'],
  ['Quechua', 'Quechua_people'],
  ['Aymara', 'Aymara_people'],
  ['Mapuche', 'Mapuche'],
  ['Guaraní', 'Guaraní_people'],
  ['Muisca', 'Muisca'],
  ['Machu Picchu', 'Machu_Picchu'],
  ['quipu', 'Quipu'],
  ['Potosí', 'Potosí'],
  ['Cerro Rico', 'Cerro_Rico'],
  ['mita', "Mit'a"],
  ['Manila Galleon', 'Manila_galleon'],
  ['Manila galleon', 'Manila_galleon'],
  ['Manila galleons', 'Manila_galleon'],
  ['Columbian Exchange', 'Columbian_exchange'],
  ['Columbian exchange', 'Columbian_exchange'],
  ['smallpox', 'Smallpox'],
  ['Middle Passage', 'Middle_Passage'],
  ['transatlantic slave trade', 'Atlantic_slave_trade'],
  ['Atlantic slave trade', 'Atlantic_slave_trade'],
  ['Gaspar Yanga', 'Gaspar_Yanga'],
  ['Hernando de Soto', 'Hernando_de_Soto'],
  ['Francisco Vázquez de Coronado', 'Francisco_Vázquez_de_Coronado'],
  ['Juan de Oñate', 'Juan_de_Oñate'],
  ['Popé', "Po'pay"],
  ['Pueblo Revolt', 'Pueblo_Revolt'],
  ['Genízaros', 'Genízaro'],
  ['Genízaro', 'Genízaro'],
  ['Santa Fe', 'Santa_Fe,_New_Mexico'],
  ['Santa Fe de Bogotá', 'Bogotá'],
  ['Capitulations of Santa Fe', 'Capitulations_of_Santa_Fe'],
  ['Virgin of Guadalupe', 'Our_Lady_of_Guadalupe'],
  ['Sor Juana Inés de la Cruz', 'Juana_Inés_de_la_Cruz'],
  ['Junípero Serra', 'Junípero_Serra'],
  ['Casta', 'Casta'],
  ['castas', 'Casta'],
  ['Charles V', 'Charles_V,_Holy_Roman_Emperor'],
  ['Philip II', 'Philip_II_of_Spain'],
  ['Spanish Armada', 'Spanish_Armada'],
  ['Túpac Amaru II', 'Túpac_Amaru_II'],
  ['Túpac Amaru', 'Túpac_Amaru'],
  ['Túpac Katari', 'Túpac_Katari'],

  // ---- Peoples, places & sites in the genealogy explorer ----
  ['Otomí', 'Otomi'],
  ['Mixtec', 'Mixtec'],
  ['Purépecha', 'Purépecha'],
  ['Zenú', 'Zenú'],
  ['Wayuu', 'Wayuu_people'],
  ['Guarani', 'Guaraní_people'],
  ['Diaguita', 'Diaguita'],
  ['Charrúa', 'Charrúa'],
  ['Cañari', 'Cañari'],
  ['Mochica', 'Moche_culture'],
  ['Yoruba', 'Yoruba_people'],
  ['Fon', 'Fon_people'],
  ['Akan', 'Akan_people'],
  ['Kongo', 'Kongo_people'],
  ['Mbundu', 'Ambundu'],
  ['Mandinka', 'Mandinka_people'],
  ['Castilians', 'Castilians'],
  ['Andalusians', 'Andalusians'],
  ['Extremadurans', 'Extremadura'],
  ['Extremadura', 'Extremadura'],
  ['Basques', 'Basques'],
  ['Basque Country', 'Basque_Country_(greater_region)'],
  ['Galicians', 'Galicians'],
  ['Canary Islanders', 'Canary_Islanders'],
  ['Azoreans', 'Azores'],
  ['Azores', 'Azores'],
  ['Euskara', 'Basque_language'],
  ['El Mirón', 'Red_Lady_of_El_Mirón'],
  ['Magdalenian', 'Magdalenian'],
  ['Los Millares', 'Los_Millares'],
  ['Emporion', 'Empúries'],
  ['Gadir', 'Cádiz'],
  ['Lusitanians', 'Lusitanians'],
  ['Apache', 'Apache'],
  ['Diné', 'Navajo'],
  ['Navajo', 'Navajo'],
  ['Nuevomexicanos', 'Hispanos_of_New_Mexico'],
  ['Diego de Vargas', 'Diego_de_Vargas'],
  ['Barrio de Analco', 'Barrio_de_Analco_Historic_District'],
  ['Abiquiú', 'Abiquiú,_New_Mexico'],
  ['San Luis Valley', 'San_Luis_Valley'],
  ['Costa Chica', 'Costa_Chica_of_Guerrero'],
  ['Khoe-San', 'Khoisan'],
  ['Bantu', 'Bantu_peoples'],
  ['Inuit', 'Inuit'],
  ['Papuans', 'Indigenous_people_of_New_Guinea'],
  ['Aboriginal Australians', 'Aboriginal_Australians'],
  ['Ayta Magbukon', 'Aeta_people'],
  ['Tibetans', 'Tibetans'],
  ['EPAS1', 'EPAS1'],
  ['Jōmon', 'Jōmon_people'],
  ['Yayoi', 'Yayoi_people'],
  ['Toll-like receptors', 'Toll-like_receptor'],
  ['Inquisition', 'Inquisition'],
  ['Tianyuan', 'Tianyuan_man'],
  ['Hòabìnhian', 'Hoabinhian'],
  ['Afro-Peruvian', 'Black_Peruvians'],
  ['Nikkei', 'Japanese_diaspora'],
  ['Afro-Argentines', 'Afro-Argentines'],
  ['Afro-Mexicans', 'Afro-Mexicans'],
  ['Chocó', 'Chocó_Department'],
  ['Antioquia', 'Antioquia_Department'],
  ['Cartagena de Indias', 'Cartagena,_Colombia'],
  ['Cartagena', 'Cartagena,_Colombia'],
  ['Esmeraldas', 'Esmeraldas,_Ecuador'],
  ['Madeira', 'Madeira'],
  ['Minho', 'Minho_Province'],
  ['Richard Lewontin', 'Richard_Lewontin'],
  ['Turkana Boy', 'Turkana_Boy'],
  ['Dmanisi', 'Dmanisi_hominins'],
  ['Zhoukoudian', 'Zhoukoudian_Peking_Man_Site'],
  ['Ngandong', 'Solo_Man'],
  ['Liang Bua', 'Liang_Bua'],
  ['Callao Cave', 'Callao_Cave'],
  ['Rising Star', 'Rising_Star_Cave'],
  ['Blombos', 'Blombos_Cave'],
  ['Madjedbebe', 'Madjedbebe'],
  ['candombe', 'Candombe'],
  ['Maimonides', 'Maimonides'],
  ['Francisco de Toledo', 'Francisco_de_Toledo'],
  ['Viceroy Toledo', 'Francisco_de_Toledo'],
  ['Toledo', 'Toledo,_Spain'],
  ['Pyrenees', 'Pyrenees'],
  ['Anatolia', 'Anatolia'],
  ['Fertile Crescent', 'Fertile_Crescent'],
  ['Yellow River', 'Yellow_River'],
  ['Yangtze', 'Yangtze'],
  ['sickle cell disease', 'Sickle_cell_disease'],

  // ---- Colonial rivals & early modern science ----
  ['Francis Drake', 'Francis_Drake'],
  ['Dutch East India Company', 'Dutch_East_India_Company'],
  ['East India Company', 'East_India_Company'],
  ['Jamestown', 'Jamestown'],
  ['Samuel de Champlain', 'Samuel_de_Champlain'],
  ['James Cook', 'James_Cook'],
  ['Galileo', 'Galileo_Galilei'],
  ['Isaac Newton', 'Isaac_Newton'],
  ['Alexander von Humboldt', 'Alexander_von_Humboldt'],
  ['Charles Darwin', 'Charles_Darwin'],
  ['Seven Years’ War', "Seven_Years'_War"],

  // ---- Revolutions & the 19th century ----
  ['American Revolution', 'American_Revolution'],
  ['George Washington', 'George_Washington'],
  ['Bernardo de Gálvez', 'Bernardo_de_Gálvez'],
  ['French Revolution', 'French_Revolution'],
  ['Napoleon Bonaparte', 'Napoleon'],
  ['Napoleon', 'Napoleon'],
  ['Battle of Trafalgar', 'Battle_of_Trafalgar'],
  ['Waterloo', 'Battle_of_Waterloo'],
  ['Haitian Revolution', 'Haitian_Revolution'],
  ['Toussaint Louverture', 'Toussaint_Louverture'],
  ['Saint-Domingue', 'Saint-Domingue'],
  ['Simón Bolívar', 'Simón_Bolívar'],
  ['Bolívar', 'Simón_Bolívar'],
  ['José de San Martín', 'José_de_San_Martín'],
  ['Bernardo O’Higgins', "Bernardo_O'Higgins"],
  ['Antonio José de Sucre', 'Antonio_José_de_Sucre'],
  ['Gran Colombia', 'Gran_Colombia'],
  ['Miguel Hidalgo', 'Miguel_Hidalgo_y_Costilla'],
  ['José María Morelos', 'José_María_Morelos'],
  ['Vicente Guerrero', 'Vicente_Guerrero'],
  ['Agustín de Iturbide', 'Agustín_de_Iturbide'],
  ['Plan of Iguala', 'Plan_of_Iguala'],
  ['Louisiana Purchase', 'Louisiana_Purchase'],
  ['Trail of Tears', 'Trail_of_Tears'],
  ['Andrew Jackson', 'Andrew_Jackson'],
  ['Cherokee', 'Cherokee'],
  ['Treaty of Guadalupe Hidalgo', 'Treaty_of_Guadalupe_Hidalgo'],
  ['Abraham Lincoln', 'Abraham_Lincoln'],
  ['American Civil War', 'American_Civil_War'],
  ['Emancipation Proclamation', 'Emancipation_Proclamation'],
  ['Gettysburg', 'Battle_of_Gettysburg'],
  ['Industrial Revolution', 'Industrial_Revolution'],
  ['James Watt', 'James_Watt'],
  ['Meiji Restoration', 'Meiji_Restoration'],
  ['Opium War', 'First_Opium_War'],
  ['Suez Canal', 'Suez_Canal'],
  ['Panama Canal', 'Panama_Canal'],
  ['Spanish–American War', 'Spanish–American_War'],
  ['Berlin Conference', 'Berlin_Conference'],
  ['Mexican Revolution', 'Mexican_Revolution'],
  ['Emiliano Zapata', 'Emiliano_Zapata'],
  ['Pancho Villa', 'Pancho_Villa'],
  ['Wright brothers', 'Wright_brothers'],

  // ---- World wars & Holocaust ----
  ['World War I', 'World_War_I'],
  ['Franz Ferdinand', 'Archduke_Franz_Ferdinand_of_Austria'],
  ['Treaty of Versailles', 'Treaty_of_Versailles'],
  ['Spanish Civil War', 'Spanish_Civil_War'],
  ['Francisco Franco', 'Francisco_Franco'],
  ['World War II', 'World_War_II'],
  ['Adolf Hitler', 'Adolf_Hitler'],
  ['Hitler', 'Adolf_Hitler'],
  ['Nazi Germany', 'Nazi_Germany'],
  ['Winston Churchill', 'Winston_Churchill'],
  ['Churchill', 'Winston_Churchill'],
  ['Franklin D. Roosevelt', 'Franklin_D._Roosevelt'],
  ['Luftwaffe', 'Luftwaffe'],
  ['Battle of Britain', 'Battle_of_Britain'],
  ['Dunkirk', 'Dunkirk_evacuation'],
  ['Bletchley Park', 'Bletchley_Park'],
  ['Operation Barbarossa', 'Operation_Barbarossa'],
  ['Leningrad', 'Siege_of_Leningrad'],
  ['Battle of Stalingrad', 'Battle_of_Stalingrad'],
  ['Stalingrad', 'Battle_of_Stalingrad'],
  ['Kursk', 'Battle_of_Kursk'],
  ['Red Army', 'Red_Army'],
  ['Pearl Harbor', 'Attack_on_Pearl_Harbor'],
  ['Battle of Midway', 'Battle_of_Midway'],
  ['Guadalcanal', 'Guadalcanal_campaign'],
  ['Leyte Gulf', 'Battle_of_Leyte_Gulf'],
  ['Iwo Jima', 'Battle_of_Iwo_Jima'],
  ['Okinawa', 'Battle_of_Okinawa'],
  ['D-Day', 'Normandy_landings'],
  ['Normandy', 'Operation_Overlord'],
  ['Omaha Beach', 'Omaha_Beach'],
  ['Dwight D. Eisenhower', 'Dwight_D._Eisenhower'],
  ['Battle of the Bulge', 'Battle_of_the_Bulge'],
  ['Reichstag', 'Reichstag_building'],
  ['Holocaust', 'The_Holocaust'],
  ['Auschwitz', 'Auschwitz_concentration_camp'],
  ['Treblinka', 'Treblinka_extermination_camp'],
  ['Warsaw Ghetto', 'Warsaw_Ghetto'],
  ['Anne Frank', 'Anne_Frank'],
  ['Manhattan Project', 'Manhattan_Project'],
  ['Los Alamos', 'Los_Alamos_National_Laboratory'],
  ['J. Robert Oppenheimer', 'J._Robert_Oppenheimer'],
  ['Trinity Test', 'Trinity_(nuclear_test)'],
  ['Trinity test', 'Trinity_(nuclear_test)'],
  ['Trinity Site', 'Trinity_(nuclear_test)'],
  ['Hiroshima', 'Atomic_bombings_of_Hiroshima_and_Nagasaki'],
  ['Nagasaki', 'Atomic_bombings_of_Hiroshima_and_Nagasaki'],
  ['Nuremberg trials', 'Nuremberg_trials'],
  ['United Nations', 'United_Nations'],

  // ---- Soviet Union & Cold War ----
  ['Vladimir Lenin', 'Vladimir_Lenin'],
  ['Lenin', 'Vladimir_Lenin'],
  ['Joseph Stalin', 'Joseph_Stalin'],
  ['Stalin', 'Joseph_Stalin'],
  ['Leon Trotsky', 'Leon_Trotsky'],
  ['Bolsheviks', 'Bolsheviks'],
  ['Bolshevik', 'Bolsheviks'],
  ['October Revolution', 'October_Revolution'],
  ['Soviet Union', 'Soviet_Union'],
  ['USSR', 'Soviet_Union'],
  ['Kronstadt', 'Kronstadt_rebellion'],
  ['Holodomor', 'Holodomor'],
  ['Gulag', 'Gulag'],
  ['Great Purge', 'Great_Purge'],
  ['Five-Year Plan', 'Five-year_plans_of_the_Soviet_Union'],
  ['Magnitogorsk', 'Magnitogorsk'],
  ['Cold War', 'Cold_War'],
  ['Nikita Khrushchev', 'Nikita_Khrushchev'],
  ['Khrushchev', 'Nikita_Khrushchev'],
  ['Mikhail Gorbachev', 'Mikhail_Gorbachev'],
  ['Gorbachev', 'Mikhail_Gorbachev'],
  ['Cuban Missile Crisis', 'Cuban_Missile_Crisis'],
  ['Fidel Castro', 'Fidel_Castro'],
  ['Berlin Wall', 'Berlin_Wall'],
  ['Chernobyl', 'Chernobyl_disaster'],

  // ---- Space Race ----
  ['Space Race', 'Space_Race'],
  ['Sergei Korolev', 'Sergei_Korolev'],
  ['Wernher von Braun', 'Wernher_von_Braun'],
  ['Sputnik 1', 'Sputnik_1'],
  ['Sputnik', 'Sputnik_1'],
  ['Laika', 'Laika'],
  ['Yuri Gagarin', 'Yuri_Gagarin'],
  ['Gagarin', 'Yuri_Gagarin'],
  ['Valentina Tereshkova', 'Valentina_Tereshkova'],
  ['Vostok 1', 'Vostok_1'],
  ['Baikonur', 'Baikonur_Cosmodrome'],
  ['Apollo 11', 'Apollo_11'],
  ['Apollo', 'Apollo_program'],
  ['Neil Armstrong', 'Neil_Armstrong'],
  ['Buzz Aldrin', 'Buzz_Aldrin'],
  ['Michael Collins', 'Michael_Collins_(astronaut)'],
  ['Saturn V', 'Saturn_V'],
  ['Kennedy Space Center', 'Kennedy_Space_Center'],
  ['Cape Canaveral', 'Cape_Canaveral'],
  ['NASA', 'NASA'],
  ['Voyager 1', 'Voyager_1'],
  ['International Space Station', 'International_Space_Station'],
  ['SpaceX', 'SpaceX'],
  ['Starship', 'SpaceX_Starship'],
  ['Artemis II', 'Artemis_II'],

  // ---- Computing, the internet & AI ----
  ['Ada Lovelace', 'Ada_Lovelace'],
  ['Alan Turing', 'Alan_Turing'],
  ['ENIAC', 'ENIAC'],
  ['transistor', 'Transistor'],
  ['Bell Labs', 'Bell_Labs'],
  ['ARPANET', 'ARPANET'],
  ['TCP/IP', 'Internet_protocol_suite'],
  ['Vint Cerf', 'Vint_Cerf'],
  ['Xerox PARC', 'PARC_(company)'],
  ['Intel', 'Intel'],
  ['Microsoft', 'Microsoft'],
  ['Altair 8800', 'Altair_8800'],
  ['Tim Berners-Lee', 'Tim_Berners-Lee'],
  ['CERN', 'CERN'],
  ['World Wide Web', 'World_Wide_Web'],
  ['Deep Blue', 'Deep_Blue_(chess_computer)'],
  ['Perceptron', 'Perceptron'],
  ['Geoffrey Hinton', 'Geoffrey_Hinton'],
  ['AlexNet', 'AlexNet'],
  ['ImageNet', 'ImageNet'],
  ['DeepMind', 'Google_DeepMind'],
  ['AlphaGo', 'AlphaGo'],
  ['Lee Sedol', 'Lee_Sedol'],
  ['Transformer', 'Transformer_(deep_learning)'],
  ['AlphaFold', 'AlphaFold'],
  ['OpenAI', 'OpenAI'],
  ['ChatGPT', 'ChatGPT'],
  ['large language models', 'Large_language_model'],
  ['large language model', 'Large_language_model'],
  ['Nvidia', 'Nvidia'],
  ['NVIDIA', 'Nvidia'],
  ['TSMC', 'TSMC'],
  ['ASML', 'ASML'],
];

export const WIKI_ENTITY_LINKS: WikiEntityLink[] = ENTITY_PAIRS.map(
  ([phrase, slug]) => ({ phrase, slug })
);

/** Canonical article URL. Accepts raw, underscored, or already percent-encoded slugs. */
export function wikiArticleUrl(slug: string): string {
  return `https://en.wikipedia.org/wiki/${encodeWikiSlug(slug)}`;
}

/** `Battle_of_Boyac%C3%A1`, `Battle of Boyacá` → `Battle_of_Boyacá` */
export function normalizeWikiSlug(slug: string): string {
  let raw = slug.trim();
  try {
    raw = decodeURIComponent(raw);
  } catch {
    // A literal "%" in a title is not valid percent-encoding. Keep it as is.
  }
  return raw.replace(/\s+/g, '_');
}

export function encodeWikiSlug(slug: string): string {
  return encodeURIComponent(normalizeWikiSlug(slug));
}

type Segment =
  | { kind: 'text'; text: string }
  | { kind: 'wiki'; text: string; slug: string }
  | { kind: 'glossary'; text: string; term: WikiGlossaryTerm; slug: string | null };

const WORD_CHAR = /[\p{L}\p{N}]/u;

/** Folds the typographic variants that differ between data files. */
const foldPhrase = (s: string) =>
  s.replace(/[’‘]/g, "'").replace(/[–—]/g, '-').replace(/\s+/g, ' ');

const phraseToPattern = (phrase: string) =>
  foldPhrase(phrase)
    .replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
    .replace(/'/g, "['’‘]")
    .replace(/-/g, '[-–—]')
    .replace(/ /g, '\\s+');

/**
 * `\b` is ASCII-only in JavaScript, so it breaks on "Popé" and "Potosí". The
 * trailing boundary uses a Unicode lookahead, and `findMatches` checks the
 * leading one, because older Safari versions can't parse lookbehind.
 */
function buildMatcher(phrases: string[], flags: string): RegExp | null {
  if (phrases.length === 0) return null;
  const alternatives = [...phrases]
    .sort((a, b) => b.length - a.length)
    .map(phraseToPattern)
    .join('|');
  return new RegExp(`(?:${alternatives})(?![\\p{L}\\p{N}])`, flags);
}

function findMatches(text: string, matcher: RegExp | null) {
  const found: { start: number; end: number; text: string }[] = [];
  if (!matcher) return found;
  matcher.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = matcher.exec(text)) !== null) {
    if (m.index > 0 && WORD_CHAR.test(text[m.index - 1])) {
      matcher.lastIndex = m.index + 1;
      continue;
    }
    found.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
  }
  return found;
}

const SLUG_BY_PHRASE = new Map(
  WIKI_ENTITY_LINKS.map((e) => [foldPhrase(e.phrase), e.slug])
);
const ENTITY_MATCHER = buildMatcher(
  WIKI_ENTITY_LINKS.map((e) => e.phrase),
  'gu'
);

/** Splits a paragraph into plain text, Wikipedia links, and glossary terms. */
export function segmentWikiText(
  text: string,
  options: {
    glossaryTerms?: WikiGlossaryTerm[];
    /** Links each article once per paragraph (default) instead of every mention. */
    linkEveryMention?: boolean;
    /** Article that is already open, so it doesn't link to itself. */
    excludeSlug?: string | null;
  } = {}
): Segment[] {
  const { glossaryTerms = [], linkEveryMention = false, excludeSlug } = options;
  const glossaryByTerm = new Map(
    glossaryTerms.map((g) => [foldPhrase(g.term).toLowerCase(), g])
  );
  const glossaryMatches = findMatches(
    text,
    buildMatcher(glossaryTerms.map((g) => g.term), 'giu')
  );
  const overlapsGlossary = (start: number, end: number) =>
    glossaryMatches.some((g) => start < g.end && end > g.start);

  const excluded = excludeSlug ? normalizeWikiSlug(excludeSlug) : null;
  const linked = new Set<string>();
  const hits: { start: number; end: number; segment: Segment }[] = [];

  for (const g of glossaryMatches) {
    const term = glossaryByTerm.get(foldPhrase(g.text).toLowerCase());
    if (!term) continue;
    const slug =
      SLUG_BY_PHRASE.get(foldPhrase(g.text)) ??
      SLUG_BY_PHRASE.get(foldPhrase(term.term)) ??
      null;
    hits.push({
      start: g.start,
      end: g.end,
      segment: { kind: 'glossary', text: g.text, term, slug },
    });
  }
  for (const e of findMatches(text, ENTITY_MATCHER)) {
    const slug = SLUG_BY_PHRASE.get(foldPhrase(e.text));
    if (!slug || slug === excluded || overlapsGlossary(e.start, e.end)) continue;
    if (!linkEveryMention && linked.has(slug)) continue;
    linked.add(slug);
    hits.push({
      start: e.start,
      end: e.end,
      segment: { kind: 'wiki', text: e.text, slug },
    });
  }
  hits.sort((a, b) => a.start - b.start);

  const segments: Segment[] = [];
  let cursor = 0;
  for (const hit of hits) {
    if (hit.start > cursor) {
      segments.push({ kind: 'text', text: text.slice(cursor, hit.start) });
    }
    segments.push(hit.segment);
    cursor = hit.end;
  }
  if (cursor < text.length) {
    segments.push({ kind: 'text', text: text.slice(cursor) });
  }
  return segments;
}

export type OpenWikiSlug = (slug: string, title?: string) => void;

export interface WikiInlineLinkProps {
  slug: string;
  /** Article name passed to `onOpenWikiSlug`. Defaults to the slug as words. */
  title?: string;
  onOpenWikiSlug?: OpenWikiSlug;
  className?: string;
  children?: React.ReactNode;
}

/** One inline Wikipedia link with the Atlas dotted underline and "W" badge. */
export const WikiInlineLink: React.FC<WikiInlineLinkProps> = ({
  slug,
  title,
  onOpenWikiSlug,
  className = '',
  children,
}) => {
  const name = title ?? normalizeWikiSlug(slug).replace(/_/g, ' ');
  return (
    <a
      href={wikiArticleUrl(slug)}
      target="_blank"
      rel="noopener noreferrer"
      title={`${name} on Wikipedia (Ctrl/Cmd-click opens a new tab)`}
      onClick={(e) => {
        e.stopPropagation();
        if (!onOpenWikiSlug || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
          return;
        }
        e.preventDefault();
        onOpenWikiSlug(slug, name);
      }}
      className={`group/wiki cursor-pointer rounded-sm font-medium text-[#CFF6F8] underline decoration-[#5CE1E6]/60 decoration-dotted decoration-1 underline-offset-[3px] transition hover:text-[#5CE1E6] hover:decoration-solid focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6] ${className}`}
    >
      {children ?? name}
      <span
        aria-hidden="true"
        className="ml-[1px] align-super font-serif font-bold text-[#5CE1E6] opacity-45 transition group-hover/wiki:opacity-100"
        style={{ fontSize: '0.58em', lineHeight: 0 }}
      >
        W
      </span>
    </a>
  );
};

const GlossaryTerm: React.FC<{
  text: string;
  term: WikiGlossaryTerm;
  slug: string | null;
  onOpenWikiSlug?: OpenWikiSlug;
}> = ({ text, term, slug, onOpenWikiSlug }) => {
  const [isOpen, setIsOpen] = useState(false);
  const tipRef = useRef<HTMLSpanElement | null>(null);

  // Keep the definition inside its scroll area when the term sits near an edge.
  useLayoutEffect(() => {
    const tip = tipRef.current;
    const bounds = tip?.closest('[data-tooltip-bounds]')?.getBoundingClientRect();
    if (!isOpen || !tip || !bounds) return;
    const { left, right } = tip.getBoundingClientRect();
    const shift =
      Math.max(0, bounds.left + 8 - left) + Math.min(0, bounds.right - 8 - right);
    tip.style.marginLeft = `${shift}px`;
  }, [isOpen]);

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((v) => !v)}
        className="cursor-help border-b border-dotted border-[#F4C430]/85 font-medium text-[#FAF0D2] transition hover:text-[#F4C430]"
      >
        {text}
      </button>
      {isOpen && (
        <span
          ref={tipRef}
          className="absolute bottom-full left-1/2 z-50 block w-60 -translate-x-1/2 pb-1.5"
        >
          <span className="block rounded-xl border border-[#F4C430]/55 bg-[#070D19] p-2.5 text-left shadow-2xl">
            <span className="block font-mono text-[9px] font-bold uppercase tracking-wider text-[#F4C430]">
              Historical term · {term.term}
            </span>
            <span className="mt-0.5 block font-sans text-[10.5px] font-normal leading-snug text-[#E8DFCA]/95">
              {term.definition}
            </span>
            {slug && (
              <span className="mt-1.5 block font-sans text-[10.5px]">
                <WikiInlineLink slug={slug} onOpenWikiSlug={onOpenWikiSlug}>
                  Read on Wikipedia
                </WikiInlineLink>
              </span>
            )}
          </span>
        </span>
      )}
    </span>
  );
};

export interface WikiRichTextProps {
  text: string;
  /** Without this handler, links open Wikipedia in a new tab. */
  onOpenWikiSlug?: OpenWikiSlug;
  glossaryTerms?: WikiGlossaryTerm[];
  linkEveryMention?: boolean;
  excludeSlug?: string | null;
}

export const WikiRichText: React.FC<WikiRichTextProps> = React.memo(
  ({ text, onOpenWikiSlug, glossaryTerms, linkEveryMention, excludeSlug }) => {
    const segments = useMemo(
      () =>
        segmentWikiText(text, { glossaryTerms, linkEveryMention, excludeSlug }),
      [text, glossaryTerms, linkEveryMention, excludeSlug]
    );
    return (
      <>
        {segments.map((seg, i) => {
          if (seg.kind === 'text') {
            return <React.Fragment key={i}>{seg.text}</React.Fragment>;
          }
          if (seg.kind === 'glossary') {
            return (
              <GlossaryTerm
                key={i}
                text={seg.text}
                term={seg.term}
                slug={seg.slug}
                onOpenWikiSlug={onOpenWikiSlug}
              />
            );
          }
          return (
            <WikiInlineLink
              key={i}
              slug={seg.slug}
              title={seg.text}
              onOpenWikiSlug={onOpenWikiSlug}
            >
              {seg.text}
            </WikiInlineLink>
          );
        })}
      </>
    );
  }
);

WikiRichText.displayName = 'WikiRichText';
