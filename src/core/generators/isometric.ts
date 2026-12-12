import { adjustOklch } from '../color/oklch';
import { clamp, fmt, grayHex } from '../format';
import { fitPointSetsToCanvas } from '../geometry';
import type { Pt } from '../geometry';
import { layerGroup, polygonNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface IsometricParams extends Record<string, unknown> {
  layout: 'cluster' | 'steps' | 'towers' | 'floating';
  blocks: number;
  heightScale: number;
  slabThickness: number;
  slabTaper: number;
  slabDrift: number;
  spacing: number;
  style: 'shaded' | 'outlined' | 'wireframe';
  faceContrast: number;
  strokeWidth: number;
  scale: number;
}

interface IsoBox {
  u: number;
  v: number;
  z: number;
  du: number;
  dv: number;
  dz: number;
  colorIndex: number;
}

const COS30 = 0.8660254;
const SIN30 = 0.5;

function isoProject(u: number, v: number, z: number): Pt {
  return {
    x: (u - v) * COS30,
    y: (u + v) * SIN30 - z,
  };
}

export const isometricGenerator: ElementGenerator<IsometricParams> = {
  id: 'isometric',
  name: 'Isometric Stacks',
  shortName: 'Isometric',
  description:
    'True 30° isometric modular blocks, stepped terraces, towers, and floating slabs with automatic 3-face OKLCH lighting.',
  category: 'dimensional',
  defaultSize: { width: 600, height: 600 },
  defaultContext: 'element',
  defaultTransparentBg: true,
  supportsHeightMap: true,
  defaults: {
    layout: 'cluster',
    blocks: 7,
    heightScale: 1.0,
    slabThickness: 0.34,
    slabTaper: 0.06,
    slabDrift: 0.25,
    spacing: 0.12,
    style: 'shaded',
    faceContrast: 0.1,
    strokeWidth: 2,
    scale: 0.88,
  },
  controls: [
    {
      key: 'layout',
      label: 'Structure',
      type: 'select',
      options: [
        { value: 'cluster', label: 'Cube Cluster' },
        { value: 'steps', label: 'Stepped Terrace' },
        { value: 'towers', label: 'City Towers' },
        { value: 'floating', label: 'Floating Slabs' },
      ],
      group: 'shape',
    },
    {
      key: 'blocks',
      label: 'Block Count',
      type: 'slider',
      min: 3,
      max: 28,
      step: 1,
      group: 'shape',
      when: (p) => p.layout !== 'floating',
    },
    {
      key: 'blocks',
      label: 'Slab Count',
      type: 'slider',
      min: 3,
      max: 14,
      step: 1,
      group: 'shape',
      when: (p) => p.layout === 'floating',
    },
    {
      key: 'heightScale',
      label: 'Extrusion',
      type: 'slider',
      min: 0.4,
      max: 1.8,
      step: 0.1,
      group: 'shape',
      when: (p) => p.layout !== 'floating',
    },
    {
      key: 'slabThickness',
      label: 'Slab Thickness',
      type: 'slider',
      min: 0.15,
      max: 0.65,
      step: 0.05,
      group: 'shape',
      when: (p) => p.layout === 'floating',
    },
    {
      key: 'slabTaper',
      label: 'Top Taper',
      type: 'slider',
      min: 0,
      max: 0.14,
      step: 0.02,
      group: 'shape',
      when: (p) => p.layout === 'floating',
    },
    {
      key: 'slabDrift',
      label: 'Horizontal Drift',
      type: 'slider',
      min: 0,
      max: 0.55,
      step: 0.05,
      group: 'shape',
      when: (p) => p.layout === 'floating',
    },
    {
      key: 'style',
      label: 'Rendering Style',
      type: 'select',
      options: [
        { value: 'shaded', label: 'Clean 3-Face' },
        { value: 'outlined', label: 'Crisp Inked' },
        { value: 'wireframe', label: 'Glass Wire' },
      ],
      group: 'style',
    },
    {
      key: 'faceContrast',
      label: 'Light Contrast',
      type: 'slider',
      min: 0.05,
      max: 0.18,
      step: 0.01,
      group: 'style',
      when: (p) => p.style !== 'wireframe',
    },
    {
      key: 'strokeWidth',
      label: 'Edge Weight',
      type: 'slider',
      min: 1,
      max: 5,
      step: 0.5,
      unit: 'px',
      group: 'style',
      when: (p) => p.style !== 'shaded',
    },
    {
      key: 'spacing',
      label: 'Iso Spacing',
      type: 'slider',
      min: 0,
      max: 0.85,
      step: 0.05,
      group: 'layout',
      when: (p) => p.layout !== 'floating',
    },
    {
      key: 'spacing',
      label: 'Vertical Hover Gap',
      type: 'slider',
      min: 0.05,
      max: 0.85,
      step: 0.05,
      group: 'layout',
      when: (p) => p.layout === 'floating',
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
      id: 'iso-saas-cluster',
      name: 'SaaS Cluster',
      theme: 'light',
      seed: 'cube-stack-05',
      paletteId: 'saas-indigo',
      params: { blocks: 7, layout: 'cluster', heightScale: 1.0, spacing: 0.1, style: 'shaded', faceContrast: 0.1, scale: 0.88 },
      polish: { grain: 0, shadow: true, transparentBg: true },
    },
    {
      id: 'iso-midnight-slabs',
      name: 'Floating Slabs',
      theme: 'dark',
      seed: 'hover-deck-14',
      paletteId: 'midnight-aurora',
      params: { blocks: 5, layout: 'floating', slabThickness: 0.28, slabTaper: 0.06, slabDrift: 0.25, spacing: 0.3, style: 'outlined', faceContrast: 0.12, strokeWidth: 2, scale: 0.86 },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'iso-swiss-towers',
      name: 'Swiss Towers',
      theme: 'light',
      seed: 'bauhaus-city-29',
      paletteId: 'swiss-bauhaus',
      params: { blocks: 9, layout: 'towers', heightScale: 1.3, spacing: 0.2, style: 'shaded', faceContrast: 0.11, scale: 0.88 },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'iso-botanical-steps',
      name: 'Terrace Steps',
      theme: 'light',
      seed: 'garden-step-11',
      paletteId: 'botanical-sage',
      params: { blocks: 6, layout: 'steps', heightScale: 0.8, spacing: 0.05, style: 'outlined', faceContrast: 0.09, strokeWidth: 2, scale: 0.88 },
      polish: { grain: 0, shadow: true, transparentBg: true },
    },
    {
      id: 'iso-blueprint-wire',
      name: 'Blueprint Wire',
      theme: 'dark',
      seed: 'cad-prism-64',
      paletteId: 'cyber-mint',
      params: { blocks: 7, layout: 'cluster', heightScale: 1.1, spacing: 0.2, style: 'wireframe', strokeWidth: 2, scale: 0.88 },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const layout = ctx.params.layout;
    const blocks = Math.round(
      clamp(ctx.params.blocks, 3, layout === 'floating' ? 14 : 28),
    );
    const heightScale = clamp(ctx.params.heightScale, 0.4, 1.8);
    const slabThickness = clamp(ctx.params.slabThickness, 0.15, 0.65);
    const slabTaper = clamp(ctx.params.slabTaper, 0, 0.14);
    const slabDrift = clamp(ctx.params.slabDrift, 0, 0.55);
    const spacing = clamp(ctx.params.spacing, 0, 0.85);
    const style = ctx.params.style;
    const contrast = clamp(ctx.params.faceContrast, 0.05, 0.18);
    const strokeWidth = clamp(ctx.params.strokeWidth, 1, 5);
    const scale = clamp(ctx.params.scale, 0.65, 1.0);

    const boxRng = rng.fork('iso-boxes');
    const boxes: IsoBox[] = [];
    const gridPitch = 1 + spacing;

    if (layout === 'floating') {
      const zStep = slabThickness + 0.06 + spacing * 1.15;
      for (let i = 0; i < blocks; i++) {
        const shrink = Math.max(0.38, 1 - i * slabTaper);
        const span = 1.9 * shrink;
        const centerOffset = (1.9 - span) * 0.5;
        const jitterU = boxRng.range(-slabDrift, slabDrift);
        const jitterV = boxRng.range(-slabDrift, slabDrift);
        boxes.push({
          u: centerOffset + jitterU,
          v: centerOffset + jitterV,
          z: i * zStep,
          du: span,
          dv: span,
          dz: slabThickness,
          colorIndex: i % 3,
        });
      }
    } else if (layout === 'steps') {
      const count = Math.min(blocks, 9);
      for (let i = 0; i < count; i++) {
        const row = Math.floor(i / 2);
        const col = i % 2;
        boxes.push({
          u: row * gridPitch,
          v: col * gridPitch,
          z: 0,
          du: 1,
          dv: 1,
          dz: (0.45 + (count - i) * 0.22 + boxRng.range(-0.08, 0.12)) * heightScale,
          colorIndex: i % 3,
        });
      }
    } else if (layout === 'towers') {
      const grid = blocks > 9 ? 4 : 3;
      const cells: [number, number][] = [];
      for (let u = 0; u < grid; u++) {
        for (let v = 0; v < grid; v++) cells.push([u, v]);
      }
      const chosen = boxRng.shuffle(cells).slice(0, Math.min(blocks, cells.length));
      chosen.forEach(([u, v], idx) => {
        boxes.push({
          u: u * gridPitch,
          v: v * gridPitch,
          z: 0,
          du: 1,
          dv: 1,
          dz: boxRng.range(0.55, 2.2) * heightScale,
          colorIndex: idx % 3,
        });
      });
    } else {
      const heightMap = new Map<string, number>();
      const span = blocks > 8 ? 3 : 2;
      const zGap = spacing * 0.72 * heightScale;
      for (let i = 0; i < blocks; i++) {
        const u = i === 0 ? 1 : boxRng.int(0, span);
        const v = i === 0 ? 1 : boxRng.int(0, span);
        const key = `${u}:${v}`;
        const baseZ = heightMap.get(key) ?? 0;
        const dz = boxRng.range(0.65, 1.1) * heightScale;
        boxes.push({
          u: u * gridPitch,
          v: v * gridPitch,
          z: baseZ,
          du: 1,
          dv: 1,
          dz,
          colorIndex: boxRng.int(0, 2),
        });
        heightMap.set(key, baseZ + dz + zGap);
      }
    }

    // Painter's algorithm: draw back-to-front by (u + v, z)
    boxes.sort((a, b) => {
      if (layout === 'floating') return a.z - b.z;
      const depthDiff = a.u + a.v - (b.u + b.v);
      return Math.abs(depthDiff) > 0.01 ? depthDiff : a.z - b.z;
    });

    interface RawFace {
      pts: Pt[];
      fill: string;
      stroke: string;
    }

    const isHeight = ctx.outputMode === 'height';
    const maxTopZ = boxes.reduce((acc, b) => Math.max(acc, b.z + b.dz), 0.1);
    const activeColors = palette.colors.slice(0, 3);
    const faces: RawFace[] = [];

    for (const box of boxes) {
      const baseHex = activeColors[box.colorIndex % activeColors.length] ?? '#4f46e5';
      const normH = clamp((box.z + box.dz) / maxTopZ, 0, 1);
      const topElev = 0.35 + 0.65 * normH;
      const topColor = isHeight ? grayHex(topElev) : adjustOklch(baseHex, { l: contrast * 0.95 });
      const leftColor = isHeight ? grayHex(topElev * 0.72) : baseHex;
      const rightColor = isHeight ? grayHex(topElev * 0.52) : adjustOklch(baseHex, { l: -contrast * 1.15 });
      const strokeColor = isHeight
        ? topColor
        : style === 'wireframe'
          ? adjustOklch(baseHex, { l: palette.theme === 'dark' ? 0.18 : -0.15 })
          : adjustOklch(baseHex, { l: -0.22 });

      const { u, v, z, du, dv, dz } = box;
      const p100 = isoProject(u + du, v, z);
      const p010 = isoProject(u, v + dv, z);
      const p110 = isoProject(u + du, v + dv, z);
      const p001 = isoProject(u, v, z + dz);
      const p101 = isoProject(u + du, v, z + dz);
      const p011 = isoProject(u, v + dv, z + dz);
      const p111 = isoProject(u + du, v + dv, z + dz);

      faces.push({ pts: [p010, p110, p111, p011], fill: leftColor, stroke: strokeColor });
      faces.push({ pts: [p100, p110, p111, p101], fill: rightColor, stroke: strokeColor });
      faces.push({ pts: [p001, p101, p111, p011], fill: topColor, stroke: strokeColor });
    }

    const fittedPolys = fitPointSetsToCanvas(
      faces.map((f) => f.pts),
      width,
      height,
      0.14,
      scale,
    );

    const swScaled = strokeWidth * (Math.min(width, height) / 600);
    const faceNodes: SvgNode[] = faces.map((face, idx) => {
      if (!isHeight && style === 'wireframe') {
        return polygonNode(fittedPolys[idx], {
          fill: face.fill,
          'fill-opacity': '0.16',
          stroke: face.stroke,
          'stroke-width': fmt(swScaled),
          'stroke-linejoin': 'round',
        });
      }
      return polygonNode(fittedPolys[idx], {
        fill: face.fill,
        stroke: !isHeight && style === 'outlined' ? face.stroke : face.fill,
        'stroke-width': !isHeight && style === 'outlined' ? fmt(swScaled) : '0.6',
        'stroke-opacity': !isHeight && style === 'outlined' ? '0.65' : '1',
        'stroke-linejoin': 'round',
      });
    });

    return {
      width,
      height,
      idPrefix,
      defs: [],
      nodes: [
        ...(isHeight ? [layerGroup('backdrop', [rectNode(0, 0, width, height, { fill: '#000000' })])] : []),
        layerGroup('base', faceNodes),
      ],
      meta: {
        generatorId: 'isometric',
        seed: ctx.seed,
      },
    };
  },
};
