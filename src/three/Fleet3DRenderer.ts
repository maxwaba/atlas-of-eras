import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ColonialPower, VesselKind } from '../data/timelineData';

export type HistoricalShipMake =
  | 'caravel-lateen'
  | 'carrack-nao'
  | 'spanish-galleon'
  | 'english-race-galleon'
  | 'dutch-vlieboot'
  | 'french-barque-longue'
  | 'frigate-corvette'
  | 'river-steamboat'
  | 'covered-wagon'
  | 'conquistador-cavalry'
  | 'silver-llama-train'
  | 'ancient-galley'
  | 'modern-warship'
  | 'armored-column'
  | 'orbital-spacecraft';

/** How a vessel moves, which decides its idle animation and whether it leaves a wake */
type Locomotion = 'water' | 'wagon' | 'gallop' | 'tracked' | 'orbital';

function getLocomotion(make: HistoricalShipMake): Locomotion {
  switch (make) {
    case 'covered-wagon':
      return 'wagon';
    case 'conquistador-cavalry':
    case 'silver-llama-train':
      return 'gallop';
    case 'armored-column':
      return 'tracked';
    case 'orbital-spacecraft':
      return 'orbital';
    default:
      return 'water';
  }
}

/** Seafaring tradition behind a `galley` route, inferred from its route id */
type GalleyTradition = 'mediterranean' | 'norse' | 'polynesian' | 'ming';

function resolveGalleyTradition(routeId: string): GalleyTradition {
  if (/viking|norse|longship|vinland|varangian/i.test(routeId)) return 'norse';
  if (/polynes|austrones|lapita|hawai|rapa-?nui|aotearoa|maori|wayfind/i.test(routeId)) {
    return 'polynesian';
  }
  if (/zheng|(^|-)ming(-|$)|junk|treasure-fleet/i.test(routeId)) return 'ming';
  return 'mediterranean';
}

const GALLEY_CLASS_INFO: Record<GalleyTradition, ShipClassInfo> = {
  mediterranean: {
    shipClass: 'Ancient Oared Galley',
    rigSummary: 'Timber Hull · Banked Oars · Single Square Sail · Shallow Coastal Draft',
    accentColor: '#E09F3E',
  },
  norse: {
    shipClass: 'Norse Longship (Langskip)',
    rigSummary: 'Clinker-Built Hull · Oars + Single Square Wool Sail · ~1m Draft',
    accentColor: '#E09F3E',
  },
  polynesian: {
    shipClass: 'Polynesian Voyaging Canoe',
    rigSummary: 'Double-Hulled or Outrigger Canoe · Crab-Claw Sails · Star-Path Wayfinding',
    accentColor: '#E09F3E',
  },
  ming: {
    shipClass: 'Ming Treasure Junk (Baochuan)',
    rigSummary: 'Multi-Masted Battened Sails · Watertight Bulkheads · Stern-Mounted Rudder',
    accentColor: '#E09F3E',
  },
};

export interface SquadronMemberSpec {
  make: HistoricalShipMake;
  /** Progress offset behind the lead ship (e.g. 0 for flagship, -0.018 for 1st escort) */
  trailOffset: number;
  /** Lateral pixel offset perpendicular to track so escorts sail in echelon formation */
  lateralPx: number;
  scaleMultiplier: number;
}

export interface FleetVesselSpawnSpec {
  id: string;
  routeId: string;
  vesselKind: VesselKind;
  power: ColonialPower;
  accentColor: string;
  year: number;
  isFeatured: boolean;
  isSlaveShip: boolean;
}

interface ActiveVessel3D {
  id: string;
  make: HistoricalShipMake;
  isFeatured: boolean;
  scaleMultiplier: number;
  lateralPx: number;
  trailOffset: number;
  phaseSeed: number;
  locomotion: Locomotion;
  smoothedYaw: number | null;
  rootGroup: THREE.Group;
  tiltGroup: THREE.Group;
  yawGroup: THREE.Group;
  rollPitchGroup: THREE.Group;
  paddleWheels: THREE.Object3D[];
  smokePuffs: THREE.Mesh[];
  wakeMesh: THREE.Mesh | null;
  flags: THREE.Mesh[];
  rig: AnimatedRigParts;
}

/** Moving parts used only by the galley, warship, tank & spacecraft models */
interface AnimatedRigParts {
  /** Port & starboard oar banks, rowed in unison */
  oarBanks: { node: THREE.Object3D; side: number }[];
  /** Gun turrets that slowly traverse around their resting yaw */
  turrets: { node: THREE.Object3D; baseYaw: number; sweepRad: number }[];
  /** Continuously rotating radar antennas */
  radars: THREE.Object3D[];
  /** Pulsing telemetry lights & thruster plumes */
  beacons: THREE.Object3D[];
}

export interface VesselScreenPose {
  x: number;
  y: number;
  aheadX: number;
  aheadY: number;
  visible: boolean;
}

export interface ShipClassInfo {
  shipClass: string;
  rigSummary: string;
  accentColor: string;
}

/** Returns the exact historical ship class & rig summary for any voyage route in the atlas */
export function resolveRouteShipClassInfo(
  routeId: string,
  vesselKind?: VesselKind,
  power?: ColonialPower
): ShipClassInfo {
  if (vesselKind === 'caravan') {
    return {
      shipClass: 'Overland Expedition / Wagon Column',
      rigSummary: 'Cavalry, Pack Mules, Llamas or Covered Wagons',
      accentColor: '#E09F3E',
    };
  }
  if (vesselKind === 'steamboat') {
    return {
      shipClass: '1830s Sidewheel River Steamboat',
      rigSummary: 'Flat-Bottomed Twin-Stack Paddlewheeler · Shallow River Draft',
      accentColor: '#5CE1E6',
    };
  }
  if (vesselKind === 'galley') {
    return GALLEY_CLASS_INFO[resolveGalleyTradition(routeId)];
  }
  if (vesselKind === 'warship') {
    return {
      shipClass: 'Steel Naval Warship',
      rigSummary: 'Armored Steel Hull · Engine-Driven Screws · Turreted Guns & Mast Radar',
      accentColor: '#94A3B8',
    };
  }
  if (vesselKind === 'armor') {
    return {
      shipClass: 'Armored Column (Tank Unit)',
      rigSummary: 'Tracked Steel Hull · Sloped Glacis Plate · Rotating Turret & Main Gun',
      accentColor: '#A3B18A',
    };
  }
  if (vesselKind === 'spacecraft') {
    return {
      shipClass: 'Orbital Spacecraft / Satellite',
      rigSummary: 'Rocket-Launched Capsule or Satellite · Foil-Insulated Body · Radio Telemetry',
      accentColor: '#7DD3FC',
    };
  }

  switch (routeId) {
    case 'route-caravel-upwind-tack':
      return {
        shipClass: 'Iberian Caravela Latina',
        rigSummary: '2–3 Triangular Lateen Masts · 50–100t · Upwind Tacking Hull',
        accentColor: '#F4C430',
      };
    case 'route-canaries':
      return {
        shipClass: 'Castilian Lateen Caravels',
        rigSummary: 'Triangular Lateen Rig · Shallow ~2m Draft · Agile Coastal Hull',
        accentColor: '#F4C430',
      };
    case 'route-columbus-1':
      return {
        shipClass: '1 Carrack (Nao) + 2 Caravels',
        rigSummary: 'Santa María: 100t Square-Rigged Nao · Pinta & Niña: 50–60t Caravels',
        accentColor: '#F4C430',
      };
    case 'route-hispaniola-armada-1493':
    case 'route-columbus-2-4':
      return {
        shipClass: 'Carrack (Nao) Flagship + Caravel Fleet',
        rigSummary: 'Marigalante: 200t Nao · Escorted by 14 Agile Iberian Caravels',
        accentColor: '#F4C430',
      };
    case 'route-magellan':
      return {
        shipClass: 'Spanish Carrack (Nao)',
        rigSummary: 'Nao Victoria: 85t · 3 Masts (Square Fore/Main + Lateen Mizzen)',
        accentColor: '#F4C430',
      };
    case 'route-cortes-sea-land':
      return {
        shipClass: 'Carrack (Nao) + Coastal Caravels',
        rigSummary: '11-Ship Mixed Squadron · Shallow-Draft Caravels & Cargo Naos',
        accentColor: '#FF453A',
      };
    case 'route-welser-fleet':
      return {
        shipClass: 'Armed Transatlantic Galleons & Naos',
        rigSummary: '3-Masted High-Stern Ocean Merchantmen Chartered by the Welsers',
        accentColor: '#8AC926',
      };
    case 'route-flota-de-indias':
      return {
        shipClass: 'Spanish Treasure Galleons (Galeones)',
        rigSummary: '500–800t Heavily Armed 3-Masted Bullion Convoy Warships',
        accentColor: '#5CE1E6',
      };
    case 'route-manila-galleon-loop':
      return {
        shipClass: 'Manila Galleon (Nao de China)',
        rigSummary: '1,000–2,000t · Largest Wooden Ships Afloat · 4-Deck Trans-Pacific Hull',
        accentColor: '#5CE1E6',
      };
    case 'route-drake-circumnavigation':
      return {
        shipClass: 'Elizabethan Race-Built Galleon',
        rigSummary: 'Golden Hind: ~120t · Low Forecastle · Fast Maneuvering Broadside',
        accentColor: '#FF7B39',
      };
    case 'route-jamestown-susan-constant':
      return {
        shipClass: 'English Merchant Galleon + Pinnace',
        rigSummary: 'Susan Constant (120t) · Godspeed (40t) · Discovery (20t Pinnace)',
        accentColor: '#FF7B39',
      };
    case 'route-dutch-fort-nassau-1614':
    case 'route-hudson-river-albany':
      return {
        shipClass: 'Dutch Vlieboot / Jacht (River Sloop)',
        rigSummary: 'Halve Maen / Onrust: Flat-Bottomed Shallow-Draft Coastal & River Hull',
        accentColor: '#C084FC',
      };
    case 'route-mayflower-british-trade':
      return {
        shipClass: 'English Merchant Carrack / Fluyt',
        rigSummary: 'Mayflower: ~180t · High-Sided 3-Masted North Atlantic Cargo Ship',
        accentColor: '#FF7B39',
      };
    case 'route-la-belle-voyage':
      return {
        shipClass: 'French Barque-Longue & Royal Frigate',
        rigSummary: 'La Belle (65t Light 3-Masted Barque) & Escort Frigate Le Joly',
        accentColor: '#4EA8DE',
      };
    case 'route-bremerhaven-galveston':
      return {
        shipClass: '19th-Century Emigrant Brig & Bark',
        rigSummary: 'Copper-Sheathed Fast Square-Rigged Transatlantic Packet Ships',
        accentColor: '#8AC926',
      };
    case 'route-alta-california-sea':
    case 'route-humboldt-voyage':
    case 'route-humboldt-pacific-current':
    case 'route-baring-gold-bonds':
    case 'route-cochrane-pacific-squadron':
      return {
        shipClass: '18th–19th c. Copper-Sheathed Frigate / Corvette',
        rigSummary: 'Fast 3-Masted Full-Rigged Naval Warship / Scientific Packet',
        accentColor: '#5CE1E6',
      };
    default:
      if (vesselKind === 'galleon') {
        return {
          shipClass: 'Armed Ocean Galleon',
          rigSummary: '3-Masted High-Stern Warship & Deep-Sea Cargo Carrier',
          accentColor: '#F4C430',
        };
      }
      if (vesselKind === 'frigate' || vesselKind === 'packet') {
        return {
          shipClass:
            power === 'netherlands'
              ? 'Dutch Vlieboot / Ocean Packet'
              : 'Full-Rigged Frigate / Ocean Packet',
          rigSummary: 'Fast 3-Masted Square-Rigged Deep-Water Vessel',
          accentColor: '#5CE1E6',
        };
      }
      return {
        shipClass: 'Iberian Caravel (Lateen / Mixed Rig)',
        rigSummary: '50–100t · Agile Shallow-Draft Ocean & Coastal Explorer',
        accentColor: '#F4C430',
      };
  }
}

/**
 * Maps every documented route in timelineData.ts to the authentic historical
 * ship architecture (and multi-ship squadron formation where historically documented).
 */
