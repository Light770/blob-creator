import { useCallback, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { CURATED_PALETTES } from 'blob-creator';

export function PaletteShowcase() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = useCallback(async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1400);
    } catch {
      // ignore
    }
  }, []);

  return (
    <section id="palettes" className="border-b border-zinc-200/80 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <span className="font-mono text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            OKLCH Color System
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            14 curated designer palettes
          </h2>
          <p className="mt-2 text-sm text-zinc-600">
            Pass any palette ID directly as <code className="font-mono text-xs">palette: &apos;midnight-aurora&apos;</code>{' '}
            or generate custom harmonies from your brand hex via{' '}
            <code className="font-mono text-xs">generateHarmony()</code>. Click any card to copy its ID.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {CURATED_PALETTES.map((pal) => {
            const isTransparent = pal.background === 'transparent';
            const copied = copiedId === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => handleCopy(pal.id)}
                className="group flex flex-col gap-2.5 rounded-xl border border-zinc-200 bg-white p-3.5 text-left transition-all hover:border-zinc-400 hover:shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-zinc-900">
                    {pal.name}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600">
                    {copied ? (
                      <>
                        <Check className="h-2.5 w-2.5 text-emerald-600" aria-hidden="true" />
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

                <div className="flex h-8 w-full overflow-hidden rounded-lg border border-black/10">
                  <span
                    className={`w-8 shrink-0 border-r border-black/10 ${
                      isTransparent ? 'checker-bg' : ''
                    }`}
                    style={
                      isTransparent ? undefined : { backgroundColor: pal.background }
                    }
                    title={`Background: ${pal.background}`}
                  />
                  {pal.colors.slice(0, 4).map((hex, i) => (
                    <span
                      key={`${pal.id}-${i}`}
                      className="flex-1"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

