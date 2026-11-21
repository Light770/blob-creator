import { Check, Copy, X } from 'lucide-react';

export type ExportTab = 'svg' | 'jsx' | 'css' | 'clip';

interface ExportCodeDrawerProps {
  activeTab: ExportTab;
  minifySvg: boolean;
  activeCode: string;
  byteSize: number;
  copyState: 'idle' | 'copied' | 'failed';
  onTabChange: (tab: ExportTab) => void;
  onMinifyChange: (minify: boolean) => void;
  onCopy: () => void;
  onClose: () => void;
}

const TABS: readonly { id: ExportTab; label: string }[] = [
  { id: 'svg', label: 'SVG' },
  { id: 'jsx', label: 'React JSX' },
  { id: 'css', label: 'CSS' },
  { id: 'clip', label: 'Clip-Path' },
];

export function ExportCodeDrawer({
  activeTab,
  minifySvg,
  activeCode,
  byteSize,
  copyState,
  onTabChange,
  onMinifyChange,
  onCopy,
  onClose,
}: ExportCodeDrawerProps) {
  return (
    <div className="border-b border-zinc-200 bg-zinc-50 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Export code format"
          className="inline-flex items-center rounded-lg bg-zinc-200/70 p-0.5"
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={activeTab === tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`min-h-[26px] rounded-md px-2 text-[11px] font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-white text-zinc-950 shadow-2xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'svg' && (
            <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-zinc-600">
              <input
                type="checkbox"
                checked={minifySvg}
                onChange={(e) => onMinifyChange(e.target.checked)}
                className="h-3.5 w-3.5 accent-zinc-900"
              />
              Min
            </label>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close code preview"
            className="inline-flex min-h-[26px] min-w-[26px] items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="code-surface-dark relative overflow-hidden rounded-xl border border-zinc-800">
        <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] text-zinc-400">
          <span className="font-mono uppercase">{activeTab}</span>
          <span className="tabular-nums">{(byteSize / 1024).toFixed(2)} KB</span>
        </div>
        <pre
          tabIndex={0}
          className="max-h-44 overflow-auto p-3 font-mono text-[11px] leading-relaxed text-zinc-200"
        >
          <code>{activeCode}</code>
        </pre>
        <div className="flex justify-end border-t border-white/10 px-2.5 py-1.5">
          <button
            type="button"
            data-copied={copyState === 'copied' ? '' : undefined}
            data-failed={copyState === 'failed' ? '' : undefined}
            onClick={onCopy}
            className="inline-flex min-h-[28px] items-center gap-1.5 rounded-md bg-white/10 px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white/20"
          >
            {copyState === 'copied' ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Copy {activeTab.toUpperCase()}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

