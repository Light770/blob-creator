import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import {
  fitPointSetsToCanvas,
  openCatmullRomPath,
  rotatePt,
} from '../geometry';
import type { Pt } from '../geometry';
import { group, pathNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface SquiggleParams extends Record<string, unknown> {
  variant: 'underline' | 'wave' | 'arrow' | 'loop' | 'spark';
  cycles: number;
  wobble: number;
  strokeWidth: number;
  doublePass: boolean;
  rotation: number;
  scale: number;
}

export const squiggleGenerator: ElementGenerator<SquiggleParams> = {
  id: 'squiggle',
  name: 'Editorial Squiggles',
  shortName: 'Squiggles',
  description:
    'Minimalist hand-inked underlines, wavy ribbons, curved callout arrows, loops, and radial sparks for headlines & CTAs.',
  category: 'editorial',
  defaultSize: { width: 600, height: 260 },
  defaultContext: 'hero',
  defaultTransparentBg: true,
  defaults: {
    variant: 'underline',
    cycles: 4,
    wobble: 0.28,
    strokeWidth: 7,
    doublePass: true,
    rotation: 0,
    scale: 0.9,
  },
  controls: [
    {
      key: 'variant',
      label: 'Accent Type',
      type: 'select',
      options: [
        { value: 'underline', label: 'Brush Underline' },
        { value: 'wave', label: 'Organic Squiggle' },
        { value: 'arrow', label: 'Curved Arrow' },
        { value: 'loop', label: 'Editorial Loop' },
        { value: 'spark', label: 'Highlight Spark' },
      ],
      group: 'shape',
    },
    {
      key: 'cycles',
      label: 'Waves',
      type: 'slider',
      min: 2,
      max: 14,
      step: 1,
      group: 'shape',
      when: (p) => p.variant === 'wave',
    },
    {
      key: 'cycles',
      label: 'Spark Rays',
      type: 'slider',
      min: 4,
      max: 16,
      step: 1,
      group: 'shape',
      when: (p) => p.variant === 'spark',
    },
    {
      key: 'wobble',
      label: 'Hand-Drawn Feel',
      type: 'slider',
      min: 0.05,
      max: 0.55,
      step: 0.05,
      group: 'shape',
    },
    {
      key: 'strokeWidth',
      label: 'Ink Weight',
      type: 'slider',
      min: 3,
      max: 16,
      step: 1,
      unit: 'px',
      group: 'style',
    },
    {
      key: 'doublePass',
      label: 'Double Ink Pass',
      type: 'toggle',
      group: 'style',
    },
    {
      key: 'rotation',
      label: 'Rotation',
      type: 'slider',
      min: -45,
      max: 45,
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
      id: 'squiggle-editorial-underline',
      name: 'Headline Underline',
      theme: 'light',
      seed: 'brush-line-04',
      paletteId: 'editorial-paper',
      params: { variant: 'underline', cycles: 3, wobble: 0.25, strokeWidth: 8, doublePass: true, rotation: -2, scale: 0.9 },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'squiggle-cta-arrow',
      name: 'CTA Arrow',
      theme: 'light',
      seed: 'arrow-cta-18',
      paletteId: 'saas-indigo',
      params: { variant: 'arrow', cycles: 3, wobble: 0.22, strokeWidth: 7, doublePass: false, rotation: 0, scale: 0.88 },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'squiggle-playful-wave',
      name: 'Playful Ribbon',
      theme: 'both',
      seed: 'coral-wave-27',
      paletteId: 'sunset-coral',
      params: { variant: 'wave', cycles: 5, wobble: 0.2, strokeWidth: 9, doublePass: true, rotation: 0, scale: 0.9 },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'squiggle-neon-loop',
      name: 'Midnight Loop',
      theme: 'dark',
      seed: 'loop-glow-63',
      paletteId: 'cyber-mint',
      params: { variant: 'loop', cycles: 3, wobble: 0.3, strokeWidth: 7, doublePass: true, rotation: -5, scale: 0.88 },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'squiggle-spark-burst',
      name: 'Editorial Spark',
      theme: 'light',
      seed: 'spark-pop-12',
      paletteId: 'swiss-bauhaus',
      params: { variant: 'spark', cycles: 6, wobble: 0.2, strokeWidth: 7, doublePass: false, rotation: 0, scale: 0.85 },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const variant = ctx.params.variant;
    const cycles = Math.round(clamp(ctx.params.cycles, 2, 16));
    const wobble = clamp(ctx.params.wobble, 0.05, 0.55);
    const sw = clamp(ctx.params.strokeWidth, 3, 16) * (Math.min(width, height) / 260);
    const doublePass = Boolean(ctx.params.doublePass);
    const rotation = clamp(ctx.params.rotation, -45, 45);
    const scale = clamp(ctx.params.scale, 0.65, 1.0);

    const drawRng = rng.fork('squiggle');
    const c0 = palette.colors[0] ?? '#1c1917';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.16, h: 20 });

    interface InkStroke {
      pts: Pt[];
      secondary: boolean;
      tension: number;
    }
    const strokes: InkStroke[] = [];

    if (variant === 'underline') {
      const pts: Pt[] = [];
      const count = 7;
      const arch = drawRng.range(-18, -8);
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const x = (t - 0.5) * 260;
        const curveY = Math.sin(t * Math.PI) * arch;
        const noiseY = drawRng.range(-14, 14) * wobble;
        pts.push({ x, y: curveY + noiseY });
      }
      strokes.push({ pts, secondary: false, tension: 0.95 });
      if (doublePass) {
        const dy = drawRng.range(11, 18);
        strokes.push({
          pts: pts.slice(0, count - 1).map((p, idx) => ({
            x: p.x + 12 + idx * 1.5,
            y: p.y + dy + drawRng.range(-5, 5) * wobble,
          })),
          secondary: true,
          tension: 0.95,
        });
      }
    } else if (variant === 'wave') {
      const pts: Pt[] = [];
      const total = cycles * 2 + 1;
      for (let i = 0; i < total; i++) {
        const t = i / (total - 1);
        const x = (t - 0.5) * 280;
        const sign = i % 2 === 0 ? -1 : 1;
        const amp = (28 + drawRng.range(-12, 12) * wobble) * sign;
        pts.push({ x, y: i === 0 || i === total - 1 ? amp * 0.25 : amp });
      }
      strokes.push({ pts, secondary: false, tension: 0.95 });
      if (doublePass) {
        strokes.push({
          pts: pts.map((p) => ({
            x: p.x + drawRng.range(-4, 4),
            y: p.y + 14 + drawRng.range(-6, 6) * wobble,
          })),
          secondary: true,
          tension: 0.95,
        });
      }
    } else if (variant === 'arrow') {
      const bow = drawRng.range(36, 68) * (drawRng.chance(0.5) ? -1 : 1);
      const shaft: Pt[] = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        const x = -110 + t * 220;
        const y = Math.sin(t * Math.PI) * bow + drawRng.range(-8, 8) * wobble;
        shaft.push({ x, y });
      }

      const tail = shaft[shaft.length - 2];
      const tip = shaft[shaft.length - 1];
      const baseAngle = Math.atan2(tip.y - tail.y, tip.x - tail.x);
      const wingLen = 32;
      const spread = 0.58;
      const headPts: Pt[] = [
        {
          x: tip.x - Math.cos(baseAngle - spread) * wingLen,
          y: tip.y - Math.sin(baseAngle - spread) * wingLen,
        },
        tip,
        {
          x: tip.x - Math.cos(baseAngle + spread) * wingLen,
          y: tip.y - Math.sin(baseAngle + spread) * wingLen,
        },
      ];

      if (doublePass) {
        strokes.push(
          {
            pts: shaft.map((p) => ({ x: p.x + 6, y: p.y + 9 })),
            secondary: true,
            tension: 0.95,
          },
          {
            pts: headPts.map((p) => ({ x: p.x + 6, y: p.y + 9 })),
            secondary: true,
            tension: 0.35,
          },
        );
      }
      strokes.push(
        { pts: shaft, secondary: false, tension: 0.95 },
        { pts: headPts, secondary: false, tension: 0.35 },
      );
    } else if (variant === 'loop') {
      const pts: Pt[] = [];
      const steps = 18;
      const loopW = 36 + wobble * 24;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const angle = t * Math.PI * 2.5 - Math.PI * 0.25;
        const x = (t - 0.5) * 240 - Math.cos(angle) * loopW * Math.sin(t * Math.PI);
        const y = -Math.sin(angle) * 44 * Math.sin(t * Math.PI) + drawRng.range(-6, 6) * wobble;
        pts.push({ x, y });
      }
      strokes.push({ pts, secondary: false, tension: 0.95 });
      if (doublePass) {
        strokes.push({
          pts: pts.map((p) => ({ x: p.x + 5, y: p.y + 8 })),
          secondary: true,
          tension: 0.95,
        });
      }
    } else {
      const rayCount = Math.max(4, cycles);
      const fanStart = -Math.PI * 0.85;
      const fanSpan = Math.PI * 0.7;
      for (let i = 0; i < rayCount; i++) {
        const t = rayCount === 1 ? 0.5 : i / (rayCount - 1);
        const angle = fanStart + t * fanSpan + drawRng.range(-0.08, 0.08) * wobble;
        const innerR = 32 + drawRng.range(-5, 6);
        const outerR = 88 + (i % 2 === 0 ? 18 : 0) + drawRng.range(-10, 12) * wobble;
        const midR = (innerR + outerR) * 0.5;
        const bend = drawRng.range(-8, 8) * wobble;
        const rayPts: Pt[] = [
          { x: Math.cos(angle) * innerR, y: Math.sin(angle) * innerR },
          {
            x: Math.cos(angle) * midR - Math.sin(angle) * bend,
            y: Math.sin(angle) * midR + Math.cos(angle) * bend,
          },
          { x: Math.cos(angle) * outerR, y: Math.sin(angle) * outerR },
        ];
        if (doublePass) {
          strokes.push({
            pts: rayPts.map((p) => ({ x: p.x + 5, y: p.y + 6 })),
            secondary: true,
            tension: 0.95,
          });
        }
        strokes.push({ pts: rayPts, secondary: false, tension: 0.95 });
      }
    }

    const rotated = strokes.map((s) =>
      s.pts.map((pt) => rotatePt(pt, 0, 0, rotation)),
    );
    const fitted = fitPointSetsToCanvas(rotated, width, height, 0.16, scale);

    const nodes: SvgNode[] = fitted.map((pts, idx) => {
      const { secondary, tension } = strokes[idx];
      const d = openCatmullRomPath(pts, tension);
      return pathNode(d, {
        fill: 'none',
        stroke: secondary ? c1 : c0,
        'stroke-width': fmt(secondary ? sw * 0.65 : sw),
        'stroke-opacity': secondary ? '0.68' : '1',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      });
    });

    return {
      width,
      height,
      idPrefix,
      defs: [],
      nodes: [group({ 'data-layer': 'squiggle-strokes' }, nodes)],
      meta: {
        generatorId: 'squiggle',
        seed: ctx.seed,
      },
    };
  },
};

