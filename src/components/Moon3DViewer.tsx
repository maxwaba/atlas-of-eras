import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useDraggableWindow } from '../hooks/useDraggableWindow';

interface ApolloLandingSite {
  id: string;
  mission: string;
  date: string;
  siteName: string;
  lat: number;
  lng: number;
  crew: string;
  highlight: string;
  color: string;
}

const APOLLO_SITES: ApolloLandingSite[] = [
  {
    id: 'apollo-11',
    mission: 'Apollo 11',
    date: 'July 20, 1969',
    siteName: 'Mare Tranquillitatis (Tranquility Base)',
    lat: 0.674,
    lng: 23.473,
    crew: 'Armstrong · Aldrin · Collins (Orbiter)',
    highlight:
      'First crewed landing on another world. Eagle touched down with ~25 seconds of hover fuel remaining; 21.5 kg of lunar basalt returned.',
    color: '#F4C430',
  },
  {
    id: 'apollo-12',
    mission: 'Apollo 12',
    date: 'Nov 19, 1969',
    siteName: 'Oceanus Procellarum',
    lat: -3.012,
    lng: -23.421,
    crew: 'Conrad · Bean · Gordon',
    highlight:
      'Pinpoint landing just 163 meters from the robotic Surveyor 3 probe, proving precision lunar navigation.',
    color: '#5CE1E6',
  },
  {
    id: 'apollo-14',
    mission: 'Apollo 14',
    date: 'Feb 5, 1971',
    siteName: 'Fra Mauro Highlands',
    lat: -3.645,
    lng: -17.471,
    crew: 'Shepard · Mitchell · Roosa',
    highlight:
      'Sampled ancient Imbrium Basin ejecta blanket—dating the Moon’s giant impact era to ~3.85 billion years ago.',
    color: '#A78BFA',
  },
  {
    id: 'apollo-15',
    mission: 'Apollo 15',
    date: 'July 30, 1971',
    siteName: 'Hadley–Apennine Rille',
    lat: 26.132,
    lng: 3.634,
    crew: 'Scott · Irwin · Worden',
    highlight:
      'First mission with the electric Lunar Roving Vehicle (27.9 km driven) and discovery of the 4.1-billion-year-old "Genesis Rock".',
    color: '#34D399',
  },
  {
    id: 'apollo-16',
    mission: 'Apollo 16',
    date: 'Apr 21, 1972',
    siteName: 'Descartes Highlands',
    lat: -8.973,
    lng: 15.5,
    crew: 'Young · Duke · Mattingly',
    highlight:
      'Only mission to explore the bright ancient lunar highlands, returning 95.7 kg of impact breccias.',
    color: '#FF7B39',
  },
  {
    id: 'apollo-17',
    mission: 'Apollo 17',
    date: 'Dec 11, 1972',
    siteName: 'Taurus–Littrow Valley',
    lat: 20.191,
    lng: 30.772,
    crew: 'Cernan · Schmitt (Geologist) · Evans',
    highlight:
      'Final Apollo landing and first professional geologist on the Moon—discovered volcanic orange glass beads and returned 110.5 kg of samples.',
    color: '#FF6B6B',
  },
];

const MISSION_PHASES = [
  {
    step: '1. Liftoff',
    time: 'T+00:00 · July 16',
    detail:
      'Saturn V (110 m tall, 33.4 MN thrust) lifts off Pad 39A at Cape Canaveral, burning 2,000+ tons of propellant in 11 minutes.',
  },
  {
    step: '2. Translunar',
    time: 'T+02:44 · 384,400 km',
    detail:
      'S-IVB third stage fires to accelerate Apollo 11 to 39,000 km/h—escaping Earth’s gravity well for a 3-day coast to the Moon.',
  },
  {
    step: '3. Lunar Orbit',
    time: 'T+75:50 · July 19',
    detail:
      'Command Module Columbia & Lunar Module Eagle enter a 110 km lunar orbit; Eagle undocks while Michael Collins remains in orbit.',
  },
  {
    step: '4. Touchdown',
    time: 'T+102:45 · July 20',
    detail:
      'Armstrong manually steers past a boulder-strewn crater to land at Tranquility Base; 650 million people watch live on Earth.',
  },
  {
    step: '5. Splashdown',
    time: 'T+195:18 · July 24',
    detail:
      'Columbia re-enters Earth’s atmosphere at 40,000 km/h and splashes down in the North Pacific near USS Hornet.',
  },
];

