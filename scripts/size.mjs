// Fails when the minified and gzipped files grow past the limits promised in the README.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { transform } from 'esbuild';

const LIMITS = { 'index.js': 1250, 'noinspect.global.js': 1450 };
let failed = false;
for (const [file, limit] of Object.entries(LIMITS)) {
  const source = readFileSync(new URL(`../dist/${file}`, import.meta.url), 'utf8');
  const { code } = await transform(source, { minify: true, format: file.endsWith('global.js') ? 'iife' : 'esm' });
  const size = gzipSync(code, { level: 9 }).length;
  console.log(`${file}: ${size} bytes minified and gzipped (limit ${limit})`);
  if (size > limit) failed = true;
}
if (failed) process.exitCode = 1;
