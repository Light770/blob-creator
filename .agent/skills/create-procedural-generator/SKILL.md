---
name: create-procedural-generator
description: >-
  Guides the creation of a new pure-math procedural SVG web element generator
  (blobs, layered waves, aurora glows, Bauhaus grids, topographic contours,
  isometric stacks, concentric rings, squiggles, squircle/scallop masks,
  dot fields, or repeatable patterns) with clamped controls, curated presets,
  and deterministic tests. Use this skill whenever adding or refining a
  generator in src/core/generators/.
---

# Create a Procedural SVG Generator

Follow this workflow to add a new clean, designer-grade web element generator to `src/core/generators/`.

## Geometry Reference

Consult [geometry-recipes.md](./references/geometry-recipes.md) for verified math formulas, SVG path constructions, and safe parameter bounds for all 12 element types.

## Steps

1. **Choose the Generator ID, Category & Default Aspect Ratio**:
   - Place the module at `src/core/generators/<id>.ts`.
   - Pick an appropriate `defaultSize` for the web use-case:
     - Blobs, masks, badges, Bauhaus tiles, rings: `600 × 600` (1:1)
     - Wave dividers: `1440 × 320` (wide)
     - Aurora glows, topo contours, dot fields: `1200 × 800` (3:2)
     - Seamless patterns: `120 × 120` (tile unit)

2. **Define Typed `Params` & Tightly Clamped `controls`**:
   - Keep `controls` concise (`4–7` meaningful sliders/toggles/selects).
   - Clamp every `min`/`max` inside the aesthetic sweet spot so randomizing or dragging sliders to extremes never produces broken or jagged geometry.

3. **Implement Pure `generate(ctx)`**:
   - Use ONLY `ctx.rng` (and `ctx.rng.fork('<sublayer>')` so toggling an optional layer does not scramble unrelated geometry!).
   - Prefix all `<defs>` IDs with `${ctx.idPrefix}-<name>`.
   - Respect optical padding (`8%–12%`) for standalone objects, or intentional full-bleed (`-2%..102%`) for dividers/backgrounds.
   - Format all numeric values and path data through `fmt()` (max 2 decimals, zero `NaN`/`Infinity`).

4. **Author 5+ Curated Presets**:
   - Include at least 2 light-surface presets, 2 dark-surface presets, and 1 minimal/editorial preset.
   - Pick specific seeds you have verified look balanced rather than arbitrary untested strings.

5. **Register the Generator**:
   - Export and register the generator in `src/core/registry.ts`.

6. **Write Generator Tests (`src/core/generators/__tests__/<id>.test.ts`)**:
   - **Determinism:** Calling twice with identical inputs yields strictly equal serialized SVG strings.
   - **Variety:** 5 distinct seeds yield distinct SVG strings.
   - **Finite Geometry & Extremes:** Render every preset plus min-bound and max-bound parameter extremes; assert zero `NaN`, `Infinity`, `undefined`, or `null` in output SVG.
   - **ID Isolation:** Assert two different seeds never share any `<defs>` `id` values.

## Validation

1. Run `npx vitest run` and `npx tsc --noEmit`.
2. Preview the generator in the studio across at least 6 random seeds and both light and dark surfaces, verifying zero edge clipping and balanced visual weight.

