import { LEVANT_GEO_PHOTO_PINS } from './chaptersLevantHistory';
import { EXTRA_GEO_PHOTO_PINS } from './geoPhotoPinsExpansion';
import { PREHISTORY_GEO_PHOTO_PINS } from './geoPhotoPinsPrehistory';

export interface GeoPhotoPin {
  id: string;
  lng: number;
  lat: number;
  title: string;
  year: string;
  caption: string;
  url: string;
  highResUrl: string;
  color: string;
  zoomTarget?: { zoom: number; pitch: number; bearing: number };
}

/**
 * Experimental 3D Geo-Anchored Archival Photo Pins:
 * Places verified historical paintings, codices, and site photographs directly
 * above their real-world 3D terrain coordinates with glowing anchor stems.
 */
const CORE_GEO_PHOTO_PINS: Record<string, GeoPhotoPin[]> = {
  'caravel-and-sails-1400': [
    {
      id: 'pin-sagres-caravel',
      lng: -8.94,
      lat: 37.01,
      title: 'Iberian Caravel (Lagos)',
      year: 'c. 1430',
      caption: 'Lateen-rigged caravela latina perfected along Portugal’s Algarve coast',
      url: 'https://upload.wikimedia.org/wikipedia/commons/6/64/LaPinta.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      highResUrl:
        'https://upload.wikimedia.org/wikipedia/commons/6/64/LaPinta.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      color: '#F4C430',
      zoomTarget: { zoom: 7.4, pitch: 52, bearing: -12 },
    },
  ],
  'cortes-tenochtitlan-1519': [
    {
      id: 'pin-cempoala',
      lng: -96.4,
      lat: 19.45,
      title: 'Cempoala Ruins',
      year: '1519',
      caption: 'Totonac capital on the Gulf coast that forged the first anti-Mexica alliance',
      url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Zempoala-06.jpg/330px-Zempoala-06.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      highResUrl:
        'https://upload.wikimedia.org/wikipedia/commons/b/b8/Zempoala-06.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      color: '#5CE1E6',
      zoomTarget: { zoom: 9.2, pitch: 52, bearing: -14 },
    },
    {
      id: 'pin-cholula',
      lng: -98.305,
      lat: 19.063,
      title: 'Cholula Massacre',
      year: 'OCT 1519',
      caption: 'La Conquista de Cholula (c. 1670) depicting the Courtyard of Quetzalcoatl',
      url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/%27La_Conquista_de_Cholula%27_ca._1670-1730._Workshop_of_Los_Gonzalez_%281670-1730%29_-_Museo_Franz_Mayer_-_Mexico_2024_%282%29.jpg/330px-%27La_Conquista_de_Cholula%27_ca._1670-1730._Workshop_of_Los_Gonzalez_%281670-1730%29_-_Museo_Franz_Mayer_-_Mexico_2024_%282%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      highResUrl:
        'https://upload.wikimedia.org/wikipedia/commons/3/3d/%27La_Conquista_de_Cholula%27_ca._1670-1730._Workshop_of_Los_Gonzalez_%281670-1730%29_-_Museo_Franz_Mayer_-_Mexico_2024_%282%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      color: '#FF3B30',
      zoomTarget: { zoom: 10.4, pitch: 54, bearing: -18 },
    },
    {
      id: 'pin-paso-cortes',
      lng: -98.647,
      lat: 19.086,
      title: 'Paso de Cortés',
      year: 'NOV 1519',
      caption: '12,100-foot volcanic pass between Popocatépetl and Iztaccíhuatl',
      url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Volcanes_DF.JPG/330px-Volcanes_DF.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      highResUrl:
        'https://upload.wikimedia.org/wikipedia/commons/c/c5/Volcanes_DF.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      color: '#F4C430',
      zoomTarget: { zoom: 9.8, pitch: 58, bearing: -28 },
    },
    {
      id: 'pin-tenochtitlan',
      lng: -99.1332,
      lat: 19.4326,
      title: 'Tenochtitlan Siege',
      year: '1521',
      caption: 'Lake Texcoco island metropolis besieged by brigantines and 80,000+ allies',
      url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Conquista-de-M%C3%A9xico-por-Cort%C3%A9s-Tenochtitlan-Painting.png/330px-Conquista-de-M%C3%A9xico-por-Cort%C3%A9s-Tenochtitlan-Painting.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      highResUrl:
        'https://upload.wikimedia.org/wikipedia/commons/2/20/Conquista-de-M%C3%A9xico-por-Cort%C3%A9s-Tenochtitlan-Painting.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      color: '#FF453A',
      zoomTarget: { zoom: 10.6, pitch: 54, bearing: -16 },
    },
  ],
  'pizarro-inca-1532': [
    {
      id: 'pin-cajamarca-ransom',
      lng: -78.512,
      lat: -7.157,
      title: 'Cajamarca Ransom Room',
      year: '1532',
      caption: 'El Cuarto del Rescate where 13,420 lbs of gold were gathered for Atahualpa',
      url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Cajamarca_cuarto_del_rescate.jpg/330px-Cajamarca_cuarto_del_rescate.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      highResUrl:
        'https://upload.wikimedia.org/wikipedia/commons/6/6f/Cajamarca_cuarto_del_rescate.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      color: '#F4C430',
      zoomTarget: { zoom: 11.2, pitch: 54, bearing: 16 },
    },
    {
      id: 'pin-qhapaq-nan',
      lng: -75.5,
      lat: -11.78,
      title: 'Qhapaq Ñan (Jauja)',
      year: '1533',
      caption: 'Royal Inca highway linking Cajamarca to the high Andean capital of Cusco',
      url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Inca_road_system.jpg/330px-Inca_road_system.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      highResUrl:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Inca_road_system.jpg/3840px-Inca_road_system.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      color: '#C084FC',
      zoomTarget: { zoom: 8.6, pitch: 54, bearing: 18 },
    },
    {
      id: 'pin-cusco-coricancha',
      lng: -71.975,
      lat: -13.52,
      title: 'Coricancha & Sacsayhuamán',
      year: '1533–36',
      caption: 'Temple of the Sun in Cusco stripped of 700 solid-gold wall plates',
      url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG/330px-Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      highResUrl:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG/3840px-Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      color: '#FF453A',
      zoomTarget: { zoom: 11.4, pitch: 54, bearing: 14 },
    },
  ],
  'coronado-southwest-1540': [
    {
      id: 'pin-hawikuh-zuni',
      lng: -108.99,
      lat: 34.93,
      title: 'Zuni / Hawikuh',
      year: 'JUL 1540',
      caption: 'Zuni ancestral town near Gallup, NM stormed by Coronado’s expedition',
      url: 'https://upload.wikimedia.org/wikipedia/commons/6/6b/Hawikuh_church.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      highResUrl:
        'https://upload.wikimedia.org/wikipedia/commons/6/6b/Hawikuh_church.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
      color: '#FF453A',
      zoomTarget: { zoom: 9.2, pitch: 54, bearing: 14 },
    },
    {
      id: 'pin-grand-canyon',
      lng: -112.14,
      lat: 36.06,
      title: 'Grand Canyon (Cárdenas)',
      year: 'SEP 1540',
      caption: 'Hopi guides lead García López de Cárdenas to the South Rim',
      url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Canyon_River_Tree_%28165872763%29.jpeg/960px-Canyon_River_Tree_%28165872763%29.jpeg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      highResUrl:
        'https://upload.wikimedia.org/wikipedia/commons/3/31/Canyon_River_Tree_%28165872763%29.jpeg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
      color: '#F4C430',
      zoomTarget: { zoom: 9.8, pitch: 56, bearing: 20 },
    },
  ],
  'onate-acoma-1598': [
    {
      id: 'pin-acoma-sky-city',
      lng: -107.5823,
      lat: 34.8965,
      title: 'Acoma "Sky City" Mesa',
      year: 'JAN 1599',
      caption: '365-foot sheer sandstone monolith assaulted by Zaldívar’s siege column',
      url: 'https://upload.wikimedia.org/wikipedia/commons/f/f3/Acoma_New_Mexico_1846_-_1847.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      highResUrl:
        'https://upload.wikimedia.org/wikipedia/commons/f/f3/Acoma_New_Mexico_1846_-_1847.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
      color: '#FF3B30',
      zoomTarget: { zoom: 13.7, pitch: 44, bearing: 26 },
    },
  ],
  'trail-of-tears-1830': [
    {
      id: 'pin-cherokee-john-ross',
      lng: -84.78,
      lat: 35.16,
      title: 'Cherokee Stockades (TN/GA)',
      year: '1838',
      caption: 'Principal Chief John Ross & 16,000 Cherokee rounded up at Red Clay & New Echota',
      url: 'https://upload.wikimedia.org/wikipedia/commons/0/06/John_Ross_of_the_Cherokee.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      highResUrl:
        'https://upload.wikimedia.org/wikipedia/commons/0/06/John_Ross_of_the_Cherokee.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
      color: '#FF6B6B',
      zoomTarget: { zoom: 7.2, pitch: 48, bearing: -8 },
    },
    {
      id: 'pin-seminole-osceola',
      lng: -82.45,
      lat: 27.94,
      title: 'Seminole Florida (Osceola)',
      year: '1835–42',
      caption: 'Osceola & Seminole resistance in Florida before Fort Brooke sea deportations',
      url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/03/George_Catlin_-_Os-ce-o-l%C3%A1%2C_The_Black_Drink%2C_a_Warrior_of_Great_Distinction_-_1985.66.301_-_Smithsonian_American_Art_Museum.jpg/960px-George_Catlin_-_Os-ce-o-l%C3%A1%2C_The_Black_Drink%2C_a_Warrior_of_Great_Distinction_-_1985.66.301_-_Smithsonian_American_Art_Museum.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      highResUrl:
        'https://upload.wikimedia.org/wikipedia/commons/0/03/George_Catlin_-_Os-ce-o-l%C3%A1%2C_The_Black_Drink%2C_a_Warrior_of_Great_Distinction_-_1985.66.301_-_Smithsonian_American_Art_Museum.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
      color: '#8AC926',
      zoomTarget: { zoom: 6.8, pitch: 46, bearing: -6 },
    },
    {
      id: 'pin-oklahoma-memorial',
      lng: -94.97,
      lat: 35.91,
      title: 'Tahlequah / Fort Gibson',
      year: '1831–42',
      caption: 'Indian Territory terminus where the Five Displaced Nations rebuilt',
      url: 'https://upload.wikimedia.org/wikipedia/commons/e/ed/TrailofTearsMemorial-3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      highResUrl:
        'https://upload.wikimedia.org/wikipedia/commons/e/ed/TrailofTearsMemorial-3.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
      color: '#5CE1E6',
      zoomTarget: { zoom: 7.4, pitch: 48, bearing: -10 },
    },
  ],
};

/** Joins two pin lists chapter by chapter. If a pin ID repeats, the first list wins. */
function mergePins(
  base: Record<string, GeoPhotoPin[]>,
  extra: Record<string, GeoPhotoPin[]>
): Record<string, GeoPhotoPin[]> {
  const merged = { ...base };
  for (const [chapterId, pins] of Object.entries(extra)) {
    const existing = base[chapterId] ?? [];
    const seen = new Set(existing.map((pin) => pin.id));
    merged[chapterId] = [...existing, ...pins.filter((pin) => !seen.has(pin.id))];
  }
  return merged;
}

/** Chapter ID to its geo-anchored photo pins. */
export const CHAPTER_GEO_PHOTO_PINS = [
  EXTRA_GEO_PHOTO_PINS,
  PREHISTORY_GEO_PHOTO_PINS,
  LEVANT_GEO_PHOTO_PINS,
].reduce(mergePins, CORE_GEO_PHOTO_PINS);
