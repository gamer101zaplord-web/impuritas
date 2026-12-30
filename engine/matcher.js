/**
 * Answer normalization, lenient autocorrection (CANARD–NIGHTMARE), and strict matching engine.
 *
 * Hygiene rules:
 * - Diacritic stripping (Der Freischütz -> der freischutz, Öufi -> oufi, Furūsiyya -> furusiyya)
 * - Punctuation, apostrophe, hyphen & article insensitivity + Hangul preservation (얀샋ㄷ요무)
 * - IMPURITAS CIVITATIS: strictly exact normalized full-name match ONLY (no fuzzy/autocorrect/suggestions,
 *   no bare ambiguous surnames, no <4-char compact fragments).
 * - STAR OF THE CITY: protected against bare surnames, <4-char fragments, and single-token typos
 *   (e.g. 'linamovibl' stays 'miss'); allows exact normalized forms and optional 1-char typo suggestion
 *   ONLY for unambiguous multi-word titles >= 11 chars long.
 * - CANARD through URBAN NIGHTMARE: lenient spelling variants + plural/possessive folding,
 *   automatic typo acceptance (`autocorrected: true`) for clear minor typos, and generous
 *   stopword-aware "Did you mean...?" suggestions.
 */

const STRICT_EXACT_TIERS = new Set(['IMPURITAS']);
const PROTECTED_HIGH_TIERS = new Set(['STAR', 'IMPURITAS']);

const AMBIGUOUS_SURNAMES = new Set([
  'jia',
  'xue',
  'shi',
  'wang',
  'kong',
  'lin',
  'shiomi',
  'le',
  'kim',
  'lee',
  'park',
  'don',
  'san',
]);

const STOPWORDS = new Set(['of', 'the', 'and', 'in', 'to', 'a', 'an', 'for', 'from', 'by', 'on']);

const SPELLING_VARIANTS = [
  [/\bjudgement\b/g, 'judgment'],
  [/\barmour\b/g, 'armor'],
  [/\bcolour\b/g, 'color'],
  [/\bkether\b/g, 'keter'],
  [/\bgeburah\b/g, 'gebura'],
  [/\btiphareth\b/g, 'tiphereth'],
  [/\bryoushu\b/g, 'ryoshu'],
  [/\bhonour\b/g, 'honor'],
  [/\bcentre\b/g, 'center'],
  [/\bdefence\b/g, 'defense'],
  [/\btheatre\b/g, 'theater'],
];

const INDEX_CACHE = new WeakMap();

/**
 * Normalize a string for canonical comparison.
 * @param {string} raw
 * @returns {string}
 */
export function normalizeText(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\u3130-\u318f\uac00-\ud7af]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Strip leading English articles for forgiving lookup.
 * @param {string} normalized
 * @returns {string}
 */
export function stripArticle(normalized) {
  return normalized.replace(/^(the|a|an)\s+/, '').trim();
}

/**
 * Lenient morphology & UK/US spelling folding used ONLY on CANARD–NIGHTMARE tiers.
 * @param {string} normalized
 * @returns {string}
 */
export function normalizeLenientForm(normalized) {
  if (!normalized) return '';
  let out = stripArticle(normalized);
  for (const [pattern, replacement] of SPELLING_VARIANTS) {
    out = out.replace(pattern, replacement);
  }
  const tokens = out.split(' ').filter(Boolean).map((tok) => {
    if (tok.length >= 6 && tok.endsWith('es') && !tok.endsWith('sses') && !tok.endsWith('ies')) {
      if (/(ch|sh|x|z|s)es$/.test(tok)) return tok.slice(0, -2);
    }
    if (tok.length >= 5 && tok.endsWith('s') && !tok.endsWith('ss') && !tok.endsWith('us') && !tok.endsWith('is')) {
      return tok.slice(0, -1);
    }
    return tok;
  });
  return tokens.join(' ');
}

/**
 * Compute Levenshtein edit distance between two strings.
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);

  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

/**
 * Precompute normalized exact maps and fuzzy candidate pools for a prompt's answer list.
 * @param {Array<{name: string, tier: string, aliases?: string[]}>} answers
 */
