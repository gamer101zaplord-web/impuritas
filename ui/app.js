/**
 * IMPURITAS — Main browser controller wiring:
 * - 4-Category Archive Selector (ProjectMoon, Lobotomy Corporation, Library of Ruina, Limbus Company)
 * - 7-Rank Threat Calibration Scale flanking the walking Sinner (I Canard -> VII Impuritas)
 * - 5-plane CantoStage renderer + GMS 2D Sinner walk sprites + 1:2.3 painted fallback
 * - RuinaAudioEngine (procedural Web Audio SFX + ascending threat gate chimes + per-Canto footsteps)
 * - RuinaVfxManager (quill motes, 500ms Brass Action Die, Golden Slash, Seed of Light, STAGGER)
 * - Lenient lower-tier autocorrection with Enter-again suggestion confirmation & strict zero-hint/zero-spoiler UI
 */

import {
  TIERS,
  TIER_LIST,
  MAX_PROMPTS_PER_RUN,
  SECONDS_PER_PROMPT,
  getRunClassification,
  buildShareText,
} from '../engine/scoring.js';
import { evaluateInput } from '../engine/matcher.js';
import {
  getLocalDateKey,
  getReceptionNumber,
  getDailyPrompts,
  getPracticePrompts,
  resolveTier,
  buildPostAnswerPayload,
  buildTurnSummaryRecord,
  buildRunSummary,
  loadDailyRecord,
  saveDailyRecord,
  isDailyLocked,
  claimDailyReception,
  loadStats,
  recordRunStats,
  updateCategoryBestStats,
} from '../engine/game.js';
import { getDiveDurationMs } from '../engine/diveMath.js';
import {
  animateCounter,
  loadMotionReduced,
  saveMotionReduced,
  applyMotionDataset,
} from '../engine/motion.js';
import { CATEGORIES, DEFAULT_CATEGORY_ID, getCategoryById } from '../data/categories.js';
import { CANTO_THEMES } from '../data/cantos.js';
import { CantoStage } from './cantoStage.js';
import { RuinaAudioEngine } from '../engine/ruinaAudio.js';
import { RuinaVfxManager } from './ruinaVfx.js';
import { RuinaPresence } from './ruinaPresence.js';

const STORAGE_KEY_CANTO_LOCK = 'impuritas_canto_lock_v1';
const STORAGE_KEY_CATEGORY = 'impuritas_category_v1';

const state = {
  mode: 'daily',
  categoryId: DEFAULT_CATEGORY_ID,
  dateKey: getLocalDateKey(),
  receptionNumber: getReceptionNumber(),
  prompts: [],
  currentIndex: 0,
  results: [],
  totalPoints: 0,
  totalDepth: 0,
  lastDisplayedPoints: 0,
  lastDisplayedDepth: 0,
  timerRemaining: SECONDS_PER_PROMPT,
  timerHandle: null,
  timerRafHandle: null,
  phase: 'HOME', // HOME | ANSWERING | ROLLING | DIVING | REVEAL | RESULTS
  lockedCantoId: 'auto',
  meursaultPast: false,
  reducedMotion: false,
  gamemodeOpen: false,
  promptStaggerCount: 0,
  runGeneration: 0,
  pendingDiveReveal: null,
  activeDieTimer: null,
  curtainTimer: null,
  pendingSuggestion: null,
  pendingSuggestionRaw: '',
};

const $ = (id) => document.getElementById(id);

const els = {
  appShell: document.querySelector('.app-shell'),
  cantoStage: $('canto-stage'),
  vfxLayer: $('ruina-vfx-layer'),
  headerCategoryBadge: $('header-category-badge'),
  categoryTabs: $('category-tabs'),
  homeCategoryEyebrow: $('home-category-eyebrow'),
  heroCard: document.querySelector('.hero-card'),
  promptCard: document.querySelector('.prompt-card'),
  cantoTitle: $('canto-title'),
  cantoMeta: $('canto-meta'),
  cantoSelect: $('canto-select'),
  btnCantoDossier: $('btn-canto-dossier'),
  cantoDossierDrawer: $('canto-dossier-drawer'),
  dossierFullTitle: $('dossier-full-title'),
  dossierWing: $('dossier-wing'),
  dossierOrigin: $('dossier-origin'),
  dossierNotes: $('dossier-notes'),
  btnMeursaultVariant: $('btn-meursault-variant'),
  btnMotionToggle: $('btn-motion-toggle'),
  btnAudioToggle: $('btn-audio-toggle'),
  audioIconOn: $('audio-icon-on'),
  audioIconOff: $('audio-icon-off'),
  diveHud: $('dive-hud'),
  diveHudText: $('dive-hud-text'),
  diveHudDepth: $('dive-hud-depth'),
  btnSkipDive: $('btn-skip-dive'),
  receptionCurtain: $('reception-curtain'),
  stageMain: document.querySelector('.stage'),

  viewHome: $('view-home'),
  viewGame: $('view-game'),
  viewResults: $('view-results'),
  receptionBadge: $('reception-badge'),
  homeStats: $('home-stats'),

  btnHome: $('btn-home'),
  btnRanks: $('btn-ranks'),
  btnBriefing: $('btn-briefing'),
  btnGamemode: $('btn-gamemode'),
  gamemodePanel: $('gamemode-panel'),
  btnStartDaily: $('btn-start-daily'),
  btnStartPractice: $('btn-start-practice'),

  progressPips: $('progress-pips'),
  hudDepth: $('hud-depth'),
  hudPoints: $('hud-points'),
  timerFill: $('timer-fill'),
  promptIndex: $('prompt-index'),
  promptCategory: $('prompt-category'),
  promptTimerText: $('prompt-timer-text'),
  promptTitle: $('prompt-title'),
  promptGames: $('prompt-games'),

  answerForm: $('answer-form'),
  answerInput: $('answer-input'),
  btnSubmit: $('btn-submit'),
  feedbackBox: $('feedback-box'),
  answeringFooter: $('answering-footer'),
  btnPass: $('btn-pass'),

  revealPanel: $('reveal-panel'),
  revealStamp: $('reveal-stamp'),
  revealTierBadge: $('reveal-tier-badge'),
  revealAnswerName: $('reveal-answer-name'),
  revealPoints: $('reveal-points'),
  revealDepth: $('reveal-depth'),
  revealSourceBadge: $('reveal-source-badge'),
  revealLoreEntry: $('reveal-lore-entry'),
  btnNext: $('btn-next'),

  resultsEyebrow: $('results-eyebrow'),
  resultsRank: $('results-rank'),
  resultsEpithet: $('results-epithet'),
  resultsPoints: $('results-points'),
  resultsDepth: $('results-depth'),
  resultsList: $('results-list'),
  btnShare: $('btn-share'),
  btnPlayAgain: $('btn-play-again'),
  shareStatus: $('share-status'),

  modalRanks: $('modal-ranks'),
  ranksList: $('ranks-list'),
  modalBriefing: $('modal-briefing'),
};

