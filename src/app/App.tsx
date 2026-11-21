import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Check, Link2, Shapes, SlidersHorizontal } from 'lucide-react';
import { GENERATORS, exportSvg } from '@core/index';
import { ControlPanel } from './components/ControlPanel';
import { ExportBar } from './components/ExportBar';
import { MobileDrawer } from './components/MobileDrawer';
import { PalettePicker } from './components/PalettePicker';
import { PolishControls } from './components/PolishControls';
import { PresetStrip } from './components/PresetStrip';
import { SetControls } from './components/SetControls';
import { Sidebar } from './components/Sidebar';
import { ContextPreview } from './preview/ContextPreview';
import { StageToolbar } from './preview/StageToolbar';
import { useSavedLibrary } from './state/savedLibrary';
import { useStudioState } from './state/useStudioState';

export function App() {
  const studio = useStudioState();
  const library = useSavedLibrary();
  const [mobilePanel, setMobilePanel] = useState<'none' | 'catalog' | 'inspector'>('none');
  const [headerStatus, setHeaderStatus] = useState('');
  const statusTimerRef = useRef<number | null>(null);
  const lastStatusMsgRef = useRef('');

  const svgBytes = useMemo(() => {
    const svg = exportSvg(studio.scene, { minify: true, includeDimensions: false });
    return new TextEncoder().encode(svg).length;
  }, [studio.scene]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) window.clearTimeout(statusTimerRef.current);
    };
  }, []);

  const flashHeaderStatus = useCallback((text: string) => {
    if (statusTimerRef.current !== null) window.clearTimeout(statusTimerRef.current);
    let msg = text;
    if (msg === lastStatusMsgRef.current) msg += '\u00A0';
    lastStatusMsgRef.current = msg;
    setHeaderStatus(msg);
    statusTimerRef.current = window.setTimeout(() => setHeaderStatus(''), 2000);
  }, []);

  // Global keyboard shortcuts: Space (shuffle), G (toggle Set Grid), Cmd/Ctrl+Z (seed history)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (inInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) studio.redoSeed();
        else studio.undoSeed();
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'Space' && target?.tagName !== 'BUTTON') {
        e.preventDefault();
        studio.shuffleSeed();
      } else if (e.key.toLowerCase() === 'g' && target?.tagName !== 'BUTTON') {
        e.preventDefault();
        if (studio.contextMode === 'grid') {
          studio.setContextMode('element');
        } else {
          if (studio.setCount === 1) studio.setSetCount(6);
          studio.setContextMode('grid');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    studio.shuffleSeed,
    studio.undoSeed,
    studio.redoSeed,
    studio.contextMode,
    studio.setCount,
    studio.setSetCount,
    studio.setContextMode,
  ]);

  const handleCopyShareUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      flashHeaderStatus('Link copied');
    } catch {
      flashHeaderStatus('Copy failed');
    }
  }, [flashHeaderStatus]);

  const handleSaveToKit = useCallback(() => {
    library.saveCreation({
      label: `${studio.generator.shortName} · ${studio.seed}`,
      generatorId: studio.generatorId,
      seed: studio.seed,
      palette: studio.palette,
      params: studio.params,
      polish: studio.polish,
      setCount: studio.setCount,
      setCohesion: studio.setCohesion,
    });
    flashHeaderStatus('Saved to Kit');
  }, [library, studio, flashHeaderStatus]);

  const closeMobile = useCallback(() => setMobilePanel('none'), []);
  const toggleBounds = useCallback(
    () => studio.setShowBounds((prev) => !prev),
    [studio.setShowBounds],
  );
  const openSetGrid = useCallback(() => {
    if (studio.setCount === 1) studio.setSetCount(6);
    studio.setContextMode('grid');
  }, [studio.setCount, studio.setSetCount, studio.setContextMode]);

  const inspectorBody = (
    <>
      <SetControls
        setCount={studio.setCount}
        setCohesion={studio.setCohesion}
        onSetCountChange={studio.setSetCount}
        onSetCohesionChange={studio.setSetCohesion}
        onOpenGrid={openSetGrid}
      />
      <ControlPanel
        generator={studio.generator}
        params={studio.params}
        onUpdateParam={studio.updateParam}
        onShuffleParams={studio.shuffleParams}
        onResetDefaults={studio.resetDefaults}
      />
      <PalettePicker
        palette={studio.palette}
        harmonyMode={studio.harmonyMode}
        onSelectPalette={studio.selectPalette}
        onUpdateColor={studio.updatePaletteColor}
        onUpdateBackground={studio.updatePaletteBackground}
        onCycleAccents={studio.cyclePaletteAccents}
        onHarmonyModeChange={studio.setHarmonyMode}
        onShuffleHarmony={studio.shuffleHarmony}
      />
      <PolishControls
        polish={studio.polish}
        shadowSupported={!studio.scene.meta.disableShadow}
        onUpdatePolish={studio.updatePolish}
      />
    </>
  );

  const exportBarNode = (
    <ExportBar
      scene={studio.scene}
      setItems={studio.setItems}
      generatorId={studio.generatorId}
      generatorName={studio.generator.name}
      baseSeed={studio.seed}
    />
  );

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#f6f6f7] text-zinc-950">
      <a
        href="#studio-stage"
        className="visually-hidden fixed top-2 left-2 z-50 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white shadow-md"
      >
        Skip to preview stage
      </a>

      <header className="flex h-12 shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-white"
          >
            <Shapes className="h-4 w-4" />
          </span>
          <h1 className="text-sm font-semibold tracking-tight text-zinc-950">
            Blob Creator
          </h1>
          <span className="hidden rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-500 sm:inline">
            {GENERATORS.length} Generators • Sets 1–20 • SVG Motion
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setMobilePanel((p) => (p === 'catalog' ? 'none' : 'catalog'))
            }
            aria-expanded={mobilePanel === 'catalog'}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-800 lg:hidden"
          >
            <Shapes className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Elements</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setMobilePanel((p) => (p === 'inspector' ? 'none' : 'inspector'))
            }
            aria-expanded={mobilePanel === 'inspector'}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-800 xl:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Controls</span>
          </button>

          <button
            type="button"
            onClick={handleSaveToKit}
            className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950"
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Save</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyShareUrl}
              className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950"
            >
              {headerStatus.startsWith('Link') ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Share</span>
            </button>
            <span
              role="status"
              aria-live="polite"
              className={`text-[11px] font-medium text-emerald-700 transition-opacity ${
                headerStatus ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {headerStatus}
            </span>
          </div>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <aside
          aria-label="Element catalog"
          className="hidden w-64 shrink-0 overflow-y-auto border-r border-zinc-200 bg-[#fafafa] lg:block"
        >
          <Sidebar
            activeGeneratorId={studio.generatorId}
            savedItems={library.saved}
            onSelectGenerator={studio.selectGenerator}
            onLoadSaved={studio.loadSavedCreation}
            onRemoveSaved={library.removeCreation}
          />
        </aside>

        <main
          id="studio-stage"
          tabIndex={-1}
          className="flex min-w-0 flex-1 flex-col overflow-hidden"
        >
          <StageToolbar
            seed={studio.seed}
            setCount={studio.setCount}
            canUndoSeed={studio.canUndoSeed}
            canRedoSeed={studio.canRedoSeed}
            sizeId={studio.sizeId}
            customWidth={studio.customWidth}
            customHeight={studio.customHeight}
            surface={studio.surface}
            contextMode={studio.contextMode}
            onSeedChange={studio.setSeed}
            onShuffleSeed={studio.shuffleSeed}
            onUndoSeed={studio.undoSeed}
            onRedoSeed={studio.redoSeed}
            onSizeChange={studio.setSizeId}
            onCustomWidthChange={studio.setCustomWidth}
            onCustomHeightChange={studio.setCustomHeight}
            onSwapOrientation={studio.swapOrientation}
            onSurfaceChange={studio.setSurface}
            onContextModeChange={studio.setContextMode}
          />

          <PresetStrip
            generator={studio.generator}
            activePresetId={studio.activePresetId}
            onApplyPreset={(preset) => studio.applyPreset(preset)}
          />

          <ContextPreview
            scene={studio.scene}
            setItems={studio.setItems}
            showcaseItems={studio.showcaseItems}
            generatorId={studio.generatorId}
            generatorName={studio.generator.name}
            baseSeed={studio.seed}
            palette={studio.palette}
            params={studio.params}
            polish={studio.polish}
            surface={studio.surface}
            contextMode={studio.contextMode}
            setCount={studio.setCount}
            setCohesion={studio.setCohesion}
            showBounds={studio.showBounds}
            svgBytes={svgBytes}
            onToggleBounds={toggleBounds}
            onSetCountChange={studio.setSetCount}
            onSetCohesionChange={studio.setSetCohesion}
            onShuffleSet={studio.shuffleSeed}
            onRerollSlot={studio.rerollSetSlot}
            onFocusItem={studio.focusSetItem}
            onSelectGenerator={studio.selectGenerator}
          />
        </main>

        <aside
          aria-label="Inspector controls"
          className="hidden w-80 shrink-0 flex-col border-l border-zinc-200 bg-white xl:flex"
        >
          <div className="min-h-0 flex-1 overflow-y-auto">{inspectorBody}</div>
          {exportBarNode}
        </aside>
      </div>

      <MobileDrawer
        open={mobilePanel !== 'none'}
        title={mobilePanel === 'catalog' ? 'Elements' : 'Inspector & Export'}
        ariaLabel={mobilePanel === 'catalog' ? 'Element catalog' : 'Inspector controls'}
        onClose={closeMobile}
        footer={mobilePanel === 'inspector' ? exportBarNode : undefined}
      >
        {mobilePanel === 'catalog' ? (
          <Sidebar
            activeGeneratorId={studio.generatorId}
            savedItems={library.saved}
            onSelectGenerator={(id) => {
              studio.selectGenerator(id);
              closeMobile();
            }}
            onLoadSaved={(item) => {
              studio.loadSavedCreation(item);
              closeMobile();
            }}
            onRemoveSaved={library.removeCreation}
          />
        ) : (
          inspectorBody
        )}
      </MobileDrawer>
    </div>
  );
}
