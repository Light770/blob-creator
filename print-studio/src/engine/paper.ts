import type { Rng } from './prng';
import type { PrintPalette } from './types';

/**
 * Renders tactile archival cotton-rag paper base + subtle deterministic fiber tooth.
 */
export function paintArchivalPaper(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: PrintPalette,
  rng: Rng,
  toothStrength = 0.35,
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, width, height);

  if (toothStrength <= 0.01) {
    ctx.restore();
    return;
  }

  // Subtle rag-paper micro-speckle & soft cotton fibers
  const pRng = rng.fork('paper-tooth');
  const specks = Math.min(18000, Math.round(((width * height) / 1000) * 14 * toothStrength));
  const darkColor = palette.isDarkPaper ? '#ffffff' : '#26221c';
  const lightColor = palette.isDarkPaper ? '#000000' : '#ffffff';

  for (let i = 0; i < specks; i++) {
    const x = pRng.next() * width;
    const y = pRng.next() * height;
    const sz = pRng.range(0.7, 1.8);
    ctx.fillStyle = i % 3 === 0 ? lightColor : darkColor;
    ctx.globalAlpha = pRng.range(0.012, 0.036) * toothStrength;
    ctx.fillRect(x, y, sz, sz);
  }

  // Delicate cotton paper fibers
  const fibers = Math.round(140 * toothStrength);
  ctx.strokeStyle = darkColor;
  ctx.lineWidth = Math.max(0.5, Math.min(width, height) * 0.0006);
  for (let i = 0; i < fibers; i++) {
    const x = pRng.next() * width;
    const y = pRng.next() * height;
    const ang = pRng.next() * Math.PI * 2;
    const len = pRng.range(4, 14) * (Math.min(width, height) / 1000);
    ctx.globalAlpha = pRng.range(0.015, 0.035) * toothStrength;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  ctx.restore();
}

/** Sets ink compositing mode: multiply on light rag paper, screen on dark mezzotint paper. */
export function setInkBlendMode(
  ctx: CanvasRenderingContext2D,
  palette: PrintPalette,
): void {
  ctx.globalCompositeOperation = palette.isDarkPaper ? 'screen' : 'multiply';
}

