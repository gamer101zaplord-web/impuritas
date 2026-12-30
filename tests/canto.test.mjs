import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CANTO_THEMES,
  EXTENSIBLE_CANTO_TEMPLATES,
  validateCantoTheme,
  registerCantoTheme,
  getCantoById,
  getCantoForDepth,
  resolveActiveCanto,
} from '../data/cantos.js';

import {
  PARALLAX_SPEEDS,
  THREAT_GATE_SPACING_PX,
  WALK_FRAME_MS,
  IDLE_BREATH_PERIOD_S,
  CROSSFADE_MS,
  diveEase,
  getDiveDurationMs,
  getDiveScrollDistancePx,
  computeParallaxOffsets,
  computeThreatScaleState,
  computeDiveSinnerYPct,
  getWalkFrameAtElapsed,
  smoothstep,
} from '../engine/diveMath.js';

const EXPECTED_SINNERS = [
  'Gregor',
  'Rodion',
  'Sinclair',
  'Yi Sang',
  'Ishmael',
  'Heathcliff',
  'Don Quixote',
  'Hong Lu',
  'Ryōshū',
  'Meursault',
];

const REQUIRED_ASSET_KEYS = [
  'farBackgroundUrl',
  'midTileUrl',
  'foregroundUrl',
  'sinnerIdleUrl',
  'sinnerWalkSpritesheetUrl',
  'walkFrameCount',
];

test('CANTO_THEMES defines Cantos I-X in ascending minDepth order with required asset slots', () => {
  assert.equal(CANTO_THEMES.length, 10);

  for (let i = 0; i < CANTO_THEMES.length; i++) {
    const canto = CANTO_THEMES[i];
    const check = validateCantoTheme(canto);
    assert.ok(check.valid, `Invalid ${canto.id}: ${check.errors.join(', ')}`);
    assert.equal(canto.sinner, EXPECTED_SINNERS[i]);

    for (const key of REQUIRED_ASSET_KEYS) {
      assert.ok(key in canto.assets, `Missing assets.${key} on ${canto.id}`);
    }

    if (i > 0) {
      assert.ok(
        canto.minDepth > CANTO_THEMES[i - 1].minDepth,
        `minDepth must strictly ascend at ${canto.id}`
      );
    }
  }
});

test('depth milestone lookup and manual lock resolution work accurately', () => {
  assert.equal(getCantoForDepth(0).id, 'canto-1');
  assert.equal(getCantoForDepth(499).id, 'canto-1');
  assert.equal(getCantoForDepth(500).id, 'canto-2');
  assert.equal(getCantoForDepth(1500).id, 'canto-4');
  assert.equal(getCantoForDepth(4000).id, 'canto-8');
  assert.equal(getCantoForDepth(4700).id, 'canto-9');
  assert.equal(getCantoForDepth(5500).id, 'canto-10');
  assert.equal(getCantoForDepth(7000).id, 'canto-10');

  assert.equal(
    resolveActiveCanto({ depthMeters: 100, lockedCantoId: 'canto-9' }).id,
    'canto-9'
  );
  assert.equal(
    resolveActiveCanto({ depthMeters: 3400, lockedCantoId: 'auto' }).id,
    'canto-7'
  );
  assert.equal(getCantoById('canto-10').sinner, 'Meursault');
});

test('extensibility: Prologue and Canto XI templates pass validation and register cleanly', () => {
  const initialLen = CANTO_THEMES.length;
  const orig = [...CANTO_THEMES];

  try {
    assert.ok(validateCantoTheme(EXTENSIBLE_CANTO_TEMPLATES.prologue).valid);
    assert.ok(validateCantoTheme(EXTENSIBLE_CANTO_TEMPLATES.canto11).valid);
    assert.ok(validateCantoTheme(EXTENSIBLE_CANTO_TEMPLATES.canto12).valid);

    registerCantoTheme(EXTENSIBLE_CANTO_TEMPLATES.canto11);
    assert.equal(CANTO_THEMES.length, initialLen + 1);
    assert.equal(getCantoForDepth(6300).sinner, 'Outis');
    assert.throws(() => registerCantoTheme({ id: 'broken' }));
  } finally {
    CANTO_THEMES.length = 0;
    CANTO_THEMES.push(...orig);
  }
});

test('diveMath: slower theatrical cubic-bezier(0.25, 0.9, 0.3, 1) is monotonic', () => {
  assert.equal(diveEase(0), 0);
  assert.equal(diveEase(1), 1);

  let prev = 0;
  for (let i = 1; i <= 20; i++) {
    const val = diveEase(i / 20);
    assert.ok(val >= prev, `Expected monotonic ease at t=${i / 20}`);
    prev = val;
  }

  assert.ok(diveEase(0.25) > 0.45, `Expected measured fast start; got ${diveEase(0.25)}`);
  assert.equal(smoothstep(0), 0);
  assert.equal(smoothstep(0.5), 0.5);
  assert.equal(smoothstep(1), 1);
});

