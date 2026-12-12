import { describe, expect, it } from 'vitest';
import {
  GENERATORS,
  exportSvg,
  getPaletteById,
  renderElement,
} from '../index';

describe('Semantic Layers & Height / Bump Map Output Mode', () => {
  it('emits strictly monochrome hex colors and bypasses polish filters in outputMode: height', () => {
    const pal = getPaletteById('sunset-coral');
    const heightGenerators = GENERATORS.filter((g) => g.supportsHeightMap);
    expect(heightGenerators.map((g) => g.id)).toEqual([
      'waves',
      'topo',
      'lowpoly',
      'isometric',
      'cellular',
      'guilloche',
      'woodcut',
    ]);

    for (const gen of heightGenerators) {
      const scene = renderElement({
        generatorId: gen.id,
        seed: 'height-check-42',
        palette: pal,
        width: 600,
        height: 600,
        outputMode: 'height',
        polish: { grain: 0.06, shadow: true, transparentBg: false },
      });

      expect(scene.meta.outputMode).toBe('height');
      const svg = exportSvg(scene, { minify: true });
      expect(svg).not.toContain('<feTurbulence');
      expect(svg).not.toContain('<feDropShadow');
      expect(svg).not.toMatch(/NaN|Infinity/);

      // Every 6-digit hex color in the SVG must be strictly monochrome (rr === gg === bb)
      const hexMatches = svg.match(/#[0-9a-fA-F]{6}\b/g) ?? [];
      expect(hexMatches.length).toBeGreaterThan(0);
      for (const hex of hexMatches) {
        const rr = hex.slice(1, 3).toLowerCase();
        const gg = hex.slice(3, 5).toLowerCase();
        const bb = hex.slice(5, 7).toLowerCase();
        expect(rr).toBe(gg);
        expect(gg).toBe(bb);
      }
    }
  });
});

