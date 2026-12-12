import {
  PAINT_MEDIUM_OPTIONS,
  createPainterlySurface,
  type PaintMediumId,
} from '../brushEngine';
import { paintArchivalPaper } from '../paper';
import { clamp, createNoise2D, lerp } from '../prng';
import type { PrintGenerator } from '../types';

export interface DrypointParams extends Record<string, unknown> {
  mode: 'hybrid' | 'caustics' | 'chords' | 'vortex' | 'strata' | 'monolith';
  paintMedium: PaintMediumId;
  refraction: number;
  lensScale: number;
  pockets: number;
  reliefShadow: number;
  wakeSpread: number;
  wakeShare: number;
  jaggedCrag: number;
  iterations: number;
  inkDensity: number;
  charcoalSoftness: number;
  strokeBreakup: number;
  borderWeight: number;
  deckle: number;
  secondaryRatio: number;
  paperTooth: number;
}

interface Pt {
  x: number;
  y: number;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface OpticalLens {
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle: number;
  power: number;
}

interface RidgeSeg {
  a: Pt;
  b: Pt;
  nx: number;
  ny: number;
  bowPx: number;
}

interface StrandJob {
  a: Pt;
  b: Pt;
  /** Curved midpoint deviation perpendicular to chord A->B (from optical caustic refraction!) */
  bowPx: number;
  /** Unit normal (nx, ny) pointing toward the chosen ONE-SIDED shadow-paint wake */
  nx: number;
  ny: number;
  /** Half-width of the strand core line itself (px) */
  coreHalfW: number;
  /** Paint load along the strand core (0.35..1.1) */
  coreLoad: number;
  /** True for the final ~26% of strands that cast a one-sided dense-paint -> charcoal-gradient shadow wake */
  hasShadowWake: boolean;
  /** Total width of the one-sided shadow gradient wake (px) */
  wakeWidthPx: number;
  /** Width of the dense thick paint lip hugging the line before fading into charcoal grain (px) */
  denseLipPx: number;
  /** Peak paint load deposited by the one-sided wake right next to the line */
  wakeLoad: number;
  /** Falloff exponent of the one-sided shadow gradient */
  wakePow: number;
  /** 0 = charcoal lamp-black, 1 = alizarin crimson, 2 = deep oxblood */
  pigment: 0 | 1 | 2;
  /** How strongly the strand & its shadow wake break up intermittently along the line */
  breakupBias: number;
  /**
   * 0 for ~78% of strands (taut, crisp architectural straight/bowed lines);
   * > 0 for ~22% of selected organic impasto elements that break into jagged 3D crags & organic non-straight filaments!
   */
  jaggedAmount: number;
  /**
   * 0 = strictly one-sided 3D relief cliff (with dark overhang cast shadow on d < 0);
   * 0.25..0.95 = two-sided / bilateral painted chord where dense paint & dry-brush charcoal spread on BOTH sides of the line!
   */
  backWakeRatio: number;
  /** True only for primary 3D cliff folds that cast a pitch-black overhang drop shadow onto the lower plane (d < 0) */
  hasCliffOverhang: boolean;
  /** True for outer wall vignette strands so their wake width never pinches down to a thin line with a white gap */
  isWallVignette?: boolean;
  seed: number;
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / Math.max(1e-5, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

export const drypointGenerator: PrintGenerator<DrypointParams> = {
  id: 'drypoint',
  name: 'Intaglio Swept Chords',
  shortName: 'Shadowed Chords',
  tagline: 'Refractive charcoal strands with one-sided thick-paint-to-charcoal shadow wakes',
  description:
    '100% line-driven intaglio engine: traces refracted caustic strands and swept chords over cold-press rag paper, where selected foreground strands cast a one-sided dense-paint lip that fades into a grainy charcoal gradient and blends into thick paint where lines cross.',
  defaultAspect: '1:1',
  defaults: {
    mode: 'hybrid',
    paintMedium: 'intaglio-charcoal',
    refraction: 0.92,
    lensScale: 1.95,
    pockets: 2,
    reliefShadow: 1.25,
    wakeSpread: 1.22,
    wakeShare: 0.22,
    jaggedCrag: 0.24,
    iterations: 1750,
    inkDensity: 1.32,
    charcoalSoftness: 1.22,
    strokeBreakup: 0.56,
    borderWeight: 1.22,
    deckle: 10,
    secondaryRatio: 0.05,
    paperTooth: 0.9,
  },
  controls: [
    {
      key: 'mode',
      label: 'Design Style',
      type: 'select',
      options: [
        { value: 'hybrid', label: 'Crossed Intaglio Folds' },
        { value: 'vortex', label: 'Eclipse Vortex Oculi' },
        { value: 'strata', label: 'Tectonic Strata Cliffs' },
        { value: 'monolith', label: 'Brutalist Impasto Slashes' },
        { value: 'caustics', label: 'Refractive Caustic Veil' },
        { value: 'chords', label: 'Architectural Swept Chords' },
      ],
      group: 'composition',
    },
    { key: 'reliefShadow', label: 'Shadow & Paint Load', type: 'slider', min: 0, max: 3.5, step: 0.05, group: 'composition' },
    { key: 'wakeSpread', label: 'Wake Width & Lip', type: 'slider', min: 0.2, max: 3.5, step: 0.05, group: 'composition' },
    { key: 'wakeShare', label: 'Shadow Strand Share', type: 'slider', min: 0.02, max: 0.65, step: 0.02, group: 'composition' },
    { key: 'jaggedCrag', label: 'Organic Jagged Share', type: 'slider', min: 0, max: 1.0, step: 0.04, group: 'composition' },
    { key: 'refraction', label: 'Caustic Bend', type: 'slider', min: 0, max: 3.5, step: 0.05, group: 'composition' },
    { key: 'lensScale', label: 'Lens Frequency', type: 'slider', min: 0.4, max: 6.0, step: 0.1, group: 'composition' },
    { key: 'pockets', label: 'Optical Clearings', type: 'slider', min: 0, max: 7, step: 1, group: 'composition' },
    {
      key: 'iterations',
      label: 'Strand Count',
      type: 'slider',
      min: 200,
      max: 6000,
      step: 100,
      group: 'composition',
    },
    {
      key: 'paintMedium',
      label: 'Painting Medium',
      type: 'select',
      options: PAINT_MEDIUM_OPTIONS,
      group: 'medium',
    },
    { key: 'inkDensity', label: 'Paint & Charcoal Load', type: 'slider', min: 0.2, max: 3.5, step: 0.05, group: 'medium' },
    { key: 'charcoalSoftness', label: 'Strand & Lip Weight', type: 'slider', min: 0.3, max: 4.0, step: 0.05, group: 'medium' },
    { key: 'strokeBreakup', label: 'Brush Lift & Breakup', type: 'slider', min: 0, max: 1.5, step: 0.05, group: 'medium' },
    { key: 'secondaryRatio', label: 'Second Paint Mix', type: 'slider', min: 0, max: 1.0, step: 0.02, group: 'medium' },
    { key: 'borderWeight', label: 'Frame Ink Mass', type: 'slider', min: 0, max: 3.0, step: 0.05, group: 'paper' },
    { key: 'deckle', label: 'Deckled Edge Fray', type: 'slider', min: 0, max: 40, step: 1, unit: 'px', group: 'paper' },
    { key: 'paperTooth', label: 'Paper Grain Bite', type: 'slider', min: 0.05, max: 1.6, step: 0.05, group: 'paper' },
  ],
  presets: [
    {
      id: 'drypoint-etching-01',
      name: 'Charcoal Etching N°1',
      seed: 'copperplate-19',
      paletteId: 'charcoal-rag',
      aspectId: '1:1',
      params: {
        mode: 'hybrid',
        refraction: 0.92,
        lensScale: 1.95,
        pockets: 2,
        reliefShadow: 1.25,
        wakeSpread: 1.22,
        wakeShare: 0.22,
        jaggedCrag: 0.24,
        iterations: 1750,
        inkDensity: 1.32,
        charcoalSoftness: 1.22,
        strokeBreakup: 0.56,
        borderWeight: 1.22,
        deckle: 10,
        secondaryRatio: 0.05,
        paperTooth: 0.9,
      },
    },
    {
      id: 'drypoint-alizarin-tall',
      name: 'Alizarin Intaglio (Tall)',
      seed: 'crimson-plate-07',
      paletteId: 'alizarin-intaglio',
      aspectId: '1:2',
      params: {
        mode: 'hybrid',
        refraction: 0.88,
        lensScale: 2.0,
        pockets: 3,
        reliefShadow: 1.35,
        wakeSpread: 1.3,
        wakeShare: 0.25,
        jaggedCrag: 0.26,
        iterations: 2050,
        inkDensity: 1.42,
        charcoalSoftness: 1.26,
        strokeBreakup: 0.58,
        borderWeight: 1.3,
        deckle: 11,
        secondaryRatio: 0.48,
        paperTooth: 0.92,
      },
    },
    {
      id: 'drypoint-prussian-loom',
      name: 'Prussian Caustic Veil',
      seed: 'prussian-44',
      paletteId: 'prussian-copper',
      aspectId: '3:4',
      params: {
        mode: 'caustics',
        refraction: 1.25,
        lensScale: 2.2,
        pockets: 2,
        reliefShadow: 1.15,
        wakeSpread: 1.15,
        wakeShare: 0.2,
        jaggedCrag: 0.2,
        iterations: 1750,
        inkDensity: 1.25,
        charcoalSoftness: 1.15,
        strokeBreakup: 0.52,
        borderWeight: 1.08,
        deckle: 9,
        secondaryRatio: 0.38,
        paperTooth: 0.86,
      },
    },
    {
      id: 'drypoint-slash-study',
      name: 'Shadowed Swept Chords',
      seed: 'drypoint-88',
      paletteId: 'sepia-archive',
      aspectId: '4:3',
      params: {
        mode: 'chords',
        refraction: 0.55,
        lensScale: 1.85,
        pockets: 2,
        reliefShadow: 1.28,
        wakeSpread: 1.26,
        wakeShare: 0.24,
        jaggedCrag: 0.25,
        iterations: 1650,
        inkDensity: 1.34,
        charcoalSoftness: 1.24,
        strokeBreakup: 0.58,
        borderWeight: 1.15,
        deckle: 10,
        secondaryRatio: 0.36,
        paperTooth: 0.88,
      },
    },
    {
      id: 'drypoint-mezzotint-dark',
      name: 'Silver Mezzotint',
      seed: 'silver-plate-03',
      paletteId: 'obsidian-silver',
      aspectId: '1:1',
      params: {
        mode: 'hybrid',
        refraction: 0.96,
        lensScale: 2.0,
        pockets: 2,
        reliefShadow: 1.15,
        wakeSpread: 1.15,
        wakeShare: 0.2,
        jaggedCrag: 0.2,
        iterations: 1700,
        inkDensity: 1.18,
        charcoalSoftness: 1.18,
        strokeBreakup: 0.54,
        borderWeight: 1.0,
        deckle: 9,
        secondaryRatio: 0.32,
        paperTooth: 0.84,
      },
    },
    {
      id: 'drypoint-eclipse-vortex',
      name: 'Eclipse Vortex Oculi',
      seed: 'eclipse-ring-24',
      paletteId: 'vermilion-sumi',
      aspectId: '1:1',
      params: {
        mode: 'vortex',
        refraction: 1.15,
        lensScale: 1.8,
        pockets: 1,
        reliefShadow: 1.4,
        wakeSpread: 1.32,
        wakeShare: 0.26,
        jaggedCrag: 0.22,
        iterations: 1850,
        inkDensity: 1.38,
        charcoalSoftness: 1.24,
        strokeBreakup: 0.52,
        borderWeight: 1.26,
        deckle: 11,
        secondaryRatio: 0.42,
        paperTooth: 0.92,
      },
    },
    {
      id: 'drypoint-tectonic-strata',
      name: 'Tectonic Strata Cliffs',
      seed: 'fault-scarp-17',
      paletteId: 'ochre-umber',
      aspectId: '3:4',
      params: {
        mode: 'strata',
        refraction: 0.65,
        lensScale: 1.75,
        pockets: 3,
        reliefShadow: 1.48,
        wakeSpread: 1.38,
        wakeShare: 0.28,
        jaggedCrag: 0.36,
        iterations: 1800,
        inkDensity: 1.44,
        charcoalSoftness: 1.28,
        strokeBreakup: 0.54,
        borderWeight: 1.24,
        deckle: 11,
        secondaryRatio: 0.46,
        paperTooth: 0.94,
      },
    },
    {
      id: 'drypoint-brutalist-monolith',
      name: 'Brutalist Impasto Slash',
      seed: 'soulages-slab-09',
      paletteId: 'alizarin-intaglio',
      aspectId: '1:1',
      params: {
        mode: 'monolith',
        paintMedium: 'oil-impasto',
        refraction: 0.48,
        lensScale: 1.6,
        pockets: 2,
        reliefShadow: 1.62,
        wakeSpread: 1.75,
        wakeShare: 0.18,
        jaggedCrag: 0.44,
        iterations: 1350,
        inkDensity: 1.52,
        charcoalSoftness: 1.55,
        strokeBreakup: 0.62,
        borderWeight: 1.18,
        deckle: 12,
        secondaryRatio: 0.44,
        paperTooth: 0.96,
      },
    },
    {
      id: 'drypoint-watercolor-aquarelle',
      name: 'Watercolor Caustic Bloom',
      seed: 'aquarelle-bloom-16',
      paletteId: 'cobalt-chalk',
      aspectId: '3:4',
      params: {
        mode: 'vortex',
        paintMedium: 'watercolor',
        refraction: 1.35,
        lensScale: 2.1,
        pockets: 2,
        reliefShadow: 1.45,
        wakeSpread: 1.55,
        wakeShare: 0.3,
        jaggedCrag: 0.18,
        iterations: 1650,
        inkDensity: 1.36,
        charcoalSoftness: 1.28,
        strokeBreakup: 0.42,
        borderWeight: 1.12,
        deckle: 12,
        secondaryRatio: 0.52,
        paperTooth: 0.95,
      },
    },
    {
      id: 'drypoint-acrylic-knife-strata',
      name: 'Acrylic Knife Strata',
      seed: 'palette-knife-31',
      paletteId: 'vermilion-sumi',
      aspectId: '1:1',
      params: {
        mode: 'strata',
        paintMedium: 'acrylic-knife',
        refraction: 0.72,
        lensScale: 1.85,
        pockets: 3,
        reliefShadow: 1.58,
        wakeSpread: 1.48,
        wakeShare: 0.28,
        jaggedCrag: 0.38,
        iterations: 1700,
        inkDensity: 1.48,
        charcoalSoftness: 1.38,
        strokeBreakup: 0.56,
        borderWeight: 1.22,
        deckle: 11,
        secondaryRatio: 0.48,
        paperTooth: 0.94,
      },
    },
    {
      id: 'drypoint-mixed-atelier',
      name: 'Mixed Media Atelier (Wash + Oil)',
      seed: 'atelier-mixed-22',
      paletteId: 'violet-iron',
      aspectId: '1:2',
      params: {
        mode: 'hybrid',
        paintMedium: 'mixed-atelier',
        refraction: 0.96,
        lensScale: 2.05,
        pockets: 3,
        reliefShadow: 1.42,
        wakeSpread: 1.4,
        wakeShare: 0.26,
        jaggedCrag: 0.28,
        iterations: 1950,
        inkDensity: 1.42,
        charcoalSoftness: 1.32,
        strokeBreakup: 0.52,
        borderWeight: 1.26,
        deckle: 11,
        secondaryRatio: 0.5,
        paperTooth: 0.92,
      },
    },
  ],
  createSession({ ctx, width, height, unit, rng, seed, palette, params }) {
    // Start on clean archival cotton rag paper — ZERO pre-baked curvy Perlin background!
    // Every single grain of charcoal & dense paint is deposited directly along the strands!
    paintArchivalPaper(ctx, width, height, palette, rng, params.paperTooth * 0.42);

    const sRng = rng.fork('line-driven-wakes-v16');
    const lensNoise = createNoise2D(rng.fork('optical-lens'));
    const edgeNoise = createNoise2D(rng.fork('deckle-edge'));
    const paperNoise = createNoise2D(rng.fork('bandlimited-paper'));
    const strokeNoise = createNoise2D(rng.fork('strand-pressure'));
    const crimsonNoise = createNoise2D(rng.fork('crimson-zone'));

    const lxOff = sRng.range(-40, 40);
    const lyOff = sRng.range(-40, 40);
    const cnOff = sRng.range(-30, 30);

    const margin = Math.max(26, Math.min(width, height) * 0.056);
    const minX = margin;
    const maxX = width - margin;
    const minY = margin;
    const maxY = height - margin;
    const boxW = maxX - minX;
    const boxH = maxY - minY;
    const minBox = Math.min(boxW, boxH);
    const aspect = boxH / boxW;

    const strandBudget = Math.round(clamp(params.iterations, 200, 6000));
    const refrStrength = clamp(params.refraction, 0, 3.5);
    const lensFreq = clamp(params.lensScale, 0.4, 6.0);
    const wakeStrength = clamp(params.reliefShadow, 0, 3.5);
    const wakeSpread = clamp(params.wakeSpread ?? 1.22, 0.2, 3.5);
    const wakeShare = clamp(params.wakeShare ?? 0.22, 0.02, 0.65);
    const jaggedShare = clamp(params.jaggedCrag ?? 0.24, 0, 1.0);
    const inkLoad = clamp(params.inkDensity, 0.2, 3.5);
    const weightScale = clamp(params.charcoalSoftness, 0.3, 4.0);
    const breakupAmt = clamp(params.strokeBreakup, 0, 1.5);
    const borderW = clamp(params.borderWeight, 0, 3.0);
    const decklePx = clamp(params.deckle, 0, 40) * unit;
    const secRatio = clamp(params.secondaryRatio, 0, 1.0);
    const toothBite = clamp(params.paperTooth, 0.05, 1.6);

    const imgData = ctx.getImageData(0, 0, width, height);
    const pixels = imgData.data;
    // Save clean archival paper base so wet-paint accumulation blends cleanly over paper
    const basePaperPixels = new Uint8ClampedArray(pixels);
    const isDarkPaper = Boolean(palette.isDarkPaper);

    // Per-pixel Subtractive Wet-Paint & Charcoal Accumulation Buffers!
    // Separating Black/Charcoal ink and Crimson/Oxblood ink ensures true subtractive printmaking physics:
    // - A red shadow wake passing over a black charcoal line darkens into rich oxblood-black (never erases black into flat red!).
    // - A single shadow-bearing strand has dense thick paint close to the line (0 <= d <= denseLipPx) and a pure
    //   grainy charcoal gradient across its one-sided wake (deltaW <= 0.25 < 0.44 valley-fill threshold).
    // - Wherever two or more shadow-bearing strands CROSS, their wake loads sum past 0.44, physically blending
    //   and filling the paper valleys with dense thick paint right at the intersection!
    const totalPixels = width * height;
    const blackCharcoalBuf = new Float32Array(totalPixels);
    const crimsonCharcoalBuf = new Float32Array(totalPixels);
    const blackWakeBuf = new Float32Array(totalPixels);
    const crimsonWakeBuf = new Float32Array(totalPixels);
    const oxbloodTintBuf = new Float32Array(totalPixels);

    // Rich archival printmaking inks (preserve true Alizarin Crimson saturation!)
    const priRgb = hexToRgb(palette.inkPrimary);
    const rawSec = hexToRgb(palette.inkSecondary);
    const rawAcc = hexToRgb(palette.inkAccent);
    const secRgb: RGB = rawSec;
    const oxbloodRgb: RGB = {
      r: Math.round(lerp(priRgb.r, secRgb.r, 0.66)),
      g: Math.round(lerp(priRgb.g, secRgb.g, 0.52)),
      b: Math.round(lerp(priRgb.b, secRgb.b, 0.54)),
    };
    const accRgb: RGB = rawAcc;

    // ------------------------------------------------------------------
    // 1. Clumped Cold-Press Cotton Rag Paper Heightmap (512x512)
    //    Combines 3.5..9px clumped paper-tooth islands + 1.8..3.5px crisp cotton pores
    //    so dry-brush wakes break into tactile, crusty paint/charcoal grain clusters
    //    (NEVER smooth airbrushed spray mist and NEVER 1px TV static!).
    // ------------------------------------------------------------------
    const TILE = 512;
    const TILE_MASK = TILE - 1;
    const paperTile = new Float32Array(TILE * TILE);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const wx = paperNoise(x * 0.08 + 2.3, y * 0.08 + 7.1) * 1.8;
        const wy = paperNoise(x * 0.08 + 19.7, y * 0.08 + 11.3) * 1.8;
        // 4..9px clumped cotton islands (gives the crusty dry-brush grain seen in the original print!)
        const clump = paperNoise((x + wx) * 0.19 + 5.1, (y + wy) * 0.19 + 13.7) * 0.5 + 0.5;
        // 2.5..5px medium cold-press tooth
        const med = paperNoise((x - wy) * 0.46 + 31.4, (y + wx) * 0.46 + 23.9) * 0.5 + 0.5;
        // 1.5..2.5px crisp charcoal fiber pores
        const fine = paperNoise(x * 1.15 + 67.1, y * 1.15 + 43.8) * 0.5 + 0.5;
        const raw = clump * 0.42 + med * 0.36 + fine * 0.22;
        paperTile[y * TILE + x] = clamp((raw - 0.18) / 0.64, 0, 1);
      }
    }

    const invUnit = 1 / Math.max(0.25, unit);
    const samplePaperH = (px: number, py: number): number => {
      const tx = ((px * invUnit * 0.92) | 0) & TILE_MASK;
      const ty = ((py * invUnit * 0.92) | 0) & TILE_MASK;
      return paperTile[(ty << 9) | tx];
    };

    // ------------------------------------------------------------------
    // 2. Fast O(1) Organic Deckled Plate Bounds
    // ------------------------------------------------------------------
    const wallOffset = (wallId: number, t: number): number => {
      if (decklePx < 0.2) return 0;
      const base = wallId * 23.7;
      const w1 = edgeNoise(base + t * 4.2, wallId * 2.9) * 0.44;
      const w2 = edgeNoise(base + t * 14.5, wallId * 8.1) * 0.34;
      const w3 = edgeNoise(base + t * 38.0, wallId * 16.7) * 0.22;
      return (w1 + w2 + w3) * decklePx * 0.88;
    };

    const topEdge = new Float32Array(width);
    const botEdge = new Float32Array(width);
    for (let x = 0; x < width; x++) {
      const u = clamp((x - minX) / boxW, 0, 1);
      topEdge[x] = minY + wallOffset(0, u);
      botEdge[x] = maxY + wallOffset(2, u);
    }
    const leftEdge = new Float32Array(height);
    const rightEdge = new Float32Array(height);
    for (let y = 0; y < height; y++) {
      const v = clamp((y - minY) / boxH, 0, 1);
      leftEdge[y] = minX + wallOffset(3, v);
      rightEdge[y] = maxX + wallOffset(1, v);
    }

    const deckledWallPt = (wall: number, t: number, inset = 0): Pt => {
      const u = clamp(t, 0, 1);
      const off = wallOffset(wall, u);
      if (wall === 0) return { x: minX + u * boxW, y: minY + off + inset };
      if (wall === 1) return { x: maxX + off - inset, y: minY + u * boxH };
      if (wall === 2) return { x: minX + u * boxW, y: maxY + off - inset };
      return { x: minX + off + inset, y: minY + u * boxH };
    };

    // ------------------------------------------------------------------
    // 3. Optical Refractive Field n(x, y) & Seed-Driven Clearing Basins
    // ------------------------------------------------------------------
    // Archetype 0: Classic Square Etching (upper-center chamber + lower-right chamber + bottom-left fan)
    // Archetype 1: Classic Tall Intaglio (upper-left & mid-left clearings + upper-right nexus fan + lower shelf)
    // Archetype 2+: Seed-driven procedural variations across all 4 quadrants!
    const isDefaultSquareSeed = seed === 'copperplate-19';
    const isDefaultTallSeed = seed === 'crimson-plate-07';
    const flipX = isDefaultSquareSeed || isDefaultTallSeed ? false : sRng.chance(0.42);
    const rotQuadrant = isDefaultSquareSeed || isDefaultTallSeed ? 0 : sRng.int(0, 3);
    const isVortexMode = params.mode === 'vortex';
    const isStrataMode = params.mode === 'strata';
    const isMonolithMode = params.mode === 'monolith';
    const lensCount = isVortexMode ? Math.max(1, Math.round(clamp(params.pockets, 1, 3))) : Math.round(clamp(params.pockets, 0, 7));
    const lenses: OpticalLens[] = [];

    for (let i = 0; i < lensCount; i++) {
      let u: number;
      let v: number;
      let rxS: number;
      let ryS: number;
      let ang: number;

      if (isVortexMode && i === 0) {
        // Off-center luminous solar eclipse / stone-well oculus
        u = (flipX ? 0.54 : 0.46) + sRng.range(-0.07, 0.07);
        v = 0.46 + sRng.range(-0.07, 0.07);
        rxS = sRng.range(0.25, 0.32);
        ryS = sRng.range(0.23, 0.30);
        ang = sRng.range(-0.4, 0.4);
      } else if (isStrataMode) {
        // Tiered horizontal canyon clearings between stepped geological fault scarps
        const tierT = lensCount === 1 ? 0.45 : lerp(0.22, 0.80, i / (lensCount - 1));
        u = clamp(0.32 + (i % 2) * 0.34 + sRng.range(-0.12, 0.12), 0.22, 0.78);
        v = clamp(tierT + sRng.range(-0.05, 0.05), 0.16, 0.86);
        rxS = sRng.range(0.26, 0.36);
        ryS = sRng.range(0.11, 0.16);
        ang = sRng.range(-0.18, 0.18);
      } else if (lensCount === 2 && aspect <= 1.25) {
        if (i === 0) {
          // Upper-center luminous chamber (or seed-rotated variant)
          const baseU = rotQuadrant % 2 === 0 ? 0.47 : 0.34;
          const baseV = rotQuadrant < 2 ? 0.25 : 0.32;
          u = (flipX ? 1 - baseU : baseU) + sRng.range(-0.07, 0.07);
          v = baseV + sRng.range(-0.06, 0.06);
          rxS = sRng.range(0.24, 0.31);
          ryS = sRng.range(0.18, 0.24);
          ang = (flipX ? -0.32 : 0.32) + sRng.range(-0.25, 0.25);
        } else {
          // Lower-right luminous chamber (separated from upper-center by the main diagonal fold!)
          const baseU = rotQuadrant % 2 === 0 ? 0.67 : 0.64;
          const baseV = rotQuadrant < 2 ? 0.68 : 0.72;
          u = (flipX ? 1 - baseU : baseU) + sRng.range(-0.07, 0.07);
          v = baseV + sRng.range(-0.06, 0.06);
          rxS = sRng.range(0.22, 0.28);
          ryS = sRng.range(0.18, 0.23);
          ang = (flipX ? 0.38 : -0.38) + sRng.range(-0.25, 0.25);
        }
      } else if (lensCount >= 3 && aspect > 1.25) {
        if (i === 0) {
          // Upper-left luminous clearing above the main diagonal fold
          u = (flipX ? 0.68 : 0.32) + sRng.range(-0.05, 0.05);
          v = 0.29 + sRng.range(-0.04, 0.04);
          rxS = sRng.range(0.20, 0.26);
          ryS = sRng.range(0.14, 0.18) * aspect * 0.65;
          ang = flipX ? 0.28 : -0.28;
        } else if (i === 1) {
          // Upper-middle/right fan clearing
          u = (flipX ? 0.36 : 0.64) + sRng.range(-0.05, 0.05);
          v = 0.16 + sRng.range(-0.03, 0.03);
          rxS = sRng.range(0.18, 0.24);
          ryS = sRng.range(0.11, 0.15) * aspect * 0.64;
          ang = flipX ? -0.22 : 0.22;
        } else if (i === 2) {
          // Middle-left clearing right above the horizontal shelf (y ~ 0.58)
          u = (flipX ? 0.56 : 0.44) + sRng.range(-0.06, 0.06);
          v = 0.57 + sRng.range(-0.04, 0.04);
          rxS = sRng.range(0.19, 0.24);
          ryS = sRng.range(0.10, 0.13) * aspect * 0.60;
          ang = sRng.range(-0.3, 0.3);
        } else {
          u = sRng.range(0.28, 0.72);
          v = lerp(0.75, 0.90, (i - 3) / Math.max(1, lensCount - 3)) + sRng.range(-0.04, 0.04);
          rxS = sRng.range(0.16, 0.22);
          ryS = sRng.range(0.09, 0.12) * aspect * 0.58;
          ang = sRng.range(-0.4, 0.4);
        }
      } else {
        const t = lensCount === 1 ? 0.46 : lerp(0.22, 0.78, i / (lensCount - 1));
        v = clamp(t + sRng.range(-0.07, 0.07), 0.16, 0.84);
        u = (i % 2 === 0) !== flipX ? sRng.range(0.28, 0.48) : sRng.range(0.52, 0.74);
        rxS = sRng.range(0.21, 0.29);
        ryS = sRng.range(0.16, 0.23);
        ang = sRng.range(-0.55, 0.55);
      }

      lenses.push({
        x: minX + u * boxW,
        y: minY + v * boxH,
        rx: minBox * rxS,
        ry: minBox * ryS,
        angle: ang + sRng.range(-0.18, 0.18),
        power: sRng.range(0.95, 1.2),
      });
    }

    const gridW = 120;
    const gridH = Math.max(120, Math.round(120 * aspect));
    const nGrid = new Float32Array(gridW * gridH);
    const gxGrid = new Float32Array(gridW * gridH);
    const gyGrid = new Float32Array(gridW * gridH);

    for (let gy = 0; gy < gridH; gy++) {
      const v = gy / (gridH - 1);
      const y = minY + v * boxH;
      for (let gx = 0; gx < gridW; gx++) {
        const u = gx / (gridW - 1);
        const x = minX + u * boxW;
        const n1 = lensNoise(lxOff + u * lensFreq, lyOff + v * lensFreq * aspect);
        const n2 = lensNoise(lxOff + u * lensFreq * 2.1 + 11, lyOff + v * lensFreq * 2.1 * aspect + 7);
        let domeDip = 0;
        for (const l of lenses) {
          const dx = x - l.x;
          const dy = y - l.y;
          const cos = Math.cos(-l.angle);
          const sin = Math.sin(-l.angle);
          const lx = (dx * cos - dy * sin) / l.rx;
          const ly = (dx * sin + dy * cos) / l.ry;
          const r2 = lx * lx + ly * ly;
          if (r2 < 2.6) domeDip += Math.exp(-r2 * 1.5) * l.power;
        }
        nGrid[gy * gridW + gx] = n1 * 0.7 + n2 * 0.25 - domeDip * 1.15;
      }
    }

    for (let gy = 0; gy < gridH; gy++) {
      const y0 = Math.max(0, gy - 1);
      const y1 = Math.min(gridH - 1, gy + 1);
      for (let gx = 0; gx < gridW; gx++) {
        const x0 = Math.max(0, gx - 1);
        const x1 = Math.min(gridW - 1, gx + 1);
        const idx = gy * gridW + gx;
        gxGrid[idx] = clamp((nGrid[gy * gridW + x1] - nGrid[gy * gridW + x0]) * 0.5, -0.048, 0.048);
        gyGrid[idx] = clamp((nGrid[y1 * gridW + gx] - nGrid[y0 * gridW + gx]) * 0.5, -0.048, 0.048);
      }
    }

    const sampleGrad = (grid: Float32Array, x: number, y: number): number => {
      const fx = clamp(((x - minX) / boxW) * (gridW - 1), 0, gridW - 1.001);
      const fy = clamp(((y - minY) / boxH) * (gridH - 1), 0, gridH - 1.001);
      const ix = fx | 0;
      const iy = fy | 0;
      const tx = fx - ix;
      const ty = fy - iy;
      const row0 = iy * gridW + ix;
      const row1 = row0 + gridW;
      return (grid[row0] * (1 - tx) + grid[row0 + 1] * tx) * (1 - ty) +
        (grid[row1] * (1 - tx) + grid[row1 + 1] * tx) * ty;
    };

    const sampleCrimsonField = (x: number, y: number): number => {
      if (secRatio <= 0.005) return 0;
      const u = clamp((x - minX) / boxW, 0, 1);
      const v = clamp((y - minY) / boxH, 0, 1);
      const n = crimsonNoise(cnOff + u * 2.5, cnOff + v * 2.5 * aspect) * 0.5 + 0.5;
      const diagBias = Math.exp(-Math.pow((u - (1 - v) * 0.85) * 2.2, 2)) * 0.45;
      const lowerBias = aspect > 1.25 ? clamp((v - 0.5) * 1.4, 0, 0.5) : 0.1;
      return clamp((n * 0.56 + diagBias + lowerBias) * secRatio * 1.48, 0, 0.95);
    };

    const pickPigmentAt = (x: number, y: number, bias = 0): 0 | 1 | 2 => {
      const p = clamp(sampleCrimsonField(x, y) + bias * secRatio, 0, 0.92);
      if (sRng.chance(p)) return sRng.chance(0.54) ? 2 : 1;
      return 0;
    };

    /** Normalized distance from segment A->B to the closest optical clearing center (< 1 = inside clearing). */
    const minClearingRatio = (a: Pt, b: Pt): { ratio: number; lens: OpticalLens | null; closestPt: Pt } => {
      const vx = b.x - a.x;
      const vy = b.y - a.y;
      const l2 = vx * vx + vy * vy || 1;
      let best = 1e9;
      let bestLens: OpticalLens | null = lenses[0] ?? null;
      let bestPt = { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
      for (const l of lenses) {
        const t = clamp(((l.x - a.x) * vx + (l.y - a.y) * vy) / l2, 0, 1);
        const px = a.x + t * vx;
        const py = a.y + t * vy;
        const r = Math.hypot((px - l.x) / l.rx, (py - l.y) / l.ry);
        if (r < best) {
          best = r;
          bestLens = l;
          bestPt = { x: px, y: py };
        }
      }
      return { ratio: best, lens: bestLens, closestPt: bestPt };
    };

    /**
     * Computes a subtle refractive bow that gently deflects a chord A->B around the nearest optical clearing
     * while preserving taut architectural swept-chord tension!
     */
    const computeRefractedBow = (a: Pt, b: Pt, baseBow: number): { bowPx: number; clearRatio: number } => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const info = minClearingRatio(a, b);
      if (!info.lens || info.ratio >= 1.05) return { bowPx: baseBow, clearRatio: info.ratio };
      const awayX = info.closestPt.x - info.lens.x;
      const awayY = info.closestPt.y - info.lens.y;
      const side = awayX * nx + awayY * ny >= 0 ? 1 : -1;
      const push =
        Math.pow(clamp(1.05 - info.ratio, 0, 1), 1.35) *
        Math.min(info.lens.rx, info.lens.ry) *
        0.18 *
        refrStrength;
      return {
        bowPx: clamp(baseBow + side * push, -minBox * 0.14, minBox * 0.14),
        clearRatio: info.ratio,
      };
    };

    /**
     * Orients a strand's one-sided shadow normal so:
     * - Strands near or inside an optical clearing (r < 0.92) cast their heavy shadow wake OUTWARD
     *   to preserve the luminous clearing (while ~28% of rim strands cast a soft grainy dust wake INWARD
     *   so the clearing edge is never a sharp cut-out polygon!).
     * - Strands outside clearings follow consistent downward-inward 3D relief lighting!
     */
    const orientWakeNormal = (
      midX: number,
      midY: number,
      nx: number,
      ny: number,
      allowInwardDust = false,
    ): [number, number] => {
      let nearest: OpticalLens | null = null;
      let bestR = 1e9;
      for (const l of lenses) {
        const r = Math.hypot((midX - l.x) / l.rx, (midY - l.y) / l.ry);
        if (r < bestR) {
          bestR = r;
          nearest = l;
        }
      }
      if (nearest && bestR < 1.05) {
        const outDot = (midX - nearest.x) * nx + (midY - nearest.y) * ny;
        // If allowInwardDust is true on a rim strand, point INWARD so grainy charcoal bleeds softly into the clearing!
        if (allowInwardDust) {
          return outDot > 0 ? [-nx, -ny] : [nx, ny];
        }
        return outDot < 0 ? [-nx, -ny] : [nx, ny];
      }
      const lightDx = flipX ? -0.38 : 0.38;
      const lightDy = 0.85;
      const u = (midX - minX) / boxW;
      const v = (midY - minY) / boxH;
      const wallPullX = u < 0.14 ? 0.9 : u > 0.86 ? -0.9 : lightDx;
      const wallPullY = v < 0.14 ? 0.9 : v > 0.86 ? -0.9 : lightDy;
      if (nx * wallPullX + ny * wallPullY < 0) {
        return [-nx, -ny];
      }
      return [nx, ny];
    };

    // ------------------------------------------------------------------
    // 3B. Interior Structural Ridges (Aspect- & Seed-Driven Plane Subdivision!)
    //     - On 1:1 plates: Crossing-X central nexus (upper-left -> lower-right main fold +
    //       bottom-left -> mid-right fan fold + steep right-wall chord + upper-center 3D relief scar!),
    //       with NO artificial horizontal bar cutting across the bottom!
    //     - On 1:2 tall plates: Steep mid-left -> upper-right fold + upper-left counter-ridge +
    //       iconic horizontal shelf at y ~ 0.69 + lower-chamber crossing diagonals!
    // ------------------------------------------------------------------
    const ridges: RidgeSeg[] = [];
    const makeRidge = (a: Pt, b: Pt, forceN: [number, number], bowFrac = 0.025): RidgeSeg => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      let nx = -dy / len;
      let ny = dx / len;
      let bowPx = sRng.range(-bowFrac, bowFrac) * minBox;
      if (nx * forceN[0] + ny * forceNormalSign(forceN)) {
        // handled below
      }
      if (nx * forceN[0] + ny * forceN[1] < 0) {
        nx = -nx;
        ny = -ny;
        bowPx = -bowPx;
      }
      return { a, b, nx, ny, bowPx };
    };
    function forceNormalSign(fn: [number, number]): number {
      return fn[1];
    }

