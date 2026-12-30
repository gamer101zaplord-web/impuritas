/**
 * High-detail 5-plane painterly architectural renderers for Cantos I–X.
 * Plane 1 (0.10x): Abyssal Skybox & Monumental Vista
 * Plane 2 (0.24x): Multi-Story Distant Megastructures + Atmospheric Depth Fog
 * Plane 3 (0.42x): Textured Central Descent Spine (locked 1:1 with Threat Scale)
 * Plane 4 (0.58x): Flanking Inner Props & Volumetric Lighting/Mist
 * Plane 5 (0.82x): Ornate Foreground Silhouette Pillars & Category Border Accents
 */

const PLANE_TILE_H = 320;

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

export function drawPlane1Skybox(ctx, canto, w, h, offsetY, { time, phase }) {
  const pal = canto.palette;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, pal.bgTop);
  grad.addColorStop(0.52, pal.bgMid);
  grad.addColorStop(1, pal.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const t = time;

  switch (canto.id) {
    case 'canto-1': {
      // Rusted bunker vault & pulsing amber warning beacon shaft
      pTile(offsetY, 260, h, (y, idx) => {
        ctx.fillStyle = 'rgba(34, 22, 16, 0.58)';
        ctx.fillRect(w * 0.05, y, w * 0.9, 20);
        ctx.fillStyle = 'rgba(18, 13, 10, 0.72)';
        ctx.fillRect(w * 0.12, y + 48, w * 0.76, 174);
        ctx.strokeStyle = 'rgba(110, 74, 48, 0.24)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(w * 0.12, y + 48, w * 0.76, 174);
        if (idx % 2 === 0) {
          ctx.fillStyle = 'rgba(217, 119, 6, 0.12)';
          ctx.font = '700 20px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('L-CORP // BRANCH D-02', cx, y + 140);
        }
      });
      const flicker = 0.08 + 0.06 * Math.abs(Math.sin(t * 7.2) * Math.sin(t * 1.9));
      const beacon = ctx.createRadialGradient(cx, h * 0.22, 10, cx, h * 0.22, w * 0.55);
      beacon.addColorStop(0, `rgba(217, 119, 6, ${flicker * 2.5})`);
      beacon.addColorStop(0.5, `rgba(120, 53, 15, ${flicker * 1.1})`);
      beacon.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = beacon;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'canto-2': {
      // Casino neon horizon fading down into glacial cyan ice cavern dome
      const neonY = h * 0.14 - (offsetY % (h * 1.4)) * 0.28;
      const neonGlow = ctx.createRadialGradient(cx, neonY, 12, cx, neonY, w * 0.42);
      neonGlow.addColorStop(0, 'rgba(245, 158, 11, 0.26)');
      neonGlow.addColorStop(0.5, 'rgba(56, 189, 248, 0.12)');
      neonGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = neonGlow;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(245, 158, 11, 0.24)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, neonY, 68, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.beginPath();
      ctx.arc(cx, neonY, 92, Math.PI, 0);
      ctx.stroke();

      pTile(offsetY, 310, h, (y) => {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.beginPath();
        ctx.moveTo(0, y + 310);
        ctx.lineTo(w * 0.22, y + 72);
        ctx.lineTo(cx, y + 12);
        ctx.lineTo(w * 0.78, y + 72);
        ctx.lineTo(w, y + 310);
        ctx.closePath();
        ctx.fill();
      });
      break;
    }

    case 'canto-3': {
      // Burning stained-glass rose window radiating cathedral gold & crimson
      const roseY = h * 0.26 - (offsetY % 540) * 0.1;
      const r = Math.min(w, h) * 0.26;
      const glow = ctx.createRadialGradient(cx, roseY, r * 0.08, cx, roseY, r * 2.1);
      glow.addColorStop(0, 'rgba(250, 204, 21, 0.26)');
      glow.addColorStop(0.45, 'rgba(220, 38, 38, 0.18)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(cx, roseY);
      ctx.strokeStyle = 'rgba(234, 179, 8, 0.34)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.18);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(220, 38, 38, 0.18)' : 'rgba(234, 179, 8, 0.14)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, r * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'canto-4': {
      // Rain-streaked K Corp monolith void + soft emerald core + sunlit wheat horizon
      const core = ctx.createRadialGradient(cx, h * 0.52, 18, cx, h * 0.52, w * 0.5);
      core.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
      core.addColorStop(0.55, 'rgba(234, 179, 8, 0.07)');
      core.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = core;
      ctx.fillRect(0, 0, w, h);

      // Towering monolith silhouettes
      ctx.fillStyle = 'rgba(15, 23, 30, 0.65)';
      ctx.fillRect(w * 0.08, 0, w * 0.14, h);
      ctx.fillRect(w * 0.78, 0, w * 0.14, h);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 36; i++) {
        const rx = pHash(i + 7) * w;
        const ry = ((pHash(i + 41) * h + t * 230 + offsetY) % (h + 90)) - 45;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 2, ry + 48);
        ctx.stroke();
      }
      break;
    }

    case 'canto-5': {
      // Pallid whale cavernous rib-vault ceiling + bioluminescent abyss
      pTile(offsetY, 270, h, (y, idx) => {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.11)';
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.ellipse(cx, y + 135, w * 0.48, 130, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.08)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, y + 135, w * 0.42, 108, 0, 0, Math.PI * 2);
        ctx.stroke();
        if (idx % 2 === 0) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
          ctx.fillRect(w * 0.08, y + 90, w * 0.18, 14);
          ctx.fillRect(w * 0.74, y + 165, w * 0.18, 14);
        }
      });
      const bio = 0.1 + 0.05 * Math.sin(t * 1.9);
      const glow = ctx.createRadialGradient(cx, h * 0.62, 16, cx, h * 0.62, w * 0.48);
      glow.addColorStop(0, `rgba(45, 212, 191, ${bio * 1.6})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'canto-6': {
      // Stormy Wuthering Heights lancet windows & intermittent violet lightning
      const flash = Math.pow(Math.max(0, Math.sin(t * 1.1) * Math.sin(t * 5.7)), 14);
      pTile(offsetY, 340, h, (y) => {
        for (const xf of [0.18, 0.5, 0.82]) {
          const wx = w * xf;
          ctx.fillStyle = `rgba(126, 34, 206, ${0.14 + flash * 0.48})`;
          ctx.beginPath();
          ctx.moveTo(wx - 34, y + 260);
          ctx.lineTo(wx - 34, y + 86);
          ctx.quadraticCurveTo(wx, y + 12, wx + 34, y + 86);
          ctx.lineTo(wx + 34, y + 260);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(241, 245, 249, 0.16)';
          ctx.lineWidth = 2;
          ctx.stroke();
          // Lancet mullions
          ctx.beginPath();
          ctx.moveTo(wx, y + 48);
          ctx.lineTo(wx, y + 260);
          ctx.moveTo(wx - 34, y + 146);
          ctx.lineTo(wx + 34, y + 146);
          ctx.stroke();
        }
      });
      if (flash > 0.2) {
        ctx.fillStyle = `rgba(216, 180, 254, ${flash * 0.22})`;
        ctx.fillRect(0, 0, w, h);
      }
      break;
    }

    case 'canto-7': {
      // Nocturnal La Manchaland skyline: towering Ferris wheel & striped circus peaks
      const wheelY = h * 0.31 - (offsetY % 620) * 0.08;
      const wr = Math.min(w, h) * 0.27;
      const glow = ctx.createRadialGradient(cx, wheelY, 10, cx, wheelY, wr * 1.9);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.2)');
      glow.addColorStop(0.55, 'rgba(153, 27, 27, 0.2)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(cx, wheelY);
      ctx.rotate(t * 0.065);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, wr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, wr * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * wr, Math.sin(a) * wr);
        ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.52)' : 'rgba(244, 63, 94, 0.45)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * wr, Math.sin(a) * wr, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.fillStyle = 'rgba(127, 29, 29, 0.28)';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.58);
      ctx.lineTo(w * 0.14, h * 0.22);
      ctx.lineTo(w * 0.3, h * 0.58);
      ctx.moveTo(w * 0.7, h * 0.58);
      ctx.lineTo(w * 0.86, h * 0.2);
      ctx.lineTo(w, h * 0.58);
      ctx.fill();
      break;
    }

    case 'canto-8': {
      // Hong Yuan moonlit ink-wash mountain peaks & cascading jade waterfall
      const moon = ctx.createRadialGradient(cx, h * 0.18, 6, cx, h * 0.18, 130);
      moon.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
      moon.addColorStop(0.4, 'rgba(52, 211, 153, 0.14)');
      moon.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = moon;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(254, 243, 199, 0.24)';
      ctx.beginPath();
      ctx.arc(cx, h * 0.18, 42, 0, Math.PI * 2);
      ctx.fill();

      pTile(offsetY, 340, h, (y) => {
        ctx.fillStyle = 'rgba(18, 28, 30, 0.72)';
        ctx.beginPath();
        ctx.moveTo(0, y + 340);
        ctx.lineTo(w * 0.24, y + 95);
        ctx.lineTo(w * 0.36, y + 210);
        ctx.lineTo(w * 0.4, y + 340);
        ctx.moveTo(w, y + 340);
        ctx.lineTo(w * 0.76, y + 80);
        ctx.lineTo(w * 0.64, y + 200);
        ctx.lineTo(w * 0.6, y + 340);
        ctx.fill();
      });

      const fallGrad = ctx.createLinearGradient(cx, 0, cx, h);
      fallGrad.addColorStop(0, 'rgba(52, 211, 153, 0.16)');
      fallGrad.addColorStop(0.5, 'rgba(209, 250, 229, 0.11)');
      fallGrad.addColorStop(1, 'rgba(52, 211, 153, 0.2)');
      ctx.fillStyle = fallGrad;
      ctx.fillRect(cx - w * 0.11, 0, w * 0.22, h);

      ctx.strokeStyle = 'rgba(209, 250, 229, 0.18)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const sx = cx - w * 0.095 + i * (w * 0.021);
        const sy = ((i * 64 + t * 145 + offsetY) % (h + 130)) - 65;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy + 78);
        ctx.stroke();
      }
      break;
    }

    case 'canto-9': {
      // Smoldering Hell Screen gold-leaf abyss & burning estate roof void
      const heat = ctx.createRadialGradient(cx, h * 0.85, 24, cx, h * 0.85, w * 0.58);
      heat.addColorStop(0, 'rgba(225, 29, 72, 0.28)');
      heat.addColorStop(0.45, 'rgba(249, 115, 22, 0.14)');
      heat.addColorStop(0.75, 'rgba(180, 83, 9, 0.06)');
      heat.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = heat;
      ctx.fillRect(0, 0, w, h);

      pTile(offsetY, 300, h, (y) => {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.06)';
        ctx.fillRect(w * 0.08, y + 40, w * 0.24, 210);
        ctx.fillRect(w * 0.68, y + 40, w * 0.24, 210);
        ctx.strokeStyle = 'rgba(225, 29, 72, 0.18)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(w * 0.08, y + 40, w * 0.24, 210);
        ctx.strokeRect(w * 0.68, y + 40, w * 0.24, 210);
      });
      break;
    }

    case 'canto-10': {
      // Grand Magasin Sisyphe: Art Nouveau vaulted glass dome pouring blinding sunbeams
      const beamAlpha = phase === 'DIVING' ? 0.34 : 0.2;
      const beams = [0.16, 0.31, 0.5, 0.69, 0.84];
      for (let i = 0; i < beams.length; i++) {
        const bx = w * beams[i];
        const bw = i === 2 ? w * 0.24 : w * 0.095;
        const bg = ctx.createLinearGradient(bx, 0, bx, h);
        bg.addColorStop(0, `rgba(254, 243, 199, ${beamAlpha})`);
        bg.addColorStop(0.58, `rgba(254, 243, 199, ${beamAlpha * 0.42})`);
        bg.addColorStop(1, 'rgba(180, 83, 9, 0.03)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(bx - bw * 0.32, 0);
        ctx.lineTo(bx + bw * 0.32, 0);
        ctx.lineTo(bx + bw * 0.78, h);
        ctx.lineTo(bx - bw * 0.78, h);
        ctx.closePath();
        ctx.fill();
      }

      // Vaulted iron & glass cupola ribbing
      ctx.strokeStyle = 'rgba(180, 83, 9, 0.32)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, -h * 0.04, w * 0.46, 0, Math.PI);
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, -h * 0.04, w * 0.33, 0, Math.PI);
      ctx.stroke();
      for (let i = 1; i < 8; i++) {
        const a = (i * Math.PI) / 8;
        ctx.beginPath();
        ctx.moveTo(cx, -h * 0.04);
        ctx.lineTo(cx + Math.cos(a) * w * 0.46, -h * 0.04 + Math.sin(a) * w * 0.46);
        ctx.stroke();
      }
      break;
    }

    default: {
      const g = ctx.createRadialGradient(cx, h * 0.4, 20, cx, h * 0.4, w * 0.5);
      g.addColorStop(0, `${pal.accent}30`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }
}

export function drawPlane2Megastructure(ctx, canto, w, h, offsetY) {
  const cx = w * 0.5;
  const wingLeft = w * 0.06;
  const wingRight = w * 0.94;
  const sideW = Math.max(60, Math.min(200, w * 0.19));

  pTile(offsetY, PLANE_TILE_H, h, (y, idx) => {
    switch (canto.id) {
      case 'canto-1': {
        // Rusted containment blast doors & yellow/black hazard striping
        for (const x of [wingLeft, wingRight - sideW]) {
          ctx.fillStyle = 'rgba(28, 22, 18, 0.72)';
          ctx.fillRect(x, y + 18, sideW, PLANE_TILE_H - 36);
          ctx.strokeStyle = 'rgba(180, 120, 62, 0.28)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y + 18, sideW, PLANE_TILE_H - 36);
          // Hazard stripe band
          ctx.fillStyle = 'rgba(217, 119, 6, 0.22)';
          for (let s = 0; s < sideW; s += 20) {
            ctx.fillRect(x + s, y + 20, 10, 12);
          }
          // Recessed bulkhead door
          ctx.fillStyle = 'rgba(12, 10, 8, 0.76)';
          ctx.fillRect(x + 18, y + 66, sideW - 36, 175);
          ctx.strokeStyle = 'rgba(217, 119, 6, 0.18)';
          ctx.strokeRect(x + 18, y + 66, sideW - 36, 175);
        }
        break;
      }

      case 'canto-2': {
        // Casino roulette arches transitioning into ice buttresses
        for (const side of [-1, 1]) {
          const x = side < 0 ? wingLeft : wingRight - sideW;
          ctx.fillStyle = 'rgba(14, 34, 58, 0.62)';
          ctx.fillRect(x, y + 12, sideW, PLANE_TILE_H - 24);
          ctx.strokeStyle = idx % 2 === 0 ? 'rgba(245, 158, 11, 0.24)' : 'rgba(56, 189, 248, 0.28)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x + 10, y + 280);
          ctx.lineTo(x + 10, y + 90);
          ctx.arc(x + sideW * 0.5, y + 90, sideW * 0.5 - 10, Math.PI, 0);
          ctx.lineTo(x + sideW - 10, y + 280);
          ctx.stroke();
        }
        break;
      }

      case 'canto-3': {
        // Burning Calw timber gables & vertical N-Corp iron banners
        for (const side of [-1, 1]) {
          const x = side < 0 ? wingLeft : wingRight - sideW;
          ctx.fillStyle = 'rgba(26, 16, 16, 0.76)';
          ctx.fillRect(x, y, sideW, PLANE_TILE_H);
          // Cross timber bracing
          ctx.strokeStyle = 'rgba(120, 53, 15, 0.35)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x, y + 40);
          ctx.lineTo(x + sideW, y + 190);
          ctx.moveTo(x + sideW, y + 40);
          ctx.lineTo(x, y + 190);
          ctx.stroke();
          // N-Corp banner
          ctx.fillStyle = 'rgba(153, 27, 27, 0.32)';
          ctx.fillRect(x + sideW * 0.34, y + 36, sideW * 0.32, 168);
          ctx.strokeStyle = 'rgba(234, 179, 8, 0.28)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x + sideW * 0.34, y + 36, sideW * 0.32, 168);
        }
        break;
      }

      case 'canto-4': {
        // K-Corp laboratory observation galleries & glass window grids
        for (const side of [-1, 1]) {
          const x = side < 0 ? wingLeft : wingRight - sideW;
          ctx.fillStyle = 'rgba(24, 30, 38, 0.7)';
          ctx.fillRect(x, y + 10, sideW, PLANE_TILE_H - 20);
          for (let r = 0; r < 3; r++) {
            const wy = y + 28 + r * 92;
            ctx.fillStyle = idx % 2 === 0 ? 'rgba(16, 185, 129, 0.08)' : 'rgba(203, 213, 225, 0.07)';
            ctx.fillRect(x + 12, wy, sideW - 24, 62);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 12, wy, sideW - 24, 62);
          }
        }
        break;
      }

      case 'canto-5': {
        // Embedded Pequod ship hull ribs & curved membrane arches
        for (const side of [-1, 1]) {
          const x = side < 0 ? wingLeft : wingRight - sideW;
          ctx.strokeStyle = 'rgba(214, 195, 161, 0.2)';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(x, y + 40);
          ctx.quadraticCurveTo(x + sideW * 0.85, y + 160, x, y + 280);
          ctx.stroke();
          ctx.fillStyle = 'rgba(45, 212, 191, 0.06)';
          ctx.fillRect(x + 12, y + 110, sideW - 24, 80);
        }
        break;
      }

      case 'canto-6': {
        // Gothic manor gallery balustrades & gilt portrait frames
        for (const side of [-1, 1]) {
          const x = side < 0 ? wingLeft : wingRight - sideW;
          ctx.fillStyle = 'rgba(22, 18, 30, 0.72)';
          ctx.fillRect(x, y, sideW, PLANE_TILE_H);
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.22)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 18, y + 42, sideW - 36, 112);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
          ctx.strokeRect(x + 8, y + 188, sideW - 16, 48);
          for (let bx = x + 16; bx < x + sideW - 12; bx += 18) {
            ctx.beginPath();
            ctx.moveTo(bx, y + 188);
            ctx.lineTo(bx, y + 236);
            ctx.stroke();
          }
        }
        break;
      }

      case 'canto-7': {
        // La Manchaland arched colonnades & carnival bunting
        for (const side of [-1, 1]) {
          const x = side < 0 ? wingLeft : wingRight - sideW;
          ctx.fillStyle = 'rgba(46, 16, 70, 0.65)';
          ctx.fillRect(x, y, sideW, PLANE_TILE_H);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 12, y + 260);
          ctx.lineTo(x + 12, y + 100);
          ctx.arc(x + sideW * 0.5, y + 100, sideW * 0.5 - 12, Math.PI, 0);
          ctx.lineTo(x + sideW - 12, y + 260);
          ctx.stroke();
        }
        // Bunting garland across distant background
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.2)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(wingLeft, y + 70);
        ctx.quadraticCurveTo(cx, y + 135, wingRight, y + 70);
        ctx.stroke();
        break;
      }

      case 'canto-8': {
        // Multi-tiered vermilion Hong Yuan pavilions & moon-gates
        for (const side of [-1, 1]) {
          const x = side < 0 ? wingLeft : wingRight - sideW;
          // Curved eave roof
          ctx.fillStyle = 'rgba(30, 32, 34, 0.8)';
          ctx.beginPath();
          ctx.moveTo(x - 10, y + 90);
          ctx.quadraticCurveTo(x + sideW * 0.5, y + 52, x + sideW + 10, y + 90);
          ctx.lineTo(x + sideW, y + 112);
          ctx.lineTo(x, y + 112);
          ctx.closePath();
          ctx.fill();
          // Vermilion columns
          ctx.fillStyle = 'rgba(185, 28, 28, 0.34)';
          ctx.fillRect(x + 16, y + 112, 10, 178);
          ctx.fillRect(x + sideW - 26, y + 112, 10, 178);
          // Moon gate lattice
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.22)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(x + sideW * 0.5, y + 196, Math.min(34, sideW * 0.26), 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }

      case 'canto-9': {
        // Charred traditional rafters, Backdoor torii frames & gold-leaf byōbu panels
        for (const side of [-1, 1]) {
          const x = side < 0 ? wingLeft : wingRight - sideW;
          ctx.fillStyle = 'rgba(18, 12, 14, 0.82)';
          ctx.fillRect(x, y, sideW, 20);
          ctx.fillRect(x + 14, y + 20, 12, PLANE_TILE_H - 20);
          ctx.fillRect(x + sideW - 26, y + 20, 12, PLANE_TILE_H - 20);
          ctx.fillStyle = 'rgba(225, 29, 72, 0.14)';
          ctx.fillRect(x + 32, y + 54, sideW - 64, 198);
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.22)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x + 32, y + 54, sideW - 64, 198);
        }
        break;
      }

      case 'canto-10': {
        // Grand Magasin Sisyphe: mezzanine balconies, Prestige banners & clock dials
        for (const side of [-1, 1]) {
          const x = side < 0 ? wingLeft : wingRight - sideW;
          ctx.fillStyle = 'rgba(30, 41, 59, 0.54)';
          ctx.fillRect(x, y + 10, sideW, PLANE_TILE_H - 20);
          // Mezzanine horizontal brass railing tiers
          ctx.fillStyle = 'rgba(180, 83, 9, 0.34)';
          ctx.fillRect(x, y + 92, sideW, 8);
          ctx.fillRect(x, y + 236, sideW, 8);
          // Prestige / Le Noir / Le Rouge vertical banners
          ctx.fillStyle = idx % 2 === 0 ? 'rgba(15, 23, 42, 0.7)' : 'rgba(153, 27, 27, 0.42)';
          ctx.fillRect(x + sideW * 0.36, y + 100, sideW * 0.28, 120);
          ctx.strokeStyle = 'rgba(254, 243, 199, 0.3)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + sideW * 0.36, y + 100, sideW * 0.28, 120);
        }
        // Soft clock-dial watermark in far mezzanine void
        if (idx % 2 === 0) {
          ctx.strokeStyle = 'rgba(254, 243, 199, 0.08)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, y + 160, 74, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }

      default:
        break;
    }
  });

  // Soft depth-fog gradient separating megastructures from foreground spine
  const fog = ctx.createLinearGradient(0, 0, 0, h);
  fog.addColorStop(0, 'rgba(11, 9, 7, 0.32)');
  fog.addColorStop(0.5, 'rgba(11, 9, 7, 0.08)');
  fog.addColorStop(1, 'rgba(11, 9, 7, 0.38)');
  ctx.fillStyle = fog;
  ctx.fillRect(0, 0, w, h);
}

export function drawPlane3WalkSpine(ctx, canto, w, h, offsetY, { time }) {
  const cx = w * 0.5;
  const pathHalf = Math.min(118, Math.max(76, w * 0.16));
  const pal = canto.palette;

  pTile(offsetY, PLANE_TILE_H, h, (y, idx) => {
    switch (canto.id) {
      case 'canto-1': {
        // Cross-hatched grated steel catwalk + bio-roots & bruised apple motifs
        ctx.fillStyle = 'rgba(20, 16, 13, 0.78)';
        ctx.fillRect(cx - pathHalf, y, pathHalf * 2, PLANE_TILE_H);
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.3)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - pathHalf, y);
        ctx.lineTo(cx - pathHalf, y + PLANE_TILE_H);
        ctx.moveTo(cx + pathHalf, y);
        ctx.lineTo(cx + pathHalf, y + PLANE_TILE_H);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(120, 82, 52, 0.28)';
        ctx.lineWidth = 1.2;
        for (let r = 0; r < 10; r++) {
          const ry = y + r * 32;
          ctx.beginPath();
          ctx.moveTo(cx - pathHalf, ry);
          ctx.lineTo(cx + pathHalf, ry);
          ctx.stroke();
        }
        for (let c = -pathHalf + 24; c < pathHalf; c += 28) {
          ctx.beginPath();
          ctx.moveTo(cx + c, y);
          ctx.lineTo(cx + c, y + PLANE_TILE_H);
          ctx.stroke();
        }

        // Bio-organic roots + bruised apples
        ctx.strokeStyle = 'rgba(72, 84, 54, 0.65)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - pathHalf - 16, y + 40);
        ctx.bezierCurveTo(cx - pathHalf + 20, y + 120, cx - pathHalf - 8, y + 220, cx - pathHalf + 12, y + 300);
        ctx.moveTo(cx + pathHalf + 16, y + 24);
        ctx.bezierCurveTo(cx + pathHalf - 18, y + 140, cx + pathHalf + 12, y + 210, cx + pathHalf - 4, y + 300);
        ctx.stroke();
        if (idx % 2 === 0) {
          ctx.fillStyle = 'rgba(120, 42, 34, 0.6)';
          ctx.beginPath();
          ctx.arc(cx - pathHalf - 14, y + 185, 9, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'canto-2': {
        // Frosted casino carpet runner over fractured ice stairs
        ctx.fillStyle = 'rgba(16, 42, 68, 0.66)';
        ctx.fillRect(cx - pathHalf, y, pathHalf * 2, PLANE_TILE_H);
        for (let s = 0; s < 10; s++) {
          const sy = y + s * 32;
          ctx.fillStyle = s % 2 === 0 ? 'rgba(56, 189, 248, 0.16)' : 'rgba(12, 22, 41, 0.48)';
          ctx.fillRect(cx - pathHalf + 4, sy, pathHalf * 2 - 8, 28);
        }
        ctx.fillStyle = 'rgba(153, 27, 27, 0.3)';
        ctx.fillRect(cx - pathHalf * 0.44, y, pathHalf * 0.88, PLANE_TILE_H);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.38)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(cx - pathHalf * 0.44, y, pathHalf * 0.88, PLANE_TILE_H);
        // Subtle ice fracture lines
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - pathHalf + 14, y + 90);
        ctx.lineTo(cx - 24, y + 124);
        ctx.lineTo(cx + 18, y + 110);
        ctx.stroke();
        break;
      }

      case 'canto-3': {
        // Nailed cathedral flagstones + iron brazier rim
        ctx.fillStyle = 'rgba(28, 20, 20, 0.84)';
        ctx.fillRect(cx - pathHalf, y, pathHalf * 2, PLANE_TILE_H);
        for (let s = 0; s < 8; s++) {
          const sy = y + s * 40;
          ctx.fillStyle = s % 2 === 0 ? 'rgba(82, 82, 91, 0.24)' : 'rgba(18, 12, 12, 0.45)';
          ctx.fillRect(cx - pathHalf + 2, sy, pathHalf * 2 - 4, 37);
          ctx.strokeStyle = 'rgba(234, 179, 8, 0.12)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx - pathHalf, sy);
          ctx.lineTo(cx + pathHalf, sy);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(220, 38, 38, 0.24)';
        ctx.fillRect(cx - 10, y, 20, PLANE_TILE_H);
        // Decorative nail studs
        ctx.fillStyle = 'rgba(212, 212, 216, 0.42)';
        for (let s = 0; s < 8; s++) {
          ctx.fillRect(cx - pathHalf + 8, y + s * 40 + 16, 4, 4);
          ctx.fillRect(cx + pathHalf - 12, y + s * 40 + 16, 4, 4);
        }
        break;
      }

      case 'canto-4': {
        // Suspended tessellated mirror panels reflecting golden wheat stalks
        for (let s = 0; s < 4; s++) {
          const py = y + s * 80 + 10;
          const skew = s % 2 === 0 ? 10 : -10;
          const mg = ctx.createLinearGradient(cx - pathHalf, py, cx + pathHalf, py + 62);
          mg.addColorStop(0, 'rgba(51, 65, 85, 0.58)');
          mg.addColorStop(0.5, 'rgba(234, 179, 8, 0.22)');
          mg.addColorStop(1, 'rgba(16, 185, 129, 0.22)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.moveTo(cx - pathHalf + skew, py);
          ctx.lineTo(cx + pathHalf + skew * 0.4, py + 5);
          ctx.lineTo(cx + pathHalf - skew, py + 64);
          ctx.lineTo(cx - pathHalf - skew * 0.4, py + 59);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.34)';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // Reflected wheat glint lines
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx - 24, py + 48);
          ctx.quadraticCurveTo(cx - 14, py + 24, cx - 2, py + 12);
          ctx.moveTo(cx + 12, py + 52);
          ctx.quadraticCurveTo(cx + 22, py + 28, cx + 30, py + 16);
          ctx.stroke();
        }
        break;
      }

      case 'canto-5': {
        // Pulsing cyan bioluminescent vein membrane & whale cartilage treads
        ctx.fillStyle = 'rgba(226, 232, 240, 0.13)';
        ctx.fillRect(cx - pathHalf, y, pathHalf * 2, PLANE_TILE_H);
        const pulse = 0.28 + 0.18 * Math.sin(time * 2.5 + idx);
        for (let s = 0; s < 6; s++) {
          const ry = y + s * 54 + 26;
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.26)';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(cx - pathHalf - 24, ry - 10);
          ctx.quadraticCurveTo(cx, ry + 14, cx + pathHalf + 24, ry - 10);
          ctx.stroke();

          ctx.strokeStyle = `rgba(45, 212, 191, ${pulse})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx - pathHalf, ry - 2);
          ctx.quadraticCurveTo(cx, ry + 13, cx + pathHalf, ry - 2);
          ctx.stroke();
        }
        break;
      }

      case 'canto-6': {
        // Wet cracked stone cellar steps + violet runner + lightning sheen
        ctx.fillStyle = 'rgba(26, 22, 34, 0.84)';
        ctx.fillRect(cx - pathHalf, y, pathHalf * 2, PLANE_TILE_H);
        for (let s = 0; s < 10; s++) {
          const sy = y + s * 32;
          ctx.fillStyle = s % 2 === 0 ? 'rgba(71, 85, 105, 0.24)' : 'rgba(15, 12, 24, 0.5)';
          ctx.fillRect(cx - pathHalf, sy, pathHalf * 2, 28);
          // Wet reflection specular strip
          ctx.fillStyle = 'rgba(216, 180, 254, 0.06)';
          ctx.fillRect(cx - pathHalf + 12, sy + 2, pathHalf * 2 - 24, 3);
        }
        ctx.fillStyle = 'rgba(126, 34, 206, 0.28)';
        ctx.fillRect(cx - pathHalf * 0.42, y, pathHalf * 0.84, PLANE_TILE_H);
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.16)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(cx - pathHalf, y, pathHalf * 2, PLANE_TILE_H);
        break;
      }

      case 'canto-7': {
        // Thorn-wrapped crimson velvet parade carpet with gold diamond trim
        ctx.fillStyle = 'rgba(153, 27, 27, 0.62)';
        ctx.fillRect(cx - pathHalf, y, pathHalf * 2, PLANE_TILE_H);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.56)';
        ctx.fillRect(cx - pathHalf, y, 5, PLANE_TILE_H);
        ctx.fillRect(cx + pathHalf - 5, y, 5, PLANE_TILE_H);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
        ctx.lineWidth = 1.2;
        for (let s = 0; s < 4; s++) {
          const dy = y + s * 80 + 40;
          ctx.beginPath();
          ctx.moveTo(cx, dy - 22);
          ctx.lineTo(cx + 22, dy);
          ctx.lineTo(cx, dy + 22);
          ctx.lineTo(cx - 22, dy);
          ctx.closePath();
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(38, 12, 64, 0.88)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - pathHalf - 10, y + 30);
        ctx.quadraticCurveTo(cx - pathHalf + 18, y + 110, cx - pathHalf - 8, y + 210);
        ctx.moveTo(cx + pathHalf + 10, y + 80);
        ctx.quadraticCurveTo(cx + pathHalf - 18, y + 180, cx + pathHalf + 8, y + 280);
        ctx.stroke();
        break;
      }

      case 'canto-8': {
        // Carved white-jade stepping stones over rippling water & vermilion bridge rails
        ctx.fillStyle = 'rgba(20, 83, 66, 0.28)';
        ctx.fillRect(cx - pathHalf - 6, y, pathHalf * 2 + 12, PLANE_TILE_H);
        ctx.fillStyle = 'rgba(220, 38, 38, 0.52)';
        ctx.fillRect(cx - pathHalf - 8, y, 8, PLANE_TILE_H);
        ctx.fillRect(cx + pathHalf, y, 8, PLANE_TILE_H);
        for (let s = 0; s < 4; s++) {
          const sy = y + s * 80 + 40;
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.26)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cx, sy, pathHalf * 0.78, 30, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(226, 252, 240, 0.24)';
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(cx, sy, pathHalf * 0.62, 22, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'canto-9': {
        // Woven taut crimson-and-silver spider-silk warp/weft bridge
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.26)';
        ctx.lineWidth = 1.3;
        for (const f of [-0.95, -0.62, -0.3, 0, 0.3, 0.62, 0.95]) {
          ctx.beginPath();
          ctx.moveTo(cx + f * pathHalf, y);
          ctx.lineTo(cx + f * pathHalf, y + PLANE_TILE_H);
          ctx.stroke();
        }
        for (let s = 0; s < 8; s++) {
          const sy = y + s * 40 + 18;
          ctx.strokeStyle = s % 2 === 0 ? 'rgba(225, 29, 72, 0.44)' : 'rgba(203, 213, 225, 0.22)';
          ctx.lineWidth = s % 2 === 0 ? 1.8 : 1;
          ctx.beginPath();
          ctx.moveTo(cx - pathHalf - 28, sy - 6);
          ctx.quadraticCurveTo(cx, sy + 12, cx + pathHalf + 28, sy - 6);
          ctx.stroke();
        }
        break;
      }

      case 'canto-10': {
        // Checkered Sisyphe marble & brass-grooved escalator treads
        for (let s = 0; s < 8; s++) {
          const sy = y + s * 40;
          for (let c = 0; c < 4; c++) {
            const cw = (pathHalf * 2) / 4;
            const isLight = (s + c) % 2 === 0;
            ctx.fillStyle = isLight ? 'rgba(254, 243, 199, 0.34)' : 'rgba(15, 23, 42, 0.6)';
            ctx.fillRect(cx - pathHalf + c * cw, sy, cw, 37);
          }
          // Grooved brass tread step edge
          ctx.fillStyle = 'rgba(180, 83, 9, 0.5)';
          ctx.fillRect(cx - pathHalf, sy + 36, pathHalf * 2, 4);
        }
        ctx.fillStyle = 'rgba(180, 83, 9, 0.72)';
        ctx.fillRect(cx - pathHalf - 10, y, 10, PLANE_TILE_H);
        ctx.fillRect(cx + pathHalf, y, 10, PLANE_TILE_H);
        break;
      }

      default: {
        ctx.fillStyle = `${pal.primary}80`;
        ctx.fillRect(cx - pathHalf, y, pathHalf * 2, PLANE_TILE_H);
        ctx.strokeStyle = `${pal.accent}55`;
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - pathHalf, y, pathHalf * 2, PLANE_TILE_H);
      }
    }
  });
}

