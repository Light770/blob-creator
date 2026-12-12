import { adjustOklch } from '../color/oklch';
import { clamp, fmt, grayHex } from '../format';
import {
  createNoise2D,
  extractIsoContours,
  fbm2D,
  periodicFbm2D,
  smoothPolylinePath,
} from '../geometry';
import { el, layerGroup, pathNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface TopoParams extends Record<string, unknown> {
  levels: number;
  noiseScale: number;
  octaves: number;
  strokeWidth: number;
  style: 'lines' | 'accented' | 'elevated';
  opacity: number;
  fadeEdge: boolean;
}

export const topoGenerator: ElementGenerator<TopoParams> = {
  id: 'topo',
  name: 'Topographic Contours',
  shortName: 'Topo',
  description:
    'Seeded Marching-Squares elevation contour lines smoothed with quadratic Béziers for sleek SaaS backdrops.',
  category: 'editorial',
  defaultSize: { width: 1200, height: 800 },
  defaultContext: 'hero',
  defaultTransparentBg: true,
  supportsTileable: true,
  supportsHeightMap: true,
  defaults: {
    levels: 9,
    noiseScale: 2.6,
    octaves: 2,
    strokeWidth: 1.8,
    style: 'accented',
    opacity: 0.72,
    fadeEdge: true,
  },
  controls: [
    { key: 'levels', label: 'Elevation Levels', type: 'slider', min: 4, max: 22, step: 1, group: 'shape' },
    {
      key: 'noiseScale',
      label: 'Terrain Zoom',
      type: 'slider',
      min: 1.0,
      max: 7.0,
      step: 0.2,
      group: 'shape',
    },
    { key: 'octaves', label: 'Detail Octaves', type: 'slider', min: 1, max: 3, step: 1, group: 'shape' },
    {
      key: 'style',
      label: 'Line Weight Style',
      type: 'select',
      options: [
        { value: 'lines', label: 'Uniform Fine' },
        { value: 'accented', label: 'Index Contours' },
        { value: 'elevated', label: 'Soft Filled Bands' },
      ],
      group: 'style',
    },
    {
      key: 'strokeWidth',
      label: 'Stroke Weight',
      type: 'slider',
      min: 1.0,
      max: 3.6,
      step: 0.2,
      unit: 'px',
      group: 'style',
    },
    {
      key: 'opacity',
      label: 'Ink Opacity',
      type: 'slider',
      min: 0.25,
      max: 0.95,
      step: 0.05,
      group: 'style',
    },
    { key: 'fadeEdge', label: 'Soft Radial Vignette', type: 'toggle', group: 'layout' },
  ],
  presets: [
    {
      id: 'topo-cartography',
      name: 'Cartography',
      theme: 'light',
      seed: 'alpine-ridge-04',
      paletteId: 'editorial-paper',
      params: { levels: 10, noiseScale: 2.6, octaves: 2, strokeWidth: 1.6, style: 'accented', opacity: 0.7, fadeEdge: false },
      polish: { grain: 0.02, shadow: false, transparentBg: false },
    },
    {
      id: 'topo-midnight-sonar',
      name: 'Midnight Terrain',
      theme: 'dark',
      seed: 'deep-trench-19',
      paletteId: 'cyber-mint',
      params: { levels: 9, noiseScale: 2.4, octaves: 2, strokeWidth: 1.6, style: 'accented', opacity: 0.65, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'topo-saas-subtle',
      name: 'Subtle SaaS',
      theme: 'light',
      seed: 'cloud-map-11',
      paletteId: 'saas-indigo',
      params: { levels: 8, noiseScale: 2.0, octaves: 2, strokeWidth: 1.4, style: 'lines', opacity: 0.45, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'topo-botanical-hills',
      name: 'Botanical Hills',
      theme: 'light',
      seed: 'valley-07',
      paletteId: 'botanical-sage',
      params: { levels: 8, noiseScale: 2.2, octaves: 2, strokeWidth: 1.6, style: 'elevated', opacity: 0.75, fadeEdge: false },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'topo-minimal-ink',
      name: 'Minimal Ink',
      theme: 'light',
      seed: 'sketch-iso-82',
      paletteId: 'minimal-ink',
      params: { levels: 11, noiseScale: 3.0, octaves: 2, strokeWidth: 1.2, style: 'lines', opacity: 0.55, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const levels = Math.round(clamp(ctx.params.levels, 4, 22));
    const noiseScale = clamp(ctx.params.noiseScale, 1.0, 7.0);
    const octaves = Math.round(clamp(ctx.params.octaves, 1, 3));
    const sw = clamp(ctx.params.strokeWidth, 1.0, 3.6);
    const style = ctx.params.style;
    const opacity = clamp(ctx.params.opacity, 0.25, 0.95);
    const fadeEdge = ctx.tileable ? false : Boolean(ctx.params.fadeEdge);

    const fieldRng = rng.fork('topo-field');
    const minDim = Math.min(width, height);
    const baseGrid = 36;
    const cols = Math.round(clamp((width / minDim) * baseGrid, 24, 96));
    const rows = Math.round(clamp((height / minDim) * baseGrid, 24, 96));
    const field: number[][] = [];

    if (ctx.tileable) {
      const pX = Math.max(2, Math.round((width / minDim) * noiseScale));
      const pY = Math.max(2, Math.round((height / minDim) * noiseScale));
      const pFbm = periodicFbm2D(fieldRng, pX, pY, octaves);
      for (let r = 0; r <= rows; r++) {
        const row: number[] = [];
        for (let c = 0; c <= cols; c++) {
          row.push(pFbm(c / cols, r / rows));
        }
        field.push(row);
      }
    } else {
      const noise = createNoise2D(fieldRng);
      const ox = fieldRng.range(-40, 40);
      const oy = fieldRng.range(-40, 40);
      const spanX = (width / minDim) * noiseScale;
      const spanY = (height / minDim) * noiseScale;

      for (let r = 0; r <= rows; r++) {
        const row: number[] = [];
        for (let c = 0; c <= cols; c++) {
          const nx = ox + (c / cols - 0.5) * spanX;
          const ny = oy + (r / rows - 0.5) * spanY;
          row.push(fbm2D(noise, nx, ny, octaves));
        }
        field.push(row);
      }
    }

    const isHeight = ctx.outputMode === 'height';
    const c0 = palette.colors[0] ?? '#0f172a';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.14 });
    const defs: SvgNode[] = [];
    const maskId = `${idPrefix}-topo-fade`;

    if (fadeEdge && !isHeight) {
      const gradId = `${idPrefix}-topo-grad`;
      defs.push(
        el('radialGradient', { id: gradId, cx: '50%', cy: '50%', r: '52%' }, [
          el('stop', { offset: '55%', 'stop-color': '#ffffff', 'stop-opacity': '1' }),
          el('stop', { offset: '100%', 'stop-color': '#ffffff', 'stop-opacity': '0' }),
        ]),
        el('mask', { id: maskId }, [
          rectNode('0', '0', '100%', '100%', { fill: `url(#${gradId})` }),
        ]),
      );
    }

    const contourNodes: SvgNode[] = [];
    for (let lv = 0; lv < levels; lv++) {
      const t = (lv + 1) / (levels + 1);
      const threshold = 0.24 + t * 0.54;
      const polylines = extractIsoContours(
        field,
        cols,
        rows,
        threshold,
        width,
        height,
      );

      if (isHeight) {
        const elev = grayHex(0.12 + 0.88 * t);
        for (const poly of polylines) {
          const d = smoothPolylinePath(poly.points, poly.closed);
          if (!d) continue;
          contourNodes.push(
            pathNode(
              d,
              poly.closed
                ? { fill: elev }
                : {
                    fill: 'none',
                    stroke: elev,
                    'stroke-width': fmt(Math.max(2, sw * 1.4)),
                    'stroke-linecap': 'round',
                  },
            ),
          );
        }
        continue;
      }

      const isIndex = style === 'accented' && lv % 3 === 1;
      const lineStroke = isIndex ? c0 : c1;
      const lineWidth = isIndex ? sw * 1.65 : sw;
      const lineOpacity = clamp(
        opacity * (isIndex ? 1.0 : 0.45 + t * 0.45),
        0.15,
        0.95,
      );

      for (const poly of polylines) {
        const d = smoothPolylinePath(poly.points, poly.closed);
        if (!d) continue;
        contourNodes.push(
          pathNode(d, {
            fill: style === 'elevated' && poly.closed ? c1 : 'none',
            'fill-opacity':
              style === 'elevated' && poly.closed ? fmt(0.06 + t * 0.08) : undefined,
            stroke: lineStroke,
            'stroke-width': fmt(lineWidth),
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'stroke-opacity': fmt(lineOpacity),
          }),
        );
      }
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [
        ...(isHeight ? [layerGroup('backdrop', [rectNode(0, 0, width, height, { fill: '#000000' })])] : []),
        layerGroup(
          'base',
          contourNodes,
          fadeEdge && !isHeight ? { mask: `url(#${maskId})` } : undefined,
        ),
      ],
      meta: {
        generatorId: 'topo',
        seed: ctx.seed,
        disableShadow: true,
        tileUnit: ctx.tileable ? { width, height } : undefined,
      },
    };
  },
};

