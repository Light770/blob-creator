// Public barrel export for @blob-creator/core (zero runtime dependencies, pure TypeScript)
export { createRng, hashHex, hashSeed } from './prng';
export type { Rng } from './prng';

export { clamp, escapeXml, fmt, lerp, makeIdPrefix } from './format';

export {
  closedCatmullRomPath,
  createNoise2D,
  extractIsoContours,
  fbm2D,
  fitPointSetsToCanvas,
  openCatmullRomPath,
  rotatePt,
  smoothPolylinePath,
  triangulateDelaunay,
} from './geometry';
export type { ContourPolyline, Pt, Triangle } from './geometry';

export {
  circleNode,
  el,
  ellipseNode,
  group,
  pathNode,
  polygonNode,
  rectNode,
} from './scene';
export type { SvgAttrValue, SvgNode, SvgScene, SvgSceneMeta } from './scene';

export { DEFAULT_POLISH } from './types';
export type {
  BleedConfig,
  ControlDef,
  ControlGroup,
  EdgeFadeMode,
  ElementCategory,
  ElementGenerator,
  GenerateContext,
  HarmonyMode,
  MotionPreset,
  MotionSpeed,
  Palette,
  PolishOptions,
  Preset,
  PreviewContextId,
  RenderRequest,
  SetCohesion,
  SurfaceTheme,
  SvgFitMode,
  VariationConfig,
} from './types';

export {
  adjustOklch,
  contrastRatio,
  generateHarmony,
  hexToOklch,
  hexToRgb,
  makeTonalRamp,
  oklchToHex,
  relativeLuminance,
  rgbToHex,
} from './color/oklch';
export type { OklchColor, RgbColor } from './color/oklch';

export {
  CURATED_PALETTES,
  DEFAULT_PALETTE_ID,
  getPaletteById,
} from './color/palettes';

export { applyMotion } from './polish/applyMotion';
export { applyPolish } from './polish/applyPolish';

export { exportSvg } from './exporters/svg';
export type { SvgExportOptions } from './exporters/svg';
export { exportReactComponent } from './exporters/jsx';
export type { JsxExportOptions } from './exporters/jsx';
export { exportCssBackground, svgToCssDataUri } from './exporters/css';
export { exportCssClipPath } from './exporters/clipPath';
export type { ClipPathExportResult } from './exporters/clipPath';
export { buildZipArchive } from './exporters/zip';
export type { ZipEntryInput } from './exporters/zip';

export { auroraGenerator } from './generators/aurora';
export type { AuroraParams } from './generators/aurora';
export { bauhausGenerator } from './generators/bauhaus';
export type { BauhausParams } from './generators/bauhaus';
export { blobGenerator } from './generators/blob';
export type { BlobParams } from './generators/blob';
export { burstGenerator } from './generators/burst';
export type { BurstParams } from './generators/burst';
export { cellularGenerator } from './generators/cellular';
export type { CellularParams } from './generators/cellular';
export { circuitGenerator } from './generators/circuit';
export type { CircuitParams } from './generators/circuit';
export { constellationGenerator } from './generators/constellation';
export type { ConstellationParams } from './generators/constellation';
export { dotFieldGenerator } from './generators/dotfield';
export type { DotFieldParams } from './generators/dotfield';
export { isometricGenerator } from './generators/isometric';
export type { IsometricParams } from './generators/isometric';
export { leafGenerator } from './generators/leaf';
export type { LeafParams } from './generators/leaf';
export { lowPolyGenerator } from './generators/lowpoly';
export type { LowPolyParams } from './generators/lowpoly';
export { maskGenerator } from './generators/mask';
export type { MaskParams } from './generators/mask';
export { memphisGenerator } from './generators/memphis';
export type { MemphisParams } from './generators/memphis';
export { meshGridGenerator } from './generators/mesh';
export type { MeshGridParams } from './generators/mesh';
export { opArtGenerator } from './generators/opart';
export type { OpArtParams } from './generators/opart';
export { patternGenerator } from './generators/pattern';
export type { PatternParams } from './generators/pattern';
export { ribbonGenerator } from './generators/ribbon';
export type { RibbonParams } from './generators/ribbon';
export { ringsGenerator } from './generators/rings';
export type { RingsParams } from './generators/rings';
export { squiggleGenerator } from './generators/squiggle';
export type { SquiggleParams } from './generators/squiggle';
export { topoGenerator } from './generators/topo';
export type { TopoParams } from './generators/topo';
export { wavesGenerator } from './generators/waves';
export type { WavesParams } from './generators/waves';

export {
  GENERATORS,
  applyParamVariation,
  getGenerator,
  listGenerators,
  randomizeParams,
  renderElement,
  sanitizeParams,
} from './registry';
export type { AnyElementGenerator } from './registry';

export {
  buildSetContactSheetScene,
  exportSetReactModule,
  generateSet,
} from './sets';
export type { SetItem, SetRenderRequest } from './sets';

export {
  createClipPath,
  createDataUri,
  createScene,
  createSet,
  createSvg,
} from './api';
export type {
  CreateElementOptions,
  CreateSetOptions,
  GeneratedSetItem,
  GeneratorId,
} from './api';
