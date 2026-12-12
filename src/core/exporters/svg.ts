import { escapeXml, fmt } from '../format';
import type { SvgAttrValue, SvgNode, SvgScene } from '../scene';

export interface SvgExportOptions {
  minify?: boolean;
  includeDimensions?: boolean;
}

const ALLOWED_TAGS = new Set([
  'svg',
  'defs',
  'style',
  'g',
  'use',
  'path',
  'circle',
  'ellipse',
  'rect',
  'polygon',
  'polyline',
  'line',
  'linearGradient',
  'radialGradient',
  'stop',
  'clipPath',
  'mask',
  'pattern',
  'filter',
  'feGaussianBlur',
  'feTurbulence',
  'feColorMatrix',
  'feBlend',
  'feDropShadow',
  'feComposite',
]);

function formatAttrValue(value: SvgAttrValue): string | undefined {
  if (value === undefined || value === false) return undefined;
  if (value === true) return 'true';
  if (typeof value === 'number') return fmt(value);
  return value;
}

function serializeAttrs(attrs?: Record<string, SvgAttrValue>): string {
  if (!attrs) return '';
  const parts: string[] = [];
  for (const [key, raw] of Object.entries(attrs)) {
    if (key.startsWith('on')) continue; // strip event handlers defensively
    const formatted = formatAttrValue(raw);
    if (formatted === undefined) continue;
    parts.push(`${key}="${escapeXml(formatted)}"`);
  }
  return parts.length > 0 ? ` ${parts.join(' ')}` : '';
}

function serializeNode(node: SvgNode, depth: number, minify: boolean): string {
  if (!ALLOWED_TAGS.has(node.tag)) {
    throw new Error(`Disallowed SVG tag: ${node.tag}`);
  }
  const indent = minify ? '' : '  '.repeat(depth);
  const nl = minify ? '' : '\n';
  const attrs = serializeAttrs(node.attrs);

  const hasChildren = Boolean(node.children && node.children.length > 0);
  const hasText = Boolean(node.text && node.text.length > 0);

  if (!hasChildren && !hasText) {
    return `${indent}<${node.tag}${attrs} />`;
  }

  if (hasText && !hasChildren) {
    return `${indent}<${node.tag}${attrs}>${escapeXml(node.text!)}</${node.tag}>`;
  }

  const inner = node.children!
    .map((child) => serializeNode(child, depth + 1, minify))
    .join(nl);
  return `${indent}<${node.tag}${attrs}>${nl}${inner}${nl}${indent}</${node.tag}>`;
}

/** Serializes an SvgScene AST into clean, valid SVG XML. */
export function exportSvg(
  scene: SvgScene,
  options: SvgExportOptions = {},
): string {
  const { minify = false, includeDimensions = true } = options;
  const viewBox =
    scene.viewBox ?? `0 0 ${fmt(scene.width)} ${fmt(scene.height)}`;

  const rootAttrs: Record<string, SvgAttrValue> = {
    xmlns: 'http://www.w3.org/2000/svg',
    viewBox,
  };

  if (includeDimensions) {
    rootAttrs.width = fmt(scene.width);
    rootAttrs.height = fmt(scene.height);
  }
  if (scene.preserveAspectRatio) {
    rootAttrs.preserveAspectRatio = scene.preserveAspectRatio;
  }

  const rootChildren: SvgNode[] = [];
  if (scene.defs.length > 0) {
    rootChildren.push({ tag: 'defs', children: scene.defs });
  }
  rootChildren.push(...scene.nodes);

  return serializeNode(
    { tag: 'svg', attrs: rootAttrs, children: rootChildren },
    0,
    minify,
  );
}

