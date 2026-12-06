import React, { useEffect, useRef } from 'react';

export type CaravelPhysicsMode = 'lift' | 'keel' | 'tacking';

interface CaravelPhysicsCanvasProps {
  mode: CaravelPhysicsMode;
  windAngleDeg: number; // 30..90 degrees off bow for 'lift' mode
}

interface AirParticle {
  t: number; // 0..1 progress along streamline
  lane: number; // -3..+3 streamline index
  speed: number;
  size: number;
}

interface WaterBubble {
  x: number;
  y: number;
  vx: number;
  r: number;
  alpha: number;
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 2.6,
  dashed = false
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 4) return;
  const angle = Math.atan2(dy, dx);
  const headLen = Math.min(11, Math.max(7, len * 0.25));

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  if (dashed) ctx.setLineDash([5, 4]);

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - Math.cos(angle) * (headLen * 0.65), y2 - Math.sin(angle) * (headLen * 0.65));
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headLen * Math.cos(angle - Math.PI / 6.2),
    y2 - headLen * Math.sin(angle - Math.PI / 6.2)
  );
  ctx.lineTo(
    x2 - headLen * Math.cos(angle + Math.PI / 6.2),
    y2 - headLen * Math.sin(angle + Math.PI / 6.2)
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPillLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  align: CanvasTextAlign = 'left'
) {
  ctx.save();
  ctx.font = '700 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  const metrics = ctx.measureText(text);
  const padX = 5;
  const boxW = metrics.width + padX * 2;
  const boxH = 16;
  let bx = x;
  if (align === 'center') bx = x - boxW / 2;
  else if (align === 'right') bx = x - boxW;
  const by = y - boxH / 2;

  ctx.fillStyle = 'rgba(5, 10, 20, 0.86)';
  ctx.strokeStyle = `${color}66`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + padX, y + 0.5);
  ctx.restore();
}