    let ridgeMain: RidgeSeg;
    let ridgeCounter: RidgeSeg;
    let nexusPt: Pt;

    if (isVortexMode) {
      // ECLIPSE VORTEX OCULI ARCHETYPE:
      // 6 polygonal tangent chords wrapping around the primary luminous oculus (lenses[0])
      const oculus = lenses[0] ?? {
        x: minX + boxW * 0.48,
        y: minY + boxH * 0.48,
        rx: minBox * 0.26,
        ry: minBox * 0.26,
        angle: 0,
        power: 1.1,
      };
      nexusPt = { x: oculus.x, y: oculus.y };
      const ringSides = 6;
      const baseRot = sRng.range(0, Math.PI);
      for (let s = 0; s < ringSides; s++) {
        const th = baseRot + (s / ringSides) * Math.PI * 2 + sRng.range(-0.08, 0.08);
        const rad = Math.max(oculus.rx, oculus.ry) * sRng.range(0.88, 1.06);
        const cx = oculus.x + Math.cos(th) * rad;
        const cy = oculus.y + Math.sin(th) * rad;
        const tx = -Math.sin(th);
        const ty = Math.cos(th);
        const halfSpan = minBox * 0.62;
        const pA: Pt = {
          x: clamp(cx - tx * halfSpan, minX, maxX),
          y: clamp(cy - ty * halfSpan, minY, maxY),
        };
        const pB: Pt = {
          x: clamp(cx + tx * halfSpan, minX, maxX),
          y: clamp(cy + ty * halfSpan, minY, maxY),
        };
        // Normal points OUTWARD from the oculus center so thick paint & charcoal wake sweeps outward around the ring!
        const rSeg = makeRidge(pA, pB, [Math.cos(th), Math.sin(th)], 0.042);
        ridges.push(rSeg);
      }
      ridgeMain = ridges[0];
      ridgeCounter = ridges[3] ?? ridges[1];
    } else if (isStrataMode) {
      // TECTONIC STRATA CLIFFS ARCHETYPE:
      // 4-5 stepped horizontal/tilted geological fault scarps with deep overhang drop shadows + 1 steep fissure fault!
      const tierYs = [0.22, 0.41, 0.60, 0.78];
      for (let t = 0; t < tierYs.length; t++) {
        const yL = clamp(tierYs[t] + sRng.range(-0.04, 0.04), 0.14, 0.88);
        const tilt = (t % 2 === 0 ? 1 : -1) * sRng.range(0.04, 0.15);
        const yR = clamp(yL + tilt, 0.14, 0.88);
        const scarp = makeRidge(
          deckledWallPt(3, yL),
          deckledWallPt(1, yR),
          [0, 1], // Casts 3D cliff relief wake downward onto the lower terrace!
          0.028,
        );
        ridges.push(scarp);
      }
      // Steep cross-fissure fault cutting across the strata
      const fissure = makeRidge(
        deckledWallPt(0, sRng.range(0.28, 0.72)),
        deckledWallPt(2, sRng.range(0.24, 0.76)),
        [flipX ? -1 : 1, 0.25],
        0.022,
      );
      ridges.push(fissure);
      ridgeMain = ridges[1];
      ridgeCounter = fissure;
      nexusPt = {
        x: minX + boxW * sRng.range(0.38, 0.62),
        y: minY + boxH * sRng.range(0.36, 0.58),
      };
    } else if (isMonolithMode) {
      // BRUTALIST IMPASTO SLASHES ARCHETYPE (Soulages / Kline monumental slab aesthetic):
      // 3 monumental, heavy intersecting architectural slabs across open rag paper!
      ridgeMain = makeRidge(
        deckledWallPt(flipX ? 1 : 3, sRng.range(0.18, 0.42)),
        deckledWallPt(flipX ? 3 : 1, sRng.range(0.62, 0.86)),
        [flipX ? 0.5 : -0.5, 0.85],
        0.018,
      );
      ridges.push(ridgeMain);
      ridgeCounter = makeRidge(
        deckledWallPt(0, sRng.range(0.24, 0.58)),
        deckledWallPt(2, sRng.range(0.42, 0.78)),
        [flipX ? -0.88 : 0.88, 0.35],
        0.016,
      );
      ridges.push(ridgeCounter);
      const slabCross = makeRidge(
        deckledWallPt(3, sRng.range(0.62, 0.82)),
        deckledWallPt(1, sRng.range(0.22, 0.48)),
        [0.35, -0.92],
        0.02,
      );
      ridges.push(slabCross);
      nexusPt = {
        x: (ridgeMain.a.x + ridgeMain.b.x) * 0.5,
        y: (ridgeMain.a.y + ridgeMain.b.y) * 0.5,
      };
    } else if (aspect <= 1.25) {
      // 1:1 SQUARE / LANDSCAPE ARCHETYPE (Matches the original square monochrome etching & varies richly by seed!):
      // R0: Main Diagonal Fold running from upper-left/mid-left (y ~ 0.18..0.38) down-right to lower-right (y ~ 0.68..0.86)
      const r0L = rotQuadrant === 2 ? sRng.range(0.55, 0.78) : sRng.range(0.18, 0.38);
      const r0R = rotQuadrant === 2 ? sRng.range(0.18, 0.38) : sRng.range(0.68, 0.85);
      ridgeMain = makeRidge(
        deckledWallPt(flipX ? 1 : 3, r0L),
        deckledWallPt(flipX ? 3 : 1, r0R),
        [flipX ? 0.55 : -0.55, 0.82],
        0.032,
      );
      ridges.push(ridgeMain);

      const nexusT = sRng.range(0.46, 0.58);
      nexusPt = {
        x: lerp(ridgeMain.a.x, ridgeMain.b.x, nexusT) + ridgeMain.nx * (4 * nexusT * (1 - nexusT) * ridgeMain.bowPx),
        y: lerp(ridgeMain.a.y, ridgeMain.b.y, nexusT) + ridgeMain.ny * (4 * nexusT * (1 - nexusT) * ridgeMain.bowPx),
      };

      // R1: Crossing Fan-Axis Ridge from bottom-left (y ~ 0.82..0.94) up-right through the center nexus to mid-right (y ~ 0.34..0.52)
      const r1L = sRng.range(0.80, 0.94);
      const r1R = sRng.range(0.32, 0.52);
      ridgeCounter = makeRidge(
        deckledWallPt(flipX ? 1 : 3, r1L),
        deckledWallPt(flipX ? 3 : 1, r1R),
        [flipX ? -0.45 : 0.45, -0.88],
        0.028,
      );
      ridges.push(ridgeCounter);

      // R2: Steep Right-Chamber Structural Chord (from top-right x ~ 0.72..0.86 down to lower-right/bottom)
      const ridgeRightWall = makeRidge(
        deckledWallPt(0, flipX ? sRng.range(0.14, 0.28) : sRng.range(0.72, 0.86)),
        deckledWallPt(2, flipX ? sRng.range(0.08, 0.24) : sRng.range(0.76, 0.92)),
        [flipX ? -1 : 1, 0.2],
        0.022,
      );
      ridges.push(ridgeRightWall);

      // R3: Upper-Left / Mid-Left Structural Fold (frames the left dark woven chamber)
      const ridgeLeftChamber = makeRidge(
        deckledWallPt(0, flipX ? sRng.range(0.62, 0.82) : sRng.range(0.18, 0.38)),
        deckledWallPt(flipX ? 1 : 3, sRng.range(0.45, 0.68)),
        [flipX ? 0.7 : -0.7, -0.7],
        0.024,
      );
      ridges.push(ridgeLeftChamber);
    } else {
      // 1:2 TALL INTAGLIO ARCHETYPE (Matches the original tall crimson & black print!):
      const r0LeftY = flipX ? sRng.range(0.22, 0.34) : sRng.range(0.54, 0.64);
      const r0RightY = flipX ? sRng.range(0.54, 0.64) : sRng.range(0.20, 0.32);
      ridgeMain = makeRidge(
        deckledWallPt(3, r0LeftY),
        deckledWallPt(1, r0RightY),
        [flipX ? -0.45 : 0.45, 0.88],
        0.032,
      );
      ridges.push(ridgeMain);

      const nexusT = flipX ? sRng.range(0.36, 0.46) : sRng.range(0.54, 0.64);
      nexusPt = {
        x: lerp(ridgeMain.a.x, ridgeMain.b.x, nexusT) + ridgeMain.nx * (4 * nexusT * (1 - nexusT) * ridgeMain.bowPx),
        y: lerp(ridgeMain.a.y, ridgeMain.b.y, nexusT) + ridgeMain.ny * (4 * nexusT * (1 - nexusT) * ridgeMain.bowPx),
      };

      const r1Start = deckledWallPt(0, flipX ? sRng.range(0.62, 0.84) : sRng.range(0.18, 0.36));
      const r1End = deckledWallPt(flipX ? 3 : 1, sRng.range(0.64, 0.80));
      ridgeCounter = makeRidge(r1Start, r1End, [flipX ? 0.55 : -0.55, 0.82], 0.028);
      ridges.push(ridgeCounter);

      // R2: Iconic Lower Horizontal / Tilted Structural Shelf at y ~ 0.68..0.72
      const shelfYL = sRng.range(0.67, 0.72);
      const shelfYR = shelfYL + sRng.range(-0.03, 0.04);
      const ridgeShelf = makeRidge(
        deckledWallPt(3, shelfYL),
        deckledWallPt(1, clamp(shelfYR, 0.64, 0.76)),
        [0, -1],
        0.016,
      );
      ridges.push(ridgeShelf);

      // R3: Upper-Left Arching Sub-Ridge
      const ridgeUpperArch = makeRidge(
        deckledWallPt(3, sRng.range(0.16, 0.28)),
        deckledWallPt(0, sRng.range(0.42, 0.64)),
        [0.45, 0.88],
        0.024,
      );
      ridges.push(ridgeUpperArch);

      // R4: Lower-Chamber Diagonal Ridge (below the shelf y = 0.70..0.96)
      const ridgeLowerDiag = makeRidge(
        deckledWallPt(3, sRng.range(0.74, 0.88)),
        deckledWallPt(2, flipX ? sRng.range(0.18, 0.45) : sRng.range(0.55, 0.84)),
        [flipX ? -0.5 : 0.5, -0.86],
        0.022,
      );
      ridges.push(ridgeLowerDiag);
    }