export function resolveRouteSquadron(
  routeId: string,
  vesselKind: VesselKind,
  power: ColonialPower,
  isFeatured: boolean
): SquadronMemberSpec[] {
  if (vesselKind === 'caravan') {
    if (routeId === 'route-potosi-silver-train') {
      return isFeatured
        ? [
            { make: 'silver-llama-train', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.05 },
            { make: 'silver-llama-train', trailOffset: -0.045, lateralPx: 9, scaleMultiplier: 0.92 },
          ]
        : [{ make: 'silver-llama-train', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.92 }];
    }

    // Spanish Conquistador Cavalry & Foot Columns (Horses + Armored Spaniards!)
    if (
      routeId === 'route-hispaniola-conquest-march' ||
      routeId === 'route-balboa-darien-march' ||
      routeId === 'route-cortes-inland-march' ||
      routeId === 'route-pizarro-andes-march' ||
      routeId === 'route-coronado' ||
      routeId === 'route-cardenas-grand-canyon' ||
      routeId === 'route-coronado-retreat' ||
      routeId === 'route-lima-vilcabamba' ||
      routeId === 'route-acoma-assault-1599' ||
      routeId === 'route-federmann-bogota' ||
      routeId === 'route-bolivar-san-martin' ||
      routeId === 'route-burgos-royal-road' ||
      routeId === 'route-santa-fe-missions'
    ) {
      return isFeatured
        ? [
            { make: 'conquistador-cavalry', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.12 },
            { make: 'conquistador-cavalry', trailOffset: -0.036, lateralPx: 11, scaleMultiplier: 0.96 },
            { make: 'covered-wagon', trailOffset: -0.072, lateralPx: -8, scaleMultiplier: 0.84 },
          ]
        : [{ make: 'conquistador-cavalry', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.95 }];
    }

    // Frontier / Settler / Removal Covered Wagon Trains (with Horse Teams!)
    return isFeatured
      ? [
          { make: 'covered-wagon', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.98 },
          { make: 'covered-wagon', trailOffset: -0.042, lateralPx: 10, scaleMultiplier: 0.88 },
        ]
      : [{ make: 'covered-wagon', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.86 }];
  }

  if (vesselKind === 'steamboat') {
    return [
      {
        make: 'river-steamboat',
        trailOffset: 0,
        lateralPx: 0,
        scaleMultiplier: 1.05,
      },
    ];
  }

  if (vesselKind === 'galley') {
    if (!isFeatured) {
      return [{ make: 'ancient-galley', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.88 }];
    }
    const consorts: SquadronMemberSpec[] = [
      { make: 'ancient-galley', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.12 },
      { make: 'ancient-galley', trailOffset: -0.03, lateralPx: 14, scaleMultiplier: 0.88 },
    ];
    // Zheng He's treasure ships sailed in large convoys, so his flagship gets a second escort
    if (resolveGalleyTradition(routeId) === 'ming') {
      consorts.push({
        make: 'ancient-galley',
        trailOffset: -0.054,
        lateralPx: -13,
        scaleMultiplier: 0.82,
      });
    }
    return consorts;
  }

  if (vesselKind === 'warship') {
    // Capital ship leading a two-escort screen
    return isFeatured
      ? [
          { make: 'modern-warship', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.14 },
          { make: 'modern-warship', trailOffset: -0.03, lateralPx: 16, scaleMultiplier: 0.78 },
          { make: 'modern-warship', trailOffset: -0.05, lateralPx: -15, scaleMultiplier: 0.78 },
        ]
      : [{ make: 'modern-warship', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.88 }];
  }

  if (vesselKind === 'armor') {
    return isFeatured
      ? [
          { make: 'armored-column', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.12 },
          { make: 'armored-column', trailOffset: -0.04, lateralPx: 13, scaleMultiplier: 0.94 },
          { make: 'armored-column', trailOffset: -0.076, lateralPx: -11, scaleMultiplier: 0.94 },
        ]
      : [{ make: 'armored-column', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.88 }];
  }

  if (vesselKind === 'spacecraft') {
    return [
      {
        make: 'orbital-spacecraft',
        trailOffset: 0,
        lateralPx: 0,
        scaleMultiplier: isFeatured ? 1.2 : 0.92,
      },
    ];
  }

  switch (routeId) {
    // c. 1400–1450 Iberian Caravela Latina Upwind Tacking Demo
    case 'route-caravel-upwind-tack':
      return [
        { make: 'caravel-lateen', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.16 },
      ];

    // 1402 Castilian Caravels
    case 'route-canaries':
      return isFeatured
        ? [
            { make: 'caravel-lateen', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.05 },
            { make: 'caravel-lateen', trailOffset: -0.045, lateralPx: 12, scaleMultiplier: 0.84 },
          ]
        : [{ make: 'caravel-lateen', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.88 }];

    // 1492 Santa María (Nao/Carrack) + Pinta & Niña (Caravels)
    case 'route-columbus-1':
      return isFeatured
        ? [
            { make: 'carrack-nao', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.12 },
            { make: 'caravel-lateen', trailOffset: -0.022, lateralPx: 14, scaleMultiplier: 0.86 },
            { make: 'caravel-lateen', trailOffset: -0.042, lateralPx: -12, scaleMultiplier: 0.82 },
          ]
        : [{ make: 'carrack-nao', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.9 }];

    // 1493 Marigalante (Carrack) & 17-ship fleet to La Isabela
    case 'route-hispaniola-armada-1493':
    case 'route-columbus-2-4':
      return isFeatured
        ? [
            { make: 'carrack-nao', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.08 },
            { make: 'caravel-lateen', trailOffset: -0.028, lateralPx: 13, scaleMultiplier: 0.85 },
          ]
        : [{ make: 'caravel-lateen', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.86 }];

    case 'route-burgos-decrees':
    case 'route-balboa':
    case 'route-alarcon-sea':
      return [{ make: 'caravel-lateen', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.0 }];

    // 1513 Ponce de León: Santiago & Consolación
    case 'route-ponce':
      return isFeatured
        ? [
            { make: 'caravel-lateen', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.02 },
            { make: 'caravel-lateen', trailOffset: -0.04, lateralPx: 11, scaleMultiplier: 0.84 },
          ]
        : [{ make: 'caravel-lateen', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.85 }];

    // 1519 Magellan-Elcano: Nao Victoria (Carrack/Nao)
    case 'route-magellan':
      return [{ make: 'carrack-nao', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.14 }];

    // 1519 Cortés: Flagship Nao Santa María de la Concepción + Caravel
    case 'route-cortes-sea-land':
      return isFeatured
        ? [
            { make: 'carrack-nao', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.06 },
            { make: 'caravel-lateen', trailOffset: -0.045, lateralPx: 12, scaleMultiplier: 0.84 },
          ]
        : [{ make: 'carrack-nao', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.88 }];

    // 1528 German Welser Fleet: La Perla & 3 Galleons
    case 'route-welser-fleet':
      return isFeatured
        ? [
            { make: 'spanish-galleon', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.08 },
            { make: 'spanish-galleon', trailOffset: -0.032, lateralPx: 14, scaleMultiplier: 0.86 },
          ]
        : [{ make: 'spanish-galleon', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.88 }];

    // 1545 Flota de Indias Treasure Convoy (Atocha & Santa Margarita)
    case 'route-flota-de-indias':
      return isFeatured
        ? [
            { make: 'spanish-galleon', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.14 },
            { make: 'spanish-galleon', trailOffset: -0.028, lateralPx: 15, scaleMultiplier: 0.92 },
          ]
        : [{ make: 'spanish-galleon', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.92 }];

    // 1565 Manila Galleon (Largest wooden galleons afloat)
    case 'route-manila-galleon-loop':
      return [
        {
          make: 'spanish-galleon',
          trailOffset: 0,
          lateralPx: 0,
          scaleMultiplier: isFeatured ? 1.22 : 0.96,
        },
      ];

    // 1577 Sir Francis Drake's Golden Hind (Elizabethan Race-Built Galleon)
    case 'route-drake-circumnavigation':
      return [
        {
          make: 'english-race-galleon',
          trailOffset: 0,
          lateralPx: 0,
          scaleMultiplier: isFeatured ? 1.12 : 0.9,
        },
      ];

    // 1607 Jamestown: Susan Constant (120t), Godspeed (40t) & Discovery (20t pinnace)
    case 'route-jamestown-susan-constant':
      return isFeatured
        ? [
            { make: 'english-race-galleon', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.1 },
            { make: 'english-race-galleon', trailOffset: -0.026, lateralPx: 14, scaleMultiplier: 0.86 },
            { make: 'caravel-lateen', trailOffset: -0.048, lateralPx: -11, scaleMultiplier: 0.72 },
          ]
        : [{ make: 'english-race-galleon', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.88 }];

    // 1609-1614 Henry Hudson's Halve Maen & Adriaen Block's Onrust (Dutch Vlieboot / River Sloop)
    case 'route-dutch-fort-nassau-1614':
    case 'route-hudson-river-albany':
      return [
        {
          make: 'dutch-vlieboot',
          trailOffset: 0,
          lateralPx: 0,
          scaleMultiplier: isFeatured ? 1.08 : 0.88,
        },
      ];

    // 1620 Mayflower
    case 'route-mayflower-british-trade':
      return [
        {
          make: 'english-race-galleon',
          trailOffset: 0,
          lateralPx: 0,
          scaleMultiplier: isFeatured ? 1.06 : 0.88,
        },
      ];

    // 1684 La Salle's Barque-Longue La Belle & Frigate Le Joly
    case 'route-la-belle-voyage':
      return isFeatured
        ? [
            { make: 'french-barque-longue', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.08 },
            { make: 'french-barque-longue', trailOffset: -0.032, lateralPx: 13, scaleMultiplier: 0.86 },
          ]
        : [{ make: 'french-barque-longue', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.88 }];

    // 1844 Bremerhaven German Emigrant Packets: Brig Johann Detthardt & Bark Herschel
    case 'route-bremerhaven-galveston':
      return isFeatured
        ? [
            { make: 'frigate-corvette', trailOffset: 0, lateralPx: 0, scaleMultiplier: 1.1 },
            { make: 'frigate-corvette', trailOffset: -0.028, lateralPx: 14, scaleMultiplier: 0.9 },
          ]
        : [{ make: 'frigate-corvette', trailOffset: 0, lateralPx: 0, scaleMultiplier: 0.9 }];

    default: {
      if (
        routeId === 'route-alta-california-sea' ||
        routeId === 'route-humboldt-voyage' ||
        routeId === 'route-humboldt-pacific-current' ||
        routeId === 'route-baring-gold-bonds' ||
        routeId === 'route-cochrane-pacific-squadron'
      ) {
        return [
          {
            make: 'frigate-corvette',
            trailOffset: 0,
            lateralPx: 0,
            scaleMultiplier: isFeatured ? 1.08 : 0.88,
          },
        ];
      }
      if (power === 'britain') {
        return [
          {
            make: 'english-race-galleon',
            trailOffset: 0,
            lateralPx: 0,
            scaleMultiplier: isFeatured ? 1.06 : 0.88,
          },
        ];
      }
      if (power === 'france') {
        return [
          {
            make: 'french-barque-longue',
            trailOffset: 0,
            lateralPx: 0,
            scaleMultiplier: isFeatured ? 1.06 : 0.88,
          },
        ];
      }
      if (power === 'netherlands') {
        return [
          {
            make: 'dutch-vlieboot',
            trailOffset: 0,
            lateralPx: 0,
            scaleMultiplier: isFeatured ? 1.06 : 0.88,
          },
        ];
      }
      if (vesselKind === 'caravel') {
        return [
          {
            make: 'caravel-lateen',
            trailOffset: 0,
            lateralPx: 0,
            scaleMultiplier: isFeatured ? 1.04 : 0.86,
          },
        ];
      }
      return [
        {
          make: 'spanish-galleon',
          trailOffset: 0,
          lateralPx: 0,
          scaleMultiplier: isFeatured ? 1.1 : 0.9,
        },
      ];
    }
  }
}

/* ============================================================================
 * Procedural Sail Cloth & Historical Flag Canvas Textures
 * ========================================================================== */

type SailEmblem =
  | 'castile-cross'
  | 'burgundy-cross'
  | 'st-george'
  | 'plain'
  | 'ochre-stripe'
  | 'crimson-batten';

