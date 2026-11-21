import { adjustOklch, hexToOklch, oklchToHex } from '../color/oklch';
import { clamp, lerp } from '../format';
import { triangulateDelaunay } from '../geometry';
import type { Pt } from '../geometry';
import { group, polygonNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface LowPolyParams extends Record<string, unknown> {
  cols: number;
  jitter: number;
  facetContrast: number;
  angle: number;
  wireframe: boolean;
  strokeWidth: number;
}

function mixOklch(hexA: string, hexB: string, t: number): string {
  const a = hexToOklch(hexA);
  const b = hexToOklch(hexB);
  // Shortest hue arc interpolation
  let dh = b.h - a.h;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return oklchToHex({
    l: lerp(a.l, b.l, t),
    c: lerp(a.c, b.c, t),
    h: (a.h + dh * t + 360) % 360,
  });
}

export const lowPolyGenerator: ElementGenerator<LowPolyParams> = {
  id: 'lowpoly',
  name: 'Low-Poly Mesh',
  shortName: 'Low-Poly',
  description:
    'Bowyer-Watson Delaunay triangulated crystal meshes shaded across an angled OKLCH gradient with micro facet contrast.',
  category: 'geometric',
  defaultSize: { width: 1200, height: 800 },
  defaultContext: 'hero',
  defaultTransparentBg: false,
  defaults: {
    cols: 6,
    jitter: 0.34,
    facetContrast: 0.04,
    angle: 35,
    wireframe: false,
    strokeWidth: 1.2,
  },
  controls: [
    { key: 'cols', label: 'Mesh Density', type: 'slider', min: 3, max: 16, step: 1, group: 'shape' },
    {
      key: 'jitter',
      label: 'Vertex Jitter',
      type: 'slider',
      min: 0.1,
      max: 0.42,
      step: 0.02,
      group: 'shape',
    },
    {
      key: 'facetContrast',
      label: 'Facet Shading',
      type: 'slider',
      min: 0.01,
      max: 0.09,
      step: 0.01,
      group: 'style',
      when: (p) => !p.wireframe,
    },
    {
      key: 'angle',
      label: 'Gradient Angle',
      type: 'slider',
      min: 0,
      max: 180,
      step: 15,
      unit: '°',
      group: 'layout',
    },
    { key: 'wireframe', label: 'Crisp Wireframe', type: 'toggle', group: 'style' },
    {
      key: 'strokeWidth',
      label: 'Wire Weight',
      type: 'slider',
      min: 0.6,
      max: 3.2,
      step: 0.2,
      unit: 'px',
      group: 'style',
      when: (p) => Boolean(p.wireframe),
    },
  ],
  presets: [
    {
      id: 'lowpoly-indigo-prism',
      name: 'Indigo Prism',
      theme: 'light',
      seed: 'crystal-01',
      paletteId: 'saas-indigo',
      params: { cols: 6, jitter: 0.35, facetContrast: 0.04, angle: 35, wireframe: false },
      polish: { grain: 0.03, shadow: false, transparentBg: false },
    },
    {
      id: 'lowpoly-midnight-shard',
      name: 'Midnight Shards',
      theme: 'dark',
      seed: 'obsidian-22',
      paletteId: 'midnight-aurora',
      params: { cols: 7, jitter: 0.36, facetContrast: 0.05, angle: 120, wireframe: false },
      polish: { grain: 0.04, shadow: false, transparentBg: false },
    },
    {
      id: 'lowpoly-sunset-facets',
      name: 'Sunset Facets',
      theme: 'both',
      seed: 'coral-gem-47',
      paletteId: 'sunset-coral',
      params: { cols: 5, jitter: 0.32, facetContrast: 0.04, angle: 15, wireframe: false },
      polish: { grain: 0.03, shadow: false, transparentBg: false },
    },
    {
      id: 'lowpoly-wireframe-mesh',
      name: 'Architectural Wire',
      theme: 'light',
      seed: 'truss-08',
      paletteId: 'minimal-ink',
      params: { cols: 5, jitter: 0.3, facetContrast: 0.03, angle: 45, wireframe: true },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'lowpoly-emerald-crystal',
      name: 'Emerald Crystal',
      theme: 'dark',
      seed: 'jade-cut-91',
      paletteId: 'obsidian-emerald',
      params: { cols: 6, jitter: 0.36, facetContrast: 0.05, angle: 60, wireframe: false },
      polish: { grain: 0.04, shadow: false, transparentBg: false },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const density = Math.round(clamp(ctx.params.cols, 3, 16));
    const jitter = clamp(ctx.params.jitter, 0.1, 0.42);
    const facetContrast = clamp(ctx.params.facetContrast, 0.01, 0.09);
    const angle = clamp(ctx.params.angle, 0, 180);
    const wireframe = Boolean(ctx.params.wireframe);
    const wireSw = clamp(ctx.params.strokeWidth, 0.6, 3.2);

    const meshRng = rng.fork('mesh');
    const shadeRng = rng.fork('shade');

    const bleed = 4;
    const spanW = width + bleed * 2;
    const spanH = height + bleed * 2;
    const minDim = Math.min(width, height);
    const targetCell = minDim / density;
    const cols = Math.max(3, Math.min(28, Math.round(spanW / targetCell)));
    const rows = Math.max(3, Math.min(28, Math.round(spanH / targetCell)));
    const cellW = spanW / cols;
    const cellH = spanH / rows;

    const pts: Pt[] = [];
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const isEdgeX = c === 0 || c === cols;
        const isEdgeY = r === 0 || r === rows;
        const jx = isEdgeX ? 0 : meshRng.range(-jitter, jitter) * cellW;
        const jy = isEdgeY ? 0 : meshRng.range(-jitter, jitter) * cellH;
        pts.push({
          x: -bleed + c * cellW + jx,
          y: -bleed + r * cellH + jy,
        });
      }
    }

    const tris = triangulateDelaunay(pts);
    const c0 = palette.colors[0] ?? '#4f46e5';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.12, h: 30 });
    const c2 = palette.colors[2] ?? adjustOklch(c1, { l: -0.1, h: 30 });

    const rad = (angle * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);

    const nodes: SvgNode[] = [];
    for (const [ia, ib, ic] of tris) {
      const a = pts[ia];
      const b = pts[ib];
      const c = pts[ic];
      const cx = (a.x + b.x + c.x) / 3 / width;
      const cy = (a.y + b.y + c.y) / 3 / height;

      // Project normalized centroid onto gradient axis in [0, 1]
      const proj = (cx - 0.5) * dx + (cy - 0.5) * dy + 0.5;
      const t = clamp(proj, 0, 1);
      const base =
        t < 0.5 ? mixOklch(c0, c1, t * 2) : mixOklch(c1, c2, (t - 0.5) * 2);
      const shaded = adjustOklch(base, {
        l: shadeRng.range(-facetContrast, facetContrast),
      });

      if (wireframe) {
        nodes.push(
          polygonNode([a, b, c], {
            fill: shaded,
            'fill-opacity': '0.16',
            stroke: c0,
            'stroke-width': String(wireSw),
            'stroke-opacity': '0.55',
            'stroke-linejoin': 'round',
          }),
        );
      } else {
        // Matching 0.8px stroke eliminates subpixel anti-aliasing seams between adjacent triangles
        nodes.push(
          polygonNode([a, b, c], {
            fill: shaded,
            stroke: shaded,
            'stroke-width': '0.8',
            'stroke-linejoin': 'round',
          }),
        );
      }
    }

    return {
      width,
      height,
      idPrefix,
      defs: [],
      nodes: [group({ 'data-layer': 'lowpoly-mesh' }, nodes)],
      meta: {
        generatorId: 'lowpoly',
        seed: ctx.seed,
        disableShadow: true,
      },
    };
  },
};
