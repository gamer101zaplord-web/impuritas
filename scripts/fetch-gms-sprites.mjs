#!/usr/bin/env node
/**
 * Optional asset downloader for Canto X Grand Magasin Sisyphe ("Sisyphe Mode") 2D Sinner sprites.
 * Queries Miraheze Cogitopedia and wiki.gg MediaWiki APIs, validates JSON responses and binary
 * image magic bytes (never saving bot-check HTML), and saves valid .webp sprites into
 * public/sprites/gms/. Exits cleanly (code 0) when remote hosts are offline or gated.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAllGmsFilenames } from '../data/gmsSprites.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'public', 'sprites', 'gms');

const API_BASES = [
  'https://projectmoon.miraheze.org/w/api.php',
  'https://limbuscompany.wiki.gg/api.php',
];

function isValidImageBuffer(buf) {
  if (!buf || buf.length < 16) return false;
  // WEBP: RIFF....WEBP
  const riff = buf.slice(0, 4).toString('ascii');
  const webp = buf.slice(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') return true;
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
  return false;
}

async function queryImageUrl(apiBase, filename) {
  const title = `File:${filename}`;
  const url = `${apiBase}?action=query&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=url&format=json&origin=*`;
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(6000),
      headers: { 'User-Agent': 'IMPURITAS-Asset-Fetcher/1.0 (fan-project)' },
    });
    if (!res.ok) return { url: null, reason: `HTTP ${res.status}` };
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('json')) {
      return { url: null, reason: `non-JSON response (${ct || 'unknown'})` };
    }
    const json = await res.json();
    const pages = json?.query?.pages || {};
    const page = Object.values(pages)[0];
    const imageUrl = page?.imageinfo?.[0]?.url || null;
    if (!imageUrl) return { url: null, reason: 'missing on wiki' };
    return { url: imageUrl, reason: null };
  } catch (err) {
    return { url: null, reason: err?.message || 'network error' };
  }
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const filenames = getAllGmsFilenames();
  console.log(`Checking ${filenames.length} GMS Sisyphe sprite files...`);

  // Probe first sprite against each API before iterating all 42
  const activeApis = [];
  for (const api of API_BASES) {
    const probe = await queryImageUrl(api, filenames[0]);
    if (probe.url) {
      activeApis.push(api);
      console.log(`  ✓ API reachable: ${api}`);
    } else {
      console.log(`  ⚠ Skipping ${api}: ${probe.reason}`);
    }
  }

  let downloaded = 0;
  let skipped = 0;

  if (activeApis.length === 0) {
    console.log(
      'No unblocked MediaWiki API reachable in this environment. Built-in 1:2.3 painted GMS fallback renderer will be used.'
    );
    return;
  }

  for (const filename of filenames) {
    const target = path.join(OUT_DIR, filename);
    if (fs.existsSync(target) && isValidImageBuffer(fs.readFileSync(target))) {
      skipped += 1;
      continue;
    }

    let saved = false;
    for (const api of activeApis) {
      const { url } = await queryImageUrl(api, filename);
      if (!url) continue;
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) continue;
        const buf = Buffer.from(await res.arrayBuffer());
        if (!isValidImageBuffer(buf)) continue;
        fs.writeFileSync(target, buf);
        downloaded += 1;
        saved = true;
        console.log(`  ↓ Saved ${filename} (${buf.length} bytes)`);
        break;
      } catch {
        // continue to next source
      }
    }
    if (!saved) {
      console.log(`  · Unavailable: ${filename} (will use painted fallback)`);
    }
  }

  console.log(`Done. Downloaded: ${downloaded}, Already present: ${skipped}.`);
}

main().catch((err) => {
  console.error('fetch-gms-sprites note:', err?.message || err);
  process.exit(0);
});
