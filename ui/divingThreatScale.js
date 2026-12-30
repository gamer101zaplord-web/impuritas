/**
 * DivingThreatScale — World-space flanking Library of Ruina Brass Calibration Scale.
 *
 * Left rail: Graduated meter ticks (+0m through +1000m, fine 25m sub-ticks), Roman numerals I–VII,
 *            and a horizontal golden pointer needle aligned to the Sinner's feet.
 * Right rail: Sequential Chapter Seal Plaques (CANARD -> IMPURITAS CIVITATIS) spaced vertically
 *             in lockstep with Plane 3 (0.42x) so the Sinner physically walks across each gate.
 *
 * Fades softly to 15% opacity in ANSWERING mode, rises to 100% during DIVING,
 * locks twin brass caliper needles onto the target seal on arrival, and cracks the
 * top 0m bracket crimson on STAGGERED without descending.
 */

import { TIERS } from '../engine/scoring.js';
import {
  THREAT_GATE_SPACING_PX,
  computeThreatScaleState,
} from '../engine/diveMath.js';
import { damp, easeOutCubic } from '../engine/motion.js';

const LADDER_GATES = Object.freeze([
  { gateIndex: 0, roman: '0', label: 'ENTRY THRESHOLD', shortLabel: 'ENTRY', metersLabel: '+0m', color: '#9e7a36', tier: TIERS.STAGGERED },
  { gateIndex: 1, roman: 'I', label: 'CANARD', shortLabel: 'CANARD', metersLabel: '+100m', color: '#a67c52', tier: TIERS.CANARD },
  { gateIndex: 2, roman: 'II', label: 'URBAN MYTH', shortLabel: 'MYTH', metersLabel: '+150m', color: '#b8863b', tier: TIERS.MYTH },
  { gateIndex: 3, roman: 'III', label: 'URBAN LEGEND', shortLabel: 'LEGEND', metersLabel: '+200m', color: '#9ca84f', tier: TIERS.LEGEND },
  { gateIndex: 4, roman: 'IV', label: 'URBAN PLAGUE', shortLabel: 'PLAGUE', metersLabel: '+300m', color: '#3d9982', tier: TIERS.PLAGUE },
  { gateIndex: 5, roman: 'V', label: 'URBAN NIGHTMARE', shortLabel: 'NIGHTMARE', metersLabel: '+500m', color: '#7965d8', tier: TIERS.NIGHTMARE },
  { gateIndex: 6, roman: 'VI', label: 'STAR OF THE CITY', shortLabel: 'STAR', metersLabel: '+750m', color: '#f3c558', tier: TIERS.STAR },
  { gateIndex: 7, roman: 'VII', label: 'IMPURITAS CIVITATIS', shortLabel: 'IMPURITAS', metersLabel: '+1000m', color: '#d6333a', accentColor: '#ffe08a', tier: TIERS.IMPURITAS },
]);

function drawDiamond(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
}

export class DivingThreatScale {
  /**
   * @param {{ onGateCrossed?: (gateIndex: number, tier: object, isFinalTarget: boolean) => void }} [options]
   */
  constructor(options = {}) {
    this.onGateCrossed = options.onGateCrossed || null;
    this.opacity = 0.15;
    this.activeTargetGate = 0;
    this.lastTriggeredGate = 0;
    this.lastLandedProgress = 0;
    this.gateFlares = []; // { gateIndex, age, maxAge, color, isTarget }
    this.gateGlow = new Float32Array(8); // trailing 600ms golden decay glow per gate
    this.railSlidePx = 14; // Phase B glide inward: 28 -> 0 during dive
    this.hairlineProgress = 1; // 0 -> 1 draw-down across 200ms–700ms
    this.diveElapsedMs = 0;
    this.crack = null; // { elapsed, duration }
    this.arrivalLockFlash = 0;
  }

