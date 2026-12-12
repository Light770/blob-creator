import { adjustOklch } from '../color/oklch';
import { clamp, fmt, grayHex, lerp } from '../format';
import type { Pt } from '../geometry';
import { smoothPolylinePath } from '../geometry';
import {
  circleNode,
  el,
  group,
  layerGroup,
  pathNode,
  polygonNode,
  rectNode,
} from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export type GuillocheStyle =
  | 'grain-dorge'
  | 'clou-de-paris'
  | 'flinque'
  | 'panier'
  | 'damiers'
  | 'vagues'
  | 'rosette'
  | 'ribbon'
  | 'border';

export interface GuillocheParams extends Record<string, unknown> {
  style: GuillocheStyle;
  petals: number;
  harmonics: number;
  strands: number;
  phaseSpread: number;
  strokeWidth: number;
  modulation: number;
  dialFrame: boolean;
  metallicSheen: boolean;
}

export const guillocheGenerator: ElementGenerator<GuillocheParams> = {
  id: 'guilloche',
  name: 'Watch Guilloché',
  shortName: 'Guilloché',
  description:
    'Haute horlogerie engine-turned watch dials: Grain d’Orge barleycorn, Clous de Paris hobnail, Flinqué sunburst, Vieux Panier basketweave, Tapisserie, Geneva stripes, and banknote rosettes.',
  category: 'geometric',
  defaultSize: { width: 800, height: 800 },
  defaultContext: 'element',
  defaultTransparentBg: true,
  supportsTileable: true,
  supportsHeightMap: true,
  defaults: {
    style: 'grain-dorge',
    petals: 24,
    harmonics: 2,
    strands: 18,
    phaseSpread: 0.5,
    strokeWidth: 1.0,
    modulation: 0.22,
    dialFrame: true,
    metallicSheen: true,
  },
  controls: [
    {
      key: 'style',
      label: 'Guillochage Pattern',
      description:
        'Classic watch-dial rose-engine & straight-line engine patterns or banknote engravings.',
      type: 'select',
      options: [
        { value: 'grain-dorge', label: 'Grain d’Orge (Barleycorn)' },
        { value: 'clou-de-paris', label: 'Clous de Paris (Hobnail)' },
        { value: 'flinque', label: 'Flinqué (Sunburst Waves)' },
        { value: 'damiers', label: 'Grande Tapisserie' },
        { value: 'panier', label: 'Vieux Panier (Basketweave)' },
        { value: 'vagues', label: 'Côtes de Genève' },
        { value: 'rosette', label: 'Watch-Dial Rosette' },
        { value: 'ribbon', label: 'Harmonic Ribbon' },
        { value: 'border', label: 'Banknote Border' },
      ],
      group: 'shape',
    },
    {
      key: 'petals',
      label: 'Lobes / Scale',
      description: 'Number of radial lobes, sunburst rays, or pattern cell density.',
      type: 'slider',
      min: 8,
      max: 48,
      step: 1,
      group: 'shape',
    },
    {
      key: 'strands',
      label: 'Engine Cuts',
      description: 'Number of concentric rose-engine cuts or engraving strands.',
      type: 'slider',
      min: 8,
      max: 36,
      step: 1,
      group: 'shape',
      when: (p) =>
        p.style === 'grain-dorge' ||
        p.style === 'rosette' ||
        p.style === 'ribbon' ||
        p.style === 'border',
    },
    {
      key: 'harmonics',
      label: 'Harmonic Overtones',
      description: 'Secondary wave overtones or weave groove count.',
      type: 'slider',
      min: 1,
      max: 4,
      step: 1,
      group: 'shape',
      when: (p) =>
        p.style === 'flinque' ||
        p.style === 'panier' ||
        p.style === 'rosette' ||
        p.style === 'ribbon' ||
        p.style === 'border',
    },
    {
      key: 'modulation',
      label: 'Cut Depth / Amplitude',
      description: 'Wave undulation amplitude or pyramid/tapisserie bevel depth.',
      type: 'slider',
      min: 0.06,
      max: 0.42,
      step: 0.02,
      group: 'shape',
    },
    {
      key: 'phaseSpread',
      label: 'Phase Twist',
      description: 'Inter-ring phase offset (0.5 produces classic alternating barleycorn).',
      type: 'slider',
      min: 0,
      max: 1,
      step: 0.05,
      group: 'style',
      when: (p) =>
        p.style === 'grain-dorge' ||
        p.style === 'flinque' ||
        p.style === 'rosette' ||
        p.style === 'ribbon' ||
        p.style === 'border',
    },
    {
      key: 'strokeWidth',
      label: 'Burin Weight',
      description: 'Hairline engraving stroke width.',
      type: 'slider',
      min: 0.5,
      max: 2.4,
      step: 0.1,
      unit: 'px',
      group: 'style',
    },
    {
      key: 'dialFrame',
      label: 'Horological Dial Ring',
      description:
        'Frame the guillochage inside a watch chapter ring with chemin-de-fer minute track and pinion collar.',
      type: 'toggle',
      group: 'layout',
      when: (p) => p.style !== 'ribbon' && p.style !== 'border',
    },
    {
      key: 'metallicSheen',
      label: 'Metallic / Enamel Sheen',
      description: 'Add directional satin metal or translucent enamel dial sheen.',
      type: 'toggle',
      group: 'style',
    },
  ],
  presets: [
    {
      id: 'guilloche-breguet-barleycorn',
      name: 'Breguet Barleycorn',
      theme: 'light',
      seed: 'breguet-1795',
      paletteId: 'champagne-dial',
      params: {
        style: 'grain-dorge',
        petals: 28,
        strands: 24,
        phaseSpread: 0.5,
        strokeWidth: 1.0,
        modulation: 0.22,
        dialFrame: true,
        metallicSheen: true,
      },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'guilloche-calatrava-hobnail',
      name: 'Clous de Paris',
      theme: 'light',
      seed: 'calatrava-32',
      paletteId: 'champagne-dial',
      params: {
        style: 'clou-de-paris',
        petals: 24,
        strokeWidth: 0.9,
        modulation: 0.28,
        dialFrame: true,
        metallicSheen: true,
      },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'guilloche-flinque-cobalt',
      name: 'Flinqué Enamel',
      theme: 'dark',
      seed: 'flinque-cobalt-09',
      paletteId: 'cobalt-enamel',
      params: {
        style: 'flinque',
        petals: 36,
        harmonics: 3,
        phaseSpread: 0.5,
        strokeWidth: 1.0,
        modulation: 0.24,
        dialFrame: true,
        metallicSheen: true,
      },
      polish: { grain: 0.01, shadow: false, transparentBg: true },
    },
    {
      id: 'guilloche-royal-tapisserie',
      name: 'Grande Tapisserie',
      theme: 'dark',
      seed: 'tapisserie-72',
      paletteId: 'cobalt-enamel',
      params: {
        style: 'damiers',
        petals: 18,
        strokeWidth: 0.9,
        modulation: 0.26,
        dialFrame: true,
        metallicSheen: true,
      },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'guilloche-vieux-panier',
      name: 'Vieux Panier',
      theme: 'light',
      seed: 'panier-weave-14',
      paletteId: 'atelier-linen',
      params: {
        style: 'panier',
        petals: 16,
        harmonics: 3,
        strokeWidth: 0.9,
        modulation: 0.2,
        dialFrame: true,
        metallicSheen: true,
      },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'guilloche-geneva-stripes',
      name: 'Côtes de Genève',
      theme: 'light',
      seed: 'geneva-bridge-21',
      paletteId: 'prussian-litho',
      params: {
        style: 'vagues',
        petals: 12,
        strokeWidth: 0.85,
        modulation: 0.22,
        dialFrame: true,
        metallicSheen: true,
      },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'guilloche-banknote-rosette',
      name: 'Banknote Rosette',
      theme: 'light',
      seed: 'oxblood-seal-23',
      paletteId: 'oxblood-vellum',
      params: {
        style: 'rosette',
        petals: 14,
        harmonics: 2,
        strands: 16,
        phaseSpread: 0.44,
        strokeWidth: 1.15,
        modulation: 0.24,
        dialFrame: false,
        metallicSheen: false,
      },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const style = ctx.params.style ?? 'grain-dorge';
    const petals = Math.round(clamp(ctx.params.petals ?? 24, 8, 48));
    const harmonics = Math.round(clamp(ctx.params.harmonics ?? 2, 1, 4));
    const strands = Math.round(clamp(ctx.params.strands ?? 18, 8, 36));
    const phaseSpread = clamp(ctx.params.phaseSpread ?? 0.5, 0, 1);
    const sw = clamp(ctx.params.strokeWidth ?? 1.0, 0.5, 2.4);
    const mod = clamp(ctx.params.modulation ?? 0.22, 0.06, 0.42);
    const tileable = Boolean(ctx.tileable);
    const dialFrame =
      Boolean(ctx.params.dialFrame ?? true) &&
      !tileable &&
      style !== 'ribbon' &&
      style !== 'border';
    const metallicSheen = Boolean(ctx.params.metallicSheen ?? true);
    const isHeight = ctx.outputMode === 'height';

    const gRng = rng.fork('guilloche');
    const basePhase = gRng.range(0, Math.PI * 2);
    const minDim = Math.min(width, height);
    const cx = width * 0.5;
    const cy = height * 0.5;
    const scaleSw = sw * (minDim / 720);

    const c0 = palette.colors[0] ?? '#24344d';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.14, h: 24 });
    const c2 = palette.colors[2] ?? adjustOklch(c1, { l: 0.14, h: -18 });
    const cDark = palette.colors[3] ?? adjustOklch(c0, { l: -0.18 });
    const cPlate = palette.colors[4] ?? adjustOklch(c2, { l: 0.12 });
    const colors = [c0, c1, c2];

    const defs: SvgNode[] = [];
    const baseNodes: SvgNode[] = [];
    const strokeNodes: SvgNode[] = [];
    const accentNodes: SvgNode[] = [];

    const innerDialR = minDim * 0.345;
    const outerDialR = minDim * 0.445;

    const sheenId = `${idPrefix}-dial-sheen`;
    if (metallicSheen && !isHeight) {
      defs.push(
        el(
          'linearGradient',
          { id: sheenId, x1: '15%', y1: '10%', x2: '85%', y2: '90%' },
          [
            el('stop', { offset: '0%', 'stop-color': cPlate, 'stop-opacity': '0.32' }),
            el('stop', { offset: '50%', 'stop-color': c2, 'stop-opacity': '0.12' }),
            el('stop', { offset: '100%', 'stop-color': cDark, 'stop-opacity': '0.26' }),
          ],
        ),
      );
    }

    let tileUnit: { width: number; height: number } | undefined;

    if (style === 'grain-dorge') {
      const rMin = minDim * 0.045;
      const rMax = dialFrame ? innerDialR + 4 : minDim * 0.44;
      const ringCount = Math.round(clamp(strands, 10, 34));
      const radialStep = (rMax - rMin) / Math.max(1, ringCount);
      const amp = radialStep * (0.48 + mod * 1.15);
      const steps = 52;

      if (metallicSheen && !isHeight) {
        baseNodes.push(
          circleNode(cx, cy, rMax, { fill: `url(#${sheenId})` }),
        );
      }

      for (let s = 0; s < ringCount; s++) {
        const u = s / Math.max(1, ringCount - 1);
        const rBase = lerp(rMin, rMax, u);
        const phase =
          basePhase + (s % 2) * Math.PI + (phaseSpread - 0.5) * s * 0.35;
        const pts: Pt[] = [];
        for (let i = 0; i < steps; i++) {
          const theta = (i / steps) * Math.PI * 2;
          const r = rBase + amp * Math.sin(petals * theta + phase);
          pts.push({ x: cx + Math.cos(theta) * r, y: cy + Math.sin(theta) * r });
        }
        const col = isHeight
          ? grayHex(0.5 + 0.42 * (s % 2 === 0 ? 1 : 0.45))
          : s % 2 === 0
            ? c0
            : c1;
        strokeNodes.push(
          pathNode(smoothPolylinePath(pts, true), {
            fill: 'none',
            stroke: col,
            'stroke-width': fmt(scaleSw * (s % 2 === 0 ? 1.05 : 0.85)),
            'stroke-opacity': isHeight ? '1' : fmt(0.55 + 0.3 * Math.sin(u * Math.PI)),
          }),
        );
      }
    } else if (style === 'flinque') {
      const rMin = minDim * 0.042;
      const rMax = dialFrame ? innerDialR + 4 : minDim * 0.45;
      const rayCount = Math.round(clamp(petals * 1.6, 24, 64));
      const ampAng = ((Math.PI * 2) / rayCount) * (0.28 + mod * 1.1);
      const raySteps = 18;

      if (metallicSheen && !isHeight) {
        baseNodes.push(
          circleNode(cx, cy, rMax, { fill: `url(#${sheenId})` }),
        );
      }

      for (let r = 0; r < rayCount; r++) {
        const baseTheta = basePhase + (r / rayCount) * Math.PI * 2;
        const rayPhase = (r % 2) * Math.PI * phaseSpread * 2;
        const pts: Pt[] = [];
        for (let s = 0; s <= raySteps; s++) {
          const u = s / raySteps;
          const rad = lerp(rMin, rMax, u);
          const wave = Math.sin(u * Math.PI * 2 * (2 + harmonics) + rayPhase);
          const theta = baseTheta + ampAng * wave * (0.4 + 0.6 * u);
          pts.push({ x: cx + Math.cos(theta) * rad, y: cy + Math.sin(theta) * rad });
        }
        const isPrimary = r % 2 === 0;
        strokeNodes.push(
          pathNode(smoothPolylinePath(pts, false), {
            fill: 'none',
            stroke: isHeight
              ? grayHex(isPrimary ? 0.92 : 0.56)
              : isPrimary
                ? c0
                : c1,
            'stroke-width': fmt(scaleSw * (isPrimary ? 1.05 : 0.8)),
            'stroke-opacity': isHeight ? '1' : isPrimary ? '0.82' : '0.58',
          }),
        );
      }
    } else if (style === 'clou-de-paris') {
      const cell = clamp(Math.round(minDim / Math.max(10, petals)), 14, 56);
      const half = cell * 0.5;
      const patId = `${idPrefix}-hobnail-pat`;
      const patNodes: SvgNode[] = [];

      if (isHeight) {
        const hGradId = `${idPrefix}-hobnail-h`;
        defs.push(
          el('radialGradient', { id: hGradId, cx: '50%', cy: '50%', r: '70%' }, [
            el('stop', { offset: '0%', 'stop-color': '#ffffff' }),
            el('stop', { offset: '100%', 'stop-color': '#121212' }),
          ]),
        );
        patNodes.push(
          rectNode(0, 0, cell, cell, { fill: `url(#${hGradId})` }),
          pathNode(
            `M 0 0 L ${fmt(cell)} ${fmt(cell)} M ${fmt(cell)} 0 L 0 ${fmt(cell)} M 0 0 H ${fmt(cell)} V ${fmt(cell)} H 0 Z`,
            {
              fill: 'none',
              stroke: '#181818',
              'stroke-width': fmt(Math.max(0.7, scaleSw * 0.85)),
            },
          ),
        );
      } else {
        const topCol = adjustOklch(cPlate, { l: 0.08 + mod * 0.25 });
        const leftCol = adjustOklch(c1, { l: 0.06 });
        const rightCol = adjustOklch(c0, { l: -0.04 });
        const botCol = adjustOklch(cDark, { l: -0.06 - mod * 0.15 });
        const mid = { x: half, y: half };
        patNodes.push(
          polygonNode([{ x: 0, y: 0 }, { x: cell, y: 0 }, mid], { fill: topCol }),
          polygonNode([{ x: 0, y: 0 }, mid, { x: 0, y: cell }], { fill: leftCol }),
          polygonNode([{ x: cell, y: 0 }, { x: cell, y: cell }, mid], { fill: rightCol }),
          polygonNode([{ x: 0, y: cell }, mid, { x: cell, y: cell }], { fill: botCol }),
          pathNode(
            `M 0 0 H ${fmt(cell)} V ${fmt(cell)} H 0 Z`,
            {
              fill: 'none',
              stroke: cDark,
              'stroke-width': fmt(Math.max(0.5, scaleSw * 0.55)),
              'stroke-opacity': '0.45',
            },
          ),
        );
      }

      defs.push(
        el(
          'pattern',
          {
            id: patId,
            width: fmt(cell),
            height: fmt(cell),
            patternUnits: 'userSpaceOnUse',
          },
          patNodes,
        ),
      );
      baseNodes.push(
        rectNode(0, 0, width, height, { fill: `url(#${patId})` }),
      );
      if (tileable) tileUnit = { width: cell, height: cell };
    } else if (style === 'damiers') {
      const cell = clamp(Math.round(minDim / Math.max(8, petals * 0.8)), 20, 68);
      const inset = cell * (0.16 + mod * 0.18);
      const patId = `${idPrefix}-tapisserie-pat`;
      const x1 = inset;
      const y1 = inset;
      const x2 = cell - inset;
      const y2 = cell - inset;
      const patNodes: SvgNode[] = [];

      if (isHeight) {
        patNodes.push(
          rectNode(0, 0, cell, cell, { fill: '#181818' }),
          polygonNode(
            [{ x: 0, y: 0 }, { x: cell, y: 0 }, { x: x2, y: y1 }, { x: x1, y: y1 }],
            { fill: '#8a8a8a' },
          ),
          polygonNode(
            [{ x: 0, y: 0 }, { x: x1, y: y1 }, { x: x1, y: y2 }, { x: 0, y: cell }],
            { fill: '#707070' },
          ),
          polygonNode(
            [{ x: cell, y: 0 }, { x: cell, y: cell }, { x: x2, y: y2 }, { x: x2, y: y1 }],
            { fill: '#525252' },
          ),
          polygonNode(
            [{ x: 0, y: cell }, { x: x1, y: y2 }, { x: x2, y: y2 }, { x: cell, y: cell }],
            { fill: '#383838' },
          ),
          rectNode(x1, y1, x2 - x1, y2 - y1, { fill: '#ffffff' }),
        );
      } else {
        patNodes.push(
          rectNode(0, 0, cell, cell, { fill: cDark }),
          polygonNode(
            [{ x: 0, y: 0 }, { x: cell, y: 0 }, { x: x2, y: y1 }, { x: x1, y: y1 }],
            { fill: c2 },
          ),
          polygonNode(
            [{ x: 0, y: 0 }, { x: x1, y: y1 }, { x: x1, y: y2 }, { x: 0, y: cell }],
            { fill: c1 },
          ),
          polygonNode(
            [{ x: cell, y: 0 }, { x: cell, y: cell }, { x: x2, y: y2 }, { x: x2, y: y1 }],
            { fill: c0 },
          ),
          polygonNode(
            [{ x: 0, y: cell }, { x: x1, y: y2 }, { x: x2, y: y2 }, { x: cell, y: cell }],
            { fill: adjustOklch(cDark, { l: 0.06 }) },
          ),
          rectNode(x1, y1, x2 - x1, y2 - y1, {
            fill: c1,
            stroke: c2,
            'stroke-width': fmt(Math.max(0.5, scaleSw * 0.5)),
            'stroke-opacity': '0.6',
          }),
        );
      }

      defs.push(
        el(
          'pattern',
          {
            id: patId,
            width: fmt(cell),
            height: fmt(cell),
            patternUnits: 'userSpaceOnUse',
          },
          patNodes,
        ),
      );
      baseNodes.push(
        rectNode(0, 0, width, height, { fill: `url(#${patId})` }),
      );
      if (tileable) tileUnit = { width: cell, height: cell };
    } else if (style === 'panier') {
      const unit = clamp(
        Math.round(minDim / Math.max(6, petals * 0.65)),
        32,
        96,
      );
      const half = unit * 0.5;
      const grooves = 2 + harmonics;
      const patId = `${idPrefix}-panier-pat`;
      const patNodes: SvgNode[] = [];

      const addQuad = (qx: number, qy: number, horizontal: boolean, lightTile: boolean) => {
        patNodes.push(
          rectNode(qx, qy, half, half, {
            fill: isHeight
              ? grayHex(lightTile ? 0.68 : 0.42)
              : lightTile
                ? cPlate
                : c1,
            'fill-opacity': isHeight ? '1' : '0.45',
          }),
        );
        for (let g = 0; g < grooves; g++) {
          const u = (g + 0.5) / grooves;
          const pos = (horizontal ? qy : qx) + u * half;
          const amp = (half / grooves) * mod * 0.65;
          const d = horizontal
            ? `M ${fmt(qx)} ${fmt(pos)} Q ${fmt(qx + half * 0.25)} ${fmt(pos - amp)} ${fmt(qx + half * 0.5)} ${fmt(pos)} T ${fmt(qx + half)} ${fmt(pos)}`
            : `M ${fmt(pos)} ${fmt(qy)} Q ${fmt(pos - amp)} ${fmt(qy + half * 0.25)} ${fmt(pos)} ${fmt(qy + half * 0.5)} T ${fmt(pos)} ${fmt(qy + half)}`;
          patNodes.push(
            pathNode(d, {
              fill: 'none',
              stroke: isHeight ? grayHex(lightTile ? 0.94 : 0.78) : c0,
              'stroke-width': fmt(Math.max(0.6, scaleSw * 0.75)),
              'stroke-opacity': isHeight ? '1' : '0.82',
            }),
          );
        }
      };

      addQuad(0, 0, true, true);
      addQuad(half, 0, false, false);
      addQuad(0, half, false, false);
      addQuad(half, half, true, true);

      defs.push(
        el(
          'pattern',
          {
            id: patId,
            width: fmt(unit),
            height: fmt(unit),
            patternUnits: 'userSpaceOnUse',
          },
          patNodes,
        ),
      );
      baseNodes.push(
        rectNode(0, 0, width, height, { fill: `url(#${patId})` }),
      );
      if (tileable) tileUnit = { width: unit, height: unit };
    } else if (style === 'vagues') {
      const stripeW = clamp(
        Math.round(width / Math.max(5, Math.round(petals * 0.5))),
        28,
        120,
      );
      const stripeH = Math.round(stripeW * 1.4);
      const patId = `${idPrefix}-geneva-pat`;
      const gradId = `${idPrefix}-geneva-g`;

      defs.push(
        el('linearGradient', { id: gradId, x1: '0%', y1: '0%', x2: '100%', y2: '0%' }, [
          el('stop', {
            offset: '0%',
            'stop-color': isHeight ? '#3a3a3a' : cDark,
            'stop-opacity': isHeight ? '1' : '0.42',
          }),
          el('stop', {
            offset: '42%',
            'stop-color': isHeight ? '#d8d8d8' : cPlate,
            'stop-opacity': isHeight ? '1' : '0.68',
          }),
          el('stop', {
            offset: '100%',
            'stop-color': isHeight ? '#202020' : c0,
            'stop-opacity': isHeight ? '1' : '0.32',
          }),
        ]),
      );

      const patNodes: SvgNode[] = [
        rectNode(0, 0, stripeW, stripeH, { fill: `url(#${gradId})` }),
      ];

      const arcCount = 5;
      for (let a = 0; a < arcCount; a++) {
        const yBase = (a / arcCount) * stripeH;
        const sag = stripeH * (0.14 + mod * 0.35);
        patNodes.push(
          pathNode(
            `M 0 ${fmt(yBase)} Q ${fmt(stripeW * 0.5)} ${fmt(yBase + sag)} ${fmt(stripeW)} ${fmt(yBase)}`,
            {
              fill: 'none',
              stroke: isHeight ? '#ffffff' : c2,
              'stroke-width': fmt(Math.max(0.5, scaleSw * 0.65)),
              'stroke-opacity': isHeight ? '0.65' : '0.38',
            },
          ),
        );
      }
      patNodes.push(
        pathNode(`M 0 0 V ${fmt(stripeH)}`, {
          fill: 'none',
          stroke: isHeight ? '#141414' : cDark,
          'stroke-width': fmt(Math.max(0.8, scaleSw * 0.9)),
          'stroke-opacity': isHeight ? '1' : '0.55',
        }),
      );

      defs.push(
        el(
          'pattern',
          {
            id: patId,
            width: fmt(stripeW),
            height: fmt(stripeH),
            patternUnits: 'userSpaceOnUse',
          },
          patNodes,
        ),
      );
      baseNodes.push(
        rectNode(0, 0, width, height, { fill: `url(#${patId})` }),
      );
      if (tileable) tileUnit = { width: stripeW, height: stripeH };
    } else if (style === 'rosette') {
      const steps = 56;
      const outerR = dialFrame ? innerDialR + 4 : minDim * 0.41;
      const innerR = outerR * 0.42;

      for (let s = 0; s < strands; s++) {
        const u = strands === 1 ? 0.5 : s / (strands - 1);
        const phase = basePhase + u * Math.PI * 2 * phaseSpread;
        const baseRadius = lerp(innerR, outerR, 0.25 + 0.75 * u);
        const amp = outerR * mod * 0.45;
        const pts: Pt[] = [];

        for (let i = 0; i < steps; i++) {
          const theta = (i / steps) * Math.PI * 2;
          const wave1 = Math.sin(petals * theta + phase);
          const wave2 = Math.cos(petals * harmonics * theta - phase * 1.5) * 0.45;
          const r = baseRadius + amp * (wave1 + wave2);
          pts.push({
            x: cx + Math.cos(theta) * r,
            y: cy + Math.sin(theta) * r,
          });
        }

        const col = isHeight
          ? grayHex(0.5 + 0.45 * Math.sin(u * Math.PI))
          : colors[s % colors.length];
        const target = s % 3 === 2 ? accentNodes : s % 2 === 0 ? baseNodes : strokeNodes;
        target.push(
          pathNode(smoothPolylinePath(pts, true), {
            fill: 'none',
            stroke: col,
            'stroke-width': fmt(scaleSw),
            'stroke-opacity': isHeight ? '1' : fmt(0.42 + 0.45 * Math.sin(u * Math.PI)),
          }),
        );
      }
    } else if (style === 'border') {
      const steps = 56;
      const halfW = width * 0.42;
      const halfH = height * 0.4;
      const cornerR = minDim * 0.06;

      for (let s = 0; s < strands; s++) {
        const u = strands === 1 ? 0.5 : s / (strands - 1);
        const phase = basePhase + u * Math.PI * 2 * phaseSpread;
        const offset = (u - 0.5) * minDim * 0.085;
        const amp = minDim * mod * 0.075;
        const pts: Pt[] = [];

        for (let i = 0; i < steps; i++) {
          const t = (i / steps) * Math.PI * 2;
          const cosT = Math.cos(t);
          const sinT = Math.sin(t);
          const exp = 0.28;
          const bx =
            Math.sign(cosT) * Math.abs(cosT) ** exp * (halfW - cornerR * 0.2 + offset);
          const by =
            Math.sign(sinT) * Math.abs(sinT) ** exp * (halfH - cornerR * 0.2 + offset);
          const len = Math.hypot(bx, by) || 1;
          const nx = bx / len;
          const ny = by / len;
          const wave =
            Math.sin(petals * t + phase) +
            0.45 * Math.cos(petals * harmonics * t - phase * 1.4);
          pts.push({
            x: cx + bx + nx * wave * amp,
            y: cy + by + ny * wave * amp,
          });
        }

        const col = isHeight
          ? grayHex(0.5 + 0.45 * Math.sin(u * Math.PI))
          : colors[s % colors.length];
        const target = s % 3 === 2 ? accentNodes : strokeNodes;
        target.push(
          pathNode(smoothPolylinePath(pts, true), {
            fill: 'none',
            stroke: col,
            'stroke-width': fmt(scaleSw),
            'stroke-opacity': isHeight ? '1' : fmt(0.45 + 0.4 * Math.sin(u * Math.PI)),
          }),
        );
      }
    } else {
      // 'ribbon': horizontal flowing banknote guilloché band
      const steps = 56;
      const spanW = tileable ? width : width * 0.86;
      const startX = tileable ? 0 : width * 0.07;
      const bandH = height * 0.48;

      for (let s = 0; s < strands; s++) {
        const u = strands === 1 ? 0.5 : s / (strands - 1);
        const phase = basePhase + u * Math.PI * 2 * phaseSpread;
        const baseY = cy + (u - 0.5) * bandH * 0.42;
        const amp = bandH * mod;
        const pts: Pt[] = [];

        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = startX + t * spanW;
          const theta = t * Math.PI * 2;
          const y =
            baseY +
            amp *
              (Math.sin(petals * 0.5 * theta + phase) +
                0.42 * Math.cos(petals * 0.5 * harmonics * theta - phase));
          pts.push({ x, y });
        }

        const col = isHeight
          ? grayHex(0.5 + 0.45 * Math.sin(u * Math.PI))
          : colors[s % colors.length];
        const target = s % 3 === 2 ? accentNodes : s % 2 === 0 ? baseNodes : strokeNodes;
        target.push(
          pathNode(smoothPolylinePath(pts, false), {
            fill: 'none',
            stroke: col,
            'stroke-width': fmt(scaleSw),
            'stroke-opacity': isHeight ? '1' : fmt(0.45 + 0.45 * Math.sin(u * Math.PI)),
          }),
        );
      }
    }

    if (tileable && !tileUnit) {
      tileUnit = { width, height };
    }

    const patternLayers: SvgNode[] = [
      ...(baseNodes.length > 0 ? [layerGroup('base', baseNodes)] : []),
      ...(strokeNodes.length > 0 ? [layerGroup('stroke', strokeNodes)] : []),
    ];

    let rootLayers: SvgNode[];
    if (dialFrame) {
      const dialClipId = `${idPrefix}-dial-clip`;
      defs.push(
        el('clipPath', { id: dialClipId }, [circleNode(cx, cy, innerDialR)]),
      );

      // Horological chapter ring, chemin-de-fer minute track, and center pinion
      const ringCol = isHeight ? grayHex(0.82) : c0;
      const trackCol = isHeight ? grayHex(0.95) : cDark;
      const midTrackR = lerp(innerDialR, outerDialR, 0.52);
      const tickR0 = lerp(innerDialR, outerDialR, 0.2);
      const tickR1 = lerp(innerDialR, outerDialR, 0.72);

      accentNodes.push(
        circleNode(cx, cy, outerDialR, {
          fill: 'none',
          stroke: ringCol,
          'stroke-width': fmt(Math.max(1.4, scaleSw * 1.5)),
        }),
        circleNode(cx, cy, innerDialR, {
          fill: 'none',
          stroke: ringCol,
          'stroke-width': fmt(Math.max(1.2, scaleSw * 1.25)),
        }),
        circleNode(cx, cy, midTrackR, {
          fill: 'none',
          stroke: trackCol,
          'stroke-width': fmt(Math.max(0.6, scaleSw * 0.55)),
          'stroke-opacity': isHeight ? '1' : '0.45',
        }),
      );

      for (let m = 0; m < 60; m++) {
        const a = (m / 60) * Math.PI * 2 - Math.PI * 0.5;
        const isHour = m % 5 === 0;
        const rA = isHour ? lerp(innerDialR, outerDialR, 0.14) : tickR0;
        const rB = isHour ? lerp(innerDialR, outerDialR, 0.84) : tickR1;
        accentNodes.push(
          pathNode(
            `M ${fmt(cx + Math.cos(a) * rA)} ${fmt(cy + Math.sin(a) * rA)} L ${fmt(cx + Math.cos(a) * rB)} ${fmt(cy + Math.sin(a) * rB)}`,
            {
              fill: 'none',
              stroke: trackCol,
              'stroke-width': fmt(
                isHour
                  ? Math.max(1.8, scaleSw * 2.1)
                  : Math.max(0.7, scaleSw * 0.75),
              ),
              'stroke-linecap': 'round',
              'stroke-opacity': isHeight ? '1' : isHour ? '0.9' : '0.6',
            },
          ),
        );
      }

      accentNodes.push(
        circleNode(cx, cy, minDim * 0.022, {
          fill: isHeight ? grayHex(0.72) : cPlate,
          stroke: trackCol,
          'stroke-width': fmt(Math.max(1.0, scaleSw * 1.1)),
        }),
        circleNode(cx, cy, minDim * 0.009, {
          fill: trackCol,
        }),
      );

      rootLayers = [
        ...(isHeight
          ? [layerGroup('backdrop', [rectNode(0, 0, width, height, { fill: '#000000' })])]
          : []),
        group({ 'clip-path': `url(#${dialClipId})` }, patternLayers),
        layerGroup('accent', accentNodes),
      ];
    } else {
      rootLayers = [
        ...(isHeight
          ? [layerGroup('backdrop', [rectNode(0, 0, width, height, { fill: '#000000' })])]
          : []),
        ...patternLayers,
        ...(accentNodes.length > 0 ? [layerGroup('accent', accentNodes)] : []),
      ];
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: rootLayers,
      meta: {
        generatorId: 'guilloche',
        seed: ctx.seed,
        disableShadow: true,
        ...(tileUnit ? { tileUnit } : {}),
      },
    };
  },
};
