import { useState } from 'react';
import { CodeBlock } from './CodeBlock';

type TabId = 'js' | 'react' | 'css' | 'cli';

const TABS: readonly { id: TabId; label: string; title: string; language: string; code: string }[] = [
  {
    id: 'js',
    label: 'JS / TypeScript',
    title: 'example.ts',
    language: 'ts',
    code: `import { createSvg, createSet } from 'blob-creator';

// 1. Generate a deterministic, minified SVG string
const svg = createSvg({
  type: 'bauhaus',
  seed: 'hero-01',
  palette: 'midnight-aurora',
  width: 1280,
  height: 720,
  params: { style: 'truchet', subdivide: 0.25, trailingEnds: true },
  polish: { transparentBg: true, grain: 0.02 },
});

// 2. Generate a cohesive family of 6 related shapes
const set = createSet({
  type: 'blob',
  seed: 'team-avatars',
  count: 6,
  cohesion: 'balanced',
  palette: 'sunset-coral',
});`,
  },
  {
    id: 'react',
    label: 'React',
    title: 'HeroAccent.tsx',
    language: 'tsx',
    code: `import { ProceduralSvg } from 'blob-creator/react';

export function HeroAccent() {
  return (
    <ProceduralSvg
      type="leaf"
      seed="eucalyptus-04"
      palette="botanical-sage"
      width={600}
      height={600}
      params={{ style: 'sprig', leaves: 7, veins: true }}
      polish={{ transparentBg: true }}
      className="h-auto w-full max-w-md"
    />
  );
}`,
  },
  {
    id: 'css',
    label: 'CSS & Clip-Path',
    title: 'styles.ts',
    language: 'ts',
    code: `import { createDataUri, createClipPath } from 'blob-creator';

// Compact UTF-8 CSS background-image data URI
const backgroundImage = createDataUri({
  type: 'pattern',
  seed: 'grid-01',
  palette: 'minimal-ink',
  params: { motif: 'crosses', tileSize: 28 },
});

// Responsive objectBoundingBox CSS clip-path for images & avatars
const mask = createClipPath({
  type: 'mask',
  seed: 'seal-01',
  params: { shape: 'scallop', lobes: 12 },
});
console.log(mask.snippet);`,
  },
  {
    id: 'cli',
    label: 'npx Studio & CLI',
    title: 'terminal',
    language: 'bash',
    code: `# Launch the interactive visual Studio locally (zero installs)
npx blob-creator
npx blob-creator studio --port 3030

# List all 21 generators and 14 curated palettes
npx blob-creator list

# Generate an SVG directly to disk in a build script or CI
npx blob-creator generate circuit \\
  --seed silicon-01 \\
  --palette cyber-mint \\
  --width 1200 --height 700 \\
  --param layout=radial \\
  --transparent \\
  --out ./public/hero-circuit.svg

# Generate a cohesive set of 6 matching blobs into a folder
npx blob-creator generate blob --seed avatars --set 6 --out ./public/blobs`,
  },
];

export function QuickStartSection() {
  const [active, setActive] = useState<TabId>('js');
  const current = TABS.find((t) => t.id === active) ?? TABS[0];

  return (
    <section id="quickstart" className="border-b border-zinc-200/80 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <span className="font-mono text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Quick Start
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            Works anywhere JavaScript runs
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">
            Import the zero-dependency core in Node, Bun, Deno, browsers, or edge workers —
            use the optional <code className="font-mono text-xs">blob-creator/react</code>{' '}
            subpath in React apps, or launch the visual Studio instantly with{' '}
            <code className="font-mono text-xs">npx blob-creator</code>.
          </p>
        </div>

        <div className="mt-7">
          <div
            role="tablist"
            aria-label="Quick start code examples"
            className="mb-3 inline-flex flex-wrap gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1"
          >
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active === tab.id}
                onClick={() => setActive(tab.id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active === tab.id
                    ? 'bg-white text-zinc-950 shadow-2xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <CodeBlock
            code={current.code}
            title={current.title}
            language={current.language}
          />
        </div>
      </div>
    </section>
  );
}

