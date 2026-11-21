import {
  ArrowLeftRight,
  Grid2x2,
  LayoutGrid,
  Moon,
  Ratio,
  Redo2,
  Shuffle,
  Sun,
  Undo2,
} from 'lucide-react';
import { SIZE_OPTIONS } from '../state/useStudioState';
import type { PreviewContextMode, PreviewSurface } from '../state/urlState';

const CONTEXT_MODES: readonly { id: PreviewContextMode; label: string }[] = [
  { id: 'element', label: 'Element' },
  { id: 'grid', label: 'Set Grid' },
  { id: 'hero', label: 'Hero' },
  { id: 'features', label: 'Feature Set' },
  { id: 'bento', label: 'Bento' },
  { id: 'divider', label: 'Divider' },
  { id: 'mask', label: 'Mask' },
];

interface StageToolbarProps {
  seed: string;
  setCount: number;
  canUndoSeed: boolean;
  canRedoSeed: boolean;
  sizeId: string;
  customWidth: number;
  customHeight: number;
  surface: PreviewSurface;
  contextMode: PreviewContextMode;
  onSeedChange: (seed: string) => void;
  onShuffleSeed: () => void;
  onUndoSeed: () => void;
  onRedoSeed: () => void;
  onSizeChange: (sizeId: string) => void;
  onCustomWidthChange: (w: number) => void;
  onCustomHeightChange: (h: number) => void;
  onSwapOrientation: () => void;
  onSurfaceChange: (surface: PreviewSurface) => void;
  onContextModeChange: (mode: PreviewContextMode) => void;
}

export function StageToolbar({
  seed,
  setCount,
  canUndoSeed,
  canRedoSeed,
  sizeId,
  customWidth,
  customHeight,
  surface,
  contextMode,
  onSeedChange,
  onShuffleSeed,
  onUndoSeed,
  onRedoSeed,
  onSizeChange,
  onCustomWidthChange,
  onCustomHeightChange,
  onSwapOrientation,
  onSurfaceChange,
  onContextModeChange,
}: StageToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-white px-4 py-2">
      {/* Seed Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onShuffleSeed}
          className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg bg-zinc-900 px-2.5 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-zinc-800"
        >
          <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Shuffle</span>
          <kbd className="hidden rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] text-zinc-200 sm:inline">
            Space
          </kbd>
        </button>

        <div className="flex items-center rounded-lg border border-zinc-200 bg-zinc-50">
          <button
            type="button"
            onClick={onUndoSeed}
            aria-label="Previous seed"
            aria-disabled={!canUndoSeed}
            onKeyDown={(e) => {
              if (!canUndoSeed && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
              }
            }}
            className={`inline-flex min-h-[28px] min-w-[26px] items-center justify-center rounded-l-md transition-colors ${
              canUndoSeed
                ? 'text-zinc-700 hover:bg-zinc-200/70'
                : 'cursor-not-allowed text-zinc-300'
            }`}
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRedoSeed}
            aria-label="Next seed"
            aria-disabled={!canRedoSeed}
            onKeyDown={(e) => {
              if (!canRedoSeed && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
              }
            }}
            className={`inline-flex min-h-[28px] min-w-[26px] items-center justify-center border-r border-zinc-200 transition-colors ${
              canRedoSeed
                ? 'text-zinc-700 hover:bg-zinc-200/70'
                : 'cursor-not-allowed text-zinc-300'
            }`}
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <label htmlFor="seed-input" className="visually-hidden">
            Deterministic seed
          </label>
          <input
            id="seed-input"
            type="text"
            value={seed}
            onChange={(e) => onSeedChange(e.target.value)}
            maxLength={48}
            spellCheck={false}
            className="w-24 bg-transparent px-2 py-1 font-mono text-xs text-zinc-800 sm:w-28"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-1.5">
          <Ratio className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
          <label htmlFor="size-select" className="visually-hidden">
            Canvas aspect ratio
          </label>
          <select
            id="size-select"
            value={sizeId}
            onChange={(e) => onSizeChange(e.target.value)}
            className="min-h-[28px] bg-transparent pr-1 text-xs font-medium text-zinc-800"
          >
            {SIZE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onSwapOrientation}
            aria-label="Swap portrait and landscape orientation"
            title="Swap W ↔ H"
            className="inline-flex min-h-[24px] min-w-[24px] items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>

        {sizeId === 'custom' && (
          <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-xs">
            <label htmlFor="custom-w" className="visually-hidden">
              Custom width
            </label>
            <input
              id="custom-w"
              type="number"
              min={120}
              max={3840}
              step={20}
              value={customWidth}
              onChange={(e) => onCustomWidthChange(Number(e.target.value))}
              className="w-14 bg-transparent font-mono text-xs text-zinc-800"
            />
            <span aria-hidden="true" className="text-zinc-400">
              ×
            </span>
            <label htmlFor="custom-h" className="visually-hidden">
              Custom height
            </label>
            <input
              id="custom-h"
              type="number"
              min={120}
              max={3840}
              step={20}
              value={customHeight}
              onChange={(e) => onCustomHeightChange(Number(e.target.value))}
              className="w-14 bg-transparent font-mono text-xs text-zinc-800"
            />
          </div>
        )}
      </div>

      {/* Preview Mode & Surface Switchers */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Preview view mode"
          className="inline-flex flex-wrap items-center rounded-lg bg-zinc-100 p-0.5"
        >
          {CONTEXT_MODES.map((m) => {
            const active = m.id === contextMode;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => onContextModeChange(m.id)}
                className={`inline-flex min-h-[26px] items-center gap-1 rounded-md px-2 text-[11.5px] font-medium transition-colors ${
                  active
                    ? 'bg-white text-zinc-950 shadow-2xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {m.id === 'grid' && (
                  <LayoutGrid className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{m.label}</span>
                {m.id === 'grid' && setCount > 1 && (
                  <span className="rounded bg-zinc-900 px-1 py-0.2 font-mono text-[10px] text-white">
                    {setCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Preview stage surface"
          className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 p-0.5"
        >
          <button
            type="button"
            aria-label="Light surface"
            aria-pressed={surface === 'light'}
            onClick={() => onSurfaceChange('light')}
            className={`inline-flex min-h-[26px] min-w-[26px] items-center justify-center rounded-md transition-colors ${
              surface === 'light'
                ? 'bg-white text-zinc-950 shadow-2xs'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Dark surface"
            aria-pressed={surface === 'dark'}
            onClick={() => onSurfaceChange('dark')}
            className={`inline-flex min-h-[26px] min-w-[26px] items-center justify-center rounded-md transition-colors ${
              surface === 'dark'
                ? 'bg-zinc-900 text-white shadow-2xs'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <Moon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Transparent checkerboard surface"
            aria-pressed={surface === 'checker'}
            onClick={() => onSurfaceChange('checker')}
            className={`inline-flex min-h-[26px] min-w-[26px] items-center justify-center rounded-md transition-colors ${
              surface === 'checker'
                ? 'bg-white text-zinc-950 shadow-2xs'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
