/**
 * Pure animation, easing, 5-plane parallax, walk-cadence, Sinner anchor, and
 * 7-gate Threat Scale traversal math for IMPURITAS.
 * Kept DOM-free so Node unit tests and playtest scripts verify invariants directly.
 */

export const PARALLAX_SPEEDS = Object.freeze({
  SKY: 0.10,
  MEGA: 0.24,
  SPINE: 0.42,
  PROPS: 0.58,
  FORE: 0.82,
  // Legacy aliases mapped to Skybox / Spine planes
  FAR: 0.10,
  MID: 0.42,
});

export const PASS_PARALLAX_SPEEDS = Object.freeze({
  VAULT: 0.08,
  LANDMARKS: 0.16,
  COLONNADE: 0.28,
  SPINE: 0.42,
  LIGHTING: 0.50,
  PARTICLE_FAR: 0.35,
  PARTICLE_MID: 0.60,
  PARTICLE_NEAR: 1.05,
  FOREGROUND: 0.82,
});

export const WALK_FRAME_MS = 320; // 300–340ms per beat (~1.28s full 4-beat stride)
export const WALK_SEQUENCE = Object.freeze(['idle', 'walk1', 'idle', 'walk2']);
export const IDLE_BREATH_PERIOD_S = 4.0;
export const CROSSFADE_MS = 1800;

/** World-space pixel spacing between sequential Threat Scale gates (0..7). */
export const THREAT_GATE_SPACING_PX = 132;

const TIER_DIVE_DURATIONS = Object.freeze({
  10: 2400,  // I · Canard
  15: 2750,  // II · Urban Myth
  20: 3100,  // III · Urban Legend
  30: 3450,  // IV · Urban Plague
  50: 3900,  // V · Urban Nightmare
  75: 4350,  // VI · Star of the City
  100: 4800, // VII · Impuritas Civitatis
});

const DEPTH_TO_GATE = Object.freeze({
  0: 0,
  100: 1,
  150: 2,
  200: 3,
  300: 4,
  500: 5,
  750: 6,
  1000: 7,
});

function sampleBezier(u, p1, p2) {
  const inv = 1 - u;
  return 3 * inv * inv * u * p1 + 3 * inv * u * u * p2 + u * u * u;
}

function sampleBezierDerivative(u, p1, p2) {
  const inv = 1 - u;
  return (
    3 * inv * inv * p1 +
    6 * inv * u * (p2 - p1) +
    3 * u * u * (1 - p2)
  );
}

/**
 * Construct a cubic-bezier easing function matching CSS cubic-bezier(x1, y1, x2, y2).
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @returns {(t: number) => number}
 */
export function cubicBezier(x1, y1, x2, y2) {
  return function ease(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;

    let u = t;
    for (let i = 0; i < 6; i++) {
      const err = sampleBezier(u, x1, x2) - t;
      if (Math.abs(err) < 1e-6) break;
      const slope = sampleBezierDerivative(u, x1, x2);
      if (Math.abs(slope) < 1e-6) break;
      u -= err / slope;
      if (u < 0 || u > 1) break;
    }

    if (u < 0 || u > 1 || Math.abs(sampleBezier(u, x1, x2) - t) > 1e-5) {
      let lo = 0;
      let hi = 1;
      u = t;
      for (let i = 0; i < 16; i++) {
        const val = sampleBezier(u, x1, x2);
        if (Math.abs(val - t) < 1e-6) break;
        if (val < t) lo = u;
        else hi = u;
        u = (lo + hi) * 0.5;
      }
    }

    return sampleBezier(u, y1, y2);
  };
}

/** Deliberate, weighty theatrical dive easing: smooth ease-in and gentle settle. */
export const diveEase = cubicBezier(0.25, 0.9, 0.3, 1);

/**
 * Map answer tier points to dive animation duration in ms (2400–4800ms scaled by gates crossed).
 * @param {number} tierPoints
 * @returns {number}
 */
export function getDiveDurationMs(tierPoints) {
  if (!tierPoints || tierPoints <= 0) return 0;
  if (TIER_DIVE_DURATIONS[tierPoints] !== undefined) {
    return TIER_DIVE_DURATIONS[tierPoints];
  }
  const clamped = Math.max(10, Math.min(100, tierPoints));
  return Math.round(2400 + ((clamped - 10) / 90) * 2400);
}

/**
 * Return exact vertical ladder distance in pixels for a gate index (0..7).
 * @param {number} gateIndex
 * @returns {number}
 */
export function getGateLadderOffsetPx(gateIndex) {
  const safe = Math.max(0, Math.min(7, Math.round(Number(gateIndex) || 0)));
  return safe * THREAT_GATE_SPACING_PX;
}

/**
 * Compute world scroll travel distance in CSS pixels for a dive.
 * Locks Plane 3 (SPINE = 0.42x) 1:1 with the Threat Scale gate ladder distance!
 * @param {number} depthDelta
 * @param {number|null} [gateIndex]
 * @returns {number}
 */
export function getDiveScrollDistancePx(depthDelta, gateIndex = null) {
  const resolvedGate =
    gateIndex !== null && gateIndex !== undefined
      ? Math.max(0, Math.min(7, Math.round(Number(gateIndex) || 0)))
      : DEPTH_TO_GATE[depthDelta] !== undefined
        ? DEPTH_TO_GATE[depthDelta]
        : null;

  if (resolvedGate !== null) {
    if (resolvedGate === 0) return 0;
    return getGateLadderOffsetPx(resolvedGate) / PARALLAX_SPEEDS.SPINE;
  }

  if (!depthDelta || depthDelta <= 0) return 0;
  return (460 + depthDelta * 0.75) / PARALLAX_SPEEDS.SPINE * 0.42;
}

