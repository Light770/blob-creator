import { adjustOklch } from '../color/oklch';
import { clamp, fmt } from '../format';
import type { Pt } from '../geometry';
import { circleNode, el, group, layerGroup, pathNode, polygonNode, rectNode } from '../scene';
import type { SvgNode } from '../scene';
import type { ElementGenerator } from '../types';

export interface ConstellationParams extends Record<string, unknown> {
  layout: 'network' | 'cluster' | 'orbital' | 'neural' | 'galaxy';
  nodes: number;
  hubCount: number;
  connectDist: number;
  maxConnections: number;
  nodeSize: number;
  nodeShape: 'circle' | 'diamond' | 'ring' | 'star';
  edgeWeight: number;
  edgeStyle: 'solid' | 'dashed' | 'dotted';
  showFacets: boolean;
  showHalos: boolean;
  ambientStars: boolean;
  curvedEdges: boolean;
  fadeEdge: boolean;
}

export const constellationGenerator: ElementGenerator<ConstellationParams> = {
  id: 'constellation',
  name: 'Node Constellations',
  shortName: 'Constellations',
  description:
    'K-nearest-neighbor knowledge graphs, AI neural layers, spiral star-maps, and gravity clusters with translucent mesh facets and luminous hub halos.',
  category: 'tech',
  defaultSize: { width: 1000, height: 660 },
  defaultContext: 'hero',
  defaultTransparentBg: true,
  supportsTileable: true,
  defaults: {
    layout: 'network',
    nodes: 28,
    hubCount: 3,
    connectDist: 0.28,
    maxConnections: 4,
    nodeSize: 1.0,
    nodeShape: 'circle',
    edgeWeight: 1.4,
    edgeStyle: 'solid',
    showFacets: true,
    showHalos: true,
    ambientStars: true,
    curvedEdges: false,
    fadeEdge: true,
  },
  controls: [
    {
      key: 'layout',
      label: 'Graph Topology',
      type: 'select',
      options: [
        { value: 'network', label: 'Mesh Network' },
        { value: 'cluster', label: 'Gravity Clusters' },
        { value: 'neural', label: 'Neural Layers' },
        { value: 'orbital', label: 'Orbital Star Map' },
        { value: 'galaxy', label: 'Spiral Galaxy' },
      ],
      group: 'shape',
    },
    {
      key: 'nodes',
      label: 'Node Count',
      type: 'slider',
      min: 12,
      max: 56,
      step: 2,
      group: 'shape',
    },
    {
      key: 'hubCount',
      label: 'Cluster Hubs',
      type: 'slider',
      min: 1,
      max: 6,
      step: 1,
      group: 'shape',
      when: (p) => p.layout === 'cluster',
    },
    {
      key: 'connectDist',
      label: 'Link Reach',
      type: 'slider',
      min: 0.16,
      max: 0.44,
      step: 0.02,
      group: 'shape',
      when: (p) => p.layout !== 'neural',
    },
    {
      key: 'maxConnections',
      label: 'Links Per Node',
      type: 'slider',
      min: 2,
      max: 7,
      step: 1,
      group: 'shape',
      when: (p) => p.layout !== 'neural',
    },
    {
      key: 'nodeShape',
      label: 'Node Marker',
      type: 'select',
      options: [
        { value: 'circle', label: 'Solid Disc' },
        { value: 'ring', label: 'Hollow Ring' },
        { value: 'diamond', label: 'CAD Diamond' },
        { value: 'star', label: 'Celestial Star' },
      ],
      group: 'style',
    },
    {
      key: 'nodeSize',
      label: 'Node Scale',
      type: 'slider',
      min: 0.6,
      max: 1.6,
      step: 0.1,
      group: 'style',
    },
    {
      key: 'edgeStyle',
      label: 'Link Line Style',
      type: 'select',
      options: [
        { value: 'solid', label: 'Solid Line' },
        { value: 'dashed', label: 'Dashed Flow' },
        { value: 'dotted', label: 'Dotted Signal' },
      ],
      group: 'style',
    },
    {
      key: 'edgeWeight',
      label: 'Edge Weight',
      type: 'slider',
      min: 0.8,
      max: 3.0,
      step: 0.2,
      unit: 'px',
      group: 'style',
    },
    { key: 'showFacets', label: 'Mesh Facets', type: 'toggle', group: 'style' },
    { key: 'showHalos', label: 'Hub Halos', type: 'toggle', group: 'style' },
    { key: 'ambientStars', label: 'Ambient Starfield', type: 'toggle', group: 'style' },
    { key: 'curvedEdges', label: 'Curved Arcs', type: 'toggle', group: 'style' },
    { key: 'fadeEdge', label: 'Soft Vignette', type: 'toggle', group: 'layout' },
  ],
  presets: [
    {
      id: 'const-aurora-mesh',
      name: 'Aurora Mesh',
      theme: 'dark',
      seed: 'synapse-07',
      paletteId: 'midnight-aurora',
      params: {
        layout: 'network',
        nodes: 32,
        connectDist: 0.3,
        maxConnections: 4,
        nodeSize: 1.0,
        nodeShape: 'circle',
        edgeWeight: 1.4,
        showFacets: true,
        showHalos: true,
        ambientStars: true,
        curvedEdges: false,
        fadeEdge: true,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'const-saas-clusters',
      name: 'Neural Fabric',
      theme: 'dark',
      seed: 'graph-hub-12',
      paletteId: 'cyber-mint',
      params: {
        layout: 'neural',
        nodes: 28,
        nodeSize: 1.1,
        nodeShape: 'ring',
        edgeWeight: 1.3,
        showFacets: false,
        showHalos: true,
        ambientStars: false,
        curvedEdges: true,
        fadeEdge: true,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'const-cyber-orbit',
      name: 'Spiral Galaxy',
      theme: 'dark',
      seed: 'celestial-33',
      paletteId: 'midnight-aurora',
      params: {
        layout: 'galaxy',
        nodes: 38,
        connectDist: 0.26,
        maxConnections: 3,
        nodeSize: 1.0,
        nodeShape: 'star',
        edgeWeight: 1.1,
        showFacets: true,
        showHalos: true,
        ambientStars: true,
        curvedEdges: true,
        fadeEdge: true,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'const-minimal-web',
      name: 'Editorial Lattice',
      theme: 'light',
      seed: 'lattice-04',
      paletteId: 'minimal-ink',
      params: {
        layout: 'cluster',
        nodes: 26,
        hubCount: 3,
        connectDist: 0.3,
        maxConnections: 4,
        nodeSize: 0.9,
        nodeShape: 'diamond',
        edgeWeight: 1.2,
        edgeStyle: 'dashed',
        showFacets: true,
        showHalos: false,
        ambientStars: false,
        curvedEdges: false,
        fadeEdge: false,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
    {
      id: 'const-coral-arcs',
      name: 'Orbital Star Map',
      theme: 'both',
      seed: 'arc-net-19',
      paletteId: 'sunset-coral',
      params: {
        layout: 'orbital',
        nodes: 26,
        connectDist: 0.3,
        maxConnections: 4,
        nodeSize: 1.15,
        nodeShape: 'circle',
        edgeWeight: 1.4,
        showFacets: false,
        showHalos: true,
        ambientStars: true,
        curvedEdges: true,
        fadeEdge: true,
      },
      polish: { grain: 0, shadow: false, transparentBg: true },
    },
  ],
  generate(ctx) {
    const { width, height, idPrefix, palette, rng } = ctx;
    const layout = ctx.params.layout;
    const count = Math.round(clamp(ctx.params.nodes, 12, 56));
    const hubCountParam = Math.round(clamp(ctx.params.hubCount, 1, 6));
    const connectDist = clamp(ctx.params.connectDist, 0.16, 0.44);
    const maxConn = Math.round(clamp(ctx.params.maxConnections, 2, 7));
    const nodeScale = clamp(ctx.params.nodeSize, 0.6, 1.6);
    const nodeShape = ctx.params.nodeShape;
    const edgeSw = clamp(ctx.params.edgeWeight, 0.8, 3.0);
    const edgeStyle = ctx.params.edgeStyle;
    const showFacets = Boolean(ctx.params.showFacets);
    const showHalos = Boolean(ctx.params.showHalos);
    const ambientStars = Boolean(ctx.params.ambientStars);
    const curvedEdges = Boolean(ctx.params.curvedEdges);
    const fadeEdge = Boolean(ctx.params.fadeEdge) && !ctx.tileable;
    const tileable = Boolean(ctx.tileable);

    const nRng = rng.fork('constellation');
    const minDim = Math.min(width, height);
    const padX = tileable ? 0 : Math.max(minDim * 0.09, 28);
    const padY = tileable ? 0 : Math.max(minDim * 0.09, 28);
    const minGap = minDim * 0.068;

    const torusDelta = (a: Pt, b: Pt): { dx: number; dy: number; d: number } => {
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      if (tileable) {
        if (dx > width * 0.5) dx -= width;
        else if (dx < -width * 0.5) dx += width;
        if (dy > height * 0.5) dy -= height;
        else if (dy < -height * 0.5) dy += height;
      }
      return { dx, dy, d: Math.hypot(dx, dy) };
    };

    interface StarNode extends Pt {
      weight: number;
      colorIdx: number;
      layer?: number;
    }

    const pts: StarNode[] = [];

    if (layout === 'neural') {
      const layerCount = count >= 34 ? 5 : 4;
      const perLayerBase = Math.max(3, Math.round(count / layerCount));
      for (let l = 0; l < layerCount; l++) {
        const u = l / (layerCount - 1);
        const lx = padX + u * (width - padX * 2);
        const isEdgeLayer = l === 0 || l === layerCount - 1;
        const nInLayer = Math.max(
          2,
          isEdgeLayer ? Math.max(3, Math.round(perLayerBase * 0.72)) : perLayerBase,
        );
        const spanY = (height - padY * 2) * (isEdgeLayer ? 0.68 : 0.92);
        const startY = (height - spanY) * 0.5;
        for (let i = 0; i < nInLayer; i++) {
          const v = nInLayer === 1 ? 0.5 : i / (nInLayer - 1);
          pts.push({
            x: lx + nRng.range(-width * 0.015, width * 0.015),
            y: startY + v * spanY + nRng.range(-height * 0.018, height * 0.018),
            weight: isEdgeLayer || i === Math.floor(nInLayer / 2) ? 1.3 : nRng.range(0.75, 1.1),
            colorIdx: l % 3,
            layer: l,
          });
        }
      }
    } else if (layout === 'galaxy') {
      const cx = width * 0.5;
      const cy = height * 0.5;
      pts.push({ x: cx, y: cy, weight: 1.65, colorIdx: 0 });
      const arms = 3;
      const maxR = minDim * 0.44;
      const baseAngle = nRng.range(0, Math.PI * 2);
      for (let i = 1; i < count; i++) {
        const arm = i % arms;
        const t = i / count;
        const r = Math.sqrt(t) * maxR;
        const theta =
          baseAngle +
          (arm / arms) * Math.PI * 2 +
          t * Math.PI * 2.4 +
          nRng.range(-0.28, 0.28);
        pts.push({
          x: clamp(cx + Math.cos(theta) * r * (width / minDim) * 0.78, padX, width - padX),
          y: clamp(cy + Math.sin(theta) * r * (height / minDim) * 0.85, padY, height - padY),
          weight: t < 0.22 ? 1.25 : nRng.range(0.6, 1.1),
          colorIdx: arm % 3,
        });
      }
    } else if (layout === 'orbital') {
      const cx = width * 0.5;
      const cy = height * 0.5;
      pts.push({ x: cx, y: cy, weight: 1.6, colorIdx: 0 });
      const rings = 3;
      const maxR = minDim * 0.42;
      for (let i = 1; i < count; i++) {
        const ringIdx = (i - 1) % rings;
        const rBase = ((ringIdx + 1) / rings) * maxR;
        const r = rBase * nRng.range(0.88, 1.08);
        const angle = (i / count) * Math.PI * 2 * rings + nRng.range(-0.28, 0.28);
        pts.push({
          x: clamp(cx + Math.cos(angle) * r, padX, width - padX),
          y: clamp(cy + Math.sin(angle) * r, padY, height - padY),
          weight: ringIdx === 0 ? 1.2 : nRng.range(0.65, 1.08),
          colorIdx: i % 3,
        });
      }
    } else if (layout === 'cluster') {
      const hubCount = hubCountParam;
      const hubs: Pt[] = [];
      for (let h = 0; h < hubCount; h++) {
        const t = (h + 0.5) / hubCount;
        hubs.push({
          x: padX + t * (width - padX * 2) + nRng.range(-minDim * 0.08, minDim * 0.08),
          y: height * (0.35 + (h % 2) * 0.3) + nRng.range(-minDim * 0.1, minDim * 0.1),
        });
      }
      hubs.forEach((hub, h) => {
        pts.push({ x: hub.x, y: hub.y, weight: 1.55, colorIdx: h % 3 });
      });
      let attempts = 0;
      while (pts.length < count && attempts < count * 22) {
        attempts += 1;
        const hub = hubs[pts.length % hubCount];
        const angle = nRng.range(0, Math.PI * 2);
        const dist = nRng.range(minDim * 0.06, minDim * 0.28);
        const x = clamp(hub.x + Math.cos(angle) * dist, padX, width - padX);
        const y = clamp(hub.y + Math.sin(angle) * dist, padY, height - padY);
        if (pts.every((p) => Math.hypot(p.x - x, p.y - y) >= minGap * 0.72)) {
          pts.push({
            x,
            y,
            weight: nRng.range(0.6, 1.15),
            colorIdx: pts.length % 3,
          });
        }
      }
    } else {
      let attempts = 0;
      while (pts.length < count && attempts < count * 28) {
        attempts += 1;
        const x = nRng.range(padX, width - padX);
        const y = nRng.range(padY, height - padY);
        if (pts.every((p) => torusDelta(p, { x, y }).d >= minGap)) {
          pts.push({
            x,
            y,
            weight: pts.length < 4 ? 1.45 : nRng.range(0.6, 1.15),
            colorIdx: pts.length % 3,
          });
        }
      }
    }

    const c0 = palette.colors[0] ?? '#6366f1';
    const c1 = palette.colors[1] ?? adjustOklch(c0, { l: 0.14, h: 32 });
    const c2 = palette.colors[2] ?? adjustOklch(c1, { h: -40 });
    const colors = [c0, c1, c2];

    const defs: SvgNode[] = [];
    const maskId = `${idPrefix}-const-fade`;
    if (fadeEdge) {
      const gradId = `${idPrefix}-const-grad`;
      defs.push(
        el('radialGradient', { id: gradId, cx: '50%', cy: '50%', r: '54%' }, [
          el('stop', { offset: '55%', 'stop-color': '#ffffff', 'stop-opacity': '1' }),
          el('stop', { offset: '100%', 'stop-color': '#ffffff', 'stop-opacity': '0' }),
        ]),
        el('mask', { id: maskId }, [
          rectNode('0', '0', '100%', '100%', { fill: `url(#${gradId})` }),
        ]),
      );
    }

    // Soft radial hub halo gradients (zero filter overhead)
    const haloGradIds = colors.map((col, idx) => {
      const gid = `${idPrefix}-hub-g-${idx}`;
      if (showHalos) {
        defs.push(
          el('radialGradient', { id: gid, cx: '50%', cy: '50%', r: '50%' }, [
            el('stop', { offset: '0%', 'stop-color': col, 'stop-opacity': '0.42' }),
            el('stop', { offset: '55%', 'stop-color': col, 'stop-opacity': '0.12' }),
            el('stop', { offset: '100%', 'stop-color': col, 'stop-opacity': '0' }),
          ]),
        );
      }
      return gid;
    });

    const bgStarNodes: SvgNode[] = [];
    if (ambientStars) {
      const starCount = Math.min(48, Math.round(count * 1.3));
      for (let s = 0; s < starCount; s++) {
        bgStarNodes.push(
          circleNode(
            nRng.range(12, width - 12),
            nRng.range(12, height - 12),
            nRng.range(0.8, 1.9),
            {
              fill: colors[s % colors.length],
              'fill-opacity': fmt(nRng.range(0.14, 0.36)),
            },
          ),
        );
      }
    }

    // Build clean k-nearest-neighbor edge set (prevents tangled spiderwebs!)
    const maxDist = minDim * connectDist * 1.48;
    const edgeSet = new Set<string>();
    const edges: [number, number, number][] = [];
    const adj: Set<number>[] = pts.map(() => new Set<number>());

    const addEdge = (i: number, j: number, dist: number) => {
      const a = Math.min(i, j);
      const b = Math.max(i, j);
      const key = `${a}:${b}`;
      if (edgeSet.has(key)) return;
      edgeSet.add(key);
      edges.push([a, b, dist]);
      adj[a].add(b);
      adj[b].add(a);
    };

    if (layout === 'neural') {
      for (let i = 0; i < pts.length; i++) {
        const li = pts[i].layer ?? 0;
        const nextLayer = pts
          .map((p, idx) => ({ idx, p, d: Math.hypot(p.x - pts[i].x, p.y - pts[i].y) }))
          .filter((o) => (o.p.layer ?? -1) === li + 1)
          .sort((a, b) => a.d - b.d);
        const k = Math.min(nextLayer.length, 3);
        for (let m = 0; m < k; m++) {
          addEdge(i, nextLayer[m].idx, nextLayer[m].d);
        }
      }
    } else {
      for (let i = 0; i < pts.length; i++) {
        const neighbors: { j: number; d: number }[] = [];
        for (let j = 0; j < pts.length; j++) {
          if (i === j) continue;
          const d = torusDelta(pts[i], pts[j]).d;
          if (d <= maxDist) neighbors.push({ j, d });
        }
        neighbors.sort((a, b) => a.d - b.d);
        // Always connect at least the closest neighbor so no node floats disconnected
        if (neighbors.length === 0 && pts.length > 1) {
          let bestJ = i === 0 ? 1 : 0;
          let bestD = Infinity;
          for (let j = 0; j < pts.length; j++) {
            if (i === j) continue;
            const d = torusDelta(pts[i], pts[j]).d;
            if (d < bestD) {
              bestD = d;
              bestJ = j;
            }
          }
          addEdge(i, bestJ, bestD);
        } else {
          for (let m = 0; m < Math.min(maxConn, neighbors.length); m++) {
            addEdge(i, neighbors[m].j, neighbors[m].d);
          }
        }
      }
    }

    const facetNodes: SvgNode[] = [];
    if (showFacets && layout !== 'neural') {
      const seenTri = new Set<string>();
      for (let i = 0; i < pts.length; i++) {
        const ni = [...adj[i]];
        for (let a = 0; a < ni.length; a++) {
          const j = ni[a];
          if (j <= i) continue;
          for (let b = a + 1; b < ni.length; b++) {
            const k = ni[b];
            if (k <= j || !adj[j].has(k)) continue;
            const triKey = `${i}:${j}:${k}`;
            if (seenTri.has(triKey)) continue;
            seenTri.add(triKey);
            if ((i + j + k) % 2 !== 0) continue; // keep ~50% of triangles filled for airy rhythm
            const dIJ = torusDelta(pts[i], pts[j]);
            const dIK = torusDelta(pts[i], pts[k]);
            const pJ = { x: pts[i].x + dIJ.dx, y: pts[i].y + dIJ.dy };
            const pK = { x: pts[i].x + dIK.dx, y: pts[i].y + dIK.dy };
            facetNodes.push(
              polygonNode([pts[i], pJ, pK], {
                fill: colors[(i + j) % colors.length],
                'fill-opacity': palette.theme === 'dark' ? '0.075' : '0.06',
              }),
            );
          }
        }
      }
    }

    const edgeNodes: SvgNode[] = [];
    const nodeEls: SvgNode[] = [];

    // Subtle orbital guide rings & compass crosshair in orbital mode
    if (layout === 'orbital') {
      const maxR = minDim * 0.42;
      for (let rIdx = 1; rIdx <= 3; rIdx++) {
        edgeNodes.push(
          circleNode(width * 0.5, height * 0.5, (rIdx / 3) * maxR, {
            fill: 'none',
            stroke: c1,
            'stroke-width': '1',
            'stroke-opacity': '0.18',
            'stroke-dasharray': '4 6',
          }),
        );
      }
    }

    const dashAttr =
      edgeStyle === 'dashed'
        ? '6 5'
        : edgeStyle === 'dotted'
          ? `1.5 ${fmt(edgeSw * 2.4)}`
          : undefined;

    for (const [i, j, d] of edges) {
      const a = pts[i];
      const b = pts[j];
      const delta = torusDelta(a, b);
      const wrapped =
        tileable &&
        (Math.abs(delta.dx - (b.x - a.x)) > 1e-3 || Math.abs(delta.dy - (b.y - a.y)) > 1e-3);
      const proximity = clamp(1 - d / (maxDist * 1.15), 0.1, 1);
      const isStrong = a.weight >= 1.25 && b.weight >= 1.25;
      const opacity = clamp(0.16 + proximity * 0.56 + (isStrong ? 0.14 : 0), 0.14, 0.86);
      const col = colors[(a.colorIdx + b.colorIdx) % colors.length];
      const edgeSwFinal = fmt(edgeSw * (0.62 + proximity * 0.52));

      const emitSeg = (p1: Pt, p2: Pt) => {
        if (curvedEdges) {
          const mx = (p1.x + p2.x) * 0.5;
          const my = (p1.y + p2.y) * 0.5;
          const bend = layout === 'neural' ? 0.08 : 0.16;
          const nx = -(p2.y - p1.y) * bend * ((i + j) % 2 === 0 ? 1 : -1);
          const ny = (p2.x - p1.x) * bend * ((i + j) % 2 === 0 ? 1 : -1);
          edgeNodes.push(
            pathNode(
              `M ${fmt(p1.x)} ${fmt(p1.y)} Q ${fmt(mx + nx)} ${fmt(my + ny)} ${fmt(p2.x)} ${fmt(p2.y)}`,
              {
                fill: 'none',
                stroke: col,
                'stroke-width': edgeSwFinal,
                'stroke-opacity': fmt(opacity),
                'stroke-dasharray': dashAttr,
                'stroke-linecap': edgeStyle === 'dotted' ? 'round' : undefined,
              },
            ),
          );
        } else {
          edgeNodes.push(
            el('line', {
              x1: fmt(p1.x),
              y1: fmt(p1.y),
              x2: fmt(p2.x),
              y2: fmt(p2.y),
              stroke: col,
              'stroke-width': edgeSwFinal,
              'stroke-opacity': fmt(opacity),
              'stroke-dasharray': dashAttr,
              'stroke-linecap': edgeStyle === 'dotted' ? 'round' : undefined,
            }),
          );
        }
      };

      if (wrapped) {
        emitSeg(a, { x: a.x + delta.dx, y: a.y + delta.dy });
        emitSeg({ x: b.x - delta.dx, y: b.y - delta.dy }, b);
      } else {
        emitSeg(a, b);
      }
    }

    // Nodes & luminous radial hub halos
    const baseR = (minDim / 118) * nodeScale;
    const ringFill = palette.theme === 'dark' ? '#09090b' : '#ffffff';
    const emitNodeAt = (pt: StarNode, px: number, py: number) => {
      const r = baseR * pt.weight;
      const cIdx = pt.colorIdx % colors.length;
      const col = colors[cIdx];
      if (showHalos && pt.weight >= 1.15) {
        nodeEls.push(
          circleNode(px, py, r * 3.8, {
            fill: `url(#${haloGradIds[cIdx]})`,
          }),
          circleNode(px, py, r * 1.7, {
            fill: 'none',
            stroke: col,
            'stroke-width': '1.1',
            'stroke-opacity': '0.45',
          }),
        );
      }
      if (nodeShape === 'diamond') {
        const d = r * 1.35;
        nodeEls.push(
          pathNode(
            `M ${fmt(px)} ${fmt(py - d)} L ${fmt(px + d)} ${fmt(py)} L ${fmt(px)} ${fmt(py + d)} L ${fmt(px - d)} ${fmt(py)} Z`,
            { fill: col },
          ),
        );
      } else if (nodeShape === 'star') {
        const outer = r * 1.75;
        const inner = r * 0.42;
        nodeEls.push(
          pathNode(
            `M ${fmt(px)} ${fmt(py - outer)} L ${fmt(px + inner)} ${fmt(py - inner)} L ${fmt(px + outer)} ${fmt(py)} L ${fmt(px + inner)} ${fmt(py + inner)} L ${fmt(px)} ${fmt(py + outer)} L ${fmt(px - inner)} ${fmt(py + inner)} L ${fmt(px - outer)} ${fmt(py)} L ${fmt(px - inner)} ${fmt(py - inner)} Z`,
            { fill: col },
          ),
        );
      } else if (nodeShape === 'ring') {
        nodeEls.push(
          circleNode(px, py, r * 1.1, {
            fill: ringFill,
            stroke: col,
            'stroke-width': fmt(Math.max(1.4, edgeSw)),
          }),
        );
      } else {
        nodeEls.push(circleNode(px, py, r, { fill: col }));
      }
    };

    for (const pt of pts) {
      emitNodeAt(pt, pt.x, pt.y);
      if (tileable) {
        const reach = baseR * pt.weight * 4;
        const oxs = [0];
        const oys = [0];
        if (pt.x < reach) oxs.push(width);
        if (pt.x > width - reach) oxs.push(-width);
        if (pt.y < reach) oys.push(height);
        if (pt.y > height - reach) oys.push(-height);
        for (const ox of oxs) {
          for (const oy of oys) {
            if (ox === 0 && oy === 0) continue;
            emitNodeAt(pt, pt.x + ox, pt.y + oy);
          }
        }
      }
    }

    const innerLayers: SvgNode[] = [
      ...(bgStarNodes.length > 0 ? [layerGroup('detail', bgStarNodes)] : []),
      ...(facetNodes.length > 0 ? [layerGroup('base', facetNodes)] : []),
      layerGroup('stroke', edgeNodes),
      layerGroup('accent', nodeEls),
    ];

    let rootGroup: SvgNode;
    if (tileable) {
      const clipId = `${idPrefix}-const-tile-clip`;
      defs.push(el('clipPath', { id: clipId }, [rectNode(0, 0, width, height)]));
      rootGroup = group({ 'clip-path': `url(#${clipId})` }, innerLayers);
    } else {
      rootGroup = group(fadeEdge ? { mask: `url(#${maskId})` } : undefined, innerLayers);
    }

    return {
      width,
      height,
      idPrefix,
      defs,
      nodes: [rootGroup],
      meta: {
        generatorId: 'constellation',
        seed: ctx.seed,
        disableShadow: true,
        ...(tileable ? { tileUnit: { width, height } } : {}),
      },
    };
  },
};
