import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function inlineSingleFilePlugin(): Plugin {
  return {
    name: 'figma-inline-single-file',
    enforce: 'post',
    generateBundle(_, bundle) {
      const htmlEntry = Object.values(bundle).find(
        (item) => item.type === 'asset' && item.fileName.endsWith('.html'),
      );
      if (!htmlEntry || htmlEntry.type !== 'asset') return;

      let html =
        typeof htmlEntry.source === 'string'
          ? htmlEntry.source
          : Buffer.from(htmlEntry.source).toString('utf8');

      for (const [key, item] of Object.entries(bundle)) {
        if (item.type === 'asset' && item.fileName.endsWith('.css')) {
          const css =
            typeof item.source === 'string'
              ? item.source
              : Buffer.from(item.source).toString('utf8');
          const escapedName = item.fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const linkRegex = new RegExp(
            `<link[^>]+href=["'][^"']*${escapedName}["'][^>]*>`,
            'i',
          );
          if (linkRegex.test(html)) {
            html = html.replace(linkRegex, () => `<style>${css}</style>`);
          } else {
            html = html.replace('</head>', () => `<style>${css}</style></head>`);
          }
          delete bundle[key];
        } else if (item.type === 'chunk' && item.isEntry) {
          const safeJs = item.code.replace(/<\/script>/gi, '<\\/script>');
          const escapedName = item.fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const scriptRegex = new RegExp(
            `<script[^>]+src=["'][^"']*${escapedName}["'][^>]*>\\s*</script>`,
            'i',
          );
          html = html.replace(scriptRegex, '');
          html = html.replace('</body>', () => `<script>${safeJs}</script></body>`);
          delete bundle[key];
        }
      }

      htmlEntry.source = html;
    },
  };
}

export default defineConfig({
  root: __dirname,
  base: './',
  plugins: [react(), tailwindcss(), inlineSingleFilePlugin()],
  resolve: {
    alias: {
      '@core': path.resolve(__dirname, '../src/core'),
    },
  },
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    rollupOptions: {
      input: path.resolve(__dirname, 'ui.html'),
      output: {
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
  },
});

