# SVG Engineering Rules

Follow these rules for all SVG AST generation, filters, and serialization in `src/core/`.

## 1. Numeric Precision & Finite Values
- Format all coordinates, lengths, opacities, and transform numbers through a shared `fmt(n: number, decimals = 2): string` helper.
- Guard against `-0`, `NaN`, `Infinity`, and sub-epsilon scientific notation (`Math.abs(n) < 1e-4 ? 0 : n`).
- Strip trailing zeros (`12.50` -> `12.5`, `12.00` -> `12`) to keep exported SVGs compact and readable.

## 2. Deterministic Collision-Free `<defs>` IDs
- Every `<linearGradient>`, `<radialGradient>`, `<filter>`, `<clipPath>`, `<mask>`, and `<pattern>` must use a deterministic namespace prefix derived from `hashSeed(generatorId + ':' + seed)` (e.g. `bc-9f3a12-blur`).
- Never use static global IDs like `id="grain"` or `id="grad1"` — they break when users paste two SVGs onto the same webpage.

## 3. Safe Filter Bounds (Prevent Hard Clip Edges)
- Whenever using `<feGaussianBlur>` or `<feDropShadow>` (especially for aurora glows and soft shadows), set expanded filter bounds on `<filter>`:
  `x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB"`
- For full-bleed aurora/mesh scenes, clip the outer artwork to the canvas rectangle with a `<clipPath>` so blurred edges stay crisp at the exact `viewBox` boundary while remaining smooth inside.

## 4. Safe Whitelisted Elements Only
- Only emit standard, static/declarative SVG elements (`svg`, `defs`, `g`, `path`, `circle`, `ellipse`, `rect`, `polygon`, `polyline`, `line`, `linearGradient`, `radialGradient`, `stop`, `clipPath`, `mask`, `pattern`, `filter`, `feGaussianBlur`, `feTurbulence`, `feColorMatrix`, `feBlend`, `feDropShadow`, `feComposite`).
- Never emit `<script>`, `<foreignObject>`, inline event handlers (`onload`, `onclick`), or external `href` URLs.

## 5. Responsive `viewBox` Conventions
- Always emit `xmlns="http://www.w3.org/2000/svg"` and `viewBox="0 0 <width> <height>"`.
- For standalone shapes/dividers meant to scale fluidly, support an option to omit fixed `width`/`height` attributes (keeping `viewBox`) or include explicit dimensions on demand.
- For section wave dividers, set `preserveAspectRatio="none"` when stretch-to-width mode is enabled, and `xMidYMid meet` by default for blobs/icons/badges.

