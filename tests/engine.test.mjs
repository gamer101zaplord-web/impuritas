import test from 'node:test';
import assert from 'node:assert/strict';

import { CATEGORIES } from '../data/categories.js';
import { PROMPTS, getPromptsByCategory } from '../data/prompts.js';
import { evaluateInput, normalizeText } from '../engine/matcher.js';
import { TIERS, TIER_LIST, getRunClassification, buildShareText } from '../engine/scoring.js';
import {
  getDailyPrompts,
  buildPostAnswerPayload,
  buildTurnSummaryRecord,
  buildRunSummary,
} from '../engine/game.js';

const VALID_TIER_KEYS = new Set(['CANARD', 'MYTH', 'LEGEND', 'PLAGUE', 'NIGHTMARE', 'STAR', 'IMPURITAS']);

test('dataset integrity: 4 categories x 30+ prompts (128 total), 30+ answers each, all 7 ranks, zero collisions', () => {
  assert.equal(CATEGORIES.length, 4);
  assert.ok(PROMPTS.length >= 120, `Expected >= 120 prompts, got ${PROMPTS.length}`);
  const promptIds = new Set();

  for (const cat of CATEGORIES) {
    const catPool = getPromptsByCategory(cat.id);
    assert.ok(catPool.length >= 30, `Category ${cat.id} has < 30 prompts (${catPool.length})`);
    for (const p of catPool) {
      assert.equal(p.categoryId, cat.id);
      assert.ok(!promptIds.has(p.id), `Duplicate prompt id: ${p.id}`);
      promptIds.add(p.id);
      assert.ok(p.answers.length >= 30, `Prompt ${p.id} has too few answers (${p.answers.length})`);

      const seenKeys = new Map();
      const presentTiers = new Set();

      for (const ans of p.answers) {
        assert.ok(VALID_TIER_KEYS.has(ans.tier), `Invalid tier ${ans.tier} on ${ans.name}`);
        presentTiers.add(ans.tier);
        for (const form of [ans.name, ...(ans.aliases || [])]) {
          const norm = normalizeText(form);
          if (seenKeys.has(norm) && seenKeys.get(norm) !== ans.name) {
            assert.fail(
              `Alias/name collision "${form}" in prompt ${p.id}: "${seenKeys.get(norm)}" vs "${ans.name}"`
            );
          }
          seenKeys.set(norm, ans.name);
        }
      }

      for (const tier of VALID_TIER_KEYS) {
        assert.ok(presentTiers.has(tier), `Prompt ${p.id} is missing ${tier} tier answers`);
      }
    }
  }
});

test('strict category scoping: Limbus-exclusive items rejected on Lobotomy Corp prompts', () => {
  const lobGifts = getPromptsByCategory('lobotomy').find((p) => p.id === 'lobcorp-ego-gifts');
  assert.ok(lobGifts);
  assert.equal(evaluateInput('Bloody Mist', lobGifts).status, 'miss');
  assert.equal(evaluateInput('Lunar Memory', lobGifts).status, 'miss');
});

test('matcher: exact + lenient autocorrection on CANARD-NIGHTMARE and strict IMPURITAS hygiene', () => {
  const hePrompt = getPromptsByCategory('lobotomy').find((p) => p.id === 'he-abnormalities');
  const wawPrompt = getPromptsByCategory('lobotomy').find((p) => p.id === 'waw-abnormalities');
  const researchPrompt = getPromptsByCategory('lobotomy').find((p) => p.id === 'lobcorp-research-bullets');
  const canto10 = getPromptsByCategory('limbus').find((p) => p.id === 'limbus-canto-10-sisyphe');
  const canto9 = getPromptsByCategory('limbus').find((p) => p.id === 'limbus-canto-9-house-of-spiders');
  const canto8 = getPromptsByCategory('limbus').find((p) => p.id === 'limbus-canto-8-hongyuan');

  // Lenient auto-accept on 1-char typo & morphology
  const auto = evaluateInput('der freishutz', hePrompt);
  assert.equal(auto.status, 'exact');
  assert.equal(auto.answer.name, 'Der Freischütz');
  assert.equal(auto.autocorrected, true);

  assert.equal(evaluateInput('hp bullet', researchPrompt).status, 'exact');

  // Lenient stopword-aware suggestion
  const sug = evaluateInput('funeral dead butterflies', hePrompt);
  assert.equal(sug.status, 'suggestion');
  assert.equal(sug.answer.name, 'The Funeral of the Dead Butterflies');

  // Gibberish stays miss
  assert.equal(evaluateInput('banana', wawPrompt).status, 'miss');
  assert.equal(evaluateInput('   ', wawPrompt).status, 'empty');

  // Strict high-tier hygiene
  assert.equal(evaluateInput('linamovible', canto10).answer.name, "L'Inamovible");
  assert.equal(evaluateInput('linamovible', canto10).answer.tier, 'STAR');
  assert.equal(evaluateInput('linamovibl', canto10).status, 'miss');
  assert.equal(evaluateInput('shiomi yoru', canto9).answer.name, 'Shiomi Yoru');
  assert.equal(evaluateInput('shiomi yoru', canto9).answer.tier, 'IMPURITAS');
  assert.equal(evaluateInput('Shiomi', canto9).status, 'miss');
  assert.equal(evaluateInput('Jia', canto8).status, 'miss');
  assert.equal(evaluateInput('Xue', canto8).status, 'miss');
});

