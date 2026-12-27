/**
 * Reads a GEDCOM family tree (5.5, 5.5.1, or 7.0) in the browser, places its towns with a
 * built-in historical gazetteer, and draws the ancestral migrations on the globe.
 *
 *   const tree = parseGedcomText(decodeGedcomBytes(await file.arrayBuffer()));
 *   const overlay = buildPersonalGedcomGlobeGeoJSON(tree, tree.suggestedRootId, {
 *     maxGenerations: 12,
 *     upToYear: selectedYear, // optional
 *   });
 *
 * Nothing here uses the network except `resolveUnmatchedPlacesViaWikidata`. Call that one only
 * after the reader asks for it. It sends place names, and never people, dates, or the file.
 */
import type { Feature, LineString, Point, Polygon } from 'geojson';
import type { CustomOverlayGeoJSON } from '../components/AtlasGlobe';

/* ============================================================================
 * 1. TYPES
 * ========================================================================== */

export type GedcomDateQualifier =
  | 'exact'
  | 'about'
  | 'before'
  | 'after'
  | 'between'
  | 'unknown';

export interface GedcomDate {
  /** The value from the file. */
  raw: string;
  /** Negative for BCE. Ranges report their midpoint. `null` when the date has no year. */
  year: number | null;
  /** The last year of a range. */
  endYear: number | null;
  qualifier: GedcomDateQualifier;
  /** For example, `about 1560`, `12 Mar 1722`, or `between 1647 and 1649`. */
  display: string;
}

export interface GedcomEvent {
  date: GedcomDate | null;
  place: string | null;
  /** Position from the file's own `MAP` record, which some programs export. */
  coordinates: { lat: number; lng: number } | null;
}

export type GedcomSex = 'M' | 'F' | 'U';

export interface GedcomIndividual {
  id: string;
  name: string;
  givenName: string;
  surname: string;
  sex: GedcomSex;
  birth: GedcomEvent | null;
  baptism: GedcomEvent | null;
  death: GedcomEvent | null;
  burial: GedcomEvent | null;
  immigrations: GedcomEvent[];
  residences: GedcomEvent[];
  /** Families in which this person is a child, birth families first. */
  familiesAsChild: string[];
  familiesAsSpouse: string[];
}

export interface GedcomFamily {
  id: string;
  husbandId: string | null;
  wifeId: string | null;
  childIds: string[];
  marriage: GedcomEvent | null;
}

export type PlacePrecision = 'town' | 'region' | 'country';

export interface GeocodedPlace {
  lat: number;
  lng: number;
  /** For example, `Santa Fe, New Mexico`. */
  label: string;
  precision: PlacePrecision;
  source: 'file' | 'gazetteer' | 'wikidata';
  /** The most specific part of the name was not found, so this is the next larger place. */
  isApproximate: boolean;
  /** Several places share this name, and nothing else in the text tells them apart. */
  isGuess: boolean;
}

export interface ParsedGedcomTree {
  individuals: ReadonlyMap<string, GedcomIndividual>;
  families: ReadonlyMap<string, GedcomFamily>;
  /** Program that wrote the file, if it says so. */
  sourceProgram: string | null;
  gedcomVersion: string | null;
  /** Every distinct place text, with its position or `null`. */
  places: ReadonlyMap<string, GeocodedPlace | null>;
  /** The person with the most generations of recorded ancestors. */
  suggestedRootId: string | null;
  warnings: string[];
}

export interface AncestorNode {
  individual: GedcomIndividual;
  /** 0 is the root person, 1 the parents, and so on. */
  generation: number;
  /** Side of the root person's family. */
  line: 'root' | 'paternal' | 'maternal';
  place: GeocodedPlace | null;
  birthYear: number | null;
  /** The file has no birth date, so relatives' dates supply the year. */
  isYearEstimated: boolean;
}

export interface MigrationLeg {
  id: string;
  parentId: string;
  childId: string;
  from: GeocodedPlace;
  to: GeocodedPlace;
  /** Generation of the parent. */
  generation: number;
  distanceKm: number;
  departYear: number | null;
  arriveYear: number | null;
  /** `record`: an immigration or residence record dates the move. `births`: only births do. */
  timing: 'record' | 'births';
  /** People between parent and child have no birthplace on file, so the line skips them. */
  isBridged: boolean;
  /** Spreads apart lines that connect the same two places. */
  bow: number;
}

export interface AncestryTrace {
  rootId: string;
  /** Nearest generations first. An ancestor who appears twice is listed once. */
  nodes: AncestorNode[];
  /** Moves between different places, nearest generations first. */
  legs: MigrationLeg[];
  /** Number of generations found, with the root person as the first. */
  generationCount: number;
}

export interface GedcomGlobeOptions {
  /** Generations to draw, with the root person as the first. */
  maxGenerations?: number;
  /** Draws only what had happened by this year. Omit it to draw everything. */
  upToYear?: number | null;
}

/* ============================================================================
 * 2. GAZETTEER
 *    `Name/alias/alias lat lng`, separated by semicolons. The first name is shown to
 *    readers. A leading `*` wins when a name is ambiguous and has no context; otherwise
 *    the first entry wins. Aliases match without regard to case or accents.
 * ========================================================================== */

/** `code: names lat lng | codes`. The codes after the bar are places that the country once
 *  held, so `Breslau, Germany` and `Santa Fe, Mexico` still resolve. */
const COUNTRY_ROWS = `
ES: Spain/España/Espagne/Spanien/Espanha/Spagna/Reino de España/ESP/Sefarad 40.2 -3.6 | MX CU DO PR PH PE CO VE EC BO CL AR UY PY GT HN SV NI CR PA US-NM US-FL US-TX US-CA US-LA GI
PT: Portugal/PRT/POR 39.6 -8 | BR AO MZ CV ST MO GW
AD: Andorra 42.5 1.6
GI: Gibraltar 36.14 -5.35
FR: France/Francia/Frankreich/França/Francia/FRA 46.6 2.4 | DZ SN HT
GB: United Kingdom/Great Britain/Britain/UK/Reino Unido/Grande-Bretagne/Großbritannien/GBR 54 -2.4 | IE
IE: Ireland/Irlanda/Irland/Éire/Irish Free State/IRL 53.2 -8 | GB-NIR
DE: Germany/Deutschland/Alemania/Allemagne/Alemanha/Germania/Deutsches Reich/German Empire/Deutscher Bund/German Confederation/DEU/GER 51.1 10.3 | PL FR RU LT CZ
NL: Netherlands/The Netherlands/Holland/Nederland/Países Bajos/Holanda/Dutch Republic/NLD 52.2 5.4
BE: Belgium/België/Belgique/Belgien/Bélgica/Spanish Netherlands/BEL 50.7 4.6
LU: Luxembourg/Luxemburg/Luxemburgo/LUX 49.7 6.1
CH: Switzerland/Schweiz/Suisse/Svizzera/Suiza/Helvetia/CHE 46.8 8.2
AT: Austria/Österreich/Autriche/AUT 47.6 14.1 | CZ PL UA HU SI IT HR SK RO
IT: Italy/Italia/Italie/Italien/ITA 42.8 12.6 | HR SI
MT: Malta/MLT 35.9 14.4
SE: Sweden/Sverige/Suecia/Schweden/SWE 60.5 15.5 | FI
NO: Norway/Norge/Noruega/Norwegen/NOR 61.2 9.2
DK: Denmark/Danmark/Dinamarca/Dänemark/DNK/DEN 56 9.7 | IS NO DE-SH
FI: Finland/Suomi/Finlandia/FIN 62.5 26
IS: Iceland/Ísland/Islandia/ISL 64.9 -18.6
PL: Poland/Polska/Polonia/Polen/Pologne/Congress Poland/Russian Poland/Kingdom of Poland/POL 52.1 19.4 | UA LT BY
LT: Lithuania/Lietuva/Lituania/Litauen/Litwa/LTU 55.3 23.9 | BY PL
LV: Latvia/Latvija/Letonia/Lettland/Livonia/Courland/Kurland/LVA 56.9 24.9 | EE
EE: Estonia/Eesti/Estland/EST 58.7 25.5
BY: Belarus/Byelorussia/White Russia/Bielorrusia/BLR 53.6 28
UA: Ukraine/Ukraina/Ucrania/Little Russia/UKR 49 31.4
MD: Moldova/Moldavia/MDA 47.2 28.5 | RO
RU: Russia/Rossiya/Rusia/Russland/Russie/RUS 56 38 | UA BY LT LV EE PL MD FI
CZ: Czech Republic/Czechia/Česko/Tschechien/CZE 49.8 15.4 | SK
SK: Slovakia/Slovensko/Eslovaquia/SVK 48.7 19.6
HU: Hungary/Magyarország/Hungría/Ungarn/HUN 47.2 19.4 | SK RO UA HR RS SI
RO: Romania/România/Rumania/Rumänien/ROU/ROM 45.9 25 | MD
BG: Bulgaria/BGR 42.7 25.3
RS: Serbia/Srbija/SRB 44.2 20.8
ME: Montenegro/Crna Gora 42.8 19.2
HR: Croatia/Hrvatska/Croacia/Kroatien/HRV 45.4 16.4
SI: Slovenia/Slovenija/Eslovenia/SVN 46.1 14.8
BA: Bosnia and Herzegovina/Bosnia/Herzegovina/BIH 44.2 17.8
MK: North Macedonia/Macedonia/MKD 41.6 21.7 | GR
AL: Albania/Shqipëria/ALB 41.1 20
GR: Greece/Hellas/Ellada/Grecia/Griechenland/GRC 39.1 22.5
CY: Cyprus/Kypros/Chipre/CYP 35.1 33.2
TR: Turkey/Türkiye/Turquía/Türkei/Anatolia/Asia Minor/TUR 39 34 | GR SY LB IL PS JO IQ EG BG MK CY
GE: Georgia/Sakartvelo 42 43.5
AM: Armenia/Hayastan/ARM 40.2 44.8 | TR
AZ: Azerbaijan/AZE 40.4 47.6
IL: Israel/Eretz Israel/Eretz Yisrael/Land of Israel/Holy Land/Tierra Santa/ISR 31.8 35 | PS
PS: Palestine/Palestina/Ottoman Palestine/Mandatory Palestine/British Mandate of Palestine/PSE 31.9 35.1 | IL
LB: Lebanon/Líbano/Liban/LBN 33.9 35.8
SY: Syria/Siria/Syrie/Ottoman Syria/Greater Syria/SYR 35 38.5 | LB IL PS JO
JO: Jordan/Transjordan/Jordania/JOR 31.2 36.4
IQ: Iraq/Irak/Mesopotamia/IRQ 33.1 43.8
IR: Iran/Persia/Irán/IRN 32.6 54
SA: Saudi Arabia/Arabia/Hejaz/SAU 24 44.6
YE: Yemen/YEM 15.6 47.6
OM: Oman/OMN 21 57
EG: Egypt/Egipto/Égypte/Ägypten/Misr/EGY 27 30.2
LY: Libya/Libia/Tripolitania/LBY 27.2 17.6
TN: Tunisia/Túnez/Tunisie/TUN 34.3 9.5
DZ: Algeria/Argelia/Algérie/DZA 33 2.6
MA: Morocco/Marruecos/Maroc/Marokko/MAR 32 -6.3 | DZ
SN: Senegal/Sénégal/Senegambia/SEN 14.5 -14.5
GM: Gambia/The Gambia 13.4 -15.5
GW: Guinea-Bissau/Portuguese Guinea 12 -15
SL: Sierra Leone 8.5 -11.8
LR: Liberia 6.4 -9.4
GH: Ghana/Gold Coast/Costa de Oro 7.9 -1.2
BJ: Benin/Dahomey/Dahomé 9.3 2.3
NG: Nigeria/Yorubaland 9.1 8.1
CM: Cameroon/Kamerun/Cameroun 5.7 12.7
AO: Angola -12.3 17.5
CD: Congo/Kongo/Kingdom of Kongo/Democratic Republic of the Congo/Belgian Congo -2.9 23.6 | AO
CV: Cape Verde/Cabo Verde 15.1 -23.6
ST: São Tomé and Príncipe 0.3 6.7
ET: Ethiopia/Abyssinia/Etiopía 9.1 40.5
KE: Kenya 0.2 37.9
TZ: Tanzania/Tanganyika -6.4 34.9
MZ: Mozambique/Moçambique -18.7 35.5
MG: Madagascar -18.8 46.9
ZA: South Africa/Cape Colony/Suid-Afrika/Sudáfrica/ZAF -29 24
IN: India/British India/Hindustan/IND 22.5 79 | PK BD
PK: Pakistan 30 69.5
BD: Bangladesh/East Bengal 23.8 90.3
LK: Sri Lanka/Ceylon 7.6 80.7
AF: Afghanistan 33.9 66
UZ: Uzbekistan/Turkestan 41.5 64.5
CN: China/Qing Empire/CHN 34 108 | TW HK MO
HK: Hong Kong 22.3 114.2
MO: Macau/Macao 22.2 113.55
TW: Taiwan/Formosa 23.7 121
JP: Japan/Nippon/Japón/JPN 36.5 138.2 | TW KR
KR: South Korea/Korea/Corea/Joseon 36.4 127.9 | KP
KP: North Korea 40.2 127
PH: Philippines/Pilipinas/Filipinas/Islas Filipinas/PHL 12.5 122
VN: Vietnam/Cochinchina/Annam 16 107.8
TH: Thailand/Siam 15.4 101
MY: Malaysia/Malaya 4 102.2
SG: Singapore/Singapur 1.35 103.82
ID: Indonesia/Dutch East Indies -2.5 118
AU: Australia/AUS -25.5 134.5
NZ: New Zealand/Aotearoa/Nueva Zelanda/NZL -41.5 172.8
US: United States/United States of America/USA/US/America/Estados Unidos/EE UU/EEUU/Vereinigte Staaten/États-Unis 39.5 -98.4 | PR
CA: Canada/Canadá/British North America/CAN 56 -96
MX: Mexico/México/Estados Unidos Mexicanos/República Mexicana/Mexiko/Méjico/MEX 23.8 -102.4 | US-NM US-TX US-CA US-AZ US-CO US-NV US-UT GT
GT: Guatemala/GTM 15.6 -90.3
BZ: Belize/British Honduras 17.2 -88.7
SV: El Salvador/SLV 13.8 -88.9
HN: Honduras/HND 14.8 -86.5
NI: Nicaragua/NIC 12.8 -85
CR: Costa Rica/CRI 9.9 -84.1
PA: Panama/Panamá/PAN 8.5 -80.1
CU: Cuba/CUB 21.9 -79.2
JM: Jamaica/JAM 18.1 -77.3
HT: Haiti/Haïti/Saint-Domingue/HTI 19 -72.6
DO: Dominican Republic/República Dominicana/Hispaniola/DOM 18.9 -70.5
PR: Puerto Rico/Porto Rico/PRI 18.22 -66.45
CW: Curaçao 12.17 -69
BB: Barbados 13.18 -59.55
TT: Trinidad and Tobago 10.45 -61.3
CO: Colombia/COL 4 -73.5 | PA
VE: Venezuela/VEN 7.5 -66
EC: Ecuador/ECU -1.4 -78.4
PE: Peru/Perú/PER -9.6 -75
BO: Bolivia/Alto Perú/Upper Peru/BOL -16.7 -64.7
CL: Chile/CHL -34 -71
AR: Argentina/ARG -35 -65
UY: Uruguay/Banda Oriental/URY -32.8 -56
PY: Paraguay/PRY -23.4 -58.4
SR: Suriname/Dutch Guiana 4.1 -56
GY: Guyana/British Guiana 5 -59
BR: Brazil/Brasil/Brésil/Brasilien/BRA -12 -51.5
`;

/** Empires and other areas that span today's borders: `names lat lng | members`. */
const REALM_ROWS = `
Ottoman Empire/Imperio Otomano/Osmanisches Reich/Empire Ottoman/Turkish Empire 38.5 33 | TR GR BG RO RS BA MK AL ME CY SY LB IL PS JO IQ EG LY TN DZ SA YE HU UA MD
Austria-Hungary/Austro-Hungarian Empire/Austrian Empire/Österreich-Ungarn/Imperio Austrohúngaro/Habsburg Monarchy 47.6 17.5 | AT HU CZ SK SI HR BA PL UA RO RS IT
Holy Roman Empire/Heiliges Römisches Reich/Sacro Imperio 50 10.5 | DE AT CZ NL BE LU CH IT FR PL SI
Prussia/Preußen/Kingdom of Prussia/Prusia/Prusse 52.6 14.5 | DE PL RU LT
Russian Empire/Imperial Russia/Imperio Ruso/Tsarist Russia 55.5 36 | RU UA BY LT LV EE PL MD FI GE AM AZ UZ
Soviet Union/USSR/URSS/Sowjetunion 55.7 40 | RU UA BY LT LV EE MD GE AM AZ UZ
Pale of Settlement 51.4 28 | BY UA LT PL MD LV
Polish–Lithuanian Commonwealth/Grand Duchy of Lithuania 52.8 24 | PL LT BY UA LV
Yugoslavia/Jugoslavija 44.1 18.6 | RS HR SI BA MK ME
Czechoslovakia/Československo/Checoslovaquia 49.4 17 | CZ SK UA
Al-Andalus 37.8 -4.8 | ES PT GI
Crown of Castile/Corona de Castilla/Castile/Castilla/Kingdom of Castile/Reino de Castilla 40.6 -4.2 | ES
Crown of Aragon/Corona de Aragón 41.1 0.4 | ES-AR ES-CT ES-VC ES-IB IT
Spanish Empire/Imperio Español 40.2 -3.6 | ES MX CU DO PR PH PE CO VE EC BO CL AR UY PY GT HN SV NI CR PA US IT BE
New Spain/Nueva España/Virreinato de Nueva España/Virreinato de la Nueva España/Viceroyalty of New Spain/Las Indias/Indias 22.5 -101 | MX US-NM US-TX US-CA US-AZ US-CO US-NV US-UT US-FL US-LA GT SV HN NI CR CU DO PR PH
Nueva Galicia/New Galicia/Reino de la Nueva Galicia 21.7 -103 | MX-JAL MX-ZAC MX-AGU MX-NAY MX-SIN
Nueva Vizcaya/New Biscay/Reino de la Nueva Vizcaya 27 -106 | MX-CHH MX-DUR MX-SIN MX-SON MX-COA
Viceroyalty of Peru/Virreinato del Perú/Virreinato de Perú -11 -75 | PE BO CL EC CO AR PY PA
New Granada/Nueva Granada/Virreinato de Nueva Granada/Gran Colombia 5 -74 | CO VE EC PA
Río de la Plata/Virreinato del Río de la Plata/United Provinces of the River Plate -33.5 -59.5 | AR UY PY BO
Kingdom of the Two Sicilies/Two Sicilies/Kingdom of Naples/Regno delle Due Sicilie/Reino de Nápoles 39.9 15.6 | IT
Papal States/Stato Pontificio 42.6 12.6 | IT
New France/Nouvelle-France/Lower Canada/Canada East 46.9 -71.2 | CA US-LA US-IL US-MI US-MO
British Colonial America/British America/Thirteen Colonies/American Colonies/Colonial America 39.5 -76 | US CA
West Africa/Guinea/Guinea Coast/Slave Coast 7.5 -1 | GH BJ NG SN GM SL LR GW CM
Africa/África/Afrika 3 18 | GH BJ NG SN GM SL LR GW CM AO CD CV ST ET KE TZ MZ MG ZA EG LY TN DZ MA
`;

/** `code: names lat lng | codes`. The first two letters are the country. The codes after the
 *  bar are areas that the region included in the past, as New England included Maine. */
