/**
 * Frame-rate-independent motion utilities, exponential damping, easing curves,
 * reduced-motion preference persistence, and smooth eased DOM counters.
 */

export const STORAGE_KEY_REDUCED_MOTION = 'impuritas_reduced_motion_v1';

/**
 * Clamp frame delta time (ms -> seconds) so motion runs consistently across 60/120/144Hz.
 * @param {number} nowMs
 * @param {number} lastTimeMs
 * @param {number} [maxDt=0.05]
 * @returns {number}
 */
export function clampDt(nowMs, lastTimeMs, maxDt = 0.05) {
  const raw = (nowMs - lastTimeMs) / 1000;
  if (!Number.isFinite(raw)) return 0.016;
  return Math.min(maxDt, Math.max(0.0005, raw));
}

/**
 * Exponential frame-rate-independent damping toward target.
 * @param {number} current
 * @param {number} target
 * @param {number} lambda Higher = snappier approach
 * @param {number} dt Delta time in seconds
 * @returns {number}
 */
export function damp(current, target, lambda, dt) {
  const safeDt = Math.max(0, Number.isFinite(dt) ? dt : 0);
  const safeLambda = Math.max(0, Number.isFinite(lambda) ? lambda : 0);
  return current + (target - current) * (1 - Math.exp(-safeLambda * safeDt));
}

/**
 * Shortest-arc angular damping in radians (ideal for swinging lanterns and Sinner lean).
 * @param {number} currentRad
 * @param {number} targetRad
 * @param {number} lambda
 * @param {number} dt
 * @returns {number}
 */
export function dampAngle(currentRad, targetRad, lambda, dt) {
  let diff = (targetRad - currentRad) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return currentRad + diff * (1 - Math.exp(-Math.max(0, lambda) * Math.max(0, dt)));
}

export function easeOutCubic(t) {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export function easeOutQuint(t) {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 5);
}

export function easeOutExpo(t) {
  const c = Math.max(0, Math.min(1, t));
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
}

export function getSystemReducedMotion() {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

function resolveStorage(storage) {
  if (storage !== undefined) return storage;
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadMotionReduced(storage = undefined) {
  const st = resolveStorage(storage);
  if (st) {
    try {
      const val = st.getItem(STORAGE_KEY_REDUCED_MOTION);
      if (val === '1' || val === 'reduced') return true;
      if (val === '0' || val === 'full') return false;
    } catch {
      // ignore storage errors
    }
  }
  return getSystemReducedMotion();
}

export function saveMotionReduced(reduced, storage = undefined) {
  const st = resolveStorage(storage);
  if (!st) return;
  try {
    st.setItem(STORAGE_KEY_REDUCED_MOTION, reduced ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function applyMotionDataset(reduced) {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
  }
}

const activeCounterFrames = new WeakMap();

/**
 * Smoothly animate a DOM text counter between numeric values using rAF + easeOutExpo.
 * @param {HTMLElement | null} el
 * @param {number} fromVal
 * @param {number} toVal
 * @param {{ durationMs?: number, formatter?: (n: number) => string, reduced?: boolean }} [opts]
 */
export function animateCounter(
  el,
  fromVal,
  toVal,
  { durationMs = 750, formatter = (n) => String(Math.round(n)), reduced = false } = {}
) {
  if (!el) return;
  const prevRaf = activeCounterFrames.get(el);
  if (prevRaf && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(prevRaf);
    activeCounterFrames.delete(el);
  }

  const startNum = Number.isFinite(fromVal) ? fromVal : 0;
  const endNum = Number.isFinite(toVal) ? toVal : 0;

  if (typeof requestAnimationFrame !== 'function' || startNum === endNum || durationMs <= 0) {
    el.textContent = formatter(endNum);
    return;
  }

  const effectiveMs = reduced ? Math.min(120, durationMs) : durationMs;
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  el.textContent = formatter(startNum);

  const step = (now) => {
    const t = Math.min(1, Math.max(0, (now - startTime) / effectiveMs));
    const eased = easeOutExpo(t);
    const current = startNum + (endNum - startNum) * eased;
    el.textContent = formatter(t >= 1 ? endNum : current);

    if (t < 1) {
      const id = requestAnimationFrame(step);
      activeCounterFrames.set(el, id);
    } else {
      activeCounterFrames.delete(el);
    }
  };

  const id = requestAnimationFrame(step);
  activeCounterFrames.set(el, id);
}
