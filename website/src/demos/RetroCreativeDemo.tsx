import { ArrowUpRight } from 'lucide-react';
import { ProceduralSvg } from 'blob-creator/react';
import type { GraphicSpec } from '../components/CodeModal';
import { InspectableGraphic } from '../components/InspectableGraphic';

interface DemoProps {
  onInspect: (spec: GraphicSpec) => void;
}

const DISCIPLINES = [
  { num: '01', name: 'Exhibition Architecture', count: '34 Museums' },
  { num: '02', name: 'Spatial Wayfinding', count: '19 Campuses' },
  { num: '03', name: 'Visual Identity', count: '48 Institutions' },
  { num: '04', name: 'Printed Monographs', count: '22 Editions' },
] as const;

const CALENDAR = [
  { date: '2026.04', venue: 'Kunsthalle Zürich', show: 'Kinetic Light & Movement', city: 'Zürich' },
  { date: '2026.06', venue: 'Centre Pompidou', show: 'Formes Modulaires', city: 'Paris' },
  { date: '2026.09', venue: 'Kunstmuseum Basel', show: 'New Swiss Spatial Systems', city: 'Basel' },
  { date: '2026.11', venue: 'Louisiana Museum', show: 'Nordic Pavilion Architecture', city: 'Humlebæk' },
  { date: '2027.02', venue: 'Fondazione Prada', show: 'Concrete & Acoustic Form', city: 'Milan' },
  { date: '2027.05', venue: 'Haus der Kunst', show: 'Post-Grid Typography', city: 'Munich' },
] as const;

const MONOGRAPHS = [
  {
    code: 'ED. 01',
    title: 'Modular Optics 1968–2026',
    specs: '312 pp · Swiss-bound · Offset',
    price: 'CHF 68',
    seed: 'basel-book-01',
    palette: 'swiss-bauhaus',
    shape: 'scallop' as const,
  },
  {
    code: 'ED. 02',
    title: 'Wayfinding in Concrete Spaces',
    specs: '240 pp · Exposed Spine · Duotone',
    price: 'CHF 54',
    seed: 'basel-book-02',
    palette: 'minimal-ink',
    shape: 'squircle' as const,
  },
  {
    code: 'ED. 03',
    title: 'Chromatic Systems for Museums',
    specs: '196 pp · Linen Hardcover',
    price: 'CHF 72',
    seed: 'basel-book-03',
    palette: 'warm-terracotta',
    shape: 'organic' as const,
  },
] as const;

const CLIENTS = [
  'Kunsthalle Zürich',
  'Vitra Design Museum',
  'Centre Pompidou',
  'ETH Zürich',
  'Kunstmuseum Basel',
  'Venice Architecture Biennale',
  'Louisiana Museum',
  'Sónar Barcelona',
] as const;

