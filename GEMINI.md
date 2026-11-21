# Blob Creator — Procedural Web SVG Generator

## Project Vision

Build a deterministic, zero-illustrator generator of clean, designer-grade SVG elements for modern websites: organic blobs, layered wave dividers, aurora/mesh glows, Bauhaus/Truchet grids, topographic contours, isometric stacks, concentric rings, minimal editorial squiggles/arrows, squircle/scallop masks, dot fields, and seamless CSS patterns.

## Core Architecture Rules

1. **100% Deterministic Seeding (Zero `Math.random()`):**
   - Never call `Math.random()` inside any generator, color helper, or polish stage.
   - All randomness must flow from the seeded `FNV-1a` + `Mulberry32` PRNG provided in `GenerateContext`.
   - Identical `{ generatorId, seed, params, palette, width, height, polish }` inputs must produce byte-identical SVG output.

2. **Pure Generators Returning an SVG AST (`SvgScene`), Never Raw Strings:**
   - Generators live in `src/core/generators/<id>.ts` and return a typed `SvgScene` tree (`viewBox`, `defs`, `nodes`).
   - Rendering (live UI preview) and exporting (SVG, React JSX, CSS data URI, CSS `clip-path`, PNG/WebP) all serialize from `SvgScene`.

3. **Strict Decoupling Between Engine and App:**
   - `src/core/` must stay pure TypeScript with **zero** React, DOM, `window`, or `document` imports so it remains unit-testable and publishable as an npm package or HTTP API later.
   - `src/app/` consumes `src/core/` via the generator registry and control schemas.

4. **Schema-Driven Controls & Curated Presets:**
   - Every generator exports typed `defaults`, `controls: ControlDef<P>[]` (with tightly clamped aesthetic bounds), and at least `5` curated `presets`.
   - The studio UI renders parameter controls dynamically from `controls` instead of duplicating per-generator form boilerplate.

## Canonical Repository Structure

```text
src/
├── core/
│   ├── prng.ts               # FNV-1a hash + Mulberry32 PRNG + rng helpers
│   ├── scene.ts              # SvgScene AST types & helper builders
│   ├── types.ts              # ElementGenerator, ControlDef, Preset, Palette
│   ├── color/                # OKLCH conversions, harmonies, curated palettes
│   ├── polish/               # Grain, glow blur, shadow, framing <defs> passes
│   ├── exporters/            # SVG, JSX, CSS data-URI, clip-path, PNG helpers
│   ├── generators/           # One pure file per procedural element type
│   └── registry.ts           # Central generator lookup & metadata list
└── app/
    ├── state/                # Seed, params, preset, URL hash/query sync
    ├── components/           # Schema-driven control panel, palette picker, export bar
    └── preview/              # Live SVG canvas + real website context previews
```

## Non-Negotiable Quality Standards

- **Numerical Hygiene:** Round every serialized SVG coordinate/numeric attribute to at most 2 decimal places (`round(n, 2)`). Never emit `NaN`, `Infinity`, or scientific notation (`1e-7`).
- **Collision-Free `<defs>` IDs:** Prefix every gradient, clipPath, pattern, and filter `id` with a short deterministic hash of the scene seed + generator ID (e.g. `bc-a4f2c1-grad-0`) so multiple exported SVGs on the same webpage never clash.
- **OKLCH Color Discipline:** Derive layered shades, isometric faces, and contrast checks in OKLCH — never random RGB.
- **Clamped Randomness:** Default and slider bounds must keep outputs in the clean "designer sweet spot" across any random seed.

## Workspace Rules & Skills

Additional focused rules live in `.agent/rules/`:
- `.agent/rules/svg-engineering.md` — SVG serialization, filter padding, ID safety, and sanitization rules.
- `.agent/rules/aesthetic-guardrails.md` — Visual proportion, palette, padding, and polish constraints.

Activate the project skills in `.agent/skills/` when working on their respective areas:
- `scaffold-core-engine` — Bootstrapping the repo and building/refactoring `src/core/`.
- `create-procedural-generator` — Adding a new math-based SVG element generator + presets + tests.
- `color-and-polish-system` — Implementing OKLCH harmonies, curated palettes, grain, glows, and shadows.
- `svg-export-pipeline` — Building SVG, React JSX, CSS data-URI, `clip-path`, and PNG/WebP exporters.
- `studio-ui-and-preview` — Building the interactive UI, schema controls, URL state, and website context previews.

## Verification Checklist Before Completing Changes

1. Run unit tests (`npm test` / `vitest run`) verifying determinism (same seed = identical output, different seeds = distinct output) and finite geometry (no `NaN`/`Infinity`).
2. Run TypeScript typecheck (`npx tsc --noEmit`) with zero errors.
3. Verify exported SVG parses cleanly as valid XML with `xmlns="http://www.w3.org/2000/svg"` and `viewBox`.
4. Visually verify any new generator or UI change across multiple random seeds and both light and dark preview surfaces.

