/**
 * Combined 128-prompt Project Moon Archive across 4 selectable categories
 * (32 prompts per category: ProjectMoon, Lobotomy Corporation, Library of Ruina, Limbus Company),
 * plus strictly spoiler-free Librarian appraisals.
 * Never reveals alternate aliases, canonical titles, hints, or unguessed answers.
 */

import { PROJECT_MOON_WORLD_PROMPTS } from './prompts/projectMoonWorld.js';
import { PROJECT_MOON_MEDIA_PROMPTS } from './prompts/projectMoonMedia.js';
import { LOBOTOMY_CORP_ABNOS_PROMPTS } from './prompts/lobotomyCorpAbnos.js';
import { LOBOTOMY_CORP_FACILITY_PROMPTS } from './prompts/lobotomyCorpFacility.js';
import { LIBRARY_OF_RUINA_GUESTS_PROMPTS } from './prompts/libraryOfRuinaGuests.js';
import { LIBRARY_OF_RUINA_CARDS_PROMPTS } from './prompts/libraryOfRuinaCards.js';
import { LIMBUS_COMPANY_CANTOS_PROMPTS } from './prompts/limbusCompanyCantos.js';
import { LIMBUS_COMPANY_MECHANICS_PROMPTS } from './prompts/limbusCompanyMechanics.js';

export const PROJECT_MOON_PROMPTS = [
  ...PROJECT_MOON_WORLD_PROMPTS,
  ...PROJECT_MOON_MEDIA_PROMPTS,
];

export const LOBOTOMY_CORP_PROMPTS = [
  ...LOBOTOMY_CORP_ABNOS_PROMPTS,
  ...LOBOTOMY_CORP_FACILITY_PROMPTS,
];

export const LIBRARY_OF_RUINA_PROMPTS = [
  ...LIBRARY_OF_RUINA_GUESTS_PROMPTS,
  ...LIBRARY_OF_RUINA_CARDS_PROMPTS,
];

export const LIMBUS_COMPANY_PROMPTS = [
  ...LIMBUS_COMPANY_CANTOS_PROMPTS,
  ...LIMBUS_COMPANY_MECHANICS_PROMPTS,
];

export const PROMPTS_BY_CATEGORY = Object.freeze({
  projectmoon: PROJECT_MOON_PROMPTS,
  lobotomy: LOBOTOMY_CORP_PROMPTS,
  ruina: LIBRARY_OF_RUINA_PROMPTS,
  limbus: LIMBUS_COMPANY_PROMPTS,
});

export {
  PROJECT_MOON_WORLD_PROMPTS,
  PROJECT_MOON_MEDIA_PROMPTS,
  LOBOTOMY_CORP_ABNOS_PROMPTS,
  LOBOTOMY_CORP_FACILITY_PROMPTS,
  LIBRARY_OF_RUINA_GUESTS_PROMPTS,
  LIBRARY_OF_RUINA_CARDS_PROMPTS,
  LIMBUS_COMPANY_CANTOS_PROMPTS,
  LIMBUS_COMPANY_MECHANICS_PROMPTS,
};

export const PROMPTS = [
  ...PROJECT_MOON_PROMPTS,
  ...LOBOTOMY_CORP_PROMPTS,
  ...LIBRARY_OF_RUINA_PROMPTS,
  ...LIMBUS_COMPANY_PROMPTS,
];

/**
 * Retrieve strictly category-filtered prompts (defaults to ProjectMoon).
 * @param {string} categoryId
 */
export function getPromptsByCategory(categoryId = 'projectmoon') {
  return PROMPTS_BY_CATEGORY[categoryId] || PROMPTS_BY_CATEGORY.projectmoon;
}

const APPRAISAL_BY_TIER = Object.freeze({
  STAGGERED:
    'Citation rejected by the Library’s index. No verifiable record was sealed before the reception closed.',
  MISS:
    'Citation rejected by the Library’s index. No verifiable record was sealed before the reception closed.',
  CANARD: (domain) =>
    `A ubiquitous surface citation across ${domain} discussions. Nearly every passing Fixer recalls this ledger entry on reflex.`,
  MYTH: (domain) =>
    `A popular ${domain} reference whispered freely across District forums. Solid recall, though the crowd beat you to the ink.`,
  LEGEND: (domain) =>
    `A well-known ${domain} staple recognized by regular readers. Your citation crosses past the surface chatter into deeper stacks.`,
  PLAGUE: (domain) =>
    `A seasoned mid-depth ${domain} citation familiar to dedicated fans. Your memory cuts past the headline chatter.`,
  NIGHTMARE: (domain) =>
    `An uncommon ${domain} record buried well beneath casual guides. Few librarians pull this thread cleanly under the clock.`,
  STAR: (domain) =>
    `A razor-sharp veteran citation drawn straight from deep ${domain} stacks. Hana Association analysts would take note of this recall.`,
  IMPURITAS: (domain) =>
    `An ultra-obscure archival seal recovered from the darkest vaults of ${domain}. Almost no one living remembers this page intact.`,
});

/**
 * Resolve a strictly spoiler-free source badge and 1–2 sentence Librarian appraisal
 * describing only the obscurity tier of the player's citation inside the prompt's domain.
 * @param {string|null} tierKey
 * @param {{ category?: string, domainLabel?: string, games?: string[], defaultSource?: string }} [prompt]
 * @returns {{ source: string, appraisal: string }}
 */
export function resolveSpoilerFreeAppraisal(tierKey, prompt = {}) {
  const gameList =
    Array.isArray(prompt.games) && prompt.games.length > 0
      ? prompt.games.join(' / ')
      : 'Project Moon';

  const source =
    prompt.defaultSource ||
    `${prompt.category || 'Archival'} · ${gameList}`;

  const key = !tierKey || tierKey === 'MISS' ? 'STAGGERED' : tierKey;
  const domain = prompt.domainLabel || prompt.category || 'Archival';
  const entry = APPRAISAL_BY_TIER[key] || APPRAISAL_BY_TIER.STAGGERED;
  const appraisal = typeof entry === 'function' ? entry(domain) : entry;

  return { source, appraisal };
}

/**
 * Backwards-compatible wrapper that strictly delegates to resolveSpoilerFreeAppraisal
 * so callers can never accidentally leak answer names or aliases.
 */
export function resolveAnswerLore(answer, prompt = {}) {
  const { source, appraisal } = resolveSpoilerFreeAppraisal(
    answer?.tier || 'STAGGERED',
    prompt
  );
  return { source, lore: appraisal };
}
