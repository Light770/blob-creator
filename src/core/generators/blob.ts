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

export interface BlobParams extends Record<string, unknown> {
  points: number;
  variance: number;
  smoothness: number;
  layers: number;
  layerSpread: number;
  fillMode: 'gradient' | 'solid' | 'duotone' | 'outline' | 'glass';
  strokeWidth: number;
  rotation: number;
  scale: number;
}

function buildBlobPoints(
  count: number,
  variance: number,
  angleOffset: number,
  rng: { range: (min: number, max: number) => number },
): Pt[] {
  const step = (Math.PI * 2) / count;
  const maxJitter = step * 0.22;
  const pts: Pt[] = [];

  for (let i = 0; i < count; i++) {
    const angle = angleOffset + i * step + rng.range(-maxJitter, maxJitter);
    const r = 100 * (1 + rng.range(-variance, variance));
    pts.push({
      x: Math.cos(angle) * r,
      y: Math.sin(angle) * r,
    });
  }
  return pts;
}

export const blobGenerator: ElementGenerator<BlobParams> = {
  id: 'blob',
  name: 'Organic Blobs',
  shortName: 'Blobs',
  description:
    'Auto-centered smooth Catmull-Rom silhouettes with stacked depth layers, duotone ink, glass, and OKLCH gradients.',
  category: 'organic',
  defaultSize: { width: 600, height: 600 },
  defaultContext: 'element',
  defaultTransparentBg: true,
  defaults: {
    points: 7,
    variance: 0.22,
    smoothness: 1.0,
    layers: 2,
    layerSpread: 0.08,
    fillMode: 'gradient',
    strokeWidth: 6,
    rotation: 0,
    scale: 0.9,
  },
  controls: [
    { key: 'points', label: 'Vertices', type: 'slider', min: 3, max: 20, step: 1, group: 'shape' },
    {
      key: 'variance',
      label: 'Organic Variance',
      type: 'slider',
      min: 0.05,
      max: 0.48,
      step: 0.01,
      group: 'shape',
    },
    {
      key: 'smoothness',
      label: 'Smoothness',
      type: 'slider',
      min: 0.6,
      max: 1.3,
      step: 0.05,
      group: 'shape',
    },
    {
      key: 'fillMode',
      label: 'Surface Style',
      type: 'select',
      options: [
        { value: 'gradient', label: 'Gradient' },
        { value: 'solid', label: 'Solid' },
        { value: 'duotone', label: 'Duotone Ink' },
        { value: 'glass', label: 'Frosted Glass' },
        { value: 'outline', label: 'Editorial Outline' },
      ],
      group: 'style',
    },
    { key: 'layers', label: 'Stacked Layers', type: 'slider', min: 1, max: 6, step: 1, group: 'style' },
    {
      key: 'layerSpread',
      label: 'Layer Offset',
      type: 'slider',
      min: 0.04,
      max: 0.16,
      step: 0.01,
      group: 'style',
      when: (p) => p.layers > 1,
    },
    {
      key: 'strokeWidth',
      label: 'Stroke Weight',
      type: 'slider',
      min: 2,
      max: 14,
      step: 1,
      unit: 'px',
      group: 'style',
      when: (p) =>
        p.fillMode === 'outline' ||
        p.fillMode === 'duotone' ||
        p.fillMode === 'glass',
    },
    {
      key: 'rotation',
      label: 'Rotation',
      type: 'slider',
      min: 0,
      max: 360,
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
      id: 'blob-soft-saas',
      name: 'Soft SaaS',
      theme: 'light',
      seed: 'saas-cloud-07',
      paletteId: 'saas-indigo',
      params: { points: 7, variance: 0.2, smoothness: 1.0, layers: 2, layerSpread: 0.08, fillMode: 'gradient', scale: 0.9 },
      polish: { grain: 0.02, shadow: true, transparentBg: true },
    },
    {
      id: 'blob-layered-glass',
      name: 'Layered Glass',
      theme: 'dark',
      seed: 'aurora-glass-19',
      paletteId: 'midnight-aurora',
      params: { points: 8, variance: 0.24, smoothness: 1.05, layers: 3, layerSpread: 0.1, fillMode: 'glass', strokeWidth: 3, scale: 0.92 },
      polish: { grain: 0.03, shadow: false, transparentBg: true },
    },
    {
      id: 'blob-editorial-ink',
      name: 'Editorial Ink',
      theme: 'light',
      seed: 'ink-study-42',
      paletteId: 'editorial-paper',
      params: { points: 6, variance: 0.26, smoothness: 0.95, layers: 2, layerSpread: 0.09, fillMode: 'outline', strokeWidth: 7, scale: 0.88 },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'blob-warm-pebble',
      name: 'Warm Pebble',
      theme: 'light',
      seed: 'terracotta-08',
      paletteId: 'warm-terracotta',
      params: { points: 6, variance: 0.16, smoothness: 1.1, layers: 2, layerSpread: 0.07, fillMode: 'duotone', strokeWidth: 4, scale: 0.88 },
      polish: { grain: 0.02, shadow: true, transparentBg: true },
    },
    {
      id: 'blob-cyber-aura',
      name: 'Cyber Aura',
      theme: 'dark',
      seed: 'mint-orbit-31',
      paletteId: 'cyber-mint',
      params: { points: 9, variance: 0.27, smoothness: 1.0, layers: 3, layerSpread: 0.1, fillMode: 'gradient', scale: 0.9 },
      polish: { grain: 0.03, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const points = Math.round(clamp(ctx.params.points, 3, 20));
    const variance = clamp(ctx.params.variance, 0.05, 0.48);
    const smoothness = clamp(ctx.params.smoothness, 0.6, 1.3);
    const layers = Math.round(clamp(ctx.params.layers, 1, 6));
    const layerSpread = clamp(ctx.params.layerSpread, 0.04, 0.16);
    const fillMode = ctx.params.fillMode;
    const strokeWidth = clamp(ctx.params.strokeWidth, 2, 14);
    const rotation = clamp(ctx.params.rotation, 0, 360);
    const scale = clamp(ctx.params.scale, 0.65, 1.0);

    const shapeRng = rng.fork('shape');
    const styleRng = rng.fork('style');
    const layerRng = rng.fork('layers');

    const baseAngle = shapeRng.range(0, Math.PI * 2);
    const rawHero = buildBlobPoints(points, variance, baseAngle, shapeRng);

    // Build all layers in local coordinates first, then auto-center & fit together
    const rawSets: Pt[][] = [rawHero];
    for (let i = 1; i < layers; i++) {
      const layerScale = 1 + i * layerSpread;
      const rot = layerRng.range(16, 40) * (i % 2 === 0 ? -1 : 1);
      const dx = layerRng.range(-10, 10) * (1 + i * 0.25);
      const dy = layerRng.range(-10, 10) * (1 + i * 0.25);
      const pts = buildBlobPoints(
        points,
        variance * 0.9,
        baseAngle + (rot * Math.PI) / 180,
        layerRng,
      ).map((p) => ({ x: p.x * layerScale + dx, y: p.y * layerScale + dy }));
      rawSets.push(pts);
    }

    const rotatedSets = rawSets.map((pts) =>
      pts.map((p) => rotatePt(p, 0, 0, rotation)),
    );

    // Generous 15% optical margin ensures curves, Catmull-Rom overshoot, and shadow never hug borders
    const fittedSets = fitPointSetsToCanvas(
      rotatedSets,
      width,
      height,
      0.15,
      scale,
    );
    const heroPts = fittedSets[0];
    const heroPathD = closedCatmullRomPath(heroPts, smoothness);
    const normalizedClipPathD = closedCatmullRomPath(
      normalizePointsForClipPath(heroPts, 0.02),
      smoothness,
      1,
      1,
      4,
    );

    const defs: SvgNode[] = [];
    const layerNodes: SvgNode[] = [];

    const gradAngle = styleRng.range(20, 160);
    const rad = (gradAngle * Math.PI) / 180;
    const x1 = 50 - Math.cos(rad) * 50;
    const y1 = 50 - Math.sin(rad) * 50;
    const x2 = 50 + Math.cos(rad) * 50;
    const y2 = 50 + Math.sin(rad) * 50;

    const c0 = palette.colors[0] ?? '#4f46e5';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.12, h: 24 });
    const c2 = palette.colors[2] ?? adjustOklch(c0, { l: -0.08, h: -24 });
    const c3 = palette.colors[3] ?? adjustOklch(c1, { l: 0.14 });
    const swScaled = strokeWidth * (Math.min(width, height) / 600);

    const heroGradId = `${idPrefix}-grad-0`;
    if (fillMode === 'gradient' || fillMode === 'glass') {
      defs.push(
        el(
          'linearGradient',
          {
            id: heroGradId,
            x1: `${fmt(x1)}%`,
            y1: `${fmt(y1)}%`,
            x2: `${fmt(x2)}%`,
            y2: `${fmt(y2)}%`,
          },
          [
            el('stop', { offset: '0%', 'stop-color': c0 }),
            el('stop', { offset: '100%', 'stop-color': c1 }),
          ],
        ),
      );
    }

    // Back layers rendered back-to-front
    for (let i = layers - 1; i >= 1; i--) {
      const backD = closedCatmullRomPath(fittedSets[i], smoothness);
      const backColor = i === 3 ? c3 : i === 2 ? c2 : c1;
      const depthAlpha = Math.max(0.14, 0.4 - i * 0.08);

      if (fillMode === 'outline') {
        layerNodes.push(
          pathNode(backD, {
            fill: backColor,
            'fill-opacity': fmt(depthAlpha * 0.4),
            stroke: backColor,
            'stroke-width': fmt(Math.max(1.5, swScaled * 0.5)),
            'stroke-opacity': '0.5',
            'stroke-linejoin': 'round',
          }),
        );
      } else if (fillMode === 'glass') {
        layerNodes.push(
          pathNode(backD, {
            fill: backColor,
            'fill-opacity': fmt(depthAlpha * 0.75),
            stroke: adjustOklch(backColor, { l: 0.2 }),
            'stroke-opacity': '0.45',
            'stroke-width': fmt(Math.max(1.5, swScaled * 0.4)),
          }),
        );
      } else {
        layerNodes.push(
          pathNode(backD, {
            fill: backColor,
            'fill-opacity': fmt(depthAlpha),
          }),
        );
      }
    }

    // Hero foreground blob
    if (fillMode === 'outline') {
      layerNodes.push(
        pathNode(heroPathD, {
          fill: 'none',
          stroke: c0,
          'stroke-width': fmt(swScaled),
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }),
      );
    } else if (fillMode === 'duotone') {
      layerNodes.push(
        pathNode(heroPathD, {
          fill: c1,
          'fill-opacity': '0.88',
          stroke: c0,
          'stroke-width': fmt(swScaled),
          'stroke-linejoin': 'round',
        }),
      );
    } else if (fillMode === 'glass') {
      layerNodes.push(
        pathNode(heroPathD, {
          fill: `url(#${heroGradId})`,
          'fill-opacity': '0.68',
          stroke: adjustOklch(c0, { l: 0.25 }),
          'stroke-opacity': '0.65',
          'stroke-width': fmt(Math.max(2, swScaled * 0.55)),
        }),
      );
    } else {
      layerNodes.push(
        pathNode(heroPathD, {
          fill: fillMode === 'gradient' ? `url(#${heroGradId})` : c0,
        }),
      );
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [group({ 'data-layer': 'blob-stack' }, layerNodes)],
      meta: {
        generatorId: 'blob',
        seed: ctx.seed,
        clipPathD: heroPathD,
        normalizedClipPathD,
        clipPathId: `${idPrefix}-clip`,
      },
    };
  },
};
