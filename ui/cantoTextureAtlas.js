/**
 * CantoTextureAtlas — Offscreen pre-rendered procedural surface textures and
 * reusable CanvasPattern cache for the 7-Pass Architectural Canto Engine.
 * Pre-renders seamless 256×256 material tiles (plus 128×128 anti-banding dither grain)
 * once per Canto so frame rendering stays locked at 60fps+.
 */

function texHash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function makeOffscreen(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function buildDitherNoise() {
  const c = makeOffscreen(128, 128);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(128, 128);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const px = i / 4;
    const v = texHash(px * 1.37 + 19.1) * 255;
    d[i] = v;
    d[i + 1] = Math.min(255, v * 0.98 + 4);
    d[i + 2] = Math.max(0, v * 0.9);
    d[i + 3] = 11; // subtle dithering alpha to eliminate banding
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function buildRustedSteelGrating() {
  const s = 256;
  const c = makeOffscreen(s, s);
  const ctx = c.getContext('2d');

  // Oxidized bunker plate base
  ctx.fillStyle = '#251c16';
  ctx.fillRect(0, 0, s, s);

  // Mottled rust patina blotches
  for (let i = 0; i < 42; i++) {
    const x = texHash(i + 1) * s;
    const y = texHash(i + 53) * s;
    const r = 16 + texHash(i + 97) * 34;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(138, 70, 28, 0.36)' : 'rgba(65, 58, 42, 0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Diamond-mesh catwalk grating holes
  ctx.fillStyle = '#0c0907';
  const step = 16;
  for (let y = 0; y < s; y += step) {
    const shift = (y / step) % 2 === 0 ? 0 : step / 2;
    for (let x = -step; x < s + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + shift, y + 3);
      ctx.lineTo(x + shift + 5, y + 8);
      ctx.lineTo(x + shift, y + 13);
      ctx.lineTo(x + shift - 5, y + 8);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Crossed steel weld seams & rivets
  ctx.strokeStyle = 'rgba(168, 124, 80, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, s - 2, s / 2 - 2);
  ctx.strokeRect(1, s / 2 + 1, s - 2, s / 2 - 2);
  ctx.fillStyle = 'rgba(217, 119, 6, 0.35)';
  for (let x = 14; x < s; x += 48) {
    for (const y of [8, 120, 136, 248]) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return c;
}

function buildFacetedGlacialIce() {
  const s = 256;
  const c = makeOffscreen(s, s);
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, s, s);
  g.addColorStop(0, '#0f2a42');
  g.addColorStop(0.5, '#19496b');
  g.addColorStop(1, '#0b2236');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  // Faceted crystal planes
  for (let i = 0; i < 26; i++) {
    const x = texHash(i * 3 + 2) * s;
    const y = texHash(i * 3 + 17) * s;
    const r = 24 + texHash(i + 41) * 38;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.14)' : 'rgba(224, 242, 254, 0.08)';
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.6);
    ctx.lineTo(x + r * 0.7, y);
    ctx.lineTo(x + r * 0.2, y + r * 0.65);
    ctx.lineTo(x - r * 0.65, y + r * 0.15);
    ctx.closePath();
    ctx.fill();
  }

  // Internal frost fracture veins & specular micro-scratches
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.34)';
  for (let i = 0; i < 16; i++) {
    ctx.lineWidth = 0.7 + texHash(i + 71) * 1.1;
    let x = texHash(i + 11) * s;
    let y = texHash(i + 29) * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 3; k++) {
      x += (texHash(i * 7 + k * 13) - 0.5) * 64;
      y += (texHash(i * 11 + k * 17) - 0.5) * 58;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return c;
}

function buildAshlarStoneMortar() {
  const s = 256;
  const c = makeOffscreen(s, s);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0d0909';
  ctx.fillRect(0, 0, s, s);

  const rowH = 32;
  for (let row = 0; row < s / rowH; row++) {
    const y = row * rowH;
    const offset = row % 2 === 0 ? 0 : 32;
    for (let x = -32; x < s + 32; x += 64) {
      const shade = 26 + Math.floor(texHash(row * 17 + x) * 20);
      ctx.fillStyle = `rgb(${shade + 8}, ${shade}, ${shade})`;
      ctx.fillRect(x + offset + 2, y + 2, 60, rowH - 4);

      // Ember-lit top bevel & recessed bottom shadow
      ctx.fillStyle = 'rgba(234, 179, 8, 0.08)';
      ctx.fillRect(x + offset + 2, y + 2, 60, 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(x + offset + 2, y + rowH - 4, 60, 2);

      // Subtle hairline crack
      if (texHash(row * 31 + x + 5) > 0.55) {
        ctx.strokeStyle = 'rgba(127, 29, 29, 0.48)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + offset + 18, y + 5);
        ctx.lineTo(x + offset + 28, y + 18);
        ctx.lineTo(x + offset + 24, y + 28);
        ctx.stroke();
      }
    }
  }
  return c;
}

function buildMonochromeConcreteRain() {
  const s = 256;
  const c = makeOffscreen(s, s);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#202730';
  ctx.fillRect(0, 0, s, s);

  // Brutalist panel grid & form-tie holes
  ctx.strokeStyle = 'rgba(15, 23, 30, 0.65)';
  ctx.lineWidth = 2;
  for (let y = 0; y < s; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(s, y);
    ctx.stroke();
    for (let x = 0; x < s; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 64);
      ctx.stroke();
      ctx.fillStyle = 'rgba(10, 14, 19, 0.58)';
      ctx.beginPath();
      ctx.arc(x + 22, y + 18, 2.2, 0, Math.PI * 2);
      ctx.arc(x + 106, y + 18, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Vertical rain-sheen streaks & subtle emerald patina
  for (let i = 0; i < 48; i++) {
    const x = texHash(i + 13) * s;
    const len = 30 + texHash(i + 59) * 140;
    const y = texHash(i + 83) * s;
    ctx.strokeStyle = i % 7 === 0 ? 'rgba(16, 185, 129, 0.14)' : 'rgba(226, 232, 240, 0.08)';
    ctx.lineWidth = 1 + texHash(i + 3) * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + len);
    ctx.stroke();
  }
  return c;
}

function buildBiolumeMembrane() {
  const s = 256;
  const c = makeOffscreen(s, s);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#1e2538';
  ctx.fillRect(0, 0, s, s);

  // Soft pallid tissue ridges
  for (let i = 0; i < 16; i++) {
    const x = texHash(i + 9) * s;
    const y = texHash(i + 37) * s;
    const r = 28 + texHash(i + 61) * 44;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, 'rgba(226, 232, 240, 0.16)');
    g.addColorStop(1, 'rgba(30, 27, 75, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Branching cyan bioluminescent capillary veins
  for (let i = 0; i < 14; i++) {
    let x = texHash(i * 5 + 3) * s;
    let y = texHash(i * 5 + 11) * s;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(45, 212, 191, 0.28)' : 'rgba(153, 246, 228, 0.18)';
    ctx.lineWidth = 1.6 - (i % 3) * 0.35;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (texHash(i * 13 + k * 7) - 0.5) * 44;
      y += 22 + texHash(i * 19 + k * 3) * 18;
      ctx.quadraticCurveTo(x + 8, y - 10, x, y);
    }
    ctx.stroke();
  }
  return c;
}

function buildGothicFlagstone() {
  const s = 256;
  const c = makeOffscreen(s, s);
  const ctx = c.getContext('2d');

  // Wet violet-slate mortar
  ctx.fillStyle = '#0e0a16';
  ctx.fillRect(0, 0, s, s);

  const cell = 64;
  for (let gy = 0; gy < s; gy += cell) {
    for (let gx = 0; gx < s; gx += cell) {
      const off = (gy / cell) % 2 === 0 ? 0 : 32;
      const rx = (gx + off) % s;
      const v = 26 + Math.floor(texHash(gx * 3 + gy * 7) * 18);
      ctx.fillStyle = `rgb(${v + 4}, ${v}, ${v + 12})`;
      ctx.fillRect(rx + 2, gy + 2, cell - 4, cell - 4);

      // Rain gloss reflection
      ctx.fillStyle = 'rgba(168, 85, 247, 0.08)';
      ctx.fillRect(rx + 4, gy + 4, cell - 14, 10);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.09)';
      ctx.lineWidth = 1;
      ctx.strokeRect(rx + 2.5, gy + 2.5, cell - 5, cell - 5);
    }
  }
  return c;
}

function buildDamaskVelvetStone() {
  const s = 256;
  const c = makeOffscreen(s, s);
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, s, 0);
  g.addColorStop(0, '#4f0c14');
  g.addColorStop(0.5, '#7f1420');
  g.addColorStop(1, '#4f0c14');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  // Subtle woven velvet ribs
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let x = 0; x < s; x += 4) {
    ctx.fillRect(x, 0, 1, s);
  }

  // Ornamental gold damask diamond filigree
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.18)';
  ctx.lineWidth = 1.4;
  for (let y = 0; y <= s; y += 64) {
    for (let x = 0; x <= s; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y - 24);
      ctx.quadraticCurveTo(x + 16, y - 16, x + 24, y);
      ctx.quadraticCurveTo(x + 16, y + 16, x, y + 24);
      ctx.quadraticCurveTo(x - 16, y + 16, x - 24, y);
      ctx.quadraticCurveTo(x - 16, y - 16, x, y - 24);
      ctx.stroke();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return c;
}

function buildSumieJadeWater() {
  const s = 256;
  const c = makeOffscreen(s, s);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0d2620';
  ctx.fillRect(0, 0, s, s);

  // Rice-paper fiber stipple
  for (let i = 0; i < 65; i++) {
    const x = texHash(i + 4) * s;
    const y = texHash(i + 44) * s;
    const len = 8 + texHash(i + 88) * 20;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(253, 230, 138, 0.05)' : 'rgba(52, 211, 153, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (texHash(i + 21) - 0.5) * 6);
    ctx.stroke();
  }

  // Luminous jade water caustic ripples
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.16)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 12; i++) {
    const cx = texHash(i + 101) * s;
    const cy = texHash(i + 131) * s;
    const rx = 20 + texHash(i + 157) * 32;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, rx * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  return c;
}

function buildCharredCedarShoji() {
  const s = 256;
  const c = makeOffscreen(s, s);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#120d0d';
  ctx.fillRect(0, 0, s, s);

  // Charred yakisugi cedar woodgrain planks
  for (let y = 0; y < s; y += 2) {
    const v = 14 + Math.floor(texHash(y * 1.7) * 14);
    ctx.fillStyle = `rgb(${v + 4}, ${v}, ${v})`;
    ctx.fillRect(0, y, s, 2);
  }
  for (let x = 0; x < s; x += 64) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x, 0, 3, s);
    // Faint glowing ember fissure
    if (x % 128 === 0) {
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + 2, 0);
      ctx.lineTo(x + 5, 90);
      ctx.lineTo(x + 1, 180);
      ctx.lineTo(x + 3, s);
      ctx.stroke();
    }
  }
  // Shoji lattice shadow overlay
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.08)';
  ctx.lineWidth = 1;
  for (let y = 0; y < s; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(s, y);
    ctx.stroke();
  }
  return c;
}

