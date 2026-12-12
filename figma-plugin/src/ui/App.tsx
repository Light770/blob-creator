import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Dices,
  Grid,
  Layers,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
} from 'lucide-react';
import {
  CURATED_PALETTES,
  DEFAULT_PALETTE_ID,
  GENERATORS,
  exportSvg,
  generateSet,
  getGenerator,
  getPaletteById,
  renderElement,
  sanitizeParams,
} from '@core/index';
import type {
  ControlDef,
  ElementCategory,
  Palette,
  Preset,
  SetCohesion,
} from '@core/index';
import type { PluginToUiMessage, UiToPluginMessage } from '../messages';

type ViewMode = 'single' | 'set';

const CATEGORY_TABS: readonly { id: 'all' | ElementCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'organic', label: 'Organic' },
  { id: 'geometric', label: 'Geometric' },
  { id: 'dimensional', label: '3D' },
  { id: 'atmosphere', label: 'Glow' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'botanical', label: 'Botanical' },
  { id: 'tech', label: 'Tech' },
  { id: 'retro', label: 'Retro' },
  { id: 'ui-utility', label: 'Masks' },
];

const SEED_WORDS = [
  'amber',
  'horizon',
  'prism',
  'velvet',
  'solstice',
  'coral',
  'cinder',
  'zephyr',
  'aurora',
  'lattice',
  'quartz',
  'kinetic',
];

const SIZE_PRESETS = [
  { label: '400×400', w: 400, h: 400 },
  { label: '800×600', w: 800, h: 600 },
  { label: '1200×400', w: 1200, h: 400 },
] as const;

function postPluginMessage(msg: UiToPluginMessage): void {
  parent.postMessage({ pluginMessage: msg }, '*');
}

function formatNum(val: number, step: number, unit?: string): string {
  const dec = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  const s = Number(val).toFixed(dec);
  return unit ? `${s}${unit}` : s;
}

