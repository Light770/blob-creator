import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  Code2,
  Globe,
  Layers,
  Lock,
  Shield,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { createScene } from 'blob-creator';
import { ProceduralSvg } from 'blob-creator/react';
import type { GraphicSpec } from '../components/CodeModal';
import { InspectableGraphic } from '../components/InspectableGraphic';

interface DemoProps {
  onInspect: (spec: GraphicSpec) => void;
}

const TRANSACTIONS = [
  { name: 'Stripe Settlement', cat: 'Incoming Wire · USD', amount: '+$142,800.00', positive: true },
  { name: 'Amazon Web Services', cat: 'Infrastructure · Auto-Pay', amount: '-$18,420.12', positive: false },
  { name: 'Gusto Payroll', cat: 'Payroll · 42 staff', amount: '-$96,210.00', positive: false },
  { name: 'Treasury Yield Payout', cat: '4.92% APY · Monthly', amount: '+$19,745.80', positive: true },
] as const;

const CURRENCY_RAILS = [
  { code: 'USD', rail: 'Fedwire & Same-Day ACH', settlement: '< 2 hours', fee: '$0.00' },
  { code: 'EUR', rail: 'SEPA Instant', settlement: '< 10 seconds', fee: '0.15%' },
  { code: 'GBP', rail: 'Faster Payments', settlement: '< 30 seconds', fee: '0.15%' },
  { code: 'CHF', rail: 'SIC Domestic', settlement: 'Same day', fee: '0.20%' },
  { code: 'JPY', rail: 'Zengin Network', settlement: 'T+1', fee: '0.25%' },
] as const;

const TESTIMONIALS = [
  {
    quote:
      'Moving our $28M Series B into Vela Treasury paid for our entire finance stack in the first quarter.',
    author: 'Claire Beaumont',
    role: 'VP Finance, Northstar Labs',
    seed: 'vela-avatar-01',
    palette: 'saas-indigo',
  },
  {
    quote:
      'We operate subsidiaries in Delaware, Berlin, and London. Vela is the only ledger that reconciles all three in real time.',
    author: 'Henrik Lindqvist',
    role: 'CFO, Fieldwork Robotics',
    seed: 'vela-avatar-02',
    palette: 'ocean-breeze',
  },
  {
    quote:
      'Virtual vendor cards with automatic Slack approvals cut our month-end close from 9 days down to 36 hours.',
    author: 'Priya Subramanian',
    role: 'Controller, Halcyon Bio',
    seed: 'vela-avatar-03',
    palette: 'sunset-coral',
  },
] as const;

const PLANS = [
  {
    name: 'Startup',
    price: '$0',
    period: '/ month',
    desc: 'For seed-stage teams managing operating cash & cards.',
    features: [
      'Unlimited virtual & physical cards',
      'Free domestic ACH & wires',
      '4.75% APY Treasury access',
      'QuickBooks & Xero sync',
    ],
    featured: false,
  },
  {
    name: 'Growth',
    price: '$199',
    period: '/ month',
    desc: 'For scaling multi-entity companies with global spend.',
    features: [
      '4.92% APY automated T-bill sweeps',
      '135+ currency FX at interbank + 0.2%',
      'Custom approval policies & roles',
      'NetSuite real-time ERP sync',
    ],
    featured: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    desc: 'Dedicated treasury desk and custom liquidity rails.',
    features: [
      'Up to $50M FDIC sweep network',
      'Dedicated liquidity advisor',
      'SAML SSO & audit log exports',
      'Custom REST & webhook SLAs',
    ],
    featured: false,
  },
] as const;

