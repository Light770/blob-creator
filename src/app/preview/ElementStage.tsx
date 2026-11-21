import { Frame } from 'lucide-react';
import type { SvgScene } from '@core/index';
import { SvgSceneView } from './SvgSceneView';

interface ElementStageProps {
  scene: SvgScene;
  generatorName: string;
  isDark: boolean;
  kb: string;
  showBounds: boolean;
  onToggleBounds: () => void;
}

/**
 * Pure "Element Only" view: renders the SVG floating cleanly with generous open
 * space and ZERO unwanted bounding box border unless the user opts into bounds guides.
 */
export function ElementStage({
  scene,
  generatorName,
  isDark,
  kb,
  showBounds,
  onToggleBounds,
}: ElementStageProps) {
  const aspectRatio = `${scene.width} / ${scene.height}`;
  const ratio = scene.width / scene.height;
  const maxWidthPx =
    ratio >= 2.0
      ? 880
      : ratio >= 1.25
        ? 740
        : ratio <= 0.8
          ? 420
          : 540;

  return (
    <div className="relative flex h-full w-full flex-1 flex-col items-center justify-center p-6 sm:p-12">
      <div
        className={`relative flex w-full items-center justify-center transition-all ${
          showBounds
            ? isDark
              ? 'rounded-xl border border-dashed border-white/25'
              : 'rounded-xl border border-dashed border-zinc-400/70'
            : ''
        }`}
        style={{
          aspectRatio,
          maxWidth: `min(${maxWidthPx}px, calc(68vh * ${ratio.toFixed(4)}))`,
        }}
      >
        <SvgSceneView
          scene={scene}
          label={`${generatorName} preview for seed ${scene.meta.seed}`}
          className="h-full w-full"
        />
      </div>

      {/* Subtle floating bottom status & optional bounds toggle */}
      <div
        className={`mt-6 flex flex-wrap items-center justify-center gap-2.5 rounded-full border px-3 py-1 text-[11px] font-medium tabular-nums ${
          isDark
            ? 'border-white/10 bg-white/5 text-zinc-300'
            : 'border-zinc-200/90 bg-white/85 text-zinc-600 backdrop-blur-xs'
        }`}
      >
        <span>
          {scene.width} × {scene.height}
        </span>
        <span aria-hidden="true">•</span>
        <span>{kb} KB SVG</span>
        <span aria-hidden="true">•</span>
        <button
          type="button"
          aria-pressed={showBounds}
          onClick={onToggleBounds}
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition-colors ${
            showBounds
              ? isDark
                ? 'bg-white/20 text-white'
                : 'bg-zinc-900 text-white'
              : isDark
                ? 'hover:bg-white/10'
                : 'hover:bg-zinc-100'
          }`}
        >
          <Frame className="h-3 w-3" aria-hidden="true" />
          <span>{showBounds ? 'Hide Bounds' : 'Show Bounds'}</span>
        </button>
      </div>
    </div>
  );
}

