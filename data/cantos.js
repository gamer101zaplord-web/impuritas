/**
 * Extensible Limbus Company Canto I–X Theme & Focused Sinner Registry.
 * Maps descent depth milestones (0m–7,000m) to atmospheric environments,
 * procedural Sinner rigs, ambient/footstep FX types, and optional image override slots.
 */

export const LOCAL_PAINTED_PLATES_MANIFEST = Object.freeze([]);

function createEmptyAssets(walkFrameCount = 4) {
  return {
    farBackgroundUrl: undefined,
    midTileUrl: undefined,
    foregroundUrl: undefined,
    paintedPlateUrl: undefined,
    sinnerIdleUrl: undefined,
    sinnerWalkSpritesheetUrl: undefined, // horizontal strip URL or string[] of frame URLs
    walkFrameCount,
  };
}

/**
 * Active Canto themes rendered by CantoStage.
 * Sorted by ascending `minDepth` when registered.
 */
export const CANTO_THEMES = [
  {
    id: 'canto-1',
    numeral: 'I',
    title: 'Canto I',
    subtitle: 'The Outcast',
    location: 'Old G Corp / Lobotomy Branch D-02 Ruins',
    sinner: 'Gregor',
    sinnerId: 'gregor',
    minDepth: 0,
    palette: {
      bgTop: '#171412',
      bgMid: '#2c1f16',
      bgBottom: '#100d0b',
      primary: '#4a2c1d',
      secondary: '#3f4a32',
      accent: '#d97706',
      highlight: '#f59e0b',
      shadow: '#090706',
    },
    sinnerRig: {
      scale: 1.0,
      walkCadence: 1.0,
      hairColor: '#4a3528',
      coatColor: '#5c4632',
      accentColor: '#6d2e22',
      weapon: 'chitin-arm',
      posture: 'slouched',
    },
    fx: {
      ambient: 'ash-spores',
      footstep: 'mud-ripples',
      vignetteOpacity: 0.62,
    },
    dossier: {
      fullTitle: 'Canto I: The Outcast',
      wingDistrict: 'District 4 (Old G Corp Ruins · Lobotomy Branch D-02)',
      literaryOrigin: 'The Metamorphosis — Franz Kafka',
      notes: 'Subterranean smoke-war bunker overgrown with bio-organic roots, bruised apple motifs, and discarded prosthetics echoing Gregor’s trauma.',
    },
    assets: createEmptyAssets(4),
  },
  {
    id: 'canto-2',
    numeral: 'II',
    title: 'Canto II',
    subtitle: 'The Unloving',
    location: 'J Corp Casino & Frozen Cavern',
    sinner: 'Rodion',
    sinnerDisplay: 'Rodion (Rodya)',
    sinnerId: 'rodion',
    minDepth: 500,
    palette: {
      bgTop: '#1e1620',
      bgMid: '#0c1629',
      bgBottom: '#081e30',
      primary: '#0c1629',
      secondary: '#1d4d6b',
      accent: '#38bdf8',
      highlight: '#f59e0b',
      shadow: '#040a14',
    },
    sinnerRig: {
      scale: 1.07,
      walkCadence: 0.96,
      hairColor: '#6b2c27',
      coatColor: '#252730',
      accentColor: '#d97706',
      weapon: 'battleaxe',
      posture: 'confident',
    },
    fx: {
      ambient: 'coins-snow',
      footstep: 'frost-cracks',
      vignetteOpacity: 0.58,
    },
    dossier: {
      fullTitle: 'Canto II: The Unloving',
      wingDistrict: 'District 10 (J Corp · Backstreets Casino & Branch J-03)',
      literaryOrigin: 'Crime and Punishment — Fyodor Dostoevsky',
      notes: 'Neon-gilded Wishpower parlors giving way to a glacial cavern vault where Rodion’s buried guilt lingers beneath glittering chips and ice.',
    },
    assets: createEmptyAssets(4),
  },
  {
    id: 'canto-3',
    numeral: 'III',
    title: 'Canto III',
    subtitle: 'The Unconfronting',
    location: 'Calw & N Corp Inquisition Depths',
    sinner: 'Sinclair',
    sinnerId: 'sinclair',
    minDepth: 1000,
    palette: {
      bgTop: '#141111',
      bgMid: '#3a1111',
      bgBottom: '#0e0808',
      primary: '#52525b',
      secondary: '#7f1d1d',
      accent: '#dc2626',
      highlight: '#eab308',
      shadow: '#080505',
    },
    sinnerRig: {
      scale: 0.94,
      walkCadence: 1.04,
      hairColor: '#e2c16b',
      coatColor: '#2a2628',
      accentColor: '#eab308',
      weapon: 'halberd',
      posture: 'upright',
    },
    fx: {
      ambient: 'embers-nails',
      footstep: 'ember-sparks',
      vignetteOpacity: 0.62,
    },
    dossier: {
      fullTitle: 'Canto III: The Unconfronting',
      wingDistrict: 'District 11 (K Corp · Calw & N Corp Inquisition Depths)',
      literaryOrigin: 'Demian — Hermann Hesse',
      notes: 'Burning stained-glass cathedrals and rusted iron nails cast judgment over Sinclair’s wavering Signet.',
    },
    assets: createEmptyAssets(4),
  },
  {
    id: 'canto-4',
    numeral: 'IV',
    title: 'Canto IV',
    subtitle: 'The Unchanging',
    location: 'K Corp Laboratory & Shattered Mirror Wheatfield',
    sinner: 'Yi Sang',
    sinnerId: 'yi-sang',
    minDepth: 1500,
    palette: {
      bgTop: '#11161d',
      bgMid: '#242e38',
      bgBottom: '#131d19',
      primary: '#334155',
      secondary: '#1e293b',
      accent: '#10b981',
      highlight: '#eab308',
      shadow: '#090d12',
    },
    sinnerRig: {
      scale: 1.0,
      walkCadence: 0.94,
      hairColor: '#1a1d24',
      coatColor: '#22262e',
      accentColor: '#10b981',
      weapon: 'wings-shadow',
      posture: 'calm',
    },
    fx: {
      ambient: 'glass-droplets',
      footstep: 'mirror-ripples',
      vignetteOpacity: 0.60,
    },
    dossier: {
      fullTitle: 'Canto IV: The Unchanging',
      wingDistrict: 'District 11 (K Corp · Tearful Thing Lab & League of Nine)',
      literaryOrigin: 'The Wings — Yi Sang',
      notes: 'Monochrome rain-streaked glass corridors fracture into golden ginkgo wheatfields reflecting the original Mirror technology.',
    },
    assets: createEmptyAssets(4),
  },
  {
    id: 'canto-5',
    numeral: 'V',
    title: 'Canto V',
    subtitle: 'The Evil Defining',
    location: 'The Great Lake & Pallid Whale Interior',
    sinner: 'Ishmael',
    sinnerId: 'ishmael',
    minDepth: 2100,
    palette: {
      bgTop: '#0d1026',
      bgMid: '#1e1b4b',
      bgBottom: '#0b222a',
      primary: '#e2e8f0',
      secondary: '#312e81',
      accent: '#2dd4bf',
      highlight: '#99f6e4',
      shadow: '#090b1d',
    },
    sinnerRig: {
      scale: 0.98,
      walkCadence: 1.05,
      hairColor: '#d96b27',
      coatColor: '#242e3d',
      accentColor: '#2dd4bf',
      weapon: 'harpoon-buckler',
      posture: 'braced',
    },
    fx: {
      ambient: 'seafoam-mist',
      footstep: 'biolume-splash',
      vignetteOpacity: 0.60,
    },
    dossier: {
      fullTitle: 'Canto V: The Evil Defining',
      wingDistrict: 'District 21 (U Corp · The Great Lake & Pallid Whale)',
      literaryOrigin: 'Moby-Dick — Herman Melville',
      notes: 'Bioluminescent ribs and drowned Pequod timbers line the whale’s throat where pallidification erodes identity and compass alike.',
    },
    assets: createEmptyAssets(4),
  },
  {
    id: 'canto-6',
    numeral: 'VI',
    title: 'Canto VI',
    subtitle: 'The Heartbreaking',
    location: 'Wuthering Heights Manor',
    sinner: 'Heathcliff',
    sinnerId: 'heathcliff',
    minDepth: 2700,
    palette: {
      bgTop: '#110f1a',
      bgMid: '#241838',
      bgBottom: '#0e0b14',
      primary: '#1c1924',
      secondary: '#475569',
      accent: '#7e22ce',
      highlight: '#f8fafc',
      shadow: '#09070d',
    },
    sinnerRig: {
      scale: 1.05,
      walkCadence: 1.06,
      hairColor: '#2f2320',
      coatColor: '#2c2733',
      accentColor: '#a855f7',
      weapon: 'bat-sack',
      posture: 'rugged',
    },
    fx: {
      ambient: 'rain-shards',
      footstep: 'violet-sparks',
      vignetteOpacity: 0.62,
    },
    dossier: {
      fullTitle: 'Canto VI: The Heartbreaking',
      wingDistrict: 'District 20 (T Corp · Wuthering Heights Estate)',
      literaryOrigin: 'Wuthering Heights — Emily Brontë',
      notes: 'Lightning-scarred Gothic stonework descends into cellar catacombs haunted by the Wild Hunt and fractured Every Catherine mirrors.',
    },
    assets: createEmptyAssets(4),
  },
  {
    id: 'canto-7',
    numeral: 'VII',
    title: 'Canto VII',
    subtitle: 'The Dream Ending',
    location: 'La Manchaland',
    sinner: 'Don Quixote',
    sinnerId: 'don-quixote',
    minDepth: 3300,
    palette: {
      bgTop: '#1d0936',
      bgMid: '#2e1065',
      bgBottom: '#3b0910',
      primary: '#991b1b',
      secondary: '#4c1d95',
      accent: '#fbbf24',
      highlight: '#f43f5e',
      shadow: '#14061f',
    },
    sinnerRig: {
      scale: 0.92,
      walkCadence: 1.26,
      hairColor: '#f5d469',
      coatColor: '#2b242c',
      accentColor: '#fbbf24',
      weapon: 'lance',
      posture: 'bouncy',
    },
    fx: {
      ambient: 'confetti-petals',
      footstep: 'rose-petals',
      vignetteOpacity: 0.58,
    },
    dossier: {
      fullTitle: 'Canto VII: The Dream Ending',
      wingDistrict: 'District 16 (P Corp · La Manchaland Amusement Park)',
      literaryOrigin: 'Don Quixote — Miguel de Cervantes',
      notes: 'Velvet parade tents, crimson rose thorns, and Bloodfiend attractions preserve a fading dream of heroic Fixers and Sancho’s oath.',
    },
    assets: createEmptyAssets(4),
  },
  {
    id: 'canto-8',
    numeral: 'VIII',
    title: 'Canto VIII',
    subtitle: 'The Surrendered Witnessing',
    location: 'The Hong Yuan',
    sinner: 'Hong Lu',
    sinnerId: 'hong-lu',
    minDepth: 4000,
    palette: {
      bgTop: '#14191d',
      bgMid: '#181c20',
      bgBottom: '#0c241e',
      primary: '#ef4444',
      secondary: '#1d3b33',
      accent: '#34d399',
      highlight: '#fde68a',
      shadow: '#0a0e10',
    },
    sinnerRig: {
      scale: 1.03,
      walkCadence: 0.95,
      hairColor: '#1b2029',
      coatColor: '#222b30',
      accentColor: '#34d399',
      weapon: 'jade-robe',
      posture: 'graceful',
    },
    fx: {
      ambient: 'peach-blossoms',
      footstep: 'jade-lotus-ripples',
      vignetteOpacity: 0.58,
    },
    dossier: {
      fullTitle: 'Canto VIII: The Surrendered Witnessing',
      wingDistrict: 'District 8 (H Corp · Daguanyuan / The Hong Yuan)',
      literaryOrigin: 'Dream of the Red Chamber — Cao Xueqin',
      notes: 'Ink-wash cliffs, vermilion lacquer bridges, and jade waterfalls frame the succession war where Jia Baoyu faces the Heishou Pack and Jia Qiu.',
    },
    assets: createEmptyAssets(4),
  },
  {
    id: 'canto-9',
    numeral: 'IX',
    title: 'Canto IX',
    subtitle: 'The Unsevering',
    location: 'The House of Spiders',
    sinner: 'Ryōshū',
    sinnerId: 'ryoshu',
    minDepth: 4700,
    palette: {
      bgTop: '#09090b',
      bgMid: '#180c0f',
      bgBottom: '#050507',
      primary: '#e11d48',
      secondary: '#cbd5e1',
      accent: '#e11d48',
      highlight: '#f97316',
      shadow: '#020203',
    },
    sinnerRig: {
      scale: 0.99,
      walkCadence: 1.05,
      hairColor: '#141418',
      coatColor: '#1c191c',
      accentColor: '#e11d48',
      weapon: 'odachi-cig',
      posture: 'sharp',
    },
    fx: {
      ambient: 'smoke-embers',
      footstep: 'spider-silk-pluck',
      vignetteOpacity: 0.60,
    },
    dossier: {
      fullTitle: 'Canto IX: The Unsevering',
      wingDistrict: 'Five Fingers Backdoors (LCE Raid · House of Spiders)',
      literaryOrigin: 'Hell Screen (Jigokuhen) — Ryūnosuke Akutagawa',
      notes: 'Charred estate rafters and razor-taut crimson silk suspend the five Nursefathers and the memory-erasing blade Arayashiki over darkness.',
    },
    assets: createEmptyAssets(4),
  },
  {
    id: 'canto-10',
    numeral: 'X',
    title: 'Canto X',
    subtitle: 'The Gaze Bearing',
    location: 'Grand Magasin Sisyphe',
    sinner: 'Meursault',
    sinnerId: 'meursault',
    minDepth: 5500,
    palette: {
      bgTop: '#475569',
      bgMid: '#334155',
      bgBottom: '#0f172a',
      primary: '#fef3c7',
      secondary: '#b45309',
      accent: '#fef3c7',
      highlight: '#d97706',
      shadow: '#0f172a',
    },
    sinnerRig: {
      scale: 1.08,
      walkCadence: 0.86,
      hairColor: '#1e242e',
      coatColor: '#2d3b4e',
      accentColor: '#b45309',
      weapon: 'gauntlets',
      posture: 'rigid',
    },
    fx: {
      ambient: 'sun-dust-motes',
      footstep: 'elongated-sun-shadow',
      vignetteOpacity: 0.72, // Slightly stronger in ANSWERING to tame blinding alabaster beams
    },
    dossier: {
      fullTitle: 'Canto X: The Gaze Bearing',
      wingDistrict: 'District 14 (N Corp · Sisyphe Tower / Grand Magasin Sisyphe)',
      literaryOrigin: 'The Stranger — Albert Camus',
      notes: 'A six-floor brutalist department store flooded by unforgiving sunbeams and endless escalators, producing Canned Experiences under the Rule of Symbolism.',
    },
    assets: createEmptyAssets(4),
  },
];

