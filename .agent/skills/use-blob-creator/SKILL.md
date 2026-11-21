---
name: use-blob-creator
description: >
  Guides AI agents in using the `blob-creator` npm package (`blob-creator`, `blob-creator/react`, and `npx blob-creator` CLI) to generate deterministic, zero-dependency procedural SVG graphics for websites, React apps, and design systems. Use whenever adding procedural backgrounds, organic blobs, wave dividers, silk ribbons, aurora glows, Bauhaus/Truchet grids, botanical leaves/flowers, Voronoi mosaics, PCB circuits, AI constellations, Op-Art, Memphis confetti, CSS masks, or seamless SVG patterns — including parameter selection, print-style edge bleed, cohesive multi-shape sets, and art-direction pairing advice.
---

# Using `blob-creator` — Procedural SVG Design & API Skill

`blob-creator` is a zero-dependency, 100% deterministic TypeScript library with **21 procedural SVG generators** across **9 categories**, **14 OKLCH curated palettes**, print-style edge bleed, directional SVG edge fades, universal parameter randomization, React components, and a local CLI/Studio.

> For the exhaustive parameter schema (every key, type, range, step, and default) of all 21 generators and 14 palettes, read [references/generators-reference.md](references/generators-reference.md).

---

## 1. Installation & Imports

```bash
npm install blob-creator
# Optional local interactive Studio or CI generation:
npx blob-creator
npx blob-creator generate bauhaus --seed hero-01 --palette swiss-bauhaus --out hero.svg
```

- **Core JS/TS (Node, Browser, Edge, SSR):** `import { createSvg, createScene, createSet, createDataUri, createClipPath, randomizeParams } from 'blob-creator';`
- **React (SSR-safe AST renderer, zero `innerHTML`):** `import { ProceduralSvg, SvgSceneView } from 'blob-creator/react';`

---

## 2. Core API Quick Reference

### React Component (`<ProceduralSvg />`)
```tsx
import { ProceduralSvg } from 'blob-creator/react';

<ProceduralSvg
  type="bauhaus"
  seed="hero-01"
  palette="swiss-bauhaus"
  width={960}
  height={720}
  params={{ style: 'truchet', gridSize: 5, trailingEnds: true }}
  bleed={{ top: 0.14, right: 0.18, bottom: 0.14, left: 0 }}
  fit="cover"
  polish={{ transparentBg: true, edgeFade: 'left' }}
  decorative
  className="h-full w-full"
/>
```

### Key Universal Options (`CreateElementOptions`)
| Option | Type | Purpose |
| :--- | :--- | :--- |
| `type` | `GeneratorId` | One of the 21 generator IDs (`blob`, `waves`, `ribbon`, `aurora`, `rings`, `topo`, `squiggle`, `bauhaus`, `lowpoly`, `burst`, `isometric`, `dotfield`, `mesh`, `leaf`, `cellular`, `circuit`, `constellation`, `opart`, `memphis`, `mask`, `pattern`) |
| `seed` | `string` | Deterministic PRNG seed — identical inputs always produce byte-identical SVG with collision-free `<defs>` IDs |
| `palette` | `string \| Palette` | Curated palette ID (e.g. `'midnight-aurora'`) or custom `{ id, name, theme, background, colors }` |
| `params` | `Record<string, unknown>` | Generator-specific controls (auto-validated and clamped) |
| `width` / `height` | `number` | `viewBox` dimensions (generators are isotropic and respect any aspect ratio) |
| `bleed` | `boolean \| number \| { top?, right?, bottom?, left? }` | **Print-style bleed**: trims `viewBox` inward (`0..0.35`, `true` = `0.14`) so geometry extends past outer viewport edges while interior edges stay intact |
| `fit` | `'contain' \| 'cover' \| 'stretch'` | Maps to SVG `preserveAspectRatio`: `'cover'` (`xMidYMid slice`) fills responsive containers edge-to-edge without distortion; `'stretch'` (`none`) is ideal for `waves` dividers |
| `variation` | `number \| { amount, varySelects?, varyToggles? }` | Deterministically randomizes active params (`0..1`) from the `seed` within clamped bounds — ideal when repeating a generator across cards/items |
| `polish` | `{ grain?, shadow?, transparentBg?, motion?, motionSpeed?, edgeFade? }` | Post-processing pass. `edgeFade` supports `'none' \| 'radial' \| 'left' \| 'right' \| 'top' \| 'bottom' \| 'horizontal' \| 'vertical'` inside pure SVG `<mask>` |

