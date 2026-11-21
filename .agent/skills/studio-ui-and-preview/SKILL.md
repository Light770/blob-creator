---
name: studio-ui-and-preview
description: >-
  Guides the design and implementation of the interactive web studio UI:
  schema-driven parameter controls, curated preset bar, palette switcher,
  URL state sharing, one-click export bar, and real-world website context
  previews (Hero, Bento Card, Section Divider, Avatar Mask in Light & Dark
  surfaces). Use this skill when building or refining src/app/.
---

# Studio UI & Website Context Preview

Build a crisp, fast, minimal creative tool where users get designer-grade results on click #1 and can immediately judge how an element looks on a real webpage.

## Steps

1. **Design the 3-Region Studio Layout**:
   - **Left Sidebar (Element Catalog & Presets):** Grouped by category (`Organic`, `Atmosphere`, `Geometric`, `UI Utility`) with mini live SVG thumbnails and a quick Preset strip for the active element.
   - **Center Stage (Live Canvas + Context Switcher):**
     - **Toolbar:** `Shuffle Seed` (hotkey `Space`), `Seed Input`, `Aspect Ratio / Size` selector, **Surface Toggle** (`Light` / `Dark` / `Checkerboard`), and **Context Mode** selector.
     - **Preview Stage:** Smooth 60fps SVG preview rendered directly from `SvgScene` (no slow string re-parsing on every slider drag).
   - **Right Inspector (Auto-Generated Controls + Polish + Export):**
     - Render sliders, toggles, and selects dynamically from `generator.controls`.
     - **Palette Picker:** Curated palette swatches + `Shuffle OKLCH Harmony` button + individual color overrides.
     - **Polish Section:** Grain slider (`0–10%`), Soft Shadow toggle, Transparent Background toggle.
     - **Sticky Export Bar:** One-click copy/download buttons for `Copy SVG`, `Download SVG`, `Copy JSX`, `Copy CSS`, and `Export PNG (2x)`.

2. **Build Real-World Website Context Previews (`src/app/preview/ContextPreview.tsx`)**:
   Let users toggle between:
   - **Isolated Canvas:** Clean centered preview with subtle grid/checkerboard.
   - **SaaS Hero:** Renders the element behind/beside clean headline typography + CTA buttons.
   - **Bento Card:** Renders the element inside a rounded UI card surface.
   - **Section Divider:** Full-width top/bottom band between two contrasting website sections (ideal for waves).
   - **Image Mask:** Applies the element's `clipPath` over a sample gradient/photo card (ideal for blobs, squircles, scalloped badges).

3. **Wire URL State Synchronization (`src/app/state/urlState.ts`)**:
   - Serialize `{ generatorId, seed, paletteId, params, polish }` into compact URL search params (debounced `250ms` with `history.replaceState`) so every creation has an instant shareable link and survives page reload.
   - Validate and clamp all parsed URL parameters against `generator.defaults` and `generator.controls` so malformed links never crash the app.

4. **Keyboard Shortcuts & Micro-Polish**:
   - `Space` (when not focused in an input): shuffle seed.
   - `Cmd/Ctrl + C` (when no text selected): copy SVG with a subtle toast confirmation.
   - Keep slider dragging silky smooth (`requestAnimationFrame` or synchronous pure-TS generation < 5ms).

## Validation

1. Run `npm run build` and `npx tsc --noEmit`.
2. Open the dev server in a browser and verify:
   - Every generator renders without console warnings or layout overflow on desktop and mobile widths.
   - Dragging every control slider to min and max produces clean, clipped-free visuals.
   - Switching `Light` / `Dark` surfaces and all Context Modes looks sharp.
   - Reloading a shared URL reproduces the exact SVG.

