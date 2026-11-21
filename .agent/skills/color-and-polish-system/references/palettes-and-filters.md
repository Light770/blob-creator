# Curated Palettes, OKLCH Bands & SVG Polish Filters

## 1. Curated Starter Palettes

```ts
export const CURATED_PALETTES = [
  {
    id: 'saas-indigo',
    name: 'SaaS Indigo',
    theme: 'light',
    background: '#f8fafc',
    colors: ['#4f46e5', '#818cf8', '#06b6d4', '#c7d2fe', '#1e1b4b'],
  },
  {
    id: 'midnight-aurora',
    name: 'Midnight Aurora',
    theme: 'dark',
    background: '#09090b',
    colors: ['#6366f1', '#22d3ee', '#a855f7', '#ec4899', '#1e293b'],
  },
  {
    id: 'editorial-paper',
    name: 'Editorial Paper',
    theme: 'light',
    background: '#f6f3ec',
    colors: ['#1c1917', '#d97706', '#b45309', '#78716c', '#e7e0d2'],
  },
  {
    id: 'swiss-bauhaus',
    name: 'Swiss Bauhaus',
    theme: 'light',
    background: '#f4f1ea',
    colors: ['#e63946', '#1d3557', '#f4a261', '#111827', '#e9c46a'],
  },
  {
    id: 'botanical-sage',
    name: 'Botanical Sage',
    theme: 'light',
    background: '#f3f6f1',
    colors: ['#2d5a27', '#6b9080', '#a4c3b2', '#cce3de', '#1b3a1a'],
  },
  {
    id: 'sunset-coral',
    name: 'Sunset Coral',
    theme: 'both',
    background: '#fff7f5',
    colors: ['#fb7185', '#f97316', '#facc15', '#fda4af', '#9f1239'],
  },
  {
    id: 'obsidian-emerald',
    name: 'Obsidian Emerald',
    theme: 'dark',
    background: '#060d0b',
    colors: ['#10b981', '#34d399', '#0ea5e9', '#064e3b', '#a7f3d0'],
  },
  {
    id: 'soft-lavender',
    name: 'Soft Lavender',
    theme: 'light',
    background: '#faf8ff',
    colors: ['#7c3aed', '#c084fc', '#f472b6', '#e9d5ff', '#3b0764'],
  },
  {
    id: 'minimal-ink',
    name: 'Minimal Ink',
    theme: 'light',
    background: '#ffffff',
    colors: ['#0f172a', '#334155', '#64748b', '#cbd5e1', '#e2e8f0'],
  },
  {
    id: 'slate-dark',
    name: 'Slate Dark',
    theme: 'dark',
    background: '#0f172a',
    colors: ['#e2e8f0', '#94a3b8', '#475569', '#38bdf8', '#1e293b'],
  },
] as const;
```

## 2. OKLCH Safe Aesthetic Bands (For Random Harmonies)

When generating palettes procedurally in OKLCH (`L ∈ [0, 1]`, `C ∈ [0, 0.37]`, `H ∈ [0, 360)`):

- **Light theme background:** `L ∈ [0.96, 0.99]`, `C ∈ [0.004, 0.015]`
- **Dark theme background:** `L ∈ [0.13, 0.19]`, `C ∈ [0.008, 0.025]`
- **Primary accents:** `L ∈ [0.52, 0.72]`, `C ∈ [0.11, 0.21]`
- **Pastel / soft accents:** `L ∈ [0.76, 0.88]`, `C ∈ [0.06, 0.13]`
- **Deep / anchor accents:** `L ∈ [0.28, 0.44]`, `C ∈ [0.06, 0.14]`
- **Rule of thumb:** Avoid pairing two adjacent layers with `|L1 - L2| < 0.08` unless intentionally using translucent blending.

## 3. SVG Polish `<defs>` Recipes

### Fine Film Grain Overlay (Prevents Gradient Banding)
```xml
<filter id="${idPrefix}-grain" x="0%" y="0%" width="100%" height="100%">
  <feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="3" stitchTiles="stitch" seed="${intSeed}" />
  <feColorMatrix type="saturate" values="0" />
</filter>
<!-- Overlay rect at top of scene -->
<rect width="100%" height="100%" filter="url(#${idPrefix}-grain)" opacity="0.05" style="mix-blend-mode: overlay" />
```

### Soft Aurora Blur (Expanded Region — No Clip Seams)
```xml
<filter id="${idPrefix}-glow" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB">
  <feGaussianBlur stdDeviation="80" />
</filter>
```

### Subtle Editorial Drop Shadow
```xml
<filter id="${idPrefix}-shadow" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
  <feDropShadow dx="0" dy="16" stdDeviation="20" flood-color="#0f172a" flood-opacity="0.14" />
</filter>
```

### Radial Soft Edge Fade Mask (For Rings, Grids, Topo Backgrounds)
```xml
<radialGradient id="${idPrefix}-fade-grad" cx="50%" cy="50%" r="50%">
  <stop offset="55%" stop-color="#ffffff" stop-opacity="1" />
  <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
</radialGradient>
<mask id="${idPrefix}-fade-mask">
  <rect width="100%" height="100%" fill="url(#${idPrefix}-fade-grad)" />
</mask>
```

