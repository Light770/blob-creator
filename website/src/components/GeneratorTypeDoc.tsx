import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, Shuffle } from 'lucide-react';
import {
  CURATED_PALETTES,
  DEFAULT_POLISH,
  GENERATORS,
  getPaletteById,
  renderElement,
} from 'blob-creator';
import type { AnyElementGenerator, ControlDef, Palette } from 'blob-creator';
import { SvgSceneView } from 'blob-creator/react';
import { CodeBlock } from './CodeBlock';

interface GeneratorTypeDocProps {
  gen: AnyElementGenerator;
  onNavigate: (to: string) => void;
}

/**
 * Finds a valid base params object where a progressive `when(params)` control
 * is active, so its visual strip accurately demonstrates its effect.
 */
function resolveBaseParamsForControl(
  gen: AnyElementGenerator,
  ctrl: ControlDef<Record<string, unknown>>,
): { params: Record<string, unknown>; conditionNote: string | null } {
  const defaults = { ...gen.defaults } as Record<string, unknown>;
  if (!ctrl.when || ctrl.when(defaults)) {
    return { params: defaults, conditionNote: null };
  }

  // 1. Check curated presets first
  for (const preset of gen.presets) {
    const candidate = { ...defaults, ...preset.params };
    if (ctrl.when(candidate)) {
      const diffs = Object.entries(preset.params)
        .filter(([k, v]) => defaults[k] !== v && k !== ctrl.key)
        .slice(0, 2)
        .map(([k, v]) => `${k}=${JSON.stringify(v)}`);
      return {
        params: candidate,
        conditionNote: diffs.length > 0 ? `when ${diffs.join(', ')}` : null,
      };
    }
  }

  // 2. Try single select option or toggle flip
  for (const other of gen.controls) {
    if (other.key === ctrl.key) continue;
    if (other.type === 'select') {
      for (const opt of other.options) {
        const candidate = { ...defaults, [other.key]: opt.value };
        if (ctrl.when(candidate)) {
          return {
            params: candidate,
            conditionNote: `when ${other.key}='${opt.value}'`,
          };
        }
        // Also try with boolean toggles flipped on
        for (const tog of gen.controls) {
          if (tog.type !== 'toggle' || tog.key === ctrl.key) continue;
          const cand2 = { ...candidate, [tog.key]: true };
          if (ctrl.when(cand2)) {
            return {
              params: cand2,
              conditionNote: `when ${other.key}='${opt.value}', ${tog.key}=true`,
            };
          }
        }
      }
    } else if (other.type === 'toggle') {
      for (const val of [true, false]) {
        const candidate = { ...defaults, [other.key]: val };
        if (ctrl.when(candidate)) {
          return {
            params: candidate,
            conditionNote: `when ${other.key}=${String(val)}`,
          };
        }
      }
    } else if (other.type === 'slider') {
      const candidate = { ...defaults, [other.key]: other.max };
      if (ctrl.when(candidate)) {
        return {
          params: candidate,
          conditionNote: `when ${other.key} > ${String(other.min)}`,
        };
      }
    }
  }

  return { params: defaults, conditionNote: null };
}

function getControlSamples(
  ctrl: ControlDef<Record<string, unknown>>,
): { label: string; value: unknown }[] {
  if (ctrl.type === 'select') {
    return ctrl.options.map((opt) => ({
      label: `'${opt.value}'`,
      value: opt.value,
    }));
  }
  if (ctrl.type === 'toggle') {
    return [
      { label: 'false', value: false },
      { label: 'true', value: true },
    ];
  }
  // Slider: Min, Mid, Max (snapped to step)
  const rawMid = (ctrl.min + ctrl.max) / 2;
  const steps = Math.round((rawMid - ctrl.min) / ctrl.step);
  const mid = Number((ctrl.min + steps * ctrl.step).toFixed(3));
  const unit = ctrl.unit ?? '';
  return [
    { label: `${ctrl.min}${unit}`, value: ctrl.min },
    { label: `${mid}${unit}`, value: mid },
    { label: `${ctrl.max}${unit}`, value: ctrl.max },
  ];
}

