import { causticLoomGenerator } from './generators/causticLoom';
import { drypointGenerator } from './generators/drypoint';
import { flowEtchingGenerator } from './generators/flowEtching';
import { lithoHarmonyGenerator } from './generators/lithoHarmony';
import { mezzotintReliefGenerator } from './generators/mezzotintRelief';
import { painterlyAtelierGenerator } from './generators/painterlyAtelier';
import { substrateGenerator } from './generators/substrate';
import type { AspectRatioId, PrintGenerator } from './types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyPrintGenerator = PrintGenerator<any>;

export const PRINT_GENERATORS: readonly AnyPrintGenerator[] = [
  drypointGenerator,
  painterlyAtelierGenerator,
  mezzotintReliefGenerator,
  lithoHarmonyGenerator,
  substrateGenerator,
  flowEtchingGenerator,
  causticLoomGenerator,
];

export function getPrintGenerator(id: string): AnyPrintGenerator {
  return PRINT_GENERATORS.find((g) => g.id === id) ?? drypointGenerator;
}

export interface AspectOption {
  id: AspectRatioId;
  label: string;
  width: number;
  height: number;
}

export const ASPECT_OPTIONS: readonly AspectOption[] = [
  { id: '1:1', label: '1:1 Square', width: 1000, height: 1000 },
  { id: '1:2', label: '1:2 Tall Print', width: 720, height: 1440 },
  { id: '3:4', label: '3:4 Portrait', width: 900, height: 1200 },
  { id: '4:3', label: '4:3 Landscape', width: 1200, height: 900 },
  { id: '16:9', label: '16:9 Wide', width: 1280, height: 720 },
];

export function getAspectOption(id: AspectRatioId): AspectOption {
  return ASPECT_OPTIONS.find((a) => a.id === id) ?? ASPECT_OPTIONS[0];
}

