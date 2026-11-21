import { ProceduralSvg } from 'blob-creator/react';
import type { GraphicSpec } from '../components/CodeModal';
import { InspectableGraphic } from '../components/InspectableGraphic';

interface DemoProps {
  onInspect: (spec: GraphicSpec) => void;
}

const PRODUCTS = [
  { num: '01', name: 'Cedar & Vetiver Oil', volume: '50 mL · Cold-Pressed', price: '€78', seed: 'sol-oil-01', palette: 'botanical-sage' },
  { num: '02', name: 'Hinoki Hand Balm', volume: '75 mL · Matte Aluminum', price: '€42', seed: 'sol-balm-02', palette: 'warm-terracotta' },
  { num: '03', name: 'Neroli Hydrosol Mist', volume: '100 mL · Grasse Distillate', price: '€54', seed: 'sol-mist-03', palette: 'editorial-paper' },
  { num: '04', name: 'Wild Cypress Cleanser', volume: '200 mL · Violet Glass', price: '€48', seed: 'sol-wash-04', palette: 'botanical-sage' },
  { num: '05', name: 'Fig Leaf Room Spray', volume: '100 mL · Botanical Alcohol', price: '€64', seed: 'sol-room-05', palette: 'warm-terracotta' },
  { num: '06', name: 'Immortelle Night Serum', volume: '30 mL · Corsican Harvest', price: '€96', seed: 'sol-serum-06', palette: 'sunset-coral' },
] as const;

const GROWERS = [
  { origin: 'Grasse, France', botanical: 'Bitter Orange Blossom', altitude: '330 m', harvest: 'May' },
  { origin: 'Kyoto, Japan', botanical: 'Hinoki Cypress Heartwood', altitude: '680 m', harvest: 'October' },
  { origin: 'Middle Atlas, Morocco', botanical: 'Atlas Cedarwood', altitude: '1,800 m', harvest: 'November' },
  { origin: 'Balagne, Corsica', botanical: 'Helichrysum Immortelle', altitude: '420 m', harvest: 'June' },
] as const;

const RITUAL_STEPS = [
  {
    step: 'I · Cleanse',
    title: 'Purify without stripping',
    desc: 'Massage Wild Cypress Cleanser onto damp skin with lukewarm water to dissolve urban particulate while preserving lipid barrier integrity.',
  },
  {
    step: 'II · Tone',
    title: 'Restore botanical hydration',
    desc: 'Mist Neroli Hydrosol generously over face and neck immediately after cleansing so volatile orange-blossom water primes absorption.',
  },
  {
    step: 'III · Seal',
    title: 'Lock in cold-pressed aromatics',
    desc: 'Warm four drops of Cedar & Vetiver Oil between palms and press gently into skin before sleep.',
  },
] as const;

const ESSAYS = [
  {
    num: '09',
    title: 'Notes on steam distillation and copper alembics.',
    date: 'Autumn 2026',
    read: '6 min read',
  },
  {
    num: '08',
    title: 'Why violet Miron glass preserves volatile terpenes.',
    date: 'Summer 2026',
    read: '4 min read',
  },
  {
    num: '07',
    title: 'Soil salinity and wild immortelle along the Corsican coast.',
    date: 'Spring 2026',
    read: '8 min read',
  },
] as const;