  startDive(targetGateIndex) {
    this.activeTargetGate = Math.max(0, Math.min(7, Math.round(Number(targetGateIndex) || 0)));
    this.lastTriggeredGate = 0;
    this.lastLandedProgress = 0;
    this.arrivalLockFlash = 0;
    this.gateFlares = [];
    this.gateGlow.fill(0);
    this.diveElapsedMs = 0;
    this.railSlidePx = 28;
    this.hairlineProgress = 0.08;
  }

  finishDive() {
    this.lastLandedProgress = 1;
    this.arrivalLockFlash = 0.9;
    this.railSlidePx = 0;
    this.hairlineProgress = 1;
    if (this.activeTargetGate > 0) {
      this.gateGlow[this.activeTargetGate] = 1;
    }
  }

  resetToIdle() {
    this.activeTargetGate = 0;
    this.lastTriggeredGate = 0;
    this.lastLandedProgress = 0;
    this.diveElapsedMs = 0;
  }

  triggerZeroMeterCrack(durationMs = 720) {
    this.crack = { elapsed: 0, duration: durationMs };
    this.opacity = 1;
    this.railSlidePx = 0;
    this.hairlineProgress = 1;
  }

  update(dt, { isDiving, diveProgress = 0, diveElapsedMs = null }) {
    const active = Boolean(isDiving || this.crack || this.arrivalLockFlash > 0.08);
    const targetOpacity = active ? 1.0 : 0.15;
    this.opacity = damp(this.opacity, targetOpacity, isDiving ? 7.2 : 3.2, dt);

    // Phase B rail inward glide & downward SVG-style hairline draw-in
    const targetSlide = active ? 0 : 12;
    this.railSlidePx = damp(this.railSlidePx, targetSlide, isDiving ? 6.5 : 3.5, dt);

    if (isDiving) {
      this.diveElapsedMs = diveElapsedMs !== null ? diveElapsedMs : this.diveElapsedMs + dt * 1000;
      const drawT = Math.max(0, Math.min(1, (this.diveElapsedMs - 140) / 560));
      this.hairlineProgress = Math.max(this.hairlineProgress, easeOutCubic(drawT));
    } else {
      this.hairlineProgress = damp(this.hairlineProgress, active ? 1 : 0.92, 4.0, dt);
    }

    if (this.arrivalLockFlash > 0) {
      this.arrivalLockFlash = Math.max(0, this.arrivalLockFlash - dt * 1.15);
    }

    if (this.crack) {
      this.crack.elapsed += dt * 1000;
      if (this.crack.elapsed >= this.crack.duration) {
        this.crack = null;
      }
    }

    // Trailing 600ms golden decay glow per gate
    for (let g = 0; g < this.gateGlow.length; g++) {
      if (this.gateGlow[g] > 0) {
        this.gateGlow[g] = Math.max(0, this.gateGlow[g] - dt / 0.6);
      }
    }

    // Update gate flare pulses
    for (let i = this.gateFlares.length - 1; i >= 0; i--) {
      this.gateFlares[i].age += dt;
      if (this.gateFlares[i].age >= this.gateFlares[i].maxAge) {
        this.gateFlares.splice(i, 1);
      }
    }

    if (isDiving && this.activeTargetGate > 0) {
      const state = computeThreatScaleState({
        targetGateIndex: this.activeTargetGate,
        progress: diveProgress,
        feetY: 0,
      });

      if (state.highestCrossedGate > this.lastTriggeredGate) {
        for (let g = this.lastTriggeredGate + 1; g <= state.highestCrossedGate; g++) {
          const def = LADDER_GATES[g];
          const isFinal = g === this.activeTargetGate;
          this.gateGlow[g] = 1.0;
          this.gateFlares.push({
            gateIndex: g,
            age: 0,
            maxAge: isFinal ? 1.25 : 0.72,
            color: def.color,
            isTarget: isFinal,
          });
          if (isFinal) {
            this.arrivalLockFlash = 1.0;
          }
          if (this.onGateCrossed && def) {
            this.onGateCrossed(g, def.tier, isFinal);
          }
        }
        this.lastTriggeredGate = state.highestCrossedGate;
      }
    }
  }

