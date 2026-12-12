import { adjustOklch } from '../color/oklch';
import { clamp, fmt, grayHex, lerp } from '../format';
import type { Pt } from '../geometry';
import {
  closedCatmullRomPath,
  createNoise2D,
  createPeriodicNoise2D,
  fbm2D,
  periodicFbm2D,
  smoothPolylinePath,
} from '../geometry';
import type { Rng } from '../prng';
import { circleNode, el, group, layerGroup, pathNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export type WoodcutStyle =
  | 'woodgrain'
  | 'tree-rings'
  | 'planks'
  | 'bark'
  | 'flow-hatch'
  | 'contour-cut'
  | 'cross-etch'
  | 'radial-sunburst';

export interface WoodcutParams extends Record<string, unknown> {
  style: WoodcutStyle;
  grainDirection: 'horizontal' | 'vertical';
  knots: number;
  plankCount: number;
  lineCount: number;
  strokeWidth: number;
  waveAmp: number;
  frequency: number;
  taper: number;
  irregularity: number;
  woodTones: boolean;
  gougeMarks: boolean;
}

interface KnotSpec {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export const woodcutGenerator: ElementGenerator<WoodcutParams> = {
  id: 'woodcut',
  name: 'Woodgrain & Woodcut',
  shortName: 'Woodcut',
  description:
    'Cathedral woodgrain with knots, timber planks, cross-cut tree rings, carved bark gouges, and linocut/copperplate engraving.',
  category: 'organic',
  defaultSize: { width: 800, height: 600 },
  defaultContext: 'hero',
  defaultTransparentBg: true,
  supportsTileable: true,
  supportsHeightMap: true,
  defaults: {
    style: 'woodgrain',
    grainDirection: 'horizontal',
    knots: 2,
    plankCount: 4,
    lineCount: 52,
    strokeWidth: 2.0,
    waveAmp: 22,
    frequency: 2.2,
    taper: 0.5,
    irregularity: 0.35,
    woodTones: true,
    gougeMarks: true,
  },
  controls: [
    {
      key: 'style',
      label: 'Wood Style',
      description:
        'Choose timber grain with knots, planked boards, end-grain tree rings, carved bark, or classic printmaking cuts.',
      type: 'select',
      options: [
        { value: 'woodgrain', label: 'Cathedral Woodgrain' },
        { value: 'planks', label: 'Timber Planks' },
        { value: 'tree-rings', label: 'End-Grain Tree Rings' },
        { value: 'bark', label: 'Carved Bark' },
        { value: 'flow-hatch', label: 'Flow Hatch' },
        { value: 'contour-cut', label: 'Linocut Contours' },
        { value: 'cross-etch', label: 'Cross-Etching' },
        { value: 'radial-sunburst', label: 'Radial Sunburst' },
      ],
      group: 'shape',
    },
    {
      key: 'grainDirection',
      label: 'Grain Direction',
      description: 'Run wood fibers and planks horizontally or vertically.',
      type: 'select',
      options: [
        { value: 'horizontal', label: 'Horizontal' },
        { value: 'vertical', label: 'Vertical' },
      ],
      group: 'layout',
      when: (p) =>
        p.style !== 'tree-rings' &&
        p.style !== 'radial-sunburst' &&
        p.style !== 'cross-etch',
    },
    {
      key: 'knots',
      label: 'Wood Knots',
      description: 'Number of organic timber knots that deflect surrounding grain fibers.',
      type: 'slider',
      min: 0,
      max: 5,
      step: 1,
      group: 'shape',
      when: (p) =>
        p.style === 'woodgrain' || p.style === 'planks' || p.style === 'flow-hatch',
    },
    {
      key: 'plankCount',
      label: 'Timber Planks',
      description: 'Number of joined wood boards across the canvas.',
      type: 'slider',
      min: 2,
      max: 6,
      step: 1,
      group: 'layout',
      when: (p) => p.style === 'planks',
    },
    {
      key: 'lineCount',
      label: 'Grain / Line Density',
      description: 'Number of grain fibers, growth rings, or carved gouge strokes.',
      type: 'slider',
      min: 24,
      max: 96,
      step: 2,
      group: 'shape',
    },
    {
      key: 'strokeWidth',
      label: 'Fiber / Gouge Weight',
      description: 'Base stroke thickness of wood fibers and carved lines.',
      type: 'slider',
      min: 1.0,
      max: 5.0,
      step: 0.2,
      unit: 'px',
      group: 'style',
    },
    {
      key: 'waveAmp',
      label: 'Grain Cathedral Wave',
      description: 'Organic wave undulation amplitude across wood fibers.',
      type: 'slider',
      min: 4,
      max: 48,
      step: 2,
      unit: 'px',
      group: 'shape',
    },
    {
      key: 'frequency',
      label: 'Field Frequency',
      description: 'Spatial frequency of the underlying woodgrain noise field.',
      type: 'slider',
      min: 1.0,
      max: 4.5,
      step: 0.1,
      group: 'shape',
    },
    {
      key: 'taper',
      label: 'Earlywood / Latewood Contrast',
      description: 'Contrast between thick dark latewood rings and fine earlywood fibers.',
      type: 'slider',
      min: 0,
      max: 1,
      step: 0.05,
      group: 'style',
    },
    {
      key: 'irregularity',
      label: 'Organic Jitter',
      description: 'Natural spacing, knot, and growth-ring irregularity.',
      type: 'slider',
      min: 0,
      max: 0.8,
      step: 0.05,
      group: 'shape',
    },
    {
      key: 'woodTones',
      label: 'Timber Tones',
      description: 'Add warm heartwood/earlywood tonal bands behind the grain lines.',
      type: 'toggle',
      group: 'style',
    },
    {
      key: 'gougeMarks',
      label: 'Wood Pores / Cracks',
      description: 'Add fine medullary pores, radial drying checks, or chisel slivers.',
      type: 'toggle',
      group: 'style',
    },
  ],
  presets: [
    {
      id: 'woodcut-cedar-grain',
      name: 'Cathedral Cedar',
      theme: 'light',
      seed: 'cedar-heart-01',
      paletteId: 'cedar-timber',
      params: {
        style: 'woodgrain',
        grainDirection: 'horizontal',
        knots: 2,
        lineCount: 54,
        strokeWidth: 2.0,
        waveAmp: 24,
        frequency: 2.0,
        taper: 0.55,
        irregularity: 0.35,
        woodTones: true,
        gougeMarks: true,
      },
      polish: { grain: 0.03, shadow: false, transparentBg: false },
    },
    {
      id: 'woodcut-walnut-planks',
      name: 'Smoked Walnut Planks',
      theme: 'dark',
      seed: 'walnut-deck-08',
      paletteId: 'smoked-walnut',
      params: {
        style: 'planks',
        grainDirection: 'horizontal',
        plankCount: 4,
        knots: 2,
        lineCount: 52,
        strokeWidth: 1.8,
        waveAmp: 18,
        frequency: 2.2,
        taper: 0.5,
        irregularity: 0.3,
        woodTones: true,
        gougeMarks: true,
      },
      polish: { grain: 0.03, shadow: false, transparentBg: false },
    },
    {
      id: 'woodcut-oak-rings',
      name: 'End-Grain Oak',
      theme: 'light',
      seed: 'oak-stump-19',
      paletteId: 'cedar-timber',
      params: {
        style: 'tree-rings',
        lineCount: 54,
        strokeWidth: 2.0,
        waveAmp: 20,
        frequency: 2.4,
        taper: 0.6,
        irregularity: 0.38,
        woodTones: true,
        gougeMarks: true,
      },
      polish: { grain: 0.03, shadow: false, transparentBg: true },
    },
    {
      id: 'woodcut-carved-bark',
      name: 'Carved Cedar Bark',
      theme: 'light',
      seed: 'bark-gouge-24',
      paletteId: 'atelier-linen',
      params: {
        style: 'bark',
        grainDirection: 'vertical',
        lineCount: 52,
        strokeWidth: 2.6,
        waveAmp: 22,
        frequency: 2.2,
        taper: 0.72,
        irregularity: 0.4,
        woodTones: true,
        gougeMarks: true,
      },
      polish: { grain: 0.04, shadow: false, transparentBg: true },
    },
    {
      id: 'woodcut-japanese-gouge',
      name: 'Woodblock Flow',
      theme: 'light',
      seed: 'woodblock-01',
      paletteId: 'oxblood-vellum',
      params: {
        style: 'flow-hatch',
        grainDirection: 'horizontal',
        knots: 1,
        lineCount: 56,
        strokeWidth: 2.4,
        waveAmp: 24,
        frequency: 2.2,
        taper: 0.5,
        irregularity: 0.32,
        woodTones: false,
        gougeMarks: true,
      },
      polish: { grain: 0.04, shadow: false, transparentBg: true },
    },
    {
      id: 'woodcut-prussian-etch',
      name: 'Copperplate Etch',
      theme: 'light',
      seed: 'copper-plate-14',
      paletteId: 'prussian-litho',
      params: {
        style: 'cross-etch',
        lineCount: 48,
        strokeWidth: 1.8,
        waveAmp: 16,
        frequency: 2.6,
        taper: 0.4,
        irregularity: 0.25,
        woodTones: false,
        gougeMarks: false,
      },
      polish: { grain: 0.03, shadow: false, transparentBg: true },
    },
    {
      id: 'woodcut-solstice-rays',
      name: 'Solstice Sunburst',
      theme: 'light',
      seed: 'solstice-33',
      paletteId: 'warm-terracotta',
      params: {
        style: 'radial-sunburst',
        lineCount: 64,
        strokeWidth: 2.2,
        waveAmp: 14,
        frequency: 2.4,
        taper: 0.5,
        irregularity: 0.3,
        woodTones: false,
        gougeMarks: false,
      },
      polish: { grain: 0.03, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const style = ctx.params.style ?? 'woodgrain';
    const grainDirection =
      ctx.params.grainDirection === 'vertical' ? 'vertical' : 'horizontal';
    const knotsCount = Math.round(clamp(ctx.params.knots ?? 2, 0, 5));
    const plankCount = Math.round(clamp(ctx.params.plankCount ?? 4, 2, 6));
    const lineCount = Math.round(clamp(ctx.params.lineCount ?? 52, 24, 96));
    const sw = clamp(ctx.params.strokeWidth ?? 2.0, 1.0, 5.0);
    const waveAmp = clamp(ctx.params.waveAmp ?? 22, 4, 48);
    const freq = clamp(ctx.params.frequency ?? 2.2, 1.0, 4.5);
    const taper = clamp(ctx.params.taper ?? 0.5, 0, 1);
    const irregularity = clamp(ctx.params.irregularity ?? 0.35, 0, 0.8);
    const woodTones = ctx.params.woodTones !== false;
    const gougeMarks = ctx.params.gougeMarks !== false;
    const tileable = Boolean(ctx.tileable);
    const isHeight = ctx.outputMode === 'height';

    const wRng = rng.fork('woodcut');
    const minDim = Math.min(width, height);
    const scaleFactor = minDim / 600;
    const ampScaled = waveAmp * scaleFactor;
    const swBase = sw * scaleFactor;

    const pX = Math.max(2, Math.round((width / minDim) * freq));
    const pY = Math.max(2, Math.round((height / minDim) * freq));
    const pNoise = tileable ? periodicFbm2D(wRng, pX, pY, 2) : null;
    const pSec = tileable ? createPeriodicNoise2D(wRng.fork('wc2'), pX, pY) : null;
    const noise = tileable ? null : createNoise2D(wRng);
    const ox = wRng.range(-10, 10);
    const oy = wRng.range(-10, 10);

    const sampleField = (x: number, y: number): number => {
      if (tileable && pNoise && pSec) {
        const u = (((x % width) + width) % width) / width;
        const v = (((y % height) + height) % height) / height;
        return pNoise(u, v) * 0.75 + pSec(u, v) * 0.25;
      }
      if (noise) {
        return fbm2D(noise, (x / minDim) * freq + ox, (y / minDim) * freq + oy, 2);
      }
      return 0;
    };

    const c0 = palette.colors[0] ?? '#6b3e21';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.14, h: 10 });
    const c2 = palette.colors[2] ?? adjustOklch(c1, { l: 0.12 });
    const cDark = palette.colors[3] ?? adjustOklch(c0, { l: -0.16 });

    const baseNodes: SvgNode[] = [];
    const strokeNodes: SvgNode[] = [];
    const accentNodes: SvgNode[] = [];
    const detailNodes: SvgNode[] = [];
    const defs: SvgNode[] = [];
    const sampleSteps = 18;

    const emitKnotRings = (
      knot: KnotSpec,
      vertical: boolean,
      targetStroke: SvgNode[],
      targetAccent: SvgNode[],
      oxOff = 0,
      oyOff = 0,
    ) => {
      const kx = knot.x + oxOff;
      const ky = knot.y + oyOff;
      const rx = vertical ? knot.ry : knot.rx;
      const ry = vertical ? knot.rx : knot.ry;
      for (let rIdx = 2; rIdx >= 1; rIdx--) {
        const frac = rIdx / 2.4;
        const pts: Pt[] = [];
        for (let a = 0; a < 14; a++) {
          const theta = (a / 14) * Math.PI * 2;
          const wobble = 1 + 0.08 * Math.sin(theta * 3 + rIdx);
          pts.push({
            x: kx + Math.cos(theta) * rx * frac * wobble,
            y: ky + Math.sin(theta) * ry * frac * wobble,
          });
        }
        targetStroke.push(
          pathNode(closedCatmullRomPath(pts, 0.9), {
            fill: isHeight ? grayHex(0.28 + rIdx * 0.12) : rIdx === 2 ? c1 : c0,
            'fill-opacity': isHeight ? '1' : fmt(0.22 + (3 - rIdx) * 0.16),
            stroke: isHeight ? grayHex(0.85) : cDark,
            'stroke-width': fmt(Math.max(0.9, swBase * 0.65)),
            'stroke-opacity': isHeight ? '1' : '0.85',
          }),
        );
      }
      targetAccent.push(
        circleNode(kx, ky, Math.max(2.2, Math.min(rx, ry) * 0.18), {
          fill: isHeight ? grayHex(0.16) : cDark,
          'fill-opacity': isHeight ? '1' : '0.88',
        }),
      );
    };

    const buildGrainStreamlines = (options: {
      x0: number;
      y0: number;
      w: number;
      h: number;
      lines: number;
      knots: KnotSpec[];
      vertical: boolean;
      phaseShift: number;
      wrapFullDomain: boolean;
      targetBase: SvgNode[];
      targetStroke: SvgNode[];
      targetAccent: SvgNode[];
      targetDetail: SvgNode[];
      localRng: Rng;
    }) => {
      const {
        x0,
        y0,
        w,
        h,
        lines,
        knots,
        vertical,
        phaseShift,
        wrapFullDomain,
        targetBase,
        targetStroke,
        targetAccent,
        targetDetail,
        localRng,
      } = options;
      const alongSpan = vertical ? h : w;
      const perpSpan = vertical ? w : h;

      if (woodTones) {
        const bandCount = Math.min(8, Math.max(3, Math.round(lines / 8)));
        for (let b = 0; b < bandCount; b++) {
          const u = b / bandCount;
          const bw = perpSpan / bandCount;
          const col = isHeight
            ? grayHex(0.44 + (b % 2) * 0.14)
            : b % 2 === 0
              ? c2
              : c1;
          const opacity = isHeight ? '1' : fmt(0.11 + (b % 2) * 0.08);
          targetBase.push(
            vertical
              ? rectNode(x0 + u * w, y0, bw + 0.5, h, {
                  fill: col,
                  'fill-opacity': opacity,
                })
              : rectNode(x0, y0 + u * h, w, bw + 0.5, {
                  fill: col,
                  'fill-opacity': opacity,
                }),
          );
        }
      }

      const evalDeflection = (px: number, py: number): number => {
        let total = 0;
        for (const k of knots) {
          let dAlong = vertical ? py - k.y : px - k.x;
          let dPerp = vertical ? px - k.x : py - k.y;
          if (wrapFullDomain) {
            if (dAlong > alongSpan * 0.5) dAlong -= alongSpan;
            else if (dAlong < -alongSpan * 0.5) dAlong += alongSpan;
            if (dPerp > perpSpan * 0.5) dPerp -= perpSpan;
            else if (dPerp < -perpSpan * 0.5) dPerp += perpSpan;
          }
          const rx = k.rx;
          const ry = k.ry;
          const env = Math.exp(
            -(dAlong * dAlong) / (2 * rx * rx * 4.2) -
              (dPerp * dPerp) / (2 * ry * ry * 2.4),
          );
          const signPush = Math.tanh(dPerp / Math.max(4, ry * 0.35));
          total += signPush * ry * 1.38 * env;
        }
        return total;
      };

      for (let i = 0; i < lines; i++) {
        const u = (i + 0.5) / lines;
        const jitter =
          wrapFullDomain || tileable
            ? 0
            : localRng.range(-0.32, 0.32) * irregularity * (perpSpan / lines);
        const basePerp = (vertical ? x0 : y0) + u * perpSpan + jitter;
        const pts: Pt[] = [];
        for (let s = 0; s <= sampleSteps; s++) {
          const t = s / sampleSteps;
          const along = (vertical ? y0 : x0) + t * alongSpan;
          // Stretch noise along the grain axis (~4.5x) for authentic long timber fibers
          const nx = vertical ? basePerp : x0 + along * 0.24 + phaseShift * 37;
          const ny = vertical ? y0 + along * 0.24 + phaseShift * 37 : basePerp;
          const n = sampleField(nx, ny);
          const cathedral =
            Math.sin((u + phaseShift) * Math.PI * 2 + t * Math.PI * 2) *
            ampScaled *
            0.35;
          const rawX = vertical ? basePerp : along;
          const rawY = vertical ? along : basePerp;
          const defl = evalDeflection(rawX, rawY);
          const disp = n * ampScaled * 0.85 + cathedral + defl;
          pts.push(
            vertical
              ? { x: basePerp + disp, y: along }
              : { x: along, y: basePerp + disp },
          );
        }

        const isLatewood = i % 4 === 0;
        const weight =
          swBase *
          (isLatewood ? 1.25 + taper * 0.55 : 0.72 + (1 - taper * 0.4) * 0.35);
        const strokeCol = isHeight
          ? grayHex(isLatewood ? 0.92 : 0.68)
          : isLatewood
            ? cDark
            : i % 3 === 0
              ? c1
              : c0;
        const op = isHeight
          ? '1'
          : fmt(isLatewood ? 0.82 : 0.48 + (i % 2) * 0.16);

        targetStroke.push(
          pathNode(smoothPolylinePath(pts, false), {
            fill: 'none',
            stroke: strokeCol,
            'stroke-width': fmt(weight),
            'stroke-linecap': tileable ? 'butt' : 'round',
            'stroke-opacity': op,
          }),
        );
      }

      for (const knot of knots) {
        emitKnotRings(knot, vertical, targetStroke, targetAccent, 0, 0);
        if (wrapFullDomain) {
          const reachX = (vertical ? knot.ry : knot.rx) * 1.4;
          const reachY = (vertical ? knot.rx : knot.ry) * 1.4;
          const oxs = [0];
          const oys = [0];
          if (knot.x < reachX) oxs.push(width);
          if (knot.x > width - reachX) oxs.push(-width);
          if (knot.y < reachY) oys.push(height);
          if (knot.y > height - reachY) oys.push(-height);
          for (const oxG of oxs) {
            for (const oyG of oys) {
              if (oxG === 0 && oyG === 0) continue;
              emitKnotRings(knot, vertical, targetStroke, targetAccent, oxG, oyG);
            }
          }
        }
      }

      if (gougeMarks) {
        const poreCount = Math.min(20, Math.max(6, Math.round(lines * 0.35)));
        for (let p = 0; p < poreCount; p++) {
          const px = x0 + localRng.range(0.06, 0.94) * w;
          const py = y0 + localRng.range(0.06, 0.94) * h;
          const len = localRng.range(10, 26) * scaleFactor;
          const d = vertical
            ? `M ${fmt(px)} ${fmt(py)} L ${fmt(px)} ${fmt(py + len)}`
            : `M ${fmt(px)} ${fmt(py)} L ${fmt(px + len)} ${fmt(py)}`;
          targetDetail.push(
            pathNode(d, {
              fill: 'none',
              stroke: isHeight ? grayHex(0.22) : cDark,
              'stroke-width': fmt(Math.max(0.8, swBase * 0.45)),
              'stroke-linecap': 'round',
              'stroke-opacity': isHeight ? '1' : '0.45',
            }),
          );
        }
      }
    };

    const makeKnots = (
      count: number,
      x0: number,
      y0: number,
      w: number,
      h: number,
      vertical: boolean,
    ): KnotSpec[] => {
      const out: KnotSpec[] = [];
      for (let k = 0; k < count; k++) {
        const rx = wRng.range(24, 44) * scaleFactor;
        const ry = rx * wRng.range(0.36, 0.56);
        out.push({
          x: x0 + wRng.range(tileable ? 0.08 : 0.16, tileable ? 0.92 : 0.84) * w,
          y: y0 + wRng.range(tileable ? 0.08 : 0.16, tileable ? 0.92 : 0.84) * h,
          rx: vertical ? ry : rx,
          ry: vertical ? rx : ry,
        });
      }
      return out;
    };

    if (style === 'woodgrain') {
      const vertical = grainDirection === 'vertical';
      const knots = makeKnots(knotsCount, 0, 0, width, height, vertical);
      buildGrainStreamlines({
        x0: 0,
        y0: 0,
        w: width,
        h: height,
        lines: lineCount,
        knots,
        vertical,
        phaseShift: 0,
        wrapFullDomain: tileable,
        targetBase: baseNodes,
        targetStroke: strokeNodes,
        targetAccent: accentNodes,
        targetDetail: detailNodes,
        localRng: wRng,
      });
    } else if (style === 'planks') {
      const vertical = grainDirection === 'vertical';
      const linesPerPlank = Math.max(7, Math.round(lineCount / plankCount));
      const plankColors = [c1, c2, c0, adjustOklch(c1, { l: -0.07 })];

      for (let p = 0; p < plankCount; p++) {
        const px = vertical ? (p / plankCount) * width : 0;
        const py = vertical ? 0 : (p / plankCount) * height;
        const pw = vertical ? width / plankCount : width;
        const ph = vertical ? height : height / plankCount;

        if (woodTones) {
          const tone = isHeight
            ? grayHex(0.45 + (p % 3) * 0.12)
            : plankColors[p % plankColors.length];
          baseNodes.push(
            rectNode(px, py, pw, ph, {
              fill: tone,
              'fill-opacity': isHeight ? '1' : '0.24',
            }),
          );
        }

        const plankClipId = `${idPrefix}-plank-${p}`;
        defs.push(el('clipPath', { id: plankClipId }, [rectNode(px, py, pw, ph)]));

        const pBase: SvgNode[] = [];
        const pStroke: SvgNode[] = [];
        const pAccent: SvgNode[] = [];
        const pDetail: SvgNode[] = [];

        const plankKnots =
          knotsCount > 0 && p % Math.max(1, Math.floor(plankCount / knotsCount)) === 0
            ? makeKnots(1, px, py, pw, ph, vertical)
            : [];

        buildGrainStreamlines({
          x0: px,
          y0: py,
          w: pw,
          h: ph,
          lines: linesPerPlank,
          knots: plankKnots,
          vertical,
          phaseShift: p * 0.37,
          wrapFullDomain: false,
          targetBase: pBase,
          targetStroke: pStroke,
          targetAccent: pAccent,
          targetDetail: pDetail,
          localRng: wRng.fork(`plank-${p}`),
        });

        strokeNodes.push(
          group({ 'clip-path': `url(#${plankClipId})` }, [
            ...pBase,
            ...pStroke,
            ...pAccent,
            ...pDetail,
          ]),
        );

        // Seam bevel between planks + staggered end-butt joint
        if (p > 0) {
          const seamD = vertical
            ? `M ${fmt(px)} 0 V ${fmt(height)}`
            : `M 0 ${fmt(py)} H ${fmt(width)}`;
          accentNodes.push(
            pathNode(seamD, {
              fill: 'none',
              stroke: isHeight ? grayHex(0.14) : cDark,
              'stroke-width': fmt(Math.max(1.8, swBase * 1.15)),
              'stroke-opacity': isHeight ? '1' : '0.88',
            }),
          );
        }

        const buttFrac = ((p * 0.38 + 0.25) % 0.65) + 0.18;
        const buttD = vertical
          ? `M ${fmt(px)} ${fmt(buttFrac * height)} H ${fmt(px + pw)}`
          : `M ${fmt(buttFrac * width)} ${fmt(py)} V ${fmt(py + ph)}`;
        accentNodes.push(
          pathNode(buttD, {
            fill: 'none',
            stroke: isHeight ? grayHex(0.18) : cDark,
            'stroke-width': fmt(Math.max(1.4, swBase * 0.9)),
            'stroke-opacity': isHeight ? '1' : '0.72',
          }),
        );

        if (gougeMarks) {
          const pinOffset = 10 * scaleFactor;
          const pinX = vertical ? px + pw * 0.5 : buttFrac * width + pinOffset;
          const pinY = vertical ? buttFrac * height + pinOffset : py + ph * 0.5;
          detailNodes.push(
            circleNode(pinX, pinY, Math.max(2, swBase * 0.95), {
              fill: isHeight ? grayHex(0.24) : cDark,
              'fill-opacity': isHeight ? '1' : '0.78',
            }),
          );
        }
      }
    } else if (style === 'tree-rings') {
      const cx = width * (0.5 + wRng.range(-0.05, 0.05));
      const cy = height * (0.5 + wRng.range(-0.05, 0.05));
      const maxR = minDim * 0.44;
      const ringCount = Math.round(clamp(lineCount * 0.45, 12, 42));
      const ringPtsCount = 30;
      const h2 = wRng.range(0, Math.PI * 2);
      const h3 = wRng.range(0, Math.PI * 2);
      const h5 = wRng.range(0, Math.PI * 2);

      const buildRing = (radius: number, growthFrac: number): Pt[] => {
        const pts: Pt[] = [];
        for (let i = 0; i < ringPtsCount; i++) {
          const theta = (i / ringPtsCount) * Math.PI * 2;
          const flute =
            (Math.sin(theta * 2 + h2) * 0.05 +
              Math.sin(theta * 3 + h3) * 0.04 +
              Math.sin(theta * 5 + h5) * 0.025) *
            (0.25 + growthFrac * 0.85) *
            (0.4 + irregularity * 1.2);
          const n = sampleField(
            cx + Math.cos(theta) * radius,
            cy + Math.sin(theta) * radius,
          );
          const r = radius * (1 + flute + n * 0.06 * (ampScaled / 24));
          pts.push({ x: cx + Math.cos(theta) * r, y: cy + Math.sin(theta) * r });
        }
        return pts;
      };

      if (woodTones) {
        const sapPts = buildRing(maxR * 0.97, 1.0);
        const heartPts = buildRing(maxR * 0.56, 0.56);
        baseNodes.push(
          pathNode(smoothPolylinePath(sapPts, true), {
            fill: isHeight ? grayHex(0.48) : c2,
            'fill-opacity': isHeight ? '1' : '0.28',
          }),
          pathNode(smoothPolylinePath(heartPts, true), {
            fill: isHeight ? grayHex(0.62) : c1,
            'fill-opacity': isHeight ? '1' : '0.26',
          }),
        );
      }

      for (let rIdx = 1; rIdx <= ringCount; rIdx++) {
        const frac = rIdx / ringCount;
        const radius = lerp(minDim * 0.025, maxR, Math.pow(frac, 0.94));
        const pts = buildRing(radius, frac);
        const isBark = rIdx >= ringCount - 1;
        const isHeavy = isBark || rIdx % 4 === 0;
        const weight = isBark
          ? swBase * 1.9
          : swBase * (isHeavy ? 1.15 + taper * 0.45 : 0.72);
        strokeNodes.push(
          pathNode(smoothPolylinePath(pts, true), {
            fill: 'none',
            stroke: isHeight
              ? grayHex(isBark ? 0.98 : 0.65 + frac * 0.25)
              : isBark
                ? cDark
                : isHeavy
                  ? c0
                  : c1,
            'stroke-width': fmt(weight),
            'stroke-opacity': isHeight ? '1' : fmt(isBark ? 0.92 : 0.55 + frac * 0.3),
          }),
        );
      }

      if (gougeMarks) {
        const checkCount = 4;
        for (let c = 0; c < checkCount; c++) {
          const angle =
            (c / checkCount) * Math.PI * 2 + wRng.range(-0.35, 0.35);
          const rStart = c % 2 === 0 ? minDim * 0.02 : maxR * 0.38;
          const rEnd = maxR * (c % 2 === 0 ? 0.72 : 0.95);
          const perpA = angle + Math.PI * 0.5;
          const halfCrack = swBase * 1.3;
          const p0 = {
            x: cx + Math.cos(angle) * rStart,
            y: cy + Math.sin(angle) * rStart,
          };
          const p1 = {
            x: cx + Math.cos(angle) * rEnd + Math.cos(perpA) * halfCrack,
            y: cy + Math.sin(angle) * rEnd + Math.sin(perpA) * halfCrack,
          };
          const p2 = {
            x: cx + Math.cos(angle) * rEnd - Math.cos(perpA) * halfCrack,
            y: cy + Math.sin(angle) * rEnd - Math.sin(perpA) * halfCrack,
          };
          accentNodes.push(
            pathNode(
              `M ${fmt(p0.x)} ${fmt(p0.y)} L ${fmt(p1.x)} ${fmt(p1.y)} L ${fmt(p2.x)} ${fmt(p2.y)} Z`,
              {
                fill: isHeight ? grayHex(0.14) : cDark,
                'fill-opacity': isHeight ? '1' : '0.82',
              },
            ),
          );
        }
      }
    } else if (style === 'bark') {
      const vertical = grainDirection === 'vertical';
      const spindleCount = Math.min(88, Math.max(24, Math.round(lineCount * 1.3)));
      const cols = Math.max(4, Math.round(Math.sqrt(spindleCount * 0.55)));
      const rows = Math.max(4, Math.ceil(spindleCount / cols));

      if (woodTones) {
        baseNodes.push(
          rectNode(0, 0, width, height, {
            fill: isHeight ? grayHex(0.32) : cDark,
            'fill-opacity': isHeight ? '1' : '0.16',
          }),
        );
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const u = (c + 0.5 + (r % 2 === 1 ? 0.35 : 0)) / cols;
          const v = (r + 0.5) / rows;
          const cx =
            (vertical ? u : v) * width +
            (tileable ? 0 : wRng.range(-12, 12) * irregularity);
          const cy =
            (vertical ? v : u) * height +
            (tileable ? 0 : wRng.range(-12, 12) * irregularity);
          const len =
            ((vertical ? height / rows : width / cols) * 1.35) *
            wRng.range(0.72, 1.15);
          const halfThick = swBase * (1.1 + taper * 1.65) * wRng.range(0.75, 1.2);
          const n = sampleField(cx, cy);
          const ang =
            (vertical ? Math.PI * 0.5 : 0) + n * 0.28 * (ampScaled / 24);
          const dx = Math.cos(ang);
          const dy = Math.sin(ang);
          const nx = -dy;
          const ny = dx;

          const start = { x: cx - dx * len * 0.5, y: cy - dy * len * 0.5 };
          const end = { x: cx + dx * len * 0.5, y: cy + dy * len * 0.5 };
          const cTop = { x: cx + nx * halfThick, y: cy + ny * halfThick };
          const cBot = { x: cx - nx * halfThick, y: cy - ny * halfThick };

          const d = `M ${fmt(start.x)} ${fmt(start.y)} Q ${fmt(cTop.x)} ${fmt(cTop.y)} ${fmt(end.x)} ${fmt(end.y)} Q ${fmt(cBot.x)} ${fmt(cBot.y)} ${fmt(start.x)} ${fmt(start.y)} Z`;
          const isHighlight = (r + c) % 3 === 0;
          strokeNodes.push(
            pathNode(d, {
              fill: isHeight
                ? grayHex(isHighlight ? 0.92 : 0.7)
                : isHighlight
                  ? c1
                  : c0,
              'fill-opacity': isHeight ? '1' : fmt(0.75 + (c % 2) * 0.16),
              stroke: isHeight ? grayHex(0.24) : cDark,
              'stroke-width': fmt(Math.max(0.7, swBase * 0.35)),
              'stroke-opacity': isHeight ? '1' : '0.45',
            }),
          );
        }
      }

      if (gougeMarks) {
        const sliverCount = 18;
        for (let s = 0; s < sliverCount; s++) {
          const sx = wRng.range(0.05, 0.95) * width;
          const sy = wRng.range(0.05, 0.95) * height;
          const sl = wRng.range(16, 36) * scaleFactor;
          const d = vertical
            ? `M ${fmt(sx)} ${fmt(sy)} L ${fmt(sx + wRng.range(-4, 4))} ${fmt(sy + sl)}`
            : `M ${fmt(sx)} ${fmt(sy)} L ${fmt(sx + sl)} ${fmt(sy + wRng.range(-4, 4))}`;
          detailNodes.push(
            pathNode(d, {
              fill: 'none',
              stroke: isHeight ? grayHex(0.18) : cDark,
              'stroke-width': fmt(Math.max(0.9, swBase * 0.5)),
              'stroke-linecap': 'round',
              'stroke-opacity': isHeight ? '1' : '0.6',
            }),
          );
        }
      }
    } else if (style === 'radial-sunburst' && !tileable) {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(width, height) * 0.52;
      const minR = minDim * 0.09;
      for (let i = 0; i < lineCount; i++) {
        const baseA =
          (i / lineCount) * Math.PI * 2 +
          wRng.range(-0.02, 0.02) * irregularity;
        const pts: Pt[] = [];
        for (let s = 0; s <= 12; s++) {
          const u = s / 12;
          const r = lerp(minR, maxR, u);
          const n = sampleField(
            cx + Math.cos(baseA) * r,
            cy + Math.sin(baseA) * r,
          );
          const a = baseA + n * 0.06 * (ampScaled / 24);
          pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
        }
        const weight =
          swBase * lerp(1 - taper * 0.45, 1 + taper * 0.45, (i % 3) / 2);
        const target = i % 3 === 0 ? strokeNodes : baseNodes;
        target.push(
          pathNode(smoothPolylinePath(pts, false), {
            fill: 'none',
            stroke: isHeight
              ? grayHex(0.55 + (i % 3) * 0.18)
              : i % 4 === 0
                ? c1
                : c0,
            'stroke-width': fmt(weight),
            'stroke-linecap': 'round',
            'stroke-opacity': isHeight ? '1' : fmt(0.75 + (i % 2) * 0.15),
          }),
        );
      }
    } else if (style === 'cross-etch') {
      const halfCount = Math.min(68, Math.max(14, Math.round(lineCount * 0.5)));
      const emitPass = (vertical: boolean, target: SvgNode[], col: string) => {
        for (let i = 0; i < halfCount; i++) {
          const u = (i + 0.5) / halfCount;
          const jitter = tileable
            ? 0
            : wRng.range(-0.3, 0.3) * irregularity * (1 / halfCount);
          const pts: Pt[] = [];
          for (let s = 0; s <= sampleSteps; s++) {
            const v = s / sampleSteps;
            const x = vertical ? (u + jitter) * width : v * width;
            const y = vertical ? v * height : (u + jitter) * height;
            const disp = sampleField(x, y) * ampScaled * 0.65;
            pts.push(vertical ? { x: x + disp, y } : { x, y: y + disp });
          }
          const weight =
            swBase *
            lerp(1 - taper * 0.35, 1 + taper * 0.35, Math.sin(u * Math.PI));
          target.push(
            pathNode(smoothPolylinePath(pts, false), {
              fill: 'none',
              stroke: col,
              'stroke-width': fmt(weight),
              'stroke-linecap': tileable ? 'butt' : 'round',
              'stroke-opacity': isHeight ? '1' : '0.82',
            }),
          );
        }
      };
      emitPass(false, baseNodes, isHeight ? grayHex(0.75) : c0);
      emitPass(true, strokeNodes, isHeight ? grayHex(0.92) : c1);
    } else {
      // 'flow-hatch' or 'contour-cut'
      const isContour = style === 'contour-cut';
      const vertical = grainDirection === 'vertical';
      const knots =
        !isContour && knotsCount > 0
          ? makeKnots(knotsCount, 0, 0, width, height, vertical)
          : [];
      for (let i = 0; i < lineCount; i++) {
        const u = (i + 0.5) / lineCount;
        const spanPerp = vertical ? width : height;
        const spanAlong = vertical ? height : width;
        const jitter = tileable
          ? 0
          : wRng.range(-0.35, 0.35) * irregularity * (spanPerp / lineCount);
        const basePerp = u * spanPerp + jitter;
        const pts: Pt[] = [];
        for (let s = 0; s <= sampleSteps; s++) {
          const t = s / sampleSteps;
          const along = t * spanAlong;
          const n = sampleField(
            vertical ? basePerp : along,
            vertical ? along : basePerp,
          );
          const ridge = isContour ? Math.sin(n * Math.PI * 1.4) : n;
          let defl = 0;
          for (const k of knots) {
            const dAlong = (vertical ? along - k.y : along - k.x);
            const dPerp = (vertical ? basePerp - k.x : basePerp - k.y);
            const env = Math.exp(
              -(dAlong * dAlong) / (2 * k.rx * k.rx * 3.8) -
                (dPerp * dPerp) / (2 * k.ry * k.ry * 2.2),
            );
            defl += Math.tanh(dPerp / Math.max(4, k.ry * 0.35)) * k.ry * 1.2 * env;
          }
          const disp = ridge * ampScaled + defl;
          pts.push(
            vertical ? { x: basePerp + disp, y: along } : { x: along, y: basePerp + disp },
          );
        }
        const weight =
          swBase *
          lerp(
            1 - taper * 0.45,
            1 + taper * 0.45,
            0.5 + 0.5 * Math.sin(u * Math.PI * 2),
          );
        const target = i % 3 === 1 ? strokeNodes : baseNodes;
        target.push(
          pathNode(smoothPolylinePath(pts, false), {
            fill: 'none',
            stroke: isHeight
              ? grayHex(0.55 + (i % 3) * 0.18)
              : i % 5 === 0
                ? c1
                : c0,
            'stroke-width': fmt(weight),
            'stroke-linecap': tileable ? 'butt' : 'round',
            'stroke-opacity': isHeight ? '1' : fmt(0.76 + (i % 3) * 0.08),
          }),
        );
      }
    }

    const layers: SvgNode[] = [
      ...(isHeight
        ? [layerGroup('backdrop', [rectNode(0, 0, width, height, { fill: '#000000' })])]
        : []),
      ...(baseNodes.length > 0 ? [layerGroup('base', baseNodes)] : []),
      ...(strokeNodes.length > 0 ? [layerGroup('stroke', strokeNodes)] : []),
      ...(accentNodes.length > 0 ? [layerGroup('accent', accentNodes)] : []),
      ...(detailNodes.length > 0 ? [layerGroup('detail', detailNodes)] : []),
    ];

    let rootNodes: SvgNode[] = layers;
    if (tileable) {
      const clipId = `${idPrefix}-woodcut-clip`;
      defs.push(el('clipPath', { id: clipId }, [rectNode(0, 0, width, height)]));
      rootNodes = [group({ 'clip-path': `url(#${clipId})` }, layers)];
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: rootNodes,
      meta: {
        generatorId: 'woodcut',
        seed: ctx.seed,
        disableShadow: true,
        ...(tileable ? { tileUnit: { width, height } } : {}),
      },
    };
  },
};
