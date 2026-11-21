import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Shuffle } from 'lucide-react';
import {
  CURATED_PALETTES,
  DEFAULT_POLISH,
  GENERATORS,
  getPaletteById,
  renderElement,
} from 'blob-creator';
import type { AnyElementGenerator, ElementCategory } from 'blob-creator';
import { SvgSceneView } from 'blob-creator/react';
import { CodeBlock } from '../components/CodeBlock';

const CATEGORIES: readonly { id: ElementCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All (21)' },
  { id: 'organic', label: 'Organic' },
  { id: 'atmosphere', label: 'Atmosphere' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'geometric', label: 'Geometric' },
  { id: 'dimensional', label: '3D / Iso' },
  { id: 'botanical', label: 'Botanical' },
  { id: 'tech', label: 'Tech' },
  { id: 'retro', label: 'Retro / Op' },
  { id: 'ui-utility', label: 'UI / Masks' },
];

interface GeneratorsPageProps {
  generatorId?: string;
  onNavigate: (to: string) => void;
}

function GeneratorDetailView({
  gen,
  index,
  onNavigate,
}: {
  gen: AnyElementGenerator;
  index: number;
  onNavigate: (to: string) => void;
}) {
  const [presetIdx, setPresetIdx] = useState(0);
  const [seedNonce, setSeedNonce] = useState(0);

  const activePreset = gen.presets[presetIdx] ?? gen.presets[0];
  const palette = getPaletteById(activePreset?.paletteId ?? 'saas-indigo');
  const seed =
    seedNonce === 0
      ? (activePreset?.seed ?? `${gen.id}-01`)
      : `${gen.id}-seed-${seedNonce}`;

  const scene = useMemo(
    () =>
      renderElement({
        generatorId: gen.id,
        seed,
        palette,
        params: activePreset?.params,
        width: gen.defaultSize.width,
        height: gen.defaultSize.height,
        polish: {
          ...DEFAULT_POLISH,
          ...activePreset?.polish,
          grain: 0,
          motion: 'none',
        },
      }),
    [gen, seed, palette, activePreset],
  );

  const reactCode = `import { ProceduralSvg } from 'blob-creator/react';

<ProceduralSvg
  type="${gen.id}"
  seed="${seed}"
  palette="${palette.id}"
  width={${gen.defaultSize.width}}
  height={${gen.defaultSize.height}}
  params={${JSON.stringify(activePreset?.params ?? gen.defaults)}}
  polish={{ transparentBg: ${String(activePreset?.polish?.transparentBg ?? gen.defaultTransparentBg)} }}
  className="h-auto w-full"
/>`;

  const jsCode = `import { createSvg } from 'blob-creator';

const svg = createSvg({
  type: '${gen.id}',
  seed: '${seed}',
  palette: '${palette.id}',
  width: ${gen.defaultSize.width},
  height: ${gen.defaultSize.height},
  params: ${JSON.stringify(activePreset?.params ?? gen.defaults)},
});`;

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-12 sm:px-10 lg:py-16">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/15 pb-6">
        <a
          href="#/generators"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/generators');
          }}
          className="inline-flex items-center gap-1.5 font-mono-zine text-xs text-[#64635E] transition-colors hover:text-[#111111]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All Specimens
        </a>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setSeedNonce((n) => n + 1)}
            className="inline-flex items-center gap-1.5 font-mono-zine text-xs text-[#111111] transition-colors hover:text-[#E63218]"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            Reroll
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/studio')}
            className="bg-[#111111] px-4 py-2 font-mono-zine text-xs text-[#F6F5F1] transition-colors hover:bg-[#E63218]"
          >
            Open in Studio →
          </button>
        </div>
      </div>

      {/* Header */}
      <div className="mt-10 flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <span className="font-mono-zine text-[11px] text-[#E63218]">
            {String(index + 1).padStart(2, '0')} / {gen.category} / &apos;{gen.id}&apos;
          </span>
          <h1 className="font-display mt-2 text-4xl font-bold uppercase sm:text-5xl">
            {gen.name}
          </h1>
        </div>
        <span className="font-mono-zine text-xs text-[#64635E]">
          {gen.defaultSize.width} × {gen.defaultSize.height}
        </span>
      </div>

      {/* Live Preview + Code */}
      <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div
            className={`flex aspect-[4/3] items-center justify-center p-8 ${
              palette.theme === 'dark' ? 'bg-[#111111]' : 'bg-white'
            }`}
          >
            <SvgSceneView scene={scene} label={`${gen.name} preview`} className="h-full w-full" />
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-black/15 pt-4">
            {gen.presets.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPresetIdx(idx);
                  setSeedNonce(0);
                }}
                className={`font-mono-zine text-[11px] transition-colors ${
                  idx === presetIdx
                    ? 'font-semibold text-[#E63218]'
                    : 'text-[#64635E] hover:text-[#111111]'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-7">
          <CodeBlock code={reactCode} title="React" language="tsx" compact />
          <CodeBlock code={jsCode} title="TypeScript" language="ts" compact />
        </div>
      </div>

      {/* Hairline Parameter Schema Table */}
      <div className="mt-16">
        <h2 className="font-mono-zine text-xs tracking-widest text-[#64635E] uppercase">
          Parameters ({gen.controls.length})
        </h2>
        <div className="mt-4 overflow-x-auto border-t border-[#111111]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/15 font-mono-zine text-[10px] text-[#64635E] uppercase">
              <tr>
                <th className="py-3 pr-4">Key</th>
                <th className="py-3 pr-4">Type</th>
                <th className="py-3 pr-4">Values</th>
                <th className="py-3">Default</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10">
              {gen.controls.map((ctrl, idx) => {
                const allowed =
                  ctrl.type === 'slider'
                    ? `${ctrl.min}–${ctrl.max} (${ctrl.step})`
                    : ctrl.type === 'toggle'
                      ? 'boolean'
                      : ctrl.options.map((o) => o.value).join(' | ');
                return (
                  <tr key={`${ctrl.key}-${idx}`}>
                    <td className="py-3 pr-4 font-mono-zine font-semibold text-[#111111]">
                      {ctrl.key}
                    </td>
                    <td className="py-3 pr-4 font-mono-zine text-[#64635E]">{ctrl.type}</td>
                    <td className="py-3 pr-4 font-mono-zine text-[#64635E]">{allowed}</td>
                    <td className="py-3 font-mono-zine text-[#E63218]">
                      {JSON.stringify(gen.defaults[ctrl.key])}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function GeneratorsPage({ generatorId, onNavigate }: GeneratorsPageProps) {
  const [category, setCategory] = useState<ElementCategory | 'all'>('all');
  const [paletteOverride, setPaletteOverride] = useState<string>('preset');
  const [seedNonce, setSeedNonce] = useState(0);

  if (generatorId) {
    const idx = GENERATORS.findIndex((g) => g.id === generatorId);
    if (idx !== -1) {
      return (
        <GeneratorDetailView
          gen={GENERATORS[idx]}
          index={idx}
          onNavigate={onNavigate}
        />
      );
    }
  }

  const filtered =
    category === 'all'
      ? GENERATORS
      : GENERATORS.filter((g) => g.category === category);

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-14 sm:px-10 lg:py-20">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#111111] pb-6">
        <div>
          <span className="font-mono-zine text-[11px] tracking-widest text-[#E63218] uppercase">
            09 Categories
          </span>
          <h1 className="font-display mt-2 text-4xl font-bold uppercase sm:text-5xl">
            Specimens
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <select
            aria-label="Preview Palette"
            value={paletteOverride}
            onChange={(e) => setPaletteOverride(e.target.value)}
            className="border-b border-black/30 bg-transparent py-1.5 font-mono-zine text-xs text-[#111111] focus:border-[#E63218]"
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
            className="inline-flex items-center gap-1.5 font-mono-zine text-xs font-medium text-[#111111] transition-colors hover:text-[#E63218]"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            Reroll
          </button>
        </div>
      </div>

      {/* Minimal Category Filter Bar */}
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`font-mono-zine text-xs transition-colors ${
              category === cat.id
                ? 'font-semibold text-[#E63218]'
                : 'text-[#64635E] hover:text-[#111111]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Open, Unboxed Specimen Grid with Generous Whitespace */}
      <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((gen) => {
          const globalIdx = GENERATORS.indexOf(gen);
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

          return (
            <a
              key={gen.id}
              href={`#/docs/types/${gen.id}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/docs/types/${gen.id}`);
              }}
              className="group flex flex-col"
            >
              <div
                className={`flex aspect-[4/3] w-full items-center justify-center overflow-hidden p-6 transition-opacity ${
                  palette.theme === 'dark' ? 'bg-[#111111]' : 'bg-white'
                }`}
              >
                <SvgSceneView
                  scene={scene}
                  decorative
                  className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>

              <div className="mt-3.5 flex items-baseline justify-between border-t border-black/15 pt-3 transition-colors group-hover:border-[#E63218]">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-zine text-[10.5px] text-[#E63218]">
                    {String(globalIdx + 1).padStart(2, '0')}
                  </span>
                  <h2 className="font-display text-sm font-semibold text-[#111111] group-hover:text-[#E63218]">
                    {gen.name}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 font-mono-zine text-[10.5px] text-[#64635E]">
                  {gen.id}
                  <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                </span>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