const audioEngine = new RuinaAudioEngine();
const vfx = new RuinaVfxManager(els.vfxLayer);
const presence = new RuinaPresence();
let cantoStage = null;

function formatDateLabel(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getTierSealClass(tier) {
  return `seal-chip seal-${tier ? tier.tone : 'miss'}`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function loadLockedCanto() {
  try {
    return window.localStorage.getItem(STORAGE_KEY_CANTO_LOCK) || 'auto';
  } catch {
    return 'auto';
  }
}

function saveLockedCanto(val) {
  try {
    window.localStorage.setItem(STORAGE_KEY_CANTO_LOCK, val);
  } catch {
    // ignore
  }
}

function loadSavedCategory() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY_CATEGORY);
    return getCategoryById(saved || DEFAULT_CATEGORY_ID).id;
  } catch {
    return DEFAULT_CATEGORY_ID;
  }
}

function saveSelectedCategory(catId) {
  try {
    window.localStorage.setItem(STORAGE_KEY_CATEGORY, catId);
  } catch {
    // ignore
  }
}

function updateMotionUi() {
  applyMotionDataset(state.reducedMotion);
  if (els.btnMotionToggle) {
    els.btnMotionToggle.textContent = state.reducedMotion ? 'Motion: Reduced' : 'Motion: Full';
    els.btnMotionToggle.setAttribute('aria-pressed', String(state.reducedMotion));
  }
  if (cantoStage) {
    cantoStage.setReducedMotion(state.reducedMotion);
  }
}

function triggerCategoryVeilAndCrestMorph() {
  const card = state.phase === 'HOME' ? els.heroCard : els.promptCard;
  if (card) {
    card.classList.remove('is-veil-sweeping');
    void card.offsetWidth;
    card.classList.add('is-veil-sweeping');
    setTimeout(() => card.classList.remove('is-veil-sweeping'), 500);
  }
  if (els.appShell) {
    els.appShell.classList.remove('is-crest-morphing');
    void els.appShell.offsetWidth;
    els.appShell.classList.add('is-crest-morphing');
    setTimeout(() => els.appShell.classList.remove('is-crest-morphing'), 480);
  }
  audioEngine.playPageVeil();
}

function updateCategoryTabGlider() {
  if (!els.categoryTabs) return;
  const glider = els.categoryTabs.querySelector('.category-tab-glider');
  const activeBtn = els.categoryTabs.querySelector('.category-tab.is-active');
  if (!glider || !activeBtn) return;

  const left = activeBtn.offsetLeft;
  const top = activeBtn.offsetTop;
  const w = activeBtn.offsetWidth;
  const h = activeBtn.offsetHeight;
  if (w === 0 || h === 0) return;

  glider.style.width = `${w}px`;
  glider.style.height = `${h}px`;
  glider.style.transform = `translate3d(${left}px, ${top}px, 0)`;
  glider.style.opacity = '1';
}

function updateCategoryVisuals({ animateSwitch = false } = {}) {
  const cat = getCategoryById(state.categoryId);
  if (els.appShell) els.appShell.dataset.category = cat.id;
  if (els.headerCategoryBadge) {
    els.headerCategoryBadge.textContent = `${cat.roman} · ${cat.shortLabel}`;
  }
  if (els.homeCategoryEyebrow) {
    els.homeCategoryEyebrow.textContent = `${cat.roman} · ${cat.label} — ${cat.subtitle}`;
  }
  if (cantoStage) cantoStage.setActiveCategory(cat.id);
  renderCategoryTabs();
  if (animateSwitch) triggerCategoryVeilAndCrestMorph();
}