export function indexAnswers(answers) {
  const exactMap = new Map();
  const lenientMap = new Map();
  const candidates = [];
  const starLongSuggestions = [];

  for (const answer of answers) {
    const isProtectedHigh = PROTECTED_HIGH_TIERS.has(answer.tier);
    const isImpuritas = STRICT_EXACT_TIERS.has(answer.tier);
    const forms = [answer.name, ...(answer.aliases || [])];
    const normalizedForms = new Set();
    const lenientForms = new Set();

    for (const form of forms) {
      const norm = normalizeText(form);
      if (!norm) continue;

      if (isProtectedHigh) {
        if (!AMBIGUOUS_SURNAMES.has(norm)) {
          normalizedForms.add(norm);
        }
        const noArticle = stripArticle(norm);
        if (
          noArticle &&
          !AMBIGUOUS_SURNAMES.has(noArticle) &&
          (noArticle.length >= 4 || noArticle === norm)
        ) {
          normalizedForms.add(noArticle);
        }
        const compact = norm.replace(/\s+/g, '');
        if (compact.length >= 4 && !AMBIGUOUS_SURNAMES.has(compact)) {
          normalizedForms.add(compact);
        }
        // Only long multi-word STAR entries (>= 11 chars) allow a 1-char typo suggestion
        if (!isImpuritas && noArticle.length >= 11 && noArticle.includes(' ')) {
          starLongSuggestions.push({ answer, form: noArticle });
        }
      } else {
        normalizedForms.add(norm);
        const noArticle = stripArticle(norm);
        if (noArticle) normalizedForms.add(noArticle);

        const compact = norm.replace(/\s+/g, '');
        if (compact.length >= 3) normalizedForms.add(compact);

        const lenient = normalizeLenientForm(norm);
        if (lenient) lenientForms.add(lenient);
        const lenientCompact = lenient.replace(/\s+/g, '');
        if (lenientCompact.length >= 4) lenientForms.add(lenientCompact);
      }
    }

    for (const key of normalizedForms) {
      if (!exactMap.has(key)) exactMap.set(key, answer);
    }

    if (!isProtectedHigh) {
      for (const lKey of lenientForms) {
        if (!lenientMap.has(lKey)) lenientMap.set(lKey, answer);
      }
      candidates.push({
        answer,
        forms: Array.from(new Set([...normalizedForms, ...lenientForms])),
      });
    }
  }

  return { exactMap, lenientMap, candidates, starLongSuggestions };
}

function getCachedIndex(answers) {
  let cached = INDEX_CACHE.get(answers);
  if (!cached) {
    cached = indexAnswers(answers);
    INDEX_CACHE.set(answers, cached);
  }
  return cached;
}

/**
 * Evaluate a player's text input against a prompt.
 * Returns one of:
 * - { status: 'empty' }
 * - { status: 'exact', answer, autocorrected?: boolean }
 * - { status: 'suggestion', answer, distance, similarity }
 * - { status: 'miss' }
 *
 * @param {string} rawInput
 * @param {{ answers: Array<object> }} prompt
 */