export const CaravelPhysicsCanvas: React.FC<CaravelPhysicsCanvasProps> = ({
  mode,
  windAngleDeg,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const windAngleRef = useRef(windAngleDeg);
  windAngleRef.current = windAngleDeg;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Seed airflow particles for Tab 1 (Lift)
    const airParticles: AirParticle[] = [];
    for (let lane = -3; lane <= 3; lane++) {
      const count = lane < 0 ? 15 : 11;
      for (let i = 0; i < count; i++) {
        airParticles.push({
          t: i / count + Math.random() * 0.04,
          lane,
          speed: 0.24 + (lane < 0 ? 0.08 : -0.02),
          size: lane === -1 || lane === -2 ? 2.4 : 1.8,
        });
      }
    }

    // Seed underwater particles for Tab 2 (Keel)
    const waterBubbles: WaterBubble[] = Array.from({ length: 42 }, () => ({
      x: Math.random() * 340,
      y: 120 + Math.random() * 95,
      vx: 16 + Math.random() * 24,
      r: 1.1 + Math.random() * 1.8,
      alpha: 0.25 + Math.random() * 0.45,
    }));

    // Tacking wake history for Tab 3
    const wakePoints: { x: number; y: number }[] = [];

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

    /* --------------------------------------------------------------------
     * RENDERER 1: WING LIFT & FORCE SPLIT (60FPS FLUID STREAMLINES)
     * ------------------------------------------------------------------ */
    const renderLiftMode = (w: number, h: number, dt: number) => {
      const deg = windAngleRef.current;
      const isNoSail = deg < 42;
      const eff = isNoSail
        ? Math.max(0.08, (deg - 25) / 40)
        : Math.min(1, 0.55 + Math.sin(((deg - 30) * Math.PI) / 110) * 0.45);

      // Deep ocean gradient background
      const bg = ctx.createRadialGradient(w * 0.52, h * 0.5, 10, w * 0.52, h * 0.5, w * 0.72);
      bg.addColorStop(0, '#0B1D36');
      bg.addColorStop(1, '#040A14');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle animated ocean current lines flowing astern
      ctx.save();
      ctx.strokeStyle = 'rgba(92, 225, 230, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 9; i++) {
        const x = (i + 0.5) * (w / 9);
        const yOff = ((elapsed * (isNoSail ? 12 : 44) + i * 37) % (h + 40)) - 20;
        ctx.beginPath();
        ctx.moveTo(x, yOff);
        ctx.lineTo(x, yOff + 24);
        ctx.stroke();
      }
      ctx.restore();

      const cx = w * 0.53;
      const cy = h * 0.54;

      // Trailing foamy V-wake behind the moving caravel
      if (!isNoSail) {
        const wakeSpread = 24 + eff * 16;
        const wakeGrad = ctx.createLinearGradient(cx, cy + 44, cx, h);
        wakeGrad.addColorStop(0, 'rgba(186, 236, 255, 0.34)');
        wakeGrad.addColorStop(1, 'rgba(92, 225, 230, 0.0)');
        ctx.fillStyle = wakeGrad;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy + 46);
        ctx.lineTo(cx - wakeSpread, h);
        ctx.lineTo(cx + wakeSpread, h);
        ctx.lineTo(cx + 8, cy + 46);
        ctx.closePath();
        ctx.fill();
      }

      // Bernoulli Pressure Field Halos (Leeward Low-P Cyan/Green vs Windward High-P Amber)
      const pulse = 0.85 + Math.sin(elapsed * 3.4) * 0.15;
      if (!isNoSail) {
        const lowP = ctx.createRadialGradient(cx - 32, cy - 6, 4, cx - 32, cy - 6, 52);
        lowP.addColorStop(0, `rgba(52, 211, 153, ${0.32 * eff * pulse})`);
        lowP.addColorStop(0.55, `rgba(92, 225, 230, ${0.14 * eff})`);
        lowP.addColorStop(1, 'rgba(52, 211, 153, 0)');
        ctx.fillStyle = lowP;
        ctx.beginPath();
        ctx.arc(cx - 32, cy - 6, 52, 0, Math.PI * 2);
        ctx.fill();

        const highP = ctx.createRadialGradient(cx + 22, cy + 16, 4, cx + 22, cy + 16, 40);
        highP.addColorStop(0, `rgba(255, 123, 57, ${0.28 * eff * pulse})`);
        highP.addColorStop(1, 'rgba(255, 123, 57, 0)');
        ctx.fillStyle = highP;
        ctx.beginPath();
        ctx.arc(cx + 22, cy + 16, 40, 0, Math.PI * 2);
        ctx.fill();
      }

      // Compute wind vector from windAngleDeg (blowing from upper-right/upper-left: we blow from upper-left -> lower-right!)
      const windRad = ((90 - deg) * Math.PI) / 180; // angle relative to +X
      const wx = Math.cos(windRad);
      const wy = Math.sin(windRad);

      // Draw curved airflow guide streamlines + 60fps accelerating particles
      const sampleStreamline = (lane: number, t: number): [number, number] => {
        // Start on left/top-left, pass around sail airfoil centered near (cx, cy)
        const u = (t - 0.5) * w * 1.08;
        const perp = lane * 20;
        let px = cx + u * wx - perp * wy;
        let py = cy + u * wy + perp * wx;

        // Airfoil deflection around curved sail
        const distToSail = Math.hypot(px - cx, py - cy);
        const influence = Math.exp(-(distToSail * distToSail) / (54 * 54));
        const bowCurve = isNoSail
          ? Math.sin(elapsed * 18 + t * 14) * 3.5 * influence
          : (lane <= 0 ? -18 : 11) * influence;

        px += -wy * bowCurve;
        py += wx * bowCurve;
        return [px, py];
      };

      // Faint streamline tracks
      for (let lane = -3; lane <= 3; lane++) {
        ctx.beginPath();
        for (let s = 0; s <= 24; s++) {
          const [px, py] = sampleStreamline(lane, s / 24);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle =
          lane < 0
            ? 'rgba(92, 225, 230, 0.22)'
            : lane === 0
            ? 'rgba(255, 248, 231, 0.16)'
            : 'rgba(255, 145, 77, 0.18)';
        ctx.lineWidth = lane === -1 || lane === -2 ? 1.3 : 0.9;
        ctx.stroke();
      }

      // Advance & draw glowing airflow streaks (noticeably faster on leeward low-P side!)
      for (const p of airParticles) {
        const nearSail = Math.abs(p.t - 0.5) < 0.2;
        const speedBoost =
          !isNoSail && nearSail ? (p.lane < 0 ? 1.85 : 0.62) : 1.0;
        p.t = (p.t + dt * p.speed * speedBoost) % 1;

        const [x1, y1] = sampleStreamline(p.lane, Math.max(0, p.t - 0.032 * speedBoost));
        const [x2, y2] = sampleStreamline(p.lane, p.t);

        ctx.save();
        ctx.strokeStyle =
          p.lane < 0
            ? nearSail && !isNoSail
              ? '#34D399'
              : '#5CE1E6'
            : nearSail && !isNoSail
            ? '#FF8A4C'
            : 'rgba(186, 222, 248, 0.65)';
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Detailed Top-Down Iberian Caravel Hull (centered at cx, cy)
      ctx.save();
      ctx.translate(cx, cy);
      // Hull shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.ellipse(4, 6, 17, 52, 0, 0, Math.PI * 2);
      ctx.fill();

      // Timber hull silhouette
      const hullGrad = ctx.createLinearGradient(-15, 0, 15, 0);
      hullGrad.addColorStop(0, '#3D2514');
      hullGrad.addColorStop(0.5, '#6B4226');
      hullGrad.addColorStop(1, '#2D1A0E');
      ctx.fillStyle = hullGrad;
      ctx.strokeStyle = '#E5C158';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -52); // Sharp bow
      ctx.bezierCurveTo(18, -24, 18, 22, 11, 46);
      ctx.lineTo(-11, 46); // Transom stern
      ctx.bezierCurveTo(-18, 22, -18, -24, 0, -52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Deck planking lines & stern castle
      ctx.strokeStyle = 'rgba(244, 196, 48, 0.25)';
      ctx.lineWidth = 0.8;
      for (const px of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.moveTo(px, -36);
        ctx.lineTo(px, 42);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(124, 77, 42, 0.85)';
      ctx.fillRect(-10, 22, 20, 22);

      // Curved Triangular Lateen Sail Airfoil (flaps/luffs if in No-Sail Zone!)
      const camber = isNoSail
        ? Math.sin(elapsed * 22) * 5
        : -(14 + Math.sin(elapsed * 3.2) * 1.4) * eff;
      const trimAngle = Math.min(0.45, Math.max(0.08, ((deg - 35) / 55) * 0.42));
      const tailX = Math.sin(trimAngle) * 34 + 6;
      const tailY = Math.cos(trimAngle) * 34 + 6;

      ctx.save();
      ctx.strokeStyle = isNoSail ? '#FF6B6B' : '#FFFDF7';
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.shadowColor = isNoSail ? '#FF3B30' : '#F4C430';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(-2, -32); // Leading edge (luff)
      ctx.quadraticCurveTo(camber - 6, 0, tailX, tailY); // Curved belly -> clew
      ctx.stroke();
      ctx.restore();

      // Mast cap
      ctx.fillStyle = '#F4C430';
      ctx.beginPath();
      ctx.arc(0, -10, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Animated Force-Vector Decomposition (Cleanly offset from hull, ZERO overlap!)
      const originX = cx - 8;
      const originY = cy - 4;
      const driveLen = isNoSail ? 6 : 36 + eff * 34;
      const heelLen = isNoSail ? 16 : 32 + (1 - (deg - 40) / 70) * 28;

      if (!isNoSail) {
        // Dashed parallelogram guide showing vector split
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(originX - heelLen, originY - driveLen);
        ctx.lineTo(originX, originY - driveLen);
        ctx.moveTo(originX - heelLen, originY - driveLen);
        ctx.lineTo(originX - heelLen, originY);
        ctx.stroke();
        ctx.restore();

        // 1. Total Angled Lift (Gold)
        drawArrow(ctx, originX, originY, originX - heelLen, originY - driveLen, '#F4C430', 2.8);
        // 2. Forward Drive Component (Emerald)
        drawArrow(ctx, originX, originY, originX, originY - driveLen, '#34D399', 2.8);
        // 3. Sideways Heel Component (Coral)
        drawArrow(ctx, originX, originY, originX - heelLen, originY, '#FF6B6B', 2.2, true);
      } else {
        drawPillLabel(ctx, 'NO-SAIL ZONE · SAIL LUFFING!', cx, 24, '#FF3B30', 'center');
      }

      // Clean, Non-Overlapping Edge-Anchored Labels
      drawPillLabel(ctx, `WIND ${deg}° ↘`, 10, 16, '#5CE1E6', 'left');
      if (!isNoSail) {
        drawPillLabel(ctx, '▲ FORWARD DRIVE', w - 10, 20, '#34D399', 'right');
        drawPillLabel(ctx, 'LOW P (FAST)', 10, cy - 34, '#34D399', 'left');
        drawPillLabel(ctx, '◀ SIDEWAYS HEEL', 10, cy + 16, '#FF6B6B', 'left');
        drawPillLabel(ctx, 'HIGH P (SLOW)', w - 10, cy + 28, '#FF8A4C', 'right');
      }
      drawPillLabel(ctx, 'TOTAL LIFT', 10, h - 16, '#F4C430', 'left');
      drawPillLabel(ctx, 'TOP-DOWN AIRFOIL', w - 10, h - 16, '#E8DFCA', 'right');
    };

    /* --------------------------------------------------------------------
     * RENDERER 2: KEEL LATERAL RESISTANCE (60FPS HYDRODYNAMIC CROSS-SECTION)
     * ------------------------------------------------------------------ */
    const renderKeelMode = (w: number, h: number, dt: number) => {
      const waterY = h * 0.56;
      const cx = w * 0.5;

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, waterY);
      sky.addColorStop(0, '#070F1F');
      sky.addColorStop(1, '#10243F');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, waterY);

      // Deep ocean cross-section
      const sea = ctx.createLinearGradient(0, waterY, 0, h);
      sea.addColorStop(0, '#0B3556');
      sea.addColorStop(1, '#041322');
      ctx.fillStyle = sea;
      ctx.fillRect(0, waterY, w, h - waterY);

      // Animated wind gusts in sky (left -> right)
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const y = 20 + i * 16;
        const x = ((elapsed * 78 + i * 62) % (w + 60)) - 40;
        ctx.strokeStyle = 'rgba(92, 225, 230, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 28, y);
        ctx.stroke();
      }
      ctx.restore();

      // Animated underwater particles pushing against keel
      for (const b of waterBubbles) {
        b.x -= b.vx * dt;
        if (b.x < -8) {
          b.x = w + 8;
          b.y = waterY + 10 + Math.random() * (h - waterY - 18);
        }
        ctx.fillStyle = `rgba(114, 224, 255, ${b.alpha})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gently heeling caravel hull + deep keel cross-section
      const heelRad = (13 + Math.sin(elapsed * 2.1) * 2.4) * (Math.PI / 180);

      // Keel lateral pressure glow underwater
      const keelGlow = ctx.createRadialGradient(cx - 18, waterY + 38, 4, cx - 18, waterY + 38, 42);
      keelGlow.addColorStop(0, 'rgba(92, 225, 230, 0.38)');
      keelGlow.addColorStop(1, 'rgba(92, 225, 230, 0)');
      ctx.fillStyle = keelGlow;
      ctx.beginPath();
      ctx.arc(cx - 18, waterY + 38, 42, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, waterY);
      ctx.rotate(heelRad);

      // Submerged Keel Spine (highlighted in cyan)
      ctx.fillStyle = '#3B2313';
      ctx.strokeStyle = '#5CE1E6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, 14);
      ctx.lineTo(-9, 58);
      ctx.lineTo(5, 58);
      ctx.lineTo(6, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Hull cross-section
      ctx.fillStyle = '#6B4226';
      ctx.strokeStyle = '#F4C430';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-34, -6);
      ctx.quadraticCurveTo(0, 30, 34, -6);
      ctx.lineTo(28, -14);
      ctx.lineTo(-28, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mast
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, -96);
      ctx.stroke();

      // Billowing Lateen Sail
      const belly = 26 + Math.sin(elapsed * 3.8) * 2.5;
      ctx.fillStyle = 'rgba(255, 248, 231, 0.24)';
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -92);
      ctx.quadraticCurveTo(belly, -54, 4, -18);
      ctx.stroke();
      ctx.fill();
      ctx.restore();

      // Animated sine-wave ocean surface line
      ctx.save();
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const y = waterY + Math.sin(x * 0.045 + elapsed * 3.2) * 2.8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#5CE1E6';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Opposing equilibrium force vectors
      drawArrow(ctx, cx + 22, waterY - 48, cx + 92, waterY - 48, '#FF6B6B', 2.8);
      drawArrow(ctx, cx - 14, waterY + 36, cx - 84, waterY + 36, '#5CE1E6', 2.8);

      // Clean Labels
      drawPillLabel(ctx, 'SAIL SIDE PUSH ▶', w - 10, 22, '#FF6B6B', 'right');
      drawPillLabel(ctx, '◀ KEEL WATER RESISTANCE', 10, h - 18, '#5CE1E6', 'left');
      drawPillLabel(ctx, 'SLIP CANCELLED ➔ FORWARD', w - 10, h - 18, '#34D399', 'right');
    };

    /* --------------------------------------------------------------------
     * RENDERER 3: ZIGZAG UPWIND TACKING (60FPS LIVE SAILING CARAVEL)
     * ------------------------------------------------------------------ */
    const renderTackingMode = (w: number, h: number, dt: number) => {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#071529');
      bg.addColorStop(1, '#040B16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Animated headwind arrows streaming down from top
      ctx.save();
      for (let i = 0; i < 8; i++) {
        const x = (i + 0.5) * (w / 8);
        const y = ((elapsed * 52 + i * 29) % (h + 30)) - 20;
        ctx.strokeStyle = 'rgba(92, 225, 230, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 18);
        ctx.stroke();
      }
      ctx.restore();

      // ±45° Red No-Sail Zone wedge
      const apexX = w * 0.5;
      const apexY = h - 14;
      const spreadX = h * 0.62;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 59, 48, 0.13)';
      ctx.strokeStyle = 'rgba(255, 85, 75, 0.55)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(apexX, apexY);
      ctx.lineTo(apexX - spreadX, 24);
      ctx.lineTo(apexX + spreadX, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Zigzag tacking waypoints
      const pts: [number, number][] = [
        [w * 0.5, h - 16],
        [w * 0.74, h * 0.7],
        [w * 0.28, h * 0.46],
        [w * 0.68, h * 0.26],
        [w * 0.5, 24],
      ];

      // Draw full zigzag guide path
      ctx.save();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
      ctx.restore();

      // Compute caravel position along 9-second tacking cycle
      const cycle = (elapsed * 0.14) % 1;
      const segs = pts.length - 1;
      const segFloat = cycle * segs;
      const segIdx = Math.min(segs - 1, Math.floor(segFloat));
      const localT = segFloat - segIdx;
      const [ax, ay] = pts[segIdx];
      const [bx, by] = pts[segIdx + 1];
      const shipX = ax + (bx - ax) * localT;
      const shipY = ay + (by - ay) * localT;
      const heading = Math.atan2(by - ay, bx - ax);
      const isGoingRight = bx > ax;

      // Highlight completed portion in bright emerald
      ctx.save();
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2.6;
      ctx.shadowColor = '#34D399';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i <= segIdx; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.lineTo(shipX, shipY);
      ctx.stroke();
      ctx.restore();

      // Tack apex nodes
      for (let i = 1; i < pts.length - 1; i++) {
        const [tx, ty] = pts[i];
        const passed = segIdx >= i;
        ctx.fillStyle = passed ? '#F4C430' : 'rgba(244, 196, 48, 0.45)';
        ctx.beginPath();
        ctx.arc(tx, ty, passed ? 4.2 : 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Maintain fading foamy wake
      if (cycle < 0.02) wakePoints.length = 0;
      wakePoints.push({ x: shipX, y: shipY });
      if (wakePoints.length > 22) wakePoints.shift();
      for (let i = 1; i < wakePoints.length; i++) {
        const a = i / wakePoints.length;
        ctx.strokeStyle = `rgba(186, 236, 255, ${a * 0.5})`;
        ctx.lineWidth = a * 4;
        ctx.beginPath();
        ctx.moveTo(wakePoints[i - 1].x, wakePoints[i - 1].y);
        ctx.lineTo(wakePoints[i].x, wakePoints[i].y);
        ctx.stroke();
      }

      // Draw live miniature Caravel with swinging triangular lateen sail
      ctx.save();
      ctx.translate(shipX, shipY);
      ctx.rotate(heading + Math.PI / 2);
      ctx.fillStyle = '#7A4B2A';
      ctx.strokeStyle = '#F4C430';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.quadraticCurveTo(6, 0, 4, 10);
      ctx.lineTo(-4, 10);
      ctx.quadraticCurveTo(-6, 0, 0, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Swinging curved lateen sail (flips cleanly onto the leeward side each tack!)
      const side = isGoingRight ? 1 : -1;
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.quadraticCurveTo(side * 6, 1, side * 9, 8);
      ctx.stroke();
      ctx.restore();

      // Upwind Goal beacon
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.arc(pts[pts.length - 1][0], pts[pts.length - 1][1], 4, 0, Math.PI * 2);
      ctx.fill();

      // Crisp Labels
      drawPillLabel(ctx, 'HEADWIND ↓↓↓', 10, 16, '#5CE1E6', 'left');
      drawPillLabel(ctx, 'NO-SAIL ZONE (±45°)', w * 0.5, 48, '#FF6B6B', 'center');
      drawPillLabel(ctx, 'UPWIND PORT ★', w - 10, 16, '#F4C430', 'right');
      drawPillLabel(
        ctx,
        isGoingRight ? 'STARBOARD TACK ↗' : '↖ PORT TACK',
        w - 10,
        h - 16,
        '#34D399',
        'right'
      );
      void dt;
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

      if (modeRef.current === 'lift') renderLiftMode(w, h, dt);
      else if (modeRef.current === 'keel') renderKeelMode(w, h, dt);
      else renderTackingMode(w, h, dt);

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
      className="h-48 w-full rounded-xl border border-white/10 bg-[#040A14] shadow-inner"
    />
  );
};
