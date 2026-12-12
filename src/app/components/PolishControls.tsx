import type React from 'react';
import type { MotionPreset, MotionSpeed, OutputMode, PolishOptions } from '@core/index';

const MOTION_OPTIONS: readonly { value: MotionPreset; label: string }[] = [
  { value: 'none', label: 'Static' },
  { value: 'float', label: 'Float' },
  { value: 'breathe', label: 'Breathe' },
  { value: 'drift', label: 'Drift' },
  { value: 'spin', label: 'Spin' },
];

const SPEED_OPTIONS: readonly { value: MotionSpeed; label: string }[] = [
  { value: 'slow', label: 'Slow' },
  { value: 'medium', label: 'Medium' },
  { value: 'brisk', label: 'Brisk' },
];

interface PolishControlsProps {
  polish: PolishOptions;
  shadowSupported: boolean;
  supportsTileable?: boolean;
  tileable?: boolean;
  onToggleTileable?: (v: boolean) => void;
  supportsHeightMap?: boolean;
  outputMode?: OutputMode;
  onChangeOutputMode?: (mode: OutputMode) => void;
  onUpdatePolish: <K extends keyof PolishOptions>(
    key: K,
    value: PolishOptions[K],
  ) => void;
}

export function PolishControls({
  polish,
  shadowSupported,
  supportsTileable,
  tileable,
  onToggleTileable,
  supportsHeightMap,
  outputMode,
  onChangeOutputMode,
  onUpdatePolish,
}: PolishControlsProps) {
  const grainPct = Math.round(polish.grain * 100);
  const grainVars = {
    '--control-value': String(grainPct),
    '--attr-min': '0',
    '--attr-max': '9',
  } as React.CSSProperties;

  return (
    <section className="flex flex-col gap-3.5 p-4">
      <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
        SVG Polish &amp; Motion
      </h2>

      {/* Declarative CSS Motion inside SVG */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="polish-motion" className="text-xs font-medium text-zinc-800">
          Ambient Motion (CSS)
        </label>
        <div className="flex items-center gap-1.5">
          <select
            id="polish-motion"
            value={polish.motion}
            onChange={(e) =>
              onUpdatePolish('motion', e.target.value as MotionPreset)
            }
            className="min-h-[30px] flex-1 rounded-lg border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-800 hover:border-zinc-300"
          >
            {MOTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {polish.motion !== 'none' && (
            <>
              <label htmlFor="polish-motion-speed" className="visually-hidden">
                Motion speed
              </label>
              <select
                id="polish-motion-speed"
                value={polish.motionSpeed}
                onChange={(e) =>
                  onUpdatePolish('motionSpeed', e.target.value as MotionSpeed)
                }
                className="min-h-[30px] rounded-lg border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-800 hover:border-zinc-300"
              >
                {SPEED_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="polish-grain" className="font-medium text-zinc-800">
            Film Grain
          </label>
          <span className="tabular-nums rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700">
            {grainPct}%
          </span>
        </div>
        <input
          id="polish-grain"
          type="range"
          className="studio-slider"
          min={0}
          max={9}
          step={1}
          value={grainPct}
          aria-valuetext={`${grainPct}%`}
          style={grainVars}
          onChange={(e) => onUpdatePolish('grain', Number(e.target.value) / 100)}
        />
      </div>

      <div className="flex items-center justify-between py-0.5">
        <label
          htmlFor="polish-tbg"
          className="cursor-pointer text-xs font-medium text-zinc-800"
        >
          Transparent Background
        </label>
        <span className="relative inline-flex h-5 w-9 shrink-0 items-center">
          <input
            id="polish-tbg"
            type="checkbox"
            role="switch"
            checked={polish.transparentBg}
            onChange={(e) => onUpdatePolish('transparentBg', e.target.checked)}
            className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none h-5 w-9 rounded-full bg-zinc-300 transition-colors peer-checked:bg-zinc-900 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-600"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4"
          />
        </span>
      </div>

      <div className="flex items-center justify-between py-0.5">
        <div>
          <label
            htmlFor="polish-shadow"
            className={`text-xs font-medium ${
              shadowSupported ? 'cursor-pointer text-zinc-800' : 'text-zinc-400'
            }`}
          >
            Soft Drop Shadow
          </label>
          {!shadowSupported && (
            <p className="text-[10px] text-zinc-400">Standalone shapes only</p>
          )}
        </div>
        <span className="relative inline-flex h-5 w-9 shrink-0 items-center">
          <input
            id="polish-shadow"
            type="checkbox"
            role="switch"
            disabled={!shadowSupported}
            checked={shadowSupported && polish.shadow}
            onChange={(e) => onUpdatePolish('shadow', e.target.checked)}
            className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none h-5 w-9 rounded-full bg-zinc-300 transition-colors peer-checked:bg-zinc-900 peer-disabled:opacity-40 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-600"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4"
          />
        </span>
      </div>

      {supportsTileable && onToggleTileable && (
        <div className="flex items-center justify-between py-0.5">
          <div>
            <label
              htmlFor="polish-tileable"
              className="cursor-pointer text-xs font-medium text-zinc-800"
            >
              Seamless Tile
            </label>
            <p className="text-[10px] text-zinc-400">Toroidal edge-wrapping repeat</p>
          </div>
          <span className="relative inline-flex h-5 w-9 shrink-0 items-center">
            <input
              id="polish-tileable"
              type="checkbox"
              role="switch"
              checked={Boolean(tileable)}
              onChange={(e) => onToggleTileable(e.target.checked)}
              className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none h-5 w-9 rounded-full bg-zinc-300 transition-colors peer-checked:bg-zinc-900 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-600"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4"
            />
          </span>
        </div>
      )}

      {supportsHeightMap && onChangeOutputMode && (
        <div className="flex items-center justify-between py-0.5">
          <div>
            <label
              htmlFor="polish-height"
              className="cursor-pointer text-xs font-medium text-zinc-800"
            >
              Height / Bump Map
            </label>
            <p className="text-[10px] text-zinc-400">Monochrome depth map for 3D relighting</p>
          </div>
          <span className="relative inline-flex h-5 w-9 shrink-0 items-center">
            <input
              id="polish-height"
              type="checkbox"
              role="switch"
              checked={outputMode === 'height'}
              onChange={(e) => onChangeOutputMode(e.target.checked ? 'height' : 'color')}
              className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none h-5 w-9 rounded-full bg-zinc-300 transition-colors peer-checked:bg-zinc-900 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-600"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4"
            />
          </span>
        </div>
      )}
    </section>
  );
}
