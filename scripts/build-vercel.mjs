/**
 * Assemble the static Vercel deployment directory (`dist/`).
 * Explicitly copies all runtime assets (avoiding Vercel's auto-`public/` 404 trap
 * and keeping zero symlinks inside the published output).
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIST = path.join(ROOT, 'dist');

const EXPECTED_SINNER_SFX = [
  'gregor',
  'rodion',
  'sinclair',
  'yi-sang',
  'ishmael',
  'heathcliff',
  'don-quixote',
  'hong-lu',
  'ryoshu',
  'meursault',
  'outis',
  'faust',
];

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

// Root HTML
fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(DIST, 'index.html'));

// Runtime directories
for (const dir of ['styles', 'engine', 'data', 'ui', 'sfx']) {
  const src = path.join(ROOT, dir);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required runtime directory: ${src}`);
  }
  fs.cpSync(src, path.join(DIST, dir), { recursive: true });
}

// Mirror public/sprites into both dist/public/sprites and dist/sprites as real directories
const spritesSrc = path.join(ROOT, 'public', 'sprites');
if (fs.existsSync(spritesSrc)) {
  fs.cpSync(spritesSrc, path.join(DIST, 'public', 'sprites'), { recursive: true });
  fs.cpSync(spritesSrc, path.join(DIST, 'sprites'), { recursive: true });
}

// Sanity assertions
const distIndex = path.join(DIST, 'index.html');
if (!fs.existsSync(distIndex) || fs.statSync(distIndex).size === 0) {
  throw new Error('Build assertion failed: dist/index.html is missing or empty');
}

for (const sinnerId of EXPECTED_SINNER_SFX) {
  const wavPath = path.join(DIST, 'sfx', 'stagger', `${sinnerId}.wav`);
  if (!fs.existsSync(wavPath) || fs.statSync(wavPath).size <= 1000) {
    throw new Error(`Build assertion failed: invalid or missing ${wavPath}`);
  }
}

console.log(`Built Vercel output in dist/ (index.html + ${EXPECTED_SINNER_SFX.length} stagger WAV clips verified).`);
