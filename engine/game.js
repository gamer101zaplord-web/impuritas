/**
 * Game session logic: category-scoped deterministic Daily Reception selection,
 * Practice run shuffling, zero-spoiler UI payload builders, and per-category persistence.
 */

import { DEFAULT_CATEGORY_ID } from '../data/categories.js';
import { getPromptsByCategory, resolveSpoilerFreeAppraisal } from '../data/prompts.js';
import { TIERS, MAX_PROMPTS_PER_RUN } from './scoring.js';

const EPOCH_UTC = Date.UTC(2026, 11, 1); // Dec 1, 2026 = Reception #1
const STORAGE_KEY_DAILY = 'impuritas_daily_v4';
const STORAGE_KEY_STATS = 'impuritas_stats_v2';

function makeEmptyCategoryStats() {
  return { plays: 0, bestPoints: 0, bestDepth: 0, streak: 0, lastDailyKey: null };
}

/**
 * Format a Date object as YYYY-MM-DD in local time.
 * @param {Date} [date]
 */
export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Compute sequential Reception number from epoch.
 * @param {Date} [date]
 */
export function getReceptionNumber(date = new Date()) {
  const localMidnightUtc = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
  const diffDays = Math.floor((localMidnightUtc - EPOCH_UTC) / 86400000);
  return Math.max(1, diffDays + 1);
}

/**
 * Simple deterministic PRNG (Mulberry32) from string seed.
 * @param {string} seedStr
 */
