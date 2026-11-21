---
name: scaffold-core-engine
description: >-
  Bootstraps the procedural SVG web element generator repository and implements
  the deterministic core engine (FNV-1a + Mulberry32 PRNG, SvgScene AST,
  typed generator registry, control schemas, and Vitest test harness).
  Use this skill when initializing the project from scratch or refactoring
  the foundational architecture under src/core/.
---

# Scaffold Core Engine

Build a clean, dependency-light TypeScript engine in `src/core/` completely decoupled from any UI framework.

## Reference Contracts

Read [core-contracts.md](./references/core-contracts.md) before writing `src/core/` modules to keep types, PRNG math, and `SvgScene` conventions consistent across all generators and exporters.

## Steps

1. **Initialize Project Toolchain** (skip if `package.json` already exists):
   - Scaffold a Vite + TypeScript project (React + Tailwind CSS recommended for the studio UI, or user's chosen framework).
   - Add `vitest` for fast unit tests and `culori` (optional, or pure OKLCH helpers) if implementing full OKLCH color space math.
   - Configure `tsconfig.json` with `"strict": true` and path alias `@core/*` -> `src/core/*`.

2. **Create the Core Modules in Dependency Order**:
   - `src/core/prng.ts`: Implement `hashSeed` (FNV-1a 32-bit), `createRng` (Mulberry32), and convenience helpers (`range`, `int`, `pick`, `chance`, `shuffle`, `subRng`).
   - `src/core/format.ts`: Implement `fmt(n, decimals = 2)`, `clamp`, `lerp`, and deterministic ID prefixing (`makeIdPrefix(generatorId, seed)`).
   - `src/core/scene.ts`: Define `SvgNode`, `SvgDef`, `SvgScene`, and tiny builder helpers (`el`, `path`, `circle`, `rect`, `group`).
   - `src/core/types.ts`: Define `Palette`, `PolishOptions`, `ControlDef`, `Preset`, `GenerateContext`, and `ElementGenerator<P>`.
   - `src/core/exporters/svg.ts`: Implement `sceneToSvg(scene, options)` serializing `SvgScene` into clean, indented or minified valid SVG XML.
   - `src/core/registry.ts`: Register generators by `id`, expose `listGenerators()`, `getGenerator(id)`, and `renderElement(request)` (which creates the seeded PRNG, invokes the generator, applies the polish pipeline, and returns the final `SvgScene`).

3. **Create a Baseline Smoke Generator (`blob`)**:
   - Wire up at least one real generator (e.g. `src/core/generators/blob.ts`) so the full pipeline (`seed -> PRNG -> SvgScene -> SVG string`) works end-to-end immediately.

4. **Write Core Unit Tests (`src/core/__tests__/`)**:
   - `prng.test.ts`: Verify identical seeds produce identical number streams, values stay in `[0, 1)`, and `subRng(namespace)` isolates streams cleanly.
   - `serializer.test.ts`: Verify attribute escaping, 2-decimal rounding, zero `NaN`/`Infinity`, valid root `xmlns` and `viewBox`, and deterministic unique `<defs>` IDs.

## Validation

Run and verify all pass with zero errors:
- `npx tsc --noEmit`
- `npx vitest run`

