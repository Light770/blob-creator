import type { SvgScene } from '../scene';
import { exportSvg } from './svg';

/**
 * Encodes a minified SVG into a compact UTF-8 CSS data URI (~30% smaller than base64).
 */
export function svgToCssDataUri(svg: string): string {
  const compact = svg
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();

  const encoded = compact
    .replace(/%/g, '%25')
    .replace(/#/g, '%23')
    .replace(/"/g, "'")
    .replace(/</g, '%3C')
    .replace(/>/g, '%3E');

  return `url("data:image/svg+xml,${encoded}")`;
}

/** Returns ready-to-paste CSS background declarations for an SvgScene. */
export function exportCssBackground(scene: SvgScene): string {
  const isTileable =
    scene.meta.generatorId === 'pattern' || Boolean(scene.meta.tileUnit);
  const svg = exportSvg(scene, {
    minify: true,
    includeDimensions: isTileable,
  });
  const uri = svgToCssDataUri(svg);

  if (isTileable) {
    const repeatMode = scene.meta.tileUnit?.horizontalOnly ? 'repeat-x' : 'repeat';
    return `background-image: ${uri};\nbackground-repeat: ${repeatMode};`;
  }
  return `background-image: ${uri};\nbackground-size: cover;\nbackground-position: center;\nbackground-repeat: no-repeat;`;
}