const REGION_ROWS = `
ES-AN: Andalusia/Andalucía/Andalousie 37.4 -4.6
ES-AR: Aragon/Aragón/Reino de Aragón 41.5 -0.7
ES-AS: Asturias/Principado de Asturias 43.3 -5.9
ES-IB: Balearic Islands/Islas Baleares/Baleares/Illes Balears 39.6 2.9
ES-CN: Canary Islands/Islas Canarias/Canarias/Canaries 28.3 -15.8
ES-CB: Cantabria/La Montaña/Montañas de Burgos 43.2 -4
ES-CL: Castile and León/Castilla y León/Old Castile/Castilla la Vieja/Reino de León 41.7 -4.8 | ES-CB ES-RI
ES-CM: Castile–La Mancha/Castilla–La Mancha/New Castile/Castilla la Nueva/La Mancha/Reino de Toledo 39.4 -3 | ES-MD
ES-CT: Catalonia/Cataluña/Catalunya/Katalonien 41.8 1.6
ES-EX: Extremadura/Estremadura 39.2 -6.1
ES-GA: Galicia/Reino de Galicia/Galiza 42.7 -7.9
ES-MD: Community of Madrid/Comunidad de Madrid 40.5 -3.7
ES-MC: Region of Murcia/Región de Murcia/Reino de Murcia 38 -1.5
ES-NC: Navarre/Navarra/Reino de Navarra/Nafarroa 42.7 -1.7
ES-PV: Basque Country/País Vasco/Euskadi/Vascongadas/Vizcaya/Biscay/Bizkaia/Guipúzcoa/Gipuzkoa/Álava/Araba 43 -2.6
ES-RI: La Rioja/Rioja 42.3 -2.5
ES-VC: Valencian Community/Comunidad Valenciana/Comunitat Valenciana/Reino de Valencia/Kingdom of Valencia 39.4 -0.7
PT-20: Azores/Açores/Azoren/Islas Azores/Ilhas dos Açores 38.3 -27.6
PT-30: Madeira/Arquipélago da Madeira 32.75 -17
PT-AL: Alentejo 38.4 -7.9
PT-AG: Algarve 37.2 -8.2
PT-MI: Minho 41.7 -8.3
PT-TM: Trás-os-Montes 41.5 -7.1
PT-BE: Beira/Beira Alta/Beira Baixa 40.5 -7.6
FR-BR: Brittany/Bretagne/Bretaña 48.2 -2.9
FR-NO: Normandy/Normandie/Normandía 49 0.2
FR-AL: Alsace/Elsass/Alsacia/Alsace-Lorraine/Elsaß-Lothringen 48.4 7.5
FR-LO: Lorraine/Lothringen/Lorena 48.8 6.2
FR-PR: Provence/Provenza 43.8 5.8
FR-GA: Gascony/Gascogne 43.8 0.2
FR-BU: Burgundy/Bourgogne/Borgoña 47.2 4.6
FR-PO: Poitou 46.6 -0.4
FR-CO: Corsica/Corse/Córcega 42.1 9.1
GB-ENG: England/Inglaterra/Angleterre/ENG 52.6 -1.5
GB-SCT: Scotland/Escocia/Alba/Écosse/Schottland/SCT 56.8 -4.2
GB-WLS: Wales/Cymru/Gales/WLS 52.3 -3.7
GB-NIR: Northern Ireland/Ulster/Irlanda del Norte/NIR 54.6 -6.8 | IE
IE-MU: Munster 52.3 -8.8
IE-CN: Connacht/Connaught 53.7 -9
IE-LE: Leinster 53 -6.9
DE-BY: Bavaria/Bayern/Baviera/Franconia/Franken 48.9 11.4 | DE-RP
DE-BW: Baden-Württemberg/Württemberg/Wurttemberg/Baden/Swabia/Schwaben 48.6 9
DE-HE: Hesse/Hessen/Hesse-Darmstadt/Hessen-Darmstadt/Hesse-Kassel/Hesse-Cassel/Hessen-Nassau 50.6 9
DE-NI: Lower Saxony/Niedersachsen/Kingdom of Hanover/Königreich Hannover 52.8 9.1
DE-SN: Saxony/Sachsen/Sajonia 51 13.4 | DE-ST DE-TH
DE-ST: Saxony-Anhalt/Sachsen-Anhalt/Anhalt 51.9 11.7
DE-TH: Thuringia/Thüringen/Turingia 50.9 11
DE-RP: Rhineland-Palatinate/Rheinland-Pfalz/Palatinate/Pfalz/Rhineland/Rheinland/Rheinpfalz 49.9 7.4 | DE-NW DE-SL DE-BW DE-HE
DE-NW: North Rhine-Westphalia/Nordrhein-Westfalen/Westphalia/Westfalen/Lippe 51.5 7.6
DE-SH: Schleswig-Holstein/Holstein/Schleswig 54.2 9.8 | DK
DE-MV: Mecklenburg/Mecklenburg-Vorpommern/Mecklenburg-Schwerin/Mecklenburg-Strelitz 53.8 12.3
DE-BB: Brandenburg/Mark Brandenburg 52.4 13.3
DE-SL: Saarland 49.4 6.9
NL-FR: Friesland/Frisia/Fryslân 53.1 5.8
NL-ZE: Zeeland/Zelanda 51.5 3.8
BE-FL: Flanders/Vlaanderen/Flandes/Flandre 51 3.8
IT-SI: Sicily/Sicilia/Sizilien/Kingdom of Sicily/Regno di Sicilia 37.6 14.1
IT-SA: Sardinia/Sardegna/Cerdeña 40.1 9
IT-CM: Campania 40.8 14.9
IT-CB: Calabria 39 16.5
IT-PU: Apulia/Puglia 41 16.6
IT-BA: Basilicata/Lucania 40.5 16.1
IT-AB: Abruzzo/Abruzzi/Molise 42.1 13.9
IT-LA: Lazio/Latium 41.9 12.8
IT-TO: Tuscany/Toscana 43.4 11.1
IT-LI: Liguria 44.3 8.6
IT-LO: Lombardy/Lombardia/Lombardía 45.6 9.8
IT-PI: Piedmont/Piemonte 45 7.9
IT-VE: Veneto/Republic of Venice/Repubblica di Venezia 45.5 11.8
IT-ER: Emilia-Romagna 44.6 11.1
IT-FV: Friuli/Friuli-Venezia Giulia 46.1 13.1
IT-MA: Marche 43.4 13.1
CH-TI: Ticino 46.3 8.8
AT-TI: Tyrol/Tirol 47.2 11.4
SE-SM: Småland 57.2 14.7
SE-SK: Skåne/Scania 55.9 13.6
PL-GA: Austrian Galicia/Galicia/Galizien/Galicja/Galitzia/Kingdom of Galicia and Lodomeria 49.9 22.6
PL-SL: Silesia/Schlesien/Śląsk/Upper Silesia/Lower Silesia 50.9 17.2 | CZ-MO
PL-PM: Pomerania/Pommern/Pomorze/Hinterpommern 54 16 | PL-WP DE-MV
PL-WP: West Prussia/Westpreußen 53.8 18.6
PL-OP: East Prussia/Ostpreußen/Masuria 54 21.2
CZ-BO: Bohemia/Böhmen/Čechy/Kingdom of Bohemia 49.9 14.5
CZ-MO: Moravia/Mähren/Morava 49.3 16.9
UA-VO: Volhynia/Volyn/Wołyń/Wolhynien 50.8 25.4 | UA-PO
UA-PO: Podolia/Podole 48.9 27.7
UA-BU: Bukovina/Bukowina 48.1 25.7
UA-CR: Crimea/Krym 45.3 34.3
MD-BE: Bessarabia/Bessarabien 47 28.7
RO-TR: Transylvania/Siebenbürgen/Erdély/Ardeal 46.5 24.4
RO-WA: Wallachia/Walachia 44.6 25.6
HR-DA: Dalmatia/Dalmacija/Dalmacia 43.6 16.5
RU-VO: Volga Region/Volga German Colonies 51 46
LB-ML: Mount Lebanon/Monte Líbano 34 35.75
IL-GA: Galilee/Galilea/HaGalil 32.8 35.4
IN-PB: Punjab 31 75.2 | PK
IN-BN: Bengal/Bengala/West Bengal 23.2 88 | BD
CN-GD: Guangdong/Kwangtung 23.4 113.4
CN-FJ: Fujian/Fukien 26 118
US-AL: Alabama/Ala 32.8 -86.8
US-AK: Alaska/Russian America 64.4 -152
US-AZ: Arizona/Ariz/Pimería Alta 34.3 -111.7
US-AR: Arkansas/Ark 34.8 -92.4
US-CA: California/Calif/Alta California 37.2 -119.6
US-CO: Colorado/Colo 39 -105.5
US-CT: Connecticut/Conn 41.6 -72.7
US-DE: Delaware/Del 39 -75.5
US-DC: District of Columbia/DC 38.9 -77.02
US-FL: Florida/Fla/La Florida 28.5 -82
US-GA: Georgia 32.7 -83.4
US-HI: Hawaii/Hawaiʻi/Sandwich Islands 20.6 -157
US-ID: Idaho 44.4 -114.6
US-IL: Illinois/Ill 40 -89.2
US-IN: Indiana/Ind 39.9 -86.3
US-IA: Iowa 42.1 -93.5
US-KS: Kansas/Kans 38.5 -98.4
US-KY: Kentucky/Ky 37.5 -85.3
US-LA: Louisiana/Luisiana/Louisiane 31 -92
US-ME: Maine 45.4 -69.2
US-MD: Maryland 39 -76.8
US-MA: Massachusetts/Mass/Massachusetts Bay/Plymouth Colony/New England 42.3 -71.8 | US-ME US-NH US-RI US-CT US-VT
US-MI: Michigan/Mich 44.4 -85.4
US-MN: Minnesota/Minn 46.3 -94.3
US-MS: Mississippi 32.7 -89.7
US-MO: Missouri 38.4 -92.5
US-MT: Montana 47 -109.6
US-NE: Nebraska/Nebr 41.5 -99.8
US-NV: Nevada 39.3 -116.6
US-NH: New Hampshire 43.7 -71.6
US-NJ: New Jersey/N Jersey 40.2 -74.7
US-NM: New Mexico/Nuevo México/Nuevo Méjico/Santa Fe de Nuevo México/Nuevo Mexico/N Mex/N M/Nouveau-Mexique 34.4 -106.1
US-NY: New York/New York State/New Netherland/Nieuw-Nederland/N Y 42.9 -75.5 | US-NJ
US-NC: North Carolina/N Carolina/N C 35.5 -79.4
US-ND: North Dakota/N Dakota/Dakota 47.5 -100.5
US-OH: Ohio 40.3 -82.8
US-OK: Oklahoma/Okla/Indian Territory 35.6 -97.5
US-OR: Oregon/Oregon Country 43.9 -120.6
US-PA: Pennsylvania/Penna/Penn 40.9 -77.8
US-RI: Rhode Island 41.7 -71.6
US-SC: South Carolina/S Carolina/S C 33.9 -80.9
US-SD: South Dakota/S Dakota 44.4 -100.2
US-TN: Tennessee/Tenn 35.8 -86.3
US-TX: Texas/Tejas/Tex/Republic of Texas/Provincia de Tejas 31.5 -99.3
US-UT: Utah/Deseret 39.3 -111.7
US-VT: Vermont 44 -72.7
US-VA: Virginia 37.5 -78.8 | US-WV
US-WA: Washington/Washington State 47.4 -120.4
US-WV: West Virginia/W Virginia/W Va 38.6 -80.6
US-WI: Wisconsin/Wis 44.6 -89.9
US-WY: Wyoming 43 -107.5
CA-AB: Alberta 54.5 -115
CA-BC: British Columbia 54 -125
CA-MB: Manitoba/Rupert's Land/Red River Colony 53.8 -98.3
CA-NB: New Brunswick/Nouveau-Brunswick 46.6 -66.4
CA-NL: Newfoundland and Labrador/Newfoundland/Terre-Neuve/Terranova/Labrador 48.8 -56
CA-NS: Nova Scotia/Nouvelle-Écosse/Acadia/Acadie/Cape Breton 45.1 -63.3 | CA-NB CA-PE
CA-NT: Northwest Territories 64.3 -119
CA-NU: Nunavut 66 -90
CA-ON: Ontario/Upper Canada/Canada West 45.5 -80
CA-PE: Prince Edward Island/Île-du-Prince-Édouard/Île Saint-Jean 46.35 -63.4
CA-QC: Quebec/Québec/Province de Québec 47.5 -71.8
CA-SK: Saskatchewan 53.5 -106
CA-YT: Yukon/Yukon Territory 63.5 -136
MX-AGU: Aguascalientes 22 -102.4
MX-BCN: Baja California/Lower California 30.5 -115.1
MX-BCS: Baja California Sur 25.8 -111.9
MX-CAM: Campeche 18.9 -90.3
MX-CHP: Chiapas 16.5 -92.5
MX-CHH: Chihuahua 28.8 -106.4
MX-COA: Coahuila/Coahuila de Zaragoza/Nueva Extremadura 27.3 -102
MX-COL: Colima 19.1 -103.9
MX-CMX: Distrito Federal/D F/Mexico City DF 19.3 -99.15
MX-DUR: Durango 24.9 -104.9
MX-GUA: Guanajuato 20.9 -101
MX-GRO: Guerrero 17.6 -99.9
MX-HID: Hidalgo 20.5 -98.9
MX-JAL: Jalisco 20.6 -103.7
MX-MEX: State of Mexico/Estado de México/Edomex 19.35 -99.7 | MX-CMX MX-HID MX-MOR MX-GRO
MX-MIC: Michoacán/Michoacán de Ocampo 19.2 -101.9
MX-MOR: Morelos 18.75 -99.1
MX-NAY: Nayarit 21.8 -104.9
MX-NLE: Nuevo León/Nuevo Reino de León 25.6 -99.9
MX-OAX: Oaxaca 17 -96.6
MX-PUE: Puebla 19 -97.9
MX-QUE: Querétaro/Querétaro de Arteaga 20.85 -99.85
MX-ROO: Quintana Roo 19.6 -88
MX-SLP: San Luis Potosí 22.6 -100.4
MX-SIN: Sinaloa 25 -107.5
MX-SON: Sonora 29.6 -110.9
MX-TAB: Tabasco 18 -92.6
MX-TAM: Tamaulipas/Nuevo Santander 24.3 -98.6
MX-TLA: Tlaxcala 19.4 -98.2
MX-VER: Veracruz/Veracruz de Ignacio de la Llave 19.4 -96.4
MX-YUC: Yucatán 20.8 -89
MX-ZAC: Zacatecas 23.3 -102.7
AR-CB: Provincia de Córdoba -32.1 -63.8
AR-SF: Provincia de Santa Fe -30.7 -60.9
AR-ER: Entre Ríos -32 -59.2
BR-AC: Acre -9.1 -70.3
BR-AL: Alagoas -9.6 -36.7
BR-AP: Amapá 1.4 -51.8
BR-AM: Amazonas -4.2 -64.5
BR-BA: Bahia -12.5 -41.7
BR-CE: Ceará -5.2 -39.5
BR-DF: Distrito Federal do Brasil -15.8 -47.8
BR-ES: Espírito Santo -19.6 -40.6
BR-GO: Goiás -15.9 -49.6
BR-MA: Maranhão -5.1 -45.3
BR-MT: Mato Grosso -13 -56
BR-MS: Mato Grosso do Sul -20.5 -54.8
BR-MG: Minas Gerais/Minas Geraes -18.5 -44.6
BR-PA: Pará/Grão-Pará -4 -53
BR-PB: Paraíba/Parahyba -7.2 -36.7
BR-PR: Paraná -24.6 -51.6
BR-PE: Pernambuco/Capitania de Pernambuco -8.4 -37.6
BR-PI: Piauí -7.4 -43
BR-RJ: State of Rio de Janeiro/Estado do Rio de Janeiro/Guanabara -22.3 -42.7
BR-RN: Rio Grande do Norte -5.7 -36.6
BR-RS: Rio Grande do Sul -29.7 -53.2
BR-RO: Rondônia -10.9 -62.8
BR-RR: Roraima 2 -61.4
BR-SC: Santa Catarina -27.2 -50.5
BR-SP: State of São Paulo/Estado de São Paulo -22.3 -48.8
BR-SE: Sergipe -10.6 -37.4
BR-TO: Tocantins -10.2 -48.3
`;

/** Towns by region or country code. `UA@PL-GA` is a town in today's Ukraine that belonged to
 *  the region `PL-GA`, so both `Lemberg, Galicia` and `Lviv, Ukraine` resolve. */
