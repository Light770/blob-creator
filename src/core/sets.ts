import { exportReactComponent } from './exporters/jsx';
import { clamp, fmt } from './format';
import { createRng } from './prng';
import { getGenerator, renderElement, sanitizeParams } from './registry';
import { group } from './scene';
import type { SvgNode, SvgScene } from './scene';
import type { Palette, PolishOptions, SetCohesion } from './types';

export interface SetRenderRequest {
  generatorId: string;
  seed: string;
  count: number; // 1..20
  cohesion: SetCohesion;
  params?: Record<string, unknown>;
  palette: Palette;
  width?: number;
  height?: number;
  polish?: Partial<PolishOptions>;
  /** Optional per-slot seed overrides so users can reroll single tiles in a set. */
  slotSeeds?: Record<number, string>;
}

export interface SetItem {
  index: number;
  seed: string;
  label: string;
  palette: Palette;
  params: Record<string, unknown>;
  scene: SvgScene;
}

function rotatePaletteAccents(palette: Palette, shift: number): Palette {
  const len = Math.min(palette.colors.length, 4);
  if (len <= 1 || shift % len === 0) return palette;
  const head = palette.colors.slice(0, len);
  const tail = palette.colors.slice(len);
  const rotated = head.map((_, i) => head[(i + shift) % len]);
  return {
    ...palette,
    colors: [...rotated, ...tail],
  };
}

/**
 * Generates 1 to 20 cohesive, deterministically seeded variations of the same
 * element family that visually fit together across cards, grids, or avatars.
 */
export function generateSet(request: SetRenderRequest): SetItem[] {
  const generator = getGenerator(request.generatorId);
  const count = Math.round(clamp(request.count, 1, 20));
  const baseSeed = request.seed.trim() || 'set-01';
  const baseParams = sanitizeParams(generator, request.params);

  const items: SetItem[] = [];

  for (let i = 0; i < count; i++) {
    const defaultSeed =
      i === 0 ? baseSeed : `${baseSeed}-${String(i + 1).padStart(2, '0')}`;
    const itemSeed = request.slotSeeds?.[i]?.trim() || defaultSeed;
    const itemRng = createRng(`${generator.id}::set::${itemSeed}::${i}`);

    let itemPalette = request.palette;
    const itemParams: Record<string, unknown> = { ...baseParams };

    if (i > 0 && request.cohesion !== 'tight') {
      // Balanced & playful modes rotate primary accents cleanly across the palette
      itemPalette = rotatePaletteAccents(request.palette, i);

      const jitterStrength = request.cohesion === 'playful' ? 0.16 : 0.07;
      for (const ctrl of generator.controls) {
        if (ctrl.type !== 'slider') continue;
        // Preserve visual framing/scale & primary line weight so the set stays unified!
        if (
          ctrl.key === 'scale' ||
          ctrl.key === 'strokeWidth' ||
          ctrl.key === 'tileSize' ||
          ctrl.key === 'blur'
        ) {
          continue;
        }
        const curr = Number(itemParams[ctrl.key]);
        if (!Number.isFinite(curr)) continue;
        const span = ctrl.max - ctrl.min;
        const delta = itemRng.range(-span * jitterStrength, span * jitterStrength);
        const snapped =
          Math.round((curr + delta) / ctrl.step) * ctrl.step;
        itemParams[ctrl.key] = clamp(snapped, ctrl.min, ctrl.max);
      }
    }

    const scene = renderElement({
      generatorId: generator.id,
      seed: itemSeed,
      params: itemParams,
      palette: itemPalette,
      width: request.width,
      height: request.height,
      polish: request.polish,
    });

    items.push({
      index: i,
      seed: itemSeed,
      label: `${String(i + 1).padStart(2, '0')}`,
      palette: itemPalette,
      params: itemParams,
      scene,
    });
  }

  return items;
}

/**
 * Combines a set of 1..20 scenes into a single clean vector contact-sheet SvgScene.
 * Because every item carries its own collision-free idPrefix, <defs> merge safely.
 */
export function buildSetContactSheetScene(
  items: readonly SetItem[],
  options: { cols?: number; gap?: number } = {},
): SvgScene {
  if (items.length === 0) {
    throw new Error('Cannot build contact sheet from an empty set');
  }
  const first = items[0].scene;
  const cols =
    options.cols ??
    (items.length <= 2 ? items.length : items.length <= 4 ? 2 : items.length <= 9 ? 3 : items.length <= 16 ? 4 : 5);
  const rows = Math.ceil(items.length / cols);
  const gap = options.gap ?? Math.round(Math.min(first.width, first.height) * 0.08);

  const cellW = first.width;
  const cellH = first.height;
  const totalW = cols * cellW + (cols + 1) * gap;
  const totalH = rows * cellH + (rows + 1) * gap;

  const defs: SvgNode[] = [];
  const nodes: SvgNode[] = [];

  items.forEach((item, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = gap + col * (cellW + gap);
    const y = gap + row * (cellH + gap);
    defs.push(...item.scene.defs);
    nodes.push(
      group(
        { transform: `translate(${fmt(x)} ${fmt(y)})`, 'data-set-index': String(idx + 1) },
        item.scene.nodes,
      ),
    );
  });

  return {
    width: totalW,
    height: totalH,
    idPrefix: `${first.idPrefix}-sheet`,
    defs,
    nodes,
    meta: {
      generatorId: first.meta.generatorId,
      seed: `${first.meta.seed}-set-${items.length}`,
      ownsBackground: true,
      disableShadow: true,
    },
  };
}

/**
 * Exports all 1..20 cohesive set shapes as a single drop-in React/TSX module
 * exporting named components (`Shape01`..`ShapeN`) plus a typed `SHAPE_SET` array.
 */
export function exportSetReactModule(
  items: readonly SetItem[],
  generatorId: string,
): string {
  const prefix = generatorId
    .split(/[-_]+/)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');

  const components = items.map((item) => {
    const name = `${prefix}${item.label}`;
    return exportReactComponent(item.scene, {
      componentName: name,
      typescript: true,
    }).replace(/^import type React from 'react';\n\n/, '');
  });

  const names = items.map((item) => `${prefix}${item.label}`);
  return [
    `import type React from 'react';`,
    ``,
    components.join('\n\n'),
    ``,
    `export const ${prefix.toUpperCase()}_SET = [${names.join(', ')}] as const;`,
  ].join('\n');
}

