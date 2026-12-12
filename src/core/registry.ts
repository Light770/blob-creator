import { clamp, fmt, makeIdPrefix } from './format';
import { auroraGenerator } from './generators/aurora';
import { bauhausGenerator } from './generators/bauhaus';
import { blobGenerator } from './generators/blob';
import { burstGenerator } from './generators/burst';
import { cellularGenerator } from './generators/cellular';
import { circuitGenerator } from './generators/circuit';
import { constellationGenerator } from './generators/constellation';
import { dotFieldGenerator } from './generators/dotfield';
import { frameGenerator } from './generators/frame';
import { guillocheGenerator } from './generators/guilloche';
import { isometricGenerator } from './generators/isometric';
import { leafGenerator } from './generators/leaf';
import { lowPolyGenerator } from './generators/lowpoly';
import { maskGenerator } from './generators/mask';
import { memphisGenerator } from './generators/memphis';
import { meshGridGenerator } from './generators/mesh';
import { opArtGenerator } from './generators/opart';
import { patternGenerator } from './generators/pattern';
import { ribbonGenerator } from './generators/ribbon';
import { ringsGenerator } from './generators/rings';
import { squiggleGenerator } from './generators/squiggle';
import { terrazzoGenerator } from './generators/terrazzo';
import { topoGenerator } from './generators/topo';
import { wavesGenerator } from './generators/waves';
import { weaveGenerator } from './generators/weave';
import { woodcutGenerator } from './generators/woodcut';
import { applyPolish } from './polish/applyPolish';
import { createRng } from './prng';
import type { SvgScene } from './scene';
import { DEFAULT_POLISH } from './types';
import type {
  ControlDef,
  ElementGenerator,
  OutputMode,
  PolishOptions,
  RenderRequest,
  VariationConfig,
} from './types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyElementGenerator = ElementGenerator<any>;

export const GENERATORS: readonly AnyElementGenerator[] = [
  blobGenerator,
  wavesGenerator,
  ribbonGenerator,
  auroraGenerator,
  ringsGenerator,
  topoGenerator,
  squiggleGenerator,
  bauhausGenerator,
  lowPolyGenerator,
  burstGenerator,
  isometricGenerator,
  dotFieldGenerator,
  meshGridGenerator,
  leafGenerator,
  cellularGenerator,
  circuitGenerator,
  constellationGenerator,
  opArtGenerator,
  memphisGenerator,
  maskGenerator,
  patternGenerator,
  terrazzoGenerator,
  guillocheGenerator,
  weaveGenerator,
  frameGenerator,
  woodcutGenerator,
];

const GENERATOR_MAP = new Map<string, AnyElementGenerator>(
  GENERATORS.map((g) => [g.id, g]),
);

export function listGenerators(): readonly AnyElementGenerator[] {
  return GENERATORS;
}

export function getGenerator(id: string): AnyElementGenerator {
  return GENERATOR_MAP.get(id) ?? blobGenerator;
}

/** Sanitizes and clamps arbitrary params against a generator's control schema. */
export function sanitizeParams<P extends Record<string, unknown>>(
  generator: ElementGenerator<P>,
  incoming?: Partial<P>,
): P {
  const result: Record<string, unknown> = { ...generator.defaults };
  if (!incoming) return result as P;

  const controls = generator.controls as readonly ControlDef<P>[];

  // Pass 1: resolve selects & toggles first so `when(params)` predicates see final subtype
  for (const ctrl of controls) {
    if (ctrl.type === 'slider') continue;
    const raw = incoming[ctrl.key];
    if (raw === undefined) continue;
    if (ctrl.type === 'toggle') {
      result[ctrl.key] = Boolean(raw);
    } else if (ctrl.type === 'select') {
      const valid = ctrl.options.some((o) => o.value === String(raw));
      if (valid) result[ctrl.key] = String(raw);
    }
  }

  // Pass 2: clamp sliders honoring active `when(params)` subtype bounds
  for (const ctrl of controls) {
    if (ctrl.type !== 'slider') continue;
    if (ctrl.when && !ctrl.when(result as P)) continue;
    const raw = incoming[ctrl.key];
    if (raw === undefined) continue;
    const num = typeof raw === 'number' ? raw : Number(raw);
    if (Number.isFinite(num)) {
      result[ctrl.key] = clamp(num, ctrl.min, ctrl.max);
    }
  }

  return result as P;
}

const PRESERVED_VARIATION_KEYS = new Set([
  'scale',
  'blur',
  'frame',
  'fadeEdge',
  'stretch',
  'flip',
  'tileSize',
]);

/**
 * Deterministically varies a generator's active parameters from a seed while
 * strictly respecting every control's clamped aesthetic bounds and `when()` rules.
 */
