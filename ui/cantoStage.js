/**
 * CantoStage — Dynamic Limbus Company Canto I–X Parallax Background & GMS Sinner Stage.
 *
 * Features:
 * - Hybrid rendering: official Grand Magasin Sisyphe ("Sisyphe Mode") 2D sprites
 *   loaded via LOCAL_GMS_MANIFEST + single remote probe, falling back cleanly to a
 *   tall 1:2.3 GMS-proportioned painted 2D overworld Sinner canvas renderer.
 * - Theatrical pacing: 3.6–4.2s dives (0.14x / 0.38x / 0.72x parallax),
 *   320ms discrete walk beats (Idle -> Front Walk -> Idle -> Front Walk 2),
 *   4.0s idle breathing loop, 50% slower ambient particles, and 1.6s Canto crossfades.
 * - Strict bottom-center anchoring (Don Quixote normalized at 1.28x total height).
 * - Footstep audio hook (`onFootstep`) synced exclusively to walk1 / walk2 changes.
 */

import { resolveActiveCanto } from '../data/cantos.js';
import {
  GMS_SINNER_SPRITES,
  LOCAL_GMS_MANIFEST,
  getSpriteCandidateUrls,
} from '../data/gmsSprites.js';
import {
  PARALLAX_SPEEDS,
  WALK_FRAME_MS,
  IDLE_BREATH_PERIOD_S,
  CROSSFADE_MS,
  diveEase,
  getDiveScrollDistancePx,
  computeParallaxOffsets,
  computeDiveSinnerYPct,
  getWalkFrameAtElapsed,
  smoothstep,
} from '../engine/diveMath.js';
import { DivingThreatScale } from './divingThreatScale.js';
import {
  drawPlane1Skybox,
  drawPlane2Megastructure,
  drawPlane3WalkSpine,
  drawPlane4FlankingProps,
  drawPlane5Foreground,
} from './cantoStagePlanes.js';

const TILE_H = 320;
const LOCAL_SET = new Set(LOCAL_GMS_MANIFEST || []);

class GmsSpriteLoader {
  constructor() {
    this.cache = new Map();
    this.remoteProbeDisabled = true;
    this.remoteProbeInFlight = false;
  }

  getCustomUrl(url) {
    if (!url || typeof url !== 'string') return null;
    let entry = this.cache.get(url);
    if (!entry) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      entry = { img, status: 'loading' };
      img.onload = () => {
        entry.status = 'ready';
      };
      img.onerror = () => {
        entry.status = 'error';
      };
      img.src = url;
      this.cache.set(url, entry);
    }
    return entry.status === 'ready' && entry.img.naturalWidth > 0 ? entry.img : null;
  }

  /**
   * Load an official GMS filename without spamming 404 console logs:
   * - Local paths are only requested if listed in LOCAL_GMS_MANIFEST.
   * - Remote Miraheze is probed at most once; if blocked/offline we immediately use painted 1:2.3 rigs.
   */
  getGmsSprite(filename) {
    if (!filename) return null;
    const key = `gms:${filename}`;
    let entry = this.cache.get(key);
    if (!entry) {
      entry = { img: null, status: 'idle', urlIdx: 0, candidates: [] };
      const all = getSpriteCandidateUrls(filename);
      const localOnly = all.filter((u) => !u.startsWith('http') && LOCAL_SET.has(filename));
      const remoteOnly = !this.remoteProbeDisabled && !this.remoteProbeInFlight
        ? all.filter((u) => u.startsWith('http'))
        : [];
      entry.candidates = [...localOnly, ...remoteOnly];
      this.cache.set(key, entry);
      if (entry.candidates.length === 0) {
        entry.status = 'fallback';
        return null;
      }
      this._tryNextCandidate(entry);
    }
    return entry.status === 'ready' && entry.img?.naturalWidth > 0 ? entry.img : null;
  }

  _tryNextCandidate(entry) {
    if (entry.urlIdx >= entry.candidates.length) {
      entry.status = 'fallback';
      return;
    }
    const url = entry.candidates[entry.urlIdx++];
    const isRemote = url.startsWith('http');
    if (isRemote) {
      if (this.remoteProbeDisabled) {
        entry.status = 'fallback';
        return;
      }
      this.remoteProbeInFlight = true;
    }
    const img = new Image();
    entry.status = 'loading';
    entry.img = img;
    img.onload = () => {
      if (isRemote) this.remoteProbeInFlight = false;
      if (img.naturalWidth > 0) {
        entry.status = 'ready';
      } else {
        if (isRemote) this.remoteProbeDisabled = true;
        this._tryNextCandidate(entry);
      }
    };
    img.onerror = () => {
      if (isRemote) {
        this.remoteProbeInFlight = false;
        this.remoteProbeDisabled = true;
      }
      this._tryNextCandidate(entry);
    };
    img.src = url;
  }

  preloadTheme(theme, useMeursaultPast = false) {
    if (!theme) return;
    if (theme.assets) {
      const { farBackgroundUrl, midTileUrl, foregroundUrl, sinnerIdleUrl, sinnerWalkSpritesheetUrl } =
        theme.assets;
      if (farBackgroundUrl) this.getCustomUrl(farBackgroundUrl);
      if (midTileUrl) this.getCustomUrl(midTileUrl);
      if (foregroundUrl) this.getCustomUrl(foregroundUrl);
      if (sinnerIdleUrl) this.getCustomUrl(sinnerIdleUrl);
      if (Array.isArray(sinnerWalkSpritesheetUrl)) {
        sinnerWalkSpritesheetUrl.forEach((u) => this.getCustomUrl(u));
      } else if (sinnerWalkSpritesheetUrl) {
        this.getCustomUrl(sinnerWalkSpritesheetUrl);
      }
    }
    const spriteKey = theme.sinnerId === 'meursault' && useMeursaultPast ? 'meursault-past' : theme.sinnerId;
    const spec = GMS_SINNER_SPRITES[spriteKey];
    if (spec && LOCAL_SET.has(spec.idle)) {
      this.getGmsSprite(spec.idle);
      this.getGmsSprite(spec.walk1);
      this.getGmsSprite(spec.walk2);
    }
  }
}

