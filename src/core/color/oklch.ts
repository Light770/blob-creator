import { clamp } from '../format';
import type { Rng } from '../prng';
import type { HarmonyMode, Palette } from '../types';

export interface RgbColor {
  r: number; // 0..1
  g: number; // 0..1
  b: number; // 0..1
}

export interface OklchColor {
  /** Perceptual lightness in [0, 1]. */
  l: number;
  /** Chroma >= 0 (typically 0..0.37 for sRGB). */
  c: number;
  /** Hue angle in [0, 360). */
  h: number;
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(c: number): number {
  const clamped = clamp(c, 0, 1);
  return clamped <= 0.0031308
    ? 12.92 * clamped
    : 1.055 * clamped ** (1 / 2.4) - 0.055;
}

export function hexToRgb(hex: string): RgbColor {
  const raw = hex.trim().replace(/^#/, '');
  let normalized = raw;
  if (raw.length === 3) {
    normalized = raw[0] + raw[0] + raw[1] + raw[1] + raw[2] + raw[2];
  }
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return { r: 0.31, g: 0.27, b: 0.9 }; // safe fallback indigo
  }
  const int = Number.parseInt(normalized, 16);
  return {
    r: ((int >> 16) & 255) / 255,
    g: ((int >> 8) & 255) / 255,
    b: (int & 255) / 255,
  };
}

export function rgbToHex(rgb: RgbColor): string {
  const toByte = (v: number): string =>
    Math.round(clamp(v, 0, 1) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toByte(rgb.r)}${toByte(rgb.g)}${toByte(rgb.b)}`;
}

export function hexToOklch(hex: string): OklchColor {
  const { r, g, b } = hexToRgb(hex);
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bOk = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.hypot(a, bOk);
  const H = C < 1e-6 ? 0 : ((Math.atan2(bOk, a) * 180) / Math.PI + 360) % 360;

  return { l: clamp(L, 0, 1), c: Math.max(0, C), h: H };
}

function oklchToLinearRgb(color: OklchColor): RgbColor {
  const rad = (color.h * Math.PI) / 180;
  const a = color.c * Math.cos(rad);
  const b = color.c * Math.sin(rad);

  const l_ = color.l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = color.l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = color.l - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

function isInLinearGamut(rgb: RgbColor): boolean {
  const eps = 1e-4;
  return (
    rgb.r >= -eps &&
    rgb.r <= 1 + eps &&
    rgb.g >= -eps &&
    rgb.g <= 1 + eps &&
    rgb.b >= -eps &&
    rgb.b <= 1 + eps
  );
}

/**
 * Converts OKLCH to sRGB hex, preserving hue & lightness via binary-search
 * chroma reduction whenever the requested color exceeds sRGB gamut.
 */
export function oklchToHex(color: OklchColor): string {
  const l = clamp(color.l, 0, 1);
  const h = ((color.h % 360) + 360) % 360;
  const c = Math.max(0, color.c);

  if (l <= 0.0001) return '#000000';
  if (l >= 0.9999) return '#ffffff';

  let lin = oklchToLinearRgb({ l, c, h });
  if (!isInLinearGamut(lin)) {
    let lo = 0;
    let hi = c;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) * 0.5;
      const candidate = oklchToLinearRgb({ l, c: mid, h });
      if (isInLinearGamut(candidate)) {
        lo = mid;
        lin = candidate;
      } else {
        hi = mid;
      }
    }
  }

  return rgbToHex({
    r: linearToSrgb(lin.r),
    g: linearToSrgb(lin.g),
    b: linearToSrgb(lin.b),
  });
}

export function adjustOklch(
  hex: string,
  delta: { l?: number; c?: number; h?: number },
): string {
  const base = hexToOklch(hex);
  const nextL = clamp(base.l + (delta.l ?? 0), 0.04, 0.98);
  // Gently taper chroma near lightness extremes to avoid harsh neon clipping.
  const extremeDamp = nextL < 0.22 || nextL > 0.88 ? 0.82 : 1;
  const nextC = Math.max(0, (base.c + (delta.c ?? 0)) * extremeDamp);
  const nextH = (((base.h + (delta.h ?? 0)) % 360) + 360) % 360;
  return oklchToHex({ l: nextL, c: nextC, h: nextH });
}

/**
 * Generates `count` perceptually smooth tonal steps ordered from lightest
 * to darkest around `baseHex`.
 */
export function makeTonalRamp(
  baseHex: string,
  count: number,
  spread = 0.34,
): string[] {
  const safeCount = Math.max(1, Math.round(count));
  if (safeCount === 1) return [baseHex];

  const base = hexToOklch(baseHex);
  const half = clamp(spread, 0.08, 0.55) * 0.5;
  const maxL = clamp(base.l + half, 0.28, 0.93);
  const minL = clamp(base.l - half, 0.18, maxL - 0.12);

  const ramp: string[] = [];
  for (let i = 0; i < safeCount; i++) {
    const t = i / (safeCount - 1);
    const l = maxL - t * (maxL - minL);
    // Slightly fuller chroma in the midtones, softer at extremes
    const midBell = 1 - Math.abs(t - 0.5) * 0.38;
    const c = base.c * midBell;
    // Subtle hue drift across tonal steps makes gradients feel richer
    const h = (base.h + (t - 0.5) * 14 + 360) % 360;
    ramp.push(oklchToHex({ l, c, h }));
  }
  return ramp;
}

/** Relative WCAG 2.1 luminance in [0, 1]. */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * srgbToLinear(r) +
    0.7152 * srgbToLinear(g) +
    0.0722 * srgbToLinear(b)
  );
}

/** WCAG 2.1 contrast ratio in [1, 21]. */
export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Generates a curated-feeling OKLCH color harmony palette. */
export function generateHarmony(
  rng: Rng,
  mode: HarmonyMode,
  theme: 'light' | 'dark',
): Palette {
  const baseH = rng.range(0, 360);
  const hueOffsets: Record<HarmonyMode, number[]> = {
    analogous: [0, 26, -24, 52, 8],
    complementary: [0, 180, 18, 198, -14],
    split: [0, 150, 210, 22, 175],
    triadic: [0, 120, 240, 24, 145],
    monochrome: [0, 4, -4, 8, -8],
  };

  const offsets = hueOffsets[mode];
  const background =
    theme === 'light'
      ? oklchToHex({
          l: rng.range(0.965, 0.988),
          c: rng.range(0.005, 0.014),
          h: baseH,
        })
      : oklchToHex({
          l: rng.range(0.135, 0.185),
          c: rng.range(0.01, 0.024),
          h: baseH,
        });

  const primaryL =
    theme === 'light' ? rng.range(0.5, 0.62) : rng.range(0.62, 0.74);
  const primaryC =
    mode === 'monochrome' ? rng.range(0.04, 0.09) : rng.range(0.13, 0.2);

  const lSteps =
    theme === 'light'
      ? [primaryL, primaryL + 0.12, primaryL + 0.04, 0.84, 0.3]
      : [primaryL, primaryL + 0.08, primaryL - 0.06, 0.82, 0.34];

  const cScale = [1, 0.92, 0.96, 0.55, 0.65];

  const colors = offsets.map((deg, idx) =>
    oklchToHex({
      l: clamp(lSteps[idx], 0.22, 0.9),
      c: primaryC * cScale[idx],
      h: (baseH + deg + 360) % 360,
    }),
  );

  const id = `harmony-${mode}-${theme}-${Math.round(baseH)}`;
  const modeLabel = mode.charAt(0).toUpperCase() + mode.slice(1);
  return {
    id,
    name: `${modeLabel} ${theme === 'dark' ? 'Dark' : 'Light'}`,
    theme,
    background,
    colors,
  };
}

