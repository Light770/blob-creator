import { getPaletteById } from '@core/index';
import type { AnyElementGenerator, Preset } from '@core/index';

interface PresetStripProps {
  generator: AnyElementGenerator;
  activePresetId: string | null;
  onApplyPreset: (preset: Preset<Record<string, unknown>>) => void;
}

export function PresetStrip({
  generator,
  activePresetId,
  onApplyPreset,
}: PresetStripProps) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto border-b border-zinc-200 bg-white/80 px-4 py-2.5 backdrop-blur-xs">
      <span className="shrink-0 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
        Presets
      </span>
      <div className="flex items-center gap-1.5" role="group" aria-label="Curated presets">
        {generator.presets.map((preset) => {
          const pal = getPaletteById(preset.paletteId);
          const active = preset.id === activePresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              aria-pressed={active}
              className={`inline-flex min-h-[30px] shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:text-zinc-950'
              }`}
            >
              <span aria-hidden="true" className="flex -space-x-1">
                {pal.colors.slice(0, 3).map((hex, i) => (
                  <span
                    key={`${preset.id}-c-${i}`}
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-white"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
              <span>{preset.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