### Cohesive Sets & CSS Utilities
```ts
// 1–20 harmonious sibling shapes from one seed ('tight' | 'balanced' | 'playful' | 'eclectic')
const items = createSet({
  type: 'leaf',
  seed: 'botanical-01',
  count: 6,
  cohesion: 'eclectic', // varies stem lengths, rotations, leaf shapes, blossoms
  palette: 'botanical-sage',
});

// Seamless CSS background-image data URI (best with type: 'pattern')
const bgUrl = createDataUri({ type: 'pattern', seed: 'grid-01', params: { motif: 'crosses', tileSize: 32 } });

// Responsive CSS clip-path for images/avatars (best with 'mask' or 'blob')
const { cssPathRule } = createClipPath({ type: 'mask', seed: 'badge-1', params: { shape: 'squircle' } });

// Standalone randomized params object
const params = randomizeParams('memphis', 'slide-04', { variation: { amount: 0.7, varySelects: true } });
```

---

## 3. Art Direction — What to Use Where

| UI Slot | Best Generators | Recommended Settings |
| :--- | :--- | :--- |
| **Full-Width Hero Backdrop** | `aurora`, `mesh`, `topo`, `ribbon` (`style: 'veil'` or `'flow'`), `dotfield` | Position `absolute inset-0 z-0`, `bleed: 0.1`, `fit="cover"`, `polish: { transparentBg: true }`. Keep content `relative z-10`. |
| **Side-Bleeding Hero Art** (right/left column) | `bauhaus` (`style: 'truchet'`, `trailingEnds: true`), `leaf` (`style: 'sprig'`, `stems: 2..3`), `circuit` (`layout: 'radial'` or `'bus'`), `ribbon` | Use directional `bleed: { top: 0.12, right: 0.16, bottom: 0.12, left: 0 }`, `fit="cover"`, and `polish: { transparentBg: true, edgeFade: 'left' }` so the inner edge dissolves smoothly into the page. |
| **Section Divider** | `waves`, `ribbon` | For `waves`: use `fit="stretch"`, `params: { stretch: true }`, and **weld the next section's background to `createScene(opts).meta.edgeColor`** with `-mb-px` for a 100% seamless transition. |
| **Feature Split Illustration** | `isometric`, `constellation` (`neural` / `cluster` / `galaxy`), `rings`, `leaf` (`monstera` / `cluster`), `cellular` | Render borderless (`transparentBg: true`) in a dedicated 5–6 col slot with generous breathing room. |
| **Bento / Card Visual** | `opart` (`riley` / `vasarely` / `moire`), `lowpoly`, `cellular` (`crystal` / `organic`), `bauhaus` (`classic` / `poster`) | Use `frame: 'full'` + `fit="cover"` for edge-to-edge card plates, or `frame: 'rounded'` for floating badges. |
| **Product / Avatar Backdrop** | `blob`, `mask`, `burst` | Use `createSet({ count: 3..6, cohesion: 'balanced' })` or `variation: 0.45` so every card/product has a unique yet cohesive silhouette. |
| **Open-Center Banner / Manifesto** | `memphis` (`layout: 'border'` or `'corners'`), `circuit` (`layout: 'edge'`) | Automatically keeps the center 50% clear for display headlines. |
| **Headline / CTA Callout** | `squiggle` (`underline`, `arrow`, `spark`) | Keep small (`h-10` to `h-16`), `transparentBg: true`, `doublePass: true`. |
| **Subtle Surface Texture** | `pattern`, `dotfield` | Export `pattern` with `createDataUri()` for crisp tiled CSS `background-image`. |

---

## 4. Brand Aesthetic Pairing Recipes

Use **one consistent palette** (or closely related light/dark pair) across an entire website, and limit each page to **3–5 complementary generator families**:

### A. Modern SaaS & Fintech (Light / Clean Indigo)
- **Palette:** `saas-indigo` (light) + `midnight-aurora` (dark API/CTA sections)
- **Hero:** `aurora` (`inset-0`, `layout: 'corner'`, `intensity: 0.42`)
- **Feature Split:** `isometric` (`layout: 'floating'`, `style: 'outlined'`)
- **Card Foil / Visual:** `lowpoly` (`cols: 6`) + `squiggle` (`variant: 'arrow'`)
- **Metrics Band:** `topo` (`style: 'lines'`, `opacity: 0.22`, `bleed: 0.1`, `fit="cover"`)
- **Dark Developer Section:** `circuit` (`layout: 'bus'`, `bundleSize: 2`, `edgeFade: 'left'`)
- **Footer Transition:** `waves` welded via `scene.meta.edgeColor`