export function GeneratorTypeDoc({ gen, onNavigate }: GeneratorTypeDocProps) {
  const index = GENERATORS.findIndex((g) => g.id === gen.id);
  const prevGen = index > 0 ? GENERATORS[index - 1] : null;
  const nextGen = index < GENERATORS.length - 1 ? GENERATORS[index + 1] : null;

  const firstPreset = gen.presets[0];
  const initialPalette = getPaletteById(firstPreset?.paletteId ?? 'saas-indigo');

  const [seed, setSeed] = useState<string>(firstPreset?.seed ?? `${gen.id}-01`);
  const [palette, setPalette] = useState<Palette>(() => ({
    ...initialPalette,
    colors: [...initialPalette.colors],
  }));
  const [transparentBg, setTransparentBg] = useState<boolean>(
    firstPreset?.polish?.transparentBg ?? gen.defaultTransparentBg,
  );
  const [params, setParams] = useState<Record<string, unknown>>({
    ...gen.defaults,
    ...(firstPreset?.params ?? {}),
  });
  const [codeTab, setCodeTab] = useState<'react' | 'ts'>('react');

  // Reset local interactive state when switching generator pages
  const [trackedGenId, setTrackedGenId] = useState(gen.id);
  if (trackedGenId !== gen.id) {
    setTrackedGenId(gen.id);
    setSeed(firstPreset?.seed ?? `${gen.id}-01`);
    setPalette({ ...initialPalette, colors: [...initialPalette.colors] });
    setTransparentBg(firstPreset?.polish?.transparentBg ?? gen.defaultTransparentBg);
    setParams({ ...gen.defaults, ...(firstPreset?.params ?? {}) });
  }

  const isDark = palette.theme === 'dark';

  const liveScene = useMemo(
    () =>
      renderElement({
        generatorId: gen.id,
        seed,
        palette,
        params,
        width: gen.defaultSize.width,
        height: gen.defaultSize.height,
        polish: {
          ...DEFAULT_POLISH,
          ...firstPreset?.polish,
          transparentBg,
          grain: 0,
          motion: 'none',
        },
      }),
    [gen, seed, palette, transparentBg, params, firstPreset],
  );

  // Deduplicate controls by key+label for clean display
  const activeControls = gen.controls.filter(
    (c) => !c.when || c.when(params),
  );

  const nonDefaultParams = useMemo(() => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(params)) {
      if (gen.defaults[k] !== v) out[k] = v;
    }
    return out;
  }, [params, gen.defaults]);

  const curatedMatch = CURATED_PALETTES.find(
    (p) =>
      p.id === palette.id &&
      p.background === palette.background &&
      p.colors.join(',') === palette.colors.join(','),
  );

  const palettePropReact = curatedMatch
    ? `palette="${curatedMatch.id}"`
    : `palette={${JSON.stringify(palette)}}`;
  const palettePropTs = curatedMatch
    ? `palette: '${curatedMatch.id}',`
    : `palette: ${JSON.stringify(palette)},`;

  const reactSnippet = `import { ProceduralSvg } from 'blob-creator/react';

<ProceduralSvg
  type="${gen.id}"
  seed="${seed}"
  ${palettePropReact}
  width={${gen.defaultSize.width}}
  height={${gen.defaultSize.height}}${
    Object.keys(nonDefaultParams).length > 0
      ? `\n  params={${JSON.stringify(nonDefaultParams)}}`
      : ''
  }
  polish={{ transparentBg: ${String(transparentBg)} }}
/>`;

  const tsSnippet = `import { createSvg } from 'blob-creator';

const svg = createSvg({
  type: '${gen.id}',
  seed: '${seed}',
  ${palettePropTs}
  width: ${gen.defaultSize.width},
  height: ${gen.defaultSize.height},${
    Object.keys(nonDefaultParams).length > 0
      ? `\n  params: ${JSON.stringify(nonDefaultParams)},`
      : ''
  }
  polish: { transparentBg: ${String(transparentBg)} },
});`;

  const updateParam = (key: string, value: unknown) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectPalette = (palId: string) => {
    const next = getPaletteById(palId);
    setPalette({ ...next, colors: [...next.colors] });
    if (next.background === 'transparent') {
      setTransparentBg(true);
    }
  };

  const handleColorChange = (idx: number, hex: string) => {
    setPalette((prev) => {
      const nextColors = [...prev.colors];
      nextColors[idx] = hex;
      return { ...prev, id: 'custom', name: 'Custom', colors: nextColors };
    });
  };

  return (
    <div className="space-y-14">
      {/* Page Header */}
      <header className="border-b border-[#111111] pb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <span className="font-mono-zine text-[11px] text-[#E63218]">
              {String(index + 1).padStart(2, '0')} / {gen.category} / &apos;{gen.id}&apos;
            </span>
            <h1 className="font-display mt-1.5 text-3xl font-bold uppercase sm:text-4xl">
              {gen.name}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono-zine text-xs text-[#64635E]">
              {gen.defaultSize.width} × {gen.defaultSize.height}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('/studio')}
              className="bg-[#111111] px-3.5 py-1.5 font-mono-zine text-[11px] text-[#F6F5F1] transition-colors hover:bg-[#E63218]"
            >
              Studio →
            </button>
          </div>
        </div>
      </header>

      {/* 01 // Interactive Sandbox */}
      <section className="space-y-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-mono-zine text-[11px] tracking-widest text-[#64635E] uppercase">
            01 — Live Sandbox
          </h2>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() =>
                setSeed(`${gen.id}-${Math.floor(Math.abs(Math.sin(seed.length + Object.keys(params).length + Date.now()) * 999))}`)
              }
              className="inline-flex items-center gap-1.5 font-mono-zine text-[11px] text-[#111111] hover:text-[#E63218]"
            >
              <Shuffle className="h-3 w-3" aria-hidden="true" />
              {seed}
            </button>
            <button
              type="button"
              onClick={() => {
                setParams({ ...gen.defaults });
                setPalette({ ...initialPalette, colors: [...initialPalette.colors] });
                setTransparentBg(firstPreset?.polish?.transparentBg ?? gen.defaultTransparentBg);
              }}
              className="inline-flex items-center gap-1 font-mono-zine text-[11px] text-[#64635E] hover:text-[#111111]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Live Stage */}
          <div className="space-y-4 lg:col-span-6">
            <div
              className={`flex aspect-[4/3] items-center justify-center p-6 ${
                isDark ? 'bg-[#111111]' : 'bg-white'
              }`}
            >
              <SvgSceneView scene={liveScene} label={gen.name} className="h-full w-full" />
            </div>

            <div className="flex items-center gap-4 border-b border-black/15 pb-2">
              {(['react', 'ts'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setCodeTab(t)}
                  className={`font-mono-zine text-[11px] uppercase ${
                    codeTab === t
                      ? 'font-semibold text-[#E63218]'
                      : 'text-[#64635E] hover:text-[#111111]'
                  }`}
                >
                  {t === 'react' ? 'React' : 'TypeScript'}
                </button>
              ))}
            </div>
            <CodeBlock
              compact
              code={codeTab === 'react' ? reactSnippet : tsSnippet}
              language={codeTab === 'react' ? 'tsx' : 'ts'}
              title={codeTab === 'react' ? 'blob-creator/react' : 'blob-creator'}
            />
          </div>

          {/* Live Controls: Color Theme + Swatches + Generator Params */}
          <div className="space-y-4 lg:col-span-6">
            {/* Color Theme & Custom Swatches */}
            <div className="space-y-3 border-b border-black/15 pb-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono-zine text-xs font-semibold text-[#111111]">
                    palette
                  </span>
                  <span className="ml-2 text-xs text-[#64635E]">Color Theme</span>
                </div>
                <select
                  aria-label="Color Theme"
                  value={curatedMatch ? curatedMatch.id : 'custom'}
                  onChange={(e) => {
                    if (e.target.value !== 'custom') handleSelectPalette(e.target.value);
                  }}
                  className="border-b border-black/30 bg-transparent py-1 font-mono-zine text-xs text-[#111111]"
                >
                  {!curatedMatch && <option value="custom">Custom</option>}
                  {CURATED_PALETTES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {palette.colors.slice(0, 4).map((hex, i) => (
                    <label
                      key={`swatch-${i}`}
                      title={`Edit color ${i + 1} (${hex})`}
                      className="relative h-6 w-6 cursor-pointer border border-black/20 transition-transform hover:scale-110"
                      style={{ backgroundColor: hex }}
                    >
                      <input
                        type="color"
                        aria-label={`Palette color ${i + 1}`}
                        value={hex}
                        onChange={(e) => handleColorChange(i, e.target.value)}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>
                  ))}
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={transparentBg}
                  onClick={() => setTransparentBg((v) => !v)}
                  className={`px-2.5 py-1 font-mono-zine text-[10.5px] font-medium transition-colors ${
                    transparentBg
                      ? 'bg-[#E63218] text-white'
                      : 'bg-black/10 text-[#64635E]'
                  }`}
                >
                  {transparentBg ? 'transparentBg: true' : 'transparentBg: false'}
                </button>
              </div>
            </div>

            {activeControls.map((ctrl, idx) => {
              const val = params[ctrl.key] ?? gen.defaults[ctrl.key];
              if (ctrl.type === 'select') {
                return (
                  <div key={`${ctrl.key}-${idx}`} className="flex items-center justify-between gap-4 border-b border-black/10 pb-3">
                    <div>
                      <span className="font-mono-zine text-xs font-semibold text-[#111111]">
                        {ctrl.key}
                      </span>
                      <span className="ml-2 text-xs text-[#64635E]">{ctrl.label}</span>
                    </div>
                    <select
                      aria-label={ctrl.label}
                      value={String(val)}
                      onChange={(e) => updateParam(ctrl.key, e.target.value)}
                      className="border-b border-black/30 bg-transparent py-1 font-mono-zine text-xs text-[#111111]"
                    >
                      {ctrl.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }
              if (ctrl.type === 'toggle') {
                const checked = Boolean(val);
                return (
                  <div key={`${ctrl.key}-${idx}`} className="flex items-center justify-between gap-4 border-b border-black/10 pb-3">
                    <div>
                      <span className="font-mono-zine text-xs font-semibold text-[#111111]">
                        {ctrl.key}
                      </span>
                      <span className="ml-2 text-xs text-[#64635E]">{ctrl.label}</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      onClick={() => updateParam(ctrl.key, !checked)}
                      className={`px-2.5 py-1 font-mono-zine text-[11px] font-medium transition-colors ${
                        checked
                          ? 'bg-[#E63218] text-white'
                          : 'bg-black/10 text-[#64635E]'
                      }`}
                    >
                      {checked ? 'true' : 'false'}
                    </button>
                  </div>
                );
              }
              const numVal = Number(val);
              return (
                <div key={`${ctrl.key}-${idx}`} className="space-y-1.5 border-b border-black/10 pb-3">
                  <div className="flex items-baseline justify-between text-xs">
                    <div>
                      <span className="font-mono-zine font-semibold text-[#111111]">
                        {ctrl.key}
                      </span>
                      <span className="ml-2 text-[#64635E]">{ctrl.label}</span>
                    </div>
                    <span className="font-mono-zine text-[#E63218]">
                      {numVal}
                      {ctrl.unit ?? ''}
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={ctrl.label}
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step}
                    value={numVal}
                    onChange={(e) => updateParam(ctrl.key, Number(e.target.value))}
                    className="studio-slider"
                    style={
                      {
                        '--control-value': numVal,
                        '--attr-min': ctrl.min,
                        '--attr-max': ctrl.max,
                      } as React.CSSProperties
                    }
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 02 // Visual Parameter Matrix — Every Parameter Demonstrated Side-by-Side */}
      <section className="space-y-8">
        <div className="flex items-baseline justify-between border-t border-[#111111] pt-4">
          <h2 className="font-mono-zine text-[11px] tracking-widest text-[#64635E] uppercase">
            02 — All Parameters ({gen.controls.length})
          </h2>
          <span className="font-mono-zine text-[11px] text-[#64635E]">
            Live visual comparison
          </span>
        </div>

        <div className="space-y-12">
          {gen.controls.map((ctrl, idx) => {
            const { params: baseP, conditionNote } = resolveBaseParamsForControl(
              gen,
              ctrl,
            );
            const samples = getControlSamples(ctrl);
            const sampleSeed = firstPreset?.seed ?? `${gen.id}-spec`;

            return (
              <div
                key={`matrix-${ctrl.key}-${idx}`}
                className="grid grid-cols-1 gap-6 border-b border-black/10 pb-10 lg:grid-cols-12"
              >
                {/* Left: Parameter Metadata */}
                <div className="space-y-1.5 lg:col-span-4">
                  <div className="flex items-baseline gap-2">
                    <code className="font-mono-zine text-sm font-semibold text-[#111111]">
                      {ctrl.key}
                    </code>
                    <span className="font-mono-zine text-[10px] text-[#E63218] uppercase">
                      {ctrl.type}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[#64635E]">{ctrl.label}</p>
                  <p className="font-mono-zine text-[11px] text-[#64635E]">
                    default: <span className="text-[#111111]">{JSON.stringify(gen.defaults[ctrl.key])}</span>
                  </p>
                  {ctrl.type === 'slider' && (
                    <p className="font-mono-zine text-[11px] text-[#64635E]">
                      range: {ctrl.min}–{ctrl.max} (step {ctrl.step})
                    </p>
                  )}
                  {conditionNote && (
                    <p className="font-mono-zine text-[10.5px] text-[#E63218]">
                      {conditionNote}
                    </p>
                  )}
                </div>

                {/* Right: Live SVG Comparison Strip */}
                <div
                  className={`grid gap-3 lg:col-span-8 ${
                    samples.length <= 2
                      ? 'grid-cols-2'
                      : samples.length === 3
                        ? 'grid-cols-3'
                        : 'grid-cols-2 sm:grid-cols-4'
                  }`}
                >
                  {samples.map((sample) => {
                    const sampleScene = renderElement({
                      generatorId: gen.id,
                      seed: sampleSeed,
                      palette,
                      params: { ...baseP, [ctrl.key]: sample.value },
                      width: 300,
                      height: 225,
                      polish: {
                        ...DEFAULT_POLISH,
                        ...firstPreset?.polish,
                        transparentBg,
                        grain: 0,
                        shadow: false,
                        motion: 'none',
                      },
                    });

                    const isDefault = gen.defaults[ctrl.key] === sample.value;
                    return (
                      <button
                        key={`${ctrl.key}-${sample.label}`}
                        type="button"
                        onClick={() =>
                          setParams((prev) => ({
                            ...prev,
                            ...baseP,
                            [ctrl.key]: sample.value,
                          }))
                        }
                        className="group flex flex-col text-left"
                      >
                        <div
                          className={`flex aspect-[4/3] w-full items-center justify-center overflow-hidden p-3 ${
                            isDark ? 'bg-[#111111]' : 'bg-white'
                          }`}
                        >
                          <SvgSceneView
                            scene={sampleScene}
                            decorative
                            className="h-full w-full transition-transform duration-200 group-hover:scale-[1.04]"
                          />
                        </div>
                        <div className="mt-1.5 flex items-baseline justify-between font-mono-zine text-[10.5px]">
                          <span
                            className={
                              isDefault
                                ? 'font-semibold text-[#E63218]'
                                : 'text-[#111111] group-hover:text-[#E63218]'
                            }
                          >
                            {sample.label}
                          </span>
                          {isDefault && (
                            <span className="text-[9.5px] text-[#64635E]">default</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 03 // Curated Presets */}
      <section className="space-y-6">
        <div className="flex items-baseline justify-between border-t border-[#111111] pt-4">
          <h2 className="font-mono-zine text-[11px] tracking-widest text-[#64635E] uppercase">
            03 — Presets ({gen.presets.length})
          </h2>
          <span className="font-mono-zine text-[11px] text-[#64635E]">
            Click to load in sandbox
          </span>
        </div>

        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
          {gen.presets.map((preset) => {
            const pal = getPaletteById(preset.paletteId);
            const pScene = renderElement({
              generatorId: gen.id,
              seed: preset.seed,
              palette: pal,
              params: preset.params,
              width: 280,
              height: 220,
              polish: {
                ...DEFAULT_POLISH,
                ...preset.polish,
                grain: 0,
                shadow: false,
                motion: 'none',
              },
            });
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setSeed(preset.seed);
                  setPalette({ ...pal, colors: [...pal.colors] });
                  setTransparentBg(preset.polish?.transparentBg ?? gen.defaultTransparentBg);
                  setParams({ ...gen.defaults, ...preset.params });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group flex flex-col text-left"
              >
                <div
                  className={`flex aspect-[4/3] w-full items-center justify-center overflow-hidden p-3 ${
                    pal.theme === 'dark' ? 'bg-[#111111]' : 'bg-white'
                  }`}
                >
                  <SvgSceneView scene={pScene} decorative className="h-full w-full" />
                </div>
                <span className="mt-2 text-xs font-semibold text-[#111111] group-hover:text-[#E63218]">
                  {preset.name}
                </span>
                <span className="font-mono-zine text-[10px] text-[#64635E]">
                  {preset.paletteId}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Prev / Next Design Type Pagination */}
      <nav
        aria-label="Design type pagination"
        className="flex items-center justify-between border-t border-black/15 pt-6"
      >
        {prevGen ? (
          <a
            href={`#/docs/types/${prevGen.id}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/docs/types/${prevGen.id}`);
            }}
            className="group inline-flex flex-col"
          >
            <span className="inline-flex items-center gap-1 font-mono-zine text-[10px] text-[#64635E] uppercase">
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              Previous
            </span>
            <span className="mt-1 text-sm font-semibold group-hover:text-[#E63218]">
              {prevGen.name}
            </span>
          </a>
        ) : (
          <div />
        )}

        {nextGen ? (
          <a
            href={`#/docs/types/${nextGen.id}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/docs/types/${nextGen.id}`);
            }}
            className="group inline-flex flex-col items-end text-right"
          >
            <span className="inline-flex items-center gap-1 font-mono-zine text-[10px] text-[#64635E] uppercase">
              Next
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </span>
            <span className="mt-1 text-sm font-semibold group-hover:text-[#E63218]">
              {nextGen.name}
            </span>
          </a>
        ) : (
          <div />
        )}
      </nav>
    </div>
  );
}

