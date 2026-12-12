import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import { expandToroidalSites, triangulateDelaunay } from '../geometry';
import type { Pt } from '../geometry';
import { circleNode, el, group, layerGroup, pathNode, polygonNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface CellularParams extends Record<string, unknown> {
  style: 'organic' | 'stained' | 'membrane' | 'honeycomb' | 'crystal';
  cells: number;
  irregularity: number;
  relaxation: number;
  inset: number;
  roundness: number;
  strokeWidth: number;
  shading: 'flat' | 'gradient' | 'bevel';
  colorFlow: 'scattered' | 'radial' | 'linear';
  nuclei: boolean;
  frame: 'full' | 'rounded' | 'circle';
}

function circumcenter(a: Pt, b: Pt, c: Pt): Pt | null {
  const ax = a.x;
  const ay = a.y;
  const bx = b.x;
  const by = b.y;
  const cx = c.x;
  const cy = c.y;
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(d) < 1e-6) return null;
  const a2 = ax * ax + ay * ay;
  const b2 = bx * bx + by * by;
  const c2 = cx * cx + cy * cy;
  return {
    x: (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d,
    y: (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d,
  };
}

/** Merges near-coincident Voronoi vertices (e.g. from cocircular sites) to prevent corner pinches. */
function cleanPolygonVertices(verts: readonly Pt[], minDist: number): Pt[] {
  if (verts.length < 3) return [...verts];
  const out: Pt[] = [];
  for (const v of verts) {
    const prev = out[out.length - 1];
    if (!prev || Math.hypot(v.x - prev.x, v.y - prev.y) >= minDist) {
      out.push(v);
    }
  }
  while (
    out.length > 2 &&
    Math.hypot(out[0].x - out[out.length - 1].x, out[0].y - out[out.length - 1].y) < minDist
  ) {
    out.pop();
  }
  return out;
}

/**
 * Exact convex-hull-safe quadratic corner rounding (L -> Q -> L).
 * Mathematically guaranteed to never loop, overshoot, or form corner pigtails.
 */
function roundedPolygonPath(pts: readonly Pt[], roundness: number): string {
  const n = pts.length;
  if (n < 3) return '';
  const rFactor = clamp(roundness, 0, 1) * 0.48;
  if (rFactor < 0.01) {
    return (
      pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${fmt(p.x)} ${fmt(p.y)}`).join(' ') + ' Z'
    );
  }

  const segs: string[] = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];

    const dPrev = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    const dNext = Math.hypot(next.x - curr.x, next.y - curr.y);
    if (dPrev < 1e-4 || dNext < 1e-4) continue;

    const cut = Math.min(dPrev, dNext) * rFactor;
    const ax = curr.x - ((curr.x - prev.x) / dPrev) * cut;
    const ay = curr.y - ((curr.y - prev.y) / dPrev) * cut;
    const bx = curr.x + ((next.x - curr.x) / dNext) * cut;
    const by = curr.y + ((next.y - curr.y) / dNext) * cut;

    if (segs.length === 0) {
      segs.push(`M ${fmt(ax)} ${fmt(ay)}`);
    } else {
      segs.push(`L ${fmt(ax)} ${fmt(ay)}`);
    }
    segs.push(`Q ${fmt(curr.x)} ${fmt(curr.y)} ${fmt(bx)} ${fmt(by)}`);
  }
  return segs.join(' ') + ' Z';
}

function buildVoronoiCells(sites: readonly Pt[], spacing: number): Map<number, Pt[]> {
  const tris = triangulateDelaunay(sites);
  const centers: (Pt | null)[] = tris.map(([ia, ib, ic]) =>
    circumcenter(sites[ia], sites[ib], sites[ic]),
  );

  const rawMap = new Map<number, Pt[]>();
  tris.forEach(([ia, ib, ic], ti) => {
    const cc = centers[ti];
    if (!cc) return;
    for (const idx of [ia, ib, ic]) {
      const arr = rawMap.get(idx);
      if (arr) arr.push(cc);
      else rawMap.set(idx, [cc]);
    }
  });

  const cleanMap = new Map<number, Pt[]>();
  rawMap.forEach((rawVerts, siteIdx) => {
    if (rawVerts.length < 3) return;
    const site = sites[siteIdx];
    const sorted = [...rawVerts].sort(
      (a, b) =>
        Math.atan2(a.y - site.y, a.x - site.x) -
        Math.atan2(b.y - site.y, b.x - site.x),
    );
    if (sorted.some((v) => Math.hypot(v.x - site.x, v.y - site.y) > spacing * 2.2)) {
      return;
    }
    const merged = cleanPolygonVertices(sorted, spacing * 0.06);
    if (merged.length >= 3) {
      cleanMap.set(siteIdx, merged);
    }
  });

  return cleanMap;
}

export const cellularGenerator: ElementGenerator<CellularParams> = {
  id: 'cellular',
  name: 'Cellular Voronoi',
  shortName: 'Cellular',
  description:
    'Lloyd-relaxed Delaunay-Voronoi stone mosaics, defect-free rounded pebbles, faceted crystals, stained-glass tessellations, and biological membranes.',
  category: 'botanical',
  defaultSize: { width: 800, height: 600 },
  defaultContext: 'bento',
  defaultTransparentBg: true,
  supportsTileable: true,
  supportsHeightMap: true,
  defaults: {
    style: 'organic',
    cells: 24,
    irregularity: 0.34,
    relaxation: 1,
    inset: 0.14,
    roundness: 0.8,
    strokeWidth: 2,
    shading: 'flat',
    colorFlow: 'scattered',
    nuclei: false,
    frame: 'rounded',
  },
  controls: [
    {
      key: 'style',
      label: 'Cell Style',
      type: 'select',
      options: [
        { value: 'organic', label: 'Organic Pebbles' },
        { value: 'stained', label: 'Stained Mosaic' },
        { value: 'crystal', label: 'Faceted Crystal' },
        { value: 'membrane', label: 'Bio Membrane' },
        { value: 'honeycomb', label: 'Soft Hex Cells' },
      ],
      group: 'shape',
    },
    {
      key: 'cells',
      label: 'Cell Density',
      type: 'slider',
      min: 10,
      max: 56,
      step: 2,
      group: 'shape',
    },
    {
      key: 'irregularity',
      label: 'Cell Irregularity',
      type: 'slider',
      min: 0.05,
      max: 0.52,
      step: 0.03,
      group: 'shape',
    },
    {
      key: 'relaxation',
      label: 'Lloyd Balance',
      type: 'slider',
      min: 0,
      max: 3,
      step: 1,
      group: 'shape',
    },
    {
      key: 'inset',
      label: 'Mortar Gap',
      type: 'slider',
      min: 0.02,
      max: 0.34,
      step: 0.02,
      group: 'shape',
      when: (p) => p.style !== 'membrane',
    },
    {
      key: 'roundness',
      label: 'Corner Roundness',
      type: 'slider',
      min: 0,
      max: 1.0,
      step: 0.05,
      group: 'style',
      when: (p) => p.style === 'organic' || p.style === 'honeycomb' || p.style === 'membrane',
    },
    {
      key: 'shading',
      label: 'Cell Surface',
      type: 'select',
      options: [
        { value: 'flat', label: 'Matte Flat' },
        { value: 'gradient', label: 'Soft Lit Gradient' },
        { value: 'bevel', label: 'Inner Rim Highlight' },
      ],
      group: 'style',
      when: (p) => p.style !== 'membrane',
    },
    {
      key: 'strokeWidth',
      label: 'Wall Weight',
      type: 'slider',
      min: 1,
      max: 5,
      step: 0.5,
      unit: 'px',
      group: 'style',
      when: (p) => p.style === 'membrane' || p.style === 'stained' || p.style === 'crystal',
    },
    {
      key: 'colorFlow',
      label: 'Color Distribution',
      type: 'select',
      options: [
        { value: 'scattered', label: 'Scattered Mosaic' },
        { value: 'radial', label: 'Radial Gradient' },
        { value: 'linear', label: 'Diagonal Flow' },
      ],
      group: 'style',
    },
    {
      key: 'nuclei',
      label: 'Cell Nuclei',
      type: 'toggle',
      group: 'style',
      when: (p) => p.style !== 'membrane',
    },
    {
      key: 'frame',
      label: 'Mask Frame',
      type: 'select',
      options: [
        { value: 'rounded', label: 'Rounded Card' },
        { value: 'circle', label: 'Circular Medallion' },
        { value: 'full', label: 'Full Bleed' },
      ],
      group: 'layout',
    },
  ],
  presets: [
    {
      id: 'cell-botanical-pebbles',
      name: 'River Pebbles',
      theme: 'light',
      seed: 'moss-cells-04',
      paletteId: 'botanical-sage',
      params: {
        style: 'organic',
        cells: 26,
        irregularity: 0.34,
        relaxation: 2,
        inset: 0.14,
        roundness: 0.85,
        shading: 'gradient',
        colorFlow: 'linear',
        frame: 'rounded',
      },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'cell-aurora-stained',
      name: 'Aurora Crystal',
      theme: 'dark',
      seed: 'prism-cell-19',
      paletteId: 'midnight-aurora',
      params: {
        style: 'crystal',
        cells: 28,
        irregularity: 0.38,
        relaxation: 1,
        inset: 0.05,
        strokeWidth: 1.5,
        shading: 'gradient',
        colorFlow: 'radial',
        frame: 'full',
      },
      polish: { grain: 0.03, shadow: false, transparentBg: false },
    },
    {
      id: 'cell-bio-membrane',
      name: 'Bio Membrane',
      theme: 'dark',
      seed: 'synapse-cell-42',
      paletteId: 'cyber-mint',
      params: {
        style: 'membrane',
        cells: 24,
        irregularity: 0.32,
        relaxation: 2,
        roundness: 0.75,
        strokeWidth: 2,
        frame: 'circle',
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'cell-terracotta-mosaic',
      name: 'Terracotta Mosaic',
      theme: 'light',
      seed: 'clay-tiles-11',
      paletteId: 'warm-terracotta',
      params: {
        style: 'organic',
        cells: 22,
        irregularity: 0.3,
        relaxation: 1,
        inset: 0.14,
        roundness: 0.7,
        shading: 'bevel',
        colorFlow: 'scattered',
        frame: 'circle',
      },
      polish: { grain: 0.02, shadow: true, transparentBg: true },
    },
    {
      id: 'cell-soft-honeycomb',
      name: 'Soft Honeycomb',
      theme: 'light',
      seed: 'hive-07',
      paletteId: 'sunset-coral',
      params: {
        style: 'honeycomb',
        cells: 26,
        irregularity: 0.2,
        relaxation: 1,
        inset: 0.15,
        roundness: 0.85,
        shading: 'gradient',
        colorFlow: 'radial',
        nuclei: true,
        frame: 'rounded',
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const style = ctx.params.style;
    const cells = Math.round(clamp(ctx.params.cells, 10, 56));
    const irregularity = clamp(ctx.params.irregularity, 0.05, 0.52);
    const relaxation = Math.round(clamp(ctx.params.relaxation, 0, 3));
    const inset = clamp(ctx.params.inset, 0.02, 0.34);
    const roundness = clamp(ctx.params.roundness, 0, 1.0);
    const sw = clamp(ctx.params.strokeWidth, 1, 5);
    const shading = ctx.params.shading;
    const colorFlow = ctx.params.colorFlow;
    const nuclei = Boolean(ctx.params.nuclei);
    const frame = ctx.params.frame;

    const cRng = rng.fork('cellular');
    const tileable = Boolean(ctx.tileable);
    const minDim = Math.min(width, height);
    const area = width * height;
    const rawSpacing = Math.sqrt(area / cells);
    const bleed = rawSpacing * 1.4;

    const jitterRatio = style === 'honeycomb' ? irregularity * 0.32 : irregularity;

    let sites: Pt[] = [];
    let sourceIndices: number[] | null = null;
    let spacing = rawSpacing;

    if (tileable) {
      const cols = Math.max(2, Math.round(width / rawSpacing));
      let rows = Math.max(2, Math.round(height / rawSpacing));
      if (style === 'honeycomb' && rows % 2 === 1) rows += 1;
      const cellW = width / cols;
      const cellH = height / rows;
      spacing = (cellW + cellH) * 0.5;
      const ghostMargin = Math.max(cellW, cellH) * 2.2;

      let baseSites: Pt[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const hexOffset = style === 'honeycomb' && r % 2 === 1 ? cellW * 0.5 : 0;
          const sx =
            (((c + 0.5) * cellW + hexOffset + cRng.range(-jitterRatio, jitterRatio) * cellW) %
              width +
              width) %
            width;
          const sy =
            (((r + 0.5) * cellH + cRng.range(-jitterRatio, jitterRatio) * cellH) %
              height +
              height) %
            height;
          baseSites.push({ x: sx, y: sy });
        }
      }

      for (let iter = 0; iter < relaxation; iter++) {
        const expanded = expandToroidalSites(baseSites, width, height, ghostMargin);
        const relaxPts = expanded.map((s) => s.pt);
        const relaxCells = buildVoronoiCells(relaxPts, spacing);
        baseSites = baseSites.map((site, idx) => {
          const verts = relaxCells.get(idx);
          if (!verts || verts.length < 3) return site;
          let mx = 0;
          let my = 0;
          for (const v of verts) {
            mx += v.x;
            my += v.y;
          }
          return {
            x: ((mx / verts.length) % width + width) % width,
            y: ((my / verts.length) % height + height) % height,
          };
        });
      }

      const finalExpanded = expandToroidalSites(baseSites, width, height, ghostMargin);
      sites = finalExpanded.map((s) => s.pt);
      sourceIndices = finalExpanded.map((s) => s.canonicalIndex);
    } else {
      const cols = Math.max(3, Math.ceil((width + bleed * 2) / spacing));
      const rows = Math.max(3, Math.ceil((height + bleed * 2) / spacing));

      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const hexOffset = style === 'honeycomb' && r % 2 === 1 ? spacing * 0.5 : 0;
          const sx =
            -bleed +
            c * spacing +
            hexOffset +
            cRng.range(-jitterRatio, jitterRatio) * spacing;
          const sy =
            -bleed +
            r * spacing +
            cRng.range(-jitterRatio, jitterRatio) * spacing;
          sites.push({ x: sx, y: sy });
        }
      }

      // Lloyd relaxation passes for naturally balanced, sliver-free organic cells
      for (let iter = 0; iter < relaxation; iter++) {
        const relaxCells = buildVoronoiCells(sites, spacing);
        sites = sites.map((site, idx) => {
          const verts = relaxCells.get(idx);
          if (!verts || verts.length < 3) return site;
          // Keep boundary anchor sites fixed so the exterior hull doesn't collapse inward
          if (site.x < 0 || site.x > width || site.y < 0 || site.y > height) return site;
          let mx = 0;
          let my = 0;
          for (const v of verts) {
            mx += v.x;
            my += v.y;
          }
          return { x: mx / verts.length, y: my / verts.length };
        });
      }
    }

    const isHeight = ctx.outputMode === 'height';
    const siteCells = buildVoronoiCells(sites, spacing);
    const activeColors = palette.colors.slice(0, 4);
    const c0 = activeColors[0] ?? '#2f6f4e';
    const defs: SvgNode[] = [];
    const nodes: SvgNode[] = [];
    const margin = tileable ? spacing * 1.5 : spacing * 0.6;

    const heightGradId = `${idPrefix}-cell-height`;
    if (isHeight) {
      defs.push(
        el('radialGradient', { id: heightGradId, cx: '50%', cy: '50%', r: '55%' }, [
          el('stop', { offset: '0%', 'stop-color': '#ffffff' }),
          el('stop', { offset: '100%', 'stop-color': '#1a1a1a' }),
        ]),
      );
    }

    // Pre-build reusable per-palette-color soft directional gradients when shading === 'gradient'
    const gradIds: string[] = [];
    if (!isHeight && shading === 'gradient' && style !== 'membrane') {
      activeColors.forEach((col, i) => {
        const gid = `${idPrefix}-cell-g-${i}`;
        gradIds.push(gid);
        defs.push(
          el('linearGradient', { id: gid, x1: '15%', y1: '10%', x2: '85%', y2: '90%' }, [
            el('stop', { offset: '0%', 'stop-color': adjustOklch(col, { l: 0.08 }) }),
            el('stop', { offset: '100%', 'stop-color': adjustOklch(col, { l: -0.07 }) }),
          ]),
        );
      });
    }

    siteCells.forEach((verts, siteIdx) => {
      const site = sites[siteIdx];
      if (
        site.x < -margin ||
        site.x > width + margin ||
        site.y < -margin ||
        site.y > height + margin
      ) {
        return;
      }

      let cx = 0;
      let cy = 0;
      for (const v of verts) {
        cx += v.x;
        cy += v.y;
      }
      cx /= verts.length;
      cy /= verts.length;

      const shrink = style === 'membrane' ? 0.94 : 1 - inset;
      const shrunk: Pt[] = verts.map((v) => ({
        x: cx + (v.x - cx) * shrink,
        y: cy + (v.y - cy) * shrink,
      }));

      const canonicalIdx = sourceIndices ? (sourceIndices[siteIdx] ?? siteIdx) : siteIdx;
      let colorIdx = canonicalIdx % activeColors.length;
      if (!tileable && colorFlow === 'radial') {
        const distNorm = clamp(
          Math.hypot(cx - width * 0.5, cy - height * 0.5) /
            (Math.hypot(width, height) * 0.48),
          0,
          0.999,
        );
        colorIdx = Math.floor(distNorm * activeColors.length);
      } else if (!tileable && colorFlow === 'linear') {
        const diagNorm = clamp((cx / width + cy / height) * 0.5, 0, 0.999);
        colorIdx = Math.floor(diagNorm * activeColors.length);
      }
      const baseCol = activeColors[colorIdx] ?? c0;
      const shaded = adjustOklch(baseCol, { l: cRng.range(-0.05, 0.06) });
      const fillPaint =
        shading === 'gradient' && gradIds[colorIdx] ? `url(#${gradIds[colorIdx]})` : shaded;

      if (isHeight) {
        const d = roundedPolygonPath(shrunk, roundness);
        nodes.push(
          pathNode(d, {
            fill: `url(#${heightGradId})`,
          }),
        );
        return;
      }

      if (style === 'membrane') {
        const d = roundedPolygonPath(shrunk, roundness);
        nodes.push(
          pathNode(d, {
            fill: shaded,
            'fill-opacity': '0.1',
            stroke: shaded,
            'stroke-width': fmt(sw),
            'stroke-opacity': '0.78',
          }),
          circleNode(cx, cy, Math.max(2, sw * 1.15), {
            fill: shaded,
            'fill-opacity': '0.65',
          }),
        );
      } else if (style === 'crystal') {
        // Faceted crystal cell with subtle internal facet split to the centroid
        nodes.push(
          polygonNode(shrunk, {
            fill: fillPaint,
            'fill-opacity': '0.94',
            stroke: adjustOklch(shaded, { l: palette.theme === 'dark' ? 0.2 : -0.14 }),
            'stroke-width': fmt(sw * 0.75),
            'stroke-linejoin': 'round',
          }),
        );
        if (shrunk.length >= 4) {
          const half = Math.floor(shrunk.length / 2);
          const facetPts = [...shrunk.slice(0, half + 1), { x: cx, y: cy }];
          nodes.push(
            polygonNode(facetPts, {
              fill: '#ffffff',
              'fill-opacity': palette.theme === 'dark' ? '0.09' : '0.18',
            }),
          );
        }
      } else if (style === 'stained') {
        nodes.push(
          polygonNode(shrunk, {
            fill: fillPaint,
            'fill-opacity': '0.92',
            stroke: adjustOklch(shaded, { l: palette.theme === 'dark' ? 0.16 : -0.14 }),
            'stroke-width': fmt(sw),
            'stroke-linejoin': 'round',
          }),
        );
      } else {
        const d = roundedPolygonPath(shrunk, roundness);
        nodes.push(
          pathNode(d, {
            fill: fillPaint,
            'fill-opacity': '0.94',
          }),
        );
        if (shading === 'bevel') {
          const innerPts = shrunk.map((v) => ({
            x: cx + (v.x - cx) * 0.84,
            y: cy + (v.y - cy) * 0.84,
          }));
          nodes.push(
            pathNode(roundedPolygonPath(innerPts, roundness), {
              fill: 'none',
              stroke: '#ffffff',
              'stroke-width': '1.2',
              'stroke-opacity': palette.theme === 'dark' ? '0.18' : '0.34',
            }),
          );
        }
      }

      if (nuclei && style !== 'membrane') {
        nodes.push(
          circleNode(cx, cy, Math.max(2, spacing * 0.085), {
            fill: adjustOklch(shaded, { l: palette.theme === 'dark' ? 0.24 : -0.22 }),
            'fill-opacity': '0.72',
          }),
        );
      }
    });

    const clipId = `${idPrefix}-cell-clip`;
    let rootNode: SvgNode;

    const baseLayer = layerGroup('base', nodes);
    const innerLayers = isHeight
      ? [layerGroup('backdrop', [rectNode(0, 0, width, height, { fill: '#000000' })]), baseLayer]
      : [baseLayer];
    if (!tileable && frame === 'circle') {
      const r = minDim * 0.42;
      defs.push(
        el('clipPath', { id: clipId }, [circleNode(width * 0.5, height * 0.5, r)]),
      );
      rootNode = group({ 'clip-path': `url(#${clipId})` }, innerLayers);
    } else if (!tileable && frame === 'rounded') {
      const pad = minDim * 0.07;
      defs.push(
        el('clipPath', { id: clipId }, [
          rectNode(pad, pad, width - pad * 2, height - pad * 2, {
            rx: fmt(minDim * 0.06),
          }),
        ]),
      );
      rootNode = group({ 'clip-path': `url(#${clipId})` }, innerLayers);
    } else {
      defs.push(
        el('clipPath', { id: clipId }, [rectNode(0, 0, width, height)]),
      );
      rootNode = group({ 'clip-path': `url(#${clipId})` }, innerLayers);
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [rootNode],
      meta: {
        generatorId: 'cellular',
        seed: ctx.seed,
        disableShadow: tileable || frame === 'full',
        ...(tileable ? { tileUnit: { width, height } } : {}),
      },
    };
  },
};
