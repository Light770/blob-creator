import { fmt } from '../format';
import type { SvgAttrValue, SvgNode, SvgScene } from '../scene';

export interface JsxExportOptions {
  componentName?: string;
  typescript?: boolean;
}

const SVG_TO_JSX_ATTR: Record<string, string> = {
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'stroke-opacity': 'strokeOpacity',
  'fill-opacity': 'fillOpacity',
  'fill-rule': 'fillRule',
  'clip-path': 'clipPath',
  'clip-rule': 'clipRule',
  'stop-color': 'stopColor',
  'stop-opacity': 'stopOpacity',
  'flood-color': 'floodColor',
  'flood-opacity': 'floodOpacity',
  'color-interpolation-filters': 'colorInterpolationFilters',
  'pointer-events': 'pointerEvents',
  'mix-blend-mode': 'mixBlendMode',
  class: 'className',
};

function toCamelAttr(key: string): string {
  if (key.startsWith('data-') || key.startsWith('aria-')) return key;
  if (SVG_TO_JSX_ATTR[key]) return SVG_TO_JSX_ATTR[key];
  return key.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
}

function serializeInlineStyle(styleStr: string): string {
  const entries = styleStr
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((decl) => {
      const idx = decl.indexOf(':');
      if (idx === -1) return null;
      const prop = toCamelAttr(decl.slice(0, idx).trim());
      const val = decl.slice(idx + 1).trim().replace(/'/g, "\\'");
      return `${prop}: '${val}'`;
    })
    .filter(Boolean);

  return `{{ ${entries.join(', ')} }}`;
}

function serializeJsxAttrs(attrs?: Record<string, SvgAttrValue>): string {
  if (!attrs) return '';
  const parts: string[] = [];
  for (const [key, raw] of Object.entries(attrs)) {
    if (raw === undefined || raw === false || key.startsWith('on')) continue;
    const jsxKey = toCamelAttr(key);
    if (jsxKey === 'style' && typeof raw === 'string') {
      parts.push(`style=${serializeInlineStyle(raw)}`);
      continue;
    }
    const str = raw === true ? 'true' : typeof raw === 'number' ? fmt(raw) : raw;
    const escaped = str.replace(/"/g, '&quot;');
    parts.push(`${jsxKey}="${escaped}"`);
  }
  return parts.length > 0 ? ` ${parts.join(' ')}` : '';
}

function serializeJsxNode(node: SvgNode, depth: number): string {
  const indent = '  '.repeat(depth);
  const attrs = serializeJsxAttrs(node.attrs);
  const hasChildren = Boolean(node.children && node.children.length > 0);
  const hasText = Boolean(node.text && node.text.length > 0);

  if (node.tag === 'style' && hasText) {
    const safeCss = node.text!.replace(/`/g, '\\`');
    return `${indent}<style>{\`${safeCss}\`}</style>`;
  }

  if (!hasChildren && !hasText) {
    return `${indent}<${node.tag}${attrs} />`;
  }

  if (hasText && !hasChildren) {
    return `${indent}<${node.tag}${attrs}>${node.text!}</${node.tag}>`;
  }

  const inner = node.children!
    .map((child) => serializeJsxNode(child, depth + 1))
    .join('\n');
  return `${indent}<${node.tag}${attrs}>\n${inner}\n${indent}</${node.tag}>`;
}

/** Exports an SvgScene as a clean, drop-in React/TSX component snippet. */
export function exportReactComponent(
  scene: SvgScene,
  options: JsxExportOptions = {},
): string {
  const { componentName = 'ProceduralGraphic', typescript = true } = options;
  const viewBox =
    scene.viewBox ?? `0 0 ${fmt(scene.width)} ${fmt(scene.height)}`;

  const rootAttrs: Record<string, SvgAttrValue> = {
    xmlns: 'http://www.w3.org/2000/svg',
    viewBox,
  };
  if (scene.preserveAspectRatio) {
    rootAttrs.preserveAspectRatio = scene.preserveAspectRatio;
  }

  const children: SvgNode[] = [];
  if (scene.defs.length > 0) {
    children.push({ tag: 'defs', children: scene.defs });
  }
  children.push(...scene.nodes);

  const inner = children.map((c) => serializeJsxNode(c, 3)).join('\n');
  const rootAttrStr = serializeJsxAttrs(rootAttrs);

  const sig = typescript
    ? `export function ${componentName}(props: React.SVGProps<SVGSVGElement>) {`
    : `export function ${componentName}(props) {`;

  const imports = typescript ? `import type React from 'react';\n\n` : '';

  return [
    `${imports}${sig}`,
    `  return (`,
    `    <svg${rootAttrStr} {...props}>`,
    inner,
    `    </svg>`,
    `  );`,
    `}`,
  ].join('\n');
}

