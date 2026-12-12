import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import { circleNode, layerGroup, pathNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export type FrameStyle =
  | 'art-deco'
  | 'postage'
  | 'ticket'
  | 'double-rule'
  | 'botanical-corner'
  | 'arch-frame';

export interface FrameParams extends Record<string, unknown> {
  style: FrameStyle;
  inset: number;
  strokeWidth: number;
  cornerSize: number;
  ornamentDensity: number;
  fillMode: 'stroke' | 'duotone' | 'framed';
}

export const frameGenerator: ElementGenerator<FrameParams> = {
  id: 'frame',
  name: 'Editorial Frames & Seals',
  shortName: 'Frames',
  description:
    'Procedural art-deco borders, postage perforations, ticket frames, double-rule certificates, and botanical corner flourishes with open centers.',
  category: 'ui-utility',
  defaultSize: { width: 800, height: 600 },
  defaultContext: 'element',
  defaultTransparentBg: true,
  defaults: {
    style: 'art-deco',
    inset: 0.09,
    strokeWidth: 2.6,
    cornerSize: 44,
    ornamentDensity: 0.65,
    fillMode: 'duotone',
  },
  controls: [
    {
      key: 'style',
      label: 'Frame Architecture',
      description: 'Border silhouette and corner ornamentation style.',
      type: 'select',
      options: [
        { value: 'art-deco', label: 'Art-Deco Stepped' },
        { value: 'postage', label: 'Postage Perforation' },
        { value: 'ticket', label: 'Ticket Stub' },
        { value: 'double-rule', label: 'Editorial Double Rule' },
        { value: 'botanical-corner', label: 'Botanical Corner' },
        { value: 'arch-frame', label: 'Cathedral Arch' },
      ],
      group: 'shape',
    },
    {
      key: 'fillMode',
      label: 'Border Finish',
      description: 'Linework only, two-tone accent, or tinted frame mat.',
      type: 'select',
      options: [
        { value: 'duotone', label: 'Duotone Ink' },
        { value: 'stroke', label: 'Pure Rule' },
        { value: 'framed', label: 'Tinted Mat' },
      ],
      group: 'style',
    },
    {
      key: 'inset',
      label: 'Margin Inset',
      description: 'Outer breathing margin around the frame.',
      type: 'slider',
      min: 0.04,
      max: 0.18,
      step: 0.01,
      group: 'layout',
    },
    {
      key: 'strokeWidth',
      label: 'Rule Weight',
      description: 'Primary border line thickness.',
      type: 'slider',
      min: 1.2,
      max: 6.0,
      step: 0.2,
      unit: 'px',
      group: 'style',
    },
    {
      key: 'cornerSize',
      label: 'Corner Scale',
      description: 'Size of corner flourishes, chamfers, or notches.',
      type: 'slider',
      min: 20,
      max: 84,
      step: 4,
      unit: 'px',
      group: 'shape',
    },
    {
      key: 'ornamentDensity',
      label: 'Ornament Detail',
      description: 'Density of perforation teeth, deco rays, or corner leaves.',
      type: 'slider',
      min: 0.25,
      max: 1.0,
      step: 0.05,
      group: 'shape',
    },
  ],
  presets: [
    {
      id: 'frame-gatsby-deco',
      name: 'Gatsby Deco',
      theme: 'light',
      seed: 'deco-plaque-01',
      paletteId: 'oxblood-vellum',
      params: { style: 'art-deco', inset: 0.09, strokeWidth: 2.6, cornerSize: 48, ornamentDensity: 0.75, fillMode: 'duotone' },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'frame-airmail-postage',
      name: 'Airmail Postage',
      theme: 'light',
      seed: 'postage-frame-09',
      paletteId: 'risograph-amber',
      params: { style: 'postage', inset: 0.08, strokeWidth: 2.2, cornerSize: 36, ornamentDensity: 0.7, fillMode: 'framed' },
      polish: { grain: 0.03, shadow: true, transparentBg: true },
    },
    {
      id: 'frame-cinema-ticket',
      name: 'Cinema Ticket',
      theme: 'light',
      seed: 'admit-stub-14',
      paletteId: 'prussian-litho',
      params: { style: 'ticket', inset: 0.1, strokeWidth: 2.8, cornerSize: 40, ornamentDensity: 0.65, fillMode: 'duotone' },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'frame-botanical-folio',
      name: 'Botanical Folio',
      theme: 'light',
      seed: 'folio-leaf-22',
      paletteId: 'atelier-linen',
      params: { style: 'botanical-corner', inset: 0.09, strokeWidth: 2.0, cornerSize: 56, ornamentDensity: 0.7, fillMode: 'duotone' },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'frame-midnight-arch',
      name: 'Midnight Arch',
      theme: 'dark',
      seed: 'arch-portal-35',
      paletteId: 'midnight-aurora',
      params: { style: 'arch-frame', inset: 0.08, strokeWidth: 2.4, cornerSize: 44, ornamentDensity: 0.6, fillMode: 'duotone' },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const style = ctx.params.style;
    const inset = clamp(ctx.params.inset, 0.04, 0.18);
    const sw = clamp(ctx.params.strokeWidth, 1.2, 6.0);
    const cornerSize = clamp(ctx.params.cornerSize, 20, 84);
    const ornamentDensity = clamp(ctx.params.ornamentDensity, 0.25, 1.0);
    const fillMode = ctx.params.fillMode;

    const fRng = rng.fork('frame');
    const minDim = Math.min(width, height);
    const scaleFactor = minDim / 600;
    const swScaled = sw * scaleFactor;
    const cs = cornerSize * scaleFactor;

    const x0 = width * inset;
    const y0 = height * inset;
    const x1 = width - x0;
    const y1 = height - y0;
    const fw = x1 - x0;
    const fh = y1 - y0;

    const c0 = palette.colors[0] ?? '#1f2937';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.16, h: 24 });
    const accentCol = fillMode === 'stroke' ? c0 : c1;

    const baseNodes: SvgNode[] = [];
    const strokeNodes: SvgNode[] = [];
    const accentNodes: SvgNode[] = [];

    if (fillMode === 'framed') {
      baseNodes.push(
        rectNode(x0, y0, fw, fh, {
          fill: c1,
          'fill-opacity': '0.1',
        }),
      );
    }

    if (style === 'art-deco') {
      const step = cs * 0.38;
      const outerD = [
        `M ${fmt(x0 + cs)} ${fmt(y0)} H ${fmt(x1 - cs)}`,
        `L ${fmt(x1 - cs)} ${fmt(y0 + step)} H ${fmt(x1 - step)} V ${fmt(y0 + cs)} H ${fmt(x1)}`,
        `V ${fmt(y1 - cs)} H ${fmt(x1 - step)} V ${fmt(y1 - step)} H ${fmt(x1 - cs)} V ${fmt(y1)}`,
        `H ${fmt(x0 + cs)} V ${fmt(y1 - step)} H ${fmt(x0 + step)} V ${fmt(y1 - cs)} H ${fmt(x0)}`,
        `V ${fmt(y0 + cs)} H ${fmt(x0 + step)} V ${fmt(y0 + step)} H ${fmt(x0 + cs)} Z`,
      ].join(' ');
      strokeNodes.push(
        pathNode(outerD, {
          fill: 'none',
          stroke: c0,
          'stroke-width': fmt(swScaled),
          'stroke-linejoin': 'miter',
        }),
        rectNode(x0 + step * 1.4, y0 + step * 1.4, fw - step * 2.8, fh - step * 2.8, {
          fill: 'none',
          stroke: accentCol,
          'stroke-width': fmt(Math.max(0.9, swScaled * 0.5)),
        }),
      );
      if (ornamentDensity >= 0.45) {
        for (const [cx, cy] of [
          [x0 + step * 0.5, y0 + step * 0.5],
          [x1 - step * 0.5, y0 + step * 0.5],
          [x1 - step * 0.5, y1 - step * 0.5],
          [x0 + step * 0.5, y1 - step * 0.5],
        ]) {
          accentNodes.push(circleNode(cx, cy, swScaled * 1.3, { fill: accentCol }));
        }
      }
    } else if (style === 'postage') {
      const gap = Math.max(8, 22 - ornamentDensity * 12) * scaleFactor;
      const r = gap * 0.34;
      const nx = Math.max(6, Math.round(fw / gap));
      const ny = Math.max(6, Math.round(fh / gap));
      const cmds: string[] = [`M ${fmt(x0)} ${fmt(y0)}`];
      for (let i = 0; i < nx; i++) {
        const sx = x0 + (i / nx) * fw;
        const ex = x0 + ((i + 1) / nx) * fw;
        const mx = (sx + ex) * 0.5;
        cmds.push(`L ${fmt(mx - r)} ${fmt(y0)} A ${fmt(r)} ${fmt(r)} 0 0 0 ${fmt(mx + r)} ${fmt(y0)} L ${fmt(ex)} ${fmt(y0)}`);
      }
      for (let i = 0; i < ny; i++) {
        const sy = y0 + (i / ny) * fh;
        const ey = y0 + ((i + 1) / ny) * fh;
        const my = (sy + ey) * 0.5;
        cmds.push(`L ${fmt(x1)} ${fmt(my - r)} A ${fmt(r)} ${fmt(r)} 0 0 0 ${fmt(x1)} ${fmt(my + r)} L ${fmt(x1)} ${fmt(ey)}`);
      }
      for (let i = nx - 1; i >= 0; i--) {
        const sx = x0 + ((i + 1) / nx) * fw;
        const ex = x0 + (i / nx) * fw;
        const mx = (sx + ex) * 0.5;
        cmds.push(`L ${fmt(mx + r)} ${fmt(y1)} A ${fmt(r)} ${fmt(r)} 0 0 0 ${fmt(mx - r)} ${fmt(y1)} L ${fmt(ex)} ${fmt(y1)}`);
      }
      for (let i = ny - 1; i >= 0; i--) {
        const sy = y0 + ((i + 1) / ny) * fh;
        const ey = y0 + (i / ny) * fh;
        const my = (sy + ey) * 0.5;
        cmds.push(`L ${fmt(x0)} ${fmt(my + r)} A ${fmt(r)} ${fmt(r)} 0 0 0 ${fmt(x0)} ${fmt(my - r)} L ${fmt(x0)} ${fmt(ey)}`);
      }
      cmds.push('Z');
      strokeNodes.push(
        pathNode(cmds.join(' '), {
          fill: 'none',
          stroke: c0,
          'stroke-width': fmt(swScaled),
          'stroke-linejoin': 'round',
        }),
        rectNode(x0 + cs * 0.32, y0 + cs * 0.32, fw - cs * 0.64, fh - cs * 0.64, {
          fill: 'none',
          stroke: accentCol,
          'stroke-width': fmt(Math.max(0.9, swScaled * 0.5)),
          'stroke-dasharray': '4 4',
        }),
      );
    } else if (style === 'ticket') {
      const notch = cs * 0.55;
      const midY = (y0 + y1) * 0.5;
      const d = [
        `M ${fmt(x0 + notch * 0.4)} ${fmt(y0)}`,
        `H ${fmt(x1 - notch * 0.4)}`,
        `L ${fmt(x1)} ${fmt(y0 + notch * 0.4)}`,
        `V ${fmt(midY - notch)}`,
        `A ${fmt(notch)} ${fmt(notch)} 0 0 0 ${fmt(x1)} ${fmt(midY + notch)}`,
        `V ${fmt(y1 - notch * 0.4)}`,
        `L ${fmt(x1 - notch * 0.4)} ${fmt(y1)}`,
        `H ${fmt(x0 + notch * 0.4)}`,
        `L ${fmt(x0)} ${fmt(y1 - notch * 0.4)}`,
        `V ${fmt(midY + notch)}`,
        `A ${fmt(notch)} ${fmt(notch)} 0 0 0 ${fmt(x0)} ${fmt(midY - notch)}`,
        `V ${fmt(y0 + notch * 0.4)} Z`,
      ].join(' ');
      strokeNodes.push(
        pathNode(d, {
          fill: 'none',
          stroke: c0,
          'stroke-width': fmt(swScaled),
        }),
        rectNode(x0 + notch * 0.7, y0 + notch * 0.55, fw - notch * 1.4, fh - notch * 1.1, {
          fill: 'none',
          stroke: accentCol,
          'stroke-width': fmt(Math.max(0.9, swScaled * 0.55)),
        }),
      );
      const stubX = x0 + fw * 0.76;
      accentNodes.push(
        pathNode(`M ${fmt(stubX)} ${fmt(y0 + notch * 0.55)} V ${fmt(y1 - notch * 0.55)}`, {
          fill: 'none',
          stroke: accentCol,
          'stroke-width': fmt(Math.max(1, swScaled * 0.6)),
          'stroke-dasharray': '5 5',
        }),
      );
    } else if (style === 'botanical-corner') {
      strokeNodes.push(
        rectNode(x0, y0, fw, fh, {
          fill: 'none',
          stroke: c0,
          'stroke-width': fmt(swScaled),
        }),
      );
      const leafCount = Math.max(2, Math.round(ornamentDensity * 4));
      const corners: [number, number, number, number][] = [
        [x0, y0, 1, 1],
        [x1, y0, -1, 1],
        [x1, y1, -1, -1],
        [x0, y1, 1, -1],
      ];
      for (const [cx, cy, sx, sy] of corners) {
        const stemEndX = cx + sx * cs * 0.9;
        const stemEndY = cy + sy * cs * 0.9;
        accentNodes.push(
          pathNode(`M ${fmt(cx)} ${fmt(cy)} Q ${fmt(cx + sx * cs * 0.55)} ${fmt(cy + sy * cs * 0.25)} ${fmt(stemEndX)} ${fmt(stemEndY)}`, {
            fill: 'none',
            stroke: accentCol,
            'stroke-width': fmt(Math.max(1, swScaled * 0.65)),
          }),
        );
        for (let i = 1; i <= leafCount; i++) {
          const u = i / (leafCount + 0.5);
          const lx = cx + sx * cs * 0.85 * u;
          const ly = cy + sy * cs * 0.85 * (u * 0.85);
          const lr = cs * (0.18 - u * 0.04) * fRng.range(0.9, 1.1);
          accentNodes.push(
            circleNode(lx, ly, lr, {
              fill: accentCol,
              'fill-opacity': '0.75',
            }),
          );
        }
      }
    } else if (style === 'arch-frame') {
      const archR = fw * 0.5;
      const springY = y0 + archR * 0.72;
      const d = `M ${fmt(x0)} ${fmt(y1)} V ${fmt(springY)} A ${fmt(archR)} ${fmt(archR * 0.72)} 0 0 1 ${fmt(x1)} ${fmt(springY)} V ${fmt(y1)} Z`;
      const padIn = cs * 0.28;
      const innerR = Math.max(20, archR - padIn);
      const innerD = `M ${fmt(x0 + padIn)} ${fmt(y1 - padIn)} V ${fmt(springY)} A ${fmt(innerR)} ${fmt(Math.max(16, archR * 0.72 - padIn))} 0 0 1 ${fmt(x1 - padIn)} ${fmt(springY)} V ${fmt(y1 - padIn)} Z`;
      strokeNodes.push(
        pathNode(d, { fill: 'none', stroke: c0, 'stroke-width': fmt(swScaled) }),
        pathNode(innerD, {
          fill: 'none',
          stroke: accentCol,
          'stroke-width': fmt(Math.max(0.9, swScaled * 0.55)),
        }),
      );
    } else {
      // 'double-rule'
      const gap = cs * 0.26;
      strokeNodes.push(
        rectNode(x0, y0, fw, fh, {
          fill: 'none',
          stroke: c0,
          'stroke-width': fmt(swScaled),
        }),
        rectNode(x0 + gap, y0 + gap, fw - gap * 2, fh - gap * 2, {
          fill: 'none',
          stroke: accentCol,
          'stroke-width': fmt(Math.max(0.9, swScaled * 0.55)),
        }),
      );
      if (ornamentDensity >= 0.4) {
        const d = gap * 1.1;
        for (const [cx, cy] of [
          [x0 + d, y0 + d],
          [x1 - d, y0 + d],
          [x1 - d, y1 - d],
          [x0 + d, y1 - d],
        ]) {
          accentNodes.push(
            rectNode(cx - d * 0.35, cy - d * 0.35, d * 0.7, d * 0.7, {
              fill: accentCol,
              'fill-opacity': '0.8',
            }),
          );
        }
      }
    }

    return {
      width,
      height,
      idPrefix,
      defs: [],
      nodes: [
        ...(baseNodes.length > 0 ? [layerGroup('base', baseNodes)] : []),
        ...(strokeNodes.length > 0 ? [layerGroup('stroke', strokeNodes)] : []),
        ...(accentNodes.length > 0 ? [layerGroup('accent', accentNodes)] : []),
      ],
      meta: {
        generatorId: 'frame',
        seed: ctx.seed,
        disableShadow: true,
      },
    };
  },
};
