import { adjustOklch } from '../color/oklch';
import { clamp, fmt, lerp } from '../format';
import type { Pt } from '../geometry';
import { circleNode, el, group, layerGroup, pathNode, polygonNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface TerrazzoParams extends Record<string, unknown> {
  chipCount: number;
  minSize: number;
  maxSize: number;
  angularity: number;
  speckleDensity: number;
  mineralVeins: boolean;
  spacing: number;
}

export const terrazzoGenerator: ElementGenerator<TerrazzoParams> = {
  id: 'terrazzo',
  name: 'Terrazzo Mineral Chips',
  shortName: 'Terrazzo',
  description:
    'Architectural Venetian terrazzo collage with non-overlapping angular stone chips, mineral speckles, and hairline quarry veins.',
  category: 'retro',
  defaultSize: { width: 800, height: 600 },
  defaultContext: 'bento',
  defaultTransparentBg: false,
  supportsTileable: true,
  defaults: {
    chipCount: 54,
    minSize: 16,
    maxSize: 52,
    angularity: 5,
    speckleDensity: 0.45,
    mineralVeins: true,
    spacing: 1.0,
  },
  controls: [
    {
      key: 'chipCount',
      label: 'Stone Chips',
      description: 'Target number of primary angular terrazzo stone fragments.',
      type: 'slider',
      min: 24,
      max: 110,
      step: 2,
      group: 'shape',
    },
    {
      key: 'minSize',
      label: 'Min Chip Size',
      description: 'Minimum radius of placed stone chips in pixels.',
      type: 'slider',
      min: 8,
      max: 32,
      step: 2,
      unit: 'px',
      group: 'shape',
    },
    {
      key: 'maxSize',
      label: 'Max Chip Size',
      description: 'Maximum radius of hero stone chips in pixels.',
      type: 'slider',
      min: 24,
      max: 78,
      step: 2,
      unit: 'px',
      group: 'shape',
    },
    {
      key: 'angularity',
      label: 'Facet Sides',
      description: 'Number of cleaved polygon vertices per stone fragment.',
      type: 'slider',
      min: 3,
      max: 7,
      step: 1,
      group: 'shape',
    },
    {
      key: 'speckleDensity',
      label: 'Mineral Speckles',
      description: 'Density of fine aggregate flecks filling the mortar gaps.',
      type: 'slider',
      min: 0,
      max: 1,
      step: 0.05,
      group: 'shape',
    },
    {
      key: 'spacing',
      label: 'Mortar Gap',
      description: 'Minimum clearance multiplier between neighboring stone chips.',
      type: 'slider',
      min: 0.7,
      max: 1.6,
      step: 0.05,
      group: 'layout',
    },
    {
      key: 'mineralVeins',
      label: 'Quarry Veins',
      description: 'Add delicate crystalline hairline fractures inside larger chips.',
      type: 'toggle',
      group: 'style',
    },
  ],
  presets: [
    {
      id: 'terrazzo-venetian-linen',
      name: 'Venetian Linen',
      theme: 'light',
      seed: 'venice-mortar-04',
      paletteId: 'atelier-linen',
      params: { chipCount: 56, minSize: 16, maxSize: 54, angularity: 5, speckleDensity: 0.5, mineralVeins: true, spacing: 1.05 },
      polish: { grain: 0.03, shadow: false, transparentBg: false },
    },
    {
      id: 'terrazzo-risograph-clay',
      name: 'Risograph Clay',
      theme: 'light',
      seed: 'terracotta-slab-12',
      paletteId: 'risograph-amber',
      params: { chipCount: 64, minSize: 14, maxSize: 48, angularity: 4, speckleDensity: 0.65, mineralVeins: true, spacing: 0.95 },
      polish: { grain: 0.04, shadow: false, transparentBg: false },
    },
    {
      id: 'terrazzo-obsidian-quartz',
      name: 'Obsidian Quartz',
      theme: 'dark',
      seed: 'dark-granite-19',
      paletteId: 'obsidian-emerald',
      params: { chipCount: 48, minSize: 18, maxSize: 58, angularity: 6, speckleDensity: 0.4, mineralVeins: true, spacing: 1.1 },
      polish: { grain: 0.02, shadow: false, transparentBg: false },
    },
    {
      id: 'terrazzo-pastel-confetti',
      name: 'Milanese Studio',
      theme: 'light',
      seed: 'memphis-slab-27',
      paletteId: 'sunset-coral',
      params: { chipCount: 72, minSize: 12, maxSize: 44, angularity: 5, speckleDensity: 0.55, mineralVeins: false, spacing: 0.9 },
      polish: { grain: 0.02, shadow: false, transparentBg: false },
    },
    {
      id: 'terrazzo-prussian-slate',
      name: 'Prussian Slate',
      theme: 'light',
      seed: 'slate-quarry-33',
      paletteId: 'prussian-litho',
      params: { chipCount: 52, minSize: 16, maxSize: 50, angularity: 5, speckleDensity: 0.45, mineralVeins: true, spacing: 1.05 },
      polish: { grain: 0.03, shadow: false, transparentBg: false },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const chipCount = Math.round(clamp(ctx.params.chipCount, 24, 110));
    const minSize = clamp(ctx.params.minSize, 8, 32);
    const maxSize = Math.max(minSize + 4, clamp(ctx.params.maxSize, 24, 78));
    const angularity = Math.round(clamp(ctx.params.angularity, 3, 7));
    const speckleDensity = clamp(ctx.params.speckleDensity, 0, 1);
    const mineralVeins = Boolean(ctx.params.mineralVeins);
    const spacing = clamp(ctx.params.spacing, 0.7, 1.6);
    const tileable = Boolean(ctx.tileable);

    const tRng = rng.fork('terrazzo');
    const minDim = Math.min(width, height);
    const scaleFactor = minDim / 600;
    const rMin = minSize * scaleFactor;
    const rMax = maxSize * scaleFactor;
    const pad = tileable ? 0 : rMax * 0.65;

    interface Chip {
      x: number;
      y: number;
      r: number;
      pts: Pt[];
      colorIdx: number;
      veinPts?: [Pt, Pt];
    }

    const torusDist = (ax: number, ay: number, bx: number, by: number): number => {
      if (!tileable) return Math.hypot(ax - bx, ay - by);
      let dx = Math.abs(ax - bx);
      let dy = Math.abs(ay - by);
      if (dx > width * 0.5) dx = width - dx;
      if (dy > height * 0.5) dy = height - dy;
      return Math.hypot(dx, dy);
    };

    const chips: Chip[] = [];
    let attempts = 0;
    while (chips.length < chipCount && attempts < chipCount * 36) {
      attempts += 1;
      const x = tRng.range(pad, width - pad);
      const y = tRng.range(pad, height - pad);
      // Power-law size distribution: a few large hero slabs + many medium chips
      const u = tRng.next();
      const r = lerp(rMin, rMax, u * u);

      if (chips.some((c) => torusDist(c.x, c.y, x, y) < (c.r + r) * 0.88 * spacing)) {
        continue;
      }

      const verts = angularity + (tRng.chance(0.35) ? 1 : 0);
      const baseAngle = tRng.range(0, Math.PI * 2);
      const localPts: Pt[] = [];
      for (let v = 0; v < verts; v++) {
        const a = baseAngle + (v / verts) * Math.PI * 2 + tRng.range(-0.26, 0.26);
        const rad = r * tRng.range(0.58, 1.05);
        localPts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
      }

      let veinPts: [Pt, Pt] | undefined;
      if (mineralVeins && r > rMin * 1.45 && tRng.chance(0.55)) {
        const i0 = tRng.int(0, localPts.length - 1);
        const i1 = (i0 + Math.floor(localPts.length / 2)) % localPts.length;
        veinPts = [
          { x: localPts[i0].x * 0.72, y: localPts[i0].y * 0.72 },
          { x: localPts[i1].x * 0.72, y: localPts[i1].y * 0.72 },
        ];
      }

      chips.push({
        x,
        y,
        r,
        pts: localPts,
        colorIdx: chips.length % Math.max(1, palette.colors.length),
        veinPts,
      });
    }

    const activeColors =
      palette.colors.length >= 3
        ? palette.colors
        : [
            palette.colors[0] ?? '#c85a32',
            adjustOklch(palette.colors[0] ?? '#c85a32', { l: 0.14, h: 36 }),
            adjustOklch(palette.colors[0] ?? '#c85a32', { l: -0.12, h: -32 }),
          ];

    const chipNodes: SvgNode[] = [];
    const veinNodes: SvgNode[] = [];
    const speckleNodes: SvgNode[] = [];

    const emitChipAt = (chip: Chip, ox: number, oy: number) => {
      const col = activeColors[chip.colorIdx % activeColors.length];
      const worldPts = chip.pts.map((p) => ({ x: chip.x + ox + p.x, y: chip.y + oy + p.y }));
      chipNodes.push(
        polygonNode(worldPts, {
          fill: col,
          'fill-opacity': '0.94',
        }),
      );
      if (chip.veinPts) {
        const [p0, p1] = chip.veinPts;
        const veinColor = adjustOklch(col, { l: palette.theme === 'dark' ? 0.24 : -0.22 });
        veinNodes.push(
          pathNode(
            `M ${fmt(chip.x + ox + p0.x)} ${fmt(chip.y + oy + p0.y)} L ${fmt(chip.x + ox + p1.x)} ${fmt(chip.y + oy + p1.y)}`,
            {
              fill: 'none',
              stroke: veinColor,
              'stroke-width': fmt(Math.max(0.8, 1.15 * scaleFactor)),
              'stroke-opacity': '0.5',
              'stroke-linecap': 'round',
            },
          ),
        );
      }
    };

    for (const chip of chips) {
      emitChipAt(chip, 0, 0);
      if (tileable) {
        const reach = chip.r * 1.25;
        const oxs = [0];
        const oys = [0];
        if (chip.x < reach) oxs.push(width);
        if (chip.x > width - reach) oxs.push(-width);
        if (chip.y < reach) oys.push(height);
        if (chip.y > height - reach) oys.push(-height);
        for (const ox of oxs) {
          for (const oy of oys) {
            if (ox === 0 && oy === 0) continue;
            emitChipAt(chip, ox, oy);
          }
        }
      }
    }

    const speckleTarget = Math.round(speckleDensity * 95);
    for (let s = 0; s < speckleTarget; s++) {
      const sx = tRng.range(4, width - 4);
      const sy = tRng.range(4, height - 4);
      const sr = tRng.range(1.4, 3.6) * scaleFactor;
      const col = activeColors[(s + 1) % activeColors.length];
      speckleNodes.push(
        circleNode(sx, sy, sr, {
          fill: col,
          'fill-opacity': fmt(tRng.range(0.45, 0.85)),
        }),
      );
    }

    const layers: SvgNode[] = [
      layerGroup('base', chipNodes),
      ...(veinNodes.length > 0 ? [layerGroup('detail', veinNodes)] : []),
      ...(speckleNodes.length > 0 ? [layerGroup('accent', speckleNodes)] : []),
    ];

    const defs: SvgNode[] = [];
    let rootNodes: SvgNode[] = layers;
    if (tileable) {
      const clipId = `${idPrefix}-terrazzo-clip`;
      defs.push(el('clipPath', { id: clipId }, [rectNode(0, 0, width, height)]));
      rootNodes = [group({ 'clip-path': `url(#${clipId})` }, layers)];
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: rootNodes,
      meta: {
        generatorId: 'terrazzo',
        seed: ctx.seed,
        disableShadow: true,
        ...(tileable ? { tileUnit: { width, height } } : {}),
      },
    };
  },
};
