import { hashHex } from './prng';

/**
 * Formats a number for SVG attributes/path data:
 * - Guards against NaN / Infinity / -0 / sub-epsilon scientific notation
 * - Rounds to at most `decimals` places (default 2)
 * - Strips trailing zeros
 */
export function fmt(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '0';
  const rounded = Number(n.toFixed(decimals));
  if (Math.abs(rounded) < 1e-6) return '0';
  return String(rounded);
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Converts normalized elevation `t ∈ [0, 1]` into a strict monochrome `#rrggbb` hex. */
export function grayHex(t: number): string {
  const v = Math.round(clamp(t, 0, 1) * 255);
  const h = v.toString(16).padStart(2, '0');
  return `#${h}${h}${h}`;
}

/** Deterministic, collision-free SVG <defs> ID prefix for a scene. */
export function makeIdPrefix(generatorId: string, seed: string): string {
  return `bc-${hashHex(`${generatorId}:${seed}`)}`;
}

/** Escapes XML special characters for safe SVG attribute and text emission. */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

