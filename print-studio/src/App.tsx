import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dices,
  Download,
  FastForward,
  Frame,
  Grid,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Square,
  Wand2,
} from 'lucide-react';
import {
  PAINT_MEDIUM_OPTIONS,
} from './engine/brushEngine';
import { PRINT_PALETTES, getPrintPalette } from './engine/palettes';
import { clamp, createRng, lerp } from './engine/prng';
import {
  ASPECT_OPTIONS,
  PRINT_GENERATORS,
  getAspectOption,
  getPrintGenerator,
  type AnyPrintGenerator,
} from './engine/registry';
import type {
  AspectRatioId,
  PrintControlDef,
  PrintPalette,
  PrintPreset,
  PrintSession,
} from './engine/types';

const SEED_WORDS = [
  'copperplate',
  'alizarin',
  'mezzotint',
  'drypoint',
  'litho',
  'burin',
  'intaglio',
  'prussian',
  'etching',
  'caustic',
  'charcoal',
  'velvet',
];

const CONTROL_GROUPS = [
  { id: 'composition', label: 'Composition & Physics' },
  { id: 'medium', label: 'Ink & Brush' },
  { id: 'paper', label: 'Paper & Plate' },
] as const;

type ViewMode = 'single' | 'grid';
type GridCount = 4 | 6 | 9 | 12;
type GridExploreMode = 'family' | 'sweep1d' | 'matrix2d' | 'mediums' | 'styles';
type CohesionLevel = 'tight' | 'balanced' | 'bold' | 'wild';

const COHESION_JITTER: Record<CohesionLevel, number> = {
  tight: 0.08,
  balanced: 0.18,
  bold: 0.34,
  wild: 0.56,
};

interface GridCellSpec {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  badges: string[];
  seed: string;
  palette: PrintPalette;
  params: Record<string, unknown>;
}

function formatNum(val: number, step: number, unit?: string): string {
  const dec = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  const s = Number(val).toFixed(dec);
  return unit ? `${s}${unit}` : s;
}

function snapToStep(val: number, min: number, max: number, step: number): number {
  const clamped = clamp(val, min, max);
  const steps = Math.round((clamped - min) / Math.max(1e-6, step));
  const snapped = min + steps * step;
  const dec = step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0;
  return Number(clamp(snapped, min, max).toFixed(dec));
}

