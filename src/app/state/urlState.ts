import {
  DEFAULT_POLISH,
  clamp,
  getGenerator,
  getPaletteById,
  sanitizeParams,
} from '@core/index';
import type {
  MotionPreset,
  MotionSpeed,
  OutputMode,
  Palette,
  PolishOptions,
  PreviewContextId,
  SetCohesion,
} from '@core/index';

export type PreviewSurface = 'light' | 'dark' | 'checker';
export type PreviewContextMode = PreviewContextId;

export interface StudioUrlState {
  generatorId: string;
  seed: string;
  palette: Palette;
  params: Record<string, unknown>;
  polish: PolishOptions;
  surface: PreviewSurface;
  contextMode: PreviewContextMode;
  setCount: number;
  setCohesion: SetCohesion;
  sizeId?: string;
  tileable?: boolean;
  outputMode?: OutputMode;
}

const VALID_SURFACES: PreviewSurface[] = ['light', 'dark', 'checker'];
const VALID_CONTEXTS: PreviewContextMode[] = [
  'element',
  'grid',
  'hero',
  'features',
  'bento',
  'divider',
  'mask',
];
const VALID_COHESIONS: SetCohesion[] = ['tight', 'balanced', 'playful', 'eclectic'];
const VALID_MOTIONS: MotionPreset[] = ['none', 'float', 'breathe', 'spin', 'drift'];
const VALID_SPEEDS: MotionSpeed[] = ['slow', 'medium', 'brisk'];