const FAQS = [
  {
    q: 'How is cash protected above the $250,000 FDIC limit?',
    a: 'Idle checking balances sweep automatically across our partner network of 20+ FDIC-insured banks, providing up to $5M in pass-through coverage (and up to $50M on Enterprise).',
  },
  {
    q: 'How quickly can I liquidate US Treasury Bills?',
    a: 'Treasury allocations settle T+1 directly back into your primary operating account with zero early redemption penalties or lockups.',
  },
  {
    q: 'Does Vela integrate with NetSuite, Xero, and QuickBooks?',
    a: 'Yes. Every card swipe, wire, and yield accrual maps automatically to your chart of accounts with two-way sync and receipt attachment.',
  },
  {
    q: 'Can we issue separate accounts for international subsidiaries?',
    a: 'Multi-entity workspaces let you spin up isolated ledgers, local IBANs, and role-based approval policies under one consolidated CFO view.',
  },
] as const;

export function SaasLandingDemo({ onInspect }: DemoProps) {
  const heroAuroraSpec: GraphicSpec = {
    title: 'Full-Width Atmospheric Aurora',
    usageNote:
      'Spanning 100% of the hero container (inset-0) with corner-weighted orbs so there is never an internal vertical seam.',
    options: {
      type: 'aurora',
      seed: 'vela-treasury-01',
      palette: 'saas-indigo',
      width: 1440,
      height: 760,
      params: { orbs: 4, blur: 120, intensity: 0.42, layout: 'corner' },
      bleed: { top: 0.1, right: 0.12, bottom: 0.08, left: 0.08 },
      fit: 'cover',
      polish: { transparentBg: true },
    },
  };

  const isoSpec: GraphicSpec = {
    title: 'Multi-Entity Ledger Stack',
    usageNote: 'Borderless isometric slabs illustrating multi-currency accounts.',
    options: {
      type: 'isometric',
      seed: 'vela-ledger-14',
      palette: 'saas-indigo',
      width: 560,
      height: 460,
      params: { layout: 'floating', blocks: 5, spacing: 0.26, style: 'outlined', strokeWidth: 1.5 },
      polish: { transparentBg: true },
    },
  };

  const cardAuraSpec: GraphicSpec = {
    title: 'Corporate Card Holographic Foil',
    usageNote: 'Faceted low-poly mesh clipped inside a virtual corporate card surface.',
    options: {
      type: 'lowpoly',
      seed: 'vela-card-foil-07',
      palette: 'midnight-aurora',
      width: 560,
      height: 340,
      params: { cols: 6, jitter: 0.32, facetContrast: 0.05, angle: 35 },
      fit: 'cover',
      polish: { transparentBg: false },
    },
  };

  const squiggleSpec: GraphicSpec = {
    title: 'Editorial Callout Accent',
    usageNote: 'Hand-drawn vector arrow guiding attention to real-time card limits.',
    options: {
      type: 'squiggle',
      seed: 'vela-note-03',
      palette: 'saas-indigo',
      width: 240,
      height: 90,
      params: { variant: 'arrow', strokeWidth: 2.6, curves: 2, organic: 0.3 },
      polish: { transparentBg: true },
    },
  };

  const topoSpec: GraphicSpec = {
    title: 'Global Liquidity Contours',
    usageNote: 'Full-bleed topographic elevation lines behind global payment metrics.',
    options: {
      type: 'topo',
      seed: 'vela-global-09',
      palette: 'saas-indigo',
      width: 1440,
      height: 480,
      params: { levels: 9, noiseScale: 2.4, style: 'lines', opacity: 0.22, fadeEdge: false },
      bleed: 0.1,
      fit: 'cover',
      polish: { transparentBg: true },
    },
  };

  const dotfieldYieldSpec: GraphicSpec = {
    title: 'Treasury Yield Halftone Matrix',
    usageNote: 'Subtle radial halftone dot field framing automated T-bill yield tiers.',
    options: {
      type: 'dotfield',
      seed: 'vela-yield-11',
      palette: 'saas-indigo',
      width: 1440,
      height: 420,
      params: { mode: 'radial-halftone', density: 18, dotScale: 0.85, fadeEdge: true },
      bleed: 0.08,
      fit: 'cover',
      polish: { transparentBg: true },
    },
  };

  const apiCircuitSpec: GraphicSpec = {
    title: 'Webhook Event Bus Traces',
    usageNote: 'Horizontal data-bus traces bleeding off the right edge of the developer API panel.',
    darkPreview: true,
    options: {
      type: 'circuit',
      seed: 'vela-webhooks-04',
      palette: 'midnight-aurora',
      width: 720,
      height: 460,
      params: { layout: 'bus', traces: 18, bends: 3, nodeStyle: 'dot', fadeEdge: false },
      bleed: { top: 0.08, right: 0.14, bottom: 0.08, left: 0 },
      fit: 'cover',
      polish: { transparentBg: true },
    },
  };

  const waveSpec: GraphicSpec = {
    title: 'Seamless CTA Wave Transition',
    usageNote:
      'Edge-to-edge wave divider whose bottom color is read from scene.meta.edgeColor so the dark band welds with zero seam.',
    options: {
      type: 'waves',
      seed: 'vela-wave-11',
      palette: 'saas-indigo',
      width: 1440,
      height: 200,
      params: { layers: 4, peaks: 2, amplitude: 20, style: 'solid', stretch: true },
      fit: 'stretch',
      polish: { transparentBg: true },
    },
  };

  // Match the dark CTA background to the exact bottom wave color from scene.meta.edgeColor
  const waveEdgeColor = createScene(waveSpec.options).meta.edgeColor ?? '#312e81';

  return (
    <div className="bg-white text-slate-900">
      {/* 1. Header */}
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-8">
            <span className="flex items-center gap-2 text-base font-bold tracking-tight text-slate-950">
              <span className="h-5 w-5 rounded-md bg-indigo-600" />
              Vela
            </span>
            <nav className="hidden items-center gap-6 text-xs font-medium text-slate-600 md:flex">
              <span>Treasury</span>
              <span>Corporate Cards</span>
              <span>Global Wires</span>
              <span>API</span>
              <span>Pricing</span>
            </nav>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <span className="hidden text-slate-600 sm:inline">Sign in</span>
            <span className="rounded-lg bg-slate-950 px-3.5 py-2 text-white">Open Account</span>
          </div>
        </div>
      </header>

      {/* 2. Hero: Full-Width Aurora (inset-0, zero internal cutoff!) */}
      <InspectableGraphic
        spec={heroAuroraSpec}
        onInspect={onInspect}
        buttonPosition="top-right"
        className="overflow-hidden border-b border-slate-200/80"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <ProceduralSvg {...heroAuroraSpec.options} decorative className="h-full w-full" />
        </div>

        <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 py-20 lg:grid-cols-12 lg:py-28">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/90 px-3 py-1 text-[11px] font-semibold text-indigo-700">
              Now earning 4.92% APY on Treasury
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </span>

            <h2 className="mt-5 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
              Modern treasury for high-velocity teams.
            </h2>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600">
              Unify operating accounts, automated T-bill yield, global wires, and corporate cards in
              one real-time ledger built for finance leaders.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm">
                Open Account
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="rounded-lg border border-slate-300 bg-white/90 px-5 py-2.5 text-xs font-semibold text-slate-800">
                Contact Sales
              </span>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-5 text-[11px] font-medium text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                FDIC insured up to $5M
              </span>
              <span className="inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Zero wire fees
              </span>
              <span className="inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                T+1 liquidity
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-2xl shadow-indigo-950/10 backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div>
                  <span className="text-[11px] font-medium text-slate-500">
                    Total Combined Balance
                  </span>
                  <div className="mt-0.5 flex items-baseline gap-2.5">
                    <span className="font-mono-zine text-2xl font-bold tracking-tight text-slate-950">
                      $4,820,450.00
                    </span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono-zine text-[10.5px] font-semibold text-emerald-700">
                      +4.92% APY
                    </span>
                  </div>
                </div>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                  USD · EUR · GBP
                </span>
              </div>

              <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100 bg-slate-50/60 px-5 py-3 text-xs">
                <div>
                  <span className="text-[10.5px] text-slate-500">Checking</span>
                  <p className="mt-0.5 font-mono-zine font-semibold text-slate-900">$1,240,100</p>
                </div>
                <div className="pl-4">
                  <span className="text-[10.5px] text-slate-500">Treasury Bills</span>
                  <p className="mt-0.5 font-mono-zine font-semibold text-indigo-700">$3,580,350</p>
                </div>
                <div className="pl-4">
                  <span className="text-[10.5px] text-slate-500">Monthly Yield</span>
                  <p className="mt-0.5 font-mono-zine font-semibold text-emerald-700">+$19,745</p>
                </div>
              </div>

              <div className="divide-y divide-slate-100 px-5">
                {TRANSACTIONS.map((tx) => (
                  <div key={tx.name} className="flex items-center justify-between py-3 text-xs">
                    <div>
                      <p className="font-medium text-slate-900">{tx.name}</p>
                      <p className="text-[11px] text-slate-500">{tx.cat}</p>
                    </div>
                    <span
                      className={`font-mono-zine font-semibold ${
                        tx.positive ? 'text-emerald-700' : 'text-slate-700'
                      }`}
                    >
                      {tx.amount}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </InspectableGraphic>

      {/* 3. Customer Trust Strip */}
      <div className="border-b border-slate-200/70 bg-slate-50/50 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 text-xs font-semibold tracking-widest text-slate-400 uppercase">
          <span>KESTREL AI</span>
          <span>NORTHSTAR LABS</span>
          <span>MONOLITH</span>
          <span>FIELDWORK</span>
          <span>HALCYON BIO</span>
          <span>VERDANT ENERGY</span>
        </div>
      </div>

      {/* 4. Multi-Entity Control Split (Isometric Stack) */}
      <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 py-24 md:grid-cols-12">
        <div className="space-y-6 md:col-span-6">
          <span className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Multi-Entity Control
          </span>
          <h3 className="text-3xl font-bold tracking-tight text-slate-950">
            Separate subsidiaries, one programmable ledger.
          </h3>
          <p className="text-sm leading-relaxed text-slate-600">
            Spin up dedicated IBANs, sweep idle cash into US Treasuries automatically, and sync
            every receipt directly to NetSuite or Xero in real time.
          </p>
          <div className="grid grid-cols-1 gap-5 pt-2 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Building2 className="mt-0.5 h-4 w-4 text-indigo-600" aria-hidden="true" />
              <div>
                <h4 className="text-xs font-semibold text-slate-950">Isolated Entities</h4>
                <p className="mt-0.5 text-xs text-slate-500">
                  Separate EINs, tax jurisdictions, and chart-of-accounts mappings.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Shield className="mt-0.5 h-4 w-4 text-indigo-600" aria-hidden="true" />
              <div>
                <h4 className="text-xs font-semibold text-slate-950">Dual Approvals</h4>
                <p className="mt-0.5 text-xs text-slate-500">
                  Custom multi-signer policies for wires above $25k.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-center md:col-span-6">
          <InspectableGraphic spec={isoSpec} onInspect={onInspect} className="h-80 w-full max-w-md">
            <ProceduralSvg {...isoSpec.options} className="h-full w-full" />
          </InspectableGraphic>
        </div>
      </section>

      {/* 5. Corporate Cards & Spend Controls (Low-Poly Card Foil + Squiggle Accent) */}
      <section className="border-t border-slate-200/80 bg-slate-50/40 py-24">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 md:grid-cols-12">
          <div className="order-2 md:order-1 md:col-span-6">
            <InspectableGraphic
              spec={cardAuraSpec}
              onInspect={onInspect}
              className="mx-auto aspect-[16/10] w-full max-w-md overflow-hidden rounded-2xl shadow-2xl shadow-indigo-950/20"
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
                <ProceduralSvg {...cardAuraSpec.options} decorative className="h-full w-full" />
              </div>
              <div className="relative z-10 flex h-full flex-col justify-between p-6 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold tracking-tight">Vela Black</span>
                  <span className="rounded bg-white/15 px-2 py-0.5 font-mono-zine text-[10px] backdrop-blur-xs">
                    VIRTUAL · AWS
                  </span>
                </div>
                <div>
                  <p className="font-mono-zine text-base tracking-[0.2em]">•••• •••• •••• 4829</p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-white/75">
                    <span>CLAIRE BEAUMONT</span>
                    <span className="font-mono-zine">LIMIT $25,000 / MO</span>
                  </div>
                </div>
              </div>
            </InspectableGraphic>
          </div>

          <div className="order-1 space-y-5 md:order-2 md:col-span-6">
            <span className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Corporate Cards
            </span>
            <h3 className="text-3xl font-bold tracking-tight text-slate-950">
              Vendor-locked virtual cards with instant Slack approvals.
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              Issue dedicated cards for SaaS subscriptions, cloud infrastructure, and travel
              stipends in seconds. Set per-merchant caps, auto-expire dates, and receipt-matching
              rules before a single dollar leaves your account.
            </p>
            <div className="flex items-center gap-4 pt-2">
              <InspectableGraphic spec={squiggleSpec} onInspect={onInspect} className="h-14 w-36">
                <ProceduralSvg {...squiggleSpec.options} className="h-full w-full" />
              </InspectableGraphic>
              <div className="text-xs">
                <p className="font-semibold text-slate-900">1.5% Unlimited Cashback</p>
                <p className="text-slate-500">Settled automatically every Friday.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Full-Bleed Topographic Global Payment Rails */}
      <InspectableGraphic
        spec={topoSpec}
        onInspect={onInspect}
        className="overflow-hidden border-y border-slate-200/80 bg-white py-24"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <ProceduralSvg {...topoSpec.options} decorative className="h-full w-full" />
        </div>
        <div className="relative z-10 mx-auto max-w-6xl px-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
            <Globe className="h-4 w-4" aria-hidden="true" />
            <span>Global Payment Rails</span>
          </div>
          <h3 className="mt-2 max-w-xl text-3xl font-bold tracking-tight text-slate-950">
            Move funds across 135 currencies at transparent interbank FX.
          </h3>

          <dl className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/90 bg-white/90 p-5 backdrop-blur-xs">
              <dt className="text-xs text-slate-500">Annualized Volume</dt>
              <dd className="mt-1 font-mono-zine text-3xl font-bold text-slate-950">$14.2B+</dd>
            </div>
            <div className="rounded-xl border border-slate-200/90 bg-white/90 p-5 backdrop-blur-xs">
              <dt className="text-xs text-slate-500">Supported Currencies</dt>
              <dd className="mt-1 font-mono-zine text-3xl font-bold text-slate-950">135</dd>
            </div>
            <div className="rounded-xl border border-slate-200/90 bg-white/90 p-5 backdrop-blur-xs">
              <dt className="text-xs text-slate-500">API Uptime SLA</dt>
              <dd className="mt-1 font-mono-zine text-3xl font-bold text-slate-950">99.995%</dd>
            </div>
          </dl>

          <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200/90 bg-white/95 backdrop-blur-xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 font-mono-zine text-[10.5px] text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Currency</th>
                  <th className="px-5 py-3">Local Clearing Rail</th>
                  <th className="px-5 py-3">Settlement</th>
                  <th className="px-5 py-3 text-right">FX Spread</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {CURRENCY_RAILS.map((c) => (
                  <tr key={c.code}>
                    <td className="px-5 py-3 font-mono-zine font-semibold text-slate-950">
                      {c.code}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{c.rail}</td>
                    <td className="px-5 py-3 text-emerald-700">{c.settlement}</td>
                    <td className="px-5 py-3 text-right font-mono-zine text-slate-700">{c.fee}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </InspectableGraphic>

      {/* 7. Automated Treasury Yield Band (Halftone Dot Field) */}
      <InspectableGraphic
        spec={dotfieldYieldSpec}
        onInspect={onInspect}
        buttonPosition="bottom-right"
        className="overflow-hidden border-b border-slate-200/80 bg-slate-50/60 py-24"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-40">
          <ProceduralSvg {...dotfieldYieldSpec.options} decorative className="h-full w-full" />
        </div>
        <div className="relative z-10 mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 uppercase">
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                Automated T-Bill Sweeps
              </span>
              <h3 className="text-3xl font-bold tracking-tight text-slate-950">
                Put idle runway to work without locking up cash.
              </h3>
              <p className="text-sm leading-relaxed text-slate-600">
                Set a target operating buffer (e.g. $500k) and Vela automatically sweeps excess cash
                into 4-week and 13-week US Treasury ladders held in your company’s name.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
              {[
                { label: 'Operating Checking', apy: '2.10%', detail: 'Instant wire & ACH' },
                { label: 'US Treasury Ladder', apy: '4.92%', detail: 'State-tax exempt yield' },
                { label: 'FDIC Sweep Network', apy: '4.45%', detail: 'Up to $50M coverage' },
              ].map((tier) => (
                <div
                  key={tier.label}
                  className="rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs backdrop-blur-xs"
                >
                  <p className="text-xs font-semibold text-slate-900">{tier.label}</p>
                  <p className="mt-3 font-mono-zine text-3xl font-bold text-indigo-600">
                    {tier.apy}
                  </p>
                  <p className="mt-2 text-[11px] text-slate-500">{tier.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </InspectableGraphic>

      {/* 8. Programmable Treasury API (Dark Section + Right-Bleeding Circuit Bus) */}
      <InspectableGraphic
        spec={apiCircuitSpec}
        onInspect={onInspect}
        className="overflow-hidden bg-[#0F1221] py-24 text-white"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-0 hidden w-[46%] opacity-40 lg:block"
          style={{
            maskImage: 'linear-gradient(to right, transparent 0%, black 35%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 35%)',
          }}
        >
          <ProceduralSvg {...apiCircuitSpec.options} decorative className="h-full w-full" />
        </div>

        <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 font-mono-zine text-[11px] text-indigo-300 uppercase">
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              Programmable Finance API
            </span>
            <h3 className="text-3xl font-bold tracking-tight text-white">
              Automate payouts, sweeps, and reconciliation in code.
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              Idempotent REST endpoints, signed Ed25519 webhooks, and sandbox environments with
              deterministic test ledgers.
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs text-indigo-200">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                TypeScript &amp; Go SDKs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Sub-120ms webhook delivery
              </span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <pre className="overflow-x-auto rounded-xl border border-white/10 bg-[#080A14]/90 p-5 font-mono-zine text-xs leading-relaxed text-indigo-100 shadow-2xl backdrop-blur-xs">
              <code>{`import { Vela } from '@vela-finance/sdk';

const vela = new Vela({ apiKey: process.env.VELA_SECRET });

// Sweep operating surplus above $500k into 4-week T-Bills
const sweep = await vela.treasury.createSweep({
  sourceAccountId: 'acct_ops_usd_01',
  retainBalanceCents: 50_000_000,
  instrument: 'US_TBILL_4W',
  idempotencyKey: 'sweep-2026-11-21',
});`}</code>
            </pre>
          </div>
        </div>
      </InspectableGraphic>

      {/* 9. CFO Testimonials (Squircle Mask Avatars) */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="max-w-xl">
          <span className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Customer Stories
          </span>
          <h3 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
            Trusted by finance teams managing $14B+ in runway.
          </h3>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((item) => {
            const avatarMaskSpec: GraphicSpec = {
              title: `${item.author} Organic Emblem`,
              usageNote: 'Squircle mask shape used as a distinctive portrait/brand avatar.',
              options: {
                type: 'mask',
                seed: item.seed,
                palette: item.palette,
                width: 120,
                height: 120,
                params: { shape: 'squircle', lobes: 4, smoothness: 0.8 },
                polish: { transparentBg: true },
              },
            };

            return (
              <figure
                key={item.author}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6"
              >
                <blockquote className="text-sm leading-relaxed text-slate-700">
                  “{item.quote}”
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-4">
                  <InspectableGraphic
                    spec={avatarMaskSpec}
                    onInspect={onInspect}
                    className="h-10 w-10 shrink-0"
                  >
                    <ProceduralSvg {...avatarMaskSpec.options} className="h-full w-full" />
                  </InspectableGraphic>
                  <div>
                    <p className="text-xs font-semibold text-slate-950">{item.author}</p>
                    <p className="text-[11px] text-slate-500">{item.role}</p>
                  </div>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </section>

      {/* 10. Pricing Tiers + Security + FAQ */}
      <section className="border-t border-slate-200/80 bg-slate-50/40 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-xl">
            <span className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Transparent Pricing
            </span>
            <h3 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
              Built to scale from seed to IPO.
            </h3>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col justify-between rounded-2xl border p-6 ${
                  plan.featured
                    ? 'border-indigo-600 bg-white ring-1 ring-indigo-600'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <span className="text-xs font-semibold text-slate-900">{plan.name}</span>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-3xl font-bold text-slate-950">{plan.price}</span>
                    <span className="text-xs text-slate-500">{plan.period}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">{plan.desc}</p>
                  <ul className="mt-6 space-y-2.5 text-xs text-slate-700">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <span
                  className={`mt-8 block rounded-lg py-2.5 text-center text-xs font-semibold ${
                    plan.featured
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-300 text-slate-900'
                  }`}
                >
                  Get Started
                </span>
              </div>
            ))}
          </div>

          {/* FAQ Grid */}
          <div className="mt-20 grid grid-cols-1 gap-8 border-t border-slate-200 pt-16 md:grid-cols-2">
            {FAQS.map((item) => (
              <div key={item.q}>
                <h4 className="text-sm font-semibold text-slate-950">{item.q}</h4>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.a}</p>
              </div>
            ))}
          </div>

          {/* Security Strip */}
          <div className="mt-14 flex flex-wrap items-center justify-between gap-6 border-t border-slate-200 pt-8 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2 font-medium text-slate-900">
              <Lock className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              SOC 2 Type II Certified · ISO 27001 · PCI-DSS Level 1
            </span>
            <span className="text-slate-500">
              Banking services provided by Evolve Bank &amp; Trust, Member FDIC.
            </span>
          </div>
        </div>
      </section>

      {/* 11. Seamless Wave Divider welded pixel-perfectly to edgeColor */}
      <InspectableGraphic
        spec={waveSpec}
        onInspect={onInspect}
        className="-mb-px h-24 w-full bg-slate-50/40 sm:h-32"
      >
        <ProceduralSvg {...waveSpec.options} className="block h-full w-full" />
      </InspectableGraphic>
      <div style={{ backgroundColor: waveEdgeColor }} className="px-6 py-20 text-white">
        <div className="mx-auto max-w-6xl text-center">
          <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Open a Vela treasury account in 10 minutes.
          </h3>
          <p className="mx-auto mt-2 max-w-md text-xs text-indigo-100/80">
            No monthly minimums. Dedicated onboarding for Series A+ finance teams.
          </p>
          <span className="mt-6 inline-block rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-indigo-950">
            Apply Now
          </span>
        </div>

        <footer className="mx-auto mt-16 grid max-w-6xl grid-cols-2 gap-8 border-t border-white/15 pt-10 text-xs text-indigo-100/75 sm:grid-cols-4">
          <div>
            <p className="font-semibold text-white">Products</p>
            <ul className="mt-3 space-y-2">
              <li>Checking &amp; Wires</li>
              <li>Treasury Bills</li>
              <li>Corporate Cards</li>
              <li>Bill Pay</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-white">Developers</p>
            <ul className="mt-3 space-y-2">
              <li>API Reference</li>
              <li>Webhooks</li>
              <li>Sandbox</li>
              <li>Status</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-white">Company</p>
            <ul className="mt-3 space-y-2">
              <li>About</li>
              <li>Security</li>
              <li>Careers</li>
              <li>Press</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-white">Legal</p>
            <ul className="mt-3 space-y-2">
              <li>Terms of Service</li>
              <li>Privacy Policy</li>
              <li>FDIC Disclosures</li>
              <li>Compliance</li>
            </ul>
          </div>
        </footer>
      </div>
    </div>
  );
}