const TOWN_ROWS = `
ES-AN: Seville/Sevilla/Séville/Hispalis/Triana 37.39 -5.99; Cádiz/Cadiz/Cadix 36.53 -6.29; Córdoba/Cordova/Cordoue 37.88 -4.78; Granada/Grenada 37.18 -3.6; Málaga 36.72 -4.42; Jaén 37.77 -3.79; Huelva 37.26 -6.95; Almería 36.84 -2.46; Jerez de la Frontera/Jerez/Xerez 36.69 -6.13; Sanlúcar de Barrameda/Sanlúcar 36.78 -6.35; Palos de la Frontera/Palos 37.23 -6.89; Moguer 37.27 -6.84; Écija 37.54 -5.08; Carmona 37.47 -5.64; Úbeda 38.01 -3.37; Baeza 37.99 -3.47; Antequera 37.02 -4.56; Ronda 36.74 -5.17; Utrera 37.18 -5.78; Osuna 37.24 -5.1; Lucena 37.41 -4.49
ES-AR: Zaragoza/Saragossa/Saragosse 41.65 -0.88; Huesca 42.14 -0.41; Teruel 40.34 -1.11; Calatayud 41.35 -1.64; Tarazona 41.9 -1.72; Jaca 42.57 -0.55
ES-AS: Oviedo 43.36 -5.85; Gijón 43.54 -5.66; Avilés 43.56 -5.92
ES-IB: Palma de Mallorca/Palma/Mallorca/Majorca 39.57 2.65; Mahón/Maó/Menorca/Minorca 39.89 4.27; Ibiza/Eivissa 38.91 1.43
ES-CN: San Cristóbal de La Laguna/La Laguna/Tenerife/Teneriffe/Isla de Tenerife 28.49 -16.32; Santa Cruz de Tenerife/Santa Cruz 28.47 -16.25; Las Palmas de Gran Canaria/Las Palmas/Gran Canaria 28.12 -15.43; Santa Cruz de La Palma/La Palma 28.68 -17.76; La Orotava/Orotava 28.39 -16.52; Garachico 28.37 -16.76; Icod de los Vinos/Icod 28.37 -16.71; Telde 28 -15.42; Gáldar 28.14 -15.65; Teguise/Lanzarote 29.06 -13.56; Puerto del Rosario/Fuerteventura 28.5 -13.86; San Sebastián de la Gomera/La Gomera 28.09 -17.11; Valverde/El Hierro 27.81 -17.92
ES-CB: Santander 43.46 -3.81; Laredo 43.41 -3.42; Santillana del Mar/Santillana 43.39 -4.11
ES-CL: Salamanca 40.97 -5.66; León/Leon 42.6 -5.57; Burgos 42.34 -3.7; Valladolid 41.65 -4.72; Ávila 40.66 -4.7; Segovia 40.95 -4.12; Soria 41.76 -2.47; Zamora 41.5 -5.74; Palencia 42.01 -4.53; Medina del Campo 41.31 -4.91; Tordesillas 41.5 -5; Ciudad Rodrigo 40.6 -6.53; Astorga 42.46 -6.06; Ponferrada 42.55 -6.6; Béjar 40.39 -5.76; Miranda de Ebro 42.69 -2.95; Toro 41.52 -5.39
ES-CM: Toledo/Tolède 39.86 -4.02; Ciudad Real 38.99 -3.93; Cuenca 40.07 -2.14; Guadalajara 40.63 -3.17; Albacete 38.99 -1.86; Talavera de la Reina/Talavera 39.96 -4.83; Almagro 38.89 -3.71; Ocaña 39.96 -3.5; Sigüenza 41.07 -2.64
ES-CT: Barcelona/Barcelone 41.39 2.17; Girona/Gerona 41.98 2.82; Tarragona 41.12 1.25; Lleida/Lérida 41.62 0.63; Reus 41.15 1.11; Tortosa 40.81 0.52; Vic/Vich 41.93 2.25; Manresa 41.73 1.83
ES-EX: Cáceres 39.48 -6.37; Badajoz 38.88 -6.97; Mérida 38.92 -6.34; Trujillo/Truxillo 39.46 -5.88; Plasencia 40.03 -6.09; Medellín 38.96 -5.96; Zafra 38.43 -6.42; Jerez de los Caballeros 38.32 -6.77; Guadalupe 39.45 -5.33; Alburquerque 39.22 -7; Llerena 38.24 -6.02; Hervás 40.27 -5.86; Don Benito 38.96 -5.86; Fregenal de la Sierra/Fregenal 38.17 -6.65; Alcántara 39.72 -6.88
ES-GA: Santiago de Compostela/Compostela/Santiago 42.88 -8.54; A Coruña/La Coruña/Coruña/Corunna 43.37 -8.4; Vigo 42.23 -8.72; Lugo 43.01 -7.56; Ourense/Orense 42.34 -7.86; Pontevedra 42.43 -8.64; Ferrol/El Ferrol 43.48 -8.23; Tui/Tuy 42.05 -8.64
ES-MD: Madrid/Villa de Madrid 40.42 -3.7; Alcalá de Henares/Alcalá 40.48 -3.36
ES-MC: Murcia 37.98 -1.13; Cartagena 37.61 -0.99; Lorca 37.67 -1.7
ES-NC: Pamplona/Iruña/Pampelune 42.82 -1.64; Tudela 42.06 -1.61; Estella/Lizarra 42.67 -2.03
ES-PV: Bilbao/Bilbo 43.26 -2.93; Vitoria-Gasteiz/Vitoria/Gasteiz 42.85 -2.67; San Sebastián/Donostia 43.32 -1.98; Guernica/Gernika 43.31 -2.68; Durango 43.17 -2.63; Bermeo 43.42 -2.72; Oñati/Oñate 43.03 -2.41; Azpeitia 43.18 -2.27; Balmaseda/Valmaseda 43.19 -3.19
ES-RI: Logroño 42.47 -2.45; Calahorra 42.3 -1.96; Haro 42.58 -2.85
ES-VC: Valencia/València/Valence 39.47 -0.38; Alicante/Alacant 38.35 -0.48; Castellón de la Plana/Castellón/Castelló 39.99 -0.04; Elche/Elx 38.27 -0.7; Xàtiva/Játiva 38.99 -0.52; Sagunto/Murviedro 39.68 -0.27; Orihuela 38.08 -0.95; Gandia/Gandía 38.97 -0.18; Alcoy/Alcoi 38.7 -0.47
ES: Ceuta 35.89 -5.32; Melilla 35.29 -2.94
PT: Lisbon/Lisboa/Lisbonne/Lissabon/Olisipo 38.72 -9.14; Porto/Oporto 41.15 -8.61; Coimbra 40.21 -8.43; Aveiro 40.64 -8.65; Tomar/Thomar 39.6 -8.41; Santarém 39.24 -8.69; Setúbal 38.52 -8.89; Leiria 39.74 -8.81; Sintra/Cintra 38.8 -9.38
PT-MI: Braga 41.55 -8.42; Guimarães 41.44 -8.29; Viana do Castelo 41.69 -8.83
PT-TM: Bragança/Braganza 41.81 -6.76; Vila Real 41.3 -7.74; Chaves 41.74 -7.47
PT-BE: Guarda 40.54 -7.27; Belmonte 40.36 -7.35; Viseu 40.66 -7.91; Covilhã 40.28 -7.5; Castelo Branco 39.82 -7.49; Trancoso 40.78 -7.35
PT-AL: Évora 38.57 -7.91; Beja 38.02 -7.86; Elvas 38.88 -7.16; Castelo de Vide 39.42 -7.46; Portalegre 39.29 -7.43
PT-AG: Faro 37.02 -7.93; Lagos 37.1 -8.67; Tavira 37.13 -7.65
PT-20: Ponta Delgada/São Miguel 37.74 -25.67; Angra do Heroísmo/Angra/Terceira 38.66 -27.22; Horta/Faial/Fayal 38.53 -28.63; Madalena/Pico 38.54 -28.53; Velas/São Jorge 38.68 -28.21; Santa Cruz das Flores/Flores 39.45 -31.13; Vila do Porto/Santa Maria 36.95 -25.15
PT-30: Funchal 32.65 -16.91; Machico 32.72 -16.77; Câmara de Lobos 32.65 -16.98; Porto Santo 33.06 -16.34
US-NM: *Santa Fe/Santa Fé/Villa de Santa Fe/Villa Real de la Santa Fe/La Villa Real de la Santa Fe de San Francisco de Asís 35.69 -105.94; Taos/Don Fernando de Taos/Fernando de Taos/San Fernando de Taos/Fernández de Taos 36.41 -105.57; Taos Pueblo/San Gerónimo de Taos 36.44 -105.55; Ranchos de Taos 36.36 -105.61; *Albuquerque/Alburquerque/Villa de Alburquerque/Villa de Albuquerque/San Felipe de Neri de Albuquerque 35.09 -106.65; Los Ranchos de Albuquerque/Los Ranchos 35.16 -106.65; Española/La Española/Espanola 35.99 -106.08; Ohkay Owingeh/San Juan Pueblo/San Juan de los Caballeros/San Juan 36.05 -106.07; Santa Cruz de la Cañada/Santa Cruz/La Cañada 35.99 -106.04; Bernalillo 35.3 -106.55; Belén/Nuestra Señora de Belén 34.66 -106.77; Socorro 34.06 -106.89; Las Vegas/Nuestra Señora de los Dolores de Las Vegas 35.59 -105.22; Mora/Santa Gertrudis de lo de Mora 35.97 -105.33; Chimayó/Santuario de Chimayó/Plaza del Cerro 36 -105.94; Abiquiú/Santo Tomás de Abiquiú 36.21 -106.32; Mesilla/La Mesilla 32.27 -106.8; Las Cruces 32.31 -106.78; Doña Ana 32.39 -106.81; Truchas/Las Truchas 36.04 -105.81; Las Trampas/Trampas 36.13 -105.76; Córdova/Cordova 36.01 -105.86; Peñasco 36.17 -105.69; Picuris/Picurís/San Lorenzo de Picurís 36.2 -105.71; Pecos 35.57 -105.68; San Miguel del Vado/San Miguel del Bado 35.37 -105.45; Anton Chico/Antón Chico 35.2 -105.14; Galisteo 35.39 -105.95; La Ciénega/La Cienega 35.56 -106.13; Los Cerrillos/Cerrillos 35.44 -106.13; Algodones 35.38 -106.48; Corrales 35.24 -106.61; Tomé/Tome 34.74 -106.73; Los Lunas 34.81 -106.73; Isleta/San Agustín de la Isleta 34.91 -106.69; Sandia Pueblo/Sandia 35.25 -106.57; Kewa/Santo Domingo Pueblo/Santo Domingo 35.51 -106.36; Cochiti/Cochití 35.61 -106.35; Jemez/Jémez/San Diego de Jémez 35.61 -106.73; Acoma/Ácoma/San Esteban de Ácoma 34.9 -107.58; Laguna 35.04 -107.39; Zuni/Zuñi 35.07 -108.85; Seboyeta/Cebolleta 35.21 -107.39; Cubero 35.09 -107.52; San Ildefonso 35.89 -106.12; Santa Clara Pueblo/Santa Clara 35.97 -106.09; Nambé 35.89 -105.98; Pojoaque 35.89 -106.02; Tesuque 35.76 -105.93; Dixon/Embudo 36.2 -105.89; Ojo Caliente 36.3 -106.05; El Rito 36.34 -106.19; Tierra Amarilla 36.7 -106.55; Los Ojos 36.73 -106.57; Arroyo Hondo 36.53 -105.67; Questa/San Antonio del Río Colorado 36.7 -105.59; Cimarron 36.51 -104.92; Raton/Ratón 36.9 -104.44; Clayton 36.45 -103.18; Roswell 33.39 -104.52; Lincoln/La Placita 33.49 -105.38; Tularosa 33.07 -106.02; Alamogordo 32.9 -105.96; Carlsbad 32.42 -104.23; Silver City 32.77 -108.28; Deming 32.27 -107.76; Gallup 35.53 -108.74; Farmington 36.73 -108.22; Los Alamos 35.89 -106.31; Santa Rosa 34.94 -104.68; Puerto de Luna 34.83 -104.62; Clovis 34.4 -103.2; Tucumcari 35.17 -103.72; Manzano 34.65 -106.34
US-TX: *El Paso 31.76 -106.49; San Elizario/San Elceario 31.58 -106.27; *San Antonio/San Antonio de Béxar/Béxar/Bexar 29.42 -98.49; Galveston/Gálveston 29.3 -94.8; Houston 29.76 -95.37; Austin 30.27 -97.74; Dallas 32.78 -96.8; Fort Worth 32.73 -97.32; *Laredo 27.51 -99.51; Brownsville 25.9 -97.5; Corpus Christi 27.8 -97.4; Goliad/La Bahía 28.67 -97.39; Nacogdoches 31.6 -94.66; New Braunfels 29.7 -98.12; Fredericksburg 30.28 -98.87; Victoria 28.81 -97
US-CO: Denver 39.74 -104.98; Pueblo 38.25 -104.61; Trinidad 37.17 -104.5; San Luis 37.2 -105.42; Conejos/Antonito 37.08 -106.01; Colorado Springs 38.83 -104.82
US-AZ: Tucson 32.22 -110.97; Tubac 31.61 -111.05; Phoenix 33.45 -112.07
US-CA: Los Angeles/Pueblo de Los Ángeles 34.05 -118.24; San Francisco/Yerba Buena 37.77 -122.42; San Diego 32.72 -117.16; Monterey 36.6 -121.89; Santa Barbara/Santa Bárbara 34.42 -119.7; San Jose 37.34 -121.89; Sacramento 38.58 -121.49; Sonoma 38.29 -122.46
US-LA: New Orleans/Nueva Orleans/La Nouvelle-Orléans/Nouvelle-Orléans 29.95 -90.07; Natchitoches 31.76 -93.09; Baton Rouge 30.45 -91.15; Lafayette 30.22 -92.02
US-FL: St. Augustine/San Agustín/San Agustín de la Florida 29.89 -81.31; Pensacola 30.42 -87.22; Tampa/Ybor City 27.95 -82.46; Miami 25.77 -80.19; Key West/Cayo Hueso 24.56 -81.78; Jacksonville 30.33 -81.66
US-NY: New York City/New York/NYC/Manhattan/New Amsterdam/Nieuw Amsterdam/Nueva York/Ellis Island/Castle Garden 40.71 -74.01; Brooklyn 40.65 -73.95; Bronx/The Bronx 40.85 -73.87; Queens 40.68 -73.84; Albany/Fort Orange 42.65 -73.76; Buffalo 42.89 -78.88; Rochester 43.15 -77.62
US-MA: *Boston 42.36 -71.06; Plymouth/Plimoth 41.96 -70.67; Salem 42.52 -70.9; New Bedford 41.64 -70.93; Fall River 41.7 -71.16; Worcester 42.26 -71.8; Lowell 42.63 -71.32; Cambridge 42.37 -71.11
US-CT: Hartford 41.76 -72.69; New Haven 41.31 -72.93
US-RI: Providence 41.82 -71.41; Newport 41.49 -71.31
US-NJ: Newark 40.74 -74.17; Jersey City 40.73 -74.08; Trenton 40.22 -74.74
US-PA: *Philadelphia 39.95 -75.16; Pittsburgh/Pittsburg 40.44 -80; Lancaster 40.04 -76.31; Bethlehem 40.63 -75.37; Scranton 41.41 -75.66
US-MD: *Baltimore 39.29 -76.61; Annapolis 38.98 -76.49
US-VA: Richmond 37.55 -77.46; Jamestown 37.21 -76.78; Norfolk 36.85 -76.29; Alexandria 38.8 -77.05
US-DC: Washington DC/Washington/Georgetown 38.9 -77.04
US-NC: Wilmington 34.23 -77.94; Raleigh 35.77 -78.64
US-SC: Charleston/Charles Town/Charlestown 32.78 -79.93
US-GA: Savannah 32.08 -81.1; Atlanta 33.75 -84.39
US-AL: Mobile 30.69 -88.04; Birmingham 33.52 -86.8
US-MS: Natchez 31.56 -91.4
US-TN: Nashville 36.17 -86.78; Memphis 35.15 -90.05
US-KY: Louisville 38.25 -85.76; Lexington 38.04 -84.46
US-OH: Cincinnati 39.13 -84.51; Cleveland 41.5 -81.7; Columbus 39.96 -83; Toledo 41.66 -83.56
US-IL: Chicago 41.85 -87.65; Springfield 39.8 -89.64
US-MI: Detroit/Fort Pontchartrain 42.33 -83.05
US-WI: Milwaukee 43.04 -87.91
US-MN: Minneapolis 44.98 -93.26; St. Paul 44.94 -93.09
US-MO: St. Louis/Saint-Louis 38.63 -90.2; Independence 39.09 -94.42; Kansas City 39.1 -94.58; Ste. Genevieve 37.98 -90.05
US-KS: Dodge City 37.75 -100.02; Wichita 37.69 -97.34
US-NE: Omaha 41.26 -95.94
US-UT: Salt Lake City/Great Salt Lake City 40.76 -111.89
US-NV: *Las Vegas 36.17 -115.14; Reno 39.53 -119.81
US-WA: Seattle 47.61 -122.33
US-OR: Portland 45.52 -122.68
US-HI: Honolulu 21.31 -157.86
US-AK: Sitka/New Archangel 57.05 -135.33
CA-QC: Québec City/Quebec City/Ville de Québec/Notre-Dame-de-Québec/Québec/Quebec 46.81 -71.21; Montréal/Montreal/Ville-Marie/Notre-Dame-de-Montréal 45.51 -73.59; Trois-Rivières/Three Rivers 46.35 -72.55
CA-ON: Toronto/York Upper Canada 43.7 -79.42; Ottawa/Bytown 45.41 -75.7; Kingston 44.23 -76.48; Hamilton 43.25 -79.85; London 42.98 -81.23
CA-NS: Halifax 44.65 -63.57; Annapolis Royal/Port-Royal 44.74 -65.52; Lunenburg 44.38 -64.32; Grand-Pré/Grand Pré 45.1 -64.31; Louisbourg 45.92 -59.97
CA-NB: Saint John/St. John 45.27 -66.08; Moncton 46.09 -64.8
CA-NL: St. John's 47.56 -52.71
CA-PE: Charlottetown/Port-la-Joye 46.24 -63.13
CA-MB: Winnipeg/Fort Garry/St. Boniface 49.88 -97.15
CA-SK: Regina 50.45 -104.62
CA-AB: Calgary 51.05 -114.09; Edmonton 53.55 -113.47
CA-BC: Vancouver 49.25 -123.12; Victoria 48.43 -123.37
MX-CMX: Mexico City/Ciudad de México/México D F/México DF/CDMX/Tenochtitlan/México-Tenochtitlan/Ciudad de Méjico 19.43 -99.13; Coyoacán 19.35 -99.16
MX-ZAC: Zacatecas/Nuestra Señora de los Zacatecas/Minas de los Zacatecas 22.77 -102.58; Sombrerete 23.63 -103.64; Fresnillo 23.17 -102.87; Jerez/Jerez de García Salinas 22.65 -102.99; Nochistlán 21.36 -102.85
MX-CHH: Chihuahua/San Felipe el Real de Chihuahua 28.64 -106.09; Ciudad Juárez/El Paso del Norte/Paso del Norte/Nuestra Señora de Guadalupe del Paso/Guadalupe del Paso/Juárez 31.74 -106.49; Hidalgo del Parral/Parral/San José del Parral 26.93 -105.67; Santa Bárbara 26.8 -105.82; Janos 30.89 -108.19; Casas Grandes 30.37 -107.95; Ojinaga/Presidio del Norte/La Junta de los Ríos 29.56 -104.42; Allende/Valle de San Bartolomé 26.94 -105.39
MX-DUR: Durango/Victoria de Durango/Guadiana 24.02 -104.67; Nombre de Dios 23.85 -104.24
MX-NLE: Monterrey 25.67 -100.31; Cerralvo 26.09 -99.61
MX-COA: Saltillo/Villa de Santiago del Saltillo 25.42 -101; Parras de la Fuente/Parras 25.44 -102.18; Monclova 26.91 -101.42
MX-JAL: *Guadalajara 20.68 -103.35; Lagos de Moreno 21.36 -101.93; Tepatitlán 20.82 -102.76
MX-PUE: Puebla de los Ángeles/Puebla 19.04 -98.2; Cholula 19.06 -98.3; Tehuacán 18.46 -97.39
MX-VER: Veracruz/Vera Cruz/Villa Rica de la Vera Cruz/San Juan de Ulúa 19.18 -96.13; Xalapa/Jalapa 19.53 -96.92; Orizaba 18.85 -97.1; Córdoba 18.88 -96.92
MX-OAX: Oaxaca de Juárez/Oaxaca/Antequera de Oaxaca/Antequera 17.06 -96.73
MX-YUC: *Mérida 20.98 -89.62; Valladolid 20.69 -88.2; Izamal 20.93 -89.02
MX-CAM: Campeche/San Francisco de Campeche 19.84 -90.52
MX-CHP: San Cristóbal de las Casas/Ciudad Real de Chiapa 16.73 -92.64
MX-QUE: Santiago de Querétaro/Querétaro 20.59 -100.39
MX-GUA: Guanajuato/Santa Fe de Guanajuato 21.02 -101.26; León/León de los Aldama 21.13 -101.67; San Miguel de Allende/San Miguel el Grande 20.92 -100.74; Celaya 20.53 -100.82; Dolores Hidalgo/Dolores 21.16 -100.93
MX-SLP: San Luis Potosí 22.15 -100.98
MX-AGU: Aguascalientes/Villa de la Asunción de las Aguas Calientes 21.88 -102.29
MX-MIC: Morelia/Valladolid de Michoacán/Valladolid 19.7 -101.18; Pátzcuaro 19.51 -101.61
MX-MEX: Toluca 19.29 -99.66; Texcoco/Tezcoco 19.51 -98.88
MX-MOR: Cuernavaca 18.92 -99.23
MX-GRO: Taxco 18.56 -99.6; Acapulco 16.85 -99.91
MX-TLA: Tlaxcala 19.32 -98.24
MX-HID: Pachuca/Real de Pachuca 20.12 -98.73
MX-TAM: Tampico 22.26 -97.86; Matamoros 25.88 -97.5; Camargo 26.31 -98.83
MX-SIN: Culiacán/San Miguel de Culiacán 24.79 -107.39; Mazatlán 23.23 -106.42
MX-SON: Álamos 27.02 -108.94; Hermosillo/Pitic 29.1 -110.98; Arizpe 30.34 -110.17
MX-BCS: La Paz 24.14 -110.31; Loreto 26.01 -111.35
MX-BCN: Tijuana 32.5 -117
MX-NAY: Tepic 21.51 -104.89; Compostela 21.24 -104.9
MX-COL: Colima 19.24 -103.73
MX-TAB: Villahermosa 17.99 -92.93
CU: *Havana/La Habana/Habana/San Cristóbal de La Habana/La Havane 23.13 -82.38; Santiago de Cuba/Santiago 20.02 -75.82; Trinidad 21.8 -79.98; Matanzas 23.04 -81.58; Camagüey/Puerto Príncipe 21.38 -77.92; Bayamo 20.38 -76.64; Cienfuegos 22.15 -80.44
DO: *Santo Domingo/Ciudad Trujillo 18.47 -69.89; Santiago de los Caballeros/Santiago 19.45 -70.7; La Vega/Concepción de la Vega 19.22 -70.53
PR: *San Juan/San Juan Bautista 18.47 -66.11; Ponce 18.01 -66.61; Mayagüez 18.2 -67.14; San Germán 18.08 -67.05; Arecibo 18.47 -66.72
JM: Kingston 18 -76.79; Spanish Town/Santiago de la Vega 17.99 -76.96
HT: Port-au-Prince/Puerto Príncipe 18.54 -72.34; Cap-Haïtien/Cap-Français 19.76 -72.2
CW: Willemstad 12.11 -68.93
BB: Bridgetown 13.11 -59.62
TT: Port of Spain 10.67 -61.52
GT: Guatemala City/Ciudad de Guatemala/Nueva Guatemala de la Asunción 14.64 -90.51; Antigua Guatemala/Antigua/Santiago de Guatemala 14.56 -90.73
SV: San Salvador 13.69 -89.19
HN: Tegucigalpa 14.08 -87.21; Comayagua 14.45 -87.64; Trujillo 15.92 -85.95
NI: Granada 11.93 -85.96; León 12.43 -86.88; Managua 12.13 -86.25
CR: San José 9.93 -84.08; Cartago 9.86 -83.92
PA: Panama City/Ciudad de Panamá/Panamá Viejo 8.99 -79.52; Portobelo/Portobello 9.55 -79.65
CO: Bogotá/Santa Fe de Bogotá/Santafé de Bogotá 4.61 -74.08; Cartagena de Indias/Cartagena 10.4 -75.51; *Medellín 6.25 -75.56; Cali/Santiago de Cali 3.44 -76.52; Popayán 2.44 -76.61; Tunja 5.54 -73.36; Santa Marta 11.24 -74.2; Barranquilla 10.97 -74.78
VE: Caracas/Santiago de León de Caracas 10.49 -66.88; Maracaibo 10.65 -71.64; Valencia 10.16 -68; Mérida 8.59 -71.14; Coro/Santa Ana de Coro 11.4 -69.67; Cumaná 10.45 -64.18
EC: Quito/San Francisco de Quito -0.23 -78.52; Guayaquil -2.2 -79.89; Cuenca -2.9 -79
PE: *Lima/Ciudad de los Reyes/Los Reyes -12.04 -77.03; Cusco/Cuzco/Qosqo -13.53 -71.97; Arequipa -16.4 -71.54; Trujillo -8.12 -79.03; Cajamarca -7.16 -78.5; Ayacucho/Huamanga/Guamanga -13.16 -74.22; Callao/El Callao -12.06 -77.13; Piura -5.19 -80.63; Puno -15.84 -70.02
BO: Potosí/Villa Imperial de Potosí -19.58 -65.75; Sucre/Chuquisaca/Charcas/La Plata de los Charcas -19.03 -65.26; *La Paz/Nuestra Señora de La Paz -16.5 -68.15; Cochabamba -17.39 -66.16; Santa Cruz de la Sierra/Santa Cruz -17.79 -63.18
CL: *Santiago/Santiago de Chile/Santiago del Nuevo Extremo -33.46 -70.65; Valparaíso -33.04 -71.63; Concepción -36.83 -73.05; La Serena -29.9 -71.25
AR: *Buenos Aires/Ciudad Autónoma de Buenos Aires -34.61 -58.38; Mendoza -32.89 -68.83; Salta -24.79 -65.41; San Miguel de Tucumán/Tucumán -26.82 -65.22; San Juan -31.54 -68.54; La Plata -34.92 -57.95
AR-CB: Córdoba/Córdoba de la Nueva Andalucía -31.41 -64.18
AR-SF: Santa Fe/Santa Fe de la Vera Cruz -31.65 -60.71; Rosario -32.95 -60.64; Moisés Ville/Moisesville -30.72 -61.48
AR-ER: Paraná -31.73 -60.53
UY: Montevideo -34.9 -56.19; Colonia del Sacramento/Colonia -34.46 -57.84
PY: Asunción/Nuestra Señora de la Asunción -25.29 -57.65
BR-BA: Salvador/São Salvador da Bahia de Todos os Santos/São Salvador da Bahia/Salvador da Bahia/Cidade da Bahia -12.97 -38.49; Ilhéus -14.79 -39.05
BR-PE: Recife/Mauritsstad/Pernambuco -8.05 -34.88; Olinda -8.01 -34.86
BR-RJ: *Rio de Janeiro/São Sebastião do Rio de Janeiro -22.91 -43.2; Petrópolis -22.51 -43.18
BR-SP: *São Paulo/São Paulo de Piratininga -23.55 -46.64; Santos -23.96 -46.33; São Vicente -23.96 -46.39
BR-MG: Ouro Preto/Vila Rica -20.39 -43.5; Belo Horizonte -19.92 -43.94; Mariana -20.38 -43.42
BR-RS: Porto Alegre -30.03 -51.23
BR-SC: Florianópolis/Desterro/Nossa Senhora do Desterro -27.6 -48.55; Blumenau -26.92 -49.07
BR-PR: Curitiba -25.43 -49.27
BR-MA: São Luís/São Luís do Maranhão -2.53 -44.3
BR-PA: Belém/Belém do Pará/Santa Maria de Belém -1.46 -48.5
BR-CE: Fortaleza -3.72 -38.54
BR-RN: Natal -5.79 -35.21
BR-PB: João Pessoa -7.12 -34.86
BR-ES: Vitória -20.32 -40.34
BR-AM: Manaus -3.1 -60.02
BR-DF: Brasília -15.78 -47.93
GB-ENG: *London/Londres/Londinium 51.51 -0.13; Liverpool 53.41 -2.98; Manchester 53.48 -2.24; Bristol 51.45 -2.6; *Plymouth 50.37 -4.14; Southampton 50.9 -1.4; *Birmingham 52.48 -1.9; Leeds 53.8 -1.55; York 53.96 -1.08; Norwich 52.63 1.3; Exeter 50.72 -3.53; Newcastle upon Tyne/Newcastle 54.97 -1.61; Hull/Kingston upon Hull 53.74 -0.34; *Cambridge 52.2 0.12; Oxford 51.75 -1.26; Canterbury 51.28 1.08; Dover 51.13 1.31; Boston 52.98 -0.02; Lancaster 54.05 -2.8; Penzance 50.12 -5.54
GB-SCT: Edinburgh/Edimburgo 55.95 -3.2; Glasgow 55.86 -4.25; Aberdeen 57.14 -2.1; Inverness 57.48 -4.22; Dundee 56.47 -2.97; Stornoway 58.21 -6.39
GB-WLS: Cardiff/Caerdydd 51.48 -3.18; Swansea/Abertawe 51.62 -3.94
GB-NIR: Belfast 54.6 -5.93; Derry/Londonderry 55 -7.31; Armagh 54.35 -6.65
IE: Dublin/Baile Átha Cliath 53.33 -6.25; Letterkenny/Donegal 54.95 -7.73
IE-LE: Kilkenny 52.65 -7.25; Wexford 52.34 -6.46; Drogheda 53.72 -6.35
IE-MU: Cork/Corcaigh 51.9 -8.47; Cobh/Queenstown/Cove of Cork 51.85 -8.29; Limerick 52.66 -8.62; Waterford 52.26 -7.11; Tralee/Kerry 52.27 -9.7; Ennis/Clare 52.84 -8.98; Tipperary 52.47 -8.16
IE-CN: Galway/Gaillimh 53.27 -9.05; Sligo 54.27 -8.47; Westport/Mayo 53.8 -9.52; Roscommon 53.63 -8.19
FR: *Paris/París 48.85 2.35; Bordeaux/Burdeos 44.84 -0.58; Marseille/Marseilles/Marsella 43.3 5.38; La Rochelle 46.17 -1.15; Lyon/Lyons 45.75 4.85; Toulouse/Tolosa 43.6 1.44; Bayonne/Bayona 43.49 -1.47; Perpignan/Perpiñán 42.7 2.9; Nice/Niza 43.7 7.27; Orléans 47.9 1.9; Tours 47.39 0.69; Reims 49.27 4.03
FR-BR: Nantes 47.22 -1.55; Saint-Malo 48.65 -2.01; Brest 48.39 -4.49; Rennes 48.11 -1.67; Lorient 47.75 -3.37
FR-NO: Le Havre 49.49 0.11; Rouen/Ruan 49.44 1.1; Dieppe 49.92 1.08; Cherbourg 49.64 -1.62; Honfleur 49.42 0.23; Caen 49.19 -0.36
FR-AL: Strasbourg/Straßburg/Estrasburgo 48.58 7.75; Colmar 48.08 7.36; Mulhouse/Mülhausen 47.75 7.34
FR-LO: Metz 49.12 6.17; Nancy 48.68 6.18
FR-PR: Avignon/Aviñón 43.95 4.81
FR-PO: Poitiers 46.58 0.34; Loudun 47.01 0.08
FR-CO: Ajaccio 41.92 8.74
DE: Bremen/Freie Hansestadt Bremen/Brema 53.08 8.81; Bremerhaven 53.55 8.58; Hamburg/Hamburgo/Hambourg 53.55 10; Berlin/Berlín 52.52 13.41
DE-HE: Frankfurt am Main/Frankfurt/Francfort 50.12 8.68; Kassel/Cassel 51.32 9.5; Darmstadt 49.87 8.65; Fulda 50.55 9.68
DE-NW: Cologne/Köln/Colonia 50.93 6.95; Münster 51.96 7.63; Düsseldorf 51.22 6.78; Bielefeld 52.03 8.53
DE-BY: Munich/München 48.14 11.58; Nuremberg/Nürnberg 49.45 11.08; Augsburg 48.37 10.9; Würzburg 49.79 9.95; Regensburg/Ratisbon 49.02 12.1
DE-BW: Stuttgart 48.78 9.18; Heidelberg 49.41 8.69; Karlsruhe 49.01 8.4; Freiburg/Freiburg im Breisgau 48 7.85; Ulm 48.4 9.99
DE-SN: Leipzig 51.34 12.37; Dresden 51.05 13.74; Chemnitz 50.84 12.92
DE-NI: Hanover/Hannover 52.37 9.73; Oldenburg 53.14 8.21; Osnabrück 52.27 8.05; Emden 53.37 7.21; Braunschweig/Brunswick 52.27 10.53
DE-RP: Mainz/Mayence 49.98 8.27; Worms 49.64 8.36; Trier/Trèves 49.76 6.64; Speyer 49.32 8.43; Kaiserslautern 49.44 7.77
DE-SH: Kiel 54.32 10.13; Lübeck 53.87 10.69; Altona 53.55 9.93
DE-MV: Rostock 54.09 12.14; Schwerin 53.63 11.41
DE-ST: Magdeburg 52.13 11.62
DE-TH: Erfurt 50.98 11.03
NL: Amsterdam 52.37 4.89; Rotterdam 51.92 4.48; Leiden/Leyden 52.16 4.49; The Hague/Den Haag/La Haya/s-Gravenhage 52.08 4.3; Utrecht 52.09 5.12; Groningen 53.22 6.57; Haarlem 52.38 4.64
NL-ZE: Middelburg 51.5 3.61; Vlissingen/Flushing 51.44 3.57
NL-FR: Leeuwarden 53.2 5.81
BE: Antwerp/Antwerpen/Anvers/Amberes 51.22 4.4; Brussels/Bruxelles/Brussel/Bruselas 50.85 4.35; Liège/Lüttich 50.63 5.57
BE-FL: Bruges/Brugge/Brujas 51.21 3.22; Ghent/Gent/Gante/Gand 51.05 3.72
LU: Luxembourg City 49.61 6.13
CH: Zürich/Zurich 47.37 8.55; Bern/Berne/Berna 46.95 7.45; Basel/Bâle/Basilea 47.56 7.57; Geneva/Genève/Ginebra/Genf 46.2 6.15; Lucerne/Luzern 47.05 8.31
CH-TI: Lugano 46.01 8.96
AT: Vienna/Wien/Viena/Vienne 48.21 16.37; Salzburg/Salzburgo 47.8 13.04; Graz 47.07 15.45; Linz 48.31 14.29
AT-TI: Innsbruck 47.26 11.39
IT-CM: Naples/Napoli/Nápoles/Neapel 40.85 14.27; Salerno 40.68 14.77; Avellino 40.91 14.79; Caserta 41.07 14.33; Benevento 41.13 14.78
IT-SI: Palermo 38.12 13.36; Messina/Mesina 38.19 15.55; Catania 37.49 15.07; Agrigento/Girgenti 37.31 13.58; Trapani 38.02 12.51; Syracuse/Siracusa 37.08 15.28; Corleone 37.81 13.3
IT-CB: Reggio Calabria/Reggio di Calabria 38.11 15.65; Cosenza 39.3 16.25; Catanzaro 38.88 16.6
IT-PU: Bari 41.12 16.87; Lecce 40.36 18.17; Foggia 41.46 15.54
IT-BA: Potenza 40.64 15.81; Matera 40.67 16.6
IT-AB: Campobasso 41.56 14.66; L'Aquila/Aquila 42.35 13.4; Chieti 42.35 14.17
IT-LA: *Rome/Roma/Rom 41.89 12.51
IT-TO: Florence/Firenze/Florencia/Florenz 43.78 11.25; Livorno/Leghorn/Liorna 43.55 10.31; Pisa 43.71 10.4; Lucca 43.84 10.5; Siena 43.32 11.33
IT-LI: Genoa/Genova/Génova/Genua 44.41 8.93; La Spezia 44.1 9.82
IT-LO: Milan/Milano/Milán/Mailand 45.46 9.19; Mantua/Mantova 45.16 10.79; Bergamo 45.7 9.67
IT-PI: Turin/Torino/Turín 45.07 7.69
IT-VE: Venice/Venezia/Venecia/Venedig 45.44 12.33; Padua/Padova 45.41 11.88; Verona 45.44 10.99
IT-ER: Bologna/Bolonia 44.49 11.34; Ferrara 44.84 11.62; Parma 44.8 10.33
IT-FV: Trieste/Triest 45.65 13.78; Udine 46.07 13.24
IT-MA: Ancona 43.62 13.51
IT-SA: Cagliari 39.22 9.12; Sassari 40.73 8.56
MT: Valletta/La Valletta 35.9 14.51
SE: Stockholm/Estocolmo 59.33 18.07; Gothenburg/Göteborg/Gotemburgo 57.71 11.97; Uppsala 59.86 17.64
SE-SK: Malmö 55.61 13; Lund 55.71 13.19
SE-SM: Växjö 56.88 14.81; Jönköping 57.78 14.16
NO: Oslo/Christiania/Kristiania 59.91 10.75; Bergen 60.39 5.32; Trondheim/Nidaros/Trondhjem 63.43 10.4; Stavanger 58.97 5.73
DK: Copenhagen/København/Copenhague/Kopenhagen 55.68 12.57; Aarhus/Århus 56.16 10.21; Odense 55.4 10.39; Aalborg/Ålborg 57.05 9.92
FI: Helsinki/Helsingfors 60.17 24.94; Turku/Åbo 60.45 22.27; Vaasa/Vasa 63.1 21.62; Vyborg/Viipuri 60.71 28.75
IS: Reykjavík 64.14 -21.9
PL: Warsaw/Warszawa/Warschau/Varsovia/Варшава/Varshava 52.23 21.01; Łódź/Lodz 51.77 19.47; Lublin 51.25 22.57; Białystok/Bialystok 53.13 23.16; Poznań/Posen 52.41 16.93; Kielce 50.87 20.63; Radom 51.4 21.15; Częstochowa 50.8 19.12; Płock/Plotsk 52.55 19.71; Łomża/Lomza 53.18 22.06; Zamość/Zamosc 50.72 23.25; Chełm/Chelm 51.14 23.47
PL-GA: Kraków/Cracow/Krakau/Cracovia 50.06 19.94; Tarnów 50.01 20.99; Rzeszów/Reisha 50.04 22; Przemyśl/Przemysl 49.78 22.77
PL-SL: Wrocław/Breslau 51.1 17.03; Katowice/Kattowitz 50.26 19.03; Opole/Oppeln 50.67 17.93
PL-PM: Szczecin/Stettin 53.43 14.55
PL-WP: Gdańsk/Danzig 54.35 18.65; Toruń/Thorn 53.01 18.6
PL-OP: Olsztyn/Allenstein 53.78 20.48
LT: Vilnius/Vilna/Wilno/Wilna/Вильна/Vilne 54.69 25.28; Kaunas/Kovno/Kowno/Kovne 54.9 23.91; Šiauliai/Shavli/Shavel 55.93 23.32; Panevėžys/Ponevezh 55.73 24.35
LT@PL-OP: Klaipėda/Memel 55.71 21.14
LV: Riga 56.95 24.11; Daugavpils/Dvinsk/Dünaburg/Dinaburg 55.88 26.53; Liepāja/Libau/Libava 56.5 21.01
EE: Tallinn/Reval 59.44 24.75; Tartu/Dorpat 58.38 26.73
BY: Minsk/Mińsk 53.9 27.57; Grodno/Hrodna 53.69 23.83; Brest-Litovsk/Brest/Brisk/Brześć 52.1 23.7; Pinsk/Pińsk 52.12 26.1; Vitebsk/Vitsebsk 55.19 30.2; Gomel/Homel 52.43 30.98; Mogilev/Mahilyow 53.92 30.34; Bobruisk/Babruysk 53.14 29.22; Slutsk 53.03 27.56
UA: *Odessa/Odesa/Одесса/Одеса 46.48 30.72; Kyiv/Kiev/Kiew/Киев 50.45 30.52; Kharkiv/Kharkov 49.99 36.23; Kherson 46.64 32.62; Mykolaiv/Nikolaev/Nikolayev 46.97 32; Poltava 49.59 34.55; Uman 48.75 30.22; Dnipro/Yekaterinoslav/Ekaterinoslav 48.46 35.04
UA-VO: Zhytomyr/Zhitomir 50.26 28.68; Berdychiv/Berdichev 49.9 28.6; Lutsk/Łuck 50.76 25.34; Rivne/Rovno/Równe 50.62 26.25; Kremenets/Krzemieniec 50.1 25.72
UA-PO: Vinnytsia/Vinnitsa 49.23 28.48; Kamianets-Podilskyi/Kamenets-Podolsk 48.68 26.58
UA-BU: Chernivtsi/Czernowitz/Cernăuți 48.29 25.94
UA-CR: Sevastopol 44.61 33.53; Simferopol 44.96 34.11
UA@PL-GA: Lviv/Lwów/Lemberg/Lvov 49.84 24.02; Ternopil/Tarnopol 49.55 25.59; Ivano-Frankivsk/Stanisławów/Stanislau 48.92 24.71; Brody 50.08 25.15; Drohobych/Drohobycz 49.35 23.51
MD-BE: Chișinău/Kishinev/Kishinew 47.01 28.86; Bălți/Beltsy 47.76 27.93
RU: Moscow/Moskva/Moscú/Moskau/Москва 55.75 37.62; Saint Petersburg/St. Petersburg/Petrograd/Leningrad/San Petersburgo 59.94 30.31; Smolensk 54.78 32.05; Kazan 55.79 49.12; Rostov-on-Don/Rostov 47.23 39.72; Astrakhan 46.35 48.04; Irkutsk 52.3 104.3
RU@PL-OP: Kaliningrad/Königsberg 54.71 20.51
RU-VO: Saratov 51.54 46.01; Engels/Pokrovsk 51.48 46.11
CZ-BO: Prague/Praha/Prag/Praga 50.09 14.42; Plzeň/Pilsen 49.75 13.38; České Budějovice/Budweis 48.97 14.47
CZ-MO: Brno/Brünn 49.2 16.61; Olomouc/Olmütz 49.6 17.25; Ostrava/Mährisch Ostrau 49.83 18.28
SK: Bratislava/Pressburg/Pozsony 48.15 17.11; Košice/Kassa/Kaschau 48.71 21.26; Prešov/Eperjes 49 21.24
HU: Budapest/Buda/Pest/Óbuda 47.5 19.04; Debrecen 47.53 21.62; Szeged 46.25 20.15; Miskolc 48.1 20.78; Pécs/Fünfkirchen 46.08 18.23
RO: Iași/Jassy/Iasi 47.17 27.6; Timișoara/Temesvár/Temeswar 45.75 21.23; Constanța 44.18 28.65; Botoșani 47.75 26.67; Galați/Galatz 45.44 28.05
RO-WA: Bucharest/București/Bucarest/Bukarest 44.43 26.11
RO-TR: Cluj-Napoca/Cluj/Kolozsvár/Klausenburg 46.77 23.6; Sibiu/Hermannstadt/Nagyszeben 45.8 24.14; Brașov/Kronstadt/Brassó 45.65 25.61; Sighet/Sighetu Marmației/Máramarossziget 47.93 23.89
BG: Sofia/Sofía 42.7 23.32; Plovdiv/Philippopolis 42.15 24.75; Ruse/Rustchuk 43.85 25.95; Varna 43.21 27.91
RS: Belgrade/Beograd/Belgrado 44.8 20.47; Novi Sad/Újvidék/Neusatz 45.25 19.84; Niš/Nish 43.32 21.9
HR: Zagreb/Agram 45.81 15.98; Rijeka/Fiume 45.34 14.41
HR-DA: Dubrovnik/Ragusa 42.65 18.09; Split/Spalato 43.51 16.44; Zadar/Zara 44.12 15.24
SI: Ljubljana/Laibach 46.05 14.51; Maribor/Marburg an der Drau 46.55 15.65
BA: Sarajevo 43.85 18.36; Mostar 43.34 17.81
MK: Skopje/Üsküp/Uskub 42 21.43; Bitola/Monastir 41.03 21.33
AL: Tirana 41.33 19.82; Vlorë/Valona 40.47 19.49
GR: Thessaloniki/Salonika/Salonica/Saloniki/Selanik/Salónica/Tesalónica 40.64 22.93; Athens/Athína/Atenas/Athen 37.98 23.73; Corfu/Kerkyra/Corfú 39.62 19.92; Rhodes/Rodos/Rodas 36.44 28.22; Heraklion/Candia/Crete/Creta 35.33 25.14; Patras 38.25 21.73; Chios/Scio 38.37 26.14; Ioannina/Janina 39.66 20.85; Kastoria 40.52 21.27; Sparta 37.07 22.43
CY: Nicosia/Lefkosia 35.17 33.36; Larnaca 34.92 33.63; Famagusta 35.12 33.94
TR: Istanbul/İstanbul/Constantinople/Constantinopla/Konstantinopel/Estambul/Stamboul/Kostantiniyye 41.01 28.95; Izmir/İzmir/Smyrna/Esmirna 38.41 27.14; Edirne/Adrianople/Adrianópolis 41.68 26.56; Bursa/Brusa 40.2 29.06; Ankara/Angora 39.92 32.85; Trabzon/Trebizond 41 39.73; Van 38.5 43.38; Erzurum 39.91 41.28; Diyarbakır 37.91 40.22; Adana 37 35.33; Antakya/Antioch 36.21 36.16; Gelibolu/Gallipoli 40.41 26.67; Harput/Kharpert/Kharput 38.7 39.25; Kayseri/Caesarea in Cappadocia 38.73 35.49; Manisa/Magnesia 38.61 27.43
GE: Tbilisi/Tiflis 41.69 44.83; Batumi/Batum 41.64 41.64
AM: Yerevan/Erivan/Erevan 40.18 44.51
AZ: Baku/Bakú 40.38 49.89
IL: Jerusalem/Jerusalén/Yerushalayim/Al-Quds/Kudüs/ירושלים/القدس 31.77 35.22; Jaffa/Yafo/Yaffa/Jafa/Joppa/יפו 32.05 34.75; Haifa/Khaifa/Hefa/חיפה 32.81 34.99; Tel Aviv/Tel Aviv-Yafo 32.08 34.78; Beersheba/Beer Sheva 31.25 34.79; Ashkelon 31.67 34.57
IL-GA: Safed/Tzfat/Zefat/Safad/Tsfat/Zfat/Safet/צפת 32.96 35.5; Tiberias/Tverya/Tiberíades/Tabariyya 32.79 35.53; Acre/Akko/Akka/San Juan de Acre 32.93 35.08; Nazareth/Nazaret 32.7 35.3
PS: Hebron/Al-Khalil/Hebrón 31.53 35.09; Bethlehem/Belén de Judá/Beit Lahm 31.7 35.21; Gaza 31.5 34.47; Nablus/Shechem 32.22 35.25; Ramallah 31.9 35.2; Jericho 31.87 35.44
LB: Beirut/Beyrouth/Beyrut 33.89 35.5; Tripoli/Trablous 34.44 35.85; Sidon/Saida 33.56 35.37; Tyre/Sour 33.27 35.2
LB-ML: Zahlé/Zahle 33.85 35.9; Bsharri/Bcharre 34.25 36.01
SY: Damascus/Damasco/Damas/Dimashq/Esh Sham/Damaskus 33.51 36.29; Aleppo/Halab/Alepo/Aram Soba 36.2 37.16; Homs 34.73 36.72; Hama 35.13 36.75; Latakia 35.53 35.79
JO: Amman/Ammán 31.96 35.95; Salt/As-Salt 32.04 35.73
IQ: Baghdad/Bagdad 33.34 44.4; Basra/Bassora/Basora 30.51 47.78; Mosul 36.34 43.13
IR: Tehran/Teheran/Teherán 35.69 51.42; Isfahan/Ispahan 32.65 51.68; Shiraz 29.61 52.53; Tabriz 38.08 46.29; Hamadan 34.8 48.51; Mashhad/Meshed 36.3 59.61
SA: Mecca/Makkah/La Meca 21.43 39.83; Medina/Al-Madinah 24.47 39.61; Jeddah 21.49 39.19
YE: Sana'a/Sanaa 15.35 44.21; Aden 12.78 45.04
OM: Muscat/Mascate 23.58 58.41
EG: Cairo/El Cairo/Le Caire/Al-Qahira/Kairo 30.06 31.25; *Alexandria/Alejandría/Alexandrie/Iskandariya 31.2 29.92; Port Said/Puerto Saíd 31.26 32.28
LY: *Tripoli/Trípoli 32.89 13.19; Benghazi/Bengasi 32.11 20.07
TN: Tunis 36.82 10.17; Djerba/Jerba 33.88 10.86; Sfax 34.74 10.76
DZ: Algiers/Argel/Alger/Algier 36.73 3.09; Oran/Orán 35.69 -0.64; Constantine/Constantina 36.37 6.61; Tlemcen/Tremecén 34.88 -1.32
MA: Fez/Fès/Fes 34.03 -5; Marrakesh/Marrakech/Marruecos ciudad 31.63 -8; Tangier/Tánger/Tanger 35.77 -5.8; Tétouan/Tetuán/Tetuan 35.58 -5.37; Meknes/Mequinez 33.89 -5.55; Essaouira/Mogador 31.51 -9.76; Rabat 34.01 -6.83; Casablanca 33.59 -7.61; Chefchaouen/Xauen 35.17 -5.27
SN: Dakar 14.69 -17.44; Gorée/Île de Gorée 14.67 -17.4; Saint-Louis 16.02 -16.49
GM: Banjul/Bathurst 13.45 -16.58
SL: Freetown 8.48 -13.23
LR: Monrovia 6.3 -10.8
GH: Accra 5.56 -0.2; Elmina/São Jorge da Mina 5.08 -1.35; Cape Coast 5.11 -1.25; Kumasi 6.69 -1.62
BJ: Ouidah/Ajudá/Whydah 6.36 2.09; Porto-Novo 6.5 2.6; Abomey 7.18 1.99
NG: *Lagos 6.45 3.39; Calabar/Old Calabar 4.96 8.32; Ibadan 7.38 3.91
AO: Luanda/São Paulo de Luanda/Loanda -8.84 13.23; Benguela -12.58 13.41
CD: Kinshasa/Leopoldville -4.33 15.31
CV: Praia/Ribeira Grande de Santiago 14.93 -23.51; Mindelo 16.89 -24.98
ST: São Tomé 0.34 6.73
ET: Addis Ababa/Addis Abeba 9.02 38.75; Gondar 12.6 37.47; Aksum/Axum 14.12 38.72
KE: Mombasa -4.05 39.66; Nairobi -1.28 36.82
TZ: Zanzibar/Stone Town -6.16 39.2; Dar es Salaam -6.82 39.27
MZ: Maputo/Lourenço Marques -25.97 32.58; Island of Mozambique/Ilha de Moçambique -15.03 40.73
ZA: Cape Town/Kaapstad/Cape of Good Hope/Ciudad del Cabo -33.93 18.42; Durban/Port Natal -29.86 31.03; Johannesburg -26.2 28.04; Stellenbosch -33.93 18.86
IN: Goa/Old Goa/Velha Goa/Panaji 15.5 73.83; Kochi/Cochin/Cochim 9.94 76.26; Mumbai/Bombay/Bombaim 19.07 72.88; Chennai/Madras 13.09 80.28; Delhi/New Delhi 28.65 77.23; Pondicherry/Puducherry 11.93 79.83; Hyderabad 17.38 78.46
IN-BN: Kolkata/Calcutta 22.56 88.36
IN-PB: Amritsar 31.62 74.88; Jalandhar/Jullundur 31.33 75.58
PK: Lahore 31.56 74.35; Karachi 24.86 67.01; Peshawar 34.01 71.58
BD: Dhaka/Dacca 23.71 90.41; Sylhet 24.9 91.87
LK: Colombo 6.94 79.85
AF: Kabul 34.53 69.17; Herat 34.35 62.2
UZ: Samarkand 39.65 66.96; Bukhara/Bokhara 39.77 64.43; Tashkent 41.26 69.22
CN: Beijing/Peking/Pekín 39.91 116.4; Shanghai 31.22 121.46; Harbin 45.75 126.65; Tianjin/Tientsin 39.14 117.18
CN-GD: Guangzhou/Canton/Kwangchow/Cantón 23.12 113.25; Taishan/Toisan/Toishan/Sunning 22.25 112.79
CN-FJ: Xiamen/Amoy 24.48 118.08; Quanzhou/Zaitun 24.91 118.59; Fuzhou/Foochow 26.06 119.31
TW: Taipei/Taihoku 25.05 121.53
JP: Tokyo/Edo/Tokio 35.69 139.69; Osaka 34.69 135.5; Kyoto 35.02 135.75; Nagasaki 32.75 129.88; Hiroshima 34.4 132.45; Yokohama 35.45 139.65; Kobe 34.69 135.18; Fukuoka 33.6 130.42; Naha/Okinawa 26.21 127.68
KR: Seoul/Hanyang/Keijo/Seúl 37.57 126.98; Busan/Pusan 35.1 129.04
KP: Pyongyang/Heijo 39.03 125.75
PH: Manila/Intramuros 14.6 120.98; Cebu/Cebú/San Miguel de Cebú 10.32 123.89; Vigan/Villa Fernandina 17.57 120.39; Iloilo 10.69 122.56
VN: Ho Chi Minh City/Saigon/Saigón 10.82 106.63; Hanoi/Tonkin 21.02 105.84
TH: Bangkok 13.75 100.5
MY: Malacca/Melaka/Malaca 2.2 102.24; George Town/Penang 5.41 100.34
ID: Jakarta/Batavia -6.21 106.85; Surabaya/Soerabaja -7.25 112.75; Yogyakarta -7.8 110.36
AU: Sydney/Port Jackson -33.87 151.21; Melbourne/Port Phillip -37.81 144.96; Adelaide -34.93 138.6; Perth/Swan River -31.95 115.86; Brisbane/Moreton Bay -27.47 153.03; Hobart/Van Diemen's Land/Tasmania -42.88 147.33
NZ: Auckland -36.85 174.76; Wellington -41.29 174.78; Christchurch -43.53 172.63; Dunedin -45.87 170.5
`;

