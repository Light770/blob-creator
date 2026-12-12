import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_POLISH,
  clamp,
  createRng,
  generateHarmony,
  generateSet,
  getGenerator,
  getPaletteById,
  randomizeParams,
} from '@core/index';
import type {
  AnyElementGenerator,
  HarmonyMode,
  OutputMode,
  Palette,
  PolishOptions,
  Preset,
  SetCohesion,
  SetItem,
  SvgScene,
} from '@core/index';
import type { SavedCreation } from './savedLibrary';
import { parseStudioUrl, serializeStudioUrl } from './urlState';
import type { PreviewContextMode, PreviewSurface } from './urlState';

export interface SizeOption {
  id: string;
  label: string;
  width: number;
  height: number;
}

export const SIZE_OPTIONS: readonly SizeOption[] = [
  { id: 'auto', label: 'Default', width: 0, height: 0 },
  { id: 'square', label: '1:1 · 600×600', width: 600, height: 600 },
  { id: '4:3', label: '4:3 · 800×600', width: 800, height: 600 },
  { id: '3:2', label: '3:2 · 1200×800', width: 1200, height: 800 },
  { id: '16:9', label: '16:9 · 1280×720', width: 1280, height: 720 },
  { id: 'og', label: 'OG · 1200×630', width: 1200, height: 630 },
  { id: '21:9', label: '21:9 · 1470×630', width: 1470, height: 630 },
  { id: 'divider', label: 'Banner · 1440×320', width: 1440, height: 320 },
  { id: '4:5', label: '4:5 · 640×800', width: 640, height: 800 },
  { id: '3:4', label: '3:4 · 600×800', width: 600, height: 800 },
  { id: '9:16', label: '9:16 · 540×960', width: 540, height: 960 },
  { id: 'custom', label: 'Custom W×H…', width: 800, height: 600 },
];

const SEED_WORDS = [
  'cloud',
  'prism',
  'drift',
  'linen',
  'orbit',
  'pebble',
  'horizon',
  'quartz',
  'velvet',
  'dune',
  'moss',
  'aurora',
  'ribbon',
  'studio',
  'atelier',
  'nordic',
];

function makeNextSeed(counter: number, generatorId: string): string {
  const r = createRng(`${generatorId}:${counter}:${Date.now()}`);
  const word = r.pick(SEED_WORDS);
  const num = String(r.int(10, 99));
  return `${word}-${num}`;
}

function buildInitialState() {
  if (typeof window !== 'undefined') {
    const parsed = parseStudioUrl(window.location.search);
    if (parsed) {
      return {
        ...parsed,
        activePresetId: null as string | null,
      };
    }
  }

  const gen = getGenerator('blob');
  const firstPreset = gen.presets[0];
  const palette = getPaletteById(firstPreset.paletteId);
  return {
    generatorId: gen.id,
    seed: firstPreset.seed,
    palette: { ...palette, colors: [...palette.colors] },
    params: { ...gen.defaults, ...firstPreset.params } as Record<string, unknown>,
    polish: {
      ...DEFAULT_POLISH,
      transparentBg: gen.defaultTransparentBg,
      ...firstPreset.polish,
    },
    surface: (palette.theme === 'dark' ? 'dark' : 'light') as PreviewSurface,
    contextMode: gen.defaultContext as PreviewContextMode,
    setCount: 1,
    setCohesion: 'balanced' as SetCohesion,
    activePresetId: firstPreset.id as string | null,
    sizeId: 'auto',
    tileable: false,
    outputMode: 'color' as OutputMode,
  };
}

interface SeedHistoryState {
  items: string[];
  index: number;
}

