import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import { openCatmullRomPath } from '../geometry';
import type { Pt } from '../geometry';
import { circleNode, el, group, layerGroup, pathNode, polygonNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface OpArtParams extends Record<string, unknown> {
  style: 'riley' | 'vasarely' | 'vortex' | 'moire';
  density: number;
  warp: number;
  frequency: number;
  lineWeight: number;
  phaseDrift: number;
  waveProfile: 'sine' | 'pinch' | 'chevron' | 'crest';
  orientation: 'horizontal' | 'vertical';
  lensMode: 'convex' | 'concave' | 'dual';
  centerX: number;
  centerY: number;
  moireType: 'circles' | 'lines' | 'radial';
  moireLayers: number;
  rotation: number;
  duotone: boolean;
  frame: 'rounded' | 'circle' | 'full';
}

export const opArtGenerator: ElementGenerator<OpArtParams> = {
  id: 'opart',
  name: 'Optical Illusions',
  shortName: 'Op-Art',
  description:
    'Bridget Riley undulating wave ribbons with pinch modulation, Vasarely convex/concave lenses, kinetic twist vortices, and geometric moiré interference.',
  category: 'retro',
  defaultSize: { width: 640, height: 640 },
  defaultContext: 'bento',
  defaultTransparentBg: true,
  defaults: {
    style: 'riley',
    density: 20,
    warp: 0.55,
    frequency: 3.0,
    lineWeight: 0.52,
    phaseDrift: 0.3,
    waveProfile: 'sine',
    orientation: 'horizontal',
    lensMode: 'convex',
    centerX: 0,
    centerY: 0,
    moireType: 'circles',
    moireLayers: 2,
    rotation: 0,
    duotone: true,
    frame: 'rounded',
  },
  controls: [
    {
      key: 'style',
      label: 'Optical Effect',
      type: 'select',
      options: [
        { value: 'riley', label: 'Riley Wave Bands' },
        { value: 'vasarely', label: 'Vasarely Lens' },
        { value: 'vortex', label: 'Kinetic Vortex' },
        { value: 'moire', label: 'Moiré Interference' },
      ],
      group: 'shape',
    },
    {
      key: 'density',
      label: 'Line / Grid Repeats',
      type: 'slider',
      min: 8,
      max: 64,
      step: 2,
      group: 'shape',
    },
    {
      key: 'warp',
      label: 'Illusion Strength',
      type: 'slider',
      min: 0,
      max: 0.95,
      step: 0.05,
      group: 'shape',
    },
    {
      key: 'frequency',
      label: 'Wave Cycles',
      type: 'slider',
      min: 1.0,
      max: 10.0,
      step: 0.5,
      group: 'shape',
      when: (p) => p.style === 'riley',
    },
    {
      key: 'waveProfile',
      label: 'Wave Profile',
      type: 'select',
      options: [
        { value: 'sine', label: 'Smooth Sine' },
        { value: 'pinch', label: 'Riley Pinch (Current)' },
        { value: 'chevron', label: 'Sharp Chevron' },
        { value: 'crest', label: 'Sculpted Crest' },
      ],
      group: 'shape',
      when: (p) => p.style === 'riley',
    },
    {
      key: 'phaseDrift',
      label: 'Band Phase Drift',
      type: 'slider',
      min: 0,
      max: 1.0,
      step: 0.05,
      group: 'shape',
      when: (p) => p.style === 'riley',
    },
    {
      key: 'lineWeight',
      label: 'Line Thickness',
      type: 'slider',
      min: 0.18,
      max: 0.92,
      step: 0.04,
      group: 'style',
      when: (p) => p.style === 'riley' || p.style === 'moire',
    },
    {
      key: 'orientation',
      label: 'Wave Axis',
      type: 'select',
      options: [
        { value: 'horizontal', label: 'Horizontal' },
        { value: 'vertical', label: 'Vertical' },
      ],
      group: 'layout',
      when: (p) => p.style === 'riley',
    },
    {
      key: 'lensMode',
      label: 'Lens Curvature',
      type: 'select',
      options: [
        { value: 'convex', label: 'Convex Sphere' },
        { value: 'concave', label: 'Concave Well' },
        { value: 'dual', label: 'Twin Opposing' },
      ],
      group: 'shape',
      when: (p) => p.style === 'vasarely',
    },
    {
      key: 'centerX',
      label: 'Center X Offset',
      type: 'slider',
      min: -0.4,
      max: 0.4,
      step: 0.05,
      group: 'layout',
      when: (p) => p.style === 'vasarely' || p.style === 'moire',
    },
    {
      key: 'centerY',
      label: 'Center Y Offset',
      type: 'slider',
      min: -0.4,
      max: 0.4,
      step: 0.05,
      group: 'layout',
      when: (p) => p.style === 'vasarely' || p.style === 'moire',
    },
    {
      key: 'moireType',
      label: 'Lattice Geometry',
      type: 'select',
      options: [
        { value: 'circles', label: 'Concentric Rings' },
        { value: 'lines', label: 'Crossed Lines' },
        { value: 'radial', label: 'Sunburst Rays' },
      ],
      group: 'shape',
      when: (p) => p.style === 'moire',
    },
    {
      key: 'moireLayers',
      label: 'Overlapping Lattices',
      type: 'slider',
      min: 2,
      max: 4,
      step: 1,
      group: 'shape',
      when: (p) => p.style === 'moire',
    },
    {
      key: 'rotation',
      label: 'Tilt Angle',
      type: 'slider',
      min: -45,
      max: 45,
      step: 5,
      unit: '°',
      group: 'layout',
    },
    {
      key: 'duotone',
      label: 'High-Contrast Duotone',
      type: 'toggle',
      group: 'style',
    },
    {
      key: 'frame',
      label: 'Frame Shape',
      type: 'select',
      options: [
        { value: 'rounded', label: 'Rounded Square' },
        { value: 'circle', label: 'Circular Badge' },
        { value: 'full', label: 'Full Bleed' },
      ],
      group: 'layout',
    },
  ],
  presets: [
    {
      id: 'opart-riley-mono',
      name: 'Riley Current',
      theme: 'light',
      seed: 'movement-1964',
      paletteId: 'minimal-ink',
      params: {
        style: 'riley',
        density: 32,
        warp: 0.65,
        frequency: 4.5,
        lineWeight: 0.48,
        phaseDrift: 0.25,
        waveProfile: 'pinch',
        orientation: 'vertical',
        rotation: 0,
        duotone: true,
        frame: 'rounded',
      },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'opart-vasarely-lens',
      name: 'Vasarely Sphere',
      theme: 'light',
      seed: 'vega-1968',
      paletteId: 'swiss-bauhaus',
      params: {
        style: 'vasarely',
        density: 16,
        warp: 0.72,
        lensMode: 'convex',
        rotation: 0,
        duotone: false,
        frame: 'rounded',
      },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'opart-midnight-vortex',
      name: 'Kinetic Vortex',
      theme: 'dark',
      seed: 'hypno-09',
      paletteId: 'midnight-aurora',
      params: {
        style: 'vortex',
        density: 18,
        warp: 0.65,
        rotation: 0,
        duotone: false,
        frame: 'circle',
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'opart-cyber-moire',
      name: 'Line Moiré',
      theme: 'dark',
      seed: 'interference-22',
      paletteId: 'cyber-mint',
      params: {
        style: 'moire',
        density: 34,
        warp: 0.55,
        lineWeight: 0.34,
        moireType: 'lines',
        rotation: 10,
        duotone: false,
        frame: 'rounded',
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'opart-coral-ripple',
      name: 'Fine Ripple',
      theme: 'both',
      seed: 'kinetic-coral-14',
      paletteId: 'sunset-coral',
      params: {
        style: 'riley',
        density: 28,
        warp: 0.6,
        frequency: 6.0,
        lineWeight: 0.38,
        phaseDrift: 0.45,
        waveProfile: 'crest',
        orientation: 'horizontal',
        rotation: -15,
        duotone: false,
        frame: 'circle',
      },
      polish: { grain: 0.02, shadow: true, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const style = ctx.params.style;
    const density = Math.round(clamp(ctx.params.density, 8, 64));
    const warp = clamp(ctx.params.warp, 0, 0.95);
    const freq = clamp(ctx.params.frequency, 1.0, 10.0);
    const lineWeight = clamp(ctx.params.lineWeight, 0.18, 0.92);
    const phaseDrift = clamp(ctx.params.phaseDrift, 0, 1.0);
    const waveProfile = ctx.params.waveProfile;
    const orientation = ctx.params.orientation;
    const lensMode = ctx.params.lensMode;
    const centerX = clamp(ctx.params.centerX, -0.4, 0.4);
    const centerY = clamp(ctx.params.centerY, -0.4, 0.4);
    const moireType = ctx.params.moireType;
    const moireLayers = Math.round(clamp(ctx.params.moireLayers, 2, 4));
    const rotation = clamp(ctx.params.rotation, -45, 45);
    const duotone = Boolean(ctx.params.duotone);
    const frame = ctx.params.frame;

    const oRng = rng.fork('opart');
    const minDim = Math.min(width, height);
    const cx = width * 0.5;
    const cy = height * 0.5;

    const c0 = palette.colors[0] ?? '#111827';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.18, h: 35 });
    const c2 = palette.colors[2] ?? adjustOklch(c1, { l: -0.1, h: -40 });
    const rileyColors = duotone ? [c0] : [c0, c1, c2];

    const nodes: SvgNode[] = [];
    const diag = Math.hypot(width, height);

    if (style === 'riley') {
      // Undulating continuous wave ribbons across the full diagonal (never erased by bg strokes)
      const phase = oRng.range(0, Math.PI * 2);
      const bandCount = density;
      const span = diag * 1.14;
      const step = span / bandCount;
      const samples = Math.max(36, Math.min(128, Math.ceil(freq * 18)));
      const pinchCenter = 0.5 + oRng.range(-0.1, 0.1);
      const sw = Math.max(0.8, step * lineWeight * (duotone ? 0.58 : 0.72));
      const isVertical = orientation === 'vertical';

      const evalWave = (theta: number): number => {
        if (waveProfile === 'chevron') {
          const norm = (((theta / (Math.PI * 2)) % 1) + 1) % 1;
          return 1 - 4 * Math.abs(norm - 0.5);
        }
        if (waveProfile === 'crest') {
          const s = Math.sin(theta);
          return Math.sign(s) * Math.abs(s) ** 0.62;
        }
        return Math.sin(theta);
      };

      for (let i = 0; i < bandCount; i++) {
        const bandT = (i + 0.5) / bandCount;
        const baseCross = (isVertical ? cx : cy) - span * 0.5 + (i + 0.5) * step;
        const pts: Pt[] = [];

        for (let s = 0; s <= samples; s++) {
          const u = s / samples;
          const along = (isVertical ? cy : cx) - span * 0.5 + u * span;

          let localPhase = u * Math.PI * 2 * freq + phase + i * phaseDrift * 0.7;
          let ampScale = 1.0;
          if (waveProfile === 'pinch') {
            const distFromPinch = Math.abs(u - pinchCenter);
            const compress = 1 + 1.1 * Math.exp(-((distFromPinch * 3.2) ** 2));
            localPhase =
              (u + 0.16 * Math.sin((u - pinchCenter) * Math.PI * 2)) *
                Math.PI *
                2 *
                freq +
              phase +
              i * phaseDrift * 0.55;
            ampScale = 0.55 + 0.6 * Math.sin(bandT * Math.PI) * (compress * 0.72);
          }

          const wave = evalWave(localPhase) * step * warp * 1.45 * ampScale;
          pts.push(
            isVertical
              ? { x: baseCross + wave, y: along }
              : { x: along, y: baseCross + wave },
          );
        }

        const col = rileyColors[i % rileyColors.length];
        const pathD =
          waveProfile === 'chevron'
            ? pts
                .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${fmt(p.x)} ${fmt(p.y)}`)
                .join(' ')
            : openCatmullRomPath(pts, 0.95);

        nodes.push(
          pathNode(pathD, {
            fill: 'none',
            stroke: col,
            'stroke-width': fmt(sw),
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          }),
        );
      }
    } else if (style === 'vasarely') {
      // Isotropic checkerboard warped by convex, concave, or twin opposing lenses (dead-center by default)
      const gridDensity = Math.min(34, density);
      const cellSize = minDim / gridDensity;
      const cols = Math.min(38, Math.ceil(width / cellSize) + 2);
      const rows = Math.min(38, Math.ceil(height / cellSize) + 2);
      const startX = cx - cols * cellSize * 0.5;
      const startY = cy - rows * cellSize * 0.5;
      const focalX = cx + centerX * width;
      const focalY = cy + centerY * height;

      const lenses: { x: number; y: number; r: number; sign: number }[] =
        lensMode === 'dual'
          ? [
              { x: focalX - minDim * 0.2, y: focalY - minDim * 0.08, r: minDim * 0.34, sign: 1 },
              { x: focalX + minDim * 0.2, y: focalY + minDim * 0.08, r: minDim * 0.34, sign: -1 },
            ]
          : [
              {
                x: focalX,
                y: focalY,
                r: minDim * 0.44,
                sign: lensMode === 'concave' ? -1 : 1,
              },
            ];

      const warpPt = (x: number, y: number): Pt => {
        let px = x;
        let py = y;
        for (const lens of lenses) {
          const dx = px - lens.x;
          const dy = py - lens.y;
          const dist = Math.hypot(dx, dy);
          if (dist >= lens.r || dist < 1e-4) continue;
          const t = dist / lens.r;
          const strength = warp * 0.52 * Math.cos(t * Math.PI * 0.5) ** 1.4;
          const factor = lens.sign > 0 ? 1 + strength : Math.max(0.28, 1 - strength * 0.85);
          px = lens.x + dx * factor;
          py = lens.y + dy * factor;
        }
        return { x: px, y: py };
      };

      const grid: Pt[][] = [];
      for (let r = 0; r <= rows; r++) {
        const row: Pt[] = [];
        for (let c = 0; c <= cols; c++) {
          row.push(warpPt(startX + c * cellSize, startY + r * cellSize));
        }
        grid.push(row);
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isEven = (r + c) % 2 === 0;
          if (duotone && !isEven) continue;
          const col = duotone
            ? c0
            : isEven
              ? c0
              : (r + c) % 4 === 1
                ? c1
                : c2;
          nodes.push(
            polygonNode(
              [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]],
              {
                fill: col,
                stroke: col,
                'stroke-width': '0.5',
                'stroke-linejoin': 'round',
              },
            ),
          );
        }
      }
    } else if (style === 'vortex') {
      // Twisting radial checkerboard tunnel
      const cappedDensity = Math.min(34, density);
      const rings = Math.max(6, Math.round(cappedDensity * 0.75));
      const sectors = Math.max(8, Math.round(cappedDensity * 0.85) * 2);
      const maxR = diag * 0.56;
      const twistTotal = warp * Math.PI * 1.45 * (oRng.chance(0.5) ? 1 : -1);

      for (let rIdx = 0; rIdx < rings; rIdx++) {
        const t0 = (rIdx / rings) ** 1.28;
        const t1 = ((rIdx + 1) / rings) ** 1.28;
        const r0 = t0 * maxR;
        const r1 = t1 * maxR;
        const aOff0 = t0 * twistTotal;
        const aOff1 = t1 * twistTotal;

        for (let s = 0; s < sectors; s++) {
          const isEven = (rIdx + s) % 2 === 0;
          if (duotone && !isEven) continue;
          const a0 = (s / sectors) * Math.PI * 2;
          const a1 = ((s + 1) / sectors) * Math.PI * 2;
          const p0: Pt = { x: cx + Math.cos(a0 + aOff0) * r0, y: cy + Math.sin(a0 + aOff0) * r0 };
          const p1: Pt = { x: cx + Math.cos(a0 + aOff1) * r1, y: cy + Math.sin(a0 + aOff1) * r1 };
          const p2: Pt = { x: cx + Math.cos(a1 + aOff1) * r1, y: cy + Math.sin(a1 + aOff1) * r1 };
          const p3: Pt = { x: cx + Math.cos(a1 + aOff0) * r0, y: cy + Math.sin(a1 + aOff0) * r0 };

          const col = duotone ? c0 : isEven ? c0 : s % 3 === 0 ? c1 : c2;
          nodes.push(
            polygonNode([p0, p1, p2, p3], {
              fill: col,
              stroke: col,
              'stroke-width': '0.5',
            }),
          );
        }
      }
    } else {
      // 'moire': 2–4 overlapping concentric rings, crossed gratings, or radial sunbursts
      // Centered by default (centerX/centerY = 0) and perfectly overlapping when warp = 0
      const count = density + 6;
      const maxR = diag * 0.62;
      const pitch = maxR / count;
      const sw = Math.max(0.9, pitch * lineWeight * 0.65);
      const focalX = cx + centerX * width;
      const focalY = cy + centerY * height;
      const layerColors = duotone ? [c0, c0, c0, c0] : [c0, c1, c2, c1];
      const baseAngle = oRng.range(0, Math.PI * 2);

      if (moireType === 'lines') {
        const span = diag * 1.2;
        const step = span / count;
        const lineSw = Math.max(0.9, step * lineWeight * 0.5);
        const beatDeg = warp * 22;
        for (let l = 0; l < moireLayers; l++) {
          const layerNodes: SvgNode[] = [];
          const col = layerColors[l % layerColors.length];
          for (let i = 0; i <= count; i++) {
            const y = focalY - span * 0.5 + i * step;
            layerNodes.push(
              el('line', {
                x1: fmt(focalX - span * 0.5),
                y1: fmt(y),
                x2: fmt(focalX + span * 0.5),
                y2: fmt(y),
                stroke: col,
                'stroke-width': fmt(lineSw),
                'stroke-opacity': fmt(l === 0 ? 0.84 : 0.72),
              }),
            );
          }
          const deg = (l - (moireLayers - 1) * 0.5) * beatDeg;
          nodes.push(
            deg === 0
              ? group(undefined, layerNodes)
              : group(
                  { transform: `rotate(${fmt(deg)} ${fmt(focalX)} ${fmt(focalY)})` },
                  layerNodes,
                ),
          );
        }
      } else {
        const shift = minDim * warp * 0.22;
        const origins: Pt[] = [];
        for (let l = 0; l < moireLayers; l++) {
          if (shift < 1e-3) {
            origins.push({ x: focalX, y: focalY });
          } else {
            const a = baseAngle + (l / moireLayers) * Math.PI * 2;
            origins.push({
              x: focalX + Math.cos(a) * shift * 0.5,
              y: focalY + Math.sin(a) * shift * 0.5,
            });
          }
        }

        if (moireType === 'radial') {
          const rays = Math.max(16, count * 2);
          origins.forEach((orig, l) => {
            const col = layerColors[l % layerColors.length];
            for (let i = 0; i < rays; i++) {
              const a = (i / rays) * Math.PI * 2;
              nodes.push(
                el('line', {
                  x1: fmt(orig.x),
                  y1: fmt(orig.y),
                  x2: fmt(orig.x + Math.cos(a) * maxR),
                  y2: fmt(orig.y + Math.sin(a) * maxR),
                  stroke: col,
                  'stroke-width': fmt(sw * 0.85),
                  'stroke-opacity': fmt(l === 0 ? 0.78 : 0.68),
                }),
              );
            }
          });
        } else {
          origins.forEach((orig, l) => {
            const col = layerColors[l % layerColors.length];
            for (let i = 1; i <= count; i++) {
              const r = (i / count) * maxR;
              nodes.push(
                circleNode(orig.x, orig.y, r, {
                  fill: 'none',
                  stroke: col,
                  'stroke-width': fmt(sw),
                  'stroke-opacity': fmt(l === 0 ? 0.84 : 0.72),
                }),
              );
            }
          });
        }
      }
    }

    const inner =
      rotation === 0
        ? nodes
        : [group({ transform: `rotate(${fmt(rotation)} ${fmt(cx)} ${fmt(cy)})` }, nodes)];

    const defs: SvgNode[] = [];
    const clipId = `${idPrefix}-opart-clip`;
    if (frame === 'circle') {
      defs.push(
        el('clipPath', { id: clipId }, [circleNode(cx, cy, minDim * 0.42)]),
      );
    } else if (frame === 'rounded') {
      const pad = minDim * 0.08;
      defs.push(
        el('clipPath', { id: clipId }, [
          rectNode(pad, pad, width - pad * 2, height - pad * 2, {
            rx: fmt(minDim * 0.06),
          }),
        ]),
      );
    } else {
      defs.push(
        el('clipPath', { id: clipId }, [rectNode(0, 0, width, height)]),
      );
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [group({ 'clip-path': `url(#${clipId})` }, [layerGroup('base', inner)])],
      meta: {
        generatorId: 'opart',
        seed: ctx.seed,
        disableShadow: frame === 'full',
      },
    };
  },
};