interface GazetteerEntry {
  kind: 'town' | 'region' | 'country' | 'realm';
  name: string;
  /** Empty for realms. */
  country: string;
  region: string | null;
  lat: number;
  lng: number;
  /** Codes of the other countries and regions that this area spans or once held. */
  covers: string[];
  isPreferred: boolean;
}

interface Gazetteer {
  byName: Map<string, GazetteerEntry[]>;
  byCode: Map<string, GazetteerEntry>;
  size: number;
}

const FOLDED_LETTERS: Record<string, string> = {
  ß: 'ss', ł: 'l', ø: 'o', đ: 'd', ð: 'd', þ: 'th', æ: 'ae', œ: 'oe', ı: 'i',
};

/** Lowercases, drops accents and punctuation, and writes `Saint` as `st`. */
export function foldPlaceName(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[ßłøđðþæœı]/g, (letter) => FOLDED_LETTERS[letter])
    .replace(/[’'`´ʻʼ‘.]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/(^| )(?:saint|sainte|ste|sankt)(?= )/g, '$1st');
}

let gazetteer: Gazetteer | null = null;

/** Builds the lookup tables on first use, so that importing this module stays cheap. */
function getGazetteer(): Gazetteer {
  if (gazetteer) return gazetteer;
  const byName: Gazetteer['byName'] = new Map();
  const byCode: Gazetteer['byCode'] = new Map();
  let size = 0;

  const add = (
    row: string,
    entry: Pick<GazetteerEntry, 'kind' | 'country' | 'region' | 'covers'>,
    code?: string
  ) => {
    const match = /^(\*?)(.+) (-?[\d.]+) (-?[\d.]+)$/.exec(row.trim());
    if (!match) throw new Error(`Malformed gazetteer row: ${row}`);
    const names = match[2].split('/');
    const full: GazetteerEntry = {
      ...entry,
      name: names[0],
      lat: Number(match[3]),
      lng: Number(match[4]),
      isPreferred: match[1] === '*',
    };
    size += 1;
    if (code) byCode.set(code, full);
    // `MAR` is Morocco, but `Viña del Mar` isn't, so codes only match in capitals.
    const isCode = (name: string) => entry.kind !== 'town' && /^[A-Z]{3}$/.test(name) && name !== 'USA';
    for (const name of names.filter(isCode)) byCode.set(name, full);
    for (const key of new Set(names.filter((name) => !isCode(name)).map(foldPlaceName))) {
      const others = byName.get(key);
      if (others) others.push(full);
      else byName.set(key, [full]);
    }
  };
  const rows = (table: string) => table.trim().split('\n');
  const splitCode = (row: string): [string, string] => {
    const colon = row.indexOf(': ');
    return [row.slice(0, colon), row.slice(colon + 2)];
  };

  for (const row of rows(COUNTRY_ROWS)) {
    const [code, rest] = splitCode(row);
    const [place, held = ''] = rest.split(' | ');
    add(place, { kind: 'country', country: code, region: null, covers: held.split(' ') }, code);
  }
  for (const row of rows(REALM_ROWS)) {
    const [place, members] = row.split(' | ');
    add(place, { kind: 'realm', country: '', region: null, covers: members.split(' ') });
  }
  for (const row of rows(REGION_ROWS)) {
    const [code, rest] = splitCode(row);
    const [place, held = ''] = rest.split(' | ');
    add(place, { kind: 'region', country: code.slice(0, 2), region: code, covers: held.split(' ') }, code);
  }
  for (const row of rows(TOWN_ROWS)) {
    const [code, towns] = splitCode(row);
    const region = code.includes('-') ? code.slice(code.indexOf('@') + 1) : null;
    for (const town of towns.split('; ')) {
      add(town, { kind: 'town', country: code.slice(0, 2), region, covers: [] });
    }
  }
  gazetteer = { byName, byCode, size };
  return gazetteer;
}

/** Number of towns, regions, countries, and realms that resolve without a network. */
export const getGazetteerSize = (): number => getGazetteer().size;

/* ============================================================================
 * 3. PLACE LOOKUP
 * ========================================================================== */

const PLACE_PREFIX =
  /^(?:probably|possibly|perhaps|prob|poss|near|nr|now|of|in|at|the|cerca de|city of|town of|village of|county of|province of|state of|kingdom of|crown of|duchy of|grand duchy of|republic of|territory of|island of|region of|government of|villa de|villa real de|ciudad de|pueblo de|plaza de|parroquia de|provincia de|provincia di|departamento de|estado de|estado do|comarca de|condado de|gobierno de|port of|puerto de|porto de|reino de|reino do|regno di|royaume de|konigreich|corona de|republica de|territorio de|isla de|ilha de|ilha do|ilha da|county|co) (?=.)/;
const PLACE_SUFFIX =
  / (?:county|co|parish|province|provincia|prov|state|territory|terr|district|region|governorate|guberniya|gubernia|gub|pueblo|township|twp|city|town|village|municipality|municipio|oblast|voivodeship|vilayet|sanjak|department|departamento|colony|island|islands)$/;
const COUNTY_WORD = /^(?:county of|county|co) | (?:county|co|parish)$/;

interface PlaceToken {
  text: string;
  matches: GazetteerEntry[];
  /** `Taos County` resolves to Taos, which is only the seat of the county. */
  isCounty: boolean;
}

function matchToken(text: string, canBeCode: boolean): PlaceToken {
  const { byName, byCode } = getGazetteer();
  if (canBeCode && /^[A-Z]{2,3}$/.test(text)) {
    // `DE` is Delaware or Germany, so keep both and let the rest of the text decide.
    const matches = [`US-${text}`, `CA-${text}`, text].flatMap((code) => byCode.get(code) ?? []);
    if (matches.length > 0) return { text, matches, isCounty: false };
  }
  let name = foldPlaceName(text);
  const isCounty = COUNTY_WORD.test(name);
  for (;;) {
    const matches = byName.get(name);
    if (matches) return { text, matches, isCounty };
    const shorter = name.replace(PLACE_PREFIX, '');
    const next = shorter === name ? name.replace(PLACE_SUFFIX, '') : shorter;
    if (next === name) return { text, matches: [], isCounty };
    name = next;
  }
}

/** Splits `Santa Fe New Mexico` before the longest tail that names a region or country. */
function splitUnpunctuated(text: string): string[] {
  const words = text.split(' ');
  for (let i = 1; i < words.length; i++) {
    const tail = words.slice(i).join(' ');
    if (matchToken(tail, true).matches.some((m) => m.kind !== 'town')) {
      return [words.slice(0, i).join(' '), tail];
    }
  }
  return [text];
}

function tokenizePlace(place: string): PlaceToken[] {
  const parts = place
    .split(/[,;/()[\]\n]+/)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter((part) => /\p{L}/u.test(part) && !/^(?:unknown|desconocido|unbekannt|n a)$/i.test(part));
  const tokens = parts.map((part, i) => matchToken(part, i > 0 || parts.length === 1));
  if (tokens.length === 0 || tokens[0].matches.length > 0) return tokens;
  const split = splitUnpunctuated(tokens[0].text);
  if (split.length === 1) return tokens;
  return [matchToken(split[0], false), matchToken(split[1], true), ...tokens.slice(1)];
}

const isCovered = (area: GazetteerEntry, { country, region }: GazetteerEntry) =>
  area.covers.includes(country) || (region !== null && area.covers.includes(region));

/** How well `area`, named later in the text, fits around `candidate`. */
function fitScore(candidate: GazetteerEntry, area: GazetteerEntry): number {
  switch (area.kind) {
    case 'region':
      if (area.region === candidate.region) return 4;
      return isCovered(area, candidate) ? 1 : -3;
    case 'country':
      if (area.country === candidate.country) return 2;
      return isCovered(area, candidate) ? 1 : -3;
    case 'realm':
      return isCovered(area, candidate) ? 1 : -3;
    default:
      if (area.region !== null && area.region === candidate.region) return 1;
      return area.country === candidate.country ? 0.5 : 0;
  }
}

/** Negative when the rest of the text rules the candidate out. */
function contextScore(candidate: GazetteerEntry, context: PlaceToken[]): number {
  const scores = context
    .filter((token) => token.matches.length > 0)
    .map((token) => Math.max(...token.matches.map((match) => fitScore(candidate, match))));
  // A matching region settles it. Borders moved: Santa Fe has been in Spain, Mexico, and the US.
  if (scores.some((score) => score >= 4)) return 10 + Math.max(...scores);
  return scores.reduce((sum, score) => sum + score, 0) - (scores.some((s) => s < 0) ? 10 : 0);
}

function pickBest(candidates: GazetteerEntry[], context: PlaceToken[]) {
  let best: { entry: GazetteerEntry; score: number } | null = null;
  for (const entry of candidates) {
    const score = contextScore(entry, context) + (entry.isPreferred ? 0.1 : 0);
    if (score >= 0 && (!best || score > best.score)) best = { entry, score };
  }
  return best;
}

interface ResolvedPlace {
  entry: GazetteerEntry | null;
  /** Position of the matched token, or -1. */
  index: number;
  tokens: PlaceToken[];
  isGuess: boolean;
}

function resolvePlace(place: string): ResolvedPlace {
  const tokens = tokenizePlace(place);
  const search = (kinds: GazetteerEntry['kind'][]): ResolvedPlace | null => {
    for (let index = 0; index < tokens.length; index++) {
      const candidates = tokens[index].matches.filter((m) => kinds.includes(m.kind));
      const best = pickBest(candidates, tokens.slice(index + 1));
      if (best) {
        const isGuess = candidates.length > 1 && best.score < 0.5;
        return { entry: best.entry, index, tokens, isGuess };
      }
    }
    return null;
  };
  // `New York, USA` means the state. `New York, New York` and `New York City` mean the city.
  const [first, second] = tokens;
  if (tokens.length === 2 && second.matches[0]?.country === 'US' && second.matches[0].kind === 'country') {
    const state = first.matches.find((m) => m.kind === 'region' && m.country === 'US');
    if (state) return { entry: state, index: 0, tokens, isGuess: false };
  }
  return (
    search(['town']) ??
    search(['region']) ??
    search(['country', 'realm']) ?? { entry: null, index: -1, tokens, isGuess: false }
  );
}

function entryLabel({ kind, name, country, region }: GazetteerEntry): string {
  const { byCode } = getGazetteer();
  const usesRegion = kind === 'town' && region !== null && (country === 'US' || country === 'CA');
  const parent = kind === 'realm' ? undefined : byCode.get(usesRegion ? region : country)?.name;
  return parent && parent !== name ? `${name}, ${parent}` : name;
}

/** Places a GEDCOM `PLAC` value with the built-in gazetteer. Doesn't use the network. */
export function geocodePlace(place: string): GeocodedPlace | null {
  const { entry, index, tokens, isGuess } = resolvePlace(place);
  if (!entry) return null;
  return {
    lat: entry.lat,
    lng: entry.lng,
    label: entryLabel(entry),
    precision: entry.kind === 'realm' ? 'country' : entry.kind,
    source: 'gazetteer',
    isApproximate: index > 0 || tokens[index].isCounty,
    isGuess,
  };
}

/* ============================================================================
 * 4. DATES
 * ========================================================================== */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** First letters of the month names in English, Spanish, Portuguese, French, German & Italian. */
const MONTH_PATTERNS = [
  /^(?:jan|ene|gen)/, /^(?:feb|fev)/, /^(?:mar|mrz)/, /^(?:apr|abr|avr)/, /^(?:may|mai|mag|maj)/,
  /^(?:jun|juin|giu)/, /^(?:jul|juil|lug)/, /^(?:aug|ago|aou)/, /^(?:sep|set)/, /^(?:oct|okt|ott|out)/,
  /^nov/, /^(?:dec|dic|dez)/,
];
const HEBREW_AUTUMN = /\b(?:TSH|CSH|KSL|TVT)\b/;
const FRENCH_AUTUMN = /\b(?:VEND|BRUM|FRIM)\b/;

const ABOUT = /^(?:abt|about|circa|cir|ca|c|est|estimated|cal|calculated|int|approx|hacia|cerca de|um|vers|~)(?!\p{L})\.?\s*/iu;
const BEFORE = /^(?:bef|before|by|to|antes de|vor|avant|<)(?!\p{L})\.?\s*/iu;
const AFTER = /^(?:aft|after|from|since|después de|despues de|desde|nach|après|>)(?!\p{L})\.?\s*/iu;
const RANGE =
  /^(?:bet|between|from|entre|zwischen)\.?\s+(.+?)\s+(?:and|to|y|e|et|und|&|-)\s+(.+)$/i;

export const formatGedcomYear = (year: number): string =>
  year < 0 ? `${-year} BCE` : `${year}`;

interface SimpleDate {
  year: number | null;
  display: string;
}

/** Parses one date without qualifiers, such as `12 MAR 1722`, `1699/00`, or `44 B.C.`. */
function parseSimpleDate(text: string, calendar: string): SimpleDate {
  const isBce = /\bB\.?\s?C\.?(?:\s?E\.?)?(?=\W|$)/i.test(text);
  const numeric = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text);
  const iso = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/.exec(text);
  let year: number | null = null;
  let month: number | null = null;
  let day: number | null = null;

  if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = iso[3] ? Number(iso[3]) : null;
  } else if (numeric) {
    const [first, second] = [Number(numeric[1]), Number(numeric[2])];
    year = Number(numeric[3]);
    // `03/04/1850` is March in the US and April elsewhere, so only the year is certain.
    if (first > 12) [day, month] = [first, second];
    else if (second > 12) [month, day] = [first, second];
  } else {
    const word = foldPlaceName(text.match(/\p{L}{3,}/u)?.[0] ?? '');
    const monthIndex = MONTH_PATTERNS.findIndex((pattern) => pattern.test(word));
    if (monthIndex >= 0) month = monthIndex + 1;
    const numbers = [...text.matchAll(/(\d+)(?:\/(\d{1,4}))?/g)];
    const last = numbers[numbers.length - 1];
    if (last) {
      year = Number(last[1]);
      // The year began in March, so `1699/00` was 1699 then and is 1700 now.
      if (last[2] && String(year + 1).endsWith(last[2])) year += 1;
      if (numbers.length > 1 && Number(numbers[0][1]) <= 31) day = Number(numbers[0][1]);
      if (numbers.length === 1 && year <= 31 && month && !isBce) year = null;
    }
  }

  if (year !== null && calendar.startsWith('HEBREW') && year > 4000) {
    year -= HEBREW_AUTUMN.test(text.toUpperCase()) ? 3761 : 3760;
    month = day = null;
  } else if (year !== null && calendar.startsWith('FRENCH') && year < 20) {
    year += FRENCH_AUTUMN.test(text.toUpperCase()) ? 1791 : 1792;
    month = day = null;
  }
  if (!year || year > 2200) return { year: null, display: text };
  if (isBce) year = -year;
  const monthName = month ? MONTHS[month - 1] : undefined;
  const parts = [monthName && day ? day : null, monthName, formatGedcomYear(year)];
  return { year, display: parts.filter(Boolean).join(' ') };
}