function copyTextFallback(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function App() {
  const initialGen = getGenerator('blob');
  const initialPreset = initialGen.presets[0];

  const [generatorId, setGeneratorId] = useState<string>(initialGen.id);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ElementCategory>('all');
  const [seed, setSeed] = useState<string>(initialPreset?.seed ?? 'amber-01');
  const [palette, setPalette] = useState<Palette>(() =>
    getPaletteById(initialPreset?.paletteId ?? DEFAULT_PALETTE_ID),
  );
  const [params, setParams] = useState<Record<string, unknown>>(() =>
    sanitizeParams(initialGen, initialPreset?.params),
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(
    initialPreset?.id ?? null,
  );

  const [width, setWidth] = useState<number>(initialGen.defaultSize.width);
  const [height, setHeight] = useState<number>(initialGen.defaultSize.height);
  const [transparentBg, setTransparentBg] = useState<boolean>(true);
  const [shadow, setShadow] = useState<boolean>(false);
  const [tileable, setTileable] = useState<boolean>(false);
  const [heightMap, setHeightMap] = useState<boolean>(false);

  const [mode, setMode] = useState<ViewMode>('single');
  const [setCount, setSetCount] = useState<number>(6);
  const [setCohesion, setSetCohesion] = useState<SetCohesion>('balanced');

  const [copied, setCopied] = useState<boolean>(false);
  const [selectionInfo, setSelectionInfo] = useState<{
    hasSelection: boolean;
    name?: string;
    width?: number;
    height?: number;
  }>({ hasSelection: false });

  const seedCounterRef = useRef<number>(1);
  const generator = useMemo(() => getGenerator(generatorId), [generatorId]);
  const sanitizedParams = useMemo(
    () => sanitizeParams(generator, params),
    [generator, params],
  );

  // Listen for Figma plugin sandbox messages (selection changes, errors)
  useEffect(() => {
    const onMessage = (event: MessageEvent<{ pluginMessage?: PluginToUiMessage }>) => {
      const msg = event.data?.pluginMessage;
      if (!msg) return;
      if (msg.type === 'selection-change') {
        setSelectionInfo({
          hasSelection: msg.hasSelection,
          name: msg.name,
          width: msg.width,
          height: msg.height,
        });
      }
    };
    window.addEventListener('message', onMessage);
    postPluginMessage({ type: 'request-selection' });
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Filtered generators for left sidebar
  const filteredGenerators = useMemo(() => {
    if (categoryFilter === 'all') return GENERATORS;
    return GENERATORS.filter((g) => g.category === categoryFilter);
  }, [categoryFilter]);

  // Figma-safe polish (no CSS @keyframes or <feTurbulence> filters)
  const figmaPolish = useMemo(
    () => ({
      grain: 0,
      shadow,
      transparentBg,
      motion: 'none' as const,
      motionSpeed: 'slow' as const,
    }),
    [shadow, transparentBg],
  );

  // Render Single SVG
  const singleSvg = useMemo(() => {
    const scene = renderElement({
      generatorId: generator.id,
      seed,
      params: sanitizedParams,
      palette,
      width,
      height,
      polish: figmaPolish,
      tileable: generator.supportsTileable ? tileable : false,
      outputMode: generator.supportsHeightMap && heightMap ? 'height' : 'color',
    });
    return exportSvg(scene, { minify: true, includeDimensions: true });
  }, [
    generator.id,
    generator.supportsTileable,
    generator.supportsHeightMap,
    seed,
    sanitizedParams,
    palette,
    width,
    height,
    figmaPolish,
    tileable,
    heightMap,
  ]);

  // Render Cohesive Set SVGs
  const setItems = useMemo(() => {
    if (mode !== 'set') return [];
    const items = generateSet({
      generatorId: generator.id,
      seed,
      count: setCount,
      cohesion: setCohesion,
      params: sanitizedParams,
      palette,
      width,
      height,
      polish: figmaPolish,
      tileable: generator.supportsTileable ? tileable : false,
      outputMode: generator.supportsHeightMap && heightMap ? 'height' : 'color',
    });
    return items.map((item) => ({
      ...item,
      svg: exportSvg(item.scene, { minify: true, includeDimensions: true }),
    }));
  }, [
    mode,
    generator.id,
    generator.supportsTileable,
    generator.supportsHeightMap,
    seed,
    setCount,
    setCohesion,
    sanitizedParams,
    palette,
    width,
    height,
    figmaPolish,
    tileable,
    heightMap,
  ]);

  const selectGenerator = useCallback((id: string) => {
    const gen = getGenerator(id);
    const first = gen.presets[0];
    setGeneratorId(gen.id);
    setSeed(first?.seed ?? 'seed-01');
    setPalette(getPaletteById(first?.paletteId ?? DEFAULT_PALETTE_ID));
    setParams(sanitizeParams(gen, first?.params));
    setActivePresetId(first?.id ?? null);
    setWidth(gen.defaultSize.width);
    setHeight(gen.defaultSize.height);
  }, []);

  const applyPreset = useCallback(
    (preset: Preset<Record<string, unknown>>) => {
      setSeed(preset.seed);
      setPalette(getPaletteById(preset.paletteId));
      setParams(sanitizeParams(generator, preset.params));
      setActivePresetId(preset.id);
    },
    [generator],
  );

  const shuffleSeed = useCallback(() => {
    seedCounterRef.current += 1;
    const word = SEED_WORDS[seedCounterRef.current % SEED_WORDS.length];
    const num = ((Date.now() + seedCounterRef.current * 17) % 89) + 10;
    setSeed(`${word}-${num}`);
    setActivePresetId(null);
  }, []);

  const updateParam = useCallback((key: string, value: unknown) => {
    setParams((prev) => ({ ...prev, [key]: value }));
    setActivePresetId(null);
  }, []);

  const resetDefaults = useCallback(() => {
    setParams({ ...generator.defaults });
    setActivePresetId(null);
  }, [generator.defaults]);

  const handleInsertSingle = useCallback(
    (replaceSelection = false) => {
      postPluginMessage({
        type: 'insert-svg',
        svg: singleSvg,
        name: `${generator.shortName} (${seed})`,
        replaceSelection,
      });
    },
    [singleSvg, generator.shortName, seed],
  );

  const handleInsertSet = useCallback(() => {
    if (setItems.length === 0) return;
    const cols = setItems.length <= 2 ? setItems.length : setItems.length <= 4 ? 2 : setItems.length <= 9 ? 3 : 4;
    postPluginMessage({
      type: 'insert-set',
      items: setItems.map((it) => ({
        svg: it.svg,
        name: `${generator.shortName} #${it.label}`,
      })),
      cols,
      gap: Math.round(Math.min(width, height) * 0.08),
      setName: `${generator.shortName} Set`,
    });
  }, [setItems, generator.shortName, width, height]);

  const handleCopySvg = useCallback(async () => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(singleSvg);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      ok = copyTextFallback(singleSvg);
    }
    if (ok) {
      setCopied(true);
      postPluginMessage({ type: 'notify', message: 'SVG copied to clipboard' });
      window.setTimeout(() => setCopied(false), 1500);
    }
  }, [singleSvg]);

  const controls = generator.controls as readonly ControlDef<Record<string, unknown>>[];
  const visibleControls = controls.filter((c) => !c.when || c.when(sanitizedParams));

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#141413] text-zinc-100">
      {/* Top Plugin Bar */}
      <header className="flex h-11 shrink-0 items-center justify-between border-b border-white/10 bg-[#1B1B19] px-3">
        <div className="flex items-center gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="100 100 400 400"
            aria-hidden="true"
            className="h-5 w-5"
          >
            <path
              d="M 289.22 483.02 C 233.08 488.91, 193.21 506.77, 155.51 471.02 C 117.8 435.28, 113.03 377.42, 115.2 318.05 C 117.37 258.67, 132.6 240.56, 165.52 196.99 C 198.44 153.43, 216.12 122.43, 267.14 116.98 C 318.15 111.54, 358.81 131.55, 400.98 171.86 C 443.15 212.17, 458.82 244.11, 461.78 303.04 C 464.73 361.96, 452.01 404.82, 414.62 443.82 C 377.23 482.81, 345.36 477.12, 289.22 483.02 Z"
              fill="#ea580c"
              fillOpacity="0.38"
            />
            <path
              d="M 365.87 476.85 C 317.57 499.21, 304.45 480.1, 261.87 462.66 C 219.3 445.22, 196.78 437.29, 169.38 396.34 C 141.98 355.39, 128.99 328.2, 135.41 273.67 C 141.83 219.14, 155.94 175.44, 199.01 144.68 C 242.09 113.91, 285.92 108.93, 334.22 131.66 C 382.52 154.39, 389.32 200.24, 421.95 249.59 C 454.57 298.95, 496.95 310.22, 484.8 359.45 C 472.65 408.69, 414.17 454.49, 365.87 476.85 Z"
              fill="#ea580c"
            />
          </svg>
          <span className="text-xs font-bold tracking-tight text-white">Blob Creator</span>
          <span className="rounded bg-orange-500/15 px-1.5 py-0.5 text-[9.5px] font-semibold text-orange-400">
            21 SVG Engines
          </span>
        </div>

        {/* Single vs Set Toggle */}
        <div className="flex items-center rounded-md border border-white/10 bg-zinc-900 p-0.5">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
              mode === 'single' ? 'bg-white text-zinc-950' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Square className="h-3 w-3" aria-hidden="true" />
            Single
          </button>
          <button
            type="button"
            onClick={() => setMode('set')}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
              mode === 'set' ? 'bg-orange-500 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Grid className="h-3 w-3" aria-hidden="true" />
            Set ({setCount}×)
          </button>
        </div>

        {/* Seed + Shuffle */}
        <div className="flex items-center gap-1.5">
          <label className="flex items-center gap-1.5 rounded border border-white/10 bg-zinc-900 px-2 py-0.5">
            <span className="text-[9.5px] font-medium text-zinc-500 uppercase">Seed</span>
            <input
              type="text"
              value={seed}
              onChange={(e) => {
                setSeed(e.target.value);
                setActivePresetId(null);
              }}
              className="w-20 bg-transparent font-mono text-[11px] text-white focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={shuffleSeed}
            title="Shuffle Seed"
            className="inline-flex items-center gap-1 rounded bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-950 transition-colors hover:bg-orange-500 hover:text-white"
          >
            <Dices className="h-3 w-3" aria-hidden="true" />
            Shuffle
          </button>
        </div>
      </header>

      {/* Main 2-Column Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar: Generators, Presets, Palettes */}
        <aside className="flex w-64 shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-[#181816]">
          {/* Category Filter + Generators */}
          <section className="border-b border-white/10 p-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                Generators ({filteredGenerators.length})
              </h2>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {CATEGORY_TABS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                    categoryFilter === cat.id
                      ? 'bg-orange-500 text-white'
                      : 'bg-white/5 text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1">
              {filteredGenerators.map((g) => {
                const active = g.id === generator.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => selectGenerator(g.id)}
                    className={`truncate rounded border px-2 py-1.5 text-left text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-orange-500/70 bg-orange-500/15 text-white'
                        : 'border-white/5 bg-white/[0.02] text-zinc-400 hover:border-white/15 hover:text-zinc-200'
                    }`}
                    title={g.description}
                  >
                    {g.shortName}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Presets */}
          {generator.presets.length > 0 && (
            <section className="border-b border-white/10 p-3">
              <h2 className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                <Sparkles className="h-3 w-3 text-orange-400" aria-hidden="true" />
                Presets
              </h2>
              <div className="mt-2 flex flex-wrap gap-1">
                {generator.presets.map((preset) => {
                  const active = preset.id === activePresetId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className={`rounded border px-2 py-1 text-[10.5px] font-medium transition-colors ${
                        active
                          ? 'border-white bg-white text-zinc-950'
                          : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Palettes & Surface Options */}
          <section className="p-3">
            <h2 className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
              OKLCH Palettes
            </h2>
            <div className="mt-2 flex flex-col gap-1">
              {CURATED_PALETTES.map((pal) => {
                const active = pal.id === palette.id;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => {
                      setPalette(pal);
                      setActivePresetId(null);
                    }}
                    className={`flex items-center justify-between rounded border px-2 py-1.5 text-[11px] transition-colors ${
                      active
                        ? 'border-white/40 bg-white/10 text-white'
                        : 'border-white/5 text-zinc-400 hover:border-white/15 hover:text-zinc-200'
                    }`}
                  >
                    <span className="truncate">{pal.name}</span>
                    <span className="flex items-center gap-0.5">
                      {pal.colors.slice(0, 4).map((hex, i) => (
                        <span
                          key={i}
                          className="h-2.5 w-2.5 rounded-full border border-white/20"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3">
              <label className="flex cursor-pointer items-center justify-between text-[11px] text-zinc-300">
                <span>Transparent Background</span>
                <input
                  type="checkbox"
                  checked={transparentBg}
                  onChange={(e) => setTransparentBg(e.target.checked)}
                  className="h-3.5 w-3.5 accent-orange-500"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between text-[11px] text-zinc-300">
                <span>Drop Shadow</span>
                <input
                  type="checkbox"
                  checked={shadow}
                  onChange={(e) => setShadow(e.target.checked)}
                  className="h-3.5 w-3.5 accent-orange-500"
                />
              </label>
              {generator.supportsTileable && (
                <label className="flex cursor-pointer items-center justify-between text-[11px] text-zinc-300">
                  <span>Seamless Tile</span>
                  <input
                    type="checkbox"
                    checked={tileable}
                    onChange={(e) => setTileable(e.target.checked)}
                    className="h-3.5 w-3.5 accent-orange-500"
                  />
                </label>
              )}
              {generator.supportsHeightMap && (
                <label className="flex cursor-pointer items-center justify-between text-[11px] text-zinc-300">
                  <span>Height / Bump Map</span>
                  <input
                    type="checkbox"
                    checked={heightMap}
                    onChange={(e) => setHeightMap(e.target.checked)}
                    className="h-3.5 w-3.5 accent-orange-500"
                  />
                </label>
              )}
            </div>
          </section>
        </aside>

        {/* Right Column: Live Preview + Controls + Action Footer */}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Preview Bar */}
          <div className="flex items-center justify-between border-b border-white/10 bg-[#161614] px-3 py-1.5">
            <div className="flex items-center gap-1.5">
              {SIZE_PRESETS.map((sp) => (
                <button
                  key={sp.label}
                  type="button"
                  onClick={() => {
                    setWidth(sp.w);
                    setHeight(sp.h);
                  }}
                  className={`rounded border px-1.5 py-0.5 font-mono text-[10px] transition-colors ${
                    width === sp.w && height === sp.h
                      ? 'border-orange-500/70 bg-orange-500/15 text-orange-200'
                      : 'border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
              {selectionInfo.hasSelection && selectionInfo.width && selectionInfo.height && (
                <button
                  type="button"
                  onClick={() => {
                    setWidth(selectionInfo.width!);
                    setHeight(selectionInfo.height!);
                  }}
                  className="rounded border border-emerald-500/50 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300 hover:bg-emerald-500/25"
                  title={`Match selected Figma layer "${selectionInfo.name}"`}
                >
                  Match {selectionInfo.width}×{selectionInfo.height}
                </button>
              )}
            </div>

            {mode === 'set' && (
              <div className="flex items-center gap-1.5">
                {(['tight', 'balanced', 'playful', 'eclectic'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSetCohesion(c)}
                    className={`rounded px-1.5 py-0.5 text-[10px] capitalize ${
                      setCohesion === c
                        ? 'bg-white text-zinc-950 font-semibold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {c}
                  </button>
                ))}
                <select
                  value={setCount}
                  onChange={(e) => setSetCount(Number(e.target.value))}
                  className="rounded border border-white/10 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-white"
                >
                  {[4, 6, 9, 12].map((n) => (
                    <option key={n} value={n}>
                      {n}×
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Live Preview Stage */}
          <div
            className={`flex h-56 shrink-0 items-center justify-center overflow-auto border-b border-white/10 p-3 ${
              transparentBg ? 'checker-bg' : 'bg-[#111110]'
            }`}
          >
            {mode === 'single' ? (
              <div
                className="flex h-full w-full items-center justify-center [&>svg]:max-h-full [&>svg]:max-w-full [&>svg]:h-auto [&>svg]:w-auto"
                dangerouslySetInnerHTML={{ __html: singleSvg }}
              />
            ) : (
              <div className="grid h-full w-full grid-cols-3 gap-2 overflow-y-auto">
                {setItems.map((item) => (
                  <button
                    key={item.index}
                    type="button"
                    onClick={() =>
                      postPluginMessage({
                        type: 'insert-svg',
                        svg: item.svg,
                        name: `${generator.shortName} #${item.label}`,
                      })
                    }
                    className="group relative flex aspect-square items-center justify-center overflow-hidden rounded border border-white/10 bg-zinc-900/50 p-1.5 hover:border-orange-500"
                    title="Click to insert this single variation into Figma"
                  >
                    <div
                      className="flex h-full w-full items-center justify-center [&>svg]:max-h-full [&>svg]:max-w-full [&>svg]:h-auto [&>svg]:w-auto"
                      dangerouslySetInnerHTML={{ __html: item.svg }}
                    />
                    <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1 py-0.2 font-mono text-[9px] text-zinc-300 opacity-0 group-hover:opacity-100">
                      + Insert
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Parameter Controls */}
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <div className="flex items-center justify-between pb-2">
              <h2 className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                {generator.name} Parameters
              </h2>
              <button
                type="button"
                onClick={resetDefaults}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] text-zinc-400 hover:bg-white/5 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {visibleControls.map((ctrl) => {
                const val = sanitizedParams[ctrl.key];
                if (ctrl.type === 'slider') {
                  const num = Number(val);
                  return (
                    <div key={ctrl.key} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span title={ctrl.description} className="text-zinc-300">{ctrl.label}</span>
                        <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-200 tabular-nums">
                          {formatNum(num, ctrl.step, ctrl.unit)}
                        </span>
                      </div>
                      <input
                        type="range"
                        className="figma-slider"
                        min={ctrl.min}
                        max={ctrl.max}
                        step={ctrl.step}
                        value={num}
                        onChange={(e) => updateParam(ctrl.key, Number(e.target.value))}
                      />
                    </div>
                  );
                }

                if (ctrl.type === 'toggle') {
                  return (
                    <label
                      key={ctrl.key}
                      className="flex cursor-pointer items-center justify-between text-[11px] text-zinc-300"
                    >
                      <span title={ctrl.description}>{ctrl.label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(val)}
                        onChange={(e) => updateParam(ctrl.key, e.target.checked)}
                        className="h-3.5 w-3.5 accent-orange-500"
                      />
                    </label>
                  );
                }

                return (
                  <div key={ctrl.key} className="flex flex-col gap-1">
                    <span title={ctrl.description} className="text-[11px] text-zinc-300">{ctrl.label}</span>
                    <div
                      className={
                        ctrl.options.length > 3
                          ? 'grid grid-cols-2 gap-1 rounded bg-white/5 p-1'
                          : 'grid grid-flow-col auto-cols-fr gap-1 rounded bg-white/5 p-0.5'
                      }
                    >
                      {ctrl.options.map((opt) => {
                        const active = String(val) === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateParam(ctrl.key, opt.value)}
                            className={`rounded px-2 py-1 text-[10.5px] font-medium transition-colors ${
                              active
                                ? 'bg-white text-zinc-950 font-semibold'
                                : 'text-zinc-400 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sticky Action Footer */}
          <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-[#1B1B19] px-3 py-2.5">
            <button
              type="button"
              onClick={handleCopySvg}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-white/10"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy SVG
                </>
              )}
            </button>

            <div className="flex items-center gap-2">
              {mode === 'single' && selectionInfo.hasSelection && (
                <button
                  type="button"
                  onClick={() => handleInsertSingle(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-white/20"
                  title={`Replace "${selectionInfo.name}"`}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Replace Selected
                </button>
              )}

              {mode === 'single' ? (
                <button
                  type="button"
                  onClick={() => handleInsertSingle(false)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-orange-600 px-3.5 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-orange-500"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Insert into Figma
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleInsertSet}
                  className="inline-flex items-center gap-1.5 rounded-md bg-orange-600 px-3.5 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-orange-500"
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  Insert Set ({setItems.length})
                </button>
              )}
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}

