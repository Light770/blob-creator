# `blob-creator` — Complete Generator & Palette Reference

All **21 generators** across **9 categories** and **14 curated OKLCH palettes**, verified directly against the compiled `blob-creator` registry. Every parameter is automatically sanitized and clamped to these bounds.

---

## Curated Palettes (14)

| Palette ID | Best Theme | Character |
| :--- | :--- | :--- |
| `saas-indigo` | `light` | Crisp enterprise indigo & violet on clean white |
| `midnight-aurora` | `dark` | Deep obsidian with luminous cyan, indigo, and magenta |
| `editorial-paper` | `light` | Warm archival stone & ink tones |
| `swiss-bauhaus` | `light` | Primary vermilion, cobalt, ochre, and architectural ink |
| `botanical-sage` | `light` | Forest moss, sage, eucalyptus, and warm cream |
| `sunset-coral` | `both` | Vibrant coral, amber, and rose-gold |
| `obsidian-emerald` | `dark` | Deep charcoal with emerald & jade silicon accents |
| `soft-lavender` | `light` | Airy lilac, periwinkle, and blush |
| `minimal-ink` | `light` | High-contrast monochrome charcoal & slate |
| `slate-dark` | `dark` | Subtle architectural cool-gray dark mode |
| `warm-terracotta` | `light` | Terracotta clay, burnt sienna, and sand |
| `cyber-mint` | `dark` | Neon mint, teal, and electric emerald on near-black |
| `glass-indigo` | `both` | Translucent frosted indigo & sky tones |
| `neon-ghost` | `dark` | Acid lime, electric violet, and cyan on dark |

---

## 1. Organic (`organic`)

### `blob` — Organic Blobs (`600×600`)
Smooth auto-centered Catmull-Rom silhouettes with stacked depth layers, duotone ink, glass, and OKLCH gradients.
- `points` (`3..20`, step `1`, default `7`): Radial control vertices
- `variance` (`0.05..0.48`, step `0.01`, default `0.22`): Organic irregularity
- `smoothness` (`0.6..1.3`, step `0.05`, default `1`): Curve tension
- `fillMode` (`gradient | solid | duotone | glass | outline`, default `'gradient'`)
- `layers` (`1..6`, step `1`, default `2`): Concentric stacked silhouettes
- `layerSpread` (`0.04..0.16`, step `0.01`, default `0.08`): Offset between layers
- `strokeWidth` (`2..14`, step `1`, default `6`): Outline/duotone stroke weight
- `rotation` (`0..360`, step `5`, default `0`)
- `scale` (`0.65..1`, step `0.05`, default `0.9`)

### `waves` — Layered Waves (`1440×320`)
Multi-harmonic section divider waves with `scene.meta.edgeColor` for seamless section welding.
- `layers` (`2..10`, step `1`, default `4`)
- `peaks` (`1..9`, step `1`, default `2`)
- `amplitude` (`6..40`, step `1`, default `20`)
- `steepness` (`0.15..0.85`, step `0.05`, default `0.45`)
- `layerSpacing` (`0.24..0.56`, step `0.04`, default `0.44`)
- `style` (`solid | gradient | outlined`, default `'solid'`)
- `strokeWidth` (`1..6`, step `0.5`, default `2.5`)
- `flip` (`boolean`, default `false`): Anchor to top edge instead of bottom
- `stretch` (`boolean`, default `false`): Edge-to-edge stretch mode

### `ribbon` — Silk Ribbons (`1200×600`)
Multi-strand flowing silk waves, interwoven double braids, translucent Keynote fabric veils, and orbital Lissajous loops.
- `style` (`flow | braid | veil | loop`, default `'flow'`)
- `strands` (`4..64`, step `2`, default `16`)
- `waves` (`1..8`, step `1`, default `2`, non-loop)
- `amplitude` (`8..44`, step `2`, default `26`)
- `twist` (`0.1..2.4`, step `0.1`, default `0.65`)
- `spread` (`0.12..0.72`, step `0.04`, default `0.42`)
- `angle` (`-45..45`, step `5`, default `0`)
- `strokeWidth` (`0.6..4.5`, step `0.2`, default `1.8`)
- `taper` (`0..1`, step `0.1`, default `0.6`): Edge feathering
- `lineStyle` (`solid | dashed | dotted`, default `'solid'`, non-veil)
- `trailingEnds` (`boolean`, default `false`, non-loop)
- `fadeEdge` (`boolean`, default `true`)

