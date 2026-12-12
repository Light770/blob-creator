import type { Palette } from '../types';

export const CURATED_PALETTES: readonly Palette[] = [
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
    colors: ['#10b981', '#34d399', '#0ea5e9', '#065f46', '#a7f3d0'],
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
    colors: ['#e2e8f0', '#94a3b8', '#38bdf8', '#475569', '#1e293b'],
  },
  {
    id: 'warm-terracotta',
    name: 'Warm Terracotta',
    theme: 'light',
    background: '#fbf7f2',
    colors: ['#c2410c', '#ea580c', '#f59e0b', '#fed7aa', '#431407'],
  },
  {
    id: 'cyber-mint',
    name: 'Cyber Mint',
    theme: 'dark',
    background: '#070b14',
    colors: ['#2dd4bf', '#38bdf8', '#818cf8', '#0f766e', '#ccfbf1'],
  },
  {
    id: 'glass-indigo',
    name: 'Glass Indigo (Clear)',
    theme: 'both',
    background: 'transparent',
    colors: ['#6366f1', '#38bdf8', '#c084fc', '#818cf8', '#1e1b4b'],
  },
  {
    id: 'neon-ghost',
    name: 'Neon Ghost (Clear)',
    theme: 'dark',
    background: 'transparent',
    colors: ['#22d3ee', '#f472b6', '#a855f7', '#34d399', '#e2e8f0'],
  },
  {
    id: 'risograph-amber',
    name: 'Risograph Amber',
    theme: 'light',
    background: '#f7f2e7',
    colors: ['#e63b2e', '#1d4ed8', '#d97706', '#1c1917', '#fde68a'],
  },
  {
    id: 'atelier-linen',
    name: 'Atelier Linen',
    theme: 'light',
    background: '#f5f0e6',
    colors: ['#2b2118', '#5c6b4d', '#b07d4f', '#8c7b6b', '#ddd3c2'],
  },
  {
    id: 'oxblood-vellum',
    name: 'Oxblood Vellum',
    theme: 'light',
    background: '#f3ede4',
    colors: ['#6b1420', '#181514', '#b8863b', '#a85751', '#dfd3c3'],
  },
  {
    id: 'prussian-litho',
    name: 'Prussian Litho',
    theme: 'light',
    background: '#f0f2f4',
    colors: ['#102a43', '#2b6cb0', '#9c4221', '#486581', '#bcccdc'],
  },
  {
    id: 'cedar-timber',
    name: 'Cedar Timber',
    theme: 'light',
    background: '#f3e7d7',
    colors: ['#6b3e21', '#a4683b', '#c9935b', '#42220f', '#e0c097'],
  },
  {
    id: 'smoked-walnut',
    name: 'Smoked Walnut',
    theme: 'dark',
    background: '#1a120d',
    colors: ['#c69463', '#8b5934', '#e3c49f', '#59371e', '#342014'],
  },
  {
    id: 'champagne-dial',
    name: 'Champagne Dial',
    theme: 'light',
    background: '#f2ece1',
    colors: ['#24344d', '#8c7248', '#b89f72', '#172030', '#dfd5c3'],
  },
  {
    id: 'cobalt-enamel',
    name: 'Flinqué Cobalt',
    theme: 'dark',
    background: '#0d1b2e',
    colors: ['#8db8e8', '#3c6ea5', '#dbe8f8', '#1b385c', '#c8a96e'],
  },
];

export const DEFAULT_PALETTE_ID = 'saas-indigo';

export function getPaletteById(id: string): Palette {
  return (
    CURATED_PALETTES.find((p) => p.id === id) ?? CURATED_PALETTES[0]
  );
}