function hashSeed(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function tileLoop(offset, tileH, totalH, drawFn) {
  const startY = -(((offset % tileH) + tileH) % tileH);
  let rowIndex = Math.floor(offset / tileH);
  for (let y = startY; y < totalH + tileH; y += tileH) {
    drawFn(y, rowIndex);
    rowIndex += 1;
  }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export class CantoStage {
  /**
   * @param {HTMLElement} containerEl
   * @param {{
   *   initialDepth?: number,
   *   lockedCantoId?: string,
   *   onCantoChange?: (canto: object) => void,
   *   onFootstep?: (cantoId: string, pose: string) => void
   * }} [options]
   */
  constructor(containerEl, options = {}) {
    this.containerEl = containerEl;
    this.onCantoChange = options.onCantoChange || null;
    this.onFootstep = options.onFootstep || null;
    this.onGateCrossed = options.onGateCrossed || null;
    this.activeCategoryId = options.initialCategoryId || 'projectmoon';
    this.assets = new GmsSpriteLoader();
    this.threatScale = new DivingThreatScale({
      onGateCrossed: this.onGateCrossed,
    });

    // DOM elements (all pointer-events: none via CSS)
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'canto-canvas';
    this.canvas.className = 'canto-canvas';
    this.ctx = this.canvas.getContext('2d');

    this.vignetteEl = document.createElement('div');
    this.vignetteEl.id = 'canto-vignette';
    this.vignetteEl.className = 'canto-vignette';

    this.containerEl.innerHTML = '';
    this.containerEl.appendChild(this.canvas);
    this.containerEl.appendChild(this.vignetteEl);

    // Offscreen buffer used solely during 1600ms Canto crossfades
    this.bufferCanvas = document.createElement('canvas');
    this.bufferCtx = this.bufferCanvas.getContext('2d');

    this.width = window.innerWidth || 1024;
    this.height = window.innerHeight || 768;
    this.dpr = 1;

    // Logical stage state
    this.depthMeters = options.initialDepth || 0;
    this.lockedCantoId = options.lockedCantoId || 'auto';
    this.useMeursaultPast = false;
    this.goldenAura = false;
    this.activeCanto = resolveActiveCanto({
      depthMeters: this.depthMeters,
      lockedCantoId: this.lockedCantoId,
    });
    this.assets.preloadTheme(this.activeCanto, this.useMeursaultPast);

    this.phase = 'ANSWERING'; // 'ANSWERING' | 'DIVING'
    this.worldScrollY = 0;
    this.sinnerYPct = 0.56;
    this.currentPose = 'idle'; // 'idle' | 'walk1' | 'walk2'
    this.lastStepCount = -1;

    // Active dive tween
    this.dive = null;
    // Active stagger flash
    this.stagger = null;
    // Active crossfade tween
    this.crossfade = null;

    // Ambient particles & world-locked footstep FX
    this.particles = [];
    this.footsteps = [];
    this.ambientTime = 0;

    this._seedParticles(this.activeCanto);
    this._applyVignetteForCanto(this.activeCanto, false);

    this._onResize = this._handleResize.bind(this);
    window.addEventListener('resize', this._onResize);
    this._handleResize();

    if (this.onCantoChange) this.onCantoChange(this.activeCanto);

    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this._loop.bind(this));
  }

  _handleResize() {
    this.width = Math.max(320, window.innerWidth || 1024);
    this.height = Math.max(400, window.innerHeight || 768);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    this.bufferCanvas.width = this.canvas.width;
    this.bufferCanvas.height = this.canvas.height;
  }

  _applyVignetteForCanto(canto, isDiving) {
    const baseOpacity = canto?.fx?.vignetteOpacity ?? 0.6;
    this.vignetteEl.style.setProperty('--vignette-base', String(baseOpacity));
    this.vignetteEl.classList.toggle('is-diving', Boolean(isDiving));
  }

  getActiveCanto() {
    return this.activeCanto;
  }

  setMeursaultPast(enabled) {
    this.useMeursaultPast = Boolean(enabled);
    this.assets.preloadTheme(this.activeCanto, this.useMeursaultPast);
  }

  setActiveCategory(categoryId) {
    this.activeCategoryId = categoryId || 'projectmoon';
  }

  setGoldenAura(enabled) {
    this.goldenAura = Boolean(enabled);
  }

  setDepth(depthMeters) {
    this.depthMeters = Math.max(0, depthMeters || 0);
    const next = resolveActiveCanto({
      depthMeters: this.depthMeters,
      lockedCantoId: this.lockedCantoId,
    });
    if (next.id !== this.activeCanto.id) {
      this._startCrossfade(next);
    }
  }

  setLockedCanto(cantoIdOrAuto) {
    this.lockedCantoId = cantoIdOrAuto || 'auto';
    const next = resolveActiveCanto({
      depthMeters: this.depthMeters,
      lockedCantoId: this.lockedCantoId,
    });
    if (next.id !== this.activeCanto.id) {
      this._startCrossfade(next);
    }
  }

  _startCrossfade(incomingCanto) {
    this.assets.preloadTheme(incomingCanto, this.useMeursaultPast);
    this.crossfade = {
      from: this.activeCanto,
      to: incomingCanto,
      elapsed: 0,
      duration: CROSSFADE_MS,
    };
    this.activeCanto = incomingCanto;
    this._seedParticles(incomingCanto);
    this._applyVignetteForCanto(incomingCanto, this.phase === 'DIVING');
    if (this.onCantoChange) this.onCantoChange(incomingCanto);
  }

  /**
   * Trigger a downward Sinner dive synced 1:1 with the 5-plane world and 7-gate Threat Scale.
   */
  triggerDive({
    depthDelta = 300,
    tierGateIndex = null,
    newTotalDepth = null,
    durationMs = 3450,
    onComplete = null,
  } = {}) {
    if (this.dive && this.dive.onComplete) {
      const prevCb = this.dive.onComplete;
      this.dive.onComplete = null;
      prevCb();
    }

    const scrollDist = getDiveScrollDistancePx(Math.max(0, depthDelta), tierGateIndex);
    const targetDepth = newTotalDepth !== null ? newTotalDepth : this.depthMeters;
    const pendingCanto = resolveActiveCanto({
      depthMeters: targetDepth,
      lockedCantoId: this.lockedCantoId,
    });
    const willSwitchCanto = pendingCanto.id !== this.activeCanto.id;
    const safeGate =
      tierGateIndex !== null && tierGateIndex !== undefined
        ? Math.max(0, Math.min(7, Math.round(tierGateIndex)))
        : 0;

    this.phase = 'DIVING';
    this.containerEl.dataset.phase = 'DIVING';
    this._applyVignetteForCanto(this.activeCanto, true);
    this.lastStepCount = -1;
    this.currentPose = 'idle';
    this.threatScale.startDive(safeGate);

    this.dive = {
      startScrollY: this.worldScrollY,
      scrollDist,
      elapsed: 0,
      duration: Math.max(1200, durationMs),
      targetDepth,
      tierGateIndex: safeGate,
      pendingCanto: willSwitchCanto ? pendingCanto : null,
      switchedCanto: false,
      onComplete,
    };
  }

  /**
   * Trigger a brief 380ms Sinner stagger/recoil flash and crack the 0m Threat Scale bar crimson.
   */
  triggerStagger(durationMs = 380) {
    this.stagger = {
      elapsed: 0,
      duration: durationMs,
    };
    this.threatScale.triggerZeroMeterCrack(Math.max(650, durationMs + 280));
  }

  /**
   * Complete an active dive immediately AND fire its onComplete callback (used by Skip Dive »).
   */
  completeActiveDiveEarly() {
    if (!this.dive) return;
    const doneCb = this.dive.onComplete;
    this.worldScrollY = this.dive.startScrollY + this.dive.scrollDist;
    this.depthMeters = this.dive.targetDepth;
    if (this.dive.pendingCanto && !this.dive.switchedCanto) {
      this._startCrossfade(this.dive.pendingCanto);
    }
    this.threatScale.finishDive();
    this.dive = null;
    this.phase = 'ANSWERING';
    this.sinnerYPct = 0.56;
    this.currentPose = 'idle';
    this.goldenAura = false;
    this.containerEl.dataset.phase = 'ANSWERING';
    this._applyVignetteForCanto(this.activeCanto, false);
    if (doneCb) doneCb();
  }

  /**
   * Cancel any active dive without firing onComplete (e.g., returning to Briefing).
   */
  skipActiveDive() {
    if (!this.dive) return;
    this.worldScrollY = this.dive.startScrollY + this.dive.scrollDist;
    this.depthMeters = this.dive.targetDepth;
    if (this.dive.pendingCanto && !this.dive.switchedCanto) {
      this._startCrossfade(this.dive.pendingCanto);
    }
    this.threatScale.resetToIdle();
    this.dive = null;
    this.phase = 'ANSWERING';
    this.sinnerYPct = 0.56;
    this.currentPose = 'idle';
    this.goldenAura = false;
    this.containerEl.dataset.phase = 'ANSWERING';
    this._applyVignetteForCanto(this.activeCanto, false);
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this._onResize);
  }

  _seedParticles(canto) {
    const type = canto?.fx?.ambient || 'ash-spores';
    const count = type === 'rain-shards' ? 42 : type === 'sun-dust-motes' ? 32 : 28;
    this.particles = [];
    for (let i = 0; i < count; i++) {
      this.particles.push(this._makeParticle(type, Math.random()));
    }
  }

  _makeParticle(type, yRatio = Math.random()) {
    const x = Math.random();
    const size = 2 + Math.random() * 4.5;
    return {
      x,
      y: yRatio,
      size,
      // 50% slower ambient particle motion for deliberate, theatrical atmosphere
      speedY: (0.02 + Math.random() * 0.06) * 0.5,
      speedX: (Math.random() - 0.5) * 0.015,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.5,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 1.1,
      type,
    };
  }

  _spawnFootstep(side, footScreenY) {
    const fxType = this.activeCanto?.fx?.footstep || 'mud-ripples';
    const offsetX = side === 'left' ? -13 : 13;
    const x = this.width * 0.5 + offsetX;
    this.footsteps.push({
      type: fxType,
      x,
      spawnScreenY: footScreenY,
      spawnWorldY: this.worldScrollY,
      age: 0,
      maxAge: fxType === 'spider-silk-pluck' ? 0.95 : 1.25,
      side,
      seed: Math.random() * 100,
    });
  }

  _loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    this.ambientTime += dt;

    this._update(dt);
    this._render();

    this.rafId = requestAnimationFrame(this._loop.bind(this));
  }

  _update(dt) {
    let diveProgressNow = 0;
    if (this.dive) {
      this.dive.elapsed += dt * 1000;
      const t = Math.min(1, this.dive.elapsed / this.dive.duration);
      diveProgressNow = t;
      const eased = diveEase(t);

      this.worldScrollY = this.dive.startScrollY + this.dive.scrollDist * eased;
      // Anchor feet comfortably near lower-middle viewport (0.50 -> 0.565 -> 0.50 shifted +0.06 so full tall sprite shows cleanly)
      this.sinnerYPct = computeDiveSinnerYPct(t) + 0.06;

      // Discrete GMS walk frame cadence (320ms per beat: idle -> walk1 -> idle -> walk2)
      const frame = getWalkFrameAtElapsed(this.dive.elapsed, WALK_FRAME_MS);
      this.currentPose = frame.pose;

      if (frame.stepCount !== this.lastStepCount) {
        this.lastStepCount = frame.stepCount;
        if ((frame.pose === 'walk1' || frame.pose === 'walk2') && t < 0.94) {
          const side = frame.pose === 'walk1' ? 'left' : 'right';
          this._spawnFootstep(side, this.sinnerYPct * this.height + 54);
          if (this.onFootstep) {
            this.onFootstep(this.activeCanto.id, frame.pose);
          }
        }
      }

      // Crossfade into next Canto mid-dive (~35% mark) when crossing a milestone
      if (this.dive.pendingCanto && !this.dive.switchedCanto && t >= 0.35) {
        this.dive.switchedCanto = true;
        this._startCrossfade(this.dive.pendingCanto);
      }

      // Sync flanking Threat Scale & fire ascending gate chimes
      this.threatScale.update(dt, { isDiving: true, diveProgress: diveProgressNow });

      if (t >= 1) {
        const doneCb = this.dive.onComplete;
        this.depthMeters = this.dive.targetDepth;
        this.threatScale.finishDive();
        this.dive = null;
        this.phase = 'ANSWERING';
        this.sinnerYPct = 0.56;
        this.currentPose = 'idle';
        this.goldenAura = false;
        this.containerEl.dataset.phase = 'ANSWERING';
        this._applyVignetteForCanto(this.activeCanto, false);
        if (doneCb) doneCb();
      }
    } else {
      this.sinnerYPct = 0.56;
      this.currentPose = 'idle';
      this.threatScale.update(dt, { isDiving: false, diveProgress: 0 });
    }

    // 2. Stagger timer
    if (this.stagger) {
      this.stagger.elapsed += dt * 1000;
      if (this.stagger.elapsed >= this.stagger.duration) {
        this.stagger = null;
      }
    }

    // 3. Crossfade timer (1600ms)
    if (this.crossfade) {
      this.crossfade.elapsed += dt * 1000;
      if (this.crossfade.elapsed >= this.crossfade.duration) {
        this.crossfade = null;
      }
    }

    // 4. Footstep FX aging
    for (let i = this.footsteps.length - 1; i >= 0; i--) {
      this.footsteps[i].age += dt;
      if (this.footsteps[i].age >= this.footsteps[i].maxAge) {
        this.footsteps.splice(i, 1);
      }
    }

    // 5. Ambient particles (50% slower drift & gentle upward push during DIVING)
    const divingBoost = this.phase === 'DIVING' ? -0.175 : 0;
    for (const p of this.particles) {
      p.phase += dt * 0.85;
      p.rot += dt * p.rotSpeed;
      let vy = p.speedY;
      if (p.type === 'ash-spores' || p.type === 'embers-nails' || p.type === 'smoke-embers') {
        vy = -p.speedY * 0.65;
      } else if (p.type === 'rain-shards') {
        vy = p.speedY * 4.4;
      } else if (p.type === 'sun-dust-motes') {
        vy = p.speedY * 0.2;
      }
      p.y += (vy + divingBoost) * dt;
      p.x += (p.speedX + Math.sin(p.phase) * 0.004) * dt;

      if (p.y < -0.05) {
        p.y = 1.04;
        p.x = Math.random();
      } else if (p.y > 1.06) {
        p.y = -0.04;
        p.x = Math.random();
      }
      if (p.x < -0.05) p.x = 1.04;
      if (p.x > 1.05) p.x = -0.04;
    }
  }

  _render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.crossfade) {
      const progress = Math.min(1, this.crossfade.elapsed / this.crossfade.duration);
      const alpha = smoothstep(progress);

      this._renderScene(ctx, this.crossfade.from);

      const bCtx = this.bufferCtx;
      bCtx.save();
      bCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      bCtx.clearRect(0, 0, this.width, this.height);
      this._renderScene(bCtx, this.crossfade.to);
      bCtx.restore();

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(this.bufferCanvas, 0, 0);
      ctx.restore();
    } else {
      this._renderScene(ctx, this.activeCanto);
    }

    ctx.restore();
  }

  _renderScene(ctx, canto) {
    const w = this.width;
    const h = this.height;
    const offsets = computeParallaxOffsets(this.worldScrollY);
    const feetY = this.sinnerYPct * h + 58;
    const isDiving = Boolean(this.dive);
    const diveProgress = this.dive ? Math.min(1, this.dive.elapsed / this.dive.duration) : 0;

    ctx.clearRect(0, 0, w, h);

    // Plane 1: Abyssal Skybox & Monumental Vista (0.10x)
    this._drawPlane1Skybox(ctx, canto, w, h, offsets.sky);

    // Plane 2: Multi-Story Distant Megastructures + Atmospheric Depth Fog (0.24x)
    this._drawPlane2Megastructure(ctx, canto, w, h, offsets.mega);

    // Plane 3: Textured Central Descent Spine (0.42x, locked 1:1 with Threat Scale)
    this._drawPlane3WalkSpine(ctx, canto, w, h, offsets.spine);

    // World-locked footsteps on Plane 3
    this._drawFootsteps(ctx, canto, w);

    // Flanking Dual-Sided Library of Ruina Threat Calibration Scale
    this.threatScale.render(ctx, {
      w,
      h,
      feetY,
      isDiving,
      diveProgress,
      targetGateIndex: this.dive ? this.dive.tierGateIndex : this.threatScale.activeTargetGate,
    });

    // Focused GMS-proportioned Sinner (anchored bottom-center)
    this._drawSinner(ctx, canto, w, h);

    // Plane 4: Flanking Inner Props & Volumetric Lighting/Mist (0.58x)
    this._drawPlane4FlankingPropsAndVolumetrics(ctx, canto, w, h, offsets.props);

    // Plane 5: Ornate Foreground Framing Pillars, Category Accents & Ambient Particles (0.82x)
    this._drawPlane5ForegroundAndCategoryAccents(ctx, canto, w, h, offsets.fore);
    this._drawAmbientParticles(ctx, canto, w, h);
  }

  // ===========================================================================
  // PLANES 1–3 (0.10x Skybox, 0.24x Megastructure, 0.42x Walk Spine)
  // ===========================================================================
  _drawPlane1Skybox(ctx, canto, w, h, offsetY) {
    const customImg = this.assets.getCustomUrl(canto.assets?.farBackgroundUrl);
    if (customImg) {
      const scale = Math.max(w / customImg.naturalWidth, h / customImg.naturalHeight);
      const dw = customImg.naturalWidth * scale;
      const dh = customImg.naturalHeight * scale;
      const dy = -((offsetY % dh) + dh) % dh;
      ctx.drawImage(customImg, (w - dw) / 2, dy, dw, dh);
      if (dy > 0) ctx.drawImage(customImg, (w - dw) / 2, dy - dh, dw, dh);
      return;
    }
    drawPlane1Skybox(ctx, canto, w, h, offsetY, {
      time: this.ambientTime,
      phase: this.phase,
    });
  }

  _drawPlane2Megastructure(ctx, canto, w, h, offsetY) {
    if (this.assets.getCustomUrl(canto.assets?.farBackgroundUrl)) return;
    drawPlane2Megastructure(ctx, canto, w, h, offsetY);
  }

  _drawPlane3WalkSpine(ctx, canto, w, h, offsetY) {
    const customTile = this.assets.getCustomUrl(canto.assets?.midTileUrl);
    if (customTile) {
      const scale = w / customTile.naturalWidth;
      const th = Math.max(80, customTile.naturalHeight * scale);
      tileLoop(offsetY, th, h, (y) => {
        ctx.drawImage(customTile, 0, y, w, th);
      });
      return;
    }
    drawPlane3WalkSpine(ctx, canto, w, h, offsetY, {
      time: this.ambientTime,
    });
  }

  // ===========================================================================
  // FOOTSTEP FX (locked 1:1 to Plane 3 SPINE scroll so steps drift upward)
  // ===========================================================================
  _drawFootsteps(ctx, canto, w) {
    const cx = w * 0.5;
    for (const fx of this.footsteps) {
      const p = fx.age / fx.maxAge;
      const alpha = Math.max(0, 1 - p);
      const y = fx.spawnScreenY - (this.worldScrollY - fx.spawnWorldY) * PARALLAX_SPEEDS.SPINE;

      ctx.save();
      switch (fx.type) {
        case 'mud-ripples': {
          ctx.strokeStyle = `rgba(163, 132, 92, ${alpha * 0.65})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(fx.x, y, 8 + p * 26, 3 + p * 10, 0, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'frost-cracks': {
          ctx.strokeStyle = `rgba(125, 211, 252, ${alpha * 0.85})`;
          ctx.lineWidth = 1.6;
          for (let i = 0; i < 6; i++) {
            const ang = (i * Math.PI) / 3 + fx.seed;
            const len = 8 + p * 22;
            ctx.beginPath();
            ctx.moveTo(fx.x, y);
            ctx.lineTo(fx.x + Math.cos(ang) * len, y + Math.sin(ang) * len * 0.55);
            ctx.stroke();
          }
          break;
        }
        case 'ember-sparks': {
          for (let i = 0; i < 5; i++) {
            const ang = -Math.PI * 0.5 + (i - 2) * 0.55 + Math.sin(fx.seed + i) * 0.2;
            const r = 4 + p * 30;
            ctx.fillStyle = i % 2 === 0 ? `rgba(234, 179, 8, ${alpha})` : `rgba(220, 38, 38, ${alpha})`;
            ctx.beginPath();
            ctx.arc(fx.x + Math.cos(ang) * r, y + Math.sin(ang) * r * 0.6, 2.2 * (1 - p * 0.4), 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
        case 'mirror-ripples': {
          ctx.strokeStyle = `rgba(16, 185, 129, ${alpha * 0.72})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          const sides = 6;
          const rx = 10 + p * 28;
          for (let i = 0; i <= sides; i++) {
            const a = (i * Math.PI * 2) / sides + 0.3;
            const px = fx.x + Math.cos(a) * rx;
            const py = y + Math.sin(a) * rx * 0.48;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          break;
        }
        case 'biolume-splash': {
          ctx.strokeStyle = `rgba(45, 212, 191, ${alpha * 0.85})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(fx.x, y, 8 + p * 24, 3 + p * 9, 0, 0, Math.PI * 2);
          ctx.stroke();
          for (let i = 0; i < 4; i++) {
            const sx = fx.x + (i - 1.5) * (8 + p * 12);
            const sy = y - Math.sin(p * Math.PI) * (10 + i * 2);
            ctx.fillStyle = `rgba(226, 232, 240, ${alpha * 0.8})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 2, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
        case 'violet-sparks': {
          ctx.strokeStyle = `rgba(192, 132, 252, ${alpha * 0.9})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(fx.x - 16 * (0.4 + p), y);
          ctx.lineTo(fx.x - 4, y - 5);
          ctx.lineTo(fx.x + 5, y + 4);
          ctx.lineTo(fx.x + 18 * (0.4 + p), y - 2);
          ctx.stroke();
          break;
        }
        case 'rose-petals': {
          for (let i = 0; i < 4; i++) {
            const px = fx.x + (i - 1.5) * (10 + p * 18);
            const py = y - Math.sin(p * Math.PI) * 14 + p * 8;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(p * 4 + i);
            ctx.fillStyle = i % 2 === 0 ? `rgba(244, 63, 94, ${alpha})` : `rgba(251, 191, 36, ${alpha * 0.8})`;
            ctx.beginPath();
            ctx.ellipse(0, 0, 4.5, 2.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          break;
        }
        case 'jade-lotus-ripples': {
          ctx.strokeStyle = `rgba(52, 211, 153, ${alpha * 0.82})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(fx.x, y, 8 + p * 34, 3 + p * 12, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = `rgba(253, 230, 138, ${alpha * 0.5})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(fx.x, y, 4 + p * 20, 2 + p * 7, 0, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'spider-silk-pluck': {
          const vib = Math.sin(p * Math.PI * 8) * (1 - p) * 10;
          ctx.strokeStyle = `rgba(225, 29, 72, ${alpha * 0.92})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx - 110, y - 4);
          ctx.quadraticCurveTo(fx.x, y + vib, cx + 110, y - 4);
          ctx.stroke();
          break;
        }
        case 'elongated-sun-shadow': {
          ctx.fillStyle = `rgba(15, 23, 42, ${alpha * 0.5})`;
          ctx.beginPath();
          ctx.ellipse(fx.x, y + 10 + p * 14, 14 + p * 16, 4 + p * 6, 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(254, 243, 199, ${alpha * 0.6})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(fx.x, y, 9 + p * 18, 3 + p * 6, 0, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        default: {
          ctx.strokeStyle = `${canto.palette.accent}`;
          ctx.globalAlpha = alpha * 0.6;
          ctx.beginPath();
          ctx.ellipse(fx.x, y, 8 + p * 22, 3 + p * 8, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  // ===========================================================================
  // FOCUSED SINNER RIG — Official GMS Sprites + Tall 1:2.3 Painted Fallback
  // Anchored strictly at bottom-center (0, 0 = feet). Don Quixote normalized 1.28x.
  // ===========================================================================
  _drawSinner(ctx, canto, w, h) {
    const isDiving = this.phase === 'DIVING';
    const rawId = canto.sinnerId || 'gregor';
    const spriteKey = rawId === 'meursault' && this.useMeursaultPast ? 'meursault-past' : rawId;
    const spec = GMS_SINNER_SPRITES[spriteKey] || GMS_SINNER_SPRITES.gregor;

    const rig = canto.sinnerRig || {
      scale: 1,
      hairColor: '#2b2420',
      coatColor: '#272320',
      accentColor: canto.palette.accent,
      weapon: 'blade',
      posture: 'upright',
    };

    // Stagger recoil offset & crimson flash intensity (380ms)
    let staggerX = 0;
    let staggerLean = 0;
    let staggerFlash = 0;
    if (this.stagger) {
      const sp = this.stagger.elapsed / this.stagger.duration;
      const decay = 1 - sp;
      staggerX = Math.sin(sp * Math.PI * 6) * 9 * decay;
      staggerLean = -0.09 * Math.sin(sp * Math.PI);
      staggerFlash = Math.max(0, Math.sin(sp * Math.PI)) * 0.65;
    }

    const baseX = w * 0.5 + staggerX;
    // Foot anchor position near center-lower screen so tall 1:2.3 silhouettes breathe nicely
    const feetY = this.sinnerYPct * h + 58;

    // 4.0s idle breathing sine loop; subtle crisp 3px lift during discrete walk1/walk2 steps
    const breathPhase = (this.ambientTime * Math.PI * 2) / IDLE_BREATH_PERIOD_S;
    const isStepping = isDiving && (this.currentPose === 'walk1' || this.currentPose === 'walk2');
    const bob = isDiving
      ? (isStepping ? -3.5 : 0)
      : Math.sin(breathPhase) * 2.5;

    // Soft elliptical ground contact shadow (+ elongated sunlit shadow for Canto X)
    const shadowScale = isDiving ? (isStepping ? 0.94 : 1.04) : 1 + Math.sin(breathPhase) * 0.04;
    ctx.save();
    ctx.fillStyle = canto.id === 'canto-10' ? 'rgba(15, 23, 42, 0.56)' : 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    if (canto.id === 'canto-10') {
      ctx.ellipse(baseX + 10, feetY + 2, 32 * shadowScale, 11 * shadowScale, 0.28, 0, Math.PI * 2);
    } else {
      ctx.ellipse(baseX, feetY + 1, 26 * shadowScale, 7.5 * shadowScale, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();

    // Golden aura flare behind Sinner during Star / Impuritas deep-cut dives
    if (this.goldenAura && isDiving) {
      const auraR = 92 + Math.sin(this.ambientTime * 4) * 8;
      const ag = ctx.createRadialGradient(baseX, feetY - 68, 12, baseX, feetY - 68, auraR);
      ag.addColorStop(0, 'rgba(243, 197, 88, 0.42)');
      ag.addColorStop(0.55, 'rgba(229, 195, 120, 0.16)');
      ag.addColorStop(1, 'rgba(229, 195, 120, 0)');
      ctx.save();
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(baseX, feetY - 68, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 1. Check custom asset override URLs on theme first
    const baseTallH = Math.min(182, Math.max(134, h * 0.24));
    const idleOverride = this.assets.getCustomUrl(canto.assets?.sinnerIdleUrl);
    const walkAsset = canto.assets?.sinnerWalkSpritesheetUrl;
    if (isDiving && walkAsset && Array.isArray(walkAsset) && walkAsset.length > 0) {
      const idx = this.currentPose === 'walk1' ? 1 % walkAsset.length : this.currentPose === 'walk2' ? 2 % walkAsset.length : 0;
      const img = this.assets.getCustomUrl(walkAsset[idx]);
      if (img) {
        this._drawSpriteBottomCenter(ctx, img, baseX, feetY + bob, baseTallH * spec.heightScale, staggerLean, staggerFlash);
        return;
      }
    } else if (!isDiving && idleOverride) {
      this._drawSpriteBottomCenter(ctx, idleOverride, baseX, feetY + bob, baseTallH * spec.heightScale, staggerLean, staggerFlash);
      return;
    }

    // 2. Check official GMS Sisyphe Mode 2D sprites (local manifest or single remote probe)
    const poseFile = this.currentPose === 'walk1' ? spec.walk1 : this.currentPose === 'walk2' ? spec.walk2 : spec.idle;
    const gmsImg = this.assets.getGmsSprite(poseFile);
    if (gmsImg) {
      this._drawSpriteBottomCenter(ctx, gmsImg, baseX, feetY + bob, baseTallH * spec.heightScale, staggerLean, staggerFlash);
      return;
    }

    // 3. Tall 1:2.3 GMS-proportioned painted 2D overworld Sinner canvas fallback
    this._drawGmsPaintedSinner(ctx, {
      spriteKey,
      canto,
      rig,
      x: baseX,
      feetY: feetY + bob,
      bodyH: Math.round(baseTallH * 0.94),
      pose: this.currentPose,
      breathPhase,
      staggerLean,
      staggerFlash,
      isDiving,
    });
  }

  _drawSpriteBottomCenter(ctx, img, x, feetY, targetH, lean, flash) {
    const scale = targetH / img.naturalHeight;
    const dw = img.naturalWidth * scale;
    const dh = targetH;
    ctx.save();
    ctx.translate(x, feetY);
    ctx.rotate(lean);
    ctx.drawImage(img, -dw / 2, -dh, dw, dh);
    if (flash > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = `rgba(214, 51, 58, ${flash})`;
      ctx.fillRect(-dw / 2, -dh, dw, dh);
    }
    ctx.restore();
  }

  _drawGmsPaintedSinner(ctx, opts) {
    const { spriteKey, rig, x, feetY, bodyH, pose, breathPhase, staggerLean, staggerFlash, isDiving } = opts;
    const isStepping = isDiving && (pose === 'walk1' || pose === 'walk2');
    // All coords normalized around a 148px-tall tall 1:2.3 figure with feet at (0, 0)
    const s = bodyH / 148;
    const stepL = pose === 'walk1' ? -8 : pose === 'walk2' ? 6 : 0;
    const stepR = pose === 'walk2' ? -8 : pose === 'walk1' ? 6 : 0;
    const armL = pose === 'walk1' ? 0.14 : pose === 'walk2' ? -0.14 : 0.02;
    const armR = pose === 'walk1' ? -0.14 : pose === 'walk2' ? 0.14 : -0.02;
    const sway = pose === 'walk1' ? -0.025 : pose === 'walk2' ? 0.025 : Math.sin(breathPhase) * 0.008;

    // Distinct per-Sinner palette overrides (including Meursault Past white/slate N Corp uniform)
    const palettes = {
      gregor: { hair: '#4a3528', coat: '#594230', inner: '#d9ccb8', scarf: '#8a3324', pants: '#211c19', shoe: '#181412', eye: '#3d2a1f' },
      rodion: { hair: '#752a25', coat: '#242329', inner: '#e5ddd0', scarf: '#d49d35', pants: '#1c1a1f', shoe: '#171316', eye: '#4a251d' },
      sinclair: { hair: '#e4c36d', coat: '#262326', inner: '#eee8dc', scarf: '#cc2929', pants: '#1c1a1d', shoe: '#161314', eye: '#856522' },
      'yi-sang': { hair: '#181b21', coat: '#21252d', inner: '#dcd8cf', scarf: '#10b981', pants: '#15181e', shoe: '#111317', eye: '#262930' },
      ishmael: { hair: '#d46722', coat: '#222b38', inner: '#e8e2d5', scarf: '#2dd4bf', pants: '#191f29', shoe: '#16181c', eye: '#4f311b' },
      heathcliff: { hair: '#2e221f', coat: '#2a2531', inner: '#dfd8cc', scarf: '#7e22ce', pants: '#1b1821', shoe: '#141216', eye: '#3b2b27' },
      'don-quixote': { hair: '#f4d363', coat: '#2b242c', inner: '#f3ebd8', scarf: '#b91c1c', pants: '#1d191f', shoe: '#eab308', eye: '#b45309' },
      'hong-lu': { hair: '#171d26', coat: '#1e282d', inner: '#f2ece1', scarf: '#34d399', pants: '#151a1d', shoe: '#121517', eye: '#34d399' },
      ryoshu: { hair: '#131317', coat: '#1d181b', inner: '#ece5d8', scarf: '#e11d48', pants: '#141114', shoe: '#110e10', eye: '#b91c1c' },
      meursault: { hair: '#1c222d', coat: '#263447', inner: '#dde2e8', scarf: '#9e7a36', pants: '#18212e', shoe: '#131820', eye: '#2e3f54' },
      'meursault-past': { hair: '#1d222b', coat: '#d9d3c7', inner: '#f7f3eb', scarf: '#6e6a61', pants: '#2c313b', shoe: '#191b20', eye: '#3d4552' },
      outis: { hair: '#3b2c25', coat: '#2d3629', inner: '#dfd9cb', scarf: '#ca8a04', pants: '#1c211a', shoe: '#151714', eye: '#4a3525' },
      faust: { hair: '#e5e9f0', coat: '#22262e', inner: '#f4f1ea', scarf: '#94a3b8', pants: '#181a20', shoe: '#121318', eye: '#475569' },
      dante: { hair: '#991b1b', coat: '#261f1e', inner: '#e7e0d2', scarf: '#d97706', pants: '#171413', shoe: '#110f0e', eye: '#f59e0b' },
    };
    const p = palettes[spriteKey] || {
      hair: rig.hairColor, coat: rig.coatColor, inner: '#e8e0d0', scarf: rig.accentColor,
      pants: '#1a1818', shoe: '#141212', eye: '#222',
    };

    ctx.save();
    ctx.translate(x, feetY);
    ctx.scale(s, s);
    ctx.rotate(staggerLean + sway);

    // Subtle crisp outline pass style matching painted 2D GMS sprites
    const outline = 'rgba(10, 8, 7, 0.85)';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // --- Behind-back hair & signature weapons ---
    if (spriteKey === 'ishmael' || spriteKey === 'rodion' || spriteKey === 'faust') {
      ctx.fillStyle = p.hair;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-17, -124);
      ctx.quadraticCurveTo(-24, -84, -18, spriteKey === 'ishmael' ? -52 : -68);
      ctx.lineTo(18, spriteKey === 'ishmael' ? -52 : -68);
      ctx.quadraticCurveTo(24, -84, 17, -124);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (spriteKey === 'hong-lu') {
      ctx.save();
      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.moveTo(4, -126);
      ctx.quadraticCurveTo(22, -100, 14 + (pose === 'walk1' ? 4 : pose === 'walk2' ? -4 : 0), -58);
      ctx.lineTo(8, -56);
      ctx.quadraticCurveTo(14, -96, -2, -122);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(10, -116, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (spriteKey === 'yi-sang') {
      // Faint mirrored feather-wing shadow behind Yi Sang
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
      ctx.lineWidth = 1.1;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 6, -96);
        ctx.quadraticCurveTo(side * 42, -122, side * 52, -72);
        ctx.quadraticCurveTo(side * 30, -64, side * 8, -76);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    } else if (spriteKey === 'ryoshu') {
      // Sheathed crimson odachi (Arayashiki) diagonally behind shoulders
      ctx.save();
      ctx.rotate(-0.52);
      ctx.fillStyle = '#9f1239';
      ctx.fillRect(-3.5, -138, 7, 118);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-5, -142, 10, 4);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-3, -162, 6, 20);
      ctx.restore();
    }

    // --- Long slender GMS legs & boots (feet land cleanly at y=0) ---
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = outline;
    // Left leg
    ctx.fillStyle = p.pants;
    ctx.fillRect(-11.5, -56, 9, 48 + stepL * 0.45);
    ctx.fillStyle = p.shoe;
    drawRoundedRect(ctx, -13, -11 + stepL * 0.45, 12, 11, 2.5);
    ctx.fill();
    ctx.stroke();
    if (spriteKey === 'don-quixote') {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-13, -4 + stepL * 0.45, 12, 3);
    }

    // Right leg
    ctx.fillStyle = p.pants;
    ctx.fillRect(2.5, -56, 9, 48 + stepR * 0.45);
    ctx.fillStyle = p.shoe;
    drawRoundedRect(ctx, 1, -11 + stepR * 0.45, 12, 11, 2.5);
    ctx.fill();
    ctx.stroke();
    if (spriteKey === 'don-quixote') {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(1, -4 + stepR * 0.45, 12, 3);
    }

    // --- Tailored Long Coat / Torso ---
    const flare = isStepping ? 4 : 1.5;
    ctx.fillStyle = p.coat;
    ctx.beginPath();
    ctx.moveTo(-16, -104);
    ctx.lineTo(16, -104);
    ctx.lineTo(19 + flare, -38);
    ctx.lineTo(6, -34);
    ctx.lineTo(0, -48);
    ctx.lineTo(-6, -34);
    ctx.lineTo(-19 - flare, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner waistcoat shirt & tie/cravat
    ctx.fillStyle = p.inner;
    ctx.beginPath();
    ctx.moveTo(-7, -103);
    ctx.lineTo(7, -103);
    ctx.lineTo(5, -62);
    ctx.lineTo(-5, -62);
    ctx.closePath();
    ctx.fill();

    // Sinner crimson/gold accent tie or belt
    ctx.fillStyle = p.scarf;
    ctx.fillRect(-2.4, -101, 4.8, 30);
    ctx.fillStyle = '#c89d4c';
    ctx.fillRect(-14, -68, 28, 3); // Brass belt trim

    // Rodion fur collar trim
    if (spriteKey === 'rodion') {
      ctx.fillStyle = '#d6d0c4';
      ctx.beginPath();
      ctx.ellipse(0, -103, 18, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Meursault (Past) N Corp shoulder insignia & brass buttons
    if (spriteKey === 'meursault-past') {
      ctx.fillStyle = '#505663';
      ctx.fillRect(-16, -103, 32, 7);
      ctx.fillStyle = '#b49450';
      for (const by of [-88, -76, -60]) {
        ctx.beginPath();
        ctx.arc(-6, by, 1.8, 0, Math.PI * 2);
        ctx.arc(6, by, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Left Arm
    ctx.save();
    ctx.translate(-16, -100);
    ctx.rotate(armL + 0.08);
    ctx.fillStyle = p.coat;
    drawRoundedRect(ctx, -5, 0, 8.5, 42, 3.5);
    ctx.fill();
    ctx.stroke();
    if (spriteKey === 'meursault' || spriteKey === 'meursault-past') {
      ctx.fillStyle = spriteKey === 'meursault-past' ? '#4a5568' : '#b45309';
      drawRoundedRect(ctx, -6, 30, 10.5, 14, 2.5);
      ctx.fill();
      ctx.stroke();
    } else if (spriteKey === 'ishmael') {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-4, 34, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Right Arm (+ Gregor's insectoid chitinous arm!)
    ctx.save();
    ctx.translate(16, -100);
    ctx.rotate(armR - 0.08);
    if (spriteKey === 'gregor') {
      ctx.fillStyle = '#402c1e';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-3, 0);
      ctx.lineTo(8, 5);
      ctx.lineTo(13, 30);
      ctx.lineTo(5, 48);
      ctx.lineTo(-4, 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = p.coat;
      drawRoundedRect(ctx, -3.5, 0, 8.5, 42, 3.5);
      ctx.fill();
      ctx.stroke();
      if (spriteKey === 'meursault' || spriteKey === 'meursault-past') {
        ctx.fillStyle = spriteKey === 'meursault-past' ? '#4a5568' : '#b45309';
        drawRoundedRect(ctx, -4.5, 30, 10.5, 14, 2.5);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();

    // --- Signature Foreground Weapons (Don Quixote's tall lance reaches ~1.28x height!) ---
    this._drawGmsWeapon(ctx, spriteKey, pose, isDiving);

    // --- Neck & Tall Sculpted Head ---
    ctx.fillStyle = '#f1dfd0';
    ctx.fillRect(-4.5, -112, 9, 10);

    if (spriteKey === 'dante') {
      // Dante's flaming clock head
      ctx.fillStyle = '#181414';
      ctx.strokeStyle = '#e5c378';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -124, 15.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -124);
      ctx.lineTo(0, -135);
      ctx.moveTo(0, -124);
      ctx.lineTo(8, -121);
      ctx.stroke();
      // Gentle flame crown
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-6, -139);
      ctx.lineTo(0, -152 - Math.sin(breathPhase * 2) * 3);
      ctx.lineTo(6, -139);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#f2dfd0';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, -124, 13.5, 15.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Hair crown & bangs
      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.arc(0, -127, 15.2, Math.PI * 0.88, Math.PI * 2.12);
      ctx.lineTo(15, -117);
      ctx.lineTo(8, -125);
      ctx.lineTo(0, -121);
      ctx.lineTo(-8, -125);
      ctx.lineTo(-15, -117);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ishmael knotted rope headband
      if (spriteKey === 'ishmael') {
        ctx.strokeStyle = '#d6c3a1';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, -126, 14.5, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      }

      // Sinclair golden Signet shimmer during dive
      if (spriteKey === 'sinclair' && isDiving) {
        ctx.save();
        ctx.strokeStyle = '#facc15';
        ctx.shadowColor = '#dc2626';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(0, -134);
        ctx.lineTo(3, -129);
        ctx.lineTo(0, -124);
        ctx.lineTo(-3, -129);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Eyes
      ctx.fillStyle = p.eye;
      ctx.fillRect(-6, -121, 2.8, 3.6);
      if (spriteKey === 'hong-lu') {
        ctx.fillStyle = '#34d399';
        ctx.shadowColor = '#34d399';
        ctx.shadowBlur = 9;
        ctx.fillRect(3.2, -121, 3.4, 3.8);
        ctx.shadowBlur = 0;
      } else {
        ctx.fillRect(3.2, -121, 2.8, 3.6);
      }

      // Ryōshū glowing cigarette & slow drifting smoke curl
      if (spriteKey === 'ryoshu') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(3, -114, 9, 2);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(11, -114, 2.5, 2);
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.5)';
        ctx.lineWidth = 1.2;
        const sm = Math.sin(this.ambientTime * 2) * 4;
        ctx.beginPath();
        ctx.moveTo(13, -114);
        ctx.bezierCurveTo(18 + sm, -124, 12 - sm, -136, 20 + sm, -150);
        ctx.stroke();
      }
    }

    // Stagger recoil crimson flash tint
    if (staggerFlash > 0) {
      ctx.fillStyle = `rgba(214, 51, 58, ${staggerFlash * 0.58})`;
      drawRoundedRect(ctx, -28, -148, 56, 152, 24);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawGmsWeapon(ctx, spriteKey, pose, isDiving) {
    const tilt = pose === 'walk1' ? 0.04 : pose === 'walk2' ? -0.04 : 0;
    ctx.save();
    ctx.rotate(tilt * (isDiving ? 1 : 0.4));
    ctx.strokeStyle = 'rgba(10, 8, 7, 0.85)';
    ctx.lineWidth = 1.3;

    switch (spriteKey) {
      case 'rodion': // Battleaxe
        ctx.fillStyle = '#78716c';
        ctx.fillRect(19, -142, 4, 122);
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(23, -138);
        ctx.lineTo(42, -146);
        ctx.quadraticCurveTo(46, -126, 36, -112);
        ctx.lineTo(23, -122);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      case 'sinclair': // Two-handed Halberd held diagonally
        ctx.save();
        ctx.rotate(0.32);
        ctx.fillStyle = '#6e6258';
        ctx.fillRect(0, -158, 3.8, 138);
        ctx.fillStyle = '#d4d4d8';
        ctx.beginPath();
        ctx.moveTo(2, -168);
        ctx.lineTo(9, -146);
        ctx.lineTo(20, -136);
        ctx.lineTo(4, -126);
        ctx.lineTo(-5, -146);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        break;
      case 'ishmael': // Harpoon
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(18, -148, 3.4, 132);
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(19.7, -158);
        ctx.lineTo(26, -140);
        ctx.lineTo(13, -140);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      case 'heathcliff': // Heavy metal bat
        ctx.save();
        ctx.rotate(-0.28);
        ctx.fillStyle = '#3f4552';
        ctx.fillRect(18, -130, 8, 66);
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(18, -96, 8, 4);
        ctx.restore();
        break;
      case 'don-quixote': // Oversized spiral jousting lance (~1.28x height silhouette!)
        ctx.save();
        ctx.rotate(0.14);
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.moveTo(22, -188);
        ctx.lineTo(31, -56);
        ctx.lineTo(14, -56);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#991b1b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(17, -76);
        ctx.lineTo(27, -96);
        ctx.moveTo(18, -110);
        ctx.lineTo(26, -130);
        ctx.moveTo(20, -146);
        ctx.lineTo(24, -162);
        ctx.stroke();
        ctx.restore();
        break;
      case 'outis': // Gunblade saber
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(20, -108, 4, 62);
        ctx.fillStyle = '#b49450';
        ctx.fillRect(16, -54, 12, 5);
        break;
      case 'faust': // Zweihander
        ctx.fillStyle = '#d1d5db';
        ctx.fillRect(20, -146, 5.5, 96);
        ctx.fillStyle = '#9e7a36';
        ctx.fillRect(13, -64, 19, 4.5);
        break;
      default:
        break;
    }
    ctx.restore();
  }

  // ===========================================================================
  // PLANES 4 & 5 (0.58x Props & Volumetrics, 0.82x Foreground Pillars & Accents)
  // ===========================================================================
  _drawPlane4FlankingPropsAndVolumetrics(ctx, canto, w, h, offsetY) {
    drawPlane4FlankingProps(ctx, canto, w, h, offsetY, {
      time: this.ambientTime,
    });
  }

  _drawPlane5ForegroundAndCategoryAccents(ctx, canto, w, h, offsetY) {
    const customFg = this.assets.getCustomUrl(canto.assets?.foregroundUrl);
    if (customFg) {
      const scale = w / customFg.naturalWidth;
      const th = Math.max(80, customFg.naturalHeight * scale);
      tileLoop(offsetY, th, h, (y) => {
        ctx.drawImage(customFg, 0, y, w, th);
      });
      return;
    }
    drawPlane5Foreground(ctx, canto, w, h, offsetY, {
      time: this.ambientTime,
      activeCategoryId: this.activeCategoryId,
      lockedCantoId: this.lockedCantoId,
    });
  }

  // ===========================================================================
  // AMBIENT PARTICLE LOOP
  // ===========================================================================
  _drawAmbientParticles(ctx, canto, w, h) {
    for (const p of this.particles) {
      const px = p.x * w;
      const py = p.y * h;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(px, py);
      ctx.rotate(p.rot);

      switch (p.type) {
        case 'ash-spores':
          ctx.fillStyle = '#c4a484';
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'coins-snow':
          if (p.size > 4.4) {
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.8, p.size * 0.45, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        case 'embers-nails':
          ctx.fillStyle = p.size > 4.2 ? '#f59e0b' : '#dc2626';
          ctx.fillRect(-p.size * 0.4, -p.size * 0.4, p.size * 0.8, p.size * 0.8);
          break;
        case 'glass-droplets':
          ctx.fillStyle = p.size > 4 ? '#10b981' : '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.6, 0);
          ctx.lineTo(0, p.size * 0.7);
          ctx.lineTo(-p.size * 0.6, 0);
          ctx.closePath();
          ctx.fill();
          break;
        case 'seafoam-mist':
          ctx.fillStyle = p.size > 4 ? '#2dd4bf' : '#e2e8f0';
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'rain-shards':
          ctx.strokeStyle = p.size > 4.8 ? '#c084fc' : '#cbd5e1';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(-2, 10);
          ctx.stroke();
          break;
        case 'confetti-petals':
          ctx.fillStyle = p.size > 4.3 ? '#fbbf24' : '#f43f5e';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.9, p.size * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'peach-blossoms':
          ctx.fillStyle = p.size > 4.6 ? '#34d399' : '#fda4af';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.85, p.size * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'smoke-embers':
          ctx.fillStyle = p.size > 4.3 ? '#e11d48' : '#f97316';
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'sun-dust-motes':
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        default:
          ctx.fillStyle = canto.palette.accent;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
      }
      ctx.restore();
    }
  }
}