    // ------------------------------------------------------------------
    // 3C. True 3D Craggy Fault-Scarp Heightfield Z(x, y) & Ray-Marched 3D Cast Shadows!
    //     - In the open basins (clearings), Z(x, y) is low and flat -> lines stay razor-straight!
    //     - Along the structural folds & fault cliffs, Z(x, y) rises into craggy 3D plateaus and scarps:
    //       1) 3D Parallax Displacement (x + Z*Vx, y + Z*Vy) warps strands & cliff edges into organic,
    //          jagged overhangs and wrinkled filaments right in the thick painted zones!
    //       2) 3D Horizon Ray-Marching casts a deep pitch-black drop shadow directly underneath each
    //          jagged red/oxblood cliff rim onto the lower plane beneath it!
    // ------------------------------------------------------------------
    const cragNoise = createNoise2D(rng.fork('3d-crag-relief'));
    const hGridW = 180;
    const hGridH = Math.max(180, Math.round(180 * aspect));
    const zBaseGrid = new Float32Array(hGridW * hGridH);

    for (let gy = 0; gy < hGridH; gy++) {
      const v = gy / (hGridH - 1);
      const y = minY + v * boxH;
      for (let gx = 0; gx < hGridW; gx++) {
        const u = gx / (hGridW - 1);
        const x = minX + u * boxW;

        // Suppress 3D crag height inside the bright optical clearings so lines in clearings stay straight!
        let clearingFlat = 1.0;
        for (const l of lenses) {
          const r = Math.hypot((x - l.x) / l.rx, (y - l.y) / l.ry);
          if (r < 0.95) {
            clearingFlat = Math.min(clearingFlat, smoothstep(0.32, 0.95, r));
          }
        }

        // Accumulate 3D fault-scarp elevation across the interior structural ridges (R0..R3)
        let faultZ = 0;
        for (let rIdx = 0; rIdx < ridges.length; rIdx++) {
          const r = ridges[rIdx];
          const rdx = r.b.x - r.a.x;
          const rdy = r.b.y - r.a.y;
          const rLen = Math.hypot(rdx, rdy) || 1;
          const rtx = rdx / rLen;
          const rty = rdy / rLen;
          const rx = x - r.a.x;
          const ry = y - r.a.y;
          const s = rx * rtx + ry * rty;
          const ur = clamp(s / rLen, 0, 1);
          const bow = 4 * ur * (1 - ur) * r.bowPx;
          // Perturb the fault scarp line with organic crag noise so the cliff rim itself is jagged & organic!
          const faultJag =
            (cragNoise(rIdx * 19.3 + ur * 7.5, ur * 18.0 + 3.7) * 0.65 +
              cragNoise(rIdx * 31.1 + ur * 22.0, ur * 41.0 + 11.2) * 0.35) *
            14.0 *
            unit *
            (0.35 + 0.65 * clearingFlat);
          const d = rx * r.nx + ry * r.ny - bow - faultJag;

          // Asymmetric 3D fault cliff:
          // - Upper plateau side (-55px <= d <= 4px): rises to a sharp craggy plateau lip right at d = 0
          // - Lower shadow side (d > 4px): drops steeply down the cliff scarp into the lower plane!
          const plateauW = minBox * (rIdx === 0 ? 0.16 : rIdx === 2 ? 0.14 : 0.11) * wakeSpread;
          const cliffDropW = minBox * 0.025;
          let scarp = 0;
          if (d <= 0 && d > -plateauW) {
            const tUp = 1.0 - Math.abs(d) / plateauW;
            scarp = Math.pow(tUp, 0.85);
          } else if (d > 0 && d < cliffDropW) {
            const tDrop = 1.0 - d / cliffDropW;
            scarp = tDrop * tDrop;
          }
          const weight = rIdx === 0 ? 1.0 : rIdx === 2 ? 0.88 : 0.72;
          faultZ = Math.max(faultZ, scarp * weight);
        }

        // Multi-octave ridged-fBm rock/impasto crags on top of the fault plateaus
        const c1 = 1.0 - Math.abs(cragNoise(u * 6.5 + 4.1, v * 6.5 * aspect + 8.3));
        const c2 = 1.0 - Math.abs(cragNoise(u * 16.0 + 17.9, v * 16.0 * aspect + 23.1));
        const c3 = cragNoise(u * 38.0 + 51.2, v * 38.0 * aspect + 39.4) * 0.5 + 0.5;
        const cragDetail = c1 * 0.48 + c2 * 0.34 + c3 * 0.18;

        zBaseGrid[gy * hGridW + gx] =
          faultZ * (0.45 + 0.55 * cragDetail) * (0.25 + 0.75 * clearingFlat) * clamp(wakeStrength, 0, 2.8);
      }
    }

