import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { CreateElementOptions } from 'blob-creator';
import { ProceduralSvg } from 'blob-creator/react';
import { CodeBlock } from './CodeBlock';

export interface GraphicSpec {
  title: string;
  usageNote: string;
  options: CreateElementOptions;
  darkPreview?: boolean;
}

interface CodeModalProps {
  spec: GraphicSpec | null;
  onClose: () => void;
}

function buildReactSnippet(opts: CreateElementOptions): string {
  const lines = [
    `import { ProceduralSvg } from 'blob-creator/react';`,
    ``,
    `<ProceduralSvg`,
    `  type="${opts.type}"`,
  ];
  if (opts.seed) lines.push(`  seed="${opts.seed}"`);
  if (typeof opts.palette === 'string') lines.push(`  palette="${opts.palette}"`);
  if (opts.width) lines.push(`  width={${opts.width}}`);
  if (opts.height) lines.push(`  height={${opts.height}}`);
  if (opts.params && Object.keys(opts.params).length > 0) {
    lines.push(`  params={${JSON.stringify(opts.params)}}`);
  }
  if (opts.bleed !== undefined) {
    lines.push(`  bleed={${JSON.stringify(opts.bleed)}}`);
  }
  if (opts.fit) {
    lines.push(`  fit="${opts.fit}"`);
  }
  if (opts.polish && Object.keys(opts.polish).length > 0) {
    lines.push(`  polish={${JSON.stringify(opts.polish)}}`);
  }
  lines.push(`  className="h-full w-full"`, `/>`);
  return lines.join('\n');
}

function buildJsSnippet(opts: CreateElementOptions): string {
  const clean: Record<string, unknown> = { type: opts.type };
  if (opts.seed) clean.seed = opts.seed;
  if (opts.palette) clean.palette = opts.palette;
  if (opts.width) clean.width = opts.width;
  if (opts.height) clean.height = opts.height;
  if (opts.params && Object.keys(opts.params).length > 0) clean.params = opts.params;
  if (opts.bleed !== undefined) clean.bleed = opts.bleed;
  if (opts.fit) clean.fit = opts.fit;
  if (opts.polish && Object.keys(opts.polish).length > 0) clean.polish = opts.polish;

  return `import { createSvg } from 'blob-creator';

const svg = createSvg(${JSON.stringify(clean, null, 2)});`;
}

function buildCliSnippet(opts: CreateElementOptions): string {
  const parts = [`npx blob-creator generate ${opts.type}`];
  if (opts.seed) parts.push(`--seed ${opts.seed}`);
  if (typeof opts.palette === 'string') parts.push(`--palette ${opts.palette}`);
  if (opts.width) parts.push(`--width ${opts.width}`);
  if (opts.height) parts.push(`--height ${opts.height}`);
  if (opts.polish?.transparentBg === true) parts.push(`--transparent`);
  if (opts.polish?.transparentBg === false) parts.push(`--no-transparent`);
  if (opts.params) {
    for (const [k, v] of Object.entries(opts.params)) {
      parts.push(`--param ${k}=${String(v)}`);
    }
  }
  parts.push(`--out ${opts.type}.svg`);
  return parts.join(' \\\n  ');
}

export function CodeModal({ spec, onClose }: CodeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<'react' | 'js' | 'cli'>('react');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (spec && !dialog.open) {
      dialog.showModal();
    } else if (!spec && dialog.open) {
      dialog.close();
    }
  }, [spec]);

  if (!spec) return null;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90vh] w-[min(92vw,720px)] overflow-hidden border border-black/20 bg-[#F6F5F1] p-0 text-[#111111] shadow-2xl backdrop:bg-[#111111]/60 backdrop:backdrop-blur-xs"
    >
      <div className="flex items-center justify-between border-b border-black/15 px-6 py-4">
        <div>
          <span className="font-mono-zine text-[10px] tracking-widest text-[#E63218] uppercase">
            {spec.options.type}
          </span>
          <h3 className="font-display text-base font-bold">{spec.title}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close code modal"
          className="inline-flex h-8 w-8 items-center justify-center text-[#64635E] transition-colors hover:text-[#111111]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex max-h-[calc(90vh-68px)] flex-col gap-5 overflow-y-auto p-6">
        <div
          className={`flex h-44 w-full items-center justify-center overflow-hidden p-4 ${
            spec.darkPreview ? 'bg-[#111111]' : 'bg-white'
          }`}
        >
          <ProceduralSvg {...spec.options} className="h-full w-full max-w-[340px]" />
        </div>

        <div className="flex items-center justify-between border-b border-black/15 pb-3">
          <div role="tablist" className="flex items-center gap-5">
            {(
              [
                { id: 'react', label: 'React' },
                { id: 'js', label: 'TypeScript' },
                { id: 'cli', label: 'CLI' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`font-mono-zine text-xs transition-colors ${
                  tab === t.id
                    ? 'font-semibold text-[#E63218]'
                    : 'text-[#64635E] hover:text-[#111111]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <span className="font-mono-zine text-[11px] text-[#64635E]">
            {spec.options.seed ?? 'blob-01'}
          </span>
        </div>

        {tab === 'react' && (
          <CodeBlock code={buildReactSnippet(spec.options)} title="React" language="tsx" compact />
        )}
        {tab === 'js' && (
          <CodeBlock code={buildJsSnippet(spec.options)} title="TypeScript" language="ts" compact />
        )}
        {tab === 'cli' && (
          <CodeBlock code={buildCliSnippet(spec.options)} title="CLI" language="bash" compact />
        )}
      </div>
    </dialog>
  );
}
