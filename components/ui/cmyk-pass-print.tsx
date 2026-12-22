import React, { useEffect, useRef, useState } from 'react';

// Deterministic noise and randomness utilities (from cmyk-pass-print)
/** Mulberry32: small seeded PRNG. `rng(seed)()` returns 0..1. */
export function rng(seed: number | string): () => number {
  let a = typeof seed === 'number' ? seed >>> 0 : hashString(seed);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}

const GRAD3 = [
  [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
  [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
  [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1],
] as const;

/** Seeded 3D simplex noise, range about -1..1. Use time as the third axis for smooth motion. */
export function simplex3(seed: number | string = 1) {
  const r = rng(seed);
  const p = new Uint8Array(512);
  const base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [base[i], base[j]] = [base[j]!, base[i]!];
  }
  for (let i = 0; i < 512; i++) p[i] = base[i & 255]!;
  const F3 = 1 / 3;
  const G3 = 1 / 6;
  return (x: number, y: number, z: number): number => {
    const s = (x + y + z) * F3;
    const i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s);
    const t = (i + j + k) * G3;
    const x0 = x - (i - t), y0 = y - (j - t), z0 = z - (k - t);
    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) {
      if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
      else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
    } else {
      if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
      else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
      else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
    }
    const pts = [
      [x0, y0, z0, 0, 0, 0],
      [x0 - i1 + G3, y0 - j1 + G3, z0 - k1 + G3, i1, j1, k1],
      [x0 - i2 + 2 * G3, y0 - j2 + 2 * G3, z0 - k2 + 2 * G3, i2, j2, k2],
      [x0 - 1 + 3 * G3, y0 - 1 + 3 * G3, z0 - 1 + 3 * G3, 1, 1, 1],
    ] as const;
    let n = 0;
    for (const [dx, dy, dz, a, b, c] of pts) {
      let tt = 0.6 - dx * dx - dy * dy - dz * dz;
      if (tt < 0) continue;
      const g = GRAD3[p[(i + a + p[(j + b + p[(k + c) & 255]!) & 255]!) & 255]! % 12]!;
      tt *= tt;
      n += tt * tt * (g[0] * dx + g[1] * dy + g[2] * dz);
    }
    return 32 * n;
  };
}

/** Fractal sum of simplex octaves. */
export function fbm3(
  noise: (x: number, y: number, z: number) => number,
  x: number,
  y: number,
  z: number,
  octaves = 4
): number {
  let sum = 0, amp = 0.5, f = 1;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(x * f, y * f, z * f);
    f *= 2;
    amp *= 0.5;
  }
  return sum;
}

/** Loop-safe time: a point on a circle, so noise(x, y, cos, sin) style sampling closes the loop. */
export function loopCircle(frame: number, duration: number, radius = 1): [number, number] {
  const a = (frame / duration) * Math.PI * 2;
  return [Math.cos(a) * radius, Math.sin(a) * radius];
}

interface CMYKPassPrintProps {
  videoSrc?: string;
  title?: string;
  className?: string;
}

export const CMYKPassPrint: React.FC<CMYKPassPrintProps> = ({
  videoSrc = '/tempVideo.html',
  title = 'SecureVault Architecture Explainer',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);

  // Smooth deterministic CMYK / editorial pass-print registration backdrop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const noise = simplex3('securevault-cmyk-pass');
    let rafId = 0;
    let frame = 0;
    const duration = 360;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const [cx, cy] = loopCircle(frame, duration, 0.35);

      // Subtle CMYK registration dots / pass lines driven by fbm3
      const cols = 18;
      const rows = 10;
      const colors = ['rgba(237,232,220,0.14)', 'rgba(185,178,162,0.12)', 'rgba(229,83,61,0.10)'];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const nx = c / cols;
          const ny = r / rows;
          const n = fbm3(noise, nx * 2.2 + cx, ny * 2.2 + cy, 0.5, 3);
          const radius = 1 + Math.max(0, n + 0.5) * 1.4;
          ctx.fillStyle = colors[(r + c) % colors.length]!;
          ctx.beginPath();
          ctx.arc((c + 0.5) * (w / cols), (r + 0.5) * (h / rows), radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      frame = (frame + 1) % duration;
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      className={`relative rounded-3xl border border-neutral-800 bg-[#141414] p-3 sm:p-4 overflow-hidden shadow-[0_30px_80px_-20px_rgba(20,20,20,0.6)] ${className}`}
    >
      {/* Deterministic noise pass canvas */}
      <canvas
        ref={canvasRef}
        width={360}
        height={220}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-80"
      />

      {/* Top CMYK Pass Header */}
      <div className="relative z-10 flex items-center justify-between px-2 pb-2.5 text-[11px] font-mono text-neutral-400">
        <div className="flex items-center gap-2">
          <span className="inline-flex gap-1">
            <span className="w-2 h-2 rounded-full bg-[#EDE8DC]" />
            <span className="w-2 h-2 rounded-full bg-[#B9B2A2]" />
            <span className="w-2 h-2 rounded-full bg-[#E5533D]" />
          </span>
          <span className="uppercase tracking-[0.18em] text-neutral-300">Architecture Film</span>
        </div>
        <span className="text-neutral-500">Tap film to Pause / Play</span>
      </div>

      {/* Embedded Explainer Video Stage */}
      <div className="relative z-10 w-full aspect-video rounded-2xl overflow-hidden border border-neutral-800 bg-[#141414]">
        {!loaded && (
          <div className="absolute inset-0 flex items-center justify-center text-xs font-mono text-neutral-400 animate-pulse">
            Loading Architecture Film...
          </div>
        )}
        <iframe
          src={videoSrc}
          title={title}
          onLoad={() => setLoaded(true)}
          className={`w-full h-full border-0 transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          allow="autoplay; fullscreen"
        />
      </div>
    </div>
  );
};

export default CMYKPassPrint;
