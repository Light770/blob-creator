import React, { useMemo } from 'react';
import { createScene, fmt } from '../core/index';
import type {
  CreateElementOptions,
  SvgAttrValue,
  SvgNode,
  SvgScene,
} from '../core/index';

const ATTR_MAP: Record<string, string> = {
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

function parseInlineStyle(styleStr: string): React.CSSProperties {
  const style: Record<string, string> = {};
  for (const part of styleStr.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const idx = trimmed.indexOf(':');
    if (idx === -1) continue;
    const rawProp = trimmed.slice(0, idx).trim();
    const camel = rawProp.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
    style[camel] = trimmed.slice(idx + 1).trim();
  }
  return style as React.CSSProperties;
}

function toReactProps(attrs?: Record<string, SvgAttrValue>): Record<string, unknown> {
  if (!attrs) return {};
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(attrs)) {
    if (val === undefined || val === false || key.startsWith('on')) continue;
    const reactKey =
      key.startsWith('data-') || key.startsWith('aria-')
        ? key
        : (ATTR_MAP[key] ?? key.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()));
    if (reactKey === 'style' && typeof val === 'string') {
      out.style = parseInlineStyle(val);
    } else {
      out[reactKey] = val;
    }
  }
  return out;
}

function renderSvgNode(node: SvgNode, key: string): React.ReactElement {
  const props = { ...toReactProps(node.attrs), key };
  const children = node.children?.map((child, idx) =>
    renderSvgNode(child, `${key}-${child.tag}-${idx}`),
  );
  return React.createElement(node.tag, props, children ?? node.text);
}

export interface SvgSceneViewProps {
  scene: SvgScene;
  className?: string;
  style?: React.CSSProperties;
  decorative?: boolean;
  label?: string;
}

/**
 * Direct React AST renderer for SvgScene objects (SSR-safe, zero innerHTML).
 */
export const SvgSceneView = React.memo(function SvgSceneView({
  scene,
  className,
  style,
  decorative = false,
  label,
}: SvgSceneViewProps) {
  const viewBox =
    scene.viewBox ?? `0 0 ${fmt(scene.width)} ${fmt(scene.height)}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      preserveAspectRatio={scene.preserveAspectRatio}
      className={className}
      style={style}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : (label ?? `${scene.meta.generatorId} graphic`)}
    >
      {scene.defs.length > 0 && (
        <defs>
          {scene.defs.map((def, idx) =>
            renderSvgNode(def, `def-${scene.idPrefix}-${def.tag}-${idx}`),
          )}
        </defs>
      )}
      {scene.nodes.map((node, idx) =>
        renderSvgNode(node, `node-${scene.idPrefix}-${node.tag}-${idx}`),
      )}
    </svg>
  );
});

export interface ProceduralSvgProps extends CreateElementOptions {
  className?: string;
  style?: React.CSSProperties;
  decorative?: boolean;
  label?: string;
}

/**
 * High-level declarative React component for rendering any Blob Creator element.
 */
export const ProceduralSvg = React.memo(function ProceduralSvg({
  type,
  seed,
  palette,
  params,
  width,
  height,
  polish,
  bleed,
  fit,
  variation,
  className,
  style,
  decorative = false,
  label,
}: ProceduralSvgProps) {
  const paramsKey = params ? JSON.stringify(params) : '';
  const polishKey = polish ? JSON.stringify(polish) : '';
  const paletteKey = typeof palette === 'string' ? palette : palette ? JSON.stringify(palette) : '';
  const bleedKey = typeof bleed === 'object' ? JSON.stringify(bleed) : String(bleed ?? '');
  const variationKey =
    typeof variation === 'object' ? JSON.stringify(variation) : String(variation ?? '');

  const scene = useMemo(
    () =>
      createScene({
        type,
        seed,
        palette,
        params,
        width,
        height,
        polish,
        bleed,
        fit,
        variation,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [type, seed, paletteKey, paramsKey, width, height, polishKey, bleedKey, fit, variationKey],
  );

  return (
    <SvgSceneView
      scene={scene}
      className={className}
      style={style}
      decorative={decorative}
      label={label}
    />
  );
});

