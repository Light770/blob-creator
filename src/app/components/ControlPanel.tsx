import type React from 'react';
import { Dices, RotateCcw } from 'lucide-react';
import type { AnyElementGenerator, ControlDef, ControlGroup } from '@core/index';

interface ControlPanelProps {
  generator: AnyElementGenerator;
  params: Record<string, unknown>;
  onUpdateParam: (key: string, value: unknown) => void;
  onShuffleParams?: () => void;
  onResetDefaults: () => void;
}

const GROUP_ORDER: readonly { id: ControlGroup; label: string }[] = [
  { id: 'shape', label: 'Geometry' },
  { id: 'style', label: 'Style & Detail' },
  { id: 'layout', label: 'Framing & Layout' },
];

function formatReadout(value: number, step: number, unit?: string): string {
  const decimals = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  const formatted = Number(value).toFixed(decimals);
  return unit ? `${formatted}${unit}` : formatted;
}

function ControlField({
  generatorId,
  ctrl,
  value,
  onUpdateParam,
}: {
  generatorId: string;
  ctrl: ControlDef<Record<string, unknown>>;
  value: unknown;
  onUpdateParam: (key: string, value: unknown) => void;
}) {
  const id = `ctrl-${generatorId}-${ctrl.key}`;

  if (ctrl.type === 'slider') {
    const num = typeof value === 'number' ? value : Number(value);
    const readout = formatReadout(num, ctrl.step, ctrl.unit);
    const sliderVars = {
      '--control-value': String(num),
      '--attr-min': String(ctrl.min),
      '--attr-max': String(ctrl.max),
    } as React.CSSProperties;

    return (
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor={id} title={ctrl.description} className="font-medium text-zinc-800">
            {ctrl.label}
          </label>
          <span className="tabular-nums rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700">
            {readout}
          </span>
        </div>
        <input
          id={id}
          type="range"
          className="studio-slider"
          min={ctrl.min}
          max={ctrl.max}
          step={ctrl.step}
          value={num}
          aria-valuetext={readout}
          style={sliderVars}
          onChange={(e) => onUpdateParam(ctrl.key, Number(e.target.value))}
        />
      </div>
    );
  }

  if (ctrl.type === 'toggle') {
    const checked = Boolean(value);
    return (
      <div className="flex items-center justify-between py-0.5">
        <label htmlFor={id} title={ctrl.description} className="cursor-pointer text-xs font-medium text-zinc-800">
          {ctrl.label}
        </label>
        <span className="relative inline-flex h-5 w-9 shrink-0 items-center">
          <input
            id={id}
            type="checkbox"
            role="switch"
            checked={checked}
            onChange={(e) => onUpdateParam(ctrl.key, e.target.checked)}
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
    );
  }

  const strVal = String(value);
  if (ctrl.options.length <= 3) {
    return (
      <div className="flex flex-col gap-1.5">
        <span id={`${id}-label`} title={ctrl.description} className="text-xs font-medium text-zinc-800">
          {ctrl.label}
        </span>
        <div
          role="group"
          aria-labelledby={`${id}-label`}
          className="grid grid-flow-col auto-cols-fr gap-1 rounded-lg bg-zinc-100 p-0.5"
        >
          {ctrl.options.map((opt) => {
            const active = opt.value === strVal;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdateParam(ctrl.key, opt.value)}
                className={`min-h-[28px] rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} title={ctrl.description} className="text-xs font-medium text-zinc-800">
        {ctrl.label}
      </label>
      <select
        id={id}
        value={strVal}
        onChange={(e) => onUpdateParam(ctrl.key, e.target.value)}
        className="min-h-[32px] w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-900 shadow-2xs hover:border-zinc-300"
      >
        {ctrl.options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ControlPanel({
  generator,
  params,
  onUpdateParam,
  onShuffleParams,
  onResetDefaults,
}: ControlPanelProps) {
  const controls = generator.controls as readonly ControlDef<Record<string, unknown>>[];
  const resolvedParams: Record<string, unknown> = {
    ...generator.defaults,
    ...params,
  };
  const visibleControls = controls.filter(
    (c) => !c.when || c.when(resolvedParams),
  );
  const groups = GROUP_ORDER.map((g) => ({
    ...g,
    items: visibleControls.filter((c) => (c.group ?? 'shape') === g.id),
  })).filter((g) => g.items.length > 0);

  return (
    <section className="flex flex-col gap-4 border-b border-zinc-200 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
          Parameters
        </h2>
        <div className="flex items-center gap-1">
          {onShuffleParams && (
            <button
              type="button"
              onClick={onShuffleParams}
              title="Randomize parameters within clamped bounds"
              className="inline-flex min-h-[26px] items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
            >
              <Dices className="h-3 w-3" aria-hidden="true" />
              Shuffle
            </button>
          )}
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex min-h-[26px] items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {groups.map((grp) => (
          <div key={grp.id} className="flex flex-col gap-2.5">
            {groups.length > 1 && (
              <h3 className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                {grp.label}
              </h3>
            )}
            {grp.items.map((ctrl) => (
              <ControlField
                key={`${ctrl.key}-${ctrl.label}`}
                generatorId={generator.id}
                ctrl={ctrl}
                value={params[ctrl.key] ?? generator.defaults[ctrl.key]}
                onUpdateParam={onUpdateParam}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
