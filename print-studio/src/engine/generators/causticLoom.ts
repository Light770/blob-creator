import {
  PAINT_MEDIUM_OPTIONS,
  createPainterlySurface,
  type PaintMediumId,
} from '../brushEngine';
import { paintArchivalPaper } from '../paper';
import { clamp, createNoise2D, lerp } from '../prng';
import type { PrintGenerator } from '../types';

export interface CausticLoomParams extends Record<string, unknown> {
  emitter: 'top' | 'diagonal' | 'radial';
  paintMedium: PaintMediumId;
  rays: number;
  refraction: number;
  lensScale: number;
  inkDensity: number;
  secondaryRatio: number;
  paperTooth: number;
}

export const causticLoomGenerator: PrintGenerator<CausticLoomParams> = {
  id: 'caustic-loom',
  name: 'Refractive Caustic Loom',
  shortName: 'Caustics',
  tagline: '2D optical ray tracing through refractive lenses rendered with fine-art painting media',
  description:
    'Shoots closely spaced light rays across a 2D refractive index landscape (∇n), focusing into optical caustics and painterly shadow cusps in charcoal, watercolor aquarelle, oil impasto, or gouache.',
  defaultAspect: '1:1',
  defaults: {
    emitter: 'diagonal',
    paintMedium: 'intaglio-charcoal',
    rays: 1100,
    refraction: 1.2,
    lensScale: 2.2,
    inkDensity: 1.25,
    secondaryRatio: 0.38,
    paperTooth: 0.88,
  },
  controls: [
    {
      key: 'emitter',
      label: 'Ray Source',
      type: 'select',
      options: [
        { value: 'diagonal', label: 'Diagonal Sheet' },
        { value: 'top', label: 'Parallel Curtain' },
        { value: 'radial', label: 'Focal Point' },
      ],
      group: 'composition',
    },
    {
      key: 'paintMedium',
      label: 'Painting Medium',
      type: 'select',
      options: PAINT_MEDIUM_OPTIONS,
      group: 'medium',
    },
    { key: 'rays', label: 'Ray Count', type: 'slider', min: 150, max: 4500, step: 100, group: 'composition' },
    { key: 'refraction', label: 'Refractive Index', type: 'slider', min: 0.05, max: 4.5, step: 0.05, group: 'composition' },
    { key: 'lensScale', label: 'Lens Frequency', type: 'slider', min: 0.3, max: 7.0, step: 0.1, group: 'composition' },
    { key: 'inkDensity', label: 'Paint & Ink Load', type: 'slider', min: 0.2, max: 3.2, step: 0.05, group: 'medium' },
    { key: 'secondaryRatio', label: 'Chromatic Split', type: 'slider', min: 0, max: 1.0, step: 0.02, group: 'medium' },
    { key: 'paperTooth', label: 'Paper Grain Bite', type: 'slider', min: 0.1, max: 1.6, step: 0.05, group: 'paper' },
  ],
  presets: [
    {
      id: 'caustic-glass-veil',
      name: 'Charcoal Optical Veil',
      seed: 'lens-07',
      paletteId: 'charcoal-rag',
      aspectId: '1:1',
      params: {
        emitter: 'diagonal',
        paintMedium: 'intaglio-charcoal',
        rays: 1200,
        refraction: 1.25,
        lensScale: 2.0,
        inkDensity: 1.28,
        secondaryRatio: 0.2,
        paperTooth: 0.9,
      },
    },
    {
      id: 'caustic-crimson-watercolor',
      name: 'Watercolor Chromatic Prism',
      seed: 'prism-33',
      paletteId: 'alizarin-intaglio',
      aspectId: '1:2',
      params: {
        emitter: 'top',
        paintMedium: 'watercolor',
        rays: 1300,
        refraction: 1.45,
        lensScale: 2.4,
        inkDensity: 1.35,
        secondaryRatio: 0.52,
        paperTooth: 0.92,
      },
    },
    {
      id: 'caustic-silver-burst',
      name: 'Dark Star Gouache Caustic',
      seed: 'nova-12',
      paletteId: 'obsidian-silver',
      aspectId: '1:1',
      params: {
        emitter: 'radial',
        paintMedium: 'gouache-pastel',
        rays: 1150,
        refraction: 1.35,
        lensScale: 2.2,
        inkDensity: 1.22,
        secondaryRatio: 0.4,
        paperTooth: 0.86,
      },
    },
  ],
  createSession({ ctx, width, height, unit, rng, palette, params }) {
    paintArchivalPaper(ctx, width, height, palette, rng, params.paperTooth * 0.42);

    const cRng = rng.fork('caustic');
    const noise = createNoise2D(rng.fork('caustic-lens'));
    const ox = cRng.range(-30, 30);
    const oy = cRng.range(-30, 30);
    const margin = Math.max(20, Math.min(width, height) * 0.048);

    const totalSteps = Math.round(clamp(params.rays, 150, 4500));
    const scale = clamp(params.lensScale, 0.3, 7.0) / (Math.min(width, height) * 0.85);
    const refr = clamp(params.refraction, 0.05, 4.5) * 0.045;
    const stepLen = 5.0 * unit;
    const maxRaySteps = Math.ceil((Math.hypot(width, height) * 1.15) / stepLen);
    const eps = 3.0;
    const activeMedium: PaintMediumId = params.paintMedium ?? 'intaglio-charcoal';

    const imgData = ctx.getImageData(0, 0, width, height);
    const pixels = imgData.data;
    const basePaperPixels = new Uint8ClampedArray(pixels);

    const surface = createPainterlySurface({
      width,
      height,
      unit,
      rng: rng.fork('caustic-surface'),
      palette,
      pixels,
      basePaperPixels,
      toothBite: clamp(params.paperTooth, 0.1, 1.6),
    });

    let completedSteps = 0;

    return {
      totalSteps,
      get completedSteps() {
        return completedSteps;
      },
      step(budgetSteps: number): number {
        const end = Math.min(totalSteps, completedSteps + Math.max(1, budgetSteps));

        for (let r = completedSteps; r < end; r++) {
          const u = r / totalSteps;
          const isChromatic = cRng.chance(params.secondaryRatio);
          const pig: 0 | 1 | 2 = isChromatic ? (r % 2 === 0 ? 1 : 2) : 0;
          const localRefr = isChromatic ? refr * 1.18 : refr;
          const isEnvelope = r % 14 === 0;

          let x: number;
          let y: number;
          let vx: number;
          let vy: number;

          if (params.emitter === 'radial') {
            x = width * 0.5 + cRng.range(-4, 4) * unit;
            y = height * 0.5 + cRng.range(-4, 4) * unit;
            const a = u * Math.PI * 2 + cRng.range(-0.002, 0.002);
            vx = Math.cos(a) * stepLen;
            vy = Math.sin(a) * stepLen;
          } else if (params.emitter === 'top') {
            x = margin + u * (width - margin * 2);
            y = margin;
            vx = 0;
            vy = stepLen;
          } else {
            const diagSpan = (width + height) * 0.9;
            const t = u * diagSpan;
            x = margin + Math.max(0, t - height * 0.55);
            y = margin + Math.max(0, height * 0.55 - t);
            const a = Math.PI * 0.25;
            vx = Math.cos(a) * stepLen;
            vy = Math.sin(a) * stepLen;
          }

          const baseLoad = (isEnvelope ? 0.19 : 0.085) * params.inkDensity;

          for (let s = 0; s < maxRaySteps; s++) {
            const gx =
              noise(ox + (x + eps) * scale, oy + y * scale) -
              noise(ox + (x - eps) * scale, oy + y * scale);
            const gy =
              noise(ox + x * scale, oy + (y + eps) * scale) -
              noise(ox + x * scale, oy + (y - eps) * scale);

            vx += gx * localRefr * stepLen * 12;
            vy += gy * localRefr * stepLen * 12;
            const mag = Math.hypot(vx, vy) || 1;
            vx = (vx / mag) * stepLen;
            vy = (vy / mag) * stepLen;

            const nextX = x + vx;
            const nextY = y + vy;
            if (
              nextX < margin ||
              nextX > width - margin ||
              nextY < margin ||
              nextY > height - margin
            ) {
              break;
            }

            const nx = -vy / stepLen;
            const ny = vx / stepLen;

            for (let sub = 0; sub < 2; sub++) {
              const px = lerp(x, nextX, sub * 0.5);
              const py = lerp(y, nextY, sub * 0.5);
              surface.depositMediumPixel(
                Math.round(px),
                Math.round(py),
                baseLoad,
                isEnvelope ? baseLoad * 0.45 : 0,
                pig,
                activeMedium,
                0.08,
                s * 0.12,
                1.0,
              );
              if (isEnvelope) {
                for (let w = 1; w <= 5; w++) {
                  const dNorm = w / 5;
                  const d = w * 1.45 * unit;
                  const fall = Math.pow(1 - dNorm, 1.5);
                  surface.depositMediumPixel(
                    Math.round(px + nx * d),
                    Math.round(py + ny * d),
                    0,
                    baseLoad * 0.52 * fall,
                    pig,
                    activeMedium,
                    dNorm,
                    dNorm * 3 + s * 0.1,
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