function renderCategoryTabs() {
  if (!els.categoryTabs) return;
  const isLocked =
    state.phase === 'ANSWERING' ||
    state.phase === 'ROLLING' ||
    state.phase === 'DIVING' ||
    state.phase === 'REVEAL';

  els.categoryTabs.classList.toggle('is-locked', isLocked);

  // Preserve glider element across re-renders so CSS transform glides smoothly!
  let glider = els.categoryTabs.querySelector('.category-tab-glider');
  if (!glider) {
    glider = document.createElement('span');
    glider.className = 'category-tab-glider';
    glider.setAttribute('aria-hidden', 'true');
  }

  // Remove old tab buttons only (leaving glider attached)
  els.categoryTabs.querySelectorAll('.category-tab').forEach((n) => n.remove());
  if (!glider.parentNode) els.categoryTabs.appendChild(glider);

  for (const cat of CATEGORIES) {
    const stats = loadStats(cat.id);
    const active = cat.id === state.categoryId;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.role = 'tab';
    btn.className = `category-tab${active ? ' is-active' : ''}`;
    btn.setAttribute('aria-selected', String(active));
    btn.dataset.categoryId = cat.id;
    btn.disabled = isLocked && !active;

    const bestText =
      stats.plays > 0
        ? `Best: ${stats.bestPoints} pts · ${stats.bestDepth.toLocaleString()}m`
        : 'Unexplored Archive';

    btn.innerHTML = `
      <span class="category-tab-top">
        <span class="category-tab-roman">${escapeHtml(cat.roman)}</span>
        ${cat.svgIcon}
      </span>
      <span class="category-tab-label">${escapeHtml(cat.shortLabel)}</span>
      <span class="category-tab-best">${escapeHtml(bestText)}</span>
    `;

    btn.addEventListener('click', () => {
      if (isLocked || cat.id === state.categoryId) return;
      audioEngine.playClick();
      state.categoryId = cat.id;
      saveSelectedCategory(cat.id);
      updateCategoryVisuals({ animateSwitch: true });
      if (state.phase === 'RESULTS') {
        state.phase = 'HOME';
        showView('HOME');
      }
      renderHomeStats();
    });

    els.categoryTabs.appendChild(btn);
  }

  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => updateCategoryTabGlider());
  } else {
    updateCategoryTabGlider();
  }
}

function updateAudioIcon() {
  const muted = audioEngine.isMuted();
  els.audioIconOn.classList.toggle('hidden', muted);
  els.audioIconOff.classList.toggle('hidden', !muted);
  els.btnAudioToggle.title = muted ? 'Unmute Sound Effects' : 'Mute Sound Effects';
}

function populateCantoSelect() {
  const frag = document.createDocumentFragment();
  const autoOpt = document.createElement('option');
  autoOpt.value = 'auto';
  autoOpt.textContent = 'Auto (by depth)';
  frag.appendChild(autoOpt);

  for (const c of CANTO_THEMES) {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = `${c.title}: ${c.sinner} (${c.minDepth.toLocaleString()}m)`;
    frag.appendChild(opt);
  }
  els.cantoSelect.innerHTML = '';
  els.cantoSelect.appendChild(frag);
  els.cantoSelect.value = state.lockedCantoId;
}

function updateCantoHud(canto) {
  if (!canto) return;
  const label = canto.sinnerDisplay || canto.sinner;
  els.cantoTitle.textContent = canto.title;
  els.cantoMeta.textContent = `${label} · ${canto.location}`;

  const isCanto10 = canto.id === 'canto-10';
  els.btnMeursaultVariant.classList.toggle('hidden', !isCanto10);
  els.btnMeursaultVariant.textContent = `Outfit: ${state.meursaultPast ? 'Past' : 'LCB'}`;

  const d = canto.dossier || {};
  els.dossierFullTitle.textContent = d.fullTitle || `${canto.title}: ${canto.subtitle || ''}`;
  els.dossierWing.textContent = d.wingDistrict || canto.location;
  els.dossierOrigin.textContent = d.literaryOrigin || 'Project Moon Archive';
  els.dossierNotes.textContent = d.notes || 'Registered Canto stage inside the descending Library.';
}

function populateRanksModal() {
  els.ranksList.innerHTML = '';
  for (const tier of TIER_LIST) {
    const li = document.createElement('li');
    li.className = 'rank-item';
    li.innerHTML = `
      <div>
        <span class="${getTierSealClass(tier)}">${escapeHtml(tier.fullRankLabel)}</span>
        <div class="rank-desc" style="margin-top:4px">${escapeHtml(tier.sublabel)}</div>
      </div>
      <div class="rank-pts">${tier.points} pts · ${tier.depth}m</div>
    `;
    els.ranksList.appendChild(li);
  }
}

function showView(viewKey, immediate = false) {
  els.appShell?.classList.remove('is-diving');
  presence.transitionViews(
    { HOME: els.viewHome, GAME: els.viewGame, RESULTS: els.viewResults },
    viewKey,
    { durationMs: 340, reduced: state.reducedMotion, immediate }
  );
}

function setGamemodeOpen(open, immediate = false) {
  state.gamemodeOpen = Boolean(open);
  if (els.gamemodePanel) {
    presence.setDrawerPresence(els.gamemodePanel, state.gamemodeOpen, {
      durationMs: 360,
      reduced: state.reducedMotion,
      immediate,
    });
  }
  if (els.btnGamemode) {
    els.btnGamemode.setAttribute('aria-expanded', String(state.gamemodeOpen));
  }
  if (state.gamemodeOpen) {
    setTimeout(() => updateCategoryTabGlider(), 40);
  }
}

function getActiveSinnerId() {
  return cantoStage?.getActiveCanto()?.sinnerId || 'gregor';
}

function syncDailyProgressToStorage(status = 'in_progress') {
  if (state.mode !== 'daily') return null;
  const cat = getCategoryById(state.categoryId);
  const fullResults = state.prompts.map((prompt, idx) =>
    state.results[idx] ||
    buildTurnSummaryRecord({
      prompt,
      submittedText: '',
      answerEntry: null,
      reason: 'forfeit',
    })
  );
  const partialSummary = buildRunSummary({
    mode: 'daily',
    categoryId: cat.id,
    categoryLabel: cat.label,
    dateKey: state.dateKey,
    receptionNumber: state.receptionNumber,
    dateLabel: formatDateLabel(state.dateKey),
    results: fullResults,
    totalPoints: state.totalPoints,
    totalDepth: state.totalDepth,
  });
  saveDailyRecord(partialSummary, { status });
  updateCategoryBestStats({
    categoryId: cat.id,
    totalPoints: state.totalPoints,
    totalDepth: state.totalDepth,
  });
  return partialSummary;
}