---

## 2. Atmosphere (`atmosphere`)

### `aurora` — Aurora Glow (`1200×800`)
Atmospheric multi-orb mesh gradients with expanded-bounds Gaussian blur.
- `orbs` (`2..12`, step `1`, default `4`)
- `blur` (`20..150`, step `5`, default `80`)
- `intensity` (`0.35..0.95`, step `0.05`, default `0.78`)
- `orbScale` (`0.65..1.35`, step `0.05`, default `1`)
- `spread` (`0.3..0.9`, step `0.05`, default `0.62`)
- `layout` (`ambient | corner | horizon | spotlight | diagonal`, default `'ambient'`)

### `rings` — Concentric Rings (`600×600`)
Parametric concentric ripples, orbital dashed arcs, radar crosshairs, and focal nodes.
- `rings` (`3..28`, step `1`, default `8`)
- `style` (`orbital | solid | dashed | radar`, default `'orbital'`)
- `spacing` (`linear | harmonic | golden`, default `'harmonic'`)
- `strokeWidth` (`1..6`, step `0.5`, default `2`)
- `dashDensity` (`0.5..2`, step `0.1`, default `1`)
- `accents` (`0..18`, step `1`, default `4`)
- `focalOffset` (`0..0.25`, step `0.05`, default `0`)
- `rotation` (`0..360`, step `15`, default `0`)
- `fadeEdge` (`boolean`, default `true`)

---

## 3. Editorial (`editorial`)

### `topo` — Topographic Contours (`1200×800`)
Seeded Marching-Squares elevation contour lines smoothed with quadratic Béziers.
- `levels` (`4..22`, step `1`, default `9`)
- `noiseScale` (`1..7`, step `0.2`, default `2.6`)
- `octaves` (`1..3`, step `1`, default `2`)
- `style` (`lines | accented | elevated`, default `'accented'`)
- `strokeWidth` (`1..3.6`, step `0.2`, default `1.8`)
- `opacity` (`0.25..0.95`, step `0.05`, default `0.72`)
- `fadeEdge` (`boolean`, default `true`)

### `squiggle` — Editorial Squiggles (`600×260`)
Hand-inked underlines, wavy ribbons, curved callout arrows, loops, and radial sparks.
- `variant` (`underline | wave | arrow | loop | spark`, default `'underline'`)
- `cycles` (`2..16`, step `1`, default `4`)
- `wobble` (`0.05..0.55`, step `0.05`, default `0.28`)
- `strokeWidth` (`3..16`, step `1`, default `7`)
- `doublePass` (`boolean`, default `true`)
- `rotation` (`-45..45`, step `5`, default `0`)
- `scale` (`0.65..1`, step `0.05`, default `0.9`)

---

## 4. Geometric (`geometric`)

### `bauhaus` — Bauhaus Grid (`600×600`)
Swiss modular tile grids, continuous Truchet weave ribbons, minimal grids, and poster blocks.
- `style` (`classic | truchet | minimal | poster`, default `'classic'`)
- `gridSize` (`2..12`, step `1`, default `4`)
- `subdivide` (`0..0.6`, step `0.05`, default `0.2`)
- `density` (`0.35..1`, step `0.05`, default `0.88`)
- `ribbonWidth` (`0.1..0.38`, step `0.02`, default `0.24`, `truchet`)
- `pinstripe` (`boolean`, default `true`, `truchet`)
- `trailingEnds` (`boolean`, default `true`, `truchet`)
- `tailLength` (`0.15..0.75`, step `0.05`, default `0.38`, `truchet`)
- `gap` (`0..16`, step `2`, default `0`)
- `cornerRadius` (`0..40`, step `4`, default `8`)
- `scale` (`0.65..1`, step `0.05`, default `0.88`)

