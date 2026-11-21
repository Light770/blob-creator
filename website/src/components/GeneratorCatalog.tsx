import { useMemo, useState } from 'react';
import { Shuffle, X } from 'lucide-react';
import {
  CURATED_PALETTES,
  DEFAULT_POLISH,
  GENERATORS,
  getPaletteById,
  renderElement,
} from 'blob-creator';
import type { AnyElementGenerator, ElementCategory } from 'blob-creator';
import { SvgSceneView } from 'blob-creator/react';
import { CodeBlock } from './CodeBlock';

const CATEGORIES: readonly { id: ElementCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All (21)' },
  { id: 'organic', label: 'Organic & Fluid' },
  { id: 'atmosphere', label: 'Atmosphere & Glow' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'geometric', label: 'Geometric & Swiss' },
  { id: 'dimensional', label: '3D & Dimensional' },
  { id: 'botanical', label: 'Botanical & Nature' },
  { id: 'tech', label: 'Tech & Circuits' },
  { id: 'retro', label: 'Retro & Optical' },
  { id: 'ui-utility', label: 'UI Utility & Masks' },
];

export function GeneratorCatalog() {
  const [category, setCategory] = useState<ElementCategory | 'all'>('all');
  const [paletteOverride, setPaletteOverride] = useState<string>('preset');
  const [seedNonce, setSeedNonce] = useState(0);
  const [selectedId, setSelectedId] = useState<string>('bauhaus');

  const filtered = useMemo(
    () =>
      category === 'all'
        ? GENERATORS
        : GENERATORS.filter((g) => g.category === category),
    [category],
  );

  const selectedGen: AnyElementGenerator =
    GENERATORS.find((g) => g.id === selectedId) ?? GENERATORS[0];

  const getCardRender = (gen: AnyElementGenerator) => {
    const preset = gen.presets[0];
    const palId =
      paletteOverride === 'preset'
        ? (preset?.paletteId ?? 'saas-indigo')
        : paletteOverride;
    const palette = getPaletteById(palId);
    const seed =
      seedNonce === 0
        ? (preset?.seed ?? `${gen.id}-01`)
        : `${gen.id}-v${seedNonce}`;
    const scene = renderElement({
      generatorId: gen.id,
      seed,
      palette,
      params: preset?.params,
      width: 480,
      height: 360,
      polish: {
        ...DEFAULT_POLISH,
        ...preset?.polish,
        grain: 0,
        shadow: false,
        motion: 'none',
      },
    });
    return { scene, palette, seed, preset };
  };

  const selectedRender = getCardRender(selectedGen);
  const selectedJsCode = `import { createSvg } from 'blob-creator';

const svg = createSvg({
  type: '${selectedGen.id}',
  seed: '${selectedRender.seed}',
  palette: '${selectedRender.palette.id}',
  width: ${selectedGen.defaultSize.width},
  height: ${selectedGen.defaultSize.height},
  params: ${JSON.stringify(selectedRender.preset?.params ?? selectedGen.defaults)},
});`;

  const selectedCliCode = `npx blob-creator generate ${selectedGen.id} --seed ${selectedRender.seed} --palette ${selectedRender.palette.id} --out ${selectedGen.id}.svg`;

  return (
    <section
      id="generators"
      className="border-b border-zinc-200/80 bg-zinc-50/50 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Interactive Catalog
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              21 procedural generators across 9 categories
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Every card below is rendered live in your browser from{' '}
              <code className="font-mono text-xs">src/core</code>. Click any generator
              to inspect its schema controls and copy ready-to-use code.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="docs-palette-select" className="sr-only">
              Preview Palette
            </label>
            <select
              id="docs-palette-select"
              value={paletteOverride}
              onChange={(e) => setPaletteOverride(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 shadow-2xs"
            >
              <option value="preset">Preset Palettes</option>
              {CURATED_PALETTES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setSeedNonce((n) => n + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-2xs transition-colors hover:border-zinc-400"
            >
              <Shuffle className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
              Shuffle All
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-6 flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                category === cat.id
                  ? 'bg-zinc-950 text-white shadow-2xs'
                  : 'border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Live Inspector for Selected Generator */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50/80 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-indigo-600">
                type: &apos;{selectedGen.id}&apos;
              </span>
              <span className="text-zinc-300">•</span>
              <span className="text-sm font-semibold text-zinc-950">
                {selectedGen.name}
              </span>
              <span className="rounded-full bg-zinc-200/70 px-2 py-0.5 text-[10px] font-medium text-zinc-700 uppercase">
                {selectedGen.category}
              </span>
            </div>
            <span className="hidden font-mono text-[11px] text-zinc-500 sm:inline">
              Default {selectedGen.defaultSize.width}×{selectedGen.defaultSize.height}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12">
            <div className="flex flex-col gap-3 lg:col-span-5">
              <div
                className={`flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-zinc-200 p-4 ${
                  selectedRender.palette.theme === 'dark' ? 'bg-zinc-950' : 'checker-bg'
                }`}
              >
                <SvgSceneView
                  scene={selectedRender.scene}
                  label={`${selectedGen.name} live preview`}
                  className="h-full w-full"
                />
              </div>
              <p className="text-xs leading-relaxed text-zinc-600">
                {selectedGen.description}
              </p>
            </div>

            <div className="flex flex-col gap-4 lg:col-span-7">
              <CodeBlock code={selectedJsCode} title="TypeScript / ESM" compact />
              <CodeBlock code={selectedCliCode} title="CLI One-Liner" language="bash" compact />

              <div>
                <h3 className="mb-2 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                  Parameters ({selectedGen.controls.length} controls)
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set(selectedGen.controls.map((c) => c.key))).map(
                    (key) => {
                      const ctrl = selectedGen.controls.find((c) => c.key === key)!;
                      const range =
                        ctrl.type === 'slider'
                          ? `${ctrl.min}..${ctrl.max}`
                          : ctrl.type === 'toggle'
                            ? 'boolean'
                            : ctrl.options.map((o) => o.value).join(' | ');
                      return (
                        <span
                          key={key}
                          className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-[11px] text-zinc-700"
                        >
                          <strong className="font-semibold text-zinc-950">{key}</strong>
                          <span className="text-zinc-400">:</span>
                          <span className="text-zinc-500">{range}</span>
                        </span>
                      );
                    },
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live 21-Generator Grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((gen) => {
            const { scene, palette } = getCardRender(gen);
            const active = gen.id === selectedGen.id;
            return (
              <button
                key={gen.id}
                type="button"
                onClick={() => setSelectedId(gen.id)}
                className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-all ${
                  active
                    ? 'border-indigo-600 bg-white ring-2 ring-indigo-600/20'
                    : 'border-zinc-200 bg-white hover:border-zinc-400 hover:shadow-sm'
                }`}
              >
                <div
                  className={`flex aspect-[4/3] w-full items-center justify-center overflow-hidden p-3 ${
                    palette.theme === 'dark' ? 'bg-zinc-950' : 'checker-bg'
                  }`}
                >
                  <SvgSceneView
                    scene={scene}
                    decorative
                    className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between border-t border-zinc-100 p-3.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-zinc-950">
                        {gen.name}
                      </span>
                      <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10.5px] font-medium text-indigo-700">
                        {gen.id}
                      </code>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                      {gen.description}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-400">
                    <span>{gen.controls.length} controls</span>
                    <span>{gen.presets.length} presets</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="mt-8 flex items-center justify-center gap-2 text-sm text-zinc-500">
            <X className="h-4 w-4" aria-hidden="true" />
            <span>No generators in this category.</span>
          </div>
        )}
      </div>
    </section>
  );
}