function renderHomeStats() {
  const cat = getCategoryById(state.categoryId);
  const stats = loadStats(state.categoryId);
  const dailyLocked = isDailyLocked(state.dateKey);
  const dailyRecord = dailyLocked ? loadDailyRecord(state.dateKey) : null;
  els.receptionBadge.textContent = `RECEPTION #${state.receptionNumber}`;

  if (dailyLocked) {
    els.btnStartDaily.disabled = true;
    els.btnStartDaily.setAttribute('aria-disabled', 'true');
    els.btnStartDaily.classList.add('is-sealed');
    els.btnStartDaily.textContent = '❖ Today’s Reception Completed ❖';
  } else {
    els.btnStartDaily.disabled = false;
    els.btnStartDaily.removeAttribute('aria-disabled');
    els.btnStartDaily.classList.remove('is-sealed');
    els.btnStartDaily.textContent = '❖ Today’s Reception ❖';
  }

  if (stats.plays > 0 || dailyLocked) {
    els.homeStats.classList.remove('hidden');
    els.homeStats.innerHTML = '';
    const textSpan = document.createElement('span');
    textSpan.textContent =
      stats.plays > 0
        ? `${cat.label} — Receptions: ${stats.plays} · Best: ${stats.bestPoints} pts (${stats.bestDepth.toLocaleString()}m) · Daily streak: ${stats.streak}`
        : `Today’s Reception (#${state.receptionNumber}) is already sealed.`;
    els.homeStats.appendChild(textSpan);

    if (dailyRecord) {
      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.id = 'btn-view-daily';
      viewBtn.className = 'link-btn home-daily-link';
      viewBtn.textContent = 'View Sealed Daily Dossier';
      viewBtn.addEventListener('click', () => {
        audioEngine.playClick();
        showSavedResults(dailyRecord);
      });
      els.homeStats.appendChild(viewBtn);
    }
  } else {
    els.homeStats.classList.add('hidden');
    els.homeStats.innerHTML = '';
  }
  renderCategoryTabs();
}

function stopTimer() {
  if (state.timerHandle !== null) {
    clearInterval(state.timerHandle);
    state.timerHandle = null;
  }
  if (state.timerRafHandle !== null) {
    cancelAnimationFrame(state.timerRafHandle);
    state.timerRafHandle = null;
  }
}

function clearPendingRoll() {
  if (state.activeDieTimer) {
    clearTimeout(state.activeDieTimer);
    state.activeDieTimer = null;
  }
  if (state.curtainTimer) {
    clearTimeout(state.curtainTimer);
    state.curtainTimer = null;
  }
}

function clearPendingSuggestion() {
  state.pendingSuggestion = null;
  state.pendingSuggestionRaw = '';
}

function startTimer() {
  stopTimer();
  state.timerRemaining = SECONDS_PER_PROMPT;
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let lastSecLabel = SECONDS_PER_PROMPT;
  updateTimerUi(true);

  const tick = (now) => {
    const elapsed = (now - startedAt) / 1000;
    state.timerRemaining = Math.max(0, SECONDS_PER_PROMPT - elapsed);
    const ratio = state.timerRemaining / SECONDS_PER_PROMPT;
    els.timerFill.style.setProperty('--timer-progress', ratio.toFixed(4));

    const low = state.timerRemaining <= 7;
    els.timerFill.classList.toggle('is-low', low);
    els.promptTimerText.classList.toggle('is-low', low);

    const ceilSec = Math.ceil(state.timerRemaining);
    if (ceilSec !== lastSecLabel) {
      lastSecLabel = ceilSec;
      els.promptTimerText.textContent = `${ceilSec}s`;
    }

    if (state.timerRemaining <= 0) {
      stopTimer();
      lockPromptResult(null, 'timeout', '');
      return;
    }
    state.timerRafHandle = requestAnimationFrame(tick);
  };

  state.timerRafHandle = requestAnimationFrame(tick);
}

function updateTimerUi(forceText = false) {
  const ratio = state.timerRemaining / SECONDS_PER_PROMPT;
  els.timerFill.style.setProperty('--timer-progress', ratio.toFixed(4));
  const low = state.timerRemaining <= 7;
  els.timerFill.classList.toggle('is-low', low);
  els.promptTimerText.classList.toggle('is-low', low);
  if (forceText) {
    els.promptTimerText.textContent = `${Math.ceil(state.timerRemaining)}s`;
  }
}

function renderProgressPips(cascade = false) {
  els.progressPips.innerHTML = '';
  els.progressPips.classList.toggle('is-cascading', cascade);
  for (let i = 0; i < state.prompts.length; i++) {
    const slot = document.createElement('span');
    slot.className = 'emotion-slot';
    slot.style.setProperty('--slot-idx', String(i));
    const res = state.results[i];
    if (res) {
      if (res.tier.id === 'IMPURITAS' || res.tier.id === 'STAR') {
        slot.classList.add('is-impuritas');
      } else if (res.tier.id === 'PLAGUE' || res.tier.id === 'NIGHTMARE') {
        slot.classList.add('is-positive');
      } else if (res.tier.id === 'LEGEND') {
        slot.classList.add('is-legend');
      } else if (res.tier.id === 'CANARD' || res.tier.id === 'MYTH') {
        slot.classList.add('is-bronze');
      } else {
        slot.classList.add('is-negative');
      }
      slot.title = `Prompt ${i + 1}: ${res.tier.fullRankLabel || res.tier.label} (${res.tier.points} pts)`;
    } else if (i === state.currentIndex) {
      slot.classList.add('is-current');
    }
    els.progressPips.appendChild(slot);
  }
}

function resetStageToIdle() {
  els.appShell?.classList.remove('is-diving');
  els.stageMain.classList.remove('is-diving');
  els.diveHud.classList.add('hidden');
  els.receptionCurtain?.classList.add('hidden');
  els.answerForm?.classList.remove('is-morphing-to-die');
  state.pendingDiveReveal = null;
  if (cantoStage) cantoStage.skipActiveDive();
}

