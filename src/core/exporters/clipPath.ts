import type { SvgScene } from '../scene';

export interface ClipPathExportResult {
  supported: boolean;
  clipPathId: string;
  /** Responsive SVG <clipPath clipPathUnits="objectBoundingBox"> + CSS usage snippet. */
  snippet: string;
  /** Raw pixel-coordinate CSS clip-path: path('...') fallback. */
  cssPathRule: string;
}

/**
 * Generates responsive objectBoundingBox clip-path markup for mask/blob scenes.
 */
export function exportCssClipPath(scene: SvgScene): ClipPathExportResult {
  const clipId = scene.meta.clipPathId ?? `${scene.idPrefix}-clip`;
  const normD = scene.meta.normalizedClipPathD;
  const rawD = scene.meta.clipPathD;

  if (!normD || !rawD) {
    return {
      supported: false,
      clipPathId: clipId,
      snippet: '/* Clip-path export is available for Organic Blobs and Squircle/Scallop Masks. */',
      cssPathRule: '',
    };
  }

  const snippet = [
    `<!-- 1. Include once in your HTML (scales responsively to any element size) -->`,
    `<svg width="0" height="0" aria-hidden="true" style="position:absolute">`,
    `  <defs>`,
    `    <clipPath id="${clipId}" clipPathUnits="objectBoundingBox">`,
    `      <path d="${normD}" />`,
    `    </clipPath>`,
    `  </defs>`,
    `</svg>`,
    ``,
    `/* 2. Apply to any image, avatar, or card */`,
    `.masked-element {`,
    `  clip-path: url(#${clipId});`,
    `}`,
  ].join('\n');

  const cssPathRule = `clip-path: path('${rawD}');`;

  return {
    supported: true,
    clipPathId: clipId,
    snippet,
    cssPathRule,
  };
}

