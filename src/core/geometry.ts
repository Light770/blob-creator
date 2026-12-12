import { fmt } from './format';
import type { Rng } from './prng';

export interface Pt {
  x: number;
  y: number;
}

/** Rotates a 2D point around (cx, cy) by `deg` degrees. */
export function rotatePt(pt: Pt, cx: number, cy: number, deg: number): Pt {
  if (Math.abs(deg) < 1e-4) return pt;
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = pt.x - cx;
  const dy = pt.y - cy;
  return {
    x: cx + dx * cos - dy * sin,
    y: cy + dx * sin + dy * cos,
  };
}

/**
 * Translates and uniformly scales one or more point clouds so their combined
 * bounding box is mathematically centered at (width/2, height/2) and never
 * intrudes closer than `marginRatio` to any edge.
 */
export function fitPointSetsToCanvas(
  sets: Pt[][],
  width: number,
  height: number,
  marginRatio = 0.14,
  scale = 1,
): Pt[][] {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const pts of sets) {
    for (const pt of pts) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
  }

  if (!Number.isFinite(minX) || maxX - minX < 1e-4 || maxY - minY < 1e-4) {
    return sets;
  }

  const boxW = maxX - minX;
  const boxH = maxY - minY;
  const boxCx = (minX + maxX) * 0.5;
  const boxCy = (minY + maxY) * 0.5;

  const usableW = width * (1 - marginRatio * 2);
  const usableH = height * (1 - marginRatio * 2);
  const factor = Math.min(usableW / boxW, usableH / boxH) * scale;

  const targetCx = width * 0.5;
  const targetCy = height * 0.5;

  return sets.map((pts) =>
    pts.map((pt) => ({
      x: targetCx + (pt.x - boxCx) * factor,
      y: targetCy + (pt.y - boxCy) * factor,
    })),
  );
}

/**
 * Normalizes a closed silhouette uniformly into [pad, 1 - pad] objectBoundingBox
 * coordinates so CSS `clipPathUnits="objectBoundingBox"` masks stay full-size
 * and never squish on non-square canvas aspect ratios.
 */
export function normalizePointsForClipPath(pts: Pt[], pad = 0.02): Pt[] {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const pt of pts) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }

  const boxW = maxX - minX;
  const boxH = maxY - minY;
  const span = Math.max(boxW, boxH);
  if (!Number.isFinite(span) || span < 1e-4) return pts;

  const usable = 1 - pad * 2;
  const scale = usable / span;
  const boxCx = (minX + maxX) * 0.5;
  const boxCy = (minY + maxY) * 0.5;

  return pts.map((pt) => ({
    x: 0.5 + (pt.x - boxCx) * scale,
    y: 0.5 + (pt.y - boxCy) * scale,
  }));
}

/**
 * Converts a closed loop of points into a smooth closed cubic Bézier path
 * using uniform Catmull-Rom tangents scaled by `smoothness`.
 */
export function closedCatmullRomPath(
  pts: Pt[],
  smoothness: number,
  scaleX = 1,
  scaleY = 1,
  decimals = 2,
): string {
  const n = pts.length;
  if (n < 3) return '';

  const p = (i: number): Pt => pts[((i % n) + n) % n];
  const factor = smoothness / 6;
  const start = p(0);
  const segs: string[] = [
    `M ${fmt(start.x * scaleX, decimals)} ${fmt(start.y * scaleY, decimals)}`,
  ];

  for (let i = 0; i < n; i++) {
    const p0 = p(i - 1);
    const p1 = p(i);
    const p2 = p(i + 1);
    const p3 = p(i + 2);

    const c1x = p1.x + (p2.x - p0.x) * factor;
    const c1y = p1.y + (p2.y - p0.y) * factor;
    const c2x = p2.x - (p3.x - p1.x) * factor;
    const c2y = p2.y - (p3.y - p1.y) * factor;

    segs.push(
      `C ${fmt(c1x * scaleX, decimals)} ${fmt(c1y * scaleY, decimals)}, ${fmt(c2x * scaleX, decimals)} ${fmt(c2y * scaleY, decimals)}, ${fmt(p2.x * scaleX, decimals)} ${fmt(p2.y * scaleY, decimals)}`,
    );
  }

  segs.push('Z');
  return segs.join(' ');
}