export function createSeededRng(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher-Yates shuffle using a provided RNG function.
 * @template T
 * @param {T[]} items
 * @param {() => number} rng
 * @returns {T[]}
 */
export function shuffleWithRng(items, rng = Math.random) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Select deterministic Daily Reception prompts strictly within the selected category.
 * @param {string} dateKey
 * @param {number} [count]
 * @param {string} [categoryId]
 */
export function getDailyPrompts(
  dateKey,
  count = MAX_PROMPTS_PER_RUN,
  categoryId = DEFAULT_CATEGORY_ID
) {
  const pool = getPromptsByCategory(categoryId);
  const rng = createSeededRng(`impuritas-daily-${categoryId}-${dateKey}`);
  return shuffleWithRng(pool, rng).slice(0, Math.min(count, pool.length));
}

/**
 * Select randomized Practice prompts strictly within the selected category.
 * @param {number} [count]
 * @param {string} [categoryId]
 */
export function getPracticePrompts(
  count = MAX_PROMPTS_PER_RUN,
  categoryId = DEFAULT_CATEGORY_ID
) {
  const pool = getPromptsByCategory(categoryId);
  return shuffleWithRng(pool, Math.random).slice(0, Math.min(count, pool.length));
}

/**
 * Look up tier object for an answer entry (or STAGGERED/MISS).
 * @param {string|null} tierKey
 */
export function resolveTier(tierKey) {
  if (!tierKey) return TIERS.MISS;
  if (tierKey === 'STAGGERED' || tierKey === 'MISS') return TIERS.MISS;
  return TIERS[tierKey] || TIERS.MISS;
}

/**
 * Build a strictly spoiler-free post-answer payload for the UI.
 * Exposes gateIndex (0..7) for DivingThreatScale while never leaking unguessed answers or aliases.
 * @param {{ prompt: object, submittedText?: string, answerEntry?: object|null, reason?: string, autocorrected?: boolean }} params
 */
export function buildPostAnswerPayload({
  prompt,
  submittedText = '',
  answerEntry = null,
  reason = 'pass',
  autocorrected = false,
}) {
  const isValid = Boolean(answerEntry);
  const tier = isValid ? resolveTier(answerEntry.tier) : TIERS.MISS;
  const cleanSubmitted = isValid ? String(submittedText || '').trim() : null;
  const { source, appraisal } = resolveSpoilerFreeAppraisal(
    isValid ? answerEntry.tier : 'STAGGERED',
    prompt
  );

  return {
    promptId: prompt.id,
    categoryId: prompt.categoryId || DEFAULT_CATEGORY_ID,
    submittedText: cleanSubmitted,
    tier,
    gateIndex: tier.gateIndex,
    points: tier.points,
    depth: tier.depth,
    autocorrected: Boolean(isValid && autocorrected),
    badgeText: isValid
      ? `${tier.fullRankLabel} · ${tier.sublabel}`
      : 'STAGGERED // CITATION REJECTED',
    displayGuess: isValid
      ? (cleanSubmitted || 'Citation Accepted')
      : 'STAGGERED // CITATION REJECTED',
    source,
    appraisal,
    reason,
  };
}

/**
 * Build a strictly spoiler-free summary row record for the end-of-run dossier.
 * @param {{ prompt: object, submittedText?: string, answerEntry?: object|null, reason?: string }} params
 */
export function buildTurnSummaryRecord({ prompt, submittedText = '', answerEntry = null, reason = 'pass' }) {
  const isValid = Boolean(answerEntry);
  const tier = isValid ? resolveTier(answerEntry.tier) : TIERS.MISS;
  const cleanSubmitted = isValid ? String(submittedText || '').trim() : null;

  return {
    promptId: prompt.id,
    categoryId: prompt.categoryId || DEFAULT_CATEGORY_ID,
    promptText: prompt.prompt,
    submittedText: cleanSubmitted,
    displayGuess: isValid ? (cleanSubmitted || 'Citation Accepted') : '— Staggered —',
    reason,
    tier,
    gateIndex: tier.gateIndex,
  };
}

/**
 * Build a strictly spoiler-free run summary object with category metadata and no deepCuts/examples.
 * @param {{ mode: string, categoryId?: string, categoryLabel?: string, dateKey: string, receptionNumber: number|null, dateLabel: string, results: Array<object>, totalPoints: number, totalDepth: number }} params
 */
export function buildRunSummary({
  mode,
  categoryId = DEFAULT_CATEGORY_ID,
  categoryLabel = 'ProjectMoon',
  dateKey,
  receptionNumber,
  dateLabel,
  results,
  totalPoints,
  totalDepth,
}) {
  return {
    mode,
    categoryId,
    categoryLabel,
    dateKey,
    receptionNumber,
    dateLabel,
    results: results.map((r) => ({
      promptId: r.promptId,
      categoryId: r.categoryId || categoryId,
      promptText: r.promptText,
      submittedText: r.submittedText ?? null,
      displayGuess: r.displayGuess || (r.submittedText ? r.submittedText : '— Staggered —'),
      reason: r.reason,
      tier: r.tier || TIERS.MISS,
      gateIndex: r.gateIndex ?? (r.tier ? r.tier.gateIndex : 0),
    })),
    totalPoints,
    totalDepth,
  };
}

/**
 * Safe localStorage helpers (accept optional Storage mock for Node unit tests).
 */
function getDefaultStorage() {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function readDailyBucket(dateKey, storage = getDefaultStorage()) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY_DAILY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.dateKey !== dateKey) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Check whether Today's Reception has already been started/sealed for dateKey (globally across all categories).
 * @param {string} dateKey
 * @param {Storage | null} [storage]
 */
export function isDailyLocked(dateKey, storage = getDefaultStorage()) {
  const bucket = readDailyBucket(dateKey, storage);
  return Boolean(bucket && bucket.locked === true);
}

/**
 * Load the single global Daily Reception record for dateKey (regardless of selected category).
 * @param {string} dateKey
 * @param {Storage | null} [storage]
 */
export function loadDailyRecord(dateKey, storage = getDefaultStorage()) {
  const bucket = readDailyBucket(dateKey, storage);
  return bucket ? (bucket.record || null) : null;
}

/**
 * Atomically claim and seal Today's Reception globally before Prompt 1 begins,
 * preventing mid-run refreshes, Home aborts, or category switching from granting retries.
 * @param {{ dateKey: string, receptionNumber: number, dateLabel: string, categoryId: string, categoryLabel: string, prompts: Array<object> }} params
 * @param {Storage | null} [storage]
 */
export function claimDailyReception(
  { dateKey, receptionNumber, dateLabel, categoryId, categoryLabel, prompts },
  storage = getDefaultStorage()
) {
  if (isDailyLocked(dateKey, storage)) {
    return { claimed: false, record: loadDailyRecord(dateKey, storage) };
  }
  const initialSummary = buildRunSummary({
    mode: 'daily',
    categoryId,
    categoryLabel,
    dateKey,
    receptionNumber,
    dateLabel,
    results: (prompts || []).map((prompt) =>
      buildTurnSummaryRecord({ prompt, submittedText: '', answerEntry: null, reason: 'forfeit' })
    ),
    totalPoints: 0,
    totalDepth: 0,
  });
  if (storage) {
    try {
      storage.setItem(
        STORAGE_KEY_DAILY,
        JSON.stringify({
          dateKey,
          locked: true,
          status: 'in_progress',
          categoryId,
          record: initialSummary,
        })
      );
    } catch {
      // ignore quota errors
    }
  }
  return { claimed: true, record: initialSummary };
}

/**
 * Persist/update the single global Daily Reception record for record.dateKey.
 * @param {object} record
 * @param {{ status?: 'in_progress' | 'completed', storage?: Storage | null }} [opts]
 */
export function saveDailyRecord(record, { status = 'completed', storage = getDefaultStorage() } = {}) {
  if (!storage || !record || !record.dateKey) return;
  try {
    storage.setItem(
      STORAGE_KEY_DAILY,
      JSON.stringify({
        dateKey: record.dateKey,
        locked: true,
        status,
        categoryId: record.categoryId,
        record,
      })
    );
  } catch {
    // ignore quota errors
  }
}

function readAllStats(storage = getDefaultStorage()) {
  if (!storage) return { byCategory: {} };
  try {
    const raw = storage.getItem(STORAGE_KEY_STATS);
    if (!raw) return { byCategory: {} };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.byCategory === 'object' ? parsed : { byCategory: {} };
  } catch {
    return { byCategory: {} };
  }
}

function writeAllStats(all, storage = getDefaultStorage()) {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY_STATS, JSON.stringify(all));
  } catch {
    // ignore
  }
}

