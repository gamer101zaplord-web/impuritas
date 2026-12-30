/**
 * Fetch official Limbus Company Sinner stagger .wav files from limbuscompany.wiki.gg
 * into /sfx/stagger/<sinnerId>.wav, verifying RIFF header and non-trivial file size.
 *
 * Usage:
 *   node scripts/fetch-limbus-stagger-sfx.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT_DIR = path.join(ROOT, 'sfx', 'stagger');
const API_URL = 'https://limbuscompany.wiki.gg/api.php';
const USER_AGENT = 'ImpuritasAssetFetcher/1.0 (https://github.com/impuritas)';

const SINNER_STAGGER_FILES = [
  ['gregor', 'File:LCB Sinner Gregor Stagger.wav'],
  ['rodion', 'File:LCB Sinner Rodion Stagger.wav'],
  ['sinclair', 'File:LCB Sinner Sinclair Stagger.wav'],
  ['yi-sang', 'File:LCB Sinner Yi Sang Stagger.wav'],
  ['ishmael', 'File:LCB Sinner Ishmael Stagger.wav'],
  ['heathcliff', 'File:LCB Sinner Heathcliff Stagger.wav'],
  ['don-quixote', 'File:LCB Sinner Don Quixote Stagger.wav'],
  ['hong-lu', 'File:LCB Sinner Hong Lu Stagger.wav'],
  ['ryoshu', 'File:LCB Sinner Ryōshū Stagger.wav'],
  ['meursault', 'File:LCB Sinner Meursault Stagger.wav'],
  ['outis', 'File:LCB Sinner Outis Stagger.wav'],
  ['faust', 'File:LCB Sinner Faust Stagger.wav'],
];

async function queryFileUrls(titles) {
  const params = new URLSearchParams({
    action: 'query',
    titles: titles.join('|'),
    prop: 'imageinfo',
    iiprop: 'url|size|mime',
    format: 'json',
  });
  const res = await fetch(`${API_URL}?${params.toString()}`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!res.ok) {
    throw new Error(`Wiki API HTTP ${res.status}: ${res.statusText}`);
  }
  const data = await res.json();
  const normalizedMap = new Map();
  for (const item of data.query?.normalized || []) {
    normalizedMap.set(item.to, item.from);
  }
  const urlMap = new Map();
  const pages = Object.values(data.query?.pages || {});
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info?.url) continue;
    urlMap.set(page.title, info.url);
    const orig = normalizedMap.get(page.title);
    if (orig) urlMap.set(orig, info.url);
  }
  return urlMap;
}

function isValidRiffWav(buf) {
  if (!buf || buf.byteLength <= 1000) return false;
  const view = new Uint8Array(buf);
  return (
    view[0] === 0x52 && // R
    view[1] === 0x49 && // I
    view[2] === 0x46 && // F
    view[3] === 0x46    // F
  );
}

async function downloadFile(url, destPath) {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} downloading ${url}`);
  }
  const buf = await res.arrayBuffer();
  if (!isValidRiffWav(buf)) {
    throw new Error(`Invalid RIFF WAV or too small (${buf.byteLength} bytes) for ${url}`);
  }
  fs.writeFileSync(destPath, Buffer.from(buf));
  return buf.byteLength;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const titles = SINNER_STAGGER_FILES.map(([, title]) => title);
  console.log(`Querying ${API_URL} for ${titles.length} stagger audio files...`);
  const urlMap = await queryFileUrls(titles);

  let okCount = 0;
  let failCount = 0;

  for (const [sinnerId, title] of SINNER_STAGGER_FILES) {
    const url = urlMap.get(title);
    if (!url) {
      console.error(`MISSING URL for ${sinnerId} (${title})`);
      failCount += 1;
      continue;
    }
    const destPath = path.join(OUT_DIR, `${sinnerId}.wav`);
    try {
      const bytes = await downloadFile(url, destPath);
      console.log(`OK  ${sinnerId.padEnd(12)} ${String(bytes).padStart(7)} bytes -> sfx/stagger/${sinnerId}.wav`);
      okCount += 1;
    } catch (err) {
      console.error(`ERR ${sinnerId.padEnd(12)} ${err.message}`);
      failCount += 1;
    }
  }

  console.log(`\nFinished: ${okCount}/${SINNER_STAGGER_FILES.length} downloaded, ${failCount} failed.`);
  if (failCount > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
