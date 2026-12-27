import React, { useEffect, useRef } from 'react';
import { useDraggableWindow } from '../hooks/useDraggableWindow';

interface MiniGlobeInsetProps {
  lng: number;
  lat: number;
  zoom: number;
  accentColor: string;
  regionLabel: string;
  onRecenter: () => void;
  /** The campaign stage card is open above, which leaves no room for the inset on short or narrow screens */
  isBelowStageCard?: boolean;
}

/** Simplified continental outlines [lng, lat] for lightweight orthographic rendering */
const CONTINENTS: [number, number][][] = [
  // North & Central America
  [
    [-165, 62], [-140, 68], [-115, 69], [-85, 63], [-60, 52],
    [-68, 44], [-80, 32], [-82, 25], [-97, 26], [-96, 19],
    [-87, 21], [-83, 10], [-78, 8], [-85, 11], [-105, 20],
    [-115, 32], [-125, 48], [-150, 60], [-165, 62],
  ],
  // South America
  [
    [-78, 9], [-62, 10], [-50, 1], [-35, -6], [-39, -18],
    [-53, -34], [-66, -44], [-68, -55], [-74, -52], [-71, -30],
    [-81, -5], [-78, 9],
  ],
  // Europe & Iberia
  [
    [-9, 37], [-9, 43], [-2, 43], [3, 43], [14, 41],
    [24, 38], [29, 41], [40, 46], [30, 60], [18, 69],
    [5, 61], [-5, 50], [-9, 37],
  ],
  // Africa
  [
    [-17, 15], [-6, 35], [10, 37], [32, 31], [43, 12],
    [51, 11], [40, -10], [32, -26], [19, -35], [12, -16],
    [9, 4], [-8, 5], [-17, 15],
  ],
  // Asia & Philippines (generalized)
  [
    [35, 36], [58, 25], [73, 20], [80, 8], [98, 16],
    [108, 12], [121, 24], [122, 38], [140, 44], [140, 65],
    [100, 72], [60, 68], [40, 46], [35, 36],
  ],
];

const DEG2RAD = Math.PI / 180;

function normalizeLng(lng: number): number {
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}

function projectOrtho(
  lon: number,
  lat: number,
  centerLon: number,
  centerLat: number,
  radius: number,
  cx: number,
  cy: number
): { x: number; y: number; visible: boolean } {
  const phi = lat * DEG2RAD;
  const lam = lon * DEG2RAD;
  const phi0 = centerLat * DEG2RAD;
  const lam0 = centerLon * DEG2RAD;

  const cosC =
    Math.sin(phi0) * Math.sin(phi) +
    Math.cos(phi0) * Math.cos(phi) * Math.cos(lam - lam0);

  const x = cx + radius * Math.cos(phi) * Math.sin(lam - lam0);
  const y =
    cy -
    radius *
      (Math.cos(phi0) * Math.sin(phi) -
        Math.sin(phi0) * Math.cos(phi) * Math.cos(lam - lam0));

  return { x, y, visible: cosC >= 0 };
}

export const MiniGlobeInset: React.FC<MiniGlobeInsetProps> = ({
  lng,
  lat,
  zoom,
  accentColor,
  regionLabel,
  onRecenter,
  isBelowStageCard = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isVisible = zoom >= 4.5;
  const normLng = normalizeLng(lng);
  const { panelStyle, dragHandleProps, isDragging } = useDraggableWindow();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const size = 124;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const r = 49;

    ctx.clearRect(0, 0, size, size);

    // 1. Translucent Sphere Base + Atmospheric Rim Glow
    const sphereGrad = ctx.createRadialGradient(
      cx - r * 0.3,
      cy - r * 0.3,
      r * 0.1,
      cx,
      cy,
      r
    );
    sphereGrad.addColorStop(0, 'rgba(30, 44, 72, 0.72)');
    sphereGrad.addColorStop(0.75, 'rgba(11, 16, 27, 0.88)');
    sphereGrad.addColorStop(1, `${accentColor}44`);

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = sphereGrad;
    ctx.fill();

    // Clip to sphere interior
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // 2. Subtle Lat/Lng Graticule Lines
    ctx.strokeStyle = 'rgba(232, 223, 202, 0.12)';
    ctx.lineWidth = 0.6;

    for (let gLat = -60; gLat <= 60; gLat += 30) {
      ctx.beginPath();
      let started = false;
      for (let gLon = -180; gLon <= 180; gLon += 6) {
        const p = projectOrtho(gLon, gLat, normLng, lat, r, cx, cy);
        if (p.visible) {
          if (!started) {
            ctx.moveTo(p.x, p.y);
            started = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        } else {
          started = false;
        }
      }
      ctx.stroke();
    }

    for (let gLon = -180; gLon < 180; gLon += 30) {
      ctx.beginPath();
      let started = false;
      for (let gLat = -84; gLat <= 84; gLat += 6) {
        const p = projectOrtho(gLon, gLat, normLng, lat, r, cx, cy);
        if (p.visible) {
          if (!started) {
            ctx.moveTo(p.x, p.y);
            started = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        } else {
          started = false;
        }
      }
      ctx.stroke();
    }

    // 3. Simplified Continents
    ctx.fillStyle = 'rgba(232, 223, 202, 0.2)';
    ctx.strokeStyle = 'rgba(232, 223, 202, 0.38)';
    ctx.lineWidth = 0.75;

    CONTINENTS.forEach((poly) => {
      ctx.beginPath();
      let started = false;
      let visibleCount = 0;
      poly.forEach(([pLon, pLat]) => {
        const p = projectOrtho(pLon, pLat, normLng, lat, r, cx, cy);
        if (p.visible) {
          visibleCount++;
          if (!started) {
            ctx.moveTo(p.x, p.y);
            started = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        }
      });
      if (visibleCount >= 3) {
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    });

    ctx.restore();

    // 4. Outer Specular Rim
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = `${accentColor}77`;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // 5. Glowing Center Location Pin
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fillStyle = `${accentColor}38`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }, [normLng, lat, accentColor]);

  const latLabel = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}`;
  const lngLabel = `${Math.abs(normLng).toFixed(1)}°${normLng >= 0 ? 'E' : 'W'}`;

  return (
    <div
      data-draggable-panel
      {...dragHandleProps}
      className={`pointer-events-auto fixed right-4 bottom-[calc(var(--timeline-height,11rem)+1.5rem)] z-30 hidden flex-col items-center rounded-2xl border bg-[#0B101B]/78 p-2.5 backdrop-blur-xl md:flex ${
        isDragging
          ? 'cursor-grabbing transition-none'
          : 'cursor-grab transition-all duration-500'
      } ${
        isVisible
          ? 'translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-4 opacity-0'
      } ${isBelowStageCard ? 'md:max-xl:hidden xl:[@media(max-height:859px)]:hidden' : ''}`}
      style={{
        ...panelStyle,
        borderColor: `${accentColor}44`,
        boxShadow: `0 12px 32px rgba(0,0,0,0.55)`,
      }}
    >
      <canvas ref={canvasRef} className="h-[124px] w-[124px]" />
      <button
        type="button"
        onClick={onRecenter}
        title="Click to recenter on active chapter"
        className="mt-1 cursor-pointer text-center hover:brightness-125 focus:outline-none"
      >
        <p
          className="font-mono text-[10px] font-semibold tracking-wider"
          style={{ color: accentColor }}
        >
          {latLabel} · {lngLabel}
        </p>
        <p className="max-w-[124px] truncate text-[9px] uppercase tracking-widest text-[#E8DFCA]/65">
          {regionLabel}
        </p>
      </button>
    </div>
  );
};
