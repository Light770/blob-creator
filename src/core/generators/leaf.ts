import { adjustOklch } from '../color/oklch';
import { clamp, fmt, lerp } from '../format';
import {
  closedCatmullRomPath,
  fitPointSetsToCanvas,
  openCatmullRomPath,
  rotatePt,
} from '../geometry';
import type { Pt } from '../geometry';
import { circleNode, el, group, layerGroup, pathNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export type LeafSilhouette = 'lanceolate' | 'eucalyptus' | 'ginkgo' | 'heart' | 'serrated';
export type BlossomStyle = 'none' | 'berries' | 'buds' | 'flowers' | 'cosmos';

export interface LeafParams extends Record<string, unknown> {
  style: 'sprig' | 'fern' | 'monstera' | 'cluster' | 'wreath' | 'rosette' | 'border';
  leafShape: LeafSilhouette;
  stems: number;
  leaves: number;
  arrangement: 'alternate' | 'opposite' | 'whorled';
  blossoms: BlossomStyle;
  stemLength: number;
  curvature: number;
  leafWidth: number;
  veins: boolean;
  fillMode: 'gradient' | 'solid' | 'duotone' | 'outline';
  strokeWidth: number;
  rotation: number;
  scale: number;
}

/** Builds a botanical leaf silhouette oriented along +X from (0,0) to (len,0). */
function buildLeafOutline(
  len: number,
  halfW: number,
  asymmetry: number,
  shape: LeafSilhouette,
): Pt[] {
  if (shape === 'eucalyptus') {
    // Rounded silver-dollar eucalyptus coin leaf
    const r = Math.max(halfW * 1.05, len * 0.42);
    const cx = len * 0.52;
    const pts: Pt[] = [];
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI;
      const rx = len * 0.48;
      const ry = r * (0.94 + asymmetry * 0.5);
      pts.push({ x: cx + Math.cos(a) * rx, y: Math.sin(a) * ry });
    }
    return pts;
  }

  if (shape === 'ginkgo') {
    // Sculptural fan-shaped bilobed ginkgo leaf
    const w = Math.max(halfW * 1.45, len * 0.62);
    return [
      { x: 0, y: 0 },
      { x: len * 0.32, y: -w * 0.34 },
      { x: len * 0.72, y: -w * 0.96 },
      { x: len * 0.96, y: -w * 0.68 },
      { x: len * 1.02, y: -w * 0.24 },
      { x: len * 0.78, y: 0 }, // central cleft notch
      { x: len * 1.02, y: w * 0.24 },
      { x: len * 0.96, y: w * 0.68 },
      { x: len * 0.72, y: w * 0.96 },
      { x: len * 0.32, y: w * 0.34 },
    ];
  }

  if (shape === 'heart') {
    // Cordate heart leaf
    const w = halfW * 1.25;
    return [
      { x: len * 0.08, y: 0 },
      { x: -len * 0.06, y: -w * 0.62 },
      { x: len * 0.22, y: -w * 1.02 },
      { x: len * 0.62, y: -w * 0.78 },
      { x: len, y: 0 },
      { x: len * 0.62, y: w * 0.78 },
      { x: len * 0.22, y: w * 1.02 },
      { x: -len * 0.06, y: w * 0.62 },
    ];
  }

  if (shape === 'serrated') {
    // Herbarium sawtooth leaf
    const upper: Pt[] = [{ x: 0, y: 0 }];
    const lower: Pt[] = [];
    const teeth = 5;
    for (let i = 1; i <= teeth; i++) {
      const t = i / (teeth + 1);
      const env = Math.sin(t * Math.PI);
      const yPeak = halfW * env * 1.05;
      const yValley = halfW * env * 0.76;
      upper.push({ x: len * (t - 0.04), y: -yValley });
      upper.push({ x: len * t, y: -yPeak });
      lower.unshift({ x: len * (t - 0.04), y: yValley });
      lower.unshift({ x: len * t, y: yPeak });
    }
    return [...upper, { x: len, y: 0 }, ...lower];
  }

  // Default: 'lanceolate' tapered organic leaf
  return [
    { x: 0, y: 0 },
    { x: len * 0.24, y: -halfW * (0.72 + asymmetry) },
    { x: len * 0.56, y: -halfW * (1.0 + asymmetry * 0.4) },
    { x: len * 0.84, y: -halfW * 0.48 },
    { x: len, y: 0 },
    { x: len * 0.84, y: halfW * 0.48 },
    { x: len * 0.56, y: halfW * (1.0 - asymmetry * 0.4) },
    { x: len * 0.24, y: halfW * (0.72 - asymmetry) },
  ];
}

/** Builds a lush cordate Monstera deliciosa heart silhouette along +X. */
function buildMonsteraHeart(len: number, halfW: number, asym: number): Pt[] {
  const upper: Pt[] = [
    { x: len * 0.12, y: 0 },
    { x: -len * 0.04, y: -halfW * (0.44 + asym * 0.3) },
    { x: len * 0.06, y: -halfW * (0.86 + asym * 0.4) },
    { x: len * 0.28, y: -halfW * (1.04 + asym * 0.2) },
    { x: len * 0.56, y: -halfW * 0.96 },
    { x: len * 0.78, y: -halfW * 0.66 },
    { x: len * 0.92, y: -halfW * 0.28 },
  ];
  const lower: Pt[] = [
    { x: len * 0.92, y: halfW * 0.28 },
    { x: len * 0.78, y: halfW * 0.66 },
    { x: len * 0.56, y: halfW * 0.96 },
    { x: len * 0.28, y: halfW * (1.04 - asym * 0.2) },
    { x: len * 0.06, y: halfW * (0.86 - asym * 0.4) },
    { x: -len * 0.04, y: halfW * (0.44 - asym * 0.3) },
  ];
  return [...upper, { x: len, y: 0 }, ...lower];
}

