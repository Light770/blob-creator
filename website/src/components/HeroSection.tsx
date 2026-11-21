import { useCallback, useState } from 'react';
import { Check, Copy, Shuffle } from 'lucide-react';
import type { BleedConfig, GeneratorId } from 'blob-creator';
import { ProceduralSvg } from 'blob-creator/react';

interface ShowcaseDemo {
  id: string;
  num: string;
  label: string;
  type: GeneratorId;
  palette: string;
  params: Record<string, unknown>;
  bleed: BleedConfig;
  softLeftFade?: boolean;
}

const HERO_DEMOS: readonly ShowcaseDemo[] = [
  {
    id: 'truchet',
    num: '01',
    label: 'Truchet',
    type: 'bauhaus',
    palette: 'swiss-bauhaus',
    // Bleed ONLY off top/right/bottom viewport edges; left interior edge stays uncut with rounded trailing ends!
    params: { style: 'truchet', gridSize: 5, subdivide: 0.25, trailingEnds: true, tailLength: 0.35 },
    bleed: { top: 0.14, right: 0.18, bottom: 0.14, left: 0 },
  },
  {
    id: 'blob',
    num: '02',
    label: 'Blob',
    type: 'blob',
    palette: 'swiss-bauhaus',
    params: { layers: 3, fillMode: 'duotone', points: 7, strokeWidth: 4 },
    bleed: { top: 0.06, right: 0.18, bottom: 0.06, left: 0 },
  },
  {
    id: 'leaf',
    num: '03',
    label: 'Botanical',
    type: 'leaf',
    palette: 'editorial-paper',
    params: { style: 'fern', leaves: 12, curvature: 0.45, veins: true, fillMode: 'outline' },
    bleed: { top: 0.04, right: 0.12, bottom: 0.06, left: 0 },
  },
  {
    id: 'topo',
    num: '04',
    label: 'Topo',
    type: 'topo',
    palette: 'minimal-ink',
    params: { levels: 12, noiseScale: 2.8, style: 'accented', opacity: 0.55, fadeEdge: false },
    bleed: { top: 0.1, right: 0.12, bottom: 0.1, left: 0.04 },
    softLeftFade: true,
  },
  {
    id: 'opart',
    num: '05',
    label: 'Op-Art',
    type: 'opart',
    palette: 'minimal-ink',
    params: { style: 'riley', density: 18, warp: 0.62, frequency: 2.0, duotone: true, frame: 'full' },
    bleed: { top: 0.12, right: 0.14, bottom: 0.12, left: 0.04 },
    softLeftFade: true,
  },
];

const SEEDS = ['zurich-01', 'basel-42', 'dessau-19', 'ulm-07', 'geneva-88', 'bern-31'];

export function HeroSection() {
  const [demoIdx, setDemoIdx] = useState(0);
  const [seedIdx, setSeedIdx] = useState(0);
  const [copiedCmd, setCopiedCmd] = useState<'npm' | 'npx' | null>(null);

  const demo = HERO_DEMOS[demoIdx];
  const seed = SEEDS[seedIdx % SEEDS.length];

  const copyCommand = useCallback(async (kind: 'npm' | 'npx', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCmd(kind);
      window.setTimeout(() => setCopiedCmd(null), 1600);
    } catch {
      // ignore
    }
  }, []);

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-black/15"
    >
      {/*
        Directional print bleed:
        - Bleeds cleanly past the top, right, and bottom viewport edges.
        - On the interior left edge: Truchet/Blob/Botanical terminate naturally (left bleed = 0),
          while continuous fields (Topo/Op-Art) dissolve softly via CSS alpha mask.
      */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-full opacity-20 lg:w-[54%] lg:opacity-95"
        style={
          demo.softLeftFade
            ? {
                maskImage: 'linear-gradient(to right, transparent 0%, black 28%)',
                WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 28%)',
              }
            : undefined
        }
      >
        <ProceduralSvg
          type={demo.type}
          seed={seed}
          palette={demo.palette}
          width={960}
          height={800}
          params={demo.params}
          bleed={demo.bleed}
          fit="cover"
          polish={{ transparentBg: true }}
          decorative
          className="h-full w-full"
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1360px] px-6 py-24 sm:px-10 lg:py-32">
        <div className="max-w-xl">
          <p className="font-mono-zine text-[11px] tracking-widest text-[#E63218] uppercase">
            21 Generators · 0 Dependencies · OKLCH
          </p>

          <h1 className="font-display mt-5 text-5xl font-bold leading-[0.94] text-[#111111] uppercase sm:text-6xl xl:text-[72px]">
            Procedural
            <br />
            Vector
            <br />
            Specimens.
          </h1>

          <p className="mt-6 max-w-md text-base leading-relaxed text-[#64635E]">
            Deterministic SVG generation with print-style full bleed. Pure TypeScript,
            React subpath, and local Studio via{' '}
            <code className="text-xs text-[#111111]">npx</code>.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => copyCommand('npm', 'npm install blob-creator')}
              className="inline-flex items-center gap-3 bg-[#111111] px-5 py-3 font-mono-zine text-xs text-[#F6F5F1] transition-colors hover:bg-[#E63218]"
            >
              <span>npm install blob-creator</span>
              {copiedCmd === 'npm' ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => copyCommand('npx', 'npx blob-creator')}
              className="inline-flex items-center gap-3 border border-black/25 bg-[#F6F5F1]/80 px-5 py-3 font-mono-zine text-xs text-[#111111] backdrop-blur-xs transition-colors hover:border-[#111111] hover:bg-white"
            >
              <span>npx blob-creator</span>
              {copiedCmd === 'npx' ? (
                <Check className="h-3.5 w-3.5 text-[#E63218]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="mt-14 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-black/15 pt-5">
            {HERO_DEMOS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDemoIdx(idx)}
                className={`font-mono-zine text-[11px] transition-colors ${
                  idx === demoIdx
                    ? 'font-semibold text-[#E63218]'
                    : 'text-[#64635E] hover:text-[#111111]'
                }`}
              >
                {item.num} {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSeedIdx((s) => s + 1)}
              className="ml-auto inline-flex items-center gap-1.5 font-mono-zine text-[11px] font-medium text-[#111111] hover:text-[#E63218]"
            >
              <Shuffle className="h-3 w-3" aria-hidden="true" />
              <span>{seed}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
