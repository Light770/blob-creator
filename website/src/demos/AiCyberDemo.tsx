import { Activity, Cpu, Lock, Network, Server, ShieldCheck, Terminal, Zap } from 'lucide-react';
import { ProceduralSvg } from 'blob-creator/react';
import type { GraphicSpec } from '../components/CodeModal';
import { InspectableGraphic } from '../components/InspectableGraphic';

interface DemoProps {
  onInspect: (spec: GraphicSpec) => void;
}

const METRICS = [
  { label: 'Median TTFT', value: '14.2 ms' },
  { label: 'Fabric Interconnect', value: '400 Gbps IB' },
  { label: 'Cold Start', value: '< 850 ms' },
  { label: 'Global Uptime', value: '99.99%' },
] as const;

const REGIONS = [
  { region: 'us-east-1 (Virginia)', gpus: 'H200 SXM · 256 avail', latency: '11.4 ms', status: 'Operational' },
  { region: 'eu-west-2 (Frankfurt)', gpus: 'H200 SXM · 192 avail', latency: '14.2 ms', status: 'Operational' },
  { region: 'ap-northeast-1 (Tokyo)', gpus: 'H100 NVL · 128 avail', latency: '18.9 ms', status: 'Operational' },
  { region: 'us-west-2 (Oregon)', gpus: 'B200 · 64 avail', latency: '12.8 ms', status: 'Operational' },
] as const;

const GPU_TIERS = [
  { name: 'NVIDIA B200', vram: '192 GB HBM3e', bw: '8.0 TB/s', price: '$4.10 / hr' },
  { name: 'NVIDIA H200 SXM', vram: '141 GB HBM3e', bw: '4.8 TB/s', price: '$2.85 / hr' },
  { name: 'NVIDIA H100 NVL', vram: '94 GB HBM3', bw: '3.9 TB/s', price: '$1.95 / hr' },
  { name: 'NVIDIA L40S', vram: '48 GB GDDR6', bw: '864 GB/s', price: '$0.78 / hr' },
] as const;

const BENCHMARKS = [
  { model: 'Llama-3.3 70B Instruct (FP8)', speed: '412 tok/s', ttft: '16 ms', pct: '92%' },
  { model: 'DeepSeek-R1 671B (FP8)', speed: '286 tok/s', ttft: '24 ms', pct: '74%' },
  { model: 'Qwen-2.5 Coder 32B (FP8)', speed: '540 tok/s', ttft: '11 ms', pct: '98%' },
  { model: 'Mistral Large 2 123B', speed: '348 tok/s', ttft: '19 ms', pct: '84%' },
] as const;

const MODELS = [
  { name: 'DeepSeek-R1 671B', context: '128K ctx', price: '$0.45 / 1M', tag: 'Reasoning' },
  { name: 'Llama-3.3 70B', context: '128K ctx', price: '$0.18 / 1M', tag: 'General' },
  { name: 'Qwen-2.5 Coder 32B', context: '64K ctx', price: '$0.12 / 1M', tag: 'Code' },
  { name: 'Flux.1 Pro', context: '1024px', price: '$0.015 / img', tag: 'Vision' },
  { name: 'Whisper-v3 Turbo', context: 'Real-time', price: '$0.002 / min', tag: 'Audio' },
  { name: 'BGE-M3 Embeddings', context: '8K ctx', price: '$0.01 / 1M', tag: 'Retrieval' },
] as const;

