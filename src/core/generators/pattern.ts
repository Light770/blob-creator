import { clamp, fmt } from '../format';
import { circleNode, el, group, layerGroup, pathNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface PatternParams extends Record<string, unknown> {
  motif:
    | 'crosses'
    | 'dots'
    | 'grid'
    | 'diagonal'
    | 'waves'
    | 'chevron'
    | 'herringbone'
    | 'rings';
  offset: 'grid' | 'half-brick' | 'half-drop';
  tileSize: number;
  strokeWidth: number;
  opacity: number;
  rotation: number;
  duotone: boolean;
  dotScale: number;
}

export const patternGenerator: ElementGenerator<PatternParams> = {
  id: 'pattern',
  name: 'Seamless Patterns',
  shortName: 'Patterns',
  description:
    'Tileable architectural SVG <pattern> backgrounds engineered for crisp CSS data-URI background repeats.',
  category: 'ui-utility',
  defaultSize: { width: 240, height: 240 },
  defaultContext: 'bento',
  defaultTransparentBg: true,
  supportsTileable: true,
  defaults: {
    motif: 'crosses',
    offset: 'grid',
    tileSize: 28,
    strokeWidth: 1.4,
    opacity: 0.45,
    rotation: 0,
    duotone: true,
    dotScale: 1.0,
  },
  controls: [
    {
      key: 'motif',
      label: 'Pattern Motif',
      description: 'Minimal architectural micro-motif repeated across the tile lattice.',
      type: 'select',
      options: [
        { value: 'crosses', label: 'Architect Plus' },
        { value: 'dots', label: 'Polka Matrix' },
        { value: 'grid', label: 'Blueprint Grid' },
        { value: 'diagonal', label: 'Hairline Diagonal' },
        { value: 'waves', label: 'Periodic Waves' },
        { value: 'chevron', label: 'Subtle Chevron' },
        { value: 'herringbone', label: 'Herringbone Weave' },
        { value: 'rings', label: 'Quarter Rings' },
      ],
      group: 'shape',
    },
    {
      key: 'offset',
      label: 'Repeat Lattice',
      description: 'Tile repeat symmetry: straight grid, half-brick row shift, or half-drop column shift.',
      type: 'select',
      options: [
        { value: 'grid', label: 'Grid' },
        { value: 'half-brick', label: 'Half-Brick' },
        { value: 'half-drop', label: 'Half-Drop' },
      ],
      group: 'layout',
    },
    {
      key: 'tileSize',
      label: 'Tile Spacing',
      type: 'slider',
      min: 12,
      max: 80,
      step: 4,
      unit: 'px',
      group: 'shape',
    },
    {
      key: 'strokeWidth',
      label: 'Line Weight',
      type: 'slider',
      min: 0.8,
      max: 3.4,
      step: 0.2,
      group: 'style',
    },
    {
      key: 'opacity',
      label: 'Ink Opacity',
      type: 'slider',
      min: 0.15,
      max: 0.9,
      step: 0.05,
      group: 'style',
    },
    {
      key: 'dotScale',
      label: 'Motif Scale',
      type: 'slider',
      min: 0.6,
      max: 1.6,
      step: 0.1,
      group: 'style',
      when: (p) =>
        p.motif === 'dots' ||
        p.motif === 'crosses' ||
        p.motif === 'grid' ||
        p.motif === 'waves' ||
        p.motif === 'rings',
    },
    {
      key: 'rotation',
      label: 'Tile Angle',
      type: 'slider',
      min: 0,
      max: 45,
      step: 15,
      unit: '°',
      group: 'layout',
    },
    {
      key: 'duotone',
      label: 'Accent Secondary',
      type: 'toggle',
      group: 'style',
      when: (p) =>
        p.motif === 'dots' ||
        p.motif === 'crosses' ||
        p.motif === 'grid' ||
        p.motif === 'rings',
    },
  ],
  presets: [
    {
      id: 'pattern-architect-plus',
      name: 'Architect Plus',
      theme: 'light',
      seed: 'draft-plus-01',
      paletteId: 'minimal-ink',
      params: { motif: 'crosses', tileSize: 28, strokeWidth: 1.4, opacity: 0.45, rotation: 0, duotone: true },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'pattern-midnight-blueprint',
      name: 'Midnight Grid',
      theme: 'dark',
      seed: 'blueprint-09',
      paletteId: 'slate-dark',
      params: { motif: 'grid', tileSize: 32, strokeWidth: 1.0, opacity: 0.32, rotation: 0, duotone: true },
      polish: { grain: 0, shadow: false, transparentBg: false },
    },
    {
      id: 'pattern-subtle-polka',
      name: 'Subtle Polka',
      theme: 'light',
      seed: 'dot-matrix-12',
      paletteId: 'saas-indigo',
      params: { motif: 'dots', tileSize: 24, strokeWidth: 1.8, opacity: 0.45, rotation: 0, duotone: true, dotScale: 1.1 },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'pattern-editorial-waves',
      name: 'Editorial Waves',
      theme: 'light',
      seed: 'linen-wave-06',
      paletteId: 'editorial-paper',
      params: { motif: 'waves', tileSize: 36, strokeWidth: 1.4, opacity: 0.48, rotation: 0, duotone: false },
      polish: { grain: 0.02, shadow: false, transparentBg: false },
    },
    {
      id: 'pattern-botanical-rings',
      name: 'Botanical Rings',
      theme: 'light',
      seed: 'weave-sage-21',
      paletteId: 'botanical-sage',
      params: { motif: 'rings', tileSize: 36, strokeWidth: 1.4, opacity: 0.45, rotation: 0, duotone: true },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const motif = ctx.params.motif;
    const offset = ctx.params.offset ?? 'grid';
    const tile = Math.round(clamp(ctx.params.tileSize, 12, 80));
    const sw = clamp(ctx.params.strokeWidth, 0.8, 3.4);
    const opacity = clamp(ctx.params.opacity, 0.15, 0.9);
    const rotation = clamp(ctx.params.rotation, 0, 45);
    const duotone = Boolean(ctx.params.duotone);
    const dotScale = clamp(ctx.params.dotScale, 0.6, 1.6);

    const patRng = rng.fork('pattern');
    const ink = palette.colors[0] ?? '#0f172a';
    const accent = duotone ? (palette.colors[1] ?? ink) : ink;
    const half = tile * 0.5;
    const patId = `${idPrefix}-pat`;

    const offsetX = patRng.int(0, tile - 1);
    const offsetY = patRng.int(0, tile - 1);
    const tileNodes: SvgNode[] = [];

    if (motif === 'dots') {
      const r = sw * 1.15 * dotScale;
      tileNodes.push(
        circleNode(half, half, r, { fill: ink, 'fill-opacity': fmt(opacity) }),
      );
      const r2 = r * 0.65;
      for (const [cx, cy] of [
        [0, 0],
        [tile, 0],
        [0, tile],
        [tile, tile],
      ]) {
        tileNodes.push(
          circleNode(cx, cy, r2, {
            fill: accent,
            'fill-opacity': fmt(opacity * 0.72),
          }),
        );
      }
    } else if (motif === 'crosses') {
      const arm = tile * 0.16 * dotScale;
      tileNodes.push(
        pathNode(
          `M ${fmt(half - arm)} ${fmt(half)} H ${fmt(half + arm)} M ${fmt(half)} ${fmt(half - arm)} V ${fmt(half + arm)}`,
          {
            fill: 'none',
            stroke: ink,
            'stroke-width': fmt(sw),
            'stroke-linecap': 'round',
            'stroke-opacity': fmt(opacity),
          },
        ),
      );
      if (duotone) {
        tileNodes.push(
          circleNode(0, 0, sw * 0.65 * dotScale, {
            fill: accent,
            'fill-opacity': fmt(opacity * 0.65),
          }),
        );
      }
    } else if (motif === 'grid') {
      tileNodes.push(
        pathNode(`M ${fmt(tile)} 0 L 0 0 0 ${fmt(tile)}`, {
          fill: 'none',
          stroke: ink,
          'stroke-width': fmt(sw),
          'stroke-opacity': fmt(opacity),
        }),
        circleNode(0, 0, sw * 1.15 * dotScale, {
          fill: accent,
          'fill-opacity': fmt(clamp(opacity * 1.25, 0, 1)),
        }),
      );
    } else if (motif === 'diagonal') {
      tileNodes.push(
        pathNode(
          `M ${fmt(-half)} ${fmt(half)} L ${fmt(half)} ${fmt(-half)} M 0 ${fmt(tile)} L ${fmt(tile)} 0 M ${fmt(half)} ${fmt(tile + half)} L ${fmt(tile + half)} ${fmt(half)}`,
          {
            fill: 'none',
            stroke: ink,
            'stroke-width': fmt(sw),
            'stroke-opacity': fmt(opacity),
          },
        ),
      );
    } else if (motif === 'waves') {
      const amp = tile * 0.24 * dotScale;
      const mid = half;
      tileNodes.push(
        pathNode(
          `M 0 ${fmt(mid)} C ${fmt(tile * 0.25)} ${fmt(mid - amp)}, ${fmt(tile * 0.25)} ${fmt(mid - amp)}, ${fmt(half)} ${fmt(mid)} C ${fmt(tile * 0.75)} ${fmt(mid + amp)}, ${fmt(tile * 0.75)} ${fmt(mid + amp)}, ${fmt(tile)} ${fmt(mid)}`,
          {
            fill: 'none',
            stroke: ink,
            'stroke-width': fmt(sw),
            'stroke-linecap': 'round',
            'stroke-opacity': fmt(opacity),
          },
        ),
      );
    } else if (motif === 'herringbone') {
      tileNodes.push(
        pathNode(
          `M 0 ${fmt(half)} L ${fmt(half)} 0 L ${fmt(tile)} ${fmt(half)} M ${fmt(half)} ${fmt(half)} L ${fmt(half)} ${fmt(tile)}`,
          {
            fill: 'none',
            stroke: ink,
            'stroke-width': fmt(sw),
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'stroke-opacity': fmt(opacity),
          },
        ),
      );
    } else if (motif === 'rings') {
      const r = half * dotScale;
      tileNodes.push(
        pathNode(`M ${fmt(half)} 0 A ${fmt(r)} ${fmt(r)} 0 0 1 0 ${fmt(half)}`, {
          fill: 'none',
          stroke: ink,
          'stroke-width': fmt(sw),
          'stroke-opacity': fmt(opacity),
        }),
        pathNode(
          `M ${fmt(tile)} ${fmt(half)} A ${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(half)} ${fmt(tile)}`,
          {
            fill: 'none',
            stroke: accent,
            'stroke-width': fmt(sw),
            'stroke-opacity': fmt(opacity * 0.85),
          },
        ),
      );
    } else {
      const top = tile * 0.26;
      const bot = tile * 0.72;
      tileNodes.push(
        pathNode(
          `M 0 ${fmt(bot)} L ${fmt(half)} ${fmt(top)} L ${fmt(tile)} ${fmt(bot)}`,
          {
            fill: 'none',
            stroke: ink,
            'stroke-width': fmt(sw),
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'stroke-opacity': fmt(opacity),
          },
        ),
      );
    }

    let patW = tile;
    let patH = tile;
    let finalTileNodes: SvgNode[] = tileNodes;
    if (offset === 'half-brick') {
      patW = tile;
      patH = tile * 2;
      finalTileNodes = [
        group(undefined, tileNodes),
        group({ transform: `translate(${fmt(half)} ${fmt(tile)})` }, tileNodes),
        group({ transform: `translate(${fmt(-half)} ${fmt(tile)})` }, tileNodes),
      ];
    } else if (offset === 'half-drop') {
      patW = tile * 2;
      patH = tile;
      finalTileNodes = [
        group(undefined, tileNodes),
        group({ transform: `translate(${fmt(tile)} ${fmt(half)})` }, tileNodes),
        group({ transform: `translate(${fmt(tile)} ${fmt(-half)})` }, tileNodes),
      ];
    }

    const transforms: string[] = [];
    if (offsetX !== 0 || offsetY !== 0) {
      transforms.push(`translate(${offsetX} ${offsetY})`);
    }
    if (rotation !== 0) {
      transforms.push(`rotate(${fmt(rotation)})`);
    }

    const patternAttrs: Record<string, string> = {
      id: patId,
      width: fmt(patW),
      height: fmt(patH),
      patternUnits: 'userSpaceOnUse',
    };
    if (transforms.length > 0) {
      patternAttrs.patternTransform = transforms.join(' ');
    }

    return {
      width,
      height,
      idPrefix,
      defs: [el('pattern', patternAttrs, finalTileNodes)],
      nodes: [layerGroup('base', [rectNode('0', '0', '100%', '100%', { fill: `url(#${patId})` })])],
      meta: {
        generatorId: 'pattern',
        seed: ctx.seed,
        disableShadow: true,
        tileUnit: { width: patW, height: patH },
      },
    };
  },
};