/** Builds a sweeping curved fenestration slit cutout from near the midrib past the outer leaf edge. */
function buildMonsteraSlit(
  t: number,
  side: -1 | 1,
  len: number,
  halfW: number,
  slitW: number,
): Pt[] {
  // Curve sweeps gently forward (+X) as it moves outward (side * +Y)
  const x0 = len * t;
  const y0 = side * halfW * 0.26;
  const x1 = len * (t + 0.08);
  const y1 = side * halfW * 0.72;
  const x2 = len * (t + 0.13);
  const y2 = side * halfW * 1.12;
  const rInner = slitW * 0.44;
  const rMid = slitW * 0.62;
  const rOuter = slitW * 0.95;

  return [
    { x: x0 - rInner, y: y0 },
    { x: x0, y: y0 - side * rInner * 0.7 },
    { x: x0 + rInner, y: y0 },
    { x: x1 + rMid, y: y1 },
    { x: x2 + rOuter, y: y2 },
    { x: x2 - rOuter, y: y2 },
    { x: x1 - rMid, y: y1 },
  ];
}

/** Builds an angled organic oval fenestration hole inside a Monstera lobe. */
function buildMonsteraHole(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
): Pt[] {
  const pts: Pt[] = [];
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const lx = Math.cos(a) * rx;
    const ly = Math.sin(a) * ry;
    pts.push({
      x: cx + lx * cos - ly * sin,
      y: cy + lx * sin + ly * cos,
    });
  }
  return pts;
}

function transformLeaf(
  pts: Pt[],
  originX: number,
  originY: number,
  angleRad: number,
): Pt[] {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  return pts.map((p) => ({
    x: originX + p.x * cos - p.y * sin,
    y: originY + p.x * sin + p.y * cos,
  }));
}

