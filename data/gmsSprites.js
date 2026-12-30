/**
 * Official Canto X Grand Magasin Sisyphe ("Sisyphe Mode") 2D overworld sprite registry.
 * Maps all 10 Canto Focused Sinners, Meursault (Past), plus Outis, Faust, and Dante
 * to their exact MediaWiki filenames, dimensions, and normalized height ratios.
 */

export const GMS_SINNER_SPRITES = Object.freeze({
  gregor: {
    sinnerId: 'gregor',
    name: 'Gregor',
    idle: 'Sisyphe-Gregor.webp',
    walk1: 'Sisyphe-Gregor Front Walk.webp',
    walk2: 'Sisyphe-Gregor Front Walk 2.webp',
    naturalW: 135,
    naturalH: 332,
    heightScale: 1.0,
  },
  rodion: {
    sinnerId: 'rodion',
    name: 'Rodion',
    idle: 'Sisyphe-Rodion.webp',
    walk1: 'Sisyphe-Rodion Front Walk.webp',
    walk2: 'Sisyphe-Rodion Front Walk 2.webp',
    naturalW: 135,
    naturalH: 338,
    heightScale: 1.03,
  },
  sinclair: {
    sinnerId: 'sinclair',
    name: 'Sinclair',
    idle: 'Sisyphe-Sinclair.webp',
    walk1: 'Sisyphe-Sinclair Front Walk.webp',
    walk2: 'Sisyphe-Sinclair Front Walk 2.webp',
    naturalW: 135,
    naturalH: 322,
    heightScale: 0.96,
  },
  'yi-sang': {
    sinnerId: 'yi-sang',
    name: 'Yi Sang',
    idle: 'Sisyphe-Yi Sang.webp',
    walk1: 'Sisyphe-Yi Sang Front Walk.webp',
    walk2: 'Sisyphe-Yi Sang Front Walk 2.webp',
    naturalW: 135,
    naturalH: 332,
    heightScale: 1.0,
  },
  ishmael: {
    sinnerId: 'ishmael',
    name: 'Ishmael',
    idle: 'Sisyphe-Ishmael.webp',
    walk1: 'Sisyphe-Ishmael Front Walk.webp',
    walk2: 'Sisyphe-Ishmael Front Walk 2.webp',
    naturalW: 135,
    naturalH: 330,
    heightScale: 0.99,
  },
  heathcliff: {
    sinnerId: 'heathcliff',
    name: 'Heathcliff',
    idle: 'Sisyphe-Heathcliff.webp',
    walk1: 'Sisyphe-Heathcliff Front Walk.webp',
    walk2: 'Sisyphe-Heathcliff Front Walk 2.webp',
    naturalW: 138,
    naturalH: 338,
    heightScale: 1.03,
  },
  'don-quixote': {
    sinnerId: 'don-quixote',
    name: 'Don Quixote',
    idle: 'Sisyphe-Don Quixote.webp',
    walk1: 'Sisyphe-Don Quixote Front Walk.webp',
    walk2: 'Sisyphe-Don Quixote Front Walk 2.webp',
    naturalW: 200,
    naturalH: 430,
    heightScale: 1.28, // Normalized so head/body match 135x332 Sinners while lance rises above
  },
  'hong-lu': {
    sinnerId: 'hong-lu',
    name: 'Hong Lu',
    idle: 'Sisyphe-Hong Lu.webp',
    walk1: 'Sisyphe-Hong Lu Front Walk.webp',
    walk2: 'Sisyphe-Hong Lu Front Walk 2.webp',
    naturalW: 135,
    naturalH: 334,
    heightScale: 1.02,
  },
  ryoshu: {
    sinnerId: 'ryoshu',
    name: 'Ryōshū',
    idle: 'Sisyphe-Ryōshū.webp',
    walk1: 'Sisyphe-Ryōshū Front Walk.webp',
    walk2: 'Sisyphe-Ryōshū Front Walk 2.webp',
    naturalW: 135,
    naturalH: 330,
    heightScale: 0.99,
  },
  meursault: {
    sinnerId: 'meursault',
    name: 'Meursault',
    idle: 'Sisyphe-Meursault.webp',
    walk1: 'Sisyphe-Meursault Front Walk.webp',
    walk2: 'Sisyphe-Meursault Front Walk 2.webp',
    naturalW: 138,
    naturalH: 344,
    heightScale: 1.05,
  },
  'meursault-past': {
    sinnerId: 'meursault-past',
    name: 'Meursault (Past)',
    idle: 'Sisyphe-Meursault-Past.webp',
    walk1: 'Sisyphe-Meursault-Past Front Walk.webp',
    walk2: 'Sisyphe-Meursault-Past Front Walk 2.webp',
    naturalW: 138,
    naturalH: 344,
    heightScale: 1.05,
  },
  outis: {
    sinnerId: 'outis',
    name: 'Outis',
    idle: 'Sisyphe-Outis.webp',
    walk1: 'Sisyphe-Outis Front Walk.webp',
    walk2: 'Sisyphe-Outis Front Walk 2.webp',
    naturalW: 135,
    naturalH: 332,
    heightScale: 1.0,
  },
  faust: {
    sinnerId: 'faust',
    name: 'Faust',
    idle: 'Sisyphe-Faust.webp',
    walk1: 'Sisyphe-Faust Front Walk.webp',
    walk2: 'Sisyphe-Faust Front Walk 2.webp',
    naturalW: 135,
    naturalH: 334,
    heightScale: 1.01,
  },
  dante: {
    sinnerId: 'dante',
    name: 'Dante',
    idle: 'Sisyphe-Dante.webp',
    walk1: 'Sisyphe-Dante Front Walk.webp',
    walk2: 'Sisyphe-Dante Front Walk 2.webp',
    naturalW: 135,
    naturalH: 334,
    heightScale: 1.01,
  },
});

/**
 * Populated automatically by scripts/fetch-gms-sprites.mjs when local .webp files exist.
 * Keeping this empty when no files are downloaded prevents 404 console spam.
 */
export const LOCAL_GMS_MANIFEST = Object.freeze([]);

/**
 * Ordered candidate URLs for loading an official GMS overworld sprite.
 * @param {string} filename
 * @returns {string[]}
 */
export function getSpriteCandidateUrls(filename) {
  if (!filename || typeof filename !== 'string') return [];
  const enc = encodeURIComponent(filename);
  return [
    `./public/sprites/gms/${enc}`,
    `/sprites/gms/${enc}`,
    `https://projectmoon.miraheze.org/wiki/Special:FilePath/${enc}`,
  ];
}

/**
 * List every unique Sisyphe Mode filename across all Sinners.
 * @returns {string[]}
 */
export function getAllGmsFilenames() {
  const names = new Set();
  for (const entry of Object.values(GMS_SINNER_SPRITES)) {
    names.add(entry.idle);
    names.add(entry.walk1);
    names.add(entry.walk2);
  }
  return Array.from(names);
}
