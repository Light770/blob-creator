---
name: color-and-polish-system
description: >-
  Implements OKLCH color space math, curated designer palettes, tonal ramp
  generation, contrast guards, and reusable SVG polish passes (film grain
  turbulence, soft aurora blur, drop shadows, radial edge fade). Use this skill
  when building or tuning src/core/color/ or src/core/polish/.
---

# Color & Polish System

Make pure-math vector geometry look editorial and cohesive through perceptually uniform color math and subtle SVG `<defs>` finish layers.

## Palette & Filter Reference

Read [palettes-and-filters.md](./references/palettes-and-filters.md) for curated starter palettes, OKLCH lightness/chroma bands, and tested SVG filter definitions.

## Steps

1. **Build OKLCH Color Utilities (`src/core/color/oklch.ts`)**:
   - Provide `hexToOklch(hex)`, `oklchToHex({ l, c, h })` (with gamut clamping so out-of-gamut sRGB colors smoothly reduce chroma `c` without shifting hue `h`).
   - Provide `makeTonalRamp(baseHex, count, spread)` for layered waves, concentric rings, and isometric faces (stepping `L` evenly while tapering `C` gently near `L < 0.25` and `L > 0.88`).
   - Provide `generateHarmony(rng, mode, theme)` supporting `'analogous'`, `'complementary'`, `'split'`, `'triadic'`, and `'monochrome'` in OKLCH.
   - Provide `contrastRatio(hexA, hexB)` (WCAG relative luminance) to guarantee foreground accents remain legible against `palette.background`.

2. **Curate Starter Palettes (`src/core/color/palettes.ts`)**:
   - Ship at least `12–20` hand-curated palettes spanning `light`, `dark`, and `both` themes (SaaS Modern, Editorial Paper, Midnight Aurora, Swiss Bauhaus, Botanical, Soft Pastel, Monochrome Ink).
   - Ensure every palette has a clean `background` plus `4–5` ordered accent colors.

3. **Implement Modular Polish Pipeline (`src/core/polish/applyPolish.ts`)**:
   - Accept `(scene: SvgScene, polish: PolishOptions, palette: Palette): SvgScene`.
   - Never mutate the input `scene`; return a new `SvgScene`.
   - **Background layer:** Unless `polish.transparentBg` is true (or generator already owns a full-bleed background), prepend a `<rect width="100%" height="100%" fill="...">`.
   - **Soft Shadow (`polish.shadow`):** Attach a gentle `<feDropShadow>` filter with expanded bounds (`x="-30%" y="-30%" width="160%" height="160%"`).
   - **Film Grain (`polish.grain > 0`):** Append a deterministic `<filter>` using `<feTurbulence type="fractalNoise">` + `<feColorMatrix type="saturate" values="0" />` rendered on a top overlay `<rect>` at `opacity: polish.grain` (clamped `0..0.10`) with `mix-blend-mode="overlay"` or `"soft-light"`.

4. **Test Color & Polish Invariants**:
   - Assert `hexToOklch -> oklchToHex` round-trips cleanly within `±2` per RGB channel for valid sRGB colors.
   - Assert tonal ramps remain monotonically ordered in lightness `L`.
   - Assert every polish filter uses `${scene.idPrefix}-...` IDs and expanded filter bounds.

## Validation

- Run `npx vitest run` and `npx tsc --noEmit`.
- Visually inspect grain + glow filters in Chrome/Firefox/Safari (ensure `<filter>` bounds never show rectangular clipping seams).

