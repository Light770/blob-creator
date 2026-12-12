import type { Rng } from './prng';

export interface PrintPalette {
  id: string;
  name: string;
  paper: string;
  inkPrimary: string;
  inkSecondary: string;
  inkAccent: string;
  isDarkPaper?: boolean;
}

export type PrintControlDef<P> =
  | {
      key: keyof P & string;
      label: string;
      type: 'slider';
      min: number;
      max: number;
      step: number;
      unit?: string;
      group?: 'composition' | 'medium' | 'paper';
      when?: (params: P) => boolean;
    }
  | {
      key: keyof P & string;
      label: string;
      type: 'toggle';
      group?: 'composition' | 'medium' | 'paper';
      when?: (params: P) => boolean;
    }
  | {
      key: keyof P & string;
      label: string;
      type: 'select';
      options: readonly { value: string; label: string }[];
      group?: 'composition' | 'medium' | 'paper';
      when?: (params: P) => boolean;
    };

export interface PrintPreset<P> {
  id: string;
  name: string;
  seed: string;
  paletteId: string;
  aspectId: AspectRatioId;
  params: Partial<P>;
}

export type AspectRatioId = '1:1' | '1:2' | '3:4' | '4:3' | '16:9';

export interface PrintInitContext<P> {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** Resolution-independent scale factor (minDim / 1000). */
  unit: number;
  rng: Rng;
  seed: string;
  palette: PrintPalette;
  params: P;
}

/**
 * Progressive deterministic Canvas generator session.
 * `step(budgetSteps)` advances the etching by up to `budgetSteps` and returns
 * progress in `[0, 1]`. Calling `step` repeatedly until `1` produces byte-identical
 * output whether animated live at 60fps or rendered synchronously for 4K PNG export.
 */
export interface PrintSession {
  totalSteps: number;
  completedSteps: number;
  step(budgetSteps: number): number;
}

export interface PrintGenerator<
  P extends Record<string, unknown> = Record<string, unknown>,
> {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  defaultAspect: AspectRatioId;
  defaults: P;
  controls: readonly PrintControlDef<P>[];
  presets: readonly PrintPreset<P>[];
  createSession(init: PrintInitContext<P>): PrintSession;
}