function createSailTexture(emblem: SailEmblem, tintHex = '#FFF7E4'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Warm sun-bleached linen sailcloth gradient
  const grad = ctx.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#FFFDF7');
  grad.addColorStop(0.55, tintHex);
  grad.addColorStop(1, '#E7D8B9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Vertical canvas panel seams
  ctx.strokeStyle = 'rgba(120, 92, 58, 0.22)';
  ctx.lineWidth = 1.2;
  for (let x = 16; x < 128; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  ctx.strokeRect(2, 2, 124, 124);

  if (emblem === 'castile-cross') {
    // Bold Crimson Order of Christ / Castilian flared cross
    ctx.fillStyle = '#B81D24';
    ctx.fillRect(56, 26, 16, 76);
    ctx.fillRect(26, 56, 76, 16);
    // Flared serifs
    ctx.beginPath();
    ctx.moveTo(46, 24);
    ctx.lineTo(82, 24);
    ctx.lineTo(68, 36);
    ctx.lineTo(60, 36);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(46, 104);
    ctx.lineTo(82, 104);
    ctx.lineTo(68, 92);
    ctx.lineTo(60, 92);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFF9EC';
    ctx.fillRect(61, 34, 6, 60);
    ctx.fillRect(34, 61, 60, 6);
  } else if (emblem === 'burgundy-cross') {
    // Ragged Crimson Cross of Burgundy (Cruz de Borgoña)
    ctx.strokeStyle = '#B81D24';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(26, 26);
    ctx.lineTo(102, 102);
    ctx.moveTo(102, 26);
    ctx.lineTo(26, 102);
    ctx.stroke();
    // Knotted branches
    ctx.lineWidth = 5;
    for (const d of [38, 64, 90]) {
      ctx.beginPath();
      ctx.moveTo(d - 8, d + 4);
      ctx.lineTo(d + 8, d - 4);
      ctx.moveTo(128 - d - 8, d - 4);
      ctx.lineTo(128 - d + 8, d + 4);
      ctx.stroke();
    }
  } else if (emblem === 'st-george') {
    ctx.fillStyle = '#C8102E';
    ctx.fillRect(57, 22, 14, 84);
    ctx.fillRect(22, 57, 84, 14);
  } else if (emblem === 'ochre-stripe') {
    // Sun-faded ochre wool with broad crimson stripes (galleys, longships & canoes)
    ctx.fillStyle = '#E3A548';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#A8321F';
    for (let x = 0; x < 128; x += 32) ctx.fillRect(x, 0, 16, 128);
  } else if (emblem === 'crimson-batten') {
    // Tanbark-dyed junk sail stiffened by horizontal bamboo battens
    ctx.fillStyle = '#B4472B';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#F0C374';
    for (let y = 10; y < 128; y += 20) ctx.fillRect(0, y, 128, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const FLAG_RASTER_SCALE = 3;
/** Flags stream aft at a slight angle so they never turn edge-on to the default camera */
const FLAG_STREAM_YAW = 0.5;

/** Texture-cache key: a new key starts at every year where `createFlagTexture` changes design */
function getFlagEraKey(power: ColonialPower, year: number): string {
  if (power === 'portugal') {
    return year >= 1910 ? 'republic' : year >= 1822 ? 'imperial' : 'christ';
  }
  if (power === 'ussr' || power === 'world') return 'all';
  return year >= 1840 ? '1840' : year >= 1790 ? '1790' : year >= 1785 ? '1785' : year >= 1607 ? '1607' : '1500';
}

/** White field with the crimson flared cross of the Order of Christ, voided in white */
function drawOrderOfChristFlag(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(0, 0, 64, 36);
  ctx.save();
  ctx.translate(32, 18);
  ctx.fillStyle = '#C1121F';
  for (let arm = 0; arm < 4; arm++) {
    ctx.beginPath();
    ctx.moveTo(-3.4, 0);
    ctx.lineTo(-3.4, -10);
    ctx.lineTo(-6.6, -15);
    ctx.lineTo(6.6, -15);
    ctx.lineTo(3.4, -10);
    ctx.lineTo(3.4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(Math.PI / 2);
  }
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(-1.1, -10.5, 2.2, 21);
  ctx.fillRect(-10.5, -1.1, 21, 2.2);
  ctx.restore();
}

/** Empire of Brazil (1822-1889): green field, gold rhombus, green shield with a blue ring */
function drawBrazilianImperialFlag(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#00843D';
  ctx.fillRect(0, 0, 64, 36);
  ctx.fillStyle = '#F4C430';
  ctx.beginPath();
  ctx.moveTo(32, 1.5);
  ctx.lineTo(62, 18);
  ctx.lineTo(32, 34.5);
  ctx.lineTo(2, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#00843D';
  ctx.beginPath();
  ctx.moveTo(24, 10);
  ctx.lineTo(40, 10);
  ctx.lineTo(40, 20);
  ctx.quadraticCurveTo(39, 26, 32, 28);
  ctx.quadraticCurveTo(25, 26, 24, 20);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1D4ED8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(32, 18, 5.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#C1121F';
  ctx.fillRect(31, 13, 2, 10);
  ctx.fillRect(27, 17, 10, 2);
}

/** Portuguese Republic (1910-): green hoist, red fly, gold armillary sphere & shield */
function drawPortugueseRepublicFlag(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#DA291C';
  ctx.fillRect(0, 0, 64, 36);
  ctx.fillStyle = '#046A38';
  ctx.fillRect(0, 0, 25.6, 36);
  ctx.strokeStyle = '#FFE900';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(25.6, 18, 8.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(25.6, 18, 8.6, 3, 0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#DA291C';
  ctx.fillRect(21.4, 12.4, 8.4, 10.6);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(22.8, 13.8, 5.6, 7.8);
  ctx.fillStyle = '#1D3E9E';
  ctx.fillRect(24.7, 14.6, 1.8, 6.2);
  ctx.fillRect(23.2, 16.7, 4.8, 1.8);
}

/** Crimson banner with a gold star above the hammer & sickle in the hoist canton */
function drawSovietFlag(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#CC0000';
  ctx.fillRect(0, 0, 64, 36);
  ctx.fillStyle = '#F4C430';
  ctx.strokeStyle = '#F4C430';

  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 3.2 : 1.3;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(14 + Math.cos(a) * r, 4.6 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  // Sickle blade opening toward the upper left, with its grip at the lower left
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(13.4, 14.2, 5.4, -Math.PI * 0.42, Math.PI * 0.72);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10.2, 18.6);
  ctx.lineTo(7.8, 21);
  ctx.stroke();
  // Hammer crossing it from lower right to upper left
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(19.6, 21);
  ctx.lineTo(10.8, 12.2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(8.6, 13.8);
  ctx.lineTo(12.6, 9.8);
  ctx.stroke();
}

/** Celestial blue banner with a golden globe of meridians & parallels */
function drawWorldFlag(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#0284C7';
  ctx.fillRect(0, 0, 64, 36);
  ctx.strokeStyle = '#F4C430';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(32, 18, 12.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(32, 18, 5.6, 12.5, 0, 0, Math.PI * 2);
  ctx.moveTo(32, 5.5);
  ctx.lineTo(32, 30.5);
  ctx.moveTo(19.5, 18);
  ctx.lineTo(44.5, 18);
  ctx.moveTo(21.6, 11.2);
  ctx.lineTo(42.4, 11.2);
  ctx.moveTo(21.6, 24.8);
  ctx.lineTo(42.4, 24.8);
  ctx.stroke();
}

function createFlagTexture(power: ColonialPower, year: number): THREE.CanvasTexture {
  // Designs are drawn in a 64x36 space and rasterized at 3x so small emblems stay crisp
  const canvas = document.createElement('canvas');
  canvas.width = 64 * FLAG_RASTER_SCALE;
  canvas.height = 36 * FLAG_RASTER_SCALE;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(FLAG_RASTER_SCALE, FLAG_RASTER_SCALE);

  if (power === 'spain') {
    if (year >= 1785) {
      // 1785 Spanish Naval Ensign (Rojigualda)
      ctx.fillStyle = '#C60B1E';
      ctx.fillRect(0, 0, 64, 9);
      ctx.fillRect(0, 27, 64, 9);
      ctx.fillStyle = '#FFC400';
      ctx.fillRect(0, 9, 64, 18);
    } else {
      // Cross of Burgundy on white
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(0, 0, 64, 36);
      ctx.strokeStyle = '#C60B1E';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(4, 4);
      ctx.lineTo(60, 32);
      ctx.moveTo(60, 4);
      ctx.lineTo(4, 32);
      ctx.stroke();
    }
  } else if (power === 'britain') {
    ctx.fillStyle = year >= 1607 ? '#012169' : '#FFFFFF';
    ctx.fillRect(0, 0, 64, 36);
    if (year >= 1607) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(64, 36);
      ctx.moveTo(64, 0);
      ctx.lineTo(0, 36);
      ctx.stroke();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(26, 0, 12, 36);
    ctx.fillRect(0, 12, 64, 12);
    ctx.fillStyle = '#C8102E';
    ctx.fillRect(28, 0, 8, 36);
    ctx.fillRect(0, 14, 64, 8);
  } else if (power === 'netherlands') {
    // Authentic Dutch Prinsenvlag (Orange-White-Blue)
    ctx.fillStyle = '#FF7F00';
    ctx.fillRect(0, 0, 64, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 12, 64, 12);
    ctx.fillStyle = '#3B82F6';
    ctx.fillRect(0, 24, 64, 12);
  } else if (power === 'france') {
    // Royal French Pavilion (White/Blue & Gold)
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(0, 0, 22, 36);
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(22, 0, 42, 36);
    ctx.fillStyle = '#F4C430';
    ctx.beginPath();
    ctx.arc(42, 18, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (power === 'germany') {
    if (year >= 1840) {
      // Forty-Eighter / German Confederation Black-Red-Gold
      ctx.fillStyle = '#18181B';
      ctx.fillRect(0, 0, 64, 12);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(0, 12, 64, 12);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(0, 24, 64, 12);
    } else if (year >= 1790) {
      // Prussian Black-White-Black
      ctx.fillStyle = '#18181B';
      ctx.fillRect(0, 0, 64, 7);
      ctx.fillRect(0, 29, 64, 7);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 7, 64, 22);
      ctx.fillStyle = '#18181B';
      ctx.beginPath();
      ctx.arc(30, 18, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Welser / Augsburg Red & White
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(0, 0, 64, 18);
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(0, 18, 64, 18);
    }
  } else if (power === 'portugal') {
    if (year < 1822) {
      drawOrderOfChristFlag(ctx);
    } else if (year < 1910) {
      drawBrazilianImperialFlag(ctx);
    } else {
      drawPortugueseRepublicFlag(ctx);
    }
  } else if (power === 'ussr') {
    drawSovietFlag(ctx);
  } else if (power === 'world') {
    drawWorldFlag(ctx);
  } else {
    // U.S. Stars & Stripes
    for (let s = 0; s < 7; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#B91C1C' : '#FFFFFF';
      ctx.fillRect(0, s * (36 / 7), 64, 36 / 7 + 0.5);
    }
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(0, 0, 26, 20);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* ============================================================================
 * 3D Parametric Lofted Naval Hull & Billowing Sail Builders
 * Coordinate space: +Y = Bow (Forward), +X = Starboard, +Z = Up (Masts)
 * ========================================================================== */

interface HullProfile {
  length: number;
  beam: number;
  depth: number;
  sternRise: number;
  bowRise: number;
  tumblehome: number;
}

function createLoftedHullGeometry(p: HullProfile): THREE.BufferGeometry {
  const uSteps = 14;
  const vSteps = 8; // From keel center -> port -> deck -> starboard -> keel
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Cross-section half-profile at normalized station u in [0 (stern) .. 1 (bow)]
  const sampleSection = (u: number) => {
    const y = (u - 0.5) * p.length;
    // Longitudinal width envelope: fuller midships-forward, tapered bow, transom stern
    let beamFactor: number;
    if (u < 0.15) {
      beamFactor = 0.52 + (u / 0.15) * 0.36;
    } else if (u < 0.65) {
      beamFactor = 0.88 + Math.sin(((u - 0.15) / 0.5) * Math.PI) * 0.12;
    } else {
      beamFactor = Math.pow(Math.max(0.02, 1 - (u - 0.65) / 0.35), 0.72) * 0.88;
    }

    const halfW = (p.beam * 0.5) * beamFactor;
    const sheerZ =
      p.depth +
      (u < 0.32 ? Math.pow((0.32 - u) / 0.32, 1.45) * p.sternRise : 0) +
      (u > 0.72 ? Math.pow((u - 0.72) / 0.28, 1.35) * p.bowRise : 0);
    const keelZ = u > 0.86 ? ((u - 0.86) / 0.14) * p.depth * 0.45 : 0;

    // 9 points around full cross-section (keel -> starboard gunwale -> deck center -> port gunwale -> keel)
    const topW = halfW * (1 - p.tumblehome);
    return [
      [0, y, keelZ],
      [halfW * 0.62, y, keelZ + (sheerZ - keelZ) * 0.22],
      [halfW, y, keelZ + (sheerZ - keelZ) * 0.58],
      [topW, y, sheerZ],
      [0, y, sheerZ * 0.92], // recessed wooden weather deck
      [-topW, y, sheerZ],
      [-halfW, y, keelZ + (sheerZ - keelZ) * 0.58],
      [-halfW * 0.62, y, keelZ + (sheerZ - keelZ) * 0.22],
      [0, y, keelZ],
    ];
  };

  for (let iu = 0; iu <= uSteps; iu++) {
    const u = iu / uSteps;
    const ring = sampleSection(u);
    for (let iv = 0; iv <= vSteps; iv++) {
      const pt = ring[iv];
      positions.push(pt[0], pt[1], pt[2]);
      uvs.push(u, iv / vSteps);
    }
  }

  const stride = vSteps + 1;
  for (let iu = 0; iu < uSteps; iu++) {
    for (let iv = 0; iv < vSteps; iv++) {
      const a = iu * stride + iv;
      const b = (iu + 1) * stride + iv;
      const c = (iu + 1) * stride + (iv + 1);
      const d = iu * stride + (iv + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  // Close flat transom stern cap (iu = 0)
  const sternRing = sampleSection(0);
  const sternCenterIdx = positions.length / 3;
  positions.push(0, sternRing[0][1], (sternRing[0][2] + sternRing[3][2]) * 0.5);
  uvs.push(0, 0.5);
  for (let iv = 0; iv < vSteps; iv++) {
    indices.push(sternCenterIdx, iv + 1, iv);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function createBillowingSquareSail(
  width: number,
  height: number,
  belly: number
): THREE.BufferGeometry {
  const segX = 10;
  const segZ = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const v = iz / segZ; // 0 = bottom clews, 1 = top yard
    // Slight trapezoid taper (wider at foot, slightly narrower at head yard)
    const halfW = (width * 0.5) * (1.06 - v * 0.12);
    const footArch = Math.sin(v * Math.PI);
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const x = (u - 0.5) * 2 * halfW;
      const z = (v - 0.5) * height + (v < 0.15 ? Math.sin(u * Math.PI) * height * 0.06 : 0);
      // Billow forward (+Y) in wind!
      const y = belly * Math.sin(u * Math.PI) * (0.28 + 0.72 * footArch);
      positions.push(x, y, z);
      uvs.push(u, 1 - v);
    }
  }

  const stride = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * stride + ix;
      const b = (iz + 1) * stride + ix;
      const c = (iz + 1) * stride + (ix + 1);
      const d = iz * stride + (ix + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function createLateenSailGeometry(
  lengthY: number,
  heightZ: number,
  bellyX: number
): THREE.BufferGeometry {
  // Triangular lateen sail running fore-and-aft along canted yard, billowing slightly to leeward (+X/+Y)
  const steps = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Apex forward-low (tack), peak aft-high, clew aft-mid
  const tack = [0, lengthY * 0.48, -heightZ * 0.35];
  const peak = [0, -lengthY * 0.52, heightZ * 0.65];
  const clew = [bellyX * 0.35, -lengthY * 0.46, -heightZ * 0.28];

  const grid: number[][] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps; // along yard from tack -> peak
    const row: number[] = [];
    for (let j = 0; j <= steps - i; j++) {
      const v = steps - i === 0 ? 0 : j / (steps - i);
      const w = 1 - u - (1 - u) * v;
      const cWeight = (1 - u) * v;
      // Barycentric combination of tack (w), peak (u), clew (cWeight)
      const px = tack[0] * w + peak[0] * u + clew[0] * cWeight;
      const py = tack[1] * w + peak[1] * u + clew[1] * cWeight;
      const pz = tack[2] * w + peak[2] * u + clew[2] * cWeight;
      const arch = Math.sin(Math.min(1, u + cWeight) * Math.PI) * Math.sin(v * Math.PI * 0.85);
      const idx = positions.length / 3;
      positions.push(px + bellyX * arch, py + bellyX * 0.35 * arch, pz);
      uvs.push(u, cWeight);
      row.push(idx);
    }
    grid.push(row);
  }

  for (let i = 0; i < steps; i++) {
    const rowA = grid[i];
    const rowB = grid[i + 1];
    for (let j = 0; j < rowB.length; j++) {
      indices.push(rowA[j], rowB[j], rowA[j + 1]);
      if (j + 1 < rowB.length) {
        indices.push(rowA[j + 1], rowB[j], rowB[j + 1]);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/** Polynesian crab-claw sail: apex at the mast foot, flaring to a hollow-cut upper edge */
function createCrabClawSailGeometry(
  width: number,
  height: number,
  belly: number
): THREE.BufferGeometry {
  const segU = 10;
  const segV = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const rowWidth = width * Math.pow(v, 0.8);
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const edge = 2 * u - 1;
      const hollow = 0.42 * v * v * (1 - edge * edge);
      positions.push(
        belly * Math.sin(u * Math.PI) * v,
        edge * rowWidth * 0.5,
        height * (v - hollow)
      );
      uvs.push(u, v);
    }
  }
  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride + 1;
      const d = a + stride;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/** Extrudes a side profile drawn in (forward, up) coordinates across the vehicle's width */
function createSideProfileGeometry(
  profile: [number, number][],
  width: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape(profile.map(([y, z]) => new THREE.Vector2(y, z)));
  const geom = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  geom.applyMatrix4(
    new THREE.Matrix4().makeBasis(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(1, 0, 0)
    )
  );
  geom.translate(-width / 2, 0, 0);
  return geom;
}

/** Merges parts that share a material into one draw call */
function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

function boxAt(
  w: number,
  l: number,
  h: number,
  x: number,
  y: number,
  z: number
): THREE.BufferGeometry {
  return new THREE.BoxGeometry(w, l, h).translate(x, y, z);
}

/** One side's oars: `count` stations with two staggered banks, dipping outboard to the water */
function createOarBankGeometry(side: number, count: number, gunwaleX: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let bank = 0; bank < 2; bank++) {
    const inner = new THREE.Vector3(side * gunwaleX, 0, 0.17 + bank * 0.09);
    const outer = new THREE.Vector3(side * (gunwaleX + 0.42 + bank * 0.1), 0, 0.0);
    const dir = outer.clone().sub(inner);
    const length = dir.length();
    const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());
    const mid = inner.clone().add(outer).multiplyScalar(0.5);
    for (let i = 0; i < count; i++) {
      const y = -0.72 + (i / (count - 1)) * 1.36 + bank * 0.08;
      parts.push(
        new THREE.CylinderGeometry(0.013, 0.013, length, 5)
          .applyQuaternion(quat)
          .translate(mid.x, y, mid.z),
        new THREE.BoxGeometry(0.02, 0.14, 0.05)
          .applyQuaternion(quat)
          .translate(outer.x, y, outer.z)
      );
    }
  }
  return mergeParts(parts);
}

function createSolarPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 128, 64);
  grad.addColorStop(0, '#1E4FD8');
  grad.addColorStop(0.5, '#3B9BFF');
  grad.addColorStop(1, '#1A3FB0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#CFE8FF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= 128; x += 16) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 64);
  }
  for (let y = 0; y <= 64; y += 32) {
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
  }
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const TANK_PAINT: Partial<Record<ColonialPower, number>> = {
  usa: 0x66703a,
  ussr: 0x4f6b3a,
  germany: 0x7a7f7c,
  britain: 0x7d7448,
  france: 0x5f7350,
};
const DEFAULT_TANK_PAINT = 0x6b7350;

function createWakeGeometry(): THREE.BufferGeometry {
  // Translucent V-wake & bow foam ring lying on water plane z = 0.02
  const positions = new Float32Array([
    // Port wake ribbon
    0.0, 1.05, 0.02,
    -0.22, 0.25, 0.02,
    -0.06, 0.15, 0.02,
    -0.68, -1.85, 0.02,
    -0.24, -1.75, 0.02,
    // Starboard wake ribbon
    0.0, 1.05, 0.02,
    0.06, 0.15, 0.02,
    0.22, 0.25, 0.02,
    0.24, -1.75, 0.02,
    0.68, -1.85, 0.02,
  ]);
  const uvs = new Float32Array([
    0.5, 1.0,
    0.0, 0.65,
    0.35, 0.65,
    0.0, 0.0,
    0.4, 0.0,
    0.5, 1.0,
    0.65, 0.65,
    1.0, 0.65,
    0.6, 0.0,
    1.0, 0.0,
  ]);
  const indices = [
    0, 1, 2, 1, 3, 4, 1, 4, 2,
    5, 6, 7, 6, 8, 9, 6, 9, 7,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/* ============================================================================
 * Fleet3DRenderer — Hardware-Accelerated WebGL 3D Historical Ships Overlay
 * ========================================================================== */

export class Fleet3DRenderer {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private width = 1;
  private height = 1;

  private vessels: ActiveVessel3D[] = [];
  private maxPixelRatio = 1.5;
  /** True while the canvas is known to be blank, so idle frames cost no GPU work */
  private isCanvasBlank = false;

  // Sail & flag materials outlive chapters: re-spawning a fleet must not recompile their shaders
  private sailMatCache = new Map<string, THREE.MeshStandardMaterial>();
  private flagMatCache = new Map<string, THREE.MeshBasicMaterial>();
  private solarPanelMat: THREE.MeshStandardMaterial | null = null;
  /** Materials reused across vessels, which `clearVessels` must not dispose */
  private sharedMaterials = new Set<THREE.Material>();
  private wakeGeom: THREE.BufferGeometry;

  private sparMat: THREE.MeshStandardMaterial;
  private goldMat: THREE.MeshStandardMaterial;
  private ironMat: THREE.MeshStandardMaterial;
  private wakeMat: THREE.MeshBasicMaterial;
  private foamMat: THREE.MeshBasicMaterial;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(0, 1, 0, -1, -2000, 2000);
    this.camera.position.set(0, 0, 800);

    // Warm sunlit nautical illumination + cool ocean sky bounce
    const hemi = new THREE.HemisphereLight(0xfff5dc, 0x1e3a5f, 1.35);
    hemi.position.set(0, 200, 500);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff0c8, 1.65);
    sun.position.set(-280, 340, 520);
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.65);
    rim.position.set(320, -200, 260);
    this.scene.add(rim);

    this.wakeGeom = createWakeGeometry();

    this.sparMat = new THREE.MeshStandardMaterial({
      color: 0x6b4423,
      roughness: 0.72,
      metalness: 0.08,
    });
    this.goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4c430,
      roughness: 0.32,
      metalness: 0.72,
      emissive: 0x3a2800,
      emissiveIntensity: 0.35,
    });
    this.ironMat = new THREE.MeshStandardMaterial({
      color: 0x1f242d,
      roughness: 0.5,
      metalness: 0.55,
    });
    this.wakeMat = new THREE.MeshBasicMaterial({
      color: 0xdff9ff,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    // Brighter churned foam for screw-driven steel warships
    this.foamMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (const mat of [this.sparMat, this.goldMat, this.ironMat, this.wakeMat, this.foamMat]) {
      this.sharedMaterials.add(mat);
    }
  }

  /** Caps the canvas device-pixel ratio (1.5 by default, 1.2 recommended on phones) */
  public setMaxPixelRatio(maxDpr: number): void {
    if (maxDpr === this.maxPixelRatio) return;
    this.maxPixelRatio = maxDpr;
    if (this.width > 1 && this.height > 1) this.setSize(this.width, this.height);
  }

  public setSize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    this.width = width;
    this.height = height;
    const dpr = Math.min(window.devicePixelRatio || 1, this.maxPixelRatio);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.isCanvasBlank = false;

    this.camera.left = 0;
    this.camera.right = width;
    this.camera.top = 0;
    this.camera.bottom = -height;
    this.camera.updateProjectionMatrix();
  }

  private getSailMaterial(emblem: SailEmblem, isSlaveShip = false): THREE.MeshStandardMaterial {
    const key = `${emblem}-${isSlaveShip ? 'dark' : 'warm'}`;
    let mat = this.sailMatCache.get(key);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: createSailTexture(emblem, isSlaveShip ? '#EAD4CE' : '#FFF6E0'),
        roughness: 0.62,
        metalness: 0.02,
        side: THREE.DoubleSide,
      });
      this.sailMatCache.set(key, mat);
      this.sharedMaterials.add(mat);
    }
    return mat;
  }

  private getSolarPanelMaterial(): THREE.MeshStandardMaterial {
    if (!this.solarPanelMat) {
      this.solarPanelMat = new THREE.MeshStandardMaterial({
        map: createSolarPanelTexture(),
        roughness: 0.28,
        metalness: 0.2,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.35,
        side: THREE.DoubleSide,
      });
      this.sharedMaterials.add(this.solarPanelMat);
    }
    return this.solarPanelMat;
  }

  private getFlagMaterial(power: ColonialPower, year: number): THREE.MeshBasicMaterial {
    const key = `${power}-${getFlagEraKey(power, year)}`;
    let mat = this.flagMatCache.get(key);
    if (!mat) {
      const tex = createFlagTexture(power, year);
      tex.anisotropy = 4;
      mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
      this.flagMatCache.set(key, mat);
      this.sharedMaterials.add(mat);
    }
    return mat;
  }

  /** Clears the canvas once, then does nothing until something is drawn again */
  private blankCanvas(): void {
    if (this.isCanvasBlank) return;
    this.renderer.clear();
    this.isCanvasBlank = true;
  }

  /** Frees the GPU buffers & one-off materials owned by a single vessel */
  private disposeVesselResources(root: THREE.Object3D): void {
    root.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      if (node.geometry !== this.wakeGeom) node.geometry.dispose();
      const mats: THREE.Material[] = Array.isArray(node.material)
        ? node.material
        : [node.material];
      for (const mat of mats) {
        if (!this.sharedMaterials.has(mat)) mat.dispose();
      }
    });
  }

  public clearVessels(): void {
    for (const v of this.vessels) {
      this.scene.remove(v.rootGroup);
      this.disposeVesselResources(v.rootGroup);
    }
    this.vessels = [];
    this.blankCanvas();
  }

  public spawnVessel(
    spec: FleetVesselSpawnSpec,
    member: SquadronMemberSpec,
    phaseSeed: number
  ): number {
    const rootGroup = new THREE.Group();
    const tiltGroup = new THREE.Group();
    const yawGroup = new THREE.Group();
    const rollPitchGroup = new THREE.Group();

    rootGroup.add(tiltGroup);
    tiltGroup.add(yawGroup);
    yawGroup.add(rollPitchGroup);

    const paddleWheels: THREE.Object3D[] = [];
    const smokePuffs: THREE.Mesh[] = [];
    const flags: THREE.Mesh[] = [];
    const rig: AnimatedRigParts = { oarBanks: [], turrets: [], radars: [], beacons: [] };
    let wakeMesh: THREE.Mesh | null = null;

    const locomotion = getLocomotion(member.make);

    if (locomotion === 'water') {
      const isWarship = member.make === 'modern-warship';
      wakeMesh = new THREE.Mesh(this.wakeGeom, isWarship ? this.foamMat : this.wakeMat);
      yawGroup.add(wakeMesh);

      if (isWarship) {
        wakeMesh.scale.x = 1.3;
        // Compact bow wave peeling off the stem
        const bowWave = new THREE.Mesh(this.wakeGeom, this.foamMat);
        bowWave.scale.set(0.85, 0.42, 1);
        bowWave.position.set(0, 0.98, 0.01);
        yawGroup.add(bowWave);
      }

      // Subtle glowing Empire Aura Ring on the ocean surface so featured convoys pop cleanly
      const ringGeom = new THREE.RingGeometry(0.42, 0.56, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(spec.accentColor),
        transparent: true,
        opacity: spec.isFeatured ? 0.42 : 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.scale.set(0.85, 2.15, 1);
      ring.position.set(0, -0.05, 0.01);
      yawGroup.add(ring);
    }

    this.populateShipArchitecture(
      rollPitchGroup,
      member.make,
      spec,
      paddleWheels,
      smokePuffs,
      flags,
      rig
    );

    rootGroup.visible = false;
    this.scene.add(rootGroup);

    const idx = this.vessels.length;
    this.vessels.push({
      id: spec.id,
      make: member.make,
      isFeatured: spec.isFeatured,
      scaleMultiplier: member.scaleMultiplier,
      lateralPx: member.lateralPx,
      trailOffset: member.trailOffset,
      phaseSeed,
      locomotion,
      smoothedYaw: null,
      rootGroup,
      tiltGroup,
      yawGroup,
      rollPitchGroup,
      paddleWheels,
      smokePuffs,
      wakeMesh,
      flags,
      rig,
    });
    return idx;
  }

  private addMastAndSpars(
    parent: THREE.Group,
    yPos: number,
    height: number,
    radius: number,
    hasCrowsNest: boolean
  ): void {
    const mastGeom = new THREE.CylinderGeometry(radius * 0.6, radius, height, 8);
    mastGeom.rotateX(Math.PI / 2);
    const mast = new THREE.Mesh(mastGeom, this.sparMat);
    mast.position.set(0, yPos, height * 0.5 + 0.2);
    parent.add(mast);

    if (hasCrowsNest) {
      const nestGeom = new THREE.CylinderGeometry(radius * 3.1, radius * 2.2, 0.09, 10);
      nestGeom.rotateX(Math.PI / 2);
      const nest = new THREE.Mesh(nestGeom, this.sparMat);
      nest.position.set(0, yPos, height * 0.68 + 0.2);
      parent.add(nest);
    }
  }

  private addSquareRiggedSail(
    parent: THREE.Group,
    yPos: number,
    zCenter: number,
    width: number,
    height: number,
    belly: number,
    sailMat: THREE.Material
  ): void {
    // Yardarm spar
    const yardGeom = new THREE.CylinderGeometry(0.022, 0.022, width * 1.08, 6);
    yardGeom.rotateZ(Math.PI / 2);
    const yard = new THREE.Mesh(yardGeom, this.sparMat);
    yard.position.set(0, yPos + 0.02, zCenter + height * 0.5);
    parent.add(yard);

    const sailGeom = createBillowingSquareSail(width, height, belly);
    const sail = new THREE.Mesh(sailGeom, sailMat);
    sail.position.set(0, yPos, zCenter);
    parent.add(sail);
  }

  private addLateenRig(
    parent: THREE.Group,
    yPos: number,
    zBase: number,
    yardLen: number,
    sailHeight: number,
    sailMat: THREE.Material
  ): void {
    // Cylinder default axis is Y: negative X-rotation lifts aft (-Y) end up (+Z) and lowers forward (+Y) tack!
    const yardGeom = new THREE.CylinderGeometry(0.024, 0.018, yardLen * 1.15, 6);
    yardGeom.rotateX(-Math.PI * 0.22);
    const yard = new THREE.Mesh(yardGeom, this.sparMat);
    yard.position.set(0, yPos - 0.02, zBase + sailHeight * 0.16);
    parent.add(yard);

    const lateenGeom = createLateenSailGeometry(yardLen * 0.88, sailHeight, 0.16);
    const sail = new THREE.Mesh(lateenGeom, sailMat);
    sail.position.set(0.02, yPos, zBase);
    parent.add(sail);
  }

  private addMastFlag(
    parent: THREE.Group,
    yPos: number,
    zTop: number,
    flagMat: THREE.Material,
    flagsOut: THREE.Mesh[],
    len = 0.38
  ): void {
    const flagGeom = new THREE.PlaneGeometry(len, 0.18, 4, 1);
    // Mirror U so the hoist (canton side) of the design sits at the mast, not at the fly
    const uv = flagGeom.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    // Trail flag aft (-Y) from masthead, pivoting on its hoist
    flagGeom.rotateZ(Math.PI / 2);
    flagGeom.rotateY(Math.PI / 2);
    flagGeom.translate(0, -len * 0.5, 0);
    const flag = new THREE.Mesh(flagGeom, flagMat);
    flag.position.set(0, yPos, zTop);
    parent.add(flag);
    flagsOut.push(flag);
  }

  private addBowsprit(parent: THREE.Group, yStart: number, zStart: number, len: number): void {
    // Cylinder default axis is Y: positive X-rotation angles forward (+Y) tip upward (+Z) over the waves!
    const geom = new THREE.CylinderGeometry(0.016, 0.032, len, 6);
    geom.rotateX(Math.PI * 0.16);
    const sprit = new THREE.Mesh(geom, this.sparMat);
    sprit.position.set(0, yStart + len * 0.44, zStart + len * 0.22);
    parent.add(sprit);
  }

  private addPart(
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    parent.add(mesh);
    return mesh;
  }

  /** Phoenician-style galley, Norse longship, Polynesian canoe, or Ming junk (by route id) */
  private buildAncientGalley(
    group: THREE.Group,
    spec: FleetVesselSpawnSpec,
    flagMat: THREE.Material,
    flags: THREE.Mesh[],
    rig: AnimatedRigParts
  ): void {
    const tradition = resolveGalleyTradition(spec.routeId);
    const timber = new THREE.MeshStandardMaterial({ color: 0x9a6431, roughness: 0.7 });
    const crimson = new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: 0.6 });

    if (tradition === 'polynesian') {
      const canoe = {
        length: 2.4,
        beam: 0.3,
        depth: 0.2,
        sternRise: 0.24,
        bowRise: 0.2,
        tumblehome: 0,
      };
      this.addPart(group, createLoftedHullGeometry(canoe), timber);
      this.addPart(
        group,
        createLoftedHullGeometry({ ...canoe, length: 1.7, beam: 0.17, depth: 0.13, sternRise: 0.08, bowRise: 0.1 }),
        timber
      ).position.set(-0.66, 0.02, 0);
      // Outrigger booms plus a lashed deck platform between the hulls
      this.addPart(
        group,
        mergeParts([
          boxAt(0.8, 0.045, 0.035, -0.33, 0.5, 0.22),
          boxAt(0.8, 0.045, 0.035, -0.33, 0.05, 0.22),
          boxAt(0.8, 0.045, 0.035, -0.33, -0.4, 0.22),
          boxAt(0.34, 0.72, 0.03, -0.22, 0.05, 0.25),
        ]),
        this.sparMat
      );
      const clawMat = this.getSailMaterial('ochre-stripe');
      for (const [y, size] of [
        [0.42, 1],
        [-0.5, 0.78],
      ]) {
        this.addMastAndSpars(group, y, 1.05 * size, 0.024, false);
        this.addPart(
          group,
          createCrabClawSailGeometry(1.0 * size, 1.5 * size, 0.16),
          clawMat
        ).position.set(0.03, y, 0.26);
      }
      this.addPennant(group, 0.42, 1.36, crimson, flags);
      return;
    }

    if (tradition === 'ming') {
      this.addPart(
        group,
        createLoftedHullGeometry({
          length: 2.4,
          beam: 0.84,
          depth: 0.32,
          sternRise: 0.36,
          bowRise: 0.22,
          tumblehome: 0.06,
        }),
        timber
      );
      this.addPart(
        group,
        mergeParts([
          boxAt(0.56, 0.5, 0.24, 0, -0.84, 0.6),
          boxAt(0.62, 0.56, 0.04, 0, -0.84, 0.74),
        ]),
        crimson
      );
      const junkSail = this.getSailMaterial('crimson-batten');
      for (const [y, w, h] of [
        [0.72, 0.62, 0.92],
        [0.12, 0.9, 1.3],
        [-0.5, 0.68, 1.0],
      ]) {
        this.addMastAndSpars(group, y, h + 0.42, 0.034, false);
        this.addSquareRiggedSail(group, y + 0.04, 0.46 + h * 0.5, w, h, 0.12, junkSail);
      }
      this.addPennant(group, 0.12, 1.98, crimson, flags);
      return;
    }

    const isNorse = tradition === 'norse';
    this.addPart(
      group,
      createLoftedHullGeometry({
        length: 2.5,
        beam: 0.46,
        depth: 0.21,
        sternRise: 0.4,
        bowRise: 0.36,
        tumblehome: 0,
      }),
      timber
    );
    // High curved stem & stern posts
    const stemPost = new THREE.TorusGeometry(0.2, 0.03, 6, 10, Math.PI * 0.9);
    stemPost.rotateY(Math.PI / 2);
    this.addPart(
      group,
      mergeParts([
        stemPost.clone().translate(0, 1.12, 0.52),
        stemPost.clone().translate(0, -1.14, 0.56),
      ]),
      isNorse ? this.sparMat : crimson
    );
    stemPost.dispose();

    if (isNorse) {
      // Round shields hung along both gunwales in alternating colors
      const shields: [THREE.BufferGeometry[], THREE.BufferGeometry[]] = [[], []];
      for (const side of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          shields[i % 2].push(
            new THREE.CylinderGeometry(0.085, 0.085, 0.025, 10)
              .rotateZ(Math.PI / 2)
              .translate(side * 0.25, -0.66 + i * 0.155, 0.23)
          );
        }
      }
      this.addPart(group, mergeParts(shields[0]), crimson);
      this.addPart(group, mergeParts(shields[1]), this.goldMat);
    } else {
      // Bronze waterline ram and an ochre deck awning
      const ram = new THREE.ConeGeometry(0.06, 0.42, 6);
      ram.translate(0, 1.36, 0.08);
      this.addPart(group, ram, this.goldMat);
      this.addPart(
        group,
        boxAt(0.32, 0.42, 0.14, 0, -0.78, 0.4),
        new THREE.MeshStandardMaterial({ color: 0xd9902f, roughness: 0.7 })
      );
    }

    for (const side of [-1, 1]) {
      const bank = new THREE.Group();
      this.addPart(bank, createOarBankGeometry(side, 8, 0.2), this.sparMat);
      group.add(bank);
      rig.oarBanks.push({ node: bank, side });
    }

    this.addMastAndSpars(group, 0.08, 1.45, 0.032, false);
    this.addSquareRiggedSail(group, 0.1, 1.04, 1.12, 0.84, 0.26, this.getSailMaterial('ochre-stripe'));

    // Pre-modern peoples had no national flag, so only state-flagged routes fly one
    if (spec.power === 'world') this.addPennant(group, 0.08, 1.64, crimson, flags);
    else this.addMastFlag(group, 0.08, 1.7, flagMat, flags, 0.38);
  }

  /** Long tapering masthead pennant */
  private addPennant(
    parent: THREE.Group,
    yPos: number,
    zTop: number,
    material: THREE.MeshStandardMaterial,
    flagsOut: THREE.Mesh[]
  ): void {
    material.side = THREE.DoubleSide;
    const geom = new THREE.BufferGeometry();
    geom.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0, 0, 0.08, 0, 0, -0.08, 0, -0.52, 0], 3)
    );
    geom.computeVertexNormals();
    const pennant = this.addPart(parent, geom, material);
    pennant.position.set(0, yPos, zTop);
    flagsOut.push(pennant);
  }

  /** 20th-century steel battleship: flared bow, three main turrets, island bridge & radar mast */
  private buildModernWarship(
    group: THREE.Group,
    flagMat: THREE.Material,
    flags: THREE.Mesh[],
    rig: AnimatedRigParts
  ): void {
    const hullSteel = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.5,
      metalness: 0.28,
    });
    const upperSteel = new THREE.MeshStandardMaterial({
      color: 0x9aa8ba,
      roughness: 0.5,
      metalness: 0.22,
    });
    const deckSteel = new THREE.MeshStandardMaterial({ color: 0x475366, roughness: 0.75 });
    const deckStripe = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 });

    // Negative tumblehome flares the topsides outward over the waterline
    this.addPart(
      group,
      createLoftedHullGeometry({
        length: 2.85,
        beam: 0.52,
        depth: 0.27,
        sternRise: 0.02,
        bowRise: 0.18,
        tumblehome: -0.14,
      }),
      hullSteel
    );
    this.addPart(group, boxAt(0.44, 1.75, 0.04, 0, -0.2, 0.27), deckSteel);
    this.addPart(
      group,
      mergeParts([
        boxAt(0.4, 0.035, 0.012, 0, 0.66, 0.297),
        boxAt(0.4, 0.035, 0.012, 0, -1.04, 0.297),
        boxAt(0.03, 0.34, 0.012, 0, -0.86, 0.297),
        boxAt(0.022, 1.7, 0.012, 0.205, -0.2, 0.297),
        boxAt(0.022, 1.7, 0.012, -0.205, -0.2, 0.297),
      ]),
      deckStripe
    );

    // Stepped island superstructure, bridge, funnel cowling & mast
    this.addPart(
      group,
      mergeParts([
        boxAt(0.32, 0.72, 0.16, 0, -0.14, 0.37),
        boxAt(0.25, 0.4, 0.17, 0, -0.02, 0.53),
        boxAt(0.32, 0.15, 0.1, 0, 0.06, 0.66),
        new THREE.CylinderGeometry(0.018, 0.028, 0.62, 6)
          .rotateX(Math.PI / 2)
          .translate(0, -0.04, 1.0),
        boxAt(0.3, 0.018, 0.018, 0, -0.04, 1.12),
        new THREE.CylinderGeometry(0.075, 0.095, 0.34, 10)
          .rotateX(Math.PI / 2 + 0.14)
          .translate(0, -0.34, 0.6),
      ]),
      upperSteel
    );
    this.addPart(
      group,
      mergeParts([
        boxAt(0.33, 0.12, 0.035, 0, 0.085, 0.665),
        new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10)
          .rotateX(Math.PI / 2 + 0.14)
          .translate(0, -0.365, 0.77),
      ]),
      this.ironMat
    );

    const radar = this.addPart(group, boxAt(0.3, 0.03, 0.1, 0, 0, 0), upperSteel);
    radar.position.set(0, -0.04, 1.32);
    rig.radars.push(radar);

    for (const [y, z, baseYaw] of [
      [0.72, 0.33, 0],
      [0.42, 0.42, 0],
      [-0.72, 0.33, Math.PI],
    ]) {
      const turret = new THREE.Group();
      this.addPart(
        turret,
        mergeParts([
          boxAt(0.24, 0.24, 0.11, 0, 0, 0.02),
          new THREE.CylinderGeometry(0.1, 0.11, 0.16, 10).rotateX(Math.PI / 2).translate(0, 0, -0.08),
        ]),
        upperSteel
      );
      this.addPart(
        turret,
        mergeParts(
          [-0.06, 0.06].map((x) =>
            new THREE.CylinderGeometry(0.016, 0.021, 0.42, 6).rotateX(0.1).translate(x, 0.3, 0.05)
          )
        ),
        this.ironMat
      );
      turret.position.set(0, y, z);
      turret.rotation.z = baseYaw;
      group.add(turret);
      rig.turrets.push({ node: turret, baseYaw, sweepRad: 0.32 });
    }

    // Ensign staff at the stern
    this.addPart(
      group,
      new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5).rotateX(Math.PI / 2).translate(0, -1.22, 0.5),
      this.ironMat
    );
    this.addMastFlag(group, -1.22, 0.7, flagMat, flags, 0.4);
  }

  /** Mid-20th-century medium tank: sloped glacis, twin tracks, traversing turret & main gun */
  private buildArmoredColumn(
    group: THREE.Group,
    power: ColonialPower,
    flagMat: THREE.Material,
    flags: THREE.Mesh[],
    rig: AnimatedRigParts
  ): void {
    const armorPaint = new THREE.MeshStandardMaterial({
      color: TANK_PAINT[power] ?? DEFAULT_TANK_PAINT,
      roughness: 0.68,
      metalness: 0.14,
    });
    const trackSteel = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.82 });

    this.addPart(
      group,
      mergeParts([
        // Hull with a sloped glacis plate falling from (0.3, 0.52) to (0.8, 0.3)
        createSideProfileGeometry(
          [
            [-0.72, 0.18],
            [0.66, 0.16],
            [0.8, 0.3],
            [0.3, 0.52],
            [-0.68, 0.5],
            [-0.8, 0.36],
          ],
          0.62
        ),
        // Track guards
        createSideProfileGeometry(
          [
            [-0.8, 0.37],
            [0.74, 0.37],
            [0.66, 0.41],
            [-0.76, 0.41],
          ],
          0.96
        ),
      ]),
      armorPaint
    );

    const trackProfile: [number, number][] = [];
    for (let i = 0; i <= 8; i++) {
      const a = -Math.PI / 2 + (i / 8) * Math.PI;
      trackProfile.push([0.6 + Math.cos(a) * 0.18, 0.18 + Math.sin(a) * 0.18]);
    }
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI / 2 + (i / 8) * Math.PI;
      trackProfile.push([-0.6 + Math.cos(a) * 0.18, 0.18 + Math.sin(a) * 0.18]);
    }
    this.addPart(
      group,
      mergeParts([
        createSideProfileGeometry(trackProfile, 0.18).translate(-0.4, 0, 0),
        createSideProfileGeometry(trackProfile, 0.18).translate(0.4, 0, 0),
      ]),
      trackSteel
    );
    const wheels: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        wheels.push(
          new THREE.CylinderGeometry(0.115, 0.115, 0.04, 10)
            .rotateZ(Math.PI / 2)
            .translate(side * 0.5, -0.56 + i * 0.28, 0.16)
        );
      }
    }
    this.addPart(group, mergeParts(wheels), armorPaint);

    const turret = new THREE.Group();
    this.addPart(
      turret,
      mergeParts([
        new THREE.CylinderGeometry(0.22, 0.32, 0.22, 10).rotateX(Math.PI / 2).translate(0, 0, 0.11),
        boxAt(0.34, 0.26, 0.17, 0, -0.26, 0.12),
        boxAt(0.24, 0.14, 0.15, 0, 0.27, 0.11),
        new THREE.CylinderGeometry(0.09, 0.09, 0.07, 8).rotateX(Math.PI / 2).translate(0.09, -0.06, 0.25),
        new THREE.CylinderGeometry(0.03, 0.04, 0.92, 8).translate(0, 0.78, 0.12),
        new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8).translate(0, 1.24, 0.12),
      ]),
      armorPaint
    );
    turret.position.set(0, -0.06, 0.51);
    group.add(turret);
    rig.turrets.push({ node: turret, baseYaw: 0, sweepRad: 0.24 });

    // Whip antenna carrying the unit's flag
    this.addPart(
      group,
      new THREE.CylinderGeometry(0.01, 0.014, 0.78, 5)
        .rotateX(Math.PI / 2)
        .translate(-0.24, -0.62, 0.88),
      this.ironMat
    );
    this.addMastFlag(group, -0.62, 1.18, flagMat, flags, 0.36);
    flags[flags.length - 1].position.x = -0.24;
  }

  /** Foil-wrapped spacecraft with a crew capsule, twin solar wings, dish & thruster plume */
  private buildOrbitalSpacecraft(
    group: THREE.Group,
    flagMat: THREE.Material,
    rig: AnimatedRigParts
  ): void {
    const goldFoil = new THREE.MeshStandardMaterial({
      color: 0xe0a526,
      roughness: 0.36,
      metalness: 0.45,
      emissive: 0x4a2f00,
      emissiveIntensity: 0.55,
    });
    const silver = new THREE.MeshStandardMaterial({
      color: 0xdfe6ee,
      roughness: 0.32,
      metalness: 0.35,
    });

    this.addPart(
      group,
      new THREE.CylinderGeometry(0.23, 0.23, 0.62, 14).translate(0, -0.12, 0),
      goldFoil
    );
    this.addPart(
      group,
      mergeParts([
        new THREE.CylinderGeometry(0.08, 0.24, 0.34, 14).translate(0, 0.38, 0),
        new THREE.CylinderGeometry(0.06, 0.06, 0.12, 10).translate(0, 0.6, 0),
        new THREE.CylinderGeometry(0.245, 0.245, 0.05, 14).translate(0, 0.2, 0),
        new THREE.CylinderGeometry(0.245, 0.245, 0.04, 14).translate(0, -0.42, 0),
        // Solar-array booms
        boxAt(0.44, 0.035, 0.035, 0.4, -0.1, 0),
        boxAt(0.44, 0.035, 0.035, -0.4, -0.1, 0),
        // High-gain dish on its strut
        new THREE.CylinderGeometry(0.012, 0.012, 0.16, 5).rotateX(Math.PI / 2).translate(0, -0.3, 0.3),
        new THREE.CylinderGeometry(0.17, 0.04, 0.07, 14).rotateX(Math.PI / 2).translate(0, -0.3, 0.4),
      ]),
      silver
    );
    this.addPart(
      group,
      new THREE.CylinderGeometry(0.07, 0.14, 0.18, 12).translate(0, -0.52, 0),
      this.ironMat
    );

    this.addPart(
      group,
      mergeParts([
        boxAt(0.82, 0.42, 0.022, 1.0, -0.1, 0),
        boxAt(0.82, 0.42, 0.022, -1.0, -0.1, 0),
      ]),
      this.getSolarPanelMaterial()
    );

    // National or mission flag painted on the service module
    this.addPart(group, new THREE.PlaneGeometry(0.28, 0.16).translate(0, 0.04, 0.236), flagMat);

    const plume = this.addPart(
      group,
      new THREE.ConeGeometry(0.1, 0.46, 10, 1, true).rotateZ(Math.PI).translate(0, -0.23, 0),
      new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    plume.position.set(0, -0.6, 0);
    const beacon = this.addPart(
      group,
      new THREE.SphereGeometry(0.05, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xff5a4f })
    );
    beacon.position.set(0, 0.68, 0);
    rig.beacons.push(plume, beacon);
  }

  private populateShipArchitecture(
    group: THREE.Group,
    make: HistoricalShipMake,
    spec: FleetVesselSpawnSpec,
    paddleWheels: THREE.Object3D[],
    smokePuffs: THREE.Mesh[],
    flags: THREE.Mesh[],
    rig: AnimatedRigParts
  ): void {
    const flagMat = this.getFlagMaterial(spec.power, spec.year);

    if (make === 'ancient-galley') {
      this.buildAncientGalley(group, spec, flagMat, flags, rig);
      return;
    }
    if (make === 'modern-warship') {
      this.buildModernWarship(group, flagMat, flags, rig);
      return;
    }
    if (make === 'armored-column') {
      this.buildArmoredColumn(group, spec.power, flagMat, flags, rig);
      return;
    }
    if (make === 'orbital-spacecraft') {
      this.buildOrbitalSpacecraft(group, flagMat, rig);
      return;
    }

    // 1. COVERED WAGON / OVERLAND CARAVAN (With Pulling Horse Team!)
    if (make === 'covered-wagon') {
      const bedMat = new THREE.MeshStandardMaterial({ color: 0x7c4d25, roughness: 0.75 });
      const hoodMat = new THREE.MeshStandardMaterial({ color: 0xfaf3e0, roughness: 0.65 });
      const horseMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.72 });
      const maneMat = new THREE.MeshStandardMaterial({ color: 0x26150b, roughness: 0.85 });

      const bed = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.08, 0.24), bedMat);
      bed.position.set(0, -0.22, 0.22);
      group.add(bed);

      const hoodGeom = new THREE.CylinderGeometry(0.28, 0.28, 1.02, 12, 1, false, 0, Math.PI);
      hoodGeom.rotateZ(Math.PI / 2);
      hoodGeom.rotateY(Math.PI / 2);
      const hood = new THREE.Mesh(hoodGeom, hoodMat);
      hood.position.set(0, -0.22, 0.34);
      group.add(hood);

      for (const sx of [-0.29, 0.29]) {
        for (const sy of [-0.55, 0.12]) {
          const wheel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.16, 0.05, 10),
            this.sparMat
          );
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(sx, sy, 0.16);
          group.add(wheel);
        }
      }

      // Hitch tongue + Pair of Draft Horses pulling forward (+Y)
      const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.65, 0.04), this.sparMat);
      tongue.position.set(0, 0.56, 0.2);
      group.add(tongue);

      for (const hx of [-0.16, 0.16]) {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.2), horseMat);
        body.position.set(hx, 0.72, 0.28);
        group.add(body);
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.24), horseMat);
        neck.rotation.x = -0.35;
        neck.position.set(hx, 0.92, 0.41);
        group.add(neck);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.1), maneMat);
        head.position.set(hx, 1.02, 0.48);
        group.add(head);
        for (const ly of [0.56, 0.86]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.22, 5), maneMat);
          leg.rotation.x = Math.PI / 2;
          leg.position.set(hx, ly, 0.11);
          group.add(leg);
        }
      }
      return;
    }

    // 1b. SPANISH CONQUISTADOR CAVALRY & ARMORED FOOT COLUMN (War Horse + Morion Helmet + Lance)
    if (make === 'conquistador-cavalry') {
      const horseCoat = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.65 });
      const darkMane = new THREE.MeshStandardMaterial({ color: 0x1e110a, roughness: 0.85 });
      const steelArmor = new THREE.MeshStandardMaterial({
        color: 0xd8dee9,
        metalness: 0.72,
        roughness: 0.26,
      });
      const crimsonCape = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 });
      const goldTrim = new THREE.MeshStandardMaterial({
        color: 0xf4c430,
        metalness: 0.65,
        roughness: 0.3,
      });

      // War Horse body (+Y is forward)
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.76, 0.32), horseCoat);
      body.position.set(0, 0.02, 0.44);
      group.add(body);

      // Crimson-and-Gold Caparison Saddlecloth
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.22), crimsonCape);
      saddle.position.set(0, -0.02, 0.5);
      group.add(saddle);

      // Arched Horse Neck & Head
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.4), horseCoat);
      neck.rotation.x = -0.4;
      neck.position.set(0, 0.38, 0.66);
      group.add(neck);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.16), darkMane);
      head.rotation.x = 0.28;
      head.position.set(0, 0.54, 0.78);
      group.add(head);

      // Tail
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.34, 6), darkMane);
      tail.rotation.x = 0.45;
      tail.position.set(0, -0.44, 0.34);
      group.add(tail);

      // 4 Striding Horse Legs
      const legOffsets: [number, number, number][] = [
        [-0.1, 0.26, -0.25],
        [0.1, 0.26, 0.22],
        [-0.1, -0.24, 0.22],
        [0.1, -0.24, -0.25],
      ];
      for (const [lx, ly, pitch] of legOffsets) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.36, 6), darkMane);
        leg.rotation.x = Math.PI / 2 + pitch;
        leg.position.set(lx, ly, 0.18);
        group.add(leg);
      }

      // Armored Spanish Conquistador Rider (Steel Cuirass + Morion Helmet + Crest)
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.34), steelArmor);
      torso.position.set(0, -0.02, 0.76);
      group.add(torso);

      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), steelArmor);
      helmet.position.set(0, -0.02, 1.02);
      group.add(helmet);

      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.03, 10), goldTrim);
      brim.rotation.x = Math.PI / 2;
      brim.position.set(0, -0.02, 0.99);
      group.add(brim);

      // Tall Castilian Lance + Fluttering Royal Pennon
      const lance = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.55, 6), this.sparMat);
      lance.rotation.x = Math.PI / 2 - 0.18;
      lance.position.set(0.18, 0.1, 1.15);
      group.add(lance);
      this.addMastFlag(group, 0.24, 1.72, flagMat, flags, 0.42);

      // Marching Foot Pikeman / Halberdier flanking beside the horseman
      const footX = -0.44;
      const footY = -0.18;
      const footBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.34), crimsonCape);
      footBody.position.set(footX, footY, 0.34);
      group.add(footBody);
      const footHelm = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), steelArmor);
      footHelm.position.set(footX, footY, 0.58);
      group.add(footHelm);
      const pike = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 1.05, 5), this.sparMat);
      pike.rotation.x = Math.PI / 2 - 0.15;
      pike.position.set(footX - 0.08, footY + 0.06, 0.65);
      group.add(pike);
      return;
    }

    // 1c. ANDEAN POTOSÍ SILVER LLAMA / MULE PACK TRAIN
    if (make === 'silver-llama-train') {
      const llamaWool = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.85 });
      const silverBar = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.85,
        roughness: 0.2,
      });
      const strapMat = new THREE.MeshStandardMaterial({ color: 0x9b2226, roughness: 0.7 });

      for (const offsetY of [-0.42, 0.36]) {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.5, 0.24), llamaWool);
        body.position.set(0, offsetY, 0.32);
        group.add(body);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.36, 6), llamaWool);
        neck.rotation.x = Math.PI / 2 - 0.22;
        neck.position.set(0, offsetY + 0.24, 0.54);
        group.add(neck);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.09), llamaWool);
        head.position.set(0, offsetY + 0.3, 0.72);
        group.add(head);
        // Twin gleaming silver bullion chests strapped to flanks
        for (const sx of [-0.16, 0.16]) {
          const chest = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.18), silverBar);
          chest.position.set(sx, offsetY, 0.34);
          group.add(chest);
        }
        const saddleBand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.22), strapMat);
        saddleBand.position.set(0, offsetY, 0.35);
        group.add(saddleBand);
        for (const lx of [-0.07, 0.07]) {
          for (const ly of [-0.16, 0.16]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.24, 5), llamaWool);
            leg.rotation.x = Math.PI / 2;
            leg.position.set(lx, offsetY + ly, 0.12);
            group.add(leg);
          }
        }
      }
      return;
    }

    // 2. 1830s WESTERN RIVER SIDEWHEEL STEAMBOAT (Monmouth & Victoria)
    if (make === 'river-steamboat') {
      const whiteWood = new THREE.MeshStandardMaterial({ color: 0xf7f4eb, roughness: 0.55 });
      const deckTrim = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 });

      const hull = new THREE.Mesh(
        createLoftedHullGeometry({
          length: 2.35,
          beam: 0.68,
          depth: 0.22,
          sternRise: 0.04,
          bowRise: 0.05,
          tumblehome: 0.02,
        }),
        whiteWood
      );
      group.add(hull);

      // Boiler & Hurricane Deck Superstructure
      const tier1 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.55, 0.26), whiteWood);
      tier1.position.set(0, -0.05, 0.34);
      group.add(tier1);

      const tier2 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.2, 0.22), whiteWood);
      tier2.position.set(0, -0.08, 0.58);
      group.add(tier2);

      // Glazed Pilothouse
      const pilot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.2), deckTrim);
      pilot.position.set(0, 0.18, 0.78);
      group.add(pilot);

      // Port & Starboard Side-Paddlewheel Housings + Rotating Wheels
      for (const side of [-1, 1]) {
        const boxGeom = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 12, 1, false, 0, Math.PI);
        boxGeom.rotateZ(Math.PI / 2);
        boxGeom.rotateY(Math.PI / 2);
        const housing = new THREE.Mesh(boxGeom, deckTrim);
        housing.position.set(side * 0.36, -0.15, 0.24);
        group.add(housing);

        const wheelGroup = new THREE.Group();
        wheelGroup.position.set(side * 0.36, -0.15, 0.2);
        for (let b = 0; b < 6; b++) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.04), this.sparMat);
          blade.rotation.x = (b / 6) * Math.PI;
          wheelGroup.add(blade);
        }
        group.add(wheelGroup);
        paddleWheels.push(wheelGroup);
      }

      // Twin Tall Black Iron Smokestacks + Rising 3D Steam Puffs
      const puffMat = new THREE.MeshStandardMaterial({
        color: 0xe5e7eb,
        roughness: 0.9,
        transparent: true,
        opacity: 0.75,
      });
      for (const sx of [-0.13, 0.13]) {
        const stackGeom = new THREE.CylinderGeometry(0.042, 0.048, 0.95, 8);
        stackGeom.rotateX(Math.PI / 2);
        const stack = new THREE.Mesh(stackGeom, this.ironMat);
        stack.position.set(sx, 0.38, 0.92);
        group.add(stack);

        for (let p = 0; p < 2; p++) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.085 + p * 0.03, 8, 8), puffMat);
          puff.position.set(sx, 0.2 - p * 0.22, 1.44 + p * 0.14);
          group.add(puff);
          smokePuffs.push(puff);
        }
      }

      this.addMastFlag(group, -0.95, 0.58, flagMat, flags, 0.32);
      return;
    }

    // 3. 15th-CENTURY IBERIAN CARAVEL (Lateen / Redonda)
    if (make === 'caravel-lateen') {
      const hullMat = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.68 });
      const hull = new THREE.Mesh(
        createLoftedHullGeometry({
          length: 2.05,
          beam: 0.58,
          depth: 0.28,
          sternRise: 0.22,
          bowRise: 0.08,
          tumblehome: 0.08,
        }),
        hullMat
      );
      group.add(hull);

      // Quarterdeck cabin aft
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.18), this.sparMat);
      cabin.position.set(0, -0.66, 0.38);
      group.add(cabin);

      this.addBowsprit(group, 0.92, 0.32, 0.55);
      const crossSail = this.getSailMaterial('castile-cross');
      const plainSail = this.getSailMaterial('plain');

      // Mainmast & Mizzen carrying sweeping triangular 3D lateen sails + fore square course
      this.addMastAndSpars(group, 0.45, 1.15, 0.028, false);
      this.addSquareRiggedSail(group, 0.48, 0.78, 0.68, 0.54, 0.18, crossSail);

      this.addMastAndSpars(group, -0.08, 1.48, 0.034, false);
      this.addLateenRig(group, -0.08, 0.92, 1.18, 0.95, crossSail);

      this.addMastAndSpars(group, -0.68, 1.08, 0.025, false);
      this.addLateenRig(group, -0.68, 0.74, 0.82, 0.68, plainSail);

      this.addMastFlag(group, -0.08, 1.68, flagMat, flags, 0.34);
      return;
    }

    // 4. EARLY 16th-CENTURY NAO / CARRACK (Santa María, Nao Victoria, Marigalante)
    if (make === 'carrack-nao') {
      const hullMat = new THREE.MeshStandardMaterial({ color: 0x6e411f, roughness: 0.66 });
      const hull = new THREE.Mesh(
        createLoftedHullGeometry({
          length: 2.15,
          beam: 0.74,
          depth: 0.34,
          sternRise: 0.34,
          bowRise: 0.28,
          tumblehome: 0.16,
        }),
        hullMat
      );
      group.add(hull);

      // Towering projecting triangular forecastle & two-tier sterncastle (Cone tip points +Y forward!)
      const forecastle = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 4), this.sparMat);
      forecastle.rotation.y = Math.PI / 4;
      forecastle.rotation.x = 0.15;
      forecastle.position.set(0, 0.96, 0.48);
      group.add(forecastle);

      const sterncastle = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.28), this.sparMat);
      sterncastle.position.set(0, -0.72, 0.52);
      group.add(sterncastle);

      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), this.goldMat);
      lantern.position.set(0, -1.05, 0.72);
      group.add(lantern);

      this.addBowsprit(group, 0.98, 0.48, 0.62);
      const crossSail = this.getSailMaterial('castile-cross');
      const plainSail = this.getSailMaterial('plain');

      // Foremast
      this.addMastAndSpars(group, 0.56, 1.38, 0.032, false);
      this.addSquareRiggedSail(group, 0.58, 0.92, 0.76, 0.62, 0.2, plainSail);

      // Tall Mainmast with crow's nest, huge main course + topsail
      this.addMastAndSpars(group, 0.0, 1.92, 0.042, true);
      this.addSquareRiggedSail(group, 0.03, 0.95, 1.04, 0.76, 0.26, crossSail);
      this.addSquareRiggedSail(group, 0.03, 1.66, 0.68, 0.48, 0.16, plainSail);

      // Lateen Mizzen aft
      this.addMastAndSpars(group, -0.66, 1.25, 0.028, false);
      this.addLateenRig(group, -0.66, 0.92, 0.85, 0.72, plainSail);

      this.addMastFlag(group, 0.0, 2.12, flagMat, flags, 0.4);
      return;
    }

    // 5. SPANISH TREASURE & MANILA GALLEON / WELSER GALLEON
    if (make === 'spanish-galleon') {
      const hullColor = spec.isSlaveShip ? 0x3b1d1a : 0x693d1c;
      const hullMat = new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.62 });
      const hull = new THREE.Mesh(
        createLoftedHullGeometry({
          length: 2.38,
          beam: 0.7,
          depth: 0.35,
          sternRise: 0.38,
          bowRise: 0.16,
          tumblehome: 0.2,
        }),
        hullMat
      );
      group.add(hull);

      // Ornate Multi-Tiered Gilded Transom Stern Gallery
      const sternCabin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.32), this.sparMat);
      sternCabin.position.set(0, -0.78, 0.54);
      group.add(sternCabin);

      const goldGallery = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.12, 0.24),
        spec.isSlaveShip ? this.ironMat : this.goldMat
      );
      goldGallery.position.set(0, -1.1, 0.58);
      group.add(goldGallery);

      // Projecting gilded beakhead + bowsprit + spritsail (Cone tip defaults to +Y bow!)
      const beak = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.42, 4),
        spec.isSlaveShip ? this.sparMat : this.goldMat
      );
      beak.rotation.x = 0.22;
      beak.position.set(0, 1.24, 0.34);
      group.add(beak);
      this.addBowsprit(group, 1.08, 0.42, 0.72);

      const emblem: SailEmblem =
        spec.power === 'spain' && !spec.isSlaveShip ? 'burgundy-cross' : 'plain';
      const mainSailMat = this.getSailMaterial(emblem, spec.isSlaveShip);
      const plainSailMat = this.getSailMaterial('plain', spec.isSlaveShip);

      // Spritsail under bowsprit
      this.addSquareRiggedSail(group, 1.38, 0.46, 0.48, 0.32, 0.12, plainSailMat);

      // Foremast (2 tiers)
      this.addMastAndSpars(group, 0.58, 1.72, 0.036, true);
      this.addSquareRiggedSail(group, 0.6, 0.92, 0.86, 0.58, 0.22, mainSailMat);
      this.addSquareRiggedSail(group, 0.6, 1.52, 0.62, 0.44, 0.16, plainSailMat);

      // Mainmast (2 tiers + Cross of Burgundy)
      this.addMastAndSpars(group, -0.02, 2.08, 0.044, true);
      this.addSquareRiggedSail(group, 0.0, 0.98, 1.08, 0.68, 0.28, mainSailMat);
      this.addSquareRiggedSail(group, 0.0, 1.68, 0.76, 0.52, 0.2, plainSailMat);

      // Mizzenmast (Lateen)
      this.addMastAndSpars(group, -0.68, 1.42, 0.03, false);
      this.addLateenRig(group, -0.68, 0.98, 0.92, 0.74, plainSailMat);

      this.addMastFlag(group, -0.02, 2.28, flagMat, flags, 0.44);
      this.addMastFlag(group, 0.58, 1.92, flagMat, flags, 0.32);
      return;
    }

    // 6. ENGLISH RACE-BUILT GALLEON / DUTCH VLIEBOOT / FRENCH BARQUE-LONGUE
    if (
      make === 'english-race-galleon' ||
      make === 'dutch-vlieboot' ||
      make === 'french-barque-longue'
    ) {
      const hullHex =
        make === 'french-barque-longue'
          ? 0x1e3a5f
          : make === 'dutch-vlieboot'
          ? 0x5c3d1e
          : 0x543418;
      const trimHex =
        make === 'french-barque-longue'
          ? 0xf4c430
          : make === 'dutch-vlieboot'
          ? 0x2f855a
          : 0xd97706;

      const hullMat = new THREE.MeshStandardMaterial({ color: hullHex, roughness: 0.6 });
      const trimMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.45 });

      const hull = new THREE.Mesh(
        createLoftedHullGeometry({
          length: 2.28,
          beam: make === 'dutch-vlieboot' ? 0.66 : 0.62,
          depth: 0.31,
          sternRise: make === 'dutch-vlieboot' ? 0.34 : 0.24,
          bowRise: 0.1,
          tumblehome: 0.18,
        }),
        hullMat
      );
      group.add(hull);

      // Distinctive upper gunwale strake trim
      const strake = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.65, 0.09), trimMat);
      strake.position.set(0, -0.12, 0.34);
      group.add(strake);

      const stern = new THREE.Mesh(
        new THREE.BoxGeometry(make === 'dutch-vlieboot' ? 0.36 : 0.42, 0.55, 0.24),
        trimMat
      );
      stern.position.set(0, -0.78, 0.48);
      group.add(stern);

      this.addBowsprit(group, 1.02, 0.36, 0.68);
      const emblem: SailEmblem = make === 'english-race-galleon' ? 'st-george' : 'plain';
      const leadSail = this.getSailMaterial(emblem);
      const plainSail = this.getSailMaterial('plain');

      this.addMastAndSpars(group, 0.55, 1.68, 0.034, true);
      this.addSquareRiggedSail(group, 0.57, 0.88, 0.82, 0.56, 0.2, plainSail);
      this.addSquareRiggedSail(group, 0.57, 1.46, 0.58, 0.42, 0.15, plainSail);

      this.addMastAndSpars(group, -0.02, 1.98, 0.04, true);
      this.addSquareRiggedSail(group, 0.0, 0.94, 1.0, 0.64, 0.25, leadSail);
      this.addSquareRiggedSail(group, 0.0, 1.6, 0.72, 0.48, 0.18, plainSail);

      this.addMastAndSpars(group, -0.66, 1.36, 0.028, false);
      this.addLateenRig(group, -0.66, 0.92, 0.86, 0.68, plainSail);

      this.addMastFlag(group, -0.02, 2.18, flagMat, flags, 0.42);
      return;
    }

    // 7. 18th–19th-CENTURY COPPER-SHEATHED FRIGATE / CORVETTE / EMIGRANT PACKET
    const blackHull = new THREE.MeshStandardMaterial({ color: 0x1c2430, roughness: 0.52 });
    const nelsonStripe = new THREE.MeshStandardMaterial({ color: 0xf3d382, roughness: 0.5 });
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xb4532a,
      roughness: 0.38,
      metalness: 0.55,
    });

    const hull = new THREE.Mesh(
      createLoftedHullGeometry({
        length: 2.45,
        beam: 0.58,
        depth: 0.3,
        sternRise: 0.12,
        bowRise: 0.08,
        tumblehome: 0.1,
      }),
      blackHull
    );
    group.add(hull);

    // Burnished copper waterline & yellow/white gun-deck band
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.9, 0.075), nelsonStripe);
    stripe.position.set(0, -0.02, 0.26);
    group.add(stripe);

    const copper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.85, 0.07), copperMat);
    copper.position.set(0, -0.02, 0.09);
    group.add(copper);

    // Long Jibboom + Triangular Fore Headsail
    this.addBowsprit(group, 1.1, 0.32, 0.85);
    const plainSail = this.getSailMaterial('plain');

    const jibGeom = createLateenSailGeometry(0.75, 0.85, 0.12);
    const jib = new THREE.Mesh(jibGeom, plainSail);
    jib.position.set(0, 1.18, 0.72);
    group.add(jib);

    // 3 Tall Full-Rigged Masts (Courses + Topsails + Topgallants)
    // Foremast
    this.addMastAndSpars(group, 0.62, 1.92, 0.032, true);
    this.addSquareRiggedSail(group, 0.64, 0.78, 0.82, 0.48, 0.18, plainSail);
    this.addSquareRiggedSail(group, 0.64, 1.32, 0.68, 0.42, 0.15, plainSail);
    this.addSquareRiggedSail(group, 0.64, 1.78, 0.48, 0.3, 0.1, plainSail);

    // Mainmast
    this.addMastAndSpars(group, 0.02, 2.22, 0.038, true);
    this.addSquareRiggedSail(group, 0.04, 0.84, 0.96, 0.54, 0.22, plainSail);
    this.addSquareRiggedSail(group, 0.04, 1.44, 0.78, 0.46, 0.18, plainSail);
    this.addSquareRiggedSail(group, 0.04, 1.96, 0.54, 0.34, 0.12, plainSail);

    // Mizzenmast (Topsail + Fore-and-Aft Spanker)
    this.addMastAndSpars(group, -0.64, 1.72, 0.028, false);
    this.addSquareRiggedSail(group, -0.62, 1.28, 0.56, 0.38, 0.14, plainSail);
    this.addLateenRig(group, -0.78, 0.78, 0.72, 0.65, plainSail);

    this.addMastFlag(group, 0.02, 2.38, flagMat, flags, 0.42);
  }

  public renderFrame(
    poses: VesselScreenPose[],
    mapPitchDeg: number,
    mapZoom: number,
    elapsedSec: number
  ): void {
    // Chapters without vessels (speeches, treaties) clear once, then use no GPU time
    if (poses.length === 0 || this.vessels.length === 0) {
      this.blankCanvas();
      return;
    }

    // Blend 28° isometric baseline with live map pitch so ships always show rich 3D form
    // and dynamically tilt into full side/3-quarter horizon view when tilting the globe!
    const effectiveTiltDeg = Math.min(79, 28 + mapPitchDeg * 0.72);
    const tiltRad = (effectiveTiltDeg * Math.PI) / 180;
    const cosTilt = Math.max(0.24, Math.cos(tiltRad));

    // Smooth zoom-adaptive pixel scale (1 model unit -> ~14..26 screen px)
    const zoomFactor = Math.max(0.75, Math.min(1.65, 0.62 + mapZoom * 0.14));
    const basePxPerUnit = 18.5 * zoomFactor;
    let visibleCount = 0;

    for (let i = 0; i < this.vessels.length; i++) {
      const v = this.vessels[i];
      const pose = poses[i];
      if (!pose || !pose.visible) {
        v.rootGroup.visible = false;
        continue;
      }

      if (
        pose.x < -90 ||
        pose.x > this.width + 90 ||
        pose.y < -90 ||
        pose.y > this.height + 90
      ) {
        v.rootGroup.visible = false;
        continue;
      }

      v.rootGroup.visible = true;
      visibleCount++;

      // Screen-space travel vector (X right, Y up)
      const dx = pose.aheadX - pose.x;
      const dyUp = -(pose.aheadY - pose.y);
      const lenSq = dx * dx + dyUp * dyUp;

      // Lateral echelon offset for convoy escorts
      let offsetX = 0;
      let offsetY = 0;
      if (v.lateralPx !== 0 && lenSq > 1e-4) {
        const invLen = 1 / Math.sqrt(lenSq);
        const perpX = dyUp * invLen;
        const perpYDown = dx * invLen;
        offsetX = perpX * v.lateralPx;
        offsetY = perpYDown * v.lateralPx;
      }

      v.rootGroup.position.set(pose.x + offsetX, -(pose.y + offsetY), 0);

      const s =
        basePxPerUnit * v.scaleMultiplier * (v.isFeatured ? 1.12 : 0.84);
      v.rootGroup.scale.setScalar(s);

      // Tilt ocean plane away from camera around X axis so +Z masts rise upright!
      v.tiltGroup.rotation.x = -tiltRad;

      // Un-foreshorten screen tangent onto tilted water plane & smoothly damp yaw so turns glide like silk
      if (lenSq > 1e-6) {
        const waterVx = dx;
        const waterVy = dyUp / cosTilt;
        const targetYaw = -Math.atan2(waterVx, waterVy);
        if (v.smoothedYaw === null) {
          v.smoothedYaw = targetYaw;
        } else {
          let diff = targetYaw - v.smoothedYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          v.smoothedYaw += diff * 0.11;
        }
        v.yawGroup.rotation.z = v.smoothedYaw;
      }

      this.animateHullMotion(v, elapsedSec);
      this.animateRigParts(v, elapsedSec);

      // Animate steamboat paddlewheels & rising steam puffs
      for (let p = 0; p < v.paddleWheels.length; p++) {
        v.paddleWheels[p].rotation.x = -elapsedSec * 5.2;
      }
      for (let sm = 0; sm < v.smokePuffs.length; sm++) {
        const cycle = (elapsedSec * 0.9 + sm * 0.5 + v.phaseSeed) % 1;
        const puff = v.smokePuffs[sm];
        puff.position.z = 1.38 + cycle * 0.45;
        puff.position.y = 0.34 - cycle * 0.42;
        const ps = 0.7 + cycle * 0.85;
        puff.scale.setScalar(ps);
      }

      // Subtle flag flutter
      for (let f = 0; f < v.flags.length; f++) {
        v.flags[f].rotation.z =
          FLAG_STREAM_YAW + Math.sin(elapsedSec * 7.5 + v.phaseSeed + f) * 0.14;
      }

      // Shimmering wake pulse
      if (v.wakeMesh) {
        v.wakeMesh.scale.y = 0.92 + Math.sin(elapsedSec * 4.2 + v.phaseSeed) * 0.08;
      }
    }

    // Every vessel is over the horizon or off screen: keep the canvas blank instead of drawing
    if (visibleCount === 0) {
      this.blankCanvas();
      return;
    }
    this.renderer.render(this.scene, this.camera);
    this.isCanvasBlank = false;
  }

  /** Idle motion of the whole hull: ocean swell, horse gait, track rumble, or orbital drift */
  private animateHullMotion(v: ActiveVessel3D, elapsedSec: number): void {
    const body = v.rollPitchGroup;
    const phase = v.phaseSeed * 6.28;
    switch (v.locomotion) {
      case 'water': {
        // Calm, unhurried 3D ocean swell roll & pitch; heavy steel hulls roll about half as far
        const t = elapsedSec * 1.15 + phase;
        const swell = v.make === 'modern-warship' ? 0.45 : 1;
        body.rotation.y = Math.sin(t) * 0.055 * swell;
        body.rotation.x = Math.cos(t * 0.82) * 0.028 * swell;
        body.position.z = Math.sin(t * 1.15) * 0.018 * swell;
        break;
      }
      case 'gallop': {
        const t = elapsedSec * 5.2 + phase;
        body.position.z = Math.abs(Math.sin(t)) * 0.036;
        body.rotation.x = Math.sin(t) * 0.038;
        break;
      }
      case 'tracked': {
        const t = elapsedSec * 9 + phase;
        body.position.z = Math.abs(Math.sin(t)) * 0.012;
        body.rotation.x = Math.sin(t * 0.37) * 0.018;
        break;
      }
      case 'orbital': {
        const t = elapsedSec * 0.55 + phase;
        body.position.z = 0.75 + Math.sin(t * 1.3) * 0.06;
        body.rotation.y = Math.sin(t) * 0.34;
        body.rotation.x = Math.cos(t * 0.7) * 0.08;
        break;
      }
      case 'wagon':
        break;
    }
  }

  private animateRigParts(v: ActiveVessel3D, elapsedSec: number): void {
    const { oarBanks, turrets, radars, beacons } = v.rig;
    if (oarBanks.length > 0) {
      const stroke = elapsedSec * 2.1 + v.phaseSeed;
      for (let i = 0; i < oarBanks.length; i++) {
        const { node, side } = oarBanks[i];
        node.position.y = Math.sin(stroke) * 0.07;
        node.rotation.y = side * Math.cos(stroke) * 0.07;
      }
    }
    for (let i = 0; i < turrets.length; i++) {
      const { node, baseYaw, sweepRad } = turrets[i];
      node.rotation.z = baseYaw + Math.sin(elapsedSec * 0.4 + v.phaseSeed + i * 0.9) * sweepRad;
    }
    for (let i = 0; i < radars.length; i++) {
      radars[i].rotation.z = elapsedSec * 1.8;
    }
    for (let i = 0; i < beacons.length; i++) {
      beacons[i].scale.setScalar(1 + Math.sin(elapsedSec * 4.4 + v.phaseSeed + i * 2.1) * 0.26);
    }
  }

  public dispose(): void {
    this.clearVessels();
    this.sharedMaterials.forEach((mat) => {
      (mat as THREE.MeshStandardMaterial).map?.dispose();
      mat.dispose();
    });
    this.sharedMaterials.clear();
    this.sailMatCache.clear();
    this.flagMatCache.clear();
    this.solarPanelMat = null;
    this.wakeGeom.dispose();
    this.renderer.dispose();
  }
}
