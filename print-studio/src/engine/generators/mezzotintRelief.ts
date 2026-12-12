import { paintArchivalPaper } from '../paper';
import { clamp, createNoise2D, lerp } from '../prng';
import type { PrintGenerator } from '../types';

export interface MezzotintReliefParams extends Record<string, unknown> {
  style: 'drapery' | 'basalt' | 'origami' | 'monolith';
  folds: number;
  reliefDepth: number;
  lightAngle: number;
  burnishHighlight: number;
  burinContours: number;
  cragRoughness: number;
  secondaryRatio: number;
  borderWeight: number;
  deckle: number;
  paperTooth: number;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface FoldPlane {
  x0: number;
  y0: number;
  nx: number;
  ny: number;
  width: number;
  height: number;
  curve: number;
  freq: number;
  phase: number;
  pigment: 0 | 1 | 2;
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / Math.max(1e-5, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

export const mezzotintReliefGenerator: PrintGenerator<MezzotintReliefParams> = {
  id: 'mezzotint-relief',
  name: 'Chiaroscuro Mezzotint Relief',
  shortName: 'Mezzotint 3D',
  tagline: 'Sculptural 3D topographic folds scraped from velvety mezzotint charcoal with ray-marched cast shadows',
  description:
    'Models a physical 3D relief heightfield (sculpted drapery, basalt cliffs, or folded origami planes), ray-marching oblique cast shadows across clumped cold-press rag paper and incising drypoint burin contour lines along the ridges.',
  defaultAspect: '1:1',
  defaults: {
    style: 'drapery',
    folds: 6,
    reliefDepth: 1.35,
    lightAngle: 32,
    burnishHighlight: 1.18,
    burinContours: 140,
    cragRoughness: 0.38,
    secondaryRatio: 0.42,
    borderWeight: 1.15,
    deckle: 10,
    paperTooth: 0.92,
  },
  controls: [
    {
      key: 'style',
      label: 'Sculptural Form',
      type: 'select',
      options: [
        { value: 'drapery', label: 'Chiaroscuro Drapery Folds' },
        { value: 'basalt', label: 'Fractured Basalt Scarps' },
        { value: 'origami', label: 'Faceted Origami Planes' },
        { value: 'monolith', label: 'Canyon Monolith Slabs' },
      ],
      group: 'composition',
    },
    { key: 'folds', label: 'Primary Folds / Ridges', type: 'slider', min: 2, max: 14, step: 1, group: 'composition' },
    { key: 'reliefDepth', label: '3D Relief & Shadow Depth', type: 'slider', min: 0.2, max: 3.0, step: 0.05, group: 'composition' },
    { key: 'lightAngle', label: 'Raking Light Angle', type: 'slider', min: -180, max: 180, step: 5, unit: '°', group: 'composition' },
    { key: 'cragRoughness', label: 'Organic Rock / Crag Bite', type: 'slider', min: 0, max: 1.2, step: 0.04, group: 'composition' },
    { key: 'burnishHighlight', label: 'Scraper Burnish Contrast', type: 'slider', min: 0.3, max: 2.5, step: 0.05, group: 'medium' },
    { key: 'burinContours', label: 'Incised Burin Contours', type: 'slider', min: 0, max: 420, step: 20, group: 'medium' },
    { key: 'secondaryRatio', label: 'Second Paint Mix', type: 'slider', min: 0, max: 1.0, step: 0.02, group: 'medium' },
    { key: 'borderWeight', label: 'Plate Margin Mass', type: 'slider', min: 0, max: 2.5, step: 0.05, group: 'paper' },
    { key: 'deckle', label: 'Deckled Edge Fray', type: 'slider', min: 0, max: 36, step: 1, unit: 'px', group: 'paper' },
    { key: 'paperTooth', label: 'Paper Grain Bite', type: 'slider', min: 0.1, max: 1.6, step: 0.05, group: 'paper' },
  ],
  presets: [
    {
      id: 'mezzo-crimson-drapery',
      name: 'Alizarin Chiaroscuro Folds',
      seed: 'chiaroscuro-14',
      paletteId: 'alizarin-intaglio',
      aspectId: '3:4',
      params: {
        style: 'drapery',
        folds: 6,
        reliefDepth: 1.38,
        lightAngle: 35,
        burnishHighlight: 1.22,
        burinContours: 160,
        cragRoughness: 0.36,
        secondaryRatio: 0.46,
        borderWeight: 1.18,
        deckle: 10,
        paperTooth: 0.92,
      },
    },
    {
      id: 'mezzo-basalt-scarps',
      name: 'Basalt Cliff Mezzotint',
      seed: 'basalt-scarp-08',
      paletteId: 'charcoal-rag',
      aspectId: '1:1',
      params: {
        style: 'basalt',
        folds: 7,
        reliefDepth: 1.52,
        lightAngle: 25,
        burnishHighlight: 1.28,
        burinContours: 180,
        cragRoughness: 0.58,
        secondaryRatio: 0.08,
        borderWeight: 1.25,
        deckle: 11,
        paperTooth: 0.96,
      },
    },
    {
      id: 'mezzo-origami-facets',
      name: 'Faceted Copper Origami',
      seed: 'origami-vault-21',
      paletteId: 'prussian-copper',
      aspectId: '1:1',
      params: {
        style: 'origami',
        folds: 8,
        reliefDepth: 1.32,
        lightAngle: -40,
        burnishHighlight: 1.18,
        burinContours: 200,
        cragRoughness: 0.18,
        secondaryRatio: 0.44,
        borderWeight: 1.12,
        deckle: 9,
        paperTooth: 0.88,
      },
    },
    {
      id: 'mezzo-ochre-canyon',
      name: 'Umber Monolith Slabs',
      seed: 'monolith-canyon-19',
      paletteId: 'ochre-umber',
      aspectId: '1:2',
      params: {
        style: 'monolith',
        folds: 5,
        reliefDepth: 1.6,
        lightAngle: 45,
        burnishHighlight: 1.25,
        burinContours: 140,
        cragRoughness: 0.48,
        secondaryRatio: 0.52,
        borderWeight: 1.28,
        deckle: 11,
        paperTooth: 0.94,
      },
    },
    {
      id: 'mezzo-silver-night',
      name: 'Nocturne Silver Scraper',
      seed: 'nocturne-mezzo-05',
      paletteId: 'obsidian-silver',
      aspectId: '1:1',
      params: {
        style: 'drapery',
        folds: 6,
        reliefDepth: 1.4,
        lightAngle: 30,
        burnishHighlight: 1.3,
        burinContours: 160,
        cragRoughness: 0.34,
        secondaryRatio: 0.38,
        borderWeight: 1.05,
        deckle: 9,
        paperTooth: 0.86,
      },
    },
  ],
  createSession({ ctx, width, height, unit, rng, palette, params }) {
    paintArchivalPaper(ctx, width, height, palette, rng, params.paperTooth * 0.42);

    const mRng = rng.fork('mezzotint-3d-relief');
    const paperNoise = createNoise2D(rng.fork('mezzo-paper-tooth'));
    const cragNoise = createNoise2D(rng.fork('mezzo-crag-field'));
    const edgeNoise = createNoise2D(rng.fork('mezzo-deckle'));

    const margin = Math.max(24, Math.min(width, height) * 0.055);
    const minX = margin;
    const maxX = width - margin;
    const minY = margin;
    const maxY = height - margin;
    const boxW = maxX - minX;
    const boxH = maxY - minY;
    const minBox = Math.min(boxW, boxH);
    const aspect = boxH / boxW;

    const foldCount = Math.round(clamp(params.folds, 2, 14));
    const reliefDepth = clamp(params.reliefDepth, 0.2, 3.0);
    const lightRad = (clamp(params.lightAngle, -180, 180) * Math.PI) / 180;
    const lightDx = Math.cos(lightRad);
    const lightDy = Math.sin(lightRad);
    const burnish = clamp(params.burnishHighlight, 0.3, 2.5);
    const burinCount = Math.round(clamp(params.burinContours, 0, 420));
    const cragAmt = clamp(params.cragRoughness, 0, 1.2);
    const secRatio = clamp(params.secondaryRatio, 0, 1.0);
    const borderW = clamp(params.borderWeight, 0, 2.5);
    const decklePx = clamp(params.deckle, 0, 36) * unit;
    const toothBite = clamp(params.paperTooth, 0.1, 1.6);

    const imgData = ctx.getImageData(0, 0, width, height);
    const pixels = imgData.data;
    const basePaperPixels = new Uint8ClampedArray(pixels);
    const isDarkPaper = Boolean(palette.isDarkPaper);

    const priRgb = hexToRgb(palette.inkPrimary);
    const secRgb = hexToRgb(palette.inkSecondary);
    const accRgb = hexToRgb(palette.inkAccent);
    const oxbloodRgb: RGB = {
      r: Math.round(lerp(priRgb.r, secRgb.r, 0.64)),
      g: Math.round(lerp(priRgb.g, secRgb.g, 0.5)),
      b: Math.round(lerp(priRgb.b, secRgb.b, 0.52)),
    };

    // 1. Clumped Cold-Press Rag Paper Heightmap (512x512)
    const TILE = 512;
    const TILE_MASK = TILE - 1;
    const paperTile = new Float32Array(TILE * TILE);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const wx = paperNoise(x * 0.08 + 3.1, y * 0.08 + 9.4) * 1.8;
        const wy = paperNoise(x * 0.08 + 17.2, y * 0.08 + 13.8) * 1.8;
        const clump = paperNoise((x + wx) * 0.19 + 7.1, (y + wy) * 0.19 + 19.3) * 0.5 + 0.5;
        const med = paperNoise((x - wy) * 0.45 + 29.4, (y + wx) * 0.45 + 37.2) * 0.5 + 0.5;
        const fine = paperNoise(x * 1.15 + 61.3, y * 1.15 + 49.1) * 0.5 + 0.5;
        const raw = clump * 0.42 + med * 0.36 + fine * 0.22;
        paperTile[y * TILE + x] = clamp((raw - 0.18) / 0.64, 0, 1);
      }
    }
    const invUnit = 1 / Math.max(0.25, unit);
    const samplePaperH = (px: number, py: number): number => {
      const tx = ((px * invUnit * 0.92) | 0) & TILE_MASK;
      const ty = ((py * invUnit * 0.92) | 0) & TILE_MASK;
      return paperTile[(ty << 9) | tx];
    };

    // 2. Deckled Plate Edges
    const wallOffset = (wallId: number, t: number): number => {
      if (decklePx < 0.2) return 0;
      const base = wallId * 21.3;
      const w1 = edgeNoise(base + t * 4.2, wallId * 3.1) * 0.45;
      const w2 = edgeNoise(base + t * 14.0, wallId * 7.7) * 0.34;
      const w3 = edgeNoise(base + t * 36.0, wallId * 15.9) * 0.21;
      return (w1 + w2 + w3) * decklePx * 0.88;
    };
    const topEdge = new Float32Array(width);
    const botEdge = new Float32Array(width);
    for (let x = 0; x < width; x++) {
      const u = clamp((x - minX) / boxW, 0, 1);
      topEdge[x] = minY + wallOffset(0, u);
      botEdge[x] = maxY + wallOffset(2, u);
    }
    const leftEdge = new Float32Array(height);
    const rightEdge = new Float32Array(height);
    for (let y = 0; y < height; y++) {
      const v = clamp((y - minY) / boxH, 0, 1);
      leftEdge[y] = minX + wallOffset(3, v);
      rightEdge[y] = maxX + wallOffset(1, v);
    }

    // 3. Build 3D Sculptural Fold Planes
    const planes: FoldPlane[] = [];
    for (let i = 0; i < foldCount; i++) {
      const t = (i + 0.5) / foldCount;
      let ang: number;
      if (params.style === 'basalt') {
        ang = mRng.range(-0.32, 0.32) + (i % 3 === 0 ? Math.PI * 0.42 : 0);
      } else if (params.style === 'origami') {
        ang = (i * Math.PI) / 3 + mRng.range(-0.18, 0.18);
      } else if (params.style === 'monolith') {
        ang = i % 2 === 0 ? Math.PI * 0.5 + mRng.range(-0.15, 0.15) : mRng.range(-0.22, 0.22);
      } else {
        ang = mRng.range(-0.75, 0.75) + (i % 2 === 0 ? 0.35 : -0.35);
      }
      const nx = Math.cos(ang);
      const ny = Math.sin(ang);
      const x0 = minX + boxW * clamp(0.16 + mRng.range(0.08, 0.68), 0.14, 0.86);
      const y0 = minY + boxH * clamp(lerp(0.18, 0.82, t) + mRng.range(-0.09, 0.09), 0.14, 0.86);
      const pig: 0 | 1 | 2 =
        mRng.chance(secRatio * 1.15) ? (mRng.chance(0.5) ? 1 : 2) : 0;
      planes.push({
        x0,
        y0,
        nx,
        ny,
        width: minBox * mRng.range(0.16, 0.32),
        height: mRng.range(0.75, 1.25),
        curve: mRng.range(-0.22, 0.22),
        freq: mRng.range(1.6, 3.6),
        phase: mRng.range(0, Math.PI * 2),
        pigment: pig,
      });
    }

    // 4. Precompute 3D Heightfield Z(gx, gy) & Pigment Weight Field on a fast 220x220 grid
    const gW = 220;
    const gH = Math.max(220, Math.round(220 * aspect));
    const zGrid = new Float32Array(gW * gH);
    const pigGrid = new Float32Array(gW * gH);

    for (let gy = 0; gy < gH; gy++) {
      const v = gy / (gH - 1);
      const y = minY + v * boxH;
      for (let gx = 0; gx < gW; gx++) {
        const u = gx / (gW - 1);
        const x = minX + u * boxW;

        const c1 = 1.0 - Math.abs(cragNoise(u * 5.2 + 3.7, v * 5.2 * aspect + 8.1));
        const c2 = cragNoise(u * 14.5 + 19.4, v * 14.5 * aspect + 27.8);
        const cragShift = (c1 * 0.65 + c2 * 0.35) * cragAmt * minBox * 0.055;

        let z = 0;
        let redW = 0;
        let totW = 0.001;

        for (let pIdx = 0; pIdx < planes.length; pIdx++) {
          const p = planes[pIdx];
          const dx = x - p.x0;
          const dy = y - p.y0;
          const tx = -p.ny;
          const ty = p.nx;
          const s = (dx * tx + dy * ty) / minBox;
          const bow = s * s * p.curve * minBox;
          const wave =
            params.style === 'origami'
              ? 0
              : Math.sin(s * p.freq * Math.PI + p.phase) * minBox * 0.025;
          const d = dx * p.nx + dy * p.ny - bow - wave - cragShift * (pIdx % 2 === 0 ? 1 : -0.7);

          let fz = 0;
          if (params.style === 'drapery') {
            // Smooth sculptural drapery pleat with a sharp ridge crest and sweeping valley
            const normD = d / p.width;
            if (Math.abs(normD) < 1.6) {
              const bell = Math.exp(-normD * normD * 1.45);
              const asym = normD >= 0 ? Math.exp(-normD * 2.4) : Math.pow(clamp(1 + normD * 0.72, 0, 1), 1.4);
              fz = (bell * 0.45 + asym * 0.55) * p.height;
            }
          } else if (params.style === 'origami') {
            // Crisp faceted origami dihedral ridge
            const normD = Math.abs(d) / p.width;
            if (normD < 1.35) {
              fz = Math.pow(1.0 - normD / 1.35, 1.1) * p.height;
            }
          } else {
            // Basalt / Monolith asymmetric fault scarp cliff
            if (d <= 0 && d > -p.width * 1.25) {
              const tUp = 1.0 - Math.abs(d) / (p.width * 1.25);
              fz = Math.pow(tUp, 0.78) * p.height;
            } else if (d > 0 && d < p.width * 0.18) {
              const tDrop = 1.0 - d / (p.width * 0.18);
              fz = tDrop * tDrop * p.height;
            }
          }

          if (fz > 0.001) {
            if (params.style === 'origami') {
              z = Math.max(z, fz);
            } else {
              z = Math.max(z, fz * 0.85) + fz * 0.22;
            }
            totW += fz;
            if (p.pigment > 0) {
              redW += fz * (p.pigment === 2 ? 0.85 : 1.15);
            }
          }
        }

        // Add organic rock/fabric micro-relief
        const rock = (c1 * 0.6 + (c2 * 0.5 + 0.5) * 0.4) * cragAmt * 0.36;
        zGrid[gy * gW + gx] = (z + rock) * reliefDepth;
        pigGrid[gy * gW + gx] = clamp((redW / totW) * secRatio * 1.65, 0, 0.96);
      }
    }

    const sampleGrid = (grid: Float32Array, x: number, y: number): number => {
      const fx = clamp(((x - minX) / boxW) * (gW - 1), 0, gW - 1.001);
      const fy = clamp(((y - minY) / boxH) * (gH - 1), 0, gH - 1.001);
      const ix = fx | 0;
      const iy = fy | 0;
      const tx = fx - ix;
      const ty = fy - iy;
      const r0 = iy * gW + ix;
      const r1 = r0 + gW;
      return (grid[r0] * (1 - tx) + grid[r0 + 1] * tx) * (1 - ty) +
        (grid[r1] * (1 - tx) + grid[r1 + 1] * tx) * ty;
    };

    // 5. Progressive Row-by-Row Chiaroscuro Mezzotint Scraping + Final Burin Contour Pass
    const rowsPerStep = 4;
    const rasterSteps = Math.ceil(height / rowsPerStep);
    const totalSteps = rasterSteps + burinCount;
    let completedSteps = 0;

    const eps = 3.5 * unit;

    const shadeRow = (iy: number) => {
      for (let ix = 0; ix < width; ix++) {
        const overL = leftEdge[iy] - ix;
        const overR = ix - rightEdge[iy];
        const overT = topEdge[ix] - iy;
        const overB = iy - botEdge[ix];
        const maxOver = Math.max(overL, overR, overT, overB);
        const h = samplePaperH(ix, iy);

        let edgeFade = 1.0;
        if (maxOver > 0) {
          const allowReach = (0.15 + h * 0.85) * Math.min(5.5 * unit, Math.max(2 * unit, decklePx * 0.42));
          if (maxOver > allowReach) continue;
          edgeFade = 1.0 - maxOver / allowReach;
        }

        const z = sampleGrid(zGrid, ix, iy);
        const zx = (sampleGrid(zGrid, ix + eps, iy) - sampleGrid(zGrid, ix - eps, iy)) / (2 * eps);
        const zy = (sampleGrid(zGrid, ix, iy + eps) - sampleGrid(zGrid, ix, iy - eps)) / (2 * eps);

        // Surface normal & raking directional light
        const scaleN = 42 * unit;
        const nx = -zx * scaleN;
        const ny = -zy * scaleN;
        const nz = 1.0;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        const ndotl = clamp((nx * lightDx + ny * lightDy + nz * 0.48) / nLen, -0.8, 1.0);

        // Ray-march 8 steps toward the light source to cast true 3D horizon shadows across lower valleys!
        let castShadow = 0;
        const marchStep = 8.5 * unit;
        for (let m = 1; m <= 8; m++) {
          const mx = ix - lightDx * marchStep * m;
          const my = iy - lightDy * marchStep * m;
          const mz = sampleGrid(zGrid, mx, my);
          const horizon = mz - z - m * 0.11 * reliefDepth;
          if (horizon > 0) {
            castShadow = Math.max(castShadow, clamp(horizon * 1.4, 0, 1));
          }
        }

        // Inward border vignette mass
        const distWall = Math.min(ix - leftEdge[iy], rightEdge[iy] - ix, iy - topEdge[ix], botEdge[ix] - iy);
        const borderVig =
          borderW > 0.02
            ? Math.pow(clamp(1.0 - distWall / (minBox * 0.11 * Math.min(1.6, borderW)), 0, 1), 1.65) *
              0.72 *
              borderW
            : 0;

        // Mezzotint darkness (1 = deep velvety rocked ink, 0 = burnished bright rag paper highlight)
        const highlight = Math.pow(clamp((ndotl + 0.25) * 0.85, 0, 1), 1.35) * burnish * (1.0 - castShadow * 0.82);
        const darkness = clamp((1.05 - highlight + castShadow * 0.55 + borderVig) * edgeFade, 0, 1.45);
        if (darkness <= 0.02) continue;

        // Physical clumped cold-press paper-tooth transfer
        const wGain = 1.0 - Math.exp(-darkness * 2.85);
        const wThresh = clamp(0.84 - darkness * 0.78, 0.07, 0.82);
        const win = lerp(0.16, 0.075, clamp(toothBite, 0.1, 1.5));
        const peakHit = smoothstep(wThresh - win, wThresh + win, h);
        const dryBrush = wGain * (0.04 + 0.96 * peakHit);
        const thickPaint = smoothstep(0.68, 1.18, darkness);
        const pinholeCut = clamp(0.23 - thickPaint * 0.14, 0.06, 0.23);
        const pinholeMask = smoothstep(pinholeCut - 0.05, pinholeCut + 0.09, h);
        const clotted = Math.min(0.98, (0.85 + 0.14 * wGain) * (0.36 + 0.64 * pinholeMask));
        const coverage = clamp(lerp(dryBrush, clotted, thickPaint * 0.86), 0, 0.98);
        if (coverage <= 0.005) continue;

        const redMix = clamp(
          sampleGrid(pigGrid, ix, iy) * (0.55 + (1 - castShadow) * 0.65) * (1 - borderVig * 0.5),
          0,
          0.92,
        );
        const cRed = lerp(secRgb.r, accRgb.r, h * 0.45);
        const cGreen = lerp(secRgb.g, accRgb.g, h * 0.35);
        const cBlue = lerp(secRgb.b, accRgb.b, h * 0.35);
        const redR = lerp(cRed, oxbloodRgb.r, castShadow * 0.45);
        const redG = lerp(cGreen, oxbloodRgb.g, castShadow * 0.45);
        const redB = lerp(cBlue, oxbloodRgb.b, castShadow * 0.45);

        const blackDeep = 0.5 - thickPaint * 0.22;
        const pr = lerp(priRgb.r * blackDeep, redR, redMix);
        const pg = lerp(priRgb.g * blackDeep, redG, redMix);
        const pb = lerp(priRgb.b * blackDeep, redB, redMix);

        const pIdx = (iy * width + ix) << 2;
        const br = basePaperPixels[pIdx];
        const bg = basePaperPixels[pIdx + 1];
        const bb = basePaperPixels[pIdx + 2];

        if (isDarkPaper) {
          const scrR = 255 - ((255 - br) * (255 - pr)) * (1 / 255);
          const scrG = 255 - ((255 - bg) * (255 - pg)) * (1 / 255);
          const scrB = 255 - ((255 - bb) * (255 - pb)) * (1 / 255);
          pixels[pIdx] = br + (lerp(scrR, pr, thickPaint * 0.8) - br) * coverage;
          pixels[pIdx + 1] = bg + (lerp(scrG, pg, thickPaint * 0.8) - bg) * coverage;
          pixels[pIdx + 2] = bb + (lerp(scrB, pb, thickPaint * 0.8) - bb) * coverage;
        } else {
          const mulR = br * pr * (1 / 255);
          const mulG = bg * pg * (1 / 255);
          const mulB = bb * pb * (1 / 255);
          pixels[pIdx] = br + (lerp(mulR, pr, thickPaint * 0.86) - br) * coverage;
          pixels[pIdx + 1] = bg + (lerp(mulG, pg, thickPaint * 0.86) - bg) * coverage;
          pixels[pIdx + 2] = bb + (lerp(mulB, pb, thickPaint * 0.86) - bb) * coverage;
        }
      }
    };

    // Trace an incised drypoint burin contour line following the level sets (isocontours) of Z(x, y)
    const traceBurinContour = (idx: number) => {
      const plane = planes[idx % planes.length];
      const tx = -plane.ny;
      const ty = plane.nx;
      const offsetD = mRng.range(-plane.width * 0.95, plane.width * 0.45);
      const startS = mRng.range(-minBox * 0.55, minBox * 0.55);
      let x = plane.x0 + tx * startS + plane.nx * offsetD;
      let y = plane.y0 + ty * startS + plane.ny * offsetD;
      const stepPx = 2.2 * unit;
      const steps = Math.round(mRng.range(45, 165));
      const isCrimson = mRng.chance(secRatio * 0.55);
      const colRgb = isCrimson ? secRgb : priRgb;
      const dir = mRng.chance(0.5) ? 1 : -1;

      for (let s = 0; s < steps; s++) {
        if (x <= minX || x >= maxX || y <= minY || y >= maxY) break;
        const zx = sampleGrid(zGrid, x + eps, y) - sampleGrid(zGrid, x - eps, y);
        const zy = sampleGrid(zGrid, x, y + eps) - sampleGrid(zGrid, x, y - eps);
        const gLen = Math.hypot(zx, zy);
        let vx: number;
        let vy: number;
        if (gLen > 1e-3) {
          // Follow elevation contour tangent perpendicular to ∇Z
          vx = (-zy / gLen) * dir;
          vy = (zx / gLen) * dir;
        } else {
          vx = tx * dir;
          vy = ty * dir;
        }
        x += vx * stepPx;
        y += vy * stepPx;

        const ix = Math.round(x);
        const iy = Math.round(y);
        if (ix < 1 || ix >= width - 1 || iy < 1 || iy >= height - 1) continue;
        if (ix < leftEdge[iy] || ix > rightEdge[iy] || iy < topEdge[ix] || iy > botEdge[ix]) continue;

        const h = samplePaperH(ix, iy);
        if (h < 0.26) continue;
        const env = Math.sin((s / steps) * Math.PI);
        const alpha = clamp(env * (0.38 + h * 0.52), 0.08, 0.82);

        const pIdx = (iy * width + ix) << 2;
        pixels[pIdx] = Math.round(lerp(pixels[pIdx], colRgb.r * 0.35, alpha));
        pixels[pIdx + 1] = Math.round(lerp(pixels[pIdx + 1], colRgb.g * 0.35, alpha));
        pixels[pIdx + 2] = Math.round(lerp(pixels[pIdx + 2], colRgb.b * 0.35, alpha));
      }
    };

    return {
      totalSteps,
      get completedSteps() {
        return completedSteps;
      },
      step(budgetSteps: number): number {
        const end = Math.min(totalSteps, completedSteps + Math.max(1, budgetSteps));

        if (completedSteps < rasterSteps) {
          const rEnd = Math.min(end, rasterSteps);
          for (let s = completedSteps; s < rEnd; s++) {
            const yStart = s * rowsPerStep;
            const yStop = Math.min(height, yStart + rowsPerStep);
            for (let iy = yStart; iy < yStop; iy++) {
              shadeRow(iy);
            }
          }
        }

        if (end > rasterSteps) {
          const bStart = Math.max(completedSteps, rasterSteps);
          for (let s = bStart; s < end; s++) {
            traceBurinContour(s - rasterSteps);
          }
        }

        ctx.putImageData(imgData, 0, 0);
        completedSteps = end;
        return completedSteps / totalSteps;
      },
    };
  },
};