  /**
   * Render the flanking dual-sided calibration scale onto the main Canto canvas.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ w: number, h: number, feetY: number, isDiving: boolean, diveProgress: number, targetGateIndex: number }} params
   */
  render(ctx, { w, h, feetY, isDiving, diveProgress, targetGateIndex }) {
    if (this.opacity < 0.02) return;

    const effectiveTarget = isDiving ? targetGateIndex : this.activeTargetGate;
    const effectiveProgress = isDiving ? diveProgress : this.lastLandedProgress;
    const scaleState = computeThreatScaleState({
      targetGateIndex: effectiveTarget,
      progress: effectiveProgress,
      feetY,
      gateSpacingPx: THREAT_GATE_SPACING_PX,
    });

    const cx = w * 0.5;
    const railOffset = Math.min(144, Math.max(92, w * 0.19)) + this.railSlidePx;
    const leftX = cx - railOffset;
    const rightX = cx + railOffset;
    const topY = -20;
    const bottomY = topY + (h + 40) * Math.max(0.08, this.hairlineProgress);
    const showFullPlaques = w >= 600;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, this.opacity));

    // --- Vertical Double-Line Brass Calibration Rails (drawn smoothly downward) ---
    for (const rx of [leftX, rightX]) {
      ctx.strokeStyle = 'rgba(158, 122, 54, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx, topY);
      ctx.lineTo(rx, bottomY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(246, 227, 174, 0.34)';
      ctx.lineWidth = 1;
      const innerShift = rx === leftX ? 5 : -5;
      ctx.beginPath();
      ctx.moveTo(rx + innerShift, topY);
      ctx.lineTo(rx + innerShift, bottomY);
      ctx.stroke();
    }

    // --- Fine 25m graduated tick marks between consecutive gates on Left Rail ---
    ctx.strokeStyle = 'rgba(229, 195, 120, 0.42)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 7; g++) {
      const yA = scaleState.gates[g].screenY;
      const yB = scaleState.gates[g + 1].screenY;
      const subCount = g === 0 ? 4 : g <= 2 ? 2 : g === 3 ? 4 : g === 4 ? 8 : 10;
      for (let s = 1; s < subCount; s++) {
        const ty = yA + ((yB - yA) * s) / subCount;
        if (ty < -20 || ty > Math.min(h + 20, bottomY)) continue;
        const tickLen = s % 2 === 0 ? 9 : 5;
        ctx.beginPath();
        ctx.moveTo(leftX - tickLen, ty);
        ctx.lineTo(leftX + 5, ty);
        ctx.stroke();
      }
    }

    // --- Render Gate Threshold Lines, Left Numerals, and Right Chapter Seal Plaques ---
    const isNearArrival =
      effectiveTarget > 0 && (scaleState.landed || (isDiving && diveProgress >= 0.88));

    for (const gState of scaleState.gates) {
      const gDef = LADDER_GATES[gState.gateIndex];
      const y = gState.screenY;
      if (y < -80 || y > h + 80) continue;

      const isZero = gState.gateIndex === 0;
      const isLit = gState.passed || (isZero && !this.crack);
      const isUnreachedDeeper = effectiveTarget > 0 && gState.gateIndex > effectiveTarget;
      const isTargetLocked = gState.isTarget && isNearArrival && !isZero;

      // Subtle dashed/solid threshold line spanning between the two rails
      ctx.save();
      if (isZero && this.crack) {
        const cp = this.crack.elapsed / this.crack.duration;
        const alpha = 1 - cp * 0.4;
        ctx.strokeStyle = `rgba(214, 51, 58, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(leftX, y);
        ctx.lineTo(cx - 48, y + (Math.sin(cp * 36) * 4));
        ctx.lineTo(cx - 18, y - 9);
        ctx.lineTo(cx + 8, y + 10);
        ctx.lineTo(cx + 38, y - 6);
        ctx.lineTo(rightX, y);
        ctx.stroke();
      } else {
        ctx.strokeStyle = isTargetLocked
          ? gDef.color
          : isLit
            ? `${gDef.color}b8`
            : isUnreachedDeeper
              ? 'rgba(158, 122, 54, 0.22)'
              : 'rgba(158, 122, 54, 0.45)';
        ctx.lineWidth = isTargetLocked ? 2.5 : isLit ? 1.6 : 1;
        if (!isLit && !isTargetLocked) ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(leftX + 5, y);
        ctx.lineTo(rightX - 5, y);
        ctx.stroke();
      }
      ctx.restore();

      // Active arrival beam glow across both rails + trailing 600ms golden decay glow
      const trailGlow = this.gateGlow[gState.gateIndex] || 0;
      if (isTargetLocked || trailGlow > 0.01) {
        const beamH = isTargetLocked ? 14 + Math.sin(this.arrivalLockFlash * Math.PI) * 16 : 8 + trailGlow * 14;
        const grad = ctx.createLinearGradient(leftX, y, rightX, y);
        grad.addColorStop(0, isTargetLocked ? `${gDef.color}dd` : 'rgba(229, 195, 120, 0.7)');
        grad.addColorStop(0.5, gDef.accentColor ? `${gDef.accentColor}cc` : '#fff3c4aa');
        grad.addColorStop(1, isTargetLocked ? `${gDef.color}dd` : 'rgba(229, 195, 120, 0.7)');
        ctx.save();
        ctx.globalAlpha = this.opacity * (isTargetLocked ? 0.42 : trailGlow * 0.34);
        ctx.fillStyle = grad;
        ctx.fillRect(leftX, y - beamH * 0.5, rightX - leftX, beamH);
        ctx.restore();
      }

      // Gate Flare ring expanding outward when Sinner crosses a gate
      for (const flare of this.gateFlares) {
        if (flare.gateIndex !== gState.gateIndex) continue;
        const fp = flare.age / flare.maxAge;
        const fa = Math.max(0, 1 - fp);
        ctx.save();
        ctx.strokeStyle = flare.isTarget && gDef.accentColor ? gDef.accentColor : flare.color;
        ctx.globalAlpha = fa * this.opacity;
        ctx.lineWidth = flare.isTarget ? 3.2 : 2;
        const rx = 24 + fp * (flare.isTarget ? 110 : 62);
        const ry = 8 + fp * (flare.isTarget ? 28 : 16);
        ctx.beginPath();
        ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Left Rail node diamond + Roman numeral + meter readout
      ctx.save();
      const nodeAlpha = isUnreachedDeeper ? 0.34 : isLit || isTargetLocked ? 1 : 0.65;
      ctx.globalAlpha = this.opacity * nodeAlpha;

      drawDiamond(ctx, leftX, y, isTargetLocked ? 7.5 : isLit ? 6 : 4.5);
      ctx.fillStyle = isLit || isTargetLocked ? gDef.color : '#17120d';
      ctx.strokeStyle = isTargetLocked ? (gDef.accentColor || '#ffe8a3') : '#e5c378';
      ctx.lineWidth = isTargetLocked ? 2 : 1.3;
      ctx.fill();
      ctx.stroke();

      // Left meter label & Roman numeral
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${isTargetLocked ? 13 : 11}px Cinzel, "Noto Serif", Georgia, serif`;
      ctx.fillStyle = isLit || isTargetLocked ? (gDef.accentColor || '#f6e3ae') : '#9c8c72';
      ctx.fillText(gDef.metersLabel, leftX - 14, y - 1);

      if (!isZero) {
        ctx.font = '700 10px Cinzel, Georgia, serif';
        ctx.fillStyle = isLit || isTargetLocked ? gDef.color : '#8b7a5e';
        ctx.fillText(`RANK ${gDef.roman}`, leftX - 14, y + 12);
      } else if (this.crack) {
        ctx.fillStyle = '#fca5a5';
        ctx.font = '700 10px Cinzel, Georgia, serif';
        ctx.fillText('0m // STAGGERED', leftX - 14, y + 12);
      }
      ctx.restore();

      // Right Rail Chapter Seal Plaque
      ctx.save();
      ctx.globalAlpha = this.opacity * nodeAlpha;
      drawDiamond(ctx, rightX, y, isTargetLocked ? 7.5 : isLit ? 6 : 4.5);
      ctx.fillStyle = isLit || isTargetLocked ? gDef.color : '#17120d';
      ctx.strokeStyle = isTargetLocked ? (gDef.accentColor || '#ffe8a3') : '#e5c378';
      ctx.lineWidth = isTargetLocked ? 2 : 1.3;
      ctx.fill();
      ctx.stroke();

      const plaqueText = showFullPlaques ? `${gDef.roman} · ${gDef.label}` : gDef.shortLabel;
      const plaqueX = rightX + 12;
      const plaqueFont = `700 ${isTargetLocked ? 11.5 : 10}px Cinzel, "Noto Serif", Georgia, serif`;
      ctx.font = plaqueFont;
      const textW = ctx.measureText(plaqueText).width;
      const pw = Math.min(w - plaqueX - 8, textW + 18);
      const ph = isTargetLocked ? 24 : 20;

      if (pw > 38) {
        ctx.fillStyle = isTargetLocked
          ? 'rgba(20, 14, 10, 0.96)'
          : isLit
            ? 'rgba(15, 11, 8, 0.92)'
            : 'rgba(11, 9, 7, 0.72)';
        ctx.fillRect(plaqueX, y - ph * 0.5, pw, ph);

        ctx.strokeStyle = isTargetLocked
          ? (gDef.accentColor || gDef.color)
          : isLit
            ? gDef.color
            : 'rgba(158, 122, 54, 0.42)';
        ctx.lineWidth = isTargetLocked ? 1.8 : 1;
        ctx.strokeRect(plaqueX, y - ph * 0.5, pw, ph);

        if (isTargetLocked) {
          ctx.strokeStyle = gDef.color;
          ctx.lineWidth = 1;
          ctx.strokeRect(plaqueX + 2.5, y - ph * 0.5 + 2.5, pw - 5, ph - 5);
        }

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isTargetLocked
          ? (gDef.accentColor || '#fff2c2')
          : isLit
            ? '#f6e3ae'
            : '#9c8c72';
        ctx.fillText(plaqueText, plaqueX + 9, y + 0.5, pw - 16);
      }
      ctx.restore();
    }

    // --- Twin Brass Caliper Pointer Needles Clamped at Sinner's Feet ---
    const activeColor = this.crack
      ? '#d6333a'
      : isNearArrival && effectiveTarget > 0
        ? (LADDER_GATES[effectiveTarget]?.color || '#e5c378')
        : '#f6e3ae';
    const clampIn = isNearArrival ? 14 : 0;

    ctx.save();
    ctx.fillStyle = activeColor;
    ctx.strokeStyle = '#0b0907';
    ctx.lineWidth = 1.2;
    // Left needle pointing right toward Sinner feet
    ctx.beginPath();
    ctx.moveTo(leftX + 2 + clampIn, feetY);
    ctx.lineTo(leftX - 10 + clampIn * 0.4, feetY - 6);
    ctx.lineTo(leftX - 10 + clampIn * 0.4, feetY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right needle pointing left toward Sinner feet
    ctx.beginPath();
    ctx.moveTo(rightX - 2 - clampIn, feetY);
    ctx.lineTo(rightX + 10 - clampIn * 0.4, feetY - 6);
    ctx.lineTo(rightX + 10 - clampIn * 0.4, feetY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }
}
