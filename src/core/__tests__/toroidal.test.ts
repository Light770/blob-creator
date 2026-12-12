import { describe, expect, it } from 'vitest';
import {
  GENERATORS,
  createPeriodicNoise2D,
  createRng,
  exportCssBackground,
  exportSvg,
  getPaletteById,
  periodicFbm2D,
  renderElement,
} from '../index';

describe('Toroidal Periodic Noise & Seamless Tileable Generators', () => {
  it('evaluates createPeriodicNoise2D and periodicFbm2D with exact wrap periodicity at u=0/1 and v=0/1', () => {
    const noise = createPeriodicNoise2D(createRng('torus-noise-01'), 4, 3);
    const fbm = periodicFbm2D(createRng('torus-fbm-02'), 4, 4, 3);

    for (const s of [0.05, 0.25, 0.5, 0.75, 0.92]) {
      expect(Math.abs(noise(0, s) - noise(4, s))).toBeLessThan(1e-6);
      expect(Math.abs(noise(s, 0) - noise(s, 3))).toBeLessThan(1e-6);
      expect(Math.abs(fbm(0, s) - fbm(1, s))).toBeLessThan(1e-6);
      expect(Math.abs(fbm(s, 0) - fbm(s, 1))).toBeLessThan(1e-6);
    }
  });

  it('renders every supportsTileable generator deterministically with valid meta.tileUnit and repeating CSS', () => {
    const pal = getPaletteById('atelier-linen');
    const tileables = GENERATORS.filter((g) => g.supportsTileable);
    expect(tileables.length).toBeGreaterThanOrEqual(11);

    for (const gen of tileables) {
      const a = renderElement({
        generatorId: gen.id,
        seed: 'torus-check-17',
        palette: pal,
        width: 600,
        height: 600,
        tileable: true,
      });
      const b = renderElement({
        generatorId: gen.id,
        seed: 'torus-check-17',
        palette: pal,
        width: 600,
        height: 600,
        tileable: true,
      });

      expect(a.meta.tileUnit).toBeDefined();
      expect(a.meta.tileUnit!.width).toBeGreaterThan(0);
      expect(a.meta.tileUnit!.height).toBeGreaterThan(0);

      const svgA = exportSvg(a, { minify: true });
      const svgB = exportSvg(b, { minify: true });
      expect(svgA).toBe(svgB);
      expect(svgA).not.toMatch(/NaN|Infinity/);

      const css = exportCssBackground(a);
      if (a.meta.tileUnit!.horizontalOnly) {
        expect(css).toContain('background-repeat: repeat-x;');
      } else {
        expect(css).toContain('background-repeat: repeat;');
      }
    }
  });
});