/** Open Catmull-Rom spline converted to smooth cubic Bézier segments. */
export function openCatmullRomPath(pts: Pt[], tension = 1): string {
  const n = pts.length;
  if (n < 2) return '';
  const factor = tension / 6;
  const parts: string[] = [`M ${fmt(pts[0].x)} ${fmt(pts[0].y)}`];

  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];

    const c1x = p1.x + (p2.x - p0.x) * factor;
    const c1y = p1.y + (p2.y - p0.y) * factor;
    const c2x = p2.x - (p3.x - p1.x) * factor;
    const c2y = p2.y - (p3.y - p1.y) * factor;

    parts.push(
      `C ${fmt(c1x)} ${fmt(c1y)}, ${fmt(c2x)} ${fmt(c2y)}, ${fmt(p2.x)} ${fmt(p2.y)}`,
    );
  }
  return parts.join(' ');
}

/** Smooths an open or closed polyline using quadratic midpoint Béziers. */
export function smoothPolylinePath(pts: Pt[], closed = false): string {
  const n = pts.length;
  if (n < 2) return '';
  if (n === 2) {
    return `M ${fmt(pts[0].x)} ${fmt(pts[0].y)} L ${fmt(pts[1].x)} ${fmt(pts[1].y)}`;
  }

  if (closed) {
    const firstMid = {
      x: (pts[n - 1].x + pts[0].x) * 0.5,
      y: (pts[n - 1].y + pts[0].y) * 0.5,
    };
    const segs = [`M ${fmt(firstMid.x)} ${fmt(firstMid.y)}`];
    for (let i = 0; i < n; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      const mx = (curr.x + next.x) * 0.5;
      const my = (curr.y + next.y) * 0.5;
      segs.push(`Q ${fmt(curr.x)} ${fmt(curr.y)} ${fmt(mx)} ${fmt(my)}`);
    }
    segs.push('Z');
    return segs.join(' ');
  }

  const segs = [`M ${fmt(pts[0].x)} ${fmt(pts[0].y)}`];
  for (let i = 1; i < n - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    segs.push(`Q ${fmt(pts[i].x)} ${fmt(pts[i].y)} ${fmt(mx)} ${fmt(my)}`);
  }
  const last = pts[n - 1];
  segs.push(`L ${fmt(last.x)} ${fmt(last.y)}`);
  return segs.join(' ');
}

/**
 * Deterministic 2D Perlin-style smooth gradient noise in [-1, 1], zero dependencies.
 */
export function createNoise2D(rng: Rng): (x: number, y: number) => number {
  const base = Array.from({ length: 256 }, (_, i) => i);
  const shuffled = rng.shuffle(base);
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = shuffled[i & 255];

  const grads: readonly [number, number][] = [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a: number, b: number, t: number) => a + t * (b - a);
  const dot = (hash: number, x: number, y: number) => {
    const g = grads[hash & 7];
    return g[0] * x + g[1] * y;
  };

  return (x: number, y: number): number => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const X = xi & 255;
    const Y = yi & 255;

    const u = fade(xf);
    const v = fade(yf);

    const aa = perm[perm[X] + Y];
    const ab = perm[perm[X] + Y + 1];
    const ba = perm[perm[X + 1] + Y];
    const bb = perm[perm[X + 1] + Y + 1];

    const x1 = lerp(dot(aa, xf, yf), dot(ba, xf - 1, yf), u);
    const x2 = lerp(dot(ab, xf, yf - 1), dot(bb, xf - 1, yf - 1), u);
    return lerp(x1, x2, v);
  };
}