function startRun(mode) {
  stopTimer();
  clearPendingRoll();
  clearPendingSuggestion();
  resetStageToIdle();

  state.dateKey = getLocalDateKey();
  state.receptionNumber = getReceptionNumber();

  if (mode === 'daily') {
    if (isDailyLocked(state.dateKey)) {
      renderHomeStats();
      return;
    }
    const cat = getCategoryById(state.categoryId);
    state.prompts = getDailyPrompts(state.dateKey, MAX_PROMPTS_PER_RUN, cat.id);
    const claim = claimDailyReception({
      dateKey: state.dateKey,
      receptionNumber: state.receptionNumber,
      dateLabel: formatDateLabel(state.dateKey),
      categoryId: cat.id,
      categoryLabel: cat.label,
      prompts: state.prompts,
    });
    if (!claim.claimed) {
      renderHomeStats();
      return;
    }
    recordRunStats({
      mode: 'daily',
      categoryId: cat.id,
      dateKey: state.dateKey,
      totalPoints: 0,
      totalDepth: 0,
    });
  } else {
    state.prompts = getPracticePrompts(MAX_PROMPTS_PER_RUN, state.categoryId);
  }

  state.runGeneration += 1;
  state.mode = mode;
  state.currentIndex = 0;
  state.results = [];
  state.totalPoints = 0;
  state.totalDepth = 0;
  state.lastDisplayedPoints = 0;
  state.lastDisplayedDepth = 0;
  setGamemodeOpen(false);
  renderHomeStats();

  if (cantoStage) cantoStage.setDepth(0);
  showView('GAME');
  loadCurrentPrompt({ cascadeSlots: true });
}

function loadCurrentPrompt({ cascadeSlots = false } = {}) {
  const prompt = state.prompts[state.currentIndex];
  if (!prompt) {
    finishRun();
    return;
  }

  state.phase = 'ANSWERING';
  state.promptStaggerCount = 0;
  clearPendingSuggestion();
  renderCategoryTabs();

  els.appShell?.classList.remove('is-diving');
  els.stageMain.classList.remove('is-diving');
  els.diveHud.classList.add('hidden');
  els.hudDepth.textContent = `${state.totalDepth.toLocaleString()}m`;
  els.hudPoints.textContent = String(state.totalPoints);
  renderProgressPips(cascadeSlots);

  els.promptIndex.textContent = `Invitation ${state.currentIndex + 1} / ${state.prompts.length}`;
  els.promptCategory.textContent = prompt.category;
  els.promptTitle.textContent = prompt.prompt;
  els.promptGames.textContent = prompt.games.join(' · ');

  els.answerInput.value = '';
  els.answerInput.disabled = false;
  els.btnSubmit.disabled = false;
  els.answerForm.classList.remove('hidden', 'is-morphing-to-die');
  els.answeringFooter.classList.remove('hidden');
  els.feedbackBox.classList.add('hidden');
  els.feedbackBox.innerHTML = '';
  presence.setDrawerPresence(els.revealPanel, false, { immediate: true });
  els.revealStamp.classList.add('hidden');

  // Phase D: Turned parchment next invitation reveal (600ms)
  if (els.promptCard) {
    els.promptCard.classList.remove('is-dealing-page');
    void els.promptCard.offsetWidth;
    els.promptCard.classList.add('is-dealing-page');
    if (state.currentIndex > 0) audioEngine.playPageVeil();
  }

  setTimeout(() => els.answerInput.focus(), 60);
  startTimer();
}

function showFeedback(message, suggestion = null, isError = false) {
  els.feedbackBox.classList.remove('hidden');
  els.feedbackBox.classList.toggle('is-error', isError);
  els.feedbackBox.innerHTML = '';

  const span = document.createElement('span');
  span.textContent = message;
  els.feedbackBox.appendChild(span);

  if (suggestion) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'suggestion-btn';
    btn.textContent = `Use “${suggestion.name}”`;
    btn.addEventListener('click', () => {
      audioEngine.playClick();
      lockPromptResult(suggestion, 'exact', suggestion.name);
    });
    els.feedbackBox.appendChild(btn);
  }
}

function revealResultCard(payload) {
  state.phase = 'REVEAL';
  state.pendingDiveReveal = null;

  els.appShell?.classList.remove('is-diving');
  els.stageMain.classList.remove('is-diving');
  els.diveHud.classList.add('hidden');
  animateCounter(els.hudDepth, state.lastDisplayedDepth, state.totalDepth, {
    durationMs: 750,
    formatter: (n) => `${Math.round(n).toLocaleString()}m`,
    reduced: state.reducedMotion,
  });
  animateCounter(els.hudPoints, state.lastDisplayedPoints, state.totalPoints, {
    durationMs: 750,
    formatter: (n) => String(Math.round(n)),
    reduced: state.reducedMotion,
  });
  state.lastDisplayedPoints = state.totalPoints;
  state.lastDisplayedDepth = state.totalDepth;
  renderProgressPips();

  presence.setDrawerPresence(els.revealPanel, true, {
    durationMs: 550,
    reduced: state.reducedMotion,
  });
  els.revealTierBadge.className = `${getTierSealClass(payload.tier)} is-sheen-wiping`;
  els.revealTierBadge.textContent = payload.badgeText;

  const isDeepCut = payload.tier.id === 'STAR' || payload.tier.id === 'IMPURITAS';
  els.revealStamp.classList.toggle('hidden', !isDeepCut);
  if (isDeepCut) {
    els.revealStamp.textContent =
      payload.tier.id === 'IMPURITAS' ? 'ARCHIVE SEALED // IMPURITAS' : 'STAR OF THE CITY // DEEP CUT';
  }

  if (payload.points > 0) {
    els.revealAnswerName.textContent = payload.displayGuess;
    animateCounter(els.revealPoints, 0, payload.points, {
      durationMs: 750,
      formatter: (n) => `+${Math.round(n)} pts`,
      reduced: state.reducedMotion,
    });
    animateCounter(els.revealDepth, 0, payload.depth, {
      durationMs: 750,
      formatter: (n) => `+${Math.round(n)}m descent`,
      reduced: state.reducedMotion,
    });
  } else {
    els.revealTierBadge.textContent = 'STAGGERED // CITATION REJECTED';
    els.revealAnswerName.textContent = 'STAGGERED // CITATION REJECTED';
    els.revealPoints.textContent = '0 pts';
    els.revealDepth.textContent = '0m';
  }

  els.revealSourceBadge.textContent = payload.source;
  els.revealLoreEntry.textContent = payload.appraisal;

  els.btnNext.textContent =
    state.currentIndex + 1 >= state.prompts.length ? '❖ Open Dossier ❖' : '❖ Turn the Page ❖';
  setTimeout(() => els.btnNext.focus(), 60);
}

