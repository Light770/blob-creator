import { ArrowUpRight } from 'lucide-react';
import type { CreateElementOptions } from 'blob-creator';
import { ProceduralSvg } from 'blob-creator/react';
import { HeroSection } from '../components/HeroSection';

interface HomePageProps {
  onNavigate: (to: string) => void;
}

interface DestinationItem {
  to: string;
  num: string;
  title: string;
  meta: string;
  desc: string;
  artwork: CreateElementOptions;
  framed?: boolean;
}

const DESTINATIONS: readonly DestinationItem[] = [
  {
    to: '/docs/getting-started',
    num: '01',
    title: 'Documentation',
    meta: '6 chapters',
    desc: 'API, React, OKLCH, sets, CLI.',
    artwork: {
      type: 'rings',
      seed: 'home-docs-01',
      palette: 'minimal-ink',
      width: 360,
      height: 260,
      params: { style: 'ticks', rings: 7, accents: 5, strokeWidth: 1.5, fadeEdge: true },
      polish: { transparentBg: true },
    },
  },
  {
    to: '/generators',
    num: '02',
    title: 'Specimens',
    meta: '21 generators',
    desc: '9 categories, live schemas & presets.',
    framed: true,
    artwork: {
      type: 'opart',
      seed: 'home-specimens-02',
      palette: 'swiss-bauhaus',
      width: 360,
      height: 260,
      params: {
        style: 'riley',
        density: 26,
        warp: 0.64,
        frequency: 4.5,
        lineWeight: 0.46,
        phaseDrift: 0.3,
        waveProfile: 'pinch',
        orientation: 'vertical',
        duotone: true,
        frame: 'full',
      },
      bleed: 0.06,
      fit: 'cover',
      polish: { transparentBg: true },
    },
  },
  {
    to: '/demos',
    num: '03',
    title: 'Demo Pages',
    meta: '4 live sites',
    desc: 'Hover any graphic to inspect code.',
    artwork: {
      type: 'leaf',
      seed: 'home-demos-03',
      palette: 'warm-terracotta',
      width: 360,
      height: 260,
      params: {
        style: 'sprig',
        leafShape: 'eucalyptus',
        stems: 3,
        leaves: 6,
        arrangement: 'opposite',
        blossoms: 'flowers',
        curvature: 0.38,
        leafWidth: 0.48,
        veins: true,
        fillMode: 'gradient',
        rotation: 8,
        scale: 0.92,
      },
      polish: { transparentBg: true },
    },
  },
  {
    to: '/studio',
    num: '04',
    title: 'Studio',
    meta: 'Interactive',
    desc: 'Tweak, build sets, export SVG/TSX.',
    artwork: {
      type: 'blob',
      seed: 'home-studio-04',
      palette: 'swiss-bauhaus',
      width: 360,
      height: 260,
      params: { points: 7, variance: 0.28, layers: 3, fillMode: 'gradient', rotation: 18 },
      polish: { transparentBg: true },
    },
  },
];

const SPECS = [
  ['01', 'Zero Dependencies', 'ESM & CJS. Node, Bun, Deno, browser, edge.'],
  ['02', 'Deterministic PRNG', 'FNV-1a + Mulberry32. Byte-identical output.'],
  ['03', 'OKLCH Color Math', '14 curated palettes, harmonies, tonal ramps.'],
  ['04', 'Cohesive Sets', '1–20 harmonious sibling shapes from one seed.'],
  ['05', 'Pure SVG AST', 'No innerHTML. Direct React, CSS, & clip-path.'],
  ['06', 'npx Studio & CLI', 'Local visual studio and CI batch generation.'],
] as const;