export function drawPlane4FlankingProps(ctx, canto, w, h, offsetY, { time }) {
  const cx = w * 0.5;
  const railOffset = Math.min(144, Math.max(92, w * 0.19));
  const propOffset = Math.max(railOffset + 68, w * 0.3);
  if (propOffset > w * 0.48) return;

  pTile(offsetY, PLANE_TILE_H, h, (y, idx) => {
    for (const side of [-1, 1]) {
      const px = cx + side * propOffset;
      const py = y + 140 + (side > 0 ? 45 : -25);

      switch (canto.id) {
        case 'canto-1':
          // Amber warning cages & coiled tubing
          ctx.fillStyle = 'rgba(217, 119, 6, 0.48)';
          ctx.fillRect(px - 6, py - 12, 12, 24);
          ctx.strokeStyle = 'rgba(30, 22, 16, 0.9)';
          ctx.lineWidth = 2;
          ctx.strokeRect(px - 8, py - 14, 16, 28);
          break;
        case 'canto-2':
          // Ice stalagmites & roulette pedestals
          ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
          ctx.beginPath();
          ctx.moveTo(px - 18, py + 44);
          ctx.lineTo(px, py - 42);
          ctx.lineTo(px + 18, py + 44);
          ctx.closePath();
          ctx.fill();
          break;
        case 'canto-3':
          // Inquisitor iron braziers
          ctx.fillStyle = 'rgba(38, 38, 42, 0.86)';
          ctx.fillRect(px - 10, py, 20, 32);
          ctx.fillStyle = 'rgba(234, 179, 8, 0.56)';
          ctx.beginPath();
          ctx.arc(px, py - 6, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(220, 38, 38, 0.2)';
          ctx.beginPath();
          ctx.arc(px, py - 6, 26, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'canto-4':
          // Glowing green K-Corp ampoule conduits
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.lineWidth = 2;
          ctx.strokeRect(px - 10, py - 32, 20, 64);
          ctx.fillStyle = 'rgba(16, 185, 129, 0.42)';
          ctx.fillRect(px - 6, py - 24, 12, 48);
          break;
        case 'canto-5':
          // Planted harpoon posts & rope coils
          ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
          ctx.fillRect(px - 2, py - 48, 4, 88);
          ctx.beginPath();
          ctx.moveTo(px, py - 60);
          ctx.lineTo(px + 8, py - 42);
          ctx.lineTo(px - 8, py - 42);
          ctx.closePath();
          ctx.fill();
          break;
        case 'canto-6':
          // Candelabras & violet mirror shards
          ctx.fillStyle = 'rgba(126, 34, 206, 0.34)';
          ctx.beginPath();
          ctx.moveTo(px, py - 28);
          ctx.lineTo(px + 14, py);
          ctx.lineTo(px - 4, py + 26);
          ctx.lineTo(px - 14, py - 4);
          ctx.closePath();
          ctx.fill();
          break;
        case 'canto-7':
          // Wrought-iron carnival streetlamps
          ctx.fillStyle = 'rgba(20, 8, 30, 0.9)';
          ctx.fillRect(px - 3, py - 30, 6, 86);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.65)';
          ctx.beginPath();
          ctx.arc(px, py - 34, 8, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'canto-8': {
          // Swaying tasseled palace lanterns
          const sway = Math.sin(time * 1.3 + idx) * 5 * side;
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(px, y);
          ctx.lineTo(px + sway, py - 20);
          ctx.stroke();
          ctx.fillStyle = 'rgba(239, 68, 68, 0.6)';
          ctx.beginPath();
          ctx.ellipse(px + sway, py - 4, 12, 16, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(254, 243, 199, 0.52)';
          ctx.fillRect(px + sway - 4, py + 12, 8, 10);
          break;
        }
        case 'canto-9':
          // Suspended silk cocoons & sheathed blades
          ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(px, y);
          ctx.lineTo(px, py - 18);
          ctx.stroke();
          ctx.fillStyle = 'rgba(226, 232, 240, 0.24)';
          ctx.beginPath();
          ctx.ellipse(px, py + 6, 10, 22, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'canto-10':
          // Headless haute-couture mannequins on brass stands
          ctx.fillStyle = 'rgba(180, 83, 9, 0.56)';
          ctx.fillRect(px - 2, py + 6, 4, 42);
          ctx.fillRect(px - 12, py + 44, 24, 4);
          ctx.fillStyle = 'rgba(241, 235, 220, 0.32)';
          ctx.beginPath();
          ctx.moveTo(px - 11, py - 26);
          ctx.lineTo(px + 11, py - 26);
          ctx.lineTo(px + 8, py + 8);
          ctx.lineTo(px - 8, py + 8);
          ctx.closePath();
          ctx.fill();
          break;
        default:
          break;
      }
    }
  });

  // Soft diagonal volumetric light sheen / drifting mist band
  const mistGrad = ctx.createLinearGradient(0, h * 0.2, w, h * 0.8);
  mistGrad.addColorStop(0, 'rgba(255, 248, 225, 0)');
  mistGrad.addColorStop(0.5, canto.id === 'canto-10' ? 'rgba(254, 243, 199, 0.08)' : 'rgba(255, 248, 225, 0.03)');
  mistGrad.addColorStop(1, 'rgba(255, 248, 225, 0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, 0, w, h);
}

export function drawPlane5Foreground(ctx, canto, w, h, offsetY, { time, activeCategoryId, lockedCantoId }) {
  const edgeW = Math.max(24, Math.min(78, w * 0.075));

  pTile(offsetY, PLANE_TILE_H, h, (y, idx) => {
    // Dark framing silhouette columns on extreme viewport edges
    ctx.fillStyle = 'rgba(8, 6, 5, 0.78)';
    ctx.fillRect(0, y, edgeW * 0.34, PLANE_TILE_H);
    ctx.fillRect(w - edgeW * 0.34, y, edgeW * 0.34, PLANE_TILE_H);

    // Ornate canto-specific edge detail
    switch (canto.id) {
      case 'canto-1':
        ctx.strokeStyle = 'rgba(20, 15, 12, 0.92)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(edgeW * 0.55, y);
        ctx.bezierCurveTo(edgeW * 0.95, y + 100, edgeW * 0.25, y + 220, edgeW * 0.55, y + PLANE_TILE_H);
        ctx.moveTo(w - edgeW * 0.55, y);
        ctx.bezierCurveTo(w - edgeW * 0.95, y + 140, w - edgeW * 0.25, y + 220, w - edgeW * 0.55, y + PLANE_TILE_H);
        ctx.stroke();
        break;
      case 'canto-2':
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.beginPath();
        ctx.moveTo(0, y + 40);
        ctx.lineTo(edgeW, y + 120);
        ctx.lineTo(0, y + 210);
        ctx.moveTo(w, y + 90);
        ctx.lineTo(w - edgeW, y + 170);
        ctx.lineTo(w, y + 260);
        ctx.fill();
        break;
      case 'canto-3':
        ctx.strokeStyle = 'rgba(82, 82, 91, 0.62)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(edgeW * 0.65, y);
        ctx.lineTo(edgeW * 0.65, y + PLANE_TILE_H);
        ctx.moveTo(w - edgeW * 0.65, y);
        ctx.lineTo(w - edgeW * 0.65, y + PLANE_TILE_H);
        ctx.stroke();
        break;
      case 'canto-8': {
        const sway = Math.sin(time * 1.4 + idx) * 6;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
        ctx.beginPath();
        ctx.ellipse(edgeW * 0.68 + sway, y + 95, 11, 15, 0, 0, Math.PI * 2);
        ctx.ellipse(w - edgeW * 0.68 - sway, y + 205, 11, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'canto-9':
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, y + 20);
        ctx.quadraticCurveTo(edgeW * 0.95, y + 92, 0, y + 190);
        ctx.moveTo(w, y + 100);
        ctx.quadraticCurveTo(w - edgeW * 0.95, y + 190, w, y + 290);
        ctx.stroke();
        break;
      case 'canto-10':
        ctx.strokeStyle = 'rgba(180, 83, 9, 0.52)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(edgeW * 0.42, y);
        ctx.lineTo(edgeW * 0.42, y + PLANE_TILE_H);
        ctx.moveTo(w - edgeW * 0.42, y);
        ctx.lineTo(w - edgeW * 0.42, y + PLANE_TILE_H);
        ctx.stroke();
        break;
      default:
        break;
    }

    // Subtle category border accents in Auto background mode
    if (lockedCantoId === 'auto') {
      if (activeCategoryId === 'lobotomy') {
        ctx.fillStyle = 'rgba(217, 119, 6, 0.28)';
        ctx.beginPath();
        ctx.moveTo(edgeW * 0.34, y + 60);
        ctx.lineTo(edgeW * 0.34 + 10, y + 72);
        ctx.lineTo(edgeW * 0.34, y + 84);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(w - edgeW * 0.34, y + 180);
        ctx.lineTo(w - edgeW * 0.34 - 10, y + 192);
        ctx.lineTo(w - edgeW * 0.34, y + 204);
        ctx.closePath();
        ctx.fill();
      } else if (activeCategoryId === 'ruina' && idx % 2 === 0) {
        // Floating golden book silhouette stacks along outer borders
        ctx.fillStyle = 'rgba(229, 195, 120, 0.2)';
        ctx.strokeStyle = 'rgba(229, 195, 120, 0.45)';
        ctx.lineWidth = 1;
        ctx.fillRect(edgeW * 0.45, y + 140, 14, 18);
        ctx.strokeRect(edgeW * 0.45, y + 140, 14, 18);
        ctx.fillRect(w - edgeW * 0.45 - 14, y + 210, 14, 18);
        ctx.strokeRect(w - edgeW * 0.45 - 14, y + 210, 14, 18);
      }
    }
  });

  // Canto X sweeping pendulum shadow across the atrium
  if (canto.id === 'canto-10') {
    const pendAngle = Math.sin(time * 0.6) * 0.55;
    ctx.save();
    ctx.translate(w * 0.5, -20);
    ctx.rotate(pendAngle);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.fillRect(-12, 0, 24, h * 1.3);
    ctx.restore();
  }
}
