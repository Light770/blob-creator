import {
  PAINT_MEDIUM_OPTIONS,
  createPainterlySurface,
  smoothstep,
  type PaintMediumId,
} from '../brushEngine';
import { paintArchivalPaper } from '../paper';
import { clamp, createNoise2D, lerp } from '../prng';
import type { PrintGenerator } from '../types';

export interface PainterlyAtelierParams extends Record<string, unknown> {
  pathTopology:
    | 'caustic-flow'
    | 'fracture-harmony'
    | 'attractor-chords'
    | 'vortex-strata'
    | 'botanical-veins'
    | 'catenary-plumes';
  underWashMedium: PaintMediumId;
  overStrokeMedium: PaintMediumId;
  strands: number;
  flowCoupling: number;
  wakeWidth: number;
  wakeShare: number;
  inkDensity: number;
  secondaryRatio: number;
  borderWeight: number;
  deckle: number;
  paperTooth: number;
}

interface Pt {
  x: number;
  y: number;
}

interface PathRibbon {
  pts: Pt[];
  isWakeBearing: boolean;
  wakeWidthPx: number;
  coreHalfW: number;
  load: number;
  pigment: 0 | 1 | 2;
  backRatio: number;
  seed: number;
}

export const painterlyAtelierGenerator: PrintGenerator<PainterlyAtelierParams> = {
  id: 'painterly-atelier',
  name: 'Multi-Medium Path-Tracing Atelier',
  shortName: 'Painterly Atelier',
  tagline: 'Combines hybrid path-tracing topologies with layered watercolor, oil impasto, acrylic knife & charcoal media',
  description:
    'Synthesizes six hybrid path-tracing algorithms (Refractive Caustic + Curl Flow, Substrate Crystal + Harmonograph, Strange Attractor + Swept Chords, Vortex Oculi + Fault Strata, Botanical Venation + Wet Wash, and Catenary Ribbons) and renders them with dual-layer painting physics: a broad under-wash medium topped by a textured over-stroke medium.',
  defaultAspect: '1:1',
  defaults: {
    pathTopology: 'caustic-flow',
    underWashMedium: 'watercolor',
    overStrokeMedium: 'oil-impasto',
    strands: 420,
    flowCoupling: 1.25,
    wakeWidth: 1.3,
    wakeShare: 0.26,
    inkDensity: 1.35,
    secondaryRatio: 0.46,
    borderWeight: 1.15,
    deckle: 10,
    paperTooth: 0.92,
  },
  controls: [
    {
      key: 'pathTopology',
      label: 'Hybrid Path-Tracing Engine',
      type: 'select',
      options: [
        { value: 'caustic-flow', label: 'Caustic Rays × Curl Flow' },
        { value: 'fracture-harmony', label: 'Crystal Cracks × Harmonograph' },
        { value: 'attractor-chords', label: 'Clifford Attractor × Swept Chords' },
        { value: 'vortex-strata', label: 'Orbital Vortex × Fault Strata' },
        { value: 'botanical-veins', label: 'Botanical Venation × Wet Plumes' },
        { value: 'catenary-plumes', label: 'Suspended Catenary Drapery' },
      ],
      group: 'composition',
    },
    {
      key: 'underWashMedium',
      label: 'Under-Wash Wake Medium',
      type: 'select',
      options: PAINT_MEDIUM_OPTIONS,
      group: 'medium',
    },
    {
      key: 'overStrokeMedium',
      label: 'Over-Stroke & Ridge Medium',
      type: 'select',
      options: PAINT_MEDIUM_OPTIONS,
      group: 'medium',
    },
    { key: 'strands', label: 'Traced Path Count', type: 'slider', min: 120, max: 1100, step: 20, group: 'composition' },
    { key: 'flowCoupling', label: 'Field Coupling & Swirl', type: 'slider', min: 0.2, max: 3.0, step: 0.05, group: 'composition' },
    { key: 'wakeWidth', label: 'Brush & Wash Spread', type: 'slider', min: 0.3, max: 3.0, step: 0.05, group: 'composition' },
    { key: 'wakeShare', label: 'Painted Wake Share', type: 'slider', min: 0.06, max: 0.65, step: 0.02, group: 'composition' },
    { key: 'inkDensity', label: 'Pigment & Medium Load', type: 'slider', min: 0.3, max: 3.0, step: 0.05, group: 'medium' },
    { key: 'secondaryRatio', label: 'Second Paint Mix', type: 'slider', min: 0, max: 1.0, step: 0.02, group: 'medium' },
    { key: 'borderWeight', label: 'Gallery Frame Vignette', type: 'slider', min: 0, max: 2.5, step: 0.05, group: 'paper' },
    { key: 'deckle', label: 'Deckled Edge Fray', type: 'slider', min: 0, max: 36, step: 1, unit: 'px', group: 'paper' },
    { key: 'paperTooth', label: 'Canvas & Paper Tooth', type: 'slider', min: 0.1, max: 1.6, step: 0.05, group: 'paper' },
  ],
  presets: [
    {
      id: 'atelier-aquarelle-impasto',
      name: 'Watercolor Wash + Oil Impasto',
      seed: 'turner-atelier-12',
      paletteId: 'alizarin-intaglio',
      aspectId: '1:1',
      params: {
        pathTopology: 'caustic-flow',
        underWashMedium: 'watercolor',
        overStrokeMedium: 'oil-impasto',
        strands: 440,
        flowCoupling: 1.28,
        wakeWidth: 1.35,
        wakeShare: 0.26,
        inkDensity: 1.38,
        secondaryRatio: 0.48,
        borderWeight: 1.15,
        deckle: 10,
        paperTooth: 0.92,
      },
    },
    {
      id: 'atelier-knife-fracture',
      name: 'Acrylic Knife × Crystal Harmony',
      seed: 'richter-blade-29',
      paletteId: 'vermilion-sumi',
      aspectId: '3:4',
      params: {
        pathTopology: 'fracture-harmony',
        underWashMedium: 'acrylic-knife',
        overStrokeMedium: 'intaglio-charcoal',
        strands: 400,
        flowCoupling: 1.18,
        wakeWidth: 1.42,
        wakeShare: 0.28,
        inkDensity: 1.44,
        secondaryRatio: 0.46,
        borderWeight: 1.2,
        deckle: 11,
        paperTooth: 0.94,
      },
    },
    {
      id: 'atelier-attractor-cobalt',
      name: 'Ultramarine Attractor Aquarelle',
      seed: 'clifford-wash-08',
      paletteId: 'cobalt-chalk',
      aspectId: '1:1',
      params: {
        pathTopology: 'attractor-chords',
        underWashMedium: 'watercolor',
        overStrokeMedium: 'gouache-pastel',
        strands: 460,
        flowCoupling: 1.4,
        wakeWidth: 1.38,
        wakeShare: 0.28,
        inkDensity: 1.35,
        secondaryRatio: 0.54,
        borderWeight: 1.1,
        deckle: 10,
        paperTooth: 0.9,
      },
    },
    {
      id: 'atelier-vortex-oil',
      name: 'Ochre Oil Impasto Vortex',
      seed: 'impasto-vortex-19',
      paletteId: 'ochre-umber',
      aspectId: '1:2',
      params: {
        pathTopology: 'vortex-strata',
        underWashMedium: 'oil-impasto',
        overStrokeMedium: 'intaglio-charcoal',
        strands: 450,
        flowCoupling: 1.32,
        wakeWidth: 1.4,
        wakeShare: 0.26,
        inkDensity: 1.45,
        secondaryRatio: 0.5,
        borderWeight: 1.25,
        deckle: 11,
        paperTooth: 0.95,
      },
    },
    {
      id: 'atelier-botanical-sumi',
      name: 'Botanical Venation & Wet Gouache',
      seed: 'venation-leaf-34',
      paletteId: 'forest-litho',
      aspectId: '3:4',
      params: {
        pathTopology: 'botanical-veins',
        underWashMedium: 'watercolor',
        overStrokeMedium: 'gouache-pastel',
        strands: 420,
        flowCoupling: 1.22,
        wakeWidth: 1.32,
        wakeShare: 0.28,
        inkDensity: 1.36,
        secondaryRatio: 0.45,
        borderWeight: 1.12,
        deckle: 10,
        paperTooth: 0.9,
      },
    },
    {
      id: 'atelier-catenary-violet',
      name: 'Catenary Silk & Iron Gall',
      seed: 'catenary-plume-41',
      paletteId: 'violet-iron',
      aspectId: '1:1',
      params: {
        pathTopology: 'catenary-plumes',
        underWashMedium: 'mixed-atelier',
        overStrokeMedium: 'oil-impasto',
        strands: 410,
        flowCoupling: 1.26,
        wakeWidth: 1.36,
        wakeShare: 0.25,
        inkDensity: 1.38,
        secondaryRatio: 0.48,
        borderWeight: 1.18,
        deckle: 10,
        paperTooth: 0.92,
      },
    },
  ],
  createSession({ ctx, width, height, unit, rng, palette, params }) {
    paintArchivalPaper(ctx, width, height, palette, rng, params.paperTooth * 0.42);

    const aRng = rng.fork('painterly-atelier-v1');
    const fieldNoise = createNoise2D(rng.fork('atelier-field'));
    const edgeNoise = createNoise2D(rng.fork('atelier-deckle'));
    const strokeNoise = createNoise2D(rng.fork('atelier-stroke'));

    const margin = Math.max(24, Math.min(width, height) * 0.055);
    const minX = margin;
    const maxX = width - margin;
    const minY = margin;
    const maxY = height - margin;
    const boxW = maxX - minX;
    const boxH = maxY - minY;
    const minBox = Math.min(boxW, boxH);

    const strandCount = Math.round(clamp(params.strands, 120, 1100));
    const coupling = clamp(params.flowCoupling, 0.2, 3.0);
    const wakeSpread = clamp(params.wakeWidth, 0.3, 3.0);
    const wakeShare = clamp(params.wakeShare, 0.06, 0.65);
    const inkLoad = clamp(params.inkDensity, 0.3, 3.0);
    const secRatio = clamp(params.secondaryRatio, 0, 1.0);
    const borderW = clamp(params.borderWeight, 0, 2.5);
    const decklePx = clamp(params.deckle, 0, 36) * unit;
    const toothBite = clamp(params.paperTooth, 0.1, 1.6);

    const underMedium: PaintMediumId = params.underWashMedium ?? 'watercolor';
    const overMedium: PaintMediumId = params.overStrokeMedium ?? 'oil-impasto';

    const imgData = ctx.getImageData(0, 0, width, height);
    const pixels = imgData.data;
    const basePaperPixels = new Uint8ClampedArray(pixels);

    const surface = createPainterlySurface({
      width,
      height,
      unit,
      rng: rng.fork('atelier-surface'),
      palette,
      pixels,
      basePaperPixels,
      toothBite,
    });
    const invUnit = surface.invUnit;

    // 1. Deckled Plate Bounds
    const wallOffset = (wallId: number, t: number): number => {
      if (decklePx < 0.2) return 0;
      const base = wallId * 19.7;
      const w1 = edgeNoise(base + t * 4.2, wallId * 2.9) * 0.45;
      const w2 = edgeNoise(base + t * 14.5, wallId * 8.1) * 0.34;
      const w3 = edgeNoise(base + t * 38.0, wallId * 16.7) * 0.21;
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

    const deckledWallPt = (wall: number, t: number, inset = 0): Pt => {
      const u = clamp(t, 0, 1);
      const off = wallOffset(wall, u);
      if (wall === 0) return { x: minX + u * boxW, y: minY + off + inset };
      if (wall === 1) return { x: maxX + off - inset, y: minY + u * boxH };
      if (wall === 2) return { x: minX + u * boxW, y: maxY + off - inset };
      return { x: minX + off + inset, y: minY + u * boxH };
    };

    const computeEdgeFade = (ix: number, iy: number): number => {
      const overL = leftEdge[iy] - ix;
      const overR = ix - rightEdge[iy];
      const overT = topEdge[ix] - iy;
      const overB = iy - botEdge[ix];
      const maxOver = Math.max(overL, overR, overT, overB);
      if (maxOver <= 0) return 1.0;
      const hEdge = surface.samplePaperH(ix, iy);
      const allowReach = (0.15 + hEdge * 0.85) * Math.min(5.5 * unit, Math.max(2 * unit, decklePx * 0.42));
      if (maxOver > allowReach) return 0;
      return 1.0 - maxOver / allowReach;
    };

    // 2. Hybrid Path-Tracing Vector Field & Focal Anchors
    const ox = aRng.range(-35, 35);
    const oy = aRng.range(-35, 35);
    const vortexCx = minX + boxW * aRng.range(0.36, 0.64);
    const vortexCy = minY + boxH * aRng.range(0.36, 0.64);
    const vortexR = minBox * aRng.range(0.22, 0.30);

    // Clifford / Pickover strange attractor coefficients
    const clA = aRng.range(1.45, 1.85) * (aRng.chance(0.5) ? 1 : -1);
    const clB = aRng.range(1.5, 1.95);
    const clC = aRng.range(0.85, 1.25);
    const clD = aRng.range(0.75, 1.2);

    // Tiered strata horizons for vortex-strata & fracture-harmony
    const strataY = [
      minY + boxH * aRng.range(0.22, 0.30),
      minY + boxH * aRng.range(0.46, 0.56),
      minY + boxH * aRng.range(0.70, 0.80),
    ];

    const pickPigment = (x: number, y: number, boost = 0): 0 | 1 | 2 => {
      if (secRatio <= 0.01) return 0;
      const u = clamp((x - minX) / boxW, 0, 1);
      const v = clamp((y - minY) / boxH, 0, 1);
      const n = fieldNoise(ox + u * 2.4, oy + v * 2.4) * 0.5 + 0.5;
      const prob = clamp((n * 0.72 + 0.25 + boost) * secRatio * 1.35, 0, 0.94);
      if (aRng.chance(prob)) return aRng.chance(0.5) ? 1 : 2;
      return 0;
    };

    /**
     * Traces a multi-point curvilinear ribbon using the selected hybrid path-tracing topology!
     */
    const traceHybridPath = (idx: number): Pt[] => {
      const uIdx = idx / Math.max(1, strandCount - 1);
      const pts: Pt[] = [];
      const stepLen = 5.5 * unit;

      if (params.pathTopology === 'caustic-flow') {
        // Hybrid 1: Optical Caustic Ray Launch + Divergence-Free Curl-Noise Flow Deflection
        const fromWall = idx % 3 === 0 ? 0 : idx % 3 === 1 ? 3 : 1;
        const start = deckledWallPt(fromWall, clamp(uIdx + aRng.range(-0.08, 0.08), 0.02, 0.98));
        let x = start.x;
        let y = start.y;
        let ang =
          fromWall === 0
            ? Math.PI * 0.38
            : fromWall === 3
              ? -Math.PI * 0.16
              : Math.PI * 0.82;
        ang += aRng.range(-0.22, 0.22);
        pts.push({ x, y });

        const maxSteps = Math.round(minBox / (3.8 * unit));
        for (let s = 0; s < maxSteps; s++) {
          const u = (x - minX) / boxW;
          const v = (y - minY) / boxH;
          const eps = 0.015;
          const nUp = fieldNoise(ox + u * 2.2, oy + (v + eps) * 2.2);
          const nDn = fieldNoise(ox + u * 2.2, oy + (v - eps) * 2.2);
          const nRt = fieldNoise(ox + (u + eps) * 2.2, oy + v * 2.2);
          const nLt = fieldNoise(ox + (u - eps) * 2.2, oy + v * 2.2);
          const curlAng = Math.atan2(-(nRt - nLt), nUp - nDn);
          // Blend straight optical caustic momentum with curl-noise stream
          const turn = Math.sin(curlAng - ang) * 0.065 * coupling;
          ang += turn;

          // Deflect around central luminous oculus
          const dx = x - vortexCx;
          const dy = y - vortexCy;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < vortexR * 1.15) {
            const push = Math.pow(1 - dist / (vortexR * 1.15), 1.4) * 0.14 * coupling;
            ang += (dx * Math.sin(ang) - dy * Math.cos(ang) >= 0 ? -1 : 1) * push;
          }

          x += Math.cos(ang) * stepLen;
          y += Math.sin(ang) * stepLen;
          pts.push({ x, y });
          if (x < minX - 4 * unit || x > maxX + 4 * unit || y < minY - 4 * unit || y > maxY + 4 * unit) break;
        }
        return pts;
      }

      if (params.pathTopology === 'fracture-harmony') {
        // Hybrid 2: Orthogonal/Crystalline Substrate Fracture Lines coupled with Damped Harmonograph Oscillations
        const isHarmonic = idx % 3 === 0;
        if (isHarmonic) {
          const maxSteps = 85;
          const phase = uIdx * Math.PI * 2 * coupling;
          for (let s = 0; s < maxSteps; s++) {
            const t = (s / maxSteps) * Math.PI * 3.2;
            const decay = Math.exp(-t * 0.11);
            const hx =
              0.52 * Math.sin(1.02 * t + phase) + 0.36 * Math.cos(2.98 * t - phase * 0.7);
            const hy =
              0.52 * Math.cos(1.02 * t + phase * 0.8) + 0.36 * Math.sin(2.02 * t + phase);
            pts.push({
              x: minX + boxW * (0.5 + hx * 0.46 * decay),
              y: minY + boxH * (0.5 + hy * 0.46 * decay),
            });
          }
          return pts;
        }
        // Crystalline fracture chord that snaps to an interior horizon or harmonic ridge
        const baseAngles = [0, Math.PI * 0.25, Math.PI * 0.5, -Math.PI * 0.25, Math.PI / 3];
        const ang = aRng.pick(baseAngles) + aRng.range(-0.03, 0.03) * coupling;
        let x = minX + boxW * aRng.range(0.06, 0.94);
        let y = minY + boxH * aRng.range(0.06, 0.94);
        const spanSteps = aRng.int(22, 95);
        for (let s = 0; s < spanSteps; s++) {
          const wave = Math.sin(s * 0.14 + uIdx * 9) * 1.4 * unit * coupling;
          const px = x + Math.cos(ang) * s * stepLen - Math.sin(ang) * wave;
          const py = y + Math.sin(ang) * s * stepLen + Math.cos(ang) * wave;
          if (px < minX || px > maxX || py < minY || py > maxY) break;
          pts.push({ x: px, y: py });
        }
        return pts;
      }

      if (params.pathTopology === 'attractor-chords') {
        // Hybrid 3: Clifford Strange Attractor Phase Streamlines + Swept Architectural Chords
        if (idx % 4 === 0) {
          const w1 = idx % 4;
          const w2 = (w1 + 2) % 4;
          const pA = deckledWallPt(w1, aRng.range(0.1, 0.9));
          const pB = deckledWallPt(w2, aRng.range(0.1, 0.9));
          const steps = 42;
          const bow = aRng.range(-0.08, 0.08) * minBox * coupling;
          const dx = pB.x - pA.x;
          const dy = pB.y - pA.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const b = 4 * t * (1 - t) * bow;
            pts.push({ x: lerp(pA.x, pB.x, t) + nx * b, y: lerp(pA.y, pB.y, t) + ny * b });
          }
          return pts;
        }

        let ax = aRng.range(-1.6, 1.6);
        let ay = aRng.range(-1.6, 1.6);
        let px = minX + ((ax + 2.1) / 4.2) * boxW;
        let py = minY + ((ay + 2.1) / 4.2) * boxH;
        pts.push({ x: px, y: py });

        for (let s = 0; s < 58; s++) {
          const nx = Math.sin(clA * ay) + clC * Math.cos(clA * ax);
          const ny = Math.sin(clB * ax) + clD * Math.cos(clB * ay);
          const tx = minX + clamp((nx + 2.2) / 4.4, 0.03, 0.97) * boxW;
          const ty = minY + clamp((ny + 2.2) / 4.4, 0.03, 0.97) * boxH;
          px = lerp(px, tx, 0.24 * clamp(coupling, 0.5, 1.8));
          py = lerp(py, ty, 0.24 * clamp(coupling, 0.5, 1.8));
          pts.push({ x: px, y: py });
          ax = lerp(ax, nx, 0.35);
          ay = lerp(ay, ny, 0.35);
        }
        return pts;
      }

      if (params.pathTopology === 'vortex-strata') {
        // Hybrid 4: Orbital Eclipse Vortex Ribbons intersecting Stepped Geological Fault Strata
        if (idx % 3 === 0) {
          // Horizontal / Tilted Strata Scarp
          const tier = strataY[idx % strataY.length] + aRng.range(-24, 24) * unit;
          const steps = 54;
          const tilt = aRng.range(-0.14, 0.14) * boxH;
          for (let s = 0; s <= steps; s++) {
            const u = s / steps;
            const jag =
              fieldNoise(ox + u * 6.5, oy + idx * 0.37) * 14 * unit * coupling;
            pts.push({
              x: lerp(minX, maxX, u),
              y: clamp(tier + (u - 0.5) * tilt + jag, minY, maxY),
            });
          }
          return pts;
        }
        // Orbital tangential arc wrapping around the vortex oculus
        const startAng = uIdx * Math.PI * 2 + aRng.range(-0.2, 0.2);
        const rad0 = vortexR * aRng.range(0.78, 1.65);
        const arcSpan = aRng.range(0.9, 2.2) * coupling;
        const steps = 48;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const th = startAng + t * arcSpan;
          const r = rad0 * (1 + (t - 0.5) * 0.28) + fieldNoise(th * 2.2, idx * 0.3) * 12 * unit;
          const px = vortexCx + Math.cos(th) * r;
          const py = vortexCy + Math.sin(th) * r;
          if (px >= minX && px <= maxX && py >= minY && py <= maxY) {
            pts.push({ x: px, y: py });
          }
        }
        return pts;
      }

      if (params.pathTopology === 'botanical-veins') {
        // Hybrid 5: Space-Colonization Botanical Venation & Organic Branching Plumes
        const stemCount = 3;
        const stemIdx = idx % stemCount;
        const rootX = minX + boxW * (0.22 + stemIdx * 0.28);
        const rootY = maxY - 6 * unit;
        const branchT = clamp(Math.pow(uIdx, 0.75), 0.05, 0.92);
        const spineSway = Math.sin(branchT * Math.PI * 1.4 + stemIdx * 2.1) * boxW * 0.12 * coupling;
        const bx = rootX + spineSway;
        const by = lerp(rootY, minY + boxH * 0.12, branchT);

        if (idx < 24) {
          // Primary main stem vein from bottom root to crown
          const steps = 60;
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const sw = Math.sin(t * Math.PI * 1.4 + stemIdx * 2.1) * boxW * 0.12 * coupling;
            pts.push({
              x: clamp(rootX + sw + aRng.gaussian() * 2 * unit, minX, maxX),
              y: lerp(rootY, minY + boxH * 0.1, t),
            });
          }
          return pts;
        }

        // Lateral leaf venation rib curving upward and outward from the main stem
        const side = (idx >> 1) % 2 === 0 ? 1 : -1;
        let x = bx;
        let y = by;
        let ang = -Math.PI * 0.5 + side * aRng.range(0.38, 1.05);
        const steps = aRng.int(22, 54);
        pts.push({ x, y });
        for (let s = 0; s < steps; s++) {
          const t = s / steps;
          ang += side * 0.022 * coupling * (1 - t * 0.5) + fieldNoise(x * 0.01, y * 0.01) * 0.05;
          x += Math.cos(ang) * stepLen * 0.85;
          y += Math.sin(ang) * stepLen * 0.85;
          if (x < minX || x > maxX || y < minY || y > maxY) break;
          pts.push({ x, y });
        }
        return pts;
      }

      // Hybrid 6: 'catenary-plumes' — Suspended Catenary Drapery & Pendulum Silk Arcs
      const sheet = idx % 3;
      const u0 = clamp((idx / strandCount) * 0.9 + aRng.range(-0.06, 0.06), 0.04, 0.96);
      const pA =
        sheet === 0
          ? deckledWallPt(3, u0 * 0.75)
          : sheet === 1
            ? deckledWallPt(0, u0 * 0.6)
            : deckledWallPt(3, 0.25 + u0 * 0.65);
      const pB =
        sheet === 0
          ? deckledWallPt(1, clamp(u0 * 0.75 + aRng.range(-0.15, 0.18), 0.06, 0.94))
          : sheet === 1
            ? deckledWallPt(1, clamp(0.2 + u0 * 0.7, 0.08, 0.94))
            : deckledWallPt(2, clamp(0.15 + u0 * 0.75, 0.08, 0.94));
      const sag = minBox * (0.08 + u0 * 0.22) * coupling * (sheet === 2 ? -0.65 : 1);
      const steps = 52;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        // Hyperbolic catenary sag curve + gentle silk wave
        const cat = (Math.cosh((t - 0.5) * 2.2) - Math.cosh(1.1)) * -sag * 0.75;
        const silk = fieldNoise(ox + t * 3.2, oy + u0 * 4.5) * 10 * unit;
        pts.push({
          x: clamp(lerp(pA.x, pB.x, t) + silk * 0.4, minX, maxX),
          y: clamp(lerp(pA.y, pB.y, t) + cat + silk, minY, maxY),
        });
      }
      return pts;
    };

    // 3. Generate All Path Ribbons (Under-Wash Wake Strands + Over-Stroke Strands)
    const ribbons: PathRibbon[] = [];
    const wakeStride = Math.max(2, Math.round(1 / clamp(wakeShare * 0.45, 0.03, 0.4)));

    for (let i = 0; i < strandCount; i++) {
      const pts = traceHybridPath(i);
      if (pts.length < 4) continue;
      const midPt = pts[pts.length >> 1];
      const isWakeBearing = i < 18 || i % wakeStride === 0;
      const pig = pickPigment(midPt.x, midPt.y, isWakeBearing ? 0.24 : 0);
      const backRatio = isWakeBearing
        ? aRng.chance(0.45)
          ? 0
          : aRng.range(0.28, 0.85)
        : 0;

      ribbons.push({
        pts,
        isWakeBearing,
        wakeWidthPx: isWakeBearing
          ? minBox * aRng.range(0.055, 0.145) * wakeSpread
          : 0,
        coreHalfW: (isWakeBearing ? aRng.range(1.3, 2.5) : aRng.range(0.7, 1.45)) * unit,
        load: (isWakeBearing ? aRng.range(0.26, 0.40) : aRng.range(0.11, 0.22)) * inkLoad,
        pigment: pig,
        backRatio,
        seed: aRng.range(-80, 80),
      });
    }

    // Add inward-feathered gallery frame vignette ribbons along the 4 deckled walls
    if (borderW > 0.04) {
      for (let w = 0; w < 4; w++) {
        for (let k = 0; k < 5; k++) {
          const t0 = clamp(k / 5 - 0.08, 0, 1);
          const t1 = clamp((k + 1) / 5 + 0.08, 0, 1);
          const pA = deckledWallPt(w, t0, -2 * unit);
          const pB = deckledWallPt(w, t1, -2 * unit);
          const pts: Pt[] = [];
          for (let s = 0; s <= 24; s++) {
            const f = s / 24;
            pts.push({ x: lerp(pA.x, pB.x, f), y: lerp(pA.y, pB.y, f) });
          }
          ribbons.push({
            pts,
            isWakeBearing: true,
            wakeWidthPx: minBox * aRng.range(0.075, 0.14) * Math.min(1.5, borderW),
            coreHalfW: 2.2 * unit,
            load: 0.34 * inkLoad * Math.min(1.5, borderW),
            pigment: (w + k) % 2 === 1 ? pickPigment(pA.x, pA.y, 0.25) : 0,
            backRatio: 0.15,
            seed: aRng.range(-80, 80),
          });
        }
      }
    }

    // Rasterize a polyline ribbon with Dual-Medium Physics:
    // - The broad wake uses `underMedium` (e.g. Watercolor Aquarelle or Acrylic Knife)
    // - The core & inner impasto lip uses `overMedium` (e.g. Oil Impasto or Intaglio Charcoal)
    const renderRibbon = (rib: PathRibbon) => {
      const pts = rib.pts;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const segLen = Math.hypot(dx, dy);
        if (segLen < 0.5) continue;
        const tx = dx / segLen;
        const ty = dy / segLen;
        let nx = -ty;
        let ny = tx;

        // Orient normal inward toward the canvas center on wall/outer ribbons
        const midX = (a.x + b.x) * 0.5;
        const midY = (a.y + b.y) * 0.5;
        if (nx * (width * 0.5 - midX) + ny * (height * 0.5 - midY) < 0 && i === 0) {
          nx = -nx;
          ny = -ny;
        }

        const uSeg = (i + 0.5) / (pts.length - 1);
        const endTaper = smoothstep(0, 0.06, uSeg) * (1 - smoothstep(0.94, 1.0, uSeg));
        const wave = strokeNoise(rib.seed + i * 0.22, rib.seed * 0.41) * 0.5 + 0.5;
        const alongEnv = (0.38 + wave * 0.62) * (0.25 + 0.75 * endTaper);

        if (!rib.isWakeBearing) {
          const steps = Math.max(1, Math.ceil(segLen / (1.05 * Math.min(unit, 1.25))));
          const r = rib.coreHalfW * (0.55 + wave * 0.6);
          const sliceSteps = Math.max(1, Math.ceil((r * 2) / 0.9));
          for (let s = 0; s < steps; s++) {
            const f = s / steps;
            const cx = lerp(a.x, b.x, f);
            const cy = lerp(a.y, b.y, f);
            for (let k = 0; k <= sliceSteps; k++) {
              const v = sliceSteps === 1 ? 0 : (k / sliceSteps) * 2 - 1;
              const prof = 1 - v * v * 0.7;
              const ix = Math.round(cx + nx * (v * r));
              const iy = Math.round(cy + ny * (v * r));
              const ef = computeEdgeFade(ix, iy);
              if (ef > 0) {
                surface.depositMediumPixel(
                  ix,
                  iy,
                  rib.load * prof * alongEnv * 0.65,
                  0,
                  rib.pigment,
                  overMedium,
                  Math.abs(v) * 0.2,
                  v * 2,
                  ef,
                );
              }
            }
          }
          continue;
        }

        // Wake-Bearing Ribbon: Dual-layer Under-Wash Wake + Over-Stroke Core & Impasto Lip!
        const localWakeW = rib.wakeWidthPx * (0.45 + wave * 0.72);
        const backWakeW = localWakeW * rib.backRatio;
        const stepAlong = Math.max(1, Math.ceil(segLen / (1.35 * Math.min(unit, 1.3))));
        const lipW = Math.min(localWakeW * 0.32, 11 * unit * wakeSpread);

        for (let s = 0; s < stepAlong; s++) {
          const f = s / stepAlong;
          const cx = lerp(a.x, b.x, f);
          const cy = lerp(a.y, b.y, f);
          const sCoord = (i + f) * segLen;

          const minD = -Math.max(rib.coreHalfW * 1.4, backWakeW);
          const maxD = localWakeW;
          const dStep = Math.max(0.9, 1.05 * Math.min(unit, 1.25));

          for (let d = minD; d <= maxD; d += dStep) {
            const ix = Math.round(cx + nx * d);
            const iy = Math.round(cy + ny * d);
            if (ix < 0 || ix >= width || iy < 0 || iy >= height) continue;
            const ef = computeEdgeFade(ix, iy);
            if (ef <= 0) continue;

            const absD = Math.abs(d);
            const sideMax = d >= 0 ? localWakeW : backWakeW;
            const dNorm = sideMax > 1 ? clamp(absD / sideMax, 0, 1) : 1;
            const bristlePhase = absD * 0.26 * invUnit + sCoord * 0.008 * invUnit;

            // 1) Over-Stroke Medium on the core & dense inner lip (absD <= lipW)
            if (absD <= Math.max(rib.coreHalfW, lipW)) {
              const lipNorm = clamp(absD / Math.max(1, lipW), 0, 1);
              const lipProf = Math.pow(1 - lipNorm, 1.35);
              const coreHit = absD <= rib.coreHalfW ? 1 - Math.pow(absD / rib.coreHalfW, 2) * 0.6 : 0;
              surface.depositMediumPixel(
                ix,
                iy,
                rib.load * coreHit * alongEnv * 0.72,
                rib.load * lipProf * alongEnv * 0.46,
                rib.pigment,
                overMedium,
                lipNorm * 0.25,
                bristlePhase,
                ef,
              );
            }

            // 2) Under-Wash Medium across the broad painterly wake
            if (sideMax > 2 && absD <= sideMax) {
              const clump =
                strokeNoise(rib.seed + sCoord * 0.035 * invUnit, absD * 0.045 * invUnit) * 0.5 + 0.5;
              const falloff = Math.pow(1 - dNorm, 1.55) * (0.52 + clump * 0.68);
              const sideScale = d >= 0 ? 1.0 : 0.75;
              surface.depositMediumPixel(
                ix,
                iy,
                0,
                rib.load * falloff * sideScale * alongEnv * 0.54,
                rib.pigment,
                underMedium,
                dNorm,
                bristlePhase,
                ef,
              );
            }
          }
        }
      }
    };

    const totalSteps = ribbons.length;
    let completedSteps = 0;

    return {
      totalSteps,
      get completedSteps() {
        return completedSteps;
      },
      step(budgetSteps: number): number {
        const end = Math.min(totalSteps, completedSteps + Math.max(1, budgetSteps));
        for (let s = completedSteps; s < end; s++) {
          renderRibbon(ribbons[s]);
        }
        ctx.putImageData(imgData, 0, 0);
        completedSteps = end;
        return completedSteps / totalSteps;
      },
    };
  },
};

