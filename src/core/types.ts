import type { Rng } from './prng';
import type { SvgScene } from './scene';

export type ElementCategory =
  | 'organic'
  | 'atmosphere'
  | 'editorial'
  | 'geometric'
  | 'dimensional'
  | 'ui-utility';

export type SurfaceTheme = 'light' | 'dark' | 'both';

export type HarmonyMode =
  | 'analogous'
  | 'complementary'
  | 'split'
  | 'triadic'
  | 'monochrome';

export type SetCohesion = 'tight' | 'balanced' | 'playful';

export type MotionPreset = 'none' | 'float' | 'breathe' | 'spin' | 'drift';
export type MotionSpeed = 'slow' | 'medium' | 'brisk';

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
}

export const DEFAULT_POLISH: PolishOptions = {
  grain: 0,
  shadow: false,
  transparentBg: true,
  motion: 'none',
  motionSpeed: 'slow',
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
}
