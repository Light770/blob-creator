import { CodeBlock } from './CodeBlock';

const CORE_API = [
  {
    fn: 'createSvg(options, exportOptions?)',
    ret: 'string',
    desc: 'Generates a minified, deterministic SVG string with collision-free <defs> IDs.',
  },
  {
    fn: 'createScene(options)',
    ret: 'SvgScene',
    desc: 'Returns the pure, DOM-free SvgScene AST (viewBox, defs, nodes, meta).',
  },
  {
    fn: 'createDataUri(options)',
    ret: 'string',
    desc: 'Returns a compact UTF-8 CSS url("data:image/svg+xml,...") background string.',
  },
  {
    fn: 'createClipPath(options)',
    ret: 'ClipPathExportResult',
    desc: 'Returns responsive objectBoundingBox <clipPath> markup & CSS rule for blobs and masks.',
  },
  {
    fn: 'createSet(options)',
    ret: 'GeneratedSetItem[]',
    desc: 'Generates 1–20 cohesive matching shapes with tight, balanced, or playful cohesion.',
  },
  {
    fn: 'generateHarmony(hex, mode, theme?)',
    ret: 'Palette',
    desc: 'Derives an accessible OKLCH Palette (analogous, complementary, split, triadic, monochrome).',
  },
  {
    fn: 'makeTonalRamp(hex, steps, spread?)',
    ret: 'string[]',
    desc: 'Builds a perceptually uniform OKLCH lightness ramp for layered graphics.',
  },
] as const;

const CLI_COMMANDS = [
  {
    cmd: 'npx blob-creator [studio]',
    desc: 'Launch the interactive local web Studio (flags: --port, --host, --no-open).',
  },
  {
    cmd: 'npx blob-creator generate <type>',
    desc: 'Render an SVG or cohesive set to stdout or disk (--seed, --palette, --width, --height, --param k=v, --set N, --out).',
  },
  {
    cmd: 'npx blob-creator list',
    desc: 'Print all 21 registered generator IDs, categories, and 14 curated palette IDs.',
  },
] as const;

export function ApiReference() {
  return (
    <section id="api" className="bg-zinc-50/50 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <span className="font-mono text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Reference
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            API, React &amp; CLI Reference
          </h2>
        </div>

        {/* Core Functions Table */}
        <div className="mt-8 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs font-semibold text-zinc-800">
            Core Entrypoint — <code className="text-indigo-700">import &#123; ... &#125; from &apos;blob-creator&apos;</code>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 text-[11px] text-zinc-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Function</th>
                  <th className="px-4 py-2.5 font-semibold">Returns</th>
                  <th className="px-4 py-2.5 font-semibold">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {CORE_API.map((row) => (
                  <tr key={row.fn} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-3 font-mono font-medium text-zinc-950 whitespace-nowrap">
                      {row.fn}
                    </td>
                    <td className="px-4 py-3 font-mono text-indigo-700 whitespace-nowrap">
                      {row.ret}
                    </td>
                    <td className="px-4 py-3 text-zinc-600">{row.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* React & CLI Grid */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-zinc-950">
              React Subpath (<code className="text-xs text-indigo-700">blob-creator/react</code>)
            </h3>
            <p className="text-xs leading-relaxed text-zinc-600">
              Renders directly from the <code className="font-mono">SvgScene</code> AST with
              zero <code className="font-mono">dangerouslySetInnerHTML</code> and full SSR support.
              <code className="font-mono">react</code> is an optional peer dependency.
            </p>
            <CodeBlock
              compact
              language="tsx"
              title="Props"
              code={`<ProceduralSvg
  type="constellation"
  seed="ai-graph-01"
  palette="midnight-aurora"
  width={1000}
  height={600}
  params={{ layout: 'cluster', curvedEdges: true }}
  polish={{ transparentBg: true, motion: 'float' }}
  className="w-full h-auto"
/>`}
            />
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-zinc-950">CLI Commands</h3>
            <p className="text-xs leading-relaxed text-zinc-600">
              Zero-dependency Node 18+ CLI bundled inside the package.
            </p>
            <div className="flex flex-col divide-y divide-zinc-100 rounded-xl border border-zinc-200">
              {CLI_COMMANDS.map((c) => (
                <div key={c.cmd} className="p-3">
                  <code className="text-xs font-semibold text-indigo-700">
                    {c.cmd}
                  </code>
                  <p className="mt-1 text-xs text-zinc-600">{c.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

