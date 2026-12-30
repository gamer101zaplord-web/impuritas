import test from 'node:test';
import assert from 'node:assert/strict';

import { GMS_SINNER_SPRITES, LOCAL_GMS_MANIFEST, getSpriteCandidateUrls } from '../data/gmsSprites.js';
import { CANTO_THEMES } from '../data/cantos.js';
import { CATEGORIES, getCategoryById } from '../data/categories.js';
import { PROMPTS, resolveAnswerLore, resolveSpoilerFreeAppraisal } from '../data/prompts.js';
import { evaluateInput } from '../engine/matcher.js';

test('GMS_SINNER_SPRITES covers all 10 Cantos, meursault-past, outis, faust, and dante', () => {
  const expectedKeys = [
    'gregor', 'rodion', 'sinclair', 'yi-sang', 'ishmael',
    'heathcliff', 'don-quixote', 'hong-lu', 'ryoshu', 'meursault',
    'meursault-past', 'outis', 'faust', 'dante',
  ];
  assert.equal(Object.keys(GMS_SINNER_SPRITES).length, 14);
  for (const key of expectedKeys) {
    const s = GMS_SINNER_SPRITES[key];
    assert.ok(s, `Missing sprite spec for ${key}`);
    assert.ok(s.idle.endsWith('.webp'));
    assert.ok(s.walk1.includes('Front Walk.webp'));
    assert.ok(s.walk2.includes('Front Walk 2.webp'));
    assert.ok(getSpriteCandidateUrls(s.idle).length >= 3);
  }
  assert.equal(GMS_SINNER_SPRITES['don-quixote'].heightScale, 1.28);
  assert.ok(Array.isArray(LOCAL_GMS_MANIFEST));
});

test('CATEGORIES and CANTO_THEMES carry complete metadata and crests', () => {
  assert.deepEqual(CATEGORIES.map((c) => c.id), ['projectmoon', 'lobotomy', 'ruina', 'limbus']);
  for (const c of CATEGORIES) {
    assert.ok(c.svgIcon.includes('<svg'));
    assert.equal(getCategoryById(c.id).label, c.label);
  }
  assert.equal(CANTO_THEMES[8].subtitle, 'The Unsevering');
  assert.equal(CANTO_THEMES[9].subtitle, 'The Gaze Bearing');
});

test('128-prompt multi-wiki expansion supports iconic aliases & spoiler-free appraisals across 7 ranks', () => {
  assert.ok(PROMPTS.length >= 120, `Expected >= 120 prompts, got ${PROMPTS.length}`);

  const checks = [
    ['aleph-abnormalities', 'MoSB', 'The Mountain of Smiling Bodies'],
    ['lobcorp-tools', 'WCCA', 'We Can Change Anything'],
    ['syndicates-gangs', 'BL', 'Blade Lineage'],
    ['waw-abnormalities', 'QoH', 'The Queen of Hatred'],
    ['distortions-ensemble', '얀샋ㄷ요무', 'Yan Vismok'],
    ['limbus-canto-9-house-of-spiders', 'UNGEZIEFER Kaiser', 'The Roach Emperor'],
    ['ruina-combat-pages', 'Furioso', 'Furioso'],
    ['ruina-xiao-nine-dragons', 'Bi An', 'Bi An'],
    ['ruina-charles-office', 'Olivier', 'Olivier'],
    ['limbus-canto-10-sisyphe', 'Jeanne', 'Jeanne'],
    ['pm-shin-mang-users', 'Demian', 'Demian'],
  ];

  for (const [promptId, query, expectedName] of checks) {
    const prompt = PROMPTS.find((p) => p.id === promptId);
    assert.ok(prompt, `Missing prompt ${promptId}`);
    const res = evaluateInput(query, prompt);
    assert.equal(res.status, 'exact', `Expected exact match for "${query}" in ${promptId}, got ${res.status}`);
    assert.equal(res.answer.name, expectedName);
  }

  for (const prompt of PROMPTS) {
    const fallbackLore = resolveAnswerLore(null, prompt);
    assert.ok(fallbackLore.source.length > 4 && fallbackLore.lore.length > 10);
    for (const tierKey of ['CANARD', 'MYTH', 'LEGEND', 'PLAGUE', 'NIGHTMARE', 'STAR', 'IMPURITAS', 'STAGGERED']) {
      const entry = resolveSpoilerFreeAppraisal(tierKey, prompt);
      assert.ok(entry.source.length > 4);
      assert.ok(entry.appraisal.length > 20);
      assert.ok(!entry.appraisal.includes('Also cross-referenced'));
    }
  }
});