export function parseGedcomDate(value: string): GedcomDate | null {
  const raw = value.trim();
  if (!raw) return null;
  let calendar = '';
  let text = raw
    .replace(/@#D([^@]+)@/g, (_, name: string) => {
      calendar ||= name.trim().toUpperCase();
      return ' ';
    })
    .replace(/\b(GREGORIAN|JULIAN|HEBREW|FRENCH_R)\s+/g, (_, name: string) => {
      calendar ||= name;
      return '';
    });
  // `INT 1850 (about 1850)` repeats the source in parentheses. `(about 1850)` has only that.
  text = (text.replace(/\([^)]*\)/g, ' ').trim() || text.replace(/[()]/g, ' ')).replace(/\s+/g, ' ').trim();

  const range = RANGE.exec(text) ?? /^(\d{3,4})\s*[-–—]\s*(\d{3,4})$/.exec(text);
  if (range) {
    const start = parseSimpleDate(range[1], calendar);
    const end = parseSimpleDate(range[2], calendar);
    if (start.year !== null && end.year !== null) {
      return {
        raw,
        // There is no year 0.
        year: Math.round((start.year + end.year) / 2) || 1,
        endYear: end.year,
        qualifier: 'between',
        display: `between ${start.display} and ${end.display}`,
      };
    }
  }

  const qualifiers: [RegExp, GedcomDateQualifier, string][] = [
    [ABOUT, 'about', 'about '],
    [BEFORE, 'before', 'before '],
    [AFTER, 'after', 'after '],
  ];
  const hit = qualifiers.find(([pattern]) => pattern.test(text));
  const { year, display } = parseSimpleDate(hit ? text.replace(hit[0], '') : text, calendar);
  if (year === null) return { raw, year, endYear: null, qualifier: 'unknown', display: raw };
  return {
    raw,
    year,
    endYear: null,
    qualifier: hit ? hit[1] : 'exact',
    display: `${hit ? hit[2] : ''}${display}`,
  };
}

