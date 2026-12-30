/**
 * Four selectable Archive Categories for IMPURITAS.
 * Includes ornate inline SVG crests matching Library of Ruina's brass filigree aesthetic.
 */

export const DEFAULT_CATEGORY_ID = 'projectmoon';

export const CATEGORIES = Object.freeze([
  {
    id: 'projectmoon',
    roman: 'I',
    label: 'ProjectMoon',
    shortLabel: 'ProjectMoon',
    subtitle: 'Franchise-Wide & Expanded Universe',
    crestName: 'City Wing & Moon',
    svgIcon:
      '<svg viewBox="0 0 28 28" class="cat-crest-svg" aria-hidden="true">' +
      '<circle cx="14" cy="14" r="11" fill="none" stroke="currentColor" stroke-width="1.3" opacity="0.55"/>' +
      '<path d="M16.5 6.8a7.4 7.4 0 1 0 0 14.4 6 6 0 1 1 0-14.4z" fill="currentColor"/>' +
      '<path d="M5 18c4-1 7-4 9-9 2 5 5 8 9 9-4 1-7 2-9 5-2-3-5-4-9-5z" fill="none" stroke="currentColor" stroke-width="1.2"/>' +
      '</svg>',
  },
  {
    id: 'lobotomy',
    roman: 'II',
    label: 'Lobotomy Corporation',
    shortLabel: 'Lobotomy Corp',
    subtitle: 'Facility Extraction Dossier',
    crestName: 'Tree of Sephirot',
    svgIcon:
      '<svg viewBox="0 0 28 28" class="cat-crest-svg" aria-hidden="true">' +
      '<path d="M14 4v20M8 9h12M8 19h12M8 9l6 5 6-5M8 19l6-5 6 5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.8"/>' +
      '<circle cx="14" cy="4" r="1.9" fill="currentColor"/>' +
      '<circle cx="8" cy="9" r="1.6" fill="currentColor"/>' +
      '<circle cx="20" cy="9" r="1.6" fill="currentColor"/>' +
      '<circle cx="14" cy="14" r="1.8" fill="currentColor"/>' +
      '<circle cx="8" cy="19" r="1.6" fill="currentColor"/>' +
      '<circle cx="20" cy="19" r="1.6" fill="currentColor"/>' +
      '<circle cx="14" cy="24" r="1.9" fill="currentColor"/>' +
      '</svg>',
  },
  {
    id: 'ruina',
    roman: 'III',
    label: 'Library of Ruina',
    shortLabel: 'Library of Ruina',
    subtitle: 'Library Reception Dossier',
    crestName: 'Invitation Book',
    svgIcon:
      '<svg viewBox="0 0 28 28" class="cat-crest-svg" aria-hidden="true">' +
      '<path d="M4.5 7.5L14 10l9.5-2.5v13L14 23l-9.5-2.5z" fill="none" stroke="currentColor" stroke-width="1.4"/>' +
      '<path d="M14 10v13M7.5 11.2l4 1M16.5 12.2l4-1M7.5 15l4 1M16.5 16l4-1" fill="none" stroke="currentColor" stroke-width="1.1" opacity="0.85"/>' +
      '<polygon points="14,3.5 16.2,6 14,8.5 11.8,6" fill="currentColor"/>' +
      '</svg>',
  },
  {
    id: 'limbus',
    roman: 'IV',
    label: 'Limbus Company',
    shortLabel: 'Limbus Company',
    subtitle: 'Mephistopheles / LCB Dossier',
    crestName: 'Dante Clockwork Chain',
    svgIcon:
      '<svg viewBox="0 0 28 28" class="cat-crest-svg" aria-hidden="true">' +
      '<circle cx="14" cy="14" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/>' +
      '<circle cx="14" cy="14" r="5" fill="none" stroke="currentColor" stroke-width="0.9" opacity="0.6"/>' +
      '<path d="M14 3v3M14 22v3M3 14h3M22 14h3M6.2 6.2l2.2 2.2M19.6 19.6l2.2 2.2M21.8 6.2l-2.2 2.2M8.4 19.6l-2.2 2.2" stroke="currentColor" stroke-width="1.2"/>' +
      '<path d="M14 14V9.4M14 14l3.5 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
      '</svg>',
  },
]);

export const CATEGORY_MAP = Object.freeze(
  Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))
);

/**
 * Look up category config by id, falling back safely to ProjectMoon.
 * @param {string} id
 */
export function getCategoryById(id) {
  return CATEGORY_MAP[id] || CATEGORIES[0];
}
