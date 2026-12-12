import { clamp, fmt, makeIdPrefix } from './format';
import { createRng } from './prng';
import { el, group, layerGroup, rectNode } from './scene';
import type { SvgNode, SvgScene } from './scene';

export type WallpaperLattice =
  | 'grid'
  | 'half-brick'
  | 'half-drop'
  | 'mirror'
  | 'glide'
  | 'hex'
  | 'radial';

export interface TilePatternOptions {
  /** Wallpaper symmetry group (default: `'grid'`). */
  lattice?: WallpaperLattice;
  /** Unit cell size in px (default: `120`). */
  tileSize?: number;
  /** Scale factor of motif inside each cell (0.2..1.4, default: `0.78`). */
  scale?: number;
  /** Extra padding ratio around each tile cell (0..0.5, default: `0`). */
  padding?: number;
  /** Output canvas width in px (default: `600`). */
  width?: number;
  /** Output canvas height in px (default: `600`). */
  height?: number;
  /** Deterministic seed for per-tile micro-variation (default: `'pattern-01'`). */
  seed?: string;
  /** Random rotation jitter in degrees per instance (0..180, default: `0`). */
  jitterRotation?: number;
  /** Random scale jitter ratio per instance (0..0.35, default: `0`). */
  jitterScale?: number;
  /** Alternate mirror flips across rows/columns (default: `false`). */
  alternateFlip?: boolean;
  /** Optional solid backdrop fill behind the repeating pattern. */
  background?: string;
  /** Emit inline transformed `<g>` copies instead of `<use>` (useful for Figma/editors). */
  inlineCopies?: boolean;
}

interface CellPlacement {
  cx: number;
  cy: number;
  rotDeg: number;
  sx: number;
  sy: number;
}

/**
 * Tiles any arbitrary `SvgScene` motif across 7 wallpaper symmetry lattices
 * (`grid`, `half-brick`, `half-drop`, `mirror`, `glide`, `hex`, `radial`)
 * with deterministic per-tile variation and exact `meta.tileUnit`.
 */