/** Fractional Brownian Motion (2-3 octaves) mapped cleanly to [0, 1]. */
export function fbm2D(
  noise: (x: number, y: number) => number,
  x: number,
  y: number,
  octaves = 2,
): number {
  let sum = 0;
  let amp = 1;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x * freq, y * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return Math.max(0, Math.min(1, (sum / norm) * 0.5 + 0.5));
}

/**
 * Toroidal / periodic 2D gradient noise in [-1, 1] wrapping cleanly across
 * `[0, periodX) × [0, periodY)` so `f(0, y) === f(periodX, y)` and `f(x, 0) === f(x, periodY)`.
 */
export function createPeriodicNoise2D(
  rng: Rng,
  periodX: number,
  periodY: number,
): (x: number, y: number) => number {
  const pX = Math.max(1, Math.round(periodX));
  const pY = Math.max(1, Math.round(periodY));
  const base = Array.from({ length: 256 }, (_, i) => i);
  const shuffled = rng.shuffle(base);
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = shuffled[i & 255];

  const grads: readonly [number, number][] = [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a: number, b: number, t: number) => a + t * (b - a);
  const mod = (n: number, m: number) => ((n % m) + m) % m;
  const dot = (hash: number, x: number, y: number) => {
    const g = grads[hash & 7];
    return g[0] * x + g[1] * y;
  };

  return (x: number, y: number): number => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;

    const x0 = mod(xi, pX) & 255;
    const x1 = mod(xi + 1, pX) & 255;
    const y0 = mod(yi, pY) & 255;
    const y1 = mod(yi + 1, pY) & 255;

    const u = fade(xf);
    const v = fade(yf);

    const aa = perm[perm[x0] + y0];
    const ab = perm[perm[x0] + y1];
    const ba = perm[perm[x1] + y0];
    const bb = perm[perm[x1] + y1];

    const x1v = lerp(dot(aa, xf, yf), dot(ba, xf - 1, yf), u);
    const x2v = lerp(dot(ab, xf, yf - 1), dot(bb, xf - 1, yf - 1), u);
    return lerp(x1v, x2v, v);
  };
}

/**
 * Exact periodic Fractional Brownian Motion over normalized `[0, 1] × [0, 1]`
 * coordinates using integer `2×` lacunarity so every octave wraps seamlessly.
 */
export function periodicFbm2D(
  rng: Rng,
  periodX: number,
  periodY: number,
  octaves = 2,
): (u: number, v: number) => number {
  const pX = Math.max(1, Math.round(periodX));
  const pY = Math.max(1, Math.round(periodY));
  const count = Math.max(1, Math.min(4, Math.round(octaves)));
  const layers = Array.from({ length: count }, (_, i) => {
    const mult = 1 << i;
    return createPeriodicNoise2D(rng.fork(`oct-${i}`), pX * mult, pY * mult);
  });

  return (u: number, v: number): number => {
    let sum = 0;
    let amp = 1;
    let norm = 0;
    for (let i = 0; i < count; i++) {
      const mult = 1 << i;
      sum += layers[i](u * pX * mult, v * pY * mult) * amp;
      norm += amp;
      amp *= 0.5;
    }
    return Math.max(0, Math.min(1, (sum / norm) * 0.5 + 0.5));
  };
}

export interface ToroidalSite {
  pt: Pt;
  canonicalIndex: number;
  dx: number;
  dy: number;
}

/**
 * Expands canonical `[0, width) × [0, height)` sites with border-ring ghost
 * copies within `margin` of edges/corners (~1.5×–2× sites instead of 9×),
 * keeping Bowyer-Watson Delaunay/Voronoi triangulation fast and seamless.
 */
