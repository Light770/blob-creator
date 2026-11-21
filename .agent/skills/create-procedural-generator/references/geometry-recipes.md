# Procedural Vector Geometry Recipes

Verified pure-math constructions for clean web elements. All formulas assume `fmt()` formatting to 2 decimals and seeded `ctx.rng`.

---

## 1. Organic Blobs & Stacked Blobs
- **Points:** Place `N` (`5–10`) points evenly around a circle of radius `R = min(w, h) * 0.36`:
  - Angle `θ_i = (2π * i) / N + rng.range(-jitter, jitter)` where `jitter <= 0.25 * (2π / N)`.
  - Radius `r_i = R * (1 + rng.range(-variance, variance))` where `variance` is `0.10–0.35`.
- **Closed Catmull-Rom → Cubic Bézier Loop:**
  For each segment from `P_i` to `P_{i+1}` (indices modulo `N`), with smoothness `s` (`0.75–1.15`, default `1.0`):
  - `C1 = P_i + ((P_{i+1} - P_{i-1}) / 6) * s`
  - `C2 = P_{i+1} - ((P_{i+2} - P_i) / 6) * s`
  - Emit `M P0 C C1 C2 P1 C ... Z`.
- **Stacking:** Generate `1–3` layers by scaling inner/outer copies (`1.0`, `0.86`, `0.72`), rotating by `15°–35°`, and stepping opacity (`0.28`, `0.55`, `1.0`) or OKLCH lightness.

## 2. Layered Wave Dividers
- **Baseline:** For layer `k` of `L` (`2–5`), base Y sits along `height * (0.35 + 0.45 * (k / (L - 1)))`.
- **Smooth Curve:** Sample `M` (`4–8`) control points horizontally from `x = 0` to `x = width`:
  - `y_i = baseY + amp * (0.65 * sin(freq * t_i + phase1) + 0.35 * sin(2 * freq * t_i + phase2))`
  - Connect via open Catmull-Rom → Cubic Bézier (clamping endpoints `P_{-1} = P_0`, `P_M = P_{M-1}`), then close along the bottom: `L width height L 0 height Z` (or top edge if `flip = true`).
- **Coloring:** Generate `L` stepped OKLCH shades from lightest (back) to base/darkest (front).

## 3. Topographic / Contour Lines
- **Scalar Field:** Evaluate seeded 2D value/Simplex noise on a coarse grid (`28×20` to `48×32`) with 2 octaves (`lacunarity = 2.0`, `gain = 0.5`).
- **Marching Squares:** For `6–14` evenly spaced iso-levels `t`, compute linear-interpolated edge crossings per cell, chain contiguous segments into polylines, and smooth each polyline using quadratic midpoint Béziers:
  - Start at `P0`; for interior points `P_i`, emit `Q P_i mid(P_i, P_{i+1})`.
- **Styling:** `fill="none"`, `stroke-width="1.2–2.0"`, subtle opacity taper (`0.25–0.75`) across elevation levels.

## 4. Minimal Squiggles, Underlines & Editorial Arrows
- **Underline:** Span `x = [pad, width - pad]` with subtle arch (`quad` or `cubic` curve) + low-amplitude normal-offset wobble (`2%–5%` of height). Optionally draw a second lighter pass shifted slightly for hand-inked character.
- **Wave Squiggle:** `3–7` half-cycles of cubic Bézier arches with `stroke-linecap="round"`.
- **Curved Arrow:** Cubic Bézier arc from tail to tip; compute exact tangent vector `(dx, dy)` at `t = 1` (`3 * (P3 - P2)`) and attach two slightly curved arrowhead wings rotated `±28°–35°` from `-tangent`.

## 5. Aurora / Mesh Gradient Glows
- **Base:** Background `<rect>` filled with palette background.
- **Glow Blobs:** Place `3–6` oversized circles/ellipses or soft blobs (`r = 25%–50%` of canvas) with distinct palette colors, placed near quadrants/edges for pleasing negative space.
- **Filter:** Wrap the glow group in `<filter x="-40%" y="-40%" width="180%" height="180%">` with `<feGaussianBlur stdDeviation="60–110" />`, clipped to the canvas `<rect>` via `<clipPath>`.
- **Finish:** Layer subtle `<feTurbulence>` grain (`opacity: 0.04–0.07`) on top to eliminate 8-bit gradient banding.

## 6. Concentric Ripples, Arcs & Radar Grids
- **Focal Point:** Center `(cx, cy)` or off-center golden-ratio focal point (`0.28w, 0.32h`).
- **Rings:** `6–16` concentric circles spaced linearly or quadratically (`r_i = r0 + step * i^1.15`).
- **Variation:** Optionally use dashed arcs (`stroke-dasharray` + random `rotate`) or mask the entire group with a `<radialGradient>` `<mask>` fading smoothly to transparent at the edges.

