import { paintArchivalPaper } from '../paper';
import { clamp, createNoise2D, lerp } from '../prng';
import type { PrintGenerator } from '../types';

export interface LithoHarmonyParams extends Record<string, unknown> {
  harmonyMode: 'pendulum' | 'guilloche' | 'torus' | 'lissajous';
  ribbons: number;
  freqRatio: number;
  damping: number;
  ribbonSpread: number;
  phaseTwist: number;
  inkDensity: number;
  secondaryRatio: number;
  deckle: number;
  paperTooth: number;
}

interface RGB {
  r: number;
  g: number;
  b: number;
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

export const lithoHarmonyGenerator: PrintGenerator<LithoHarmonyParams> = {
  id: 'litho-harmony',
  name: 'Harmonograph & Guilloché Litho',
  shortName: 'Harmonograph',
  tagline: 'Damped multi-pendulum phase-space ribbons etched with cold-press litho crayon tooth',
  description:
    'Simulates a 3-pendulum rotary harmonograph and guilloché rose engine on cold-press lithographic limestone, depositing clumped crayon pigment and wet-paint crossing blends as interference wave envelopes sweep across the plate.',
  defaultAspect: '1:1',
  defaults: {
    harmonyMode: 'pendulum',
    ribbons: 190,
    freqRatio: 3.02,
    damping: 0.42,
    ribbonSpread: 1.15,
    phaseTwist: 1.35,
    inkDensity: 1.28,
    secondaryRatio: 0.42,
    deckle: 10,
    paperTooth: 0.88,
  },
  controls: [
    {
      key: 'harmonyMode',
      label: 'Mechanical Rig',
      type: 'select',
      options: [
        { value: 'pendulum', label: '3-Pendulum Rotary Harmonograph' },
        { value: 'guilloche', label: 'Guilloché Rose Envelope' },
        { value: 'torus', label: 'Twisted Torus Caustic Knot' },
        { value: 'lissajous', label: 'Damped Lissajous Loom' },
      ],
      group: 'composition',
    },
    { key: 'ribbons', label: 'Phase Ribbon Strands', type: 'slider', min: 40, max: 480, step: 10, group: 'composition' },
    { key: 'freqRatio', label: 'Harmonic Resonance Ratio', type: 'slider', min: 1.0, max: 7.0, step: 0.02, group: 'composition' },
    { key: 'damping', label: 'Pendulum Decay / Spiral', type: 'slider', min: 0.02, max: 1.5, step: 0.02, group: 'composition' },
    { key: 'ribbonSpread', label: 'Wave Envelope Spread', type: 'slider', min: 0.2, max: 3.0, step: 0.05, group: 'composition' },
    { key: 'phaseTwist', label: 'Phase Precession Twist', type: 'slider', min: 0.1, max: 4.0, step: 0.05, group: 'composition' },
    { key: 'inkDensity', label: 'Litho Crayon & Ink Load', type: 'slider', min: 0.2, max: 3.0, step: 0.05, group: 'medium' },
    { key: 'secondaryRatio', label: 'Second Paint Mix', type: 'slider', min: 0, max: 1.0, step: 0.02, group: 'medium' },
    { key: 'deckle', label: 'Stone Margin Fray', type: 'slider', min: 0, max: 32, step: 1, unit: 'px', group: 'paper' },
    { key: 'paperTooth', label: 'Limestone & Paper Tooth', type: 'slider', min: 0.1, max: 1.6, step: 0.05, group: 'paper' },
  ],
  presets: [
    {
      id: 'litho-crimson-pendulum',
      name: 'Rotary Crimson Pendulum',
      seed: 'harmonograph-18',
      paletteId: 'alizarin-intaglio',
      aspectId: '1:1',
      params: {
        harmonyMode: 'pendulum',
        ribbons: 200,
        freqRatio: 3.02,
        damping: 0.42,
        ribbonSpread: 1.18,
        phaseTwist: 1.38,
        inkDensity: 1.32,
        secondaryRatio: 0.45,
        deckle: 10,
        paperTooth: 0.9,
      },
    },
    {
      id: 'litho-guilloche-rose',
      name: 'Prussian Guilloché Rose',
      seed: 'rose-engine-09',
      paletteId: 'prussian-copper',
      aspectId: '1:1',
      params: {
        harmonyMode: 'guilloche',
        ribbons: 220,
        freqRatio: 4.01,
        damping: 0.35,
        ribbonSpread: 1.25,
        phaseTwist: 1.65,
        inkDensity: 1.26,
        secondaryRatio: 0.42,
        deckle: 9,
        paperTooth: 0.86,
      },
    },
    {
      id: 'litho-torus-caustic',
      name: 'Charcoal Torus Knot',
      seed: 'torus-knot-27',
      paletteId: 'charcoal-rag',
      aspectId: '3:4',
      params: {
        harmonyMode: 'torus',
        ribbons: 210,
        freqRatio: 2.51,
        damping: 0.28,
        ribbonSpread: 1.3,
        phaseTwist: 1.5,
        inkDensity: 1.34,
        secondaryRatio: 0.12,
        deckle: 10,
        paperTooth: 0.92,
      },
    },
    {
      id: 'litho-cobalt-lissajous',
      name: 'Ultramarine Phase Loom',
      seed: 'lissajous-cobalt-14',
      paletteId: 'cobalt-chalk',
      aspectId: '1:2',
      params: {
        harmonyMode: 'lissajous',
        ribbons: 230,
        freqRatio: 3.52,
        damping: 0.38,
        ribbonSpread: 1.22,
        phaseTwist: 1.45,
        inkDensity: 1.3,
        secondaryRatio: 0.48,
        deckle: 10,
        paperTooth: 0.88,
      },
    },
    {
      id: 'litho-silver-orbit',
      name: 'Silver Resonance Orbit',
      seed: 'silver-orbit-06',
      paletteId: 'obsidian-silver',
      aspectId: '1:1',
      params: {
        harmonyMode: 'pendulum',
        ribbons: 190,
        freqRatio: 2.02,
        damping: 0.46,
        ribbonSpread: 1.15,
        phaseTwist: 1.25,
        inkDensity: 1.2,
        secondaryRatio: 0.38,
        deckle: 9,
        paperTooth: 0.84,
      },
    },
  ],
  createSession({ ctx, width, height, unit, rng, palette, params }) {
    paintArchivalPaper(ctx, width, height, palette, rng, params.paperTooth * 0.42);

    const hRng = rng.fork('litho-harmonograph');
    const paperNoise = createNoise2D(rng.fork('litho-paper-tooth'));

    const totalRibbons = Math.round(clamp(params.ribbons, 40, 480));
    const freqRatio = clamp(params.freqRatio, 1.0, 7.0);
    const damping = clamp(params.damping, 0.02, 1.5) * 0.095;
    const spread = clamp(params.ribbonSpread, 0.2, 3.0);
    const twist = clamp(params.phaseTwist, 0.1, 4.0);
    const inkLoad = clamp(params.inkDensity, 0.2, 3.0);
    const secRatio = clamp(params.secondaryRatio, 0, 1.0);
    const toothBite = clamp(params.paperTooth, 0.1, 1.6);

    const imgData = ctx.getImageData(0, 0, width, height);
    const pixels = imgData.data;
    const basePaperPixels = new Uint8ClampedArray(pixels);
    const isDarkPaper = Boolean(palette.isDarkPaper);

    const totalPixels = width * height;
    const blackBuf = new Float32Array(totalPixels);
    const crimsonBuf = new Float32Array(totalPixels);

    const priRgb = hexToRgb(palette.inkPrimary);
    const secRgb = hexToRgb(palette.inkSecondary);
    const accRgb = hexToRgb(palette.inkAccent);

    // Clumped Cold-Press Lithographic Limestone & Paper Heightmap (512x512)
    const TILE = 512;
    const TILE_MASK = TILE - 1;
    const paperTile = new Float32Array(TILE * TILE);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const wx = paperNoise(x * 0.08 + 4.1, y * 0.08 + 8.3) * 1.8;
        const wy = paperNoise(x * 0.08 + 15.9, y * 0.08 + 21.4) * 1.8;
        const clump = paperNoise((x + wx) * 0.2 + 5.7, (y + wy) * 0.2 + 14.2) * 0.5 + 0.5;
        const med = paperNoise((x - wy) * 0.48 + 31.1, (y + wx) * 0.48 + 27.6) * 0.5 + 0.5;
        const fine = paperNoise(x * 1.15 + 63.8, y * 1.15 + 41.9) * 0.5 + 0.5;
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

    // Harmonograph Base Phases & Frequencies
    const f1 = 1.0 + hRng.range(-0.008, 0.008);
    const f2 = freqRatio + hRng.range(-0.012, 0.012);
    const f3 = Math.round(freqRatio * 0.5 + 1) + hRng.range(-0.015, 0.015);
    const p1x = hRng.range(0, Math.PI * 2);
    const p1y = p1x + Math.PI * 0.5 + hRng.range(-0.35, 0.35);
    const p2x = hRng.range(0, Math.PI * 2);
    const p2y = p2x - Math.PI * 0.5 + hRng.range(-0.35, 0.35);
    const p3x = hRng.range(0, Math.PI * 2);
    const p3y = hRng.range(0, Math.PI * 2);

    const cx = width * 0.5;
    const cy = height * 0.5;
    const radX = (width - Math.max(44, width * 0.14)) * 0.46;
    const radY = (height - Math.max(44, height * 0.14)) * 0.46;

    const depositPixel = (ix: number, iy: number, delta: number, isCrimson: boolean) => {
      if (ix < 0 || ix >= width || iy < 0 || iy >= height) return;
      const idx = iy * width + ix;
      if (isCrimson) {
        crimsonBuf[idx] += delta * (1.0 - crimsonBuf[idx] * 0.18);
      } else {
        blackBuf[idx] += delta * (1.0 - blackBuf[idx] * 0.18);
      }

      const bVal = blackBuf[idx];
      const rVal = crimsonBuf[idx];
      const tot = bVal + rVal * 0.96;
      if (tot <= 0.003) return;

      const h = samplePaperH(ix, iy);
      const gain = 1.0 - Math.exp(-tot * 2.55);
      const thresh = clamp(0.72 - tot * 0.76, 0.06, 0.72);
      const win = lerp(0.14, 0.065, clamp(toothBite, 0.1, 1.5));
      const peak = smoothstep(thresh - win, thresh + win, h);
      const dryCrayon = gain * (0.04 + 0.96 * peak);
      const thickPaint = smoothstep(0.55, 1.05, tot);
      const pinholeCut = clamp(0.22 - thickPaint * 0.14, 0.06, 0.22);
      const pinholeMask = smoothstep(pinholeCut - 0.05, pinholeCut + 0.09, h);
      const clotted = Math.min(0.98, (0.85 + 0.14 * gain) * (0.36 + 0.64 * pinholeMask));
      const coverage = clamp(lerp(dryCrayon, clotted, thickPaint * 0.85), 0, 0.98);
      if (coverage <= 0.005) return;

      const curRed = clamp((rVal * 1.2) / Math.max(0.005, bVal * 0.85 + rVal * 1.2), 0, 1);
      const cRed = lerp(secRgb.r, accRgb.r, h * 0.42);
      const cGreen = lerp(secRgb.g, accRgb.g, h * 0.32);
      const cBlue = lerp(secRgb.b, accRgb.b, h * 0.32);

      const blackDeep = 0.5 - thickPaint * 0.2;
      const pr = lerp(priRgb.r * blackDeep, cRed, curRed);
      const pg = lerp(priRgb.g * blackDeep, cGreen, curRed);
      const pb = lerp(priRgb.b * blackDeep, cBlue, curRed);

      const pIdx = idx << 2;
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
    };

    const samplePoint = (t: number, uRibbon: number): [number, number] => {
      const decay = Math.exp(-damping * t);
      const dPhase = uRibbon * spread * 1.45;
      const dFreq = uRibbon * twist * 0.045;

      let nx = 0;
      let ny = 0;

      if (params.harmonyMode === 'guilloche') {
        const R = 0.56 * decay;
        const r = 0.34 * decay;
        const p = 0.24 * (1 - uRibbon * 0.35);
        const a1 = (f1 + dFreq) * t + p1x + dPhase * 0.4;
        const a2 = (f2 - dFreq * 0.5) * t + p2x - dPhase;
        nx = R * Math.cos(a1) + r * Math.cos(a2) + p * Math.cos((f1 + f2) * t + dPhase);
        ny = R * Math.sin(a1) + r * Math.sin(a2) + p * Math.sin((f1 + f2) * t + dPhase);
      } else if (params.harmonyMode === 'torus') {
        const major = 0.62 + 0.28 * Math.cos((f2 + dFreq) * t + dPhase);
        const a1 = f1 * t + p1x + dPhase * 0.35;
        nx = major * Math.cos(a1) * decay;
        ny = (major * Math.sin(a1) + 0.18 * Math.sin(f3 * t + p3y - dPhase)) * decay;
      } else if (params.harmonyMode === 'lissajous') {
        nx =
          (0.68 * Math.sin((f1 + dFreq) * t + p1x + dPhase * 0.6) +
            0.32 * Math.sin(f3 * t + p3x - dPhase * 0.4)) *
          decay;
        ny =
          (0.68 * Math.sin((f2 - dFreq) * t + p2y + dPhase) +
            0.32 * Math.cos(f1 * t + p1y + dPhase * 0.5)) *
          decay;
      } else {
        // 3-Pendulum Rotary Harmonograph
        nx =
          (0.52 * Math.sin((f1 + dFreq * 0.5) * t + p1x + dPhase * 0.45) +
            0.36 * Math.sin((f2 - dFreq) * t + p2x - dPhase) +
            0.16 * Math.sin(f3 * t + p3x + dPhase * 0.8)) *
          decay;
        ny =
          (0.52 * Math.sin((f1 + dFreq * 0.5) * t + p1y + dPhase * 0.45) +
            0.36 * Math.sin((f2 - dFreq) * t + p2y - dPhase) +
            0.16 * Math.sin(f3 * t + p3y + dPhase * 0.8)) *
          decay;
      }

      return [cx + nx * radX, cy + ny * radY];
    };

    const traceRibbon = (rIdx: number) => {
      const uRibbon = rIdx / Math.max(1, totalRibbons - 1);
      // Selected foreground envelope strands carry a wider dry-brush litho crayon wake!
      const isEnvelope = rIdx % 11 === 0 || rIdx === 0 || rIdx === totalRibbons - 1;
      const isCrimson =
        secRatio > 0.02 &&
        (Math.sin(uRibbon * Math.PI * 3.2 + p2x) * 0.5 + 0.5 < secRatio * 1.1 ||
          (isEnvelope && hRng.chance(secRatio)));
      const maxT = Math.PI * 16.5;
      const steps = 1150;
      const dt = maxT / steps;
      const halfW = (isEnvelope ? 2.4 : 0.95) * unit;
      const baseLoad = (isEnvelope ? 0.24 : 0.085) * inkLoad;

      let [prevX, prevY] = samplePoint(0, uRibbon);

      for (let s = 1; s <= steps; s++) {
        const t = s * dt;
        const [x, y] = samplePoint(t, uRibbon);
        const dx = x - prevX;
        const dy = y - prevY;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.2) {
          const subSteps = Math.max(1, Math.ceil(dist / (1.1 * Math.min(unit, 1.25))));
          const nx = -dy / dist;
          const ny = dx / dist;
          const env = Math.sin((s / steps) * Math.PI);
          const load = baseLoad * (0.35 + 0.65 * env);

          for (let k = 0; k < subSteps; k++) {
            const f = k / subSteps;
            const px = lerp(prevX, x, f);
            const py = lerp(prevY, y, f);
            depositPixel(Math.round(px), Math.round(py), load, isCrimson);
            if (isEnvelope) {
              // One-sided litho crayon dry-brush wake along envelope strands!
              for (let w = 1; w <= 5; w++) {
                const d = w * 1.25 * unit;
                const fall = Math.pow(1 - w / 6, 1.6);
                depositPixel(
                  Math.round(px + nx * d),
                  Math.round(py + ny * d),
                  load * 0.48 * fall,
                  isCrimson,
                );
              }
            } else if (halfW > 0.8) {
              depositPixel(Math.round(px + nx * 0.85), Math.round(py + ny * 0.85), load * 0.55, isCrimson);
            }
          }
        }
        prevX = x;
        prevY = y;
      }
    };

    let completedSteps = 0;

    return {
      totalSteps: totalRibbons,
      get completedSteps() {
        return completedSteps;
      },
      step(budgetSteps: number): number {
        const end = Math.min(totalRibbons, completedSteps + Math.max(1, budgetSteps));
        for (let r = completedSteps; r < end; r++) {
          traceRibbon(r);
        }
        ctx.putImageData(imgData, 0, 0);
        completedSteps = end;
        return completedSteps / totalRibbons;
      },
    };
  },
};

