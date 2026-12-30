/**
 * RuinaPresence — Lightweight two-stage enter/exit DOM presence controller
 * (`unmounted` -> `entering` -> `entered` -> `exiting` -> `unmounted`) using
 * GPU-composited transform/opacity, grid-template-rows drawers, and generation
 * tokens so rapid user interactions never race or pop layouts.
 */

export class RuinaPresence {
  constructor() {
    this._gen = new WeakMap();
    this._timers = new WeakMap();
    this._activeViewKey = null;
  }

  _bumpGen(el) {
    const prevTimer = this._timers.get(el);
    if (prevTimer) {
      clearTimeout(prevTimer);
      this._timers.delete(el);
    }
    const next = (this._gen.get(el) || 0) + 1;
    this._gen.set(el, next);
    return next;
  }

  _schedule(el, gen, delayMs, fn) {
    const id = setTimeout(() => {
      if (this._gen.get(el) !== gen) return;
      this._timers.delete(el);
      fn();
    }, delayMs);
    this._timers.set(el, id);
  }

  _nextFrame(el, gen, fn) {
    if (typeof requestAnimationFrame !== 'function') {
      fn();
      return;
    }
    requestAnimationFrame(() => {
      if (this._gen.get(el) !== gen) return;
      requestAnimationFrame(() => {
        if (this._gen.get(el) !== gen) return;
        fn();
      });
    });
  }

  /**
   * Smoothly transition between mutually-exclusive view elements (`HOME`, `GAME`, `RESULTS`).
   * @param {Record<string, HTMLElement>} viewMap
   * @param {string} targetKey
   * @param {{ durationMs?: number, reduced?: boolean, immediate?: boolean }} [opts]
   */
  transitionViews(viewMap, targetKey, { durationMs = 340, reduced = false, immediate = false } = {}) {
    const targetEl = viewMap[targetKey];
    if (!targetEl) return;

    const effMs = immediate ? 0 : reduced ? Math.min(110, durationMs) : durationMs;

    for (const [key, el] of Object.entries(viewMap)) {
      if (!el) continue;
      if (key === targetKey) {
        const gen = this._bumpGen(el);
        const alreadyVisible = !el.classList.contains('hidden') && el.dataset.presence === 'entered';
        if (alreadyVisible && !immediate) continue;

        el.classList.remove('hidden');
        if (immediate || effMs <= 0) {
          el.dataset.presence = 'entered';
        } else {
          el.dataset.presence = 'entering';
          this._nextFrame(el, gen, () => {
            el.dataset.presence = 'entered';
          });
        }
      } else {
        const gen = this._bumpGen(el);
        if (el.classList.contains('hidden')) {
          el.dataset.presence = 'unmounted';
          continue;
        }
        if (immediate || effMs <= 0) {
          el.dataset.presence = 'unmounted';
          el.classList.add('hidden');
        } else {
          el.dataset.presence = 'exiting';
          this._schedule(el, gen, effMs, () => {
            el.dataset.presence = 'unmounted';
            el.classList.add('hidden');
          });
        }
      }
    }

    this._activeViewKey = targetKey;
  }

  /**
   * Smoothly expand/collapse a `grid-template-rows: 0fr -> 1fr` drawer or reveal panel.
   * When closed (`unmounted`), guarantees `.hidden` class is present so accessibility/tests match.
   * @param {HTMLElement | null} panelEl
   * @param {boolean} open
   * @param {{ durationMs?: number, reduced?: boolean, immediate?: boolean }} [opts]
   */
  setDrawerPresence(panelEl, open, { durationMs = 340, reduced = false, immediate = false } = {}) {
    if (!panelEl) return;
    const gen = this._bumpGen(panelEl);
    const effMs = immediate ? 0 : reduced ? Math.min(100, durationMs) : durationMs;

    if (open) {
      panelEl.classList.remove('hidden');
      if (immediate || effMs <= 0) {
        panelEl.dataset.presence = 'entered';
      } else {
        panelEl.dataset.presence = 'entering';
        // Force style flush so grid-template-rows transitions cleanly from 0fr
        void panelEl.offsetHeight;
        this._nextFrame(panelEl, gen, () => {
          panelEl.dataset.presence = 'entered';
        });
      }
    } else {
      if (panelEl.classList.contains('hidden') || immediate || effMs <= 0) {
        panelEl.dataset.presence = 'unmounted';
        panelEl.classList.add('hidden');
      } else {
        panelEl.dataset.presence = 'exiting';
        this._schedule(panelEl, gen, effMs, () => {
          panelEl.dataset.presence = 'unmounted';
          panelEl.classList.add('hidden');
        });
      }
    }
  }

  /**
   * Smoothly open/close a modal backdrop with backdrop-filter blur and frame scale easing.
   * @param {HTMLElement | null} backdropEl
   * @param {boolean} open
   * @param {{ durationMs?: number, reduced?: boolean, immediate?: boolean }} [opts]
   */
  setModalPresence(backdropEl, open, { durationMs = 340, reduced = false, immediate = false } = {}) {
    if (!backdropEl) return;
    const gen = this._bumpGen(backdropEl);
    const effMs = immediate ? 0 : reduced ? Math.min(100, durationMs) : durationMs;

    if (open) {
      backdropEl.classList.remove('hidden');
      if (immediate || effMs <= 0) {
        backdropEl.dataset.presence = 'entered';
      } else {
        backdropEl.dataset.presence = 'entering';
        void backdropEl.offsetHeight;
        this._nextFrame(backdropEl, gen, () => {
          backdropEl.dataset.presence = 'entered';
        });
      }
    } else {
      if (backdropEl.classList.contains('hidden') || immediate || effMs <= 0) {
        backdropEl.dataset.presence = 'unmounted';
        backdropEl.classList.add('hidden');
      } else {
        backdropEl.dataset.presence = 'exiting';
        this._schedule(backdropEl, gen, effMs, () => {
          backdropEl.dataset.presence = 'unmounted';
          backdropEl.classList.add('hidden');
        });
      }
    }
  }
}
