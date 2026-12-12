import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['figma-plugin/src/code.ts'],
  outDir: 'figma-plugin/dist',
  format: ['iife'],
  target: 'es2017',
  outExtension: () => ({ js: '.js' }),
  splitting: false,
  clean: true,
  minify: true,
});

