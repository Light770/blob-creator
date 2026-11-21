import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const coreDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function collectTsFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '__tests__') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsFiles(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

describe('Core Engine Architecture Boundaries', () => {
  const coreFiles = collectTsFiles(coreDir);

  it('contains zero Math.random() calls in src/core/', () => {
    for (const file of coreFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content, `Math.random() found in ${file}`).not.toContain('Math.random(');
    }
  });

  it('contains zero React, DOM, window, or document dependencies in src/core/', () => {
    for (const file of coreFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content, `React import in ${file}`).not.toMatch(/^\s*import\b.*\bfrom\s+['"]react['"]/m);
      expect(content, `window reference in ${file}`).not.toMatch(/\bwindow\./);
      expect(content, `document reference in ${file}`).not.toMatch(/\bdocument\./);
    }
  });
});
