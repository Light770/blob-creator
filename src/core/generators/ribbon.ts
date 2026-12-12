import { adjustOklch, hexToOklch, oklchToHex } from '../color/oklch';
import { clamp, fmt, lerp } from '../format';
import { closedCatmullRomPath, openCatmullRomPath } from '../geometry';
import type { Pt } from '../geometry';
import { el, group, layerGroup, pathNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface RibbonParams extends Record<string, unknown> {
  style: 'flow' | 'braid' | 'veil' | 'loop';
  strands: number;
  waves: number;
  amplitude: number;
  spread: number;
  twist: number;
  strokeWidth: number;
  taper: number;
  lineStyle: 'solid' | 'dashed' | 'dotted';
  angle: number;
  trailingEnds: boolean;
  fadeEdge: boolean;
}

function mixHex(a: string, b: string, t: number): string {
  const oa = hexToOklch(a);
  const ob = hexToOklch(b);
  let dh = ob.h - oa.h;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return oklchToHex({
    l: lerp(oa.l, ob.l, t),
    c: lerp(oa.c, ob.c, t),
    h: (oa.h + dh * t + 360) % 360,
  });
}

export const ribbonGenerator: ElementGenerator<RibbonParams> = {
  id: 'ribbon',
  name: 'Silk Ribbons',
  shortName: 'Ribbons',
  description:
    'Multi-strand flowing silk waves, interwoven double braids, translucent Keynote fabric veils, and orbital Lissajous loops interpolated across OKLCH.',
  category: 'organic',
  defaultSize: { width: 1200, height: 600 },
  defaultContext: 'hero',
  defaultTransparentBg: true,
  defaults: {
    style: 'flow',
    strands: 16,
    waves: 2,
    amplitude: 26,
    spread: 0.42,
    twist: 0.65,
    strokeWidth: 1.8,
    taper: 0.6,
    lineStyle: 'solid',
    angle: 0,
    trailingEnds: false,
    fadeEdge: true,
  },
  controls: [
    {
      key: 'style',
      label: 'Ribbon Form',
      type: 'select',
      options: [
        { value: 'flow', label: 'Silk Flow' },
        { value: 'braid', label: 'Double Braid' },
        { value: 'veil', label: 'Translucent Veil' },
        { value: 'loop', label: 'Orbital Loop' },
      ],
      group: 'shape',
    },
    { key: 'strands', label: 'Silk Strands', type: 'slider', min: 4, max: 64, step: 2, group: 'shape' },
    {
      key: 'waves',
      label: 'Wave Cycles',
      type: 'slider',
      min: 1,
      max: 8,
      step: 1,
      group: 'shape',
      when: (p) => p.style !== 'loop',
    },
    {
      key: 'amplitude',
      label: 'Amplitude',
      type: 'slider',
      min: 8,
      max: 44,
      step: 2,
      unit: '%',
      group: 'shape',
    },
    {
      key: 'twist',
      label: 'Phase Twist',
      type: 'slider',
      min: 0.1,
      max: 2.4,
      step: 0.1,
      group: 'shape',
    },
    {
      key: 'spread',
      label: 'Ribbon Width',
      type: 'slider',
      min: 0.12,
      max: 0.72,
      step: 0.04,
      group: 'layout',
    },
    {
      key: 'angle',
      label: 'Flow Angle',
      type: 'slider',
      min: -45,
      max: 45,
      step: 5,
      unit: '°',
      group: 'layout',
    },
    {
      key: 'strokeWidth',
      label: 'Line Weight',
      type: 'slider',
      min: 0.6,
      max: 4.5,
      step: 0.2,
      unit: 'px',
      group: 'style',
    },
    {
      key: 'taper',
      label: 'Edge Feathering',
      type: 'slider',
      min: 0,
      max: 1.0,
      step: 0.1,
      group: 'style',
    },
    {
      key: 'lineStyle',
      label: 'Stroke Pattern',
      type: 'select',
      options: [
        { value: 'solid', label: 'Solid Silk' },
        { value: 'dashed', label: 'Dashed' },
        { value: 'dotted', label: 'Fine Dots' },
      ],
      group: 'style',
      when: (p) => p.style !== 'veil',
    },
    {
      key: 'trailingEnds',
      label: 'Trailing Ends (Unclipped)',
      type: 'toggle',
      group: 'layout',
      when: (p) => p.style !== 'loop',
    },
    { key: 'fadeEdge', label: 'Soft Side Fade', type: 'toggle', group: 'style' },
  ],
  presets: [
    {
      id: 'ribbon-keynote-silk',
      name: 'Keynote Veil',
      theme: 'dark',
      seed: 'silk-flow-07',
      paletteId: 'midnight-aurora',
      params: {
        style: 'veil',
        strands: 20,
        waves: 2,
        amplitude: 28,
        spread: 0.46,
        strokeWidth: 1.4,
        twist: 0.85,
        taper: 0.7,
        angle: -10,
        fadeEdge: true,
      },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'ribbon-saas-stream',
      name: 'Double Braid',
      theme: 'light',
      seed: 'indigo-silk-19',
      paletteId: 'saas-indigo',
      params: {
        style: 'braid',
        strands: 18,
        waves: 2,
        amplitude: 24,
        spread: 0.36,
        strokeWidth: 1.6,
        twist: 0.7,
        taper: 0.6,
        angle: 0,
        fadeEdge: true,
      },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'ribbon-coral-moire',
      name: 'Coral Moiré',
      theme: 'both',
      seed: 'moire-coral-33',
      paletteId: 'sunset-coral',
      params: {
        style: 'flow',
        strands: 28,
        waves: 3,
        amplitude: 30,
        spread: 0.52,
        strokeWidth: 1.2,
        twist: 1.1,
        taper: 0.5,
        angle: -5,
        fadeEdge: false,
      },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'ribbon-editorial-ink',
      name: 'Orbital Loop',
      theme: 'light',
      seed: 'ink-ribbon-04',
      paletteId: 'editorial-paper',
      params: {
        style: 'loop',
        strands: 18,
        amplitude: 34,
        spread: 0.38,
        strokeWidth: 1.4,
        twist: 0.9,
        taper: 0.6,
        angle: 0,
        fadeEdge: false,
      },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'ribbon-cyber-wave',
      name: 'Cyber Fiber',
      theme: 'dark',
      seed: 'fiber-optic-52',
      paletteId: 'cyber-mint',
      params: {
        style: 'flow',
        strands: 24,
        waves: 2,
        amplitude: 26,
        spread: 0.46,
        strokeWidth: 1.6,
        twist: 0.9,
        taper: 0.7,
        lineStyle: 'dashed',
        angle: 10,
        fadeEdge: true,
      },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const style = ctx.params.style;
    const strands = Math.round(clamp(ctx.params.strands, 4, 64));
    const waves = Math.round(clamp(ctx.params.waves, 1, 8));
    const ampPct = clamp(ctx.params.amplitude, 8, 44) / 100;
    const spread = clamp(ctx.params.spread, 0.12, 0.72);
    const sw = clamp(ctx.params.strokeWidth, 0.6, 4.5);
    const twist = clamp(ctx.params.twist, 0.1, 2.4);
    const taper = clamp(ctx.params.taper, 0, 1.0);
    const lineStyle = ctx.params.lineStyle;
    const angle = clamp(ctx.params.angle, -45, 45);
    const trailingEnds = Boolean(ctx.params.trailingEnds);
    const fadeEdge = Boolean(ctx.params.fadeEdge);

    const rRng = rng.fork('ribbon');
    const phase1 = rRng.range(0, Math.PI * 2);
    const phase2 = rRng.range(0, Math.PI * 2);
    const tilt = rRng.range(-0.08, 0.08);

    const c0 = palette.colors[0] ?? '#6366f1';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.12, h: 35 });
    const c2 = palette.colors[2] ?? adjustOklch(c1, { h: 40 });

    const defs: SvgNode[] = [];
    const maskId = `${idPrefix}-rib-fade`;
    if (fadeEdge) {
      const gradId = `${idPrefix}-rib-grad`;
      defs.push(
        style === 'loop'
          ? el('radialGradient', { id: gradId, cx: '50%', cy: '50%', r: '52%' }, [
              el('stop', { offset: '55%', 'stop-color': '#ffffff', 'stop-opacity': '1' }),
              el('stop', { offset: '100%', 'stop-color': '#ffffff', 'stop-opacity': '0' }),
            ])
          : el('linearGradient', { id: gradId, x1: '0%', y1: '0%', x2: '100%', y2: '0%' }, [
              el('stop', { offset: '0%', 'stop-color': '#ffffff', 'stop-opacity': '0' }),
              el('stop', { offset: '14%', 'stop-color': '#ffffff', 'stop-opacity': '1' }),
              el('stop', { offset: '86%', 'stop-color': '#ffffff', 'stop-opacity': '1' }),
              el('stop', { offset: '100%', 'stop-color': '#ffffff', 'stop-opacity': '0' }),
            ]),
        el('mask', { id: maskId }, [
          rectNode('0', '0', '100%', '100%', { fill: `url(#${gradId})` }),
        ]),
      );
    }

    const dashAttr =
      lineStyle === 'dashed'
        ? `${fmt(sw * 4.5)} ${fmt(sw * 3)}`
        : lineStyle === 'dotted'
          ? `0.5 ${fmt(sw * 2.8)}`
          : undefined;

    const nodes: SvgNode[] = [];
    const vRef = Math.min(height, width * 0.85);
    const cx = width * 0.5;
    const cy = height * 0.5;

    if (style === 'loop') {
      // Sculptural closed-loop Lissajous silk ribbons
      const rx = width * (0.26 + ampPct * 0.42);
      const ry = height * (0.24 + ampPct * 0.42);
      const freqX = rRng.pick([1, 2]);
      const freqY = freqX === 1 ? rRng.pick([2, 3]) : 3;
      const samples = 44;

      for (let s = 0; s < strands; s++) {
        const u = strands === 1 ? 0.5 : s / (strands - 1);
        const centeredU = u - 0.5;
        const scaleOffset = 1 + centeredU * spread * 0.72;
        const pOff = u * twist * Math.PI * 0.65;

        const pts: Pt[] = [];
        for (let i = 0; i < samples; i++) {
          const theta = (i / samples) * Math.PI * 2;
          const x = cx + Math.sin(theta * freqX + phase1 + pOff) * rx * scaleOffset;
          const y = cy + Math.cos(theta * freqY + phase2 + pOff * 0.7) * ry * scaleOffset;
          pts.push({ x, y });
        }

        const color = u < 0.5 ? mixHex(c0, c1, u * 2) : mixHex(c1, c2, (u - 0.5) * 2);
        const edgeBell = Math.sin(u * Math.PI);
        const opacity = clamp(lerp(0.76, 0.2 + edgeBell * 0.72, taper), 0.16, 0.94);
        const widthMult = lerp(1.0, 0.55 + edgeBell * 0.75, taper);

        nodes.push(
          pathNode(closedCatmullRomPath(pts, 0.95), {
            fill: 'none',
            stroke: color,
            'stroke-width': fmt(sw * widthMult),
            'stroke-opacity': fmt(opacity),
            'stroke-dasharray': dashAttr,
            'stroke-linecap': 'round',
          }),
        );
      }
    } else {
      const samples = Math.max(16, waves * 10 + 6);
      const extend = angle !== 0 && !trailingEnds ? width * 0.22 : 0;
      const startX = trailingEnds ? width * 0.07 : -width * 0.04 - extend;
      const spanX = trailingEnds ? width * 0.86 : width * 1.08 + extend * 2;

      const buildStrandPts = (u: number, phaseOffset: number, sign: number): Pt[] => {
        const centeredU = u - 0.5;
        const baseOffset = centeredU * vRef * spread;
        const strandPhase = phase1 + phaseOffset + u * twist * Math.PI * sign;
        const strandAmp = vRef * ampPct * (0.78 + 0.36 * Math.sin(u * Math.PI));
        const pts: Pt[] = [];

        for (let i = 0; i < samples; i++) {
          const t = i / (samples - 1);
          const x = startX + t * spanX;
          const env = trailingEnds
            ? Math.sin(t * Math.PI) ** 0.75
            : 0.6 + 0.4 * Math.sin(t * Math.PI);
          const yWave =
            Math.sin(t * waves * Math.PI * 2 + strandPhase) * 0.72 +
            Math.sin(t * waves * Math.PI * 3.5 + phase2 + u * twist * sign) * 0.28;
          const y = clamp(
            height * 0.5 +
              baseOffset * (0.65 + 0.35 * Math.cos(t * Math.PI)) +
              (t - 0.5) * height * tilt +
              yWave * strandAmp * env,
            height * 0.06,
            height * 0.94,
          );
          pts.push({ x, y });
        }
        return pts;
      };

      const strandPaths: { pts: Pt[]; color: string; u: number }[] = [];
      const bundleCount = style === 'braid' ? 2 : 1;
      const perBundle = Math.max(2, Math.round(strands / bundleCount));

      for (let b = 0; b < bundleCount; b++) {
        const sign = b === 0 ? 1 : -1;
        const phaseOff = b === 0 ? 0 : Math.PI;
        for (let s = 0; s < perBundle; s++) {
          const u = perBundle === 1 ? 0.5 : s / (perBundle - 1);
          const color =
            b === 0
              ? u < 0.5
                ? mixHex(c0, c1, u * 2)
                : mixHex(c1, c2, (u - 0.5) * 2)
              : u < 0.5
                ? mixHex(c2, c1, u * 2)
                : mixHex(c1, c0, (u - 0.5) * 2);
          strandPaths.push({
            pts: buildStrandPts(u, phaseOff, sign),
            color,
            u,
          });
        }
      }

      // 'veil': fill translucent silk polygons between adjacent strands
      if (style === 'veil') {
        for (let i = 0; i < strandPaths.length - 1; i++) {
          const a = strandPaths[i];
          const b = strandPaths[i + 1];
          const polyPts = [...a.pts, ...[...b.pts].reverse()];
          const edgeBell = Math.sin(((a.u + b.u) * 0.5) * Math.PI);
          const fillOp = clamp(lerp(0.18, 0.05 + edgeBell * 0.22, taper), 0.04, 0.32);
          nodes.push(
            pathNode(closedCatmullRomPath(polyPts, 0.9), {
              fill: a.color,
              'fill-opacity': fmt(fillOp),
            }),
          );
        }
      }

      // Stroke strands
      for (const sp of strandPaths) {
        const edgeBell = Math.sin(sp.u * Math.PI);
        const opacity = clamp(
          lerp(0.82, 0.22 + edgeBell * 0.68, taper) * (style === 'veil' ? 0.65 : 1),
          0.14,
          0.94,
        );
        const widthMult = lerp(1.0, 0.6 + edgeBell * 0.65, taper);
        nodes.push(
          pathNode(openCatmullRomPath(sp.pts, 1.0), {
            fill: 'none',
            stroke: sp.color,
            'stroke-width': fmt(sw * widthMult),
            'stroke-opacity': fmt(opacity),
            'stroke-dasharray': style === 'veil' ? undefined : dashAttr,
            'stroke-linecap': 'round',
          }),
        );
      }
    }

    const rotated =
      angle === 0
        ? nodes
        : [group({ transform: `rotate(${fmt(angle)} ${fmt(cx)} ${fmt(cy)})` }, nodes)];

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [layerGroup('base', rotated, fadeEdge ? { mask: `url(#${maskId})` } : undefined)],
      meta: {
        generatorId: 'ribbon',
        seed: ctx.seed,
        disableShadow: true,
      },
    };
  },
};