test('daily seeding: category-scoped & deterministic for a given dateKey', () => {
  const lobA = getDailyPrompts('2026-12-28', 7, 'lobotomy');
  const lobB = getDailyPrompts('2026-12-28', 7, 'lobotomy');
  const ruiA = getDailyPrompts('2026-12-28', 7, 'ruina');

  assert.equal(lobA.length, 7);
  assert.deepEqual(lobA.map((p) => p.id), lobB.map((p) => p.id));
  assert.ok(lobA.every((p) => p.categoryId === 'lobotomy'));
  assert.ok(ruiA.every((p) => p.categoryId === 'ruina'));
  assert.equal(new Set(lobA.map((p) => p.id)).size, 7);
});

test('scoring & zero-spoiler payloads: 7 canonical Ruina Threat Ranks (10/15/20/30/50/75/100)', () => {
  assert.equal(TIER_LIST.length, 7);
  assert.equal(TIERS.STAGGERED.gateIndex, 0);
  assert.equal(TIERS.CANARD.points, 10);
  assert.equal(TIERS.MYTH.points, 15);
  assert.equal(TIERS.LEGEND.points, 20);
  assert.equal(TIERS.PLAGUE.points, 30);
  assert.equal(TIERS.NIGHTMARE.points, 50);
  assert.equal(TIERS.STAR.points, 75);
  assert.equal(TIERS.IMPURITAS.points, 100);
  assert.equal(TIERS.IMPURITAS.gateIndex, 7);

  assert.equal(getRunClassification(650, 700).title, 'Impuritas Civitatis');
  assert.equal(getRunClassification(500, 700).title, 'Star of the City');
  assert.equal(getRunClassification(160, 700).title, 'Urban Legend');
  assert.equal(getRunClassification(60, 700).title, 'Canard');

  const prompt = getPromptsByCategory('limbus')[0];
  const validPayload = buildPostAnswerPayload({
    prompt,
    submittedText: 'Test',
    answerEntry: prompt.answers.find((a) => a.tier === 'LEGEND'),
    reason: 'exact',
  });
  assert.equal(validPayload.gateIndex, 3);
  assert.ok(!('deepCuts' in validPayload));
  assert.ok(!('examples' in validPayload));

  const summary = buildRunSummary({
    mode: 'daily',
    categoryId: 'ruina',
    categoryLabel: 'Library of Ruina',
    dateKey: '2026-12-28',
    receptionNumber: 28,
    dateLabel: 'Dec 28, 2026',
    results: [buildTurnSummaryRecord({ prompt, submittedText: '', answerEntry: null, reason: 'pass' })],
    totalPoints: 0,
    totalDepth: 0,
  });
  assert.equal(summary.results[0].displayGuess, '— Staggered —');
  assert.equal(summary.results[0].gateIndex, 0);
  assert.ok(!JSON.stringify(summary).includes('deepCuts'));

  const text = buildShareText({
    mode: 'daily',
    categoryLabel: 'Library of Ruina',
    receptionNumber: 28,
    dateLabel: 'Dec 28, 2026',
    results: [{ tier: TIERS.IMPURITAS }, { tier: TIERS.STAR }, { tier: TIERS.LEGEND }],
    totalPoints: 195,
    totalDepth: 1950,
  });
  assert.match(text, /IMPURITAS \[Library of Ruina\] #28/);
  assert.match(text, /195 \/ 300 pts/);
});

test('once-only Today’s Reception: global lock blocks second attempt across categories and mid-run aborts', async () => {
  const { isDailyLocked, loadDailyRecord, claimDailyReception, saveDailyRecord, loadStats, recordRunStats, updateCategoryBestStats } =
    await import('../engine/game.js');

  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };

  const day1 = '2026-12-30';
  const day2 = '2026-12-31';
  const prompts = getDailyPrompts(day1, 7, 'projectmoon');

  assert.equal(isDailyLocked(day1, mockStorage), false);
  assert.equal(loadDailyRecord(day1, mockStorage), null);

  const firstClaim = claimDailyReception(
    {
      dateKey: day1,
      receptionNumber: 30,
      dateLabel: 'Dec 30, 2026',
      categoryId: 'projectmoon',
      categoryLabel: 'ProjectMoon',
      prompts,
    },
    mockStorage
  );
  assert.equal(firstClaim.claimed, true);
  assert.equal(isDailyLocked(day1, mockStorage), true);
  assert.equal(firstClaim.record.results.length, 7);
  assert.equal(firstClaim.record.results[0].displayGuess, '— Staggered —');

  // Record plays once at claim time and update best scores without double-counting
  recordRunStats({ mode: 'daily', categoryId: 'projectmoon', dateKey: day1, totalPoints: 0, totalDepth: 0 }, mockStorage);
  updateCategoryBestStats({ categoryId: 'projectmoon', totalPoints: 50, totalDepth: 500 }, mockStorage);
  assert.equal(loadStats('projectmoon', mockStorage).plays, 1);
  assert.equal(loadStats('projectmoon', mockStorage).bestPoints, 50);

  // Attempting to claim again on same day in a DIFFERENT category must fail
  const secondClaim = claimDailyReception(
    {
      dateKey: day1,
      receptionNumber: 30,
      dateLabel: 'Dec 30, 2026',
      categoryId: 'lobotomy',
      categoryLabel: 'Lobotomy Corporation',
      prompts: getDailyPrompts(day1, 7, 'lobotomy'),
    },
    mockStorage
  );
  assert.equal(secondClaim.claimed, false);
  assert.equal(isDailyLocked(day1, mockStorage), true);

  // Updating in-progress record keeps lock active and preserves progress
  const updated = { ...firstClaim.record, totalPoints: 50, totalDepth: 500 };
  saveDailyRecord(updated, { status: 'in_progress', storage: mockStorage });
  assert.equal(isDailyLocked(day1, mockStorage), true);
  assert.equal(loadDailyRecord(day1, mockStorage).totalPoints, 50);

  // Next calendar day unlocks cleanly
  assert.equal(isDailyLocked(day2, mockStorage), false);
});

