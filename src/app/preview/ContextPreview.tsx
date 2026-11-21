import type {
  Palette,
  PolishOptions,
  SetCohesion,
  SetItem,
  SvgScene,
} from '@core/index';
import type { PreviewContextMode, PreviewSurface } from '../state/urlState';
import { ElementStage } from './ElementStage';
import {
  BentoPreview,
  DividerPreview,
  FeatureSetPreview,
  HeroPreview,
  MaskPreview,
} from './InSituPreviews';
import type { InSituProps } from './InSituPreviews';
import { SetGridStage } from './SetGridStage';

interface ContextPreviewProps {
  scene: SvgScene;
  setItems: readonly SetItem[];
  showcaseItems: readonly SetItem[];
  generatorId: string;
  generatorName: string;
  baseSeed: string;
  palette: Palette;
  params: Record<string, unknown>;
  polish: PolishOptions;
  surface: PreviewSurface;
  contextMode: PreviewContextMode;
  setCount: number;
  setCohesion: SetCohesion;
  showBounds: boolean;
  svgBytes: number;
  onToggleBounds: () => void;
  onSetCountChange: (count: number) => void;
  onSetCohesionChange: (cohesion: SetCohesion) => void;
  onShuffleSet: () => void;
  onRerollSlot: (index: number) => void;
  onFocusItem: (index: number) => void;
  onSelectGenerator: (id: string) => void;
}

export function ContextPreview({
  scene,
  setItems,
  showcaseItems,
  generatorId,
  generatorName,
  baseSeed,
  palette,
  params,
  polish,
  surface,
  contextMode,
  setCount,
  setCohesion,
  showBounds,
  svgBytes,
  onToggleBounds,
  onSetCountChange,
  onSetCohesionChange,
  onShuffleSet,
  onRerollSlot,
  onFocusItem,
  onSelectGenerator,
}: ContextPreviewProps) {
  const surfaceClass =
    surface === 'dark'
      ? 'preview-surface-dark'
      : surface === 'checker'
        ? 'preview-surface-checker'
        : 'preview-surface-light';

  const isDark = surface === 'dark';
  const kb = (svgBytes / 1024).toFixed(2);

  const inSituProps: InSituProps = {
    scene,
    showcaseItems,
    generatorName,
    palette,
    params,
    polish,
    isDark,
    kb,
    onSelectGenerator,
  };

  return (
    <div
      className={`relative flex flex-1 flex-col items-center justify-center overflow-auto transition-colors ${surfaceClass}`}
    >
      {contextMode === 'element' && (
        <ElementStage
          scene={scene}
          generatorName={generatorName}
          isDark={isDark}
          kb={kb}
          showBounds={showBounds}
          onToggleBounds={onToggleBounds}
        />
      )}

      {contextMode === 'grid' && (
        <SetGridStage
          items={setItems}
          generatorId={generatorId}
          generatorName={generatorName}
          baseSeed={baseSeed}
          setCount={setCount}
          setCohesion={setCohesion}
          isDark={isDark}
          onSetCountChange={onSetCountChange}
          onSetCohesionChange={onSetCohesionChange}
          onShuffleSet={onShuffleSet}
          onRerollSlot={onRerollSlot}
          onFocusItem={onFocusItem}
        />
      )}

      {contextMode !== 'element' && contextMode !== 'grid' && (
        <div className="flex w-full flex-1 items-center justify-center p-6 sm:p-10">
          {contextMode === 'hero' && <HeroPreview {...inSituProps} />}
          {contextMode === 'features' && <FeatureSetPreview {...inSituProps} />}
          {contextMode === 'bento' && <BentoPreview {...inSituProps} />}
          {contextMode === 'divider' && <DividerPreview {...inSituProps} />}
          {contextMode === 'mask' && <MaskPreview {...inSituProps} />}
        </div>
      )}
    </div>
  );
}
