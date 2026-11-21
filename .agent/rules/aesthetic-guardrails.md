# Aesthetic Guardrails (Designer-Made Without an Illustrator)

Procedural math looks "programmer-made" when randomness is unconstrained. Enforce these design constraints across all generators, presets, and palettes.

## 1. Clamp Parameter Sweet Spots
- Design every slider so that **100% of its range produces usable graphics** — never expose extreme values that cause self-intersecting loops, jagged spikes, or unreadable overlap.
- Example safe bounds:
  - Organic blobs: `5–10` vertices, radial variance `0.10–0.35`, curve smoothness `0.75–1.15`.
  - Layered waves: `2–5` layers, `1–4` wave peaks, amplitude `12%–30%` of height.
  - Bauhaus grids: `3×3` to `6×6` cells, max `4` palette colors active at once.
  - Film grain overlay: opacity `0.03–0.09` (`baseFrequency` `0.65–0.9`).

## 2. Optical Padding & Framing
- Standalone objects (blobs, badges, squiggles, isometric stacks, rings) must stay inside an `8%–12%` safe margin around the `viewBox` so curves and stroke widths never clip against edges.
- Full-bleed elements (waves, aurora glows, topographic backgrounds, seamless patterns) must intentionally bleed past or flush-fit the `viewBox` edges (`-2%` to `102%`) so there are zero accidental 1px gaps.

## 3. Color Discipline (OKLCH First)
- Never pick independent random RGB channels.
- Constrain each composition to:
  - `1` background tone (or transparent)
  - `1–3` harmonious accent colors
  - Optional derived tints/shades computed in OKLCH by stepping `L` (lightness) smoothly while slightly reducing `C` (chroma) at very light/dark extremes to avoid neon clipping.
- Every preset must explicitly work cleanly on **either** a light surface (`#ffffff` / `#f8fafc`) or a dark surface (`#09090b` / `#0f172a`), tagged with `theme: 'light' | 'dark' | 'both'`.

## 4. Stroke & Corner Harmony
- Prefer `stroke-linecap="round"` and `stroke-linejoin="round"` for organic and editorial elements (squiggles, arrows, topo contours, ripples).
- Keep stroke weights proportional to `min(width, height)` (e.g., `0.4%–1.5%`) so designs scale consistently across aspect ratios.

## 5. Presets First, Tweaks Second
- Every generator must ship with `5+` distinct, named presets (e.g., *Soft SaaS Glow*, *Editorial Paper*, *Swiss Bauhaus*, *Midnight Glass*, *Minimal Ink*) so users immediately see high-craft results before touching a single slider.

