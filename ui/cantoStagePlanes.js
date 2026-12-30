/**
 * High-detail 7-Pass Architectural Canvas Engine for Limbus Company Cantos I–X.
 *
 * Pass 1 (0.08x): Multi-stop atmospheric vault / skybox + anti-banding dither + focal light source
 * Pass 2 (0.16x): Far monumental landmarks with atmospheric perspective tinting
 * Pass 3 (0.28x): Mid-far repeating colonnades / mezzanines / galleries + depth-fog band
 * Pass 4 (0.42x): Detailed central walkable spine (locked 1:1 with DivingThreatScale)
 * Pass 5 (0.50x): Cast shadow gobos (`multiply`) & volumetric god-rays / lighting (`screen`)
 * Pass 6 (0.35x/0.60x/1.05x): 3-depth environmental particles (rendered by CantoStage)
 * Pass 7 (0.82x): Ornate rim-lit foreground framing & category border motifs
 */

function pHash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function pTile(offset, tileH, totalH, drawFn) {
  const startY = -(((offset % tileH) + tileH) % tileH);
  let rowIndex = Math.floor(offset / tileH);
  for (let y = startY; y < totalH + tileH; y += tileH) {
    drawFn(y, rowIndex);
    rowIndex += 1;
  }
}

function fillTexturedRect(ctx, pattern, x, y, w, h, offsetY = 0, alpha = 1) {
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(0, -(((offsetY % 256) + 256) % 256));
  ctx.fillStyle = pattern;
  ctx.fillRect(x, y + (((offsetY % 256) + 256) % 256) - 256, w, h + 512);
  ctx.restore();
}

