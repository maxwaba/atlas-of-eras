import React, { useState } from 'react';
import { ArchivalImageFrame } from './ArchivalImageFrame';
import { EmpirePhysicsCanvas } from './EmpirePhysicsCanvas';
import { useDraggableWindow } from '../hooks/useDraggableWindow';
import {
  COLUMBIAN_EXCHANGE_DATA,
  GLOBAL_SILVER_CHAIN,
} from '../data/educationalData';

export type ActiveEmpireExhibit = 'aztec' | 'inca' | 'systems';

interface EmpireMuseumExhibitProps {
  empire: ActiveEmpireExhibit;
  onChangeEmpire: (empire: ActiveEmpireExhibit) => void;
  onClose: () => void;
  onFlyToEmpire: (empire: ActiveEmpireExhibit) => void;
  showWindGyres: boolean;
  onToggleWindGyres: () => void;
}

interface MuseumArtifact {
  title: string;
  date: string;
  caption: string;
  url: string;
  highResUrl: string;
}

const AZTEC_ARTIFACTS: MuseumArtifact[] = [
  {
    title: 'Piedra del Sol (Aztec Sun Stone)',
    date: 'c. 1502–1520 · 24 Tons',
    caption: 'Basalt monolith encoding the 20 day-signs and the Five Cosmic Suns of Mexica cosmology',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Monolito_de_la_Piedra_del_Sol.jpg/330px-Monolito_de_la_Piedra_del_Sol.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    highResUrl:
      'https://upload.wikimedia.org/wikipedia/commons/6/65/Monolito_de_la_Piedra_del_Sol.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  },
  {
    title: 'Xochimilco Chinampa Canals',
    date: 'Living Engineering · Lake Texcoco',
    caption: 'Raised agricultural islands anchored by willow roots yielding 4–7 harvests per year',
    url: 'https://upload.wikimedia.org/wikipedia/commons/7/7e/Camas_chinampas.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
    highResUrl:
      'https://upload.wikimedia.org/wikipedia/commons/7/7e/Camas_chinampas.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  },
  {
    title: 'Tenochtitlan Island Metropolis',
    date: 'Pop. ~200,000–300,000 (1519)',
    caption: 'Museum reconstruction of the island capital linked by causeways, dikes, and twin aqueducts',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Vista_completa_de_Tenochtitl%C3%A1n.jpg/960px-Vista_completa_de_Tenochtitl%C3%A1n.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    highResUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/07/Vista_completa_de_Tenochtitl%C3%A1n.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original',
  },
  {
    title: 'Moctezuma II (Codex Mendoza)',
    date: 'c. 1541 · Bodleian Library',
    caption: 'Aztec tlacuiloque scribes recording imperial succession, daily life, and provincial tribute quotas',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Moctezuma_Mendoza.jpg/330px-Moctezuma_Mendoza.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    highResUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/ca/Moctezuma_Mendoza.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  },
];

const INCA_ARTIFACTS: MuseumArtifact[] = [
  {
    title: 'Inca Quipu (Knotted-Cord Computer)',
    date: 'Larco Museum · Lima, Peru',
    caption: 'Base-10 positional knotted cotton & camelid-fiber records tracking census, tribute & granaries',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Inca_Quipu.jpg/330px-Inca_Quipu.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    highResUrl:
      'https://upload.wikimedia.org/wikipedia/commons/a/a7/Inca_Quipu.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  },
  {
    title: 'Machu Picchu Royal Estate',
    date: 'c. 1450 · Pachacuti · 7,970 ft',
    caption: 'Terraced mountain citadel engineered with dry-stone ashlar walls and spring-fed water channels',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/Machu_Picchu%2C_2023_%28012%29.jpg/330px-Machu_Picchu%2C_2023_%28012%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    highResUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/Machu_Picchu%2C_2023_%28012%29.jpg/3840px-Machu_Picchu%2C_2023_%28012%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  },
  {
    title: 'Coricancha (Temple of the Sun)',
    date: 'Cusco · 11,150 ft',
    caption: 'Curved seismic-proof Inca stonework once sheathed in 700 solid-gold wall plates',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG/330px-Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    highResUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG/3840px-Coricancha%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_68.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  },
  {
    title: 'Sacsayhuamán Cyclopean Fortress',
    date: 'Cusco · 100+ Ton Limestone Blocks',
    caption: 'Zigzag polygonal boulders fitted without mortar so tightly a razor cannot slip between them',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/60/Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG/330px-Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    highResUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/60/Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG/3840px-Sacsayhuam%C3%A1n%2C_Cusco%2C_Per%C3%BA%2C_2015-07-31%2C_DD_27.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  },
];

interface AztecTributeRegion {
  id: string;
  name: string;
  sublabel: string;
  x: number;
  y: number;
  labelDx?: number;
  labelDy?: number;
  labelAnchor?: 'start' | 'middle' | 'end';
  ctrlX: number;
  ctrlY: number;
  color: string;
  goods: string;
  annualQty: string;
  distanceKm: string;
  note: string;
  isIndependent?: boolean;
}

const TENOCHTITLAN_POS = { x: 182, y: 114 };

const AZTEC_TRIBUTE_REGIONS: AztecTributeRegion[] = [
  {
    id: 'toluca',
    name: 'Toluca & Highland Core',
    sublabel: 'Maize & Suits',
    x: 132,
    y: 104,
    labelDx: -8,
    labelDy: -10,
    labelAnchor: 'end',
    ctrlX: 156,
    ctrlY: 88,
    color: '#8AC926',
    goods: 'Maize, Beans, Chia & Warrior Suits',
    annualQty: '280,000+ bushels · 665 warrior suits',
    distanceKm: '~65 km W',
    note: 'Core highland breadbasket supplying grain bins and feathered military armor carried by tameme porters.',
  },
  {
    id: 'huasteca',
    name: 'Tochtepec & Gulf Lowlands',
    sublabel: 'Cotton & Rubber',
    x: 266,
    y: 102,
    labelDx: 8,
    labelDy: -10,
    labelAnchor: 'start',
    ctrlX: 226,
    ctrlY: 78,
    color: '#5CE1E6',
    goods: 'Cotton Mantles (Quachtli), Rubber & Plumes',
    annualQty: '128,000+ mantles · 16,000 rubber balls',
    distanceKm: '~340 km E',
    note: 'Humid Gulf coast provinces producing fine woven cotton cloth (used as standard currency) and rubber.',
  },
  {
    id: 'guerrero',
    name: 'Tlapa & Guerrero Coast',
    sublabel: 'Jade & Copper',
    x: 154,
    y: 172,
    labelDx: -4,
    labelDy: 16,
    labelAnchor: 'middle',
    ctrlX: 152,
    ctrlY: 142,
    color: '#C084FC',
    goods: 'Greenstone Jade, Copper Bells & Shells',
    annualQty: '800+ copper axes · jade necklaces',
    distanceKm: '~260 km S',
    note: 'Pacific Sierra Madre provinces supplying prestige greenstone, metal bells, and Spondylus shells.',
  },
  {
    id: 'oaxaca',
    name: 'Coixtlahuaca & Oaxaca',
    sublabel: 'Gold & Cochineal',
    x: 254,
    y: 174,
    labelDx: 0,
    labelDy: 16,
    labelAnchor: 'middle',
    ctrlX: 228,
    ctrlY: 152,
    color: '#F4C430',
    goods: 'Gold Dust Bowls, Cochineal Dye & Turquoise',
    annualQty: '60+ gold bowls · 40 sacks cochineal',
    distanceKm: '~380 km SE',
    note: 'Mixtec and Zapotec highland valleys famed for goldsmithing and scarlet cochineal pigment.',
  },
  {
    id: 'soconusco',
    name: 'Soconusco (Chiapas)',
    sublabel: 'Cacao & Quetzal',
    x: 342,
    y: 204,
    labelDx: -6,
    labelDy: 16,
    labelAnchor: 'middle',
    ctrlX: 274,
    ctrlY: 196,
    color: '#34D399',
    goods: 'Cacao Beans (Currency), Quetzal Plumes & Jaguar Pelts',
    annualQty: '980+ cacao loads · 32,000+ plumes',
    distanceKm: '~920 km SE',
    note: 'Distant tropical Pacific exclave conquered under Ahuitzotl exclusively for luxury cacao and emerald quetzal feathers.',
  },
  {
    id: 'tlaxcala',
    name: 'Tlaxcala (Independent Rival)',
    sublabel: 'Tlaxcala (Free)',
    x: 224,
    y: 124,
    labelDx: 10,
    labelDy: 14,
    labelAnchor: 'start',
    ctrlX: 204,
    ctrlY: 118,
    color: '#FF453A',
    goods: 'Zero Tribute — Encircled Independent Republic',
    annualQty: 'Resisted Triple Alliance for decades',
    distanceKm: '~110 km E',
    note: 'Blockaded from salt and cotton by the Triple Alliance; in 1519 Tlaxcala allied with Cortés to topple Tenochtitlan.',
    isIndependent: true,
  },
];

export const EmpireMuseumExhibit: React.FC<EmpireMuseumExhibitProps> = ({
  empire,
  onChangeEmpire,
  onClose,
  onFlyToEmpire,
  showWindGyres,
  onToggleWindGyres,
}) => {
  const [aztecTab, setAztecTab] = useState<'chinampa' | 'tribute' | 'calendar' | 'artifacts'>('chinampa');
  const [selectedTributeId, setSelectedTributeId] = useState<string>('soconusco');
  const [incaTab, setIncaTab] = useState<'vertical' | 'quipu' | 'masonry' | 'artifacts'>('vertical');
  const [systemsTab, setSystemsTab] = useState<'exchange' | 'silver'>('exchange');
  const [altitudeFt, setAltitudeFt] = useState(9500);
  const [quakeTick, setQuakeTick] = useState(0);
  const [quipuValue, setQuipuValue] = useState(1428);
  const [lightboxArtifact, setLightboxArtifact] = useState<MuseumArtifact | null>(null);

  const { panelStyle, dragHandleProps, isDragging, hasMoved, resetPosition } =
    useDraggableWindow();

  const isAztec = empire === 'aztec';
  const isInca = empire === 'inca';
  const isSystems = empire === 'systems';
  const accent = isAztec ? '#F4C430' : isInca ? '#5CE1E6' : '#34D399';

  // Decompose quipuValue into base-10 positional digits (1000s, 100s, 10s, 1s)
  const d1000 = Math.floor(quipuValue / 1000) % 10;
  const d100 = Math.floor(quipuValue / 100) % 10;
  const d10 = Math.floor(quipuValue / 10) % 10;
  const d1 = quipuValue % 10;

  return (
    <>
      <div
        data-draggable-panel
        style={{ ...panelStyle, borderColor: `${accent}55` }}
        className={`pointer-events-auto fixed top-[4rem] left-1/2 z-40 max-h-[calc(100dvh-var(--timeline-height,11rem)-5.5rem)] w-[95vw] max-w-[740px] -translate-x-1/2 overflow-y-auto rounded-2xl border bg-[#070D19]/95 p-3.5 text-left shadow-[0_24px_64px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-4 md:top-[4.5rem] md:max-h-[calc(100dvh-var(--timeline-height,13rem)-6rem)] ${
          isDragging ? 'transition-none' : 'transition-shadow'
        }`}
      >
        {/* Museum Header & Draggable Title Bar */}
        <div
          {...dragHandleProps}
          className={`flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 select-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div className="min-w-0">
            <p
              className="font-mono text-[9.5px] font-bold uppercase tracking-[0.2em]"
              style={{ color: accent }}
            >
              <span className="mr-1.5 text-white/45">⋮⋮</span>
              {isSystems
                ? '🌐 Interactive Systems Exhibit · Global Atlantic & Pacific Networks'
                : '🏛️ Interactive Museum Exhibit · Pre-Columbian Civilizations'}
            </p>
            <h2 className="mt-0.5 font-serif text-base font-bold text-white sm:text-lg">
              {isAztec
                ? 'The Aztec Empire (Ēxcān Tlahtōlōyān · 1428–1521)'
                : isInca
                ? 'The Inca Empire (Tawantinsuyu · 1438–1533)'
                : 'Global Systems: Columbian Exchange & Silver Flows'}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {/* Switch between Aztec, Inca & Global Systems Museum Exhibits */}
            <div className="flex rounded-lg border border-white/15 bg-white/5 p-0.5">
              <button
                type="button"
                onClick={() => onChangeEmpire('aztec')}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase transition ${
                  isAztec
                    ? 'bg-[#F4C430]/25 text-[#F4C430]'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Aztec
              </button>
              <button
                type="button"
                onClick={() => onChangeEmpire('inca')}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase transition ${
                  isInca
                    ? 'bg-[#5CE1E6]/25 text-[#5CE1E6]'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Inca
              </button>
              <button
                type="button"
                onClick={() => onChangeEmpire('systems')}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase transition ${
                  isSystems
                    ? 'bg-[#34D399]/25 text-[#34D399]'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Systems
              </button>
            </div>

            <button
              type="button"
              onClick={() => onFlyToEmpire(empire)}
              className="cursor-pointer rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase text-white transition hover:bg-white/20"
              title="Fly 3D globe directly over this empire"
            >
              Fly ⌖
            </button>
            {hasMoved && (
              <button
                type="button"
                onClick={resetPosition}
                className="cursor-pointer rounded-lg border border-white/15 bg-white/10 px-2 py-1 font-mono text-[9px] font-bold text-[#F4C430] hover:bg-white/20"
              >
                ↺
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-white/15 bg-white/10 px-2 py-1 font-mono text-[10px] font-bold text-white/80 hover:bg-white/20 hover:text-white"
              aria-label="Close Museum Exhibit"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Museum Plaque Key Metrics Strip */}
        <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5 sm:grid-cols-4">
          {(isAztec
            ? [
                { k: 'Capital City', v: 'Tenochtitlan (~250K)', c: '#F4C430' },
                { k: 'Imperial Core', v: '38 Tribute Provinces', c: '#FF7B39' },
                { k: 'Triple Alliance', v: 'Mexica·Texcoco·Tlacopan', c: '#5CE1E6' },
                { k: 'Engineering', v: 'Chinampas & Aqueducts', c: '#34D399' },
              ]
            : isInca
            ? [
                { k: 'Capital City', v: 'Cusco (11,150 ft)', c: '#5CE1E6' },
                { k: 'Population', v: '~10–12 Million', c: '#F4C430' },
                { k: 'Highway System', v: '40,000 km Qhapaq Ñan', c: '#8AC926' },
                { k: 'Economy', v: 'Zero Money · Mit’a & Quipu', c: '#C084FC' },
              ]
            : [
                { k: 'Ecological Shock', v: '80–90% Pop. Loss', c: '#FF453A' },
                { k: 'Global Silver', v: '~60% from Potosí', c: '#F4C430' },
                { k: 'Ocean Engine', v: 'Trade Winds & Gyres', c: '#5CE1E6' },
                { k: 'Pacific Link', v: 'Acapulco ➔ Manila', c: '#34D399' },
              ]
          ).map((m) => (
            <div key={m.k} className="min-w-0">
              <p className="font-mono text-[8.5px] uppercase tracking-wider text-white/50">
                {m.k}
              </p>
              <p
                className="mt-0.5 truncate font-mono text-[10.5px] font-bold"
                style={{ color: m.c }}
              >
                {m.v}
              </p>
            </div>
          ))}
        </div>

        {/* ===================================================================
            AZTEC EMPIRE MUSEUM EXHIBIT
            =================================================================== */}
        {isAztec && (
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-white/5 p-1 font-mono text-[9.5px] font-bold uppercase">
              {(
                [
                  ['chinampa', '1. Chinampas'],
                  ['tribute', '2. Tribute Web'],
                  ['calendar', '3. 52-Yr Calendar'],
                  ['artifacts', '4. Artifacts'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAztecTab(id)}
                  className={`cursor-pointer rounded-lg py-1.5 transition ${
                    aztecTab === id
                      ? 'bg-[#F4C430]/20 text-[#F4C430] ring-1 ring-[#F4C430]/45'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {aztecTab === 'chinampa' && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="md:col-span-7">
                  <EmpirePhysicsCanvas mode="aztec-chinampa" />
                </div>
                <div className="space-y-2 text-[11px] leading-relaxed text-[#E8DFCA]/90 md:col-span-5">
                  <p>
                    <strong className="text-[#34D399]">Chinampa Engineering:</strong>{' '}
                    Mexica engineers wove reed fences into shallow Lake Texcoco,
                    packed them with nutrient-rich lake mud, and planted{' '}
                    <em>ahuejote</em> willows whose deep roots locked the islands
                    in place.
                  </p>
                  <p>
                    <strong className="text-[#F4C430]">4–7 Harvests a Year:</strong>{' '}
                    Constant capillary moisture fed maize, beans, squash,
                    amaranth, and chiles year-round—supporting ~250,000 people on
                    an island city larger than Paris or London in 1519.
                  </p>
                  <p className="text-[10px] text-[#5CE1E6]">
                    <strong>Nezahualcóyotl Dike:</strong> A 16-km stone-and-wood
                    floodwall separated freshwater canals from salty eastern Lake
                    Texcoco.
                  </p>
                </div>
              </div>
            )}

            {aztecTab === 'tribute' && (() => {
              const activeRegion =
                AZTEC_TRIBUTE_REGIONS.find((r) => r.id === selectedTributeId) ??
                AZTEC_TRIBUTE_REGIONS[0];
              return (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                  {/* Interactive Mesoamerican Tribute Web Map */}
                  <div className="rounded-xl border border-white/10 bg-[#050C18] p-2.5 md:col-span-7">
                    <div className="mb-1.5 flex items-center justify-between">
                      <p className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#F4C430]">
                        Interactive Tribute Web Map · 38 Provinces
                      </p>
                      <span className="font-mono text-[8.5px] text-white/50">
                        Click or hover a region
                      </span>
                    </div>

                    <svg
                      viewBox="0 0 380 235"
                      className="h-auto w-full rounded-lg border border-white/10 bg-[#071526]"
                      role="img"
                      aria-label="Interactive Map of the Aztec Triple Alliance Tribute Web converging on Tenochtitlan"
                    >
                      {/* Stylized Mesoamerican Landmass (Central & Southern Mexico) */}
                      <path
                        d="M 48,14 L 185,18 L 214,52 L 246,84 L 284,122 L 326,138 L 368,128 L 378,162 L 364,226 L 318,214 L 258,196 L 194,192 L 138,176 L 86,144 L 46,102 L 22,52 Z"
                        fill="#14231D"
                        stroke="#3A5444"
                        strokeWidth="1.2"
                      />

                      {/* Ocean Labels */}
                      <text x="292" y="54" fill="#5CE1E6" opacity="0.48" fontSize="8.5" fontFamily="monospace" letterSpacing="1.2">
                        GULF OF MEXICO
                      </text>
                      <text x="58" y="212" fill="#5CE1E6" opacity="0.48" fontSize="8.5" fontFamily="monospace" letterSpacing="1.2">
                        PACIFIC OCEAN
                      </text>

                      {/* Approximate Aztec Triple Alliance Imperial Extent */}
                      <path
                        d="M 116,74 L 212,62 L 268,94 L 292,150 L 266,192 L 178,192 L 122,162 L 106,118 Z"
                        fill="#F4C430"
                        fillOpacity="0.09"
                        stroke="#F4C430"
                        strokeOpacity="0.45"
                        strokeWidth="1.2"
                        strokeDasharray="4 3"
                      />
                      {/* Soconusco Exclave Polygon */}
                      <ellipse
                        cx="342"
                        cy="204"
                        rx="22"
                        ry="13"
                        fill="#34D399"
                        fillOpacity="0.14"
                        stroke="#34D399"
                        strokeOpacity="0.55"
                        strokeWidth="1"
                        strokeDasharray="3 2"
                      />

                      {/* Tribute Flow Arcs Converging on Tenochtitlan */}
                      {AZTEC_TRIBUTE_REGIONS.map((reg) => {
                        const isSel = reg.id === activeRegion.id;
                        if (reg.isIndependent) return null;
                        return (
                          <path
                            key={`arc-${reg.id}`}
                            d={`M ${reg.x},${reg.y} Q ${reg.ctrlX},${reg.ctrlY} ${TENOCHTITLAN_POS.x},${TENOCHTITLAN_POS.y}`}
                            fill="none"
                            stroke={reg.color}
                            strokeWidth={isSel ? 2.8 : 1.5}
                            strokeOpacity={isSel ? 0.98 : 0.48}
                            strokeDasharray={isSel ? '5 3' : '3 3'}
                          />
                        );
                      })}

                      {/* Tenochtitlan / Lake Texcoco Imperial Hub */}
                      <circle
                        cx={TENOCHTITLAN_POS.x}
                        cy={TENOCHTITLAN_POS.y}
                        r="11"
                        fill="#F4C430"
                        fillOpacity="0.22"
                      />
                      <circle
                        cx={TENOCHTITLAN_POS.x}
                        cy={TENOCHTITLAN_POS.y}
                        r="5.5"
                        fill="#F4C430"
                        stroke="#050C18"
                        strokeWidth="1.5"
                      />
                      <text
                        x={TENOCHTITLAN_POS.x}
                        y={TENOCHTITLAN_POS.y - 14}
                        textAnchor="middle"
                        fill="#FFF8E1"
                        fontSize="9"
                        fontWeight="bold"
                        fontFamily="serif"
                      >
                        ★ TENOCHTITLAN
                      </text>

                      {/* Clickable / Hoverable Regional Tribute Nodes */}
                      {AZTEC_TRIBUTE_REGIONS.map((reg) => {
                        const isSel = reg.id === activeRegion.id;
                        return (
                          <g
                            key={reg.id}
                            className="cursor-pointer"
                            onMouseEnter={() => setSelectedTributeId(reg.id)}
                            onClick={() => setSelectedTributeId(reg.id)}
                          >
                            {isSel && (
                              <circle
                                cx={reg.x}
                                cy={reg.y}
                                r={reg.isIndependent ? 12 : 11}
                                fill={reg.color}
                                fillOpacity="0.22"
                              />
                            )}
                            <circle
                              cx={reg.x}
                              cy={reg.y}
                              r={isSel ? 6.5 : 5}
                              fill={reg.isIndependent ? '#071526' : reg.color}
                              stroke={reg.isIndependent ? '#FF453A' : '#050C18'}
                              strokeWidth={reg.isIndependent ? 2 : 1.4}
                              strokeDasharray={reg.isIndependent ? '2 1.5' : undefined}
                            />
                            <text
                              x={reg.x + (reg.labelDx ?? 0)}
                              y={reg.y + (reg.labelDy ?? -10)}
                              textAnchor={reg.labelAnchor ?? 'middle'}
                              fill={isSel ? '#FFFFFF' : '#E8DFCA'}
                              fontSize="8.5"
                              fontWeight={isSel ? 'bold' : 'normal'}
                              fontFamily="monospace"
                            >
                              {reg.sublabel}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Live Selected Region Codex Mendoza Plaque */}
                  <div className="space-y-2 text-[11px] leading-relaxed text-[#E8DFCA]/90 md:col-span-5">
                    <div
                      className="rounded-xl border bg-black/40 p-2.5"
                      style={{ borderColor: `${activeRegion.color}66` }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className="font-mono text-[9.5px] font-bold uppercase"
                          style={{ color: activeRegion.color }}
                        >
                          {activeRegion.isIndependent
                            ? '🛡️ Independent Enclave'
                            : '📦 Codex Mendoza Tribute'}
                        </p>
                        <span className="font-mono text-[9px] text-white/55">
                          {activeRegion.distanceKm}
                        </span>
                      </div>
                      <p className="mt-0.5 font-serif text-sm font-bold text-white">
                        {activeRegion.name}
                      </p>
                      <p className="mt-1 font-medium text-white/95">
                        {activeRegion.goods}
                      </p>
                      <p
                        className="mt-0.5 font-mono text-[10px] font-bold"
                        style={{ color: activeRegion.color }}
                      >
                        {activeRegion.annualQty}
                      </p>
                      <p className="mt-1.5 text-[10.5px] leading-snug text-[#E8DFCA]/85">
                        {activeRegion.note}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#F4C430]/30 bg-[#F4C430]/10 p-2.5">
                      <p className="font-mono text-[9.5px] font-bold uppercase text-[#F4C430]">
                        Triple Alliance Split (1428)
                      </p>
                      <p className="mt-1 text-[10.5px]">
                        <strong>Tenochtitlan (40%)</strong> ·{' '}
                        <strong>Texcoco (40%)</strong> ·{' '}
                        <strong>Tlacopan (20%)</strong> shared tribute from 38
                        conquered provinces—all carried on foot by{' '}
                        <em>tameme</em> porters without wheeled carts or draft
                        animals.
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}

            {aztecTab === 'calendar' && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="md:col-span-7">
                  <EmpirePhysicsCanvas mode="aztec-calendar" />
                </div>
                <div className="space-y-2 text-[11px] leading-relaxed text-[#E8DFCA]/90 md:col-span-5">
                  <p>
                    <strong className="text-[#F4C430]">260-Day Sacred Count:</strong>{' '}
                    The <em>Tōnalpōhualli</em> combined 13 numbers with 20 day
                    signs (Jaguar, Eagle, Reed, Flint) for ritual &amp; naming.
                  </p>
                  <p>
                    <strong className="text-[#5CE1E6]">365-Day Solar Year:</strong>{' '}
                    The <em>Xiuhpōhualli</em> tracked 18 agricultural months of
                    20 days + 5 unlucky <em>nemontemi</em> days.
                  </p>
                  <p>
                    <strong className="text-[#FF7B39]">52-Year Calendar Round:</strong>{' '}
                    Like two meshing gears, any exact date pairing repeated once
                    every 52 years (18,980 days), celebrated with the{' '}
                    <strong>New Fire Ceremony</strong>.
                  </p>
                </div>
              </div>
            )}

            {aztecTab === 'artifacts' && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {AZTEC_ARTIFACTS.map((art) => (
                  <button
                    key={art.title}
                    type="button"
                    onClick={() => setLightboxArtifact(art)}
                    className="group cursor-pointer overflow-hidden rounded-xl border border-white/15 bg-black/40 text-left transition hover:border-[#F4C430]/70"
                  >
                    <ArchivalImageFrame
                      src={art.url}
                      alt={art.title}
                      className="h-28 w-full"
                      imgClassName="group-hover:scale-[1.04]"
                    />
                    <div className="p-2">
                      <p className="font-mono text-[8.5px] font-bold uppercase text-[#F4C430]">
                        {art.date}
                      </p>
                      <p className="mt-0.5 truncate font-serif text-[10.5px] font-bold text-white">
                        {art.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[9.5px] leading-snug text-[#E8DFCA]/75">
                        {art.caption}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            INCA EMPIRE (TAWANTINSUYU) MUSEUM EXHIBIT
            =================================================================== */}
        {isInca && (
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-white/5 p-1 font-mono text-[9.5px] font-bold uppercase">
              {(
                [
                  ['vertical', '1. Vertical Andes'],
                  ['quipu', '2. Quipu Computer'],
                  ['masonry', '3. Seismic Stone'],
                  ['artifacts', '4. Suyus & Plates'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setIncaTab(id)}
                  className={`cursor-pointer rounded-lg py-1.5 transition ${
                    incaTab === id
                      ? 'bg-[#5CE1E6]/20 text-[#5CE1E6] ring-1 ring-[#5CE1E6]/45'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {incaTab === 'vertical' && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="space-y-1.5 md:col-span-7">
                  <EmpirePhysicsCanvas mode="inca-vertical" altitudeFt={altitudeFt} />
                  <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1">
                    <span className="shrink-0 font-mono text-[9px] font-bold uppercase text-[#5CE1E6]">
                      Elevation: {altitudeFt.toLocaleString()} ft
                    </span>
                    <input
                      type="range"
                      min={500}
                      max={15800}
                      step={250}
                      value={altitudeFt}
                      onChange={(e) => setAltitudeFt(Number(e.target.value))}
                      className="h-1 flex-1 cursor-pointer accent-[#5CE1E6]"
                    />
                  </div>
                </div>
                <div className="space-y-2 text-[11px] leading-relaxed text-[#E8DFCA]/90 md:col-span-5">
                  <p>
                    <strong className="text-[#5CE1E6]">Vertical Archipelago:</strong>{' '}
                    Instead of relying on one climate, Andean <em>ayllus</em>{' '}
                    farmed stacked elevation zones—trading coastal cotton &amp;
                    fish, valley maize, highland potatoes, and puna alpaca wool.
                  </p>
                  <p>
                    <strong className="text-[#F4C430]">Freeze-Dried Chuño:</strong>{' '}
                    Night frosts and intense Andean sun freeze-dried potatoes into
                    <em> chuño</em> that stored for 10+ years inside thousands of
                    hillside <strong>Qullqa</strong> state granaries.
                  </p>
                </div>
              </div>
            )}

            {incaTab === 'quipu' && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                {/* Interactive Base-10 Knotted Cord Visualizer */}
                <div className="rounded-xl border border-white/10 bg-[#050A14] p-3 md:col-span-7">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[9.5px] font-bold uppercase text-[#C084FC]">
                      Interactive Base-10 Quipu Encoder
                    </span>
                    <span className="rounded bg-[#C084FC]/20 px-2 py-0.5 font-mono text-xs font-extrabold text-[#C084FC]">
                      {quipuValue.toLocaleString()}
                    </span>
                  </div>

                  {/* Visual Hanging Quipu Cord */}
                  <div className="mt-2.5 flex items-center justify-around rounded-lg border border-white/10 bg-white/[0.02] py-3">
                    {[
                      { label: '1,000s', digit: d1000, col: '#F4C430' },
                      { label: '100s', digit: d100, col: '#5CE1E6' },
                      { label: '10s', digit: d10, col: '#8AC926' },
                      { label: '1s (Long)', digit: d1, col: '#FF7B39' },
                    ].map((tier) => (
                      <div key={tier.label} className="flex flex-col items-center">
                        <span className="font-mono text-[8.5px] uppercase text-white/55">
                          {tier.label}
                        </span>
                        <div className="relative my-1.5 flex h-20 w-8 flex-col items-center justify-center">
                          <span className="absolute inset-y-0 w-[2px] bg-[#D4AF37]/50" />
                          {tier.digit === 0 ? (
                            <span className="relative z-[1] rounded bg-black/75 px-1 font-mono text-[8px] text-white/45">
                              0 (Gap)
                            </span>
                          ) : (
                            <div className="relative z-[1] flex flex-col gap-0.5">
                              {Array.from({ length: tier.digit }).map((_, i) => (
                                <span
                                  key={i}
                                  className="h-1.5 w-3.5 rounded-full border border-black/40 shadow"
                                  style={{ backgroundColor: tier.col }}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                        <span
                          className="font-mono text-xs font-extrabold"
                          style={{ color: tier.col }}
                        >
                          {tier.digit}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Interactive Slider & Historical Presets */}
                  <input
                    type="range"
                    min={0}
                    max={9999}
                    value={quipuValue}
                    onChange={(e) => setQuipuValue(Number(e.target.value))}
                    className="mt-2.5 h-1.5 w-full cursor-pointer accent-[#C084FC]"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[
                      { label: 'Census: 1,428', val: 1428 },
                      { label: 'Qullqa Maize: 3,650', val: 3650 },
                      { label: 'Ransom Gold: 6,087 kg', val: 6087 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setQuipuValue(p.val)}
                        className="cursor-pointer rounded-md border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[9px] text-white/85 hover:bg-white/15"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 text-[11px] leading-relaxed text-[#E8DFCA]/90 md:col-span-5">
                  <p>
                    <strong className="text-[#C084FC]">Zero Writing, Full Data:</strong>{' '}
                    Without alphabetic script or currency, Inca{' '}
                    <em>quipucamayocs</em> (knot-keepers) ran an empire of 10–12
                    million using base-10 positional knots—including{' '}
                    <strong>empty space for zero</strong>.
                  </p>
                  <p>
                    <strong className="text-[#F4C430]">Color &amp; Spin Encoding:</strong>{' '}
                    Cord color, ply direction, and knot type recorded population
                    censuses, llama herds, <em>mit’a</em> labor taxes, and military
                    stores across 4,000 km.
                  </p>
                </div>
              </div>
            )}

            {incaTab === 'masonry' && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="space-y-1.5 md:col-span-7">
                  <EmpirePhysicsCanvas mode="inca-masonry" quakeTick={quakeTick} />
                  <button
                    type="button"
                    onClick={() => setQuakeTick((t) => t + 1)}
                    className="w-full cursor-pointer rounded-lg border border-[#F4C430]/50 bg-[#F4C430]/15 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F4C430] transition hover:bg-[#F4C430]/25"
                  >
                    🌋 Trigger Andean Earthquake Shake Test
                  </button>
                </div>
                <div className="space-y-2 text-[11px] leading-relaxed text-[#E8DFCA]/90 md:col-span-5">
                  <p>
                    <strong className="text-[#34D399]">Dry-Stone Ashlar:</strong>{' '}
                    Inca masons shaped multi-angled granite and limestone blocks
                    so tightly without mortar that during earthquakes the stones
                    dance slightly and lock back together intact.
                  </p>
                  <p>
                    <strong className="text-[#5CE1E6]">1650 Cusco Earthquake:</strong>{' '}
                    Spanish colonial churches built with mortar collapsed across
                    Cusco—while the Inca Coricancha foundation underneath stood
                    unscathed.
                  </p>
                </div>
              </div>
            )}

            {incaTab === 'artifacts' && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {INCA_ARTIFACTS.map((art) => (
                  <button
                    key={art.title}
                    type="button"
                    onClick={() => setLightboxArtifact(art)}
                    className="group cursor-pointer overflow-hidden rounded-xl border border-white/15 bg-black/40 text-left transition hover:border-[#5CE1E6]/70"
                  >
                    <ArchivalImageFrame
                      src={art.url}
                      alt={art.title}
                      className="h-28 w-full"
                      imgClassName="group-hover:scale-[1.04]"
                    />
                    <div className="p-2">
                      <p className="font-mono text-[8.5px] font-bold uppercase text-[#5CE1E6]">
                        {art.date}
                      </p>
                      <p className="mt-0.5 truncate font-serif text-[10.5px] font-bold text-white">
                        {art.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[9.5px] leading-snug text-[#E8DFCA]/75">
                        {art.caption}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            GLOBAL SYSTEMS EXHIBIT (COLUMBIAN EXCHANGE + SILVER CHAIN + WIND GYRES)
            =================================================================== */}
        {isSystems && (
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-white/5 p-1 font-mono text-[9.5px] font-bold uppercase">
                <button
                  type="button"
                  onClick={() => setSystemsTab('exchange')}
                  className={`cursor-pointer rounded-lg py-1.5 transition ${
                    systemsTab === 'exchange'
                      ? 'bg-[#34D399]/20 text-[#34D399] ring-1 ring-[#34D399]/45'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  1. Columbian Exchange
                </button>
                <button
                  type="button"
                  onClick={() => setSystemsTab('silver')}
                  className={`cursor-pointer rounded-lg py-1.5 transition ${
                    systemsTab === 'silver'
                      ? 'bg-[#F4C430]/20 text-[#F4C430] ring-1 ring-[#F4C430]/45'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  2. Global Silver Chain
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleWindGyres}
                className={`cursor-pointer rounded-xl border px-3 py-1.5 font-mono text-[9.5px] font-bold uppercase tracking-wider transition ${
                  showWindGyres
                    ? 'border-[#5CE1E6] bg-[#5CE1E6]/25 text-[#5CE1E6]'
                    : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/15 hover:text-white'
                }`}
                title="Show or hide Atlantic & Pacific Trade Winds and Ocean Gyres on the 3D globe"
              >
                🌬️ 3D Wind Gyres: {showWindGyres ? 'ON' : 'OFF'}
              </button>
            </div>

            {systemsTab === 'exchange' && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-[#34D399]/30 bg-[#34D399]/[0.06] p-3">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#34D399]">
                    🌎 Americas ➔ Afro-Eurasia
                  </p>
                  {COLUMBIAN_EXCHANGE_DATA.americasToOldWorld.map((row) => (
                    <div
                      key={row.item}
                      className="rounded-lg border border-white/10 bg-black/35 p-2"
                    >
                      <p className="font-serif text-[11.5px] font-bold text-white">
                        {row.item}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-snug text-[#E8DFCA]/80">
                        {row.impact}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 rounded-xl border border-[#FF453A]/30 bg-[#FF453A]/[0.06] p-3">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF6B6B]">
                    🌍 Afro-Eurasia ➔ Americas
                  </p>
                  {COLUMBIAN_EXCHANGE_DATA.oldWorldToAmericas.map((row) => (
                    <div
                      key={row.item}
                      className="rounded-lg border border-white/10 bg-black/35 p-2"
                    >
                      <p className="font-serif text-[11.5px] font-bold text-white">
                        {row.item}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-snug text-[#E8DFCA]/80">
                        {row.impact}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {systemsTab === 'silver' && (
              <div className="space-y-2.5">
                <p className="text-[11px] leading-relaxed text-[#E8DFCA]/85">
                  The first truly global economy ran on Andean silver. Because{' '}
                  <strong className="text-[#F4C430]">Ming China</strong> required
                  taxes to be paid in silver (the Single Whip Law), Spanish{' '}
                  <em>pieces of eight</em> minted from Potosí ore circulated
                  simultaneously in Madrid, Amsterdam, Manila, and Canton.
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {GLOBAL_SILVER_CHAIN.map((node) => (
                    <div
                      key={node.step}
                      className="rounded-xl border bg-black/40 p-2.5"
                      style={{ borderColor: `${node.color}55` }}
                    >
                      <p
                        className="font-mono text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: node.color }}
                      >
                        {node.step}
                      </p>
                      <p className="mt-1 text-[10.5px] leading-snug text-[#E8DFCA]/85">
                        {node.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Full-Screen Museum Artifact Lightbox */}
      {lightboxArtifact && (
        <div
          onClick={() => setLightboxArtifact(null)}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[88vh] max-w-4xl overflow-hidden rounded-2xl border border-white/20 bg-[#080E1A] p-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxArtifact(null)}
              className="absolute top-3 right-3 cursor-pointer rounded-full border border-white/20 bg-black/70 px-2.5 py-1 font-mono text-xs font-bold text-white hover:bg-white/20"
            >
              ✕
            </button>
            <img
              src={lightboxArtifact.highResUrl}
              alt={lightboxArtifact.title}
              className="mx-auto max-h-[72vh] rounded-xl object-contain"
            />
            <div className="mt-3 text-center">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#F4C430]">
                {lightboxArtifact.date}
              </p>
              <p className="mt-0.5 font-serif text-base font-bold text-white">
                {lightboxArtifact.title}
              </p>
              <p className="mt-0.5 text-xs text-[#E8DFCA]/80">
                {lightboxArtifact.caption}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