function lockPromptResult(answerEntry, reason, submittedText = '', autocorrected = false) {
  if (state.phase !== 'ANSWERING') return;
  stopTimer();
  clearPendingSuggestion();

  const gen = state.runGeneration;
  const prevDepth = state.totalDepth;
  const prompt = state.prompts[state.currentIndex];
  const tier = answerEntry ? resolveTier(answerEntry.tier) : TIERS.MISS;
  const slotIdx = state.currentIndex;

  const summaryRecord = buildTurnSummaryRecord({
    prompt,
    submittedText,
    answerEntry,
    reason,
  });
  const payload = buildPostAnswerPayload({
    prompt,
    submittedText,
    answerEntry,
    reason,
    autocorrected,
  });

  state.results.push(summaryRecord);
  state.totalPoints += tier.points;
  state.totalDepth += tier.depth;
  if (state.mode === 'daily') {
    syncDailyProgressToStorage('in_progress');
  }

  els.answerInput.disabled = true;
  els.btnSubmit.disabled = true;
  els.answeringFooter.classList.add('hidden');
  els.feedbackBox.classList.add('hidden');

  if (!answerEntry || tier.points === 0) {
    els.answerForm.classList.add('hidden');
    audioEngine.playBadAnswer({ level: 3, sinnerId: getActiveSinnerId() });
    vfx.playStaggerImpact(3);
    if (cantoStage) cantoStage.triggerStagger(380);
    revealResultCard(payload);
    return;
  }

  // Choreographed Input -> Brass Action Die inward collapse morph (420ms)
  state.phase = 'ROLLING';
  els.answerForm.classList.add('is-morphing-to-die');
  setTimeout(() => {
    if (state.runGeneration === gen && state.phase !== 'ANSWERING') {
      els.answerForm.classList.add('hidden');
      els.answerForm.classList.remove('is-morphing-to-die');
    }
  }, state.reducedMotion ? 120 : 420);

  audioEngine.playDiceRoll();
  vfx.playDiceRollOverlay(tier.points, tier.tone, () => {
    if (state.runGeneration !== gen) return;

    const isDeep = tier.points >= 75;
    const isGood = tier.points >= 30 && tier.points < 75;

    if (isDeep) {
      audioEngine.playDeepCutAnswer();
      vfx.playDeepCutImpact(slotIdx);
      if (cantoStage) cantoStage.setGoldenAura(true);
    } else if (isGood) {
      audioEngine.playGoodAnswer();
      vfx.playGoodImpact(slotIdx);
    } else {
      audioEngine.playCommonAnswer();
      vfx.playCommonImpact();
    }

    if (cantoStage) {
      const diveMs = getDiveDurationMs(tier.points);
      state.phase = 'DIVING';
      state.pendingDiveReveal = payload;
      els.appShell?.classList.add('is-diving');
      els.stageMain.classList.add('is-diving');
      els.diveHud.classList.remove('hidden');
      els.diveHudText.textContent = `Descending +${tier.depth}m · ${tier.fullRankLabel}`;
      if (els.diveHudDepth) {
        animateCounter(els.diveHudDepth, prevDepth, state.totalDepth, {
          durationMs: state.reducedMotion ? 120 : diveMs,
          formatter: (n) => `${Math.round(n).toLocaleString()}m`,
          reduced: state.reducedMotion,
        });
      }

      cantoStage.triggerDive({
        depthDelta: tier.depth,
        tierGateIndex: tier.gateIndex,
        newTotalDepth: state.totalDepth,
        durationMs: diveMs,
        onComplete: () => {
          if (state.runGeneration !== gen) return;
          revealResultCard(payload);
        },
      });
    } else {
      revealResultCard(payload);
    }
  });
}

function skipActiveDiveNow() {
  if (state.phase !== 'DIVING' || !cantoStage) return;
  audioEngine.playClick();
  cantoStage.completeActiveDiveEarly();
}

