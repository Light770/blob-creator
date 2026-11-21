import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

export default defineConfig({
  root: __dirname,
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      {
        find: 'blob-creator/react',
        replacement: path.resolve(repoRoot, 'dist/react.js'),
      },
      {
        find: 'blob-creator',
        replacement: path.resolve(repoRoot, 'dist/index.js'),
      },
      {
        find: '@core',
        replacement: path.resolve(repoRoot, 'src/core'),
      },
      {
        find: '@studio',
        replacement: path.resolve(repoRoot, 'src/app'),
      },
    ],
  },
  optimizeDeps: {
    exclude: ['blob-creator', 'blob-creator/react'],
  },
  server: {
    port: 5174,
    fs: {
      allow: [repoRoot],
    },
  },
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
  },
});