/**
 * Ready-to-register templates showing how Prologue, Canto XI, and Canto XII
 * plug into the registry with zero renderer changes.
 */
export const EXTENSIBLE_CANTO_TEMPLATES = Object.freeze({
  prologue: {
    id: 'prologue',
    numeral: '0',
    title: 'Prologue',
    subtitle: 'Selva Oscura',
    location: 'District 4 Forest & Mephistopheles Road',
    sinner: 'Dante',
    sinnerId: 'dante',
    minDepth: -1,
    palette: {
      bgTop: '#161314',
      bgMid: '#241a18',
      bgBottom: '#0e0b0b',
      primary: '#3f2e28',
      secondary: '#52525b',
      accent: '#dc2626',
      highlight: '#f59e0b',
      shadow: '#090707',
    },
    sinnerRig: {
      scale: 1.0,
      walkCadence: 1.0,
      hairColor: '#b91c1c',
      coatColor: '#262121',
      accentColor: '#f59e0b',
      weapon: 'clock',
      posture: 'calm',
    },
    fx: {
      ambient: 'ash-spores',
      footstep: 'ember-sparks',
      vignetteOpacity: 0.62,
    },
    dossier: {
      fullTitle: 'Prologue: Selva Oscura',
      wingDistrict: 'District 4 Outskirts Forest',
      literaryOrigin: 'The Divine Comedy — Dante Alighieri',
      notes: 'Where the newly clock-headed Executive Manager first bound the twelve Sinners to Mephistopheles.',
    },
    assets: createEmptyAssets(4),
  },
  canto11: {
    id: 'canto-11',
    numeral: 'XI',
    title: 'Canto XI',
    subtitle: 'The Odyssey (Template)',
    location: 'Uncharted War Sector',
    sinner: 'Outis',
    sinnerId: 'outis',
    minDepth: 6200,
    palette: {
      bgTop: '#171915',
      bgMid: '#2d3328',
      bgBottom: '#0f110e',
      primary: '#4b5543',
      secondary: '#854d0e',
      accent: '#eab308',
      highlight: '#d6d3d1',
      shadow: '#0a0b09',
    },
    sinnerRig: {
      scale: 1.0,
      walkCadence: 1.0,
      hairColor: '#3f2e26',
      coatColor: '#333b2e',
      accentColor: '#eab308',
      weapon: 'blade',
      posture: 'upright',
    },
    fx: {
      ambient: 'ash-spores',
      footstep: 'mud-ripples',
      vignetteOpacity: 0.62,
    },
    dossier: {
      fullTitle: 'Canto XI: Outis (Future Template)',
      wingDistrict: 'Unclassified Smoke War Sector',
      literaryOrigin: 'The Odyssey — Homer',
      notes: 'Extensible slot prepared for Outis’s homecoming reception and Sisyphe sprite rig.',
    },
    assets: createEmptyAssets(4),
  },
  canto12: {
    id: 'canto-12',
    numeral: 'XII',
    title: 'Canto XII',
    subtitle: 'Gesellschaft (Template)',
    location: 'Mephistopheles Core Atrium',
    sinner: 'Faust',
    sinnerId: 'faust',
    minDepth: 6800,
    palette: {
      bgTop: '#12151c',
      bgMid: '#202634',
      bgBottom: '#0b0d12',
      primary: '#cbd5e1',
      secondary: '#475569',
      accent: '#38bdf8',
      highlight: '#f1f5f9',
      shadow: '#08090d',
    },
    sinnerRig: {
      scale: 1.02,
      walkCadence: 0.96,
      hairColor: '#e2e8f0',
      coatColor: '#232730',
      accentColor: '#94a3b8',
      weapon: 'zweihander',
      posture: 'calm',
    },
    fx: {
      ambient: 'sun-dust-motes',
      footstep: 'mirror-ripples',
      vignetteOpacity: 0.62,
    },
    dossier: {
      fullTitle: 'Canto XII: Faust (Future Template)',
      wingDistrict: 'Limbus Company Bus Engine Core',
      literaryOrigin: 'Faust — Johann Wolfgang von Goethe',
      notes: 'Extensible slot prepared for Faust and the Gesellschaft network.',
    },
    assets: createEmptyAssets(4),
  },
});

