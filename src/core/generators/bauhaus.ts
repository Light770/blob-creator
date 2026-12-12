import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import type { Rng } from '../prng';
import { circleNode, el, group, layerGroup, pathNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface BauhausParams extends Record<string, unknown> {
  style: 'classic' | 'truchet' | 'minimal' | 'poster';
  gridSize: number;
  subdivide: number;
  density: number;
  ribbonWidth: number;
  pinstripe: boolean;
  trailingEnds: boolean;
  tailLength: number;
  gap: number;
  cornerRadius: number;
  scale: number;
}

function drawClassicTile(
  s: number,
  fg: string,
  fg2: string,
  rng: Rng,
): SvgNode[] {
  const kind = rng.int(0, 5);
  const rot = rng.pick([0, 90, 180, 270]);
  const center = s * 0.5;
  const wrap = (children: SvgNode[]): SvgNode[] =>
    rot === 0
      ? children
      : [group({ transform: `rotate(${rot} ${fmt(center)} ${fmt(center)})` }, children)];

  switch (kind) {
    case 0:
      return wrap([
        pathNode(`M 0 0 L ${fmt(s)} 0 A ${fmt(s)} ${fmt(s)} 0 0 1 0 ${fmt(s)} Z`, {
          fill: fg,
        }),
      ]);
    case 1:
      return wrap([
        pathNode(
          `M 0 ${fmt(s)} A ${fmt(center)} ${fmt(center)} 0 0 1 ${fmt(s)} ${fmt(s)} Z`,
          { fill: fg },
        ),
      ]);
    case 2:
      return wrap([
        pathNode(`M 0 0 L ${fmt(s)} 0 L 0 ${fmt(s)} Z`, { fill: fg }),
      ]);
    case 3:
      return rng.chance(0.45)
        ? [
            circleNode(center, center, s * 0.36, { fill: fg }),
            circleNode(center, center, s * 0.16, { fill: fg2 }),
          ]
        : [circleNode(center, center, s * 0.36, { fill: fg })];
    case 4:
      return wrap([
        rectNode(s * 0.12, s * 0.28, s * 0.76, s * 0.44, {
          rx: fmt(s * 0.22),
          fill: fg,
        }),
      ]);
    default:
      return [
        circleNode(s * 0.28, s * 0.28, s * 0.12, { fill: fg }),
        circleNode(s * 0.72, s * 0.28, s * 0.12, { fill: fg2 }),
        circleNode(s * 0.28, s * 0.72, s * 0.12, { fill: fg2 }),
        circleNode(s * 0.72, s * 0.72, s * 0.12, { fill: fg }),
      ];
  }
}

// Port indices on each square Truchet tile: 0=Top, 1=Right, 2=Bottom, 3=Left
type Port = 0 | 1 | 2 | 3;
type TruchetKind = 'slash' | 'backslash' | 'weave-h' | 'weave-v';

const OPPOSITE_PORT: readonly Port[] = [2, 3, 0, 1];
const PORT_DR = [-1, 0, 1, 0] as const;
const PORT_DC = [0, 1, 0, -1] as const;

function truchetExitPort(kind: TruchetKind, entry: Port): Port {
  if (kind === 'slash') {
    // Pairs: (0 <-> 3) and (1 <-> 2)
    return entry === 0 ? 3 : entry === 3 ? 0 : entry === 1 ? 2 : 1;
  }
  if (kind === 'backslash') {
    // Pairs: (0 <-> 1) and (2 <-> 3)
    return entry === 0 ? 1 : entry === 1 ? 0 : entry === 2 ? 3 : 2;
  }
  // Weave crossings connect straight through: (0 <-> 2) and (1 <-> 3)
  return OPPOSITE_PORT[entry];
}

function portCoords(
  originX: number,
  originY: number,
  cellSize: number,
  row: number,
  col: number,
  port: Port,
): { x: number; y: number } {
  const x0 = originX + col * cellSize;
  const y0 = originY + row * cellSize;
  const h = cellSize * 0.5;
  switch (port) {
    case 0:
      return { x: x0 + h, y: y0 };
    case 1:
      return { x: x0 + cellSize, y: y0 + h };
    case 2:
      return { x: x0 + h, y: y0 + cellSize };
    case 3:
      return { x: x0, y: y0 + h };
  }
}

/**
 * Exact SVG segment command from `entry` to `exit` inside a single Truchet cell.
 * Sweep flags are cross-product verified for SVG (+x right, +y down):
 * - (0->3)=1, (3->0)=0; (0->1)=0, (1->0)=1; (1->2)=0, (2->1)=1; (2->3)=0, (3->2)=1
 */
function truchetSegmentCmd(
  originX: number,
  originY: number,
  cellSize: number,
  row: number,
  col: number,
  entry: Port,
  exit: Port,
): string {
  const end = portCoords(originX, originY, cellSize, row, col, exit);
  // Straight weave crossing
  if (OPPOSITE_PORT[entry] === exit) {
    return `L ${fmt(end.x)} ${fmt(end.y)}`;
  }

  const r = cellSize * 0.5;
  let sweep = 0;
  if (
    (entry === 0 && exit === 3) ||
    (entry === 1 && exit === 0) ||
    (entry === 2 && exit === 1) ||
    (entry === 3 && exit === 2)
  ) {
    sweep = 1;
  }
  return `A ${fmt(r)} ${fmt(r)} 0 0 ${sweep} ${fmt(end.x)} ${fmt(end.y)}`;
}

interface TruchetSegment {
  row: number;
  col: number;
  entry: Port;
  exit: Port;
  isOverpass: boolean;
}

/**
 * Graph-traced continuous Truchet Ribbons:
 * - Traces connected paths & closed loops across tile boundaries so each ribbon
 *   keeps one unified OKLCH color with zero mid-strand color breaks or seam cracks.
 * - Supports true over/under weave crossings controlled by `subdivide`.
 */
function renderTruchetGrid(
  cols: number,
  rows: number,
  originX: number,
  originY: number,
  cellSize: number,
  width: number,
  height: number,
  idPrefix: string,
  weaveChance: number,
  density: number,
  ribbonWidthRatio: number,
  pinstripe: boolean,
  trailingEnds: boolean,
  tailRatio: number,
  tileable: boolean,
  activeColors: readonly string[],
  rng: Rng,
): { defs: SvgNode[]; nodes: SvgNode[] } {
  const kinds: TruchetKind[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: TruchetKind[] = [];
    for (let c = 0; c < cols; c++) {
      if (weaveChance > 0 && rng.chance(weaveChance)) {
        row.push(rng.chance(0.5) ? 'weave-h' : 'weave-v');
      } else {
        row.push(rng.chance(0.5) ? 'slash' : 'backslash');
      }
    }
    kinds.push(row);
  }

  const visited = new Set<string>();
  const edgeKey = (r: number, c: number, a: Port, b: Port): string =>
    a < b ? `${r}:${c}:${a}-${b}` : `${r}:${c}:${b}-${a}`;

  const isOverpassSeg = (kind: TruchetKind, a: Port, b: Port): boolean => {
    if (kind === 'weave-h') return (a === 1 && b === 3) || (a === 3 && b === 1);
    if (kind === 'weave-v') return (a === 0 && b === 2) || (a === 2 && b === 0);
    return false;
  };

  const traceFrom = (
    startR: number,
    startC: number,
    startEntry: Port,
  ): { segments: TruchetSegment[]; closed: boolean } => {
    const segments: TruchetSegment[] = [];
    let r = startR;
    let c = startC;
    let entry = startEntry;
    let closed = false;

    while (tileable || (r >= 0 && r < rows && c >= 0 && c < cols)) {
      if (tileable) {
        r = ((r % rows) + rows) % rows;
        c = ((c % cols) + cols) % cols;
      }
      const kind = kinds[r][c];
      const exit = truchetExitPort(kind, entry);
      const key = edgeKey(r, c, entry, exit);
      if (visited.has(key)) {
        closed =
          segments.length > 0 &&
          r === startR &&
          c === startC &&
          entry === startEntry;
        break;
      }
      visited.add(key);
      segments.push({
        row: r,
        col: c,
        entry,
        exit,
        isOverpass: isOverpassSeg(kind, entry, exit),
      });

      r += PORT_DR[exit];
      c += PORT_DC[exit];
      entry = OPPOSITE_PORT[exit];
    }

    return { segments, closed };
  };

  const ribbons: { segments: TruchetSegment[]; closed: boolean }[] = [];

  // 1. Trace all open edge-to-edge ribbons starting from outer perimeter ports
  if (!tileable) {
    for (let c = 0; c < cols; c++) {
      const topExit = truchetExitPort(kinds[0][c], 0);
      if (!visited.has(edgeKey(0, c, 0, topExit))) {
        ribbons.push(traceFrom(0, c, 0));
      }
      const botExit = truchetExitPort(kinds[rows - 1][c], 2);
      if (!visited.has(edgeKey(rows - 1, c, 2, botExit))) {
        ribbons.push(traceFrom(rows - 1, c, 2));
      }
    }
    for (let r = 0; r < rows; r++) {
      const leftExit = truchetExitPort(kinds[r][0], 3);
      if (!visited.has(edgeKey(r, 0, 3, leftExit))) {
        ribbons.push(traceFrom(r, 0, 3));
      }
      const rightExit = truchetExitPort(kinds[r][cols - 1], 1);
      if (!visited.has(edgeKey(r, cols - 1, 1, rightExit))) {
        ribbons.push(traceFrom(r, cols - 1, 1));
      }
    }
  }

  // 2. Trace all remaining interior closed loops
  const allPorts: readonly Port[] = [0, 1, 2, 3];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (const p of allPorts) {
        const ex = truchetExitPort(kinds[r][c], p);
        if (!visited.has(edgeKey(r, c, p, ex))) {
          ribbons.push(traceFrom(r, c, p));
        }
      }
    }
  }

  const keepCount = Math.max(1, Math.round(ribbons.length * density));
  const keptRibbons =
    keepCount >= ribbons.length
      ? ribbons
      : rng.shuffle(ribbons).slice(0, keepCount);

  const sw = cellSize * ribbonWidthRatio;
  const innerSw = Math.max(1.2, sw * 0.24);
  const tailLen = cellSize * tailRatio;

  const outwardOffset = (port: Port, len: number) => ({
    dx: PORT_DC[port] * len,
    dy: PORT_DR[port] * len,
  });

  // Cutout mask is strictly shorter than the colored overpass bridge so the bridge
  // overlaps the continuous base ribbon past both mask edges with ZERO anti-aliasing seams.
  const halfCasing = Math.min(0.4, ribbonWidthRatio * 0.5 + 0.04);
  const halfBridge = Math.min(0.49, halfCasing + 0.08);

  const baseNodes: SvgNode[] = [];
  const maskCutouts: SvgNode[] = [];
  const overpassNodes: SvgNode[] = [];

  keptRibbons.forEach((ribbon, idx) => {
    if (ribbon.segments.length === 0) return;
    const color = activeColors[idx % activeColors.length] ?? '#6366f1';
    const highlight = adjustOklch(color, { l: 0.18, c: -0.02 });

    const first = ribbon.segments[0];
    const last = ribbon.segments[ribbon.segments.length - 1];
    const startPt = portCoords(originX, originY, cellSize, first.row, first.col, first.entry);
    const cmds: string[] = [];

    // Smooth tangent lead-in tail for open ribbons when trailingEnds is enabled
    if (trailingEnds && !ribbon.closed) {
      const lead = outwardOffset(first.entry, tailLen);
      cmds.push(
        `M ${fmt(startPt.x + lead.dx)} ${fmt(startPt.y + lead.dy)}`,
        `L ${fmt(startPt.x)} ${fmt(startPt.y)}`,
      );
    } else {
      cmds.push(`M ${fmt(startPt.x)} ${fmt(startPt.y)}`);
    }

    let hasWrap = false;
    for (let si = 0; si < ribbon.segments.length; si++) {
      const seg = ribbon.segments[si];
      if (si > 0) {
        const prev = ribbon.segments[si - 1];
        if (
          prev.row + PORT_DR[prev.exit] !== seg.row ||
          prev.col + PORT_DC[prev.exit] !== seg.col
        ) {
          hasWrap = true;
          const jumpPt = portCoords(originX, originY, cellSize, seg.row, seg.col, seg.entry);
          cmds.push(`M ${fmt(jumpPt.x)} ${fmt(jumpPt.y)}`);
        }
      }
      cmds.push(
        truchetSegmentCmd(
          originX,
          originY,
          cellSize,
          seg.row,
          seg.col,
          seg.entry,
          seg.exit,
        ),
      );
    }

    if (ribbon.closed && !hasWrap) {
      cmds.push('Z');
    } else if (trailingEnds && !tileable) {
      const endPt = portCoords(originX, originY, cellSize, last.row, last.col, last.exit);
      const trail = outwardOffset(last.exit, tailLen);
      cmds.push(`L ${fmt(endPt.x + trail.dx)} ${fmt(endPt.y + trail.dy)}`);
    }

    const fullD = cmds.join(' ');

    baseNodes.push(
      pathNode(fullD, {
        fill: 'none',
        stroke: color,
        'stroke-width': fmt(sw),
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
    );
    if (pinstripe) {
      baseNodes.push(
        pathNode(fullD, {
          fill: 'none',
          stroke: highlight,
          'stroke-width': fmt(innerSw),
          'stroke-opacity': '0.38',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }),
      );
    }

    for (const seg of ribbon.segments) {
      if (!seg.isOverpass) continue;
      const sPt = portCoords(originX, originY, cellSize, seg.row, seg.col, seg.entry);
      const ePt = portCoords(originX, originY, cellSize, seg.row, seg.col, seg.exit);
      const mx = (sPt.x + ePt.x) * 0.5;
      const my = (sPt.y + ePt.y) * 0.5;
      const dx = ePt.x - sPt.x;
      const dy = ePt.y - sPt.y;

      const cutoutD = `M ${fmt(mx - dx * halfCasing)} ${fmt(my - dy * halfCasing)} L ${fmt(mx + dx * halfCasing)} ${fmt(my + dy * halfCasing)}`;
      const bridgeD = `M ${fmt(mx - dx * halfBridge)} ${fmt(my - dy * halfBridge)} L ${fmt(mx + dx * halfBridge)} ${fmt(my + dy * halfBridge)}`;

      maskCutouts.push(
        pathNode(cutoutD, {
          fill: 'none',
          stroke: '#000000',
          'stroke-width': fmt(sw * 1.48),
          'stroke-linecap': 'butt',
        }),
      );

      overpassNodes.push(
        pathNode(bridgeD, {
          fill: 'none',
          stroke: color,
          'stroke-width': fmt(sw),
          'stroke-linecap': 'butt',
        }),
      );
      if (pinstripe) {
        overpassNodes.push(
          pathNode(bridgeD, {
            fill: 'none',
            stroke: highlight,
            'stroke-width': fmt(innerSw),
            'stroke-opacity': '0.38',
            'stroke-linecap': 'butt',
          }),
        );
      }
    }
  });

  const truchetDefs: SvgNode[] = [];
  let baseLayer: SvgNode;
  if (maskCutouts.length > 0) {
    const weaveMaskId = `${idPrefix}-weave-mask`;
    const padX = width * 0.25;
    const padY = height * 0.25;
    truchetDefs.push(
      el(
        'mask',
        {
          id: weaveMaskId,
          maskUnits: 'userSpaceOnUse',
          x: fmt(-padX),
          y: fmt(-padY),
          width: fmt(width + padX * 2),
          height: fmt(height + padY * 2),
        },
        [
          rectNode(-padX, -padY, width + padX * 2, height + padY * 2, {
            fill: '#ffffff',
          }),
          ...maskCutouts,
        ],
      ),
    );
    baseLayer = group({ mask: `url(#${weaveMaskId})` }, baseNodes);
  } else {
    baseLayer = group(undefined, baseNodes);
  }

  return {
    defs: truchetDefs,
    nodes:
      overpassNodes.length > 0
        ? [layerGroup('base', [baseLayer]), layerGroup('accent', overpassNodes)]
        : [layerGroup('base', [baseLayer])],
  };
}

function drawMinimalTile(
  s: number,
  fg: string,
  fg2: string,
  rng: Rng,
): SvgNode[] {
  const kind = rng.int(0, 3);
  const rot = rng.pick([0, 90, 180, 270]);
  const half = s * 0.5;
  const sw = Math.max(2, s * 0.06);
  const wrap = (children: SvgNode[]): SvgNode[] =>
    rot === 0
      ? children
      : [group({ transform: `rotate(${rot} ${fmt(half)} ${fmt(half)})` }, children)];

  switch (kind) {
    case 0:
      return wrap([
        pathNode(
          `M ${fmt(s * 0.12)} ${fmt(s * 0.88)} A ${fmt(s * 0.76)} ${fmt(s * 0.76)} 0 0 1 ${fmt(s * 0.88)} ${fmt(s * 0.12)}`,
          {
            fill: 'none',
            stroke: fg,
            'stroke-width': fmt(sw),
            'stroke-linecap': 'round',
          },
        ),
      ]);
    case 1:
      return [circleNode(half, half, s * 0.24, { fill: fg })];
    case 2:
      return wrap([
        pathNode(`M 0 0 L ${fmt(s)} 0 A ${fmt(s)} ${fmt(s)} 0 0 1 0 ${fmt(s)} Z`, {
          fill: fg2,
          'fill-opacity': '0.35',
        }),
      ]);
    default:
      return wrap([
        el('line', {
          x1: fmt(s * 0.16),
          y1: fmt(s * 0.16),
          x2: fmt(s * 0.84),
          y2: fmt(s * 0.84),
          stroke: fg,
          'stroke-width': fmt(sw),
          'stroke-linecap': 'round',
        }),
      ]);
  }
}

function drawPosterTile(
  s: number,
  fg: string,
  fg2: string,
  rng: Rng,
): SvgNode[] {
  const kind = rng.int(0, 3);
  const rot = rng.pick([0, 90, 180, 270]);
  const half = s * 0.5;
  const wrap = (children: SvgNode[]): SvgNode[] =>
    rot === 0
      ? children
      : [group({ transform: `rotate(${rot} ${fmt(half)} ${fmt(half)})` }, children)];

  switch (kind) {
    case 0:
      // Striped Bauhaus bars
      return wrap([
        rectNode(0, 0, s, s * 0.2, { fill: fg }),
        rectNode(0, s * 0.4, s, s * 0.2, { fill: fg }),
        rectNode(0, s * 0.8, s, s * 0.2, { fill: fg2 }),
      ]);
    case 1:
      // Opposing dual quarter-circles
      return wrap([
        pathNode(`M 0 0 L ${fmt(s)} 0 A ${fmt(s)} ${fmt(s)} 0 0 1 0 ${fmt(s)} Z`, {
          fill: fg,
        }),
        circleNode(s * 0.72, s * 0.72, s * 0.18, { fill: fg2 }),
      ]);
    case 2:
      // Framed ring
      return [
        circleNode(half, half, s * 0.36, {
          fill: 'none',
          stroke: fg,
          'stroke-width': fmt(s * 0.16),
        }),
      ];
    default:
      return wrap([
        rectNode(0, 0, half, s, { fill: fg }),
        circleNode(s * 0.75, half, s * 0.2, { fill: fg2 }),
      ]);
  }
}

export const bauhausGenerator: ElementGenerator<BauhausParams> = {
  id: 'bauhaus',
  name: 'Bauhaus Grid',
  shortName: 'Bauhaus',
  description:
    'Swiss-inspired modular tile grids with quarter-circles, Truchet ribbons, poster blocks, and quadtree splits.',
  category: 'geometric',
  defaultSize: { width: 600, height: 600 },
  defaultContext: 'bento',
  defaultTransparentBg: true,
  supportsTileable: true,
  defaults: {
    style: 'classic',
    gridSize: 4,
    subdivide: 0.2,
    density: 0.88,
    ribbonWidth: 0.24,
    pinstripe: true,
    trailingEnds: true,
    tailLength: 0.38,
    gap: 0,
    cornerRadius: 8,
    scale: 0.88,
  },
  controls: [
    {
      key: 'style',
      label: 'Tile Vocabulary',
      type: 'select',
      options: [
        { value: 'classic', label: 'Classic Bauhaus' },
        { value: 'truchet', label: 'Truchet Ribbons' },
        { value: 'minimal', label: 'Swiss Minimal' },
        { value: 'poster', label: 'Poster Blocks' },
      ],
      group: 'shape',
    },
    { key: 'gridSize', label: 'Grid Size', type: 'slider', min: 2, max: 12, step: 1, group: 'shape' },
    {
      key: 'subdivide',
      label: 'Quadtree Split',
      type: 'slider',
      min: 0,
      max: 0.55,
      step: 0.05,
      group: 'shape',
      when: (p) => p.style !== 'truchet',
    },
    {
      key: 'subdivide',
      label: 'Weave Crossings',
      type: 'slider',
      min: 0,
      max: 0.6,
      step: 0.05,
      group: 'shape',
      when: (p) => p.style === 'truchet',
    },
    {
      key: 'density',
      label: 'Tile Density',
      type: 'slider',
      min: 0.5,
      max: 1.0,
      step: 0.05,
      group: 'shape',
      when: (p) => p.style !== 'truchet',
    },
    {
      key: 'density',
      label: 'Ribbon Coverage',
      type: 'slider',
      min: 0.35,
      max: 1.0,
      step: 0.05,
      group: 'shape',
      when: (p) => p.style === 'truchet',
    },
    {
      key: 'ribbonWidth',
      label: 'Ribbon Thickness',
      type: 'slider',
      min: 0.1,
      max: 0.38,
      step: 0.02,
      group: 'style',
      when: (p) => p.style === 'truchet',
    },
    {
      key: 'pinstripe',
      label: 'Inner Highlight',
      type: 'toggle',
      group: 'style',
      when: (p) => p.style === 'truchet',
    },
    {
      key: 'trailingEnds',
      label: 'Trailing Ends (Unclipped)',
      type: 'toggle',
      group: 'layout',
      when: (p) => p.style === 'truchet',
    },
    {
      key: 'tailLength',
      label: 'Tail Extension',
      type: 'slider',
      min: 0.15,
      max: 0.75,
      step: 0.05,
      group: 'layout',
      when: (p) => p.style === 'truchet' && Boolean(p.trailingEnds),
    },
    {
      key: 'gap',
      label: 'Tile Gap',
      type: 'slider',
      min: 0,
      max: 16,
      step: 2,
      unit: 'px',
      group: 'layout',
      when: (p) => p.style !== 'truchet',
    },
    {
      key: 'cornerRadius',
      label: 'Corner Radius',
      type: 'slider',
      min: 0,
      max: 40,
      step: 4,
      unit: 'px',
      group: 'layout',
      when: (p) => p.style !== 'truchet' || !p.trailingEnds,
    },
    {
      key: 'scale',
      label: 'Canvas Scale',
      type: 'slider',
      min: 0.65,
      max: 1.0,
      step: 0.05,
      group: 'layout',
    },
  ],
  presets: [
    {
      id: 'bauhaus-swiss-primary',
      name: 'Swiss Primary',
      theme: 'light',
      seed: 'dessau-1926',
      paletteId: 'swiss-bauhaus',
      params: { gridSize: 4, subdivide: 0.2, density: 0.9, style: 'classic', gap: 0, cornerRadius: 0, scale: 0.88 },
      polish: { grain: 0.03, shadow: false, transparentBg: false },
    },
    {
      id: 'bauhaus-editorial-mono',
      name: 'Editorial Mono',
      theme: 'light',
      seed: 'zurich-grid-05',
      paletteId: 'minimal-ink',
      params: { gridSize: 4, subdivide: 0.15, density: 0.8, style: 'minimal', gap: 6, cornerRadius: 12, scale: 0.88 },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'bauhaus-midnight-truchet',
      name: 'Midnight Truchet',
      theme: 'dark',
      seed: 'ribbon-loop-88',
      paletteId: 'midnight-aurora',
      params: { gridSize: 5, subdivide: 0.2, density: 1.0, style: 'truchet', gap: 0, cornerRadius: 20, scale: 0.9 },
      polish: { grain: 0.02, shadow: false, transparentBg: true },
    },
    {
      id: 'bauhaus-poster-blocks',
      name: 'Poster Blocks',
      theme: 'light',
      seed: 'basel-poster-14',
      paletteId: 'warm-terracotta',
      params: { gridSize: 3, subdivide: 0.25, density: 0.92, style: 'poster', gap: 6, cornerRadius: 8, scale: 0.86 },
      polish: { grain: 0.03, shadow: true, transparentBg: true },
    },
    {
      id: 'bauhaus-botanical-tiles',
      name: 'Botanical Tiles',
      theme: 'light',
      seed: 'sage-mosaic-12',
      paletteId: 'botanical-sage',
      params: { gridSize: 3, subdivide: 0.3, density: 0.85, style: 'classic', gap: 4, cornerRadius: 16, scale: 0.88 },
      polish: { grain: 0, shadow: true, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const gridSize = Math.round(clamp(ctx.params.gridSize, 2, 12));
    const subdivide = clamp(ctx.params.subdivide, 0, 0.6);
    const density = clamp(ctx.params.density, 0.35, 1.0);
    const style = ctx.params.style;
    const ribbonWidth = clamp(ctx.params.ribbonWidth, 0.1, 0.38);
    const pinstripe = Boolean(ctx.params.pinstripe);
    const tileable = Boolean(ctx.tileable);
    const trailingEnds = style === 'truchet' && Boolean(ctx.params.trailingEnds) && !tileable;
    const tailLength = clamp(ctx.params.tailLength, 0.15, 0.75);
    const gap = style === 'truchet' ? 0 : clamp(ctx.params.gap, 0, 16);
    const cornerRadius = clamp(ctx.params.cornerRadius, 0, 40);
    const scale = clamp(ctx.params.scale, 0.65, 1.0);

    const tileRng = rng.fork('tiles');
    const minDim = Math.min(width, height);
    // Compute rectangular cols x rows matching canvas aspect ratio (4:3, 16:9, 9:16, etc.)
    const cols =
      width >= height
        ? Math.max(gridSize, Math.round((gridSize * width) / height))
        : gridSize;
    const rows = tileable
      ? Math.max(2, Math.round((cols * height) / width))
      : height > width
        ? Math.max(gridSize, Math.round((gridSize * height) / width))
        : gridSize;

    const padX = width * 0.09;
    const padY = height * 0.09;
    const usableW = (width - padX * 2) * scale;
    const usableH = (height - padY * 2) * scale;

    // Reserve extra space for outward trailing tails so they never clip at viewBox edges
    const extraUnits = trailingEnds ? tailLength * 2 + ribbonWidth : 0;
    const cellSize = tileable
      ? width / cols
      : Math.min(
          usableW / (cols + extraUnits),
          usableH / (rows + extraUnits),
        );
    const spanW = cellSize * cols;
    const spanH = cellSize * rows;
    const originX = tileable ? 0 : (width - spanW) * 0.5;
    const originY = tileable ? 0 : (height - spanH) * 0.5;
    const sceneW = tileable ? spanW : width;
    const sceneH = tileable ? spanH : height;
    const gapScaled = gap * (minDim / 600);

    const activeColors = palette.colors.slice(0, 4);
    const c0 = activeColors[0] ?? '#e63946';
    const c1 = activeColors[1] ?? '#1d3557';

    const defs: SvgNode[] = [];
    const frameClipId = `${idPrefix}-frame`;
    if (!trailingEnds) {
      defs.push(
        el('clipPath', { id: frameClipId }, [
          rectNode(originX, originY, spanW, spanH, {
            rx: tileable ? 0 : fmt(cornerRadius * (minDim / 600)),
          }),
        ]),
      );
    }

    if (style === 'truchet') {
      const truchet = renderTruchetGrid(
        cols,
        rows,
        originX,
        originY,
        cellSize,
        sceneW,
        sceneH,
        idPrefix,
        subdivide,
        density,
        ribbonWidth,
        pinstripe,
        trailingEnds,
        tailLength,
        tileable,
        activeColors,
        tileRng,
      );
      return {
        width: sceneW,
        height: sceneH,
        idPrefix,
        defs: [...defs, ...truchet.defs],
        nodes: [
          group(
            trailingEnds ? undefined : { 'clip-path': `url(#${frameClipId})` },
            truchet.nodes,
          ),
        ],
        meta: {
          generatorId: 'bauhaus',
          seed: ctx.seed,
          ...(tileable ? { tileUnit: { width: sceneW, height: sceneH } } : {}),
        },
      };
    }

    const cellNodes: SvgNode[] = [];

    const renderCell = (x: number, y: number, s: number, allowSub: boolean): void => {
      if (allowSub && tileRng.chance(subdivide)) {
        const half = s * 0.5;
        renderCell(x, y, half, false);
        renderCell(x + half, y, half, false);
        renderCell(x, y + half, half, false);
        renderCell(x + half, y + half, half, false);
        return;
      }

      if (!tileRng.chance(density)) return;

      const inset = gapScaled * 0.5;
      const drawS = Math.max(4, s - gapScaled);
      const fg = tileRng.pick(activeColors);
      const others = activeColors.filter((c) => c !== fg);
      const fg2 = others.length > 0 ? tileRng.pick(others) : c1;

      const children: SvgNode[] = [];

      if ((style === 'classic' || style === 'poster') && tileRng.chance(0.45)) {
        const bgTint = others.length > 0 ? tileRng.pick(others) : c0;
        children.push(
          rectNode(0, 0, drawS + 0.3, drawS + 0.3, {
            fill: bgTint,
            'fill-opacity': palette.theme === 'dark' ? '0.2' : '0.16',
          }),
        );
      }

      if (style === 'minimal') {
        children.push(...drawMinimalTile(drawS, fg, fg2, tileRng));
      } else if (style === 'poster') {
        children.push(...drawPosterTile(drawS, fg, fg2, tileRng));
      } else {
        children.push(...drawClassicTile(drawS, fg, fg2, tileRng));
      }

      cellNodes.push(
        group(
          { transform: `translate(${fmt(x + inset)} ${fmt(y + inset)})` },
          children,
        ),
      );
    };

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        renderCell(
          originX + col * cellSize,
          originY + row * cellSize,
          cellSize,
          true,
        );
      }
    }

    return {
      width: sceneW,
      height: sceneH,
      idPrefix,
      defs,
      nodes: [group({ 'clip-path': `url(#${frameClipId})` }, [layerGroup('base', cellNodes)])],
      meta: {
        generatorId: 'bauhaus',
        seed: ctx.seed,
        ...(tileable ? { tileUnit: { width: sceneW, height: sceneH } } : {}),
      },
    };
  },
};
