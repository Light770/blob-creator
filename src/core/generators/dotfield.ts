import { adjustOklch } from '../color/oklch';
import { clamp, fmt, lerp } from '../format';
import {
  createNoise2D,
  createPeriodicNoise2D,
  fbm2D,
  periodicFbm2D,
} from '../geometry';
import { circleNode, el, layerGroup, pathNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface DotFieldParams extends Record<string, unknown> {
  mode: 'radial-dots' | 'noise-dots' | 'cross-field' | 'flow-dashes';
  density: number;
  dotScale: number;
  contrast: number;
  noiseScale: number;
  focalShift: number;
  fadeEdge: boolean;
}

export const dotFieldGenerator: ElementGenerator<DotFieldParams> = {
  id: 'dotfield',
  name: 'Dot & Flow Fields',
  shortName: 'Dot Field',
  description:
    'Halftone dot matrices, architectural cross arrays, and noise-driven vector flow dashes for modern technical interfaces.',
  category: 'dimensional',
  defaultSize: { width: 800, height: 600 },
  defaultContext: 'bento',
  defaultTransparentBg: true,
  supportsTileable: true,
  defaults: {
    mode: 'noise-dots',
    density: 16,
    dotScale: 1.0,
    contrast: 0.8,
    noiseScale: 2.4,
    focalShift: 0.15,
    fadeEdge: true,
  },
  controls: [
    {
      key: 'mode',
      label: 'Field Type',
      type: 'select',
      options: [
        { value: 'noise-dots', label: 'Organic Halftone' },
        { value: 'radial-dots', label: 'Radial Halftone' },
        { value: 'cross-field', label: 'Cross Matrix' },
        { value: 'flow-dashes', label: 'Flow Field Dashes' },
      ],
      group: 'shape',
    },
    { key: 'density', label: 'Grid Density', type: 'slider', min: 8, max: 38, step: 2, group: 'shape' },
    {
      key: 'noiseScale',
      label: 'Field Turbulence',
      type: 'slider',
      min: 1.2,
      max: 4.2,
      step: 0.2,
      group: 'shape',
      when: (p) => p.mode !== 'radial-dots',
    },
    {
      key: 'dotScale',
      label: 'Element Scale',
      type: 'slider',
      min: 0.6,
      max: 1.4,
      step: 0.1,
      group: 'style',
    },
    {
      key: 'contrast',
      label: 'Field Contrast',
      type: 'slider',
      min: 0.3,
      max: 1.0,
      step: 0.1,
      group: 'style',
    },
    {
      key: 'focalShift',
      label: 'Focal Offset',
      type: 'slider',
      min: 0,
      max: 0.35,
      step: 0.05,
      group: 'layout',
      when: (p) => p.mode === 'radial-dots',
    },
    { key: 'fadeEdge', label: 'Soft Edge Fade', type: 'toggle', group: 'layout' },
  ],
  presets: [
    {
      id: 'dotfield-halftone-wave',
      name: 'Halftone Wave',
      theme: 'light',
      seed: 'halftone-09',
      paletteId: 'saas-indigo',
      params: { mode: 'noise-dots', density: 18, dotScale: 1.0, contrast: 0.85, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'dotfield-cyber-flow',
      name: 'Cyber Flow',
      theme: 'dark',
      seed: 'vector-stream-31',
      paletteId: 'cyber-mint',
      params: { mode: 'flow-dashes', density: 16, dotScale: 1.1, contrast: 0.8, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'dotfield-radial-focus',
      name: 'Radial Focus',
      theme: 'light',
      seed: 'lens-dot-14',
      paletteId: 'sunset-coral',
      params: { mode: 'radial-dots', density: 16, dotScale: 1.1, contrast: 0.9, focalShift: 0.15, fadeEdge: false },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'dotfield-swiss-crosses',
      name: 'Swiss Crosses',
      theme: 'light',
      seed: 'plus-array-02',
      paletteId: 'minimal-ink',
      params: { mode: 'cross-field', density: 14, dotScale: 1.0, contrast: 0.75, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'dotfield-aurora-matrix',
      name: 'Aurora Matrix',
      theme: 'dark',
      seed: 'matrix-glow-52',
      paletteId: 'midnight-aurora',
      params: { mode: 'noise-dots', density: 20, dotScale: 1.0, contrast: 0.9, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const mode = ctx.params.mode;
    const density = Math.round(clamp(ctx.params.density, 8, 38));
    const dotScale = clamp(ctx.params.dotScale, 0.6, 1.4);
    const contrast = clamp(ctx.params.contrast, 0.3, 1.0);
    const noiseScale = clamp(ctx.params.noiseScale, 1.2, 4.2);
    const focalShift = clamp(ctx.params.focalShift, 0, 0.35);
    const fadeEdge = ctx.tileable ? false : Boolean(ctx.params.fadeEdge);

    const fieldRng = rng.fork('dotfield');
    const minDim = Math.min(width, height);
    const pad = ctx.tileable ? 0 : minDim * 0.09;
    const usableW = width - pad * 2;
    const usableH = height - pad * 2;
    const step = (minDim - pad * 2) / Math.max(1, density - (ctx.tileable ? 0 : 1));
    const cols = ctx.tileable
      ? Math.max(4, Math.min(64, Math.round(width / step)))
      : Math.max(4, Math.min(64, Math.round(usableW / step) + 1));
    const rows = ctx.tileable
      ? Math.max(4, Math.min(64, Math.round(height / step)))
      : Math.max(4, Math.min(64, Math.round(usableH / step) + 1));
    const cellW = ctx.tileable ? width / cols : step;
    const cellH = ctx.tileable ? height / rows : step;
    const startX = ctx.tileable ? cellW * 0.5 : (width - (cols - 1) * step) * 0.5;
    const startY = ctx.tileable ? cellH * 0.5 : (height - (rows - 1) * step) * 0.5;

    const pX = Math.max(2, Math.round((width / minDim) * noiseScale));
    const pY = Math.max(2, Math.round((height / minDim) * noiseScale));
    const noise = ctx.tileable ? null : createNoise2D(fieldRng);
    const pFbm = ctx.tileable ? periodicFbm2D(fieldRng, pX, pY, 2) : null;
    const pAngleNoise = ctx.tileable
      ? createPeriodicNoise2D(fieldRng.fork('df-ang'), pX, pY)
      : null;
    const ox = ctx.tileable ? 0 : fieldRng.range(-25, 25);
    const oy = ctx.tileable ? 0 : fieldRng.range(-25, 25);
    const focalAngle = fieldRng.range(0, Math.PI * 2);
    const fx = Math.cos(focalAngle) * focalShift;
    const fy = Math.sin(focalAngle) * focalShift;

    const c0 = palette.colors[0] ?? '#4f46e5';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.12, h: 28 });

    const defs: SvgNode[] = [];
    const maskId = `${idPrefix}-df-fade`;
    if (fadeEdge) {
      const gradId = `${idPrefix}-df-grad`;
      defs.push(
        el('radialGradient', { id: gradId, cx: '50%', cy: '50%', r: '50%' }, [
          el('stop', { offset: '58%', 'stop-color': '#ffffff', 'stop-opacity': '1' }),
          el('stop', { offset: '100%', 'stop-color': '#ffffff', 'stop-opacity': '0' }),
        ]),
        el('mask', { id: maskId }, [
          rectNode('0', '0', '100%', '100%', { fill: `url(#${gradId})` }),
        ]),
      );
    }

    const items: SvgNode[] = [];
    const maxR = step * 0.34 * dotScale;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = startX + c * (ctx.tileable ? cellW : step);
        const y = startY + r * (ctx.tileable ? cellH : step);
        const u = x / width;
        const v = y / height;
        const isoX = (x - width * 0.5) / minDim;
        const isoY = (y - height * 0.5) / minDim;

        let weight: number;
        if (mode === 'radial-dots') {
          if (ctx.tileable) {
            let dx = Math.abs(u - (0.5 + fx));
            let dy = Math.abs(v - (0.5 + fy));
            if (dx > 0.5) dx = 1 - dx;
            if (dy > 0.5) dy = 1 - dy;
            const dist = Math.hypot(dx, dy) * 2;
            weight = clamp(1 - dist * 1.15, 0, 1);
          } else {
            const dist = Math.hypot(isoX - fx, isoY - fy);
            weight = clamp(1 - dist * 1.35, 0, 1);
          }
        } else if (pFbm) {
          weight = pFbm(u, v);
        } else {
          weight = fbm2D(noise!, ox + isoX * noiseScale, oy + isoY * noiseScale, 2);
        }

        const shaped = clamp((weight - 0.15) / 0.72, 0, 1) ** (0.8 + contrast * 0.9);
        const col = shaped > 0.55 ? c0 : c1;
        const opacity = clamp(0.24 + shaped * 0.72, 0.15, 0.95);

        if (mode === 'flow-dashes') {
          const angle = pAngleNoise
            ? pAngleNoise(u * pX, v * pY) * Math.PI * 1.4
            : noise!(ox + isoX * (noiseScale * 0.9), oy + isoY * (noiseScale * 0.9)) *
              Math.PI *
              1.4;
          const halfLen = lerp(step * 0.16, step * 0.42, shaped) * dotScale;
          const sw = lerp(1.2, 3.2, shaped) * dotScale;
          const dx = Math.cos(angle) * halfLen;
          const dy = Math.sin(angle) * halfLen;
          items.push(
            el('line', {
              x1: fmt(x - dx),
              y1: fmt(y - dy),
              x2: fmt(x + dx),
              y2: fmt(y + dy),
              stroke: col,
              'stroke-width': fmt(sw),
              'stroke-linecap': 'round',
              'stroke-opacity': fmt(opacity),
            }),
          );
        } else if (mode === 'cross-field') {
          const arm = lerp(step * 0.08, step * 0.28, shaped) * dotScale;
          if (arm < 1.2) continue;
          const sw = lerp(1.0, 2.6, shaped);
          items.push(
            pathNode(
              `M ${fmt(x - arm)} ${fmt(y)} H ${fmt(x + arm)} M ${fmt(x)} ${fmt(y - arm)} V ${fmt(y + arm)}`,
              {
                fill: 'none',
                stroke: col,
                'stroke-width': fmt(sw),
                'stroke-linecap': 'round',
                'stroke-opacity': fmt(opacity),
              },
            ),
          );
        } else {
          const radius = lerp(maxR * 0.12, maxR, shaped);
          if (radius < 0.9) continue;
          items.push(
            circleNode(x, y, radius, {
              fill: col,
              'fill-opacity': fmt(opacity),
            }),
          );
        }
      }
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [
        layerGroup('base', items, fadeEdge ? { mask: `url(#${maskId})` } : undefined),
      ],
      meta: {
        generatorId: 'dotfield',
        seed: ctx.seed,
        disableShadow: true,
        ...(ctx.tileable ? { tileUnit: { width, height } } : {}),
      },
    };
  },
};

