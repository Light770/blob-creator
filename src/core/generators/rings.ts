import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import { circleNode, el, layerGroup, pathNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface RingsParams extends Record<string, unknown> {
  rings: number;
  spacing: 'linear' | 'harmonic' | 'golden';
  style: 'orbital' | 'solid' | 'dashed' | 'radar';
  strokeWidth: number;
  dashDensity: number;
  focalOffset: number;
  accents: number;
  fadeEdge: boolean;
  rotation: number;
}

function arcPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  sweepDeg: number,
): string {
  const sRad = (startDeg * Math.PI) / 180;
  const eRad = ((startDeg + sweepDeg) * Math.PI) / 180;
  const x1 = cx + Math.cos(sRad) * r;
  const y1 = cy + Math.sin(sRad) * r;
  const x2 = cx + Math.cos(eRad) * r;
  const y2 = cy + Math.sin(eRad) * r;
  const large = sweepDeg > 180 ? 1 : 0;
  return `M ${fmt(x1)} ${fmt(y1)} A ${fmt(r)} ${fmt(r)} 0 ${large} 1 ${fmt(x2)} ${fmt(y2)}`;
}

export const ringsGenerator: ElementGenerator<RingsParams> = {
  id: 'rings',
  name: 'Concentric Rings',
  shortName: 'Rings',
  description:
    'Parametric concentric ripples, orbital dashed arcs, radar crosshairs, and glowing focal nodes.',
  category: 'atmosphere',
  defaultSize: { width: 600, height: 600 },
  defaultContext: 'element',
  defaultTransparentBg: true,
  defaults: {
    rings: 8,
    spacing: 'harmonic',
    style: 'orbital',
    strokeWidth: 2,
    dashDensity: 1.0,
    focalOffset: 0,
    accents: 4,
    fadeEdge: true,
    rotation: 0,
  },
  controls: [
    { key: 'rings', label: 'Ring Count', type: 'slider', min: 3, max: 28, step: 1, group: 'shape' },
    {
      key: 'style',
      label: 'Ring Style',
      type: 'select',
      options: [
        { value: 'orbital', label: 'Orbital Arcs' },
        { value: 'solid', label: 'Pure Ripples' },
        { value: 'dashed', label: 'Dashed Rings' },
        { value: 'radar', label: 'Radar Grid' },
      ],
      group: 'style',
    },
    {
      key: 'spacing',
      label: 'Progression',
      type: 'select',
      options: [
        { value: 'linear', label: 'Linear' },
        { value: 'harmonic', label: 'Harmonic' },
        { value: 'golden', label: 'Expanding' },
      ],
      group: 'shape',
    },
    {
      key: 'strokeWidth',
      label: 'Stroke Weight',
      type: 'slider',
      min: 1,
      max: 6,
      step: 0.5,
      unit: 'px',
      group: 'style',
    },
    {
      key: 'dashDensity',
      label: 'Dash Length',
      type: 'slider',
      min: 0.5,
      max: 2.0,
      step: 0.1,
      group: 'style',
      when: (p) => p.style === 'dashed',
    },
    { key: 'accents', label: 'Orbit Nodes', type: 'slider', min: 0, max: 18, step: 1, group: 'style' },
    {
      key: 'focalOffset',
      label: 'Focal Shift',
      type: 'slider',
      min: 0,
      max: 0.25,
      step: 0.05,
      group: 'layout',
    },
    {
      key: 'rotation',
      label: 'Rotation',
      type: 'slider',
      min: 0,
      max: 360,
      step: 15,
      unit: '°',
      group: 'layout',
      when: (p) => p.style !== 'solid' || p.accents > 0,
    },
    { key: 'fadeEdge', label: 'Radial Edge Fade', type: 'toggle', group: 'style' },
  ],
  presets: [
    {
      id: 'rings-saas-orbit',
      name: 'SaaS Orbit',
      theme: 'light',
      seed: 'orbit-saas-03',
      paletteId: 'saas-indigo',
      params: { rings: 8, spacing: 'harmonic', style: 'orbital', strokeWidth: 2, accents: 4, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'rings-midnight-radar',
      name: 'Midnight Radar',
      theme: 'dark',
      seed: 'sonar-pulse-19',
      paletteId: 'cyber-mint',
      params: { rings: 10, spacing: 'linear', style: 'radar', strokeWidth: 1.5, accents: 5, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'rings-editorial-ripple',
      name: 'Zen Ripple',
      theme: 'light',
      seed: 'pond-ring-08',
      paletteId: 'editorial-paper',
      params: { rings: 9, spacing: 'golden', style: 'solid', strokeWidth: 2, focalOffset: 0.1, accents: 0, fadeEdge: false },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'rings-dashed-compass',
      name: 'Dashed Compass',
      theme: 'light',
      seed: 'compass-44',
      paletteId: 'minimal-ink',
      params: { rings: 7, spacing: 'linear', style: 'dashed', strokeWidth: 2.5, accents: 3, fadeEdge: false },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'rings-aurora-halo',
      name: 'Aurora Halo',
      theme: 'dark',
      seed: 'halo-field-71',
      paletteId: 'midnight-aurora',
      params: { rings: 11, spacing: 'harmonic', style: 'orbital', strokeWidth: 3, accents: 6, fadeEdge: true },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const rings = Math.round(clamp(ctx.params.rings, 3, 28));
    const spacing = ctx.params.spacing;
    const style = ctx.params.style;
    const sw = clamp(ctx.params.strokeWidth, 1, 6) * (Math.min(width, height) / 600);
    const dashScale = clamp(ctx.params.dashDensity, 0.5, 2.0);
    const focalOffset = clamp(ctx.params.focalOffset, 0, 0.25);
    const accents = Math.round(clamp(ctx.params.accents, 0, 18));
    const fadeEdge = Boolean(ctx.params.fadeEdge);
    const rotation = clamp(ctx.params.rotation, 0, 360);

    const ringRng = rng.fork('rings');
    const accentRng = rng.fork('accents');

    const minDim = Math.min(width, height);
    const offsetAngle = ringRng.range(0, Math.PI * 2);
    const cx = width * 0.5 + Math.cos(offsetAngle) * minDim * focalOffset;
    const cy = height * 0.5 + Math.sin(offsetAngle) * minDim * focalOffset;

    // Max radius respects safe margin when centered, or radiates cleanly under fade mask
    const maxR = minDim * (fadeEdge ? 0.44 : 0.41 - focalOffset * 0.45);
    const minR = maxR * 0.14;

    const c0 = palette.colors[0] ?? '#4f46e5';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.12, h: 25 });
    const c2 = palette.colors[2] ?? adjustOklch(c0, { h: -30 });

    const defs: SvgNode[] = [];
    const maskId = `${idPrefix}-fade`;
    if (fadeEdge) {
      const gradId = `${idPrefix}-fade-grad`;
      defs.push(
        el(
          'radialGradient',
          { id: gradId, cx: '50%', cy: '50%', r: '50%' },
          [
            el('stop', { offset: '58%', 'stop-color': '#ffffff', 'stop-opacity': '1' }),
            el('stop', { offset: '100%', 'stop-color': '#ffffff', 'stop-opacity': '0' }),
          ],
        ),
        el('mask', { id: maskId }, [
          rectNode('0', '0', '100%', '100%', { fill: `url(#${gradId})` }),
        ]),
      );
    }

    const nodes: SvgNode[] = [];

    // Subtle center focal dot
    nodes.push(
      circleNode(cx, cy, Math.max(2.5, sw * 1.8), {
        fill: c0,
        'fill-opacity': '0.9',
      }),
    );

    // Radar crosshair axes
    if (style === 'radar') {
      const axisLen = maxR * 1.02;
      for (const deg of [0, 45, 90, 135]) {
        const rad = ((deg + rotation) * Math.PI) / 180;
        nodes.push(
          el('line', {
            x1: fmt(cx - Math.cos(rad) * axisLen),
            y1: fmt(cy - Math.sin(rad) * axisLen),
            x2: fmt(cx + Math.cos(rad) * axisLen),
            y2: fmt(cy + Math.sin(rad) * axisLen),
            stroke: c1,
            'stroke-width': fmt(Math.max(0.8, sw * 0.55)),
            'stroke-opacity': deg % 90 === 0 ? '0.28' : '0.14',
            'stroke-dasharray': deg % 90 === 0 ? undefined : '4 6',
          }),
        );
      }
    }

    const radii: number[] = [];
    for (let i = 0; i < rings; i++) {
      const t = rings === 1 ? 1 : i / (rings - 1);
      const eased =
        spacing === 'golden'
          ? t ** 1.38
          : spacing === 'harmonic'
            ? t ** 1.15
            : t;
      const r = minR + eased * (maxR - minR);
      radii.push(r);

      const opacity = clamp(0.88 - t * 0.52, 0.22, 0.92);
      const strokeColor = i % 3 === 0 ? c0 : i % 3 === 1 ? c1 : c2;

      if (style === 'orbital') {
        const arcCount = ringRng.int(1, 2);
        const start = ringRng.range(0, 360) + rotation;
        for (let a = 0; a < arcCount; a++) {
          const sweep =
            arcCount === 1
              ? ringRng.range(160, 295)
              : ringRng.range(80, 145);
          const aStart = start + a * 180 + ringRng.range(-15, 15);
          nodes.push(
            pathNode(arcPath(cx, cy, r, aStart, sweep), {
              fill: 'none',
              stroke: strokeColor,
              'stroke-width': fmt(sw * (1.15 - t * 0.35)),
              'stroke-linecap': 'round',
              'stroke-opacity': fmt(opacity),
            }),
          );
        }
      } else if (style === 'dashed') {
        const dash = ringRng.range(8, 22) * dashScale;
        const gap = ringRng.range(6, 16) * dashScale;
        nodes.push(
          circleNode(cx, cy, r, {
            fill: 'none',
            stroke: strokeColor,
            'stroke-width': fmt(sw),
            'stroke-dasharray': `${fmt(dash)} ${fmt(gap)}`,
            'stroke-linecap': 'round',
            'stroke-opacity': fmt(opacity),
            transform: `rotate(${fmt(ringRng.range(0, 360) + rotation)} ${fmt(cx)} ${fmt(cy)})`,
          }),
        );
      } else {
        nodes.push(
          circleNode(cx, cy, r, {
            fill: 'none',
            stroke: strokeColor,
            'stroke-width': fmt(sw * (1.1 - t * 0.3)),
            'stroke-opacity': fmt(opacity),
          }),
        );
      }
    }

    // Place harmonious orbital accent dots on selected rings
    for (let i = 0; i < accents; i++) {
      const r = radii[Math.min(radii.length - 1, accentRng.int(1, radii.length - 1))];
      const deg = accentRng.range(0, 360) + rotation;
      const rad = (deg * Math.PI) / 180;
      const nx = cx + Math.cos(rad) * r;
      const ny = cy + Math.sin(rad) * r;
      const dotR = accentRng.range(3.5, 7) * (minDim / 600);
      const col = i % 2 === 0 ? c0 : c2;
      nodes.push(
        circleNode(nx, ny, dotR * 2.1, { fill: col, 'fill-opacity': '0.18' }),
        circleNode(nx, ny, dotR, { fill: col }),
      );
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [
        layerGroup('stroke', nodes, fadeEdge ? { mask: `url(#${maskId})` } : undefined),
      ],
      meta: {
        generatorId: 'rings',
        seed: ctx.seed,
        disableShadow: true,
      },
    };
  },
};