    const sampleZBase = (x: number, y: number): number => {
      const fx = clamp(((x - minX) / boxW) * (hGridW - 1), 0, hGridW - 1.001);
      const fy = clamp(((y - minY) / boxH) * (hGridH - 1), 0, hGridH - 1.001);
      const ix = fx | 0;
      const iy = fy | 0;
      const tx = fx - ix;
      const ty = fy - iy;
      const row0 = iy * hGridW + ix;
      const row1 = row0 + hGridW;
      return (
        (zBaseGrid[row0] * (1 - tx) + zBaseGrid[row0 + 1] * tx) * (1 - ty) +
        (zBaseGrid[row1] * (1 - tx) + zBaseGrid[row1 + 1] * tx) * ty
      );
    };

    /**
     * Shared 2D Spatial 3D-Crag Displacement Field (wx, wy):
     * Because this displacement is a coherent 2D spatial field on the canvas (rather than per-strand 1D random noise),
     * all strands and fold boundaries passing through an elevated 3D ridge warp COHERENTLY together into
     * jagged, stepped 3D cliff edges and organic crooked filaments, while staying straight in the flat basins!
     */
    const sampleSpatialWarp = (x: number, y: number): { dx: number; dy: number; crag: number; z: number } => {
      const z0 = sampleZBase(x, y);
      // Even outside the main ridges, allow subtle organic crag pockets where wakes accumulate
      const env = clamp(0.18 + z0 * 1.15, 0.15, 1.45);
      // Multi-octave ridged + turbulent 2D displacement (creates stepped jagged cliff teeth & organic filaments!)
      const n1x = cragNoise(x * 0.018 * invUnit + 5.3, y * 0.018 * invUnit + 11.7);
      const n1y = cragNoise(x * 0.018 * invUnit + 29.1, y * 0.018 * invUnit + 17.4);
      // Sharp ridged-noise teeth (1 - |noise|) for jagged cliff steps
      const toothX = (1.0 - Math.abs(cragNoise(x * 0.048 * invUnit + 41.2, y * 0.048 * invUnit + 63.8)) - 0.5) * 2.0;
      const toothY = (1.0 - Math.abs(cragNoise(x * 0.048 * invUnit + 83.5, y * 0.048 * invUnit + 19.2)) - 0.5) * 2.0;
      // High-frequency organic crag micro-jags
      const jagX = cragNoise(x * 0.115 * invUnit + 103.1, y * 0.115 * invUnit + 47.9);
      const jagY = cragNoise(x * 0.115 * invUnit + 59.4, y * 0.115 * invUnit + 91.6);

      const amp = (4.5 + env * 15.5) * unit * clamp(0.55 + wakeStrength * 0.45, 0.3, 1.8);
      const dx = (n1x * 0.48 + toothX * 0.36 + jagX * 0.16) * amp;
      const dy = (n1y * 0.48 + toothY * 0.36 + jagY * 0.16) * amp;
      const crag = clamp((toothX + toothY) * 0.35 + (jagX + jagY) * 0.25 + 0.5, 0, 1);
      return { dx, dy, crag, z: z0 };
    };
    const findRidgeStop = (a: Pt, b: Pt, minFrac = 0.28): Pt | null => {
      const rdx = b.x - a.x;
      const rdy = b.y - a.y;
      let bestT = 2.0;
      let hit: Pt | null = null;
      for (const r of ridges) {
        const sdx = r.b.x - r.a.x;
        const sdy = r.b.y - r.a.y;
        const denom = rdx * sdy - rdy * sdx;
        if (Math.abs(denom) < 1e-3) continue;
        const qpx = r.a.x - a.x;
        const qpy = r.a.y - a.y;
        const t = (qpx * sdy - qpy * sdx) / denom;
        const u = (qpx * rdy - qpy * rdx) / denom;
        if (t > minFrac && t < 0.92 && u > 0.04 && u < 0.96 && t < bestT) {
          bestT = t;
          const bow = 4 * u * (1 - u) * r.bowPx;
          hit = {
            x: a.x + t * rdx + r.nx * bow * 0.35,
            y: a.y + t * rdy + r.ny * bow * 0.35,
          };
        }
      }
      return hit;
    };

