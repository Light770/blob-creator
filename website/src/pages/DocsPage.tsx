import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy } from 'lucide-react';
import {
  CURATED_PALETTES,
  GENERATORS,
  createRng,
  createSet,
  generateHarmony,
} from 'blob-creator';
import type { ElementCategory, HarmonyMode, SetCohesion } from 'blob-creator';
import { SvgSceneView } from 'blob-creator/react';
import { CodeBlock } from '../components/CodeBlock';
import { GeneratorTypeDoc } from '../components/GeneratorTypeDoc';

export type DocChapterId =
  | 'getting-started'
  | 'api'
  | 'react'
  | 'colors'
  | 'sets'
  | 'cli';

interface DocChapter {
  id: DocChapterId;
  num: string;
  title: string;
  summary: string;
}

const CHAPTERS: readonly DocChapter[] = [
  { id: 'getting-started', num: '01', title: 'Getting Started', summary: 'Install, seed, render.' },
  { id: 'api', num: '02', title: 'Core API & AST', summary: 'Helpers, exporters, polish, motion.' },
  { id: 'react', num: '03', title: 'React Subpath', summary: 'SSR-safe direct AST components.' },
  { id: 'colors', num: '04', title: 'OKLCH Colors', summary: '14 palettes & harmony math.' },
  { id: 'sets', num: '05', title: 'Cohesive Sets', summary: '1–20 matching sibling shapes.' },
  { id: 'cli', num: '06', title: 'CLI & npx Studio', summary: 'Local workbench & CI scripts.' },
];

interface DocsPageProps {
  chapterId: string;
  onNavigate: (to: string) => void;
}