### `lowpoly` — Low-Poly Mesh (`1200×800`)
Bowyer-Watson Delaunay crystal meshes shaded across an angled OKLCH gradient.
- `cols` (`3..16`, step `1`, default `6`)
- `jitter` (`0.1..0.42`, step `0.02`, default `0.34`)
- `facetContrast` (`0.01..0.09`, step `0.01`, default `0.04`)
- `angle` (`0..180`, step `15`, default `35`)
- `wireframe` (`boolean`, default `false`)
- `strokeWidth` (`0.6..3.2`, step `0.2`, default `1.2`)

### `burst` — Radial Bursts (`600×600`)
Swiss sunbursts, conic wedges, radial petal emblems, and camera aperture motifs.
- `style` (`wedges | rays | petals | aperture`, default `'wedges'`)
- `rays` (`4..48`, step `2`, default `12`)
- `innerRadius` (`0.08..0.45`, step `0.03`, default `0.22`)
- `variance` (`0..0.32`, step `0.04`, default `0.16`)
- `wedgeWidth` (`0.28..0.86`, step `0.04`, default `0.56`)
- `strokeWidth` (`0.5..1.8`, step `0.1`, default `1`)
- `coreDot` (`boolean`, default `true`)
- `rotation` (`0..90`, step `5`, default `0`)
- `scale` (`0.65..1`, step `0.05`, default `0.88`)

---

## 5. Dimensional (`dimensional`)

### `isometric` — Isometric Stacks (`600×600`)
True 30° isometric modular blocks, stepped terraces, towers, and floating slabs with 3-face OKLCH lighting.
- `layout` (`cluster | steps | towers | floating`, default `'cluster'`)
- `blocks` (`3..28`, step `1`, default `7`; `3..14` for `floating`)
- `heightScale` (`0.4..1.8`, step `0.1`, default `1`)
- `slabThickness` (`0.15..0.65`, step `0.05`, default `0.34`, `floating`)
- `slabTaper` (`0..0.14`, step `0.02`, default `0.06`, `floating`)
- `slabDrift` (`0..0.55`, step `0.05`, default `0.25`, `floating`)
- `style` (`shaded | outlined | wireframe`, default `'shaded'`)
- `faceContrast` (`0.05..0.18`, step `0.01`, default `0.1`)
- `strokeWidth` (`1..5`, step `0.5`, default `2`)
- `spacing` (`0..0.85`, step `0.05`, default `0.12`)
- `scale` (`0.65..1`, step `0.05`, default `0.88`)

### `dotfield` — Dot & Flow Fields (`800×600`)
Halftone dot matrices, architectural cross arrays, and noise-driven vector flow dashes.
- `mode` (`noise-dots | radial-dots | cross-field | flow-dashes`, default `'noise-dots'`)
- `density` (`8..38`, step `2`, default `16`)
- `noiseScale` (`1.2..4.2`, step `0.2`, default `2.4`)
- `dotScale` (`0.6..1.4`, step `0.1`, default `1`)
- `contrast` (`0.3..1`, step `0.1`, default `0.8`)
- `focalShift` (`0..0.35`, step `0.05`, default `0.15`)
- `fadeEdge` (`boolean`, default `true`)

### `mesh` — Perspective Grids (`1200×700`)
Dead-center Linear-style perspective horizon grids, warped coordinate meshes, and isometric CAD planes.
- `mode` (`perspective | warp | isogrid`, default `'perspective'`)
- `density` (`6..32`, step `2`, default `12`)
- `depth` (`0.15..0.85`, step `0.05`, default `0.45`)
- `horizon` (`0.18..0.55`, step `0.02`, default `0.34`, `perspective`)
- `strokeWidth` (`0.8..3`, step `0.2`, default `1.3`)
- `opacity` (`0.2..0.9`, step `0.05`, default `0.6`)
- `fadeEdge` (`boolean`, default `true`)

---

## 6. Botanical (`botanical`)

