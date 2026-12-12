import type { PrintPalette } from './types';

export const PRINT_PALETTES: readonly PrintPalette[] = [
  {
    id: 'charcoal-rag',
    name: 'Drypoint Charcoal',
    paper: '#F1EEE7',
    inkPrimary: '#0C0B0A',
    inkSecondary: '#4A1816',
    inkAccent: '#252321',
  },
  {
    id: 'alizarin-intaglio',
    name: 'Alizarin Crimson & Black',
    paper: '#F3EFE9',
    inkPrimary: '#080707',
    inkSecondary: '#860914',
    inkAccent: '#B5111E',
  },
  {
    id: 'prussian-copper',
    name: 'Prussian Copperplate',
    paper: '#F4F1EA',
    inkPrimary: '#081321',
    inkSecondary: '#16425E',
    inkAccent: '#8A2B16',
  },
  {
    id: 'sepia-archive',
    name: 'Archival Sepia',
    paper: '#F3ECE0',
    inkPrimary: '#1A100A',
    inkSecondary: '#7A3518',
    inkAccent: '#A64D24',
  },
  {
    id: 'forest-litho',
    name: 'Verdigris Lithograph',
    paper: '#F1F2EC',
    inkPrimary: '#0C1611',
    inkSecondary: '#174C34',
    inkAccent: '#8F3118',
  },
  {
    id: 'vermilion-sumi',
    name: 'Vermilion & Sumi',
    paper: '#F4F0E6',
    inkPrimary: '#0A0908',
    inkSecondary: '#C82214',
    inkAccent: '#E03B1F',
  },
  {
    id: 'ochre-umber',
    name: 'Raw Ochre & Burnt Umber',
    paper: '#F2ECE1',
    inkPrimary: '#18110B',
    inkSecondary: '#9E5414',
    inkAccent: '#C9781D',
  },
  {
    id: 'cobalt-chalk',
    name: 'Ultramarine & Charcoal',
    paper: '#F3F2EE',
    inkPrimary: '#0B0D14',
    inkSecondary: '#16358A',
    inkAccent: '#254EC2',
  },
  {
    id: 'violet-iron',
    name: 'Caput Mortuum & Iron Gall',
    paper: '#F2EEEB',
    inkPrimary: '#110C10',
    inkSecondary: '#5B1A3A',
    inkAccent: '#8C274C',
  },
  {
    id: 'obsidian-silver',
    name: 'Mezzotint Silver (Dark)',
    paper: '#0D0D0F',
    inkPrimary: '#F0EDE5',
    inkSecondary: '#E0482E',
    inkAccent: '#7AA8D1',
    isDarkPaper: true,
  },
];

export function getPrintPalette(id: string): PrintPalette {
  return PRINT_PALETTES.find((p) => p.id === id) ?? PRINT_PALETTES[0];
}
