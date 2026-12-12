import { describe, expect, it } from 'vitest';
import {
  GENERATORS,
  exportSvg,
  getPaletteById,
  renderElement,
} from '../index';

function extractDefIds(svg: string): string[] {
  const matches = svg.matchAll(/\bid="([^"]+)"/g);
  return Array.from(matches, (m) => m[1]);
}

describe('Procedural Generators (All 26 Generators across 9 Categories)', () => {
  it('registers all 26 generators with >= 5 presets and >= 6 controls each', () => {
    expect(GENERATORS.map((g) => g.id)).toEqual([
      'blob',
      'waves',
      'ribbon',
      'aurora',
      'rings',
      'topo',
      'squiggle',
      'bauhaus',
      'lowpoly',
      'burst',
      'isometric',
      'dotfield',
      'mesh',
      'leaf',
      'cellular',
      'circuit',
      'constellation',
      'opart',
      'memphis',
      'mask',
      'pattern',
      'terrazzo',
      'guilloche',
      'weave',
      'frame',
      'woodcut',
    ]);
    const categories = new Set(GENERATORS.map((g) => g.category));
    expect(categories.size).toBe(9);

    for (const gen of GENERATORS) {
      expect(gen.presets.length).toBeGreaterThanOrEqual(5);
      expect(gen.controls.length).toBeGreaterThanOrEqual(6);
    }
  });

  it('keeps transparent standalone blobs & masks free of solid background rects and away from viewBox borders', () => {
    const pal = getPaletteById('saas-indigo');
    for (const id of ['blob', 'mask']) {
      const scene = renderElement({
        generatorId: id,
        seed: 'margin-check-99',
        palette: pal,
        polish: { grain: 0.04, shadow: true, transparentBg: true },
      });
      const svg = exportSvg(scene, { minify: true });
      // Transparent grain uses SourceAlpha composite rather than an opaque overlay rect
      expect(svg).toContain('operator="in"');
      expect(svg).not.toContain(`fill="${pal.background}"`);

      // Check primary path coordinates remain comfortably inside viewBox margins
      expect(scene.meta.clipPathD).toBeTruthy();
      const nums = scene.meta.clipPathD!.match(/-?\d+(\.\d+)?/g)!.map(Number);
      for (const n of nums) {
        expect(n).toBeGreaterThan(20);
        expect(n).toBeLessThan(580);
      }
    }
  });

  it('supports progressive parameter disclosure per subtype', () => {
    const iso = GENERATORS.find((g) => g.id === 'isometric')!;
    const floatingVisible = iso.controls
      .filter((c) => !c.when || c.when({ ...iso.defaults, layout: 'floating' }))
      .map((c) => c.label);
    const clusterVisible = iso.controls
      .filter((c) => !c.when || c.when({ ...iso.defaults, layout: 'cluster' }))
      .map((c) => c.label);

    expect(floatingVisible).toContain('Slab Thickness');
    expect(floatingVisible).toContain('Top Taper');
    expect(floatingVisible).not.toContain('Extrusion');
    expect(clusterVisible).toContain('Extrusion');
    expect(clusterVisible).not.toContain('Slab Thickness');

    const bauhaus = GENERATORS.find((g) => g.id === 'bauhaus')!;
    const truchetVisible = bauhaus.controls
      .filter((c) => !c.when || c.when({ ...bauhaus.defaults, style: 'truchet' }))
      .map((c) => c.label);
    expect(truchetVisible).toContain('Ribbon Thickness');
    expect(truchetVisible).toContain('Weave Crossings');
    expect(truchetVisible).not.toContain('Tile Gap');
  });

  it('traces continuous multi-segment Truchet ribbons with unified strand colors and weave crossings', () => {
    const scene = renderElement({
      generatorId: 'bauhaus',
      seed: 'truchet-ribbon-check',
      params: { style: 'truchet', gridSize: 5, subdivide: 0.25, density: 1.0 },
      palette: getPaletteById('midnight-aurora'),
    });
    const svg = exportSvg(scene, { minify: true });
    // Continuous traced ribbons chain multiple A/L commands inside a single <path>
    const multiSegPaths = svg.match(/<path d="M [^"]+(?: [AL] [^"]+){2,}"/g);
    expect(multiSegPaths).not.toBeNull();
    expect(multiSegPaths!.length).toBeGreaterThanOrEqual(4);
    expect(svg).not.toMatch(/\bNaN\b|\bInfinity\b/);
  });

  for (const gen of GENERATORS) {
    describe(`generator: ${gen.id}`, () => {
      const palette = getPaletteById(gen.presets[0].paletteId);

      it('is 100% deterministic for identical inputs', () => {
        const a = exportSvg(
          renderElement({
            generatorId: gen.id,
            seed: 'determinism-test-42',
            palette,
            polish: { grain: 0.04, shadow: true, transparentBg: true },
          }),
        );
        const b = exportSvg(
          renderElement({
            generatorId: gen.id,
            seed: 'determinism-test-42',
            palette,
            polish: { grain: 0.04, shadow: true, transparentBg: true },
          }),
        );
        expect(a).toBe(b);
      });

      it('produces distinct outputs across different seeds with isolated <defs> IDs', () => {
        const seeds = ['alpha-1', 'beta-2', 'gamma-3', 'delta-4', 'epsilon-5'];
        const svgs = seeds.map((seed) =>
          exportSvg(
            renderElement({
              generatorId: gen.id,
              seed,
              palette,
              polish: { grain: 0.03, shadow: false, transparentBg: false },
            }),
          ),
        );

        expect(new Set(svgs).size).toBe(seeds.length);

        const seenIds = new Set<string>();
        for (const svg of svgs) {
          for (const id of extractDefIds(svg)) {
            expect(seenIds.has(id)).toBe(false);
            seenIds.add(id);
          }
        }
      });

      it('renders every preset and min/max slider extremes with valid finite SVG', () => {
        const minParams: Record<string, unknown> = { ...gen.defaults };
        const maxParams: Record<string, unknown> = { ...gen.defaults };
        for (const ctrl of gen.controls) {
          if (ctrl.type === 'slider') {
            minParams[ctrl.key] = ctrl.min;
            maxParams[ctrl.key] = ctrl.max;
          } else if (ctrl.type === 'toggle') {
            minParams[ctrl.key] = false;
            maxParams[ctrl.key] = true;
          } else if (ctrl.type === 'select') {
            minParams[ctrl.key] = ctrl.options[0].value;
            maxParams[ctrl.key] = ctrl.options[ctrl.options.length - 1].value;
          }
        }

        const cases = [
          ...gen.presets.map((preset) => ({
            seed: preset.seed,
            params: preset.params,
            palette: getPaletteById(preset.paletteId),
            polish: preset.polish,
          })),
          { seed: 'min-bound', params: minParams, palette, polish: undefined },
          {
            seed: 'max-bound',
            params: maxParams,
            palette,
            polish: { grain: 0.09, shadow: true, transparentBg: true },
          },
        ];

        for (const c of cases) {
          const svg = exportSvg(
            renderElement({
              generatorId: gen.id,
              seed: c.seed,
              params: c.params,
              palette: c.palette,
              polish: c.polish,
            }),
          );
          expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
          expect(svg).toContain('viewBox="0 0 ');
          expect(svg).not.toMatch(/\bNaN\b|\bInfinity\b|\bundefined\b|\bnull\b/);
          expect(svg).not.toMatch(/\d+e-\d+/i);
        }
      });
    });
  }

  it('emits semantic data-layer groups across all 26 generators and keeps woodcut under 45KB', () => {
    const pal = getPaletteById('atelier-linen');
    for (const gen of GENERATORS) {
      const svg = exportSvg(
        renderElement({
          generatorId: gen.id,
          seed: 'layer-audit-01',
          palette: pal,
        }),
        { minify: true },
      );
      expect(svg).toMatch(/data-layer="(backdrop|base|accent|stroke|detail)"/);
      if (gen.id === 'woodcut') {
        expect(svg.length).toBeLessThan(45000);
      }
    }
  });

  it('supports upgraded modes in blob, mask, leaf, and pattern', () => {
    const pal = getPaletteById('risograph-amber');

    const metaball = renderElement({
      generatorId: 'blob',
      seed: 'mb-01',
      palette: pal,
      params: { shapeMode: 'metaball', metaballCount: 3, metaballBridge: 0.5 },
    });
    expect(metaball.meta.clipPathD).toBeTruthy();
    expect(exportSvg(metaball, { minify: true })).not.toMatch(/NaN|Infinity/);

    for (const shape of ['ticket', 'postage', 'ripped-paper', 'arch-window']) {
      const m = renderElement({
        generatorId: 'mask',
        seed: `mask-${shape}`,
        palette: pal,
        params: { shape },
      });
      expect(m.meta.clipPathD).toBeTruthy();
      expect(exportSvg(m, { minify: true })).not.toMatch(/NaN|Infinity/);
    }

    for (const style of ['wreath', 'rosette', 'border']) {
      const l = renderElement({
        generatorId: 'leaf',
        seed: `leaf-${style}`,
        palette: pal,
        params: { style },
      });
      expect(exportSvg(l, { minify: true })).not.toMatch(/NaN|Infinity/);
    }

    for (const offset of ['half-brick', 'half-drop']) {
      const p = renderElement({
        generatorId: 'pattern',
        seed: `pat-${offset}`,
        palette: pal,
        params: { offset },
      });
      expect(p.meta.tileUnit).toBeDefined();
      expect(exportSvg(p, { minify: true })).not.toMatch(/NaN|Infinity/);
    }
  });

  it('renders all 8 woodcut styles deterministically and keeps every style under 45KB', () => {
    const pal = getPaletteById('cedar-timber');
    const woodStyles = [
      'woodgrain',
      'tree-rings',
      'planks',
      'bark',
      'flow-hatch',
      'contour-cut',
      'cross-etch',
      'radial-sunburst',
    ] as const;

    for (const style of woodStyles) {
      const a = renderElement({
        generatorId: 'woodcut',
        seed: `wood-${style}`,
        palette: pal,
        params: { style },
      });
      const b = renderElement({
        generatorId: 'woodcut',
        seed: `wood-${style}`,
        palette: pal,
        params: { style },
      });
      const svgA = exportSvg(a, { minify: true });
      expect(svgA).toBe(exportSvg(b, { minify: true }));
      expect(svgA).toMatch(/data-layer="(backdrop|base|accent|stroke|detail)"/);
      expect(svgA).not.toMatch(/NaN|Infinity/);
      expect(svgA.length).toBeLessThan(45000);
    }
  });

  it('renders all 9 guilloche watch-dial and engraving styles deterministically under 45KB', () => {
    const pal = getPaletteById('champagne-dial');
    const styles = [
      'grain-dorge',
      'clou-de-paris',
      'flinque',
      'panier',
      'damiers',
      'vagues',
      'rosette',
      'ribbon',
      'border',
    ] as const;

    for (const style of styles) {
      const a = renderElement({
        generatorId: 'guilloche',
        seed: `watch-${style}`,
        palette: pal,
        params: { style },
      });
      const b = renderElement({
        generatorId: 'guilloche',
        seed: `watch-${style}`,
        palette: pal,
        params: { style },
      });
      const svgA = exportSvg(a, { minify: true });
      expect(svgA).toBe(exportSvg(b, { minify: true }));
      expect(svgA).toMatch(/data-layer="(backdrop|base|accent|stroke|detail)"/);
      expect(svgA).not.toMatch(/NaN|Infinity/);
      expect(svgA.length).toBeLessThan(45000);
    }
  });
});