### `leaf` — Botanical Leaves (`600×600`)
Multi-stem sprigs, fern fronds, mask-fenestrated Monstera leaves, and floral bouquets.
- `style` (`sprig | fern | monstera | cluster`, default `'sprig'`)
- `leafShape` (`lanceolate | eucalyptus | ginkgo | heart | serrated`, default `'lanceolate'`, non-monstera)
- `stems` (`1..5`, step `1`, default `1`, `sprig` / `fern`)
- `leaves` (`3..16`, step `1`, default `7`, non-monstera)
- `arrangement` (`alternate | opposite | whorled`, default `'alternate'`, `sprig` / `fern`)
- `blossoms` (`none | berries | buds | flowers | cosmos`, default `'none'`, non-monstera)
- `stemLength` (`0.2..1.8`, step `0.1`, default `1`)
- `curvature` (`0..0.85`, step `0.05`, default `0.35`, `sprig` / `fern`)
- `leafWidth` (`0.24..0.68`, step `0.04`, default `0.42`)
- `fillMode` (`gradient | solid | duotone | outline`, default `'gradient'`)
- `strokeWidth` (`0.8..3.2`, step `0.2`, default `1.6`, `outline` / `duotone`)
- `veins` (`boolean`, default `true`)
- `rotation` (`-90..90`, step `5`, default `0`)
- `scale` (`0.65..1`, step `0.05`, default `0.88`)

### `cellular` — Cellular Voronoi (`800×600`)
Lloyd-relaxed Delaunay-Voronoi pebbles, faceted crystals, stained mosaics, and biological membranes.
- `style` (`organic | stained | crystal | membrane | honeycomb`, default `'organic'`)
- `cells` (`10..56`, step `2`, default `24`)
- `irregularity` (`0.05..0.52`, step `0.03`, default `0.34`)
- `relaxation` (`0..3`, step `1`, default `1`)
- `inset` (`0.02..0.34`, step `0.02`, default `0.14`, non-membrane)
- `roundness` (`0..1`, step `0.05`, default `0.8`)
- `shading` (`flat | gradient | bevel`, default `'flat'`, non-membrane)
- `strokeWidth` (`1..5`, step `0.5`, default `2`)
- `colorFlow` (`scattered | radial | linear`, default `'scattered'`)
- `nuclei` (`boolean`, default `false`, non-membrane)
- `frame` (`rounded | circle | full`, default `'rounded'`)

---

## 7. Tech (`tech`)

### `circuit` — Circuit Traces (`1200×700`)
45°/90° motherboard PCBs with microchip ICs, synchronized parallel buses, radiating silicon hubs, SMD pads, and signal pulses.
- `layout` (`board | radial | bus | edge`, default `'board'`)
- `traces` (`6..40`, step `2`, default `18`)
- `icCount` (`0..3`, step `1`, default `2`, `board`)
- `bundleSize` (`1..4`, step `1`, default `2`, `bus` / `edge`)
- `bends` (`1..6`, step `1`, default `3`, non-radial)
- `angleMode` (`45deg | 90deg`, default `'45deg'`, non-radial)
- `hubSize` (`0.14..0.34`, step `0.02`, default `0.24`, `radial`)
- `nodeStyle` (`ring | dot | pad | none`, default `'ring'`)
- `strokeWidth` (`1.2..4`, step `0.2`, default `2`)
- `showPads` (`boolean`, default `true`)
- `signalPulses` (`boolean`, default `true`)
- `trailingEnds` (`boolean`, default `true`, `bus`)
- `fadeEdge` (`boolean`, default `true`)

### `constellation` — Node Constellations (`1000×660`)
K-nearest-neighbor knowledge graphs, AI neural layers, spiral star-maps, and gravity clusters.
- `layout` (`network | cluster | neural | orbital | galaxy`, default `'network'`)
- `nodes` (`12..56`, step `2`, default `28`)
- `hubCount` (`1..6`, step `1`, default `3`, `cluster`)
- `connectDist` (`0.16..0.44`, step `0.02`, default `0.28`, non-neural)
- `maxConnections` (`2..7`, step `1`, default `4`, non-neural)
- `nodeShape` (`circle | ring | diamond | star`, default `'circle'`)
- `nodeSize` (`0.6..1.6`, step `0.1`, default `1`)
- `edgeStyle` (`solid | dashed | dotted`, default `'solid'`)
- `edgeWeight` (`0.8..3`, step `0.2`, default `1.4`)
- `showFacets` (`boolean`, default `true`)
- `showHalos` (`boolean`, default `true`)
- `ambientStars` (`boolean`, default `true`)
- `curvedEdges` (`boolean`, default `false`)
- `fadeEdge` (`boolean`, default `true`)

