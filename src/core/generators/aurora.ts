import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import { el, ellipseNode, group, layerGroup, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface AuroraParams extends Record<string, unknown> {
  orbs: number;
  blur: number;
  spread: number;
  intensity: number;
  orbScale: number;
  layout: 'ambient' | 'corner' | 'horizon' | 'spotlight' | 'diagonal';
}

export const auroraGenerator: ElementGenerator<AuroraParams> = {
  id: 'aurora',
  name: 'Aurora Glow',
  shortName: 'Aurora',
  description:
    'Atmospheric multi-orb mesh gradients with expanded-bounds Gaussian blur and clean edge clipping.',
  category: 'atmosphere',
  defaultSize: { width: 1200, height: 800 },
  defaultContext: 'hero',
  defaultTransparentBg: false,
  defaults: {
    orbs: 4,
    blur: 80,
    spread: 0.62,
    intensity: 0.78,
    orbScale: 1.0,
    layout: 'ambient',
  },
  controls: [
    { key: 'orbs', label: 'Glow Orbs', type: 'slider', min: 2, max: 12, step: 1, group: 'shape' },
    {
      key: 'blur',
      label: 'Softness',
      type: 'slider',
      min: 20,
      max: 150,
      step: 5,
      unit: 'px',
      group: 'style',
    },
    {
      key: 'intensity',
      label: 'Intensity',
      type: 'slider',
      min: 0.35,
      max: 0.95,
      step: 0.05,
      group: 'style',
    },
    {
      key: 'orbScale',
      label: 'Orb Size',
      type: 'slider',
      min: 0.65,
      max: 1.35,
      step: 0.05,
      group: 'shape',
    },
    {
      key: 'spread',
      label: 'Orb Spread',
      type: 'slider',
      min: 0.3,
      max: 0.9,
      step: 0.05,
      group: 'layout',
    },
    {
      key: 'layout',
      label: 'Composition',
      type: 'select',
      options: [
        { value: 'ambient', label: 'Ambient Mesh' },
        { value: 'corner', label: 'Corner Wash' },
        { value: 'horizon', label: 'Horizon Band' },
        { value: 'spotlight', label: 'Center Spotlight' },
        { value: 'diagonal', label: 'Diagonal Ribbon' },
      ],
      group: 'layout',
    },
  ],
  presets: [
    {
      id: 'aurora-midnight-mesh',
      name: 'Midnight Mesh',
      theme: 'dark',
      seed: 'nebula-drift-09',
      paletteId: 'midnight-aurora',
      params: { orbs: 5, blur: 85, spread: 0.65, intensity: 0.82, orbScale: 1.0, layout: 'ambient' },
      polish: { grain: 0.05, shadow: false, transparentBg: false },
    },
    {
      id: 'aurora-soft-daylight',
      name: 'Soft Daylight',
      theme: 'light',
      seed: 'morning-sky-14',
      paletteId: 'saas-indigo',
      params: { orbs: 4, blur: 90, spread: 0.6, intensity: 0.55, orbScale: 1.05, layout: 'corner' },
      polish: { grain: 0.04, shadow: false, transparentBg: false },
    },
    {
      id: 'aurora-emerald-mist',
      name: 'Emerald Mist',
      theme: 'dark',
      seed: 'northern-band-22',
      paletteId: 'obsidian-emerald',
      params: { orbs: 4, blur: 80, spread: 0.72, intensity: 0.84, orbScale: 1.0, layout: 'horizon' },
      polish: { grain: 0.05, shadow: false, transparentBg: false },
    },
    {
      id: 'aurora-rose-spotlight',
      name: 'Rose Spotlight',
      theme: 'both',
      seed: 'coral-glow-38',
      paletteId: 'sunset-coral',
      params: { orbs: 4, blur: 95, spread: 0.52, intensity: 0.68, orbScale: 0.95, layout: 'spotlight' },
      polish: { grain: 0.04, shadow: false, transparentBg: true },
    },
    {
      id: 'aurora-lavender-diagonal',
      name: 'Lavender Sweep',
      theme: 'light',
      seed: 'lilac-wash-61',
      paletteId: 'soft-lavender',
      params: { orbs: 5, blur: 85, spread: 0.68, intensity: 0.62, orbScale: 1.0, layout: 'diagonal' },
      polish: { grain: 0.04, shadow: false, transparentBg: false },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const orbs = Math.round(clamp(ctx.params.orbs, 2, 12));
    const blur = clamp(ctx.params.blur, 20, 150);
    const spread = clamp(ctx.params.spread, 0.3, 0.9);
    const intensity = clamp(ctx.params.intensity, 0.35, 0.95);
    const orbScale = clamp(ctx.params.orbScale, 0.65, 1.35);
    const layout = ctx.params.layout;

    const orbRng = rng.fork('orbs');
    const minDim = Math.min(width, height);
    const scaledBlur = blur * (minDim / 800);

    const blurId = `${idPrefix}-blur`;
    const clipId = `${idPrefix}-clip`;

    const defs: SvgNode[] = [
      el(
        'filter',
        {
          id: blurId,
          x: '-40%',
          y: '-40%',
          width: '180%',
          height: '180%',
          'color-interpolation-filters': 'sRGB',
        },
        [el('feGaussianBlur', { stdDeviation: fmt(scaledBlur) })],
      ),
      el('clipPath', { id: clipId }, [rectNode(0, 0, width, height)]),
    ];

    const accentPool =
      palette.colors.length >= 3
        ? palette.colors.slice(0, 4)
        : [
            palette.colors[0] ?? '#6366f1',
            adjustOklch(palette.colors[0] ?? '#6366f1', { h: 40 }),
            adjustOklch(palette.colors[0] ?? '#6366f1', { h: -40 }),
          ];

    const orbNodes: SvgNode[] = [];
    const goldenAngle = 2.399963229728653;
    const phase = orbRng.range(0, Math.PI * 2);

    for (let i = 0; i < orbs; i++) {
      let cx: number;
      let cy: number;
      let rx: number;
      let ry: number;
      const t = orbs === 1 ? 0.5 : i / (orbs - 1);

      if (layout === 'corner') {
        const anchorTopRight = i % 2 === 0;
        const baseX = anchorTopRight ? width * 0.78 : width * 0.22;
        const baseY = anchorTopRight ? height * 0.24 : height * 0.76;
        cx = baseX + orbRng.range(-width * 0.16, width * 0.16) * spread;
        cy = baseY + orbRng.range(-height * 0.16, height * 0.16) * spread;
        rx = minDim * orbRng.range(0.28, 0.46) * orbScale;
        ry = minDim * orbRng.range(0.24, 0.42) * orbScale;
      } else if (layout === 'horizon') {
        cx = width * (0.14 + t * 0.72) + orbRng.range(-width * 0.08, width * 0.08);
        cy = height * (0.64 + orbRng.range(-0.14, 0.16) * spread);
        rx = minDim * orbRng.range(0.32, 0.48) * orbScale;
        ry = minDim * orbRng.range(0.2, 0.34) * orbScale;
      } else if (layout === 'spotlight') {
        const angle = phase + i * goldenAngle;
        const dist = 0.06 + (i / orbs) * 0.16 * spread;
        cx = width * (0.5 + Math.cos(angle) * dist);
        cy = height * (0.48 + Math.sin(angle) * dist);
        rx = minDim * orbRng.range(0.24, 0.38) * orbScale;
        ry = minDim * orbRng.range(0.2, 0.32) * orbScale;
      } else if (layout === 'diagonal') {
        cx = width * (0.15 + t * 0.7) + orbRng.range(-width * 0.06, width * 0.06);
        cy = height * (0.8 - t * 0.6) + orbRng.range(-height * 0.08, height * 0.08);
        rx = minDim * orbRng.range(0.26, 0.42) * orbScale;
        ry = minDim * orbRng.range(0.18, 0.3) * orbScale;
      } else {
        const angle = phase + i * goldenAngle;
        const dist = (0.15 + (i / orbs) * 0.24) * spread;
        cx = width * (0.5 + Math.cos(angle) * dist);
        cy = height * (0.5 + Math.sin(angle) * dist);
        rx = minDim * orbRng.range(0.28, 0.46) * orbScale;
        ry = minDim * orbRng.range(0.22, 0.38) * orbScale;
      }

      const rot = orbRng.range(-45, 45);
      const color = accentPool[i % accentPool.length];
      const opacity = clamp(intensity * orbRng.range(0.75, 1.05), 0.22, 0.95);

      orbNodes.push(
        ellipseNode(cx, cy, rx, ry, {
          fill: color,
          'fill-opacity': fmt(opacity),
          transform: `rotate(${fmt(rot)} ${fmt(cx)} ${fmt(cy)})`,
        }),
      );
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [
        group({ 'clip-path': `url(#${clipId})` }, [
          layerGroup('base', orbNodes, { filter: `url(#${blurId})` }),
        ]),
      ],
      meta: {
        generatorId: 'aurora',
        seed: ctx.seed,
        disableShadow: true,
      },
    };
  },
};