const REQUIRED_ASSET_KEYS = [
  'farBackgroundUrl',
  'midTileUrl',
  'foregroundUrl',
  'sinnerIdleUrl',
  'sinnerWalkSpritesheetUrl',
  'walkFrameCount',
];

/**
 * Validate a Canto theme definition before registration.
 * @param {object} theme
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateCantoTheme(theme) {
  const errors = [];
  if (!theme || typeof theme !== 'object') {
    return { valid: false, errors: ['Theme must be an object'] };
  }
  for (const field of ['id', 'numeral', 'title', 'location', 'sinner']) {
    if (!theme[field] || typeof theme[field] !== 'string') {
      errors.push(`Missing string field: ${field}`);
    }
  }
  if (typeof theme.minDepth !== 'number' || !Number.isFinite(theme.minDepth)) {
    errors.push('minDepth must be a finite number');
  }
  if (!theme.palette || typeof theme.palette !== 'object' || !theme.palette.accent) {
    errors.push('palette with accent color is required');
  }
  if (!theme.assets || typeof theme.assets !== 'object') {
    errors.push('assets override object is required');
  } else {
    for (const key of REQUIRED_ASSET_KEYS) {
      if (!(key in theme.assets)) {
        errors.push(`assets.${key} slot is missing`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Register a new Canto theme into CANTO_THEMES (or replace matching id) while preserving minDepth order.
 * @param {object} theme
 * @returns {object} registered theme
 */
