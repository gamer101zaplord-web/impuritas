/**
 * City Threat Ranks — Canonical 7-Rank Library of Ruina Threat Ladder.
 * Scoring curve: 10 / 15 / 20 / 30 / 50 / 75 / 100 pts (1 pt = 10m descent),
 * plus STAGGERED (0 pts · 0m) for invalid, blank, or timed-out answers.
 */

const STAGGERED_TIER = Object.freeze({
  id: 'STAGGERED',
  roman: '0',
  gateIndex: 0,
  label: 'STAGGERED',
  fullRankLabel: '0 · STAGGERED',
  sublabel: 'CITATION REJECTED',
  points: 0,
  depth: 0,
  color: '#d6333a',
  emoji: '⬛',
  order: 0,
  tone: 'miss',
});

export const TIERS = Object.freeze({
  MISS: STAGGERED_TIER,
  STAGGERED: STAGGERED_TIER,
  CANARD: {
    id: 'CANARD',
    roman: 'I',
    gateIndex: 1,
    label: 'Canard',
    fullRankLabel: 'I · CANARD',
    sublabel: 'Ubiquitous surface citation',
    points: 10,
    depth: 100,
    color: '#a67c52',
    emoji: '🟫',
    order: 1,
    tone: 'canard',
  },
  MYTH: {
    id: 'MYTH',
    roman: 'II',
    gateIndex: 2,
    label: 'Urban Myth',
    fullRankLabel: 'II · URBAN MYTH',
    sublabel: 'High-popularity community pick',
    points: 15,
    depth: 150,
    color: '#b8863b',
    emoji: '🟧',
    order: 2,
    tone: 'myth',
  },
  LEGEND: {
    id: 'LEGEND',
    roman: 'III',
    gateIndex: 3,
    label: 'Urban Legend',
    fullRankLabel: 'III · URBAN LEGEND',
    sublabel: 'Well-known District staple',
    points: 20,
    depth: 200,
    color: '#9ca84f',
    emoji: '🟨',
    order: 3,
    tone: 'legend',
  },
  PLAGUE: {
    id: 'PLAGUE',
    roman: 'IV',
    gateIndex: 4,
    label: 'Urban Plague',
    fullRankLabel: 'IV · URBAN PLAGUE',
    sublabel: 'Familiar regular & meme recall',
    points: 30,
    depth: 300,
    color: '#3d9982',
    emoji: '🟩',
    order: 4,
    tone: 'plague',
  },
  NIGHTMARE: {
    id: 'NIGHTMARE',
    roman: 'V',
    gateIndex: 5,
    label: 'Urban Nightmare',
    fullRankLabel: 'V · URBAN NIGHTMARE',
    sublabel: 'Seasoned lore-reader cut',
    points: 50,
    depth: 500,
    color: '#7965d8',
    emoji: '🟪',
    order: 5,
    tone: 'nightmare',
  },
  STAR: {
    id: 'STAR',
    roman: 'VI',
    gateIndex: 6,
    label: 'Star of the City',
    fullRankLabel: 'VI · STAR OF THE CITY',
    sublabel: 'Veteran wiki-reader cut',
    points: 75,
    depth: 750,
    color: '#f3c558',
    emoji: '🌟',
    order: 6,
    tone: 'star',
  },
  IMPURITAS: {
    id: 'IMPURITAS',
    roman: 'VII',
    gateIndex: 7,
    label: 'Impuritas Civitatis',
    fullRankLabel: 'VII · IMPURITAS CIVITATIS',
    sublabel: 'Ultra-obscure archival seal',
    points: 100,
    depth: 1000,
    color: '#d6333a',
    accentColor: '#ffe08a',
    emoji: '🩸',
    order: 7,
    tone: 'impuritas',
  },
});

export const TIER_LIST = [
  TIERS.CANARD,
  TIERS.MYTH,
  TIERS.LEGEND,
  TIERS.PLAGUE,
  TIERS.NIGHTMARE,
  TIERS.STAR,
  TIERS.IMPURITAS,
];

export const MAX_PROMPTS_PER_RUN = 7;
export const SECONDS_PER_PROMPT = 30;
export const MAX_SCORE = MAX_PROMPTS_PER_RUN * TIERS.IMPURITAS.points;
export const MAX_DEPTH = MAX_PROMPTS_PER_RUN * TIERS.IMPURITAS.depth;

/**
 * Resolve overall City Threat classification for a completed run.
 * @param {number} totalPoints
 * @param {number} [maxPossiblePoints]
 */
export function getRunClassification(totalPoints, maxPossiblePoints = MAX_SCORE) {
  const ratio = maxPossiblePoints > 0 ? totalPoints / maxPossiblePoints : 0;
  if (ratio >= 0.86) {
    return {
      title: 'Impuritas Civitatis',
      epithet: 'Expelled beyond the Outskirts by the Head',
      tier: TIERS.IMPURITAS,
    };
  }
  if (ratio >= 0.68) {
    return {
      title: 'Star of the City',
      epithet: 'Hana Association has issued an urgent dossier',
      tier: TIERS.STAR,
    };
  }
  if (ratio >= 0.50) {
    return {
      title: 'Urban Nightmare',
      epithet: 'Whispers spread through the Backstreets',
      tier: TIERS.NIGHTMARE,
    };
  }
  if (ratio >= 0.34) {
    return {
      title: 'Urban Plague',
      epithet: 'Notable enough for a Grade 4 Office contract',
      tier: TIERS.PLAGUE,
    };
  }
  if (ratio >= 0.22) {
    return {
      title: 'Urban Legend',
      epithet: 'A cautionary tale traded on the midnight tram',
      tier: TIERS.LEGEND,
    };
  }
  if (ratio >= 0.13) {
    return {
      title: 'Urban Myth',
      epithet: 'A rumor traded at HamHamPangPang',
      tier: TIERS.MYTH,
    };
  }
  return {
    title: 'Canard',
    epithet: 'Barely a footnote in the Backstreets',
    tier: TIERS.CANARD,
  };
}

/**
 * Format a spoiler-free share card for Discord / Reddit including active category label.
 * @param {{ mode: string, categoryLabel?: string, receptionNumber: number|null, dateLabel: string, results: Array<{tier: object}>, totalPoints: number, totalDepth: number }} summary
 */
export function buildShareText(summary) {
  const catPrefix = summary.categoryLabel ? ` [${summary.categoryLabel}]` : '';
  const header =
    summary.mode === 'daily'
      ? `IMPURITAS${catPrefix} #${summary.receptionNumber} · ${summary.dateLabel}`
      : `IMPURITAS${catPrefix} · Practice Dive`;

  const classification = getRunClassification(
    summary.totalPoints,
    summary.results.length * TIERS.IMPURITAS.points
  );

  const squares = summary.results.map((r) => r.tier.emoji).join('');
  const lines = [
    header,
    `${squares}`,
    `${summary.totalPoints} / ${summary.results.length * 100} pts · ${summary.totalDepth.toLocaleString()}m`,
    `Rank: ${classification.title}`,
  ];

  return lines.join('\n');
}
