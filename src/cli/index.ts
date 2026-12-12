import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  CURATED_PALETTES,
  GENERATORS,
  createSet,
  createSvg,
} from '../core/index';
import type { MotionPreset, OutputMode, SetCohesion } from '../core/index';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function readPackageVersion(): string {
  const candidates = [
    path.resolve(__dirname, '../package.json'),
    path.resolve(__dirname, '../../package.json'),
  ];
  for (const p of candidates) {
    try {
      const pkg = JSON.parse(fs.readFileSync(p, 'utf8')) as { version?: string };
      if (pkg.version) return pkg.version;
    } catch {
      // try next
    }
  }
  return '0.1.0';
}

function resolveStudioDir(): string | null {
  const candidates = [
    path.resolve(__dirname, './studio'),
    path.resolve(__dirname, '../dist/studio'),
    path.resolve(__dirname, '../../dist/studio'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'index.html'))) {
      return dir;
    }
  }
  return null;
}

function openBrowser(url: string): void {
  const platform = process.platform;
  try {
    if (platform === 'win32') {
      const child = spawn('cmd', ['/c', 'start', '', url], {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
    } else if (platform === 'darwin') {
      const child = spawn('open', [url], { detached: true, stdio: 'ignore' });
      child.unref();
    } else {
      const child = spawn('xdg-open', [url], { detached: true, stdio: 'ignore' });
      child.unref();
    }
  } catch {
    // Non-fatal: URL is still printed to stdout
  }
}

function parseParamValue(raw: string): unknown {
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(raw)) return Number(raw);
  return raw;
}

function printHelp(): void {
  const version = readPackageVersion();
  console.log(`
blob-creator v${version} — Deterministic procedural SVG generator & Studio

USAGE
  npx blob-creator [studio] [options]
  npx blob-creator generate <type> [options]
  npx blob-creator list

COMMANDS
  studio                Launch the interactive web Studio locally (default)
    --port <number>     Port to listen on (default: 4173)
    --host <host>       Host to bind to (default: 127.0.0.1)
    --no-open           Do not open the browser automatically

  generate <type>       Generate an SVG (or cohesive set) from the command line
    --seed <string>     Deterministic seed (default: "blob-01")
    --palette <id>      Curated palette ID (default: "saas-indigo")
    --width <number>    Canvas width in viewBox units
    --height <number>   Canvas height in viewBox units
    --transparent       Force transparent background
    --no-transparent    Force solid palette background
    --grain <0..0.09>   Film grain intensity
    --shadow            Enable soft drop shadow
    --motion <preset>   none | float | breathe | spin | drift
    --param <k=v>       Generator parameter override (repeatable)
    --tileable          Enable seamless toroidal tiling (where supported)
    --output-mode <m>   color | height (monochrome elevation map)
    --set <1..20>       Generate a cohesive set of N shapes
    --cohesion <mode>   tight | balanced | playful (default: balanced)
    --out <path>        Output file path (or directory when --set > 1)

  list                  List all ${GENERATORS.length} generator IDs and ${CURATED_PALETTES.length} curated palette IDs

EXAMPLES
  npx blob-creator
  npx blob-creator studio --port 3030
  npx blob-creator generate bauhaus --seed hero-1 --param style=truchet --out hero.svg
  npx blob-creator generate blob --seed team --set 6 --palette sunset-coral --out ./blobs
`);
}

function startStudioServer(args: string[]): void {
  const { values } = parseArgs({
    args,
    options: {
      port: { type: 'string', short: 'p', default: '4173' },
      host: { type: 'string', default: '127.0.0.1' },
      'no-open': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
    allowPositionals: true,
  });

  if (values.help) {
    printHelp();
    return;
  }

  const studioDir = resolveStudioDir();
  if (!studioDir) {
    console.error(
      'Error: Prebuilt Studio bundle not found in dist/studio/. Run `npm run build:studio` first.',
    );
    process.exit(1);
  }

  const host = values.host ?? '127.0.0.1';
  const startPort = Number(values.port) || 4173;
  const shouldOpen = !values['no-open'] && !process.env.CI;

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url ?? '/', `http://${host}`);
    let relPath = decodeURIComponent(reqUrl.pathname);
    if (relPath === '/' || relPath === '') relPath = '/index.html';

    const resolved = path.resolve(studioDir, `.${relPath}`);
    const isInsideStudio =
      resolved === studioDir || resolved.startsWith(`${studioDir}${path.sep}`);

    let targetFile = isInsideStudio && fs.existsSync(resolved) && fs.statSync(resolved).isFile()
      ? resolved
      : path.join(studioDir, 'index.html');

    const ext = path.extname(targetFile).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';

    try {
      const content = fs.readFileSync(targetFile);
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
      });
      res.end(content);
    } catch {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Failed to read Studio asset.');
    }
  });

  let attemptPort = startPort;
  const tryListen = () => {
    server.listen(attemptPort, host, () => {
      const url = `http://${host}:${attemptPort}`;
      console.log(`\n  Blob Creator Studio running at ${url}`);
      console.log('  Press Ctrl+C to stop.\n');
      if (shouldOpen) {
        openBrowser(url);
      }
    });
  };

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE' && attemptPort < startPort + 20) {
      attemptPort += 1;
      tryListen();
    } else {
      console.error(`Failed to start Studio server: ${err.message}`);
      process.exit(1);
    }
  });

  tryListen();
}

