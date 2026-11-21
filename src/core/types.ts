import type { Rng } from './prng';
import type { SvgScene } from './scene';

export type ElementCategory =
  | 'organic'
  | 'atmosphere'
  | 'editorial'
  | 'geometric'
  | 'dimensional'
  | 'botanical'
  | 'tech'
  | 'retro'
  | 'ui-utility';

export type SurfaceTheme = 'light' | 'dark' | 'both';

export type HarmonyMode =
  | 'analogous'
  | 'complementary'
  | 'split'
  | 'triadic'
  | 'monochrome';

export type SetCohesion = 'tight' | 'balanced' | 'playful' | 'eclectic';

export type VariationConfig =
  | number
  | {
      /** 0..1 intensity of deterministic slider randomization around base params. */
      amount: number;
      /** Also randomize select controls (leafShape, blossoms, motif, style, etc.). */
      varySelects?: boolean;
      /** Also randomize toggle controls (veins, curvedEdges, hardShadow, etc.). */
      varyToggles?: boolean;
    };

export type MotionPreset = 'none' | 'float' | 'breathe' | 'spin' | 'drift';
export type MotionSpeed = 'slow' | 'medium' | 'brisk';
export type EdgeFadeMode =
  | 'none'
  | 'radial'
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'horizontal'
  | 'vertical';
export type SvgFitMode = 'contain' | 'cover' | 'stretch';
export type BleedConfig =
  | boolean
  | number
  | { top?: number; right?: number; bottom?: number; left?: number };

export type PreviewContextId =
  | 'element'
  | 'grid'
  | 'hero'
  | 'features'
  | 'bento'
  | 'divider'
  | 'mask';

export interface Palette {
  id: string;
  name: string;
  theme: SurfaceTheme;
  background: string;
  colors: string[];
}

export interface PolishOptions {
  /** Film grain overlay opacity in [0, 0.09]. 0 disables grain. */
  grain: number;
  /** Subtle drop shadow for standalone shapes. */
  shadow: boolean;
  /** Omit canvas background fill when true. */
  transparentBg: boolean;
  /** Optional declarative CSS @keyframes motion embedded inside the SVG. */
  motion: MotionPreset;
  /** Animation duration cadence when motion !== 'none'. */
  motionSpeed: MotionSpeed;
  /** Optional directional or radial SVG alpha fade mask for seamless layout blending. */
  edgeFade?: EdgeFadeMode;
}

export const DEFAULT_POLISH: PolishOptions = {
  grain: 0,
  shadow: false,
  transparentBg: true,
  motion: 'none',
  motionSpeed: 'slow',
  edgeFade: 'none',
};

export type ControlGroup = 'shape' | 'style' | 'layout';

export type ControlDef<P> =
  | {
      key: keyof P & string;
      label: string;
      type: 'slider';
      min: number;
      max: number;
      step: number;
      unit?: string;
      group?: ControlGroup;
      /** Progressive disclosure predicate: control is shown only when this returns true. */
      when?: (params: P) => boolean;
    }
  | {
      key: keyof P & string;
      label: string;
      type: 'toggle';
      group?: ControlGroup;
      when?: (params: P) => boolean;
    }
  | {
      key: keyof P & string;
      label: string;
      type: 'select';
      options: readonly { value: string; label: string }[];
      group?: ControlGroup;
      when?: (params: P) => boolean;
    };

export interface Preset<P> {
  id: string;
  name: string;
  theme: SurfaceTheme;
  seed: string;
  paletteId: string;
  params: Partial<P>;
  polish?: Partial<PolishOptions>;
}

export interface GenerateContext<P> {
  rng: Rng;
  seed: string;
  idPrefix: string;
  width: number;
  height: number;
  params: P;
  palette: Palette;
}

export interface ElementGenerator<
  P extends Record<string, unknown> = Record<string, unknown>,
> {
  id: string;
  name: string;
  shortName: string;
  description: string;
  category: ElementCategory;
  defaultSize: { width: number; height: number };
  /** Preferred website context preview mode for this element. */
  defaultContext: PreviewContextId;
  /** Whether standalone transparent background is preferred by default. */
  defaultTransparentBg: boolean;
  defaults: P;
  controls: readonly ControlDef<P>[];
  presets: readonly Preset<P>[];
  generate(ctx: GenerateContext<P>): SvgScene;
}

export interface RenderRequest<
  P extends Record<string, unknown> = Record<string, unknown>,
> {
  generatorId: string;
  seed: string;
  params?: Partial<P>;
  palette: Palette;
  width?: number;
  height?: number;
  polish?: Partial<PolishOptions>;
  /**
   * Print-style edge bleed: crops the viewBox inward (`true` = 0.14, `0..0.35`,
   * or per-side `{ top, right, bottom, left }`) so artwork extends beyond outer
   * viewport edges while keeping interior edges unclipped.
   */
  bleed?: BleedConfig;
  /**
   * Responsive SVG fitting mode:
   * - `'contain'` (`xMidYMid meet`)
   * - `'cover'` (`xMidYMid slice` — full-bleed responsive crop without squishing)
   * - `'stretch'` (`none`)
   */
  fit?: SvgFitMode;
  /**
   * Deterministic parameter variation (`0..1` or `{ amount, varySelects, varyToggles }`).
   * Jitters active controls around `params` using the seed while staying within clamped bounds.
   */
  variation?: VariationConfig;
}