/**
 * Generates a realistic, zero-network procedural Lunar Albedo + Bump texture
 * with authentic dark basalt maria (Tranquillitatis, Imbrium, Serenitatis, Procellarum)
 * and crater rings on an offscreen canvas.
 */
function buildLunarTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Base highland regolith
  ctx.fillStyle = '#B8B7B1';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // Deterministic PRNG for consistent crater fields
  let seed = 19690720;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Subtle highland mottling
  for (let i = 0; i < 900; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 8 + rand() * 38;
    const shade = Math.floor(155 + rand() * 50);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${shade},${shade},${shade - 4},0.16)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Major Near-Side Dark Basalt Maria (mapped in equirectangular lon [-180..180], lat [90..-90])
  const toXY = (lat: number, lng: number): [number, number] => [
    ((lng + 180) / 360) * w,
    ((90 - lat) / 180) * h,
  ];

  const maria: [number, number, number, number, number][] = [
    // [lat, lng, rx, ry, darkness]
    [33, -18, 72, 62, 0.56], // Mare Imbrium
    [18, -42, 84, 72, 0.52], // Oceanus Procellarum
    [27, 18, 44, 42, 0.52], // Mare Serenitatis
    [8, 31, 46, 38, 0.56], // Mare Tranquillitatis (Apollo 11!)
    [-1, 46, 34, 30, 0.52], // Mare Fecunditatis
    [17, 59, 28, 22, 0.58], // Mare Crisium
    [-15, 34, 24, 22, 0.48], // Mare Nectaris
    [-21, -17, 42, 30, 0.46], // Mare Nubium
    [-24, -39, 30, 24, 0.48], // Mare Humorum
    [52, 4, 52, 22, 0.44], // Mare Frigoris
  ];

  for (const [lat, lng, rx, ry, alpha] of maria) {
    const [cx, cy] = toXY(lat, lng);
    const grad = ctx.createRadialGradient(cx, cy, rx * 0.15, cx, cy, rx);
    grad.addColorStop(0, `rgba(68, 72, 78, ${alpha})`);
    grad.addColorStop(0.68, `rgba(82, 85, 90, ${alpha * 0.72})`);
    grad.addColorStop(1, 'rgba(82, 85, 90, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Impact Craters (floor shadow + bright ejecta rim)
  const drawCrater = (x: number, y: number, r: number, hasRays = false) => {
    if (hasRays) {
      ctx.save();
      ctx.strokeStyle = 'rgba(235, 234, 228, 0.24)';
      ctx.lineWidth = Math.max(1, r * 0.12);
      for (let k = 0; k < 9; k++) {
        const ang = (k / 9) * Math.PI * 2 + rand() * 0.35;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
        ctx.lineTo(
          x + Math.cos(ang) * r * (3.2 + rand() * 3.5),
          y + Math.sin(ang) * r * (3.2 + rand() * 3.5)
        );
        ctx.stroke();
      }
      ctx.restore();
    }

    // Albedo rim & floor
    ctx.fillStyle = 'rgba(72, 74, 78, 0.42)';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(232, 230, 222, 0.45)';
    ctx.lineWidth = Math.max(0.8, r * 0.16);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Bump rim (bright) & basin (dark)
    bCtx.fillStyle = 'rgba(40, 40, 40, 0.6)';
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.82, 0, Math.PI * 2);
    bCtx.fill();

    bCtx.strokeStyle = 'rgba(230, 230, 230, 0.72)';
    bCtx.lineWidth = Math.max(1, r * 0.22);
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.stroke();
  };

  // Iconic ray craters: Tycho & Copernicus
  const [tychoX, tychoY] = toXY(-43.3, -11.2);
  drawCrater(tychoX, tychoY, 13, true);
  const [copX, copY] = toXY(9.6, -20.1);
  drawCrater(copX, copY, 12, true);
  const [kepX, kepY] = toXY(8.1, -38.0);
  drawCrater(kepX, kepY, 7, true);

  for (let i = 0; i < 420; i++) {
    const x = rand() * w;
    const y = 24 + rand() * (h - 48);
    const r = 1.6 + Math.pow(rand(), 2.6) * 16;
    drawCrater(x, y, r, false);
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(bumpCanvas);
  return { albedo, bump };
}

function latLngToVec3(latDeg: number, lngDeg: number, radius: number): THREE.Vector3 {
  const phi = ((90 - latDeg) * Math.PI) / 180;
  const theta = ((lngDeg + 180) * Math.PI) / 180;
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

interface Moon3DViewerProps {
  onClose: () => void;
  onJumpToApolloChapter?: () => void;
}

export const Moon3DViewer: React.FC<Moon3DViewerProps> = ({
  onClose,
  onJumpToApolloChapter,
}) => {
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const pinElsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const [selectedSiteId, setSelectedSiteId] = useState<string>('apollo-11');
  const [phaseIdx, setPhaseIdx] = useState<number>(3);

  const { panelStyle, dragHandleProps, isDragging, hasMoved, resetPosition } =
    useDraggableWindow();

  const selectedSite =
    APOLLO_SITES.find((s) => s.id === selectedSiteId) ?? APOLLO_SITES[0];
  const activePhase = MISSION_PHASES[phaseIdx] ?? MISSION_PHASES[3];

  useEffect(() => {
    const container = canvasWrapRef.current;
    if (!container) return;

    const width = container.clientWidth || 340;
    const height = container.clientHeight || 290;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.18, 3.35);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Subtle crisp sunlight + soft Earthshine fill
    const sunLight = new THREE.DirectionalLight(0xfff6e5, 2.2);
    sunLight.position.set(4.5, 1.8, 3.8);
    scene.add(sunLight);

    const earthshine = new THREE.HemisphereLight(0x5288c9, 0x0b1220, 0.42);
    scene.add(earthshine);

    // Build 3D Moon Group (so spinning rotates Moon + Apollo orbit + Eagle together)
    const moonGroup = new THREE.Group();
    // Face the Near Side (Mare Tranquillitatis / Apollo 11) directly toward camera
    moonGroup.rotation.y = -Math.PI * 0.63;
    moonGroup.rotation.x = 0.08;
    scene.add(moonGroup);

    const { albedo, bump } = buildLunarTextures();
    const moonGeo = new THREE.SphereGeometry(1, 48, 36);
    const moonMat = new THREE.MeshStandardMaterial({
      map: albedo,
      bumpMap: bump,
      bumpScale: 0.022,
      roughness: 0.94,
      metalness: 0.02,
    });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    moonGroup.add(moonMesh);

    // Equatorial Apollo Lunar Orbit Ring
    const orbitGeo = new THREE.RingGeometry(1.13, 1.142, 72);
    const orbitMat = new THREE.MeshBasicMaterial({
      color: 0xf4c430,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    });
    const orbitRing = new THREE.Mesh(orbitGeo, orbitMat);
    orbitRing.rotation.x = Math.PI / 2 - 0.12;
    moonGroup.add(orbitRing);

    // Tiny golden Lunar Module "Eagle" marker perched at Tranquility Base
    const eagleGroup = new THREE.Group();
    const eagleBody = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.032, 0),
      new THREE.MeshStandardMaterial({
        color: 0xf4c430,
        emissive: 0x7c5800,
        metalness: 0.7,
        roughness: 0.25,
      })
    );
    eagleGroup.add(eagleBody);
    const a11Vec = latLngToVec3(0.674, 23.473, 1.03);
    eagleGroup.position.copy(a11Vec);
    moonGroup.add(eagleGroup);

    // Tiny orbiting Command Module "Columbia" on the ring
    const columbia = new THREE.Mesh(
      new THREE.ConeGeometry(0.022, 0.055, 8),
      new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.6,
        metalness: 0.8,
        roughness: 0.2,
      })
    );
    moonGroup.add(columbia);

    // Subtle background starfield points (120 static stars, 0 CPU per frame)
    const starPositions = new Float32Array(120 * 3);
    for (let i = 0; i < 120; i++) {
      const r = 12 + Math.random() * 14;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPositions[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      starPositions[i * 3 + 2] = r * Math.cos(ph);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 0.09,
      transparent: true,
      opacity: 0.65,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    // Drag-to-spin controls on the 3D Moon canvas
    let draggingMoon = false;
    let lastX = 0;
    let lastY = 0;
    let velY = 0.0014;

    const onDown = (e: PointerEvent) => {
      draggingMoon = true;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = 0;
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!draggingMoon) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      moonGroup.rotation.y += dx * 0.009;
      moonGroup.rotation.x = Math.max(
        -0.95,
        Math.min(0.95, moonGroup.rotation.x + dy * 0.009)
      );
    };
    const onUp = () => {
      draggingMoon = false;
      velY = 0.001;
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerup', onUp);
    dom.addEventListener('pointercancel', onUp);

    const siteVectors = APOLLO_SITES.map((s) => ({
      site: s,
      local: latLngToVec3(s.lat, s.lng, 1.015),
    }));

    const tmpWorld = new THREE.Vector3();
    const tmpNormal = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    let rafId = 0;
    const t0 = performance.now();

    const animate = (now: number) => {
      const sec = (now - t0) / 1000;
      if (!draggingMoon) {
        moonGroup.rotation.y += velY;
      }

      // Orbit Command Module Columbia along lunar orbit ring
      const orbAng = sec * 0.55;
      columbia.position.set(
        Math.cos(orbAng) * 1.136,
        Math.sin(orbAng) * 0.14,
        Math.sin(orbAng) * 1.136
      );
      columbia.lookAt(0, 0, 0);

      // Update projected 2D screen pins for front-facing Apollo landing sites
      moonGroup.updateMatrixWorld();
      for (const { site, local } of siteVectors) {
        const el = pinElsRef.current[site.id];
        if (!el) continue;
        tmpWorld.copy(local).applyMatrix4(moonGroup.matrixWorld);
        tmpNormal.copy(tmpWorld).normalize();
        camDir.copy(camera.position).sub(tmpWorld).normalize();
        const dot = tmpNormal.dot(camDir);
        if (dot < 0.08) {
          el.style.display = 'none';
          continue;
        }
        tmpWorld.project(camera);
        const sx = (tmpWorld.x * 0.5 + 0.5) * width;
        const sy = (-tmpWorld.y * 0.5 + 0.5) * height;
        el.style.display = 'flex';
        el.style.opacity = String(Math.min(1, (dot - 0.08) * 3.5));
        el.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(
          sy
        )}px, 0) translate(-50%, -50%)`;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerup', onUp);
      dom.removeEventListener('pointercancel', onUp);
      moonGeo.dispose();
      moonMat.dispose();
      albedo.dispose();
      bump.dispose();
      orbitGeo.dispose();
      orbitMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      data-draggable-panel
      style={panelStyle}
      className={`pointer-events-auto fixed top-[4rem] left-1/2 z-40 max-h-[calc(100dvh-var(--timeline-height,11rem)-5.5rem)] w-[95vw] max-w-[740px] -translate-x-1/2 overflow-y-auto rounded-2xl border border-[#F4C430]/45 bg-[#070D19]/95 p-3.5 text-left shadow-[0_24px_64px_rgba(0,0,0,0.88)] backdrop-blur-xl sm:p-4 md:top-[4.5rem] md:max-h-[calc(100dvh-var(--timeline-height,13rem)-6rem)] ${
        isDragging ? 'transition-none' : 'transition-shadow'
      }`}
    >
      {/* Header / Draggable Grip */}
      <div
        {...dragHandleProps}
        className={`flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="min-w-0">
          <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#F4C430]">
            <span className="mr-1.5 text-white/45">⋮⋮</span>
            🌕 Interactive 3D Lunar Globe · Apollo Program (1969–1972)
          </p>
          <h2 className="mt-0.5 font-serif text-base font-bold text-white sm:text-lg">
            The Moon &amp; Apollo 11 Tranquility Base (July 20, 1969)
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {onJumpToApolloChapter && (
            <button
              type="button"
              onClick={onJumpToApolloChapter}
              className="cursor-pointer rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase text-white transition hover:bg-white/20"
              title="Fly Earth globe to Cape Canaveral & Apollo 11 chapter"
            >
              Earth Launch ⌖
            </button>
          )}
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
            aria-label="Close 3D Moon Viewer"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Main Split: 3D Rotating Moon + Selected Apollo Site Plaque */}
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-12">
        {/* 3D Interactive Moon Viewport */}
        <div className="relative h-[285px] overflow-hidden rounded-xl border border-white/15 bg-[#040812] md:col-span-7">
          <div ref={canvasWrapRef} className="h-full w-full" />

          {/* Projected Clickable Apollo Site Pins */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {APOLLO_SITES.map((site) => {
              const isSelected = site.id === selectedSite.id;
              return (
                <button
                  key={site.id}
                  type="button"
                  ref={(el) => {
                    pinElsRef.current[site.id] = el;
                  }}
                  onClick={() => setSelectedSiteId(site.id)}
                  style={{ display: 'none' }}
                  className="pointer-events-auto absolute top-0 left-0 flex cursor-pointer items-center gap-1 focus:outline-none"
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full border border-white shadow transition-transform ${
                      isSelected ? 'scale-125' : 'hover:scale-125'
                    }`}
                    style={{
                      backgroundColor: site.color,
                      boxShadow: `0 0 10px ${site.color}`,
                    }}
                  />
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[8.5px] font-bold whitespace-nowrap backdrop-blur-sm ${
                      isSelected
                        ? 'bg-black/85 text-white ring-1 ring-white/40'
                        : 'bg-black/60 text-white/80'
                    }`}
                  >
                    {site.mission}
                  </span>
                </button>
              );
            })}
          </div>

          <span className="pointer-events-none absolute bottom-2 left-2.5 rounded bg-black/65 px-2 py-0.5 font-mono text-[8.5px] text-white/65">
            Drag to rotate 3D Moon · Click any Apollo site
          </span>
        </div>

        {/* Selected Apollo Landing Site Details */}
        <div className="flex flex-col justify-between gap-2.5 md:col-span-5">
          <div
            className="rounded-xl border bg-black/45 p-3"
            style={{ borderColor: `${selectedSite.color}66` }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="font-mono text-[9.5px] font-bold uppercase tracking-wider"
                style={{ color: selectedSite.color }}
              >
                {selectedSite.mission} · {selectedSite.date}
              </span>
              <span className="font-mono text-[9px] text-white/55">
                {selectedSite.lat.toFixed(1)}°, {selectedSite.lng.toFixed(1)}°
              </span>
            </div>
            <h3 className="mt-1 font-serif text-sm font-bold text-white">
              {selectedSite.siteName}
            </h3>
            <p className="mt-0.5 font-mono text-[9.5px] text-[#5CE1E6]">
              Crew: {selectedSite.crew}
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#E8DFCA]/90">
              {selectedSite.highlight}
            </p>
          </div>

          {/* Quick Apollo Landing Site Pills */}
          <div className="flex flex-wrap gap-1">
            {APOLLO_SITES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSiteId(s.id)}
                className={`cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[9px] font-bold transition ${
                  s.id === selectedSite.id
                    ? 'bg-white/15 text-white'
                    : 'border-white/10 bg-white/[0.03] text-white/60 hover:text-white'
                }`}
                style={
                  s.id === selectedSite.id
                    ? { borderColor: s.color, color: s.color }
                    : undefined
                }
              >
                {s.mission.replace('Apollo ', 'A-')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Apollo 11 Mission Timeline Scrubber */}
      <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
        <div className="flex flex-wrap gap-1">
          {MISSION_PHASES.map((ph, i) => (
            <button
              key={ph.step}
              type="button"
              onClick={() => setPhaseIdx(i)}
              className={`flex-1 cursor-pointer rounded-lg px-2 py-1 font-mono text-[9px] font-bold uppercase transition ${
                i === phaseIdx
                  ? 'bg-[#F4C430]/20 text-[#F4C430] ring-1 ring-[#F4C430]/50'
                  : 'bg-white/5 text-white/60 hover:text-white'
              }`}
            >
              {ph.step}
            </button>
          ))}
        </div>
        <div className="mt-2 flex items-baseline justify-between gap-2">
          <span className="font-mono text-[9.5px] font-bold text-[#5CE1E6]">
            {activePhase.time}
          </span>
          <p className="flex-1 text-[11px] leading-snug text-[#E8DFCA]/90">
            {activePhase.detail}
          </p>
        </div>
      </div>
    </div>
  );
};