function runGenerate(args: string[]): void {
  const { values, positionals } = parseArgs({
    args,
    options: {
      seed: { type: 'string', short: 's' },
      palette: { type: 'string', short: 'p' },
      width: { type: 'string', short: 'w' },
      height: { type: 'string' },
      transparent: { type: 'boolean' },
      'no-transparent': { type: 'boolean' },
      grain: { type: 'string' },
      shadow: { type: 'boolean' },
      motion: { type: 'string' },
      param: { type: 'string', multiple: true },
      tileable: { type: 'boolean' },
      'output-mode': { type: 'string' },
      set: { type: 'string' },
      cohesion: { type: 'string' },
      out: { type: 'string', short: 'o' },
      help: { type: 'boolean', short: 'h', default: false },
    },
    allowPositionals: true,
  });

  if (values.help || positionals.length === 0) {
    printHelp();
    process.exit(values.help ? 0 : 1);
  }

  const type = positionals[0];
  const params: Record<string, unknown> = {};
  for (const entry of values.param ?? []) {
    const eq = entry.indexOf('=');
    if (eq === -1) continue;
    const key = entry.slice(0, eq).trim();
    const val = entry.slice(eq + 1).trim();
    if (key) params[key] = parseParamValue(val);
  }

  const polish: {
    transparentBg?: boolean;
    grain?: number;
    shadow?: boolean;
    motion?: MotionPreset;
  } = {};
  if (values.transparent) polish.transparentBg = true;
  if (values['no-transparent']) polish.transparentBg = false;
  if (values.grain !== undefined) polish.grain = Number(values.grain);
  if (values.shadow) polish.shadow = true;
  if (values.motion) polish.motion = values.motion as MotionPreset;

  const width = values.width ? Number(values.width) : undefined;
  const height = values.height ? Number(values.height) : undefined;
  const seed = values.seed ?? 'blob-01';
  const palette = values.palette;
  const tileable = Boolean(values.tileable);
  const outputMode: OutputMode | undefined =
    values['output-mode'] === 'height' ? 'height' : undefined;
  const setCount = values.set ? Math.max(1, Math.min(20, Number(values.set))) : 1;

  if (setCount > 1) {
    const items = createSet({
      type,
      seed,
      palette,
      params,
      width,
      height,
      polish,
      tileable,
      outputMode,
      count: setCount,
      cohesion: (values.cohesion as SetCohesion | undefined) ?? 'balanced',
    });

    if (values.out) {
      const outDir = path.resolve(process.cwd(), values.out);
      fs.mkdirSync(outDir, { recursive: true });
      for (const item of items) {
        const filePath = path.join(outDir, `${type}-${item.label}.svg`);
        fs.writeFileSync(filePath, item.svg, 'utf8');
      }
      console.log(`Wrote ${items.length} SVGs to ${outDir}`);
    } else {
      console.log(JSON.stringify(items.map((i) => ({ label: i.label, seed: i.seed, svg: i.svg })), null, 2));
    }
    return;
  }

  const svg = createSvg({
    type,
    seed,
    palette,
    params,
    width,
    height,
    polish,
    tileable,
    outputMode,
  });

  if (values.out) {
    const outFile = path.resolve(process.cwd(), values.out);
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, svg, 'utf8');
    console.log(`Wrote ${outFile} (${(Buffer.byteLength(svg, 'utf8') / 1024).toFixed(2)} KB)`);
  } else {
    process.stdout.write(`${svg}\n`);
  }
}

function runList(): void {
  console.log(`\nGenerators (${GENERATORS.length}):`);
  for (const g of GENERATORS) {
    console.log(`  ${g.id.padEnd(14)} [${g.category.padEnd(11)}]  ${g.name}`);
  }
  console.log(`\nCurated Palettes (${CURATED_PALETTES.length}):`);
  for (const p of CURATED_PALETTES) {
    console.log(`  ${p.id.padEnd(20)} (${p.theme.padEnd(5)})  ${p.name}`);
  }
  console.log('');
}

function main(): void {
  const argv = process.argv.slice(2);
  const first = argv[0];

  if (first === '--help' || first === '-h' || first === 'help') {
    printHelp();
    return;
  }
  if (first === '--version' || first === '-v') {
    console.log(readPackageVersion());
    return;
  }
  if (first === 'list') {
    runList();
    return;
  }
  if (first === 'generate' || first === 'gen') {
    runGenerate(argv.slice(1));
    return;
  }
  if (first === 'studio') {
    startStudioServer(argv.slice(1));
    return;
  }
  // Default action when invoked as `npx blob-creator` or `npx blob-creator --port 3000`
  if (!first || first.startsWith('-')) {
    startStudioServer(argv);
    return;
  }

  console.error(`Unknown command: "${first}". Run \`blob-creator --help\` for usage.`);
  process.exit(1);
}

main();

