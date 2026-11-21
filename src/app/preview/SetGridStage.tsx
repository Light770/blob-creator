import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Maximize2,
  RefreshCw,
  Shuffle,
} from 'lucide-react';
import { exportSvg } from '@core/index';
import type { SetCohesion, SetItem } from '@core/index';
import { downloadSetZip } from '../utils/exportRaster';
import { SvgSceneView } from './SvgSceneView';

const QUICK_SIZES = [1, 4, 6, 9, 12, 16, 20] as const;

const COHESION_MODES: readonly { id: SetCohesion; label: string }[] = [
  { id: 'tight', label: 'Tight' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'playful', label: 'Playful' },
];

interface SetGridStageProps {
  items: readonly SetItem[];
  generatorId: string;
  generatorName: string;
  baseSeed: string;
  setCount: number;
  setCohesion: SetCohesion;
  isDark: boolean;
  onSetCountChange: (count: number) => void;
  onSetCohesionChange: (cohesion: SetCohesion) => void;
  onShuffleSet: () => void;
  onRerollSlot: (index: number) => void;
  onFocusItem: (index: number) => void;
}

function getGridClass(count: number, isWide: boolean): string {
  if (isWide) {
    if (count === 1) return 'grid-cols-1 max-w-2xl';
    if (count <= 4) return 'grid-cols-1 sm:grid-cols-2 max-w-5xl';
    return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl';
  }
  if (count === 1) return 'grid-cols-1 max-w-md';
  if (count === 2) return 'grid-cols-1 sm:grid-cols-2 max-w-3xl';
  if (count <= 4) return 'grid-cols-2 max-w-3xl';
  if (count <= 6) return 'grid-cols-2 sm:grid-cols-3 max-w-4xl';
  if (count <= 9) return 'grid-cols-2 sm:grid-cols-3 max-w-4xl';
  if (count <= 16) return 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 max-w-5xl';
  return 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 max-w-6xl';
}

