import { ArrowRight, Layers, Sparkles } from 'lucide-react';
import { hashHex, renderElement } from '@core/index';
import type { Palette, PolishOptions, SetItem, SvgScene } from '@core/index';
import { SvgSceneView } from './SvgSceneView';

export interface InSituProps {
  scene: SvgScene;
  showcaseItems: readonly SetItem[];
  generatorName: string;
  palette: Palette;
  params: Record<string, unknown>;
  polish: PolishOptions;
  isDark: boolean;
  kb: string;
  onSelectGenerator: (id: string) => void;
}

const BACKDROP_GENERATORS = new Set([
  'aurora',
  'topo',
  'lowpoly',
  'pattern',
  'dotfield',
  'ribbon',
  'mesh',
  'circuit',
  'constellation',
  'memphis',
]);

const FEATURE_COPY = [
  { title: 'Deterministic Seeds', body: 'Every shape reproduces byte-for-byte from a short readable seed.' },
  { title: 'OKLCH Harmony', body: 'Perceptually balanced color steps keep light and dark contrast crisp.' },
  { title: 'Pure Vector AST', body: 'Clean minified SVG, React TSX, CSS data-URI, and clip-path exports.' },
  { title: 'Zero Banding', body: 'Optional alpha-masked film grain adds subtle editorial texture.' },
  { title: 'Cohesive Families', body: 'Generate up to 20 matching shapes with a unified visual language.' },
  { title: 'Collision-Free IDs', body: 'Namespaced gradients and filters never clash on the same page.' },
] as const;

const HERO_THEME = {
  dark: {
    shell: 'border-white/12 bg-zinc-950 text-zinc-50',
    nav: 'border-white/10',
    cta: 'bg-white text-zinc-950',
    pill: 'border-white/15 bg-white/10 text-zinc-200',
    body: 'text-zinc-300',
    secondary: 'border-white/15 bg-white/5 text-zinc-200',
    scrim: 'bg-zinc-950/45',
  },
  light: {
    shell: 'border-zinc-200 bg-white text-zinc-950',
    nav: 'border-zinc-200/70',
    cta: 'bg-zinc-900 text-white',
    pill: 'border-zinc-900/10 bg-zinc-900/5 text-zinc-700',
    body: 'text-zinc-600',
    secondary: 'border-zinc-200 bg-white/85 text-zinc-800',
    scrim: 'bg-white/55',
  },
} as const;

/** Strips canvas background rect when floating an element inside a real website mockup. */
function useFloatingScene(
  scene: SvgScene,
  params: Record<string, unknown>,
  palette: Palette,
  polish: PolishOptions,
): SvgScene {
  const isBackdrop = BACKDROP_GENERATORS.has(scene.meta.generatorId);
  if (isBackdrop || polish.transparentBg) return scene;
  return renderElement({
    generatorId: scene.meta.generatorId,
    seed: scene.meta.seed,
    params,
    palette,
    width: scene.width,
    height: scene.height,
    polish: { ...polish, transparentBg: true },
  });
}

function HeroWaveCap({
  scene,
  edgeColor,
  position,
}: {
  scene: SvgScene;
  edgeColor: string;
  position: 'top' | 'bottom';
}) {
  if (position === 'top') {
    return (
      <div className="relative z-10 h-28 w-full">
        <SvgSceneView scene={scene} decorative className="h-full w-full" />
      </div>
    );
  }
  return (
    <>
      <div className="relative z-10 h-28 w-full">
        <SvgSceneView scene={scene} decorative className="h-full w-full" />
      </div>
      <div
        className="relative z-10 -mt-px px-6 py-4 text-center text-[11px] font-medium text-white/90"
        style={{ backgroundColor: edgeColor }}
      >
        Trusted by design-engineering teams shipping lightweight web visuals
      </div>
    </>
  );
}

