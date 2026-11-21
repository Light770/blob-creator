---
name: svg-export-pipeline
description: >-
  Builds clean multi-format exporters on top of the SvgScene AST: minified raw
  SVG, React/JSX component snippets, minimal CSS data-URI background-image,
  responsive CSS clip-path masks, and client-side HiDPI PNG/WebP downloads.
  Use this skill when implementing or extending src/core/exporters/ or
  src/app/ export actions.
---

# SVG Export Pipeline

Transform any generated `SvgScene` into drop-in production code for modern web projects without duplicating generator logic.

## Exporter Specifications

Read [exporter-specs.md](./references/exporter-specs.md) for JSX attribute conversions, minimal CSS data-URI encoding, and responsive `objectBoundingBox` `clipPath` math.

## Steps

1. **Core Pure Exporters (`src/core/exporters/` — DOM-Free)**:
   - `svg.ts` -> `exportSvg(scene, { minify?: boolean, includeDimensions?: boolean })`:
     - Emits valid XML with `xmlns="http://www.w3.org/2000/svg"`, `viewBox`, formatted numeric attributes, and deterministic `<defs>` IDs.
   - `jsx.ts` -> `exportReactComponent(scene, { componentName?: string, typescript?: boolean })`:
     - Converts hyphenated SVG attributes (`stroke-width`, `fill-opacity`, `clip-path`, `stop-color`, `mix-blend-mode`) to JSX camelCase (`strokeWidth`, `fillOpacity`, `clipPath`, `stopColor`, `style={{ mixBlendMode: '...' }}`).
     - Spreads `{...props}` onto the root `<svg>` element for easy styling with Tailwind/CSS.
   - `css.ts` -> `exportCssBackground(scene)`:
     - Serializes minified SVG and applies minimal percent-encoding (smaller and cleaner than base64!) to produce ready-to-paste `background-image: url("data:image/svg+xml,...")`.
   - `clipPath.ts` -> `exportCssClipPath(scene)`:
     - For mask/blob/badge generators, outputs both:
       1. Inline SVG `<clipPath clipPathUnits="objectBoundingBox">` (scales responsively to any image or card aspect ratio).
       2. Direct CSS `clip-path: path('...')` / `clip-path: url(#...)` snippet.

2. **Browser Raster Exporter (`src/app/utils/exportRaster.ts`)**:
   - Keep `<canvas>` / `Blob` / `URL.createObjectURL` inside `src/app/` (never `src/core/`).
   - Render the exported SVG string onto an `HTMLImageElement`, draw to an offscreen `<canvas>` scaled by `scale` (`1x`, `2x`, `3x` HiDPI), and export via `canvas.toBlob(..., 'image/png' | 'image/webp')`.
   - Always revoke object URLs in a `finally` block to prevent memory leaks.

3. **Write Exporter Tests (`src/core/exporters/__tests__/`)**:
   - Assert `exportSvg` escapes XML entities (`&`, `"`, `<`, `>`), omits empty `<defs></defs>`, and emits zero `NaN`.
   - Assert `exportReactComponent` contains zero hyphenated SVG presentation attributes (e.g., no `stroke-width=` or `fill-opacity=`).
   - Assert `exportCssBackground` escapes `#` as `%23` and produces a valid single-line CSS declaration.

## Validation

- Run `npx vitest run` and `npx tsc --noEmit`.
- Paste one generated JSX snippet into a `.tsx` file or test compile to verify strict TypeScript compatibility.

