import {
  buildSetContactSheetScene,
  buildZipArchive,
  exportSetReactModule,
  exportSvg,
} from '@core/index';
import type { SetItem, SvgScene } from '@core/index';

export interface RasterExportOptions {
  format?: 'png' | 'webp';
  scale?: 1 | 2 | 3;
  filename?: string;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function svgToRasterBlob(
  svg: string,
  width: number,
  height: number,
  scale: number,
  mime: string,
): Promise<Blob> {
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error('Failed to decode SVG for raster export'));
    image.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0, width, height);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) =>
        b ? resolve(b) : reject(new Error('Failed to encode raster image')),
      mime,
      0.95,
    );
  });
}

/** Browser-only HiDPI PNG/WebP rasterizer built on top of exportSvg(). */
export async function downloadRaster(
  scene: SvgScene,
  options: RasterExportOptions = {},
): Promise<void> {
  const { format = 'png', scale = 2, filename } = options;
  const svg = exportSvg(scene, { minify: true, includeDimensions: true });
  const mime = format === 'webp' ? 'image/webp' : 'image/png';
  const blob = await svgToRasterBlob(svg, scene.width, scene.height, scale, mime);
  triggerBlobDownload(
    blob,
    filename ?? `${scene.meta.generatorId}-${scene.meta.seed}-${scale}x.${format}`,
  );
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType: string,
): void {
  triggerBlobDownload(new Blob([content], { type: mimeType }), filename);
}

/** Bundles 1..20 cohesive SVG set files into a single clean .zip archive. */
export function downloadSetZip(
  items: readonly SetItem[],
  generatorId: string,
  baseSeed: string,
): void {
  const entries = items.map((item) => ({
    name: `${generatorId}-${item.label}-${item.seed}.svg`,
    content: exportSvg(item.scene, { minify: false, includeDimensions: true }),
  }));
  const bytes = buildZipArchive(entries);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  triggerBlobDownload(
    new Blob([copy], { type: 'application/zip' }),
    `${generatorId}-set-${items.length}-${baseSeed}.zip`,
  );
}

/** Downloads all set items laid out cleanly in a single vector contact sheet SVG. */
export function downloadSetContactSheet(
  items: readonly SetItem[],
  generatorId: string,
  baseSeed: string,
): void {
  const sheet = buildSetContactSheetScene(items);
  const svg = exportSvg(sheet, { minify: false, includeDimensions: true });
  downloadTextFile(
    svg,
    `${generatorId}-sheet-${items.length}-${baseSeed}.svg`,
    'image/svg+xml;charset=utf-8',
  );
}

/** Downloads all set items bundled as a single typed React TSX component module. */
export function downloadSetReactModule(
  items: readonly SetItem[],
  generatorId: string,
  baseSeed: string,
): void {
  const tsx = exportSetReactModule(items, generatorId);
  downloadTextFile(
    tsx,
    `${generatorId}-set-${items.length}-${baseSeed}.tsx`,
    'text/typescript;charset=utf-8',
  );
}