export function BotanicalEditorialDemo({ onInspect }: DemoProps) {
  const heroSprigSpec: GraphicSpec = {
    title: 'Edge-Bleeding Eucalyptus Sprig',
    usageNote: 'Botanical silhouette emerging naturally from the right viewport trim.',
    options: {
      type: 'leaf',
      seed: 'sol-eucalyptus-04',
      palette: 'botanical-sage',
      width: 700,
      height: 700,
      params: {
        style: 'sprig',
        leaves: 9,
        curvature: 0.42,
        leafWidth: 0.44,
        veins: true,
        fillMode: 'gradient',
        rotation: -20,
      },
      bleed: { top: 0.08, right: 0.14, bottom: 0.04, left: 0 },
      polish: { transparentBg: true },
    },
  };

  const ribbonSpec: GraphicSpec = {
    title: 'Editorial Silk Transition',
    usageNote: 'Delicate warm-terracotta moiré strands given generous vertical breathing room.',
    options: {
      type: 'ribbon',
      seed: 'sol-ribbon-04',
      palette: 'warm-terracotta',
      width: 1440,
      height: 220,
      params: { strands: 14, waves: 2, amplitude: 24, trailingEnds: false, fadeEdge: false },
      bleed: { top: 0.04, right: 0.08, bottom: 0.04, left: 0.08 },
      fit: 'cover',
      polish: { transparentBg: true },
    },
  };

  const cellularSpec: GraphicSpec = {
    title: 'Framed Mineral Cell Specimen',
    usageNote:
      'Organic Voronoi stone cells cleanly framed inside the 12-column editorial grid with balanced whitespace and caption.',
    options: {
      type: 'cellular',
      seed: 'sol-mineral-04',
      palette: 'botanical-sage',
      width: 640,
      height: 640,
      params: { style: 'organic', cells: 28, inset: 0.14, roundness: 0.9, frame: 'full' },
      bleed: 0.08,
      fit: 'cover',
      polish: { transparentBg: true },
    },
  };

  const ritualRingsSpec: GraphicSpec = {
    title: 'Circadian Ritual Rings',
    usageNote: 'Delicate concentric orbital rings framing the three-step evening ritual.',
    options: {
      type: 'rings',
      seed: 'sol-ritual-03',
      palette: 'warm-terracotta',
      width: 440,
      height: 440,
      params: { style: 'orbital', rings: 7, accents: 4, strokeWidth: 1.4, fadeEdge: false },
      polish: { transparentBg: true },
    },
  };

  const fernSpec: GraphicSpec = {
    title: 'Herbarium Line Fern',
    usageNote: 'Minimalist botanical line-art frond accompanying the atelier journal.',
    options: {
      type: 'leaf',
      seed: 'sol-fern-18',
      palette: 'editorial-paper',
      width: 480,
      height: 480,
      params: { style: 'fern', leaves: 12, curvature: 0.45, leafWidth: 0.34, veins: true, fillMode: 'outline' },
      polish: { transparentBg: true },
    },
  };

  const apothecaryPatternSpec: GraphicSpec = {
    title: 'Seamless Herbarium Linen Pattern',
    usageNote: 'Subtle repeatable architectural lattice behind the apothecary pledge.',
    options: {
      type: 'pattern',
      seed: 'sol-linen-02',
      palette: 'editorial-paper',
      width: 1440,
      height: 320,
      params: { motif: 'crosshatch', scale: 42, strokeWidth: 1.0, opacity: 0.25 },
      polish: { transparentBg: true },
    },
  };

  const topoSpec: GraphicSpec = {
    title: 'Alpes-Maritimes Harvest Contours',
    usageNote: 'Subtle elevation lines mapping high-altitude lavender & bitter orange fields.',
    options: {
      type: 'topo',
      seed: 'sol-grasse-04',
      palette: 'editorial-paper',
      width: 1440,
      height: 360,
      params: { levels: 10, noiseScale: 2.6, style: 'accented', opacity: 0.45, fadeEdge: false },
      bleed: 0.1,
      fit: 'cover',
      polish: { transparentBg: true },
    },
  };

  return (
    <div className="bg-[#F5F1EA] text-stone-900">
      {/* 1. Header */}
      <header className="border-b border-stone-300/70">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <span className="font-serif text-xl tracking-[0.22em] text-stone-950 uppercase">
            SŌL
          </span>
          <nav className="hidden items-center gap-8 text-xs tracking-wider text-stone-600 uppercase md:flex">
            <span>Skincare</span>
            <span>Fragrance</span>
            <span>Provenance</span>
            <span>Journal</span>
            <span>Boutiques</span>
          </nav>
          <span className="font-mono-zine text-xs text-stone-700">Bag (2)</span>
        </div>
      </header>

      {/* 2. Hero Spread: Eucalyptus truly on the right side */}
      <section className="relative overflow-hidden border-b border-stone-300/70">
        <InspectableGraphic
          spec={heroSprigSpec}
          onInspect={onInspect}
          buttonPosition="bottom-right"
          className="absolute -top-10 -right-12 z-0 hidden h-[520px] w-[520px] opacity-90 md:block lg:h-[600px] lg:w-[600px]"
        >
          <ProceduralSvg {...heroSprigSpec.options} className="h-full w-full" />
        </InspectableGraphic>

        <div className="relative z-10 mx-auto max-w-6xl px-6 py-24 lg:py-36">
          <div className="max-w-lg">
            <span className="font-mono-zine text-[10.5px] tracking-[0.2em] text-emerald-900 uppercase">
              Grasse · Autumn Harvest
            </span>
            <h2 className="mt-4 font-serif text-4xl font-normal leading-[1.08] text-stone-950 sm:text-5xl">
              Botanical formulations distilled in small batches.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-stone-600">
              Cold-pressed cypress, Atlas cedar, and bitter orange blossom — bottled in violet glass
              to preserve volatile plant aromatics.
            </p>
            <div className="mt-8 flex items-center gap-6">
              <span className="bg-stone-950 px-6 py-3 text-xs tracking-wider text-[#F5F1EA] uppercase">
                Shop Collection
              </span>
              <span className="border-b border-stone-900 pb-0.5 text-xs text-stone-800">
                Explore Ingredients
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Harvest Pillars Strip */}
      <div className="border-b border-stone-300/70 bg-[#EFE9DF]/60">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-6 py-7 text-xs sm:grid-cols-4">
          {[
            ['100% Cold-Pressed', 'Zero heat solvents'],
            ['Violet Miron Glass', 'UV-filtering vessels'],
            ['Single-Origin', 'Traceable harvest lots'],
            ['Small Batch', 'Numbered 400-unit runs'],
          ].map(([title, sub]) => (
            <div key={title}>
              <p className="font-serif text-sm text-stone-950">{title}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">{sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Product Collection (6 Formulations with Organic Blob Backdrops) */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="flex items-baseline justify-between border-b border-stone-300/70 pb-4">
          <span className="font-mono-zine text-[11px] tracking-widest text-stone-500 uppercase">
            Selected Formulations
          </span>
          <span className="font-mono-zine text-[11px] text-stone-500">06 Editions</span>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-14 md:grid-cols-3">
          {PRODUCTS.map((prod) => {
            const blobSpec: GraphicSpec = {
              title: `${prod.name} Organic Backdrop`,
              usageNote: 'Subtle organic blob silhouette behind product presentation.',
              options: {
                type: 'blob',
                seed: prod.seed,
                palette: prod.palette,
                width: 380,
                height: 380,
                params: { points: 6, variance: 0.2, layers: 2, fillMode: 'gradient' },
                polish: { transparentBg: true },
              },
            };

            return (
              <div key={prod.num} className="flex flex-col">
                <InspectableGraphic
                  spec={blobSpec}
                  onInspect={onInspect}
                  className="flex aspect-[4/5] items-center justify-center bg-[#EDE7DC]/75 p-8"
                >
                  <div className="h-56 w-56 opacity-80">
                    <ProceduralSvg {...blobSpec.options} className="h-full w-full" />
                  </div>
                  <div className="pointer-events-none absolute flex flex-col items-center">
                    <div className="h-5 w-7 bg-stone-900" />
                    <div className="flex h-36 w-24 flex-col items-center justify-center border border-stone-900/20 bg-stone-950/90 px-3 text-center text-[#F5F1EA] shadow-xl">
                      <span className="font-serif text-[10px] tracking-[0.2em] uppercase">SŌL</span>
                      <span className="mt-2 h-px w-8 bg-white/30" />
                      <span className="mt-2 font-mono-zine text-[9px] text-stone-300">
                        N° {prod.num}
                      </span>
                    </div>
                  </div>
                </InspectableGraphic>

                <div className="mt-4 flex items-baseline justify-between">
                  <div>
                    <h3 className="font-serif text-base text-stone-950">{prod.name}</h3>
                    <p className="mt-0.5 text-xs text-stone-500">{prod.volume}</p>
                  </div>
                  <span className="font-mono-zine text-xs font-medium text-stone-900">
                    {prod.price}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Edge-to-Edge Silk Ribbon with generous breathing room */}
      <div className="py-8">
        <InspectableGraphic spec={ribbonSpec} onInspect={onInspect} className="h-40 w-full overflow-hidden">
          <ProceduralSvg {...ribbonSpec.options} className="h-full w-full" />
        </InspectableGraphic>
      </div>

      {/* 6. Provenance Split (Cleanly framed cellular plate inside max-w-6xl — zero abrupt edge cutoff!) */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <InspectableGraphic
              spec={cellularSpec}
              onInspect={onInspect}
              className="aspect-square w-full overflow-hidden border border-stone-300/80 bg-[#EDE7DC]"
            >
              <ProceduralSvg {...cellularSpec.options} className="h-full w-full" />
            </InspectableGraphic>
            <p className="mt-3 font-mono-zine text-[10.5px] text-stone-500 uppercase">
              Fig. 02 — Mineral &amp; Plant Cell Structure · Lot #26-04
            </p>
          </div>

          <div className="space-y-6 md:col-span-7 md:pl-6">
            <span className="font-mono-zine text-[10.5px] tracking-[0.2em] text-emerald-900 uppercase">
              Provenance &amp; Growers
            </span>
            <h3 className="max-w-md font-serif text-3xl font-normal text-stone-950">
              Harvested at dawn, cold-pressed within twelve hours.
            </h3>
            <p className="max-w-lg text-sm leading-relaxed text-stone-600">
              Every batch is traceable to single-origin growers across Alpes-Maritimes, Kyoto, and
              the Middle Atlas. Zero synthetic preservatives, silicones, or mineral oils.
            </p>

            <div className="border-t border-stone-300/70 pt-2">
              {GROWERS.map((g) => (
                <div
                  key={g.origin}
                  className="grid grid-cols-12 items-baseline border-b border-stone-300/60 py-3 text-xs"
                >
                  <span className="col-span-4 font-serif text-stone-950">{g.origin}</span>
                  <span className="col-span-5 text-stone-600">{g.botanical}</span>
                  <span className="col-span-3 text-right font-mono-zine text-[11px] text-stone-500">
                    {g.altitude} · {g.harvest}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. The Evening Ritual (Concentric Orbital Rings) */}
      <section className="border-t border-stone-300/70 bg-[#EFE9DF]/50 py-24">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 md:grid-cols-12">
          <div className="space-y-8 md:col-span-7">
            <div>
              <span className="font-mono-zine text-[10.5px] tracking-[0.2em] text-emerald-900 uppercase">
                The Daily Ritual
              </span>
              <h3 className="mt-2 font-serif text-3xl font-normal text-stone-950">
                Three quiet steps for restorative skin.
              </h3>
            </div>

            <div className="divide-y divide-stone-300/70 border-y border-stone-300/70">
              {RITUAL_STEPS.map((s) => (
                <div key={s.step} className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-12">
                  <span className="font-mono-zine text-xs text-stone-500 sm:col-span-3">
                    {s.step}
                  </span>
                  <div className="sm:col-span-9">
                    <h4 className="font-serif text-base text-stone-950">{s.title}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-center md:col-span-5">
            <InspectableGraphic spec={ritualRingsSpec} onInspect={onInspect} className="h-72 w-72">
              <ProceduralSvg {...ritualRingsSpec.options} className="h-full w-full" />
            </InspectableGraphic>
          </div>
        </div>
      </section>

      {/* 8. Journal Feature Split + Essay List (Herbarium Fern) */}
      <section className="mx-auto max-w-6xl border-t border-stone-300/70 px-6 py-24">
        <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <span className="font-mono-zine text-[10.5px] tracking-[0.2em] text-stone-500 uppercase">
              The Journal · Essay 09
            </span>
            <h3 className="font-serif text-3xl font-normal text-stone-950">
              Notes on steam distillation and copper alembics.
            </h3>
            <p className="max-w-lg text-sm leading-relaxed text-stone-600">
              Inside our Grasse atelier, rainwater and wild rosemary steep over slow copper heat for
              six hours before resting in stoneware amphorae through winter.
            </p>
            <span className="inline-block border-b border-stone-900 pt-2 pb-0.5 text-xs text-stone-900">
              Read the Essay
            </span>
          </div>
          <div className="flex justify-center md:col-span-5">
            <InspectableGraphic spec={fernSpec} onInspect={onInspect} className="h-72 w-72">
              <ProceduralSvg {...fernSpec.options} className="h-full w-full" />
            </InspectableGraphic>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-6 border-t border-stone-300/70 pt-10 md:grid-cols-3">
          {ESSAYS.map((e) => (
            <article key={e.num} className="space-y-2">
              <span className="font-mono-zine text-[10.5px] text-stone-500 uppercase">
                N° {e.num} · {e.date}
              </span>
              <h4 className="font-serif text-lg leading-snug text-stone-950">{e.title}</h4>
              <p className="font-mono-zine text-[11px] text-stone-500">{e.read}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 9. Apothecary Pledge Band (Seamless Pattern) */}
      <InspectableGraphic
        spec={apothecaryPatternSpec}
        onInspect={onInspect}
        className="overflow-hidden border-t border-stone-300/70 bg-[#EDE7DC]/70 py-20"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <ProceduralSvg {...apothecaryPatternSpec.options} decorative className="h-full w-full" />
        </div>
        <div className="relative z-10 mx-auto max-w-2xl px-6 text-center">
          <span className="font-mono-zine text-[10.5px] tracking-[0.2em] text-stone-600 uppercase">
            Refill &amp; Vessel Program
          </span>
          <h3 className="mt-3 font-serif text-3xl font-normal text-stone-950">
            Return any empty violet glass vessel to our boutiques for a 20% refill credit.
          </h3>
        </div>
      </InspectableGraphic>

      {/* 10. Full-Bleed Topographic Terroir Band */}
      <InspectableGraphic
        spec={topoSpec}
        onInspect={onInspect}
        className="flex h-64 w-full items-center justify-center overflow-hidden border-t border-stone-300/70"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <ProceduralSvg {...topoSpec.options} decorative className="h-full w-full" />
        </div>
        <div className="relative z-10 text-center">
          <span className="font-mono-zine text-[10.5px] tracking-[0.2em] text-stone-600 uppercase">
            43.6584° N, 6.9224° E
          </span>
          <h3 className="mt-2 font-serif text-2xl text-stone-950">Distilled in Grasse, France</h3>
        </div>
      </InspectableGraphic>

      {/* 11. Boutiques & Correspondence Footer */}
      <footer className="border-t border-stone-300/70 px-6 py-16 text-xs text-stone-600">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 sm:grid-cols-4">
          <div>
            <p className="font-serif text-sm text-stone-950">Paris — Le Marais</p>
            <p className="mt-1">18 Rue des Francs-Bourgeois, 75003</p>
          </div>
          <div>
            <p className="font-serif text-sm text-stone-950">Tokyo — Aoyama</p>
            <p className="mt-1">5-7-21 Minami-Aoyama, Minato-ku</p>
          </div>
          <div>
            <p className="font-serif text-sm text-stone-950">Copenhagen</p>
            <p className="mt-1">Bredgade 45, 1260 København K</p>
          </div>
          <div>
            <p className="font-serif text-sm text-stone-950">Zürich — Niederdorf</p>
            <p className="mt-1">Münstergasse 14, 8001 Zürich</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
