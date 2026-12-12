import { clamp, createNoise2D, lerp, type Rng } from './prng';
import type { PrintPalette } from './types';

export type PaintMediumId =
  | 'intaglio-charcoal'
  | 'watercolor'
  | 'oil-impasto'
  | 'acrylic-knife'
  | 'gouache-pastel'
  | 'mixed-atelier';

export const PAINT_MEDIUM_OPTIONS: readonly { value: PaintMediumId; label: string }[] = [
  { value: 'intaglio-charcoal', label: 'Intaglio & Charcoal' },
  { value: 'watercolor', label: 'Watercolor Aquarelle' },
  { value: 'oil-impasto', label: 'Oil Impasto & Ridge' },
  { value: 'acrylic-knife', label: 'Acrylic Palette Knife' },
  { value: 'gouache-pastel', label: 'Gouache & Dry Pastel' },
  { value: 'mixed-atelier', label: 'Mixed Media Atelier' },
];

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RGB {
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

export function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / Math.max(1e-5, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

export interface PainterlySurface {
  width: number;
  height: number;
  unit: number;
  invUnit: number;
  samplePaperH(px: number, py: number): number;
  sampleFlowNoise(px: number, py: number): number;
  /**
   * Deposits pigment along a strand or wake using the chosen fine-art paint medium physics:
   * - `intaglio-charcoal`: Clumped cold-press paper-tooth charcoal peaks + clotted impasto valley-fill
   * - `watercolor`: Transparent wet-on-wet granulation in paper valleys + capillary dark bloom rim at wake edges (`dNorm ~ 0.72..0.96`)
   * - `oil-impasto`: Thick 3D bristle furrow grooves (`bristleWave`) + directional raking specular highlight & shadow ridge
   * - `acrylic-knife`: Crisp stepped palette-knife slab scrapes with broken dry-scrape voids and semi-opaque wet-paint layering
   * - `gouache-pastel`: Matte opaque velvet gouache body with chalky dry-pastel crown dust
   * - `mixed-atelier`: Transparent watercolor under-wash in the outer wake (`dNorm > 0.38`) + oil impasto & charcoal core near the line!
   */
  depositMediumPixel(
    ix: number,
    iy: number,
    deltaCore: number,
    deltaWake: number,
    pigment: 0 | 1 | 2,
    medium: PaintMediumId,
    dNorm?: number,
    bristlePhase?: number,
    edgeFade?: number,
  ): void;
}

export function createPainterlySurface(init: {
  width: number;
  height: number;
  unit: number;
  rng: Rng;
  palette: PrintPalette;
  pixels: Uint8ClampedArray;
  basePaperPixels: Uint8ClampedArray;
  toothBite: number;
}): PainterlySurface {
  const { width, height, unit, rng, palette, pixels, basePaperPixels, toothBite } = init;
  const invUnit = 1 / Math.max(0.25, unit);
  const isDarkPaper = Boolean(palette.isDarkPaper);

  const paperNoise = createNoise2D(rng.fork('surface-paper-tooth'));
  const flowNoise = createNoise2D(rng.fork('surface-water-flow'));

  // 1. Clumped Cold-Press Cotton Rag & Linen Canvas Heightmap (512x512)
  const TILE = 512;
  const TILE_MASK = TILE - 1;
  const paperTile = new Float32Array(TILE * TILE);
  const flowTile = new Float32Array(TILE * TILE);

  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const wx = paperNoise(x * 0.08 + 2.3, y * 0.08 + 7.1) * 1.8;
      const wy = paperNoise(x * 0.08 + 19.7, y * 0.08 + 11.3) * 1.8;
      const clump = paperNoise((x + wx) * 0.19 + 5.1, (y + wy) * 0.19 + 13.7) * 0.5 + 0.5;
      const med = paperNoise((x - wy) * 0.46 + 31.4, (y + wx) * 0.46 + 23.9) * 0.5 + 0.5;
      const fine = paperNoise(x * 1.15 + 67.1, y * 1.15 + 43.8) * 0.5 + 0.5;
      const raw = clump * 0.42 + med * 0.36 + fine * 0.22;
      paperTile[y * TILE + x] = clamp((raw - 0.18) / 0.64, 0, 1);

      // Slow organic capillary cauliflower/backrun field for watercolor & acrylic
      const f1 = flowNoise(x * 0.045 + 11.2, y * 0.045 + 29.4) * 0.5 + 0.5;
      const f2 = flowNoise(x * 0.13 + 47.8, y * 0.13 + 13.1) * 0.5 + 0.5;
      flowTile[y * TILE + x] = f1 * 0.64 + f2 * 0.36;
    }
  }

  const samplePaperH = (px: number, py: number): number => {
    const tx = ((px * invUnit * 0.92) | 0) & TILE_MASK;
    const ty = ((py * invUnit * 0.92) | 0) & TILE_MASK;
    return paperTile[(ty << 9) | tx];
  };

  const sampleFlowNoise = (px: number, py: number): number => {
    const tx = ((px * invUnit * 0.85) | 0) & TILE_MASK;
    const ty = ((py * invUnit * 0.85) | 0) & TILE_MASK;
    return flowTile[(ty << 9) | tx];
  };

  const totalPixels = width * height;
  const blackCoreBuf = new Float32Array(totalPixels);
  const crimsonCoreBuf = new Float32Array(totalPixels);
  const blackWakeBuf = new Float32Array(totalPixels);
  const crimsonWakeBuf = new Float32Array(totalPixels);
  const oxbloodTintBuf = new Float32Array(totalPixels);
  const ridgeSpecularBuf = new Float32Array(totalPixels);

  const priRgb = hexToRgb(palette.inkPrimary);
  const secRgb = hexToRgb(palette.inkSecondary);
  const accRgb = hexToRgb(palette.inkAccent);
  const oxbloodRgb: RGB = {
    r: Math.round(lerp(priRgb.r, secRgb.r, 0.66)),
    g: Math.round(lerp(priRgb.g, secRgb.g, 0.52)),
    b: Math.round(lerp(priRgb.b, secRgb.b, 0.54)),
  };

  const depositMediumPixel = (
    ix: number,
    iy: number,
    deltaCore: number,
    deltaWake: number,
    pigment: 0 | 1 | 2,
    medium: PaintMediumId,
    dNorm = 0.25,
    bristlePhase = 0.5,
    edgeFade = 1.0,
  ) => {
    if (ix < 0 || ix >= width || iy < 0 || iy >= height) return;
    deltaCore *= edgeFade;
    deltaWake *= edgeFade;
    const totalDelta = deltaCore + deltaWake;
    if (totalDelta <= 0.002) return;

    const idx = iy * width + ix;
    const h = samplePaperH(ix, iy);
    const fl = sampleFlowNoise(ix, iy);

    // Effective medium (in mixed-atelier, outer wake is watercolor wash while core & inner lip are oil impasto + charcoal!)
    const effMedium: PaintMediumId =
      medium === 'mixed-atelier'
        ? dNorm > 0.36 && deltaCore < 0.05
          ? 'watercolor'
          : dNorm < 0.18 || deltaCore > 0.12
            ? 'oil-impasto'
            : 'intaglio-charcoal'
        : medium;

    // Medium-specific wake physics before accumulation:
    if (effMedium === 'watercolor') {
      // Watercolor Aquarelle:
      // 1) Capillary dark edge ring (coffee-ring bloom at dNorm ~ 0.68..0.95)
      const edgeRim = Math.exp(-Math.pow((dNorm - 0.82) / 0.13, 2)) * 0.95;
      // 2) Pigment granulation settles into paper valleys (1 - h)
      const granulation = 0.55 + (1.0 - h) * 0.78 + (fl - 0.5) * 0.35;
      deltaWake *= (0.58 + edgeRim) * granulation;
      deltaCore *= 0.72 + (1.0 - h) * 0.45;
    } else if (effMedium === 'oil-impasto') {
      // Oil Impasto:
      // Pronounced parallel brush-hair furrows & ridges + thick buttery load
      const furrow = Math.sin(bristlePhase * Math.PI * 2) * 0.5 + 0.5;
      const ridgeCrest = smoothstep(0.62, 0.94, furrow);
      const canvasWeave = 0.65 + h * 0.55;
      deltaWake *= (0.48 + furrow * 0.88) * canvasWeave;
      deltaCore *= 0.85 + furrow * 0.45;
      if (ridgeCrest > 0.15 && totalDelta > 0.06) {
        const specAdd = ridgeCrest * totalDelta * (1.0 - dNorm * 0.6) * 0.65;
        ridgeSpecularBuf[idx] = clamp(ridgeSpecularBuf[idx] + specAdd, 0, 1.2);
      }
    } else if (effMedium === 'acrylic-knife') {
      // Acrylic Palette Knife:
      // Stepped flat slab terrace with abrupt knife-lift dry voids where paper tooth is low
      const slabGate = smoothstep(0.28 + dNorm * 0.38, 0.42 + dNorm * 0.38, fl * 0.55 + h * 0.45);
      deltaWake *= slabGate * 1.35;
      deltaCore *= 1.15;
      if (slabGate > 0.7 && dNorm < 0.35) {
        ridgeSpecularBuf[idx] = clamp(ridgeSpecularBuf[idx] + totalDelta * 0.32, 0, 0.9);
      }
    } else if (effMedium === 'gouache-pastel') {
      // Gouache & Dry Pastel:
      // Chalky high-tooth pastel bite on paper peaks + opaque matte gouache body
      const chalkPeak = smoothstep(0.32, 0.74, h);
      deltaWake *= 0.35 + chalkPeak * 1.05;
    }

    const bShare = pigment === 0 ? 1.0 : pigment === 2 ? 0.12 : 0.0;
    const rShare = pigment === 0 ? 0.0 : pigment === 1 ? 1.0 : 0.94;

    if (deltaCore > 0) {
      const pb = blackCoreBuf[idx];
      const pr = crimsonCoreBuf[idx];
      blackCoreBuf[idx] = pb + deltaCore * bShare * (1.0 - pb * 0.2);
      crimsonCoreBuf[idx] = pr + deltaCore * rShare * (1.0 - pr * 0.2);
    }

    if (deltaWake > 0) {
      const wb = blackWakeBuf[idx];
      const wr = crimsonWakeBuf[idx];
      blackWakeBuf[idx] = wb + deltaWake * bShare * (1.0 - wb * 0.2);
      crimsonWakeBuf[idx] = wr + deltaWake * rShare * (1.0 - wr * 0.2);
    }

    if (pigment > 0) {
      const prevOx = oxbloodTintBuf[idx];
      const targetOx = pigment === 2 ? 0.82 : 0.28;
      oxbloodTintBuf[idx] = lerp(prevOx, targetOx, clamp(totalDelta * 1.4, 0, 0.88));
    }

    const bC = blackCoreBuf[idx];
    const rC = crimsonCoreBuf[idx];
    const bW = blackWakeBuf[idx];
    const rW = crimsonWakeBuf[idx];

    const totalC = bC + rC * 0.95;
    const totalW = bW + rW * 0.96;

    let charcoalCov = 0;
    if (totalC > 0.002) {
      const cGain = 1.0 - Math.exp(-totalC * 2.15);
      const cThresh = clamp(0.56 - totalC * 0.44, 0.05, 0.56);
      const cWin = lerp(0.12, 0.065, clamp(toothBite, 0.1, 1.4));
      const cPeak = smoothstep(cThresh - cWin, cThresh + cWin, h);
      charcoalCov = cGain * (0.08 + cPeak * 0.92);
    }

    let wakeCov = 0;
    let thickPaint = 0;

    if (totalW > 0.002) {
      if (effMedium === 'watercolor') {
        // Transparent aquarelle glaze: smooth wet wash with granular valley settling (1 - h)
        const wGain = 1.0 - Math.exp(-totalW * 2.35);
        const valleyGran = 0.52 + (1.0 - h) * 0.48;
        wakeCov = clamp(wGain * valleyGran * 0.92, 0, 0.94);
        thickPaint = smoothstep(0.85, 1.55, totalW) * 0.45;
      } else if (effMedium === 'oil-impasto') {
        // Thick buttery oil impasto: fills canvas weave early and builds glossy 3D ridges
        const wGain = 1.0 - Math.exp(-totalW * 3.55);
        const wThresh = clamp(0.74 - totalW * 0.96, 0.05, 0.72);
        const win = lerp(0.14, 0.06, clamp(toothBite, 0.1, 1.4));
        const peakHit = smoothstep(wThresh - win, wThresh + win, h);
        const dryBristle = wGain * (0.08 + 0.92 * peakHit);
        thickPaint = smoothstep(0.36, 0.78, totalW);
        const pinholeCut = clamp(0.18 - thickPaint * 0.12, 0.04, 0.18);
        const pinholeMask = smoothstep(pinholeCut - 0.04, pinholeCut + 0.08, h);
        const oilBody = Math.min(0.99, (0.88 + 0.11 * wGain) * (0.45 + 0.55 * pinholeMask));
        wakeCov = lerp(dryBristle, oilBody, thickPaint * 0.92);
      } else if (effMedium === 'acrylic-knife') {
        // Crisp high-opacity palette-knife acrylic slab
        const wGain = 1.0 - Math.exp(-totalW * 3.8);
        const wThresh = clamp(0.76 - totalW * 1.02, 0.05, 0.74);
        const peakHit = smoothstep(wThresh - 0.05, wThresh + 0.05, h);
        thickPaint = smoothstep(0.32, 0.72, totalW);
        wakeCov = clamp(wGain * (0.12 + 0.88 * peakHit), 0, 0.98);
      } else if (effMedium === 'gouache-pastel') {
        // Velvety matte opaque gouache + chalky pastel tooth
        const wGain = 1.0 - Math.exp(-totalW * 3.1);
        const wThresh = clamp(0.82 - totalW * 0.88, 0.09, 0.8);
        const win = lerp(0.14, 0.055, clamp(toothBite, 0.1, 1.4));
        const peakHit = smoothstep(wThresh - win, wThresh + win, h);
        thickPaint = smoothstep(0.42, 0.84, totalW);
        wakeCov = clamp(wGain * (0.05 + 0.95 * peakHit), 0, 0.97);
      } else {
        // Classic Intaglio & Charcoal
        const wGain = 1.0 - Math.exp(-totalW * 3.25);
        const wThresh = clamp(0.80 - totalW * 0.92, 0.08, 0.78);
        const win = lerp(0.15, 0.07, clamp(toothBite, 0.1, 1.4));
        const peakHit = smoothstep(wThresh - win, wThresh + win, h);
        const crustyDryBrush = wGain * (0.03 + 0.97 * peakHit);
        thickPaint = smoothstep(0.50, 0.92, totalW);
        const pinholeCut = clamp(0.24 - thickPaint * 0.15, 0.06, 0.24);
        const pinholeMask = smoothstep(pinholeCut - 0.05, pinholeCut + 0.09, h);
        const clottedImpasto = Math.min(0.98, (0.84 + 0.15 * wGain) * (0.35 + 0.65 * pinholeMask));
        wakeCov = lerp(crustyDryBrush, clottedImpasto, thickPaint * 0.88);
      }
    }

    const coverage = clamp(charcoalCov + wakeCov * (1.0 - charcoalCov * 0.78), 0, 0.985);
    if (coverage <= 0.005) return;

    const totalBlack = bC * 1.15 + bW;
    const totalCrimson = rC + rW * 1.25;
    const curRed = clamp(totalCrimson / Math.max(0.005, totalBlack * 0.82 + totalCrimson), 0, 1);
    const crossOxblood = totalBlack > 0.16 && totalCrimson > 0.16 ? 0.52 : 0;
    const curOx = clamp(oxbloodTintBuf[idx] * 0.35 + crossOxblood, 0, 0.75);

    const cRed = lerp(secRgb.r, accRgb.r, h * 0.42);
    const cGreen = lerp(secRgb.g, accRgb.g, h * 0.32);
    const cBlue = lerp(secRgb.b, accRgb.b, h * 0.32);

    const redR = lerp(cRed, oxbloodRgb.r, curOx * 0.45);
    const redG = lerp(cGreen, oxbloodRgb.g, curOx * 0.45);
    const redB = lerp(cBlue, oxbloodRgb.b, curOx * 0.45);

    const darkBoost = 1.0 - thickPaint * 0.10;
    const blackDeep =
      effMedium === 'gouache-pastel'
        ? 0.64 - thickPaint * 0.14
        : effMedium === 'watercolor'
          ? 0.58 - thickPaint * 0.18
          : 0.52 - thickPaint * 0.22;

    let pr = lerp(priRgb.r * blackDeep, redR * darkBoost, curRed);
    let pg = lerp(priRgb.g * blackDeep, redG * darkBoost, curRed);
    let pb = lerp(priRgb.b * blackDeep, redB * darkBoost, curRed);

    // Oil Impasto & Acrylic Knife 3D Bristle Ridge Specular Sheen!
    const spec = ridgeSpecularBuf[idx];
    if (spec > 0.08 && (effMedium === 'oil-impasto' || effMedium === 'acrylic-knife')) {
      const sheen = clamp((spec - 0.08) * 0.42 * (0.4 + h * 0.6), 0, 0.38);
      pr = lerp(pr, Math.min(255, pr + 95), sheen);
      pg = lerp(pg, Math.min(255, pg + 88), sheen);
      pb = lerp(pb, Math.min(255, pb + 82), sheen);
    } else if (effMedium === 'gouache-pastel') {
      // Subtle velvety chalk dust lift on paper peaks
      const chalkLift = clamp(h * 0.16, 0, 0.16);
      pr = lerp(pr, Math.min(255, pr + 48), chalkLift);
      pg = lerp(pg, Math.min(255, pg + 44), chalkLift);
      pb = lerp(pb, Math.min(255, pb + 40), chalkLift);
    }

    const pIdx = idx << 2;
    const br = basePaperPixels[pIdx];
    const bg = basePaperPixels[pIdx + 1];
    const bb = basePaperPixels[pIdx + 2];

    // Opacity blend ratio between transparent multiply glaze (0) and opaque paint body (1)
    const bodyOpacity =
      effMedium === 'watercolor'
        ? thickPaint * 0.38
        : effMedium === 'gouache-pastel' || effMedium === 'acrylic-knife'
          ? clamp(0.45 + thickPaint * 0.52, 0.45, 0.96)
          : thickPaint * 0.88;

    if (isDarkPaper) {
      const scrR = 255 - ((255 - br) * (255 - pr)) * (1 / 255);
      const scrG = 255 - ((255 - bg) * (255 - pg)) * (1 / 255);
      const scrB = 255 - ((255 - bb) * (255 - pb)) * (1 / 255);
      const tr = lerp(scrR, pr, bodyOpacity);
      const tg = lerp(scrG, pg, bodyOpacity);
      const tb = lerp(scrB, pb, bodyOpacity);
      pixels[pIdx] = br + (tr - br) * coverage;
      pixels[pIdx + 1] = bg + (tg - bg) * coverage;
      pixels[pIdx + 2] = bb + (tb - bb) * coverage;
    } else {
      const mulR = br * pr * (1 / 255);
      const mulG = bg * pg * (1 / 255);
      const mulB = bb * pb * (1 / 255);
      const tr = lerp(mulR, pr, bodyOpacity);
      const tg = lerp(mulG, pg, bodyOpacity);
      const tb = lerp(mulB, pb, bodyOpacity);
      pixels[pIdx] = br + (tr - br) * coverage;
      pixels[pIdx + 1] = bg + (tg - bg) * coverage;
      pixels[pIdx + 2] = bb + (tb - bb) * coverage;
    }
  };

  return {
    width,
    height,
    unit,
    invUnit,
    samplePaperH,
    sampleFlowNoise,
    depositMediumPixel,
  };
}
