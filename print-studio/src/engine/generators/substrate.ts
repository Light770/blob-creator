import {
  PAINT_MEDIUM_OPTIONS,
  createPainterlySurface,
  type PaintMediumId,
} from '../brushEngine';
import { paintArchivalPaper } from '../paper';
import { clamp, lerp } from '../prng';
import type { PrintGenerator } from '../types';

export interface SubstrateParams extends Record<string, unknown> {
  angleMode: 'orthogonal' | 'crystal' | 'organic';
  paintMedium: PaintMediumId;
  maxCracks: number;
  iterations: number;
  sandReach: number;
  inkDensity: number;
  secondaryRatio: number;
  paperTooth: number;
}

interface Crack {
  x: number;
  y: number;
  angle: number;
  pigment: 0 | 1 | 2;
  alive: boolean;
}

export const substrateGenerator: PrintGenerator<SubstrateParams> = {
  id: 'substrate',
  name: 'Substrate Fracture & Wash',
  shortName: 'Substrate',
  tagline: 'Collision-stopped crystal cracks with directional watercolor, impasto, or charcoal sand washes',
  description:
    'Autonomous crystal fractures propagate until colliding with existing cracks, spawning perpendicular child cracks and sweeping physical paper-tooth watercolor, oil impasto, acrylic knife, or charcoal pigment wakes perpendicular to each fracture.',
  defaultAspect: '1:1',
  defaults: {
    angleMode: 'orthogonal',
    paintMedium: 'intaglio-charcoal',
    maxCracks: 76,
    iterations: 9000,
    sandReach: 1.15,
    inkDensity: 1.25,
    secondaryRatio: 0.36,
    paperTooth: 0.88,
  },
  controls: [
    {
      key: 'angleMode',
      label: 'Fracture Angles',
      type: 'select',
      options: [
        { value: 'orthogonal', label: '90° Architectural' },
        { value: 'crystal', label: '45°/60° Crystalline' },
        { value: 'organic', label: 'Free Organic' },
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
    { key: 'maxCracks', label: 'Active Fractures', type: 'slider', min: 8, max: 320, step: 4, group: 'composition' },
    { key: 'iterations', label: 'Growth Steps', type: 'slider', min: 1000, max: 45000, step: 500, group: 'composition' },
    { key: 'sandReach', label: 'Paint Wash Reach', type: 'slider', min: 0.1, max: 4.0, step: 0.1, group: 'medium' },
    { key: 'inkDensity', label: 'Paint & Ink Load', type: 'slider', min: 0.2, max: 3.2, step: 0.05, group: 'medium' },
    { key: 'secondaryRatio', label: 'Second Paint Mix', type: 'slider', min: 0, max: 1.0, step: 0.02, group: 'medium' },
    { key: 'paperTooth', label: 'Paper Grain Bite', type: 'slider', min: 0.1, max: 1.6, step: 0.05, group: 'paper' },
  ],
  presets: [
    {
      id: 'sub-city-plates',
      name: 'Architectural Charcoal Fracture',
      seed: 'substrate-11',
      paletteId: 'charcoal-rag',
      aspectId: '1:1',
      params: {
        angleMode: 'orthogonal',
        paintMedium: 'intaglio-charcoal',
        maxCracks: 76,
        iterations: 10000,
        sandReach: 1.2,
        inkDensity: 1.28,
        secondaryRatio: 0.25,
        paperTooth: 0.9,
      },
    },
    {
      id: 'sub-crimson-shards',
      name: 'Crimson Crystal Oil Impasto',
      seed: 'crystal-29',
      paletteId: 'alizarin-intaglio',
      aspectId: '3:4',
      params: {
        angleMode: 'crystal',
        paintMedium: 'oil-impasto',
        maxCracks: 88,
        iterations: 11000,
        sandReach: 1.35,
        inkDensity: 1.35,
        secondaryRatio: 0.48,
        paperTooth: 0.92,
      },
    },
    {
      id: 'sub-prussian-watercolor',
      name: 'Prussian Aquarelle Shards',
      seed: 'litho-04',
      paletteId: 'prussian-copper',
      aspectId: '4:3',
      params: {
        angleMode: 'orthogonal',
        paintMedium: 'watercolor',
        maxCracks: 68,
        iterations: 9500,
        sandReach: 1.5,
        inkDensity: 1.3,
        secondaryRatio: 0.44,
        paperTooth: 0.94,
      },
    },
    {
      id: 'sub-vermilion-knife',
      name: 'Acrylic Knife Organic Cracks',
      seed: 'knife-crack-19',
      paletteId: 'vermilion-sumi',
      aspectId: '1:1',
      params: {
        angleMode: 'organic',
        paintMedium: 'acrylic-knife',
        maxCracks: 82,
        iterations: 10500,
        sandReach: 1.3,
        inkDensity: 1.4,
        secondaryRatio: 0.46,
        paperTooth: 0.92,
      },
    },
  ],
  createSession({ ctx, width, height, unit, rng, palette, params }) {
    paintArchivalPaper(ctx, width, height, palette, rng, params.paperTooth * 0.42);

    const sRng = rng.fork('substrate');
    const margin = Math.max(20, Math.min(width, height) * 0.048);
    const gridW = 280;
    const gridH = Math.max(120, Math.round((height / width) * gridW));
    const cgrid = new Int16Array(gridW * gridH).fill(-1);

    const imgData = ctx.getImageData(0, 0, width, height);
    const pixels = imgData.data;
    const basePaperPixels = new Uint8ClampedArray(pixels);
    const activeMedium: PaintMediumId = params.paintMedium ?? 'intaglio-charcoal';

    const surface = createPainterlySurface({
      width,
      height,
      unit,
      rng: rng.fork('substrate-surface'),
      palette,
      pixels,
      basePaperPixels,
      toothBite: clamp(params.paperTooth, 0.1, 1.6),
    });

    const toGrid = (x: number, y: number): [number, number] => [
      Math.floor(((x - margin) / (width - margin * 2)) * gridW),
      Math.floor(((y - margin) / (height - margin * 2)) * gridH),
    ];

    const pickPigment = (): 0 | 1 | 2 =>
      sRng.chance(params.secondaryRatio) ? (sRng.chance(0.5) ? 1 : 2) : 0;

    for (let k = 0; k < 14; k++) {
      const gx = sRng.int(8, gridW - 9);
      const gy = sRng.int(8, gridH - 9);
      cgrid[gy * gridW + gx] = sRng.int(0, 359);
    }

    const cracks: Crack[] = [];
    const maxCracks = Math.round(clamp(params.maxCracks, 8, 320));
    const totalSteps = Math.round(clamp(params.iterations, 1000, 45000));
    const stepLen = 2.1 * unit;

    const spawnCrack = () => {
      if (cracks.length >= maxCracks) return;
      for (let tries = 0; tries < 220; tries++) {
        const gx = sRng.int(2, gridW - 3);
        const gy = sRng.int(2, gridH - 3);
        const existing = cgrid[gy * gridW + gx];
        if (existing >= 0) {
          const baseDeg = existing;
          const delta =
            params.angleMode === 'orthogonal'
              ? sRng.pick([-90, 90]) + sRng.range(-1.8, 1.8)
              : params.angleMode === 'crystal'
                ? sRng.pick([-90, -60, -45, 45, 60, 90]) + sRng.range(-2, 2)
                : sRng.range(-115, 115);
          const deg = ((baseDeg + delta) % 360 + 360) % 360;
          const x = margin + ((gx + 0.5) / gridW) * (width - margin * 2);
          const y = margin + ((gy + 0.5) / gridH) * (height - margin * 2);
          cracks.push({
            x,
            y,
            angle: (deg * Math.PI) / 180,
            pigment: pickPigment(),
            alive: true,
          });
          return;
        }
      }
    };

    for (let i = 0; i < 8; i++) spawnCrack();

    const paintSandWash = (crack: Crack, stepIdx: number) => {
      const perp = crack.angle + Math.PI * 0.5;
      const maxDist = 175 * unit * clamp(params.sandReach, 0.1, 4.0);
      let rx = crack.x;
      let ry = crack.y;
      const probeStep = 4 * unit;
      let dist = 0;

      while (dist < maxDist) {
        rx += Math.cos(perp) * probeStep;
        ry += Math.sin(perp) * probeStep;
        dist += probeStep;
        const [gx, gy] = toGrid(rx, ry);
        if (gx < 0 || gx >= gridW || gy < 0 || gy >= gridH) break;
        if (cgrid[gy * gridW + gx] >= 0) break;
      }

      if (dist < 6 * unit) return;
      const samples = 22;
      for (let i = 0; i < samples; i++) {
        const u = Math.pow(i / samples, 1.25);
        const px = Math.round(crack.x + Math.cos(perp) * dist * u);
        const py = Math.round(crack.y + Math.sin(perp) * dist * u);
        const fall = Math.pow(1 - u, 1.55);
        const load = clamp(fall * 0.16 * params.inkDensity, 0.008, 0.48);
        surface.depositMediumPixel(
          px,
          py,
          0,
          load,
          crack.pigment,
          activeMedium,
          u,
          u * 6 + stepIdx * 0.05,
          1.0,
        );
      }
    };

    let completedSteps = 0;

    return {
      totalSteps,
      get completedSteps() {
        return completedSteps;
      },
      step(budgetSteps: number): number {
        const end = Math.min(totalSteps, completedSteps + Math.max(1, budgetSteps));

        for (let s = completedSteps; s < end; s++) {
          if (cracks.length === 0) spawnCrack();
          const crack = cracks[s % cracks.length];
          if (!crack || !crack.alive) continue;

          const nx = crack.x + Math.cos(crack.angle) * stepLen;
          const ny = crack.y + Math.sin(crack.angle) * stepLen;

          // Deposit crisp fracture core line into physical paper-tooth surface
          for (let k = 0; k <= 2; k++) {
            const f = k / 2;
            const ix = Math.round(lerp(crack.x, nx, f));
            const iy = Math.round(lerp(crack.y, ny, f));
            surface.depositMediumPixel(
              ix,
              iy,
              0.38 * params.inkDensity,
              0.12 * params.inkDensity,
              0,
              activeMedium,
              0.05,
              s * 0.1,
              1.0,
            );
          }

          crack.x = nx;
          crack.y = ny;

          if (s % 2 === 0) paintSandWash(crack, s);

          const [gx, gy] = toGrid(nx, ny);
          if (gx < 0 || gx >= gridW || gy < 0 || gy >= gridH) {
            crack.alive = false;
            spawnCrack();
            spawnCrack();
            continue;
          }

          const cell = cgrid[gy * gridW + gx];
          const deg = Math.round((((crack.angle * 180) / Math.PI) % 360 + 360) % 360);
          if (cell < 0 || Math.abs(cell - deg) < 6) {
            cgrid[gy * gridW + gx] = deg;
          } else {
            crack.alive = false;
            spawnCrack();
            spawnCrack();
          }
        }

        ctx.putImageData(imgData, 0, 0);
        completedSteps = end;
        return completedSteps / totalSteps;
      },
    };
  },
};
