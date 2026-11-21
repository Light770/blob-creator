import { clamp, fmt } from '../format';
import { hashSeed } from '../prng';
import { el, group, rectNode } from '../scene';
import type { SvgNode, SvgScene } from '../scene';
import type { Palette, PolishOptions } from '../types';
import { applyMotion } from './applyMotion';

/**
 * Pure, immutable polish pass applied on top of a generator's SvgScene:
 * - Optional declarative CSS motion (<style> @keyframes, reduced-motion safe)
 * - Optional solid background rectangle (unless transparentBg or generator owns it)
 * - Optional subtle drop shadow for standalone elements
 * - Optional deterministic film grain overlay (<feTurbulence>) that respects
 *   transparency via SourceAlpha compositing when transparentBg is enabled
 */
export function applyPolish(
  scene: SvgScene,
  polish: PolishOptions,
  palette: Palette,
): SvgScene {
  // Apply motion around artwork BEFORE adding static canvas background
  const animated =
    polish.motion && polish.motion !== 'none'
      ? applyMotion(scene, polish.motion, polish.motionSpeed ?? 'slow')
      : scene;

  const defs: SvgNode[] = [...animated.defs];
  let nodes: SvgNode[] = [...animated.nodes];

  const grainOpacity = clamp(polish.grain, 0, 0.09);
  const shouldRenderBg =
    !polish.transparentBg &&
    !animated.meta.ownsBackground &&
    palette.background !== 'transparent';

  if (grainOpacity > 0.001 && !shouldRenderBg) {
    const grainAlphaId = `${animated.idPrefix}-grain-alpha`;
    const turbSeed =
      (hashSeed(`${animated.meta.generatorId}:${animated.meta.seed}:grain`) %
        997) +
      1;
    defs.push(
      el(
        'filter',
        {
          id: grainAlphaId,
          x: '-15%',
          y: '-15%',
          width: '130%',
          height: '130%',
          'color-interpolation-filters': 'sRGB',
        },
        [
          el('feTurbulence', {
            type: 'fractalNoise',
            baseFrequency: '0.78',
            numOctaves: '3',
            stitchTiles: 'stitch',
            seed: String(turbSeed),
            result: 'noise',
          }),
          el('feColorMatrix', {
            in: 'noise',
            type: 'matrix',
            values: `0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 ${fmt(grainOpacity * 2.4, 3)} 0`,
            result: 'softNoise',
          }),
          el('feComposite', {
            in: 'softNoise',
            in2: 'SourceAlpha',
            operator: 'in',
            result: 'clippedNoise',
          }),
          el('feBlend', {
            in: 'SourceGraphic',
            in2: 'clippedNoise',
            mode: 'overlay',
          }),
        ],
      ),
    );
    nodes = [group({ filter: `url(#${grainAlphaId})` }, nodes)];
  }

  const allowShadow = polish.shadow && !animated.meta.disableShadow;
  if (allowShadow) {
    const shadowId = `${animated.idPrefix}-shadow`;
    const isDark = palette.theme === 'dark';
    defs.push(
      el(
        'filter',
        {
          id: shadowId,
          x: '-35%',
          y: '-35%',
          width: '170%',
          height: '170%',
          'color-interpolation-filters': 'sRGB',
        },
        [
          el('feDropShadow', {
            dx: '0',
            dy: '14',
            stdDeviation: '16',
            'flood-color': isDark ? '#000000' : '#0f172a',
            'flood-opacity': isDark ? '0.45' : '0.15',
          }),
        ],
      ),
    );
    nodes = [group({ filter: `url(#${shadowId})` }, nodes)];
  }

  if (shouldRenderBg) {
    nodes = [
      rectNode('0', '0', '100%', '100%', { fill: palette.background }),
      ...nodes,
    ];
  }

  if (grainOpacity > 0.001 && shouldRenderBg) {
    const grainId = `${animated.idPrefix}-grain`;
    const turbSeed =
      (hashSeed(`${animated.meta.generatorId}:${animated.meta.seed}:grain`) %
        997) +
      1;
    defs.push(
      el(
        'filter',
        {
          id: grainId,
          x: '0%',
          y: '0%',
          width: '100%',
          height: '100%',
        },
        [
          el('feTurbulence', {
            type: 'fractalNoise',
            baseFrequency: '0.78',
            numOctaves: '3',
            stitchTiles: 'stitch',
            seed: String(turbSeed),
          }),
          el('feColorMatrix', {
            type: 'saturate',
            values: '0',
          }),
        ],
      ),
    );
    nodes.push(
      rectNode('0', '0', '100%', '100%', {
        filter: `url(#${grainId})`,
        opacity: fmt(grainOpacity, 3),
        style: 'mix-blend-mode: overlay',
        'pointer-events': 'none',
      }),
    );
  }

  return {
    ...animated,
    defs,
    nodes,
  };
}
