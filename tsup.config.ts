import { defineConfig } from 'tsup';

export default defineConfig([
  // 1. Zero-dependency Core Engine + optional React subpath (ESM + CJS + .d.ts)
  {
    entry: {
      index: 'src/core/index.ts',
      react: 'src/react/index.tsx',
    },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: false,
    clean: false,
    treeshake: true,
    target: 'es2022',
    external: ['react', 'react-dom', 'react/jsx-runtime'],
  },
  // 2. Zero-dependency Node CLI + npx Studio launcher
  {
    entry: {
      cli: 'src/cli/index.ts',
    },
    format: ['esm'],
    dts: false,
    sourcemap: false,
    clean: false,
    target: 'node18',
    platform: 'node',
    banner: {
      js: '#!/usr/bin/env node',
    },
  },
]);
