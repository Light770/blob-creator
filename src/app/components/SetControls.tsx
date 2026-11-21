import type React from 'react';
import { LayoutGrid } from 'lucide-react';
import type { SetCohesion } from '@core/index';

const QUICK_COUNTS = [1, 4, 6, 9, 12, 16, 20] as const;

const COHESION_OPTIONS: readonly { value: SetCohesion; label: string }[] = [
  { value: 'tight', label: 'Tight' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'playful', label: 'Playful' },
  { value: 'eclectic', label: 'Eclectic' },
];

interface SetControlsProps {
  setCount: number;
  setCohesion: SetCohesion;
  onSetCountChange: (count: number) => void;
  onSetCohesionChange: (cohesion: SetCohesion) => void;
  onOpenGrid: () => void;
}

export function SetControls({
  setCount,
  setCohesion,
  onSetCountChange,
  onSetCohesionChange,
  onOpenGrid,
}: SetControlsProps) {
  const sliderVars = {
    '--control-value': String(setCount),
    '--attr-min': '1',
    '--attr-max': '20',
  } as React.CSSProperties;

  return (
    <section className="flex flex-col gap-3 border-b border-zinc-200 bg-zinc-50/60 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
          Matching Shape Set
        </h2>
        <button
          type="button"
          onClick={onOpenGrid}
          className="inline-flex min-h-[26px] items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
        >
          <LayoutGrid className="h-3 w-3" aria-hidden="true" />
          Grid View
        </button>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="set-count-slider" className="font-medium text-zinc-800">
            Shapes in Set
          </label>
          <span className="tabular-nums rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-zinc-700 ring-1 ring-zinc-200">
            {setCount} {setCount === 1 ? 'shape' : 'shapes'}
          </span>
        </div>
        <input
          id="set-count-slider"
          type="range"
          className="studio-slider"
          min={1}
          max={20}
          step={1}
          value={setCount}
          aria-valuetext={`${setCount} shapes`}
          style={sliderVars}
          onChange={(e) => onSetCountChange(Number(e.target.value))}
        />
        <div
          role="group"
          aria-label="Quick set size presets"
          className="flex flex-wrap gap-1 pt-0.5"
        >
          {QUICK_COUNTS.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={setCount === n}
              onClick={() => onSetCountChange(n)}
              className={`min-h-[24px] min-w-[28px] rounded-md border px-1.5 font-mono text-[11px] font-medium transition-colors ${
                setCount === n
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {setCount > 1 && (
        <div className="flex flex-col gap-1.5">
          <span
            id="set-cohesion-label"
            className="text-xs font-medium text-zinc-800"
          >
            Family Variation
          </span>
          <div
            role="group"
            aria-labelledby="set-cohesion-label"
            className="grid grid-cols-4 gap-1 rounded-lg bg-zinc-200/70 p-0.5"
          >
            {COHESION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={setCohesion === opt.value}
                onClick={() => onSetCohesionChange(opt.value)}
                className={`min-h-[26px] rounded-md px-2 text-[11px] font-medium transition-colors ${
                  setCohesion === opt.value
                    ? 'bg-white text-zinc-950 shadow-2xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

