import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import {
  closedCatmullRomPath,
  fitPointSetsToCanvas,
  normalizePointsForClipPath,
  rotatePt,
} from '../geometry';
import type { Pt } from '../geometry';
import { el, group, pathNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface MaskParams extends Record<string, unknown> {
  shape: 'scallop' | 'squircle' | 'flower' | 'organic' | 'starburst' | 'arch';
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
    'iOS squircles, scalloped seals, flower badges, starbursts, and arches with responsive CSS clip-path export.',
  category: 'ui-utility',
  defaultSize: { width: 600, height: 600 },
  defaultContext: 'mask',
  defaultTransparentBg: true,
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
      type: 'select',
      options: [
        { value: 'scallop', label: 'Scallop Seal' },
        { value: 'squircle', label: 'iOS Squircle' },
        { value: 'flower', label: 'Soft Flower' },
        { value: 'organic', label: 'Organic Pebble' },
        { value: 'starburst', label: 'Soft Starburst' },
        { value: 'arch', label: 'Editorial Arch' },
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

    const smoothness =
      shape === 'squircle' || shape === 'arch'
        ? 0.82
        : shape === 'starburst'
          ? 0.65
          : 1.0;

    const d = closedCatmullRomPath(pts, smoothness);
    const innerD = closedCatmullRomPath(innerPts, smoothness);
    const normalizedClipPathD = closedCatmullRomPath(
      normalizePointsForClipPath(pts, 0.02),
      smoothness,
      1,
      1,
      4,
    );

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
      nodes: [group({ 'data-layer': 'mask-shape' }, shapeNodes)],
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