function isValidHex(value: string | null): value is string {
  return Boolean(value && /^#[0-9a-fA-F]{6}$/.test(value));
}

/** Parses and strictly validates studio state from window.location.search. */
export function parseStudioUrl(search: string): StudioUrlState | null {
  const sp = new URLSearchParams(search);
  const gParam = sp.get('g');
  if (!gParam) return null;

  const gen = getGenerator(gParam);
  const seed = (sp.get('s') ?? gen.presets[0]?.seed ?? 'blob-01').slice(0, 64);

  const palId = sp.get('pal') ?? gen.presets[0]?.paletteId ?? 'saas-indigo';
  const basePal = getPaletteById(palId);
  let palette: Palette = { ...basePal, colors: [...basePal.colors] };

  const customBg = sp.get('bg');
  const customColors = sp.get('c');
  if (customColors) {
    const parsedColors = customColors
      .split(',')
      .map((c) => (c.startsWith('#') ? c : `#${c}`))
      .filter((c) => /^#[0-9a-fA-F]{6}$/.test(c));
    if (parsedColors.length >= 2) {
      const normalizedBg =
        customBg === 'transparent'
          ? 'transparent'
          : customBg
            ? customBg.startsWith('#')
              ? customBg
              : `#${customBg}`
            : null;
      palette = {
        ...palette,
        id:
          palId.startsWith('custom') || palId.startsWith('harmony')
            ? palId
            : 'custom',
        name: palId.startsWith('harmony') ? palette.name : 'Custom Palette',
        background:
          normalizedBg === 'transparent' || isValidHex(normalizedBg)
            ? normalizedBg
            : palette.background,
        colors: parsedColors,
      };
    }
  }

  const rawParams: Record<string, unknown> = {};
  for (const ctrl of gen.controls) {
    const val = sp.get(`p_${ctrl.key}`);
    if (val === null) continue;
    if (ctrl.type === 'slider') {
      rawParams[ctrl.key] = Number(val);
    } else if (ctrl.type === 'toggle') {
      rawParams[ctrl.key] = val === '1' || val === 'true';
    } else {
      rawParams[ctrl.key] = val;
    }
  }
  const params = sanitizeParams(gen, rawParams);

  const grainRaw = sp.get('grain');
  const tbgRaw = sp.get('tbg');
  const motRaw = sp.get('mot') as MotionPreset | null;
  const mspdRaw = sp.get('mspd') as MotionSpeed | null;
  const polish: PolishOptions = {
    grain:
      grainRaw !== null
        ? clamp(Number(grainRaw), 0, 0.09)
        : DEFAULT_POLISH.grain,
    shadow: sp.get('shadow') === '1',
    transparentBg:
      tbgRaw !== null ? tbgRaw === '1' : gen.defaultTransparentBg,
    motion: motRaw && VALID_MOTIONS.includes(motRaw) ? motRaw : 'none',
    motionSpeed: mspdRaw && VALID_SPEEDS.includes(mspdRaw) ? mspdRaw : 'slow',
  };

  const surfaceRaw = sp.get('surf') as PreviewSurface | null;
  const surface: PreviewSurface =
    surfaceRaw && VALID_SURFACES.includes(surfaceRaw)
      ? surfaceRaw
      : palette.theme === 'dark'
        ? 'dark'
        : 'light';

  const setCountRaw = sp.get('n');
  const setCount =
    setCountRaw !== null ? Math.round(clamp(Number(setCountRaw), 1, 20)) : 1;

  const cohRaw = sp.get('coh') as SetCohesion | null;
  const setCohesion: SetCohesion =
    cohRaw && VALID_COHESIONS.includes(cohRaw) ? cohRaw : 'balanced';

  const ctxRaw = sp.get('ctx') as PreviewContextMode | null;
  const contextMode: PreviewContextMode =
    ctxRaw && VALID_CONTEXTS.includes(ctxRaw)
      ? ctxRaw
      : setCount > 1
        ? 'grid'
        : gen.defaultContext;

  const sizeId = sp.get('sz') ?? 'auto';
  const tileable = sp.get('tl') === '1';
  const outputMode: OutputMode = sp.get('om') === 'height' ? 'height' : 'color';

  return {
    generatorId: gen.id,
    seed,
    palette,
    params,
    polish,
    surface,
    contextMode,
    setCount,
    setCohesion,
    sizeId,
    tileable,
    outputMode,
  };
}

/** Encodes studio state into compact URL search parameters. */
export function serializeStudioUrl(state: StudioUrlState): string {
  const gen = getGenerator(state.generatorId);
  const sp = new URLSearchParams();
  sp.set('g', gen.id);
  sp.set('s', state.seed);
  sp.set('pal', state.palette.id);

  const curated = getPaletteById(state.palette.id);
  const isModifiedPalette =
    curated.id !== state.palette.id ||
    curated.background !== state.palette.background ||
    curated.colors.join(',') !== state.palette.colors.join(',');

  if (isModifiedPalette) {
    sp.set('bg', state.palette.background.replace(/^#/, ''));
    sp.set('c', state.palette.colors.map((c) => c.replace(/^#/, '')).join(','));
  }

  for (const ctrl of gen.controls) {
    const val = state.params[ctrl.key];
    if (val === undefined || val === gen.defaults[ctrl.key]) continue;
    if (ctrl.type === 'toggle') {
      sp.set(`p_${ctrl.key}`, val ? '1' : '0');
    } else {
      sp.set(`p_${ctrl.key}`, String(val));
    }
  }

  if (state.polish.grain > 0.001) sp.set('grain', String(state.polish.grain));
  if (state.polish.shadow) sp.set('shadow', '1');
  sp.set('tbg', state.polish.transparentBg ? '1' : '0');
  if (state.polish.motion !== 'none') {
    sp.set('mot', state.polish.motion);
    if (state.polish.motionSpeed !== 'slow') {
      sp.set('mspd', state.polish.motionSpeed);
    }
  }
  if (state.surface !== 'light') sp.set('surf', state.surface);
  if (state.setCount > 1) sp.set('n', String(state.setCount));
  if (state.setCohesion !== 'balanced') sp.set('coh', state.setCohesion);
  if (state.sizeId && state.sizeId !== 'auto') sp.set('sz', state.sizeId);
  if (state.contextMode !== gen.defaultContext) sp.set('ctx', state.contextMode);
  if (state.tileable) sp.set('tl', '1');
  if (state.outputMode === 'height') sp.set('om', 'height');

  return `?${sp.toString()}`;
}