export function AiCyberDemo({ onInspect }: DemoProps) {
  const meshHeroSpec: GraphicSpec = {
    title: 'Centered Perspective Horizon Grid',
    usageNote: 'Full-bleed dead-center vanishing-point floor anchored behind the dark hero.',
    darkPreview: true,
    options: {
      type: 'mesh',
      seed: 'kestrel-horizon-01',
      palette: 'cyber-mint',
      width: 1440,
      height: 520,
      params: { mode: 'perspective', density: 18, depth: 0.65, horizon: 0.3, opacity: 0.45, fadeEdge: true },
      bleed: { top: 0, right: 0.08, bottom: 0.08, left: 0.08 },
      fit: 'cover',
      polish: { transparentBg: true },
    },
  };

  const circuitSideSpec: GraphicSpec = {
    title: 'Edge-Bleeding Silicon Hub',
    usageNote: 'Radial PCB traces bleeding off the right edge with soft interior alpha fade.',
    darkPreview: true,
    options: {
      type: 'circuit',
      seed: 'kestrel-h200-08',
      palette: 'cyber-mint',
      width: 720,
      height: 520,
      params: { layout: 'radial', traces: 22, nodeStyle: 'ring', hubSize: 0.22, fadeEdge: false },
      bleed: { top: 0.1, right: 0.16, bottom: 0.1, left: 0 },
      fit: 'cover',
      polish: { transparentBg: true },
    },
  };

  const constellationSpec: GraphicSpec = {
    title: 'Distributed Inference Topology',
    usageNote:
      'Clustered node constellation rendered on a clean dark surface with zero competing background pattern.',
    darkPreview: true,
    options: {
      type: 'constellation',
      seed: 'kestrel-mesh-12',
      palette: 'midnight-aurora',
      width: 680,
      height: 400,
      params: { layout: 'cluster', nodes: 26, connectDist: 0.28, curvedEdges: true, showHalos: true },
      polish: { transparentBg: true },
    },
  };

  const dotfieldSpec: GraphicSpec = {
    title: 'Throughput Vector Field',
    usageNote: 'Subtle flow-field dashes dedicated exclusively to the FP8 benchmarks band.',
    darkPreview: true,
    options: {
      type: 'dotfield',
      seed: 'kestrel-flow-31',
      palette: 'cyber-mint',
      width: 1440,
      height: 440,
      params: { mode: 'flow-dashes', density: 20, dotScale: 1.0, fadeEdge: true },
      bleed: 0.08,
      fit: 'cover',
      polish: { transparentBg: true },
    },
  };

  const auroraCatalogSpec: GraphicSpec = {
    title: 'Ambient Model Catalog Glow',
    usageNote: 'Full-width dark aurora lighting behind serverless model cards.',
    darkPreview: true,
    options: {
      type: 'aurora',
      seed: 'kestrel-models-09',
      palette: 'cyber-mint',
      width: 1440,
      height: 540,
      params: { orbs: 3, blur: 130, intensity: 0.34, layout: 'ribbon' },
      bleed: 0.1,
      fit: 'cover',
      polish: { transparentBg: true },
    },
  };

  const isoRackSpec: GraphicSpec = {
    title: 'Isometric NVLink Pod Architecture',
    usageNote: 'Stacked isometric compute nodes representing 8×H200 NVSwitch pods.',
    darkPreview: true,
    options: {
      type: 'isometric',
      seed: 'kestrel-pod-08',
      palette: 'cyber-mint',
      width: 560,
      height: 460,
      params: { layout: 'tower', blocks: 6, spacing: 0.24, style: 'outlined', strokeWidth: 1.4 },
      polish: { transparentBg: true },
    },
  };

  const ringsSpec: GraphicSpec = {
    title: 'Zero-Trust Perimeter Radar',
    usageNote: 'Concentric radar crosshair illustrating VPC isolation & hardware attestation.',
    darkPreview: true,
    options: {
      type: 'rings',
      seed: 'kestrel-radar-19',
      palette: 'cyber-mint',
      width: 440,
      height: 440,
      params: { style: 'radar', rings: 9, accents: 5, strokeWidth: 1.5, fadeEdge: true },
      polish: { transparentBg: true },
    },
  };

  const ribbonCtaSpec: GraphicSpec = {
    title: 'Fiber-Optic Backbone Ribbon',
    usageNote: 'Luminous emerald moiré strands flowing behind the enterprise cluster CTA.',
    darkPreview: true,
    options: {
      type: 'ribbon',
      seed: 'kestrel-fiber-22',
      palette: 'cyber-mint',
      width: 1440,
      height: 300,
      params: { strands: 16, waves: 2, amplitude: 28, trailingEnds: false, fadeEdge: true },
      bleed: 0.08,
      fit: 'cover',
      polish: { transparentBg: true },
    },
  };

  return (
    <div className="bg-[#08090C] text-zinc-100">
      {/* 1. Header */}
      <header className="border-b border-white/10">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-8">
            <span className="flex items-center gap-2 font-mono-zine text-sm font-bold tracking-wider text-white">
              <Cpu className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              KESTREL
            </span>
            <nav className="hidden items-center gap-6 text-xs text-zinc-400 md:flex">
              <span>H200 Clusters</span>
              <span>Serverless API</span>
              <span>Benchmarks</span>
              <span>Security</span>
              <span>Pricing</span>
            </nav>
          </div>
          <span className="border border-emerald-400/40 bg-emerald-400/10 px-3.5 py-1.5 font-mono-zine text-xs text-emerald-300">
            Launch Console →
          </span>
        </div>
      </header>

      {/* 2. Hero: Centered Perspective Grid truly behind at bottom */}
      <InspectableGraphic
        spec={meshHeroSpec}
        onInspect={onInspect}
        buttonPosition="bottom-right"
        className="overflow-hidden border-b border-white/10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-72 opacity-60"
        >
          <ProceduralSvg {...meshHeroSpec.options} decorative className="h-full w-full" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-6 pt-24 pb-32 text-center">
          <span className="inline-flex items-center gap-2 border border-white/15 bg-white/5 px-3 py-1 font-mono-zine text-[11px] text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            NVIDIA H200 &amp; B200 INSTANCES LIVE
          </span>

          <h2 className="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-6xl">
            Sub-20ms inference on dedicated GPU fabric.
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-zinc-400">
            Deploy custom weights, speculative decoding, and multi-node vLLM clusters with cold
            starts under 850ms across 4 global regions.
          </p>

          <div className="mx-auto mt-8 inline-flex items-center gap-3 border border-white/15 bg-zinc-950/90 px-4 py-3 font-mono-zine text-xs text-zinc-200 backdrop-blur-xs">
            <Terminal className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>$ kestrel deploy --gpu h200 --region eu-west-2</span>
          </div>
        </div>
      </InspectableGraphic>

      {/* 3. Live Fabric Telemetry Bar */}
      <div className="border-b border-white/10 bg-white/[0.02]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-white/10 sm:grid-cols-4">
          {METRICS.map((m) => (
            <div key={m.label} className="px-6 py-6">
              <p className="font-mono-zine text-[10.5px] text-zinc-500 uppercase">{m.label}</p>
              <p className="mt-1 font-mono-zine text-2xl font-bold text-white">{m.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Cluster Availability + Right-Side Silicon Hub */}
      <InspectableGraphic
        spec={circuitSideSpec}
        onInspect={onInspect}
        className="overflow-hidden border-b border-white/10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-0 hidden w-[44%] opacity-45 lg:block"
          style={{
            maskImage: 'linear-gradient(to right, transparent 0%, black 32%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 32%)',
          }}
        >
          <ProceduralSvg {...circuitSideSpec.options} decorative className="h-full w-full" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-6 py-24">
          <div className="max-w-2xl">
            <span className="font-mono-zine text-[11px] text-emerald-400 uppercase">
              Global Availability
            </span>
            <h3 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              Bare-metal InfiniBand interconnects.
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Non-blocking 3.2 Tbps Quantum-2 InfiniBand fabrics per 8-GPU node with direct RDMA
              and local NVMe weight caching.
            </p>

            <div className="mt-8 overflow-x-auto border border-white/10 bg-zinc-950/85 backdrop-blur-xs">
              <table className="w-full text-left font-mono-zine text-xs">
                <thead className="border-b border-white/10 text-[10px] text-zinc-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Region</th>
                    <th className="px-4 py-3">Capacity</th>
                    <th className="px-4 py-3">P50 TTFT</th>
                    <th className="px-4 py-3">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {REGIONS.map((r) => (
                    <tr key={r.region}>
                      <td className="px-4 py-3 text-white">{r.region}</td>
                      <td className="px-4 py-3 text-zinc-400">{r.gpus}</td>
                      <td className="px-4 py-3 text-emerald-300">{r.latency}</td>
                      <td className="px-4 py-3 text-emerald-400">{r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </InspectableGraphic>

      {/* 5. GPU Pricing Matrix */}
      <section className="border-b border-white/10 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono-zine text-[11px] text-emerald-400 uppercase">
                On-Demand Compute
              </span>
              <h3 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                Per-second billing with zero egress fees.
              </h3>
            </div>
            <span className="font-mono-zine text-xs text-zinc-400">
              Reserved 64–512 GPU pods available up to 42% off
            </span>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GPU_TIERS.map((gpu) => (
              <div key={gpu.name} className="border border-white/10 bg-white/[0.02] p-5">
                <p className="font-mono-zine text-xs font-semibold text-white">{gpu.name}</p>
                <p className="mt-3 font-mono-zine text-2xl font-bold text-emerald-300">
                  {gpu.price}
                </p>
                <div className="mt-4 space-y-1 border-t border-white/10 pt-3 font-mono-zine text-[11px] text-zinc-400">
                  <p>{gpu.vram}</p>
                  <p>Memory BW: {gpu.bw}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Multi-Region Inference Fabric (Clean Dark Surface — NO overlapping dotfield!) */}
      <section className="border-b border-white/10 py-24">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 font-mono-zine text-[11px] text-emerald-400 uppercase">
              <Network className="h-3.5 w-3.5" aria-hidden="true" />
              Anycast Mesh Routing
            </span>
            <h3 className="text-2xl font-bold text-white sm:text-3xl">
              KV-cache aware routing across continents.
            </h3>
            <p className="text-sm leading-relaxed text-zinc-400">
              Our edge scheduler pins multi-turn conversations to warm prefix caches, cutting
              prefill latency by 68% while failing over automatically if a cluster saturates.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-2 font-mono-zine text-xs">
              <div className="border border-white/10 bg-white/[0.02] p-3.5">
                <p className="text-zinc-500">PREFIX HIT RATE</p>
                <p className="mt-1 text-lg font-bold text-emerald-300">91.4%</p>
              </div>
              <div className="border border-white/10 bg-white/[0.02] p-3.5">
                <p className="text-zinc-500">FAILOVER SLA</p>
                <p className="mt-1 text-lg font-bold text-white">&lt; 40 ms</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <InspectableGraphic
              spec={constellationSpec}
              onInspect={onInspect}
              className="h-80 w-full border border-white/10 bg-[#0B0E16]"
            >
              <ProceduralSvg {...constellationSpec.options} className="h-full w-full" />
            </InspectableGraphic>
          </div>
        </div>
      </section>

      {/* 7. Verified FP8 Benchmarks (Dedicated Dotfield Band — no competing foreground SVG!) */}
      <InspectableGraphic
        spec={dotfieldSpec}
        onInspect={onInspect}
        buttonPosition="bottom-right"
        className="overflow-hidden border-b border-white/10 py-24"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-25">
          <ProceduralSvg {...dotfieldSpec.options} decorative className="h-full w-full" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-6">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 font-mono-zine text-[11px] text-emerald-400 uppercase">
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              Verified Benchmarks
            </span>
            <h3 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              FP8 TensorRT-LLM throughput out of the box.
            </h3>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {BENCHMARKS.map((b) => (
              <div
                key={b.model}
                className="space-y-3 border border-white/10 bg-[#08090C]/90 p-5 backdrop-blur-xs"
              >
                <div className="flex items-baseline justify-between font-mono-zine text-xs">
                  <span className="text-white">{b.model}</span>
                  <span className="text-emerald-300">{b.speed}</span>
                </div>
                <div className="h-1.5 w-full bg-white/10">
                  <div className="h-full bg-emerald-400" style={{ width: b.pct }} />
                </div>
                <div className="flex justify-between font-mono-zine text-[10.5px] text-zinc-500">
                  <span>8× H200 SXM · Speculative Decode</span>
                  <span>P50 TTFT: {b.ttft}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </InspectableGraphic>

      {/* 8. Serverless Model Catalog (Dark Aurora Ambient Glow) */}
      <InspectableGraphic
        spec={auroraCatalogSpec}
        onInspect={onInspect}
        className="overflow-hidden border-b border-white/10 py-24"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-50">
          <ProceduralSvg {...auroraCatalogSpec.options} decorative className="h-full w-full" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-6">
          <span className="inline-flex items-center gap-1.5 font-mono-zine text-[11px] text-emerald-400 uppercase">
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            Serverless Endpoints
          </span>
          <h3 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            OpenAI-compatible endpoints for frontier open weights.
          </h3>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODELS.map((m) => (
              <div
                key={m.name}
                className="flex flex-col justify-between border border-white/10 bg-[#08090C]/85 p-5 backdrop-blur-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-mono-zine text-xs font-semibold text-white">{m.name}</p>
                  <span className="border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 font-mono-zine text-[10px] text-emerald-300">
                    {m.tag}
                  </span>
                </div>
                <div className="mt-6 flex items-baseline justify-between border-t border-white/10 pt-3 font-mono-zine text-[11px]">
                  <span className="text-zinc-400">{m.context}</span>
                  <span className="text-emerald-300">{m.price}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </InspectableGraphic>

      {/* 9. SDK & Pod Architecture (Isometric Rack Tower) */}
      <section className="border-b border-white/10 py-24">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 font-mono-zine text-[11px] text-emerald-400 uppercase">
              <Server className="h-3.5 w-3.5" aria-hidden="true" />
              Drop-In SDK
            </span>
            <h3 className="text-2xl font-bold text-white sm:text-3xl">
              Swap one base URL to cut inference bills by 60%.
            </h3>
            <pre className="overflow-x-auto border border-white/10 bg-zinc-950 p-5 font-mono-zine text-xs leading-relaxed text-zinc-200">
              <code>{`import OpenAI from 'openai';

const client = new OpenAI({
  baseURL: 'https://api.kestrel.compute/v1',
  apiKey: process.env.KESTREL_API_KEY,
});

const stream = await client.chat.completions.create({
  model: 'deepseek-r1-671b-fp8',
  messages: [{ role: 'user', content: 'Optimize CUDA kernel...' }],
  stream: true,
});`}</code>
            </pre>
          </div>

          <div className="flex justify-center lg:col-span-5">
            <InspectableGraphic spec={isoRackSpec} onInspect={onInspect} className="h-80 w-full">
              <ProceduralSvg {...isoRackSpec.options} className="h-full w-full" />
            </InspectableGraphic>
          </div>
        </div>
      </section>

      {/* 10. Zero-Trust Security + Radar Split */}
      <section className="border-b border-white/10 py-24">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 lg:grid-cols-12">
          <div className="flex justify-center lg:col-span-5">
            <InspectableGraphic spec={ringsSpec} onInspect={onInspect} className="h-72 w-72">
              <ProceduralSvg {...ringsSpec.options} className="h-full w-full" />
            </InspectableGraphic>
          </div>

          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 font-mono-zine text-[11px] text-emerald-400 uppercase">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Confidential Computing
            </span>
            <h3 className="text-2xl font-bold text-white sm:text-3xl">
              Hardware-attested enclaves for proprietary weights.
            </h3>
            <p className="max-w-lg text-sm leading-relaxed text-zinc-400">
              Weights are decrypted exclusively inside NVIDIA Confidential Compute memory. Zero
              prompt retention, AWS PrivateLink peering, and SOC 2 Type II compliance.
            </p>
            <div className="flex flex-wrap gap-3 pt-2 font-mono-zine text-[11px] text-zinc-300">
              <span className="inline-flex items-center gap-1.5 border border-white/10 px-3 py-1.5">
                <Lock className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                SOC 2 Type II
              </span>
              <span className="border border-white/10 px-3 py-1.5">HIPAA BAA</span>
              <span className="border border-white/10 px-3 py-1.5">AWS PrivateLink</span>
              <span className="border border-white/10 px-3 py-1.5">Zero Data Retention</span>
            </div>
          </div>
        </div>
      </section>

      {/* 11. Enterprise Cluster CTA (Fiber-Optic Ribbon) */}
      <InspectableGraphic
        spec={ribbonCtaSpec}
        onInspect={onInspect}
        className="overflow-hidden border-b border-white/10 py-24 text-center"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-45">
          <ProceduralSvg {...ribbonCtaSpec.options} decorative className="h-full w-full" />
        </div>
        <div className="relative z-10 mx-auto max-w-2xl px-6">
          <span className="font-mono-zine text-[11px] text-emerald-400 uppercase">
            Dedicated Clusters
          </span>
          <h3 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
            Reserve a 256-GPU H200 cluster in 48 hours.
          </h3>
          <p className="mt-3 text-sm text-zinc-400">
            Direct Slack channel with our CUDA &amp; InfiniBand systems engineers.
          </p>
          <span className="mt-7 inline-block border border-emerald-400 bg-emerald-400 px-6 py-3 font-mono-zine text-xs font-bold text-zinc-950">
            Request Cluster Quote →
          </span>
        </div>
      </InspectableGraphic>

      {/* 12. Dark Multi-Column Footer */}
      <footer className="px-6 py-14 font-mono-zine text-xs text-zinc-500">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 sm:grid-cols-4">
          <div>
            <p className="text-white">COMPUTE</p>
            <ul className="mt-3 space-y-2">
              <li>H200 SXM Pods</li>
              <li>B200 Reservations</li>
              <li>Serverless API</li>
              <li>Spot Instances</li>
            </ul>
          </div>
          <div>
            <p className="text-white">RESOURCES</p>
            <ul className="mt-3 space-y-2">
              <li>Documentation</li>
              <li>FP8 Benchmarks</li>
              <li>System Status</li>
              <li>Changelog</li>
            </ul>
          </div>
          <div>
            <p className="text-white">SECURITY</p>
            <ul className="mt-3 space-y-2">
              <li>Trust Center</li>
              <li>Confidential GPUs</li>
              <li>PrivateLink</li>
              <li>DPA &amp; BAA</li>
            </ul>
          </div>
          <div>
            <p className="text-white">REGIONS</p>
            <ul className="mt-3 space-y-2">
              <li>us-east-1 Virginia</li>
              <li>us-west-2 Oregon</li>
              <li>eu-west-2 Frankfurt</li>
              <li>ap-northeast-1 Tokyo</li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
