import React, { useState } from 'react';
import {
  CaravelPhysicsCanvas,
  CaravelPhysicsMode,
} from './CaravelPhysicsCanvas';
import { useDraggableWindow } from '../hooks/useDraggableWindow';

interface CaravelSailsGuideProps {
  isDrawerCollapsed?: boolean;
}

const CARAVEL_SPECS = [
  { label: 'Length', value: '20–25 m (65–82 ft)', color: '#F4C430' },
  { label: 'Displacement', value: '50–100 Tons', color: '#5CE1E6' },
  { label: 'Sail Rig', value: '2–3 Lateen Masts', color: '#34D399' },
  { label: 'Shallow Draft', value: '~1.8–2.1 m (Rivers)', color: '#FF7B39' },
  { label: 'Crew & Speed', value: '20–30 · 4–8 Knots', color: '#C084FC' },
];

export const CaravelSailsGuide: React.FC<CaravelSailsGuideProps> = ({
  isDrawerCollapsed = false,
}) => {
  const [activeTab, setActiveTab] = useState<CaravelPhysicsMode>('lift');
  const [windAngleDeg, setWindAngleDeg] = useState(52);
  const [isHidden, setIsHidden] = useState(false);
  const {
    panelStyle,
    dragHandleProps,
    isDragging,
    hasMoved,
    resetPosition,
  } = useDraggableWindow();

  if (isHidden) {
    return (
      <button
        type="button"
        onClick={() => setIsHidden(false)}
        className={`pointer-events-auto fixed top-[7rem] z-20 cursor-pointer rounded-xl border border-[#F4C430]/50 bg-[#070D19]/92 px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F4C430] shadow-xl backdrop-blur-xl transition hover:bg-[#F4C430]/20 ${
          isDrawerCollapsed ? 'left-1/2 -translate-x-1/2' : 'left-[30rem]'
        }`}
      >
        ⛵ Show Caravel &amp; Sails Physics Page
      </button>
    );
  }

  return (
    <div
      data-draggable-panel
      style={panelStyle}
      className={`pointer-events-auto fixed top-[7rem] z-20 hidden max-h-[calc(100dvh-var(--timeline-height,13rem)-8.5rem)] overflow-y-auto rounded-2xl border border-[#F4C430]/35 bg-[#070D19]/92 p-4 text-left shadow-2xl backdrop-blur-xl xl:block ${
        isDragging ? 'transition-none' : 'transition-all'
      } ${
        isDrawerCollapsed
          ? 'left-1/2 w-[min(640px,calc(100vw-47rem))] -translate-x-1/2'
          : 'left-[30rem] right-[375px] max-w-[615px]'
      }`}
    >
      {/* Draggable Header */}
      <div
        {...dragHandleProps}
        className={`flex items-start justify-between gap-3 select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div>
          <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#F4C430]">
            <span className="mr-1.5 text-white/50">⋮⋮</span>
            Ship Science &amp; Iberian Engineering · c. 1400–1450
          </p>
          <h3 className="mt-0.5 font-serif text-sm font-bold text-white xl:text-base">
            The Iberian Caravel &amp; How Triangular Lateen Sails Sail Upwind
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {hasMoved && (
            <button
              type="button"
              onClick={resetPosition}
              className="cursor-pointer rounded-lg border border-white/15 bg-white/10 px-2 py-1 font-mono text-[9px] font-semibold uppercase text-[#F4C430] hover:bg-white/20"
            >
              ↺ Dock
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsHidden(true)}
            className="shrink-0 cursor-pointer rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-white/85 transition hover:bg-white/20"
          >
            Hide Guide
          </button>
        </div>
      </div>

      {/* Caravel Ship Facts Spec Strip */}
      <div className="mt-2.5 grid grid-cols-5 gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-2">
        {CARAVEL_SPECS.map((s) => (
          <div key={s.label} className="min-w-0">
            <p className="font-mono text-[8.5px] uppercase tracking-wider text-white/50">
              {s.label}
            </p>
            <p
              className="mt-0.5 truncate font-mono text-[10px] font-bold"
              style={{ color: s.color }}
            >
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Interactive 3-Part Physics Tabs */}
      <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-white/5 p-1">
        <button
          type="button"
          onClick={() => setActiveTab('lift')}
          className={`cursor-pointer rounded-lg py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
            activeTab === 'lift'
              ? 'bg-[#F4C430]/20 text-[#F4C430] ring-1 ring-[#F4C430]/45'
              : 'text-white/60 hover:text-white'
          }`}
        >
          1. Wing Lift &amp; Force
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('keel')}
          className={`cursor-pointer rounded-lg py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
            activeTab === 'keel'
              ? 'bg-[#5CE1E6]/20 text-[#5CE1E6] ring-1 ring-[#5CE1E6]/45'
              : 'text-white/60 hover:text-white'
          }`}
        >
          2. Keel Resistance
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('tacking')}
          className={`cursor-pointer rounded-lg py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
            activeTab === 'tacking'
              ? 'bg-[#34D399]/20 text-[#34D399] ring-1 ring-[#34D399]/45'
              : 'text-white/60 hover:text-white'
          }`}
        >
          3. Zigzag Tacking
        </button>
      </div>

      {/* Interactive 60fps Canvas Physics Simulation + Structured Breakdown */}
      <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-12">
        {/* Left: High-Effort 60fps Fluid & Sailing Physics Canvas */}
        <div className="flex flex-col gap-1.5 xl:col-span-7">
          <CaravelPhysicsCanvas mode={activeTab} windAngleDeg={windAngleDeg} />
          {activeTab === 'lift' && (
            <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1">
              <span className="shrink-0 font-mono text-[9px] font-bold uppercase tracking-wider text-[#5CE1E6]">
                Wind Angle: {windAngleDeg}°
              </span>
              <input
                type="range"
                min={30}
                max={90}
                step={1}
                value={windAngleDeg}
                onChange={(e) => setWindAngleDeg(Number(e.target.value))}
                className="h-1 min-w-0 flex-1 cursor-pointer accent-[#F4C430]"
                aria-label="Adjust apparent wind angle"
              />
              <span
                className={`shrink-0 font-mono text-[8.5px] font-bold uppercase ${
                  windAngleDeg < 42 ? 'text-[#FF3B30]' : 'text-[#34D399]'
                }`}
              >
                {windAngleDeg < 42 ? 'Luffing!' : 'Optimal Lift'}
              </span>
            </div>
          )}
        </div>

        {/* Right: Structured Explanation matching the user's physics notes */}
        <div className="space-y-2 text-[11px] leading-relaxed text-[#E8DFCA]/90 xl:col-span-5">
          {activeTab === 'lift' && (
            <>
              <p>
                <strong className="text-[#F4C430]">Wing-like airflow:</strong>{' '}
                Unlike a square sail pushed mainly downwind, a triangular{' '}
                <em>lateen</em> sail trims closely along the centerline so air
                flows smoothly over both sides.
              </p>
              <p>
                <strong className="text-[#5CE1E6]">Pressure difference (lift):</strong>{' '}
                Faster airflow over the curved leeward face drops pressure below
                the windward face, creating an angled pulling force (lift).
              </p>
              <p>
                <strong className="text-[#34D399]">Force split:</strong> That
                angled lift splits into a <strong>forward driving push</strong>{' '}
                and a <strong>sideways heeling push</strong>—combining driving
                and heeling forces against hull resistance (
                <a
                  href="https://web.mit.edu/2.972/www/reports/sail_boat/sail_boat.html"
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-[#F4C430]/60 hover:text-white"
                >
                  MIT Sailboat Aerodynamics
                </a>
                ).
              </p>
            </>
          )}

          {activeTab === 'keel' && (
            <>
              <p>
                <strong className="text-[#5CE1E6]">Underwater resistance:</strong>{' '}
                A keel (or centerboard / deep hull spine) extends beneath the
                caravel and pushes strongly against water trying to slide
                sideways.
              </p>
              <p>
                <strong className="text-[#34D399]">Force redirection:</strong>{' '}
                Because water resists sideways slip far more than forward
                motion, the sideways leeway force is counteracted while the
                forward component drives the ship ahead (
                <a
                  href="https://oceanrelicstudio.com/blogs/maritime-library/how-do-sailboats-sail-against-the-wind-the-science-of-upwind-sailing"
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-[#5CE1E6]/60 hover:text-white"
                >
                  Ocean Relic Studio
                </a>
                ).
              </p>
              <p className="text-[10px] text-white/65">
                <strong>Historical note:</strong> Caravels combined a shallow
                ~2 m draft (to explore uncharted rivers and shoals) with enough
                keel grip to beat upwind along West Africa and the Caribbean.
              </p>
            </>
          )}

          {activeTab === 'tacking' && (
            <>
              <p>
                <strong className="text-[#FF6B6B]">No-sail zone:</strong> No
                sailing ship can point directly into a headwind (roughly within{' '}
                <strong>±45°</strong> of dead ahead, depending on rig).
              </p>
              <p>
                <strong className="text-[#34D399]">Alternating tacks:</strong>{' '}
                Crews steer close-hauled at an angle into the wind on one tack,
                swing the bow through the wind, and angle back in a{' '}
                <strong>zigzag</strong> until reaching an upwind port.
              </p>
              <p className="text-[10px] text-white/65">
                <strong>Why it changed history:</strong> Medieval square-rigged
                cogs couldn’t return north against the Canary trade winds.
                Lateen caravels unlocked the West African coast, the{' '}
                <em>Volta do Mar</em>, and Atlantic crossings (Columbus’s{' '}
                <em>Niña</em> &amp; <em>Pinta</em>).
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
