import { adjustOklch } from '../color/oklch';
import { clamp, fmt, lerp } from '../format';
import {
  closedCatmullRomPath,
  extractIsoContours,
  fitPointSetsToCanvas,
  normalizePointsForClipPath,
  rotatePt,
} from '../geometry';
import type { Pt } from '../geometry';
import { el, layerGroup, pathNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface BlobParams extends Record<string, unknown> {
  shapeMode: 'organic' | 'metaball';
  points: number;
  variance: number;
  metaballCount: number;
  metaballBridge: number;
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
  supportsClipPath: true,
  defaults: {
    shapeMode: 'organic',
    points: 7,
    variance: 0.22,
    metaballCount: 3,
    metaballBridge: 0.45,
    smoothness: 1.0,
    layers: 2,
    layerSpread: 0.08,
    fillMode: 'gradient',
    strokeWidth: 6,
    rotation: 0,
    scale: 0.9,
  },
  controls: [
    {
      key: 'shapeMode',
      label: 'Shape Mode',
      description: 'Switch between classic radial organic blobs and fused metaball clusters.',
      type: 'select',
      options: [
        { value: 'organic', label: 'Organic Radial' },
        { value: 'metaball', label: 'Metaball Cluster' },
      ],
      group: 'shape',
    },
    {
      key: 'points',
      label: 'Vertices',
      description: 'Number of radial control points around the blob perimeter.',
      type: 'slider',
      min: 3,
      max: 20,
      step: 1,
      group: 'shape',
      when: (p) => p.shapeMode !== 'metaball',
    },
    {
      key: 'variance',
      label: 'Organic Variance',
      description: 'Radial amplitude irregularity of the blob contour.',
      type: 'slider',
      min: 0.05,
      max: 0.48,
      step: 0.01,
      group: 'shape',
      when: (p) => p.shapeMode !== 'metaball',
    },
    {
      key: 'metaballCount',
      label: 'Metaballs',
      description: 'Number of fused energy droplets in the metaball cluster.',
      type: 'slider',
      min: 2,
      max: 5,
      step: 1,
      group: 'shape',
      when: (p) => p.shapeMode === 'metaball',
    },
    {
      key: 'metaballBridge',
      label: 'Fusion Bridge',
      description: 'Controls how strongly adjacent metaballs pinch and merge together.',
      type: 'slider',
      min: 0.25,
      max: 0.85,
      step: 0.05,
      group: 'shape',
      when: (p) => p.shapeMode === 'metaball',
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
    {
      id: 'blob-metaball-fusion',
      name: 'Metaball Fusion',
      theme: 'both',
      seed: 'liquid-merge-11',
      paletteId: 'sunset-coral',
      params: { shapeMode: 'metaball', metaballCount: 3, metaballBridge: 0.5, smoothness: 1.05, layers: 2, layerSpread: 0.09, fillMode: 'gradient', scale: 0.9 },
      polish: { grain: 0.02, shadow: true, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const shapeMode = ctx.params.shapeMode === 'metaball' ? 'metaball' : 'organic';
    const points = Math.round(clamp(ctx.params.points, 3, 20));
    const variance = clamp(ctx.params.variance, 0.05, 0.48);
    const metaballCount = Math.round(clamp(ctx.params.metaballCount ?? 3, 2, 5));
    const metaballBridge = clamp(ctx.params.metaballBridge ?? 0.45, 0.25, 0.85);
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

    const rawSets: Pt[][] = [];

    if (shapeMode === 'metaball') {
      const balls: { x: number; y: number; r: number }[] = [];
      for (let k = 0; k < metaballCount; k++) {
        const a = (k / metaballCount) * Math.PI * 2 + shapeRng.range(-0.45, 0.45);
        const dist = k === 0 && metaballCount >= 3 ? shapeRng.range(0, 26) : shapeRng.range(38, 82);
        balls.push({
          x: Math.cos(a) * dist,
          y: Math.sin(a) * dist,
          r: shapeRng.range(28, 52),
        });
      }

      const gridN = 64;
      const span = 360;
      const halfSpan = span * 0.5;
      const field: number[][] = [];
      for (let r = 0; r <= gridN; r++) {
        const row: number[] = [];
        const fy = -halfSpan + (r / gridN) * span;
        for (let c = 0; c <= gridN; c++) {
          const fx = -halfSpan + (c / gridN) * span;
          let sum = 0;
          for (const b of balls) {
            const dx = fx - b.x;
            const dy = fy - b.y;
            sum += (b.r * b.r) / (dx * dx + dy * dy + 12);
          }
          row.push(sum);
        }
        field.push(row);
      }

      const baseThreshold = lerp(1.35, 0.55, metaballBridge);
      for (let i = 0; i < layers; i++) {
        const t = Math.max(0.18, baseThreshold * (1 - i * layerSpread * 1.4));
        const contours = extractIsoContours(field, gridN, gridN, t, span, span);
        const sorted = [...contours].sort((a, b) => {
          if (a.closed !== b.closed) return a.closed ? -1 : 1;
          return b.points.length - a.points.length;
        });
        const best = sorted[0];
        if (best && best.points.length >= 6) {
          const step = Math.max(1, Math.floor(best.points.length / 44));
          const decimated = best.points
            .filter((_, idx) => idx % step === 0)
            .map((p) => ({ x: p.x - halfSpan, y: p.y - halfSpan }));
          rawSets.push(decimated.length >= 4 ? decimated : best.points.map((p) => ({ x: p.x - halfSpan, y: p.y - halfSpan })));
        } else {
          rawSets.push(buildBlobPoints(points, variance, i * 0.3, shapeRng));
        }
      }
    } else {
      const baseAngle = shapeRng.range(0, Math.PI * 2);
      const rawHero = buildBlobPoints(points, variance, baseAngle, shapeRng);

      // Build all layers in local coordinates first, then auto-center & fit together
      rawSets.push(rawHero);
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
      nodes: [layerGroup('base', layerNodes)],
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
