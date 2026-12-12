import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import { circleNode, el, layerGroup, pathNode, polygonNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export type WeavePattern =
  | 'seigaiha'
  | 'asanoha'
  | 'herringbone'
  | 'houndstooth'
  | 'tartan'
  | 'basketweave'
  | 'kumiko'
  | 'islamic-star';

export interface WeaveParams extends Record<string, unknown> {
  pattern: WeavePattern;
  tileSize: number;
  strokeWidth: number;
  gap: number;
  contrast: number;
  fillMode: 'filled' | 'line' | 'duotone';
  rotation: number;
}

export const weaveGenerator: ElementGenerator<WeaveParams> = {
  id: 'weave',
  name: 'Heritage Weaves & Tiles',
  shortName: 'Weaves',
  description:
    'Seamless textile & architectural lattices including Japanese seigaiha, asanoha, kumiko, herringbone, houndstooth, tartan, basketweave, and Islamic stars.',
  category: 'geometric',
  defaultSize: { width: 600, height: 600 },
  defaultContext: 'bento',
  defaultTransparentBg: true,
  supportsTileable: true,
  defaults: {
    pattern: 'seigaiha',
    tileSize: 72,
    strokeWidth: 1.8,
    gap: 2,
    contrast: 0.72,
    fillMode: 'duotone',
    rotation: 0,
  },
  controls: [
    {
      key: 'pattern',
      label: 'Lattice Style',
      description: 'Traditional textile or architectural repeating geometry.',
      type: 'select',
      options: [
        { value: 'seigaiha', label: 'Seigaiha (Wave Scales)' },
        { value: 'asanoha', label: 'Asanoha (Hemp Star)' },
        { value: 'herringbone', label: 'Herringbone Twill' },
        { value: 'houndstooth', label: 'Houndstooth Check' },
        { value: 'tartan', label: 'Tartan Plaid' },
        { value: 'basketweave', label: 'Basketweave' },
        { value: 'kumiko', label: 'Kumiko Lattice' },
        { value: 'islamic-star', label: 'Islamic Star Tile' },
      ],
      group: 'shape',
    },
    {
      key: 'tileSize',
      label: 'Tile Scale',
      description: 'Base repeating unit cell size in pixels.',
      type: 'slider',
      min: 40,
      max: 160,
      step: 4,
      unit: 'px',
      group: 'layout',
    },
    {
      key: 'fillMode',
      label: 'Surface Finish',
      description: 'Choose between solid fills, crisp linework, or two-tone weave.',
      type: 'select',
      options: [
        { value: 'duotone', label: 'Duotone Weave' },
        { value: 'filled', label: 'Solid Blocks' },
        { value: 'line', label: 'Line Engraving' },
      ],
      group: 'style',
    },
    {
      key: 'strokeWidth',
      label: 'Line Weight',
      description: 'Stroke thickness for lattice joints and ribs.',
      type: 'slider',
      min: 0.8,
      max: 4.5,
      step: 0.2,
      unit: 'px',
      group: 'style',
    },
    {
      key: 'gap',
      label: 'Joint Gap',
      description: 'Spacing inset between woven blocks.',
      type: 'slider',
      min: 0,
      max: 8,
      step: 0.5,
      unit: 'px',
      group: 'layout',
    },
    {
      key: 'contrast',
      label: 'Thread Contrast',
      description: 'Opacity and tonal separation between warp and weft threads.',
      type: 'slider',
      min: 0.25,
      max: 1.0,
      step: 0.05,
      group: 'style',
    },
    {
      key: 'rotation',
      label: 'Pattern Angle',
      description: 'Rotate the repeating weave lattice.',
      type: 'slider',
      min: 0,
      max: 45,
      step: 5,
      unit: '°',
      group: 'layout',
    },
  ],
  presets: [
    {
      id: 'weave-kyoto-seigaiha',
      name: 'Kyoto Seigaiha',
      theme: 'light',
      seed: 'kyoto-wave-01',
      paletteId: 'prussian-litho',
      params: { pattern: 'seigaiha', tileSize: 80, strokeWidth: 1.8, contrast: 0.78, fillMode: 'duotone', rotation: 0 },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'weave-asanoha-linen',
      name: 'Asanoha Linen',
      theme: 'light',
      seed: 'hemp-star-09',
      paletteId: 'atelier-linen',
      params: { pattern: 'asanoha', tileSize: 88, strokeWidth: 1.6, contrast: 0.72, fillMode: 'line', rotation: 0 },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'weave-tartan-oxblood',
      name: 'Heritage Tartan',
      theme: 'light',
      seed: 'highland-plaid-14',
      paletteId: 'oxblood-vellum',
      params: { pattern: 'tartan', tileSize: 96, strokeWidth: 2.0, contrast: 0.7, fillMode: 'duotone', rotation: 0 },
      polish: { grain: 0.03, shadow: false, transparentBg: true },
    },
    {
      id: 'weave-houndstooth-noir',
      name: 'Editorial Houndstooth',
      theme: 'light',
      seed: 'tailored-check-22',
      paletteId: 'editorial-paper',
      params: { pattern: 'houndstooth', tileSize: 64, strokeWidth: 1.2, contrast: 0.85, fillMode: 'filled', rotation: 0 },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'weave-islamic-midnight',
      name: 'Alhambra Star',
      theme: 'dark',
      seed: 'andalus-star-31',
      paletteId: 'midnight-aurora',
      params: { pattern: 'islamic-star', tileSize: 96, strokeWidth: 1.8, contrast: 0.82, fillMode: 'duotone', rotation: 0 },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const pattern = ctx.params.pattern;
    const tile = Math.round(clamp(ctx.params.tileSize, 40, 160));
    const sw = clamp(ctx.params.strokeWidth, 0.8, 4.5);
    const gap = clamp(ctx.params.gap, 0, 8);
    const contrast = clamp(ctx.params.contrast, 0.25, 1.0);
    const fillMode = ctx.params.fillMode;
    const rotation = clamp(ctx.params.rotation, 0, 45);

    const wRng = rng.fork('weave');
    const c0 = palette.colors[0] ?? '#1d3557';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.16, h: 24 });
    const c2 = palette.colors[2] ?? adjustOklch(c0, { l: -0.14, h: -20 });
    const patId = `${idPrefix}-weave-pat`;

    let unitW = tile;
    let unitH = tile;
    const baseTileNodes: SvgNode[] = [];
    const strokeTileNodes: SvgNode[] = [];

    const half = tile * 0.5;
    const q = tile * 0.25;

    if (pattern === 'seigaiha') {
      unitW = tile;
      unitH = tile * 0.5;
      const centers: [number, number][] = [
        [0, unitH],
        [tile, unitH],
        [half, 0],
        [half, unitH * 2],
        [0, 0],
        [tile, 0],
      ];
      const radii = [half * 0.96, half * 0.68, half * 0.4];
      for (const [cx, cy] of centers) {
        radii.forEach((r, ri) => {
          const fill =
            fillMode === 'line'
              ? 'none'
              : ri % 2 === 0
                ? c0
                : fillMode === 'duotone'
                  ? c1
                  : adjustOklch(c0, { l: 0.12 });
          const target = ri === 0 ? baseTileNodes : strokeTileNodes;
          target.push(
            circleNode(cx, cy, r, {
              fill,
              'fill-opacity': fillMode === 'line' ? undefined : fmt(contrast * (0.38 + ri * 0.2)),
              stroke: c0,
              'stroke-width': fmt(sw),
              'stroke-opacity': fmt(contrast),
            }),
          );
        });
      }
    } else if (pattern === 'asanoha') {
      unitW = tile;
      unitH = tile;
      const d = [
        `M 0 0 L ${fmt(tile)} ${fmt(tile)}`,
        `M ${fmt(tile)} 0 L 0 ${fmt(tile)}`,
        `M ${fmt(half)} 0 V ${fmt(tile)}`,
        `M 0 ${fmt(half)} H ${fmt(tile)}`,
        `M 0 ${fmt(half)} L ${fmt(half)} 0 L ${fmt(tile)} ${fmt(half)} L ${fmt(half)} ${fmt(tile)} Z`,
      ].join(' ');
      if (fillMode !== 'line') {
        baseTileNodes.push(
          polygonNode(
            [
              { x: half, y: 0 },
              { x: tile, y: half },
              { x: half, y: tile },
              { x: 0, y: half },
            ],
            {
              fill: fillMode === 'duotone' ? c1 : c0,
              'fill-opacity': fmt(contrast * 0.28),
            },
          ),
        );
      }
      strokeTileNodes.push(
        pathNode(d, {
          fill: 'none',
          stroke: c0,
          'stroke-width': fmt(sw),
          'stroke-linejoin': 'round',
          'stroke-opacity': fmt(contrast),
        }),
      );
    } else if (pattern === 'herringbone') {
      unitW = tile;
      unitH = tile;
      const pad = gap * 0.5;
      const planks: { pts: [number, number][]; col: string }[] = [
        {
          pts: [
            [pad, pad],
            [half - pad, half - pad],
            [half - pad, tile - pad],
            [pad, half - pad],
          ],
          col: c0,
        },
        {
          pts: [
            [half + pad, half - pad],
            [tile - pad, pad],
            [tile - pad, half - pad],
            [half + pad, tile - pad],
          ],
          col: fillMode === 'duotone' ? c1 : c0,
        },
      ];
      for (const pl of planks) {
        baseTileNodes.push(
          polygonNode(
            pl.pts.map(([x, y]) => ({ x, y })),
            {
              fill: fillMode === 'line' ? 'none' : pl.col,
              'fill-opacity': fillMode === 'line' ? undefined : fmt(contrast * 0.72),
              stroke: c0,
              'stroke-width': fmt(fillMode === 'line' ? sw : Math.max(0.8, sw * 0.65)),
              'stroke-opacity': fmt(contrast),
              'stroke-linejoin': 'round',
            },
          ),
        );
      }
    } else if (pattern === 'houndstooth') {
      unitW = tile;
      unitH = tile;
      const d = `M 0 0 H ${fmt(half)} L ${fmt(tile)} ${fmt(half)} V ${fmt(tile)} H ${fmt(half)} L 0 ${fmt(half)} Z M ${fmt(half)} 0 L ${fmt(tile)} 0 L ${fmt(half)} ${fmt(half)} Z`;
      baseTileNodes.push(
        pathNode(d, {
          fill: fillMode === 'line' ? 'none' : c0,
          'fill-opacity': fmt(contrast * 0.85),
          stroke: fillMode === 'line' ? c0 : undefined,
          'stroke-width': fillMode === 'line' ? fmt(sw) : undefined,
        }),
      );
      if (fillMode === 'duotone') {
        strokeTileNodes.push(
          rectNode(q, q, half, half, {
            fill: c1,
            'fill-opacity': fmt(contrast * 0.32),
          }),
        );
      }
    } else if (pattern === 'tartan') {
      unitW = tile;
      unitH = tile;
      const bandA = tile * 0.28;
      const bandB = tile * 0.12;
      baseTileNodes.push(
        rectNode(0, 0, bandA, tile, { fill: c0, 'fill-opacity': fmt(contrast * 0.38) }),
        rectNode(0, 0, tile, bandA, { fill: c0, 'fill-opacity': fmt(contrast * 0.38) }),
      );
      strokeTileNodes.push(
        rectNode(half, 0, bandB, tile, {
          fill: fillMode === 'duotone' ? c1 : c2,
          'fill-opacity': fmt(contrast * 0.55),
        }),
        rectNode(0, half, tile, bandB, {
          fill: fillMode === 'duotone' ? c1 : c2,
          'fill-opacity': fmt(contrast * 0.55),
        }),
        pathNode(`M ${fmt(tile * 0.78)} 0 V ${fmt(tile)} M 0 ${fmt(tile * 0.78)} H ${fmt(tile)}`, {
          fill: 'none',
          stroke: c2,
          'stroke-width': fmt(sw),
          'stroke-opacity': fmt(contrast * 0.8),
        }),
      );
    } else if (pattern === 'basketweave') {
      unitW = tile;
      unitH = tile;
      const g = gap * 0.5;
      const w = half - g * 2;
      const h = q - g * 1.5;
      // Top-left horizontal pair, top-right vertical pair, swapped on bottom
      const rects: { x: number; y: number; rw: number; rh: number; col: string }[] = [
        { x: g, y: g, rw: w, rh: h, col: c0 },
        { x: g, y: q + g * 0.5, rw: w, rh: h, col: c0 },
        { x: half + g, y: g, rw: h, rh: w, col: fillMode === 'duotone' ? c1 : c0 },
        { x: half + q + g * 0.5, y: g, rw: h, rh: w, col: fillMode === 'duotone' ? c1 : c0 },
        { x: g, y: half + g, rw: h, rh: w, col: fillMode === 'duotone' ? c1 : c0 },
        { x: q + g * 0.5, y: half + g, rw: h, rh: w, col: fillMode === 'duotone' ? c1 : c0 },
        { x: half + g, y: half + g, rw: w, rh: h, col: c0 },
        { x: half + g, y: half + q + g * 0.5, rw: w, rh: h, col: c0 },
      ];
      for (const rc of rects) {
        baseTileNodes.push(
          rectNode(rc.x, rc.y, Math.max(2, rc.rw), Math.max(2, rc.rh), {
            rx: '2',
            fill: fillMode === 'line' ? 'none' : rc.col,
            'fill-opacity': fillMode === 'line' ? undefined : fmt(contrast * 0.78),
            stroke: c0,
            'stroke-width': fmt(fillMode === 'line' ? sw : Math.max(0.8, sw * 0.5)),
            'stroke-opacity': fmt(contrast),
          }),
        );
      }
    } else if (pattern === 'kumiko') {
      unitW = tile;
      unitH = tile;
      const d = [
        `M 0 0 L ${fmt(tile)} ${fmt(tile)}`,
        `M ${fmt(tile)} 0 L 0 ${fmt(tile)}`,
        `M ${fmt(q)} 0 V ${fmt(tile)}`,
        `M ${fmt(tile * 0.75)} 0 V ${fmt(tile)}`,
        `M 0 ${fmt(q)} H ${fmt(tile)}`,
        `M 0 ${fmt(tile * 0.75)} H ${fmt(tile)}`,
      ].join(' ');
      if (fillMode !== 'line') {
        baseTileNodes.push(
          rectNode(q, q, half, half, {
            fill: fillMode === 'duotone' ? c1 : c0,
            'fill-opacity': fmt(contrast * 0.25),
          }),
        );
      }
      strokeTileNodes.push(
        pathNode(d, {
          fill: 'none',
          stroke: c0,
          'stroke-width': fmt(sw),
          'stroke-opacity': fmt(contrast),
        }),
      );
    } else {
      // 'islamic-star': 8-pointed Khatam star rosette
      unitW = tile;
      unitH = tile;
      const rOut = half * 0.88;
      const rIn = half * 0.42;
      const starPts: { x: number; y: number }[] = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = i % 2 === 0 ? rOut : rIn;
        starPts.push({ x: half + Math.cos(a) * r, y: half + Math.sin(a) * r });
      }
      baseTileNodes.push(
        polygonNode(starPts, {
          fill: fillMode === 'line' ? 'none' : fillMode === 'duotone' ? c1 : c0,
          'fill-opacity': fillMode === 'line' ? undefined : fmt(contrast * 0.42),
          stroke: c0,
          'stroke-width': fmt(sw),
          'stroke-linejoin': 'round',
          'stroke-opacity': fmt(contrast),
        }),
      );
      strokeTileNodes.push(
        pathNode(
          `M 0 ${fmt(half)} L ${fmt(half)} 0 L ${fmt(tile)} ${fmt(half)} L ${fmt(half)} ${fmt(tile)} Z`,
          {
            fill: 'none',
            stroke: c2,
            'stroke-width': fmt(Math.max(0.8, sw * 0.75)),
            'stroke-opacity': fmt(contrast * 0.7),
          },
        ),
      );
    }

    const ox = wRng.int(0, Math.max(1, Math.round(unitW) - 1));
    const oy = wRng.int(0, Math.max(1, Math.round(unitH) - 1));
    const transforms = [`translate(${ox} ${oy})`];
    if (rotation !== 0) transforms.push(`rotate(${fmt(rotation)})`);

    return {
      width,
      height,
      idPrefix,
      defs: [
        el(
          'pattern',
          {
            id: patId,
            width: fmt(unitW),
            height: fmt(unitH),
            patternUnits: 'userSpaceOnUse',
            patternTransform: transforms.join(' '),
          },
          [...baseTileNodes, ...strokeTileNodes],
        ),
      ],
      nodes: [
        layerGroup('base', [
          rectNode('0', '0', '100%', '100%', { fill: `url(#${patId})` }),
        ]),
      ],
      meta: {
        generatorId: 'weave',
        seed: ctx.seed,
        disableShadow: true,
        tileUnit: { width: unitW, height: unitH },
      },
    };
  },
};

