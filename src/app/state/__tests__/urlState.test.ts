import { describe, expect, it } from 'vitest';
import { DEFAULT_POLISH, getGenerator, getPaletteById } from '@core/index';
import { parseStudioUrl, serializeStudioUrl } from '../urlState';

describe('URL State Serialization & Clamping', () => {
  it('round-trips studio state including set size and cohesion through search params', () => {
    const gen = getGenerator('blob');
    const palette = getPaletteById('midnight-aurora');
    const original = {
      generatorId: 'blob',
      seed: 'neon-orbit-99',
      palette,
      params: { ...gen.defaults, points: 9, variance: 0.3, fillMode: 'outline' },
      polish: {
        ...DEFAULT_POLISH,
        grain: 0.05,
        shadow: true,
        transparentBg: true,
        motion: 'breathe' as const,
        motionSpeed: 'medium' as const,
      },
      surface: 'dark' as const,
      contextMode: 'grid' as const,
      setCount: 12,
      setCohesion: 'playful' as const,
    };

    const search = serializeStudioUrl(original);
    const restored = parseStudioUrl(search);

    expect(restored).not.toBeNull();
    expect(restored!.generatorId).toBe('blob');
    expect(restored!.seed).toBe('neon-orbit-99');
    expect(restored!.palette.id).toBe('midnight-aurora');
    expect(restored!.params.points).toBe(9);
    expect(restored!.params.variance).toBe(0.3);
    expect(restored!.params.fillMode).toBe('outline');
    expect(restored!.polish.grain).toBe(0.05);
    expect(restored!.polish.shadow).toBe(true);
    expect(restored!.polish.transparentBg).toBe(true);
    expect(restored!.polish.motion).toBe('breathe');
    expect(restored!.polish.motionSpeed).toBe('medium');
    expect(restored!.surface).toBe('dark');
    expect(restored!.contextMode).toBe('grid');
    expect(restored!.setCount).toBe(12);
    expect(restored!.setCohesion).toBe('playful');
  });

  it('preserves transparent palette background through URL round-trip', () => {
    const palette = {
      ...getPaletteById('saas-indigo'),
      id: 'custom',
      name: 'Custom Palette',
      background: 'transparent',
    };
    const search = serializeStudioUrl({
      generatorId: 'aurora',
      seed: 'transp-01',
      palette,
      params: {},
      polish: { ...DEFAULT_POLISH, transparentBg: false },
      surface: 'checker',
      contextMode: 'element',
      setCount: 1,
      setCohesion: 'balanced',
    });
    const restored = parseStudioUrl(search);
    expect(restored).not.toBeNull();
    expect(restored!.palette.background).toBe('transparent');
  });

  it('clamps malicious or out-of-range URL params to safe aesthetic bounds', () => {
    const parsed = parseStudioUrl(
      '?g=blob&s=safe&p_points=999&p_variance=-50&p_fillMode=invalid&grain=5&n=999',
    );
    expect(parsed).not.toBeNull();
    expect(parsed!.params.points).toBe(20); // clamped to max 20
    expect(parsed!.params.variance).toBe(0.05); // clamped to min 0.05
    expect(parsed!.params.fillMode).toBe('gradient'); // fallback to default
    expect(parsed!.polish.grain).toBe(0.09); // clamped to max 0.09
    expect(parsed!.setCount).toBe(20); // clamped to max 20
  });
});
