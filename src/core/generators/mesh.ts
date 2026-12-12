import { adjustOklch } from '../color/oklch';
import { clamp, fmt, lerp } from '../format';
import { createNoise2D, openCatmullRomPath } from '../geometry';
import type { Pt } from '../geometry';
import { el, layerGroup, pathNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface MeshGridParams extends Record<string, unknown> {
  mode: 'perspective' | 'warp' | 'isogrid';
  density: number;
  depth: number;
  horizon: number;
  strokeWidth: number;
  opacity: number;
  fadeEdge: boolean;
}

export const meshGridGenerator: ElementGenerator<MeshGridParams> = {
  id: 'mesh',
  name: 'Perspective Grids',
  shortName: 'Wire Grid',
  description:
    'Linear-style perspective horizon grids, organic warped coordinate meshes, and isometric CAD planes.',
  category: 'dimensional',
  defaultSize: { width: 1200, height: 700 },
  defaultContext: 'hero',
  defaultTransparentBg: true,
  defaults: {
    mode: 'perspective',
    density: 12,
    depth: 0.45,
    horizon: 0.34,
    strokeWidth: 1.3,
    opacity: 0.6,
    fadeEdge: true,
  },
  controls: [
    {
      key: 'mode',
      label: 'Grid Projection',
      type: 'select',
      options: [
        { value: 'perspective', label: 'Horizon Floor' },
        { value: 'warp', label: 'Warped Surface' },
        { value: 'isogrid', label: 'Isometric Plane' },
      ],
      group: 'shape',
    },
    { key: 'density', label: 'Grid Lines', type: 'slider', min: 6, max: 32, step: 2, group: 'shape' },
    {
      key: 'depth',
      label: 'Perspective Depth',
      type: 'slider',
      min: 0.15,
      max: 0.85,
      step: 0.05,
      group: 'shape',
      when: (p) => p.mode === 'perspective',
    },
    {
      key: 'depth',
      label: 'Warp Strength',
      type: 'slider',
      min: 0.15,
      max: 0.85,
      step: 0.05,
      group: 'shape',
      when: (p) => p.mode === 'warp',
    },
    {
      key: 'horizon',
      label: 'Horizon Height',
      type: 'slider',
      min: 0.18,
      max: 0.55,
      step: 0.02,
      group: 'layout',
      when: (p) => p.mode === 'perspective',
    },
    {
      key: 'strokeWidth',
      label: 'Line Weight',
      type: 'slider',
      min: 0.8,
      max: 3.0,
      step: 0.2,
      unit: 'px',
      group: 'style',
    },
    {
      key: 'opacity',
      label: 'Line Opacity',
      type: 'slider',
      min: 0.2,
      max: 0.9,
      step: 0.05,
      group: 'style',
    },
    { key: 'fadeEdge', label: 'Soft Vignette Fade', type: 'toggle', group: 'style' },
  ],
  presets: [
    {
      id: 'mesh-linear-horizon',
      name: 'Linear Horizon',
      theme: 'dark',
      seed: 'horizon-01',
      paletteId: 'midnight-aurora',
      params: { mode: 'perspective', density: 14, depth: 0.5, horizon: 0.34, strokeWidth: 1.2, opacity: 0.65, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'mesh-warp-field',
      name: 'Gravity Warp',
      theme: 'light',
      seed: 'gravity-well-12',
      paletteId: 'saas-indigo',
      params: { mode: 'warp', density: 12, depth: 0.55, horizon: 0.35, strokeWidth: 1.4, opacity: 0.55, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'mesh-cyber-floor',
      name: 'Cyber Floor',
      theme: 'dark',
      seed: 'tron-floor-88',
      paletteId: 'cyber-mint',
      params: { mode: 'perspective', density: 16, depth: 0.65, horizon: 0.28, strokeWidth: 1.4, opacity: 0.7, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'mesh-cad-iso',
      name: 'CAD Isometric',
      theme: 'light',
      seed: 'cad-draft-05',
      paletteId: 'minimal-ink',
      params: { mode: 'isogrid', density: 12, depth: 0.4, horizon: 0.35, strokeWidth: 1.1, opacity: 0.45, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'mesh-warm-topography',
      name: 'Warm Warp',
      theme: 'light',
      seed: 'dune-mesh-21',
      paletteId: 'warm-terracotta',
      params: { mode: 'warp', density: 10, depth: 0.45, horizon: 0.35, strokeWidth: 1.5, opacity: 0.55, fadeEdge: false },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const mode = ctx.params.mode;
    const density = Math.round(clamp(ctx.params.density, 6, 32));
    const depth = clamp(ctx.params.depth, 0.15, 0.85);
    const horizon = clamp(ctx.params.horizon, 0.18, 0.55);
    const sw = clamp(ctx.params.strokeWidth, 0.8, 3.0);
    const opacity = clamp(ctx.params.opacity, 0.2, 0.9);
    const fadeEdge = Boolean(ctx.params.fadeEdge);

    const mRng = rng.fork('mesh');
    const c0 = palette.colors[0] ?? '#6366f1';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.14, h: 25 });

    const defs: SvgNode[] = [];
    const maskId = `${idPrefix}-mesh-fade`;
    if (fadeEdge) {
      const gradId = `${idPrefix}-mesh-grad`;
      defs.push(
        el('radialGradient', { id: gradId, cx: '50%', cy: mode === 'perspective' ? '64%' : '50%', r: '54%' }, [
          el('stop', { offset: '48%', 'stop-color': '#ffffff', 'stop-opacity': '1' }),
          el('stop', { offset: '100%', 'stop-color': '#ffffff', 'stop-opacity': '0' }),
        ]),
        el('mask', { id: maskId }, [
          rectNode('0', '0', '100%', '100%', { fill: `url(#${gradId})` }),
        ]),
      );
    }

    const nodes: SvgNode[] = [];

    if (mode === 'perspective') {
      const vanishX = width * 0.5;
      const vanishY = height * horizon;
      const floorH = height - vanishY;
      const curveJitter = mRng.range(-0.1, 0.1);
      const spreadJitter = mRng.range(-0.16, 0.16);
      const colorParity = mRng.next() < 0.5 ? 0 : 1;

      // Horizon glow line
      nodes.push(
        el('line', {
          x1: '0',
          y1: fmt(vanishY),
          x2: fmt(width),
          y2: fmt(vanishY),
          stroke: c0,
          'stroke-width': fmt(sw * 1.4),
          'stroke-opacity': fmt(clamp(opacity * 1.15, 0, 1)),
        }),
      );

      // Horizontal depth lines (quadratic foreshortening)
      for (let i = 1; i <= density; i++) {
        const t = i / density;
        const y = vanishY + t ** (1.6 + depth * 0.9 + curveJitter) * floorH;
        nodes.push(
          el('line', {
            x1: '0',
            y1: fmt(y),
            x2: fmt(width),
            y2: fmt(y),
            stroke: c1,
            'stroke-width': fmt(sw * lerp(0.75, 1.25, t)),
            'stroke-opacity': fmt(opacity * lerp(0.35, 1.0, t)),
          }),
        );
      }

      // Converging perspective rays (strictly symmetrical around vanishX)
      const rayCount = density + 4;
      const spreadW = width * (1.8 + depth * 1.4 + spreadJitter);
      for (let i = 0; i <= rayCount; i++) {
        const u = i / rayCount - 0.5;
        const bottomX = vanishX + u * spreadW;
        nodes.push(
          el('line', {
            x1: fmt(vanishX),
            y1: fmt(vanishY),
            x2: fmt(bottomX),
            y2: fmt(height + 4),
            stroke: (i + colorParity) % 2 === 0 ? c0 : c1,
            'stroke-width': fmt(sw),
            'stroke-opacity': fmt(opacity * 0.8),
          }),
        );
      }
    } else if (mode === 'warp') {
      const noise = createNoise2D(mRng);
      const ox = mRng.range(-20, 20);
      const oy = mRng.range(-20, 20);
      const minDim = Math.min(width, height);
      const pad = minDim * 0.09;
      const usableW = width - pad * 2;
      const usableH = height - pad * 2;
      const targetStep = (minDim - pad * 2) / Math.max(4, density);
      const cols = Math.max(4, Math.min(48, Math.round(usableW / targetStep)));
      const rows = Math.max(4, Math.min(48, Math.round(usableH / targetStep)));
      const maxDisp = minDim * 0.11 * depth;

      const grid: Pt[][] = [];
      for (let r = 0; r <= rows; r++) {
        const row: Pt[] = [];
        for (let c = 0; c <= cols; c++) {
          const u = c / cols;
          const v = r / rows;
          const px = pad + u * usableW;
          const py = pad + v * usableH;
          const isoX = (px - width * 0.5) / minDim;
          const isoY = (py - height * 0.5) / minDim;
          const nx = noise(ox + isoX * 2.2, oy + isoY * 2.2);
          const ny = noise(ox + isoX * 2.2 + 7.3, oy + isoY * 2.2 - 4.1);
          const edgeDamp = Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
          row.push({
            x: px + nx * maxDisp * (0.35 + edgeDamp * 0.65),
            y: py + ny * maxDisp * (0.35 + edgeDamp * 0.65),
          });
        }
        grid.push(row);
      }

      for (let r = 0; r <= rows; r++) {
        nodes.push(
          pathNode(openCatmullRomPath(grid[r], 0.9), {
            fill: 'none',
            stroke: r % 2 === 0 ? c0 : c1,
            'stroke-width': fmt(sw),
            'stroke-opacity': fmt(opacity),
          }),
        );
      }
      for (let c = 0; c <= cols; c++) {
        const colPts = grid.map((row) => row[c]);
        nodes.push(
          pathNode(openCatmullRomPath(colPts, 0.9), {
            fill: 'none',
            stroke: c % 2 === 0 ? c1 : c0,
            'stroke-width': fmt(sw),
            'stroke-opacity': fmt(opacity * 0.85),
          }),
        );
      }
    } else {
      // Isometric architectural plane grid
      const count = density;
      const step = Math.min(width, height) / (count * 0.85);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const cos30 = 0.8660254;
      const sin30 = 0.5;
      const half = count * 0.5;
      const iso = (u: number, v: number): Pt => ({
        x: cx + (u - v) * cos30 * step,
        y: cy + (u + v) * sin30 * step,
      });

      for (let i = -half; i <= half; i++) {
        const a1 = iso(i, -half);
        const b1 = iso(i, half);
        const a2 = iso(-half, i);
        const b2 = iso(half, i);
        nodes.push(
          el('line', {
            x1: fmt(a1.x),
            y1: fmt(a1.y),
            x2: fmt(b1.x),
            y2: fmt(b1.y),
            stroke: c0,
            'stroke-width': fmt(sw),
            'stroke-opacity': fmt(opacity),
          }),
          el('line', {
            x1: fmt(a2.x),
            y1: fmt(a2.y),
            x2: fmt(b2.x),
            y2: fmt(b2.y),
            stroke: c1,
            'stroke-width': fmt(sw),
            'stroke-opacity': fmt(opacity * 0.85),
          }),
        );
      }
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [layerGroup('stroke', nodes, fadeEdge ? { mask: `url(#${maskId})` } : undefined)],
      meta: {
        generatorId: 'mesh',
        seed: ctx.seed,
        disableShadow: true,
      },
    };
  },
};

