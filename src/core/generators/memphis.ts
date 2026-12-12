import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import { circleNode, el, group, layerGroup, pathNode, polygonNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface MemphisParams extends Record<string, unknown> {
  layout: 'scatter' | 'border' | 'diagonal' | 'corners' | 'grid';
  shapeMix: 'all' | 'geometric' | 'playful' | 'minimal';
  count: number;
  elementScale: number;
  sizeVariance: number;
  spacing: number;
  outlineRatio: number;
  strokeWidth: number;
  patternFill: 'none' | 'stripes' | 'dots';
  inkOutline: boolean;
  hardShadow: boolean;
  includeSquiggles: boolean;
  rotationSpread: number;
}

type MemphisKind =
  | 'circle'
  | 'pill'
  | 'triangle'
  | 'semicircle'
  | 'arch'
  | 'diamond'
  | 'checker'
  | 'plus'
  | 'squiggle'
  | 'wave'
  | 'dots'
  | 'dotGrid';

export const memphisGenerator: ElementGenerator<MemphisParams> = {
  id: 'memphis',
  name: 'Memphis Confetti',
  shortName: 'Memphis',
  description:
    'Playful 80s Neo-Memphis & editorial geometric confetti: pills, arches, checker tiles, wavy squiggles, striped/dotted fills, and offset ink outlines.',
  category: 'retro',
  defaultSize: { width: 960, height: 640 },
  defaultContext: 'hero',
  defaultTransparentBg: true,
  supportsTileable: true,
  defaults: {
    layout: 'scatter',
    shapeMix: 'all',
    count: 28,
    elementScale: 1.0,
    sizeVariance: 0.25,
    spacing: 1.0,
    outlineRatio: 0.4,
    strokeWidth: 3.2,
    patternFill: 'none',
    inkOutline: false,
    hardShadow: false,
    includeSquiggles: true,
    rotationSpread: 1.0,
  },
  controls: [
    {
      key: 'layout',
      label: 'Arrangement',
      type: 'select',
      options: [
        { value: 'scatter', label: 'Balanced Scatter' },
        { value: 'border', label: 'Open-Center Frame' },
        { value: 'corners', label: 'Corner Clusters' },
        { value: 'diagonal', label: 'Diagonal Stream' },
        { value: 'grid', label: 'Jittered Grid' },
      ],
      group: 'layout',
    },
    {
      key: 'shapeMix',
      label: 'Shape Family',
      type: 'select',
      options: [
        { value: 'all', label: 'Full Memphis Mix' },
        { value: 'geometric', label: 'Swiss Geometric' },
        { value: 'playful', label: '80s Playful' },
        { value: 'minimal', label: 'Editorial Marks' },
      ],
      group: 'shape',
    },
    {
      key: 'count',
      label: 'Element Count',
      type: 'slider',
      min: 10,
      max: 64,
      step: 2,
      group: 'shape',
    },
    {
      key: 'elementScale',
      label: 'Piece Scale',
      type: 'slider',
      min: 0.6,
      max: 1.5,
      step: 0.1,
      group: 'shape',
    },
    {
      key: 'sizeVariance',
      label: 'Size Hierarchy',
      type: 'slider',
      min: 0,
      max: 0.6,
      step: 0.1,
      group: 'shape',
    },
    {
      key: 'spacing',
      label: 'Breathing Room',
      type: 'slider',
      min: 0.5,
      max: 1.8,
      step: 0.1,
      group: 'layout',
    },
    {
      key: 'patternFill',
      label: 'Patterned Fills',
      type: 'select',
      options: [
        { value: 'none', label: 'Solid Color' },
        { value: 'stripes', label: '80s Stripes' },
        { value: 'dots', label: 'Polka Halftone' },
      ],
      group: 'style',
    },
    {
      key: 'outlineRatio',
      label: 'Outlined Mix',
      type: 'slider',
      min: 0,
      max: 1.0,
      step: 0.1,
      group: 'style',
    },
    {
      key: 'strokeWidth',
      label: 'Stroke Weight',
      type: 'slider',
      min: 1.8,
      max: 6.0,
      step: 0.4,
      unit: 'px',
      group: 'style',
    },
    {
      key: 'inkOutline',
      label: 'Offset Ink Keyline',
      type: 'toggle',
      group: 'style',
    },
    {
      key: 'hardShadow',
      label: '80s Offset Shadow',
      type: 'toggle',
      group: 'style',
    },
    {
      key: 'includeSquiggles',
      label: 'Zigzag & Waves',
      type: 'toggle',
      group: 'shape',
      when: (p) => p.shapeMix === 'all' || p.shapeMix === 'playful',
    },
    {
      key: 'rotationSpread',
      label: 'Playful Tilt',
      type: 'slider',
      min: 0,
      max: 1.0,
      step: 0.1,
      group: 'layout',
    },
  ],
  presets: [
    {
      id: 'memphis-bauhaus-pop',
      name: 'Milano 1984',
      theme: 'light',
      seed: 'confetti-1984',
      paletteId: 'swiss-bauhaus',
      params: {
        layout: 'scatter',
        shapeMix: 'all',
        count: 30,
        elementScale: 1.05,
        sizeVariance: 0.3,
        spacing: 1.0,
        outlineRatio: 0.35,
        strokeWidth: 3.4,
        patternFill: 'stripes',
        inkOutline: true,
        hardShadow: true,
        includeSquiggles: true,
        rotationSpread: 1.0,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'memphis-hero-frame',
      name: 'Corner Confetti',
      theme: 'light',
      seed: 'frame-pop-11',
      paletteId: 'sunset-coral',
      params: {
        layout: 'corners',
        shapeMix: 'playful',
        count: 28,
        elementScale: 1.05,
        sizeVariance: 0.3,
        spacing: 0.9,
        outlineRatio: 0.45,
        strokeWidth: 3.2,
        patternFill: 'dots',
        inkOutline: false,
        hardShadow: true,
        includeSquiggles: true,
        rotationSpread: 0.9,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'memphis-neon-arcade',
      name: 'Neon Arcade',
      theme: 'dark',
      seed: 'arcade-88',
      paletteId: 'cyber-mint',
      params: {
        layout: 'scatter',
        shapeMix: 'all',
        count: 32,
        elementScale: 0.95,
        sizeVariance: 0.25,
        spacing: 1.0,
        outlineRatio: 0.55,
        strokeWidth: 3.0,
        patternFill: 'stripes',
        inkOutline: false,
        hardShadow: false,
        includeSquiggles: true,
        rotationSpread: 1.0,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'memphis-pastel-stream',
      name: 'Pastel Stream',
      theme: 'light',
      seed: 'stream-05',
      paletteId: 'soft-lavender',
      params: {
        layout: 'diagonal',
        shapeMix: 'geometric',
        count: 26,
        elementScale: 1.1,
        sizeVariance: 0.3,
        spacing: 1.0,
        outlineRatio: 0.3,
        strokeWidth: 3.0,
        patternFill: 'dots',
        inkOutline: true,
        hardShadow: false,
        rotationSpread: 0.8,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'memphis-editorial-ink',
      name: 'Swiss Grid Marks',
      theme: 'light',
      seed: 'zine-marks-21',
      paletteId: 'minimal-ink',
      params: {
        layout: 'grid',
        shapeMix: 'minimal',
        count: 24,
        elementScale: 0.9,
        sizeVariance: 0.2,
        spacing: 1.1,
        outlineRatio: 0.65,
        strokeWidth: 2.6,
        patternFill: 'none',
        inkOutline: false,
        hardShadow: false,
        rotationSpread: 0.5,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const layout = ctx.params.layout;
    const shapeMix = ctx.params.shapeMix;
    const count = Math.round(clamp(ctx.params.count, 10, 64));
    const elScale = clamp(ctx.params.elementScale, 0.6, 1.5);
    const sizeVariance = clamp(ctx.params.sizeVariance, 0, 0.6);
    const spacing = clamp(ctx.params.spacing, 0.5, 1.8);
    const outlineRatio = clamp(ctx.params.outlineRatio, 0, 1);
    const sw = clamp(ctx.params.strokeWidth, 1.8, 6.0);
    const patternFill = ctx.params.patternFill;
    const inkOutline = Boolean(ctx.params.inkOutline);
    const hardShadow = Boolean(ctx.params.hardShadow);
    const includeSquiggles = Boolean(ctx.params.includeSquiggles);
    const rotSpread = clamp(ctx.params.rotationSpread, 0, 1);

    const mRng = rng.fork('memphis');
    const tileable = Boolean(ctx.tileable);
    const minDim = Math.min(width, height);
    const baseSize = minDim * 0.048 * elScale;
    const pad = tileable ? 0 : baseSize * 1.4;
    const minGap = baseSize * 1.55 * spacing;

    interface Placed {
      x: number;
      y: number;
      r: number;
    }

    const placed: Placed[] = [];

    const torusDist = (ax: number, ay: number, bx: number, by: number): number => {
      if (!tileable) return Math.hypot(ax - bx, ay - by);
      let dx = Math.abs(ax - bx);
      let dy = Math.abs(ay - by);
      if (dx > width * 0.5) dx = width - dx;
      if (dy > height * 0.5) dy = height - dy;
      return Math.hypot(dx, dy);
    };

    if (layout === 'grid') {
      const aspect = width / height;
      const rows = Math.max(2, Math.round(Math.sqrt(count / aspect)));
      const cols = Math.max(2, Math.round(count / rows));
      const cellW = (width - pad * 2) / cols;
      const cellH = (height - pad * 2) / rows;
      for (let rIdx = 0; rIdx < rows; rIdx++) {
        for (let cIdx = 0; cIdx < cols; cIdx++) {
          if (placed.length >= count) break;
          const rawX = pad + (cIdx + 0.5) * cellW + mRng.range(-cellW * 0.24, cellW * 0.24);
          const rawY = pad + (rIdx + 0.5) * cellH + mRng.range(-cellH * 0.24, cellH * 0.24);
          const x = tileable ? ((rawX % width) + width) % width : rawX;
          const y = tileable ? ((rawY % height) + height) % height : rawY;
          const r = baseSize * mRng.range(1 - sizeVariance, 1 + sizeVariance);
          placed.push({ x, y, r });
        }
      }
    } else {
      let attempts = 0;
      const corners: readonly [number, number][] = [
        [0.14, 0.16],
        [0.86, 0.16],
        [0.14, 0.84],
        [0.86, 0.84],
      ];

      while (placed.length < count && attempts < count * 35) {
        attempts += 1;
        let x: number;
        let y: number;

        if (!tileable && layout === 'diagonal') {
          const t = mRng.range(0.05, 0.95);
          const perp = mRng.range(-0.24, 0.24) * minDim;
          x = clamp(pad + t * (width - pad * 2) - perp * 0.55, pad, width - pad);
          y = clamp(
            height - pad - t * (height - pad * 2) - perp * 0.55,
            pad,
            height - pad,
          );
        } else if (!tileable && layout === 'corners') {
          const [cxFrac, cyFrac] = corners[placed.length % 4];
          const spreadX = width * 0.22;
          const spreadY = height * 0.24;
          x = clamp(cxFrac * width + mRng.range(-spreadX, spreadX), pad, width - pad);
          y = clamp(cyFrac * height + mRng.range(-spreadY, spreadY), pad, height - pad);
        } else {
          x = mRng.range(pad, width - pad);
          y = mRng.range(pad, height - pad);
          if (!tileable && layout === 'border') {
            const nx = Math.abs(x / width - 0.5);
            const ny = Math.abs(y / height - 0.5);
            if (nx < 0.26 && ny < 0.26) continue;
          }
        }

        const r = baseSize * mRng.range(1 - sizeVariance, 1 + sizeVariance);
        if (placed.every((p) => torusDist(p.x, p.y, x, y) >= (p.r + r) * 0.9 + minGap * 0.35)) {
          placed.push({ x, y, r });
        }
      }
    }

    const activeColors =
      palette.colors.length >= 3
        ? palette.colors.slice(0, 4)
        : [
            palette.colors[0] ?? '#e63946',
            palette.colors[1] ?? adjustOklch(palette.colors[0] ?? '#e63946', { h: 45 }),
            adjustOklch(palette.colors[0] ?? '#e63946', { h: -45 }),
          ];

    const defs: SvgNode[] = [];
    const patternIds: string[] = [];
    if (patternFill !== 'none') {
      activeColors.forEach((col, cIdx) => {
        const patId = `${idPrefix}-mem-pat-${cIdx}`;
        patternIds.push(patId);
        if (patternFill === 'stripes') {
          defs.push(
            el(
              'pattern',
              {
                id: patId,
                width: '10',
                height: '10',
                patternUnits: 'userSpaceOnUse',
                patternTransform: 'rotate(45)',
              },
              [
                rectNode(0, 0, 10, 10, { fill: adjustOklch(col, { l: 0.22 }), 'fill-opacity': '0.35' }),
                rectNode(0, 0, 4.5, 10, { fill: col }),
              ],
            ),
          );
        } else {
          defs.push(
            el(
              'pattern',
              {
                id: patId,
                width: '10',
                height: '10',
                patternUnits: 'userSpaceOnUse',
              },
              [
                rectNode(0, 0, 10, 10, { fill: adjustOklch(col, { l: 0.2 }), 'fill-opacity': '0.3' }),
                circleNode(5, 5, 2.3, { fill: col }),
              ],
            ),
          );
        }
      });
    }

    const kinds: readonly MemphisKind[] =
      shapeMix === 'geometric'
        ? ['circle', 'triangle', 'semicircle', 'diamond', 'pill', 'checker']
        : shapeMix === 'minimal'
          ? ['circle', 'plus', 'dots', 'pill', 'dotGrid']
          : shapeMix === 'playful'
            ? includeSquiggles
              ? ['pill', 'semicircle', 'arch', 'squiggle', 'wave', 'checker', 'dots', 'circle']
              : ['pill', 'semicircle', 'arch', 'checker', 'dots', 'circle']
            : includeSquiggles
              ? ['circle', 'pill', 'triangle', 'semicircle', 'arch', 'diamond', 'checker', 'plus', 'squiggle', 'wave', 'dots', 'dotGrid']
              : ['circle', 'pill', 'triangle', 'semicircle', 'arch', 'diamond', 'checker', 'plus', 'dots', 'dotGrid'];

    const inkCol = palette.theme === 'dark' ? '#f8fafc' : '#111111';
    const shadowCol = palette.theme === 'dark' ? '#000000' : '#111111';
    const nodes: SvgNode[] = [];

    placed.forEach((p, idx) => {
      const kind = kinds[idx % kinds.length];
      const colIdx = idx % activeColors.length;
      const col = activeColors[colIdx];
      const outlined = mRng.chance(outlineRatio);
      const usePat = !outlined && patternFill !== 'none' && idx % 3 === 0;
      const fillPaint = usePat ? `url(#${patternIds[colIdx]})` : col;
      const deg = mRng.range(-180, 180) * rotSpread;
      const s = p.r;
      let shapeNode: SvgNode;
      let canHaveSolidFX = !outlined;

      if (kind === 'circle') {
        shapeNode = circleNode(0, 0, s * 0.64, {
          fill: outlined ? 'none' : fillPaint,
          stroke: outlined ? col : undefined,
          'stroke-width': outlined ? fmt(sw) : undefined,
        });
      } else if (kind === 'pill') {
        const pw = s * 1.48;
        const ph = s * 0.58;
        shapeNode = rectNode(-pw * 0.5, -ph * 0.5, pw, ph, {
          rx: fmt(ph * 0.5),
          fill: outlined ? 'none' : fillPaint,
          stroke: outlined ? col : undefined,
          'stroke-width': outlined ? fmt(sw) : undefined,
        });
      } else if (kind === 'triangle') {
        const tr = s * 0.8;
        const triPts = [0, 1, 2].map((k) => {
          const a = -Math.PI * 0.5 + (k * Math.PI * 2) / 3;
          return { x: Math.cos(a) * tr, y: Math.sin(a) * tr };
        });
        shapeNode = polygonNode(triPts, {
          fill: outlined ? 'none' : fillPaint,
          stroke: outlined ? col : undefined,
          'stroke-width': outlined ? fmt(sw) : undefined,
          'stroke-linejoin': 'round',
        });
      } else if (kind === 'diamond') {
        const dr = s * 0.72;
        shapeNode = polygonNode(
          [
            { x: 0, y: -dr },
            { x: dr * 0.75, y: 0 },
            { x: 0, y: dr },
            { x: -dr * 0.75, y: 0 },
          ],
          {
            fill: outlined ? 'none' : fillPaint,
            stroke: outlined ? col : undefined,
            'stroke-width': outlined ? fmt(sw) : undefined,
            'stroke-linejoin': 'round',
          },
        );
      } else if (kind === 'semicircle') {
        const sr = s * 0.74;
        shapeNode = pathNode(
          `M ${fmt(-sr)} ${fmt(sr * 0.25)} A ${fmt(sr)} ${fmt(sr)} 0 0 1 ${fmt(sr)} ${fmt(sr * 0.25)} Z`,
          {
            fill: outlined ? 'none' : fillPaint,
            stroke: outlined ? col : undefined,
            'stroke-width': outlined ? fmt(sw) : undefined,
            'stroke-linejoin': 'round',
          },
        );
      } else if (kind === 'arch') {
        canHaveSolidFX = false;
        const ar = s * 0.66;
        shapeNode = pathNode(
          `M ${fmt(-ar)} ${fmt(ar * 0.4)} A ${fmt(ar)} ${fmt(ar)} 0 0 1 ${fmt(ar)} ${fmt(ar * 0.4)}`,
          {
            fill: 'none',
            stroke: col,
            'stroke-width': fmt(Math.max(sw * 1.45, s * 0.28)),
            'stroke-linecap': 'round',
          },
        );
      } else if (kind === 'checker') {
        canHaveSolidFX = false;
        const cell = s * 0.42;
        const cells: SvgNode[] = [];
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 3; c++) {
            if ((r + c) % 2 === 0) {
              cells.push(
                rectNode((c - 1.5) * cell, (r - 1) * cell, cell, cell, { fill: col }),
              );
            }
          }
        }
        shapeNode = group(undefined, cells);
      } else if (kind === 'plus') {
        canHaveSolidFX = false;
        const arm = s * 0.65;
        shapeNode = pathNode(
          `M ${fmt(-arm)} 0 H ${fmt(arm)} M 0 ${fmt(-arm)} V ${fmt(arm)}`,
          {
            fill: 'none',
            stroke: col,
            'stroke-width': fmt(sw * 1.1),
            'stroke-linecap': 'round',
          },
        );
      } else if (kind === 'squiggle') {
        canHaveSolidFX = false;
        const z = s * 0.36;
        shapeNode = pathNode(
          `M ${fmt(-z * 2.4)} ${fmt(z * 0.5)} L ${fmt(-z * 1.2)} ${fmt(-z * 0.6)} L 0 ${fmt(z * 0.5)} L ${fmt(z * 1.2)} ${fmt(-z * 0.6)} L ${fmt(z * 2.4)} ${fmt(z * 0.5)}`,
          {
            fill: 'none',
            stroke: col,
            'stroke-width': fmt(sw),
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          },
        );
      } else if (kind === 'wave') {
        canHaveSolidFX = false;
        const w = s * 0.9;
        const h = s * 0.48;
        shapeNode = pathNode(
          `M ${fmt(-w)} 0 Q ${fmt(-w * 0.5)} ${fmt(-h)} 0 0 T ${fmt(w)} 0`,
          {
            fill: 'none',
            stroke: col,
            'stroke-width': fmt(sw * 1.15),
            'stroke-linecap': 'round',
          },
        );
      } else if (kind === 'dotGrid') {
        canHaveSolidFX = false;
        const dr = Math.max(2, s * 0.14);
        const sp = s * 0.38;
        const pts: SvgNode[] = [];
        for (let r = -1; r <= 1; r++) {
          for (let c = -1; c <= 1; c++) {
            pts.push(circleNode(c * sp, r * sp, dr, { fill: col }));
          }
        }
        shapeNode = group(undefined, pts);
      } else {
        canHaveSolidFX = false;
        const dr = Math.max(2.2, s * 0.18);
        const sp = s * 0.34;
        shapeNode = group(undefined, [
          circleNode(-sp, sp * 0.6, dr, { fill: col }),
          circleNode(sp, sp * 0.6, dr, { fill: col }),
          circleNode(0, -sp * 0.8, dr, { fill: col }),
        ]);
      }

      const children: SvgNode[] = [];
      if (hardShadow && canHaveSolidFX) {
        const off = Math.max(3.5, s * 0.18);
        children.push(
          group({ transform: `translate(${fmt(off)} ${fmt(off)})`, opacity: '0.26' }, [
            {
              ...shapeNode,
              attrs: { ...shapeNode.attrs, fill: shadowCol, stroke: undefined },
            },
          ]),
        );
      }
      children.push(shapeNode);

      if (inkOutline && canHaveSolidFX) {
        const off = Math.max(2, s * 0.1);
        children.push(
          group({ transform: `translate(${fmt(-off)} ${fmt(-off)})` }, [
            {
              ...shapeNode,
              attrs: {
                ...shapeNode.attrs,
                fill: 'none',
                stroke: inkCol,
                'stroke-width': fmt(Math.max(1.6, sw * 0.65)),
              },
            },
          ]),
        );
      }

      nodes.push(
        group(
          {
            transform: `translate(${fmt(p.x)} ${fmt(p.y)}) rotate(${fmt(deg)})`,
          },
          children,
        ),
      );
      if (tileable) {
        const reach = p.r * 2.5;
        const oxs = [0];
        const oys = [0];
        if (p.x < reach) oxs.push(width);
        if (p.x > width - reach) oxs.push(-width);
        if (p.y < reach) oys.push(height);
        if (p.y > height - reach) oys.push(-height);
        for (const ox of oxs) {
          for (const oy of oys) {
            if (ox === 0 && oy === 0) continue;
            nodes.push(
              group(
                {
                  transform: `translate(${fmt(p.x + ox)} ${fmt(p.y + oy)}) rotate(${fmt(deg)})`,
                },
                children,
              ),
            );
          }
        }
      }
    });

    let rootNode: SvgNode = layerGroup('base', nodes);
    if (tileable) {
      const clipId = `${idPrefix}-memphis-tile-clip`;
      defs.push(el('clipPath', { id: clipId }, [rectNode(0, 0, width, height)]));
      rootNode = group({ 'clip-path': `url(#${clipId})` }, [rootNode]);
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [rootNode],
      meta: {
        generatorId: 'memphis',
        seed: ctx.seed,
        disableShadow: true,
        ...(tileable ? { tileUnit: { width, height } } : {}),
      },
    };
  },
};
