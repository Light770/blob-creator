import { fmt } from './format';
import type { OutputMode, SemanticLayer } from './types';

export type SvgAttrValue = string | number | boolean | undefined;

export interface SvgNode {
  tag: string;
  attrs?: Record<string, SvgAttrValue>;
  children?: SvgNode[];
  text?: string;
}

export interface SvgSceneMeta {
  generatorId: string;
  seed: string;
  /** Set when generator renders its own full-bleed backdrop. */
  ownsBackground?: boolean;
  /** Disable drop-shadow polish for full-bleed dividers/backgrounds/patterns. */
  disableShadow?: boolean;
  /** Exact edge color of divider/wave elements for seamless section transitions. */
  edgeColor?: string;
  /** Whether wave divider is anchored to top edge instead of bottom. */
  flippedEdge?: boolean;
  /** Primary SVG path data in scene coordinates (for clip-path export). */
  clipPathD?: string;
  /** Normalized [0..1] objectBoundingBox path data for responsive CSS clip-path. */
  normalizedClipPathD?: string;
  /** Deterministic clipPath ID for CSS url(#...) export. */
  clipPathId?: string;
  /** Repeating tile unit dimensions when generated in seamless/tileable mode. */
  tileUnit?: { width: number; height: number; horizontalOnly?: boolean };
  /** Output mode ('color' or 'height'). */
  outputMode?: OutputMode;
}

export interface SvgScene {
  width: number;
  height: number;
  viewBox?: string;
  preserveAspectRatio?: string;
  idPrefix: string;
  defs: SvgNode[];
  nodes: SvgNode[];
  meta: SvgSceneMeta;
}

export function el(
  tag: string,
  attrs?: Record<string, SvgAttrValue>,
  children?: SvgNode[],
): SvgNode {
  const node: SvgNode = { tag };
  if (attrs && Object.keys(attrs).length > 0) node.attrs = attrs;
  if (children && children.length > 0) node.children = children;
  return node;
}

export function group(
  attrs: Record<string, SvgAttrValue> | undefined,
  children: SvgNode[],
): SvgNode {
  return el('g', attrs, children);
}

/** Semantic layer group tagged with `data-layer="..."` for host editors & CSS. */
export function layerGroup(
  layer: SemanticLayer,
  children: SvgNode[],
  extraAttrs?: Record<string, SvgAttrValue>,
): SvgNode {
  return group({ 'data-layer': layer, ...extraAttrs }, children);
}

export function pathNode(
  d: string,
  attrs?: Record<string, SvgAttrValue>,
): SvgNode {
  return el('path', { d, ...attrs });
}

export function rectNode(
  x: number | string,
  y: number | string,
  width: number | string,
  height: number | string,
  attrs?: Record<string, SvgAttrValue>,
): SvgNode {
  return el('rect', {
    x: typeof x === 'number' ? fmt(x) : x,
    y: typeof y === 'number' ? fmt(y) : y,
    width: typeof width === 'number' ? fmt(width) : width,
    height: typeof height === 'number' ? fmt(height) : height,
    ...attrs,
  });
}

export function circleNode(
  cx: number,
  cy: number,
  r: number,
  attrs?: Record<string, SvgAttrValue>,
): SvgNode {
  return el('circle', {
    cx: fmt(cx),
    cy: fmt(cy),
    r: fmt(r),
    ...attrs,
  });
}

export function ellipseNode(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  attrs?: Record<string, SvgAttrValue>,
): SvgNode {
  return el('ellipse', {
    cx: fmt(cx),
    cy: fmt(cy),
    rx: fmt(rx),
    ry: fmt(ry),
    ...attrs,
  });
}

export function polygonNode(
  points: readonly { x: number; y: number }[],
  attrs?: Record<string, SvgAttrValue>,
): SvgNode {
  const ptsStr = points.map((p) => `${fmt(p.x)},${fmt(p.y)}`).join(' ');
  return el('polygon', { points: ptsStr, ...attrs });
}