export function expandToroidalSites(
  sites: readonly Pt[],
  width: number,
  height: number,
  margin: number,
): ToroidalSite[] {
  const out: ToroidalSite[] = [];
  for (let i = 0; i < sites.length; i++) {
    out.push({ pt: sites[i], canonicalIndex: i, dx: 0, dy: 0 });
  }

  for (let i = 0; i < sites.length; i++) {
    const s = sites[i];
    const nearL = s.x < margin;
    const nearR = s.x > width - margin;
    const nearT = s.y < margin;
    const nearB = s.y > height - margin;
    if (!nearL && !nearR && !nearT && !nearB) continue;

    for (let sx = -1; sx <= 1; sx++) {
      for (let sy = -1; sy <= 1; sy++) {
        if (sx === 0 && sy === 0) continue;
        const gx = s.x + sx * width;
        const gy = s.y + sy * height;
        if (gx >= -margin && gx <= width + margin && gy >= -margin && gy <= height + margin) {
          out.push({
            pt: { x: gx, y: gy },
            canonicalIndex: i,
            dx: sx * width,
            dy: sy * height,
          });
        }
      }
    }
  }
  return out;
}

export interface ContourPolyline {
  points: Pt[];
  closed: boolean;
}

/**
 * Marching Squares iso-contour extractor chained into smooth polylines.
 */
export function extractIsoContours(
  field: number[][],
  cols: number,
  rows: number,
  threshold: number,
  width: number,
  height: number,
): ContourPolyline[] {
  const dx = width / cols;
  const dy = height / rows;
  const segments: [Pt, Pt][] = [];

  const interp = (a: number, b: number, va: number, vb: number): number => {
    const denom = vb - va;
    if (Math.abs(denom) < 1e-6) return (a + b) * 0.5;
    return a + ((threshold - va) / denom) * (b - a);
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v0 = field[r][c]; // top-left
      const v1 = field[r][c + 1]; // top-right
      const v2 = field[r + 1][c + 1]; // bottom-right
      const v3 = field[r + 1][c]; // bottom-left

      let idx = 0;
      if (v0 >= threshold) idx |= 8;
      if (v1 >= threshold) idx |= 4;
      if (v2 >= threshold) idx |= 2;
      if (v3 >= threshold) idx |= 1;
      if (idx === 0 || idx === 15) continue;

      const x0 = c * dx;
      const x1 = (c + 1) * dx;
      const y0 = r * dy;
      const y1 = (r + 1) * dy;

      const top: Pt = { x: interp(x0, x1, v0, v1), y: y0 };
      const right: Pt = { x: x1, y: interp(y0, y1, v1, v2) };
      const bottom: Pt = { x: interp(x0, x1, v3, v2), y: y1 };
      const left: Pt = { x: x0, y: interp(y0, y1, v0, v3) };

      switch (idx) {
        case 1:
        case 14:
          segments.push([left, bottom]);
          break;
        case 2:
        case 13:
          segments.push([bottom, right]);
          break;
        case 3:
        case 12:
          segments.push([left, right]);
          break;
        case 4:
        case 11:
          segments.push([top, right]);
          break;
        case 5: {
          const avg = (v0 + v1 + v2 + v3) * 0.25;
          if (avg >= threshold) {
            segments.push([left, top], [bottom, right]);
          } else {
            segments.push([left, bottom], [top, right]);
          }
          break;
        }
        case 6:
        case 9:
          segments.push([top, bottom]);
          break;
        case 7:
        case 8:
          segments.push([left, top]);
          break;
        case 10: {
          const avg = (v0 + v1 + v2 + v3) * 0.25;
          if (avg >= threshold) {
            segments.push([left, bottom], [top, right]);
          } else {
            segments.push([left, top], [bottom, right]);
          }
          break;
        }
      }
    }
  }

  // Chain contiguous segments by spatial endpoint keys
  const keyOf = (pt: Pt) => `${Math.round(pt.x * 10)}:${Math.round(pt.y * 10)}`;
  const adj = new Map<string, number[]>();
  segments.forEach(([a, b], i) => {
    const ka = keyOf(a);
    const kb = keyOf(b);
    if (!adj.has(ka)) adj.set(ka, []);
    if (!adj.has(kb)) adj.set(kb, []);
    adj.get(ka)!.push(i);
    adj.get(kb)!.push(i);
  });

  const used = new Uint8Array(segments.length);
  const polylines: ContourPolyline[] = [];

  for (let i = 0; i < segments.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const chain: Pt[] = [segments[i][0], segments[i][1]];

    // Extend forward
    let extending = true;
    while (extending) {
      extending = false;
      const tail = chain[chain.length - 1];
      const candidates = adj.get(keyOf(tail)) ?? [];
      for (const segIdx of candidates) {
        if (used[segIdx]) continue;
        used[segIdx] = 1;
        const [a, b] = segments[segIdx];
        chain.push(keyOf(a) === keyOf(tail) ? b : a);
        extending = true;
        break;
      }
    }

    // Extend backward
    extending = true;
    while (extending) {
      extending = false;
      const head = chain[0];
      const candidates = adj.get(keyOf(head)) ?? [];
      for (const segIdx of candidates) {
        if (used[segIdx]) continue;
        used[segIdx] = 1;
        const [a, b] = segments[segIdx];
        chain.unshift(keyOf(a) === keyOf(head) ? b : a);
        extending = true;
        break;
      }
    }

    if (chain.length < 3) continue;
    const closed = keyOf(chain[0]) === keyOf(chain[chain.length - 1]);
    if (closed) chain.pop();
    if (chain.length >= 3) {
      polylines.push({ points: chain, closed });
    }
  }

  return polylines;
}