export function evaluateInput(rawInput, prompt) {
  const norm = normalizeText(rawInput);
  if (!norm) return { status: 'empty' };

  const { exactMap, lenientMap, candidates, starLongSuggestions } = getCachedIndex(prompt.answers);
  const noArticle = stripArticle(norm);
  const compact = norm.replace(/\s+/g, '');

  // 1. Exact canonical/alias/article-stripped/compact lookup
  let exact = exactMap.get(norm) || null;
  if (!exact && noArticle && !AMBIGUOUS_SURNAMES.has(noArticle)) {
    const candidate = exactMap.get(noArticle);
    if (
      candidate &&
      (!PROTECTED_HIGH_TIERS.has(candidate.tier) || noArticle.length >= 4 || noArticle === norm)
    ) {
      exact = candidate;
    }
  }
  if (!exact && compact.length >= 3 && !AMBIGUOUS_SURNAMES.has(compact)) {
    const candidate = exactMap.get(compact);
    if (candidate && (!PROTECTED_HIGH_TIERS.has(candidate.tier) || compact.length >= 4)) {
      exact = candidate;
    }
  }
  if (exact) {
    return { status: 'exact', answer: exact };
  }

  // 2. Lenient morphology / UK-US spelling match (CANARD–NIGHTMARE only)
  const lenientInput = normalizeLenientForm(norm);
  const lenientCompact = lenientInput.replace(/\s+/g, '');
  if (lenientInput && !AMBIGUOUS_SURNAMES.has(lenientInput)) {
    const lenientHit =
      lenientMap.get(lenientInput) ||
      (lenientCompact.length >= 4 ? lenientMap.get(lenientCompact) : null);
    if (lenientHit) {
      return { status: 'exact', answer: lenientHit, autocorrected: true };
    }
  }

  if (noArticle.length < 3 || AMBIGUOUS_SURNAMES.has(noArticle)) {
    return { status: 'miss' };
  }

  const inputWords = lenientInput.split(' ').filter(Boolean);
  const inputContentWords = inputWords.filter((t) => !STOPWORDS.has(t));

  // 3. Fuzzy autocorrect & suggestion scoring across CANARD–NIGHTMARE
  const bestByAnswer = new Map();

  for (const entry of candidates) {
    for (const form of entry.forms) {
      if (form.length < 3) continue;

      const cmpInput = form.includes(' ') ? lenientInput : noArticle;
      const dist = levenshtein(cmpInput, form);
      const maxLen = Math.max(cmpInput.length, form.length);
      const similarity = 1 - dist / maxLen;

      const maxAllowedDist =
        maxLen <= 5 ? 2 : maxLen <= 9 ? 3 : maxLen <= 15 ? 4 : 6;

      const formTokens = form.split(' ').filter(Boolean);
      const formContentTokens = formTokens.filter((t) => !STOPWORDS.has(t));
      let tokenBonus = false;
      if (inputContentWords.length >= 2 && formContentTokens.length >= 2) {
        const matched = inputContentWords.filter((t) =>
          formContentTokens.some(
            (ft) => ft === t || (t.length >= 4 && levenshtein(t, ft) <= (t.length >= 8 ? 2 : 1))
          )
        ).length;
        const denom = Math.max(inputContentWords.length, formContentTokens.length);
        if (matched >= 2 && matched / denom >= 0.5) {
          tokenBonus = true;
        }
      }

      const qualifies =
        (dist <= maxAllowedDist && similarity >= 0.55) || tokenBonus;

      if (!qualifies) continue;

      // High-confidence auto-accept on minor typos (dist=1 for len>=5, or dist<=2 & sim>=0.84 for len>=9)
      const autoAccept =
        (maxLen >= 5 && dist === 1 && cmpInput.length >= 4) ||
        (maxLen >= 9 && dist <= 2 && similarity >= 0.84);

      const score = tokenBonus ? Math.max(similarity, 0.78) : similarity;
      const prev = bestByAnswer.get(entry.answer.name);
      if (!prev || score > prev.similarity || (score === prev.similarity && dist < prev.distance)) {
        bestByAnswer.set(entry.answer.name, {
          answer: entry.answer,
          distance: dist,
          similarity: score,
          autoAccept: Boolean(autoAccept),
        });
      }
    }
  }

  if (bestByAnswer.size > 0) {
    const ranked = Array.from(bestByAnswer.values()).sort(
      (a, b) => b.similarity - a.similarity || a.distance - b.distance
    );
    const top = ranked[0];
    const second = ranked[1] || null;
    const clearMargin = !second || top.similarity - second.similarity >= 0.08;

    if (top.autoAccept && clearMargin) {
      return { status: 'exact', answer: top.answer, autocorrected: true };
    }

    return {
      status: 'suggestion',
      answer: top.answer,
      distance: top.distance,
      similarity: top.similarity,
    };
  }

  // 4. Optional 1-char typo suggestion ONLY for unambiguous multi-word STAR titles >= 11 chars
  if (noArticle.includes(' ') && noArticle.length >= 10) {
    const starHits = [];
    for (const s of starLongSuggestions) {
      const dist = levenshtein(noArticle, s.form);
      if (dist === 1) {
        starHits.push(s.answer);
      }
    }
    const uniqueStarNames = new Set(starHits.map((a) => a.name));
    if (uniqueStarNames.size === 1) {
      const only = starHits[0];
      return {
        status: 'suggestion',
        answer: only,
        distance: 1,
        similarity: 1 - 1 / Math.max(noArticle.length, only.name.length),
      };
    }
  }

  return { status: 'miss' };
}