export function loadStats(categoryId = DEFAULT_CATEGORY_ID, storage = getDefaultStorage()) {
  const all = readAllStats(storage);
  return { ...makeEmptyCategoryStats(), ...(all.byCategory[categoryId] || {}) };
}

/**
 * Update best score/depth for a category without incrementing plays count
 * (used when persisting in-progress daily turns after plays was already counted at claim time).
 */
export function updateCategoryBestStats(
  { categoryId = DEFAULT_CATEGORY_ID, totalPoints = 0, totalDepth = 0 },
  storage = getDefaultStorage()
) {
  const all = readAllStats(storage);
  const stats = { ...makeEmptyCategoryStats(), ...(all.byCategory[categoryId] || {}) };
  if (totalPoints > stats.bestPoints) stats.bestPoints = totalPoints;
  if (totalDepth > stats.bestDepth) stats.bestDepth = totalDepth;
  all.byCategory[categoryId] = stats;
  writeAllStats(all, storage);
  return stats;
}

export function recordRunStats(
  {
    mode,
    categoryId = DEFAULT_CATEGORY_ID,
    dateKey,
    totalPoints,
    totalDepth = 0,
  },
  storage = getDefaultStorage()
) {
  const all = readAllStats(storage);
  const stats = { ...makeEmptyCategoryStats(), ...(all.byCategory[categoryId] || {}) };

  stats.plays += 1;
  if (totalPoints > stats.bestPoints) stats.bestPoints = totalPoints;
  if (totalDepth > stats.bestDepth) stats.bestDepth = totalDepth;

  if (mode === 'daily') {
    if (stats.lastDailyKey !== dateKey) {
      if (stats.lastDailyKey) {
        const prev = new Date(`${stats.lastDailyKey}T00:00:00`);
        const curr = new Date(`${dateKey}T00:00:00`);
        const diff = Math.round((curr - prev) / 86400000);
        stats.streak = diff === 1 ? stats.streak + 1 : 1;
      } else {
        stats.streak = 1;
      }
      stats.lastDailyKey = dateKey;
    }
  }

  all.byCategory[categoryId] = stats;
  writeAllStats(all, storage);
  return stats;
}
