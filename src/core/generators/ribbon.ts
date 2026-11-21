import { adjustOklch, hexToOklch, oklchToHex } from '../color/oklch';
import { clamp, fmt, lerp } from '../format';
import { openCatmullRomPath } from '../geometry';
import type { Pt } from '../geometry';
import { el, group, pathNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface RibbonParams extends Record<string, unknown> {
  strands: number;
  waves: number;
  amplitude: number;
  spread: number;
  strokeWidth: number;
  twist: number;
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
    'Multi-strand flowing wave ribbons and moiré silk linework interpolated smoothly across OKLCH color stops.',
  category: 'organic',
  defaultSize: { width: 1200, height: 600 },
  defaultContext: 'hero',
  defaultTransparentBg: true,
  defaults: {
    strands: 14,
    waves: 2,
    amplitude: 26,
    spread: 0.42,
    strokeWidth: 1.8,
    twist: 0.65,
    trailingEnds: false,
    fadeEdge: true,
  },
  controls: [
    { key: 'strands', label: 'Silk Strands', type: 'slider', min: 4, max: 48, step: 2, group: 'shape' },
    { key: 'waves', label: 'Wave Cycles', type: 'slider', min: 1, max: 8, step: 1, group: 'shape' },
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
      key: 'strokeWidth',
      label: 'Line Weight',
      type: 'slider',
      min: 0.8,
      max: 4.5,
      step: 0.2,
      unit: 'px',
      group: 'style',
    },
    { key: 'trailingEnds', label: 'Trailing Ends (Unclipped)', type: 'toggle', group: 'layout' },
    { key: 'fadeEdge', label: 'Soft Side Fade', type: 'toggle', group: 'style' },
  ],
  presets: [
    {
      id: 'ribbon-keynote-silk',
      name: 'Keynote Silk',
      theme: 'dark',
      seed: 'silk-flow-07',
      paletteId: 'midnight-aurora',
      params: { strands: 18, waves: 2, amplitude: 28, spread: 0.45, strokeWidth: 1.6, twist: 0.8, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'ribbon-saas-stream',
      name: 'SaaS Stream',
      theme: 'light',
      seed: 'indigo-silk-19',
      paletteId: 'saas-indigo',
      params: { strands: 14, waves: 2, amplitude: 22, spread: 0.36, strokeWidth: 1.8, twist: 0.5, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'ribbon-coral-moire',
      name: 'Coral Moiré',
      theme: 'both',
      seed: 'moire-coral-33',
      paletteId: 'sunset-coral',
      params: { strands: 22, waves: 3, amplitude: 30, spread: 0.52, strokeWidth: 1.4, twist: 1.1, fadeEdge: false },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'ribbon-editorial-ink',
      name: 'Editorial Ink',
      theme: 'light',
      seed: 'ink-ribbon-04',
      paletteId: 'editorial-paper',
      params: { strands: 10, waves: 1, amplitude: 24, spread: 0.32, strokeWidth: 2.2, twist: 0.4, fadeEdge: false },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'ribbon-cyber-wave',
      name: 'Cyber Fiber',
      theme: 'dark',
      seed: 'fiber-optic-52',
      paletteId: 'cyber-mint',
      params: { strands: 20, waves: 2, amplitude: 26, spread: 0.46, strokeWidth: 1.6, twist: 0.9, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const strands = Math.round(clamp(ctx.params.strands, 4, 48));
    const waves = Math.round(clamp(ctx.params.waves, 1, 8));
    const ampPct = clamp(ctx.params.amplitude, 8, 44) / 100;
    const spread = clamp(ctx.params.spread, 0.12, 0.72);
    const sw = clamp(ctx.params.strokeWidth, 0.8, 4.5);
    const twist = clamp(ctx.params.twist, 0.1, 2.4);
    const trailingEnds = Boolean(ctx.params.trailingEnds);
    const fadeEdge = Boolean(ctx.params.fadeEdge);

    const rRng = rng.fork('ribbon');
    const phase1 = rRng.range(0, Math.PI * 2);
    const phase2 = rRng.range(0, Math.PI * 2);
    const tilt = rRng.range(-0.1, 0.1);

    const c0 = palette.colors[0] ?? '#6366f1';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.12, h: 35 });
    const c2 = palette.colors[2] ?? adjustOklch(c1, { h: 40 });

    const defs: SvgNode[] = [];
    const maskId = `${idPrefix}-rib-fade`;
    if (fadeEdge) {
      const gradId = `${idPrefix}-rib-grad`;
      defs.push(
        el('linearGradient', { id: gradId, x1: '0%', y1: '0%', x2: '100%', y2: '0%' }, [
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

    const samples = Math.max(9, waves * 5 + 4);
    const startX = trailingEnds ? width * 0.07 : -width * 0.03;
    const spanX = trailingEnds ? width * 0.86 : width * 1.06;
    const nodes: SvgNode[] = [];

    const vRef = Math.min(height, width * 0.85);
    for (let s = 0; s < strands; s++) {
      const u = strands === 1 ? 0.5 : s / (strands - 1);
      const centeredU = u - 0.5;
      const baseOffset = centeredU * vRef * spread;
      const strandPhase = phase1 + u * twist * Math.PI;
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
          Math.sin(t * waves * Math.PI * 3.5 + phase2 + u * twist) * 0.28;
        const y = clamp(
          height * 0.5 + baseOffset * (0.65 + 0.35 * Math.cos(t * Math.PI)) + (t - 0.5) * height * tilt + yWave * strandAmp * env,
          height * 0.08,
          height * 0.92,
        );
        pts.push({ x, y });
      }

      const color = u < 0.5 ? mixHex(c0, c1, u * 2) : mixHex(c1, c2, (u - 0.5) * 2);
      const edgeBell = Math.sin(u * Math.PI);
      const opacity = clamp(0.28 + edgeBell * 0.65, 0.2, 0.92);

      nodes.push(
        pathNode(openCatmullRomPath(pts, 1.0), {
          fill: 'none',
          stroke: color,
          'stroke-width': fmt(sw * (0.7 + edgeBell * 0.55)),
          'stroke-opacity': fmt(opacity),
          'stroke-linecap': 'round',
        }),
      );
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [group(fadeEdge ? { mask: `url(#${maskId})` } : undefined, nodes)],
      meta: {
        generatorId: 'ribbon',
        seed: ctx.seed,
        disableShadow: true,
      },
    };
  },
};