---

## 8. Retro (`retro`)

### `opart` — Optical Illusions (`640×640`)
Bridget Riley pinch waves, Vasarely convex/concave/dual lenses, kinetic vortices, and multi-layer Moiré interference.
- `style` (`riley | vasarely | vortex | moire`, default `'riley'`)
- `density` (`8..64`, step `2`, default `20`)
- `warp` (`0..0.95`, step `0.05`, default `0.55`; `0` = exact overlap in `moire`)
- `frequency` (`1..10`, step `0.5`, default `3`, `riley`)
- `waveProfile` (`sine | pinch | chevron | crest`, default `'sine'`, `riley`)
- `phaseDrift` (`0..1`, step `0.05`, default `0.3`, `riley`)
- `lineWeight` (`0.18..0.92`, step `0.04`, default `0.52`, `riley` / `moire`)
- `orientation` (`horizontal | vertical`, default `'horizontal'`, `riley`)
- `lensMode` (`convex | concave | dual`, default `'convex'`, `vasarely`)
- `centerX` / `centerY` (`-0.4..0.4`, step `0.05`, default `0`, `vasarely` / `moire`)
- `moireType` (`circles | lines | radial`, default `'circles'`, `moire`)
- `moireLayers` (`2..4`, step `1`, default `2`, `moire`)
- `rotation` (`-45..45`, step `5`, default `0`)
- `duotone` (`boolean`, default `true`)
- `frame` (`rounded | circle | full`, default `'rounded'`)

### `memphis` — Memphis Confetti (`960×640`)
80s Neo-Memphis & editorial geometric confetti with striped/dotted fills and offset ink keylines.
- `layout` (`scatter | border | corners | diagonal | grid`, default `'scatter'`)
- `shapeMix` (`all | geometric | playful | minimal`, default `'all'`)
- `count` (`10..64`, step `2`, default `28`)
- `elementScale` (`0.6..1.5`, step `0.1`, default `1`)
- `sizeVariance` (`0..0.6`, step `0.1`, default `0.25`)
- `spacing` (`0.5..1.8`, step `0.1`, default `1`)
- `patternFill` (`none | stripes | dots`, default `'none'`)
- `outlineRatio` (`0..1`, step `0.1`, default `0.4`)
- `strokeWidth` (`1.8..6`, step `0.4`, default `3.2`)
- `inkOutline` (`boolean`, default `false`)
- `hardShadow` (`boolean`, default `false`)
- `includeSquiggles` (`boolean`, default `true`)
- `rotationSpread` (`0..1`, step `0.1`, default `1`)

---

## 9. UI Utility (`ui-utility`)

### `mask` — Squircle & Scallop Masks (`600×600`)
iOS squircles, scalloped seals, flower badges, starbursts, and arches with responsive CSS `clip-path` export.
- `shape` (`scallop | squircle | flower | organic | starburst | arch`, default `'scallop'`)
- `lobes` (`4..32`, step `2`, default `10`)
- `depth` (`0.04..0.18`, step `0.01`, default `0.09`)
- `squareness` (`2.2..6`, step `0.2`, default `4`)
- `fillMode` (`gradient | solid | outline | ring`, default `'gradient'`)
- `rotation` (`0..90`, step `5`, default `0`)
- `scale` (`0.65..1`, step `0.05`, default `0.9`)

### `pattern` — Seamless Patterns (`240×240`)
Tileable architectural SVG `<pattern>` backgrounds for CSS `background-image` data URIs.
- `motif` (`crosses | dots | grid | diagonal | waves | chevron | herringbone | rings`, default `'crosses'`)
- `tileSize` (`12..80`, step `4`, default `28`)
- `strokeWidth` (`0.8..3.4`, step `0.2`, default `1.4`)
- `opacity` (`0.15..0.9`, step `0.05`, default `0.45`)
- `dotScale` (`0.6..1.6`, step `0.1`, default `1`)
- `rotation` (`0..45`, step `15`, default `0`)
- `duotone` (`boolean`, default `true`)

