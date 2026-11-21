import { describe, expect, it } from 'vitest';
import {
  createClipPath,
  createDataUri,
  createScene,
  createSet,
  createSvg,
  randomizeParams,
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

  it('supports print-style bleed and responsive fit="cover" cropping', () => {
    const svg = createSvg({
      type: 'bauhaus',
      seed: 'bleed-01',
      width: 1000,
      height: 500,
      params: { style: 'truchet' },
      bleed: 0.15,
      fit: 'cover',
      polish: { transparentBg: true },
    });

    expect(svg).toContain('viewBox="150 75 700 350"');
    expect(svg).toContain('preserveAspectRatio="xMidYMid slice"');
  });

  it('produces collision-free defs IDs when size, params, or palette differ for the same seed', () => {
    const hero = createScene({
      type: 'circuit',
      seed: 'shared-seed',
      width: 1200,
      height: 700,
      params: { traces: 16 },
      palette: 'midnight-aurora',
    });
    const thumb = createScene({
      type: 'circuit',
      seed: 'shared-seed',
      width: 300,
      height: 225,
      params: { traces: 16 },
      palette: 'midnight-aurora',
    });
    const diffParam = createScene({
      type: 'circuit',
      seed: 'shared-seed',
      width: 300,
      height: 225,
      params: { traces: 32 },
      palette: 'midnight-aurora',
    });
    const diffPalette = createScene({
      type: 'circuit',
      seed: 'shared-seed',
      width: 300,
      height: 225,
      params: { traces: 16 },
      palette: 'sunset-coral',
    });

    const prefixes = [
      hero.idPrefix,
      thumb.idPrefix,
      diffParam.idPrefix,
      diffPalette.idPrefix,
    ];
    expect(new Set(prefixes).size).toBe(4);
  });

  it('supports directional edgeFade polish and new opart/leaf parameters', () => {
    const faded = createSvg({
      type: 'circuit',
      seed: 'fade-01',
      params: { layout: 'board', angleMode: '90deg', signalPulses: true },
      polish: { edgeFade: 'left', transparentBg: true },
    });
    expect(faded).toContain('-edge-fade');
    expect(faded).not.toMatch(/\bNaN\b|\bInfinity\b/);

    const riley = createSvg({
      type: 'opart',
      seed: 'riley-hi',
      params: {
        style: 'riley',
        density: 48,
        frequency: 8,
        lineWeight: 0.32,
        phaseDrift: 0.4,
        waveProfile: 'pinch',
        orientation: 'vertical',
      },
    });
    expect(riley).toContain('<path');
    expect(riley).not.toMatch(/\bNaN\b|\bInfinity\b/);

    const floral = createSvg({
      type: 'leaf',
      seed: 'bouquet-01',
      params: {
        style: 'sprig',
        leafShape: 'eucalyptus',
        stems: 4,
        leaves: 8,
        arrangement: 'opposite',
        blossoms: 'flowers',
      },
    });
    expect(floral).toContain('<circle');
    expect(floral).not.toMatch(/\bNaN\b|\bInfinity\b/);
  });

  it('supports universal deterministic variation, randomizeParams, and eclectic sets', () => {
    const p1 = randomizeParams('leaf', 'vary-a');
    const p2 = randomizeParams('leaf', 'vary-a');
    const p3 = randomizeParams('leaf', 'vary-b');
    expect(p1).toEqual(p2);
    expect(p1).not.toEqual(p3);

    const a = createSvg({ type: 'leaf', seed: 'rep-01', variation: 0.75 });
    const b = createSvg({ type: 'leaf', seed: 'rep-01', variation: 0.75 });
    const c = createSvg({ type: 'leaf', seed: 'rep-02', variation: 0.75 });
    expect(a).toBe(b);
    expect(a).not.toBe(c);

    const eclectic = createSet({
      type: 'leaf',
      seed: 'garden-01',
      count: 6,
      cohesion: 'eclectic',
    });
    expect(eclectic).toHaveLength(6);
    const paramFingerprints = new Set(eclectic.map((i) => JSON.stringify(i.params)));
    expect(paramFingerprints.size).toBeGreaterThanOrEqual(4);
  });
});
