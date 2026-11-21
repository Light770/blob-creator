# Core Engine Contracts & Reference Implementations

## 1. Deterministic PRNG (`src/core/prng.ts`)

Use FNV-1a (32-bit) + Mulberry32 so outputs are fast, zero-dependency, and portable across languages.

```ts
export interface Rng {
  next(): number; // [0, 1)
  range(min: number, max: number): number;
  int(min: number, max: number): number; // inclusive
  chance(probability: number): boolean; // 0..1
  pick<T>(items: readonly T[]): T;
  shuffle<T>(items: readonly T[]): T[];
  fork(namespace: string): Rng; // isolated child stream
}

export function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function hashHex(input: string): string {
  return hashSeed(input).toString(16).padStart(8, '0').slice(0, 6);
}

export function createRng(seed: string): Rng {
  let state = hashSeed(seed);
  const next = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    range: (min, max) => min + next() * (max - min),
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    chance: (p) => next() < p,
    pick: (items) => items[Math.floor(next() * items.length)],
    shuffle: (items) => {
      const arr = [...items];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
    fork: (ns) => createRng(`${seed}::${ns}`),
  };
}
```

## 2. SVG Scene AST (`src/core/scene.ts`)

```ts
export type SvgAttrValue = string | number | boolean | undefined;

export interface SvgNode {
  tag: string;
  attrs?: Record<string, SvgAttrValue>;
  children?: SvgNode[];
  text?: string;
}

export interface SvgScene {
  width: number;
  height: number;
  viewBox?: string; // defaults to `0 0 ${width} ${height}`
  preserveAspectRatio?: string;
  idPrefix: string; // e.g. `bc-${hashHex(generatorId + ':' + seed)}`
  defs: SvgNode[];
  nodes: SvgNode[];
  meta?: {
    generatorId: string;
    seed: string;
    clipPathId?: string; // populated by mask/badge generators
  };
}
```

## 3. Generator & Control Schema (`src/core/types.ts`)

```ts
export type ElementCategory =
  | 'organic'
  | 'atmosphere'
  | 'geometric'
  | 'ui-utility';

export interface Palette {
  id: string;
  name: string;
  theme: 'light' | 'dark' | 'both';
  background: string; // hex or 'transparent'
  colors: string[]; // 3-5 ordered harmonious hex colors
}

export interface PolishOptions {
  grain: number; // 0..0.1 (0 disables grain filter)
  blur: number; // 0..100 (optional global softness)
  shadow: boolean;
  transparentBg: boolean;
}

export type ControlDef<P> =
  | {
      key: keyof P & string;
      label: string;
      type: 'slider';
      min: number;
      max: number;
      step: number;
      unit?: string;
    }
  | {
      key: keyof P & string;
      label: string;
      type: 'toggle';
    }
  | {
      key: keyof P & string;
      label: string;
      type: 'select';
      options: { value: string; label: string }[];
    };

export interface Preset<P> {
  id: string;
  name: string;
  theme: 'light' | 'dark' | 'both';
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

export interface ElementGenerator<P extends Record<string, unknown>> {
  id: string;
  name: string;
  description: string;
  category: ElementCategory;
  defaultSize: { width: number; height: number };
  defaults: P;
  controls: ControlDef<P>[];
  presets: Preset<P>[];
  generate(ctx: GenerateContext<P>): SvgScene;
}
```

## 4. Number Formatting (`src/core/format.ts`)

```ts
export function fmt(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '0';
  const rounded = Number(n.toFixed(decimals));
  return Math.abs(rounded) < 1e-6 ? '0' : String(rounded);
}
```