### B. AI Infrastructure & Developer Cloud (Dark / Technical)
- **Palette:** `cyber-mint` or `midnight-aurora` on `#08090C`
- **Hero:** `mesh` (`mode: 'perspective'`, anchored at bottom `inset-x-0 bottom-0`)
- **Availability / Hardware Split:** `circuit` (`layout: 'radial'` or `'board'`, `signalPulses: true`, `edgeFade: 'left'`)
- **Architecture Section:** `constellation` (`layout: 'neural'` or `'cluster'`, `maxConnections: 4`, `showFacets: true`) on a **clean solid dark surface**
- **Benchmarks Band:** `dotfield` (`mode: 'flow-dashes'`, `opacity-25` behind progress bars)
- **Security Split:** `rings` (`style: 'radar'`)
- **CTA Band:** `ribbon` (`style: 'veil'` or `'flow'`, `fadeEdge: true`)

### C. Botanical, Skincare & Editorial (Warm Paper / Organic)
- **Palette:** `botanical-sage`, `warm-terracotta`, `editorial-paper` on `#F5F1EA`
- **Hero:** `leaf` (`style: 'sprig'`, `leafShape: 'eucalyptus'`, `stems: 3`, `blossoms: 'berries'` or `'flowers'`, bleeding off right edge)
- **Product Grid:** `blob` (`layers: 2`, `variation: 0.4`) behind product imagery
- **Transition:** `ribbon` (`style: 'flow'`, `strands: 14`, generous vertical padding)
- **Provenance Plate:** `cellular` (`style: 'organic'`, `relaxation: 2`, `roundness: 0.85`, `shading: 'gradient'`) cleanly framed in a grid column
- **Journal Essay:** `leaf` (`style: 'fern'`, `fillMode: 'outline'`) or `leaf` (`style: 'monstera'`)
- **Terroir Band:** `topo` (`style: 'accented'`, `bleed: 0.1`, `fit="cover"`)

### D. Swiss Gallery, Architecture & Creative Studio (High-Contrast / Neo-Swiss)
- **Palette:** `swiss-bauhaus`, `minimal-ink`, `sunset-coral` on `#F6F5F1`
- **Hero:** `bauhaus` (`style: 'truchet'`, `trailingEnds: true`, `bleed: { top: 0.14, right: 0.18, bottom: 0.14, left: 0 }`)
- **Portfolio Plates:** `opart` (`style: 'riley'`, `waveProfile: 'pinch'`, `orientation: 'vertical'`), `opart` (`style: 'vasarely'`, `lensMode: 'dual'`), `burst`, `bauhaus` (`style: 'classic'`)
- **Manifesto Banner:** `memphis` (`layout: 'border'` or `'corners'`, `patternFill: 'stripes'`, `inkOutline: true`)
- **Case Study Backdrop:** `pattern` (`motif: 'grid'` or `'crosses'`)
- **Monograph Covers:** `mask` (`shape: 'scallop' | 'squircle' | 'arch'`)

---

## 5. Critical Visual Rules & Anti-Patterns

1. **Never put `aurora` in a partial-width box without fading:** Putting `aurora` in `w-2/3 right-0` creates a sharp vertical seam through the middle of the hero. Always span `inset-0` OR pass `polish: { edgeFade: 'left' }`.
2. **Never stack two procedural graphics directly on top of each other:** E.g., do not float a `constellation` SVG directly over a `dotfield` background. Give each generator its own section or isolate foreground diagrams inside a clean solid-background container.
3. **Always weld `waves` dividers with `meta.edgeColor`:** Never guess the hex color of the section below a `waves` divider — call `const edgeColor = createScene(waveOpts).meta.edgeColor` and apply `style={{ backgroundColor: edgeColor }}` plus `-mb-px`.
4. **Always use `polish: { transparentBg: true }` for floating & layered elements:** Solid backgrounds create boxy cards unless an intentional framed poster plate is desired.
5. **Use `variation` or `createSet` for repeated items:** Whenever rendering 3+ cards, avatars, or decorative marks with the same generator, pass `variation={0.45}` (or use `createSet({ cohesion: 'playful' | 'eclectic' })`) with distinct seeds so repeated elements never look copy-pasted.
6. **Avoid `position: relative` overriding `absolute`:** When wrapping `<ProceduralSvg />` in helper components, check whether `className` already sets `absolute`/`fixed` before adding `relative`.

