# Blob Creator

Deterministic, zero-dependency procedural SVG generator for modern websites — featuring **26 pure-math generators**, **OKLCH color harmonies**, **cohesive multi-shape sets**, optional **React components**, and a built-in **`npx` interactive Studio**.

![Blob Creator — 8 of 26 deterministic SVG generators](https://raw.githubusercontent.com/Light770/blob-creator/Main/assets/gallery.png)

## Highlights

- **Zero runtime dependencies** — pure ESM & CJS TypeScript core that runs in Node, Bun, Deno, browsers, and edge workers.
- **100% deterministic seeding** — powered by `FNV-1a` + `Mulberry32`; identical inputs always produce byte-identical SVGs with collision-free `<defs>` IDs.
- **26 procedural generators** across 9 categories:
  - **Organic & Fluid:** `blob`, `waves`, `ribbon`
  - **Atmosphere & Glow:** `aurora`, `rings`
  - **Editorial & Linework:** `topo`, `squiggle`, `terrazzo`, `frame`, `woodcut`
  - **Geometric & Swiss:** `bauhaus` (incl. graph-traced Truchet ribbons with weave crossings & trailing ends), `lowpoly`, `burst`, `guilloche`, `weave`
  - **3D & Dimensional:** `isometric`, `dotfield`, `mesh`
  - **Botanical & Nature:** `leaf`, `cellular`
  - **Tech & Circuits:** `circuit`, `constellation`
  - **Retro & Optical:** `opart`, `memphis`
  - **UI Utility & Masks:** `mask`, `pattern`
- **Built-in `npx` Studio & CLI** — launch the full interactive visual studio locally or generate SVGs directly in build scripts.

---

## Quick Start

### Launch the Interactive Studio via `npx`

```bash
npx blob-creator
# or with custom port:
npx blob-creator studio --port 3030
```

### Install as a Library

```bash
npm install blob-creator
```

### JavaScript / TypeScript (Zero Dependencies)

```ts
import {
  createSvg,
  createDataUri,
  createClipPath,
  createSet,
} from 'blob-creator';

// Generate a deterministic SVG string
const svg = createSvg({
  type: 'bauhaus',
  seed: 'hero-01',
  palette: 'midnight-aurora',
  width: 1280,
  height: 720,
  params: { style: 'truchet', trailingEnds: true },
  polish: { transparentBg: true, grain: 0.02 },
});

// Generate a CSS background-image data URI
const backgroundImage = createDataUri({
  type: 'pattern',
  seed: 'grid-01',
  palette: 'minimal-ink',
});

// Generate a responsive CSS clip-path for masks or blobs
const clip = createClipPath({
  type: 'mask',
  seed: 'badge-01',
  params: { shape: 'scallop', lobes: 12 },
});

// Generate a cohesive set of 6 matching shapes
const set = createSet({
  type: 'blob',
  seed: 'team-avatars',
  count: 6,
  cohesion: 'balanced',
  palette: 'sunset-coral',
});
```

### React (`blob-creator/react`)

```tsx
import { ProceduralSvg } from 'blob-creator/react';

export function HeroAccent() {
  return (
    <ProceduralSvg
      type="bauhaus"
      seed="hero-01"
      palette="midnight-aurora"
      width={1200}
      height={630}
      params={{ style: 'truchet', subdivide: 0.25 }}
      polish={{ transparentBg: true }}
      className="w-full h-auto"
    />
  );
}
```

### CLI Generation

```bash
# List all 26 generators and 18 curated palettes
npx blob-creator list

# Generate a single SVG to a file (or stdout if --out is omitted)
npx blob-creator generate bauhaus \
  --seed hero-01 \
  --palette midnight-aurora \
  --width 1280 --height 720 \
  --param style=truchet \
  --param trailingEnds=true \
  --transparent \
  --out ./public/hero-truchet.svg

# Generate a cohesive set of 6 blobs into a directory
npx blob-creator generate blob --seed team --set 6 --palette sunset-coral --out ./public/blobs
```

---

## Development

```bash
npm install
npm run dev        # Start local Studio dev server
npm test           # Run Vitest suite
npm run build      # Typecheck + build library, CLI, and Studio bundle
```

## License

MIT © Elie Annestay

