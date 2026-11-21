import { clamp, makeIdPrefix } from './format';
import { auroraGenerator } from './generators/aurora';
import { bauhausGenerator } from './generators/bauhaus';
import { blobGenerator } from './generators/blob';
import { burstGenerator } from './generators/burst';
import { dotFieldGenerator } from './generators/dotfield';
import { isometricGenerator } from './generators/isometric';
import { lowPolyGenerator } from './generators/lowpoly';
import { maskGenerator } from './generators/mask';
import { meshGridGenerator } from './generators/mesh';
import { patternGenerator } from './generators/pattern';
import { ribbonGenerator } from './generators/ribbon';
import { ringsGenerator } from './generators/rings';
import { squiggleGenerator } from './generators/squiggle';
import { topoGenerator } from './generators/topo';
import { wavesGenerator } from './generators/waves';
import { applyPolish } from './polish/applyPolish';
import { createRng } from './prng';
import type { SvgScene } from './scene';
import { DEFAULT_POLISH } from './types';
import type {
  ControlDef,
  ElementGenerator,
  PolishOptions,
  RenderRequest,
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
  maskGenerator,
  patternGenerator,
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

/**
 * End-to-end pure deterministic rendering pipeline:
 * seed + params + palette + polish -> SvgScene AST
 */
export function renderElement(request: RenderRequest): SvgScene {
  const generator = getGenerator(request.generatorId);
  const seed = request.seed.trim() || 'blob-01';
  const width = clamp(request.width ?? generator.defaultSize.width, 64, 4096);
  const height = clamp(request.height ?? generator.defaultSize.height, 64, 4096);
  const params = sanitizeParams(generator, request.params);
  const polish: PolishOptions = {
    ...DEFAULT_POLISH,
    transparentBg: generator.defaultTransparentBg,
    ...request.polish,
  };

  const idPrefix = makeIdPrefix(generator.id, seed);
  const rng = createRng(`${generator.id}::${seed}`);

  const rawScene = generator.generate({
    rng,
    seed,
    idPrefix,
    width,
    height,
    params,
    palette: request.palette,
  });

  return applyPolish(rawScene, polish, request.palette);
}