function handleAnswerSubmit(e) {
  e.preventDefault();
  if (state.phase !== 'ANSWERING') return;

  const raw = els.answerInput.value.trim();
  if (!raw) {
    showFeedback('Inscribe an answer first, or forfeit the invitation below.', null, true);
    return;
  }

  // Pressing Enter again with the same text accepts the displayed suggestion immediately
  if (state.pendingSuggestion && state.pendingSuggestionRaw === raw.toLowerCase()) {
    audioEngine.playClick();
    lockPromptResult(state.pendingSuggestion, 'exact', raw, true);
    return;
  }

  const prompt = state.prompts[state.currentIndex];
  const evaluation = evaluateInput(raw, prompt);
  if (evaluation.status === 'exact') {
    lockPromptResult(evaluation.answer, 'exact', raw, Boolean(evaluation.autocorrected));
  } else if (evaluation.status === 'suggestion') {
    audioEngine.playHover();
    state.pendingSuggestion = evaluation.answer;
    state.pendingSuggestionRaw = raw.toLowerCase();
    showFeedback(
      `Did you mean “${evaluation.answer.name}”? (Press Enter again or click to accept)`,
      evaluation.answer,
      false
    );
  } else {
    clearPendingSuggestion();
    state.promptStaggerCount += 1;
    const level = Math.min(3, state.promptStaggerCount);
    const label = level >= 3 ? 'STAGGER++' : level === 2 ? 'STAGGER+' : 'STAGGER';
    audioEngine.playBadAnswer({ level, sinnerId: getActiveSinnerId() });
    vfx.playStaggerImpact(level);
    if (cantoStage) cantoStage.triggerStagger(380);
    showFeedback(`${label} — Citation rejected by the Library index. Try another name or forfeit.`, null, true);
    els.answerInput.select();
  }
}

function finishRun() {
  stopTimer();
  clearPendingRoll();
  clearPendingSuggestion();

  const gen = state.runGeneration;
  const cat = getCategoryById(state.categoryId);
  const summary = buildRunSummary({
    mode: state.mode,
    categoryId: cat.id,
    categoryLabel: cat.label,
    dateKey: state.dateKey,
    receptionNumber: state.mode === 'daily' ? state.receptionNumber : null,
    dateLabel: formatDateLabel(state.dateKey),
    results: state.results,
    totalPoints: state.totalPoints,
    totalDepth: state.totalDepth,
  });

  if (state.mode === 'daily') {
    saveDailyRecord(summary, { status: 'completed' });
    updateCategoryBestStats({
      categoryId: cat.id,
      totalPoints: state.totalPoints,
      totalDepth: state.totalDepth,
    });
  } else {
    recordRunStats({
      mode: state.mode,
      categoryId: cat.id,
      dateKey: state.dateKey,
      totalPoints: state.totalPoints,
      totalDepth: state.totalDepth,
    });
  }

  // 750ms Reception Complete double-line brass curtain sweep into End-of-Run Dossier
  const curtainMs = state.reducedMotion ? 160 : 750;
  audioEngine.playReceptionCompleteCurtain();
  if (els.receptionCurtain) {
    els.receptionCurtain.classList.remove('hidden');
    state.curtainTimer = setTimeout(() => {
      state.curtainTimer = null;
      els.receptionCurtain.classList.add('hidden');
      if (state.runGeneration !== gen) return;
      renderResults(summary, { animateTotals: true });
      renderHomeStats();
    }, curtainMs);
  } else {
    renderResults(summary, { animateTotals: true });
    renderHomeStats();
  }
}

function showSavedResults(saved) {
  renderResults(saved, { animateTotals: false });
}

function renderResults(summary, { animateTotals = false } = {}) {
  state.phase = 'RESULTS';
  showView('RESULTS');
  renderCategoryTabs();

  const cat = getCategoryById(summary.categoryId || state.categoryId);
  const maxPts = summary.results.length * 100;
  const rank = getRunClassification(summary.totalPoints, maxPts);

  els.resultsEyebrow.textContent =
    summary.mode === 'daily'
      ? `${cat.roman} · ${cat.label} · Reception #${summary.receptionNumber} · ${summary.dateLabel}`
      : `${cat.roman} · ${cat.label} · Practice Dive Closed`;
  els.resultsRank.textContent = rank.title;
  els.resultsEpithet.textContent = rank.epithet;
  if (animateTotals) {
    animateCounter(els.resultsPoints, 0, summary.totalPoints, {
      durationMs: 750,
      formatter: (n) => `${Math.round(n)} / ${maxPts}`,
      reduced: state.reducedMotion,
    });
    animateCounter(els.resultsDepth, 0, summary.totalDepth, {
      durationMs: 750,
      formatter: (n) => `${Math.round(n).toLocaleString()}m depth reached`,
      reduced: state.reducedMotion,
    });
  } else {
    els.resultsPoints.textContent = `${summary.totalPoints} / ${maxPts}`;
    els.resultsDepth.textContent = `${summary.totalDepth.toLocaleString()}m depth reached`;
  }
  els.shareStatus.textContent = '';

  els.resultsList.innerHTML = '';
  els.resultsList.classList.remove('is-cascading');
  void els.resultsList.offsetWidth;
  els.resultsList.classList.add('is-cascading');

  summary.results.forEach((r, idx) => {
    const tier = r.tier || TIERS.MISS;
    const row = document.createElement('div');
    row.className = 'result-row';
    row.style.setProperty('--row-idx', String(idx));
    const guessText = r.displayGuess || r.submittedText || '— Staggered —';
    const sealText = tier.fullRankLabel || tier.label;

    row.innerHTML = `
      <div>
        <div class="result-prompt">${escapeHtml(r.promptText)}</div>
        <div class="result-answer">${escapeHtml(guessText)}</div>
      </div>
      <div class="result-right">
        <span class="${getTierSealClass(tier)}">${escapeHtml(sealText)}</span>
        <span class="result-pts">${tier.points} pts · ${tier.depth}m</span>
      </div>
    `;
    els.resultsList.appendChild(row);
  });

  els.btnShare.onclick = async () => {
    audioEngine.playClick();
    const text = buildShareText({ ...summary, categoryLabel: cat.label });
    try {
      await navigator.clipboard.writeText(text);
      els.shareStatus.textContent = 'Copied Reception Dossier to clipboard.';
    } catch {
      els.shareStatus.textContent = 'Clipboard unavailable — copy manually from summary.';
    }
  };
}