export type Triangle = [number, number, number];

/**
 * Pure Bowyer-Watson 2D Delaunay triangulator (suitable for up to ~200 sites).
 */
export function triangulateDelaunay(pts: readonly Pt[]): Triangle[] {
  const n = pts.length;
  if (n < 3) return [];

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  const dx = maxX - minX;
  const dy = maxY - minY;
  const delta = Math.max(dx, dy, 1) * 10;
  const midX = (minX + maxX) * 0.5;
  const midY = (minY + maxY) * 0.5;

  const all: Pt[] = [
    ...pts,
    { x: midX - delta, y: midY - delta },
    { x: midX, y: midY + delta * 2 },
    { x: midX + delta * 2, y: midY - delta },
  ];

  let triangles: Triangle[] = [[n, n + 1, n + 2]];

  const inCircumcircle = (p: Pt, tri: Triangle): boolean => {
    const a = all[tri[0]];
    const b = all[tri[1]];
    const c = all[tri[2]];
    const ax = a.x - p.x;
    const ay = a.y - p.y;
    const bx = b.x - p.x;
    const by = b.y - p.y;
    const cx = c.x - p.x;
    const cy = c.y - p.y;

    const det =
      (ax * ax + ay * ay) * (bx * cy - cx * by) -
      (bx * bx + by * by) * (ax * cy - cx * ay) +
      (cx * cx + cy * cy) * (ax * by - bx * ay);

    const orient = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    return orient > 0 ? det > 1e-8 : det < -1e-8;
  };

  for (let i = 0; i < n; i++) {
    const p = all[i];
    const bad: Triangle[] = [];
    const good: Triangle[] = [];

    for (const tri of triangles) {
      if (inCircumcircle(p, tri)) bad.push(tri);
      else good.push(tri);
    }

    const edgeCount = new Map<string, [number, number, number]>();
    for (const [a, b, c] of bad) {
      const edges: [number, number][] = [
        [a, b],
        [b, c],
        [c, a],
      ];
      for (const [u, v] of edges) {
        const key = u < v ? `${u}:${v}` : `${v}:${u}`;
        const existing = edgeCount.get(key);
        if (existing) existing[2] += 1;
        else edgeCount.set(key, [u, v, 1]);
      }
    }

    triangles = good;
    for (const [u, v, count] of edgeCount.values()) {
      if (count === 1) triangles.push([u, v, i]);
    }
  }

  return triangles.filter(([a, b, c]) => a < n && b < n && c < n);
}

