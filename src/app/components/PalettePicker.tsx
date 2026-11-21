import { Ban, RotateCw, Sparkles } from 'lucide-react';
import { CURATED_PALETTES } from '@core/index';
import type { HarmonyMode, Palette } from '@core/index';

const HARMONY_MODES: readonly { value: HarmonyMode; label: string }[] = [
  { value: 'analogous', label: 'Analogous' },
  { value: 'complementary', label: 'Complementary' },
  { value: 'split', label: 'Split Comp.' },
  { value: 'triadic', label: 'Triadic' },
  { value: 'monochrome', label: 'Monochrome' },
];

const ACCENT_SLOTS = [
  { index: 0, id: 'c1', label: 'C1' },
  { index: 1, id: 'c2', label: 'C2' },
  { index: 2, id: 'c3', label: 'C3' },
  { index: 3, id: 'c4', label: 'C4' },
] as const;

interface PalettePickerProps {
  palette: Palette;
  harmonyMode: HarmonyMode;
  onSelectPalette: (palette: Palette) => void;
  onUpdateColor: (index: number, hex: string) => void;
  onUpdateBackground: (hex: string) => void;
  onCycleAccents: () => void;
  onHarmonyModeChange: (mode: HarmonyMode) => void;
  onShuffleHarmony: (mode?: HarmonyMode) => void;
}

export function PalettePicker({
  palette,
  harmonyMode,
  onSelectPalette,
  onUpdateColor,
  onUpdateBackground,
  onCycleAccents,
  onHarmonyModeChange,
  onShuffleHarmony,
}: PalettePickerProps) {
  return (
    <section className="flex flex-col gap-3.5 border-b border-zinc-200 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
          Palette (OKLCH)
        </h2>
        <button
          type="button"
          onClick={onCycleAccents}
          className="inline-flex min-h-[24px] items-center gap-1 rounded-md px-1.5 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
        >
          <RotateCw className="h-3 w-3" aria-hidden="true" />
          Cycle
        </button>
      </div>

      {/* Active color fine-tuning swatches */}
      <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50/80 p-2">
        <div className="flex flex-col items-center gap-1">
          <label
            htmlFor="pal-bg-color"
            className="text-[10px] font-medium text-zinc-500"
          >
            BG
          </label>
          <div className="flex items-center gap-1">
            <input
              id="pal-bg-color"
              type="color"
              value={
                palette.background.startsWith('#') ? palette.background : '#ffffff'
              }
              onChange={(e) => onUpdateBackground(e.target.value)}
              aria-label="Canvas background color"
              className={`h-7 w-7 cursor-pointer rounded-md border border-zinc-300 bg-transparent p-0.5 ${
                palette.background === 'transparent' ? 'opacity-40' : ''
              }`}
            />
            <button
              type="button"
              onClick={() =>
                onUpdateBackground(
                  palette.background === 'transparent' ? '#ffffff' : 'transparent',
                )
              }
              aria-pressed={palette.background === 'transparent'}
              aria-label="Toggle transparent palette background"
              title="Transparent background"
              className={`inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${
                palette.background === 'transparent'
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-zinc-300 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-900'
              }`}
            >
              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="h-7 w-px bg-zinc-200" aria-hidden="true" />
        <div className="flex flex-1 items-center justify-between gap-1">
          {ACCENT_SLOTS.map((slot) => {
            const hex = palette.colors[slot.index] ?? '#4f46e5';
            return (
              <div key={slot.id} className="flex flex-col items-center gap-1">
                <label
                  htmlFor={`pal-color-${slot.id}`}
                  className="text-[10px] font-medium text-zinc-500"
                >
                  {slot.label}
                </label>
                <input
                  id={`pal-color-${slot.id}`}
                  type="color"
                  value={hex}
                  onChange={(e) => onUpdateColor(slot.index, e.target.value)}
                  aria-label={`Palette accent color ${slot.index + 1}`}
                  className="h-7 w-7 cursor-pointer rounded-md border border-zinc-300 bg-transparent p-0.5"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Procedural OKLCH Harmony Shuffler */}
      <div className="flex items-center gap-1.5">
        <label htmlFor="harmony-mode" className="visually-hidden">
          OKLCH Harmony Mode
        </label>
        <select
          id="harmony-mode"
          value={harmonyMode}
          onChange={(e) => {
            const next = e.target.value as HarmonyMode;
            onHarmonyModeChange(next);
            onShuffleHarmony(next);
          }}
          className="min-h-[32px] flex-1 rounded-lg border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-800 hover:border-zinc-300"
        >
          {HARMONY_MODES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onShuffleHarmony()}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-zinc-900 bg-zinc-900 px-2.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Harmony
        </button>
      </div>

      {/* Curated designer palette grid */}
      <div className="grid grid-cols-2 gap-1.5">
        {CURATED_PALETTES.map((p) => {
          const active = p.id === palette.id;
          const isClear = p.background === 'transparent';
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPalette(p)}
              aria-pressed={active}
              className={`flex min-h-[38px] flex-col gap-1 rounded-lg border p-1.5 text-left transition-colors ${
                active
                  ? 'border-zinc-900 bg-zinc-900/5 ring-1 ring-zinc-900'
                  : 'border-zinc-200 bg-white hover:border-zinc-400'
              }`}
            >
              <span className="flex w-full overflow-hidden rounded-sm border border-black/10">
                <span
                  className={`h-3 w-1/5 ${isClear ? 'preview-surface-checker' : ''}`}
                  style={isClear ? undefined : { backgroundColor: p.background }}
                />
                {ACCENT_SLOTS.map((slot) => (
                  <span
                    key={`${p.id}-${slot.id}`}
                    className="h-3 w-1/5"
                    style={{ backgroundColor: p.colors[slot.index] ?? p.colors[0] }}
                  />
                ))}
              </span>
              <span className="truncate text-[11px] font-medium text-zinc-800">
                {p.name}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