function buildVeinedMarbleBrass() {
  const s = 256;
  const c = makeOffscreen(s, s);
  const ctx = c.getContext('2d');

  const cell = 64;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const isLight = (row + col) % 2 === 0;
      const x = col * cell;
      const y = row * cell;
      ctx.fillStyle = isLight ? '#d8d0be' : '#1b2432';
      ctx.fillRect(x, y, cell, cell);

      // Subtle marble veining
      ctx.strokeStyle = isLight ? 'rgba(100, 116, 139, 0.28)' : 'rgba(254, 243, 199, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + texHash(row * 11 + col) * 20, y);
      ctx.bezierCurveTo(
        x + 20, y + 22,
        x + 42, y + 40,
        x + 38 + texHash(col * 7 + row) * 22, y + cell
      );
      ctx.stroke();

      // Brushed brass inlay seam
      ctx.strokeStyle = 'rgba(180, 115, 28, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 0.7, y + 0.7, cell - 1.4, cell - 1.4);
    }
  }
  return c;
}

const BUILDERS = {
  'canto-1': buildRustedSteelGrating,
  'canto-2': buildFacetedGlacialIce,
  'canto-3': buildAshlarStoneMortar,
  'canto-4': buildMonochromeConcreteRain,
  'canto-5': buildBiolumeMembrane,
  'canto-6': buildGothicFlagstone,
  'canto-7': buildDamaskVelvetStone,
  'canto-8': buildSumieJadeWater,
  'canto-9': buildCharredCedarShoji,
  'canto-10': buildVeinedMarbleBrass,
};

export class CantoTextureAtlas {
  constructor() {
    this.canvases = new Map();
    this.patterns = new WeakMap(); // ctx -> Map<key, CanvasPattern>
  }

  _getCanvas(key) {
    if (this.canvases.has(key)) return this.canvases.get(key);
    let canvas = null;
    if (key === 'ditherNoise') {
      canvas = buildDitherNoise();
    } else if (BUILDERS[key]) {
      canvas = BUILDERS[key]();
    }
    if (canvas) this.canvases.set(key, canvas);
    return canvas;
  }

  warmCanto(ctx, cantoId) {
    if (!ctx) return;
    this.getPattern(ctx, 'ditherNoise');
    if (BUILDERS[cantoId]) this.getPattern(ctx, cantoId);
  }

  getPattern(ctx, key) {
    if (!ctx) return null;
    let ctxCache = this.patterns.get(ctx);
    if (!ctxCache) {
      ctxCache = new Map();
      this.patterns.set(ctx, ctxCache);
    }
    if (ctxCache.has(key)) return ctxCache.get(key);
    const canvas = this._getCanvas(key);
    if (!canvas) return null;
    const pat = ctx.createPattern(canvas, 'repeat');
    ctxCache.set(key, pat);
    return pat;
  }
}
