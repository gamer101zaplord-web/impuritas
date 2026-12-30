/**
 * Assemble a self-contained single-file HTML bundle from the modular IMPURITAS app.
 * Applies generative_ui iframe CSP / :root compatibility rules automatically while
 * keeping index.html and styles/main.css untouched for the standalone web server.
 *
 * Usage:
 *   node scripts/build-standalone.mjs [--without-closing-tags] [outputPath]
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

const MODULE_ORDER = [
  'engine/scoring.js',
  'engine/matcher.js',
  'engine/diveMath.js',
  'engine/motion.js',
  'data/categories.js',
  'data/gmsSprites.js',
  'data/cantos.js',
  'data/prompts/projectMoonWorld.js',
  'data/prompts/projectMoonMedia.js',
  'data/prompts/lobotomyCorpAbnos.js',
  'data/prompts/lobotomyCorpFacility.js',
  'data/prompts/libraryOfRuinaGuests.js',
  'data/prompts/libraryOfRuinaCards.js',
  'data/prompts/limbusCompanyCantos.js',
  'data/prompts/limbusCompanyMechanics.js',
  'data/prompts.js',
  'engine/game.js',
  'engine/ruinaAudio.js',
  'ui/ruinaVfx.js',
  'ui/ruinaPresence.js',
  'ui/divingThreatScale.js',
  'ui/cantoTextureAtlas.js',
  'ui/cantoStagePlanes.js',
  'ui/cantoStage.js',
  'ui/app.js',
];

function stripModuleSyntax(code) {
  let out = code.replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '');
  out = out.replace(/^\s*export\s*\{[^}]*\};?\s*$/gm, '');
  out = out.replace(/^\s*export\s+(?=(?:const|let|var|function|class|async\s+function)\b)/gm, '');
  return out;
}

const args = process.argv.slice(2);
const withoutClosingTags = args.includes('--without-closing-tags');
const outPath = args.find((a) => !a.startsWith('--'));

let htmlRaw = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
let cssRaw = fs.readFileSync(path.join(ROOT, 'styles/main.css'), 'utf8');

// generative_ui CSP rule: swap Google Fonts links for allowlisted Tailwind CDN
htmlRaw = htmlRaw.replace(
  /\s*<link\s+rel="preconnect"\s+href="https:\/\/fonts\.googleapis\.com"\s*\/?>\s*<link\s+rel="preconnect"\s+href="https:\/\/fonts\.gstatic\.com"\s+crossorigin\s*\/?>\s*<link\s+href="https:\/\/fonts\.googleapis\.com\/css2[^"]*"\s+rel="stylesheet"\s*\/?>/,
  '\n    <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>'
);

// generative_ui rule: avoid custom color declarations on :root
cssRaw = cssRaw.replace(/^:root\s*\{/m, 'html, body {');

let emittedMk = false;
const bundledJsParts = MODULE_ORDER.map((rel) => {
  let src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (rel === 'ui/cantoStage.js') {
    // Prevent CSP img-src errors inside sandboxed artifact iframe
    src = src.replace('this.remoteProbeDisabled = false;', 'this.remoteProbeDisabled = true;');
  }
  if (rel === 'engine/ruinaAudio.js') {
    // Use pure procedural Web Audio Limbus Stagger synth in standalone single-file HTML
    src = src.replace('this.localSfxEnabled = true;', 'this.localSfxEnabled = false;');
  }
  let stripped = stripModuleSyntax(src);
  if (rel.startsWith('data/prompts/')) {
    const mkLine = /^const mk = \(name, tier, aliases\) => \(aliases \? \{ name, tier, aliases \} : \{ name, tier \}\);\r?\n/m;
    if (mkLine.test(stripped)) {
      if (emittedMk) {
        stripped = stripped.replace(mkLine, '');
      } else {
        emittedMk = true;
      }
    }
  }
  return `/* === ${rel} === */\n${stripped.trim()}\n`;
});

const bundledJs = `(() => {\n'use strict';\n${bundledJsParts.join('\n')}\n})();\n`;

// Guard against stray closing </script> inside JS literals
if (bundledJs.includes('</script>')) {
  throw new Error('Bundled JS contains literal </script> tag');
}

// Syntax sanity check via Function constructor
new Function(bundledJs);

let finalHtml = htmlRaw
  .replace(
    /<link\s+rel="stylesheet"\s+href="\.\/styles\/main\.css"\s*\/?>/,
    `<style>\n${cssRaw}\n</style>`
  )
  .replace(
    /<script\s+type="module"\s+src="\.\/ui\/app\.js"><\/script>/,
    `<script>\n${bundledJs}\n</script>`
  );

if (withoutClosingTags) {
  finalHtml = finalHtml.replace(/\s*<\/body>\s*<\/html>\s*$/, '\n');
}

if (outPath) {
  fs.writeFileSync(outPath, finalHtml, 'utf8');
  console.log(`Wrote standalone HTML (${Math.round(finalHtml.length / 1024)} KB) to ${outPath}`);
} else {
  process.stdout.write(finalHtml);
}
