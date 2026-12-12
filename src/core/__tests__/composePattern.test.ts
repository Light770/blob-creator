import { describe, expect, it } from 'vitest';
import {
  composeTilePattern,
  createPatternFromMotif,
  exportSvg,
  getPaletteById,
  renderElement,
} from '../index';
import type { WallpaperLattice } from '../index';

const LATTICES: readonly WallpaperLattice[] = [
  'grid',
  'half-brick',
  'half-drop',
  'mirror',
  'glide',
  'hex',
  'radial',
];

describe('composeTilePattern & createPatternFromMotif', () => {
  it('composes arbitrary SvgScene motifs across all 7 wallpaper lattices in <use> and inlineCopies modes', () => {
    const pal = getPaletteById('risograph-amber');
    const motif = renderElement({
      generatorId: 'leaf',
      seed: 'motif-leaf-01',
      palette: pal,
      width: 120,
      height: 120,
      polish: { grain: 0, shadow: false, transparentBg: true },
    });

    for (const lattice of LATTICES) {
      const refScene = composeTilePattern(motif, {
        lattice,
        tileSize: 96,
        width: 384,
        height: 384,
        seed: 'wallpaper-01',
        inlineCopies: false,
      });
      const inlineScene = createPatternFromMotif(motif, {
        lattice,
        tileSize: 96,
        width: 384,
        height: 384,
        seed: 'wallpaper-01',
        inlineCopies: true,
      });

      expect(refScene.meta.tileUnit).toBeDefined();
      expect(refScene.meta.tileUnit!.width).toBeGreaterThan(0);
      expect(refScene.meta.tileUnit!.height).toBeGreaterThan(0);

      const refSvg = exportSvg(refScene, { minify: true });
      const inlineSvg = exportSvg(inlineScene, { minify: true });

      expect(refSvg).toContain('<pattern');
      expect(refSvg).toContain('<use');
      expect(inlineSvg).toContain('<pattern');
      expect(inlineSvg).not.toContain('<use');
      expect(refSvg).not.toMatch(/NaN|Infinity/);
      expect(inlineSvg).not.toMatch(/NaN|Infinity/);

      // Byte-identical determinism
      const refScene2 = composeTilePattern(motif, {
        lattice,
        tileSize: 96,
        width: 384,
        height: 384,
        seed: 'wallpaper-01',
        inlineCopies: false,
      });
      expect(exportSvg(refScene2, { minify: true })).toBe(refSvg);
    }
  });
});

