import React, { useEffect, useRef } from 'react';

export type EmpireCanvasMode =
  | 'aztec-chinampa'
  | 'aztec-calendar'
  | 'inca-vertical'
  | 'inca-masonry';

interface EmpirePhysicsCanvasProps {
  mode: EmpireCanvasMode;
  /** For inca-vertical: 0..16000 ft altitude selector */
  altitudeFt?: number;
  /** For inca-masonry: incrementing trigger for earthquake shake test */
  quakeTick?: number;
}

function drawBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  align: CanvasTextAlign = 'left'
) {
  ctx.save();
  ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
  const padX = 5;
  const w = ctx.measureText(text).width + padX * 2;
  const h = 15;
  let bx = x;
  if (align === 'center') bx = x - w / 2;
  else if (align === 'right') bx = x - w;
  const by = y - h / 2;
  ctx.fillStyle = 'rgba(5, 10, 20, 0.88)';
  ctx.strokeStyle = `${color}66`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + padX, y + 0.5);
  ctx.restore();
}

export const EmpirePhysicsCanvas: React.FC<EmpirePhysicsCanvasProps> = ({
  mode,
  altitudeFt = 9500,
  quakeTick = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const altRef = useRef(altitudeFt);
  altRef.current = altitudeFt;
  const quakeStartRef = useRef(-10);

  useEffect(() => {
    if (quakeTick > 0) {
      quakeStartRef.current = performance.now() / 1000;
    }
  }, [quakeTick]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastNow = performance.now();
    let elapsed = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    /* 1. AZTEC CHINAMPA ("FLOATING GARDEN") HYDRO-AGRICULTURE CROSS-SECTION */
    const renderChinampa = (w: number, h: number) => {
      const waterY = h * 0.54;
      const bedY = h * 0.86;

      // Sky
      const sky = ctx.createLinearGradient(0, 0, 0, waterY);
      sky.addColorStop(0, '#091529');
      sky.addColorStop(1, '#1A3454');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, waterY);

      // Distant volcanic horizon (Popocatépetl silhouette)
      ctx.fillStyle = 'rgba(22, 38, 62, 0.75)';
      ctx.beginPath();
      ctx.moveTo(0, waterY);
      ctx.lineTo(w * 0.2, waterY - 26);
      ctx.lineTo(w * 0.42, waterY);
      ctx.lineTo(w * 0.72, waterY - 38);
      ctx.lineTo(w, waterY);
      ctx.closePath();
      ctx.fill();

      // Freshwater Lake Texcoco canal water
      const lake = ctx.createLinearGradient(0, waterY, 0, bedY);
      lake.addColorStop(0, '#0F4C75');
      lake.addColorStop(1, '#082740');
      ctx.fillStyle = lake;
      ctx.fillRect(0, waterY, w, bedY - waterY);

      // Lakebed silt
      ctx.fillStyle = '#261D15';
      ctx.fillRect(0, bedY, w, h - bedY);

      // Chinampa raised fertile island (center)
      const cLeft = w * 0.24;
      const cRight = w * 0.76;
      const cTop = waterY - 12;

      // Interwoven wattle stakes holding soil
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(cLeft - 4, cTop + 4, 5, bedY - cTop);
      ctx.fillRect(cRight - 1, cTop + 4, 5, bedY - cTop);

      // Layered fertile lake-mud + reed mats
      const soilGrad = ctx.createLinearGradient(0, cTop, 0, bedY);
      soilGrad.addColorStop(0, '#5B3E26');
      soilGrad.addColorStop(0.5, '#3E2B1C');
      soilGrad.addColorStop(1, '#2B2118');
      ctx.fillStyle = soilGrad;
      ctx.fillRect(cLeft, cTop, cRight - cLeft, bedY - cTop);

      // Animated Capillary Water Uptake Arrows rising into roots!
      for (let i = 0; i < 6; i++) {
        const rx = cLeft + 24 + i * ((cRight - cLeft - 48) / 5);
        const prog = (elapsed * 0.55 + i * 0.17) % 1;
        const ry = bedY - 12 - prog * (bedY - cTop - 22);
        ctx.fillStyle = `rgba(92, 225, 230, ${0.85 * (1 - prog * 0.5)})`;
        ctx.beginPath();
        ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ahuejote Willow Trees anchoring the Chinampa corners with deep roots
      for (const tx of [cLeft + 8, cRight - 8]) {
        // Roots extending into lakebed
        ctx.strokeStyle = 'rgba(138, 92, 54, 0.7)';
        ctx.lineWidth = 1.4;
        for (const dx of [-6, 0, 6]) {
          ctx.beginPath();
          ctx.moveTo(tx, cTop + 4);
          ctx.quadraticCurveTo(tx + dx * 1.4, waterY + 24, tx + dx, bedY + 6);
          ctx.stroke();
        }
        // Trunk & canopy
        ctx.strokeStyle = '#6B4226';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(tx, cTop + 2);
        ctx.lineTo(tx, cTop - 36);
        ctx.stroke();
        ctx.fillStyle = '#34D399';
        ctx.beginPath();
        ctx.ellipse(tx, cTop - 44, 11, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lush swaying Maize & Squash crops (4–7 harvests/year)
      for (let i = 0; i < 7; i++) {
        const mx = cLeft + 28 + i * ((cRight - cLeft - 56) / 6);
        const sway = Math.sin(elapsed * 2.4 + i) * 2.2;
        ctx.strokeStyle = '#8AC926';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(mx, cTop);
        ctx.quadraticCurveTo(mx + sway, cTop - 16, mx + sway * 1.5, cTop - 30);
        ctx.stroke();
        // Golden maize cob
        ctx.fillStyle = '#F4C430';
        ctx.beginPath();
        ctx.ellipse(mx + sway + 3, cTop - 18, 2.5, 5, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Animated Trajinera Canoe gliding on left canal
      const canoeX = w * 0.11 + Math.sin(elapsed * 0.9) * 14;
      const canoeY = waterY + Math.sin(elapsed * 2.8) * 1.6;
      ctx.fillStyle = '#8B5A2B';
      ctx.beginPath();
      ctx.moveTo(canoeX - 18, canoeY - 3);
      ctx.lineTo(canoeX + 18, canoeY - 3);
      ctx.lineTo(canoeX + 13, canoeY + 4);
      ctx.lineTo(canoeX - 13, canoeY + 4);
      ctx.closePath();
      ctx.fill();

      // Animated canal surface ripples
      ctx.strokeStyle = '#5CE1E6';
      ctx.lineWidth = 1.6;
      for (const [x1, x2] of [
        [0, cLeft - 3],
        [cRight + 3, w],
      ]) {
        ctx.beginPath();
        for (let x = x1; x <= x2; x += 6) {
          const y = waterY + Math.sin(x * 0.08 + elapsed * 3.2) * 1.8;
          if (x === x1) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      drawBadge(ctx, 'AHUEJOTE WILLOW ROOTS ANCHOR ISLAND', 8, 14, '#34D399', 'left');
      drawBadge(ctx, '4–7 HARVESTS / YR', w - 8, 14, '#F4C430', 'right');
      drawBadge(ctx, 'CANAL TRANSPORT', 8, h - 14, '#5CE1E6', 'left');
      drawBadge(ctx, 'CAPILLARY IRRIGATION ↑', w - 8, h - 14, '#5CE1E6', 'right');
    };

    /* 2. AZTEC 260-DAY & 365-DAY INTERLOCKING CALENDAR GEARS (52-YEAR ROUND) */
    const renderCalendar = (w: number, h: number) => {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.7);
      bg.addColorStop(0, '#1A130B');
      bg.addColorStop(1, '#060912');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const drawGear = (
        cx: number,
        cy: number,
        r: number,
        teeth: number,
        rot: number,
        color: string,
        labelTop: string,
        labelSub: string
      ) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);

        // Teeth
        ctx.fillStyle = `${color}28`;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i++) {
          const ang = (i * Math.PI) / teeth;
          const rad = i % 2 === 0 ? r + 6 : r - 2;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner concentric carved stone rings
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        ctx.strokeStyle = `${color}88`;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Golden alignment tooth marker
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r + 1, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Center text
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 12px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(labelTop, cx, cy - 3);
        ctx.fillStyle = color;
        ctx.font = '600 8.5px ui-monospace, monospace';
        ctx.fillText(labelSub, cx, cy + 11);
        ctx.restore();
      };

      const r1 = Math.min(w, h) * 0.26;
      const r2 = Math.min(w, h) * 0.34;
      const cx1 = w * 0.34;
      const cx2 = cx1 + r1 + r2 + 4;
      const cy = h * 0.54;

      const omega = elapsed * 0.55;
      drawGear(cx1, cy, r1, 13, omega, '#F4C430', '260 DAYS', 'TŌNALPŌHUALLI');
      drawGear(
        cx2,
        cy,
        r2,
        18,
        -omega * (13 / 18) + Math.PI / 18,
        '#5CE1E6',
        '365 DAYS',
        'XIUHPŌHUALLI'
      );

      // Meshing contact spark
      const meshX = cx1 + r1 + 2;
      const pulse = 0.55 + Math.sin(elapsed * 5) * 0.45;
      ctx.fillStyle = `rgba(255, 253, 247, ${pulse})`;
      ctx.beginPath();
      ctx.arc(meshX, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();

      drawBadge(ctx, 'INTERLOCKING CYCLES: ALIGN EVERY 52 YEARS (18,980 DAYS)', w * 0.5, 16, '#F4C430', 'center');
      drawBadge(ctx, 'NEW FIRE CEREMONY AT CYCLE ALIGNMENT', w * 0.5, h - 14, '#FF7B39', 'center');
    };

    /* 3. INCA VERTICAL ARCHIPELAGO (ANDES ECOLOGICAL ZONES) */
    const renderIncaVertical = (w: number, h: number) => {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#071226');
      bg.addColorStop(1, '#10253B');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Pacific Ocean (left) + Amazon Basin (right)
      ctx.fillStyle = '#0B3B60';
      ctx.fillRect(0, h * 0.82, w * 0.22, h * 0.18);
      ctx.fillStyle = '#14452F';
      ctx.fillRect(w * 0.78, h * 0.72, w * 0.22, h * 0.28);

      // Andes Mountain Profile with 4 ecological altitude bands
      const peakX = w * 0.52;
      const peakY = h * 0.18;

      const mGrad = ctx.createLinearGradient(0, peakY, 0, h);
      mGrad.addColorStop(0, '#E2E8F0'); // Snow peaks (16,000+ ft)
      mGrad.addColorStop(0.28, '#94A3B8'); // Puna Alpaca grasslands
      mGrad.addColorStop(0.55, '#65A30D'); // Quechua Maize Terraces
      mGrad.addColorStop(0.82, '#A16207'); // Yunga Coastal Valley
      mGrad.addColorStop(1, '#5C3A21');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.moveTo(w * 0.14, h);
      ctx.lineTo(w * 0.34, h * 0.55);
      ctx.lineTo(peakX, peakY);
      ctx.lineTo(w * 0.72, h * 0.52);
      ctx.lineTo(w * 0.86, h);
      ctx.closePath();
      ctx.fill();

      // Stepped Inca Andenes (Stone Agricultural Terraces) on western slope
      ctx.strokeStyle = 'rgba(244, 196, 48, 0.75)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) {
        const ty = h * 0.52 + i * 11;
        const tx = w * 0.28 - i * 8;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + 24, ty);
        ctx.stroke();
      }

      // Animated Qhapaq Ñan Relay Runner dot climbing the Andes
      const runT = (elapsed * 0.22) % 1;
      const rx = w * 0.18 + runT * (w * 0.64);
      const ry =
        rx < peakX
          ? h * 0.85 - ((rx - w * 0.18) / (peakX - w * 0.18)) * (h * 0.63)
          : peakY + 4 + ((rx - peakX) / (w * 0.82 - peakX)) * (h * 0.58);
      ctx.fillStyle = '#FFFDF7';
      ctx.shadowColor = '#F4C430';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(rx, ry, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Active Altitude Highlight Line from user slider
      const altNorm = Math.max(0, Math.min(1, altRef.current / 16000));
      const altY = h * 0.86 - altNorm * (h * 0.68);
      ctx.save();
      ctx.strokeStyle = '#5CE1E6';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(10, altY);
      ctx.lineTo(w - 10, altY);
      ctx.stroke();
      ctx.restore();

      const zoneName =
        altRef.current >= 13000
          ? 'PUNA (13K–16K ft): ALPACAS, LLAMAS & CHUÑO'
          : altRef.current >= 9500
          ? 'SUNI (9.5K–13K ft): 3,000+ POTATO VARIETIES & QUINOA'
          : altRef.current >= 5000
          ? 'QUECHUA (5K–9.5K ft): MAIZE TERRACES & CUSCO'
          : 'COAST / YUNGA (0–5K ft): COTTON, FISH & COCA';

      drawBadge(ctx, zoneName, w * 0.5, 16, '#5CE1E6', 'center');
      drawBadge(ctx, 'PACIFIC COAST', 8, h - 14, '#5CE1E6', 'left');
      drawBadge(ctx, 'AMAZON (ANTISUYU)', w - 8, h - 14, '#8AC926', 'right');
    };

    /* 4. INCA EARTHQUAKE-PROOF POLYGONAL ASHLAR MASONRY SHAKE TEST */
    const renderIncaMasonry = (w: number, h: number) => {
      const nowSec = performance.now() / 1000;
      const sinceQuake = nowSec - quakeStartRef.current;
      const quakeAmp =
        sinceQuake >= 0 && sinceQuake < 2.2
          ? Math.sin(sinceQuake * 34) * (1 - sinceQuake / 2.2) * 7
          : Math.sin(elapsed * 2.5) * 0.5;

      ctx.fillStyle = '#070E1C';
      ctx.fillRect(0, 0, w, h);

      // Divider
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 28);
      ctx.lineTo(w * 0.5, h - 24);
      ctx.stroke();

      // LEFT: Rigid Mortar Brick Wall (Cracks & shifts apart during quake!)
      const crackSpread =
        sinceQuake >= 0 && sinceQuake < 3.5 ? Math.min(1, sinceQuake * 0.9) * 5 : 0;
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 3; col++) {
          const bx = 22 + col * 42 + (row % 2) * 8 + quakeAmp * (row * 0.25);
          const by = h - 42 - row * 24;
          const shift = col >= 1 ? crackSpread * (row * 0.5) : 0;
          ctx.fillStyle = '#7F3D2D';
          ctx.strokeStyle = '#E5D3B3';
          ctx.lineWidth = 1.6;
          ctx.fillRect(bx + shift, by, 38, 20);
          ctx.strokeRect(bx + shift, by, 38, 20);
        }
      }
      if (crackSpread > 0.5) {
        ctx.strokeStyle = '#FF3B30';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(64, h - 122);
        ctx.lineTo(72, h - 94);
        ctx.lineTo(66, h - 66);
        ctx.lineTo(74, h - 38);
        ctx.stroke();
      }

      // RIGHT: Interlocking Polygonal Inca Ashlar (Dances slightly, locks back intact!)
      const rx0 = w * 0.54;
      const stones: { pts: [number, number][]; col: string }[] = [
        { pts: [[0, 0], [48, 0], [54, 28], [4, 26]], col: '#8D877B' },
        { pts: [[48, 0], [96, 0], [92, 30], [54, 28]], col: '#7A7468' },
        { pts: [[96, 0], [136, 0], [134, 28], [92, 30]], col: '#9B9486' },
        { pts: [[4, 26], [54, 28], [46, 58], [6, 56]], col: '#7A7468' },
        { pts: [[54, 28], [92, 30], [98, 56], [46, 58]], col: '#A39C8E' },
        { pts: [[92, 30], [134, 28], [130, 56], [98, 56]], col: '#847E72' },
        { pts: [[6, 56], [46, 58], [52, 86], [10, 86]], col: '#948D80' },
        { pts: [[46, 58], [98, 56], [90, 86], [52, 86]], col: '#7E786C' },
        { pts: [[98, 56], [130, 56], [126, 86], [90, 86]], col: '#8D877B' },
      ];
      stones.forEach((st, idx) => {
        const dance = quakeAmp * 0.42 * (idx % 2 === 0 ? 1 : -0.7);
        ctx.fillStyle = st.col;
        ctx.strokeStyle = '#1B1814';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        st.pts.forEach(([px, py], i) => {
          const x = rx0 + px + dance;
          const y = h - 34 - py - Math.abs(dance) * 0.2;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      drawBadge(
        ctx,
        crackSpread > 0.5 ? 'MORTAR WALL: CRACKED!' : 'RIGID MORTAR WALL',
        w * 0.25,
        16,
        crackSpread > 0.5 ? '#FF3B30' : '#FF7B39',
        'center'
      );
      drawBadge(
        ctx,
        'INCA POLYGONAL ASHLAR: ZERO MORTAR · INTACT',
        w * 0.75,
        16,
        '#34D399',
        'center'
      );
      drawBadge(
        ctx,
        sinceQuake >= 0 && sinceQuake < 2.2
          ? 'SEISMIC WAVE ACTIVE — POLYGONAL STONES SELF-LOCK!'
          : 'CLICK "TRIGGER EARTHQUAKE" TO TEST SEISMIC LOCK',
        w * 0.5,
        h - 14,
        '#F4C430',
        'center'
      );
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      elapsed += dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (modeRef.current === 'aztec-chinampa') renderChinampa(w, h);
      else if (modeRef.current === 'aztec-calendar') renderCalendar(w, h);
      else if (modeRef.current === 'inca-vertical') renderIncaVertical(w, h);
      else renderIncaMasonry(w, h);

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="h-44 w-full rounded-xl border border-white/10 bg-[#050A14] shadow-inner"
    />
  );
};
