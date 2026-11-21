import { describe, expect, it } from 'vitest';
import {
  exportCssBackground,
  exportCssClipPath,
  exportReactComponent,
  exportSvg,
  getPaletteById,
  renderElement,
} from '../index';

describe('Multi-Format Exporters', () => {
  const palette = getPaletteById('midnight-aurora');
  const blobScene = renderElement({
    generatorId: 'blob',
    seed: 'export-check-01',
    palette,
    polish: { grain: 0.04, shadow: true, transparentBg: false },
  });

  const maskScene = renderElement({
    generatorId: 'mask',
    seed: 'mask-check-02',
    palette: getPaletteById('sunset-coral'),
  });

  const patternScene = renderElement({
    generatorId: 'pattern',
    seed: 'pat-check-03',
    palette: getPaletteById('minimal-ink'),
  });

  it('exports valid minified and pretty SVG with optional dimensions', () => {
    const min = exportSvg(blobScene, { minify: true, includeDimensions: false });
    expect(min).not.toContain('\n');
    expect(min).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(min).toContain('viewBox="0 0 600 600"');
    expect(min).not.toContain('width="600"');

    const pretty = exportSvg(blobScene, { minify: false, includeDimensions: true });
    expect(pretty).toContain('\n');
    expect(pretty).toContain('width="600" height="600"');
  });

  it('exports valid React TSX components with camelCase SVG props', () => {
    const tsx = exportReactComponent(blobScene, {
      componentName: 'HeroBlob',
      typescript: true,
    });
    expect(tsx).toContain('export function HeroBlob(props: React.SVGProps<SVGSVGElement>)');
    expect(tsx).toContain('{...props}');
    expect(tsx).toContain('colorInterpolationFilters="sRGB"');
    expect(tsx).toContain("style={{ mixBlendMode: 'overlay' }}");
    expect(tsx).not.toMatch(/\b(stroke-width|fill-opacity|stop-color|clip-path|flood-color)=/);
  });

  it('embeds scoped reduced-motion-safe CSS animations in both SVG and React JSX exports', () => {
    const animatedScene = renderElement({
      generatorId: 'burst',
      seed: 'motion-test-01',
      palette,
      polish: {
        grain: 0,
        shadow: false,
        transparentBg: true,
        motion: 'spin',
        motionSpeed: 'medium',
      },
    });

    const svg = exportSvg(animatedScene, { minify: true });
    expect(svg).toContain('<style>@keyframes ');
    expect(svg).toContain('prefers-reduced-motion:reduce');
    expect(svg).toContain(`class="${animatedScene.idPrefix}-anim"`);

    const tsx = exportReactComponent(animatedScene, {
      componentName: 'SpinBurst',
      typescript: true,
    });
    expect(tsx).toContain('<style>{`@keyframes ');
    expect(tsx).toContain(`className="${animatedScene.idPrefix}-anim"`);
  });

  it('exports compact UTF-8 CSS data-URI background declarations', () => {
    const css = exportCssBackground(patternScene);
    expect(css).toContain('background-image: url("data:image/svg+xml,');
    expect(css).toContain('background-repeat: repeat;');
    expect(css).not.toContain('#'); // hex colors percent-encoded as %23
    expect(css).not.toContain('base64');
  });

  it('exports normalized [0..1] objectBoundingBox clip-path for masks and blobs', () => {
    const maskClip = exportCssClipPath(maskScene);
    expect(maskClip.supported).toBe(true);
    expect(maskClip.snippet).toContain('clipPathUnits="objectBoundingBox"');
    expect(maskClip.snippet).toContain(`clip-path: url(#${maskClip.clipPathId});`);

    // Ensure normalized path coordinates stay inside [0, 1]
    const dMatch = maskClip.snippet.match(/<path d="([^"]+)"/);
    expect(dMatch).not.toBeNull();
    const nums = dMatch![1].match(/-?\d+(\.\d+)?/g)!.map(Number);
    for (const num of nums) {
      expect(num).toBeGreaterThanOrEqual(-0.05);
      expect(num).toBeLessThanOrEqual(1.05);
    }

    const blobClip = exportCssClipPath(blobScene);
    expect(blobClip.supported).toBe(true);

    const patClip = exportCssClipPath(patternScene);
    expect(patClip.supported).toBe(false);
  });
});