export function HeroPreview({
  scene,
  generatorName,
  palette,
  params,
  polish,
  isDark,
}: InSituProps) {
  const genId = scene.meta.generatorId;
  const isBackdrop = BACKDROP_GENERATORS.has(genId);
  const isWave = genId === 'waves';
  const isSquiggle = genId === 'squiggle';
  const floatingScene = useFloatingScene(scene, params, palette, polish);
  const t = isDark ? HERO_THEME.dark : HERO_THEME.light;
  const centered = isBackdrop || isWave || isSquiggle;
  const waveEdge = floatingScene.meta.edgeColor ?? palette.colors[0] ?? '#4f46e5';
  const wavePos = floatingScene.meta.flippedEdge ? 'top' : 'bottom';

  return (
    <div
      className={`relative w-full max-w-4xl overflow-hidden rounded-2xl border shadow-xl ${t.shell}`}
    >
      {isBackdrop && (
        <>
          <div className="pointer-events-none absolute inset-0">
            <SvgSceneView scene={scene} decorative className="h-full w-full object-cover" />
          </div>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 backdrop-blur-[0.5px] ${t.scrim}`}
          />
        </>
      )}

      {isWave && wavePos === 'top' && (
        <HeroWaveCap scene={floatingScene} edgeColor={waveEdge} position="top" />
      )}

      <div
        className={`relative z-10 flex items-center justify-between border-b px-6 py-3.5 text-xs ${t.nav}`}
      >
        <span className="font-semibold tracking-tight">atelier.web</span>
        <div className="hidden items-center gap-5 opacity-70 sm:flex">
          <span>Elements</span>
          <span>Sets</span>
          <span>Docs</span>
        </div>
        <span className={`rounded-full px-3 py-1 text-[11px] font-medium ${t.cta}`}>
          Get Started
        </span>
      </div>

      <div
        className={`relative z-10 grid items-center gap-8 px-6 py-12 sm:px-10 ${
          centered ? 'grid-cols-1 text-center' : 'grid-cols-1 md:grid-cols-12'
        }`}
      >
        <div className={centered ? 'mx-auto max-w-xl' : 'md:col-span-7'}>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${t.pill}`}
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Procedural Design System
          </span>

          <h3 className="mt-4 text-2xl font-semibold tracking-tight sm:text-4xl">
            Clean vector craft, generated deterministically.
          </h3>

          {isSquiggle && (
            <div className="mx-auto mt-2 h-14 w-56">
              <SvgSceneView
                scene={floatingScene}
                label={`Editorial accent preview of ${generatorName}`}
                className="h-full w-full"
              />
            </div>
          )}

          <p className={`mt-3 text-sm leading-relaxed ${t.body}`}>
            Drop crisp SVG accents and cohesive multi-shape families into landing
            pages with zero manual illustration bottlenecks.
          </p>

          <div
            className={`mt-6 flex flex-wrap items-center gap-3 ${
              centered ? 'justify-center' : ''
            }`}
          >
            <span
              className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium text-white shadow-xs"
              style={{ backgroundColor: palette.colors[0] ?? '#4f46e5' }}
            >
              Start Building
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className={`rounded-lg border px-4 py-2 text-xs font-medium ${t.secondary}`}>
              Inspect Code
            </span>
          </div>
        </div>

        {!centered && (
          <div className="flex items-center justify-center md:col-span-5">
            <div className="w-full max-w-[290px]">
              <SvgSceneView
                scene={floatingScene}
                label={`Hero artwork preview of ${generatorName}`}
                className="h-full w-full"
              />
            </div>
          </div>
        )}
      </div>

      {isWave && wavePos === 'bottom' && (
        <HeroWaveCap scene={floatingScene} edgeColor={waveEdge} position="bottom" />
      )}
    </div>
  );
}

export function FeatureSetPreview({
  showcaseItems,
  generatorName,
  isDark,
}: InSituProps) {
  const genId = showcaseItems[0]?.scene.meta.generatorId ?? 'blob';
  const isFullCardHeader =
    BACKDROP_GENERATORS.has(genId) || genId === 'waves' || genId === 'bauhaus';
  const cards = FEATURE_COPY.slice(0, Math.min(6, Math.max(3, showcaseItems.length)));

  return (
    <div
      className={`w-full max-w-5xl rounded-2xl border p-6 shadow-xl sm:p-8 ${
        isDark
          ? 'border-white/12 bg-zinc-950 text-zinc-50'
          : 'border-zinc-200 bg-white text-zinc-950'
      }`}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase opacity-60">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Cohesive Set In Situ
          </span>
          <h3 className="mt-1 text-xl font-semibold tracking-tight">
            {generatorName} family across feature cards
          </h3>
        </div>
        <span className="text-xs opacity-65">
          Showing {cards.length} harmonious siblings from your active set
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((copy, idx) => {
          const item = showcaseItems[idx % showcaseItems.length];
          return (
            <div
              key={copy.title}
              className={`flex flex-col overflow-hidden rounded-xl border ${
                isDark
                  ? 'border-white/10 bg-zinc-900/70'
                  : 'border-zinc-200/80 bg-zinc-50/70'
              }`}
            >
              {isFullCardHeader ? (
                <div className="h-28 w-full overflow-hidden border-b border-current/10">
                  <SvgSceneView
                    scene={item.scene}
                    decorative
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-28 items-center justify-center px-4 pt-4">
                  <div className="h-24 w-24">
                    <SvgSceneView
                      scene={item.scene}
                      decorative
                      className="h-full w-full"
                    />
                  </div>
                </div>
              )}

              <div className="p-4">
                <h4 className="text-sm font-semibold tracking-tight">
                  {copy.title}
                </h4>
                <p className="mt-1 text-xs leading-relaxed opacity-70">
                  {copy.body}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BentoPreview({
  scene,
  showcaseItems,
  generatorName,
  palette,
  params,
  polish,
  isDark,
  kb,
}: InSituProps) {
  const genId = scene.meta.generatorId;
  const isBackdrop = BACKDROP_GENERATORS.has(genId);
  const isWave = genId === 'waves';
  const primaryScene = useFloatingScene(scene, params, palette, polish);
  const secondItem = showcaseItems[1]?.scene ?? primaryScene;
  const thirdItem = showcaseItems[2]?.scene ?? primaryScene;

  const cardSurface = isDark
    ? 'border-white/12 bg-zinc-900/90 text-zinc-50'
    : 'border-zinc-200 bg-white text-zinc-950 shadow-xs';

  return (
    <div className="grid w-full max-w-4xl grid-cols-1 gap-4 sm:grid-cols-12">
      {/* Main Featured Bento Tile */}
      <div
        className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border sm:col-span-7 ${cardSurface}`}
      >
        {isBackdrop ? (
          <>
            <div className="h-56 w-full overflow-hidden">
              <SvgSceneView
                scene={scene}
                label={`Bento backdrop preview of ${generatorName}`}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{generatorName}</span>
                <span className="font-mono text-[11px] opacity-65">{kb} KB</span>
              </div>
              <p className="mt-1 text-xs opacity-70">
                Full-bleed procedural surface for hero banners and feature headers.
              </p>
            </div>
          </>
        ) : isWave ? (
          <>
            <div className="p-5 pb-2">
              <span className="text-[11px] font-semibold tracking-wider uppercase opacity-60">
                Fluid Card Band
              </span>
              <h4 className="mt-1 text-lg font-semibold tracking-tight">
                {generatorName}
              </h4>
              <p className="mt-1 text-xs opacity-70">
                Clean full-width wave anchored cleanly inside a rounded Bento card.
              </p>
            </div>
            <div className="mt-auto h-36 w-full">
              <SvgSceneView scene={primaryScene} decorative className="h-full w-full" />
            </div>
          </>
        ) : (
          <div className="flex h-full flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-tight">
                {generatorName}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                  isDark ? 'bg-white/10 text-zinc-300' : 'bg-zinc-100 text-zinc-600'
                }`}
              >
                {kb} KB
              </span>
            </div>

            <div className="my-4 flex h-56 items-center justify-center">
              <SvgSceneView
                scene={primaryScene}
                label={`Bento card preview of ${generatorName}`}
                className="h-full w-full"
              />
            </div>

            <p className="text-xs opacity-70">
              Seed <span className="font-mono">{scene.meta.seed}</span> — floating cleanly with native transparency.
            </p>
          </div>
        )}
      </div>

      {/* Right Column: Companion Set Siblings & Footprint */}
      <div className="flex flex-col gap-4 sm:col-span-5">
        <div className={`flex flex-1 flex-col justify-between rounded-2xl border p-5 ${cardSurface}`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider uppercase opacity-60">
              Matching Siblings
            </span>
            <span className="font-mono text-[10px] opacity-60">Set Family</span>
          </div>
          <div className="my-3 grid grid-cols-2 gap-3">
            <div
              className={`flex h-24 items-center justify-center overflow-hidden rounded-xl border p-2 ${
                isDark ? 'border-white/10 bg-white/[0.03]' : 'border-zinc-200/70 bg-zinc-50'
              }`}
            >
              <SvgSceneView scene={secondItem} decorative className="h-full w-full" />
            </div>
            <div
              className={`flex h-24 items-center justify-center overflow-hidden rounded-xl border p-2 ${
                isDark ? 'border-white/10 bg-white/[0.03]' : 'border-zinc-200/70 bg-zinc-50'
              }`}
            >
              <SvgSceneView scene={thirdItem} decorative className="h-full w-full" />
            </div>
          </div>
          <p className="text-[11px] opacity-65">
            Paired variations from the same OKLCH palette &amp; math family.
          </p>
        </div>

        <div className={`rounded-2xl border p-5 ${cardSurface}`}>
          <span className="text-[11px] font-medium tracking-wider uppercase opacity-60">
            Active Palette
          </span>
          <div className="mt-3 flex items-center gap-2">
            {(['p0', 'p1', 'p2', 'p3', 'p4'] as const).map((k, idx) => (
              <span
                key={k}
                className="h-7 flex-1 rounded-md border border-black/10"
                style={{ backgroundColor: palette.colors[idx] ?? palette.background }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DividerPreview({
  scene,
  generatorName,
  palette,
  params,
  polish,
  isDark,
}: InSituProps) {
  const isWave = scene.meta.generatorId === 'waves';
  const transparentDivider = isWave
    ? renderElement({
        generatorId: 'waves',
        seed: scene.meta.seed,
        params,
        palette,
        width: scene.width,
        height: scene.height,
        polish: { ...polish, transparentBg: true },
      })
    : scene;

  const bandColor =
    transparentDivider.meta.edgeColor ?? palette.colors[0] ?? '#4f46e5';
  const flipped = Boolean(transparentDivider.meta.flippedEdge);

  const upperSection = (
    <div className="px-8 py-10 text-center">
      <span className="text-[11px] font-semibold tracking-wider uppercase opacity-60">
        {flipped ? 'Lower Content Section' : 'Section Transition Preview'}
      </span>
      <h3 className="mt-2 text-2xl font-semibold tracking-tight">
        Seamless full-bleed band separation
      </h3>
      <p className="mx-auto mt-2 max-w-md text-xs opacity-70">
        Transparent crests meet the exact OKLCH edge fill with zero visible seam.
      </p>
    </div>
  );

  const solidBand = (
    <div
      className="px-8 py-10 text-center text-white"
      style={{ backgroundColor: bandColor }}
    >
      <span className="text-[11px] font-semibold tracking-wider uppercase opacity-80">
        Contrasting Band
      </span>
      <p className="mt-1.5 text-sm font-medium">
        Welded cleanly to edge color <span className="font-mono">{bandColor}</span>
      </p>
    </div>
  );

  return (
    <div
      className={`w-full max-w-4xl overflow-hidden rounded-2xl border shadow-xl ${
        isDark
          ? 'border-white/12 bg-zinc-950 text-zinc-50'
          : 'border-zinc-200 bg-white text-zinc-950'
      }`}
    >
      {flipped ? solidBand : upperSection}

      <div
        className="relative -my-px w-full overflow-hidden"
        style={{ height: '160px' }}
      >
        <SvgSceneView
          scene={transparentDivider}
          label={`Section divider preview of ${generatorName}`}
          className="h-full w-full"
        />
      </div>

      {flipped ? upperSection : solidBand}
    </div>
  );
}

export function MaskPreview({
  scene,
  showcaseItems,
  palette,
  isDark,
  onSelectGenerator,
}: InSituProps) {
  const normPath = scene.meta.normalizedClipPathD;

  if (!normPath) {
    return (
      <div
        className={`max-w-md rounded-2xl border p-6 text-center ${
          isDark
            ? 'border-white/12 bg-zinc-900 text-zinc-100'
            : 'border-zinc-200 bg-white text-zinc-900'
        }`}
      >
        <p className="text-sm font-medium">
          CSS <code className="font-mono text-xs">clip-path</code> mask preview works with closed silhouette generators.
        </p>
        <p className="mt-1.5 text-xs opacity-70">
          Switch to <strong>Squircle &amp; Scallop Masks</strong> or{' '}
          <strong>Organic Blobs</strong> to mask portraits, photos, and avatars.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => onSelectGenerator('mask')}
            className="min-h-[32px] rounded-lg bg-zinc-900 px-3 text-xs font-medium text-white hover:bg-zinc-800"
          >
            Open Masks
          </button>
          <button
            type="button"
            onClick={() => onSelectGenerator('blob')}
            className="min-h-[32px] rounded-lg border border-zinc-300 px-3 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
          >
            Open Blobs
          </button>
        </div>
      </div>
    );
  }

  const primaryClipId = `pmask-${hashHex(normPath)}`;
  const siblingClips = showcaseItems
    .slice(0, 4)
    .filter((it) => Boolean(it.scene.meta.normalizedClipPathD))
    .map((item, idx) => ({
      item,
      clipId: `pmask-${idx}-${hashHex(item.scene.meta.normalizedClipPathD!)}`,
    }));

  const avatars = ['A', 'M', 'S', 'K'] as const;
  const c0 = palette.colors[0] ?? '#4f46e5';
  const c1 = palette.colors[1] ?? '#818cf8';
  const c2 = palette.colors[2] ?? '#06b6d4';

  return (
    <div className="flex w-full max-w-4xl flex-col items-center gap-8">
      {/* Hidden normalized [0..1] objectBoundingBox clipPaths (hashed IDs guarantee instant browser repaint) */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        className="pointer-events-none fixed h-0 w-0 overflow-hidden"
      >
        <defs>
          <clipPath id={primaryClipId} clipPathUnits="objectBoundingBox">
            <path d={normPath} />
          </clipPath>
          {siblingClips.map(({ item, clipId }) => (
            <clipPath key={clipId} id={clipId} clipPathUnits="objectBoundingBox">
              <path d={item.scene.meta.normalizedClipPathD!} />
            </clipPath>
          ))}
        </defs>
      </svg>

      {/* Main Masked Media Showcases */}
      <div className="flex flex-wrap items-center justify-center gap-10">
        {/* 1:1 Editorial Portrait Mask */}
        <div className="flex flex-col items-center gap-3">
          <div style={{ filter: 'drop-shadow(0 14px 24px rgba(15, 23, 42, 0.18))' }}>
            <div
              className="relative h-64 w-64 overflow-hidden"
              style={{ clipPath: `url(#${primaryClipId})` }}
            >
              {/* Rich vector photography-style backdrop inside the clipped frame */}
              <svg
                viewBox="0 0 256 256"
                aria-hidden="true"
                className="h-full w-full"
              >
                <defs>
                  <linearGradient id={`${primaryClipId}-bg1`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={c1} />
                    <stop offset="55%" stopColor={c0} />
                    <stop offset="100%" stopColor={c2} />
                  </linearGradient>
                </defs>
                <rect width="256" height="256" fill={`url(#${primaryClipId}-bg1)`} />
                <circle cx="182" cy="74" r="46" fill="#ffffff" fillOpacity="0.24" />
                <path
                  d="M 0 184 Q 68 128 136 168 T 256 154 L 256 256 L 0 256 Z"
                  fill="#09090b"
                  fillOpacity="0.22"
                />
                <path
                  d="M 0 206 Q 92 162 178 196 T 256 188 L 256 256 L 0 256 Z"
                  fill="#09090b"
                  fillOpacity="0.28"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center p-10 text-center text-white">
                <span className="rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase backdrop-blur-xs">
                  CSS clip-path
                </span>
                <span className="mt-2 text-base font-semibold tracking-tight drop-shadow-xs">
                  Portrait Mask
                </span>
              </div>
            </div>
          </div>
          <span className="text-[11px] font-medium opacity-65">
            1:1 Editorial / Sticker Mask
          </span>
        </div>

        {/* 1:1 Compact Product / Feature Thumbnail */}
        <div className="flex flex-col items-center gap-3">
          <div style={{ filter: 'drop-shadow(0 12px 20px rgba(15, 23, 42, 0.14))' }}>
            <div
              className="relative h-56 w-56 overflow-hidden"
              style={{ clipPath: `url(#${primaryClipId})` }}
            >
              <svg
                viewBox="0 0 224 224"
                aria-hidden="true"
                className="h-full w-full"
              >
                <defs>
                  <linearGradient id={`${primaryClipId}-bg2`} x1="100%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={c2} />
                    <stop offset="60%" stopColor={c0} />
                    <stop offset="100%" stopColor={c1} />
                  </linearGradient>
                </defs>
                <rect width="224" height="224" fill={`url(#${primaryClipId}-bg2)`} />
                <circle cx="64" cy="70" r="34" fill="#ffffff" fillOpacity="0.22" />
                <circle cx="164" cy="156" r="54" fill="#ffffff" fillOpacity="0.14" />
                <rect x="44" y="120" width="136" height="10" rx="5" fill="#ffffff" fillOpacity="0.35" />
                <rect x="64" y="138" width="96" height="8" rx="4" fill="#ffffff" fillOpacity="0.24" />
              </svg>
            </div>
          </div>
          <span className="text-[11px] font-medium opacity-65">
            Responsive Media Container
          </span>
        </div>
      </div>

      {/* Cohesive Avatar Strip Using Multiple Set Masks */}
      {siblingClips.length > 1 && (
        <div
          className={`flex flex-wrap items-center gap-4 rounded-2xl border px-5 py-3.5 ${
            isDark
              ? 'border-white/10 bg-white/5 text-zinc-200'
              : 'border-zinc-200 bg-white/90 text-zinc-700'
          }`}
        >
          <span className="text-xs font-medium opacity-75">
            Team Avatar Set:
          </span>
          <div className="flex items-center gap-3">
            {siblingClips.map(({ item, clipId }, i) => (
              <div
                key={`av-${clipId}`}
                style={{ filter: 'drop-shadow(0 4px 8px rgba(15, 23, 42, 0.14))' }}
              >
                <div
                  className="flex h-14 w-14 items-center justify-center text-sm font-semibold text-white"
                  style={{
                    clipPath: `url(#${clipId})`,
                    background: `linear-gradient(135deg, ${item.palette.colors[0] ?? '#4f46e5'}, ${item.palette.colors[1] ?? '#06b6d4'})`,
                  }}
                >
                  {avatars[i] ?? String(i + 1)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
