import {
  PAINT_MEDIUM_OPTIONS,
  createPainterlySurface,
  type PaintMediumId,
} from '../brushEngine';
import { paintArchivalPaper } from '../paper';
import { clamp, createNoise2D, lerp } from '../prng';
import type { PrintGenerator } from '../types';

export interface FlowEtchingParams extends Record<string, unknown> {
  paintMedium: PaintMediumId;
  particles: number;
  stepsPerStrand: number;
  noiseScale: number;
  turbulence: number;
  inkDensity: number;
  secondaryRatio: number;
  stippleMode: boolean;
  paperTooth: number;
}

export const flowEtchingGenerator: PrintGenerator<FlowEtchingParams> = {
  id: 'flow-etching',
  name: 'Curl Flow Painterly Etching',
  shortName: 'Flow Etch',
  tagline: 'Multi-octave curl-noise currents rendered in watercolor wash, oil impasto, or drypoint charcoal',
  description:
    'Traces thousands of particles along a divergence-free curl-noise velocity field, depositing physical paper-tooth charcoal fibers, wet watercolor blooms, or ridged oil impasto wakes.',
  defaultAspect: '3:4',
  defaults: {
    paintMedium: 'intaglio-charcoal',
    particles: 1600,
    stepsPerStrand: 65,
    noiseScale: 2.2,
    turbulence: 1.15,
    inkDensity: 1.25,
    secondaryRatio: 0.38,
    stippleMode: false,
    paperTooth: 0.88,
  },
  controls: [
    {
      key: 'paintMedium',
      label: 'Painting Medium',
      type: 'select',
      options: PAINT_MEDIUM_OPTIONS,
      group: 'medium',
    },
    { key: 'particles', label: 'Painted Strands', type: 'slider', min: 200, max: 6000, step: 100, group: 'composition' },
    { key: 'stepsPerStrand', label: 'Strand Length', type: 'slider', min: 15, max: 220, step: 5, group: 'composition' },
    { key: 'noiseScale', label: 'Field Frequency', type: 'slider', min: 0.3, max: 8.0, step: 0.1, group: 'composition' },
    { key: 'turbulence', label: 'Curl Swirl', type: 'slider', min: 0.1, max: 4.0, step: 0.1, group: 'composition' },
    { key: 'inkDensity', label: 'Paint & Ink Load', type: 'slider', min: 0.2, max: 3.2, step: 0.05, group: 'medium' },
    { key: 'secondaryRatio', label: 'Second Paint Mix', type: 'slider', min: 0, max: 1.0, step: 0.02, group: 'medium' },
    { key: 'stippleMode', label: 'Wide Brush Wake Mode', type: 'toggle', group: 'medium' },
    { key: 'paperTooth', label: 'Paper Grain Bite', type: 'slider', min: 0.1, max: 1.6, step: 0.05, group: 'paper' },
  ],
  presets: [
    {
      id: 'flow-ink-swell',
      name: 'Sumi Charcoal Current',
      seed: 'sumi-wind-08',
      paletteId: 'charcoal-rag',
      aspectId: '3:4',
      params: {
        paintMedium: 'intaglio-charcoal',
        particles: 1700,
        stepsPerStrand: 72,
        noiseScale: 2.0,
        turbulence: 1.2,
        inkDensity: 1.28,
        secondaryRatio: 0.18,
        stippleMode: false,
        paperTooth: 0.9,
      },
    },
    {
      id: 'flow-crimson-oil',
      name: 'Alizarin Oil Impasto Swell',
      seed: 'crimson-flow-14',
      paletteId: 'alizarin-intaglio',
      aspectId: '1:2',
      params: {
        paintMedium: 'oil-impasto',
        particles: 1500,
        stepsPerStrand: 75,
        noiseScale: 2.3,
        turbulence: 1.35,
        inkDensity: 1.38,
        secondaryRatio: 0.48,
        stippleMode: true,
        paperTooth: 0.92,
      },
    },
    {
      id: 'flow-prussian-watercolor',
      name: 'Prussian Aquarelle Tide',
      seed: 'prussian-tide-31',
      paletteId: 'prussian-copper',
      aspectId: '4:3',
      params: {
        paintMedium: 'watercolor',
        particles: 1550,
        stepsPerStrand: 70,
        noiseScale: 1.85,
        turbulence: 1.1,
        inkDensity: 1.32,
        secondaryRatio: 0.45,
        stippleMode: true,
        paperTooth: 0.94,
      },
    },
  ],
  createSession({ ctx, width, height, unit, rng, palette, params }) {
    paintArchivalPaper(ctx, width, height, palette, rng, params.paperTooth * 0.42);

    const fRng = rng.fork('flow');
    const noise = createNoise2D(rng.fork('flow-noise'));
    const ox = fRng.range(-40, 40);
    const oy = fRng.range(-40, 40);
    const margin = Math.max(22, Math.min(width, height) * 0.05);

    const totalSteps = Math.round(clamp(params.particles, 200, 6000));
    const strandSteps = Math.round(clamp(params.stepsPerStrand, 15, 220));
    const scale = clamp(params.noiseScale, 0.3, 8.0) / (Math.min(width, height) * 0.72);
    const swirl = clamp(params.turbulence, 0.1, 4.0);
    const stepLen = 3.2 * unit;
    const activeMedium: PaintMediumId = params.paintMedium ?? 'intaglio-charcoal';

    const imgData = ctx.getImageData(0, 0, width, height);
    const pixels = imgData.data;
    const basePaperPixels = new Uint8ClampedArray(pixels);

    const surface = createPainterlySurface({
      width,
      height,
      unit,
      rng: rng.fork('flow-surface'),
      palette,
      pixels,
      basePaperPixels,
      toothBite: clamp(params.paperTooth, 0.1, 1.6),
    });

    const curlAngle = (x: number, y: number): number => {
      const eps = 2.0;
      const n1 = noise(ox + x * scale, oy + (y + eps) * scale);
      const n2 = noise(ox + x * scale, oy + (y - eps) * scale);
      const n3 = noise(ox + (x + eps) * scale, oy + y * scale);
      const n4 = noise(ox + (x - eps) * scale, oy + y * scale);
      const dx = (n1 - n2) * swirl;
      const dy = -(n3 - n4) * swirl;
      const secondary = noise(ox + x * scale * 2.1 + 11.4, oy + y * scale * 2.1 - 7.2);
      return Math.atan2(dy, dx) + secondary * 0.45 * swirl;
    };

    let completedSteps = 0;

    return {
      totalSteps,
      get completedSteps() {
        return completedSteps;
      },
      step(budgetSteps: number): number {
        const end = Math.min(totalSteps, completedSteps + Math.max(1, budgetSteps));

        for (let p = completedSteps; p < end; p++) {
          let x = fRng.range(margin, width - margin);
          let y = fRng.range(margin, height - margin);
          const pig: 0 | 1 | 2 = fRng.chance(params.secondaryRatio)
            ? fRng.chance(0.5)
              ? 1
              : 2
            : 0;
          const isWakeStrand = params.stippleMode ? p % 5 === 0 : p % 11 === 0;
          const wakeW = isWakeStrand ? fRng.range(5, 16) * unit : 1.5 * unit;
          const baseLoad = (isWakeStrand ? 0.22 : 0.12) * params.inkDensity;

          for (let i = 0; i < strandSteps; i++) {
            const a = curlAngle(x, y);
            const nx = -Math.sin(a);
            const ny = Math.cos(a);
            const nextX = x + Math.cos(a) * stepLen;
            const nextY = y + Math.sin(a) * stepLen;
            if (
              nextX < margin ||
              nextX > width - margin ||
              nextY < margin ||
              nextY > height - margin
            ) {
              break;
            }
            const env = Math.sin((i / strandSteps) * Math.PI);
            const load = baseLoad * env;

            for (let sub = 0; sub < 2; sub++) {
              const px = lerp(x, nextX, sub * 0.5);
              const py = lerp(y, nextY, sub * 0.5);
              surface.depositMediumPixel(
                Math.round(px),
                Math.round(py),
                load,
                isWakeStrand ? load * 0.5 : 0,
                pig,
                activeMedium,
                0.08,
                i * 0.15,
                1.0,
              );
              if (isWakeStrand) {
                const slices = Math.max(2, Math.round(wakeW / (1.2 * Math.max(0.6, unit))));
                for (let w = 1; w <= slices; w++) {
                  const dNorm = w / slices;
                  const d = dNorm * wakeW;
                  const fall = Math.pow(1 - dNorm, 1.55);
                  surface.depositMediumPixel(
                    Math.round(px + nx * d),
                    Math.round(py + ny * d),
                    0,
                    load * 0.55 * fall,
                    pig,
                    activeMedium,
                    dNorm,
                    dNorm * 4 + i * 0.08,
                    1.0,
                  );
                }
              }
            }

            x = nextX;
            y = nextY;
          }
        }

        ctx.putImageData(imgData, 0, 0);
        completedSteps = end;
        return completedSteps / totalSteps;
      },
    };
  },
};
