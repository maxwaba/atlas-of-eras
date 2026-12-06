import * as THREE from 'three';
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
  | 'silver-llama-train';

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
  smoothedYaw: number | null;
  rootGroup: THREE.Group;
  tiltGroup: THREE.Group;
  yawGroup: THREE.Group;
  rollPitchGroup: THREE.Group;
  paddleWheels: THREE.Object3D[];
  smokePuffs: THREE.Mesh[];
  wakeMesh: THREE.Mesh | null;
  flags: THREE.Mesh[];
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

type SailEmblem = 'castile-cross' | 'burgundy-cross' | 'st-george' | 'plain';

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
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFlagTexture(power: ColonialPower, year: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 36;
  const ctx = canvas.getContext('2d')!;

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
  private sailTexCache = new Map<string, THREE.CanvasTexture>();
  private flagTexCache = new Map<string, THREE.CanvasTexture>();
  private wakeGeom: THREE.BufferGeometry;

  private sparMat: THREE.MeshStandardMaterial;
  private goldMat: THREE.MeshStandardMaterial;
  private ironMat: THREE.MeshStandardMaterial;
  private wakeMat: THREE.MeshBasicMaterial;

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
  }

  public setSize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    this.width = width;
    this.height = height;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);

    this.camera.left = 0;
    this.camera.right = width;
    this.camera.top = 0;
    this.camera.bottom = -height;
    this.camera.updateProjectionMatrix();
  }

  private getSailMaterial(emblem: SailEmblem, isSlaveShip = false): THREE.MeshStandardMaterial {
    const key = `${emblem}-${isSlaveShip ? 'dark' : 'warm'}`;
    let tex = this.sailTexCache.get(key);
    if (!tex) {
      tex = createSailTexture(emblem, isSlaveShip ? '#EAD4CE' : '#FFF6E0');
      this.sailTexCache.set(key, tex);
    }
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.62,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
  }

  private getFlagMaterial(power: ColonialPower, year: number): THREE.MeshBasicMaterial {
    const eraBucket = year >= 1840 ? '1840' : year >= 1785 ? '1785' : year >= 1607 ? '1607' : '1500';
    const key = `${power}-${eraBucket}`;
    let tex = this.flagTexCache.get(key);
    if (!tex) {
      tex = createFlagTexture(power, year);
      this.flagTexCache.set(key, tex);
    }
    return new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.DoubleSide,
    });
  }

  public clearVessels(): void {
    for (const v of this.vessels) {
      this.scene.remove(v.rootGroup);
    }
    this.vessels = [];
    this.renderer.clear();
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
    let wakeMesh: THREE.Mesh | null = null;

    const isLandUnit =
      member.make === 'covered-wagon' ||
      member.make === 'conquistador-cavalry' ||
      member.make === 'silver-llama-train';

    if (!isLandUnit) {
      wakeMesh = new THREE.Mesh(this.wakeGeom, this.wakeMat);
      yawGroup.add(wakeMesh);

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
      flags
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
      smoothedYaw: null,
      rootGroup,
      tiltGroup,
      yawGroup,
      rollPitchGroup,
      paddleWheels,
      smokePuffs,
      wakeMesh,
      flags,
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
    // Trail flag aft (-Y) from masthead
    flagGeom.rotateZ(Math.PI / 2);
    flagGeom.rotateY(Math.PI / 2);
    const flag = new THREE.Mesh(flagGeom, flagMat);
    flag.position.set(0, yPos - len * 0.5, zTop);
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

  private populateShipArchitecture(
    group: THREE.Group,
    make: HistoricalShipMake,
    spec: FleetVesselSpawnSpec,
    paddleWheels: THREE.Object3D[],
    smokePuffs: THREE.Mesh[],
    flags: THREE.Mesh[]
  ): void {
    const flagMat = this.getFlagMaterial(spec.power, spec.year);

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
    // Blend 28° isometric baseline with live map pitch so ships always show rich 3D form
    // and dynamically tilt into full side/3-quarter horizon view when tilting the globe!
    const effectiveTiltDeg = Math.min(79, 28 + mapPitchDeg * 0.72);
    const tiltRad = (effectiveTiltDeg * Math.PI) / 180;
    const cosTilt = Math.max(0.24, Math.cos(tiltRad));

    // Smooth zoom-adaptive pixel scale (1 model unit -> ~14..26 screen px)
    const zoomFactor = Math.max(0.75, Math.min(1.65, 0.62 + mapZoom * 0.14));
    const basePxPerUnit = 18.5 * zoomFactor;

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

      const isLandUnit =
        v.make === 'covered-wagon' ||
        v.make === 'conquistador-cavalry' ||
        v.make === 'silver-llama-train';

      // Calm, unhurried 3D ocean swell roll & pitch (vs. rhythmic horse gallop / wagon rumble on land)
      if (!isLandUnit) {
        const t = elapsedSec * 1.15 + v.phaseSeed * 6.28;
        v.rollPitchGroup.rotation.y = Math.sin(t) * 0.055;
        v.rollPitchGroup.rotation.x = Math.cos(t * 0.82) * 0.028;
        v.rollPitchGroup.position.z = Math.sin(t * 1.15) * 0.018;
      } else if (v.make === 'conquistador-cavalry' || v.make === 'silver-llama-train') {
        const t = elapsedSec * 5.2 + v.phaseSeed * 6.28;
        v.rollPitchGroup.position.z = Math.abs(Math.sin(t)) * 0.036;
        v.rollPitchGroup.rotation.x = Math.sin(t) * 0.038;
      }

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
          Math.PI / 2 + Math.sin(elapsedSec * 7.5 + v.phaseSeed + f) * 0.14;
      }

      // Shimmering wake pulse
      if (v.wakeMesh) {
        v.wakeMesh.scale.y = 0.92 + Math.sin(elapsedSec * 4.2 + v.phaseSeed) * 0.08;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.clearVessels();
    this.sailTexCache.forEach((t) => t.dispose());
    this.flagTexCache.forEach((t) => t.dispose());
    this.wakeGeom.dispose();
    this.sparMat.dispose();
    this.goldMat.dispose();
    this.ironMat.dispose();
    this.wakeMat.dispose();
    this.renderer.dispose();
  }
}
