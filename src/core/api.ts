import { getPaletteById } from './color/palettes';
import { composeTilePattern } from './composePattern';
import type { TilePatternOptions } from './composePattern';
import { exportCssClipPath } from './exporters/clipPath';
import type { ClipPathExportResult } from './exporters/clipPath';
import { svgToCssDataUri } from './exporters/css';
import { exportSvg } from './exporters/svg';
import type { SvgExportOptions } from './exporters/svg';
import { renderElement } from './registry';
import type { SvgScene } from './scene';
import { generateSet } from './sets';
import type { SetItem } from './sets';
import type {
  BleedConfig,
  OutputMode,
  Palette,
  PolishOptions,
  SetCohesion,
  SvgFitMode,
  VariationConfig,
} from './types';

export type GeneratorId =
  | 'blob'
  | 'waves'
  | 'ribbon'
  | 'aurora'
  | 'rings'
  | 'topo'
  | 'squiggle'
  | 'bauhaus'
  | 'lowpoly'
  | 'burst'
  | 'isometric'
  | 'dotfield'
  | 'mesh'
  | 'leaf'
  | 'cellular'
  | 'circuit'
  | 'constellation'
  | 'opart'
  | 'memphis'
  | 'mask'
  | 'pattern'
  | 'terrazzo'
  | 'guilloche'
  | 'weave'
  | 'frame'
  | 'woodcut';

export interface CreateElementOptions {
  /** Procedural generator ID (e.g. 'blob', 'bauhaus', 'waves', 'topo'). */
  type: GeneratorId | (string & {});
  /** Deterministic seed string. Identical inputs produce byte-identical SVGs. */
  seed?: string;
  /** Curated palette ID (e.g. 'midnight-aurora') or custom Palette object. */
  palette?: string | Palette;
  /** Generator-specific parameters (validated and clamped automatically). */
  params?: Record<string, unknown>;
  /** Canvas width in viewBox units. Defaults to the generator's defaultSize.width. */
  width?: number;
  /** Canvas height in viewBox units. Defaults to the generator's defaultSize.height. */
  height?: number;
  /** Optional polish & motion overrides (grain, shadow, transparentBg, motion). */
  polish?: Partial<PolishOptions>;
  /** Print-style edge bleed (`true`, `0..0.35`, or `{ top, right, bottom, left }`). */
  bleed?: BleedConfig;
  /** Responsive SVG fitting mode (`'contain'`, `'cover'` for full-bleed slice, or `'stretch'`). */
  fit?: SvgFitMode;
  /** Deterministic parameter variation (`0..1` or `{ amount, varySelects, varyToggles }`). */
  variation?: VariationConfig;
  /** Enable seamless toroidal/periodic tiling (when supported by generator). */
  tileable?: boolean;
  /** Output mode ('color' default, or 'height' monochrome elevation map when supported). */
  outputMode?: OutputMode;
}

export interface CreateSetOptions extends CreateElementOptions {
  /** Number of cohesive shapes to generate (1..20). Defaults to 6. */
  count?: number;
  /** Variation tightness across the set. Defaults to 'balanced'. */
  cohesion?: SetCohesion;
  /** Optional per-slot seed overrides. */
  slotSeeds?: Record<number, string>;
}

export interface GeneratedSetItem extends SetItem {
  /** Ready-to-use minified SVG string for this set item. */
  svg: string;
}

function resolvePalette(palette?: string | Palette): Palette {
  if (!palette) return getPaletteById('saas-indigo');
  if (typeof palette === 'string') return getPaletteById(palette);
  return palette;
}

/** Generates a pure SvgScene AST from high-level options. */
export function createScene(options: CreateElementOptions): SvgScene {
  return renderElement({
    generatorId: options.type,
    seed: options.seed ?? 'blob-01',
    palette: resolvePalette(options.palette),
    params: options.params,
    width: options.width,
    height: options.height,
    polish: options.polish,
    bleed: options.bleed,
    fit: options.fit,
    variation: options.variation,
    tileable: options.tileable,
    outputMode: options.outputMode,
  });
}

/** Generates a clean, deterministic SVG string in one call. */
export function createSvg(
  options: CreateElementOptions,
  exportOptions?: SvgExportOptions,
): string {
  const scene = createScene(options);
  return exportSvg(scene, { minify: true, ...exportOptions });
}

/** Generates a CSS `url("data:image/svg+xml,...")` background value. */
export function createDataUri(options: CreateElementOptions): string {
  const scene = createScene(options);
  const isTileable =
    scene.meta.generatorId === 'pattern' || Boolean(scene.meta.tileUnit);
  const svg = exportSvg(scene, { minify: true, includeDimensions: isTileable });
  return svgToCssDataUri(svg);
}

/** Composes any motif options or SvgScene into a seamless wallpaper pattern. */
export function createPatternFromMotif(
  motif: SvgScene | CreateElementOptions,
  options?: TilePatternOptions,
): SvgScene {
  const motifScene = 'nodes' in motif ? motif : createScene(motif);
  return composeTilePattern(motifScene, options);
}

/** Generates responsive CSS `clip-path` and `<clipPath>` markup for standalone shapes. */
export function createClipPath(
  options: CreateElementOptions,
): ClipPathExportResult {
  const scene = createScene(options);
  return exportCssClipPath(scene);
}

/** Generates a cohesive set of 1–20 related procedural SVGs. */
export function createSet(options: CreateSetOptions): GeneratedSetItem[] {
  const items = generateSet({
    generatorId: options.type,
    seed: options.seed ?? 'set-01',
    count: options.count ?? 6,
    cohesion: options.cohesion ?? 'balanced',
    palette: resolvePalette(options.palette),
    params: options.params,
    width: options.width,
    height: options.height,
    polish: options.polish,
    variation: options.variation,
    slotSeeds: options.slotSeeds,
    tileable: options.tileable,
    outputMode: options.outputMode,
  });

  return items.map((item) => ({
    ...item,
    svg: exportSvg(item.scene, { minify: true }),
  }));
}