test('diveMath: 5-plane parallax speeds, 7-gate dive durations, 320ms walk beats & exact gate alignment', () => {
  assert.equal(PARALLAX_SPEEDS.SKY, 0.10);
  assert.equal(PARALLAX_SPEEDS.MEGA, 0.24);
  assert.equal(PARALLAX_SPEEDS.SPINE, 0.42);
  assert.equal(PARALLAX_SPEEDS.PROPS, 0.58);
  assert.equal(PARALLAX_SPEEDS.FORE, 0.82);

  const off = computeParallaxOffsets(1000);
  assert.equal(off.sky, 100);
  assert.equal(off.mega, 240);
  assert.equal(off.spine, 420);
  assert.equal(off.props, 580);
  assert.equal(off.fore, 820);

  assert.equal(WALK_FRAME_MS, 320);
  assert.equal(IDLE_BREATH_PERIOD_S, 4.0);
  assert.equal(CROSSFADE_MS, 1800);

  assert.equal(getWalkFrameAtElapsed(0).pose, 'idle');
  assert.equal(getWalkFrameAtElapsed(320).pose, 'walk1');
  assert.equal(getWalkFrameAtElapsed(640).pose, 'idle');
  assert.equal(getWalkFrameAtElapsed(960).pose, 'walk2');
  assert.equal(getWalkFrameAtElapsed(1280).pose, 'idle');

  assert.equal(getDiveDurationMs(0), 0);
  assert.equal(getDiveDurationMs(10), 2400);
  assert.equal(getDiveDurationMs(15), 2750);
  assert.equal(getDiveDurationMs(20), 3100);
  assert.equal(getDiveDurationMs(30), 3450);
  assert.equal(getDiveDurationMs(50), 3900);
  assert.equal(getDiveDurationMs(75), 4350);
  assert.equal(getDiveDurationMs(100), 4800);

  // SPINE scroll matches gate index * THREAT_GATE_SPACING_PX 1:1
  const dist4 = getDiveScrollDistancePx(300, 4);
  assert.equal(Math.round(dist4 * PARALLAX_SPEEDS.SPINE), 4 * THREAT_GATE_SPACING_PX);

  // Sequential Threat Scale traversal lands squarely on targetGateIndex at feetY=420
  const start = computeThreatScaleState({ targetGateIndex: 4, progress: 0, feetY: 420 });
  assert.equal(start.highestCrossedGate, 0);
  assert.equal(start.gates[0].screenY, 420);

  const landed = computeThreatScaleState({ targetGateIndex: 4, progress: 1, feetY: 420 });
  assert.equal(landed.highestCrossedGate, 4);
  assert.equal(landed.landed, true);
  assert.equal(Math.round(landed.gates[4].screenY), 420);
  assert.equal(landed.gates[4].passed, true);
  assert.equal(landed.gates[5].passed, false);

  assert.equal(computeDiveSinnerYPct(0), 0.5);
  assert.equal(computeDiveSinnerYPct(1), 0.5);
});

test('motion.js & 7-pass parallax: frame-rate-independent damp across 60Hz/120Hz and exact pass speeds', async () => {
  const { clampDt, damp, dampAngle, loadMotionReduced, saveMotionReduced } = await import('../engine/motion.js');
  const { PASS_PARALLAX_SPEEDS, computeSevenPassOffsets } = await import('../engine/diveMath.js');

  assert.equal(clampDt(1000, 0, 0.05), 0.05);
  assert.equal(clampDt(1016, 1000, 0.05), 0.016);

  // Simulate 0.5s of damping at 60Hz vs 120Hz — must converge to identical value
  let x60 = 0;
  for (let i = 0; i < 30; i++) x60 = damp(x60, 100, 4.2, 0.5 / 30);
  let x120 = 0;
  for (let i = 0; i < 60; i++) x120 = damp(x120, 100, 4.2, 0.5 / 60);
  assert.ok(Math.abs(x60 - x120) < 1e-9, `Expected FR-independent damp, got ${x60} vs ${x120}`);

  // Shortest-arc angle damping across -PI/+PI wrap
  const ang = dampAngle(Math.PI - 0.1, -Math.PI + 0.1, 10, 0.1);
  assert.ok(Math.abs(ang) > 2.9, `Expected shortest arc near +-PI, got ${ang}`);

  // Reduced motion storage round-trip
  const mem = new Map();
  const mock = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(loadMotionReduced(mock), false);
  saveMotionReduced(true, mock);
  assert.equal(loadMotionReduced(mock), true);

  assert.equal(PASS_PARALLAX_SPEEDS.VAULT, 0.08);
  assert.equal(PASS_PARALLAX_SPEEDS.LANDMARKS, 0.16);
  assert.equal(PASS_PARALLAX_SPEEDS.COLONNADE, 0.28);
  assert.equal(PASS_PARALLAX_SPEEDS.SPINE, 0.42);
  assert.equal(PASS_PARALLAX_SPEEDS.LIGHTING, 0.50);
  assert.equal(PASS_PARALLAX_SPEEDS.PARTICLE_FAR, 0.35);
  assert.equal(PASS_PARALLAX_SPEEDS.PARTICLE_MID, 0.60);
  assert.equal(PASS_PARALLAX_SPEEDS.PARTICLE_NEAR, 1.05);
  assert.equal(PASS_PARALLAX_SPEEDS.FOREGROUND, 0.82);

  const pOff = computeSevenPassOffsets(1000);
  assert.equal(pOff.vault, 80);
  assert.equal(pOff.spine, 420);
  assert.equal(pOff.foreground, 820);
});