function wireEvents() {
  els.btnHome.addEventListener('click', () => {
    audioEngine.playClick();
    stopTimer();
    clearPendingRoll();
    clearPendingSuggestion();
    resetStageToIdle();
    state.runGeneration += 1;
    state.phase = 'HOME';
    setGamemodeOpen(false);
    showView('HOME');
    renderHomeStats();
  });

  if (els.btnGamemode) {
    els.btnGamemode.addEventListener('click', () => {
      audioEngine.playClick();
      setGamemodeOpen(!state.gamemodeOpen);
    });
  }

  if (els.btnMotionToggle) {
    els.btnMotionToggle.addEventListener('click', () => {
      audioEngine.playClick();
      state.reducedMotion = !state.reducedMotion;
      saveMotionReduced(state.reducedMotion);
      updateMotionUi();
    });
  }

  els.btnAudioToggle.addEventListener('click', () => {
    audioEngine.toggleMute();
    updateAudioIcon();
  });

  els.btnCantoDossier.addEventListener('click', () => {
    audioEngine.playClick();
    const isCurrentlyOpen = els.btnCantoDossier.getAttribute('aria-expanded') === 'true';
    const nextOpen = !isCurrentlyOpen;
    presence.setDrawerPresence(els.cantoDossierDrawer, nextOpen, {
      durationMs: 340,
      reduced: state.reducedMotion,
    });
    els.btnCantoDossier.setAttribute('aria-expanded', String(nextOpen));
    els.btnCantoDossier.textContent = nextOpen ? 'Canto Dossier ▴' : 'Canto Dossier ▾';
  });

  els.btnMeursaultVariant.addEventListener('click', () => {
    audioEngine.playClick();
    state.meursaultPast = !state.meursaultPast;
    els.btnMeursaultVariant.textContent = `Outfit: ${state.meursaultPast ? 'Past' : 'LCB'}`;
    if (cantoStage) cantoStage.setMeursaultPast(state.meursaultPast);
  });

  els.btnSkipDive.addEventListener('click', skipActiveDiveNow);

  els.btnStartDaily.addEventListener('click', () => {
    audioEngine.playClick();
    startRun('daily');
  });
  els.btnStartPractice.addEventListener('click', () => {
    audioEngine.playClick();
    startRun('practice');
  });
  els.btnPlayAgain.addEventListener('click', () => {
    audioEngine.playClick();
    startRun('practice');
  });

  els.answerForm.addEventListener('submit', handleAnswerSubmit);
  els.answerInput.addEventListener('input', () => {
    audioEngine.playType();
    vfx.spawnTypingMote(els.answerInput);
    clearPendingSuggestion();
    if (!els.feedbackBox.classList.contains('hidden')) {
      els.feedbackBox.classList.add('hidden');
    }
  });

  els.btnPass.addEventListener('click', () => {
    audioEngine.playClick();
    lockPromptResult(null, 'pass', '');
  });

  els.btnNext.addEventListener('click', () => {
    audioEngine.playClick();
    state.currentIndex += 1;
    if (state.currentIndex >= state.prompts.length) finishRun();
    else loadCurrentPrompt();
  });

  els.cantoSelect.addEventListener('change', (e) => {
    audioEngine.playClick();
    const val = e.target.value;
    state.lockedCantoId = val;
    saveLockedCanto(val);
    if (cantoStage) cantoStage.setLockedCanto(val);
  });

  els.btnRanks.addEventListener('click', () => {
    audioEngine.playClick();
    presence.setModalPresence(els.modalRanks, true, { durationMs: 340, reduced: state.reducedMotion });
  });
  els.btnBriefing.addEventListener('click', () => {
    audioEngine.playClick();
    presence.setModalPresence(els.modalBriefing, true, { durationMs: 340, reduced: state.reducedMotion });
  });

  window.addEventListener('resize', () => {
    if (state.gamemodeOpen) updateCategoryTabGlider();
  });

  document.addEventListener('pointerenter', (e) => {
    if (e.target && e.target.classList && e.target.classList.contains('plaque-btn')) {
      audioEngine.playHover();
    }
  }, true);

  document.addEventListener('click', (e) => {
    const closeTarget = e.target.getAttribute('data-close');
    if (closeTarget) {
      audioEngine.playClick();
      presence.setModalPresence($(closeTarget), false, { durationMs: 340, reduced: state.reducedMotion });
    } else if (e.target.classList.contains('modal-backdrop')) {
      presence.setModalPresence(e.target, false, { durationMs: 340, reduced: state.reducedMotion });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      presence.setModalPresence(els.modalRanks, false, { durationMs: 340, reduced: state.reducedMotion });
      presence.setModalPresence(els.modalBriefing, false, { durationMs: 340, reduced: state.reducedMotion });
    } else if (e.code === 'Space' && state.phase === 'DIVING') {
      e.preventDefault();
      skipActiveDiveNow();
    }
  });
}

function init() {
  state.lockedCantoId = loadLockedCanto();
  state.categoryId = loadSavedCategory();
  state.reducedMotion = loadMotionReduced();
  updateMotionUi();
  updateAudioIcon();
  populateCantoSelect();
  populateRanksModal();

  cantoStage = new CantoStage(els.cantoStage, {
    initialDepth: 0,
    lockedCantoId: state.lockedCantoId,
    initialCategoryId: state.categoryId,
    reducedMotion: state.reducedMotion,
    onCantoChange: updateCantoHud,
    onCantoCrossfade: () => {
      audioEngine.playCantoCurtain();
    },
    onFootstep: (cantoId) => {
      audioEngine.playFootstep(cantoId);
    },
    onGateCrossed: (gateIdx, _tier, isFinal) => {
      audioEngine.playThreatGateChime(gateIdx, isFinal);
    },
  });

  updateCategoryVisuals({ animateSwitch: false });
  wireEvents();
  setGamemodeOpen(false, true);
  renderHomeStats();
  showView('HOME', true);
}

init();