export function useStudioState() {
  const initial = useMemo(() => buildInitialState(), []);

  const [generatorId, setGeneratorId] = useState<string>(initial.generatorId);
  const [seedHistory, setSeedHistory] = useState<SeedHistoryState>({
    items: [initial.seed],
    index: 0,
  });
  const [palette, setPalette] = useState<Palette>(initial.palette);
  const [params, setParams] = useState<Record<string, unknown>>(initial.params);
  const [polish, setPolish] = useState<PolishOptions>(initial.polish);
  const [tileable, setTileable] = useState<boolean>(Boolean(initial.tileable));
  const [outputMode, setOutputMode] = useState<OutputMode>(
    initial.outputMode ?? 'color',
  );
  const [surface, setSurface] = useState<PreviewSurface>(initial.surface);
  const [contextMode, setContextMode] = useState<PreviewContextMode>(
    initial.contextMode,
  );
  const [setCount, setSetCountState] = useState<number>(initial.setCount);
  const [setCohesion, setSetCohesion] = useState<SetCohesion>(initial.setCohesion);
  const [slotSeeds, setSlotSeeds] = useState<Record<number, string>>({});
  const [activeSetIndex, setActiveSetIndex] = useState<number>(0);
  const [showBounds, setShowBounds] = useState<boolean>(false);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    initial.activePresetId,
  );
  const [sizeId, setSizeId] = useState<string>(initial.sizeId ?? 'auto');
  const [customWidth, setCustomWidth] = useState<number>(800);
  const [customHeight, setCustomHeight] = useState<number>(600);
  const [harmonyMode, setHarmonyMode] = useState<HarmonyMode>('analogous');

  const shuffleCountRef = useRef(1);
  const seed = seedHistory.items[seedHistory.index] ?? initial.seed;

  const generator: AnyElementGenerator = useMemo(
    () => getGenerator(generatorId),
    [generatorId],
  );

  const dimensions = useMemo(() => {
    if (sizeId === 'custom') {
      return {
        width: Math.round(clamp(customWidth, 120, 3840)),
        height: Math.round(clamp(customHeight, 120, 3840)),
      };
    }
    const opt = SIZE_OPTIONS.find((s) => s.id === sizeId);
    if (!opt || opt.id === 'auto') return generator.defaultSize;
    return { width: opt.width, height: opt.height };
  }, [sizeId, customWidth, customHeight, generator.defaultSize]);

  const swapOrientation = useCallback(() => {
    const nextW = dimensions.height;
    const nextH = dimensions.width;
    const matching = SIZE_OPTIONS.find(
      (s) => s.id !== 'auto' && s.id !== 'custom' && s.width === nextW && s.height === nextH,
    );
    if (matching) {
      setSizeId(matching.id);
    } else {
      setCustomWidth(nextW);
      setCustomHeight(nextH);
      setSizeId('custom');
    }
  }, [dimensions.width, dimensions.height]);

  // Generate 1..20 cohesive set items (always at least 1)
  const setItems: SetItem[] = useMemo(
    () =>
      generateSet({
        generatorId: generator.id,
        seed,
        count: setCount,
        cohesion: setCohesion,
        params,
        palette,
        width: dimensions.width,
        height: dimensions.height,
        polish,
        slotSeeds,
        tileable: generator.supportsTileable ? tileable : false,
        outputMode: generator.supportsHeightMap ? outputMode : 'color',
      }),
    [
      generator.id,
      generator.supportsTileable,
      generator.supportsHeightMap,
      seed,
      setCount,
      setCohesion,
      params,
      palette,
      dimensions.width,
      dimensions.height,
      polish,
      slotSeeds,
      tileable,
      outputMode,
    ],
  );

  // Companion showcase items for multi-card in-situ scenarios (Features / Bento / Mask)
  const showcaseItems: SetItem[] = useMemo(() => {
    if (setItems.length >= 6) return setItems;
    if (
      contextMode !== 'features' &&
      contextMode !== 'bento' &&
      contextMode !== 'mask'
    ) {
      return setItems;
    }
    return generateSet({
      generatorId: generator.id,
      seed,
      count: Math.max(6, setCount),
      cohesion: setCohesion,
      params,
      palette,
      width: dimensions.width,
      height: dimensions.height,
      polish: { ...polish, transparentBg: true },
      slotSeeds,
      tileable: generator.supportsTileable ? tileable : false,
      outputMode: generator.supportsHeightMap ? outputMode : 'color',
    });
  }, [
    setItems,
    contextMode,
    generator.id,
    generator.supportsTileable,
    generator.supportsHeightMap,
    seed,
    setCount,
    setCohesion,
    params,
    palette,
    dimensions.width,
    dimensions.height,
    polish,
    slotSeeds,
    tileable,
    outputMode,
  ]);

  const safeActiveIdx = Math.min(activeSetIndex, Math.max(0, setItems.length - 1));
  const scene: SvgScene = setItems[safeActiveIdx].scene;

  // Sync compact URL state (debounced 250ms)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextSearch = serializeStudioUrl({
        generatorId,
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
      });
      if (window.location.search !== nextSearch) {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${nextSearch}${window.location.hash}`,
        );
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [
    generatorId,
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
  ]);

  const pushSeed = useCallback((nextSeed: string) => {
    setActivePresetId(null);
    setSlotSeeds({});
    setActiveSetIndex(0);
    setSeedHistory((prev) => {
      const sliced = prev.items.slice(0, prev.index + 1);
      const items = [...sliced, nextSeed].slice(-30);
      return { items, index: items.length - 1 };
    });
  }, []);

  const shuffleSeed = useCallback(() => {
    shuffleCountRef.current += 1;
    const nextSeed = makeNextSeed(shuffleCountRef.current, generatorId);
    pushSeed(nextSeed);
  }, [generatorId, pushSeed]);

  const rerollSetSlot = useCallback(
    (index: number) => {
      shuffleCountRef.current += 1;
      const nextSlotSeed = makeNextSeed(shuffleCountRef.current + index * 7, generatorId);
      setSlotSeeds((prev) => ({ ...prev, [index]: nextSlotSeed }));
    },
    [generatorId],
  );

  const focusSetItem = useCallback((index: number) => {
    setActiveSetIndex(index);
    setContextMode('element');
  }, []);

  const setSetCount = useCallback((next: number) => {
    const clamped = Math.round(clamp(next, 1, 20));
    setSetCountState(clamped);
    setActiveSetIndex((prev) => Math.min(prev, clamped - 1));
    if (clamped > 1) {
      setContextMode((curr) => (curr === 'element' ? 'grid' : curr));
    }
  }, []);

  const undoSeed = useCallback(() => {
    setActivePresetId(null);
    setSlotSeeds({});
    setSeedHistory((prev) =>
      prev.index > 0 ? { ...prev, index: prev.index - 1 } : prev,
    );
  }, []);

  const redoSeed = useCallback(() => {
    setActivePresetId(null);
    setSlotSeeds({});
    setSeedHistory((prev) =>
      prev.index < prev.items.length - 1
        ? { ...prev, index: prev.index + 1 }
        : prev,
    );
  }, []);

  const applyPreset = useCallback(
    (preset: Preset<Record<string, unknown>>, targetGen?: AnyElementGenerator) => {
      const g = targetGen ?? generator;
      const nextPal = getPaletteById(preset.paletteId);
      setSeedHistory({ items: [preset.seed], index: 0 });
      setSlotSeeds({});
      setActiveSetIndex(0);
      setPalette({ ...nextPal, colors: [...nextPal.colors] });
      setParams({ ...g.defaults, ...preset.params });
      setPolish({
        ...DEFAULT_POLISH,
        transparentBg: g.defaultTransparentBg,
        ...preset.polish,
      });
      setActivePresetId(preset.id);
      if (nextPal.theme === 'dark') setSurface('dark');
      else if (nextPal.theme === 'light') setSurface('light');
    },
    [generator],
  );

  const selectGenerator = useCallback(
    (nextId: string) => {
      const nextGen = getGenerator(nextId);
      setGeneratorId(nextGen.id);
      setSlotSeeds({});
      setActiveSetIndex(0);
      // Keep Set Grid active if user is working with a set of >1 shapes
      setContextMode((curr) =>
        curr === 'grid' && setCount > 1 ? 'grid' : nextGen.defaultContext,
      );
      const firstPreset = nextGen.presets[0];
      if (firstPreset) {
        const nextPal = getPaletteById(firstPreset.paletteId);
        setSeedHistory({ items: [firstPreset.seed], index: 0 });
        setPalette({ ...nextPal, colors: [...nextPal.colors] });
        setParams({ ...nextGen.defaults, ...firstPreset.params });
        setPolish({
          ...DEFAULT_POLISH,
          transparentBg: nextGen.defaultTransparentBg,
          ...firstPreset.polish,
        });
        setActivePresetId(firstPreset.id);
        if (nextPal.theme === 'dark') setSurface('dark');
        else if (nextPal.theme === 'light') setSurface('light');
      } else {
        setParams({ ...nextGen.defaults });
        setActivePresetId(null);
      }
    },
    [setCount],
  );

  const updateParam = useCallback((key: string, value: unknown) => {
    setParams((prev) => ({ ...prev, [key]: value }));
    setActivePresetId(null);
  }, []);

  const resetDefaults = useCallback(() => {
    setParams({ ...generator.defaults });
    setPolish({
      ...DEFAULT_POLISH,
      transparentBg: generator.defaultTransparentBg,
    });
    setActivePresetId(null);
  }, [generator.defaults, generator.defaultTransparentBg]);

  const updatePolish = useCallback(
    <K extends keyof PolishOptions>(key: K, value: PolishOptions[K]) => {
      setPolish((prev) => ({ ...prev, [key]: value }));
      setActivePresetId(null);
    },
    [],
  );

  const selectPalette = useCallback((nextPal: Palette) => {
    setPalette({ ...nextPal, colors: [...nextPal.colors] });
    setActivePresetId(null);
    if (nextPal.theme === 'dark') setSurface('dark');
    else if (nextPal.theme === 'light') setSurface('light');
  }, []);

  const updatePaletteColor = useCallback((index: number, hex: string) => {
    setPalette((prev) => {
      const colors = [...prev.colors];
      colors[index] = hex;
      return { ...prev, id: 'custom', name: 'Custom Palette', colors };
    });
    setActivePresetId(null);
  }, []);

  const updatePaletteBackground = useCallback((hex: string) => {
    setPalette((prev) => ({
      ...prev,
      id: 'custom',
      name: 'Custom Palette',
      background: hex,
    }));
    setActivePresetId(null);
  }, []);

  const shuffleHarmony = useCallback(
    (mode?: HarmonyMode) => {
      const m = mode ?? harmonyMode;
      shuffleCountRef.current += 1;
      const targetTheme = surface === 'dark' ? 'dark' : 'light';
      const generated = generateHarmony(
        createRng(`harmony:${m}:${shuffleCountRef.current}:${Date.now()}`),
        m,
        targetTheme,
      );
      setPalette(generated);
      setActivePresetId(null);
    },
    [harmonyMode, surface],
  );

  const cyclePaletteAccents = useCallback(() => {
    setPalette((prev) => {
      if (prev.colors.length < 2) return prev;
      const [first, ...rest] = prev.colors;
      return {
        ...prev,
        id: 'custom',
        name: 'Custom Palette',
        colors: [...rest, first],
      };
    });
    setActivePresetId(null);
  }, []);

  const shuffleParams = useCallback(() => {
    shuffleCountRef.current += 1;
    const nextSeed = makeNextSeed(shuffleCountRef.current, generator.id);
    const nextParams = randomizeParams(generator.id, nextSeed, {
      baseParams: generator.defaults as Record<string, unknown>,
      variation: { amount: 0.78, varySelects: true, varyToggles: true },
    });
    setParams(nextParams);
    setActivePresetId(null);
  }, [generator]);

  const loadSavedCreation = useCallback((item: SavedCreation) => {
    const gen = getGenerator(item.generatorId);
    setGeneratorId(gen.id);
    setSeedHistory({ items: [item.seed], index: 0 });
    setSlotSeeds({});
    setActiveSetIndex(0);
    setPalette({ ...item.palette, colors: [...item.palette.colors] });
    setParams({ ...gen.defaults, ...item.params });
    setPolish({ ...DEFAULT_POLISH, ...item.polish });
    setSetCountState(clamp(item.setCount, 1, 20));
    setSetCohesion(item.setCohesion);
    setActivePresetId(null);
    if (item.setCount > 1) setContextMode('grid');
    else setContextMode(gen.defaultContext);
  }, []);

  return {
    generator,
    generatorId,
    seed,
    canUndoSeed: seedHistory.index > 0,
    canRedoSeed: seedHistory.index < seedHistory.items.length - 1,
    palette,
    params,
    polish,
    surface,
    contextMode,
    setCount,
    setCohesion,
    setItems,
    showcaseItems,
    activeSetIndex: safeActiveIdx,
    showBounds,
    activePresetId,
    sizeId,
    customWidth,
    customHeight,
    dimensions,
    harmonyMode,
    scene,
    setSeed: pushSeed,
    shuffleSeed,
    rerollSetSlot,
    focusSetItem,
    setSetCount,
    setSetCohesion,
    setShowBounds,
    undoSeed,
    redoSeed,
    selectGenerator,
    applyPreset,
    updateParam,
    shuffleParams,
    resetDefaults,
    updatePolish,
    selectPalette,
    updatePaletteColor,
    updatePaletteBackground,
    cyclePaletteAccents,
    loadSavedCreation,
    setSurface,
    setContextMode,
    setSizeId,
    setCustomWidth,
    setCustomHeight,
    swapOrientation,
    setHarmonyMode,
    shuffleHarmony,
    tileable,
    setTileable,
    outputMode,
    setOutputMode,
  };
}