/**
 * Compute per-layer parallax vertical offsets for all 5 architectural planes.
 * @param {number} worldScrollY
 */
export function computeParallaxOffsets(worldScrollY) {
  const y = Number.isFinite(worldScrollY) ? worldScrollY : 0;
  return {
    sky: y * PARALLAX_SPEEDS.SKY,
    mega: y * PARALLAX_SPEEDS.MEGA,
    spine: y * PARALLAX_SPEEDS.SPINE,
    props: y * PARALLAX_SPEEDS.PROPS,
    fore: y * PARALLAX_SPEEDS.FORE,
    far: y * PARALLAX_SPEEDS.FAR,
    mid: y * PARALLAX_SPEEDS.MID,
  };
}

/**
 * Compute parallax vertical offsets for all 7 architectural passes.
 * Pass 4 (spine) remains locked at 0.42x to match DivingThreatScale 1:1.
 * @param {number} worldScrollY
 */
export function computeSevenPassOffsets(worldScrollY) {
  const y = Number.isFinite(worldScrollY) ? worldScrollY : 0;
  return {
    vault: y * PASS_PARALLAX_SPEEDS.VAULT,
    landmarks: y * PASS_PARALLAX_SPEEDS.LANDMARKS,
    colonnade: y * PASS_PARALLAX_SPEEDS.COLONNADE,
    spine: y * PASS_PARALLAX_SPEEDS.SPINE,
    lighting: y * PASS_PARALLAX_SPEEDS.LIGHTING,
    particleFar: y * PASS_PARALLAX_SPEEDS.PARTICLE_FAR,
    particleMid: y * PASS_PARALLAX_SPEEDS.PARTICLE_MID,
    particleNear: y * PASS_PARALLAX_SPEEDS.PARTICLE_NEAR,
    foreground: y * PASS_PARALLAX_SPEEDS.FOREGROUND,
  };
}

/**
 * Pure computation of the flanking 7-gate Threat Calibration Scale during or after a dive.
 * Gate 0 sits at feetY when progress === 0; targetGateIndex aligns exactly at feetY when progress === 1.
 * @param {{ targetGateIndex?: number, progress?: number, feetY?: number, gateSpacingPx?: number }} params
 */
export function computeThreatScaleState({
  targetGateIndex = 0,
  progress = 0,
  feetY = 400,
  gateSpacingPx = THREAT_GATE_SPACING_PX,
} = {}) {
  const clampedTarget = Math.max(0, Math.min(7, Math.round(Number(targetGateIndex) || 0)));
  const safeProgress = Math.max(0, Math.min(1, Number(progress) || 0));
  const eased = diveEase(safeProgress);
  const currentLadderPx = clampedTarget * gateSpacingPx * eased;

  // Small tolerance prevents floating-point jitter right at landing
  const highestCrossedGate =
    clampedTarget === 0
      ? 0
      : Math.min(clampedTarget, Math.floor((currentLadderPx + 1.5) / gateSpacingPx));

  const landed = clampedTarget > 0 && safeProgress >= 0.995;

  const gates = [];
  for (let gateIndex = 0; gateIndex <= 7; gateIndex++) {
    const screenY = feetY + (gateIndex * gateSpacingPx - currentLadderPx);
    gates.push({
      gateIndex,
      screenY,
      passed: gateIndex > 0 && gateIndex <= highestCrossedGate,
      isTarget: gateIndex === clampedTarget,
      isReached: gateIndex <= highestCrossedGate,
    });
  }

  return {
    currentLadderPx,
    highestCrossedGate,
    landed,
    gates,
  };
}

/**
 * Determine discrete GMS walk frame pose at elapsed dive milliseconds.
 * Cycles Idle -> Front Walk -> Idle -> Front Walk 2 every `frameMs` (default 320ms).
 * @param {number} elapsedMs
 * @param {number} [frameMs]
 * @returns {{ beatIndex: number, pose: 'idle' | 'walk1' | 'walk2', stepCount: number }}
 */
export function getWalkFrameAtElapsed(elapsedMs, frameMs = WALK_FRAME_MS) {
  const safeMs = Math.max(0, Number.isFinite(elapsedMs) ? elapsedMs : 0);
  const safeFrame = Math.max(100, frameMs || WALK_FRAME_MS);
  const stepCount = Math.floor(safeMs / safeFrame);
  const beatIndex = stepCount % WALK_SEQUENCE.length;
  return {
    beatIndex,
    pose: WALK_SEQUENCE[beatIndex],
    stepCount,
  };
}

function cosineLerp(a, b, t) {
  const clamped = Math.max(0, Math.min(1, t));
  return a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * clamped));
}

/**
 * Continuous vertical viewport anchor ratio for the Focused Sinner during a dive.
 * 0.50 -> 0.485 (measured anticipation) -> 0.565 (deliberate descent) -> 0.50 (landing settle).
 * @param {number} t normalized progress in [0, 1]
 * @returns {number}
 */
export function computeDiveSinnerYPct(t) {
  if (t <= 0) return 0.5;
  if (t >= 1) return 0.5;
  if (t <= 0.12) return cosineLerp(0.5, 0.485, t / 0.12);
  if (t <= 0.58) return cosineLerp(0.485, 0.565, (t - 0.12) / 0.46);
  return cosineLerp(0.565, 0.5, (t - 0.58) / 0.42);
}

/**
 * Smoothstep interpolation for crossfade opacity.
 * @param {number} t
 * @returns {number}
 */
export function smoothstep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}