    /**
     * Traces an optical caustic ray from (x0, y0) at launchAngle through ∇n(x, y)
     * until it hits a plate wall, returning its entry A, exit B, and curved bow deviation!
     */
    const traceOpticalChord = (
      x0: number,
      y0: number,
      launchAngle: number,
      refrMult: number,
    ): { a: Pt; b: Pt; bowPx: number } | null => {
      const step = 6.0 * unit;
      const maxSteps = Math.ceil((Math.hypot(boxW, boxH) * 1.3) / step);
      const turnRate = refrStrength * refrMult * 0.36 * (step / (5 * unit));

      let x = x0;
      let y = y0;
      let dx = Math.cos(launchAngle);
      let dy = Math.sin(launchAngle);
      const pts: Pt[] = [{ x, y }];

      for (let i = 0; i < maxSteps; i++) {
        const gx = sampleGrad(gxGrid, x, y);
        const gy = sampleGrad(gyGrid, x, y);
        dx += gx * turnRate;
        dy += gy * turnRate;
        const inv = 1 / (Math.hypot(dx, dy) || 1);
        dx *= inv;
        dy *= inv;
        x += dx * step;
        y += dy * step;
        pts.push({ x, y });

        if (
          i > 6 &&
          (x <= minX - decklePx * 0.4 ||
            x >= maxX + decklePx * 0.4 ||
            y <= minY - decklePx * 0.4 ||
            y >= maxY + decklePx * 0.4)
        ) {
          break;
        }
      }

      if (pts.length < 6) return null;
      const a = pts[0];
      const b = pts[pts.length - 1];
      const mid = pts[pts.length >> 1];
      const cdx = b.x - a.x;
      const cdy = b.y - a.y;
      const cLen = Math.hypot(cdx, cdy);
      if (cLen < 18 * unit) return null;
      const nx = -cdy / cLen;
      const ny = cdx / cLen;
      const chordMidX = (a.x + b.x) * 0.5;
      const chordMidY = (a.y + b.y) * 0.5;
      const bowPx = (mid.x - chordMidX) * nx + (mid.y - chordMidY) * ny;
      return { a, b, bowPx: clamp(bowPx, -minBox * 0.22, minBox * 0.22) };
    };

    // ------------------------------------------------------------------
    // 4. Build Coherent Strand Queue:
    //    - Early/Middle Strands (~93%): Fine & bold grainy charcoal fibers (caustics, fans, swept chords)
    //    - Late/Structural Strands (~7%, ~55-75 well-spaced strands near the end):
    //      Carry the ONE-SIDED SHADOW-PAINT WAKE (crisp 3D edge on one side, dense thick paint close to the line,
    //      grainy charcoal gradient fading away on that side, and wet-paint blending where shadow lines cross!)
    // ------------------------------------------------------------------
    const earlyJobs: StrandJob[] = [];
    const wakeJobs: StrandJob[] = [];
    const acceptedWakeCorridors: { mx: number; my: number; tx: number; ty: number }[] = [];

    /** Prevents parallel shadow wakes in the exact same spot from piling up while allowing collinear wall segments! */
    const shareScale = clamp(wakeShare / 0.22, 0.15, 3.2);
    const canAcceptWake = (a: Pt, b: Pt, maxCorridorCount = 2, forceAccept = false): boolean => {
      if (forceAccept) return true;
      const scaledLimit = Math.max(1, Math.round(maxCorridorCount * Math.pow(shareScale, 0.85)));
      const minPerp = minBox * clamp(0.044 / Math.pow(shareScale, 0.65), 0.015, 0.088);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const tx = dx / len;
      const ty = dy / len;
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      let similarCount = 0;
      for (const c of acceptedWakeCorridors) {
        const dot = Math.abs(tx * c.tx + ty * c.ty);
        if (dot > 0.94) {
          const perpDist = Math.abs((mx - c.mx) * -ty + (my - c.my) * tx);
          const alongDist = Math.abs((mx - c.mx) * tx + (my - c.my) * ty);
          if (perpDist < minPerp && alongDist < minBox * 0.28) {
            similarCount++;
            if (similarCount >= scaledLimit) return false;
          }
        }
      }
      acceptedWakeCorridors.push({ mx, my, tx, ty });
      return true;
    };

    const addStrand = (
      a: Pt,
      b: Pt,
      bowPx: number,
      wantWake: boolean,
      wakeWidthPx: number,
      denseLipPx: number,
      wakeLoad: number,
      coreHalfW: number,
      coreLoad: number,
      pigment: 0 | 1 | 2,
      forceNormal?: [number, number],
      wakePow = 1.9,
      breakupBias = 0.85,
      maxCorridorWakes = 2,
      allowInwardDust = false,
      customJagged?: number,
      customBackRatio?: number,
      cliffOverhang = false,
      forceAcceptWake = false,
      isWallVignette = false,
    ) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 12) return;
      let nx = -dy / len;
      let ny = dx / len;
      const midX = (a.x + b.x) * 0.5 + nx * bowPx * 0.5;
      const midY = (a.y + b.y) * 0.5 + ny * bowPx * 0.5;
      if (forceNormal) {
        if (nx * forceNormal[0] + ny * forceNormal[1] < 0) {
          nx = -nx;
          ny = -ny;
          bowPx = -bowPx;
        }
      } else {
        const [onx, ony] = orientWakeNormal(midX, midY, nx, ny, allowInwardDust);
        if (onx !== nx || ony !== ny) {
          nx = onx;
          ny = ony;
          bowPx = -bowPx;
        }
      }

      const hasWake =
        wantWake && wakeStrength > 0.01 && canAcceptWake(a, b, maxCorridorWakes, forceAcceptWake);

      // Selective Jagged Organic Effect:
      // ONLY ~22% of shadow-bearing elements (and ~7% of normal interior strands) get jagged crag displacement!
      // The remaining ~78–93% stay taut, crisp architectural drypoint/charcoal lines!
      const defaultJagged = hasWake
        ? sRng.chance(jaggedShare)
          ? sRng.range(0.55, 1.05) * clamp(0.6 + jaggedShare, 0.3, 1.6)
          : 0
        : sRng.chance(jaggedShare * 0.26)
          ? sRng.range(0.35, 0.75) * clamp(0.6 + jaggedShare, 0.3, 1.6)
          : 0;
      const jaggedAmount = customJagged !== undefined ? customJagged : defaultJagged;

      // Mix of One-Sided 3D Relief Ledges AND Bilateral / Two-Sided Painted Chords:
      // - ~44% of wakes are crisp one-sided 3D relief ledges (backWakeRatio = 0)
      // - ~36% are asymmetric two-sided painted chords (backWakeRatio = 0.24..0.48)
      // - ~20% (especially jagged organic impasto elements) spread paint on both sides (backWakeRatio = 0.58..0.92)!
      const roll = sRng.next();
      const defaultBackRatio = !hasWake
        ? 0
        : jaggedAmount > 0.3 && sRng.chance(0.65)
          ? sRng.range(0.45, 0.88)
          : roll < 0.44
            ? 0
            : roll < 0.80
              ? sRng.range(0.22, 0.46)
              : sRng.range(0.55, 0.88);
      const backWakeRatio = customBackRatio !== undefined ? customBackRatio : defaultBackRatio;

      const job: StrandJob = {
        a,
        b,
        bowPx,
        nx,
        ny,
        coreHalfW,
        coreLoad: coreLoad * clamp(inkLoad * 0.82, 0.15, 3.0),
        hasShadowWake: hasWake,
        wakeWidthPx: wakeWidthPx * wakeSpread,
        denseLipPx: denseLipPx * Math.pow(wakeSpread, 0.8),
        wakeLoad: wakeLoad * clamp(inkLoad * wakeStrength * 0.58, 0.05, 2.8),
        wakePow,
        pigment,
        breakupBias,
        jaggedAmount,
        backWakeRatio,
        hasCliffOverhang: cliffOverhang || (hasWake && backWakeRatio === 0 && sRng.chance(0.55)),
        isWallVignette,
        seed: sRng.range(-90, 90),
      };

