/**
 * Automated 1,000-game (250 × 4 categories = 7,000-turn) multi-category playtest simulation.
 * Verifies:
 * - 128 prompts (32 per category), >= 30 answers each, all 7 Threat Ranks, 0 collisions
 * - Strict category prompt filtering & game-scope rejection (e.g. Bloody Mist on LobCorp)
 * - Exact Threat Scale gateIndex (0..7) & landing alignment at feetY via computeThreatScaleState
 * - Lenient autocorrection/suggestion recovery on lower tiers + strict IMPURITAS exact-only hygiene
 * - Overall & per-category IMPURITAS CIVITATIS hit rate < 2.00%
 * - Zero hints in index.html & zero answer/deepCuts/examples spoilers in payloads/summaries
 *
 * Run: node scripts/simulate-1000-runs.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

import { CATEGORIES } from '../data/categories.js';
import { PROMPTS, PROMPTS_BY_CATEGORY, getPromptsByCategory } from '../data/prompts.js';
import { evaluateInput, normalizeText } from '../engine/matcher.js';
import { MAX_PROMPTS_PER_RUN, TIERS } from '../engine/scoring.js';
import { computeThreatScaleState } from '../engine/diveMath.js';
import {
  createSeededRng,
  shuffleWithRng,
  buildPostAnswerPayload,
  buildTurnSummaryRecord,
  buildRunSummary,
} from '../engine/game.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const GAMES_PER_CATEGORY = 250;
const REQUIRED_TIERS = ['CANARD', 'MYTH', 'LEGEND', 'PLAGUE', 'NIGHTMARE', 'STAR', 'IMPURITAS'];

// Cohort counts per 250-game category slice: sum = 250 (45% / 35% / 15% / 5% globally -> 450/350/150/50)
const COHORT_SPECS = [
  {
    name: 'Casual Fans',
    perCategory: [113, 113, 112, 112], // 450 total (45.0%)
    missRate: 0.14,
    weights: { CANARD: 0.44, MYTH: 0.28, LEGEND: 0.19, PLAGUE: 0.09 },
  },
  {
    name: 'Active Subreddit Players',
    perCategory: [87, 87, 88, 88], // 350 total (35.0%)
    missRate: 0.08,
    weights: { CANARD: 0.16, MYTH: 0.20, LEGEND: 0.24, PLAGUE: 0.25, NIGHTMARE: 0.15 },
  },
  {
    name: 'Three-Game Wiki Veterans',
    perCategory: [38, 37, 38, 37], // 150 total (15.0%)
    missRate: 0.04,
    weights: { MYTH: 0.04, LEGEND: 0.12, PLAGUE: 0.26, NIGHTMARE: 0.35, STAR: 0.20, IMPURITAS: 0.03 },
  },
  {
    name: 'Lore Archivists',
    perCategory: [12, 13, 12, 13], // 50 total (5.0%)
    missRate: 0.03,
    weights: { NIGHTMARE: 0.36, STAR: 0.44, IMPURITAS: 0.20 },
  },
];

function assertDatabaseAndHtmlIntegrity() {
  assert.ok(PROMPTS.length >= 120, `Expected >= 120 prompts, got ${PROMPTS.length}`);

  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(!indexHtml.includes('id="prompt-hint"'), 'index.html must not contain prompt-hint');
  assert.ok(!indexHtml.includes('reveal-deep-examples'), 'index.html must not contain reveal-deep-examples');
  assert.ok(!indexHtml.includes('deep-cut-tooltip'), 'index.html must not contain deep-cut-tooltip');

  let totalAnswers = 0;
  let minAnswers = Infinity;
  let maxAnswers = 0;
  const seenPromptIds = new Set();

  for (const cat of CATEGORIES) {
    const catPrompts = getPromptsByCategory(cat.id);
    assert.ok(catPrompts.length >= 30, `Category ${cat.id} has < 30 prompts (${catPrompts.length})`);
    for (const p of catPrompts) {
      assert.equal(p.categoryId, cat.id, `Prompt ${p.id} categoryId mismatch`);
      assert.ok(!seenPromptIds.has(p.id), `Duplicate prompt id: ${p.id}`);
      seenPromptIds.add(p.id);
      assert.ok(p.answers.length >= 30, `Prompt ${p.id} has < 30 answers (${p.answers.length})`);
      assert.ok(!('hint' in p && p.hint), `Prompt ${p.id} should not carry a visible hint`);

      totalAnswers += p.answers.length;
      minAnswers = Math.min(minAnswers, p.answers.length);
      maxAnswers = Math.max(maxAnswers, p.answers.length);

      const seenNorms = new Map();
      const tiersSeen = new Set();
      for (const ans of p.answers) {
        assert.ok(REQUIRED_TIERS.includes(ans.tier), `Invalid tier ${ans.tier} on ${ans.name}`);
        tiersSeen.add(ans.tier);
        const perEntry = new Set();
        for (const form of [ans.name, ...(ans.aliases || [])]) {
          const nf = normalizeText(form);
          if (!nf || perEntry.has(nf)) continue;
          perEntry.add(nf);
          assert.ok(
            !seenNorms.has(nf),
            `Collision in ${p.id} on "${nf}": "${seenNorms.get(nf)}" vs "${ans.name}"`
          );
          seenNorms.set(nf, ans.name);
        }
      }
      for (const t of REQUIRED_TIERS) {
        assert.ok(tiersSeen.has(t), `Prompt ${p.id} is missing tier ${t}`);
      }
    }
  }

  return {
    promptCount: PROMPTS.length,
    totalAnswers,
    minAnswers,
    avgAnswers: totalAnswers / PROMPTS.length,
    maxAnswers,
  };
}

function assertCalibrationAndScoping() {
  const checkedTerms = [
    'Pip',
    'Marile',
    'Ran',
    'Four Legs',
    'Four-legs',
    'One Leg',
    'One-leg',
    'Heinrich',
    'Heinrich Kromer',
    'June 985',
  ];

  for (const term of checkedTerms) {
    let seenCount = 0;
    for (const p of PROMPTS) {
      const res = evaluateInput(term, p);
      if (res.status === 'exact') {
        seenCount += 1;
        assert.notEqual(
          res.answer.tier,
          'IMPURITAS',
          `Former easy answer "${term}" returned IMPURITAS in ${p.id}`
        );
      }
    }
    assert.ok(seenCount > 0, `Expected "${term}" to match at least one prompt`);
  }

  // Strict game-scope purity: Limbus MD gifts rejected on LobCorp E.G.O. gift prompt
  const lobGift = getPromptsByCategory('lobotomy').find((p) => p.id === 'lobcorp-ego-gifts');
  assert.ok(lobGift);
  assert.equal(evaluateInput('Bloody Mist', lobGift).status, 'miss');
  assert.equal(evaluateInput('Lunar Memory', lobGift).status, 'miss');

  // Strict high-tier matching hygiene
  const canto10 = getPromptsByCategory('limbus').find((p) => p.id === 'limbus-canto-10-sisyphe');
  const canto9 = getPromptsByCategory('limbus').find((p) => p.id === 'limbus-canto-9-house-of-spiders');
  const canto8 = getPromptsByCategory('limbus').find((p) => p.id === 'limbus-canto-8-hongyuan');
  assert.equal(evaluateInput('linamovible', canto10).answer.tier, 'STAR');
  assert.equal(evaluateInput('linamovibl', canto10).status, 'miss');
  assert.equal(evaluateInput('shiomi yoru', canto9).answer.tier, 'IMPURITAS');
  assert.equal(evaluateInput('Shiomi', canto9).status, 'miss');
  assert.equal(evaluateInput('Jia', canto8).status, 'miss');
  assert.equal(evaluateInput('Xue', canto8).status, 'miss');
}

function assertZeroSpoilers(obj, label) {
  const s = JSON.stringify(obj);
  assert.ok(!s.includes('"deepCuts"'), `${label} leaked deepCuts`);
  assert.ok(!s.includes('"examples"'), `${label} leaked examples`);
  assert.ok(!s.includes('Also cross-referenced under'), `${label} leaked alias text`);
  assert.ok(!s.includes('DEEP-CUT ARCHIVE'), `${label} leaked DEEP-CUT ARCHIVE`);
}

function pickWeightedTier(weights, rng) {
  const entries = Object.entries(weights);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [tier, w] of entries) {
    roll -= w;
    if (roll <= 0) return tier;
  }
  return entries[entries.length - 1][0];
}

function pickAnswerByTier(prompt, tier, rng) {
  const pool = prompt.answers.filter((a) => a.tier === tier);
  return pool.length > 0
    ? pool[Math.floor(rng() * pool.length)]
    : prompt.answers[Math.floor(rng() * prompt.answers.length)];
}

function injectSingleCharTypo(str, rng) {
  if (!str || str.length < 7 || !/^[a-zA-Z0-9 '\-]+$/.test(str)) return str;
  const chars = str.split('');
  const idx = 1 + Math.floor(rng() * (chars.length - 3));
  if (chars[idx] === ' ') return str;
  chars.splice(idx, 1); // realistic omitted-letter typo
  return chars.join('');
}

function corruptHighTier(str, rng) {
  if (!str || str.length < 5) return 'zzzz_unknown';
  return str.slice(0, Math.max(2, str.length - 1 - Math.floor(rng() * 2)));
}

function runSimulation() {
  const dbStats = assertDatabaseAndHtmlIntegrity();
  assertCalibrationAndScoping();

  const rng = createSeededRng('impuritas-1000-4cat-v2');
  const overallTiers = {
    STAGGERED: 0,
    CANARD: 0,
    MYTH: 0,
    LEGEND: 0,
    PLAGUE: 0,
    NIGHTMARE: 0,
    STAR: 0,
    IMPURITAS: 0,
  };

  const perCategory = new Map();
  let totalScoreSum = 0;
  let totalDepthSum = 0;
  let totalGames = 0;
  let totalTurns = 0;
  let autocorrectHits = 0;
  const impuritasSamples = new Map();

  for (let cIdx = 0; cIdx < CATEGORIES.length; cIdx++) {
    const cat = CATEGORIES[cIdx];
    const pool = getPromptsByCategory(cat.id);
    const catData = {
      cat,
      promptCount: pool.length,
      games: 0,
      turns: 0,
      scoreSum: 0,
      depthSum: 0,
      impuritas: 0,
      submitted: new Map(),
    };

    for (const cohort of COHORT_SPECS) {
      const nGames = cohort.perCategory[cIdx];
      for (let g = 0; g < nGames; g++) {
        const selected = shuffleWithRng(pool, rng).slice(0, MAX_PROMPTS_PER_RUN);
        assert.equal(new Set(selected.map((p) => p.id)).size, MAX_PROMPTS_PER_RUN);
        for (const p of selected) assert.equal(p.categoryId, cat.id);

        const turnRecords = [];
        let gameScore = 0;
        let gameDepth = 0;

        for (const prompt of selected) {
          totalTurns += 1;
          catData.turns += 1;
          let guessText = '';
          let matchedEntry = null;
          let autocorrected = false;
          let reason = 'submit';

          if (rng() < cohort.missRate) {
            const roll = rng();
            if (roll < 0.25) {
              guessText = '';
              reason = 'timeout';
            } else if (roll < 0.55) {
              // Occasional cross-category mistake (e.g., submitting Bloody Mist in LobCorp/Ruina)
              guessText = cat.id === 'limbus' ? 'Execution Bullets' : 'Bloody Mist';
              reason = 'miss';
            } else {
              const highPool = prompt.answers.filter((a) => a.tier === 'IMPURITAS');
              const picked = highPool[Math.floor(rng() * highPool.length)];
              guessText = corruptHighTier(picked.name, rng);
              reason = 'miss';
            }
            const evalRes = evaluateInput(guessText, prompt);
            if (evalRes.status === 'exact') {
              matchedEntry = evalRes.answer;
              reason = 'submit';
            }
          } else {
            const targetTier = pickWeightedTier(cohort.weights, rng);
            const candidate = pickAnswerByTier(prompt, targetTier, rng);
            // ~15% realistic minor 1-char typos on CANARD..NIGHTMARE to exercise lenient autocorrect
            const canTypo =
              targetTier !== 'IMPURITAS' &&
              targetTier !== 'STAR' &&
              rng() < 0.15;
            guessText = canTypo ? injectSingleCharTypo(candidate.name, rng) : candidate.name;
            const evalRes = evaluateInput(guessText, prompt);
            if (evalRes.status === 'exact') {
              matchedEntry = evalRes.answer;
              autocorrected = Boolean(evalRes.autocorrected);
              if (autocorrected) autocorrectHits += 1;
            } else if (evalRes.status === 'suggestion' && canTypo) {
              // Player presses Enter again to accept suggestion
              matchedEntry = evalRes.answer;
              autocorrected = true;
              autocorrectHits += 1;
            } else if (!canTypo) {
              assert.fail(`Canonical answer "${candidate.name}" failed exact match in ${prompt.id}`);
            } else {
              reason = 'miss';
            }
          }

          const payload = buildPostAnswerPayload({
            prompt,
            submittedText: guessText,
            answerEntry: matchedEntry,
            reason,
            autocorrected,
          });
          assertZeroSpoilers(payload, `postAnswer(${prompt.id})`);

          // Assert exact Threat Scale gate index (0..7) and final alignment at feetY=400
          const expectedGate = matchedEntry ? TIERS[matchedEntry.tier].gateIndex : 0;
          assert.equal(payload.gateIndex, expectedGate);
          const scaleAtLand = computeThreatScaleState({
            targetGateIndex: payload.gateIndex,
            progress: 1,
            feetY: 400,
          });
          assert.equal(scaleAtLand.highestCrossedGate, expectedGate);
          assert.equal(Math.round(scaleAtLand.gates[expectedGate].screenY), 400);

          if (!matchedEntry) {
            assert.equal(payload.badgeText, 'STAGGERED // CITATION REJECTED');
            assert.equal(payload.points, 0);
            assert.equal(payload.depth, 0);
            overallTiers.STAGGERED += 1;
          } else {
            overallTiers[payload.tier.id] += 1;
            catData.submitted.set(
              matchedEntry.name,
              (catData.submitted.get(matchedEntry.name) || 0) + 1
            );
            if (payload.tier.id === 'IMPURITAS') {
              catData.impuritas += 1;
              const k = `${matchedEntry.name} [${prompt.id}]`;
              impuritasSamples.set(k, (impuritasSamples.get(k) || 0) + 1);
            }
          }

          turnRecords.push(
            buildTurnSummaryRecord({
              prompt,
              submittedText: guessText,
              answerEntry: matchedEntry,
              reason,
            })
          );
          gameScore += payload.points;
          gameDepth += payload.depth;
        }

        const summary = buildRunSummary({
          mode: 'practice',
          categoryId: cat.id,
          categoryLabel: cat.label,
          dateKey: '2026-12-28',
          receptionNumber: null,
          dateLabel: 'Playtest Sim',
          results: turnRecords,
          totalPoints: gameScore,
          totalDepth: gameDepth,
        });
        assertZeroSpoilers(summary, `runSummary(${cat.id},${totalGames})`);

        catData.games += 1;
        catData.scoreSum += gameScore;
        catData.depthSum += gameDepth;
        totalGames += 1;
        totalScoreSum += gameScore;
        totalDepthSum += gameDepth;
      }
    }

    assert.equal(catData.games, GAMES_PER_CATEGORY);
    const catImpRate = (catData.impuritas / catData.turns) * 100;
    assert.ok(
      catImpRate < 2.0,
      `Category ${cat.label} IMPURITAS rate (${catImpRate.toFixed(2)}%) exceeded 2.00%!`
    );
    perCategory.set(cat.id, catData);
  }

  assert.equal(totalGames, 1000);
  assert.equal(totalTurns, 7000);

  const globalImpPct = (overallTiers.IMPURITAS / totalTurns) * 100;
  assert.ok(globalImpPct < 2.0, `Global IMPURITAS rate (${globalImpPct.toFixed(2)}%) exceeded 2.00%!`);

  console.log('=== IMPURITAS 1,000-GAME MULTI-CATEGORY PLAYTEST SIMULATION ===');
  console.log(
    `Database: ${dbStats.promptCount} prompts (${CATEGORIES.map((c) => `${PROMPTS_BY_CATEGORY[c.id].length} ${c.shortLabel}`).join(' / ')}) | ${dbStats.totalAnswers} answers (min ${dbStats.minAnswers}, avg ${dbStats.avgAnswers.toFixed(1)}, max ${dbStats.maxAnswers})`
  );
  console.log('Population: 450 Casual Fans, 350 Active Subreddit Players, 150 Three-Game Wiki Veterans, 50 Lore Archivists');
  console.log(`Games Simulated: ${totalGames} (${GAMES_PER_CATEGORY} per category × 4 | ${totalTurns} total turns)`);
  console.log(`Overall Average Score: ${(totalScoreSum / totalGames).toFixed(2)} / ${MAX_PROMPTS_PER_RUN * 100} pts`);
  console.log(`Overall Average Depth: ${(totalDepthSum / totalGames).toFixed(1)} m`);
  console.log(`Lenient Autocorrect / Suggestion Recoveries: ${autocorrectHits}`);
  console.log('');
  console.log('7-Rank Threat Scale Distribution:');
  const rows = [
    ['STAGGERED', '0 · STAGGERED'],
    ['CANARD', 'I · CANARD'],
    ['MYTH', 'II · URBAN MYTH'],
    ['LEGEND', 'III · URBAN LEGEND'],
    ['PLAGUE', 'IV · URBAN PLAGUE'],
    ['NIGHTMARE', 'V · URBAN NIGHTMARE'],
    ['STAR', 'VI · STAR OF THE CITY'],
    ['IMPURITAS', 'VII · IMPURITAS CIVITATIS'],
  ];
  for (const [key, label] of rows) {
    const count = overallTiers[key];
    const pct = ((count / totalTurns) * 100).toFixed(2);
    console.log(`  ${label.padEnd(26)} ${String(count).padStart(4)}  (${pct.padStart(5)}%)`);
  }
  console.log('');
  console.log('Per-Category Summary (250 games each):');
  for (const cat of CATEGORIES) {
    const d = perCategory.get(cat.id);
    const impPct = ((d.impuritas / d.turns) * 100).toFixed(2);
    console.log(
      `  ${cat.label.padEnd(22)} | ${String(d.promptCount).padStart(2)} prompts | Avg ${(d.scoreSum / d.games).toFixed(1).padStart(5)} pts | ${(d.depthSum / d.games).toFixed(1).padStart(6)} m | IMPURITAS ${String(d.impuritas).padStart(2)} (${impPct.padStart(4)}%)`
    );
  }
  console.log('');
  console.log('Top 5 Most Common Answers Per Category:');
  for (const cat of CATEGORIES) {
    const d = perCategory.get(cat.id);
    const top5 = Array.from(d.submitted.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5)
      .map(([n, c]) => `${n} (${c})`)
      .join(', ');
    console.log(`  ${cat.shortLabel.padEnd(17)}: ${top5}`);
  }
  console.log('');
  const sampleImp = Array.from(impuritasSamples.entries())
    .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([k, v]) => `${k} (${v})`)
    .join(' | ');
  console.log(`Sample Rarest IMPURITAS Hits (${impuritasSamples.size} distinct): ${sampleImp}`);
  console.log('');
  console.log(
    `ASSERTIONS PASSED: Global IMPURITAS ${globalImpPct.toFixed(2)}% < 2.00% | All 4 categories < 2.00% | Exact 0–7 gate alignment | Strict game-scoping | Zero hints/spoilers`
  );
}

runSimulation();