function GettingStartedChapter() {
  return (
    <div className="space-y-12">
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Install</h2>
        <CodeBlock
          language="bash"
          title="Terminal"
          code={`npm install blob-creator
npx blob-creator`}
        />
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Basic Usage</h2>
        <CodeBlock
          title="example.ts"
          code={`import { createSvg } from 'blob-creator';

const svg = createSvg({
  type: 'bauhaus',
  seed: 'hero-01',
  palette: 'swiss-bauhaus',
  width: 1280,
  height: 720,
  params: { style: 'truchet', subdivide: 0.25, trailingEnds: true },
  polish: { transparentBg: true, grain: 0.02 },
});`}
        />
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Entrypoints</h2>
        <div className="overflow-x-auto border-t border-[#111111]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/15 font-mono-zine text-[10px] text-[#64635E] uppercase">
              <tr>
                <th className="py-3 pr-4">Import</th>
                <th className="py-3 pr-4">Deps</th>
                <th className="py-3">Scope</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10">
              <tr>
                <td className="py-3 pr-4 font-mono-zine font-semibold text-[#E63218]">blob-creator</td>
                <td className="py-3 pr-4 font-mono-zine text-[#64635E]">0</td>
                <td className="py-3 text-[#64635E]">21 generators, AST, OKLCH, exporters, sets</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-mono-zine font-semibold text-[#E63218]">blob-creator/react</td>
                <td className="py-3 pr-4 font-mono-zine text-[#64635E]">react &gt;= 18</td>
                <td className="py-3 text-[#64635E]">&lt;ProceduralSvg /&gt;, &lt;SvgSceneView /&gt;</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-mono-zine font-semibold text-[#E63218]">npx blob-creator</td>
                <td className="py-3 pr-4 font-mono-zine text-[#64635E]">Node &gt;= 18</td>
                <td className="py-3 text-[#64635E]">Local Studio server &amp; SVG CLI</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function ApiChapter() {
  return (
    <div className="space-y-12">
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Options</h2>
        <CodeBlock
          title="CreateElementOptions"
          code={`interface CreateElementOptions {
  type: GeneratorId;
  seed?: string;                    // Default: 'blob-01'
  palette?: string | Palette;       // Palette ID or custom Palette
  params?: Record<string, unknown>; // Auto-clamped against schema
  width?: number;                   // 64..4096
  height?: number;                  // 64..4096
  bleed?: boolean | number;         // Print-style trim bleed (true = 0.14, or 0..0.35)
  fit?: 'contain' | 'cover' | 'stretch'; // 'cover' -> preserveAspectRatio="xMidYMid slice"
  polish?: Partial<PolishOptions>;  // grain, shadow, transparentBg, motion
}`}
        />
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Print Bleed &amp; Edge-to-Edge Responsive Crop</h2>
        <p className="text-sm text-[#64635E]">
          Like print bleed beyond a trim edge: combine{' '}
          <code className="text-xs text-[#111111]">bleed</code> with{' '}
          <code className="text-xs text-[#111111]">fit=&quot;cover&quot;</code> and{' '}
          <code className="text-xs text-[#111111]">transparentBg: true</code> so graphics extend
          past viewport edges at any screen ratio without showing borders or squishing.
        </p>
        <CodeBlock
          title="full-bleed.tsx"
          language="tsx"
          code={`<section className="relative overflow-hidden min-h-[70vh]">
  <ProceduralSvg
    type="bauhaus"
    seed="zurich-01"
    palette="swiss-bauhaus"
    params={{ style: 'truchet', gridSize: 6 }}
    bleed={0.14}
    fit="cover"
    polish={{ transparentBg: true }}
    decorative
    className="pointer-events-none absolute inset-0 h-full w-full"
  />
</section>`}
        />
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Exporters</h2>
        <CodeBlock
          title="exporters.ts"
          code={`import { createSvg, createDataUri, createClipPath, createScene, exportReactComponent } from 'blob-creator';

const svg  = createSvg({ type: 'topo', seed: 'ridge-04', width: 1200, height: 800 });
const bg   = createDataUri({ type: 'pattern', seed: 'grid-01', palette: 'minimal-ink' });
const clip = createClipPath({ type: 'mask', seed: 'seal-01', params: { shape: 'scallop' } });
const tsx  = exportReactComponent(createScene({ type: 'isometric', seed: 'iso-05' }));`}
        />
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Polish &amp; Motion</h2>
        <div className="overflow-x-auto border-t border-[#111111]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/15 font-mono-zine text-[10px] text-[#64635E] uppercase">
              <tr>
                <th className="py-3 pr-4">Option</th>
                <th className="py-3 pr-4">Values</th>
                <th className="py-3">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10">
              <tr>
                <td className="py-3 pr-4 font-mono-zine font-semibold">transparentBg</td>
                <td className="py-3 pr-4 font-mono-zine text-[#E63218]">boolean</td>
                <td className="py-3 text-[#64635E]">Omits background rect; grain uses SourceAlpha.</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-mono-zine font-semibold">grain</td>
                <td className="py-3 pr-4 font-mono-zine text-[#E63218]">0 .. 0.09</td>
                <td className="py-3 text-[#64635E]">Subtle fractal noise to prevent banding.</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-mono-zine font-semibold">shadow</td>
                <td className="py-3 pr-4 font-mono-zine text-[#E63218]">boolean</td>
                <td className="py-3 text-[#64635E]">Expanded-bounds soft drop shadow.</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-mono-zine font-semibold">motion</td>
                <td className="py-3 pr-4 font-mono-zine text-[#E63218]">none | float | breathe | spin | drift</td>
                <td className="py-3 text-[#64635E]">Scoped CSS @keyframes + reduced-motion guard.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function ReactChapter() {
  return (
    <div className="space-y-12">
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold">&lt;ProceduralSvg /&gt;</h2>
        <p className="text-sm text-[#64635E]">
          Direct AST rendering. Zero <code className="text-xs text-[#111111]">dangerouslySetInnerHTML</code>. SSR-safe.
        </p>
        <CodeBlock
          title="Hero.tsx"
          language="tsx"
          code={`import { ProceduralSvg } from 'blob-creator/react';

export function Hero() {
  return (
    <ProceduralSvg
      type="circuit"
      seed="edge-hub-01"
      palette="cyber-mint"
      width={1200}
      height={600}
      params={{ layout: 'radial', traces: 22 }}
      polish={{ transparentBg: true }}
      decorative
      className="h-auto w-full"
    />
  );
}`}
        />
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold">&lt;SvgSceneView /&gt;</h2>
        <CodeBlock
          title="SetGrid.tsx"
          language="tsx"
          code={`import { createSet } from 'blob-creator';
import { SvgSceneView } from 'blob-creator/react';

const items = createSet({ type: 'blob', seed: 'team', count: 6 });

items.map((item) => <SvgSceneView key={item.seed} scene={item.scene} />);`}
        />
      </section>
    </div>
  );
}

function ColorsChapter() {
  const [harmonySeed, setHarmonySeed] = useState('zurich-01');
  const [mode, setMode] = useState<HarmonyMode>('analogous');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const generatedPalette = useMemo(
    () => generateHarmony(createRng(harmonySeed || 'zurich-01'), mode, theme),
    [harmonySeed, mode, theme],
  );

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1400);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-14">
      <section className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="font-display text-lg font-semibold">generateHarmony()</h2>
          <div className="flex flex-wrap items-center gap-4">
            <input
              type="text"
              aria-label="Harmony seed"
              value={harmonySeed}
              onChange={(e) => setHarmonySeed(e.target.value)}
              className="w-28 border-b border-black/30 bg-transparent py-1 font-mono-zine text-xs focus:border-[#E63218]"
            />
            <select
              aria-label="Harmony mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as HarmonyMode)}
              className="border-b border-black/30 bg-transparent py-1 font-mono-zine text-xs"
            >
              <option value="analogous">analogous</option>
              <option value="complementary">complementary</option>
              <option value="split">split</option>
              <option value="triadic">triadic</option>
              <option value="monochrome">monochrome</option>
            </select>
            <select
              aria-label="Theme"
              value={theme}
              onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
              className="border-b border-black/30 bg-transparent py-1 font-mono-zine text-xs"
            >
              <option value="light">light</option>
              <option value="dark">dark</option>
            </select>
          </div>
        </div>

        <div className="flex h-14 overflow-hidden">
          {generatedPalette.colors.map((hex, i) => (
            <div
              key={`harm-${i}`}
              className="flex flex-1 items-end justify-center pb-2 font-mono-zine text-[10px] text-white"
              style={{ backgroundColor: hex }}
            >
              {hex}
            </div>
          ))}
        </div>

        <CodeBlock
          compact
          title="harmony.ts"
          code={`import { createRng, generateHarmony, createSvg } from 'blob-creator';

const palette = generateHarmony(createRng('${harmonySeed || 'zurich-01'}'), '${mode}', '${theme}');
const svg = createSvg({ type: 'blob', seed: 'brand-01', palette });`}
        />
      </section>

      <section className="space-y-5">
        <h2 className="font-display text-lg font-semibold">14 Curated Palettes</h2>
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
          {CURATED_PALETTES.map((pal) => {
            const isClear = pal.background === 'transparent';
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => copyId(pal.id)}
                className="group flex flex-col gap-2 text-left"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111111]">{pal.name}</span>
                  <span className="inline-flex items-center gap-1 font-mono-zine text-[10.5px] text-[#64635E] group-hover:text-[#E63218]">
                    {copiedId === pal.id ? (
                      <>
                        <Check className="h-3 w-3 text-[#E63218]" aria-hidden="true" />
                        copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-2.5 w-2.5 opacity-60" aria-hidden="true" />
                        {pal.id}
                      </>
                    )}
                  </span>
                </div>
                <div className="flex h-7 w-full overflow-hidden">
                  <span
                    className={`w-7 shrink-0 ${isClear ? 'checker-bg' : ''}`}
                    style={isClear ? undefined : { backgroundColor: pal.background }}
                  />
                  {pal.colors.slice(0, 4).map((hex, i) => (
                    <span key={`${pal.id}-${i}`} className="flex-1" style={{ backgroundColor: hex }} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function SetsChapter() {
  const [cohesion, setCohesion] = useState<SetCohesion>('balanced');

  const demoSet = useMemo(
    () =>
      createSet({
        type: 'blob',
        seed: 'docs-family-01',
        count: 6,
        cohesion,
        palette: 'swiss-bauhaus',
        width: 240,
        height: 240,
        polish: { transparentBg: true },
      }),
    [cohesion],
  );

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="font-display text-lg font-semibold">Cohesion Modes</h2>
        <div className="flex items-center gap-5">
          {(['tight', 'balanced', 'playful'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setCohesion(m)}
              className={`font-mono-zine text-xs capitalize transition-colors ${
                cohesion === m
                  ? 'font-semibold text-[#E63218]'
                  : 'text-[#64635E] hover:text-[#111111]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-6">
        {demoSet.map((item) => (
          <div key={item.seed} className="flex flex-col items-center bg-white p-3">
            <div className="h-24 w-24">
              <SvgSceneView scene={item.scene} decorative className="h-full w-full" />
            </div>
            <span className="mt-2 font-mono-zine text-[10px] text-[#64635E]">#{item.label}</span>
          </div>
        ))}
      </div>

      <CodeBlock
        title="sets.ts"
        code={`import { createSet, exportSetReactModule } from 'blob-creator';

const items = createSet({
  type: 'blob',
  seed: 'team-avatars',
  count: 6,
  cohesion: '${cohesion}',
  palette: 'swiss-bauhaus',
});

const tsxModule = exportSetReactModule(items, { baseName: 'TeamBlob' });`}
      />
    </div>
  );
}

function CliChapter() {
  return (
    <div className="space-y-12">
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Local Studio</h2>
        <CodeBlock
          language="bash"
          title="Terminal"
          code={`npx blob-creator
npx blob-creator studio --port 3030 --no-open`}
        />
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Batch &amp; CI Generation</h2>
        <CodeBlock
          language="bash"
          title="CLI"
          code={`npx blob-creator list

npx blob-creator generate bauhaus \\
  --seed banner-01 \\
  --palette swiss-bauhaus \\
  --width 1280 --height 720 \\
  --param style=truchet \\
  --param trailingEnds=true \\
  --transparent \\
  --out ./public/hero.svg

npx blob-creator generate blob --seed avatars --set 8 --out ./public/avatars`}
        />
      </section>
    </div>
  );
}

const CATEGORY_LABELS: readonly { id: ElementCategory; label: string }[] = [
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

export function DocsPage({ chapterId, onNavigate }: DocsPageProps) {
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const isTypePage = chapterId.startsWith('types/');
  const activeTypeId = isTypePage ? chapterId.replace(/^types\//, '') : null;
  const activeGenerator = activeTypeId
    ? (GENERATORS.find((g) => g.id === activeTypeId) ?? GENERATORS[0])
    : null;

  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [chapterId]);

  const activeIdx = Math.max(
    0,
    CHAPTERS.findIndex((c) => c.id === chapterId),
  );
  const current = CHAPTERS[activeIdx];
  const prev = activeIdx > 0 ? CHAPTERS[activeIdx - 1] : null;
  const next = activeIdx < CHAPTERS.length - 1 ? CHAPTERS[activeIdx + 1] : null;

  return (
    <div className="mx-auto max-w-[1360px] lg:h-[calc(100vh-56px)] lg:overflow-hidden">
      <div className="grid grid-cols-1 lg:h-full lg:grid-cols-12">
        {/* Independent-Scroll Swiss Sidebar */}
        <aside className="border-b border-black/15 px-6 py-8 sm:px-10 lg:col-span-3 lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:border-r lg:border-b-0 lg:py-10 lg:pr-6">
          <div className="space-y-8">
            <div>
              <span className="font-mono-zine text-[10.5px] tracking-widest text-[#64635E] uppercase">
                Manual
              </span>
              <nav aria-label="Documentation chapters" className="mt-4 space-y-2">
                {CHAPTERS.map((ch) => {
                  const active = !isTypePage && ch.id === current.id;
                  return (
                    <a
                      key={ch.id}
                      href={`#/docs/${ch.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/docs/${ch.id}`);
                      }}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-baseline gap-3 py-0.5 text-sm transition-colors ${
                        active
                          ? 'font-semibold text-[#111111]'
                          : 'text-[#64635E] hover:text-[#111111]'
                      }`}
                    >
                      <span
                        className={`font-mono-zine text-[11px] ${
                          active ? 'text-[#E63218]' : 'opacity-50'
                        }`}
                      >
                        {ch.num}
                      </span>
                      <span>{ch.title}</span>
                    </a>
                  );
                })}
              </nav>
            </div>

            {/* Dedicated Design Types Section (All 21 Pages Grouped by Category) */}
            <div className="border-t border-black/15 pt-6">
              <span className="font-mono-zine text-[10.5px] tracking-widest text-[#64635E] uppercase">
                Design Types (21)
              </span>
              <nav aria-label="Design type pages" className="mt-4 space-y-4 pb-6">
                {CATEGORY_LABELS.map((cat) => {
                  const items = GENERATORS.filter((g) => g.category === cat.id);
                  if (items.length === 0) return null;
                  return (
                    <div key={cat.id}>
                      <span className="font-mono-zine text-[10px] tracking-wider text-[#64635E]/80 uppercase">
                        {cat.label}
                      </span>
                      <ul className="mt-1.5 space-y-1">
                        {items.map((g) => {
                          const active = activeGenerator?.id === g.id;
                          return (
                            <li key={g.id}>
                              <a
                                href={`#/docs/types/${g.id}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  onNavigate(`/docs/types/${g.id}`);
                                }}
                                aria-current={active ? 'page' : undefined}
                                className={`flex items-baseline justify-between py-0.5 text-xs transition-colors ${
                                  active
                                    ? 'font-semibold text-[#E63218]'
                                    : 'text-[#64635E] hover:text-[#111111]'
                                }`}
                              >
                                <span>{g.name}</span>
                                <span className="font-mono-zine text-[10px] opacity-60">
                                  {g.controls.length}
                                </span>
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </nav>
            </div>
          </div>
        </aside>

        {/* Independent-Scroll Main Content Pane */}
        <div
          ref={mainScrollRef}
          className="min-w-0 px-6 py-10 sm:px-10 lg:col-span-9 lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:px-12 lg:py-12"
        >
          <article>
            {activeGenerator ? (
              <GeneratorTypeDoc gen={activeGenerator} onNavigate={onNavigate} />
            ) : (
              <div className="lg:max-w-3xl">
                <header className="border-b border-[#111111] pb-6">
                  <span className="font-mono-zine text-[11px] text-[#E63218]">
                    Chapter {current.num}
                  </span>
                  <h1 className="font-display mt-2 text-3xl font-bold uppercase sm:text-4xl">
                    {current.title}
                  </h1>
                  <p className="mt-2 text-sm text-[#64635E]">{current.summary}</p>
                </header>

                <div className="py-10">
                  {current.id === 'getting-started' && <GettingStartedChapter />}
                  {current.id === 'api' && <ApiChapter />}
                  {current.id === 'react' && <ReactChapter />}
                  {current.id === 'colors' && <ColorsChapter />}
                  {current.id === 'sets' && <SetsChapter />}
                  {current.id === 'cli' && <CliChapter />}
                </div>

                <nav
                  aria-label="Chapter pagination"
                  className="mt-10 flex items-center justify-between border-t border-black/15 pt-6"
                >
                  {prev ? (
                    <a
                      href={`#/docs/${prev.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/docs/${prev.id}`);
                      }}
                      className="group inline-flex flex-col"
                    >
                      <span className="inline-flex items-center gap-1 font-mono-zine text-[10px] text-[#64635E] uppercase">
                        <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                        Previous
                      </span>
                      <span className="mt-1 text-sm font-semibold group-hover:text-[#E63218]">
                        {prev.title}
                      </span>
                    </a>
                  ) : (
                    <div />
                  )}

                  {next ? (
                    <a
                      href={`#/docs/${next.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/docs/${next.id}`);
                      }}
                      className="group inline-flex flex-col items-end text-right"
                    >
                      <span className="inline-flex items-center gap-1 font-mono-zine text-[10px] text-[#64635E] uppercase">
                        Next
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <span className="mt-1 text-sm font-semibold group-hover:text-[#E63218]">
                        {next.title}
                      </span>
                    </a>
                  ) : (
                    <a
                      href="#/docs/types/blob"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('/docs/types/blob');
                      }}
                      className="group inline-flex flex-col items-end text-right"
                    >
                      <span className="inline-flex items-center gap-1 font-mono-zine text-[10px] text-[#E63218] uppercase">
                        Design Types
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <span className="mt-1 text-sm font-semibold group-hover:text-[#E63218]">
                        Organic Blobs (01/21)
                      </span>
                    </a>
                  )}
                </nav>
              </div>
            )}
          </article>

          <footer className="mt-16 flex items-center justify-between border-t border-black/10 pt-6 font-mono-zine text-[11px] text-[#64635E]">
            <span>© 2026 Elie Annestay</span>
            <span>MIT License</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