      if (hasWake) wakeJobs.push(job);
      else earlyJobs.push(job);
    };

    const causticShare = params.mode === 'caustics' ? 0.68 : params.mode === 'chords' ? 0.24 : 0.52;
    const causticCount = Math.round(strandBudget * causticShare);
    const chordCount = strandBudget - causticCount;

    // 0. Coherent Structural Fold Ridges (R0 Main Diagonal Fold, R1 Counter-Ridge, R2 Horizontal Shelf, R3 Upper Arch, R4 Lower Diag)
    //    - Decide jaggedness per ridge/element so a jagged organic ridge isn't buried under 4 straight ribbons!
    //    - Mix bilateral / two-sided impasto spread (customBack = 0.25..0.65) with 3D cliff overhang shadows!
    for (let rIdx = 0; rIdx < ridges.length; rIdx++) {
      const r = ridges[rIdx];
      const baseBundle = isMonolithMode ? 6 : rIdx === 0 ? 4 : rIdx === 2 ? 4 : 3;
      const bundleCount = Math.max(2, Math.round(baseBundle * Math.pow(shareScale, 0.5)));
      // Only ~1–2 selected ridges carry the coherent jagged crag edge (or more in strata/monolith mode!)
      const ridgeIsJagged =
        (isStrataMode ? rIdx % 2 === 0 : isMonolithMode ? rIdx <= 1 : rIdx === 0 || rIdx === 4) &&
        jaggedShare > 0.04;
      for (let k = 0; k < bundleCount; k++) {
        const jA: Pt = {
          x: r.a.x + sRng.gaussian() * (isMonolithMode ? 7 : 4) * unit,
          y: r.a.y + sRng.gaussian() * (isMonolithMode ? 10 : 8) * unit,
        };
        const jB: Pt = {
          x: r.b.x + sRng.gaussian() * (isMonolithMode ? 7 : 4) * unit,
          y: r.b.y + sRng.gaussian() * (isMonolithMode ? 10 : 8) * unit,
        };
        const midX = (jA.x + jB.x) * 0.5;
        const midY = (jA.y + jB.y) * 0.5;
        const fn: [number, number] =
          !isStrataMode && !isVortexMode && rIdx === 2 && k % 2 === 1 ? [-r.nx, -r.ny] : [r.nx, r.ny];
        const pig: 0 | 1 | 2 =
          secRatio > 0.04
            ? k === 0 && rIdx !== 2
              ? 0
              : k % 2 === 1
                ? 1
                : pickPigmentAt(midX, midY, 0.38)
            : 0;

        const customJag = ridgeIsJagged && k >= 1 ? clamp(0.85 * (jaggedShare / 0.24), 0, 1.45) : 0;
        // Two-sided / bilateral paint spread on k >= 1 (and extra wide in monolith mode; strictly one-sided cliff on strata k <= 1!)
        const customBack = isStrataMode
          ? k === 0
            ? 0
            : sRng.range(0.08, 0.28)
          : isMonolithMode
            ? sRng.range(0.55, 0.94)
            : k === 0
              ? 0.12
              : sRng.range(0.32, 0.72);
        const wakeScale = isMonolithMode ? 1.38 : isStrataMode ? 1.15 : 1.0;

        addStrand(
          jA,
          jB,
          r.bowPx + sRng.range(-0.01, 0.01) * minBox,
          true,
          minBox * sRng.range(0.095, 0.195) * wakeScale,
          sRng.range(7.0, 15.0) * weightScale * unit * wakeScale,
          sRng.range(0.30, 0.40) * (isMonolithMode ? 1.15 : 1.0),
          sRng.range(1.2, 2.2) * weightScale * unit * (isMonolithMode ? 1.3 : 1.0),
          sRng.range(0.38, 0.52),
          pig,
          fn,
          sRng.range(1.35, 1.75),
          0.38,
          4,
          false,
          customJag,
          customBack,
          k === 0 || (isStrataMode && k <= 1),
          true,
        );
      }
    }

    // A. Coherent Multi-Sheet Refractive Caustic Strands (Fine & Medium Grainy Charcoal Fibers!)
    //    - Forms the gossamer-to-velvety charcoal fiber web and dusts the clearings with charcoal grain
    //    - ~45% terminate at an interior structural ridge so lines don't all shoot wall-to-wall!
    const diagSpan = boxW + boxH;
    const diagAng = flipX ? Math.PI * 0.24 : -Math.PI * 0.24;
    const crossFromTop = aspect > 1.25 || sRng.chance(0.5);
    const crossAng = crossFromTop
      ? Math.PI * 0.5 + (flipX ? -0.2 : 0.2)
      : Math.PI + (flipX ? 0.18 : -0.18);

    for (let i = 0; i < causticCount; i++) {
      const sheet = i % 3;
      let x0: number;
      let y0: number;
      let ang: number;
      let refrM = 1.0;

      if (sheet === 0) {
        const u = i / causticCount + sRng.range(-0.008, 0.008);
        const t = clamp(u, 0.01, 0.99) * diagSpan;
        x0 = minX + Math.max(0, t - boxH);
        y0 = flipX ? minY + Math.max(0, boxH - t) : minY + Math.min(boxH, t);
        ang = diagAng;
      } else if (sheet === 1) {
        const u = (i + 0.5) / causticCount + sRng.range(-0.008, 0.008);
        const pt = crossFromTop
          ? deckledWallPt(0, clamp(u, 0.01, 0.99))
          : deckledWallPt(1, clamp(u, 0.01, 0.99));
        x0 = pt.x;
        y0 = pt.y;
        ang = crossAng;
        refrM = 1.05;
      } else {
        const u = sRng.next();
        const w = sRng.pick([0, 1, 2, 3]);
        const pt = deckledWallPt(w, u);
        x0 = pt.x;
        y0 = pt.y;
        const baseIn = w === 0 ? Math.PI * 0.5 : w === 1 ? Math.PI : w === 2 ? -Math.PI * 0.5 : 0;
        ang = baseIn + sRng.range(-0.44, 0.44);
        refrM = 0.92;
      }

      const traced = traceOpticalChord(x0, y0, ang, refrM);
      if (!traced) continue;

      let ptA = traced.a;
      let ptB = traced.b;
      let bow = traced.bowPx * 0.55;

      if (sRng.chance(0.45)) {
        const stop = findRidgeStop(ptA, ptB, 0.26);
        if (stop) {
          if (sRng.chance(0.6)) ptB = stop;
          else ptA = stop;
          bow *= 0.55;
        }
      }

      const refr = computeRefractedBow(ptA, ptB, bow);
      if (refr.clearRatio < 0.40 && sRng.chance(0.42)) continue;
      const inClearingScale = refr.clearRatio < 0.54 ? lerp(0.32, 0.88, refr.clearRatio / 0.54) : 1.0;

      const midX = (ptA.x + ptB.x) * 0.5;
      const midY = (ptA.y + ptB.y) * 0.5;
      // Only a few key caustic envelope tangents skirting the clearings carry a wide, soft shadow wake!
      const causticStride = Math.max(4, Math.round(28 / shareScale));
      const wantWake = i % causticStride === 0 && refr.clearRatio > 0.54 && refr.clearRatio < 1.08;
      const inwardDust = wantWake && refr.clearRatio < 0.82 && i % 2 === 0;
      const pig = wantWake
        ? pickPigmentAt(midX, midY, 0.22)
        : sRng.chance(secRatio * 0.34)
          ? pickPigmentAt(midX, midY, 0.0)
          : 0;

      addStrand(
        ptA,
        ptB,
        refr.bowPx,
        wantWake,
        minBox * (inwardDust ? sRng.range(0.055, 0.11) : sRng.range(0.08, 0.17)),
        sRng.range(5.5, 13.0) * weightScale * unit,
        (inwardDust ? sRng.range(0.20, 0.28) : sRng.range(0.28, 0.38)) * inClearingScale,
        (wantWake ? sRng.range(1.1, 1.9) : sRng.range(0.65, 1.35)) * weightScale * unit,
        (wantWake ? sRng.range(0.30, 0.44) : sRng.range(0.075, 0.14)) * inClearingScale,
        pig,
        undefined,
        sRng.range(1.3, 1.75),
        wantWake ? 0.52 : 0.85,
        1,
        inwardDust,
      );
    }

    // B. Interior-Nexus & Ridge-Anchored Radiating Fan Strands!
    //    Look at the upper-right black fan in the original tall print: crisp charcoal ribs radiating from
    //    the interior central nexus, with pleated one-sided charcoal & crimson dry-brush wakes between the ribs!
    const fanSpecs =
      aspect > 1.25
        ? [
            {
              origin: nexusPt,
              a0: flipX ? -Math.PI * 1.04 : -Math.PI * 0.84,
              a1: flipX ? -Math.PI * 0.24 : Math.PI * 0.06,
              spokes: 14,
              stopAtRidges: false,
            },
            {
              origin: {
                x: lerp(ridgeMain.a.x, nexusPt.x, 0.38),
                y: lerp(ridgeMain.a.y, nexusPt.y, 0.38),
              },
              a0: -Math.PI * 0.28,
              a1: Math.PI * 0.42,
              spokes: 10,
              stopAtRidges: true,
            },
          ]
        : [
            {
              origin: deckledWallPt(3, sRng.range(0.76, 0.92), -decklePx * 0.1),
              a0: -Math.PI * 0.46,
              a1: -Math.PI * 0.02,
              spokes: 15,
              stopAtRidges: true,
            },
            {
              origin: nexusPt,
              a0: -Math.PI * 0.75,
              a1: Math.PI * 0.22,
              spokes: 11,
              stopAtRidges: false,
            },
          ];

    for (const fs of fanSpecs) {
      for (let k = 0; k < fs.spokes; k++) {
        const baseA = lerp(fs.a0, fs.a1, (k + 0.5) / fs.spokes);
        for (let sub = 0; sub < 4; sub++) {
          const ang = baseA + sRng.gaussian() * 0.014;
          const startPt: Pt = {
            x: fs.origin.x + sRng.gaussian() * 3.5 * unit,
            y: fs.origin.y + sRng.gaussian() * 3.5 * unit,
          };
          const traced = traceOpticalChord(startPt.x, startPt.y, ang, 0.34);
          if (!traced) continue;
          let ptB = traced.b;
          if (fs.stopAtRidges && sub > 0 && sRng.chance(0.58)) {
            const stop = findRidgeStop(startPt, ptB, 0.32);
            if (stop) ptB = stop;
          }
          const refr = computeRefractedBow(startPt, ptB, traced.bowPx * 0.38);
          const wantWake = sub === 0;
          const midX = (startPt.x + ptB.x) * 0.5;
          const midY = (startPt.y + ptB.y) * 0.5;
          // Keep upper-right fan spokes primarily crisp charcoal black with occasional crimson/oxblood wakes!
          const pig = wantWake && sRng.chance(0.35) ? pickPigmentAt(midX, midY, 0.05) : 0;

          // Fan spokes stay 90%+ taut architectural lines so the radiating fan has crisp geometric tension!
          const fanJag = sub === 0 && k % 7 === 3 && jaggedShare > 0.08 ? 0.55 * (jaggedShare / 0.24) : 0;
          const fanBack = k % 3 === 0 ? sRng.range(0.24, 0.45) : 0;

          addStrand(
            startPt,
            ptB,
            refr.bowPx,
            wantWake,
            minBox * sRng.range(0.048, 0.10),
            sRng.range(5.0, 11.5) * weightScale * unit,
            sRng.range(0.30, 0.40),
            (sub === 0 ? sRng.range(1.35, 2.35) : sRng.range(0.8, 1.5)) * weightScale * unit,
            wantWake ? sRng.range(0.42, 0.56) : sRng.range(0.13, 0.22),
            pig,
            undefined,
            1.48,
            0.52,
            2,
            false,
            fanJag,
            fanBack,
            k % 2 === 0,
          );
        }
      }
    }

    // C. Subdivided Swept Intaglio Chords & Lower-Chamber Structural Folds
    //    - 92% are fine/medium grainy charcoal fibers (55% terminating on interior ridges!)
    //    - Only ~10-14 selected lower/corner structural folds carry broad shadow wakes (preventing a tangled stick pile!)
    const adjPairs: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ];
    for (let i = 0; i < chordCount; i++) {
      let a: Pt;
      let b: Pt;
      let forceN: [number, number] | undefined;
      let wantWake = false;
      let wakeW = minBox * sRng.range(0.08, 0.175);
      let lipW = sRng.range(6.5, 15.0) * weightScale * unit;
      let wLoad = sRng.range(0.32, 0.42);
      let pigBias = 0.25;
      let maxCorridor = 2;

      if (i < 16) {
        // Lower-chamber & diagonal secondary fold planes (below the horizontal shelf y = 0.60..0.98)
        const yL = sRng.range(0.58, 0.95);
        const yR = clamp(yL + sRng.range(-0.24, 0.24), 0.54, 0.98);
        a = i % 3 === 0 ? deckledWallPt(2, sRng.range(0.08, 0.55)) : deckledWallPt(3, yL);
        b = i % 2 === 0 ? deckledWallPt(2, sRng.range(0.35, 0.94)) : deckledWallPt(1, yR);
        if (i % 4 === 1) {
          const stop = findRidgeStop(a, b, 0.28);
          if (stop) a = stop;
        }
        forceN = [0, i % 2 === 0 ? 1 : -1];
        wantWake = true;
        wakeW = minBox * sRng.range(0.085, 0.18);
        lipW = sRng.range(6.5, 14.5) * weightScale * unit;
        wLoad = sRng.range(0.30, 0.40);
        pigBias = 0.44;
        maxCorridor = 2;
      } else if (i < chordCount * 0.44) {
        // Ridge-originating chords: start on an interior ridge (R0..R3) and shoot to an outer wall!
        const r = ridges[i % ridges.length];
        const u = clamp(sRng.range(0.05, 0.95), 0, 1);
        const rBow = 4 * u * (1 - u) * r.bowPx;
        a = {
          x: lerp(r.a.x, r.b.x, u) + r.nx * rBow,
          y: lerp(r.a.y, r.b.y, u) + r.ny * rBow,
        };
        const targetWall = sRng.pick([0, 1, 2, 3]);
        b = deckledWallPt(targetWall, sRng.next());
        wantWake = i % Math.max(5, Math.round(32 / shareScale)) === 0;
        maxCorridor = 1;
      } else if (i < chordCount * 0.74) {
        const pIdx = i % 4;
        const u = ((i / 4) / Math.max(1, (chordCount * 0.3) / 4)) % 1;
        const [wA, wB] = adjPairs[pIdx];
        const t = lerp(0.03, 0.97, u);
        a = deckledWallPt(wA, t);
        b = deckledWallPt(wB, clamp(t + sRng.range(-0.13, 0.13), 0.02, 0.98));
        if (sRng.chance(0.52)) {
          const stop = findRidgeStop(a, b, 0.26);
          if (stop) b = stop;
        }
        wantWake = i % Math.max(6, Math.round(36 / shareScale)) === 0;
        maxCorridor = 1;
      } else {
        const w1 = sRng.int(0, 3);
        const w2 = (w1 + sRng.pick([1, 2, 3])) % 4;
        a = deckledWallPt(w1, sRng.next());
        b = deckledWallPt(w2, sRng.next());
        if (sRng.chance(0.58)) {
          const stop = findRidgeStop(a, b, 0.24);
          if (stop) {
            if (sRng.chance(0.55)) b = stop;
            else a = stop;
          }
        }
        wantWake = false;
      }

      const baseBow = sRng.range(-0.02, 0.02) * minBox * refrStrength;
      const refr = computeRefractedBow(a, b, baseBow);
      if (refr.clearRatio < 0.44) {
        if (i >= 10) wantWake = false;
        if (!wantWake && sRng.chance(0.45)) continue;
      }
      const clearWeight = refr.clearRatio < 0.54 ? lerp(0.32, 0.90, refr.clearRatio / 0.54) : 1.0;

      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      const inwardDust = wantWake && refr.clearRatio > 0.48 && refr.clearRatio < 0.85;
      const pig = wantWake
        ? pickPigmentAt(midX, midY, pigBias)
        : sRng.chance(secRatio * 0.34)
          ? pickPigmentAt(midX, midY, 0.05)
          : 0;
      const isMediumChord = wantWake || i % 6 === 0;

      addStrand(
        a,
        b,
        refr.bowPx,
        wantWake,
        inwardDust ? wakeW * 0.65 : wakeW,
        lipW,
        (inwardDust ? wLoad * 0.68 : wLoad) * clearWeight,
        (wantWake ? sRng.range(1.2, 2.2) : isMediumChord ? sRng.range(0.95, 1.65) : sRng.range(0.65, 1.3)) *
          weightScale *
          unit,
        (wantWake ? sRng.range(0.34, 0.48) : isMediumChord ? sRng.range(0.14, 0.24) : sRng.range(0.07, 0.14)) *
          clearWeight,
        pig,
        forceN,
        sRng.range(1.3, 1.75),
        isMediumChord ? 0.55 : 0.85,
        maxCorridor,
        inwardDust,
      );
    }

    // D. Heavy Inward-Bleeding Perimeter Vignette Strands (NO thin wire box, NO furry spikes!)
    if (borderW > 0.05) {
      const wallNormals: [number, number][] = [
        [0, 1],
        [-1, 0],
        [0, -1],
        [1, 0],
      ];
      for (let w = 0; w < 4; w++) {
        const segs = 6;
        for (let k = 0; k < segs; k++) {
          const t0 = clamp(k / segs - 0.1, 0, 1);
          const t1 = clamp((k + 1) / segs + 0.1, 0, 1);
          // Anchor slightly outside the deckled edge (-3..0px) so the inward wake covers 100% of the margin with zero white slit!
          const p1 = deckledWallPt(w, t0, sRng.range(-3.5, -0.5) * unit);
          const p2 = deckledWallPt(w, t1, sRng.range(-3.5, -0.5) * unit);
          const midX = (p1.x + p2.x) * 0.5;
          const midY = (p1.y + p2.y) * 0.5;
          // Bottom & lower-right walls on tall crimson plates carry rich Alizarin Crimson & Charcoal Black!
          const isCrimsonEdge = secRatio > 0.05 && (w === 2 || (k + w) % 2 === 1);
          const pig: 0 | 1 | 2 = isCrimsonEdge ? pickPigmentAt(midX, midY, 0.35) : 0;
          // Perimeter wall vignettes bypass canAcceptWake (forceAcceptWake = true) and set isWallVignette = true
          // so their inward wake never pinches down to zero along a wall (zero white gaps inside the border!)
          const wallExtra = (w === 1 || w === 3) ? 1.25 : 1.05;
          addStrand(
            p1,
            p2,
            sRng.range(-3, 3) * unit,
            true,
            minBox * sRng.range(0.085, 0.175) * Math.min(1.6, borderW) * wallExtra,
            sRng.range(8.0, 16.0) * weightScale * unit * Math.min(1.6, borderW),
            sRng.range(0.34, 0.46) * Math.min(1.6, borderW),
            sRng.range(1.8, 3.0) * weightScale * unit,
            0.44 * borderW,
            pig,
            wallNormals[w],
            1.42,
            0.2,
            5,
            false,
            k % 3 === 1 ? 0.35 * (jaggedShare / 0.24) : 0,
            0.18,
            false,
            true,
            true,
          );
        }
      }
    }

    // E. Selective Organic Jagged Impasto Elements (~6-10 short interior elements along the main fold nexus):
    //    Gives that subtle presence of non-straight, jagged, organic impasto edges & filaments on SOME elements
    //    (without making the rest of the architectural chords wobbly!), spreading paint on BOTH sides of the element!
    if (jaggedShare > 0.04) {
      const jagCount = Math.round(clamp(7 * (jaggedShare / 0.24), 2, 18));
      for (let j = 0; j < jagCount; j++) {
        const r = ridges[j % ridges.length];
        const t0 = clamp(sRng.range(0.08, 0.72), 0.04, 0.76);
        const t1 = clamp(t0 + sRng.range(0.18, 0.42), 0.22, 0.96);
        const b0 = 4 * t0 * (1 - t0) * r.bowPx;
        const b1 = 4 * t1 * (1 - t1) * r.bowPx;
        const off0 = sRng.range(-14, 18) * unit;
        const off1 = sRng.range(-18, 22) * unit;
        const pA: Pt = {
          x: lerp(r.a.x, r.b.x, t0) + r.nx * (b0 + off0),
          y: lerp(r.a.y, r.b.y, t0) + r.ny * (b0 + off0),
        };
        const pB: Pt = {
          x: lerp(r.a.x, r.b.x, t1) + r.nx * (b1 + off1),
          y: lerp(r.a.y, r.b.y, t1) + r.ny * (b1 + off1),
        };
        const midX = (pA.x + pB.x) * 0.5;
        const midY = (pA.y + pB.y) * 0.5;
        const pig: 0 | 1 | 2 =
          secRatio > 0.04 ? (j % 3 === 0 ? 0 : pickPigmentAt(midX, midY, 0.42)) : 0;

        addStrand(
          pA,
          pB,
          sRng.range(-12, 12) * unit,
          true,
          minBox * sRng.range(0.045, 0.095),
          sRng.range(5.5, 12.5) * weightScale * unit,
          sRng.range(0.32, 0.44),
          sRng.range(1.3, 2.5) * weightScale * unit,
          sRng.range(0.42, 0.58),
          pig,
          [r.nx, r.ny],
          1.35,
          0.35,
          4,
          false,
          clamp(1.05 * (jaggedShare / 0.24), 0.35, 1.65),
          sRng.range(0.48, 0.88), // Two-sided / bilateral jagged impasto!
          j % 2 === 0,
          true,
        );
      }
    }

    // Schedule strands:
    // - First 64%: Fine & bold grainy charcoal fibers weave the subdivided chambers & dust the clearings
    // - Final 36%: The 3D shadow-wake strands sweep in with coarse dry-brush & clotted impasto wakes!
    const shuffle = <T,>(arr: T[]) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = (sRng.next() * (i + 1)) | 0;
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
    };
    shuffle(earlyJobs);
    shuffle(wakeJobs);

    const splitIdx = Math.floor(earlyJobs.length * 0.64);
    const firstPhase = earlyJobs.slice(0, splitIdx);
    const latePhase = [...wakeJobs, ...earlyJobs.slice(splitIdx)];
    shuffle(latePhase);
    const allStrands: StrandJob[] = [...firstPhase, ...latePhase];

    // ------------------------------------------------------------------
    // 5. Physical Clumped Cold-Press Paper-Tooth & Multi-Medium Painterly Accumulator!
    //    - Supports Intaglio & Charcoal (default, 100% identical to calibrated reference),
    //      Watercolor Aquarelle, Oil Impasto & Ridge, Acrylic Palette Knife, Gouache & Dry Pastel,
    //      and Mixed Media Atelier!
    // ------------------------------------------------------------------
    const activeMedium: PaintMediumId = params.paintMedium ?? 'intaglio-charcoal';
    const painterly =
      activeMedium === 'intaglio-charcoal'
        ? null
        : createPainterlySurface({
            width,
            height,
            unit,
            rng: rng.fork('drypoint-medium-surface'),
            palette,
            pixels,
            basePaperPixels,
            toothBite,
          });

    const depositPaintAtPixel = (
      ix: number,
      iy: number,
      deltaCharcoal: number,
      deltaWake: number,
      pigment: 0 | 1 | 2,
      softDeckleClip: boolean,
      dNorm = 0.25,
      bristlePhase = 0.5,
    ) => {
      if (ix < 0 || ix >= width || iy < 0 || iy >= height) return;

      let edgeFade = 1.0;
      // Tight, organic deckled printmaking boundary (2..5px paper-tooth deckle, no 12px furry spikes!)
      if (softDeckleClip) {
        const overL = leftEdge[iy] - ix;
        const overR = ix - rightEdge[iy];
        const overT = topEdge[ix] - iy;
        const overB = iy - botEdge[ix];
        const maxOver = Math.max(overL, overR, overT, overB);
        if (maxOver > 0) {
          const hEdge = samplePaperH(ix, iy);
          const allowReach = (0.15 + hEdge * 0.85) * Math.min(5.5 * unit, Math.max(2 * unit, decklePx * 0.42));
          if (maxOver > allowReach) return;
          edgeFade = 1.0 - maxOver / allowReach;
          deltaCharcoal *= edgeFade;
          deltaWake *= edgeFade;
        }
      }

      if (painterly) {
        painterly.depositMediumPixel(
          ix,
          iy,
          deltaCharcoal,
          deltaWake,
          pigment,
          activeMedium,
          dNorm,
          bristlePhase,
          1.0,
        );
        return;
      }

      const totalDelta = deltaCharcoal + deltaWake;
      if (totalDelta <= 0.002) return;

      const idx = iy * width + ix;

      // Subtractive printmaking ink channels:
      // - pigment 0: Charcoal Lamp-Black (100% black)
      // - pigment 1: Alizarin Crimson (100% crimson — keeps crimson wakes vibrant and true!)
      // - pigment 2: Crimson-Oxblood (94% crimson + 12% black undertone)
      const bShare = pigment === 0 ? 1.0 : pigment === 2 ? 0.12 : 0.0;
      const rShare = pigment === 0 ? 0.0 : pigment === 1 ? 1.0 : 0.94;

      if (deltaCharcoal > 0) {
        const pb = blackCharcoalBuf[idx];
        const pr = crimsonCharcoalBuf[idx];
        blackCharcoalBuf[idx] = pb + deltaCharcoal * bShare * (1.0 - pb * 0.2);
        crimsonCharcoalBuf[idx] = pr + deltaCharcoal * rShare * (1.0 - pr * 0.2);
      }

      if (deltaWake > 0) {
        const wb = blackWakeBuf[idx];
        const wr = crimsonWakeBuf[idx];
        blackWakeBuf[idx] = wb + deltaWake * bShare * (1.0 - wb * 0.2);
        crimsonWakeBuf[idx] = wr + deltaWake * rShare * (1.0 - wr * 0.2);
      }

      if (pigment > 0) {
        const prevOx = oxbloodTintBuf[idx];
        const targetOx = pigment === 2 ? 0.82 : 0.28;
        oxbloodTintBuf[idx] = lerp(prevOx, targetOx, clamp(totalDelta * 1.4, 0, 0.88));
      }

      const bC = blackCharcoalBuf[idx];
      const rC = crimsonCharcoalBuf[idx];
      const bW = blackWakeBuf[idx];
      const rW = crimsonWakeBuf[idx];

      const totalC = bC + rC * 0.95;
      const totalW = bW + rW * 0.96;

      // Evaluate physical clumped cold-press paper-tooth transfer:
      const h = samplePaperH(ix, iy);

      // A. Charcoal Fiber Layer (scales smoothly with totalC so gossamer fibers dust clearings & bundles turn dark!)
      let charcoalCov = 0;
      if (totalC > 0.002) {
        const cGain = 1.0 - Math.exp(-totalC * 2.15);
        const cThresh = clamp(0.56 - totalC * 0.44, 0.05, 0.56);
        const cWin = lerp(0.12, 0.065, clamp(toothBite, 0.1, 1.4));
        const cPeak = smoothstep(cThresh - cWin, cThresh + cWin, h);
        charcoalCov = cGain * (0.08 + cPeak * 0.92);
      }

      // B. Dry-Brush & Impasto Wake Layer (Zero Flat Marker-Grey Bands!):
      //    - Even inside thickPaint (impasto lips & crossing wakes), deep paper pits (h < 0.22) retain raw-paper
      //      pinholes and fibrous paper tooth so dark zones look like rich clotted intaglio ink, never flat grey polygons!
      let wakeCov = 0;
      let thickPaint = 0;
      if (totalW > 0.002) {
        const wGain = 1.0 - Math.exp(-totalW * 3.25);
        const wThresh = clamp(0.80 - totalW * 0.92, 0.08, 0.78);
        const win = lerp(0.15, 0.07, clamp(toothBite, 0.1, 1.4));
        const peakHit = smoothstep(wThresh - win, wThresh + win, h);
        const crustyDryBrush = wGain * (0.03 + 0.97 * peakHit);
        // Impasto valley-fill activates ONLY in high-load lips & crossing intersections (totalW > 0.50)
        thickPaint = smoothstep(0.50, 0.92, totalW);
        // Preserve scattered raw-paper valley pinholes (h < pinholeCut) even in thick impasto!
        const pinholeCut = clamp(0.24 - thickPaint * 0.15, 0.06, 0.24);
        const pinholeMask = smoothstep(pinholeCut - 0.05, pinholeCut + 0.09, h);
        const clottedImpasto = Math.min(0.98, (0.84 + 0.15 * wGain) * (0.35 + 0.65 * pinholeMask));
        wakeCov = lerp(crustyDryBrush, clottedImpasto, thickPaint * 0.88);
      }

      const coverage = clamp(charcoalCov + wakeCov * (1.0 - charcoalCov * 0.78), 0, 0.98);
      if (coverage <= 0.005) return;

      // Subtractive pigment fusion:
      // - Pure crimson wakes & folds glow with rich Alizarin Crimson (secRgb / accRgb)!
      // - Black charcoal wakes reach deep velvety lamp-black (priRgb * 0.42), NEVER washed-out mid-grey!
      const totalBlack = bC * 1.15 + bW;
      const totalCrimson = rC + rW * 1.25;
      const curRed = clamp(totalCrimson / Math.max(0.005, totalBlack * 0.82 + totalCrimson), 0, 1);
      const crossOxblood = totalBlack > 0.16 && totalCrimson > 0.16 ? 0.52 : 0;
      const curOx = clamp(oxbloodTintBuf[idx] * 0.35 + crossOxblood, 0, 0.75);

      const cRed = lerp(secRgb.r, accRgb.r, h * 0.42);
      const cGreen = lerp(secRgb.g, accRgb.g, h * 0.32);
      const cBlue = lerp(secRgb.b, accRgb.b, h * 0.32);

      const redR = lerp(cRed, oxbloodRgb.r, curOx * 0.45);
      const redG = lerp(cGreen, oxbloodRgb.g, curOx * 0.45);
      const redB = lerp(cBlue, oxbloodRgb.b, curOx * 0.45);

      const darkBoost = 1.0 - thickPaint * 0.10;
      const blackDeep = 0.52 - thickPaint * 0.22;
      const pr = lerp(priRgb.r * blackDeep, redR * darkBoost, curRed);
      const pg = lerp(priRgb.g * blackDeep, redG * darkBoost, curRed);
      const pb = lerp(priRgb.b * blackDeep, redB * darkBoost, curRed);

      const pIdx = idx << 2;
      const br = basePaperPixels[pIdx];
      const bg = basePaperPixels[pIdx + 1];
      const bb = basePaperPixels[pIdx + 2];

      if (isDarkPaper) {
        const scrR = 255 - ((255 - br) * (255 - pr)) * (1 / 255);
        const scrG = 255 - ((255 - bg) * (255 - pg)) * (1 / 255);
        const scrB = 255 - ((255 - bb) * (255 - pb)) * (1 / 255);
        const tr = lerp(scrR, pr, thickPaint * 0.82);
        const tg = lerp(scrG, pg, thickPaint * 0.82);
        const tb = lerp(scrB, pb, thickPaint * 0.82);
        pixels[pIdx] = br + (tr - br) * coverage;
        pixels[pIdx + 1] = bg + (tg - bg) * coverage;
        pixels[pIdx + 2] = bb + (tb - bb) * coverage;
      } else {
        const mulR = br * pr * (1 / 255);
        const mulG = bg * pg * (1 / 255);
        const mulB = bb * pb * (1 / 255);
        const tr = lerp(mulR, pr, thickPaint * 0.88);
        const tg = lerp(mulG, pg, thickPaint * 0.88);
        const tb = lerp(mulB, pb, thickPaint * 0.88);
        pixels[pIdx] = br + (tr - br) * coverage;
        pixels[pIdx + 1] = bg + (tg - bg) * coverage;
        pixels[pIdx + 2] = bb + (tb - bb) * coverage;
      }
    };

    /**
     * Rasterizes a single strand AND (if hasShadowWake) its 3D relief / bilateral dry-brush & impasto wake!
     * - Most strands (jaggedAmount === 0) stay taut, crisp architectural lines!
     * - Only selected strands (jaggedAmount > 0) break into localized jagged 3D cliff teeth & organic filaments!
     * - Mixes one-sided 3D relief cliffs (backWakeRatio === 0) with two-sided / bilateral painted chords (backWakeRatio > 0)!
     */
    const renderStrand = (st: StrandJob) => {
      const dx = st.b.x - st.a.x;
      const dy = st.b.y - st.a.y;
      const len = Math.hypot(dx, dy);
      if (len < 6) return;
      const tx = dx / len;
      const ty = dy / len;
      const invLen = 1 / len;
      const freqAlong = 0.0085 * invUnit;

      if (!st.hasShadowWake) {
        const stepPx = Math.max(0.9, 1.1 * Math.min(unit, 1.3));
        const steps = Math.max(8, Math.round(len / stepPx));
        const rBase = st.coreHalfW;
        const liftCut = clamp(0.10 + breakupAmt * 0.36 * st.breakupBias, 0, 0.56);

        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const s = u * len;
          const wave = strokeNoise(st.seed + s * freqAlong, st.seed * 0.37) * 0.5 + 0.5;
          const contact = smoothstep(liftCut - 0.14, liftCut + 0.28, wave);
          if (contact <= 0.02) continue;

          const bow = 4 * u * (1 - u) * st.bowPx;
          const tremor = strokeNoise(st.seed + s * 0.025 * invUnit + 17, st.seed * 0.53) * 1.1 * unit;
          let cx = lerp(st.a.x, st.b.x, u) + st.nx * (bow + tremor);
          let cy = lerp(st.a.y, st.b.y, u) + st.ny * (bow + tremor);

          // Apply 3D crag filament warp ONLY on the ~7% of normal strands that have jaggedAmount > 0!
          // The other ~93% remain taut, crisp architectural drypoint & charcoal lines!
          if (st.jaggedAmount > 0.01) {
            const warp = sampleSpatialWarp(cx, cy);
            const pocket = smoothstep(
              0.38,
              0.72,
              strokeNoise(st.seed * 1.9 + s * 0.012 * invUnit, st.seed * 0.47) * 0.5 + 0.5,
            );
            const warpInf = smoothstep(0.06, 0.48, warp.z) * st.jaggedAmount * pocket * 0.75;
            cx += warp.dx * warpInf;
            cy += warp.dy * warpInf;
          }

          const r = rBase * (0.48 + contact * 0.62);
          const sliceSteps = Math.max(1, Math.ceil((r * 2) / 0.85));
          const load = st.coreLoad * (0.28 + contact * 0.76);

          for (let k = 0; k <= sliceSteps; k++) {
            const v = sliceSteps === 1 ? 0 : (k / sliceSteps) * 2 - 1;
            const prof = 1 - v * v * 0.72;
            const ix = Math.round(cx + st.nx * (v * r));
            const iy = Math.round(cy + st.ny * (v * r));
            depositPaintAtPixel(ix, iy, load * prof * 0.58, 0, st.pigment, true);
          }
        }
        return;
      }

      // --------------------------------------------------------------
      // SHADOW & IMPASTO WAKE STRAND:
      // - If st.jaggedAmount === 0 (~78% of wake strands): Taut, crisp architectural line & smooth/dry-brush ridge!
      // - If st.jaggedAmount > 0 (~22% of wake strands): Localized pockets along the strand erupt into jagged,
      //   stepped 3D cliff teeth and organic impasto crags!
      // - If st.backWakeRatio > 0 (~56% of wake strands): Bilateral / two-sided paint & dry-brush charcoal spread
      //   on BOTH sides of the line (not mechanically one-sided on every line!).
      // - If st.hasCliffOverhang: Casts a pitch-black 3D overhang drop shadow on the d < 0 side!
      // --------------------------------------------------------------
      const maxReach = st.wakeWidthPx * 1.24;
      const backWakeReach = st.wakeWidthPx * st.backWakeRatio;
      const castShadowReach = st.hasCliffOverhang ? Math.min(22 * unit, st.denseLipPx * 1.45) : 0;
      const negReach = Math.max(st.coreHalfW * 1.5, backWakeReach, castShadowReach);
      const jagPad = st.jaggedAmount > 0 ? 22 * unit * st.jaggedAmount : 4 * unit;
      const pad = Math.abs(st.bowPx) + st.coreHalfW + jagPad + 12 * unit;

      const c0x = st.a.x - st.nx * negReach;
      const c0y = st.a.y - st.ny * negReach;
      const c1x = st.b.x - st.nx * negReach;
      const c1y = st.b.y - st.ny * negReach;
      const c2x = st.a.x + st.nx * maxReach;
      const c2y = st.a.y + st.ny * maxReach;
      const c3x = st.b.x + st.nx * maxReach;
      const c3y = st.b.y + st.ny * maxReach;

      const x0 = Math.max(0, Math.floor(Math.min(c0x, c1x, c2x, c3x) - pad));
      const x1 = Math.min(width - 1, Math.ceil(Math.max(c0x, c1x, c2x, c3x) + pad));
      const y0 = Math.max(0, Math.floor(Math.min(c0y, c1y, c2y, c3y) - pad));
      const y1 = Math.min(height - 1, Math.ceil(Math.max(c0y, c1y, c2y, c3y) + pad));

      const coreR = st.coreHalfW;
      const lipW = st.denseLipPx;

      for (let iy = y0; iy <= y1; iy++) {
        for (let ix = x0; ix <= x1; ix++) {
          // 1. Evaluate base projection along the strand first so we can localize any jagged crag pockets!
          const rawRx = ix + 0.5 - st.a.x;
          const rawRy = iy + 0.5 - st.a.y;
          const rawS = rawRx * tx + rawRy * ty;
          if (rawS < -6 * unit || rawS > len + 6 * unit) continue;

          let wx = ix + 0.5;
          let wy = iy + 0.5;
          let cragVal = 0.5;

          // Only apply the 2D spatial jagged crag displacement on selected elements (st.jaggedAmount > 0),
          // and modulate it into organic pockets along the strand so lines aren't uniformly wobbly!
          if (st.jaggedAmount > 0.01) {
            const pocketWave =
              strokeNoise(st.seed * 1.7 + rawS * 0.011 * invUnit, st.seed * 0.61) * 0.5 + 0.5;
            const jagEnv = smoothstep(0.28, 0.68, pocketWave) * st.jaggedAmount;
            if (jagEnv > 0.02) {
              const warp = sampleSpatialWarp(ix, iy);
              wx += warp.dx * jagEnv * 0.82;
              wy += warp.dy * jagEnv * 0.82;
              cragVal = warp.crag;
            }
          }

          const rx = wx - st.a.x;
          const ry = wy - st.a.y;
          const s = rx * tx + ry * ty;
          if (s < -3 * unit || s > len + 3 * unit) continue;

          const u = clamp(s * invLen, 0, 1);
          const bow = 4 * u * (1 - u) * st.bowPx;
          const tremor =
            st.jaggedAmount > 0.01
              ? 0
              : strokeNoise(st.seed + s * 0.022 * invUnit + 17, st.seed * 0.53) * 1.15 * unit;
          const d = rx * st.nx + ry * st.ny - bow - tremor;

          if (d < -negReach || d > maxReach) continue;

          const waveSlow = strokeNoise(st.seed + s * freqAlong * 0.7, st.seed * 0.37) * 0.5 + 0.5;
          const waveMed = strokeNoise(st.seed * 1.4 + s * freqAlong * 1.9 + 23, st.seed * 0.91) * 0.5 + 0.5;
          const contact = st.isWallVignette
            ? clamp(0.68 + waveSlow * 0.32, 0.65, 1.0)
            : clamp(waveSlow * 0.62 + waveMed * 0.38, 0.14, 1.0);
          const endTaper = st.isWallVignette
            ? smoothstep(0, 0.02, u) * (1 - smoothstep(0.98, 1.0, u))
            : smoothstep(0, 0.045, u) * (1 - smoothstep(0.955, 1.0, u));
          const alongEnv = (st.isWallVignette ? 0.76 + contact * 0.24 : 0.38 + contact * 0.62) * endTaper;
          if (alongEnv <= 0.01) continue;

          let deltaC = 0;
          let deltaW = 0;
          let curDNorm = 0.25;
          let curBristlePhase = 0.5;

          // 1. Strand Core Line itself ([-coreR .. +coreR])
          if (Math.abs(d) <= coreR) {
            const coreDist = Math.abs(d) / Math.max(0.5, coreR);
            const coreProf = 1 - coreDist * coreDist * 0.7;
            deltaC += st.coreLoad * coreProf * alongEnv;
            deltaW += 0.26 * coreProf * alongEnv;
            curDNorm = 0.05;
          }

          // 2. BACK SIDE (d < 0):
          //    - If st.hasCliffOverhang (one-sided 3D cliff fold): casts a narrow pitch-black 3D overhang drop shadow!
          //    - If st.backWakeRatio > 0 (two-sided / bilateral painted chord or jagged impasto element):
          //      spreads dense paint lip + grainy dry-brush charcoal on the d < 0 side as well!
          if (d < 0 && st.hasCliffOverhang && st.backWakeRatio <= 0.02) {
            const localShadowW = castShadowReach * (0.45 + contact * 0.6) * (0.65 + cragVal * 0.45);
            if (-d <= localShadowW) {
              const sNorm = -d / Math.max(1, localShadowW);
              const shadowFalloff = Math.pow(1.0 - sNorm, 1.65);
              const shadowLoad = st.wakeLoad * 0.62 * shadowFalloff * alongEnv;
              if (shadowLoad > 0.004) {
                depositPaintAtPixel(ix, iy, shadowLoad * 0.3, shadowLoad * 0.78, 0, true, sNorm, 0.2);
              }
            }
          }

          // 3. PRIMARY & BILATERAL PAINT / DRY-BRUSH WAKE (d >= 0 AND d < 0 when backWakeRatio > 0!):
          const sideScale = d >= 0 ? 1.0 : st.backWakeRatio;
          if (sideScale > 0.01) {
            const absD = Math.abs(d);
            const sideSeed = d >= 0 ? st.seed : st.seed + 37.9;
            const tongue =
              strokeNoise(sideSeed * 2.1 + s * 0.018 * invUnit, sideSeed + absD * 0.012 * invUnit) * 0.5 + 0.5;
            const clumpPatch =
              strokeNoise(sideSeed + s * 0.042 * invUnit + 11, absD * 0.052 * invUnit + sideSeed * 0.6) * 0.5 + 0.5;
            const bristle =
              strokeNoise(sideSeed + absD * 0.095 * invUnit, s * 0.0045 * invUnit + sideSeed) * 0.5 + 0.5;

            const swell = st.isWallVignette
              ? clamp(0.62 + tongue * 0.28 + clumpPatch * 0.15, 0.58, 1.0)
              : clamp(
                  contact * 0.44 + tongue * 0.38 + clumpPatch * 0.18 - breakupAmt * 0.14 * (1 - tongue),
                  0.08,
                  1.0,
                );
            const widthMod = (st.isWallVignette ? 0.64 + swell * 0.52 : 0.24 + Math.pow(swell, 0.78) * 1.04) * sideScale;
            const localWakeW = Math.max(4 * unit, st.wakeWidthPx * widthMod);
            const impastoSwell = tongue > 0.58 ? (tongue - 0.58) * 2.1 : 0;
            const localLipW = Math.max(2.5 * unit, lipW * (0.45 + swell * 0.82 + impastoSwell) * Math.pow(sideScale, 0.75));

            if (absD <= localWakeW) {
              const dNorm = clamp(absD / localWakeW, 0, 1);
              curDNorm = dNorm;
              curBristlePhase = absD * 0.28 * invUnit + bristle * 0.65;
              const lipProfile = absD < localLipW ? Math.pow(1.0 - absD / localLipW, 1.25) : 0;
              const cragCrevice = st.jaggedAmount > 0.01 ? 0.68 + cragVal * 0.62 : 1.0;
              const dryBrushClump = clamp(
                (0.5 + clumpPatch * 0.52 + bristle * 0.28 - dNorm * 0.28) * cragCrevice,
                0.22,
                1.3,
              );
              const gradFalloff = Math.pow(1 - dNorm, st.wakePow) * dryBrushClump;
              const sideLoadScale = d >= 0 ? 1.0 : 0.72 + sideScale * 0.28;

              deltaW +=
                (st.wakeLoad * gradFalloff + lipProfile * 0.45 * clamp(inkLoad * 0.82, 0.3, 2.2)) *
                sideLoadScale *
                alongEnv *
                (0.55 + swell * 0.52);
            }
          }

          if (deltaC + deltaW > 0.003) {
            const effPig: 0 | 1 | 2 =
              st.jaggedAmount > 0.01 && st.pigment > 0 && cragVal < 0.24 && Math.abs(d) > coreR * 2
                ? 2
                : st.pigment;
            depositPaintAtPixel(ix, iy, deltaC, deltaW, effPig, true, curDNorm, curBristlePhase);
          }
        }
      }
    };

    // Final stage: Heavy, ragged deckled dry-brush & impasto perimeter (ZERO thin wire outline box!)
    const borderSteps = Math.round(clamp(borderW * 160, 0, 320));
    const stageBorderStart = allStrands.length;
    const totalSteps = stageBorderStart + borderSteps;
    let completedSteps = 0;

    return {
      totalSteps,
      get completedSteps() {
        return completedSteps;
      },
      step(budgetSteps: number): number {
        const end = Math.min(totalSteps, completedSteps + Math.max(1, budgetSteps));

        // --- Interior Strands & One-Sided 3D Shadow-Paint Wakes ---
        if (completedSteps < stageBorderStart) {
          const iEnd = Math.min(end, stageBorderStart);
          for (let s = completedSteps; s < iEnd; s++) {
            renderStrand(allStrands[s]);
          }
        }

        // --- Final Stage: Heavy Ragged Deckled Perimeter Mass (No Razor-Wire Outline, No Furry Spikes!) ---
        if (end > stageBorderStart && borderW > 0.02) {
          const bStart = Math.max(completedSteps, stageBorderStart);
          for (let s = bStart; s < end; s++) {
            const wall = sRng.int(0, 3);
            const t1 = sRng.next();
            const span = sRng.range(0.05, 0.22);
            const t2 = clamp(t1 + (sRng.chance(0.5) ? span : -span), 0.0, 1.0);
            // Keep strokes inside the margin band (-decklePx * 0.2 .. +minBox * 0.038)
            const depth1 = Math.pow(sRng.next(), 1.5) * minBox * 0.038 * borderW - sRng.range(0, decklePx * 0.2);
            const depth2 = depth1 + sRng.range(-4, 4) * unit;
            const p1 = deckledWallPt(wall, t1, depth1);
            const p2 = deckledWallPt(wall, t2, depth2);

            const midX = (p1.x + p2.x) * 0.5;
            const midY = (p1.y + p2.y) * 0.5;
            const pig = sRng.chance(0.42) ? pickPigmentAt(midX, midY, 0.2) : 0;

            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len;
            const ny = dx / len;
            const steps = Math.max(6, Math.round(len / (1.35 * Math.min(unit, 1.3))));
            const halfW = sRng.range(2.2, 6.5) * weightScale * unit * Math.min(1.4, borderW);
            const load = clamp(sRng.range(0.20, 0.42) * inkLoad * borderW, 0.1, 0.68);

            for (let k = 0; k <= steps; k++) {
              const f = k / steps;
              const wave = strokeNoise(s * 0.7 + k * 0.14, wall * 11.3) * 0.5 + 0.5;
              if (wave < 0.22) continue;
              const cx = lerp(p1.x, p2.x, f);
              const cy = lerp(p1.y, p2.y, f);
              const r = halfW * (0.45 + wave * 0.75);
              const sliceSteps = Math.max(1, Math.ceil((r * 2) / 0.9));
              for (let m = 0; m <= sliceSteps; m++) {
                const v = sliceSteps === 1 ? 0 : (m / sliceSteps) * 2 - 1;
                const prof = 1 - v * v * 0.7;
                const ix = Math.round(cx + nx * (v * r));
                const iy = Math.round(cy + ny * (v * r));
                depositPaintAtPixel(ix, iy, load * prof * 0.55, load * prof * 0.65, pig, true);
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        completedSteps = end;
        return completedSteps / totalSteps;
      },
    };
  },
};
