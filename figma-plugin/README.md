# Blob Creator — Figma & FigJam Plugin

Deterministic, zero-network procedural SVG generator plugin for **Figma** and **FigJam**. Includes all 21 generators from `blob-creator` (organic blobs, layered waves, aurora glows, Bauhaus/Truchet grids, topographic contours, isometric stacks, concentric rings, botanical leaves, Voronoi mosaics, PCB circuits, AI constellations, Op-Art, Memphis confetti, CSS masks, and seamless patterns), OKLCH palettes, curated presets, and cohesive multi-shape sets.

## Build the Plugin

From the repository root:

```bash
npm run typecheck:figma
npm run build:figma
```

This compiles:
- `figma-plugin/dist/code.js` — Figma sandbox controller (`figma.createNodeFromSvg`)
- `figma-plugin/dist/ui.html` — Self-contained single-file React + Tailwind UI

## Load in Figma Desktop

1. Open **Figma Desktop** (Figma Design or FigJam).
2. Go to **Plugins → Development → Import plugin from manifest…**.
3. Select `figma-plugin/manifest.json`.
4. Run **Plugins → Development → Blob Creator**.

## Features

- **Insert Editable Vectors**: Click **Insert into Figma** to place any generated SVG centered in your viewport.
- **Replace Selected Layer**: Select any single layer in Figma and click **Replace Selected** (or **Match W×H** to inherit its exact dimensions).
- **Cohesive Multi-Shape Sets**: Switch to **Set (4× / 6× / 9× / 12×)** mode to generate and insert an entire grid of coordinated vector variations in one click.
- **Copy SVG**: One-click clipboard copy for pasting directly into Figma or code.

