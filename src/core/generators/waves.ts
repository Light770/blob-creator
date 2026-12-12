import { adjustOklch, makeTonalRamp } from '../color/oklch';
import { clamp, fmt, grayHex } from '../format';
import { openCatmullRomPath } from '../geometry';
import type { Pt } from '../geometry';
import { el, layerGroup, pathNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface WavesParams extends Record<string, unknown> {
  layers: number;
  peaks: number;
  amplitude: number;
  steepness: number;
  layerSpacing: number;
  style: 'solid' | 'gradient' | 'outlined';
  strokeWidth: number;
  flip: boolean;
  stretch: boolean;
}

export const wavesGenerator: ElementGenerator<WavesParams> = {
  id: 'waves',
  name: 'Layered Waves',
  shortName: 'Waves',
  description:
    'Fluid multi-harmonic section divider waves with seamless edge matching and OKLCH tonal ramps.',
  category: 'organic',
  defaultSize: { width: 1440, height: 320 },
  defaultContext: 'divider',
  defaultTransparentBg: true,
  supportsTileable: true,
  supportsHeightMap: true,
  defaults: {
    layers: 4,
    peaks: 2,
    amplitude: 20,
    steepness: 0.45,
    layerSpacing: 0.44,
    style: 'solid',
    strokeWidth: 2.5,
    flip: false,
    stretch: false,
  },
  controls: [
    { key: 'layers', label: 'Wave Layers', type: 'slider', min: 2, max: 10, step: 1, group: 'shape' },
    { key: 'peaks', label: 'Wave Peaks', type: 'slider', min: 1, max: 9, step: 1, group: 'shape' },
    {
      key: 'amplitude',
      label: 'Amplitude',
      type: 'slider',
      min: 6,
      max: 40,
      step: 1,
      unit: '%',
      group: 'shape',
    },
    {
      key: 'steepness',
      label: 'Harmonic Depth',
      type: 'slider',
      min: 0.15,
      max: 0.85,
      step: 0.05,
      group: 'shape',
    },
    {
      key: 'layerSpacing',
      label: 'Vertical Spread',
      type: 'slider',
      min: 0.24,
      max: 0.56,
      step: 0.04,
      group: 'layout',
    },
    {
      key: 'style',
      label: 'Wave Fill',
      type: 'select',
      options: [
        { value: 'solid', label: 'Tonal Solid' },
        { value: 'gradient', label: 'Soft Gradient' },
        { value: 'outlined', label: 'Crest Lines' },
      ],
      group: 'style',
    },
    {
      key: 'strokeWidth',
      label: 'Crest Line Weight',
      type: 'slider',
      min: 1,
      max: 6,
      step: 0.5,
      unit: 'px',
      group: 'style',
      when: (p) => p.style === 'outlined',
    },
    { key: 'flip', label: 'Flip Top', type: 'toggle', group: 'layout' },
    { key: 'stretch', label: 'Stretch Aspect', type: 'toggle', group: 'layout' },
  ],
  presets: [
    {
      id: 'waves-ocean-horizon',
      name: 'Ocean Horizon',
      theme: 'light',
      seed: 'tide-calm-11',
      paletteId: 'saas-indigo',
      params: { layers: 4, peaks: 2, amplitude: 20, steepness: 0.45, style: 'solid', flip: false, stretch: false },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'waves-midnight-ridge',
      name: 'Midnight Ridge',
      theme: 'dark',
      seed: 'night-swell-29',
      paletteId: 'midnight-aurora',
      params: { layers: 4, peaks: 3, amplitude: 22, steepness: 0.55, style: 'gradient', flip: false, stretch: false },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'waves-minimal-paper',
      name: 'Minimal Paper',
      theme: 'light',
      seed: 'paper-fold-04',
      paletteId: 'editorial-paper',
      params: { layers: 3, peaks: 1, amplitude: 18, steepness: 0.3, style: 'outlined', flip: false, stretch: false },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'waves-sunset-ribbon',
      name: 'Sunset Ribbon',
      theme: 'both',
      seed: 'coral-dusk-77',
      paletteId: 'sunset-coral',
      params: { layers: 5, peaks: 2, amplitude: 24, steepness: 0.5, style: 'gradient', flip: true, stretch: false },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'waves-botanical-mist',
      name: 'Botanical Mist',
      theme: 'light',
      seed: 'fern-valley-53',
      paletteId: 'botanical-sage',
      params: { layers: 3, peaks: 2, amplitude: 16, steepness: 0.4, style: 'solid', flip: false, stretch: false },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const layers = Math.round(clamp(ctx.params.layers, 2, 10));
    const peaks = Math.round(clamp(ctx.params.peaks, 1, 9));
    const amplitudePct = clamp(ctx.params.amplitude, 6, 40) / 100;
    const steepness = clamp(ctx.params.steepness, 0.15, 0.85);
    const layerSpacing = clamp(ctx.params.layerSpacing, 0.24, 0.56);
    const style = ctx.params.style;
    const strokeWidth = clamp(ctx.params.strokeWidth, 1, 6);
    const flip = Boolean(ctx.params.flip);
    const stretch = Boolean(ctx.params.stretch);

    const waveRng = rng.fork('waves');
    const baseColor = palette.colors[0] ?? '#4f46e5';
    const ramp = makeTonalRamp(baseColor, layers, 0.38);
    const layerColors = palette.theme === 'dark' ? [...ramp].reverse() : ramp;
    const frontColor = layerColors[layerColors.length - 1];

    const bleedX = ctx.tileable ? 0 : 4;
    const bleedY = 4;
    const sampleCount = Math.max(ctx.tileable ? peaks * 4 + 1 : 5, peaks * 2 + 3);
    const defs: SvgNode[] = [];
    const nodes: SvgNode[] = [];

    const startRatio = clamp(0.76 - layerSpacing, 0.2, 0.52);

    for (let k = 0; k < layers; k++) {
      const progress = layers === 1 ? 1 : k / (layers - 1);
      const baseRatio = startRatio + progress * layerSpacing;
      const baseY = flip ? height * (1 - baseRatio) : height * baseRatio;

      const layerAmp = Math.min(height, width * 0.65) * amplitudePct * (0.72 + (1 - progress) * 0.32);
      const phase1 = waveRng.range(0, Math.PI * 2);
      const phase2 = waveRng.range(0, Math.PI * 2);
      const freq = ctx.tileable ? peaks * Math.PI * 2 : peaks * Math.PI * 1.15;

      const pts: Pt[] = [];
      for (let i = 0; i < sampleCount; i++) {
        const t = i / (sampleCount - 1);
        const x = -bleedX + t * (width + bleedX * 2);
        const primary = Math.sin(t * freq + phase1);
        const harmonic = Math.sin(t * freq * 2 + phase2) * steepness * 0.55;
        const offset = (primary * 0.72 + harmonic * 0.28) * layerAmp;
        const y = clamp(
          baseY + (flip ? -offset : offset),
          height * 0.08,
          height * 0.92,
        );
        pts.push({ x, y });
      }
      if (ctx.tileable && pts.length > 1) {
        pts[pts.length - 1].y = pts[0].y;
      }

      const curve = openCatmullRomPath(pts, 0.95);
      const closeY = flip ? -bleedY : height + bleedY;
      const d = `${curve} L ${fmt(width + bleedX)} ${fmt(closeY)} L ${fmt(-bleedX)} ${fmt(closeY)} Z`;
      const col = layerColors[k];
      const isFront = k === layers - 1;

      if (ctx.outputMode === 'height') {
        nodes.push(pathNode(d, { fill: grayHex(0.15 + 0.85 * progress) }));
        continue;
      }

      if (style === 'outlined') {
        nodes.push(
          pathNode(d, {
            fill: col,
            'fill-opacity': isFront ? '1' : fmt(0.18 + progress * 0.25),
          }),
          pathNode(curve, {
            fill: 'none',
            stroke: col,
            'stroke-width': fmt(strokeWidth * (0.75 + progress * 0.45)),
            'stroke-opacity': fmt(0.6 + progress * 0.4),
          }),
        );
      } else if (style === 'gradient' && !isFront) {
        const gradId = `${idPrefix}-wgrad-${k}`;
        defs.push(
          el(
            'linearGradient',
            {
              id: gradId,
              x1: '0%',
              y1: flip ? '100%' : '0%',
              x2: '0%',
              y2: flip ? '0%' : '100%',
            },
            [
              el('stop', {
                offset: '0%',
                'stop-color': adjustOklch(col, { l: 0.06 }),
                'stop-opacity': '0.92',
              }),
              el('stop', {
                offset: '100%',
                'stop-color': frontColor,
                'stop-opacity': '0.95',
              }),
            ],
          ),
        );
        nodes.push(pathNode(d, { fill: `url(#${gradId})` }));
      } else {
        // Front wave is 100% opaque so it welds seamlessly into the next page section
        nodes.push(
          pathNode(d, {
            fill: col,
            'fill-opacity': isFront ? '1' : fmt(0.84 + progress * 0.14),
          }),
        );
      }
    }

    return {
      width,
      height,
      preserveAspectRatio: stretch ? 'none' : 'xMidYMid meet',
      idPrefix,
      defs,
      nodes: [
        ...(ctx.outputMode === 'height'
          ? [layerGroup('backdrop', [rectNode(0, 0, width, height, { fill: '#000000' })])]
          : []),
        layerGroup('base', nodes),
      ],
      meta: {
        generatorId: 'waves',
        seed: ctx.seed,
        disableShadow: true,
        edgeColor: frontColor,
        flippedEdge: flip,
        tileUnit: ctx.tileable ? { width, height, horizontalOnly: true } : undefined,
      },
    };
  },
};