export function App() {
  const initialGen = PRINT_GENERATORS[0];
  const initialPreset = initialGen.presets[0];

  const [generatorId, setGeneratorId] = useState<string>(initialGen.id);
  const [seed, setSeed] = useState<string>(initialPreset.seed);
  const [aspectId, setAspectId] = useState<AspectRatioId>(initialPreset.aspectId);
  const [palette, setPalette] = useState<PrintPalette>(() =>
    getPrintPalette(initialPreset.paletteId),
  );
  const [params, setParams] = useState<Record<string, unknown>>(() => ({
    ...initialGen.defaults,
    ...initialPreset.params,
  }));
  const [activePresetId, setActivePresetId] = useState<string | null>(initialPreset.id);

  // View Mode: Single Plate vs Multi-Plate Parameter Explorer Grid
  const [viewMode, setViewMode] = useState<ViewMode>('single');
  const [gridCount, setGridCount] = useState<GridCount>(6);
  const [gridExploreMode, setGridExploreMode] = useState<GridExploreMode>('family');
  const [cohesion, setCohesion] = useState<CohesionLevel>('balanced');
  const [gridKeepSameSeed, setGridKeepSameSeed] = useState<boolean>(true);
  const [gridBatchNonce, setGridBatchNonce] = useState<number>(1);
  const [sweepParamX, setSweepParamX] = useState<string>('reliefShadow');
  const [sweepParamY, setSweepParamY] = useState<string>('wakeSpread');

  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [progress, setProgress] = useState<number>(0);
  const [galleryMat, setGalleryMat] = useState<boolean>(true);
  const [exportingScale, setExportingScale] = useState<number | null>(null);
  const [exportingSheet, setExportingSheet] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sessionRef = useRef<PrintSession | null>(null);
  const rafRef = useRef<number | null>(null);
  const runningRef = useRef<boolean>(true);
  const seedCounterRef = useRef<number>(1);

  // Grid Canvas & Session Refs
  const gridCanvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const gridSessionsRef = useRef<PrintSession[]>([]);

  const generator = useMemo(() => getPrintGenerator(generatorId), [generatorId]);
  const aspect = useMemo(() => getAspectOption(aspectId), [aspectId]);
  const resolvedParams = useMemo(
    () => ({ ...generator.defaults, ...params }),
    [generator, params],
  );

  const controls = generator.controls as readonly PrintControlDef<Record<string, unknown>>[];
  const sliderControls = useMemo(
    () =>
      controls.filter(
        (c): c is Extract<PrintControlDef<Record<string, unknown>>, { type: 'slider' }> =>
          c.type === 'slider',
      ),
    [controls],
  );
  const selectControls = useMemo(
    () =>
      controls.filter(
        (c): c is Extract<PrintControlDef<Record<string, unknown>>, { type: 'select' }> =>
          c.type === 'select',
      ),
    [controls],
  );

  // Keep sweepParamX and sweepParamY valid when switching generators
  useEffect(() => {
    if (sliderControls.length === 0) return;
    if (!sliderControls.some((c) => c.key === sweepParamX)) {
      setSweepParamX(sliderControls[0].key);
    }
    if (!sliderControls.some((c) => c.key === sweepParamY)) {
      setSweepParamY((sliderControls[1] ?? sliderControls[0]).key);
    }
  }, [sliderControls, sweepParamX, sweepParamY]);

  // Build deterministic GridCellSpec[] for the active Grid Exploration Mode
  const gridSpecs = useMemo<GridCellSpec[]>(() => {
    if (viewMode !== 'grid') return [];
    const specs: GridCellSpec[] = [];
    const batchRng = createRng(
      `grid-explorer::${generator.id}::${seed}::${gridExploreMode}::${cohesion}::${gridBatchNonce}`,
    );

    if (gridExploreMode === 'family') {
      const jitterFrac = COHESION_JITTER[cohesion];
      for (let i = 0; i < gridCount; i++) {
        if (i === 0) {
          specs.push({
            id: `cell-0-${seed}`,
            index: 0,
            title: `Plate #1 (Current)`,
            subtitle: `Seed: ${seed}`,
            badges: ['Anchor Plate'],
            seed,
            palette,
            params: { ...resolvedParams },
          });
          continue;
        }

        const cellSeed = `${seed}-v${i + 1}${gridBatchNonce > 1 ? `b${gridBatchNonce}` : ''}`;
        const cRng = batchRng.fork(`cell-${i}`);
        const cellParams: Record<string, unknown> = { ...resolvedParams };
        const deltas: { label: string; score: number }[] = [];

        for (const sc of sliderControls) {
          // Leave iteration count stable so thumbnail rendering speed stays balanced
          if (sc.key === 'iterations' || sc.key === 'particles' || sc.key === 'rays') continue;
          const baseVal = Number(resolvedParams[sc.key] ?? sc.min);
          const span = sc.max - sc.min;
          const delta = cRng.range(-1, 1) * span * jitterFrac;
          const nextVal = snapToStep(baseVal + delta, sc.min, sc.max, sc.step);
          cellParams[sc.key] = nextVal;
          const normDiff = Math.abs(nextVal - baseVal) / Math.max(1e-5, span);
          if (normDiff > 0.02) {
            deltas.push({
              label: `${sc.label.split(' ')[0]}: ${formatNum(nextVal, sc.step, sc.unit)}`,
              score: normDiff,
            });
          }
        }

        // In bold/wild cohesion, occasionally mutate the primary select style as well
        if ((cohesion === 'bold' || cohesion === 'wild') && selectControls.length > 0 && cRng.chance(0.45)) {
          const sel = selectControls[0];
          const picked = cRng.pick(sel.options);
          cellParams[sel.key] = picked.value;
          deltas.unshift({ label: picked.label, score: 2 });
        }

        deltas.sort((a, b) => b.score - a.score);
        specs.push({
          id: `cell-${i}-${cellSeed}`,
          index: i,
          title: `Variation #${i + 1}`,
          subtitle: `Seed: ${cellSeed}`,
          badges: deltas.slice(0, 3).map((d) => d.label),
          seed: cellSeed,
          palette,
          params: cellParams,
        });
      }
      return specs;
    }

    if (gridExploreMode === 'sweep1d') {
      const ctrl = sliderControls.find((c) => c.key === sweepParamX) ?? sliderControls[0];
      if (!ctrl) return [];
      // Sweep across the aesthetic active range (min + 8% .. max - 8%, or full min..max)
      for (let i = 0; i < gridCount; i++) {
        const t = i / Math.max(1, gridCount - 1);
        const rawVal = lerp(ctrl.min, ctrl.max, t);
        const val = snapToStep(rawVal, ctrl.min, ctrl.max, ctrl.step);
        const cellSeed = gridKeepSameSeed ? seed : `${seed}-s${i + 1}`;
        const cellParams: Record<string, unknown> = {
          ...resolvedParams,
          [ctrl.key]: val,
        };
        const formatted = formatNum(val, ctrl.step, ctrl.unit);
        specs.push({
          id: `sweep1d-${i}-${ctrl.key}-${val}-${cellSeed}`,
          index: i,
          title: `${ctrl.label} = ${formatted}`,
          subtitle: `Step ${i + 1}/${gridCount} · ${cellSeed}`,
          badges: [`${ctrl.key}: ${formatted}`],
          seed: cellSeed,
          palette,
          params: cellParams,
        });
      }
      return specs;
    }

    if (gridExploreMode === 'matrix2d') {
      const ctrlX = sliderControls.find((c) => c.key === sweepParamX) ?? sliderControls[0];
      const ctrlY =
        sliderControls.find((c) => c.key === sweepParamY) ??
        sliderControls[1] ??
        sliderControls[0];
      if (!ctrlX || !ctrlY) return [];

      const cols = gridCount === 4 ? 2 : gridCount === 12 ? 4 : 3;
      const rows = Math.max(2, Math.ceil(gridCount / cols));

      for (let i = 0; i < gridCount; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const tx = cols <= 1 ? 0.5 : lerp(0.1, 0.9, col / (cols - 1));
        const ty = rows <= 1 ? 0.5 : lerp(0.1, 0.9, row / (rows - 1));
        const valX = snapToStep(lerp(ctrlX.min, ctrlX.max, tx), ctrlX.min, ctrlX.max, ctrlX.step);
        const valY = snapToStep(lerp(ctrlY.min, ctrlY.max, ty), ctrlY.min, ctrlY.max, ctrlY.step);
        const cellSeed = gridKeepSameSeed ? seed : `${seed}-m${i + 1}`;
        const cellParams: Record<string, unknown> = {
          ...resolvedParams,
          [ctrlX.key]: valX,
          [ctrlY.key]: valY,
        };
        const fx = formatNum(valX, ctrlX.step, ctrlX.unit);
        const fy = formatNum(valY, ctrlY.step, ctrlY.unit);
        specs.push({
          id: `matrix2d-${i}-${valX}-${valY}-${cellSeed}`,
          index: i,
          title: `Col ${col + 1} × Row ${row + 1}`,
          subtitle: `Seed: ${cellSeed}`,
          badges: [
            `${ctrlX.label.split(' ')[0]}: ${fx}`,
            `${ctrlY.label.split(' ')[0]}: ${fy}`,
          ],
          seed: cellSeed,
          palette,
          params: cellParams,
        });
      }
      return specs;
    }

    if (gridExploreMode === 'mediums') {
      // Painting Mediums Matrix: Compare Watercolor, Oil Impasto, Acrylic Knife, Gouache, Mixed Atelier & Intaglio Charcoal side-by-side!
      const mediumCtrl =
        selectControls.find(
          (c) => c.key === 'paintMedium' || c.key === 'underWashMedium' || c.key === 'style' || c.key === 'harmonyMode',
        ) ?? selectControls[0];
      const secondaryMediumCtrl = selectControls.find((c) => c.key === 'overStrokeMedium');
      const topoCtrl = selectControls.find((c) => c.key === 'pathTopology' || c.key === 'mode');

      for (let i = 0; i < gridCount; i++) {
        const medOpt = PAINT_MEDIUM_OPTIONS[i % PAINT_MEDIUM_OPTIONS.length];
        const overOpt = PAINT_MEDIUM_OPTIONS[(i + 2) % PAINT_MEDIUM_OPTIONS.length];
        const cellSeed = gridKeepSameSeed ? seed : `${seed}-med${i + 1}`;
        const cellParams: Record<string, unknown> = {
          ...resolvedParams,
        };
        const badges: string[] = [];

        if ('paintMedium' in resolvedParams) {
          cellParams.paintMedium = medOpt.value;
          badges.push(medOpt.label);
        } else if ('underWashMedium' in resolvedParams) {
          cellParams.underWashMedium = medOpt.value;
          if (secondaryMediumCtrl) {
            cellParams.overStrokeMedium = overOpt.value;
            badges.push(`Wash: ${medOpt.label.split(' ')[0]}`);
            badges.push(`Over: ${overOpt.label.split(' ')[0]}`);
          } else {
            badges.push(medOpt.label);
          }
        } else if (mediumCtrl) {
          const opt = mediumCtrl.options[i % mediumCtrl.options.length];
          cellParams[mediumCtrl.key] = opt.value;
          badges.push(opt.label);
        }

        if (topoCtrl && i >= PAINT_MEDIUM_OPTIONS.length) {
          const tOpt = topoCtrl.options[i % topoCtrl.options.length];
          cellParams[topoCtrl.key] = tOpt.value;
          badges.push(tOpt.label);
        }

        specs.push({
          id: `mediums-${i}-${medOpt.value}-${cellSeed}`,
          index: i,
          title:
            'underWashMedium' in resolvedParams
              ? `${medOpt.label.split(' ')[0]} × ${overOpt.label.split(' ')[0]}`
              : medOpt.label,
          subtitle: `Seed: ${cellSeed}`,
          badges,
          seed: cellSeed,
          palette,
          params: cellParams,
        });
      }
      return specs;
    }

    // 'styles' mode: Showcase every design style / preset / ink palette across the grid!
    const primarySelect = selectControls[0];
    for (let i = 0; i < gridCount; i++) {
      const preset = generator.presets[i % generator.presets.length];
      const pal =
        i < generator.presets.length
          ? getPrintPalette(preset.paletteId)
          : PRINT_PALETTES[i % PRINT_PALETTES.length];
      const cellSeed = gridKeepSameSeed ? seed : `${preset.seed}-${i + 1}`;
      const cellParams: Record<string, unknown> = {
        ...generator.defaults,
        ...resolvedParams,
        ...preset.params,
      };
      if (primarySelect) {
        const opt = primarySelect.options[i % primarySelect.options.length];
        cellParams[primarySelect.key] = opt.value;
      }
      const styleLabel = primarySelect
        ? primarySelect.options.find((o) => o.value === String(cellParams[primarySelect.key]))
            ?.label ?? preset.name
        : preset.name;

      specs.push({
        id: `styles-${i}-${cellSeed}-${pal.id}`,
        index: i,
        title: styleLabel,
        subtitle: `${pal.name} · ${cellSeed}`,
        badges: [pal.name, `Seed: ${cellSeed}`],
        seed: cellSeed,
        palette: pal,
        params: cellParams,
      });
    }
    return specs;
  }, [
    viewMode,
    generator,
    seed,
    gridExploreMode,
    cohesion,
    gridBatchNonce,
    gridCount,
    palette,
    resolvedParams,
    sliderControls,
    selectControls,
    sweepParamX,
    sweepParamY,
    gridKeepSameSeed,
  ]);

  // Thumbnail dimensions for grid cells so 4–12 plates render smoothly at 60fps
  const gridThumbDim = useMemo(() => {
    const baseMin = gridCount <= 4 ? 520 : gridCount <= 6 ? 450 : 380;
    const scale = baseMin / Math.min(aspect.width, aspect.height);
    return {
      width: Math.round(aspect.width * scale),
      height: Math.round(aspect.height * scale),
    };
  }, [gridCount, aspect.width, aspect.height]);

  // Sync ref for animation loop
  useEffect(() => {
    runningRef.current = isRunning;
  }, [isRunning]);

  // Restart deterministic Canvas session(s) whenever inputs or viewMode change
  useEffect(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

    if (viewMode === 'single') {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = aspect.width;
      canvas.height = aspect.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rng = createRng(`${generator.id}::${seed}`);
      const unit = Math.min(aspect.width, aspect.height) / 1000;
      const session = generator.createSession({
        ctx,
        width: aspect.width,
        height: aspect.height,
        unit,
        rng,
        seed,
        palette,
        params: resolvedParams,
      });
      sessionRef.current = session;
      setProgress(0);
      setIsRunning(true);
      runningRef.current = true;

      const stepsPerFrame = Math.max(12, Math.ceil(session.totalSteps / 180));

      const tick = () => {
        const s = sessionRef.current;
        if (!s) return;
        if (!runningRef.current) {
          rafRef.current = null;
          return;
        }
        const p = s.step(stepsPerFrame);
        setProgress(p);
        if (p < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          setIsRunning(false);
        }
      };

      rafRef.current = requestAnimationFrame(tick);
      return () => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      };
    }

    // MULTI-PLATE GRID MODE:
    const sessions: PrintSession[] = [];
    for (let i = 0; i < gridSpecs.length; i++) {
      const spec = gridSpecs[i];
      const canvas = gridCanvasRefs.current[i];
      if (!canvas) continue;
      canvas.width = gridThumbDim.width;
      canvas.height = gridThumbDim.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      const rng = createRng(`${generator.id}::${spec.seed}`);
      const unit = Math.min(gridThumbDim.width, gridThumbDim.height) / 1000;
      const sess = generator.createSession({
        ctx,
        width: gridThumbDim.width,
        height: gridThumbDim.height,
        unit,
        rng,
        seed: spec.seed,
        palette: spec.palette,
        params: spec.params,
      });
      sessions.push(sess);
    }

    gridSessionsRef.current = sessions;
    setProgress(0);
    setIsRunning(true);
    runningRef.current = true;

    const tickGrid = () => {
      if (!runningRef.current) {
        rafRef.current = null;
        return;
      }
      const activeSessions = gridSessionsRef.current;
      if (activeSessions.length === 0) return;

      let totalProg = 0;
      let allDone = true;
      // Scale step budget so all N cells complete smoothly in ~2.5 seconds
      const framesTarget = Math.max(55, Math.round(135 / Math.sqrt(activeSessions.length)));

      for (let i = 0; i < activeSessions.length; i++) {
        const s = activeSessions[i];
        if (s.completedSteps < s.totalSteps) {
          const budget = Math.max(16, Math.ceil(s.totalSteps / framesTarget));
          const p = s.step(budget);
          totalProg += p;
          if (p < 1) allDone = false;
        } else {
          totalProg += 1;
        }
      }

      setProgress(totalProg / activeSessions.length);
      if (!allDone) {
        rafRef.current = requestAnimationFrame(tickGrid);
      } else {
        rafRef.current = null;
        setIsRunning(false);
      }
    };

    rafRef.current = requestAnimationFrame(tickGrid);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [
    viewMode,
    generator,
    seed,
    aspect.width,
    aspect.height,
    palette,
    resolvedParams,
    gridSpecs,
    gridThumbDim.width,
    gridThumbDim.height,
  ]);

  const togglePlayPause = useCallback(() => {
    if (viewMode === 'grid') {
      const sessions = gridSessionsRef.current;
      if (sessions.length === 0) return;
      const allFinished = sessions.every((s) => s.completedSteps >= s.totalSteps);
      if (allFinished) {
        setGridBatchNonce((n) => n + 1);
        return;
      }
      if (runningRef.current) {
        runningRef.current = false;
        setIsRunning(false);
      } else {
        runningRef.current = true;
        setIsRunning(true);
        const framesTarget = Math.max(55, Math.round(135 / Math.sqrt(sessions.length)));
        const tickGrid = () => {
          if (!runningRef.current) return;
          let sum = 0;
          let done = true;
          for (const s of gridSessionsRef.current) {
            if (s.completedSteps < s.totalSteps) {
              const p = s.step(Math.max(16, Math.ceil(s.totalSteps / framesTarget)));
              sum += p;
              if (p < 1) done = false;
            } else {
              sum += 1;
            }
          }
          setProgress(sum / gridSessionsRef.current.length);
          if (!done) rafRef.current = requestAnimationFrame(tickGrid);
          else setIsRunning(false);
        };
        rafRef.current = requestAnimationFrame(tickGrid);
      }
      return;
    }

    const s = sessionRef.current;
    if (!s) return;
    if (s.completedSteps >= s.totalSteps) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const rng = createRng(`${generator.id}::${seed}`);
      const unit = Math.min(aspect.width, aspect.height) / 1000;
      const fresh = generator.createSession({
        ctx,
        width: aspect.width,
        height: aspect.height,
        unit,
        rng,
        seed,
        palette,
        params: resolvedParams,
      });
      sessionRef.current = fresh;
      setProgress(0);
      setIsRunning(true);
      runningRef.current = true;
      const stepsPerFrame = Math.max(12, Math.ceil(fresh.totalSteps / 180));
      const tick = () => {
        if (!runningRef.current || !sessionRef.current) return;
        const p = sessionRef.current.step(stepsPerFrame);
        setProgress(p);
        if (p < 1) rafRef.current = requestAnimationFrame(tick);
        else setIsRunning(false);
      };
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    if (runningRef.current) {
      runningRef.current = false;
      setIsRunning(false);
    } else {
      runningRef.current = true;
      setIsRunning(true);
      const stepsPerFrame = Math.max(12, Math.ceil(s.totalSteps / 180));
      const tick = () => {
        if (!runningRef.current || !sessionRef.current) return;
        const p = sessionRef.current.step(stepsPerFrame);
        setProgress(p);
        if (p < 1) rafRef.current = requestAnimationFrame(tick);
        else setIsRunning(false);
      };
      rafRef.current = requestAnimationFrame(tick);
    }
  }, [viewMode, generator, seed, aspect.width, aspect.height, palette, resolvedParams]);

  const finishImmediately = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    if (viewMode === 'grid') {
      for (const s of gridSessionsRef.current) {
        if (s.completedSteps < s.totalSteps) {
          s.step(s.totalSteps - s.completedSteps);
        }
      }
      setProgress(1);
      runningRef.current = false;
      setIsRunning(false);
      return;
    }
    const s = sessionRef.current;
    if (!s || s.completedSteps >= s.totalSteps) return;
    const p = s.step(s.totalSteps - s.completedSteps);
    setProgress(p);
    runningRef.current = false;
    setIsRunning(false);
  }, [viewMode]);

  const shuffleSeed = useCallback(() => {
    seedCounterRef.current += 1;
    const r = createRng(`${generator.id}:${seedCounterRef.current}:${Date.now()}`);
    setSeed(`${r.pick(SEED_WORDS)}-${r.int(10, 99)}`);
    setGridBatchNonce((n) => n + 1);
    setActivePresetId(null);
  }, [generator.id]);

  // Spacebar shuffles seed cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
      if (e.code === 'Space') {
        e.preventDefault();
        shuffleSeed();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shuffleSeed]);

  const selectGenerator = useCallback((id: string) => {
    const gen: AnyPrintGenerator = getPrintGenerator(id);
    const first = gen.presets[0];
    setGeneratorId(gen.id);
    setSeed(first.seed);
    setAspectId(first.aspectId);
    setPalette(getPrintPalette(first.paletteId));
    setParams({ ...gen.defaults, ...first.params });
    setActivePresetId(first.id);
  }, []);

  const applyPreset = useCallback(
    (preset: PrintPreset<Record<string, unknown>>) => {
      setSeed(preset.seed);
      setAspectId(preset.aspectId);
      setPalette(getPrintPalette(preset.paletteId));
      setParams({ ...generator.defaults, ...preset.params });
      setActivePresetId(preset.id);
    },
    [generator.defaults],
  );

  const updateParam = useCallback((key: string, value: unknown) => {
    setParams((prev) => ({ ...prev, [key]: value }));
    setActivePresetId(null);
  }, []);

  const resetDefaults = useCallback(() => {
    setParams({ ...generator.defaults });
    setActivePresetId(null);
  }, [generator.defaults]);

  // Promote a grid card into the Single Plate Stage
  const loadGridCellToSingle = useCallback((spec: GridCellSpec) => {
    setSeed(spec.seed);
    setPalette({ ...spec.palette });
    setParams({ ...spec.params });
    setActivePresetId(null);
    setViewMode('single');
  }, []);

  // Make a grid card the new anchor (Plate #1) and evolve a fresh grid of variations around it!
  const evolveFromGridCell = useCallback((spec: GridCellSpec) => {
    setSeed(spec.seed);
    setPalette({ ...spec.palette });
    setParams({ ...spec.params });
    setActivePresetId(null);
    setGridExploreMode('family');
    setGridBatchNonce((n) => n + 1);
  }, []);

  // Export any single plate (or grid card) at full 1x / 2x / 3x resolution
  const renderAndDownloadPlate = useCallback(
    (
      targetSeed: string,
      targetPalette: PrintPalette,
      targetParams: Record<string, unknown>,
      scale: 1 | 2 | 3,
    ) => {
      setExportingScale(scale);
      window.setTimeout(() => {
        try {
          const outW = aspect.width * scale;
          const outH = aspect.height * scale;
          const off = document.createElement('canvas');
          off.width = outW;
          off.height = outH;
          const ctx = off.getContext('2d');
          if (!ctx) return;

          const rng = createRng(`${generator.id}::${targetSeed}`);
          const unit = Math.min(outW, outH) / 1000;
          const session = generator.createSession({
            ctx,
            width: outW,
            height: outH,
            unit,
            rng,
            seed: targetSeed,
            palette: targetPalette,
            params: targetParams,
          });
          session.step(session.totalSteps);

          const url = off.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = url;
          a.download = `${generator.id}-${targetSeed}-${outW}x${outH}.png`;
          a.click();
        } finally {
          setExportingScale(null);
        }
      }, 30);
    },
    [aspect.width, aspect.height, generator],
  );

  // Export the entire Multi-Plate Grid as a gallery Contact Sheet PNG!
  const handleExportContactSheet = useCallback(() => {
    if (gridSpecs.length === 0) return;
    setExportingSheet(true);
    window.setTimeout(() => {
      try {
        // Ensure all grid cells have finished rendering first
        for (const s of gridSessionsRef.current) {
          if (s.completedSteps < s.totalSteps) {
            s.step(s.totalSteps - s.completedSteps);
          }
        }

        const cols = gridCount === 4 ? 2 : gridCount === 12 ? 4 : 3;
        const rows = Math.ceil(gridSpecs.length / cols);
        const pad = 36;
        const captionH = 54;
        const cellW = gridThumbDim.width + 24;
        const cellH = gridThumbDim.height + 24 + captionH;
        const headerH = 74;

        const sheetW = pad * 2 + cols * cellW + (cols - 1) * 24;
        const sheetH = pad * 2 + headerH + rows * cellH + (rows - 1) * 24;

        const sheet = document.createElement('canvas');
        sheet.width = sheetW;
        sheet.height = sheetH;
        const ctx = sheet.getContext('2d');
        if (!ctx) return;

        // Warm archival museum mat background
        ctx.fillStyle = galleryMat ? '#E9E6DF' : '#141413';
        ctx.fillRect(0, 0, sheetW, sheetH);

        // Header title & metadata
        ctx.fillStyle = galleryMat ? '#181816' : '#F4F4F0';
        ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
        ctx.fillText(
          `${generator.name} — ${gridExploreMode.toUpperCase()} CONTACT SHEET (${gridSpecs.length} Plates)`,
          pad,
          pad + 26,
        );
        ctx.fillStyle = galleryMat ? '#66635B' : '#9E9C94';
        ctx.font = '13px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(
          `Anchor Seed: ${seed} · Palette: ${palette.name} · Format: ${aspect.label}`,
          pad,
          pad + 50,
        );

        for (let i = 0; i < gridSpecs.length; i++) {
          const spec = gridSpecs[i];
          const srcCanvas = gridCanvasRefs.current[i];
          if (!srcCanvas) continue;
          const col = i % cols;
          const row = Math.floor(i / cols);
          const x0 = pad + col * (cellW + 24);
          const y0 = pad + headerH + row * (cellH + 24);

          // White gallery frame card
          ctx.fillStyle = galleryMat ? '#FFFFFF' : '#1E1E1C';
          ctx.fillRect(x0, y0, cellW, cellH);

          ctx.drawImage(srcCanvas, x0 + 12, y0 + 12, gridThumbDim.width, gridThumbDim.height);

          // Caption text under each plate
          ctx.fillStyle = galleryMat ? '#181816' : '#F2F0E8';
          ctx.font = 'bold 13px ui-monospace, SFMono-Regular, monospace';
          ctx.fillText(spec.title, x0 + 14, y0 + 12 + gridThumbDim.height + 22);

          ctx.fillStyle = galleryMat ? '#6B6860' : '#A09E96';
          ctx.font = '11.5px ui-monospace, SFMono-Regular, monospace';
          const badgeLine = spec.badges.join(' · ') || spec.subtitle;
          ctx.fillText(badgeLine.slice(0, 52), x0 + 14, y0 + 12 + gridThumbDim.height + 42);
        }

        const url = sheet.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = `${generator.id}-contact-sheet-${seed}-${gridSpecs.length}x.png`;
        a.click();
      } finally {
        setExportingSheet(false);
      }
    }, 30);
  }, [
    gridSpecs,
    gridCount,
    gridThumbDim.width,
    gridThumbDim.height,
    galleryMat,
    generator.name,
    generator.id,
    gridExploreMode,
    seed,
    palette.name,
    aspect.label,
  ]);

  const visibleControls = controls.filter((c) => !c.when || c.when(resolvedParams));
  const groupedControls = CONTROL_GROUPS.map((g) => ({
    ...g,
    items: visibleControls.filter((c) => (c.group ?? 'composition') === g.id),
  })).filter((g) => g.items.length > 0);

  const gridColsClass =
    gridCount === 4
      ? 'grid-cols-1 md:grid-cols-2'
      : gridCount === 12
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#141413] text-zinc-100">
      {/* Top Studio Bar */}
      <header className="flex h-13 shrink-0 items-center justify-between border-b border-white/10 bg-[#1A1A18] px-4">
        <div className="flex items-center gap-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="100 100 400 400"
            aria-hidden="true"
            className="h-6 w-6"
          >
            <path
              d="M 289.22 483.02 C 233.08 488.91, 193.21 506.77, 155.51 471.02 C 117.8 435.28, 113.03 377.42, 115.2 318.05 C 117.37 258.67, 132.6 240.56, 165.52 196.99 C 198.44 153.43, 216.12 122.43, 267.14 116.98 C 318.15 111.54, 358.81 131.55, 400.98 171.86 C 443.15 212.17, 458.82 244.11, 461.78 303.04 C 464.73 361.96, 452.01 404.82, 414.62 443.82 C 377.23 482.81, 345.36 477.12, 289.22 483.02 Z"
              fill="#ea580c"
              fillOpacity="0.38"
            />
            <path
              d="M 365.87 476.85 C 317.57 499.21, 304.45 480.1, 261.87 462.66 C 219.3 445.22, 196.78 437.29, 169.38 396.34 C 141.98 355.39, 128.99 328.2, 135.41 273.67 C 141.83 219.14, 155.94 175.44, 199.01 144.68 C 242.09 113.91, 285.92 108.93, 334.22 131.66 C 382.52 154.39, 389.32 200.24, 421.95 249.59 C 454.57 298.95, 496.95 310.22, 484.8 359.45 C 472.65 408.69, 414.17 454.49, 365.87 476.85 Z"
              fill="#ea580c"
            />
          </svg>
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-bold tracking-tight text-white">
              Blob Creator
            </span>
            <span className="rounded bg-orange-500/15 px-1.5 py-0.5 font-mono-lab text-[10px] font-medium text-orange-400 uppercase">
              Print Lab
            </span>
          </div>

          {/* Primary View Switcher: Single Plate vs Multi-Plate Variation Grid */}
          <div className="ml-2 flex items-center rounded-lg border border-white/15 bg-zinc-900 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('single')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'single'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Single Plate</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'grid'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Grid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Variation Grid</span>
              <span className="rounded bg-black/25 px-1.5 py-0.2 font-mono-lab text-[10px]">
                {gridCount}×
              </span>
            </button>
          </div>
        </div>

        {/* High-DPI Export Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setGalleryMat((m) => !m)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              galleryMat
                ? 'border-white/25 bg-white/10 text-white'
                : 'border-white/10 text-zinc-400 hover:text-white'
            }`}
          >
            <Frame className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Wall Mat</span>
          </button>

          {viewMode === 'grid' ? (
            <button
              type="button"
              disabled={exportingSheet}
              onClick={handleExportContactSheet}
              className="inline-flex items-center gap-1.5 rounded-md bg-orange-600 px-3 py-1.5 font-mono-lab text-[11px] font-medium text-white transition-colors hover:bg-orange-500 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {exportingSheet ? 'Rendering Sheet…' : `Export Contact Sheet (${gridCount}× PNG)`}
              </span>
            </button>
          ) : (
            <div className="flex items-center overflow-hidden rounded-md border border-white/15 bg-zinc-900">
              {([1, 2, 3] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  disabled={exportingScale !== null}
                  onClick={() => renderAndDownloadPlate(seed, palette, resolvedParams, sc)}
                  className={`inline-flex items-center gap-1 border-r border-white/10 px-2.5 py-1.5 font-mono-lab text-[11px] font-medium transition-colors last:border-r-0 ${
                    sc === 2
                      ? 'bg-orange-600 text-white hover:bg-orange-500'
                      : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  } disabled:opacity-50`}
                  title={`Render fresh ${aspect.width * sc}×${aspect.height * sc}px PNG`}
                >
                  {sc === 2 && <Download className="h-3 w-3" aria-hidden="true" />}
                  <span>
                    {exportingScale === sc
                      ? 'Rendering…'
                      : sc === 1
                        ? 'PNG 1×'
                        : sc === 2
                          ? 'Print 2×'
                          : 'Poster 3×'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar: Algorithms, Presets, Aspect Ratio & Ink Palettes */}
        <aside className="flex w-72 shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-[#181816]">
          {/* Generators */}
          <section className="border-b border-white/10 p-4">
            <h2 className="font-mono-lab text-[10px] font-semibold tracking-widest text-zinc-500 uppercase">
              Studio Engines ({PRINT_GENERATORS.length})
            </h2>
            <div className="mt-3 flex flex-col gap-1.5">
              {PRINT_GENERATORS.map((g) => {
                const active = g.id === generator.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => selectGenerator(g.id)}
                    className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition-colors ${
                      active
                        ? 'border-orange-500/60 bg-orange-500/10 text-white'
                        : 'border-white/5 bg-white/[0.02] text-zinc-400 hover:border-white/15 hover:text-zinc-200'
                    }`}
                  >
                    <span className="font-display text-xs font-semibold">{g.name}</span>
                    <span className="mt-0.5 text-[11px] leading-snug text-zinc-500">
                      {g.tagline}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Curated Presets */}
          <section className="border-b border-white/10 p-4">
            <h2 className="flex items-center gap-1.5 font-mono-lab text-[10px] font-semibold tracking-widest text-zinc-500 uppercase">
              <Sparkles className="h-3 w-3 text-orange-400" aria-hidden="true" />
              Curated Plates ({generator.presets.length})
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {generator.presets.map((preset) => {
                const active = preset.id === activePresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-white bg-white text-zinc-950'
                        : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Paper Format */}
          <section className="border-b border-white/10 p-4">
            <h2 className="font-mono-lab text-[10px] font-semibold tracking-widest text-zinc-500 uppercase">
              Plate Format
            </h2>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {ASPECT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setAspectId(opt.id);
                    setActivePresetId(null);
                  }}
                  className={`rounded-md border px-2 py-1.5 font-mono-lab text-[11px] transition-colors ${
                    opt.id === aspectId
                      ? 'border-orange-500/70 bg-orange-500/15 text-orange-200'
                      : 'border-white/10 text-zinc-400 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* Ink & Paper Palettes */}
          <section className="p-4">
            <h2 className="font-mono-lab text-[10px] font-semibold tracking-widest text-zinc-500 uppercase">
              Paper &amp; Ink ({PRINT_PALETTES.length})
            </h2>
            <div className="mt-2.5 flex flex-col gap-1.5">
              {PRINT_PALETTES.map((pal) => {
                const active = pal.id === palette.id;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => {
                      setPalette({ ...pal });
                      setActivePresetId(null);
                    }}
                    className={`flex items-center justify-between rounded-md border px-2.5 py-2 text-xs transition-colors ${
                      active
                        ? 'border-white/40 bg-white/10 text-white'
                        : 'border-white/5 text-zinc-400 hover:border-white/15 hover:text-zinc-200'
                    }`}
                  >
                    <span className="truncate">{pal.name}</span>
                    <span className="flex items-center gap-1">
                      {[pal.paper, pal.inkPrimary, pal.inkSecondary].map((hex, i) => (
                        <span
                          key={i}
                          className="h-3.5 w-3.5 rounded-full border border-white/25"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Live custom ink color overrides */}
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
              {(
                [
                  ['paper', 'Paper'],
                  ['inkPrimary', 'Ink 1'],
                  ['inkSecondary', 'Ink 2'],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="flex flex-col gap-1 text-[10px] text-zinc-400">
                  <span className="font-mono-lab uppercase">{label}</span>
                  <span className="flex items-center gap-1.5 rounded border border-white/10 bg-zinc-900 px-1.5 py-1">
                    <input
                      type="color"
                      value={palette[field]}
                      onChange={(e) =>
                        setPalette((prev) => ({
                          ...prev,
                          id: 'custom',
                          [field]: e.target.value,
                        }))
                      }
                      className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                    />
                    <span className="truncate font-mono-lab text-[9.5px] text-zinc-300">
                      {palette[field]}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </section>
        </aside>

        {/* Center Gallery Print Stage */}
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Playback & Seed Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#161614] px-5 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlayPause}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
              >
                {isRunning ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{progress >= 1 ? 'Replay' : 'Resume'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={finishImmediately}
                disabled={progress >= 1}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10 disabled:opacity-40"
              >
                <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Finish Now</span>
              </button>
            </div>

            {/* Seed Input + Shuffle */}
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 rounded-md border border-white/15 bg-zinc-900/90 px-2.5 py-1">
                <span className="font-mono-lab text-[10px] text-zinc-500 uppercase">Seed</span>
                <input
                  type="text"
                  value={seed}
                  onChange={(e) => {
                    setSeed(e.target.value);
                    setActivePresetId(null);
                  }}
                  className="w-32 bg-transparent font-mono-lab text-xs text-white focus:outline-none"
                />
              </label>
              <button
                type="button"
                onClick={shuffleSeed}
                title="Shuffle Seed (Space)"
                className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-orange-500 hover:text-white"
              >
                <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{viewMode === 'grid' ? 'Shuffle Batch' : 'Shuffle'}</span>
              </button>
            </div>
          </div>

          {/* Grid Parameter Explorer Sub-Toolbar (visible when in Variation Grid mode) */}
          {viewMode === 'grid' && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#1B1B18] px-5 py-2.5">
              {/* Exploration Mode Tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 inline-flex items-center gap-1 font-mono-lab text-[10px] font-semibold tracking-wider text-orange-400 uppercase">
                  <Sliders className="h-3 w-3" aria-hidden="true" />
                  Grid Mode:
                </span>
                {(
                  [
                    ['family', 'Parameter Jitter'],
                    ['mediums', 'Painting Mediums Matrix'],
                    ['sweep1d', '1D Parameter Sweep'],
                    ['matrix2d', '2D Matrix (X × Y)'],
                    ['styles', 'Style & Palette Matrix'],
                  ] as const
                ).map(([mId, mLabel]) => (
                  <button
                    key={mId}
                    type="button"
                    onClick={() => setGridExploreMode(mId)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      gridExploreMode === mId
                        ? 'border-orange-500/80 bg-orange-500/20 text-white'
                        : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {mLabel}
                  </button>
                ))}
              </div>

              {/* Dynamic Mode Controls: Cohesion OR Sweep Axis Selectors + Plate Count */}
              <div className="flex flex-wrap items-center gap-3">
                {gridExploreMode === 'family' && (
                  <div className="flex items-center gap-1 rounded-md border border-white/10 bg-zinc-900 p-0.5">
                    <span className="px-2 font-mono-lab text-[10px] text-zinc-500 uppercase">
                      Spread
                    </span>
                    {(['tight', 'balanced', 'bold', 'wild'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setCohesion(lvl)}
                        className={`rounded px-2 py-0.5 font-mono-lab text-[10.5px] capitalize transition-colors ${
                          cohesion === lvl
                            ? 'bg-white text-zinc-950 font-semibold'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                )}

                {(gridExploreMode === 'sweep1d' || gridExploreMode === 'matrix2d') && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1.5 rounded-md border border-white/15 bg-zinc-900 px-2 py-1 text-[11px]">
                      <span className="font-mono-lab text-[10px] text-orange-400 uppercase">
                        {gridExploreMode === 'matrix2d' ? 'Col X:' : 'Sweep:'}
                      </span>
                      <select
                        value={sweepParamX}
                        onChange={(e) => setSweepParamX(e.target.value)}
                        className="bg-zinc-900 font-medium text-white focus:outline-none"
                      >
                        {sliderControls.map((sc) => (
                          <option key={sc.key} value={sc.key}>
                            {sc.label} ({sc.min}..{sc.max})
                          </option>
                        ))}
                      </select>
                    </label>

                    {gridExploreMode === 'matrix2d' && (
                      <label className="flex items-center gap-1.5 rounded-md border border-white/15 bg-zinc-900 px-2 py-1 text-[11px]">
                        <span className="font-mono-lab text-[10px] text-orange-400 uppercase">
                          Row Y:
                        </span>
                        <select
                          value={sweepParamY}
                          onChange={(e) => setSweepParamY(e.target.value)}
                          className="bg-zinc-900 font-medium text-white focus:outline-none"
                        >
                          {sliderControls.map((sc) => (
                            <option key={sc.key} value={sc.key}>
                              {sc.label} ({sc.min}..{sc.max})
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    <button
                      type="button"
                      onClick={() => setGridKeepSameSeed((s) => !s)}
                      className={`rounded-md border px-2 py-1 font-mono-lab text-[10.5px] transition-colors ${
                        gridKeepSameSeed
                          ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                          : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white'
                      }`}
                      title="Keep identical seed across all cells to isolate pure parameter effects"
                    >
                      {gridKeepSameSeed ? 'Same Seed (Locked)' : 'Varied Seeds'}
                    </button>
                  </div>
                )}

                {/* Grid Count Selector: 4 / 6 / 9 / 12 */}
                <div className="flex items-center gap-1 rounded-md border border-white/15 bg-zinc-900 p-0.5">
                  <span className="px-1.5 font-mono-lab text-[10px] text-zinc-500 uppercase">
                    Plates
                  </span>
                  {([4, 6, 9, 12] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setGridCount(cnt)}
                      className={`rounded px-2 py-0.5 font-mono-lab text-[11px] font-medium transition-colors ${
                        gridCount === cnt
                          ? 'bg-orange-500 text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Live Progress Hairline */}
          <div className="h-0.5 w-full bg-white/5">
            <div
              className="h-full bg-orange-500 transition-[width] duration-75"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>

          {/* Canvas Gallery Viewport */}
          {viewMode === 'single' ? (
            <div
              className={`flex min-h-0 flex-1 items-center justify-center overflow-auto p-8 transition-colors ${
                galleryMat ? 'bg-[#E9E6DF]' : 'bg-[#111110]'
              }`}
            >
              <div
                className={`relative flex items-center justify-center transition-all ${
                  galleryMat
                    ? 'bg-white p-5 shadow-[0_28px_70px_-18px_rgba(0,0,0,0.35)] ring-1 ring-black/10'
                    : 'shadow-2xl ring-1 ring-white/10'
                }`}
                style={{
                  maxHeight: '100%',
                  maxWidth: '100%',
                }}
              >
                <canvas
                  ref={canvasRef}
                  className="block max-h-[calc(100vh-195px)] max-w-full object-contain"
                  style={{
                    aspectRatio: `${aspect.width} / ${aspect.height}`,
                  }}
                />
              </div>
            </div>
          ) : (
            <div
              className={`min-h-0 flex-1 overflow-y-auto p-6 transition-colors ${
                galleryMat ? 'bg-[#E9E6DF]' : 'bg-[#111110]'
              }`}
            >
              <div className={`mx-auto grid max-w-7xl gap-6 ${gridColsClass}`}>
                {gridSpecs.map((spec, idx) => (
                  <div
                    key={spec.id}
                    className={`group relative flex flex-col overflow-hidden rounded-xl transition-all ${
                      galleryMat
                        ? 'bg-white p-3.5 text-zinc-900 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.22)] ring-1 ring-black/10 hover:ring-2 hover:ring-orange-500'
                        : 'bg-[#1A1A18] p-3.5 text-zinc-100 shadow-xl ring-1 ring-white/10 hover:ring-2 hover:ring-orange-500'
                    }`}
                  >
                    {/* Plate Canvas */}
                    <div className="relative flex items-center justify-center overflow-hidden bg-zinc-950/5">
                      <canvas
                        ref={(el) => {
                          gridCanvasRefs.current[idx] = el;
                        }}
                        onClick={() => loadGridCellToSingle(spec)}
                        className="block max-h-[380px] w-full cursor-pointer object-contain transition-transform duration-200 group-hover:scale-[1.01]"
                        style={{
                          aspectRatio: `${aspect.width} / ${aspect.height}`,
                        }}
                        title="Click to open this plate at full resolution in Single Plate stage"
                      />

                      {/* Floating Quick Actions Overlay on Hover */}
                      <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-center justify-between gap-1.5 opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => loadGridCellToSingle(spec)}
                          className="inline-flex items-center gap-1 rounded-md bg-zinc-950/90 px-2.5 py-1.5 font-mono-lab text-[10.5px] font-medium text-white shadow-lg backdrop-blur hover:bg-orange-600"
                        >
                          <Maximize2 className="h-3 w-3" aria-hidden="true" />
                          <span>Inspect 1000px</span>
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => evolveFromGridCell(spec)}
                            className="inline-flex items-center gap-1 rounded-md bg-zinc-950/90 px-2 py-1.5 font-mono-lab text-[10.5px] font-medium text-orange-300 shadow-lg backdrop-blur hover:bg-orange-600 hover:text-white"
                            title="Make this plate #1 and generate a new grid of variations around its parameters"
                          >
                            <Wand2 className="h-3 w-3" aria-hidden="true" />
                            <span>Evolve</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              renderAndDownloadPlate(spec.seed, spec.palette, spec.params, 2)
                            }
                            className="inline-flex items-center gap-1 rounded-md bg-zinc-950/90 px-2 py-1.5 font-mono-lab text-[10.5px] font-medium text-zinc-200 shadow-lg backdrop-blur hover:bg-white hover:text-zinc-950"
                            title="Render & download high-res 2× print PNG of this plate"
                          >
                            <Download className="h-3 w-3" aria-hidden="true" />
                            <span>2×</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Plate Metadata Footer */}
                    <div className="mt-3 flex flex-col gap-1.5 px-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-display text-xs font-bold">
                          {spec.title}
                        </span>
                        <span
                          className={`shrink-0 font-mono-lab text-[10px] ${
                            galleryMat ? 'text-zinc-500' : 'text-zinc-400'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                      </div>

                      {spec.badges.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {spec.badges.map((b, bIdx) => (
                            <span
                              key={bIdx}
                              className={`rounded px-1.5 py-0.5 font-mono-lab text-[10px] ${
                                galleryMat
                                  ? 'bg-zinc-100 text-zinc-700 ring-1 ring-black/5'
                                  : 'bg-white/10 text-zinc-300'
                              }`}
                            >
                              {b}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Subtle Bottom Readout */}
          <footer className="flex items-center justify-between border-t border-white/10 bg-[#161614] px-5 py-2 font-mono-lab text-[10.5px] text-zinc-500">
            <span>
              {viewMode === 'grid'
                ? `${generator.name} · ${gridSpecs.length}-Plate ${gridExploreMode.toUpperCase()} Grid (${gridThumbDim.width}×${gridThumbDim.height}px cells · Click any plate to inspect at ${aspect.width}×${aspect.height}px)`
                : `${generator.name} · ${aspect.width}×${aspect.height}px preview (exports up to ${aspect.width * 3}×${aspect.height * 3}px)`}
            </span>
            <span className="tabular-nums text-zinc-300">
              {progress >= 1 ? 'Complete · 100%' : `Etching… ${Math.round(progress * 100)}%`}
            </span>
          </footer>
        </main>

        {/* Right Inspector: Schema-Driven Parameters */}
        <aside className="flex w-76 shrink-0 flex-col overflow-y-auto border-l border-white/10 bg-[#181816] p-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-mono-lab text-[10px] font-semibold tracking-widest text-zinc-400 uppercase">
              Plate Parameters
            </h2>
            <button
              type="button"
              onClick={resetDefaults}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-zinc-400 hover:bg-white/5 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-zinc-400">{generator.description}</p>

          <div className="mt-5 flex flex-col gap-5">
            {groupedControls.map((grp) => (
              <div key={grp.id} className="flex flex-col gap-3">
                <h3 className="font-mono-lab text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                  {grp.label}
                </h3>

                {grp.items.map((ctrl) => {
                  const val = resolvedParams[ctrl.key];
                  if (ctrl.type === 'slider') {
                    const num = Number(val);
                    const isSweptX =
                      viewMode === 'grid' &&
                      (gridExploreMode === 'sweep1d' || gridExploreMode === 'matrix2d') &&
                      sweepParamX === ctrl.key;
                    const isSweptY =
                      viewMode === 'grid' &&
                      gridExploreMode === 'matrix2d' &&
                      sweepParamY === ctrl.key;
                    return (
                      <div key={ctrl.key} className="flex flex-col gap-0.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 text-zinc-300">
                            <span>{ctrl.label}</span>
                            {(isSweptX || isSweptY) && (
                              <span className="rounded bg-orange-500/20 px-1 py-0.2 font-mono-lab text-[9.5px] font-semibold text-orange-300">
                                {isSweptX ? 'SWEEP X' : 'SWEEP Y'}
                              </span>
                            )}
                          </span>
                          <div className="flex items-center gap-1">
                            {viewMode === 'grid' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSweepParamX(ctrl.key);
                                  setGridExploreMode('sweep1d');
                                }}
                                title={`Sweep ${ctrl.label} across the ${gridCount}-plate grid`}
                                className={`rounded px-1.5 py-0.5 font-mono-lab text-[9.5px] transition-colors ${
                                  isSweptX
                                    ? 'bg-orange-500 text-white'
                                    : 'bg-white/5 text-zinc-400 hover:bg-white/15 hover:text-white'
                                }`}
                              >
                                Sweep
                              </button>
                            )}
                            <span className="tabular-nums rounded bg-white/5 px-1.5 py-0.5 font-mono-lab text-[10.5px] text-zinc-200">
                              {formatNum(num, ctrl.step, ctrl.unit)}
                            </span>
                          </div>
                        </div>
                        <input
                          type="range"
                          className="lab-slider"
                          min={ctrl.min}
                          max={ctrl.max}
                          step={ctrl.step}
                          value={num}
                          onChange={(e) => updateParam(ctrl.key, Number(e.target.value))}
                        />
                      </div>
                    );
                  }

                  if (ctrl.type === 'toggle') {
                    const checked = Boolean(val);
                    return (
                      <label
                        key={ctrl.key}
                        className="flex cursor-pointer items-center justify-between text-xs text-zinc-300"
                      >
                        <span>{ctrl.label}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => updateParam(ctrl.key, e.target.checked)}
                          className="h-4 w-4 accent-orange-500"
                        />
                      </label>
                    );
                  }

                  // Use 2-column grid when select has > 3 options so labels stay readable!
                  const useGridLayout = ctrl.options.length > 3;
                  return (
                    <div key={ctrl.key} className="flex flex-col gap-1.5">
                      <span className="text-xs text-zinc-300">{ctrl.label}</span>
                      <div
                        className={
                          useGridLayout
                            ? 'grid grid-cols-2 gap-1 rounded-md bg-white/5 p-1'
                            : 'grid grid-flow-col auto-cols-fr gap-1 rounded-md bg-white/5 p-0.5'
                        }
                      >
                        {ctrl.options.map((opt) => {
                          const active = String(val) === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => updateParam(ctrl.key, opt.value)}
                              className={`rounded px-2 py-1.5 text-left text-[11px] font-medium transition-colors ${
                                active
                                  ? 'bg-white text-zinc-950 font-semibold'
                                  : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
