# Multi-Format Exporter Specifications

## 1. SVG → JSX Attribute Map

Convert standard hyphenated SVG attributes before emitting React/TSX components:

| SVG Attribute | JSX Prop |
| :--- | :--- |
| `stroke-width` | `strokeWidth` |
| `stroke-linecap` | `strokeLinecap` |
| `stroke-linejoin` | `strokeLinejoin` |
| `stroke-dasharray` | `strokeDasharray` |
| `stroke-dashoffset` | `strokeDashoffset` |
| `stroke-opacity` | `strokeOpacity` |
| `fill-opacity` | `fillOpacity` |
| `fill-rule` | `fillRule` |
| `clip-path` | `clipPath` |
| `clip-rule` | `clipRule` |
| `stop-color` | `stopColor` |
| `stop-opacity` | `stopOpacity` |
| `flood-color` | `floodColor` |
| `flood-opacity` | `floodOpacity` |
| `color-interpolation-filters` | `colorInterpolationFilters` |
| `gradient-units` / `gradientUnits` | `gradientUnits` |
| `pattern-units` / `patternUnits` | `patternUnits` |
| `clip-path-units` / `clipPathUnits` | `clipPathUnits` |
| `class` | `className` |

Inline `style="mix-blend-mode: overlay"` must convert to `style={{ mixBlendMode: 'overlay' }}`.

## 2. Minimal CSS Data-URI Encoding (Beats Base64 by ~30%)

Do NOT base64-encode clean SVGs for CSS `background-image`. Use minimal UTF-8 percent-encoding:

```ts
export function svgToCssDataUri(svg: string): string {
  const compact = svg
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();

  const encoded = compact
    .replace(/%/g, '%25')
    .replace(/#/g, '%23')
    .replace(/"/g, "'")
    .replace(/</g, '%3C')
    .replace(/>/g, '%3E');

  return `background-image: url("data:image/svg+xml,${encoded}");`;
}
```

*Note:* Double quotes are switched to single quotes inside the SVG string so the outer CSS `url("...")` requires no escaped quotes.

## 3. Responsive `objectBoundingBox` Clip-Path Conversion

CSS `clip-path: path(...)` uses fixed pixels and does not scale smoothly with responsive containers. For responsive web masks (blobs, squircles, scalloped badges):
- Normalize every path coordinate `(x, y)` by `(x / width, y / height)` into `[0, 1]` with `4` decimal places (`fmt(x / width, 4)`).
- Wrap in:
  ```html
  <svg width="0" height="0" aria-hidden="true">
    <defs>
      <clipPath id="${idPrefix}-clip" clipPathUnits="objectBoundingBox">
        <path d="M 0.5 0.08 C ..." />
      </clipPath>
    </defs>
  </svg>
  ```
- Apply to any HTML element via:
  ```css
  .masked-element {
    clip-path: url(#${idPrefix}-clip);
  }
  ```

## 4. Minification Checklist
- Omit `<defs>` block entirely if `scene.defs.length === 0`.
- Collapse empty tags into self-closing syntax (`<circle ... />`).
- Keep `viewBox` always present; omit `width` and `height` when exporting responsive fluid SVGs.

