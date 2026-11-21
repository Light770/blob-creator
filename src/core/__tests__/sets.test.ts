import { describe, expect, it } from 'vitest';
import {
  buildSetContactSheetScene,
  buildZipArchive,
  exportSetReactModule,
  exportSvg,
  generateSet,
  getPaletteById,
} from '../index';

describe('Cohesive Shape Sets (1-20) & ZIP Bundler', () => {
  const palette = getPaletteById('saas-indigo');

  it('generates 1 to 20 deterministic, distinct, collision-free items', () => {
    const setA = generateSet({
      generatorId: 'blob',
      seed: 'family-01',
      count: 20,
      cohesion: 'balanced',
      palette,
    });
    const setB = generateSet({
      generatorId: 'blob',
      seed: 'family-01',
      count: 20,
      cohesion: 'balanced',
      palette,
    });

    expect(setA).toHaveLength(20);
    expect(setA.map((i) => exportSvg(i.scene))).toEqual(
      setB.map((i) => exportSvg(i.scene)),
    );

    const uniqueSvgs = new Set(setA.map((i) => exportSvg(i.scene, { minify: true })));
    expect(uniqueSvgs.size).toBe(20);

    const uniquePrefixes = new Set(setA.map((i) => i.scene.idPrefix));
    expect(uniquePrefixes.size).toBe(20);
  });

  it('supports single-slot reroll overrides without mutating siblings', () => {
    const base = generateSet({
      generatorId: 'isometric',
      seed: 'iso-family',
      count: 6,
      cohesion: 'tight',
      palette,
    });
    const rerolled = generateSet({
      generatorId: 'isometric',
      seed: 'iso-family',
      count: 6,
      cohesion: 'tight',
      palette,
      slotSeeds: { 2: 'custom-slot-seed' },
    });

    expect(exportSvg(rerolled[0].scene)).toBe(exportSvg(base[0].scene));
    expect(exportSvg(rerolled[1].scene)).toBe(exportSvg(base[1].scene));
    expect(exportSvg(rerolled[2].scene)).not.toBe(exportSvg(base[2].scene));
    expect(exportSvg(rerolled[3].scene)).toBe(exportSvg(base[3].scene));
  });

  it('builds a valid composite contact-sheet SVG and valid PKZIP archive', () => {
    const items = generateSet({
      generatorId: 'bauhaus',
      seed: 'sheet-01',
      count: 6,
      cohesion: 'playful',
      palette: getPaletteById('swiss-bauhaus'),
    });

    const sheetSvg = exportSvg(buildSetContactSheetScene(items), { minify: true });
    expect(sheetSvg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(sheetSvg).toContain('data-set-index="6"');
    expect(sheetSvg).not.toMatch(/\bNaN\b|\bInfinity\b/);

    const zipBytes = buildZipArchive(
      items.map((item) => ({
        name: `bauhaus-${item.label}.svg`,
        content: exportSvg(item.scene, { minify: true }),
      })),
    );

    // PKZIP local file header magic (PK\x03\x04) & EOCD signature (PK\x05\x06)
    expect(zipBytes[0]).toBe(0x50);
    expect(zipBytes[1]).toBe(0x4b);
    expect(zipBytes[2]).toBe(0x03);
    expect(zipBytes[3]).toBe(0x04);

    const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
    const eocdOffset = zipBytes.length - 22;
    expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);
    expect(view.getUint16(eocdOffset + 8, true)).toBe(6);

    const tsxBundle = exportSetReactModule(items, 'bauhaus');
    expect(tsxBundle).toContain('export function Bauhaus01(');
    expect(tsxBundle).toContain('export function Bauhaus06(');
    expect(tsxBundle).toContain('export const BAUHAUS_SET = [Bauhaus01,');
  });
});