function drawTrefoilStencil(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.42, a - 0.5, a + 0.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// =============================================================================
// PASS 1 — MULTI-STOP ATMOSPHERIC VAULT / SKYBOX (0.08x)
// =============================================================================
export function drawPass1Vault(ctx, canto, w, h, offsetY, { time = 0, atlas = null, paintedPlate = null } = {}) {
  const pal = canto.palette;
  const cx = w * 0.5;

  // Deep multi-stop abyssal gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, pal.bgTop);
  grad.addColorStop(0.28, pal.bgMid);
  grad.addColorStop(0.68, pal.bgBottom);
  grad.addColorStop(1, pal.shadow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle anti-banding noise dither grain
  if (atlas) {
    const noise = atlas.getPattern(ctx, 'ditherNoise');
    if (noise) {
      ctx.save();
      ctx.fillStyle = noise;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  // Optional painted plate composite underneath live architectural passes
  if (paintedPlate) {
    const scale = Math.max(w / paintedPlate.naturalWidth, h / paintedPlate.naturalHeight);
    const dw = paintedPlate.naturalWidth * scale;
    const dh = paintedPlate.naturalHeight * scale;
    const dy = -((offsetY % dh) + dh) % dh;
    ctx.save();
    ctx.globalAlpha = 0.78;
    ctx.drawImage(paintedPlate, (w - dw) * 0.5, dy, dw, dh);
    if (dy > 0) ctx.drawImage(paintedPlate, (w - dw) * 0.5, dy - dh, dw, dh);
    ctx.restore();
  }

  // Distant focal light source per Canto
  const focalY = h * 0.22 - ((offsetY * 0.22) % (h * 0.5));
  switch (canto.id) {
    case 'canto-1': {
      const pulse = 0.14 + 0.08 * Math.abs(Math.sin(time * 2.1));
      const g = ctx.createRadialGradient(cx, focalY + 30, 8, cx, focalY + 30, w * 0.56);
      g.addColorStop(0, `rgba(217, 119, 6, ${pulse * 1.9})`);
      g.addColorStop(0.45, `rgba(120, 53, 15, ${pulse * 0.85})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'canto-2': {
      const g = ctx.createRadialGradient(cx, focalY, 12, cx, focalY, w * 0.54);
      g.addColorStop(0, 'rgba(245, 158, 11, 0.28)');
      g.addColorStop(0.35, 'rgba(56, 189, 248, 0.16)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'canto-3': {
      const g = ctx.createRadialGradient(cx, h * 0.26, 12, cx, h * 0.26, Math.min(w, h) * 0.65);
      g.addColorStop(0, 'rgba(250, 204, 21, 0.34)');
      g.addColorStop(0.38, 'rgba(220, 38, 38, 0.22)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'canto-4': {
      const g = ctx.createRadialGradient(cx, h * 0.46, 20, cx, h * 0.46, w * 0.55);
      g.addColorStop(0, 'rgba(16, 185, 129, 0.19)');
      g.addColorStop(0.5, 'rgba(234, 179, 8, 0.08)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'canto-5': {
      const pulse = 0.12 + 0.06 * Math.sin(time * 1.4);
      const g = ctx.createRadialGradient(cx, h * 0.56, 20, cx, h * 0.56, w * 0.58);
      g.addColorStop(0, `rgba(45, 212, 191, ${pulse * 1.7})`);
      g.addColorStop(0.5, `rgba(30, 27, 75, ${pulse * 0.7})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'canto-6': {
      const flash = Math.pow(Math.max(0, Math.sin(time * 0.95) * Math.sin(time * 5.3)), 18);
      const g = ctx.createRadialGradient(cx, h * 0.18, 16, cx, h * 0.18, w * 0.62);
      g.addColorStop(0, `rgba(192, 132, 252, ${0.14 + flash * 0.48})`);
      g.addColorStop(0.45, `rgba(126, 34, 206, ${0.09 + flash * 0.24})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'canto-7': {
      const g = ctx.createRadialGradient(cx, h * 0.24, 16, cx, h * 0.24, w * 0.6);
      g.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
      g.addColorStop(0.42, 'rgba(153, 27, 27, 0.24)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'canto-8': {
      // Soft misty moonlight above karst valley
      const moon = ctx.createRadialGradient(w * 0.72, h * 0.18, 10, w * 0.72, h * 0.18, Math.min(w, h) * 0.45);
      moon.addColorStop(0, 'rgba(253, 230, 138, 0.28)');
      moon.addColorStop(0.35, 'rgba(52, 211, 153, 0.14)');
      moon.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = moon;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'canto-9': {
      // Smoldering Hell Screen gold-leaf ember core
      const ember = 0.13 + 0.05 * Math.sin(time * 2.8);
      const g = ctx.createRadialGradient(cx, h * 0.34, 16, cx, h * 0.34, w * 0.56);
      g.addColorStop(0, `rgba(249, 115, 22, ${ember * 1.4})`);
      g.addColorStop(0.45, `rgba(225, 29, 72, ${ember * 0.95})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'canto-10': {
      // Oppressive sunlit alabaster Belle Epoque cupola sky
      const sun = ctx.createRadialGradient(cx, h * 0.06, 20, cx, h * 0.18, w * 0.72);
      sun.addColorStop(0, 'rgba(255, 249, 225, 0.62)');
      sun.addColorStop(0.36, 'rgba(254, 243, 199, 0.28)');
      sun.addColorStop(0.7, 'rgba(180, 83, 9, 0.12)');
      sun.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    default:
      break;
  }
}

// =============================================================================
// PASS 2 — FAR MONUMENTAL LANDMARKS (0.16x)
// =============================================================================
export function drawPass2Landmarks(ctx, canto, w, h, offsetY, { time = 0, atlas = null } = {}) {
  const cx = w * 0.5;
  ctx.save();

  switch (canto.id) {
    case 'canto-1': {
      // Riveted blast doors with faded L-Corp trefoil stencils & I-beam elevator trusses
      pTile(offsetY, 320, h, (y, idx) => {
        ctx.fillStyle = 'rgba(28, 20, 15, 0.72)';
        ctx.fillRect(w * 0.1, y + 24, w * 0.8, 260);
        ctx.strokeStyle = 'rgba(146, 94, 52, 0.34)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(w * 0.1, y + 24, w * 0.8, 260);
        // Double blast door seam & hazard strip
        ctx.beginPath();
        ctx.moveTo(cx, y + 24);
        ctx.lineTo(cx, y + 284);
        ctx.stroke();
        ctx.fillStyle = 'rgba(217, 119, 6, 0.2)';
        for (let hx = w * 0.12; hx < w * 0.88; hx += 28) {
          ctx.fillRect(hx, y + 266, 14, 12);
        }
        // Rivet rows
        ctx.fillStyle = 'rgba(180, 130, 82, 0.28)';
        for (let rx = w * 0.13; rx < w * 0.88; rx += 46) {
          ctx.beginPath();
          ctx.arc(rx, y + 34, 2.2, 0, Math.PI * 2);
          ctx.arc(rx, y + 258, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        // Faded Lobotomy Corp trefoil stencil
        if (idx % 2 === 0) {
          drawTrefoilStencil(ctx, cx, y + 148, 38, 'rgba(217, 119, 6, 0.16)');
          ctx.font = '700 13px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(217, 119, 6, 0.22)';
          ctx.fillText('L-CORP // BRANCH D-02', cx, y + 208);
        }
        // Rusted diagonal elevator cage truss
        ctx.strokeStyle = 'rgba(100, 68, 42, 0.28)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(w * 0.1, y + 24);
        ctx.lineTo(w * 0.24, y + 284);
        ctx.moveTo(w * 0.9, y + 24);
        ctx.lineTo(w * 0.76, y + 284);
        ctx.stroke();
      });
      break;
    }

    case 'canto-2': {
      // Art Deco gilded roulette chandeliers dissolving into translucent glacier walls
      const chY = h * 0.22 - (offsetY % 520) * 0.25;
      ctx.save();
      ctx.translate(cx, chY);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.34)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 140, 44, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 102, 30, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16 + time * 0.08;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(245, 158, 11, 0.36)' : 'rgba(185, 28, 28, 0.32)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 102, Math.sin(a) * 30);
        ctx.lineTo(Math.cos(a + 0.2) * 102, Math.sin(a + 0.2) * 30);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Faceted glacier cliff silhouettes
      pTile(offsetY, 340, h, (y, idx) => {
        ctx.fillStyle = 'rgba(16, 56, 86, 0.48)';
        ctx.beginPath();
        ctx.moveTo(0, y + 340);
        ctx.lineTo(w * 0.16, y + 60);
        ctx.lineTo(w * 0.3, y + 190);
        ctx.lineTo(w * 0.44, y + 40);
        ctx.lineTo(w * 0.58, y + 195);
        ctx.lineTo(w * 0.72, y + 30);
        ctx.lineTo(w * 0.86, y + 170);
        ctx.lineTo(w, y + 70);
        ctx.lineTo(w, y + 340);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.2)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        if (atlas && idx % 2 === 0) {
          fillTexturedRect(ctx, atlas.getPattern(ctx, 'canto-2'), 0, y, w * 0.22, 340, offsetY, 0.24);
          fillTexturedRect(ctx, atlas.getPattern(ctx, 'canto-2'), w * 0.78, y, w * 0.22, 340, offsetY, 0.24);
        }
      });
      break;
    }

    case 'canto-3': {
      // Fractured gothic stained-glass rose window with glowing lead-mullion tracery & burning rafters
      const roseY = h * 0.27 - (offsetY % 540) * 0.14;
      const r = Math.min(w, h) * 0.26;
      ctx.save();
      ctx.translate(cx, roseY);
      ctx.strokeStyle = 'rgba(234, 179, 8, 0.46)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        ctx.strokeStyle = 'rgba(18, 12, 10, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.18);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(220, 38, 38, 0.28)' : 'rgba(250, 204, 21, 0.22)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      // Jagged crack through rose window
      ctx.strokeStyle = 'rgba(255, 232, 180, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, -r * 0.5);
      ctx.lineTo(-r * 0.12, -r * 0.08);
      ctx.lineTo(r * 0.22, r * 0.14);
      ctx.lineTo(r * 0.68, r * 0.58);
      ctx.stroke();
      ctx.restore();

      // Burning cathedral ribs & rafters
      pTile(offsetY, 260, h, (y) => {
        ctx.strokeStyle = 'rgba(82, 24, 20, 0.65)';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(0, y + 20);
        ctx.quadraticCurveTo(cx, y + 180, w, y + 20);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.24)';
        ctx.lineWidth = 2;
        ctx.stroke();
      });
      break;
    }

    case 'canto-4': {
      // Rain-streaked brutalist K Corp monoliths & glowing emerald ampoule vat columns
      pTile(offsetY, 360, h, (y) => {
        for (const xf of [0.1, 0.24, 0.76, 0.9]) {
          const bx = w * xf - 28;
          ctx.fillStyle = 'rgba(18, 25, 34, 0.76)';
          ctx.fillRect(bx, y, 56, 360);
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(bx, y, 56, 360);
          if (xf === 0.24 || xf === 0.76) {
            // Glowing emerald K-Corp ampoule vat column
            const glow = 0.22 + 0.08 * Math.sin(time * 2 + xf * 10);
            ctx.fillStyle = `rgba(16, 185, 129, ${glow})`;
            ctx.fillRect(bx + 16, y + 36, 24, 288);
            ctx.strokeStyle = 'rgba(167, 243, 208, 0.32)';
            ctx.strokeRect(bx + 16, y + 36, 24, 288);
          }
        }
      });
      break;
    }

    case 'canto-5': {
      // Colossal calcified whale ribs & embedded splintered Pequod ship hull timbers
      pTile(offsetY, 290, h, (y, idx) => {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.2)';
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.ellipse(cx, y + 145, w * 0.48, 136, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.14)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, y + 145, w * 0.42, 112, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Embedded splintered Pequod timbers & mast rigging
        if (idx % 2 === 0) {
          ctx.save();
          ctx.translate(w * 0.14, y + 120);
          ctx.rotate(0.28);
          ctx.fillStyle = 'rgba(66, 38, 22, 0.65)';
          ctx.fillRect(-6, -70, 12, 140);
          ctx.fillRect(-28, -28, 56, 8);
          ctx.strokeStyle = 'rgba(214, 195, 161, 0.25)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-24, -24);
          ctx.lineTo(20, 62);
          ctx.stroke();
          ctx.restore();
        }
      });
      break;
    }

    case 'canto-6': {
      // Soaring Neo-Gothic mullioned lancet windows & portrait frames lit by violet lightning
      const flash = Math.pow(Math.max(0, Math.sin(time * 0.95) * Math.sin(time * 5.3)), 18);
      pTile(offsetY, 360, h, (y) => {
        for (const xf of [0.16, 0.5, 0.84]) {
          const wx = w * xf;
          ctx.fillStyle = `rgba(126, 34, 206, ${0.14 + flash * 0.5})`;
          ctx.beginPath();
          ctx.moveTo(wx - 40, y + 290);
          ctx.lineTo(wx - 40, y + 92);
          ctx.quadraticCurveTo(wx, y + 12, wx + 40, y + 92);
          ctx.lineTo(wx + 40, y + 290);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.2)';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          // Tracery cross-mullions
          ctx.beginPath();
          ctx.moveTo(wx, y + 48);
          ctx.lineTo(wx, y + 290);
          ctx.moveTo(wx - 40, y + 148);
          ctx.lineTo(wx + 40, y + 148);
          ctx.moveTo(wx - 40, y + 216);
          ctx.lineTo(wx + 40, y + 216);
          ctx.stroke();
        }
        // Torn tapestries / portrait frames
        ctx.strokeStyle = 'rgba(158, 122, 54, 0.24)';
        ctx.lineWidth = 2;
        ctx.strokeRect(w * 0.30, y + 110, 44, 62);
        ctx.strokeRect(w * 0.70 - 44, y + 110, 44, 62);
      });
      if (flash > 0.22) {
        ctx.strokeStyle = `rgba(243, 232, 255, ${flash * 0.85})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx + 42, 0);
        ctx.lineTo(cx + 12, h * 0.22);
        ctx.lineTo(cx + 36, h * 0.36);
        ctx.lineTo(cx - 8, h * 0.62);
        ctx.stroke();
      }
      break;
    }

    case 'canto-7': {
      // Victorian Ferris wheel spokes & striped circus peaks
      const wheelY = h * 0.29 - (offsetY % 620) * 0.1;
      const wr = Math.min(w, h) * 0.28;
      ctx.save();
      ctx.translate(cx, wheelY);
      ctx.rotate(time * 0.055);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, wr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, wr * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * wr, Math.sin(a) * wr);
        ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.62)' : 'rgba(244, 63, 94, 0.56)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * wr, Math.sin(a) * wr, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Striped circus pavilion peaks
      const peakBase = h * 0.58;
      ctx.fillStyle = 'rgba(88, 12, 22, 0.6)';
      ctx.beginPath();
      ctx.moveTo(0, peakBase);
      ctx.lineTo(w * 0.14, peakBase - 92);
      ctx.lineTo(w * 0.28, peakBase);
      ctx.lineTo(w * 0.72, peakBase);
      ctx.lineTo(w * 0.86, peakBase - 92);
      ctx.lineTo(w, peakBase);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'canto-8': {
      // Layered sumi-e ink-wash karst cliffs & tiered waterfall through paifang gate
      ctx.fillStyle = 'rgba(18, 28, 28, 0.82)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.28);
      ctx.quadraticCurveTo(w * 0.16, h * 0.06, w * 0.34, h * 0.36);
      ctx.lineTo(w * 0.38, h);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w, h);
      ctx.lineTo(w, h * 0.22);
      ctx.quadraticCurveTo(w * 0.82, h * 0.02, w * 0.66, h * 0.36);
      ctx.lineTo(w * 0.62, h);
      ctx.closePath();
      ctx.fill();

      // Tiered central jade-silver waterfall
      const wfGrad = ctx.createLinearGradient(cx - 56, 0, cx + 56, 0);
      wfGrad.addColorStop(0, 'rgba(52, 211, 153, 0)');
      wfGrad.addColorStop(0.5, 'rgba(167, 243, 208, 0.18)');
      wfGrad.addColorStop(1, 'rgba(52, 211, 153, 0)');
      ctx.fillStyle = wfGrad;
      ctx.fillRect(cx - 64, 0, 128, h);

      // Animated cascading water streaks
      ctx.strokeStyle = 'rgba(209, 250, 229, 0.22)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 14; i++) {
        const sx = cx - 40 + (i / 13) * 80;
        const sy = ((pHash(i + 7) * h + time * 95 + offsetY) % (h + 120)) - 60;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy + 64);
        ctx.stroke();
      }

      // Upturned-eave paifang pavilion gate silhouette
      const gy = h * 0.24 - (offsetY % 580) * 0.12;
      ctx.fillStyle = 'rgba(153, 27, 27, 0.55)';
      ctx.beginPath();
      ctx.moveTo(cx - 148, gy + 12);
      ctx.quadraticCurveTo(cx - 110, gy + 2, cx - 80, gy - 8);
      ctx.lineTo(cx + 80, gy - 8);
      ctx.quadraticCurveTo(cx + 110, gy + 2, cx + 148, gy + 12);
      ctx.lineTo(cx + 122, gy + 26);
      ctx.lineTo(cx - 122, gy + 26);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.36)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      break;
    }

    case 'canto-9': {
      // Charred shoin-zukuri cedar rafters & smoldering gold-leaf Hell Screen byobu panels
      pTile(offsetY, 320, h, (y, idx) => {
        // Byobu folding screen panels glowing in deep shadow
        for (let p = 0; p < 4; p++) {
          const px = w * 0.12 + p * (w * 0.195);
          ctx.fillStyle = idx % 2 === 0 ? 'rgba(68, 38, 12, 0.34)' : 'rgba(42, 16, 16, 0.38)';
          ctx.fillRect(px, y + 36, w * 0.17, 224);
          ctx.strokeStyle = 'rgba(234, 179, 8, 0.22)';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(px, y + 36, w * 0.17, 224);
          // Ember brush strokes across screen
          ctx.strokeStyle = 'rgba(225, 29, 72, 0.24)';
          ctx.beginPath();
          ctx.moveTo(px + 10, y + 200);
          ctx.quadraticCurveTo(px + w * 0.08, y + 120, px + w * 0.15, y + 80);
          ctx.stroke();
        }
        // Heavy charred cedar rafters
        ctx.fillStyle = 'rgba(10, 7, 8, 0.9)';
        ctx.fillRect(0, y, w, 24);
        ctx.fillStyle = 'rgba(249, 115, 22, 0.22)';
        ctx.fillRect(0, y + 23, w, 1.5);
      });
      break;
    }

    case 'canto-10': {
      // Monumental Parisian Belle Epoque iron-and-glass barrel-vault cupola
      const cupolaY = h * 0.1 - (offsetY % 620) * 0.06;
      const r = Math.max(w * 0.42, 320);
      ctx.save();
      ctx.translate(cx, cupolaY);
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = i === 0 ? 'rgba(254, 243, 199, 0.48)' : 'rgba(180, 83, 9, 0.34)';
        ctx.lineWidth = i === 0 ? 3.5 : 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * (1 - i * 0.14), 0, Math.PI);
        ctx.stroke();
      }
      for (let a = 0; a <= Math.PI; a += Math.PI / 10) {
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    default:
      break;
  }

  ctx.restore();
}

// =============================================================================
// PASS 3 — MID-FAR REPEATING COLONNADES & DEPTH FOG (0.28x)
// =============================================================================
export function drawPass3ColonnadesAndFog(ctx, canto, w, h, offsetY, { atlas = null } = {}) {
  const pal = canto.palette;
  const cx = w * 0.5;
  const sideW = Math.max(76, w * 0.16);
  const pat = atlas ? atlas.getPattern(ctx, canto.id) : null;

  ctx.save();
  pTile(offsetY, 260, h, (y) => {
    for (const side of [-1, 1]) {
      const x = side === -1 ? 0 : w - sideW;
      ctx.fillStyle = 'rgba(10, 8, 7, 0.52)';
      ctx.fillRect(x, y, sideW, 260);
      if (pat) fillTexturedRect(ctx, pat, x, y, sideW, 260, offsetY, 0.28);

      // Arched mezzanine alcove / gallery silhouette
      ctx.strokeStyle = `${pal.accent}3d`;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x + 10, y + 18, sideW - 20, 224);

      if (canto.id === 'canto-10') {
        // Curved brass-and-mahogany display alcove & featureless tailor mannequin silhouette
        ctx.fillStyle = 'rgba(180, 83, 9, 0.14)';
        ctx.fillRect(x + 12, y + 20, sideW - 24, 18);
        const mx = x + sideW * 0.5;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath();
        ctx.ellipse(mx, y + 118, 12, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(mx - 2, y + 140, 4, 58);
        ctx.fillRect(mx - 12, y + 196, 24, 4);
      } else if (canto.id === 'canto-9') {
        // Torn shoji lattice frames
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.18)';
        ctx.lineWidth = 1.2;
        for (let gy = y + 36; gy < y + 232; gy += 34) {
          ctx.beginPath();
          ctx.moveTo(x + 12, gy);
          ctx.lineTo(x + sideW - 12, gy);
          ctx.stroke();
        }
      } else if (canto.id === 'canto-8') {
        // Vermilion lacquer garden colonnade posts
        ctx.fillStyle = 'rgba(153, 27, 27, 0.45)';
        ctx.fillRect(side === -1 ? sideW - 24 : x + 8, y, 16, 260);
      } else if (canto.id === 'canto-7') {
        // Gilded velvet drapery swags
        ctx.fillStyle = 'rgba(153, 27, 27, 0.36)';
        ctx.beginPath();
        ctx.moveTo(x + 8, y);
        ctx.quadraticCurveTo(x + sideW * 0.5, y + 72, x + sideW - 8, y);
        ctx.lineTo(x + sideW - 8, y + 40);
        ctx.lineTo(x + 8, y + 40);
        ctx.closePath();
        ctx.fill();
      }
    }
  });

  // Soft translucent atmospheric depth-fog band separating far architecture from walkway
  const fog = ctx.createLinearGradient(0, 0, w, 0);
  fog.addColorStop(0, `${pal.shadow}aa`);
  fog.addColorStop(0.28, `${pal.bgMid}36`);
  fog.addColorStop(0.5, 'rgba(0,0,0,0)');
  fog.addColorStop(0.72, `${pal.bgMid}36`);
  fog.addColorStop(1, `${pal.shadow}aa`);
  ctx.fillStyle = fog;
  ctx.fillRect(0, 0, w, h);

  // Subtle central halo fog for depth separation behind Sinner
  const centerMist = ctx.createLinearGradient(0, h * 0.15, 0, h);
  centerMist.addColorStop(0, `${pal.bgMid}00`);
  centerMist.addColorStop(0.65, `${pal.bgMid}28`);
  centerMist.addColorStop(1, `${pal.shadow}55`);
  ctx.fillStyle = centerMist;
  ctx.fillRect(cx - 220, 0, 440, h);
  ctx.restore();
}

// =============================================================================
// PASS 4 — DETAILED CENTRAL WALKABLE SPINE (0.42x, synced 1:1 with Threat Scale)
// =============================================================================
export function drawPass4WalkSpine(
  ctx,
  canto,
  w,
  h,
  offsetY,
  { time = 0, atlas = null, footsteps = [], worldScrollY = 0 } = {}
) {
  const cx = w * 0.5;
  const spineW = Math.min(264, Math.max(152, w * 0.34));
  const left = cx - spineW * 0.5;
  const pat = atlas ? atlas.getPattern(ctx, canto.id) : null;

  ctx.save();

  // Base carved causeway backing
  ctx.fillStyle = 'rgba(10, 8, 7, 0.84)';
  ctx.fillRect(left, 0, spineW, h);

  if (pat && canto.id !== 'canto-9') {
    fillTexturedRect(ctx, pat, left, 0, spineW, h, offsetY, canto.id === 'canto-10' ? 0.88 : 0.72);
  }

  switch (canto.id) {
    case 'canto-1': {
      // Rusted steel catwalk with bio-organic roots & bruised apple motifs
      pTile(offsetY, 132, h, (y, idx) => {
        ctx.fillStyle = 'rgba(42, 30, 22, 0.45)';
        ctx.fillRect(left, y, spineW, 10);
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(left + 4, y + 4, spineW - 8, 124);
        // Bio-organic gnarled root curling across steel grate
        ctx.strokeStyle = 'rgba(84, 52, 32, 0.76)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(left, y + 28);
        ctx.bezierCurveTo(left + 58, y + 54, cx - 22, y + 18, cx + 32, y + 74);
        ctx.stroke();
        if (idx % 2 === 0) {
          // Bruised apple motif etched near side rail
          ctx.fillStyle = 'rgba(122, 32, 32, 0.65)';
          ctx.beginPath();
          ctx.arc(left + 28, y + 92, 9, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      break;
    }

    case 'canto-2': {
      // Carved glacial ice stairs with snow-dusted crimson velvet stair runner
      const runnerW = spineW * 0.46;
      ctx.fillStyle = 'rgba(127, 29, 29, 0.68)';
      ctx.fillRect(cx - runnerW * 0.5, 0, runnerW, h);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - runnerW * 0.5 + 3, -4, runnerW - 6, h + 8);
      pTile(offsetY, 66, h, (y) => {
        ctx.fillStyle = 'rgba(224, 242, 254, 0.16)';
        ctx.fillRect(left + 2, y, spineW - 4, 4);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, y + 66);
        ctx.lineTo(left + spineW, y + 66);
        ctx.stroke();
      });
      break;
    }

    case 'canto-3': {
      // Stone crypt steps lined with hammered iron Inquisition nails & wax candelabras
      pTile(offsetY, 66, h, (y, idx) => {
        ctx.fillStyle = 'rgba(234, 179, 8, 0.1)';
        ctx.fillRect(left + 4, y + 2, spineW - 8, 4);
        ctx.fillStyle = 'rgba(127, 29, 29, 0.25)';
        ctx.fillRect(left + 4, y + 60, spineW - 8, 4);
        // Hammered iron nails along flanks
        if (idx % 2 === 0) {
          ctx.fillStyle = '#52525b';
          ctx.fillRect(left + 12, y + 24, 14, 3.5);
          ctx.fillRect(left + spineW - 26, y + 24, 14, 3.5);
          // Warm wax candelabra glow
          ctx.fillStyle = 'rgba(250, 204, 21, 0.5)';
          ctx.beginPath();
          ctx.arc(left + 16, y + 48, 3.2, 0, Math.PI * 2);
          ctx.arc(left + spineW - 16, y + 48, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      break;
    }

    case 'canto-4': {
      // Suspended broken mirror panels where EACH shard clips an internal golden wheatfield & ginkgo reflection!
      pTile(offsetY, 132, h, (y, idx) => {
        const panelY = y + 10;
        const panelH = 112;
        ctx.save();
        // Jagged mirror shard polygon
        ctx.beginPath();
        const tilt = (pHash(idx * 3 + 1) - 0.5) * 14;
        ctx.moveTo(left + 10 + tilt, panelY + 6);
        ctx.lineTo(left + spineW - 12, panelY);
        ctx.lineTo(left + spineW - 8 - tilt, panelY + panelH - 8);
        ctx.lineTo(left + 14, panelY + panelH);
        ctx.closePath();

        // Clip interior strictly to the mirror shard
        ctx.save();
        ctx.clip();
        const wg = ctx.createLinearGradient(0, panelY, 0, panelY + panelH);
        wg.addColorStop(0, '#362f18');
        wg.addColorStop(0.45, '#856a21');
        wg.addColorStop(1, '#d4a62a');
        ctx.fillStyle = wg;
        ctx.fillRect(left, panelY, spineW, panelH);

        // Swaying golden wheat stalks inside the clipped mirror reflection
        const sway = Math.sin(time * 1.4 + idx) * 6;
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
        ctx.lineWidth = 1.6;
        for (let s = 0; s < 14; s++) {
          const sx = left + 18 + (s / 13) * (spineW - 36);
          ctx.beginPath();
          ctx.moveTo(sx, panelY + panelH + 4);
          ctx.quadraticCurveTo(sx + sway * 0.6, panelY + panelH * 0.5, sx + sway, panelY + 18 + pHash(idx + s) * 28);
          ctx.stroke();
        }
        // Floating reflected ginkgo fan leaf
        ctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
        const gx = cx + Math.sin(time * 0.9 + idx * 2) * 32;
        const gy = panelY + 34 + (pHash(idx + 5) * 36);
        ctx.beginPath();
        ctx.arc(gx, gy, 6.5, Math.PI * 0.9, Math.PI * 2.1);
        ctx.lineTo(gx, gy + 7);
        ctx.closePath();
        ctx.fill();

        // Cool monochrome glass sheen streak across shard
        ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
        ctx.beginPath();
        ctx.moveTo(left + 20, panelY + panelH);
        ctx.lineTo(left + 58, panelY);
        ctx.lineTo(left + 84, panelY);
        ctx.lineTo(left + 46, panelY + panelH);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Emerald/silver beveled glass rim
        ctx.strokeStyle = 'rgba(167, 243, 208, 0.58)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      });
      break;
    }

    case 'canto-5': {
      // Wet cartilaginous causeway with foaming brine pools & pulsing cyan vein borders
      const pulse = 0.42 + 0.25 * Math.sin(time * 2.2);
      ctx.strokeStyle = `rgba(45, 212, 191, ${pulse})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(left + 6, 0);
      ctx.lineTo(left + 6, h);
      ctx.moveTo(left + spineW - 6, 0);
      ctx.lineTo(left + spineW - 6, h);
      ctx.stroke();
      pTile(offsetY, 132, h, (y) => {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, y + 66, spineW * 0.34, 22, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
      break;
    }

    case 'canto-6': {
      // Tattered violet heraldic runner on wet cracked flagstones
      const runnerW = spineW * 0.42;
      ctx.fillStyle = 'rgba(59, 24, 96, 0.55)';
      ctx.fillRect(cx - runnerW * 0.5, 0, runnerW, h);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - runnerW * 0.5 + 4, -2, runnerW - 8, h + 4);
      pTile(offsetY, 66, h, (y) => {
        ctx.fillStyle = 'rgba(241, 245, 249, 0.08)';
        ctx.fillRect(left + 4, y + 2, spineW - 8, 3);
      });
      break;
    }

    case 'canto-7': {
      // Damask blood-red parade ramp bordered by gilded carnival rails & rose thorns
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(left + 5, 0);
      ctx.lineTo(left + 5, h);
      ctx.moveTo(left + spineW - 5, 0);
      ctx.lineTo(left + spineW - 5, h);
      ctx.stroke();
      pTile(offsetY, 132, h, (y) => {
        // Thorny blood-rose garland notches along edge
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(left + 6, y + 20);
        ctx.quadraticCurveTo(left + 26, y + 66, left + 6, y + 112);
        ctx.moveTo(left + spineW - 6, y + 20);
        ctx.quadraticCurveTo(left + spineW - 26, y + 66, left + spineW - 6, y + 112);
        ctx.stroke();
      });
      break;
    }

    case 'canto-8': {
      // Reflective jade water trench flanked by vermilion-lacquer bridge rails & lotus pads
      ctx.fillStyle = 'rgba(153, 27, 27, 0.85)';
      ctx.fillRect(left, 0, 10, h);
      ctx.fillRect(left + spineW - 10, 0, 10, h);
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(left + 2, -2, 6, h + 4);
      ctx.strokeRect(left + spineW - 8, -2, 6, h + 4);

      pTile(offsetY, 132, h, (y, idx) => {
        // Carved white-marble stepping stone
        ctx.fillStyle = 'rgba(228, 224, 210, 0.24)';
        ctx.fillRect(cx - spineW * 0.34, y + 26, spineW * 0.68, 80);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(cx - spineW * 0.34, y + 26, spineW * 0.68, 80);

        // Lotus pad & faint koi ripple in flanking water
        const lx = idx % 2 === 0 ? left + 28 : left + spineW - 28;
        ctx.fillStyle = 'rgba(22, 101, 52, 0.72)';
        ctx.beginPath();
        ctx.arc(lx, y + 66, 10, 0.2, Math.PI * 1.9);
        ctx.lineTo(lx, y + 66);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(110, 231, 183, 0.3)';
        ctx.beginPath();
        ctx.ellipse(lx, y + 66, 15 + Math.sin(time * 2 + idx) * 2.5, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
      break;
    }

    case 'canto-9': {
      // Dark void behind spider-silk suspension walkway
      ctx.fillStyle = 'rgba(5, 5, 7, 0.92)';
      ctx.fillRect(left, 0, spineW, h);

      // Arterial-crimson vertical warp cables
      const warps = 7;
      for (let i = 0; i < warps; i++) {
        const wx = left + 10 + (i / (warps - 1)) * (spineW - 20);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(225, 29, 72, 0.65)' : 'rgba(203, 213, 225, 0.28)';
        ctx.lineWidth = i === 0 || i === warps - 1 ? 2.4 : 1.3;
        ctx.beginPath();
        ctx.moveTo(wx, 0);
        ctx.lineTo(wx, h);
        ctx.stroke();
      }

      // Shimmering silver & crimson cross-threads that visibly pluck/vibrate near active footsteps
      pTile(offsetY, 44, h, (y) => {
        let pluckOffset = 0;
        for (const f of footsteps) {
          const fy = f.spawnScreenY - (worldScrollY - f.spawnWorldY) * 0.42;
          const dist = Math.abs(y - fy);
          if (dist < 62) {
            const amp = (1 - dist / 62) * (1 - f.age / f.maxAge) * 14;
            pluckOffset += Math.sin(f.age * 42) * amp;
          }
        }
        ctx.strokeStyle = Math.abs(pluckOffset) > 0.6 ? 'rgba(255, 160, 170, 0.85)' : 'rgba(203, 213, 225, 0.36)';
        ctx.lineWidth = Math.abs(pluckOffset) > 0.6 ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.moveTo(left + 10, y);
        ctx.quadraticCurveTo(cx, y + pluckOffset, left + spineW - 10, y);
        ctx.stroke();
      });
      break;
    }

    case 'canto-10': {
      // Checkered marble & ribbed brass escalator treads with brushed brass balustrades
      ctx.fillStyle = '#b45309';
      ctx.fillRect(left, 0, 8, h);
      ctx.fillRect(left + spineW - 8, 0, 8, h);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(left + 8, 0, 2, h);
      ctx.fillRect(left + spineW - 10, 0, 2, h);

      pTile(offsetY, 22, h, (y, idx) => {
        // Subtle escalator groove sheen every tread
        ctx.fillStyle = idx % 6 === 0 ? 'rgba(180, 83, 9, 0.24)' : 'rgba(15, 23, 42, 0.14)';
        ctx.fillRect(left + 10, y, spineW - 20, 2);
      });
      break;
    }

    default:
      break;
  }

  // Crisp left/right outer stone/brass trim framing the walkable spine
  ctx.strokeStyle = `${canto.palette.accent}66`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, 0);
  ctx.lineTo(left, h);
  ctx.moveTo(left + spineW, 0);
  ctx.lineTo(left + spineW, h);
  ctx.stroke();

  ctx.restore();
}

// =============================================================================
// PASS 5 — CAST SHADOW GOBOS (`multiply`) & VOLUMETRIC LIGHTING (`screen`) (0.50x)
// =============================================================================
export function drawPass5GobosAndVolumetrics(ctx, canto, w, h, offsetY, { time = 0, isDiving = false } = {}) {
  const cx = w * 0.5;
  const boost = isDiving ? 1.25 : 1.0;

  // --- Cast Shadow Gobos (`multiply`) ---
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  if (canto.id === 'canto-10') {
    // Slow sweeping clockwork pendulum shadow gobo across marble atrium floor
    const angle = Math.sin(time * 0.52) * 0.36;
    ctx.translate(cx, -40);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    ctx.fillRect(-14, 0, 28, h * 1.35);
    ctx.beginPath();
    ctx.arc(0, h * 0.68, 52, 0, Math.PI * 2);
    ctx.fill();
  } else if (canto.id === 'canto-1' || canto.id === 'canto-3' || canto.id === 'canto-6' || canto.id === 'canto-9') {
    // Architectural bar / rafter / window-mullion shadow bands passing overhead
    pTile(offsetY, 220, h, (y) => {
      ctx.fillStyle = 'rgba(8, 6, 5, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + 36);
      ctx.lineTo(w, y + 66);
      ctx.lineTo(0, y + 30);
      ctx.closePath();
      ctx.fill();
    });
  }
  ctx.restore();

  // --- Volumetric God-Rays & Lighting Pools (`screen`) ---
  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  if (canto.id === 'canto-10') {
    // Oppressive diagonal shafts of Belle Epoque alabaster sunlight
    for (let i = -2; i <= 2; i++) {
      const rx = cx + i * (w * 0.16);
      const rg = ctx.createLinearGradient(rx - 90, 0, rx + 90, h);
      rg.addColorStop(0, `rgba(255, 248, 220, ${0.14 * boost})`);
      rg.addColorStop(0.65, `rgba(254, 243, 199, ${0.06 * boost})`);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(rx - 52, 0);
      ctx.lineTo(rx + 28, 0);
      ctx.lineTo(rx + 180, h);
      ctx.lineTo(rx + 42, h);
      ctx.closePath();
      ctx.fill();
    }
  } else if (canto.id === 'canto-1') {
    // Rotating amber emergency cage beacon cone
    const coneAngle = Math.sin(time * 1.15) * 0.55;
    ctx.translate(cx, h * 0.08);
    ctx.rotate(coneAngle);
    const cg = ctx.createLinearGradient(0, 0, 0, h * 0.9);
    cg.addColorStop(0, `rgba(245, 158, 11, ${0.22 * boost})`);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-190, h * 0.9);
    ctx.lineTo(190, h * 0.9);
    ctx.closePath();
    ctx.fill();
  } else if (canto.id === 'canto-4') {
    // Soft emerald mist rays
    for (const sx of [w * 0.25, w * 0.75]) {
      const eg = ctx.createLinearGradient(sx, 0, sx, h * 0.85);
      eg.addColorStop(0, `rgba(16, 185, 129, ${0.14 * boost})`);
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eg;
      ctx.fillRect(sx - 56, 0, 112, h * 0.85);
    }
  } else if (canto.id === 'canto-8') {
    // Warm golden palace lantern pools over jade mist
    pTile(offsetY, 320, h, (y) => {
      for (const lx of [w * 0.14, w * 0.86]) {
        const lg = ctx.createRadialGradient(lx, y + 120, 6, lx, y + 120, 120);
        lg.addColorStop(0, `rgba(253, 230, 138, ${0.2 * boost})`);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.fillRect(lx - 120, y, 240, 240);
      }
    });
  } else if (canto.id === 'canto-7') {
    // Warm crimson-gold carnival spotlight cones
    for (const sx of [w * 0.2, w * 0.8]) {
      const lg = ctx.createRadialGradient(sx, h * 0.35, 10, sx, h * 0.35, 210);
      lg.addColorStop(0, `rgba(251, 191, 36, ${0.12 * boost})`);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(sx - 210, h * 0.35 - 210, 420, 420);
    }
  } else if (canto.id === 'canto-9') {
    // Smoldering Hell Screen ember light shaft
    const sg = ctx.createLinearGradient(cx, 0, cx, h);
    sg.addColorStop(0, `rgba(249, 115, 22, ${0.1 * boost})`);
    sg.addColorStop(0.5, `rgba(225, 29, 72, ${0.07 * boost})`);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(cx - 170, 0, 340, h);
  }
  ctx.restore();
}

// =============================================================================
// PASS 7 — ORNATE RIM-LIT FOREGROUND FRAMING (0.82x)
// =============================================================================
export function drawPass7RimLitForeground(
  ctx,
  canto,
  w,
  h,
  offsetY,
  { time = 0, activeCategoryId = 'projectmoon', lockedCantoId = 'auto' } = {}
) {
  const pal = canto.palette;
  const edgeW = Math.min(72, Math.max(26, w * 0.055));

  ctx.save();
  pTile(offsetY, 340, h, (y, idx) => {
    for (const side of [-1, 1]) {
      const x = side === -1 ? 0 : w - edgeW;
      const innerEdge = side === -1 ? edgeW : w - edgeW;

      // Dark foreground silhouette pillar
      ctx.fillStyle = pal.shadow;
      ctx.fillRect(x, y, edgeW, 340);

      // Crisp 1.5px Canto-colored rim highlight along the inner edge
      ctx.strokeStyle = `${pal.accent}8c`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(innerEdge, y);
      ctx.lineTo(innerEdge, y + 340);
      ctx.stroke();

      // Ornate foreground prop hanging off inner rim (swaying lanterns, chains, cobwebs, scrollwork)
      const sway = Math.sin(time * 1.15 + idx + (side === -1 ? 0 : Math.PI)) * 5.5;
      if (canto.id === 'canto-8') {
        // Swaying hexagonal silk palace lantern
        const lx = innerEdge + (side === -1 ? 18 : -18) + sway;
        const ly = y + 96;
        ctx.strokeStyle = '#d4a350';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(innerEdge, y + 54);
        ctx.lineTo(lx, ly - 16);
        ctx.stroke();
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(lx - 9, ly - 14, 18, 26);
        ctx.strokeStyle = '#fde68a';
        ctx.strokeRect(lx - 9, ly - 14, 18, 26);
      } else if (canto.id === 'canto-9') {
        // Dew-beaded cobweb canopy filaments
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
        ctx.lineWidth = 1;
        for (let f = 0; f < 4; f++) {
          ctx.beginPath();
          ctx.moveTo(innerEdge, y + f * 30);
          ctx.quadraticCurveTo(innerEdge + (side === -1 ? 24 : -24), y + f * 30 + 28, innerEdge, y + f * 30 + 62);
          ctx.stroke();
        }
      } else if (canto.id === 'canto-1' || canto.id === 'canto-3') {
        // Hanging industrial cable / iron chain
        ctx.strokeStyle = canto.id === 'canto-1' ? 'rgba(180, 120, 60, 0.48)' : 'rgba(161, 161, 170, 0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(innerEdge + (side === -1 ? 10 : -10), y);
        ctx.quadraticCurveTo(innerEdge + (side === -1 ? 16 : -16) + sway, y + 170, innerEdge + (side === -1 ? 10 : -10), y + 340);
        ctx.stroke();
      } else if (canto.id === 'canto-10') {
        // Belle Epoque brass column capital & filigree scroll
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 2;
        ctx.strokeRect(side === -1 ? innerEdge - 10 : innerEdge, y + 12, 10, 316);
      } else if (canto.id === 'canto-7') {
        // Wrought-iron carnival lamp arm
        const lx = innerEdge + (side === -1 ? 16 : -16);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(lx, y + 120, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (canto.id === 'canto-6') {
        // Swaying wrought-iron chandelier silhouette fragment
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.4)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(innerEdge, y + 80);
        ctx.lineTo(innerEdge + (side === -1 ? 22 : -22) + sway, y + 116);
        ctx.stroke();
      }
    }
  });

  // Subtle category border motif when Canto stage is in Auto mode
  if (lockedCantoId === 'auto' && activeCategoryId === 'lobotomy') {
    pTile(offsetY * 0.5, 220, h, (y) => {
      ctx.fillStyle = 'rgba(217, 119, 6, 0.16)';
      ctx.fillRect(0, y, 8, 12);
      ctx.fillRect(w - 8, y, 8, 12);
    });
  } else if (lockedCantoId === 'auto' && activeCategoryId === 'ruina') {
    pTile(offsetY * 0.5, 260, h, (y) => {
      ctx.fillStyle = 'rgba(243, 197, 88, 0.24)';
      ctx.fillRect(4, y + 40, 6, 18);
      ctx.fillRect(w - 10, y + 40, 6, 18);
    });
  }

  ctx.restore();
}