export function composeTilePattern(
  motif: SvgScene,
  options: TilePatternOptions = {},
): SvgScene {
  const lattice: WallpaperLattice = options.lattice ?? 'grid';
  const tileSize = clamp(options.tileSize ?? 120, 24, 600);
  const scale = clamp(options.scale ?? 0.78, 0.2, 1.4);
  const padding = clamp(options.padding ?? 0, 0, 0.5);
  const width = clamp(options.width ?? 600, 64, 4096);
  const height = clamp(options.height ?? 600, 64, 4096);
  const seed = options.seed?.trim() || 'pattern-01';
  const jitterRot = clamp(options.jitterRotation ?? 0, 0, 180);
  const jitterScale = clamp(options.jitterScale ?? 0, 0, 0.35);
  const alternateFlip = Boolean(options.alternateFlip);
  const inlineCopies = Boolean(options.inlineCopies);

  const step = tileSize * (1 + padding);
  const motifBaseScale = (tileSize * scale) / Math.max(1, Math.max(motif.width, motif.height));
  const motifHalfW = motif.width * 0.5;
  const motifHalfH = motif.height * 0.5;

  const prefix = makeIdPrefix(
    'composed-pattern',
    `${motif.idPrefix}:${lattice}:${step}:${scale}:${seed}:${jitterRot}:${jitterScale}:${alternateFlip}:${inlineCopies}`,
  );
  const rng = createRng(`composeTilePattern::${seed}`);

  let unitW = step;
  let unitH = step;
  const placements: CellPlacement[] = [];

  const jittered = (
    cx: number,
    cy: number,
    baseRot = 0,
    baseSx = 1,
    baseSy = 1,
  ): CellPlacement => {
    const dRot = jitterRot > 0 ? rng.range(-jitterRot, jitterRot) : 0;
    const dScale = jitterScale > 0 ? 1 + rng.range(-jitterScale, jitterScale) : 1;
    return {
      cx,
      cy,
      rotDeg: baseRot + dRot,
      sx: baseSx * dScale,
      sy: baseSy * dScale,
    };
  };

  if (lattice === 'grid') {
    unitW = step;
    unitH = step;
    placements.push(jittered(step * 0.5, step * 0.5));
  } else if (lattice === 'half-brick') {
    unitW = step;
    unitH = step * 2;
    const p0 = jittered(step * 0.5, step * 0.5);
    const p1 = jittered(step, step * 1.5, 0, alternateFlip ? -1 : 1, 1);
    placements.push(p0, p1, { ...p1, cx: 0 });
  } else if (lattice === 'half-drop') {
    unitW = step * 2;
    unitH = step;
    const p0 = jittered(step * 0.5, step * 0.5);
    const p1 = jittered(step * 1.5, step, 0, 1, alternateFlip ? -1 : 1);
    placements.push(p0, p1, { ...p1, cy: 0 });
  } else if (lattice === 'mirror') {
    unitW = step * 2;
    unitH = step * 2;
    const base = jittered(step * 0.5, step * 0.5);
    placements.push(
      base,
      { ...base, cx: step * 1.5, sx: -base.sx },
      { ...base, cy: step * 1.5, sy: -base.sy },
      { ...base, cx: step * 1.5, cy: step * 1.5, sx: -base.sx, sy: -base.sy },
    );
  } else if (lattice === 'glide') {
    unitW = step * 2;
    unitH = step * 2;
    const p0 = jittered(step * 0.5, step * 0.5);
    const p1 = jittered(step * 1.5, step * 0.5);
    placements.push(
      p0,
      p1,
      { ...p0, cx: step * 1.5, cy: step * 1.5, sx: -p0.sx },
      { ...p1, cx: step * 0.5, cy: step * 1.5, sx: -p1.sx },
    );
  } else if (lattice === 'hex') {
    unitW = step;
    unitH = step * 1.7320508;
    const pCenter = jittered(unitW * 0.5, unitH * 0.5);
    const pCorner = jittered(0, 0, 0, alternateFlip ? -1 : 1, 1);
    placements.push(
      pCenter,
      pCorner,
      { ...pCorner, cx: unitW, cy: 0 },
      { ...pCorner, cx: 0, cy: unitH },
      { ...pCorner, cx: unitW, cy: unitH },
    );
  } else {
    // 'radial': 4-fold rotational wallpaper rosette tile
    unitW = step * 2;
    unitH = step * 2;
    const offset = step * 0.48;
    const base = jittered(step, step);
    const angles = [0, 90, 180, 270];
    for (const a of angles) {
      const rad = ((a - 45) * Math.PI) / 180;
      placements.push({
        cx: step + Math.cos(rad) * offset,
        cy: step + Math.sin(rad) * offset,
        rotDeg: base.rotDeg + a,
        sx: base.sx,
        sy: base.sy,
      });
    }
  }

  const motifDefId = `${prefix}-motif`;
  const patternId = `${prefix}-pat`;

  const renderInstance = (p: CellPlacement): SvgNode => {
    const sx = motifBaseScale * p.sx;
    const sy = motifBaseScale * p.sy;
    const transforms = [
      `translate(${fmt(p.cx)} ${fmt(p.cy)})`,
      Math.abs(p.rotDeg) > 0.01 ? `rotate(${fmt(p.rotDeg)})` : '',
      `scale(${fmt(sx, 4)} ${fmt(sy, 4)})`,
      `translate(${fmt(-motifHalfW)} ${fmt(-motifHalfH)})`,
    ]
      .filter(Boolean)
      .join(' ');

    if (inlineCopies) {
      return group({ transform: transforms }, motif.nodes);
    }
    return el('use', { href: `#${motifDefId}`, transform: transforms });
  };

  const defs: SvgNode[] = [...motif.defs];
  if (!inlineCopies) {
    defs.push(group({ id: motifDefId }, motif.nodes));
  }
  defs.push(
    el(
      'pattern',
      {
        id: patternId,
        width: fmt(unitW),
        height: fmt(unitH),
        patternUnits: 'userSpaceOnUse',
      },
      placements.map(renderInstance),
    ),
  );

  const nodes: SvgNode[] = [];
  if (options.background && options.background !== 'transparent') {
    nodes.push(
      layerGroup('backdrop', [
        rectNode('0', '0', width, height, { fill: options.background }),
      ]),
    );
  }
  nodes.push(
    layerGroup('base', [
      rectNode('0', '0', width, height, { fill: `url(#${patternId})` }),
    ]),
  );

  return {
    width,
    height,
    idPrefix: prefix,
    defs,
    nodes,
    meta: {
      generatorId: 'pattern',
      seed,
      ownsBackground: Boolean(options.background && options.background !== 'transparent'),
      disableShadow: true,
      tileUnit: { width: unitW, height: unitH },
    },
  };
}

