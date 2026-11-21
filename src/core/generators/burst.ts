import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import { circleNode, el, group, pathNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface BurstParams extends Record<string, unknown> {
  style: 'rays' | 'wedges' | 'petals' | 'aperture';
  rays: number;
  innerRadius: number;
  variance: number;
  wedgeWidth: number;
  strokeWidth: number;
  coreDot: boolean;
  rotation: number;
  scale: number;
}

export const burstGenerator: ElementGenerator<BurstParams> = {
  id: 'burst',
  name: 'Radial Bursts',
  shortName: 'Bursts',
  description:
    'Swiss sunbursts, geometric conic wedges, radial petal emblems, and camera aperture motifs for badges & hero accents.',
  category: 'geometric',
  defaultSize: { width: 600, height: 600 },
  defaultContext: 'element',
  defaultTransparentBg: true,
  defaults: {
    style: 'wedges',
    rays: 12,
    innerRadius: 0.22,
    variance: 0.16,
    wedgeWidth: 0.56,
    strokeWidth: 1.0,
    coreDot: true,
    rotation: 0,
    scale: 0.88,
  },
  controls: [
    {
      key: 'style',
      label: 'Burst Motif',
      type: 'select',
      options: [
        { value: 'wedges', label: 'Conic Wedges' },
        { value: 'rays', label: 'Editorial Rays' },
        { value: 'petals', label: 'Geometric Petals' },
        { value: 'aperture', label: 'Iris Aperture' },
      ],
      group: 'shape',
    },
    { key: 'rays', label: 'Ray Count', type: 'slider', min: 4, max: 48, step: 2, group: 'shape' },
    {
      key: 'innerRadius',
      label: 'Core Opening',
      type: 'slider',
      min: 0.08,
      max: 0.45,
      step: 0.03,
      group: 'shape',
    },
    {
      key: 'variance',
      label: 'Length Variation',
      type: 'slider',
      min: 0,
      max: 0.32,
      step: 0.04,
      group: 'style',
    },
    {
      key: 'wedgeWidth',
      label: 'Blade Width',
      type: 'slider',
      min: 0.28,
      max: 0.86,
      step: 0.04,
      group: 'style',
      when: (p) => p.style === 'wedges' || p.style === 'aperture',
    },
    {
      key: 'strokeWidth',
      label: 'Ray Thickness',
      type: 'slider',
      min: 0.5,
      max: 1.8,
      step: 0.1,
      group: 'style',
      when: (p) => p.style === 'rays',
    },
    {
      key: 'coreDot',
      label: 'Center Core Dot',
      type: 'toggle',
      group: 'style',
      when: (p) => p.style === 'rays' || p.style === 'petals',
    },
    {
      key: 'rotation',
      label: 'Rotation',
      type: 'slider',
      min: 0,
      max: 90,
      step: 5,
      unit: '°',
      group: 'layout',
    },
    {
      key: 'scale',
      label: 'Canvas Scale',
      type: 'slider',
      min: 0.65,
      max: 1.0,
      step: 0.05,
      group: 'layout',
    },
  ],
  presets: [
    {
      id: 'burst-swiss-sun',
      name: 'Swiss Sunburst',
      theme: 'light',
      seed: 'solstice-12',
      paletteId: 'swiss-bauhaus',
      params: { style: 'wedges', rays: 12, innerRadius: 0.2, variance: 0.12, rotation: 0, scale: 0.88 },
      polish: { grain: 0.02, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'burst-midnight-iris',
      name: 'Midnight Iris',
      theme: 'dark',
      seed: 'aperture-08',
      paletteId: 'midnight-aurora',
      params: { style: 'aperture', rays: 10, innerRadius: 0.26, variance: 0.08, rotation: 15, scale: 0.88 },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'spin', motionSpeed: 'slow' },
    },
    {
      id: 'burst-editorial-rays',
      name: 'Editorial Rays',
      theme: 'light',
      seed: 'beacon-19',
      paletteId: 'editorial-paper',
      params: { style: 'rays', rays: 18, innerRadius: 0.18, variance: 0.24, rotation: 0, scale: 0.88 },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'burst-coral-petals',
      name: 'Coral Emblem',
      theme: 'both',
      seed: 'petal-mark-05',
      paletteId: 'sunset-coral',
      params: { style: 'petals', rays: 8, innerRadius: 0.16, variance: 0.08, rotation: 20, scale: 0.88 },
      polish: { grain: 0.02, shadow: true, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
    {
      id: 'burst-cyber-core',
      name: 'Cyber Core',
      theme: 'dark',
      seed: 'reactor-24',
      paletteId: 'cyber-mint',
      params: { style: 'wedges', rays: 16, innerRadius: 0.3, variance: 0.2, rotation: 0, scale: 0.88 },
      polish: { grain: 0, shadow: false, transparentBg: true, motion: 'none', motionSpeed: 'slow' },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const style = ctx.params.style;
    const rays = Math.round(clamp(ctx.params.rays, 4, 48));
    const innerRatio = clamp(ctx.params.innerRadius, 0.08, 0.45);
    const variance = clamp(ctx.params.variance, 0, 0.32);
    const wedgeWidth = clamp(ctx.params.wedgeWidth, 0.28, 0.86);
    const strokeScale = clamp(ctx.params.strokeWidth, 0.5, 1.8);
    const coreDot = Boolean(ctx.params.coreDot);
    const rotation = clamp(ctx.params.rotation, 0, 90);
    const scale = clamp(ctx.params.scale, 0.65, 1.0);

    const bRng = rng.fork('burst');
    const cx = width * 0.5;
    const cy = height * 0.5;
    const outerMax = Math.min(width, height) * 0.4 * scale;
    const innerR = outerMax * innerRatio;
    const baseRot = (rotation * Math.PI) / 180;

    const c0 = palette.colors[0] ?? '#e63946';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.12, h: 30 });
    const c2 = palette.colors[2] ?? adjustOklch(c1, { h: -40 });
    const activeColors = [c0, c1, c2];

    const nodes: SvgNode[] = [];
    const step = (Math.PI * 2) / rays;

    if (style === 'rays') {
      const sw = Math.max(2.5, (outerMax * 0.22 * strokeScale) / Math.sqrt(rays));
      for (let i = 0; i < rays; i++) {
        const angle = baseRot + i * step;
        const rOut = outerMax * (1 - bRng.range(0, variance));
        const x1 = cx + Math.cos(angle) * innerR;
        const y1 = cy + Math.sin(angle) * innerR;
        const x2 = cx + Math.cos(angle) * rOut;
        const y2 = cy + Math.sin(angle) * rOut;
        nodes.push(
          el('line', {
            x1: fmt(x1),
            y1: fmt(y1),
            x2: fmt(x2),
            y2: fmt(y2),
            stroke: activeColors[i % activeColors.length],
            'stroke-width': fmt(sw),
            'stroke-linecap': 'round',
          }),
        );
      }
      if (coreDot) {
        nodes.push(
          circleNode(cx, cy, innerR * 0.55, { fill: c0, 'fill-opacity': '0.9' }),
        );
      }
    } else if (style === 'wedges') {
      const wedgeSpan = step * wedgeWidth;
      for (let i = 0; i < rays; i++) {
        const a1 = baseRot + i * step - wedgeSpan * 0.5;
        const a2 = baseRot + i * step + wedgeSpan * 0.5;
        const rOut = outerMax * (1 - bRng.range(0, variance));
        const x1 = cx + Math.cos(a1) * innerR;
        const y1 = cy + Math.sin(a1) * innerR;
        const x2 = cx + Math.cos(a1) * rOut;
        const y2 = cy + Math.sin(a1) * rOut;
        const x3 = cx + Math.cos(a2) * rOut;
        const y3 = cy + Math.sin(a2) * rOut;
        const x4 = cx + Math.cos(a2) * innerR;
        const y4 = cy + Math.sin(a2) * innerR;

        const d = `M ${fmt(x1)} ${fmt(y1)} L ${fmt(x2)} ${fmt(y2)} A ${fmt(rOut)} ${fmt(rOut)} 0 0 1 ${fmt(x3)} ${fmt(y3)} L ${fmt(x4)} ${fmt(y4)} A ${fmt(innerR)} ${fmt(innerR)} 0 0 0 ${fmt(x1)} ${fmt(y1)} Z`;
        nodes.push(
          pathNode(d, {
            fill: activeColors[i % activeColors.length],
            'fill-opacity': fmt(0.84 + (i % 2) * 0.16),
          }),
        );
      }
    } else if (style === 'petals') {
      for (let i = 0; i < rays; i++) {
        const angle = baseRot + i * step;
        const rOut = outerMax * (1 - bRng.range(0, variance * 0.6));
        const midR = (innerR + rOut) * 0.54;
        const widthAngle = step * 0.42;

        const p0x = cx + Math.cos(angle) * innerR;
        const p0y = cy + Math.sin(angle) * innerR;
        const p1x = cx + Math.cos(angle - widthAngle) * midR;
        const p1y = cy + Math.sin(angle - widthAngle) * midR;
        const tipX = cx + Math.cos(angle) * rOut;
        const tipY = cy + Math.sin(angle) * rOut;
        const p2x = cx + Math.cos(angle + widthAngle) * midR;
        const p2y = cy + Math.sin(angle + widthAngle) * midR;

        const d = `M ${fmt(p0x)} ${fmt(p0y)} Q ${fmt(p1x)} ${fmt(p1y)} ${fmt(tipX)} ${fmt(tipY)} Q ${fmt(p2x)} ${fmt(p2y)} ${fmt(p0x)} ${fmt(p0y)} Z`;
        nodes.push(
          pathNode(d, {
            fill: activeColors[i % activeColors.length],
            'fill-opacity': '0.88',
          }),
        );
      }
      if (coreDot) {
        nodes.push(circleNode(cx, cy, innerR * 0.72, { fill: c0 }));
      }
    } else {
      // Camera iris / aperture blades
      const bladeSpan = step * clamp(wedgeWidth + 0.24, 0.45, 0.92);
      for (let i = 0; i < rays; i++) {
        const a1 = baseRot + i * step;
        const a2 = a1 + bladeSpan;
        const aInner = a1 + step * 0.35;
        const rOut = outerMax * (1 - bRng.range(0, variance * 0.5));
        const x1 = cx + Math.cos(aInner) * innerR;
        const y1 = cy + Math.sin(aInner) * innerR;
        const x2 = cx + Math.cos(a1) * rOut;
        const y2 = cy + Math.sin(a1) * rOut;
        const x3 = cx + Math.cos(a2) * rOut;
        const y3 = cy + Math.sin(a2) * rOut;
        const d = `M ${fmt(x1)} ${fmt(y1)} L ${fmt(x2)} ${fmt(y2)} A ${fmt(rOut)} ${fmt(rOut)} 0 0 1 ${fmt(x3)} ${fmt(y3)} Z`;
        nodes.push(
          pathNode(d, {
            fill: activeColors[i % activeColors.length],
            'fill-opacity': '0.85',
            stroke: palette.background === 'transparent' ? '#ffffff' : palette.background,
            'stroke-opacity': '0.25',
            'stroke-width': '1.5',
          }),
        );
      }
    }

    return {
      width,
      height,
      idPrefix,
      defs: [],
      nodes: [group({ 'data-layer': 'radial-burst' }, nodes)],
      meta: {
        generatorId: 'burst',
        seed: ctx.seed,
      },
    };
  },
};