export function HomePage({ onNavigate }: HomePageProps) {
  return (
    <div>
      <HeroSection />

      {/* 01 // Directory — Bold Swiss Specimen Plates */}
      <section className="mx-auto max-w-[1360px] px-6 py-24 sm:px-10">
        <div className="flex items-baseline justify-between border-t border-[#111111] pt-4">
          <span className="font-mono-zine text-[11px] tracking-widest text-[#64635E] uppercase">
            01 — Directory
          </span>
          <span className="font-mono-zine text-[11px] text-[#64635E]">04 Sections</span>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {DESTINATIONS.map((dest) => (
            <a
              key={dest.to}
              href={`#${dest.to}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(dest.to);
              }}
              className="group flex flex-col justify-between"
            >
              <div>
                {/* Living procedural specimen plate */}
                <div
                  className={`relative mb-5 flex h-48 w-full items-center justify-center overflow-hidden transition-colors ${
                    dest.framed ? 'bg-[#EFECE6]/90' : 'bg-transparent'
                  }`}
                >
                  <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.06]">
                    <ProceduralSvg {...dest.artwork} decorative className="h-full w-full" />
                  </div>
                </div>

                {/* Hairline rule & Swiss typography */}
                <div className="border-t border-black/15 pt-4 transition-colors group-hover:border-[#E63218]">
                  <div className="flex items-baseline justify-between font-mono-zine text-[11px]">
                    <span className="font-semibold text-[#E63218]">{dest.num}</span>
                    <span className="text-[#64635E]">{dest.meta}</span>
                  </div>
                  <h2 className="font-display mt-3 flex items-center justify-between text-2xl font-bold text-[#111111] transition-colors group-hover:text-[#E63218]">
                    <span>{dest.title}</span>
                    <ArrowUpRight
                      className="h-4 w-4 opacity-40 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#64635E]">{dest.desc}</p>
                </div>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* 02 // Architecture — Editorial Split with Isometric Specimen */}
      <section className="mx-auto max-w-[1360px] px-6 py-20 sm:px-10">
        <div className="flex items-baseline justify-between border-t border-[#111111] pt-4">
          <span className="font-mono-zine text-[11px] tracking-widest text-[#64635E] uppercase">
            02 — Architecture
          </span>
          <span className="font-mono-zine text-[11px] text-[#64635E]">Pure TypeScript</span>
        </div>

        <div className="mt-14 grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-x-10 gap-y-10 sm:grid-cols-2 lg:col-span-8">
            {SPECS.map(([num, title, desc]) => (
              <div key={num} className="space-y-2 border-t border-black/10 pt-4">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-zine text-[11px] font-semibold text-[#E63218]">
                    {num}
                  </span>
                  <h3 className="font-display text-base font-bold text-[#111111]">{title}</h3>
                </div>
                <p className="pl-7 text-xs leading-relaxed text-[#64635E]">{desc}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center lg:col-span-4">
            <ProceduralSvg
              type="isometric"
              seed="home-arch-iso-06"
              palette="swiss-bauhaus"
              width={420}
              height={380}
              params={{ layout: 'floating', blocks: 6, spacing: 0.24, style: 'solid' }}
              polish={{ transparentBg: true }}
              decorative
              className="h-72 w-full max-w-[360px]"
            />
          </div>
        </div>
      </section>

      {/* 03 // Studio Feature Strip — Airy Light Swiss Editorial Band */}
      <section className="relative overflow-hidden border-t border-[#111111] bg-[#EFECE6]/70">
        {/* Right-bleeding light editorial ribbon/bauhaus artwork fading smoothly into the paper */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-0 hidden w-[56%] opacity-90 lg:block"
        >
          <ProceduralSvg
            type="ribbon"
            seed="studio-cta-ribbon-07"
            palette="swiss-bauhaus"
            width={760}
            height={420}
            params={{ strands: 16, waves: 2, amplitude: 34, trailingEnds: false, fadeEdge: false }}
            bleed={{ top: 0.08, right: 0.14, bottom: 0.08, left: 0 }}
            fit="cover"
            polish={{ transparentBg: true, edgeFade: 'left' }}
            decorative
            className="h-full w-full"
          />
        </div>

        <div className="relative z-10 mx-auto max-w-[1360px] px-6 py-24 sm:px-10">
          <div className="max-w-xl">
            <span className="font-mono-zine text-[11px] tracking-widest text-[#E63218] uppercase">
              03 — Embedded Workbench
            </span>
            <h2 className="font-display mt-4 text-3xl font-bold text-[#111111] uppercase sm:text-5xl">
              Open the Studio.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#64635E]">
              21 generators, aspect ratios, 1–20 shape sets, and instant SVG, TSX, CSS, or ZIP
              export — right in your browser or locally via{' '}
              <code className="font-mono-zine text-[#111111]">npx blob-creator</code>.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => onNavigate('/studio')}
                className="bg-[#E63218] px-6 py-3 font-mono-zine text-xs font-medium text-white uppercase transition-colors hover:bg-[#111111]"
              >
                Launch Studio →
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/demos')}
                className="border border-[#111111]/25 bg-[#F6F5F1]/80 px-6 py-3 font-mono-zine text-xs font-medium text-[#111111] uppercase backdrop-blur-xs transition-colors hover:border-[#111111]"
              >
                Live Demos
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