test('UI & Limbus Stagger SFX integrity: collapsible Gamemode button and 12 local Sinner stagger WAVs', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { LIMBUS_SINNER_STAGGER_MANIFEST } = await import('../engine/ruinaAudio.js');

  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const audioJs = fs.readFileSync(path.join(root, 'engine/ruinaAudio.js'), 'utf8');

  // Gamemode button + hidden panel wrapping category tabs and both start buttons
  assert.match(indexHtml, /id="btn-gamemode"[^>]*>[\s\S]*?<span>Gamemode<\/span>/);
  assert.match(indexHtml, /id="btn-motion-toggle"/);
  assert.match(indexHtml, /id="reception-curtain"/);
  const panelMatch = indexHtml.match(/<div id="gamemode-panel" class="gamemode-panel hidden"[\s\S]*?<div class="tier-strip"/);
  assert.ok(panelMatch, 'Expected #gamemode-panel to be hidden and wrap mode selection');
  assert.match(panelMatch[0], /id="category-tabs"/);
  assert.match(panelMatch[0], /id="btn-start-daily"/);
  assert.match(panelMatch[0], /id="btn-start-practice"/);

  // Confirm First Trumpet brass horn removed and Limbus Stagger installed
  assert.ok(audioJs.includes('playLimbusStagger'));
  assert.ok(!audioJs.includes('First Trumpet'));
  assert.ok(!audioJs.includes('hornFilter'));

  // Confirm all 12 official Limbus Sinner stagger .wav files exist with RIFF headers
  const entries = Object.entries(LIMBUS_SINNER_STAGGER_MANIFEST);
  assert.equal(entries.length, 12);
  for (const [sinnerId, relUrl] of entries) {
    const filePath = path.join(root, relUrl.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(filePath), `Missing stagger WAV for ${sinnerId}: ${filePath}`);
    const buf = fs.readFileSync(filePath);
    assert.ok(buf.byteLength > 1000, `Stagger WAV too small for ${sinnerId}`);
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', `Invalid RIFF header for ${sinnerId}`);
  }
});
