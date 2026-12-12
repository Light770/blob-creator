import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import type { Pt } from '../geometry';
import { circleNode, el, group, layerGroup, pathNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface CircuitParams extends Record<string, unknown> {
  layout: 'board' | 'radial' | 'bus' | 'edge';
  traces: number;
  bends: number;
  icCount: number;
  bundleSize: number;
  angleMode: '45deg' | '90deg';
  strokeWidth: number;
  nodeStyle: 'ring' | 'dot' | 'pad' | 'none';
  hubSize: number;
  showPads: boolean;
  signalPulses: boolean;
  trailingEnds: boolean;
  fadeEdge: boolean;
}

function polylinePath(pts: Pt[]): string {
  if (pts.length < 2) return '';
  return pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${fmt(p.x)} ${fmt(p.y)}`)
    .join(' ');
}

export const circuitGenerator: ElementGenerator<CircuitParams> = {
  id: 'circuit',
  name: 'Circuit Traces',
  shortName: 'Circuits',
  description:
    'Architectural 45°/90° motherboard PCBs with microchip ICs, synchronized parallel data buses, radiating silicon hubs, SMD pads, and luminous signal pulses.',
  category: 'tech',
  defaultSize: { width: 1200, height: 700 },
  defaultContext: 'hero',
  defaultTransparentBg: true,
  defaults: {
    layout: 'board',
    traces: 18,
    bends: 3,
    icCount: 2,
    bundleSize: 2,
    angleMode: '45deg',
    strokeWidth: 2.0,
    nodeStyle: 'ring',
    hubSize: 0.24,
    showPads: true,
    signalPulses: true,
    trailingEnds: true,
    fadeEdge: true,
  },
  controls: [
    {
      key: 'layout',
      label: 'Routing Topology',
      type: 'select',
      options: [
        { value: 'board', label: 'Motherboard PCB' },
        { value: 'radial', label: 'Silicon Chip Hub' },
        { value: 'bus', label: 'Synchronized Bus' },
        { value: 'edge', label: 'Edge-Anchored' },
      ],
      group: 'shape',
    },
    {
      key: 'traces',
      label: 'Trace Count',
      type: 'slider',
      min: 6,
      max: 40,
      step: 2,
      group: 'shape',
    },
    {
      key: 'icCount',
      label: 'Microchip ICs',
      type: 'slider',
      min: 0,
      max: 3,
      step: 1,
      group: 'shape',
      when: (p) => p.layout === 'board',
    },
    {
      key: 'bundleSize',
      label: 'Parallel Lanes',
      type: 'slider',
      min: 1,
      max: 4,
      step: 1,
      group: 'shape',
      when: (p) => p.layout === 'bus' || p.layout === 'edge',
    },
    {
      key: 'bends',
      label: 'Routing Complexity',
      type: 'slider',
      min: 1,
      max: 6,
      step: 1,
      group: 'shape',
      when: (p) => p.layout !== 'radial',
    },
    {
      key: 'angleMode',
      label: 'Routing Angles',
      type: 'select',
      options: [
        { value: '45deg', label: '45° Octilinear PCB' },
        { value: '90deg', label: '90° Orthogonal Grid' },
      ],
      group: 'shape',
      when: (p) => p.layout !== 'radial',
    },
    {
      key: 'hubSize',
      label: 'Core Chip Size',
      type: 'slider',
      min: 0.14,
      max: 0.34,
      step: 0.02,
      group: 'shape',
      when: (p) => p.layout === 'radial',
    },
    {
      key: 'nodeStyle',
      label: 'Terminal Vias',
      type: 'select',
      options: [
        { value: 'ring', label: 'Hollow Vias' },
        { value: 'dot', label: 'Solder Dots' },
        { value: 'pad', label: 'Square Pads' },
        { value: 'none', label: 'Clean Ends' },
      ],
      group: 'style',
    },
    {
      key: 'strokeWidth',
      label: 'Trace Weight',
      type: 'slider',
      min: 1.2,
      max: 4.0,
      step: 0.2,
      unit: 'px',
      group: 'style',
    },
    { key: 'showPads', label: 'SMD Components', type: 'toggle', group: 'style' },
    { key: 'signalPulses', label: 'Signal Pulses', type: 'toggle', group: 'style' },
    {
      key: 'trailingEnds',
      label: 'Trailing Ends',
      type: 'toggle',
      group: 'layout',
      when: (p) => p.layout === 'bus',
    },
    { key: 'fadeEdge', label: 'Soft Vignette', type: 'toggle', group: 'layout' },
  ],
  presets: [
    {
      id: 'circuit-cyber-hub',
      name: 'Silicon Die Hub',
      theme: 'dark',
      seed: 'silicon-core-08',
      paletteId: 'cyber-mint',
      params: {
        layout: 'radial',
        traces: 24,
        strokeWidth: 2.0,
        nodeStyle: 'ring',
        hubSize: 0.24,
        showPads: true,
        signalPulses: true,
        fadeEdge: true,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'circuit-aurora-bus',
      name: 'PCIe Data Bus',
      theme: 'dark',
      seed: 'databus-16',
      paletteId: 'midnight-aurora',
      params: {
        layout: 'bus',
        traces: 16,
        bends: 3,
        bundleSize: 3,
        angleMode: '45deg',
        strokeWidth: 2.0,
        nodeStyle: 'dot',
        signalPulses: true,
        trailingEnds: true,
        fadeEdge: true,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'circuit-saas-traces',
      name: 'Motherboard PCB',
      theme: 'light',
      seed: 'logic-board-03',
      paletteId: 'saas-indigo',
      params: {
        layout: 'board',
        traces: 22,
        icCount: 2,
        bends: 3,
        angleMode: '45deg',
        strokeWidth: 1.8,
        nodeStyle: 'ring',
        showPads: true,
        signalPulses: true,
        fadeEdge: true,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'circuit-emerald-pcb',
      name: 'Edge Circuitry',
      theme: 'dark',
      seed: 'motherboard-42',
      paletteId: 'obsidian-emerald',
      params: {
        layout: 'edge',
        traces: 20,
        bends: 3,
        bundleSize: 2,
        angleMode: '45deg',
        strokeWidth: 1.8,
        nodeStyle: 'pad',
        showPads: true,
        signalPulses: true,
        fadeEdge: false,
      },
      polish: { grain: 0, shadow: false, transparentBg: false },
    },
    {
      id: 'circuit-minimal-schematic',
      name: 'Orthogonal Blueprint',
      theme: 'light',
      seed: 'blueprint-09',
      paletteId: 'minimal-ink',
      params: {
        layout: 'board',
        traces: 18,
        icCount: 1,
        bends: 3,
        angleMode: '90deg',
        strokeWidth: 1.6,
        nodeStyle: 'ring',
        showPads: true,
        signalPulses: false,
        fadeEdge: true,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const layout = ctx.params.layout;
    const traces = Math.round(clamp(ctx.params.traces, 6, 40));
    const bends = Math.round(clamp(ctx.params.bends, 1, 6));
    const icCount = Math.round(clamp(ctx.params.icCount, 0, 3));
    const bundleSize = Math.round(clamp(ctx.params.bundleSize, 1, 4));
    const angleMode = ctx.params.angleMode;
    const sw = clamp(ctx.params.strokeWidth, 1.2, 4.0);
    const nodeStyle = ctx.params.nodeStyle;
    const hubSize = clamp(ctx.params.hubSize, 0.14, 0.34);
    const showPads = Boolean(ctx.params.showPads);
    const signalPulses = Boolean(ctx.params.signalPulses);
    const trailingEnds = Boolean(ctx.params.trailingEnds);
    const fadeEdge = Boolean(ctx.params.fadeEdge);

    const cRng = rng.fork('circuit');
    const minDim = Math.min(width, height);
    const c0 = palette.colors[0] ?? '#10b981';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.12, h: 30 });
    const c2 = palette.colors[2] ?? adjustOklch(c1, { h: -35 });
    const colors = [c0, c1, c2];

    const defs: SvgNode[] = [];
    const maskId = `${idPrefix}-circ-fade`;
    if (fadeEdge) {
      const gradId = `${idPrefix}-circ-grad`;
      defs.push(
        el('radialGradient', { id: gradId, cx: '50%', cy: '50%', r: '52%' }, [
          el('stop', { offset: '55%', 'stop-color': '#ffffff', 'stop-opacity': '1' }),
          el('stop', { offset: '100%', 'stop-color': '#ffffff', 'stop-opacity': '0' }),
        ]),
        el('mask', { id: maskId }, [
          rectNode('0', '0', '100%', '100%', { fill: `url(#${gradId})` }),
        ]),
      );
    }

    const chipNodes: SvgNode[] = [];
    const lineNodes: SvgNode[] = [];
    const viaNodes: SvgNode[] = [];
    const viaR = sw * 2.1;
    const bgFill = palette.theme === 'dark' ? '#09090b' : '#ffffff';

    const pushVia = (pt: Pt, col: string) => {
      if (nodeStyle === 'none') return;
      if (nodeStyle === 'dot') {
        viaNodes.push(circleNode(pt.x, pt.y, viaR * 0.9, { fill: col }));
      } else if (nodeStyle === 'pad') {
        const s = viaR * 1.85;
        viaNodes.push(
          rectNode(pt.x - s * 0.5, pt.y - s * 0.5, s, s, {
            rx: fmt(s * 0.2),
            fill: bgFill,
            stroke: col,
            'stroke-width': fmt(sw * 0.9),
          }),
        );
      } else {
        viaNodes.push(
          circleNode(pt.x, pt.y, viaR, {
            fill: bgFill,
            stroke: col,
            'stroke-width': fmt(sw * 0.95),
          }),
        );
      }
    };

    const pushPulse = (pts: Pt[], col: string) => {
      if (!signalPulses || pts.length < 2) return;
      // Pick the longest segment for a crisp traveling light capsule
      let bestIdx = 0;
      let bestLen = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
        if (d > bestLen) {
          bestLen = d;
          bestIdx = i;
        }
      }
      if (bestLen < 24) return;
      const a = pts[bestIdx];
      const b = pts[bestIdx + 1];
      const t0 = cRng.range(0.2, 0.55);
      const frac = Math.min(0.32, 26 / bestLen);
      const t1 = Math.min(0.92, t0 + frac);
      const pA = { x: a.x + (b.x - a.x) * t0, y: a.y + (b.y - a.y) * t0 };
      const pB = { x: a.x + (b.x - a.x) * t1, y: a.y + (b.y - a.y) * t1 };
      const coreCol = palette.theme === 'dark' ? '#ffffff' : adjustOklch(col, { l: 0.25 });
      viaNodes.push(
        el('line', {
          x1: fmt(pA.x),
          y1: fmt(pA.y),
          x2: fmt(pB.x),
          y2: fmt(pB.y),
          stroke: col,
          'stroke-width': fmt(sw * 2.6),
          'stroke-linecap': 'round',
          'stroke-opacity': '0.28',
        }),
        el('line', {
          x1: fmt(pA.x),
          y1: fmt(pA.y),
          x2: fmt(pB.x),
          y2: fmt(pB.y),
          stroke: coreCol,
          'stroke-width': fmt(sw * 1.15),
          'stroke-linecap': 'round',
          'stroke-opacity': '0.95',
        }),
      );
    };

    const drawMicrochip = (cx: number, cy: number, chipW: number, chipH: number, col: string) => {
      const rx = Math.min(chipW, chipH) * 0.1;
      chipNodes.push(
        rectNode(cx - chipW * 0.5, cy - chipH * 0.5, chipW, chipH, {
          rx: fmt(rx),
          fill: col,
          'fill-opacity': '0.09',
          stroke: col,
          'stroke-width': fmt(sw * 1.25),
        }),
        rectNode(
          cx - chipW * 0.32,
          cy - chipH * 0.32,
          chipW * 0.64,
          chipH * 0.64,
          {
            rx: fmt(rx * 0.6),
            fill: col,
            'fill-opacity': '0.12',
            stroke: c1,
            'stroke-width': fmt(sw * 0.8),
            'stroke-opacity': '0.7',
          },
        ),
        // Pin-1 orientation dot
        circleNode(cx - chipW * 0.38, cy - chipH * 0.38, Math.max(2, sw * 1.1), {
          fill: col,
          'fill-opacity': '0.8',
        }),
      );
      if (showPads) {
        // Internal silicon die sub-grid lines
        for (let k = -1; k <= 1; k++) {
          chipNodes.push(
            el('line', {
              x1: fmt(cx - chipW * 0.22),
              y1: fmt(cy + k * chipH * 0.1),
              x2: fmt(cx + chipW * 0.22),
              y2: fmt(cy + k * chipH * 0.1),
              stroke: col,
              'stroke-width': '1',
              'stroke-opacity': '0.28',
            }),
          );
        }
      }
    };

    const gridStep = Math.max(18, Math.round(minDim / 20));
    const snap = (v: number) => Math.round(v / gridStep) * gridStep;

    if (layout === 'radial') {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const chipS = minDim * hubSize;
      const half = chipS * 0.5;
      const perSide = Math.max(2, Math.ceil(traces / 4));

      drawMicrochip(cx, cy, chipS, chipS, c0);

      const sides = [
        { dx: 0, dy: -1, px: 1, py: 0 },
        { dx: 1, dy: 0, px: 0, py: 1 },
        { dx: 0, dy: 1, px: 1, py: 0 },
        { dx: -1, dy: 0, px: 0, py: 1 },
      ];

      sides.forEach((side, sIdx) => {
        for (let i = 0; i < perSide; i++) {
          const u = perSide === 1 ? 0 : i / (perSide - 1) - 0.5;
          const pinOffset = u * chipS * 0.78;
          const p0: Pt = {
            x: cx + side.dx * half + side.px * pinOffset,
            y: cy + side.dy * half + side.py * pinOffset,
          };
          const seg1 = gridStep * (1.2 + Math.abs(u) * 1.4 + cRng.range(0, 0.7));
          const p1: Pt = { x: p0.x + side.dx * seg1, y: p0.y + side.dy * seg1 };

          const fan = u * gridStep * cRng.range(2.6, 4.8);
          const diagLen = Math.abs(fan);
          const p2: Pt = {
            x: p1.x + side.dx * diagLen + side.px * fan,
            y: p1.y + side.dy * diagLen + side.py * fan,
          };

          const seg2 = gridStep * cRng.range(2.4, 6.2);
          const p3: Pt = {
            x: clamp(p2.x + side.dx * seg2, gridStep, width - gridStep),
            y: clamp(p2.y + side.dy * seg2, gridStep, height - gridStep),
          };

          const col = colors[(sIdx + i) % colors.length];
          const tracePts = [p0, p1, p2, p3];
          lineNodes.push(
            pathNode(polylinePath(tracePts), {
              fill: 'none',
              stroke: col,
              'stroke-width': fmt(sw),
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
              'stroke-opacity': '0.86',
            }),
          );
          if (showPads) {
            chipNodes.push(
              circleNode(p0.x, p0.y, Math.max(1.8, sw * 0.9), { fill: col }),
            );
          }
          pushVia(p3, col);
          if (i % 2 === 0) pushPulse(tracePts, col);
        }
      });
    } else if (layout === 'bus') {
      // Synchronized parallel bus bundles (lanes jog together like real PCIe/DDR buses)
      const startX = trailingEnds ? width * 0.08 : -gridStep;
      const endX = trailingEnds ? width * 0.92 : width + gridStep;
      const padY = height * 0.14;
      const numBundles = Math.max(2, Math.ceil(traces / bundleSize));
      const bundleGap = (height - padY * 2) / Math.max(1, numBundles - 1);
      const lanePitch = Math.max(sw * 3.4, 9);

      let drawn = 0;
      for (let bIdx = 0; bIdx < numBundles && drawn < traces; bIdx++) {
        const baseY = padY + bIdx * bundleGap;
        const lanesInBundle = Math.min(bundleSize, traces - drawn);
        // Generate shared jog breakpoints for this bundle
        const jogs: { x: number; jogY: number }[] = [];
        for (let b = 0; b < bends; b++) {
          const x =
            startX +
            ((endX - startX) * (b + 0.5 + cRng.range(-0.18, 0.18))) / bends;
          const jogY = cRng.pick([-1, 0, 1]) * gridStep * cRng.int(1, 2);
          jogs.push({ x, jogY });
        }

        for (let l = 0; l < lanesInBundle; l++) {
          const laneOff = (l - (lanesInBundle - 1) * 0.5) * lanePitch;
          const col = colors[(bIdx + l) % colors.length];
          let curX = startX;
          let curY = clamp(baseY + laneOff, padY * 0.5, height - padY * 0.5);
          const pts: Pt[] = [{ x: curX, y: curY }];

          for (const j of jogs) {
            const targetX = j.x + (angleMode === '45deg' ? laneOff * 0.6 : 0);
            if (targetX > curX + gridStep * 0.6) {
              pts.push({ x: targetX, y: curY });
              const nextY = clamp(curY + j.jogY, padY * 0.5, height - padY * 0.5);
              const dy = Math.abs(nextY - curY);
              if (angleMode === '90deg' && dy > 1) {
                pts.push({ x: targetX, y: nextY });
                curX = targetX;
                curY = nextY;
              } else if (dy > 1 && targetX + dy < endX - gridStep) {
                pts.push({ x: targetX + dy, y: nextY });
                curX = targetX + dy;
                curY = nextY;
              } else {
                curX = targetX;
              }
            }
          }
          pts.push({ x: endX, y: curY });

          lineNodes.push(
            pathNode(polylinePath(pts), {
              fill: 'none',
              stroke: col,
              'stroke-width': fmt(sw),
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
              'stroke-opacity': fmt(0.5 + (l % 2) * 0.28),
            }),
          );
          if (l === 0) pushPulse(pts, col);
          if (trailingEnds) {
            pushVia(pts[0], col);
            pushVia(pts[pts.length - 1], col);
          }
          drawn += 1;
        }
      }
    } else if (layout === 'edge') {
      // Traces emerging cleanly from left & right borders toward open center
      const halfCount = Math.ceil(traces / 2);
      const padY = height * 0.1;
      const laneGap = (height - padY * 2) / Math.max(1, halfCount - 1);

      for (const side of [-1, 1] as const) {
        const edgeX = side < 0 ? -4 : width + 4;
        const dirX = -side;
        for (let i = 0; i < halfCount; i++) {
          const y0 = padY + i * laneGap;
          const col = colors[(i + (side > 0 ? 1 : 0)) % colors.length];
          const reach = width * cRng.range(0.14, 0.36);
          const x1 = edgeX + dirX * reach * 0.55;
          const jog = cRng.pick([-1, 0, 1]) * gridStep * cRng.int(1, 2);
          const y1 = clamp(y0 + jog, padY * 0.6, height - padY * 0.6);
          const dy = Math.abs(y1 - y0);
          const x2 = angleMode === '90deg' ? x1 : x1 + dirX * dy;
          const x3 = edgeX + dirX * reach;
          const pts: Pt[] = [
            { x: edgeX, y: y0 },
            { x: x1, y: y0 },
            ...(dy > 1 ? [{ x: x2, y: y1 }] : []),
            { x: x3, y: y1 },
          ];
          lineNodes.push(
            pathNode(polylinePath(pts), {
              fill: 'none',
              stroke: col,
              'stroke-width': fmt(sw),
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
              'stroke-opacity': fmt(0.55 + (i % 3) * 0.15),
            }),
          );
          pushVia(pts[pts.length - 1], col);
          if (i % 2 === 0) pushPulse(pts, col);
        }
      }
    } else {
      // 'board': Motherboard PCB with optional IC microchips + octilinear/orthogonal routed traces
      const chips: { x: number; y: number; w: number; h: number }[] = [];
      for (let k = 0; k < icCount; k++) {
        const u = (k + 0.5) / Math.max(1, icCount);
        const cx = snap(width * (0.2 + u * 0.6) + cRng.range(-gridStep * 2, gridStep * 2));
        const cy = snap(height * (0.32 + (k % 2) * 0.36) + cRng.range(-gridStep, gridStep));
        const cw = Math.max(gridStep * 3, minDim * 0.14);
        const ch = Math.max(gridStep * 2.5, minDim * 0.12);
        chips.push({ x: cx, y: cy, w: cw, h: ch });
        drawMicrochip(cx, cy, cw, ch, colors[k % colors.length]);
      }

      const dirs: readonly [number, number][] =
        angleMode === '90deg'
          ? [
              [1, 0],
              [0, 1],
              [-1, 0],
              [0, -1],
            ]
          : [
              [1, 0],
              [1, 1],
              [0, 1],
              [-1, 1],
              [-1, 0],
              [-1, -1],
              [0, -1],
              [1, -1],
            ];
      const dirCount = dirs.length;

      for (let i = 0; i < traces; i++) {
        let x: number;
        let y: number;
        let dirIdx: number;

        // Anchor first ~60% of traces directly to IC microchip pins when chips exist!
        if (chips.length > 0 && i < traces * 0.65) {
          const chip = chips[i % chips.length];
          const side = i % 4;
          const pinFrac = ((Math.floor(i / 4) % 4) - 1.5) * 0.22;
          if (side === 0) {
            x = chip.x + pinFrac * chip.w;
            y = chip.y - chip.h * 0.5;
            dirIdx = angleMode === '90deg' ? 3 : 6;
          } else if (side === 1) {
            x = chip.x + chip.w * 0.5;
            y = chip.y + pinFrac * chip.h;
            dirIdx = 0;
          } else if (side === 2) {
            x = chip.x + pinFrac * chip.w;
            y = chip.y + chip.h * 0.5;
            dirIdx = angleMode === '90deg' ? 1 : 2;
          } else {
            x = chip.x - chip.w * 0.5;
            y = chip.y + pinFrac * chip.h;
            dirIdx = angleMode === '90deg' ? 2 : 4;
          }
        } else {
          x = snap(cRng.range(width * 0.1, width * 0.9));
          y = snap(cRng.range(height * 0.1, height * 0.9));
          dirIdx = cRng.int(0, dirCount - 1);
        }

        const pts: Pt[] = [{ x, y }];
        for (let step = 0; step < bends + 1; step++) {
          const [dx, dy] = dirs[dirIdx];
          const lenSteps = cRng.int(2, 6);
          const nx = clamp(x + dx * lenSteps * gridStep, gridStep, width - gridStep);
          const ny = clamp(y + dy * lenSteps * gridStep, gridStep, height - gridStep);
          if (Math.hypot(nx - x, ny - y) >= gridStep * 0.8) {
            pts.push({ x: nx, y: ny });
            x = nx;
            y = ny;
          }
          const turn = angleMode === '90deg' ? cRng.pick([-1, 1]) : cRng.pick([-2, -1, 1, 2]);
          dirIdx = (dirIdx + turn + dirCount) % dirCount;
        }

        const col = colors[i % colors.length];
        lineNodes.push(
          pathNode(polylinePath(pts), {
            fill: 'none',
            stroke: col,
            'stroke-width': fmt(sw),
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'stroke-opacity': fmt(0.55 + (i % 3) * 0.16),
          }),
        );
        if (i % 2 === 0) pushPulse(pts, col);
        pushVia(pts[0], col);
        pushVia(pts[pts.length - 1], col);
      }

      // Optional SMD passive micro-components (resistors / capacitors) scattered cleanly on grid
      if (showPads) {
        const smdCount = Math.min(10, Math.round(traces * 0.35));
        for (let s = 0; s < smdCount; s++) {
          const sx = snap(cRng.range(width * 0.12, width * 0.88));
          const sy = snap(cRng.range(height * 0.12, height * 0.88));
          const horiz = s % 2 === 0;
          const rw = horiz ? 14 : 7;
          const rh = horiz ? 7 : 14;
          const col = colors[s % colors.length];
          chipNodes.push(
            rectNode(sx - rw * 0.5, sy - rh * 0.5, rw, rh, {
              rx: '1.5',
              fill: col,
              'fill-opacity': '0.16',
              stroke: col,
              'stroke-width': '1.2',
              'stroke-opacity': '0.6',
            }),
          );
        }
      }
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [
        group(fadeEdge ? { mask: `url(#${maskId})` } : undefined, [
          ...(chipNodes.length > 0 ? [layerGroup('base', chipNodes)] : []),
          ...(lineNodes.length > 0 ? [layerGroup('stroke', lineNodes)] : []),
          ...(viaNodes.length > 0 ? [layerGroup('accent', viaNodes)] : []),
        ]),
      ],
      meta: {
        generatorId: 'circuit',
        seed: ctx.seed,
        disableShadow: true,
      },
    };
  },
};
