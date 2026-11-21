import { describe, expect, it } from 'vitest';
import {
  CURATED_PALETTES,
  contrastRatio,
  createRng,
  fmt,
  generateHarmony,
  hashHex,
  hashSeed,
  hexToOklch,
  hexToRgb,
  makeTonalRamp,
  oklchToHex,
} from '../index';

describe('PRNG & Formatting', () => {
  it('produces identical streams for identical seeds', () => {
    const a = createRng('blob-seed-123');
    const b = createRng('blob-seed-123');
    const seqA = Array.from({ length: 20 }, () => a.next());
    const seqB = Array.from({ length: 20 }, () => b.next());
    expect(seqA).toEqual(seqB);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('produces distinct streams for distinct seeds and forked namespaces', () => {
    const a = createRng('seed-a');
    const b = createRng('seed-b');
    expect(a.next()).not.toBe(b.next());

    const f1 = createRng('same').fork('shape');
    const f2 = createRng('same').fork('colors');
    expect(f1.next()).not.toBe(f2.next());
  });

  it('hashes consistently to 6-char lowercase hex', () => {
    expect(hashSeed('alpha')).toBe(hashSeed('alpha'));
    expect(hashHex('alpha')).toMatch(/^[0-9a-f]{6}$/);
  });

  it('formats numbers safely without NaN, Infinity, -0, or scientific notation', () => {
    expect(fmt(12.3456)).toBe('12.35');
    expect(fmt(12.0001)).toBe('12');
    expect(fmt(-0)).toBe('0');
    expect(fmt(1e-9)).toBe('0');
    expect(fmt(Number.NaN)).toBe('0');
    expect(fmt(Number.POSITIVE_INFINITY)).toBe('0');
  });
});

describe('OKLCH Color Engine', () => {
  it('round-trips hex -> OKLCH -> hex within ±2 per RGB channel', () => {
    const samples = [
      '#000000',
      '#ffffff',
      '#4f46e5',
      '#22d3ee',
      '#e63946',
      '#2d5a27',
      '#f4a261',
      ...CURATED_PALETTES.flatMap((p) => [p.background, ...p.colors]),
    ];

    for (const hex of samples) {
      const roundTripped = oklchToHex(hexToOklch(hex));
      const orig = hexToRgb(hex);
      const next = hexToRgb(roundTripped);
      expect(Math.abs(orig.r - next.r) * 255).toBeLessThanOrEqual(2);
      expect(Math.abs(orig.g - next.g) * 255).toBeLessThanOrEqual(2);
      expect(Math.abs(orig.b - next.b) * 255).toBeLessThanOrEqual(2);
    }
  });

  it('produces monotonically ordered tonal ramps', () => {
    const ramp = makeTonalRamp('#4f46e5', 5, 0.36);
    expect(ramp).toHaveLength(5);
    const lightnesses = ramp.map((h) => hexToOklch(h).l);
    for (let i = 1; i < lightnesses.length; i++) {
      expect(lightnesses[i]).toBeLessThanOrEqual(lightnesses[i - 1] + 0.01);
    }
  });

  it('computes accurate WCAG contrast ratios and deterministic harmonies', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrastRatio('#4f46e5', '#4f46e5')).toBeCloseTo(1, 2);

    const h1 = generateHarmony(createRng('pal-1'), 'analogous', 'dark');
    const h2 = generateHarmony(createRng('pal-1'), 'analogous', 'dark');
    expect(h1).toEqual(h2);
    expect(h1.colors).toHaveLength(5);
    expect(h1.background).toMatch(/^#[0-9a-f]{6}$/);
  });
});

