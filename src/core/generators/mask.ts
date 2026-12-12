import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import {
  closedCatmullRomPath,
  fitPointSetsToCanvas,
  normalizePointsForClipPath,
  rotatePt,
  smoothPolylinePath,
} from '../geometry';
import type { Pt } from '../geometry';
import { el, layerGroup, pathNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface MaskParams extends Record<string, unknown> {
  shape:
    | 'scallop'
    | 'squircle'
    | 'flower'
    | 'organic'
    | 'starburst'
    | 'arch'
    | 'ticket'
    | 'postage'
    | 'ripped-paper'
    | 'arch-window';
  lobes: number;
  depth: number;
  squareness: number;
  fillMode: 'gradient' | 'solid' | 'outline' | 'ring';
  rotation: number;
  scale: number;
}

export const maskGenerator: ElementGenerator<MaskParams> = {
  id: 'mask',
  name: 'Squircle & Scallop Masks',
  shortName: 'Masks',
  description:
    'iOS squircles, scalloped seals, flower badges, starbursts, arches, tickets, postage stamps, and deckle paper masks with responsive CSS clip-path export.',
  category: 'ui-utility',
  defaultSize: { width: 600, height: 600 },
  defaultContext: 'mask',
  defaultTransparentBg: true,
  supportsClipPath: true,
  defaults: {
    shape: 'scallop',
    lobes: 10,
    depth: 0.09,
    squareness: 4.0,
    fillMode: 'gradient',
    rotation: 0,
    scale: 0.9,
  },
  controls: [
    {
      key: 'shape',
      label: 'Mask Shape',
      description: 'Silhouette geometry used for both SVG framing and CSS clip-path export.',
      type: 'select',
      options: [
        { value: 'scallop', label: 'Scallop Seal' },
        { value: 'squircle', label: 'iOS Squircle' },
        { value: 'flower', label: 'Soft Flower' },
        { value: 'organic', label: 'Organic Pebble' },
        { value: 'starburst', label: 'Soft Starburst' },
        { value: 'arch', label: 'Editorial Arch' },
        { value: 'ticket', label: 'Ticket Stub' },
        { value: 'postage', label: 'Postage Stamp' },
        { value: 'ripped-paper', label: 'Ripped Paper' },
        { value: 'arch-window', label: 'Arch Window' },
      ],
      group: 'shape',
    },
    {
      key: 'lobes',
      label: 'Lobes / Points',
      type: 'slider',
      min: 4,
      max: 32,
      step: 2,
      group: 'shape',
      when: (p) =>
        p.shape === 'scallop' || p.shape === 'flower' || p.shape === 'starburst',
    },
    {
      key: 'depth',
      label: 'Wave Depth',
      type: 'slider',
      min: 0.04,
      max: 0.18,
      step: 0.01,
      group: 'shape',
      when: (p) => p.shape !== 'squircle' && p.shape !== 'arch',
    },
    {
      key: 'squareness',
      label: 'Squircle Power',
      type: 'slider',
      min: 2.2,
      max: 6.0,
      step: 0.2,
      group: 'shape',
      when: (p) => p.shape === 'squircle' || p.shape === 'organic',
    },
    {
      key: 'fillMode',
      label: 'Badge Style',
      type: 'select',
      options: [
        { value: 'gradient', label: 'Gradient' },
        { value: 'solid', label: 'Solid' },
        { value: 'outline', label: 'Outline' },
        { value: 'ring', label: 'Double Seal' },
      ],
      group: 'style',
    },
    {
      key: 'rotation',
      label: 'Rotation',
      type: 'slider',
      min: 0,
      max: 90,
      step: 5,
      unit: '°',
      group: 'layout',
    },
    {
      key: 'scale',
      label: 'Canvas Scale',
      type: 'slider',
      min: 0.65,
      max: 1.0,
      step: 0.05,
      group: 'layout',
    },
  ],
  presets: [
    {
      id: 'mask-sticker-seal',
      name: 'Sticker Seal',
      theme: 'both',
      seed: 'seal-badge-01',
      paletteId: 'sunset-coral',
      params: { shape: 'scallop', lobes: 12, depth: 0.09, fillMode: 'gradient', rotation: 0, scale: 0.9 },
      polish: { grain: 0.02, shadow: true, transparentBg: true },
    },
    {
      id: 'mask-ios-squircle',
      name: 'iOS Squircle',
      theme: 'light',
      seed: 'apple-frame-02',
      paletteId: 'saas-indigo',
      params: { shape: 'squircle', lobes: 8, depth: 0.08, squareness: 4.4, fillMode: 'gradient', rotation: 0, scale: 0.9 },
      polish: { grain: 0, shadow: true, transparentBg: true },
    },
    {
      id: 'mask-soft-daisy',
      name: 'Soft Daisy',
      theme: 'light',
      seed: 'bloom-07',
      paletteId: 'soft-lavender',
      params: { shape: 'flower', lobes: 8, depth: 0.14, fillMode: 'ring', rotation: 15, scale: 0.9 },
      polish: { grain: 0.02, shadow: true, transparentBg: true },
    },
    {
      id: 'mask-editorial-arch',
      name: 'Editorial Arch',
      theme: 'light',
      seed: 'arch-frame-16',
      paletteId: 'editorial-paper',
      params: { shape: 'arch', lobes: 10, depth: 0.08, fillMode: 'outline', rotation: 0, scale: 0.9 },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'mask-obsidian-star',
      name: 'Midnight Star',
      theme: 'dark',
      seed: 'star-burst-54',
      paletteId: 'obsidian-emerald',
      params: { shape: 'starburst', lobes: 10, depth: 0.15, fillMode: 'gradient', rotation: 10, scale: 0.9 },
      polish: { grain: 0.03, shadow: false, transparentBg: true },
    },
    {
      id: 'mask-vintage-ticket',
      name: 'Vintage Ticket',
      theme: 'light',
      seed: 'admit-one-18',
      paletteId: 'risograph-amber',
      params: { shape: 'ticket', lobes: 10, depth: 0.12, fillMode: 'ring', rotation: 0, scale: 0.9 },
      polish: { grain: 0.03, shadow: true, transparentBg: true },
    },
    {
      id: 'mask-postage-stamp',
      name: 'Postage Stamp',
      theme: 'light',
      seed: 'airmail-24',
      paletteId: 'atelier-linen',
      params: { shape: 'postage', lobes: 10, depth: 0.09, fillMode: 'gradient', rotation: 0, scale: 0.9 },
      polish: { grain: 0.02, shadow: true, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const shape = ctx.params.shape;
    const lobes = Math.round(clamp(ctx.params.lobes, 4, 32));
    const depth = clamp(ctx.params.depth, 0.04, 0.18);
    const squareness = clamp(ctx.params.squareness, 2.2, 6.0);
    const fillMode = ctx.params.fillMode;
    const rotation = clamp(ctx.params.rotation, 0, 90);
    const scale = clamp(ctx.params.scale, 0.65, 1.0);

    const shapeRng = rng.fork('mask-shape');
    const rawPts: Pt[] = [];

    if (shape === 'squircle') {
      const steps = 48;
      const exp = 2 / squareness;
      for (let i = 0; i < steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        rawPts.push({
          x: 100 * Math.sign(cosT) * Math.abs(cosT) ** exp,
          y: 100 * Math.sign(sinT) * Math.abs(sinT) ** exp,
        });
      }
    } else if (shape === 'scallop') {
      const steps = lobes * 4;
      for (let i = 0; i < steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const r = 100 * (1 + depth * Math.cos(lobes * theta));
        rawPts.push({ x: Math.cos(theta) * r, y: Math.sin(theta) * r });
      }
    } else if (shape === 'flower') {
      const steps = lobes * 4;
      for (let i = 0; i < steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const petal = Math.abs(Math.cos((lobes * theta) / 2)) ** 0.72;
        const r = 100 * (1 - depth * 0.55 + depth * 1.45 * petal);
        rawPts.push({ x: Math.cos(theta) * r, y: Math.sin(theta) * r });
      }
    } else if (shape === 'starburst') {
      const total = lobes * 2;
      for (let i = 0; i < total; i++) {
        const theta = (i / total) * Math.PI * 2;
        const r = i % 2 === 0 ? 100 * (1 + depth * 1.15) : 100 * (1 - depth * 0.95);
        rawPts.push({ x: Math.cos(theta) * r, y: Math.sin(theta) * r });
      }
    } else if (shape === 'arch') {
      // Classic architectural window arch (rounded dome top, crisp soft-squared bottom)
      const domeSteps = 24;
      for (let i = 0; i <= domeSteps; i++) {
        const theta = Math.PI + (i / domeSteps) * Math.PI;
        rawPts.push({ x: Math.cos(theta) * 86, y: -26 + Math.sin(theta) * 86 });
      }
      rawPts.push({ x: 86, y: 84 });
      rawPts.push({ x: 74, y: 104 });
      rawPts.push({ x: 0, y: 106 });
      rawPts.push({ x: -74, y: 104 });
      rawPts.push({ x: -86, y: 84 });
    } else if (shape === 'ticket') {
      // Event ticket stub with corner chamfers & semicircular left/right punch-in notches
      const w = 104;
      const h = 68;
      const chamfer = 14;
      const notchR = 14 + depth * 85;
      rawPts.push(
        { x: -w + chamfer, y: -h },
        { x: w - chamfer, y: -h },
        { x: w, y: -h + chamfer },
      );
      const notchSteps = 12;
      for (let i = 0; i <= notchSteps; i++) {
        const a = -Math.PI * 0.5 + (i / notchSteps) * Math.PI;
        rawPts.push({ x: w - Math.cos(a) * notchR, y: Math.sin(a) * notchR });
      }
      rawPts.push(
        { x: w, y: h - chamfer },
        { x: w - chamfer, y: h },
        { x: -w + chamfer, y: h },
        { x: -w, y: h - chamfer },
      );
      for (let i = 0; i <= notchSteps; i++) {
        const a = Math.PI * 0.5 - (i / notchSteps) * Math.PI;
        rawPts.push({ x: -w + Math.cos(a) * notchR, y: Math.sin(a) * notchR });
      }
      rawPts.push({ x: -w, y: -h + chamfer });
    } else if (shape === 'postage') {
      // Perforated postage stamp with semicircular teeth around all 4 edges
      const hw = 96;
      const hh = 112;
      const nx = Math.max(4, Math.round(lobes * 0.7));
      const ny = Math.max(5, Math.round(lobes * 0.85));
      const rAmp = 4 + depth * 42;
      const addEdge = (x0: number, y0: number, x1: number, y1: number, count: number, nxDir: number, nyDir: number) => {
        for (let i = 0; i < count; i++) {
          const t0 = i / count;
          const tm = (i + 0.5) / count;
          const t1 = (i + 1) / count;
          rawPts.push({ x: x0 + (x1 - x0) * t0, y: y0 + (y1 - y0) * t0 });
          rawPts.push({
            x: x0 + (x1 - x0) * (t0 + 0.22 / count) + nxDir * rAmp * 0.65,
            y: y0 + (y1 - y0) * (t0 + 0.22 / count) + nyDir * rAmp * 0.65,
          });
          rawPts.push({
            x: x0 + (x1 - x0) * tm + nxDir * rAmp,
            y: y0 + (y1 - y0) * tm + nyDir * rAmp,
          });
          rawPts.push({
            x: x0 + (x1 - x0) * (t1 - 0.22 / count) + nxDir * rAmp * 0.65,
            y: y0 + (y1 - y0) * (t1 - 0.22 / count) + nyDir * rAmp * 0.65,
          });
        }
      };
      addEdge(-hw, -hh, hw, -hh, nx, 0, 1);
      addEdge(hw, -hh, hw, hh, ny, -1, 0);
      addEdge(hw, hh, -hw, hh, nx, 0, -1);
      addEdge(-hw, hh, -hw, -hh, ny, 1, 0);
    } else if (shape === 'ripped-paper') {
      // Editorial sheet with crisp top/sides and organic multi-harmonic deckle tear across bottom
      const hw = 92;
      const hh = 104;
      rawPts.push({ x: -hw, y: -hh }, { x: hw, y: -hh }, { x: hw, y: hh - 10 });
      const tearSteps = Math.max(18, lobes * 2);
      const pA = shapeRng.range(0, Math.PI * 2);
      const pB = shapeRng.range(0, Math.PI * 2);
      const amp = 6 + depth * 80;
      for (let i = tearSteps; i >= 0; i--) {
        const u = i / tearSteps;
        const x = -hw + u * hw * 2;
        const n =
          Math.sin(u * Math.PI * 7 + pA) * 0.5 +
          Math.sin(u * Math.PI * 17 + pB) * 0.35 +
          shapeRng.range(-0.45, 0.45);
        rawPts.push({ x, y: hh - 8 + n * amp });
      }
      rawPts.push({ x: -hw, y: hh - 10 });
    } else if (shape === 'arch-window') {
      // Tall Romanesque lancet window with stepped bottom sill shoulders
      const domeSteps = 24;
      for (let i = 0; i <= domeSteps; i++) {
        const theta = Math.PI + (i / domeSteps) * Math.PI;
        rawPts.push({ x: Math.cos(theta) * 76, y: -32 + Math.sin(theta) * 80 });
      }
      rawPts.push(
        { x: 76, y: 86 },
        { x: 92, y: 86 },
        { x: 92, y: 106 },
        { x: -92, y: 106 },
        { x: -92, y: 86 },
        { x: -76, y: 86 },
      );
    } else {
      const steps = 32;
      const exp = 2 / clamp(squareness, 2.4, 4.4);
      const p1 = shapeRng.range(0, Math.PI * 2);
      const p2 = shapeRng.range(0, Math.PI * 2);
      for (let i = 0; i < steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const mod =
          1 +
          depth * 0.65 * Math.cos(2 * theta + p1) +
          depth * 0.45 * Math.sin(3 * theta + p2);
        rawPts.push({
          x: 100 * mod * Math.sign(cosT) * Math.abs(cosT) ** exp,
          y: 100 * mod * Math.sign(sinT) * Math.abs(sinT) ** exp,
        });
      }
    }

    const rotated = rawPts.map((pt) => rotatePt(pt, 0, 0, rotation));
    const [pts] = fitPointSetsToCanvas([rotated], width, height, 0.13, scale);
    const [innerPts] = fitPointSetsToCanvas(
      [rotated],
      width,
      height,
      0.13,
      scale * 0.86,
    );

    const isCrispPolygon =
      shape === 'ticket' ||
      shape === 'postage' ||
      shape === 'ripped-paper' ||
      shape === 'arch-window';
    const smoothness =
      shape === 'squircle' || shape === 'arch'
        ? 0.82
        : shape === 'starburst'
          ? 0.65
          : 1.0;

    const d = isCrispPolygon
      ? smoothPolylinePath(pts, true)
      : closedCatmullRomPath(pts, smoothness);
    const innerD = isCrispPolygon
      ? smoothPolylinePath(innerPts, true)
      : closedCatmullRomPath(innerPts, smoothness);
    const normPts = normalizePointsForClipPath(pts, 0.02);
    const normalizedClipPathD = isCrispPolygon
      ? smoothPolylinePath(normPts, true)
      : closedCatmullRomPath(normPts, smoothness, 1, 1, 4);

    const c0 = palette.colors[0] ?? '#4f46e5';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.14, h: 28 });
    const gradId = `${idPrefix}-mask-grad`;
    const clipId = `${idPrefix}-clip`;
    const minDim = Math.min(width, height);

    const defs: SvgNode[] = [];
    if (fillMode === 'gradient' || fillMode === 'ring') {
      defs.push(
        el(
          'linearGradient',
          { id: gradId, x1: '10%', y1: '10%', x2: '90%', y2: '90%' },
          [
            el('stop', { offset: '0%', 'stop-color': c0 }),
            el('stop', { offset: '100%', 'stop-color': c1 }),
          ],
        ),
      );
    }

    const shapeNodes: SvgNode[] = [];
    if (fillMode === 'outline') {
      shapeNodes.push(
        pathNode(d, {
          fill: 'none',
          stroke: c0,
          'stroke-width': fmt(minDim * 0.014),
          'stroke-linejoin': 'round',
        }),
      );
    } else if (fillMode === 'ring') {
      shapeNodes.push(
        pathNode(d, { fill: `url(#${gradId})` }),
        pathNode(innerD, {
          fill: 'none',
          stroke: '#ffffff',
          'stroke-opacity': '0.45',
          'stroke-width': fmt(minDim * 0.008),
          'stroke-dasharray': `${fmt(minDim * 0.02)} ${fmt(minDim * 0.014)}`,
        }),
      );
    } else {
      shapeNodes.push(
        pathNode(d, {
          fill: fillMode === 'gradient' ? `url(#${gradId})` : c0,
          stroke: adjustOklch(c0, { l: palette.theme === 'dark' ? 0.18 : -0.12 }),
          'stroke-opacity': '0.18',
          'stroke-width': fmt(minDim * 0.005),
        }),
      );
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [layerGroup('base', shapeNodes)],
      meta: {
        generatorId: 'mask',
        seed: ctx.seed,
        clipPathD: d,
        normalizedClipPathD,
        clipPathId: clipId,
      },
    };
  },
};