export function SetGridStage({
  items,
  generatorId,
  generatorName,
  baseSeed,
  setCount,
  setCohesion,
  isDark,
  onSetCountChange,
  onSetCohesionChange,
  onShuffleSet,
  onRerollSlot,
  onFocusItem,
}: SetGridStageProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopyItem = useCallback(async (item: SetItem) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    const svg = exportSvg(item.scene, { minify: true, includeDimensions: false });
    try {
      await navigator.clipboard.writeText(svg);
      setCopiedIdx(item.index);
      setStatusMsg(`Copied #${item.label} SVG`);
    } catch {
      setStatusMsg('Copy failed');
    }
    timerRef.current = window.setTimeout(() => {
      setCopiedIdx(null);
      setStatusMsg('');
    }, 1800);
  }, []);

  const first = items[0]?.scene;
  const aspect = first ? first.width / first.height : 1;
  const isWide = aspect >= 2;
  const gridClass = getGridClass(items.length, isWide);

  const barBg = isDark
    ? 'border-white/12 bg-zinc-900/85 text-zinc-100'
    : 'border-zinc-200 bg-white/90 text-zinc-900';

  return (
    <div className="flex h-full w-full flex-1 flex-col items-center gap-5 overflow-auto p-5 sm:p-8">
      {/* Inline Set Controls Bar */}
      <div
        className={`flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 backdrop-blur-xs ${barBg}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold tracking-wider uppercase opacity-65">
            Set Size
          </span>
          <div
            role="group"
            aria-label="Set shape count"
            className="flex flex-wrap items-center gap-1"
          >
            {QUICK_SIZES.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={setCount === n}
                onClick={() => onSetCountChange(n)}
                className={`min-h-[26px] min-w-[28px] rounded-md px-2 font-mono text-xs font-medium transition-colors ${
                  setCount === n
                    ? isDark
                      ? 'bg-white text-zinc-950'
                      : 'bg-zinc-900 text-white'
                    : isDark
                      ? 'bg-white/10 text-zinc-300 hover:bg-white/20'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {n}
              </button>
            ))}
          </div>

          <span className="mx-1 hidden h-4 w-px bg-current opacity-15 sm:inline" />

          <div
            role="group"
            aria-label="Set cohesion"
            className={`inline-flex rounded-lg p-0.5 ${
              isDark ? 'bg-white/10' : 'bg-zinc-100'
            }`}
          >
            {COHESION_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={setCohesion === m.id}
                onClick={() => onSetCohesionChange(m.id)}
                className={`min-h-[26px] rounded-md px-2 text-[11px] font-medium transition-colors ${
                  setCohesion === m.id
                    ? isDark
                      ? 'bg-white text-zinc-950'
                      : 'bg-white text-zinc-950 shadow-2xs'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onShuffleSet}
            className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              isDark
                ? 'border-white/15 bg-white/5 text-white hover:bg-white/15'
                : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reroll Set</span>
          </button>

          <button
            type="button"
            onClick={() => downloadSetZip(items, generatorId, baseSeed)}
            className="inline-flex min-h-[28px] items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-indigo-500"
          >
            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ZIP ({items.length})</span>
          </button>
        </div>
      </div>

      {/* Responsive Cohesive Set Gallery */}
      <div className={`grid w-full gap-4 ${gridClass}`}>
        {items.map((item) => {
          const isCopied = copiedIdx === item.index;
          const tileRatio = `${item.scene.width} / ${item.scene.height}`;
          return (
            <div
              key={`${item.index}-${item.seed}`}
              className={`group relative flex flex-col overflow-hidden rounded-2xl border transition-colors ${
                isDark
                  ? 'border-white/10 bg-white/[0.03] hover:border-white/25'
                  : 'border-zinc-200/80 bg-white/50 hover:border-zinc-400'
              }`}
            >
              <div
                className="flex w-full items-center justify-center p-3"
                style={{ aspectRatio: tileRatio }}
              >
                <SvgSceneView
                  scene={item.scene}
                  label={`${generatorName} set item ${item.label}`}
                  className="h-full w-full"
                />
              </div>

              {/* Crisp footer bar with per-tile actions (always keyboard-reachable) */}
              <div
                className={`flex items-center justify-between border-t px-2.5 py-1.5 text-[11px] ${
                  isDark
                    ? 'border-white/10 bg-zinc-950/60 text-zinc-300'
                    : 'border-zinc-200/70 bg-white/80 text-zinc-600'
                }`}
              >
                <span className="font-mono text-[10.5px] opacity-75">
                  #{item.label}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onRerollSlot(item.index)}
                    aria-label={`Reroll shape ${item.label}`}
                    className={`inline-flex min-h-[24px] min-w-[24px] items-center justify-center rounded-md transition-colors ${
                      isDark ? 'hover:bg-white/15' : 'hover:bg-zinc-200/80'
                    }`}
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyItem(item)}
                    aria-label={`Copy shape ${item.label} SVG`}
                    className={`inline-flex min-h-[24px] min-w-[24px] items-center justify-center rounded-md transition-colors ${
                      isDark ? 'hover:bg-white/15' : 'hover:bg-zinc-200/80'
                    }`}
                  >
                    {isCopied ? (
                      <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onFocusItem(item.index)}
                    aria-label={`Inspect shape ${item.label} solo`}
                    className={`inline-flex min-h-[24px] min-w-[24px] items-center justify-center rounded-md transition-colors ${
                      isDark ? 'hover:bg-white/15' : 'hover:bg-zinc-200/80'
                    }`}
                  >
                    <Maximize2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live region outside buttons */}
      <div
        role="status"
        aria-live="polite"
        className={`text-xs font-medium transition-opacity ${
          statusMsg ? 'opacity-100' : 'opacity-0'
        } ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}
        style={{ minHeight: '18px' }}
      >
        {statusMsg}
      </div>
    </div>
  );
}

