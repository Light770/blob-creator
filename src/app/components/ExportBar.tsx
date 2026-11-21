import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Check,
  Code2,
  Copy,
  Download,
  FileCode2,
  ImageDown,
  LayoutGrid,
} from 'lucide-react';
import {
  exportCssBackground,
  exportCssClipPath,
  exportReactComponent,
  exportSvg,
} from '@core/index';
import type { SetItem, SvgScene } from '@core/index';
import {
  downloadRaster,
  downloadSetContactSheet,
  downloadSetReactModule,
  downloadSetZip,
  downloadTextFile,
} from '../utils/exportRaster';
import { ExportCodeDrawer } from './ExportCodeDrawer';
import type { ExportTab } from './ExportCodeDrawer';

interface ExportBarProps {
  scene: SvgScene;
  setItems: readonly SetItem[];
  generatorId: string;
  generatorName: string;
  baseSeed: string;
}

function toComponentName(generatorId: string): string {
  const clean = generatorId
    .split(/[-_]+/)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
  return `${clean}Graphic`;
}

function legacyCopy(text: string): boolean {
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
  }
}

export function ExportBar({
  scene,
  setItems,
  generatorId,
  generatorName,
  baseSeed,
}: ExportBarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ExportTab>('svg');
  const [minifySvg, setMinifySvg] = useState(true);
  const [rasterScale, setRasterScale] = useState<1 | 2 | 3>(2);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [exportingRaster, setExportingRaster] = useState(false);

  const timerRef = useRef<number | null>(null);
  const lastAnnouncementRef = useRef('');

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const svgPretty = useMemo(
    () => exportSvg(scene, { minify: false, includeDimensions: true }),
    [scene],
  );
  const svgMin = useMemo(
    () => exportSvg(scene, { minify: true, includeDimensions: false }),
    [scene],
  );
  const jsxCode = useMemo(
    () =>
      exportReactComponent(scene, {
        componentName: toComponentName(scene.meta.generatorId),
        typescript: true,
      }),
    [scene],
  );
  const cssCode = useMemo(() => exportCssBackground(scene), [scene]);
  const clipResult = useMemo(() => exportCssClipPath(scene), [scene]);

  const activeCode = useMemo(() => {
    switch (activeTab) {
      case 'svg':
        return minifySvg ? svgMin : svgPretty;
      case 'jsx':
        return jsxCode;
      case 'css':
        return cssCode;
      case 'clip':
        return clipResult.snippet;
    }
  }, [activeTab, minifySvg, svgMin, svgPretty, jsxCode, cssCode, clipResult.snippet]);

  const announce = useCallback((ok: boolean, label: string) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setCopyState(ok ? 'copied' : 'failed');
    let msg = ok ? `Copied ${label}` : 'Copy failed';
    if (msg === lastAnnouncementRef.current) msg += '\u00A0';
    lastAnnouncementRef.current = msg;
    setStatusMessage(msg);

    timerRef.current = window.setTimeout(() => {
      setCopyState('idle');
      setStatusMessage('');
    }, 2200);
  }, []);

  const copyText = useCallback(
    async (text: string, label: string) => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          announce(true, label);
          return;
        }
        announce(legacyCopy(text), label);
      } catch {
        announce(legacyCopy(text), label);
      }
    },
    [announce],
  );

  const handleDownloadSvg = () => {
    downloadTextFile(
      svgPretty,
      `${scene.meta.generatorId}-${scene.meta.seed}.svg`,
      'image/svg+xml;charset=utf-8',
    );
  };

  const handleDownloadRaster = async (format: 'png' | 'webp') => {
    setExportingRaster(true);
    try {
      await downloadRaster(scene, { format, scale: rasterScale });
    } finally {
      setExportingRaster(false);
    }
  };

  const byteSize = useMemo(
    () => new TextEncoder().encode(activeCode).length,
    [activeCode],
  );

  return (
    <div className="border-t border-zinc-200 bg-white">
      {drawerOpen && (
        <ExportCodeDrawer
          activeTab={activeTab}
          minifySvg={minifySvg}
          activeCode={activeCode}
          byteSize={byteSize}
          copyState={copyState}
          onTabChange={setActiveTab}
          onMinifyChange={setMinifySvg}
          onCopy={() => copyText(activeCode, activeTab.toUpperCase())}
          onClose={() => setDrawerOpen(false)}
        />
      )}

      <div className="flex flex-col gap-2 p-3">
        {setItems.length > 1 && (
          <div className="grid grid-cols-3 gap-1.5 pb-0.5">
            <button
              type="button"
              onClick={() => downloadSetZip(setItems, generatorId, baseSeed)}
              className="inline-flex min-h-[32px] items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2 text-[11px] font-medium text-white shadow-2xs transition-colors hover:bg-indigo-500"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ZIP ({setItems.length})</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadSetContactSheet(setItems, generatorId, baseSeed)
              }
              className="inline-flex min-h-[32px] items-center justify-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 text-[11px] font-medium text-indigo-800 transition-colors hover:bg-indigo-100"
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sheet</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadSetReactModule(setItems, generatorId, baseSeed)
              }
              className="inline-flex min-h-[32px] items-center justify-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 text-[11px] font-medium text-indigo-800 transition-colors hover:bg-indigo-100"
            >
              <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>TSX Set</span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-copied={copyState === 'copied' ? '' : undefined}
            data-failed={copyState === 'failed' ? '' : undefined}
            onClick={() => copyText(svgMin, 'SVG')}
            aria-label={`Copy ${generatorName} SVG code`}
            className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-zinc-800"
          >
            {copyState === 'copied' ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Copy SVG</span>
          </button>

          <button
            type="button"
            onClick={() => copyText(jsxCode, 'React JSX')}
            className="inline-flex min-h-[34px] items-center rounded-lg border border-zinc-200 bg-white px-2 text-[11px] font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950"
          >
            JSX
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            aria-expanded={drawerOpen}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors ${
              drawerOpen
                ? 'border-zinc-900 bg-zinc-100 text-zinc-950'
                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Code</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex min-h-[30px] flex-1 items-center justify-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 hover:bg-zinc-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>.SVG</span>
          </button>

          <label htmlFor="raster-scale" className="visually-hidden">
            Raster export scale
          </label>
          <select
            id="raster-scale"
            value={rasterScale}
            onChange={(e) => setRasterScale(Number(e.target.value) as 1 | 2 | 3)}
            className="min-h-[30px] rounded-lg border border-zinc-200 bg-zinc-50 px-1.5 font-mono text-[11px] font-medium text-zinc-700"
          >
            <option value={1}>1×</option>
            <option value={2}>2×</option>
            <option value={3}>3×</option>
          </select>

          <button
            type="button"
            onClick={() => handleDownloadRaster('png')}
            aria-busy={exportingRaster}
            className="inline-flex min-h-[30px] flex-1 items-center justify-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 hover:bg-zinc-50"
          >
            <ImageDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>PNG</span>
          </button>

          <button
            type="button"
            onClick={() => handleDownloadRaster('webp')}
            aria-busy={exportingRaster}
            className="inline-flex min-h-[30px] items-center justify-center rounded-lg border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:bg-zinc-50"
          >
            WebP
          </button>
        </div>

        <div
          role="status"
          aria-live="polite"
          className={`text-center text-[11px] font-medium transition-opacity duration-150 ${
            statusMessage ? 'opacity-100' : 'opacity-0'
          } ${copyState === 'failed' ? 'text-rose-600' : 'text-emerald-700'}`}
          style={{ minHeight: '16px' }}
        >
          {statusMessage}
        </div>
      </div>
    </div>
  );
}