/* ============================================================================
 * 5. FILE DECODING
 * ========================================================================== */

/** ANSEL (ANSI Z39.47) letters from 0xA1, where a space marks an unused code. */
const ANSEL_LETTERS = 'ŁØĐÞÆŒʹ·♭®±ƠƯʼ ʻłøđþæœʺı£ð ơư  °ℓ℗©♯¿¡';
/** ANSEL accents from 0xE0. They come before their letter, and Unicode puts them after. */
const ANSEL_ACCENTS = [
  0x309, 0x300, 0x301, 0x302, 0x303, 0x304, 0x306, 0x307, 0x308, 0x30c, 0x30a, 0xfe20, 0xfe21,
  0x315, 0x30b, 0x310, 0x327, 0x328, 0x323, 0x324, 0x325, 0x333, 0x332, 0x326, 0x31c, 0x32e,
  0xfe22, 0xfe23, 0x20, 0x20, 0x313, 0x20,
];

function decodeAnsel(bytes: Uint8Array): string {
  const chunks: string[] = [];
  let text = '';
  let accents = '';
  for (const byte of bytes) {
    if (byte >= 0xe0) {
      accents += String.fromCharCode(ANSEL_ACCENTS[byte - 0xe0]);
      continue;
    }
    const letter =
      byte < 0x80
        ? String.fromCharCode(byte)
        : byte === 0xcf || byte === 0xc7
          ? 'ß'
          : (ANSEL_LETTERS[byte - 0xa1] ?? '\ufffd');
    text += letter + accents;
    accents = '';
    if (text.length > 65536) {
      chunks.push(text);
      text = '';
    }
  }
  return (chunks.join('') + text).normalize('NFC');
}

/**
 * Decodes the bytes of a `.ged` file. Older programs write ANSEL or Windows-1252, and
 * `File.text()` would turn the accents in those files into replacement characters.
 */
export function decodeGedcomBytes(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const [a, b] = bytes;
  // `0` and a space start every file. Without a byte order mark, their zero bytes tell UTF-16.
  if ((a === 0xff && b === 0xfe) || (a === 0x30 && b === 0)) {
    return new TextDecoder('utf-16le').decode(bytes);
  }
  if ((a === 0xfe && b === 0xff) || (a === 0 && b === 0x30)) {
    return new TextDecoder('utf-16be').decode(bytes);
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    const head = new TextDecoder('windows-1252').decode(bytes.subarray(0, 4096));
    const charset = /^\s*1 CHAR (.+)$/m.exec(head)?.[1].trim().toUpperCase() ?? '';
    if (charset === 'ANSEL') return decodeAnsel(bytes);
    const isMac = charset.startsWith('MAC');
    return new TextDecoder(isMac ? 'macintosh' : 'windows-1252').decode(bytes);
  }
}

/* ============================================================================
 * 6. GEDCOM PARSER
 * ========================================================================== */

interface RecordNode {
  tag: string;
  id: string | null;
  value: string;
  children: RecordNode[];
}

const LINE = /^\s*(\d{1,2})\s+(?:@([^@]+)@\s+)?([A-Za-z0-9_]+)(?: ([^]*))?$/;

/** Calls `visit` with each `HEAD`, `INDI`, and `FAM` record, one at a time. */
function forEachRecord(rawText: string, visit: (record: RecordNode) => void) {
  const text = rawText.includes('\n') ? rawText : rawText.replace(/\r/g, '\n');
  let stack: RecordNode[] = [];
  let position = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  const flush = () => {
    if (stack.length > 0) visit(stack[0]);
  };
  while (position < text.length) {
    const newline = text.indexOf('\n', position);
    const end = newline === -1 ? text.length : newline;
    const line = text.slice(position, text[end - 1] === '\r' ? end - 1 : end);
    position = end + 1;

    const match = LINE.exec(line);
    if (!match) {
      // Some programs break long notes without `CONT`.
      const open = stack[stack.length - 1];
      if (open && line.trim()) open.value += ` ${line.trim()}`;
      continue;
    }
    const level = Number(match[1]);
    const tag = match[3].toUpperCase();
    const value = match[4] ?? '';
    if (level === 0) {
      flush();
      const node: RecordNode = { tag, id: match[2]?.trim() ?? null, value, children: [] };
      stack = tag === 'HEAD' || tag === 'INDI' || tag === 'FAM' ? [node] : [];
      continue;
    }
    if (stack.length === 0) continue;
    stack.length = Math.min(stack.length, level);
    const parent = stack[stack.length - 1];
    if (tag === 'CONC') parent.value += value;
    else if (tag === 'CONT') parent.value += `\n${value}`;
    else {
      const node: RecordNode = { tag, id: null, value, children: [] };
      parent.children.push(node);
      stack.push(node);
    }
  }
  flush();
}

const child = (node: RecordNode | undefined, tag: string) =>
  node?.children.find((c) => c.tag === tag);
const childText = (node: RecordNode | undefined, tag: string) =>
  child(node, tag)?.value.replace(/@@/g, '@').trim() || null;