export function applyParamVariation<P extends Record<string, unknown>>(
  generator: ElementGenerator<P>,
  baseParams: P,
  seed: string,
  variation: VariationConfig,
): P {
  const amount = clamp(
    typeof variation === 'number' ? variation : variation.amount,
    0,
    1,
  );
  if (amount <= 0.001) return baseParams;

  const varySelects =
    typeof variation === 'number' ? amount >= 0.7 : Boolean(variation.varySelects);
  const varyToggles =
    typeof variation === 'number' ? amount >= 0.45 : Boolean(variation.varyToggles);

  const vRng = createRng(`${generator.id}::vary::${seed}`);
  const next: Record<string, unknown> = { ...baseParams };
  const controls = generator.controls as readonly ControlDef<P>[];

  // Pass 1: selects & toggles (respecting framing stability)
  for (const ctrl of controls) {
    if (ctrl.type === 'slider') continue;
    if (ctrl.when && !ctrl.when(next as P)) continue;
    if (PRESERVED_VARIATION_KEYS.has(ctrl.key) && amount < 0.9) continue;

    if (ctrl.type === 'select' && varySelects && ctrl.options.length > 1) {
      if (vRng.chance(0.45 + amount * 0.45)) {
        next[ctrl.key] = vRng.pick(ctrl.options).value;
      }
    } else if (ctrl.type === 'toggle' && varyToggles) {
      if (vRng.chance(0.35 + amount * 0.35)) {
        next[ctrl.key] = vRng.chance(0.5);
      }
    }
  }

  // Pass 2: sliders (honoring active subtype predicates from Pass 1)
  for (const ctrl of controls) {
    if (ctrl.type !== 'slider') continue;
    if (ctrl.when && !ctrl.when(next as P)) continue;
    if (PRESERVED_VARIATION_KEYS.has(ctrl.key) && amount < 0.9) continue;

    const curr = Number(next[ctrl.key]);
    if (!Number.isFinite(curr)) continue;
    const span = ctrl.max - ctrl.min;
    const delta = vRng.range(-span * amount * 0.55, span * amount * 0.55);
    const snapped = Math.round((curr + delta) / ctrl.step) * ctrl.step;
    next[ctrl.key] = Number(clamp(snapped, ctrl.min, ctrl.max).toFixed(4));
  }

  return sanitizeParams(generator, next as Partial<P>);
}

/**
 * Generates a complete, clamped, deterministic randomized parameter object for any generator.
 */
export function randomizeParams(
  generatorId: string,
  seed: string,
  options: {
    baseParams?: Record<string, unknown>;
    variation?: VariationConfig;
  } = {},
): Record<string, unknown> {
  const generator = getGenerator(generatorId);
  const base = sanitizeParams(generator, options.baseParams);
  const variation: VariationConfig = options.variation ?? {
    amount: 0.75,
    varySelects: true,
    varyToggles: true,
  };
  return applyParamVariation(generator, base, seed, variation);
}

/**
 * End-to-end pure deterministic rendering pipeline:
 * seed + params + palette + polish -> SvgScene AST
 */
export function renderElement(request: RenderRequest): SvgScene {
  const generator = getGenerator(request.generatorId);
  const seed = request.seed.trim() || 'blob-01';
  const width = clamp(request.width ?? generator.defaultSize.width, 64, 4096);
  const height = clamp(request.height ?? generator.defaultSize.height, 64, 4096);
  const sanitized = sanitizeParams(generator, request.params);
  const params = request.variation
    ? applyParamVariation(generator, sanitized, seed, request.variation)
    : sanitized;
  const polish: PolishOptions = {
    ...DEFAULT_POLISH,
    transparentBg: generator.defaultTransparentBg,
    ...request.polish,
  };

  const tileable = Boolean(request.tileable && generator.supportsTileable);
  const outputMode: OutputMode =
    request.outputMode === 'height' && generator.supportsHeightMap
      ? 'height'
      : 'color';

  const idPrefix = makeIdPrefix(
    generator.id,
    `${seed}:${width}x${height}:${JSON.stringify(params)}:${request.palette.background}:${request.palette.colors.join(',')}:${JSON.stringify(polish)}:${tileable ? 'tile' : ''}:${outputMode}`,
  );
  const rng = createRng(`${generator.id}::${seed}`);

  const rawScene = generator.generate({
    rng,
    seed,
    idPrefix,
    width,
    height,
    params,
    palette: request.palette,
    tileable,
    outputMode,
  });

  if (outputMode === 'height') {
    rawScene.meta.outputMode = 'height';
  }

  const polished = applyPolish(rawScene, polish, request.palette);

  // Print-style bleed trims the viewBox inward (uniform or per-side) so geometry
  // extends past outer viewport edges without slicing interior edges
  let bTop = 0;
  let bRight = 0;
  let bBottom = 0;
  let bLeft = 0;
  if (request.bleed === true) {
    bTop = bRight = bBottom = bLeft = 0.14;
  } else if (typeof request.bleed === 'number' && Number.isFinite(request.bleed)) {
    const r = clamp(request.bleed, 0, 0.35);
    bTop = bRight = bBottom = bLeft = r;
  } else if (request.bleed && typeof request.bleed === 'object') {
    bTop = clamp(request.bleed.top ?? 0, 0, 0.35);
    bRight = clamp(request.bleed.right ?? 0, 0, 0.35);
    bBottom = clamp(request.bleed.bottom ?? 0, 0, 0.35);
    bLeft = clamp(request.bleed.left ?? 0, 0, 0.35);
  }

  let viewBox = polished.viewBox;
  if (bTop > 0 || bRight > 0 || bBottom > 0 || bLeft > 0) {
    const bx = width * bLeft;
    const by = height * bTop;
    const bw = Math.max(1, width * (1 - bLeft - bRight));
    const bh = Math.max(1, height * (1 - bTop - bBottom));
    viewBox = `${fmt(bx)} ${fmt(by)} ${fmt(bw)} ${fmt(bh)}`;
  }

  const preserveAspectRatio =
    request.fit === 'cover'
      ? 'xMidYMid slice'
      : request.fit === 'contain'
        ? 'xMidYMid meet'
        : request.fit === 'stretch'
          ? 'none'
          : polished.preserveAspectRatio;

  if (viewBox !== polished.viewBox || preserveAspectRatio !== polished.preserveAspectRatio) {
    return {
      ...polished,
      viewBox,
      preserveAspectRatio,
    };
  }

  return polished;
}
