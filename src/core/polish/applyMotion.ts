import { group } from '../scene';
import type { SvgNode, SvgScene } from '../scene';
import type { MotionPreset, MotionSpeed } from '../types';

const DURATION_SECONDS: Record<MotionSpeed, Record<Exclude<MotionPreset, 'none'>, string>> = {
  slow: { float: '9s', breathe: '8s', spin: '28s', drift: '14s' },
  medium: { float: '5.5s', breathe: '5s', spin: '16s', drift: '8.5s' },
  brisk: { float: '3.2s', breathe: '3s', spin: '9s', drift: '5s' },
};

function buildKeyframes(name: string, preset: Exclude<MotionPreset, 'none'>): string {
  switch (preset) {
    case 'float':
      return `@keyframes ${name}{0%,100%{transform:translateY(0px)}50%{transform:translateY(-14px)}}`;
    case 'breathe':
      return `@keyframes ${name}{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}`;
    case 'spin':
      return `@keyframes ${name}{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`;
    case 'drift':
      return `@keyframes ${name}{0%,100%{transform:translate(0px,0px) scale(1)}33%{transform:translate(10px,-8px) scale(1.03)}66%{transform:translate(-8px,6px) scale(0.98)}}`;
  }
}

/**
 * Pure declarative SVG motion pass using scoped CSS @keyframes inside <defs><style>.
 * Automatically honors @media (prefers-reduced-motion: reduce) in every exported SVG.
 */
export function applyMotion(
  scene: SvgScene,
  preset: MotionPreset,
  speed: MotionSpeed,
): SvgScene {
  if (preset === 'none') return scene;

  const animClass = `${scene.idPrefix}-anim`;
  const keyframeName = `${scene.idPrefix}-kf`;
  const duration = DURATION_SECONDS[speed][preset];
  const easing = preset === 'spin' ? 'linear' : 'ease-in-out';

  const css = [
    buildKeyframes(keyframeName, preset),
    `.${animClass}{transform-box:fill-box;transform-origin:center;animation:${keyframeName} ${duration} ${easing} infinite;}`,
    `@media (prefers-reduced-motion:reduce){.${animClass}{animation:none;}}`,
  ].join('');

  const styleNode: SvgNode = { tag: 'style', text: css };

  return {
    ...scene,
    defs: [...scene.defs, styleNode],
    nodes: [group({ class: animClass }, scene.nodes)],
  };
}