/** The target of a value such as `@F12@`. */
function pointer(node: RecordNode | undefined): string | null {
  const id = /^\s*@([^@#][^@]*)@/.exec(node?.value ?? '')?.[1].trim();
  return id && id !== 'VOID' ? id : null;
}

/** Reads `N37.39`, `-5.99`, `5.99W`, and `37°23'24"N`. */
function parseCoordinate(value: string | null): number | null {
  if (!value) return null;
  const numbers = value.replace(',', '.').match(/\d+(?:\.\d+)?/g)?.map(Number);
  if (!numbers) return null;
  const [degrees, minutes = 0, seconds = 0] = numbers;
  const size = degrees + minutes / 60 + seconds / 3600;
  return /[SWsw-]/.test(value) ? -size : size;
}

function readCoordinates(place: RecordNode | undefined): GedcomEvent['coordinates'] {
  const map = child(place, 'MAP');
  const lat = parseCoordinate(childText(map, 'LATI'));
  const lng = parseCoordinate(childText(map, 'LONG'));
  if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  // Programs write 0, 0 when they have no position.
  return lat === 0 && lng === 0 ? null : { lat, lng };
}

function readPlace(event: RecordNode): string | null {
  const text = childText(event, 'PLAC');
  if (text) return text.replace(/\s+/g, ' ');
  const address = child(event, 'ADDR');
  const parts = ['CITY', 'STAE', 'CTRY'].map((tag) => childText(address, tag)).filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : null;
}

const readEvent = (event: RecordNode): GedcomEvent => ({
  date: parseGedcomDate(childText(event, 'DATE') ?? ''),
  place: readPlace(event),
  coordinates: readCoordinates(child(event, 'PLAC')),
});

const readEvents = (record: RecordNode, tags: string[]): GedcomEvent[] =>
  record.children
    .filter((c) => tags.includes(c.tag))
    .map(readEvent)
    .filter((event) => event.date || event.place);

/** The first record of an event is the preferred one. Later ones only fill its gaps. */
function mergeEvents(events: GedcomEvent[]): GedcomEvent | null {
  if (events.length === 0) return null;
  const located = events.find((event) => event.place);
  return {
    date: events.find((event) => event.date)?.date ?? null,
    place: located?.place ?? null,
    coordinates: located?.coordinates ?? null,
  };
}

/** Ancestry writes arrivals as `EVEN` records with a `TYPE`. */
function readImmigrations(record: RecordNode): GedcomEvent[] {
  return record.children.flatMap((node) => {
    const type = node.tag === 'EVEN' || node.tag === 'FACT' ? (childText(node, 'TYPE') ?? '') : '';
    const isArrival = node.tag === 'IMMI' || /arriv|immigra|llegada|inmigra/i.test(type);
    const isDeparture = node.tag === 'EMIG' || /depart|emigra|salida/i.test(type);
    if (!isArrival && !isDeparture) return [];
    const event = readEvent(node);
    // A departure names the place left behind, so only its date says something about arrival.
    return [isArrival ? event : { ...event, place: null, coordinates: null }];
  });
}

function readName(record: RecordNode): Pick<GedcomIndividual, 'name' | 'givenName' | 'surname'> {
  const node = child(record, 'NAME');
  const value = (node?.value ?? '').replace(/@@/g, '@');
  const slashed = /^([^/]*)\/([^/]*)\/?(.*)$/.exec(value);
  const clean = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
  const givenName = clean(childText(node, 'GIVN') ?? slashed?.[1] ?? value);
  const surname = clean(childText(node, 'SURN') ?? slashed?.[2]);
  const name = clean(value.replace(/\//g, ' ')) || clean(`${givenName} ${surname}`);
  return { name: name || 'Unknown name', givenName, surname };
}

function readIndividual(record: RecordNode, id: string): GedcomIndividual {
  const sex = childText(record, 'SEX')?.[0].toUpperCase();
  const isBirthFamily = (node: RecordNode) =>
    !/adopted|foster|sealing/i.test(childText(node, 'PEDI') ?? '');
  const familyLinks = record.children.filter((c) => c.tag === 'FAMC');
  const event = (...tags: string[]) => mergeEvents(readEvents(record, tags));
  return {
    id,
    ...readName(record),
    sex: sex === 'M' || sex === 'F' ? sex : 'U',
    birth: event('BIRT'),
    baptism: event('CHR', 'BAPM'),
    death: event('DEAT'),
    burial: event('BURI', 'CREM'),
    immigrations: readImmigrations(record),
    residences: readEvents(record, ['RESI', 'CENS']),
    familiesAsChild: [
      ...familyLinks.filter(isBirthFamily),
      ...familyLinks.filter((node) => !isBirthFamily(node)),
    ].flatMap((node) => pointer(node) ?? []),
    familiesAsSpouse: record.children
      .filter((c) => c.tag === 'FAMS')
      .flatMap((node) => pointer(node) ?? []),
  };
}

function readFamily(record: RecordNode, id: string): GedcomFamily {
  const pointers = (tag: string) =>
    record.children.filter((c) => c.tag === tag).flatMap((c) => pointer(c) ?? []);
  const [husbands, wives] = [pointers('HUSB'), pointers('WIFE')];
  return {
    id,
    // Some programs write same-sex couples as two `HUSB` or two `WIFE` lines.
    husbandId: husbands[0] ?? wives[1] ?? null,
    wifeId: wives[0] ?? husbands[1] ?? null,
    childIds: pointers('CHIL'),
    marriage: mergeEvents(readEvents(record, ['MARR'])),
  };
}

const eventsOf = (person: GedcomIndividual): GedcomEvent[] =>
  [
    person.birth,
    person.baptism,
    person.death,
    person.burial,
    ...person.immigrations,
    ...person.residences,
  ].filter((event) => event !== null);

/** Links that only one side of the file records count for both sides. */
function reconcileLinks(
  individuals: Map<string, GedcomIndividual>,
  families: Map<string, GedcomFamily>
): number {
  let brokenLinks = 0;
  const known = (id: string | null) => {
    if (id === null || individuals.has(id)) return id;
    brokenLinks += 1;
    return null;
  };
  const addOnce = (ids: string[] | undefined, id: string) => {
    if (ids && !ids.includes(id)) ids.push(id);
  };
  for (const person of individuals.values()) {
    const keepKnown = (ids: string[]) => {
      const kept = ids.filter((id) => families.has(id));
      brokenLinks += ids.length - kept.length;
      return kept;
    };
    person.familiesAsChild = keepKnown(person.familiesAsChild);
    person.familiesAsSpouse = keepKnown(person.familiesAsSpouse);
  }
  for (const family of families.values()) {
    family.husbandId = known(family.husbandId);
    family.wifeId = known(family.wifeId);
    family.childIds = family.childIds.filter((id) => known(id) !== null);
    for (const id of family.childIds) addOnce(individuals.get(id)?.familiesAsChild, family.id);
    for (const id of [family.husbandId, family.wifeId]) {
      if (id) addOnce(individuals.get(id)?.familiesAsSpouse, family.id);
    }
  }
  for (const person of individuals.values()) {
    for (const id of person.familiesAsChild) addOnce(families.get(id)?.childIds, person.id);
    for (const id of person.familiesAsSpouse) {
      const family = families.get(id);
      if (!family || family.husbandId === person.id || family.wifeId === person.id) continue;
      if (!family.husbandId && person.sex !== 'F') family.husbandId = person.id;
      else if (!family.wifeId) family.wifeId = person.id;
    }
  }
  return brokenLinks;
}

/** The parents in the first family that records any, father first. */
export function getParents(tree: ParsedGedcomTree, person: GedcomIndividual): GedcomIndividual[] {
  for (const familyId of person.familiesAsChild) {
    const family = tree.families.get(familyId);
    const parents = [family?.husbandId, family?.wifeId].flatMap((id) => {
      const parent = id && id !== person.id ? tree.individuals.get(id) : undefined;
      return parent ? [parent] : [];
    });
    if (parents.length > 0) return parents;
  }
  return [];
}

/** Finds the person with the longest recorded ancestry. Recursion could overflow the stack. */
function findDeepestRoot(tree: ParsedGedcomTree): string | null {
  const depths = new Map<string, number>();
  const open = new Set<string>();
  let best: string | null = null;
  for (const start of tree.individuals.values()) {
    const stack = [start];
    while (stack.length > 0) {
      const person = stack[stack.length - 1];
      if (depths.has(person.id)) {
        stack.pop();
        continue;
      }
      const parents = getParents(tree, person);
      // An open parent means the file makes someone their own ancestor.
      const pending = parents.filter((p) => !depths.has(p.id) && !open.has(p.id));
      open.add(person.id);
      if (pending.length > 0) {
        stack.push(...pending);
        continue;
      }
      depths.set(person.id, 1 + Math.max(0, ...parents.map((p) => depths.get(p.id) ?? 0)));
      open.delete(person.id);
      stack.pop();
    }
    if (best === null || (depths.get(start.id) ?? 0) > (depths.get(best) ?? 0)) best = start.id;
  }
  return best;
}

/** Text without any `INDI` records returns an empty tree and a warning, never an exception. */
export function parseGedcomText(rawText: string): ParsedGedcomTree {
  const individuals = new Map<string, GedcomIndividual>();
  const families = new Map<string, GedcomFamily>();
  let head: RecordNode | undefined;
  forEachRecord(rawText, (record) => {
    if (record.tag === 'HEAD') head = record;
    else if (record.id && record.tag === 'INDI') {
      individuals.set(record.id, readIndividual(record, record.id));
    } else if (record.id) families.set(record.id, readFamily(record, record.id));
  });

  const warnings: string[] = [];
  const brokenLinks = reconcileLinks(individuals, families);
  if (!head) warnings.push('The file has no GEDCOM header, so parts of it may be missing.');
  if (individuals.size === 0) warnings.push('The file has no people in it.');
  if (brokenLinks > 0) {
    warnings.push(
      `${brokenLinks} family ${brokenLinks === 1 ? 'link points' : 'links point'} to records that aren’t in the file.`
    );
  }

  const places = new Map<string, GeocodedPlace | null>();
  const addPlaces = (events: (GedcomEvent | null)[]) => {
    for (const event of events) {
      if (event?.place && !places.has(event.place)) {
        places.set(event.place, eventCoordinates(event) ?? geocodePlace(event.place));
      }
    }
  };
  for (const person of individuals.values()) addPlaces(eventsOf(person));
  for (const family of families.values()) addPlaces([family.marriage]);

  const source = child(head, 'SOUR');
  const tree: ParsedGedcomTree = {
    individuals,
    families,
    sourceProgram: childText(source, 'NAME') ?? (source?.value.trim() || null),
    gedcomVersion: childText(child(head, 'GEDC'), 'VERS'),
    places,
    suggestedRootId: null,
    warnings,
  };
  tree.suggestedRootId = findDeepestRoot(tree);
  return tree;
}

function eventCoordinates({ place, coordinates }: GedcomEvent): GeocodedPlace | null {
  if (!coordinates) return null;
  return {
    ...coordinates,
    label: place?.split(',').slice(0, 2).join(',') ?? 'Mapped position',
    precision: 'town',
    source: 'file',
    isApproximate: false,
    isGuess: false,
  };
}

/* ============================================================================
 * 7. ANCESTRY & MIGRATIONS
 * ========================================================================== */

const EARTH_RADIUS_KM = 6371;
const RADIANS = Math.PI / 180;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Lowest and highest value. `Math.min(...values)` overflows the stack on a large tree. */
export function getExtent(values: Iterable<number>): [min: number, max: number] {
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return [min, max];
}

interface LatLng {
  lat: number;
  lng: number;
}

export function distanceKm(a: LatLng, b: LatLng): number {
  const h =
    Math.sin(((b.lat - a.lat) * RADIANS) / 2) ** 2 +
    Math.cos(a.lat * RADIANS) *
      Math.cos(b.lat * RADIANS) *
      Math.sin(((b.lng - a.lng) * RADIANS) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function getEventPlace(tree: ParsedGedcomTree, event: GedcomEvent | null): GeocodedPlace | null {
  if (!event) return null;
  return eventCoordinates(event) ?? (event.place ? (tree.places.get(event.place) ?? null) : null);
}

/** Where a person was born. Without a birthplace, the place of baptism stands in. */
export const getBirthplace = (tree: ParsedGedcomTree, person: GedcomIndividual) =>
  getEventPlace(tree, person.birth) ?? getEventPlace(tree, person.baptism);

const eventYear = (event: GedcomEvent | null | undefined) => event?.date?.year ?? null;

/** A recorded year of birth or baptism, or else an estimate from the closest relatives. */
function findBirthYear(
  tree: ParsedGedcomTree,
  person: GedcomIndividual,
  childYear: number | null
): Pick<AncestorNode, 'birthYear' | 'isYearEstimated'> {
  const recorded = eventYear(person.birth) ?? eventYear(person.baptism);
  if (recorded !== null) return { birthYear: recorded, isYearEstimated: false };
  const marriages = person.familiesAsSpouse
    .map((id) => eventYear(tree.families.get(id)?.marriage))
    .filter((year) => year !== null);
  const death = eventYear(person.death) ?? eventYear(person.burial);
  let birthYear: number | null = null;
  if (marriages.length > 0) birthYear = Math.min(...marriages) - 25;
  else if (childYear !== null) birthYear = childYear - 30;
  else if (death !== null) birthYear = death - 60;
  return { birthYear, isYearEstimated: birthYear !== null };
}

/** Dates a move from the parent's own immigration or residence records, if they fit. */
function findMoveYear(
  tree: ParsedGedcomTree,
  parent: GedcomIndividual,
  from: GeocodedPlace,
  to: GeocodedPlace,
  startYear: number,
  endYear: number
): number | null {
  const fits = (event: GedcomEvent, isArrival: boolean) => {
    const year = eventYear(event);
    if (year === null || year < startYear || year > endYear) return false;
    const place = getEventPlace(tree, event);
    if (!place) return isArrival;
    return isArrival
      ? distanceKm(place, to) < distanceKm(place, from)
      : distanceKm(place, to) < 60;
  };
  const years = [
    ...parent.immigrations.filter((event) => fits(event, true)),
    ...parent.residences.filter((event) => fits(event, false)),
  ].map((event) => eventYear(event) ?? endYear);
  return years.length > 0 ? Math.min(...years) : null;
}

/** Closer than this, two positions count as the same place. */
const SAME_PLACE_KM = 1;
export const DEFAULT_MAX_GENERATIONS = 12;

interface TraceStep {
  person: GedcomIndividual;
  generation: number;
  line: AncestorNode['line'];
  childYear: number | null;
  /** The closest descendant with a birthplace, where this person's line ends. */
  target: { id: string; place: GeocodedPlace; year: number | null; isOwnChild: boolean } | null;
}

const traceCache = new WeakMap<ParsedGedcomTree, Map<string, AncestryTrace>>();

/** Collects the ancestors of one person and the moves between their birthplaces. */
export function traceAncestry(
  tree: ParsedGedcomTree,
  rootId: string,
  maxGenerations = DEFAULT_MAX_GENERATIONS
): AncestryTrace {
  const cached = traceCache.get(tree) ?? new Map<string, AncestryTrace>();
  traceCache.set(tree, cached);
  const key = `${maxGenerations}|${rootId}`;
  const known = cached.get(key);
  if (known) return known;

  const nodes: AncestorNode[] = [];
  const legs = new Map<string, MigrationLeg>();
  const routeCounts = new Map<string, number>();
  const nodesById = new Map<string, AncestorNode>();
  const root = tree.individuals.get(rootId);
  const queue: TraceStep[] = root
    ? [{ person: root, generation: 0, line: 'root', childYear: null, target: null }]
    : [];

  // Cousins who marry share ancestors, so the same person can come up more than once. The
  // first visit is the nearest generation. Later visits add a line but don't go further back.
  for (let i = 0; i < queue.length; i++) {
    const { person, generation, line, childYear, target } = queue[i];
    const visited = nodesById.get(person.id);
    const node: AncestorNode = visited ?? {
      individual: person,
      generation,
      line,
      place: getBirthplace(tree, person),
      ...findBirthYear(tree, person, childYear),
    };
    const { place, birthYear } = node;

    const id = `${person.id}>${target?.id}`;
    if (place && target && !legs.has(id)) {
      const distance = distanceKm(place, target.place);
      if (distance >= SAME_PLACE_KM) {
        const canDate = birthYear !== null && target.year !== null && target.isOwnChild;
        const moveYear = canDate
          ? findMoveYear(tree, person, place, target.place, birthYear, target.year as number)
          : null;
        const route = `${place.lat},${place.lng}>${target.place.lat},${target.place.lng}`;
        const repeat = routeCounts.get(route) ?? 0;
        routeCounts.set(route, repeat + 1);
        legs.set(id, {
          id,
          parentId: person.id,
          childId: target.id,
          from: place,
          to: target.place,
          generation: node.generation,
          distanceKm: distance,
          departYear: moveYear === null ? birthYear : Math.max(birthYear ?? moveYear, moveYear - 2),
          arriveYear: moveYear ?? target.year,
          timing: moveYear === null ? 'births' : 'record',
          isBridged: !target.isOwnChild,
          // 0, 1, -1, 2, -2, …
          bow: Math.ceil(repeat / 2) * (repeat % 2 === 0 ? -1 : 1) || 0,
        });
      }
    }
    if (visited) continue;
    nodesById.set(person.id, node);
    nodes.push(node);

    if (generation + 1 >= maxGenerations) continue;
    const nextTarget = place
      ? { id: person.id, place, year: birthYear, isOwnChild: true }
      : target && { ...target, isOwnChild: false };
    getParents(tree, person).forEach((parent, index) => {
      const isFather = parent.sex === 'U' ? index === 0 : parent.sex === 'M';
      queue.push({
        person: parent,
        generation: generation + 1,
        line: line === 'root' ? (isFather ? 'paternal' : 'maternal') : line,
        childYear: birthYear,
        target: nextTarget,
      });
    });
  }

  const trace: AncestryTrace = {
    rootId,
    nodes,
    legs: [...legs.values()],
    generationCount: nodes.length > 0 ? nodes[nodes.length - 1].generation + 1 : 0,
  };
  cached.set(key, trace);
  return trace;
}

/** For example, `Father`, `Maternal grandmother`, or `4× great-grandfather`. */
export function describeRelationship({ individual, generation, line }: AncestorNode): string {
  if (generation === 0) return 'Root person';
  const parent = { M: 'father', F: 'mother', U: 'parent' }[individual.sex];
  if (generation === 1) return parent[0].toUpperCase() + parent.slice(1);
  const side = line === 'maternal' ? 'Maternal' : 'Paternal';
  if (generation === 2) return `${side} grand${parent}`;
  if (generation === 3) return `${side} great-grand${parent}`;
  return `${generation - 2}× great-grand${parent}`;
}

export interface GedcomTreeSummary {
  individualCount: number;
  familyCount: number;
  earliestYear: number | null;
  latestYear: number | null;
  placeCount: number;
  locatedPlaceCount: number;
}

export function summarizeGedcomTree(tree: ParsedGedcomTree): GedcomTreeSummary {
  let earliestYear: number | null = null;
  let latestYear: number | null = null;
  for (const person of tree.individuals.values()) {
    for (const event of eventsOf(person)) {
      const year = eventYear(event);
      if (year === null) continue;
      earliestYear = earliestYear === null ? year : Math.min(earliestYear, year);
      latestYear = latestYear === null ? year : Math.max(latestYear, year);
    }
  }
  return {
    individualCount: tree.individuals.size,
    familyCount: tree.families.size,
    earliestYear,
    latestYear,
    placeCount: tree.places.size,
    locatedPlaceCount: [...tree.places.values()].filter((place) => place !== null).length,
  };
}

/* ============================================================================
 * 8. GLOBE OVERLAY
 * ========================================================================== */

type LngLat = [number, number];
type Vector = [number, number, number];

const ROOT_COLOR = '#FFF6E0';
/** From the parents to distant ancestors. It darkens steadily, so it also reads without hue. */
const GENERATION_RAMP = ['#FFDB4D', '#FDB044', '#F68A55', '#E66C80', '#CB5FA9', '#A862CC', '#8469E3'];

/** From this generation back, all ancestors share the last color of the ramp. */
const LAST_RAMP_GENERATION = 9;

/**
 * The color of a generation, where 0 is the root person. It never depends on how much of the
 * tree is showing.
 */
export function generationColor(generation: number): string {
  if (generation <= 0) return ROOT_COLOR;
  const position =
    Math.min(1, (generation - 1) / (LAST_RAMP_GENERATION - 1)) * (GENERATION_RAMP.length - 1);
  const index = Math.min(Math.floor(position), GENERATION_RAMP.length - 2);
  const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  const [start, end] = [channels(GENERATION_RAMP[index]), channels(GENERATION_RAMP[index + 1])];
  const mixed = start.map((c, i) => Math.round(c + (end[i] - c) * (position - index)));
  return `#${mixed.map((c) => c.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

const toVector = ({ lat, lng }: LatLng): Vector => [
  Math.cos(lat * RADIANS) * Math.cos(lng * RADIANS),
  Math.cos(lat * RADIANS) * Math.sin(lng * RADIANS),
  Math.sin(lat * RADIANS),
];
const toLatLng = ([x, y, z]: Vector): LatLng => ({
  lat: Math.atan2(z, Math.hypot(x, y)) / RADIANS,
  lng: Math.atan2(y, x) / RADIANS,
});
const round4 = (value: number) => Math.round(value * 10000) / 10000;

/** How far apart lines between the same two places bend, as a share of their length. */
const BOW_SHARE = 0.07;

/**
 * Follows the great circle from one place to another, and stops at `progress`, from 0 to 1.
 * Longitudes run past ±180 rather than jump, so a Pacific crossing stays in one piece.
 */
export function greatCircleArc(from: LatLng, to: LatLng, bow = 0, progress = 1): LngLat[] {
  const [a, b] = [toVector(from), toVector(to)];
  const angle = distanceKm(from, to) / EARTH_RADIUS_KM;
  const normal: Vector = [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const normalLength = Math.hypot(...normal) || 1;
  const steps = clamp(Math.ceil((angle / RADIANS) * progress), 12, 80);
  const points: LngLat[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * progress;
    const [wa, wb] = [Math.sin((1 - t) * angle), Math.sin(t * angle)];
    const lift = (Math.sin(t * Math.PI) * bow * BOW_SHARE * angle * Math.sin(angle)) / normalLength;
    const { lat, lng } = toLatLng(
      [0, 1, 2].map((k) => a[k] * wa + b[k] * wb + normal[k] * lift) as Vector
    );
    const previous = points[points.length - 1]?.[0] ?? from.lng;
    points.push([round4(lng + 360 * Math.round((previous - lng) / 360)), round4(lat)]);
  }
  return points;
}

/** A closed circle on the ground. The globe's overlay has no layer for points. */
function circleRing({ lat, lng }: LatLng, radiusKm: number): LngLat[] {
  const sides = 24;
  const angle = radiusKm / EARTH_RADIUS_KM;
  const ring: LngLat[] = [];
  for (let i = 0; i < sides; i++) {
    const bearing = (i / sides) * 2 * Math.PI;
    const sinLat =
      Math.sin(lat * RADIANS) * Math.cos(angle) +
      Math.cos(lat * RADIANS) * Math.sin(angle) * Math.cos(bearing);
    const dLng = Math.atan2(
      Math.sin(bearing) * Math.sin(angle) * Math.cos(lat * RADIANS),
      Math.cos(angle) - Math.sin(lat * RADIANS) * sinLat
    );
    // Counterclockwise, as GeoJSON asks of outer rings.
    ring.unshift([round4(lng + dLng / RADIANS), round4(Math.asin(sinLat) / RADIANS)]);
  }
  return [...ring, ring[0]];
}

const placeKey = ({ lat, lng }: LatLng) => `${lat.toFixed(2)},${lng.toFixed(2)}`;

const MAX_MARKER_KM = 32;
const MARKER_SPACING_SHARE = 0.16;

/** Marker sizes in kilometers: smaller where birthplaces crowd together. */
function markerRadii(nodes: AncestorNode[]): Map<string, number> {
  const places = new Map<string, GeocodedPlace>();
  for (const { place } of nodes) if (place) places.set(placeKey(place), place);
  const radii = new Map<string, number>();
  for (const [key, place] of places) {
    let nearest = MAX_MARKER_KM / MARKER_SPACING_SHARE;
    for (const [otherKey, other] of places) {
      // A degree of latitude is about 111 km. This skips most pairs in a large tree.
      if (otherKey === key || Math.abs(other.lat - place.lat) * 111 > nearest) continue;
      nearest = Math.min(nearest, distanceKm(place, other));
    }
    radii.set(key, clamp(nearest * MARKER_SPACING_SHARE, 1.5, MAX_MARKER_KM));
  }
  return radii;
}

/** How much of a move is over by `year`: 0 before it starts, and 1 after it ends. */
export function legProgress({ departYear, arriveYear }: MigrationLeg, year: number | null): number {
  if (year === null) return 1;
  const end = arriveYear ?? departYear;
  if (end === null) return 1;
  const start = departYear ?? end;
  if (year >= end) return 1;
  // Steps of 1/50 let a long gap between births advance without a new overlay every year.
  return year <= start ? 0 : Math.max(0.02, Math.round(((year - start) / (end - start)) * 50) / 50);
}

export const isBornBy = ({ birthYear }: AncestorNode, year: number | null): boolean =>
  year === null || birthYear === null || birthYear <= year;

export interface BirthplaceGroup {
  key: string;
  place: GeocodedPlace;
  /** Nearest generations first. */
  people: AncestorNode[];
}

/** Ancestors born by `year`, grouped by birthplace. Pass `null` for all of them. */
export function groupByBirthplace(trace: AncestryTrace, year: number | null): BirthplaceGroup[] {
  const groups = new Map<string, BirthplaceGroup>();
  for (const node of trace.nodes) {
    if (!node.place || !isBornBy(node, year)) continue;
    const key = placeKey(node.place);
    const group = groups.get(key);
    if (group) group.people.push(node);
    else groups.set(key, { key, place: node.place, people: [node] });
  }
  return [...groups.values()];
}

const OVERLAY_ID = 'personal-gedcom';
const markerCache = new WeakMap<AncestryTrace, Map<string, number>>();
const lastOverlay = new WeakMap<AncestryTrace, { key: string; overlay: CustomOverlayGeoJSON }>();

/**
 * Draws one person's ancestors: a circle at each birthplace, a great-circle line from each
 * parent's birthplace to the child's, and a label for each place. Lines are dashed when either
 * end is only known to a larger area, or when the file skips a birthplace in between.
 *
 * With `upToYear`, a line grows from the year the parent was born to the year the child was. If
 * an immigration record dates the move, the line grows in the 2 years before that date. The same
 * object comes back while nothing visible changes, so the globe doesn't upload it again on every
 * step of the timeline.
 */
export function buildPersonalGedcomGlobeGeoJSON(
  tree: ParsedGedcomTree,
  rootId: string | null,
  { maxGenerations = DEFAULT_MAX_GENERATIONS, upToYear = null }: GedcomGlobeOptions = {}
): CustomOverlayGeoJSON {
  const trace = traceAncestry(tree, rootId ?? '', maxGenerations);
  const birthplaces = groupByBirthplace(trace, upToYear);
  const moves = trace.legs
    .map((leg) => ({ leg, progress: legProgress(leg, upToYear) }))
    .filter(({ progress }) => progress > 0);
  const key = `${birthplaces.map((b) => `${b.key}:${b.people.length}`).join()}|${moves.map((m) => `${m.leg.id}:${m.progress}`).join()}`;
  const last = lastOverlay.get(trace);
  if (last?.key === key) return last.overlay;

  const radii = markerCache.get(trace) ?? markerRadii(trace.nodes);
  markerCache.set(trace, radii);
  const nameOf = (id: string) => tree.individuals.get(id)?.name ?? '';

  const polygons: Feature<Polygon>[] = [];
  const labels: Feature<Point>[] = [];
  for (const { key: at, place, people } of birthplaces) {
    const radius = radii.get(at) ?? 10;
    // One ring per generation, with the oldest outermost.
    const generations = [...new Set(people.map((p) => p.generation))].sort((a, b) => b - a);
    generations.forEach((generation, i) => {
      polygons.push({
        type: 'Feature',
        properties: {
          overlayId: OVERLAY_ID,
          id: `${at}:${generation}`,
          name: people.filter((p) => p.generation === generation).map((p) => p.individual.name).join(', '),
          place: place.label,
          generation,
          color: generationColor(generation),
          opacity: place.precision === 'town' && !place.isApproximate ? 0.6 : 0.3,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [circleRing(place, radius * (1 - i / (generations.length + 0.5)))],
        },
      });
    });
    const [nearest] = people;
    const years = people.flatMap((p) => p.birthYear ?? []);
    const [from, to] = getExtent(years);
    const span = years.length === 0 ? '' : from === to ? formatGedcomYear(from) : `${formatGedcomYear(from)}–${formatGedcomYear(to)}`;
    // The globe's font has no emoji.
    const name = nearest.individual.name.replace(/\p{Extended_Pictographic}/gu, '').trim();
    labels.push({
      type: 'Feature',
      properties: {
        overlayId: OVERLAY_ID,
        label: `${name}${people.length > 1 ? ` +${people.length - 1}` : ''}\n${place.label.split(',')[0]} ${span}`.trimEnd(),
        color: ROOT_COLOR,
        size: nearest.generation <= 1 ? 13 : 11.5,
        generation: nearest.generation,
      },
      geometry: { type: 'Point', coordinates: [place.lng, place.lat] },
    });
  }

  // The oldest moves come first, so that nearer generations draw on top of them.
  const lines: Feature<LineString>[] = [...moves].reverse().map(({ leg, progress }) => {
    const isUncertain = [leg.from, leg.to].some((p) => p.isApproximate || p.precision !== 'town');
    return {
      type: 'Feature',
      properties: {
        overlayId: OVERLAY_ID,
        id: leg.id,
        name: `${nameOf(leg.parentId)} → ${nameOf(leg.childId)}`,
        generation: leg.generation,
        color: generationColor(leg.generation),
        width: round4(Math.max(1.8, 3.4 - leg.generation * 0.15)),
        opacity: 0.92,
        lineStyle: isUncertain || leg.isBridged ? 'dashed' : 'solid',
      },
      geometry: { type: 'LineString', coordinates: greatCircleArc(leg.from, leg.to, leg.bow, progress) },
    };
  });

  const overlay: CustomOverlayGeoJSON = {
    polygons: { type: 'FeatureCollection', features: polygons },
    lines: { type: 'FeatureCollection', features: lines },
    labels: { type: 'FeatureCollection', features: labels },
  };
  lastOverlay.set(trace, { key, overlay });
  return overlay;
}

/** A camera that shows every birthplace. Returns `null` when none has a position. */
export function getAncestryCamera(
  trace: AncestryTrace,
  viewportPx = 800
): { lng: number; lat: number; zoom: number } | null {
  const places = trace.nodes.flatMap(({ place }) => place ?? []);
  if (places.length === 0) return null;
  const vectors = places.map(toVector);
  const sum = [0, 1, 2].map((k) => vectors.reduce((total, v) => total + v[k], 0)) as Vector;
  // Take the middle of the extent, so that many births in one town don't pull the view to it.
  let center = toLatLng(sum);
  for (let i = 0; i < 40; i++) {
    const far = places.reduce((a, b) => (distanceKm(center, b) > distanceKm(center, a) ? b : a));
    const [c, f] = [toVector(center), toVector(far)];
    const step = 0.5 / (i + 1);
    center = toLatLng([0, 1, 2].map((k) => c[k] + (f[k] - c[k]) * step) as Vector);
  }
  const [, radius] = getExtent(places.map((place) => distanceKm(center, place)));
  const degrees = Math.max(0.35, radius / EARTH_RADIUS_KM / RADIANS);
  // A world of 512 px at zoom 0 spans 360 degrees.
  const zoom = Math.log2((0.38 * viewportPx * 360) / (512 * degrees));
  return { lng: round4(center.lng), lat: round4(center.lat), zoom: round4(clamp(zoom, 1.3, 8.5)) };
}

/* ============================================================================
 * 9. OPTIONAL WIKIDATA LOOKUP
 * ========================================================================== */

/** Kilometers from the known country or region within which a town of that name counts. */
const LOOKUP_RADIUS_KM: Record<string, number> = {
  RU: 6500, US: 3500, CA: 4000, BR: 3200, CN: 3200, AU: 3200, AR: 2300, IN: 2200, MX: 2000,
};
const TOWN_LOOKUP_RADIUS_KM = 150;
const REGION_LOOKUP_RADIUS_KM = 700;
const COUNTRY_LOOKUP_RADIUS_KM = 1000;
const REALM_LOOKUP_RADIUS_KM = 2800;
/** Pause between lookups, so that a long list doesn't hit Wikidata's rate limit. */
const LOOKUP_PAUSE_MS = 250;

function lookupRadius({ kind, country }: GazetteerEntry): number {
  if (kind === 'town') return TOWN_LOOKUP_RADIUS_KM;
  if (kind === 'region') return REGION_LOOKUP_RADIUS_KM;
  if (kind === 'realm') return REALM_LOOKUP_RADIUS_KM;
  return LOOKUP_RADIUS_KM[country] ?? COUNTRY_LOOKUP_RADIUS_KM;
}

interface PlaceLookup {
  place: string;
  /** The town to look for. */
  term: string;
  near: GazetteerEntry | null;
}

function planLookup(place: string): PlaceLookup | null {
  const { entry, index, tokens } = resolvePlace(place);
  const unmatched = index === -1 ? tokens : tokens.slice(0, index);
  // House numbers and long phrases can identify a person, and they never name a town.
  const term = unmatched.find(
    ({ text }) => text.length >= 2 && text.length <= 40 && !/\d/.test(text) && text.split(' ').length <= 5
  )?.text;
  return term ? { place, term, near: entry } : null;
}

/** Descriptions on Wikidata name today's countries and regions, but not old empires. */
const lookupArea = ({ near }: PlaceLookup) => (near && near.kind !== 'realm' ? near.name : '');

/** Places that a lookup could improve, each with the text that it would send. */
export function listUnmatchedPlaces(
  tree: ParsedGedcomTree,
  places: Iterable<string> = tree.places.keys()
): { place: string; query: string }[] {
  return [...new Set(places)].flatMap((place) => {
    const match = tree.places.get(place);
    const lookup = match && !match.isApproximate ? null : planLookup(place);
    return lookup ? [{ place, query: `${lookup.term} ${lookupArea(lookup)}`.trim() }] : [];
  });
}

interface WikidataEntity {
  labels?: Record<string, { value: string }>;
  aliases?: Record<string, { value: string }[]>;
  claims?: Record<
    string,
    { mainsnak?: { datavalue?: { value?: { latitude?: number; longitude?: number } } } }[]
  >;
}

interface WikidataPlace {
  lat: number;
  lng: number;
  name: string;
}

async function fetchWikidata<T>(params: Record<string, string>, signal?: AbortSignal): Promise<T> {
  const query = new URLSearchParams({ ...params, format: 'json', formatversion: '2', origin: '*' });
  const response = await fetch(`https://www.wikidata.org/w/api.php?${query}`, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (response.status === 429) throw new Error('Wikidata is busy. Wait a minute, then try again.');
  if (!response.ok) throw new Error(`Wikidata returned HTTP ${response.status}.`);
  return response.json();
}

/** Finds items that have coordinates and go by the name `term`, exact names first. */
async function searchWikidata(term: string, area: string, signal?: AbortSignal): Promise<WikidataPlace[]> {
  // Punctuation such as `-` and `"` has a meaning in the search syntax.
  const words = `${term} ${area}`.replace(/[^\p{L}\p{M}\p{N}'’ ]+/gu, ' ').trim();
  const found = await fetchWikidata<{ query?: { search?: { title: string }[] } }>(
    {
      action: 'query',
      list: 'search',
      srsearch: `${words} haswbstatement:P625`,
      srlimit: '20',
      srnamespace: '0',
      srprop: '',
    },
    signal
  );
  const ids = (found.query?.search ?? []).map((hit) => hit.title);
  if (ids.length === 0) return [];
  const details = await fetchWikidata<{ entities?: Record<string, WikidataEntity> }>(
    { action: 'wbgetentities', ids: ids.join('|'), props: 'claims|labels|aliases' },
    signal
  );
  const wanted = foldPlaceName(term);
  const exact: WikidataPlace[] = [];
  const longer: WikidataPlace[] = [];
  for (const id of ids) {
    const { labels = {}, aliases = {}, claims } = details.entities?.[id] ?? {};
    const position = claims?.P625?.[0]?.mainsnak?.datavalue?.value;
    if (position?.latitude === undefined || position.longitude === undefined) continue;
    const names = [...Object.values(labels), ...Object.values(aliases).flat()].map((n) => foldPlaceName(n.value));
    const place = {
      lat: round4(position.latitude),
      lng: round4(position.longitude),
      name: (labels.en ?? labels.mul)?.value ?? term,
    };
    if (names.includes(wanted)) exact.push(place);
    // `Garrovillas` is short for `Garrovillas de Alconétar`.
    else if (names.some((name) => name.startsWith(`${wanted} de `))) longer.push(place);
  }
  return [...exact, ...longer];
}

/**
 * Looks up places that the built-in gazetteer doesn't know. This is the only function here that
 * uses the network, so call it only when the reader asks for it. For each place, it sends the
 * name of the town and of the region or country around it, such as `Villanueva New Mexico`, and
 * nothing else from the file.
 *
 * Returns the places it found, keyed by the text from the file. If the connection fails partway,
 * it returns what it has, and `onProgress` never reaches the total. It throws when it was aborted
 * or found nothing because of an error.
 */
export async function resolveUnmatchedPlacesViaWikidata(
  places: string[],
  signal?: AbortSignal,
  onProgress?: (done: number, total: number) => void
): Promise<Map<string, GeocodedPlace>> {
  const groups = new Map<string, PlaceLookup[]>();
  for (const place of places) {
    const lookup = planLookup(place);
    if (!lookup) continue;
    const key = `${foldPlaceName(lookup.term)}|${lookup.near?.name ?? ''}`;
    const group = groups.get(key);
    if (group) group.push(lookup);
    else groups.set(key, [lookup]);
  }

  const resolved = new Map<string, GeocodedPlace>();
  let done = 0;
  try {
    // One request at a time, as Wikidata asks of its clients.
    for (const group of groups.values()) {
      if (done > 0) await new Promise((resolve) => setTimeout(resolve, LOOKUP_PAUSE_MS));
      const [{ term, near }] = group;
      const isNear = (candidate: WikidataPlace) =>
        !near || distanceKm(candidate, near) <= lookupRadius(near);
      const area = lookupArea(group[0]);
      let best = (await searchWikidata(term, area, signal)).find(isNear);
      if (!best && area) best = (await searchWikidata(term, '', signal)).find(isNear);
      if (best) {
        for (const { place } of group) {
          resolved.set(place, {
            lat: best.lat,
            lng: best.lng,
            label: near && near.name !== best.name ? `${best.name}, ${near.name}` : best.name,
            precision: 'town',
            source: 'wikidata',
            isApproximate: false,
            isGuess: !near,
          });
        }
      }
      done += 1;
      onProgress?.(done, groups.size);
    }
  } catch (error) {
    if (signal?.aborted || resolved.size === 0) throw error;
  }
  return resolved;
}

/** Returns a copy of the tree that uses the positions from a lookup. */
export const withResolvedPlaces = (
  tree: ParsedGedcomTree,
  resolved: ReadonlyMap<string, GeocodedPlace>
): ParsedGedcomTree => ({ ...tree, places: new Map([...tree.places, ...resolved]) });

/* ============================================================================
 * 10. SAMPLE TREE
 *    The people are invented. Their dates and places follow documented migrations: the exile
 *    of conversos to Safed, the Lisbon trade to New Spain, the settlers whom Juan Páez Hurtado
 *    led from Zacatecas to Santa Fe in 1695, and the Bremen steamers to Galveston. The place
 *    names use the styles that Ancestry, FamilySearch, and Gramps export.
 * ========================================================================== */

export const SAMPLE_ATLANTIC_NEW_MEXICO_GEDCOM = `0 HEAD
1 SOUR ATLAS_OF_ERAS
2 VERS 1.0
2 NAME Atlas of Eras sample
1 SUBM @U1@
1 GEDC
2 VERS 5.5.1
2 FORM LINEAGE-LINKED
1 CHAR UTF-8
1 LANG English
1 NOTE An invented family for trying out the Atlas of Eras family mapper. 
2 CONC None of these people existed.
0 @U1@ SUBM
1 NAME Atlas of Eras
0 @I1@ INDI
1 NAME Elena /Behrens/
2 GIVN Elena
2 SURN Behrens
1 SEX F
1 BIRT
2 DATE 14 SEP 1915
2 PLAC Albuquerque, Bernalillo, New Mexico, USA
1 FAMC @F1@
0 @I2@ INDI
1 NAME Carl Heinrich /Behrens/
1 SEX M
1 BIRT
2 DATE 3 FEB 1882
2 PLAC Galveston, Galveston, Texas, USA
1 RESI
2 DATE 1909
2 PLAC Albuquerque, Bernalillo, New Mexico Territory, USA
1 FAMC @F2@
1 FAMS @F1@
0 @I3@ INDI
1 NAME Soledad /Salcedo/
1 SEX F
1 BIRT
2 DATE 8 DEC 1889
2 PLAC Chimayó, Rio Arriba, New Mexico Territory, USA
1 FAMC @F3@
1 FAMS @F1@
0 @I4@ INDI
1 NAME Heinrich /Behrens/
1 SEX M
1 BIRT
2 DATE 19 JUN 1851
2 PLAC Bremen, Freie Hansestadt Bremen, Deutscher Bund
1 IMMI
2 DATE OCT 1873
2 PLAC Galveston, Texas, USA
1 DEAT
2 DATE 8 SEP 1900
2 PLAC Galveston, Galveston, Texas, USA
2 NOTE Lost in the Galveston hurricane.
1 FAMC @F4@
1 FAMS @F2@
0 @I5@ INDI
1 NAME Meta /Lührs/
1 SEX F
1 BIRT
2 DATE 2 APR 1856
2 PLAC Bremen, Deutschland
1 IMMI
2 DATE 1878
2 PLAC Port of Galveston, Texas, USA
1 FAMS @F2@
0 @I6@ INDI
1 NAME Juan Nepomuceno /Salcedo/
1 SEX M
1 BIRT
2 DATE 16 MAY 1856
2 PLAC Chimayó, Santa Fe, New Mexico Territory, USA
1 FAMC @F5@
1 FAMS @F3@
0 @I7@ INDI
1 NAME Refugio /Montaño/
1 SEX F
1 CHR
2 DATE 4 JUL 1862
2 PLAC San Felipe de Neri de Albuquerque, New Mexico Territory
1 FAMS @F3@
0 @I8@ INDI
1 NAME Dietrich /Behrens/
1 SEX M
1 BIRT
2 DATE ABT 1819
2 PLAC Bremen, Freie Hansestadt Bremen, Deutscher Bund
1 DEAT
2 DATE AFT 1873
2 PLAC Bremen
1 FAMS @F4@
0 @I9@ INDI
1 NAME Anna Catharina /Meyer/
1 SEX F
1 BIRT
2 DATE 1824
2 PLAC Bremen, Freie Hansestadt Bremen, Deutscher Bund
1 FAMS @F4@
0 @I10@ INDI
1 NAME José Ramón /Salcedo/
1 SEX M
1 BIRT
2 DATE 31 AUG 1823
2 PLAC Chimayó, Santa Fe de Nuevo México, México
1 DEAT
2 DATE 1889
2 PLAC Chimayó, Rio Arriba, New Mexico Territory, USA
1 FAMC @F6@
1 FAMS @F5@
0 @I11@ INDI
1 NAME Guadalupe /Espinosa/
1 SEX F
1 BIRT
2 DATE 12 DEC 1830
2 PLAC Santa Fe, Nuevo México, México
1 FAMS @F5@
0 @I12@ INDI
1 NAME Antonio José /Salcedo/
1 SEX M
1 BIRT
2 DATE 13 JUN 1790
2 PLAC Chimayó, Nuevo México, Virreinato de Nueva España
1 DEAT
2 DATE 1847
2 PLAC Chimayó, Santa Fe de Nuevo México, México
1 FAMC @F7@
1 FAMS @F6@
0 @I13@ INDI
1 NAME María Manuela /Abeyta/
1 SEX F
1 BIRT
2 DATE 1797
2 PLAC Villa de Santa Fe, Nuevo México, Nueva España
1 FAMS @F6@
0 @I14@ INDI
1 NAME Juan Domingo /Salcedo/
1 SEX M
1 BIRT
2 DATE 4 AUG 1757
2 PLAC Villa de Alburquerque, Nuevo México, Nueva España
1 DEAT
2 DATE BEF 1821
2 PLAC Chimayó, Nuevo México, Nueva España
1 FAMC @F8@
1 FAMS @F7@
0 @I15@ INDI
1 NAME María Rosa /Quintana/
1 SEX F
1 BIRT
2 DATE ABT 1764
2 PLAC Santa Cruz de la Cañada, Nuevo México, Nueva España
1 FAMS @F7@
0 @I16@ INDI
1 NAME Francisco Xavier /Salcedo/
1 SEX M
1 BIRT
2 DATE 3 DEC 1724
2 PLAC Villa de Santa Fe, Nuevo México, Nueva España
1 DEAT
2 DATE 1781
2 PLAC Villa de Alburquerque, Nuevo México, Nueva España
2 NOTE Died in the smallpox epidemic.
1 FAMC @F9@
1 FAMS @F8@
0 @I17@ INDI
1 NAME Juana Gertrudis /Anaya/
1 SEX F
1 BIRT
2 DATE 1731
2 PLAC Villa de Alburquerque, Nuevo México, Nueva España
1 FAMS @F8@
0 @I18@ INDI
1 NAME Miguel /de Salcedo/
1 SEX M
1 BIRT
2 DATE 29 SEP 1687
2 PLAC Zacatecas, Nueva Galicia, Nueva España
1 IMMI
2 DATE MAY 1695
2 PLAC Santa Fe, Nuevo México, Nueva España
2 NOTE Came as a child with the settlers from Zacatecas.
1 DEAT
2 DATE 1752
2 PLAC Villa de Santa Fe, Nuevo México, Nueva España
1 FAMC @F10@
1 FAMS @F9@
0 @I19@ INDI
1 NAME Antonia /Lucero/
1 SEX F
1 BIRT
2 DATE ABT 1699
2 PLAC Villa de Santa Fe, Nuevo México, Nueva España
1 FAMS @F9@
0 @I20@ INDI
1 NAME Diego /de Salcedo/
1 SEX M
1 BIRT
2 DATE 13 NOV 1654
2 PLAC Nuestra Señora de los Zacatecas, Nueva Galicia, Nueva España
1 DEAT
2 DATE 1711
2 PLAC Santa Fe, Nuevo México, Nueva España
1 FAMC @F11@
1 FAMS @F10@
0 @I21@ INDI
1 NAME Beatriz /Perdomo/
1 SEX F
1 BIRT
2 DATE 1663
2 PLAC San Cristóbal de La Laguna, Tenerife, Islas Canarias
1 IMMI
2 DATE 1680
2 PLAC San Juan de Ulúa, Veracruz, Nueva España
1 DEAT
2 DATE AFT 1712
2 PLAC Santa Fe, Nuevo México, Nueva España
1 FAMS @F10@
0 @I22@ INDI
1 NAME Alonso /de Salcedo/
1 SEX M
1 BIRT
2 DATE 23 JAN 1622
2 PLAC Cáceres, Extremadura, Corona de Castilla
1 IMMI
2 DATE 1646
2 PLAC Zacatecas, Nueva Galicia, Nueva España
1 DEAT
2 DATE 1690
2 PLAC Zacatecas, Nueva Galicia, Nueva España
1 FAMC @F12@
1 FAMS @F11@
0 @I23@ INDI
1 NAME Isabel /Henriques/
1 SEX F
1 BIRT
2 DATE 1627
2 PLAC Lisboa, Reino de Portugal
1 IMMI
2 DATE BET 1647 AND 1649
2 PLAC Zacatecas, Nueva Galicia, Nueva España
1 FAMC @F13@
1 FAMS @F11@
0 @I24@ INDI
1 NAME Hernando /de Salcedo/
1 SEX M
1 CHR
2 DATE 2 JUN 1590
2 PLAC Sevilla, Reino de Sevilla, Corona de Castilla
1 RESI
2 DATE 1615
2 PLAC Cáceres, Extremadura, Corona de Castilla
1 DEAT
2 DATE 1649
2 PLAC Sevilla, Andalucía, España
2 NOTE Died in the great plague of Seville.
1 FAMC @F14@
1 FAMS @F12@
0 @I25@ INDI
1 NAME Inés /Holguín/
1 SEX F
1 BIRT
2 DATE ABT 1596
2 PLAC Cáceres, Cáceres, Extremadura, España
1 FAMS @F12@
0 @I26@ INDI
1 NAME Manuel /Henriques/
1 SEX M
1 BIRT
2 DATE EST 1591
2 PLAC Safed, Ottoman Syria, Ottoman Empire
1 IMMI
2 DATE 1614
2 PLAC Lisboa, Reino de Portugal
1 DEAT
2 DATE 1650
2 PLAC Lisboa, Portugal
1 FAMC @F15@
1 FAMS @F13@
0 @I27@ INDI
1 NAME Leonor /Nunes/
1 SEX F
1 BIRT
2 DATE ABT 1598
2 PLAC Lisboa, Portugal
1 FAMS @F13@
0 @I28@ INDI
1 NAME Martín /de Salcedo/
1 SEX M
1 BIRT
2 DATE 11 NOV 1561
2 PLAC Triana, Sevilla, España
1 DEAT
2 DATE 1622
2 PLAC Sevilla, Andalucía, España
1 FAMS @F14@
0 @I29@ INDI
1 NAME Gaspar /Enríquez/
1 SEX M
1 BIRT
2 DATE ABT 1560
2 PLAC Toledo, Reino de Toledo, Corona de Castilla
1 IMMI
2 DATE 1588
2 PLAC Safed, Ottoman Syria, Ottoman Empire
2 NOTE Left Toledo as a converso and returned to open Jewish life in Safed.
1 DEAT
2 DATE AFT 1612
2 PLAC Safed, Galilee, Ottoman Empire
1 FAMS @F15@
0 @F1@ FAM
1 HUSB @I2@
1 WIFE @I3@
1 CHIL @I1@
1 MARR
2 DATE 25 APR 1912
2 PLAC Albuquerque, Bernalillo, New Mexico, USA
0 @F2@ FAM
1 HUSB @I4@
1 WIFE @I5@
1 CHIL @I2@
1 MARR
2 DATE 1879
2 PLAC Galveston, Galveston, Texas, USA
0 @F3@ FAM
1 HUSB @I6@
1 WIFE @I7@
1 CHIL @I3@
1 MARR
2 DATE 1883
2 PLAC Santuario de Chimayó, New Mexico Territory
0 @F4@ FAM
1 HUSB @I8@
1 WIFE @I9@
1 CHIL @I4@
0 @F5@ FAM
1 HUSB @I10@
1 WIFE @I11@
1 CHIL @I6@
1 MARR
2 DATE 1851
2 PLAC Santa Fe, Santa Fe, New Mexico Territory, USA
0 @F6@ FAM
1 HUSB @I12@
1 WIFE @I13@
1 CHIL @I10@
1 MARR
2 DATE 1818
2 PLAC Villa de Santa Fe, Nuevo México, Nueva España
0 @F7@ FAM
1 HUSB @I14@
1 WIFE @I15@
1 CHIL @I12@
1 MARR
2 DATE 1784
2 PLAC Santa Cruz de la Cañada, Nuevo México, Nueva España
0 @F8@ FAM
1 HUSB @I16@
1 WIFE @I17@
1 CHIL @I14@
1 MARR
2 DATE 1752
2 PLAC Villa de Alburquerque, Nuevo México, Nueva España
0 @F9@ FAM
1 HUSB @I18@
1 WIFE @I19@
1 CHIL @I16@
1 MARR
2 DATE 1718
2 PLAC Villa de Santa Fe, Nuevo México, Nueva España
0 @F10@ FAM
1 HUSB @I20@
1 WIFE @I21@
1 CHIL @I18@
1 MARR
2 DATE 1684
2 PLAC Zacatecas, Nueva Galicia, Nueva España
0 @F11@ FAM
1 HUSB @I22@
1 WIFE @I23@
1 CHIL @I20@
1 MARR
2 DATE ABT 1650
2 PLAC Zacatecas, Nueva Galicia, Nueva España
0 @F12@ FAM
1 HUSB @I24@
1 WIFE @I25@
1 CHIL @I22@
1 MARR
2 DATE 1616
2 PLAC Cáceres, Extremadura, Corona de Castilla
0 @F13@ FAM
1 HUSB @I26@
1 WIFE @I27@
1 CHIL @I23@
1 MARR
2 DATE 1620
2 PLAC Lisboa, Reino de Portugal
0 @F14@ FAM
1 HUSB @I28@
1 CHIL @I24@
0 @F15@ FAM
1 HUSB @I29@
1 CHIL @I26@
0 TRLR
`;
