import { describe, expect, it } from 'vitest';
import {
  createClipPath,
  createDataUri,
  createScene,
  createSet,
  createSvg,
} from '../index';

describe('High-Level Public Package API', () => {
  it('creates deterministic SVGs with palette string shorthand', () => {
    const a = createSvg({
      type: 'bauhaus',
      seed: 'pkg-01',
      palette: 'midnight-aurora',
      width: 1280,
      height: 720,
      params: { style: 'truchet', trailingEnds: true },
    });
    const b = createSvg({
      type: 'bauhaus',
      seed: 'pkg-01',
      palette: 'midnight-aurora',
      width: 1280,
      height: 720,
      params: { style: 'truchet', trailingEnds: true },
    });

    expect(a).toBe(b);
    expect(a).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(a).toContain('viewBox="0 0 1280 720"');
    expect(a).not.toMatch(/\bNaN\b|\bInfinity\b/);
  });

  it('creates CSS data URIs, clip-paths, scenes, and cohesive sets', () => {
    const scene = createScene({ type: 'blob', seed: 'scene-1' });
    expect(scene.meta.generatorId).toBe('blob');

    const uri = createDataUri({
      type: 'pattern',
      seed: 'pat-1',
      palette: 'minimal-ink',
    });
    expect(uri.startsWith('url("data:image/svg+xml,')).toBe(true);

    const clip = createClipPath({
      type: 'mask',
      seed: 'mask-1',
      params: { shape: 'scallop' },
    });
    expect(clip.supported).toBe(true);
    expect(clip.cssPathRule).toContain('clip-path:');

    const set = createSet({
      type: 'blob',
      seed: 'family-1',
      count: 4,
      palette: 'sunset-coral',
    });
    expect(set).toHaveLength(4);
    expect(new Set(set.map((item) => item.svg)).size).toBe(4);
  });
});