## 7. Bauhaus / Truchet Tile Grids
- **Grid:** `cols × rows` (`3×3` to `6×6`), cell size `s = min(w/cols, h/rows)`.
- **Primitive Tile Vocabulary** (all drawn in local `[0, s] × [0, s]` and rotated by `0°/90°/180°/270°`):
  1. Quarter-circle arc filled to corner (`M 0 0 L s 0 A s s 0 0 1 0 s Z`)
  2. Dual opposite quarter-circle Truchet strokes
  3. Half-circle (`M 0 s A s/2 s/2 0 0 1 s s Z`)
  4. Diagonal right triangle (`M 0 0 L s 0 L 0 s Z`)
  5. Centered circle (`r = 0.35s`) or concentric bullseye
  6. Pill / rounded capsule or 2×2 mini-dots
  7. Blank negative-space cell (`10%–20%` probability for breathing room!)
- **Quadtree Mode:** Optionally subdivide `20%–35%` of cells into 2×2 sub-cells for editorial hierarchy.

## 8. Low-Poly / Delaunay & Voronoi Meshes
- **Points:** Regular grid + edge boundary points, jitter interior points by `±35%` of cell spacing (keeps triangles well-proportioned and avoids ugly slivers).
- **Triangulation:** Compute Delaunay triangles (Bowyer-Watson or `delaunator`).
- **Shading:** Compute each triangle's centroid `(cx, cy)`, interpolate a 2–3 stop palette gradient along an angled projection axis, and add `±0.025` OKLCH lightness jitter per facet. Add a hairline `stroke` matching `fill` (`stroke-width="0.6"`) to prevent subpixel anti-aliasing seams between polygons!

## 9. Isometric Stacks & Ribbons
- **Projection:** Standard 30° isometric (`cos30 = 0.8660254`, `sin30 = 0.5`):
  - `screenX = originX + (u - v) * cos30 * unit`
  - `screenY = originY + (u + v) * sin30 * unit - z * unit`
- **Faces & Automatic Shading:** For each rectangular prism `(u, v, z, du, dv, dz)`:
  - **Top face:** lightest OKLCH shade (`L + 0.08`)
  - **Left face:** mid tone (`L`)
  - **Right face:** darkest shade (`L - 0.10`)
- **Painter's Order:** Sort prisms back-to-front by `(u + v, z)` before emitting `<polygon>` nodes.

## 10. Dot Matrices & Flow Fields
- **Dot Matrix:** Evenly spaced grid `(x, y)` where dot radius `r = lerp(rMin, rMax, field(x, y))` driven by either radial falloff from focal point or 2D noise. Skip dots below `r < 0.8`.
- **Flow Field Lines:** Seed short rounded `<path>` strokes (`length = 3–8` steps) integrating a smooth 2D noise angle field `angle = noise(x * scale, y * scale) * 2π`, with `stroke-linecap="round"` and subtle width/opacity variation.

## 11. Organic Masks, Squircles & Scalloped Badges
- **Superellipse (Squircle):** Sample `64` points around `θ ∈ [0, 2π)`:
  - `x(θ) = cx + a * sign(cos θ) * |cos θ|^(2 / n)`
  - `y(θ) = cy + b * sign(sin θ) * |sin θ|^(2 / n)`
  - Safe exponent `n ∈ [2.2, 6.0]` (`n = 4` = crisp iOS squircle).
- **Scalloped / Flower / Sticker Badge:** Sample `k * 8` points (or cubic Bézier arcs per lobe):
  - `r(θ) = R + A * cos(k * θ)` where lobes `k ∈ {6, 8, 10, 12, 16}` and wave depth `A / R ∈ [0.05, 0.16]`.
- **Export Metadata:** Populate `scene.meta.clipPathId` and expose normalized `0..1` path coordinates for responsive CSS `clip-path`.

## 12. Seamless Repeatable Patterns
- Wrap motifs inside `<pattern id="${idPrefix}-pat" width="${tile}" height="${tile}" patternUnits="userSpaceOnUse">` and fill a root `<rect width="100%" height="100%" fill="url(#${idPrefix}-pat)" />`.
- Motifs: dot grid, offset polka dots, crisp architectural `+` cross grid, 45° hairline stripes (draw corner wrap copies so seams join seamlessly!), subtle chevron/wave tiles.
- Always test seam continuity by checking edges `x = 0` matches `x = tile` and `y = 0` matches `y = tile`.

