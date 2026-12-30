/**
 * RuinaVfxManager — Library of Ruina clash, stagger, emotion coin, brass die roll,
 * Seed of Light pillar, and quill-ink particle overlay manager.
 * Renders solely into a pointer-events: none overlay layer (`#ruina-vfx-layer`).
 */

export class RuinaVfxManager {
  /**
   * @param {HTMLElement} overlayEl
   */
  constructor(overlayEl) {
    this.el = overlayEl;
    this.activeDieTimer = null;
    this.activeCleanupTimers = [];
  }

  _trackTimeout(fn, ms) {
    const id = setTimeout(() => {
      this.activeCleanupTimers = this.activeCleanupTimers.filter((t) => t !== id);
      fn();
    }, ms);
    this.activeCleanupTimers.push(id);
    return id;
  }

  _spawnAndRemove(node, ttlMs) {
    if (!this.el) return;
    this.el.appendChild(node);
    this._trackTimeout(() => {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, ttlMs);
  }

  /**
   * Emit a faint golden quill-ink mote near the active input caret.
   * @param {HTMLElement | null} anchorEl
   */
  spawnTypingMote(anchorEl) {
    if (!this.el) return;
    const rect = anchorEl ? anchorEl.getBoundingClientRect() : null;
    const x = rect ? rect.left + 20 + Math.random() * Math.max(40, rect.width - 40) : window.innerWidth * 0.5;
    const y = rect ? rect.top + rect.height * (0.35 + Math.random() * 0.3) : window.innerHeight * 0.5;
    const mote = document.createElement('span');
    mote.className = 'vfx-quill-mote';
    mote.style.left = `${x}px`;
    mote.style.top = `${y}px`;
    mote.style.setProperty('--dx', `${(Math.random() - 0.5) * 26}px`);
    mote.style.setProperty('--dy', `${-18 - Math.random() * 24}px`);
    this._spawnAndRemove(mote, 520);
  }

  /**
   * Play a snappy 500ms Ruina octagonal Brass Action Die roll tumbling to targetScore.
   * @param {number} targetScore
   * @param {string} tierTone
   * @param {() => void} [onComplete]
   */
  playDiceRollOverlay(targetScore, tierTone = 'plague', onComplete = null) {
    if (!this.el) {
      if (onComplete) onComplete();
      return;
    }
    const existing = this.el.querySelector('.vfx-action-die-wrap');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    if (this.activeDieTimer) {
      clearInterval(this.activeDieTimer);
      this.activeDieTimer = null;
    }

    const wrap = document.createElement('div');
    wrap.className = `vfx-action-die-wrap tone-${tierTone}`;
    wrap.innerHTML = `
      <div class="vfx-action-die">
        <svg viewBox="0 0 120 120" class="vfx-die-svg" aria-hidden="true">
          <polygon points="36,6 84,6 114,36 114,84 84,114 36,114 6,84 6,36" class="vfx-die-poly" />
          <polygon points="40,14 80,14 106,40 106,80 80,106 40,106 14,80 14,40" class="vfx-die-inner" />
        </svg>
        <div class="vfx-die-val">00</div>
      </div>
      <div class="vfx-die-label">ACTION DIE</div>
    `;
    this.el.appendChild(wrap);

    const valEl = wrap.querySelector('.vfx-die-val');
    const dieEl = wrap.querySelector('.vfx-action-die');
    const tumbleValues = [10, 15, 30, 60, 85, 100, 22, 48, 74, 91];
    let step = 0;

    this.activeDieTimer = setInterval(() => {
      step += 1;
      if (valEl) {
        valEl.textContent = String(tumbleValues[step % tumbleValues.length]).padStart(2, '0');
      }
      if (step >= 7) {
        clearInterval(this.activeDieTimer);
        this.activeDieTimer = null;
        if (valEl) valEl.textContent = String(targetScore);
        if (dieEl) dieEl.classList.add('is-landed');
      }
    }, 52);

    this._trackTimeout(() => {
      if (this.activeDieTimer) {
        clearInterval(this.activeDieTimer);
        this.activeDieTimer = null;
      }
      wrap.classList.add('is-fading');
      this._trackTimeout(() => {
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      }, 220);
      if (onComplete) onComplete();
    }, 500);
  }

  /**
   * Muted bronze dust puff for Canard / Urban Myth answers.
   */
  playCommonImpact() {
    if (!this.el) return;
    const puff = document.createElement('div');
    puff.className = 'vfx-bronze-dust';
    this._spawnAndRemove(puff, 750);
  }

  /**
   * Crisp diagonal Golden Slash, fluttering book pages, and rising Positive Emotion Coins
   * for Urban Plague / Urban Nightmare answers.
   */
  playGoodImpact(slotIndex = 0) {
    if (!this.el) return;

    const slash = document.createElement('div');
    slash.className = 'vfx-golden-slash';
    this._spawnAndRemove(slash, 650);

    // Rising Positive Emotion Coins
    for (let i = 0; i < 4; i++) {
      const coin = document.createElement('span');
      coin.className = 'vfx-emotion-coin is-positive';
      coin.textContent = '◆';
      coin.style.left = `${44 + i * 4 + (Math.random() - 0.5) * 6}%`;
      coin.style.top = `${52 + (Math.random() - 0.5) * 8}%`;
      coin.style.animationDelay = `${i * 55}ms`;
      coin.style.setProperty('--target-x', `${(slotIndex - 3) * 28}px`);
      this._spawnAndRemove(coin, 1200);
    }

    // Fluttering golden book pages
    for (let i = 0; i < 6; i++) {
      const page = document.createElement('span');
      page.className = 'vfx-book-page';
      page.style.left = `${34 + Math.random() * 32}%`;
      page.style.top = `${42 + Math.random() * 18}%`;
      page.style.setProperty('--px', `${(Math.random() - 0.5) * 320}px`);
      page.style.setProperty('--py', `${-60 - Math.random() * 190}px`);
      page.style.setProperty('--rot', `${(Math.random() - 0.5) * 240}deg`);
      page.style.animationDelay = `${Math.random() * 120}ms`;
      this._spawnAndRemove(page, 1450);
    }
  }

  /**
   * 85ms hit-stop, Seed of Light pillar flare, intense Starburst, golden coins/pages
   * for Star of the City / Impuritas Civitatis deep-cut answers.
   */
  playDeepCutImpact(slotIndex = 0) {
    if (!this.el) return;

    // 85ms dramatic hit-stop micro-freeze class on body/app
    document.body.classList.add('vfx-hitstop');
    this._trackTimeout(() => {
      document.body.classList.remove('vfx-hitstop');
    }, 85);

    const pillar = document.createElement('div');
    pillar.className = 'vfx-seed-pillar';
    this._spawnAndRemove(pillar, 1500);

    const burst = document.createElement('div');
    burst.className = 'vfx-clash-starburst';
    this._spawnAndRemove(burst, 980);

    this.playGoodImpact(slotIndex);

    // Extra golden page burst
    for (let i = 0; i < 8; i++) {
      const page = document.createElement('span');
      page.className = 'vfx-book-page is-radiant';
      page.style.left = `${28 + Math.random() * 44}%`;
      page.style.top = `${36 + Math.random() * 28}%`;
      page.style.setProperty('--px', `${(Math.random() - 0.5) * 460}px`);
      page.style.setProperty('--py', `${-100 - Math.random() * 260}px`);
      page.style.setProperty('--rot', `${(Math.random() - 0.5) * 320}deg`);
      page.style.animationDelay = `${i * 35}ms`;
      this._spawnAndRemove(page, 1800);
    }
  }

  /**
   * Limbus Company / Ruina STAGGER crystalline glass-shatter SVG overlay +
   * damped 7px horizontal screen shake (380ms) + Negative Emotion Coins + Qliphoth red edge strobe.
   * @param {number} [level] 1 = STAGGER, 2 = STAGGER+, 3+ = STAGGER++
   */
  playStaggerImpact(level = 1) {
    if (!this.el) return;

    const stage = Math.max(1, Math.min(3, Number(level) || 1));
    const labelText = stage >= 3 ? 'STAGGER++' : stage === 2 ? 'STAGGER+' : 'STAGGER';

    // Damped horizontal screen shake (380ms, 7px peak)
    const appShell = document.querySelector('.app-shell');
    if (appShell) {
      appShell.classList.remove('is-stagger-shaking');
      // Force reflow so rapid retries retrigger cleanly
      void appShell.offsetWidth;
      appShell.classList.add('is-stagger-shaking');
      this._trackTimeout(() => {
        appShell.classList.remove('is-stagger-shaking');
      }, 400);
    }

    // Qliphoth Warning Strobe around screen border
    const strobe = document.createElement('div');
    strobe.className = 'vfx-qliphoth-strobe';
    this._spawnAndRemove(strobe, 720);

    // Crystalline Red/Amber Glass-Shatter SVG
    const shatter = document.createElement('div');
    shatter.className = 'vfx-stagger-shatter';
    shatter.innerHTML = `
      <svg viewBox="0 0 800 500" class="vfx-shatter-svg" preserveAspectRatio="none" aria-hidden="true">
        <g stroke="#d6333a" stroke-width="2" fill="rgba(214,51,58,0.08)">
          <polygon points="400,250 280,140 365,18" />
          <polygon points="400,250 365,18 515,48" />
          <polygon points="400,250 515,48 640,175" />
          <polygon points="400,250 640,175 745,285" />
          <polygon points="400,250 570,395 415,478" />
          <polygon points="400,250 415,478 245,420" />
          <polygon points="400,250 245,420 95,295" />
          <polygon points="400,250 95,295 280,140" />
        </g>
        <g stroke="#e5a94e" stroke-width="1.4" fill="none">
          <polyline points="400,250 230,220 120,170 40,120" />
          <polyline points="400,250 555,220 680,120 770,95" />
          <polyline points="400,250 330,340 280,455" />
          <polyline points="400,250 495,335 590,465" />
        </g>
      </svg>
      <div class="vfx-stagger-label">${labelText}</div>
    `;
    this._spawnAndRemove(shatter, 920);

    // Draining Negative Emotion Coins
    for (let i = 0; i < 4; i++) {
      const coin = document.createElement('span');
      coin.className = 'vfx-emotion-coin is-negative';
      coin.textContent = '◆';
      coin.style.left = `${40 + i * 6}%`;
      coin.style.top = `${45 + (Math.random() - 0.5) * 6}%`;
      coin.style.animationDelay = `${i * 50}ms`;
      this._spawnAndRemove(coin, 1050);
    }
  }

  destroy() {
    if (this.activeDieTimer) clearInterval(this.activeDieTimer);
    for (const id of this.activeCleanupTimers) clearTimeout(id);
    this.activeCleanupTimers = [];
  }
}