export function registerCantoTheme(theme) {
  const check = validateCantoTheme(theme);
  if (!check.valid) {
    throw new Error(`Invalid Canto theme "${theme?.id}": ${check.errors.join('; ')}`);
  }
  const existingIdx = CANTO_THEMES.findIndex((c) => c.id === theme.id);
  if (existingIdx >= 0) {
    CANTO_THEMES[existingIdx] = theme;
  } else {
    CANTO_THEMES.push(theme);
  }
  CANTO_THEMES.sort((a, b) => a.minDepth - b.minDepth);
  return theme;
}

/**
 * Look up a Canto theme by its id.
 * @param {string} cantoId
 */
export function getCantoById(cantoId) {
  return CANTO_THEMES.find((c) => c.id === cantoId) || null;
}

/**
 * Return the highest-milestone Canto whose minDepth <= depthMeters.
 * @param {number} depthMeters
 */
export function getCantoForDepth(depthMeters = 0) {
  const depth = Number.isFinite(depthMeters) ? depthMeters : 0;
  let chosen = CANTO_THEMES[0];
  for (const canto of CANTO_THEMES) {
    if (depth >= canto.minDepth && canto.minDepth >= chosen.minDepth) {
      chosen = canto;
    }
  }
  return chosen;
}

/**
 * Resolve active Canto respecting manual lock vs. automatic depth progression.
 * @param {{ depthMeters?: number, lockedCantoId?: string }} params
 */
export function resolveActiveCanto({ depthMeters = 0, lockedCantoId = 'auto' } = {}) {
  if (lockedCantoId && lockedCantoId !== 'auto') {
    const locked = getCantoById(lockedCantoId);
    if (locked) return locked;
  }
  return getCantoForDepth(depthMeters);
}