export const leafGenerator: ElementGenerator<LeafParams> = {
  id: 'leaf',
  name: 'Botanical Leaves',
  shortName: 'Botanical',
  description:
    'Multi-stem eucalyptus sprigs, ginkgo & heart-leaf bouquets, fenestrated monstera leaves, and floral botanical compositions with optional blossoms and vein linework.',
  category: 'botanical',
  defaultSize: { width: 600, height: 600 },
  defaultContext: 'element',
  defaultTransparentBg: true,
  defaults: {
    style: 'sprig',
    leafShape: 'lanceolate',
    stems: 1,
    leaves: 7,
    arrangement: 'alternate',
    blossoms: 'none',
    stemLength: 1.0,
    curvature: 0.35,
    leafWidth: 0.42,
    veins: true,
    fillMode: 'gradient',
    strokeWidth: 1.6,
    rotation: 0,
    scale: 0.88,
  },
  controls: [
    {
      key: 'style',
      label: 'Botanical Form',
      description: 'Structural arrangement: sprig, fern, monstera, bouquet, wreath, rosette, or garland border.',
      type: 'select',
      options: [
        { value: 'sprig', label: 'Botanical Sprig' },
        { value: 'fern', label: 'Fern Frond' },
        { value: 'monstera', label: 'Monstera Leaf' },
        { value: 'cluster', label: 'Foliage Bouquet' },
        { value: 'wreath', label: 'Laurel Wreath' },
        { value: 'rosette', label: 'Botanical Rosette' },
        { value: 'border', label: 'Garland Border' },
      ],
      group: 'shape',
    },
    {
      key: 'leafShape',
      label: 'Leaf Silhouette',
      type: 'select',
      options: [
        { value: 'lanceolate', label: 'Olive / Tapered' },
        { value: 'eucalyptus', label: 'Eucalyptus Coin' },
        { value: 'ginkgo', label: 'Ginkgo Fan' },
        { value: 'heart', label: 'Cordate Heart' },
        { value: 'serrated', label: 'Serrated Herbarium' },
      ],
      group: 'shape',
      when: (p) => p.style !== 'monstera',
    },
    {
      key: 'stems',
      label: 'Stem Count',
      type: 'slider',
      min: 1,
      max: 5,
      step: 1,
      group: 'shape',
      when: (p) => p.style === 'sprig' || p.style === 'fern',
    },
    {
      key: 'leaves',
      label: 'Leaf Count',
      type: 'slider',
      min: 3,
      max: 16,
      step: 1,
      group: 'shape',
      when: (p) => p.style !== 'monstera',
    },
    {
      key: 'arrangement',
      label: 'Leaf Placement',
      type: 'select',
      options: [
        { value: 'alternate', label: 'Alternating' },
        { value: 'opposite', label: 'Paired Opposite' },
        { value: 'whorled', label: 'Whorled Clusters' },
      ],
      group: 'shape',
      when: (p) => p.style === 'sprig' || p.style === 'fern',
    },
    {
      key: 'blossoms',
      label: 'Flowers & Berries',
      type: 'select',
      options: [
        { value: 'none', label: 'Foliage Only' },
        { value: 'berries', label: 'Berry Clusters' },
        { value: 'buds', label: 'Botanical Buds' },
        { value: 'flowers', label: '5-Petal Blossoms' },
        { value: 'cosmos', label: '8-Petal Cosmos' },
      ],
      group: 'style',
      when: (p) => p.style !== 'monstera',
    },
    {
      key: 'stemLength',
      label: 'Stem Length',
      type: 'slider',
      min: 0.2,
      max: 1.8,
      step: 0.1,
      group: 'shape',
    },
    {
      key: 'curvature',
      label: 'Stem Arch',
      type: 'slider',
      min: 0,
      max: 0.85,
      step: 0.05,
      group: 'shape',
      when: (p) => p.style === 'sprig' || p.style === 'fern',
    },
    {
      key: 'leafWidth',
      label: 'Leaf Fullness',
      type: 'slider',
      min: 0.24,
      max: 0.68,
      step: 0.04,
      group: 'shape',
    },
    {
      key: 'fillMode',
      label: 'Surface Style',
      type: 'select',
      options: [
        { value: 'gradient', label: 'Soft Gradient' },
        { value: 'solid', label: 'Tonal Solid' },
        { value: 'duotone', label: 'Duotone Ink' },
        { value: 'outline', label: 'Botanical Line' },
      ],
      group: 'style',
    },
    {
      key: 'strokeWidth',
      label: 'Ink Weight',
      type: 'slider',
      min: 0.8,
      max: 3.2,
      step: 0.2,
      unit: 'px',
      group: 'style',
      when: (p) => p.fillMode === 'outline' || p.fillMode === 'duotone',
    },
    {
      key: 'veins',
      label: 'Vein Linework',
      type: 'toggle',
      group: 'style',
    },
    {
      key: 'rotation',
      label: 'Rotation',
      type: 'slider',
      min: -90,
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
      id: 'leaf-sage-sprig',
      name: 'Eucalyptus Trio',
      theme: 'light',
      seed: 'eucalyptus-04',
      paletteId: 'botanical-sage',
      params: {
        style: 'sprig',
        leafShape: 'eucalyptus',
        stems: 3,
        leaves: 7,
        arrangement: 'opposite',
        blossoms: 'berries',
        curvature: 0.35,
        leafWidth: 0.46,
        veins: true,
        fillMode: 'gradient',
        rotation: 8,
        scale: 0.88,
      },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'leaf-editorial-fern',
      name: 'Editorial Fern',
      theme: 'light',
      seed: 'fern-press-18',
      paletteId: 'editorial-paper',
      params: {
        style: 'fern',
        leafShape: 'serrated',
        stems: 2,
        leaves: 10,
        arrangement: 'opposite',
        blossoms: 'none',
        curvature: 0.45,
        leafWidth: 0.34,
        veins: true,
        fillMode: 'outline',
        strokeWidth: 1.4,
        rotation: -10,
        scale: 0.88,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'leaf-terracotta-bouquet',
      name: 'Ginkgo Bouquet',
      theme: 'light',
      seed: 'autumn-stem-22',
      paletteId: 'warm-terracotta',
      params: {
        style: 'cluster',
        leafShape: 'ginkgo',
        leaves: 6,
        blossoms: 'buds',
        leafWidth: 0.48,
        veins: true,
        fillMode: 'duotone',
        strokeWidth: 1.6,
        rotation: 0,
        scale: 0.88,
      },
      polish: { grain: 0.02, shadow: true, transparentBg: true },
    },
    {
      id: 'leaf-emerald-monstera',
      name: 'Split Monstera',
      theme: 'dark',
      seed: 'canopy-09',
      paletteId: 'obsidian-emerald',
      params: {
        style: 'monstera',
        leafWidth: 0.56,
        veins: true,
        fillMode: 'gradient',
        rotation: -15,
        scale: 0.86,
      },
      polish: { grain: 0.03, shadow: false, transparentBg: true },
    },
    {
      id: 'leaf-coral-bloom',
      name: 'Floral Sprig',
      theme: 'both',
      seed: 'flora-71',
      paletteId: 'sunset-coral',
      params: {
        style: 'sprig',
        leafShape: 'heart',
        stems: 3,
        leaves: 6,
        arrangement: 'alternate',
        blossoms: 'flowers',
        curvature: 0.4,
        leafWidth: 0.48,
        veins: false,
        fillMode: 'gradient',
        rotation: 5,
        scale: 0.9,
      },
      polish: { grain: 0.02, shadow: true, transparentBg: true },
    },
    {
      id: 'leaf-laurel-wreath',
      name: 'Laurel Wreath',
      theme: 'light',
      seed: 'laurel-ring-29',
      paletteId: 'atelier-linen',
      params: {
        style: 'wreath',
        leafShape: 'lanceolate',
        leaves: 12,
        blossoms: 'berries',
        leafWidth: 0.42,
        veins: true,
        fillMode: 'duotone',
        scale: 0.88,
      },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'leaf-botanical-rosette',
      name: 'Botanical Rosette',
      theme: 'both',
      seed: 'rosette-bloom-17',
      paletteId: 'botanical-sage',
      params: {
        style: 'rosette',
        leafShape: 'ginkgo',
        stems: 2,
        leaves: 10,
        blossoms: 'cosmos',
        leafWidth: 0.46,
        veins: true,
        fillMode: 'gradient',
        scale: 0.88,
      },
      polish: { grain: 0.02, shadow: true, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const style = ctx.params.style;
    const leafShape = ctx.params.leafShape;
    const stems = Math.round(clamp(ctx.params.stems, 1, 5));
    const leaves = Math.round(clamp(ctx.params.leaves, 3, 16));
    const arrangement = ctx.params.arrangement;
    const blossoms = ctx.params.blossoms;
    const stemLength = clamp(ctx.params.stemLength, 0.2, 1.8);
    const curvature = clamp(ctx.params.curvature, 0, 0.85);
    const leafWidth = clamp(ctx.params.leafWidth, 0.24, 0.68);
    const veins = Boolean(ctx.params.veins);
    const fillMode = ctx.params.fillMode;
    const strokeW = clamp(ctx.params.strokeWidth, 0.8, 3.2);
    const rotation = clamp(ctx.params.rotation, -90, 90);
    const scale = clamp(ctx.params.scale, 0.65, 1.0);

    const bRng = rng.fork('botanical');
    const c0 = palette.colors[0] ?? '#2f6f4e';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.14, h: 18 });
    const c2 = palette.colors[2] ?? adjustOklch(c0, { l: -0.1, h: -16 });
    const c3 = palette.colors[3] ?? adjustOklch(c1, { l: 0.12, h: 55 });

    interface RawShape {
      kind: 'leaf' | 'stem' | 'vein' | 'petal' | 'center' | 'berry' | 'cutout';
      pts: Pt[];
      colorIdx: number;
      opacity: number;
    }

    const shapes: RawShape[] = [];
    const dir = bRng.chance(0.5) ? 1 : -1;

    const addBlossom = (center: Pt, angle: number, size: number, colIdx: number) => {
      if (blossoms === 'none') return;
      if (blossoms === 'berries') {
        for (let b = 0; b < 3; b++) {
          const a = angle + (b - 1) * 0.72 + bRng.range(-0.15, 0.15);
          const dist = size * (0.45 + b * 0.18);
          const bx = center.x + Math.cos(a) * dist;
          const by = center.y + Math.sin(a) * dist;
          const r = size * 0.28;
          shapes.push({
            kind: 'berry',
            pts: [
              { x: bx - r, y: by },
              { x: bx, y: by - r },
              { x: bx + r, y: by },
              { x: bx, y: by + r },
            ],
            colorIdx: 3,
            opacity: 0.94,
          });
        }
        return;
      }

      if (blossoms === 'buds') {
        const budPts = transformLeaf(
          buildLeafOutline(size * 1.1, size * 0.42, 0, 'lanceolate'),
          center.x,
          center.y,
          angle,
        );
        shapes.push({ kind: 'petal', pts: budPts, colorIdx: 3, opacity: 0.95 });
        return;
      }

      // 'flowers' (5 petals) or 'cosmos' (8 petals)
      const petalCount = blossoms === 'cosmos' ? 8 : 5;
      const petalLen = size * (blossoms === 'cosmos' ? 1.05 : 0.92);
      const petalW = petalLen * (blossoms === 'cosmos' ? 0.3 : 0.44);
      for (let p = 0; p < petalCount; p++) {
        const a = angle + (p / petalCount) * Math.PI * 2;
        const pts = transformLeaf(
          buildLeafOutline(petalLen, petalW, 0, 'lanceolate'),
          center.x,
          center.y,
          a,
        );
        shapes.push({ kind: 'petal', pts, colorIdx: colIdx, opacity: 0.92 });
      }
      const cr = size * 0.28;
      shapes.push({
        kind: 'center',
        pts: [
          { x: center.x - cr, y: center.y },
          { x: center.x, y: center.y - cr },
          { x: center.x + cr, y: center.y },
          { x: center.x, y: center.y + cr },
        ],
        colorIdx: 2,
        opacity: 0.96,
      });
    };

    if (style === 'monstera') {
      const len = 220;
      const halfW = len * leafWidth * 0.76;
      const asym = bRng.range(-0.08, 0.08);
      const raw = buildMonsteraHeart(len, halfW, asym);
      const leafPts = transformLeaf(raw, 0, len * 0.5, -Math.PI * 0.5);
      shapes.push({ kind: 'leaf', pts: leafPts, colorIdx: 0, opacity: 0.96 });

      // Staggered sweeping lateral fenestration slits on both sides
      const leftSlots = [0.22, 0.47, 0.7];
      const rightSlots = [0.27, 0.52, 0.74];
      const slitW = Math.max(9, halfW * 0.13);

      leftSlots.forEach((baseT, idx) => {
        const t = baseT + bRng.range(-0.025, 0.025);
        const slit = buildMonsteraSlit(t, -1, len, halfW, slitW * (1 - idx * 0.12));
        shapes.push({
          kind: 'cutout',
          pts: transformLeaf(slit, 0, len * 0.5, -Math.PI * 0.5),
          colorIdx: 0,
          opacity: 1,
        });
      });

      rightSlots.forEach((baseT, idx) => {
        const t = baseT + bRng.range(-0.025, 0.025);
        const slit = buildMonsteraSlit(t, 1, len, halfW, slitW * (1 - idx * 0.12));
        shapes.push({
          kind: 'cutout',
          pts: transformLeaf(slit, 0, len * 0.5, -Math.PI * 0.5),
          colorIdx: 0,
          opacity: 1,
        });
      });

      // Signature inner oval fenestration perforations near the midrib
      const holes: { t: number; side: -1 | 1; rx: number; ry: number }[] = [
        { t: 0.36 + bRng.range(-0.02, 0.02), side: -1, rx: 14, ry: 6.2 },
        { t: 0.6 + bRng.range(-0.02, 0.02), side: -1, rx: 11, ry: 5.0 },
        { t: 0.4 + bRng.range(-0.02, 0.02), side: 1, rx: 14, ry: 6.2 },
        { t: 0.64 + bRng.range(-0.02, 0.02), side: 1, rx: 10.5, ry: 4.8 },
      ];
      for (const h of holes) {
        const localHole = buildMonsteraHole(
          len * h.t,
          h.side * halfW * 0.34,
          h.rx,
          h.ry,
          h.side * 0.42,
        );
        shapes.push({
          kind: 'cutout',
          pts: transformLeaf(localHole, 0, len * 0.5, -Math.PI * 0.5),
          colorIdx: 0,
          opacity: 1,
        });
      }

      // Petiole stem extending cleanly below the cordate base (scaled by stemLength)
      const tailLen = 68 * stemLength;
      const stemPts: Pt[] = [
        { x: dir * (14 + tailLen * 0.18), y: len * 0.5 + tailLen },
        { x: dir * (4 + tailLen * 0.06), y: len * 0.5 + tailLen * 0.45 },
        { x: 0, y: len * 0.42 },
        { x: -dir * 2.5, y: 0 },
        { x: 0, y: -len * 0.44 },
      ];
      shapes.push({ kind: 'stem', pts: stemPts, colorIdx: 2, opacity: 0.88 });

      // Lobe veins placed cleanly between the fenestration slits
      if (veins) {
        const veinTs = [0.14, 0.37, 0.61, 0.82];
        for (const t of veinTs) {
          const sy = lerp(len * 0.5, -len * 0.5, t);
          const span = Math.sin(t * Math.PI) * halfW * 0.8;
          for (const side of [-1, 1]) {
            shapes.push({
              kind: 'vein',
              pts: [
                { x: 0, y: sy },
                { x: side * span * 0.48, y: sy - span * 0.14 },
                { x: side * span * 0.92, y: sy - span * 0.34 },
              ],
              colorIdx: 1,
              opacity: 0.5,
            });
          }
        }
      }
    } else if (style === 'cluster') {
      const fanSpan = Math.PI * 0.92;
      const baseOrigin: Pt = { x: 0, y: 100 };
      const stalkDrop = 54 * stemLength;
      shapes.push({
        kind: 'stem',
        pts: [
          { x: dir * stalkDrop * 0.14, y: baseOrigin.y + stalkDrop },
          { x: dir * stalkDrop * 0.04, y: baseOrigin.y + stalkDrop * 0.5 },
          baseOrigin,
        ],
        colorIdx: 2,
        opacity: 0.82,
      });
      for (let i = 0; i < leaves; i++) {
        const u = leaves === 1 ? 0.5 : i / (leaves - 1);
        const angle = -Math.PI * 0.5 + (u - 0.5) * fanSpan + bRng.range(-0.08, 0.08);
        const len = 115 + Math.sin(u * Math.PI) * 55 + bRng.range(-12, 14);
        const halfW = len * leafWidth * 0.54;
        const offsetDist = bRng.range(12, 28);
        const ox = baseOrigin.x + Math.cos(angle) * offsetDist;
        const oy = baseOrigin.y + Math.sin(angle) * offsetDist;

        const leafPts = transformLeaf(
          buildLeafOutline(len, halfW, bRng.range(-0.08, 0.08), leafShape),
          ox,
          oy,
          angle,
        );
        shapes.push({
          kind: 'leaf',
          pts: leafPts,
          colorIdx: i % 3,
          opacity: 0.78 + (i % 2) * 0.16,
        });

        shapes.push({
          kind: 'stem',
          pts: [
            baseOrigin,
            { x: (baseOrigin.x + ox) * 0.5, y: (baseOrigin.y + oy) * 0.5 },
            { x: ox + Math.cos(angle) * len * 0.74, y: oy + Math.sin(angle) * len * 0.74 },
          ],
          colorIdx: 2,
          opacity: veins ? 0.45 : 0.25,
        });

        if (blossoms !== 'none' && i % 2 === 1) {
          addBlossom(
            { x: ox + Math.cos(angle) * (len + 8), y: oy + Math.sin(angle) * (len + 8) },
            angle,
            24,
            3,
          );
        }
      }
    } else if (style === 'wreath') {
      const radius = 132;
      for (const side of [-1, 1]) {
        const arcPts: Pt[] = [];
        const arcSteps = 18;
        const startA = Math.PI * 0.56;
        const endA = Math.PI * 1.42;
        for (let i = 0; i <= arcSteps; i++) {
          const u = i / arcSteps;
          const a = Math.PI * 0.5 + side * (u * (endA - startA) + 0.14);
          arcPts.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius });
        }
        shapes.push({
          kind: 'stem',
          pts: arcPts,
          colorIdx: 2,
          opacity: 0.84,
        });

        const perSide = Math.max(4, Math.round(leaves * 0.85));
        for (let i = 0; i < perSide; i++) {
          const u = (i + 0.5) / perSide;
          const a = Math.PI * 0.5 + side * (u * (endA - startA) + 0.14);
          const pt = { x: Math.cos(a) * radius, y: Math.sin(a) * radius };
          const tangent = a + side * Math.PI * 0.5;
          const env = 0.72 + Math.sin(u * Math.PI) * 0.36;
          const leafLen = 46 * env;
          const halfW = leafLen * leafWidth * 0.54;
          for (const lr of [-1, 1]) {
            const leafAngle = tangent + lr * 0.62 + bRng.range(-0.08, 0.08);
            shapes.push({
              kind: 'leaf',
              pts: transformLeaf(
                buildLeafOutline(leafLen, halfW, bRng.range(-0.05, 0.05), leafShape),
                pt.x,
                pt.y,
                leafAngle,
              ),
              colorIdx: (i + (lr > 0 ? 1 : 0)) % 3,
              opacity: 0.86,
            });
            if (veins) {
              shapes.push({
                kind: 'vein',
                pts: [
                  pt,
                  {
                    x: pt.x + Math.cos(leafAngle) * leafLen * 0.68,
                    y: pt.y + Math.sin(leafAngle) * leafLen * 0.68,
                  },
                ],
                colorIdx: 2,
                opacity: 0.4,
              });
            }
          }
          if (blossoms !== 'none' && i % 3 === 1) {
            addBlossom(pt, tangent + side * 0.3, 18, 3);
          }
        }
      }
    } else if (style === 'rosette') {
      const rings = stems >= 2 ? 2 : 1;
      for (let rIdx = 0; rIdx < rings; rIdx++) {
        const ringCount = rIdx === 0 ? leaves : Math.max(4, Math.round(leaves * 0.65));
        const len = (rIdx === 0 ? 132 : 84) * (0.75 + stemLength * 0.25);
        const halfW = len * leafWidth * 0.56;
        const phase = rIdx * (Math.PI / ringCount);
        for (let i = 0; i < ringCount; i++) {
          const angle = (i / ringCount) * Math.PI * 2 + phase + bRng.range(-0.04, 0.04);
          const ox = Math.cos(angle) * (rIdx === 0 ? 18 : 10);
          const oy = Math.sin(angle) * (rIdx === 0 ? 18 : 10);
          shapes.push({
            kind: 'leaf',
            pts: transformLeaf(
              buildLeafOutline(len, halfW, bRng.range(-0.04, 0.04), leafShape),
              ox,
              oy,
              angle,
            ),
            colorIdx: (i + rIdx) % 3,
            opacity: rIdx === 0 ? 0.85 : 0.94,
          });
          if (veins) {
            shapes.push({
              kind: 'vein',
              pts: [
                { x: ox, y: oy },
                { x: ox + Math.cos(angle) * len * 0.72, y: oy + Math.sin(angle) * len * 0.72 },
              ],
              colorIdx: 2,
              opacity: 0.42,
            });
          }
        }
      }
      if (blossoms !== 'none') {
        addBlossom({ x: 0, y: 0 }, 0, 32, 3);
      }
    } else if (style === 'border') {
      const span = 185 * (0.7 + stemLength * 0.3);
      const waveAmp = curvature * 42;
      const stemPts: Pt[] = [];
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        const x = lerp(-span, span, u);
        const y = Math.sin(u * Math.PI * 2) * waveAmp;
        stemPts.push({ x, y });
      }
      shapes.push({ kind: 'stem', pts: stemPts, colorIdx: 2, opacity: 0.85 });

      for (let i = 0; i < leaves; i++) {
        const u = (i + 0.5) / leaves;
        const x = lerp(-span * 0.92, span * 0.92, u);
        const y = Math.sin(u * Math.PI * 2) * waveAmp;
        const dy = Math.cos(u * Math.PI * 2) * Math.PI * 2 * waveAmp;
        const tangent = Math.atan2(dy, span * 2);
        const sides = arrangement === 'opposite' ? [-1, 1] : [i % 2 === 0 ? -1 : 1];
        const env = 0.75 + Math.sin(u * Math.PI) * 0.32;
        const leafLen = 54 * env;
        const halfW = leafLen * leafWidth * 0.55;
        for (const side of sides) {
          const leafAngle = tangent + side * 0.72 + bRng.range(-0.08, 0.08);
          shapes.push({
            kind: 'leaf',
            pts: transformLeaf(
              buildLeafOutline(leafLen, halfW, bRng.range(-0.05, 0.05), leafShape),
              x,
              y,
              leafAngle,
            ),
            colorIdx: (i + (side > 0 ? 1 : 0)) % 3,
            opacity: 0.86,
          });
          if (veins) {
            shapes.push({
              kind: 'vein',
              pts: [
                { x, y },
                {
                  x: x + Math.cos(leafAngle) * leafLen * 0.7,
                  y: y + Math.sin(leafAngle) * leafLen * 0.7,
                },
              ],
              colorIdx: 2,
              opacity: 0.4,
            });
          }
        }
        if (blossoms !== 'none' && i % 3 === 1) {
          addBlossom({ x, y }, tangent + (i % 2 === 0 ? 0.5 : -0.5), 20, 3);
        }
      }
    } else {
      // 'sprig' or 'fern': 1–5 graceful fanning/branching stems
      const isFern = style === 'fern';
      const stemCount = stems;
      const baseY = 125;

      for (let sIdx = 0; sIdx < stemCount; sIdx++) {
        const fanU = stemCount === 1 ? 0 : sIdx / (stemCount - 1) - 0.5;
        const fanAngle = fanU * (0.42 + stemCount * 0.08);
        const stemLen =
          (isFern ? 225 : 215) * (0.65 + stemLength * 0.35) * (1 - Math.abs(fanU) * 0.26);
        const bareTail = 42 * stemLength;
        const archDir = stemCount === 1 ? dir : fanU === 0 ? dir : Math.sign(fanU);
        const archX = archDir * curvature * (58 + Math.abs(fanU) * 32);
        const stemDepthOpacity = 0.74 + (1 - Math.abs(fanU)) * 0.22;

        const sampleLocalStem = (t: number): { pt: Pt; tangent: number } => {
          const lx = Math.sin(t * Math.PI * 0.85) * archX;
          const ly = -t * stemLen;
          const ldx = Math.cos(t * Math.PI * 0.85) * Math.PI * 0.85 * archX;
          const ldy = -stemLen;
          const cosF = Math.cos(fanAngle);
          const sinF = Math.sin(fanAngle);
          return {
            pt: {
              x: lx * cosF - ly * sinF,
              y: baseY + lx * sinF + ly * cosF,
            },
            tangent: Math.atan2(ldy, ldx) + fanAngle,
          };
        };

        const stemPts: Pt[] = [
          {
            x: -Math.sin(fanAngle) * bareTail,
            y: baseY + Math.cos(fanAngle) * bareTail,
          },
        ];
        for (let i = 0; i <= 10; i++) {
          stemPts.push(sampleLocalStem(i / 10).pt);
        }
        shapes.push({
          kind: 'stem',
          pts: stemPts,
          colorIdx: 2,
          opacity: stemDepthOpacity * 0.9,
        });

        const stemLeaves = Math.max(
          3,
          Math.round(leaves * (stemCount > 2 ? 0.76 : 1)),
        );

        for (let i = 0; i < stemLeaves; i++) {
          const t = 0.16 + (i / Math.max(1, stemLeaves - 1)) * 0.76;
          const { pt, tangent } = sampleLocalStem(t);
          const taper = isFern
            ? 1.0 - t * 0.62
            : 0.72 + Math.sin(t * Math.PI) * 0.36;
          const leafLen =
            (isFern ? 62 : 68) *
            taper *
            (stemCount > 2 ? 0.86 : 1) *
            bRng.range(0.9, 1.1);
          const halfW = leafLen * leafWidth * (isFern ? 0.44 : 0.62);
          const spread = isFern ? 1.02 : 0.78;

          const sides =
            arrangement === 'opposite' || isFern
              ? [-1, 1]
              : arrangement === 'whorled'
                ? [-1.15, -0.45, 0.45, 1.15]
                : [i % 2 === 0 ? -1 : 1];

          for (const side of sides) {
            const leafAngle = tangent + side * spread + bRng.range(-0.07, 0.07);
            const leafPts = transformLeaf(
              buildLeafOutline(leafLen, halfW, bRng.range(-0.06, 0.06), leafShape),
              pt.x,
              pt.y,
              leafAngle,
            );
            shapes.push({
              kind: 'leaf',
              pts: leafPts,
              colorIdx: (sIdx + i + (side > 0 ? 1 : 0)) % 3,
              opacity: stemDepthOpacity,
            });
            if (veins) {
              shapes.push({
                kind: 'vein',
                pts: [
                  pt,
                  {
                    x: pt.x + Math.cos(leafAngle) * leafLen * 0.72,
                    y: pt.y + Math.sin(leafAngle) * leafLen * 0.72,
                  },
                ],
                colorIdx: 2,
                opacity: 0.42,
              });
            }
          }

          // Optional berry/bud accents along upper stem nodes
          if (blossoms === 'berries' && i % 3 === 1 && t > 0.35) {
            addBlossom(pt, tangent + (i % 2 === 0 ? 0.6 : -0.6), 16, 3);
          }
        }

        // Stem apex: blossom or terminal tip leaf
        const tip = sampleLocalStem(0.99);
        if (blossoms === 'flowers' || blossoms === 'cosmos' || blossoms === 'buds') {
          addBlossom(tip.pt, tip.tangent, blossoms === 'buds' ? 24 : 26, 3);
        } else {
          const tipLen = isFern ? 30 : 48;
          shapes.push({
            kind: 'leaf',
            pts: transformLeaf(
              buildLeafOutline(tipLen, tipLen * leafWidth * 0.56, 0, leafShape),
              tip.pt.x,
              tip.pt.y,
              tip.tangent,
            ),
            colorIdx: sIdx % 3,
            opacity: stemDepthOpacity,
          });
        }
      }
    }

    const rotatedSets = shapes.map((s) =>
      s.pts.map((p) => rotatePt(p, 0, 0, rotation)),
    );
    const fitted = fitPointSetsToCanvas(rotatedSets, width, height, 0.13, scale);

    const minDim = Math.min(width, height);
    const defs: SvgNode[] = [];
    const gradId = `${idPrefix}-leaf-grad`;
    if (fillMode === 'gradient') {
      defs.push(
        el('linearGradient', { id: gradId, x1: '15%', y1: '10%', x2: '85%', y2: '90%' }, [
          el('stop', { offset: '0%', 'stop-color': c0 }),
          el('stop', { offset: '100%', 'stop-color': c1 }),
        ]),
      );
    }

    const colorList = [c0, c1, c2, c3];
    const stemNodes: SvgNode[] = [];
    const leafNodes: SvgNode[] = [];
    const veinNodes: SvgNode[] = [];
    const blossomNodes: SvgNode[] = [];
    const cutoutNodes: SvgNode[] = [];

    const outlineStroke = (minDim / 220) * strokeW;

    shapes.forEach((shape, idx) => {
      const pts = fitted[idx];
      const col = colorList[shape.colorIdx % colorList.length];

      if (shape.kind === 'cutout') {
        cutoutNodes.push(
          pathNode(closedCatmullRomPath(pts, 0.9), {
            fill: '#000000',
          }),
        );
      } else if (shape.kind === 'stem') {
        stemNodes.push(
          pathNode(openCatmullRomPath(pts, 0.9), {
            fill: 'none',
            stroke: fillMode === 'outline' ? c0 : c2,
            'stroke-width': fmt(Math.max(1.2, minDim * 0.0075)),
            'stroke-linecap': 'round',
            'stroke-opacity': fmt(shape.opacity),
          }),
        );
      } else if (shape.kind === 'vein') {
        veinNodes.push(
          pathNode(openCatmullRomPath(pts, 0.85), {
            fill: 'none',
            stroke:
              fillMode === 'outline'
                ? c1
                : palette.theme === 'dark'
                  ? '#ffffff'
                  : adjustOklch(c0, { l: 0.28 }),
            'stroke-width': fmt(Math.max(0.8, minDim * 0.0038)),
            'stroke-linecap': 'round',
            'stroke-opacity': fmt(shape.opacity),
          }),
        );
      } else if (shape.kind === 'berry' || shape.kind === 'center') {
        const cx = (pts[0].x + pts[2].x) * 0.5;
        const cy = (pts[1].y + pts[3].y) * 0.5;
        const r = Math.max(2, Math.hypot(pts[2].x - pts[0].x, pts[2].y - pts[0].y) * 0.5);
        blossomNodes.push(
          circleNode(cx, cy, r, {
            fill: col,
            'fill-opacity': fmt(shape.opacity),
          }),
        );
      } else if (shape.kind === 'petal') {
        const d = closedCatmullRomPath(pts, 0.9);
        blossomNodes.push(
          pathNode(d, {
            fill: fillMode === 'outline' ? col : c3,
            'fill-opacity': fillMode === 'outline' ? '0.16' : fmt(shape.opacity),
            stroke: fillMode === 'outline' || fillMode === 'duotone' ? c0 : undefined,
            'stroke-width':
              fillMode === 'outline' || fillMode === 'duotone' ? fmt(outlineStroke * 0.85) : undefined,
          }),
        );
      } else {
        const d =
          leafShape === 'serrated' || style === 'monstera'
            ? closedCatmullRomPath(pts, 0.65)
            : closedCatmullRomPath(pts, 0.92);
        if (fillMode === 'outline') {
          leafNodes.push(
            pathNode(d, {
              fill: col,
              'fill-opacity': '0.1',
              stroke: col,
              'stroke-width': fmt(outlineStroke),
              'stroke-linejoin': 'round',
            }),
          );
        } else if (fillMode === 'duotone') {
          leafNodes.push(
            pathNode(d, {
              fill: c1,
              'fill-opacity': fmt(shape.opacity),
              stroke: c0,
              'stroke-width': fmt(outlineStroke * 0.85),
              'stroke-linejoin': 'round',
            }),
          );
        } else {
          leafNodes.push(
            pathNode(d, {
              fill: fillMode === 'gradient' && shape.colorIdx === 0 ? `url(#${gradId})` : col,
              'fill-opacity': fmt(shape.opacity),
            }),
          );
        }
      }
    });

    let maskedLeavesAndVeins: SvgNode[] = [...leafNodes, ...veinNodes];
    if (cutoutNodes.length > 0) {
      const cutMaskId = `${idPrefix}-monstera-cut`;
      defs.push(
        el(
          'mask',
          {
            id: cutMaskId,
            maskUnits: 'userSpaceOnUse',
            x: '0',
            y: '0',
            width: fmt(width),
            height: fmt(height),
          },
          [
            rectNode(0, 0, width, height, { fill: '#ffffff' }),
            ...cutoutNodes,
          ],
        ),
      );
      maskedLeavesAndVeins = [
        group({ mask: `url(#${cutMaskId})` }, [...leafNodes, ...veinNodes]),
      ];
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [
        ...(stemNodes.length > 0 ? [layerGroup('stroke', stemNodes)] : []),
        layerGroup('base', maskedLeavesAndVeins),
        ...(blossomNodes.length > 0 ? [layerGroup('accent', blossomNodes)] : []),
      ],
      meta: {
        generatorId: 'leaf',
        seed: ctx.seed,
      },
    };
  },
};