export function RetroCreativeDemo({ onInspect }: DemoProps) {
  const heroTruchetSpec: GraphicSpec = {
    title: 'Directional-Bleed Exhibition Ribbons',
    usageNote: 'Truchet ribbons bleeding off top/right/bottom edges with rounded left trailing ends.',
    options: {
      type: 'bauhaus',
      seed: 'basel-exhibit-07',
      palette: 'swiss-bauhaus',
      width: 900,
      height: 760,
      params: { style: 'truchet', gridSize: 5, subdivide: 0.25, trailingEnds: true, tailLength: 0.35 },
      bleed: { top: 0.14, right: 0.18, bottom: 0.14, left: 0 },
      fit: 'cover',
      polish: { transparentBg: true },
    },
  };

  const memphisBannerSpec: GraphicSpec = {
    title: 'Open-Center Exhibition Manifesto Frame',
    usageNote: 'Collision-free geometric accents framing a manifesto statement.',
    options: {
      type: 'memphis',
      seed: 'basel-manifesto-84',
      palette: 'swiss-bauhaus',
      width: 1200,
      height: 360,
      params: { layout: 'border', count: 28, elementScale: 0.95, outlineRatio: 0.5, includeSquiggles: true },
      polish: { transparentBg: true },
    },
  };

  const wayfindingPatternSpec: GraphicSpec = {
    title: 'Architectural Signage Grid',
    usageNote: 'Repeatable geometric pattern backing the ETH Zürich wayfinding case study.',
    options: {
      type: 'pattern',
      seed: 'basel-wayfinding-09',
      palette: 'minimal-ink',
      width: 720,
      height: 520,
      params: { motif: 'grid', scale: 44, strokeWidth: 1.2, opacity: 0.35 },
      polish: { transparentBg: true },
    },
  };

  const inquiryRingsSpec: GraphicSpec = {
    title: 'Swiss Architectural Compass',
    usageNote: 'Precision concentric ticks anchoring the dark commission inquiry banner.',
    darkPreview: true,
    options: {
      type: 'rings',
      seed: 'basel-compass-12',
      palette: 'minimal-ink',
      width: 440,
      height: 440,
      params: { style: 'ticks', rings: 8, accents: 6, strokeWidth: 1.4, fadeEdge: true },
      polish: { transparentBg: true },
    },
  };

  const exhibitions: {
    num: string;
    venue: string;
    title: string;
    year: string;
    spec: GraphicSpec;
  }[] = [
    {
      num: '01',
      venue: 'Kunsthalle Zürich',
      title: 'Kinetic Light & Movement',
      year: '2026',
      spec: {
        title: 'Kunsthalle Exhibition Poster',
        usageNote: 'Bridget Riley undulating wave bands used as a full-bleed exhibition poster.',
        options: {
          type: 'opart',
          seed: 'kunsthalle-2026',
          palette: 'minimal-ink',
          width: 640,
          height: 520,
          params: { style: 'riley', density: 18, warp: 0.62, frequency: 2.0, duotone: true, frame: 'full' },
          bleed: 0.06,
          fit: 'cover',
          polish: { transparentBg: true },
        },
      },
    },
    {
      num: '02',
      venue: 'Vitra Design Museum',
      title: 'Modular Optics 1968–2026',
      year: '2025',
      spec: {
        title: 'Vitra Modular Poster',
        usageNote: 'Vasarely spherical lens warp rendered edge-to-edge.',
        options: {
          type: 'opart',
          seed: 'vitra-optics-68',
          palette: 'swiss-bauhaus',
          width: 640,
          height: 520,
          params: { style: 'vasarely', density: 14, warp: 0.75, duotone: false, frame: 'full' },
          bleed: 0.08,
          fit: 'cover',
          polish: { transparentBg: true },
        },
      },
    },
    {
      num: '03',
      venue: 'Venice Biennale',
      title: 'Pavilion of Light Facets',
      year: '2025',
      spec: {
        title: 'Pavilion Faceted Geometry',
        usageNote: 'Delaunay triangulated mesh with OKLCH sunset lighting.',
        options: {
          type: 'lowpoly',
          seed: 'venice-pavilion-25',
          palette: 'sunset-coral',
          width: 640,
          height: 520,
          params: { cols: 6, jitter: 0.34, facetContrast: 0.05, angle: 25 },
          fit: 'cover',
          polish: { transparentBg: false },
        },
      },
    },
    {
      num: '04',
      venue: 'Sónar Barcelona',
      title: 'Sonic Identity System',
      year: '2025',
      spec: {
        title: 'Festival Radial Emblem',
        usageNote: 'Geometric conic sunburst floating cleanly on open gallery paper.',
        options: {
          type: 'burst',
          seed: 'sonar-mark-25',
          palette: 'swiss-bauhaus',
          width: 560,
          height: 480,
          params: { style: 'wedges', rays: 14, innerRadius: 0.22, variance: 0.14 },
          polish: { transparentBg: true },
        },
      },
    },
    {
      num: '05',
      venue: 'Kunstmuseum Basel',
      title: 'Constructive Grid Retrospective',
      year: '2024',
      spec: {
        title: 'Classic Bauhaus Quadtree Composition',
        usageNote: 'Subdivided Swiss geometric poster composition in primary tones.',
        options: {
          type: 'bauhaus',
          seed: 'basel-construct-24',
          palette: 'swiss-bauhaus',
          width: 640,
          height: 520,
          params: { style: 'classic', gridSize: 4, subdivide: 0.3, density: 0.9, gap: 0.04 },
          polish: { transparentBg: false },
        },
      },
    },
    {
      num: '06',
      venue: 'ETH Zürich',
      title: 'Architectural Pavilion Model',
      year: '2024',
      spec: {
        title: 'Isometric Pavilion Elevation',
        usageNote: 'Clean architectural isometric blocks rendered in warm monochrome.',
        options: {
          type: 'isometric',
          seed: 'eth-pavilion-24',
          palette: 'editorial-paper',
          width: 640,
          height: 520,
          params: { layout: 'cluster', blocks: 7, spacing: 0.2, style: 'solid' },
          polish: { transparentBg: true },
        },
      },
    },
  ];

  return (
    <div className="bg-[#FAFAF8] text-[#111111]">
      {/* 1. Header */}
      <header className="border-b border-black/15">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between px-6 sm:px-10">
          <span className="font-display text-sm font-bold tracking-wider uppercase">
            ATELIER BASEL
          </span>
          <nav className="hidden items-center gap-8 font-mono-zine text-xs text-zinc-600 md:flex">
            <span>Exhibitions</span>
            <span>Spatial Identity</span>
            <span>Monographs</span>
            <span>Calendar</span>
            <span>Contact</span>
          </nav>
          <span className="font-mono-zine text-xs text-zinc-500">CH · FR</span>
        </div>
      </header>

      {/* 2. Hero: Directional-Bleed Truchet truly on the right side */}
      <section className="relative overflow-hidden border-b border-black/15">
        <InspectableGraphic
          spec={heroTruchetSpec}
          onInspect={onInspect}
          buttonPosition="bottom-right"
          className="absolute inset-y-0 right-0 z-0 hidden w-[48%] lg:block"
        >
          <ProceduralSvg {...heroTruchetSpec.options} className="h-full w-full" />
        </InspectableGraphic>

        <div className="relative z-10 mx-auto max-w-[1360px] px-6 py-24 sm:px-10 lg:py-36">
          <div className="max-w-xl">
            <span className="font-mono-zine text-[11px] tracking-widest text-rose-600 uppercase">
              Architecture &amp; Exhibition Design
            </span>
            <h2 className="font-display mt-4 text-5xl font-bold leading-[0.94] uppercase sm:text-6xl">
              Spatial Identity &amp; Cultural Form.
            </h2>
            <p className="mt-6 max-w-md text-sm leading-relaxed text-zinc-600">
              An independent multidisciplinary studio crafting museum exhibitions, architectural
              wayfinding, and typographic systems across Europe.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Studio Disciplines Index */}
      <div className="border-b border-black/15 bg-white">
        <div className="mx-auto grid max-w-[1360px] grid-cols-2 divide-x divide-black/10 sm:grid-cols-4">
          {DISCIPLINES.map((d) => (
            <div key={d.num} className="px-6 py-6 sm:px-8">
              <span className="font-mono-zine text-[10px] text-rose-600">{d.num}</span>
              <p className="font-display mt-1 text-sm font-bold">{d.name}</p>
              <p className="mt-0.5 font-mono-zine text-[11px] text-zinc-500">{d.count}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Selected Commissions (6 Works) */}
      <section className="mx-auto max-w-[1360px] px-6 py-24 sm:px-10">
        <div className="flex items-baseline justify-between border-b border-[#111111] pb-4">
          <span className="font-mono-zine text-[11px] tracking-widest text-zinc-500 uppercase">
            Selected Works (2024—2026)
          </span>
          <span className="font-mono-zine text-[11px] text-zinc-500">06 Commissions</span>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-16 md:grid-cols-2">
          {exhibitions.map((ex) => (
            <article key={ex.num} className="group flex flex-col">
              <InspectableGraphic
                spec={ex.spec}
                onInspect={onInspect}
                className="aspect-[5/4] w-full overflow-hidden border border-black/10 bg-white"
              >
                <ProceduralSvg {...ex.spec.options} className="h-full w-full" />
              </InspectableGraphic>

              <div className="mt-4 flex items-baseline justify-between border-t border-black/15 pt-3">
                <div>
                  <span className="font-mono-zine text-[10.5px] text-zinc-500 uppercase">
                    {ex.num} · {ex.venue}
                  </span>
                  <h3 className="font-display mt-1 text-xl font-bold">{ex.title}</h3>
                </div>
                <span className="inline-flex items-center gap-1 font-mono-zine text-xs text-zinc-500">
                  {ex.year}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 5. Manifesto Framed by Memphis Border */}
      <InspectableGraphic
        spec={memphisBannerSpec}
        onInspect={onInspect}
        className="flex min-h-[280px] items-center justify-center overflow-hidden border-y border-black/15 bg-white px-6 py-20 text-center"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <ProceduralSvg {...memphisBannerSpec.options} decorative className="h-full w-full" />
        </div>
        <div className="relative z-10 max-w-lg">
          <span className="font-mono-zine text-[10.5px] tracking-widest text-rose-600 uppercase">
            Practice Manifesto
          </span>
          <h3 className="font-display mt-3 text-3xl font-bold uppercase sm:text-4xl">
            Clarity in proportion, rigor in material.
          </h3>
        </div>
      </InspectableGraphic>

      {/* 6. Spatial Wayfinding Case Study (Architectural Pattern) */}
      <section className="mx-auto max-w-[1360px] px-6 py-24 sm:px-10">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <span className="font-mono-zine text-[11px] tracking-widest text-rose-600 uppercase">
              Case Study · Wayfinding
            </span>
            <h3 className="font-display text-3xl font-bold uppercase">
              ETH Zürich Hönggerberg Campus Signage.
            </h3>
            <p className="text-sm leading-relaxed text-zinc-600">
              A 48mm modular anodized aluminum signage system spanning 14 research buildings,
              unifying multilingual directional typography with architectural sightlines.
            </p>
            <dl className="grid grid-cols-2 gap-4 border-t border-black/15 pt-5 font-mono-zine text-xs">
              <div>
                <dt className="text-zinc-500">MODULE</dt>
                <dd className="mt-1 font-semibold">48 × 48 mm</dd>
              </div>
              <div>
                <dt className="text-zinc-500">INSTALLATIONS</dt>
                <dd className="mt-1 font-semibold">1,420 Panels</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7">
            <InspectableGraphic
              spec={wayfindingPatternSpec}
              onInspect={onInspect}
              className="flex h-80 w-full items-center justify-center overflow-hidden border border-black/15 bg-white p-8"
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
                <ProceduralSvg {...wayfindingPatternSpec.options} decorative className="h-full w-full" />
              </div>
              <div className="relative z-10 border-2 border-[#111111] bg-[#FAFAF8] px-8 py-6 text-left shadow-sm">
                <p className="font-mono-zine text-[10px] tracking-widest text-rose-600 uppercase">
                  HIL · LEVEL E · ARCHITEKTUR
                </p>
                <p className="font-display mt-2 text-2xl font-bold tracking-tight">
                  E 15 — E 42 →
                </p>
              </div>
            </InspectableGraphic>
          </div>
        </div>
      </section>

      {/* 7. Printed Monographs (Mask Cover Plates) */}
      <section className="border-y border-black/15 bg-white py-24">
        <div className="mx-auto max-w-[1360px] px-6 sm:px-10">
          <div className="flex items-baseline justify-between border-b border-[#111111] pb-4">
            <span className="font-mono-zine text-[11px] tracking-widest text-zinc-500 uppercase">
              Monographs &amp; Editions
            </span>
            <span className="font-mono-zine text-[11px] text-zinc-500">Atelier Press</span>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            {MONOGRAPHS.map((book) => {
              const coverSpec: GraphicSpec = {
                title: `${book.title} Cover Plate`,
                usageNote: 'Geometric clip-path mask emblem printed on Swiss monograph linen.',
                options: {
                  type: 'mask',
                  seed: book.seed,
                  palette: book.palette,
                  width: 320,
                  height: 320,
                  params: { shape: book.shape, lobes: 6, smoothness: 0.72 },
                  polish: { transparentBg: true },
                },
              };

              return (
                <article key={book.code} className="flex flex-col">
                  <InspectableGraphic
                    spec={coverSpec}
                    onInspect={onInspect}
                    className="flex aspect-[4/5] items-center justify-center border border-black/10 bg-[#F5F4F0] p-10"
                  >
                    <div className="h-44 w-44">
                      <ProceduralSvg {...coverSpec.options} className="h-full w-full" />
                    </div>
                  </InspectableGraphic>
                  <div className="mt-4 flex items-baseline justify-between">
                    <div>
                      <span className="font-mono-zine text-[10px] text-rose-600">{book.code}</span>
                      <h4 className="font-display mt-0.5 text-base font-bold">{book.title}</h4>
                      <p className="mt-0.5 font-mono-zine text-[11px] text-zinc-500">{book.specs}</p>
                    </div>
                    <span className="font-mono-zine text-xs font-semibold">{book.price}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Upcoming Exhibition Calendar */}
      <section className="mx-auto max-w-[1360px] px-6 py-24 sm:px-10">
        <div className="flex items-baseline justify-between border-b border-[#111111] pb-4">
          <span className="font-mono-zine text-[11px] tracking-widest text-zinc-500 uppercase">
            2026—2027 Exhibition Calendar
          </span>
          <span className="font-mono-zine text-[11px] text-zinc-500">06 Upcoming</span>
        </div>

        <div className="mt-4 divide-y divide-black/15">
          {CALENDAR.map((item) => (
            <div
              key={item.show}
              className="grid grid-cols-1 gap-2 py-5 text-sm sm:grid-cols-12 sm:items-baseline"
            >
              <span className="font-mono-zine text-xs text-rose-600 sm:col-span-2">
                {item.date}
              </span>
              <span className="font-display font-semibold sm:col-span-5">{item.show}</span>
              <span className="text-xs text-zinc-600 sm:col-span-3">{item.venue}</span>
              <span className="font-mono-zine text-xs text-zinc-500 sm:col-span-2 sm:text-right">
                {item.city}
              </span>
            </div>
          ))}
        </div>

        {/* Institutional Clients */}
        <div className="mt-20 border-t border-black/15 pt-10">
          <span className="font-mono-zine text-[10.5px] tracking-widest text-zinc-500 uppercase">
            Selected Institutional Partners
          </span>
          <div className="mt-5 grid grid-cols-2 gap-4 font-display text-sm font-semibold sm:grid-cols-4">
            {CLIENTS.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Dark Commission Inquiry Banner (Swiss Compass Rings) */}
      <section className="bg-[#111111] text-[#FAFAF8]">
        <div className="mx-auto grid max-w-[1360px] grid-cols-1 items-center gap-12 px-6 py-20 sm:px-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <span className="font-mono-zine text-[11px] tracking-widest text-rose-500 uppercase">
              New Commissions · 2027
            </span>
            <h3 className="font-display text-3xl font-bold uppercase sm:text-4xl">
              Planning an exhibition, pavilion, or institutional identity?
            </h3>
            <p className="max-w-md text-xs leading-relaxed text-zinc-400">
              We collaborate with museums, cultural foundations, and architects from early spatial
              concept through fabrication.
            </p>
            <span className="mt-2 inline-block border border-white px-5 py-2.5 font-mono-zine text-xs text-white">
              studio@atelier-basel.ch →
            </span>
          </div>

          <div className="flex justify-center md:col-span-5">
            <InspectableGraphic spec={inquiryRingsSpec} onInspect={onInspect} className="h-64 w-64">
              <ProceduralSvg {...inquiryRingsSpec.options} className="h-full w-full" />
            </InspectableGraphic>
          </div>
        </div>
      </section>

      {/* 10. Offices Footer */}
      <footer className="border-t border-black/15 px-6 py-14 sm:px-10">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-baseline justify-between gap-6 font-mono-zine text-xs text-zinc-500">
          <span>ZÜRICH — LIMMATSTRASSE 214</span>
          <span>BASEL — FREILAGER-PLATZ 9</span>
          <span>PARIS — RUE DE TURENNE 62</span>
        </div>
      </footer>
    </div>
  );
}
