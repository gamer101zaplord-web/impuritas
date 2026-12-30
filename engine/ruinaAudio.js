/**
 * RuinaAudioEngine — Zero-dependency Web Audio API procedural sound engine
 * evocative of Library of Ruina's parchment, brass dice, clash chimes,
 * finger-snap Emotion awakenings, and Limbus Company's 3-stage STAGGER threshold break.
 *
 * Also checks CUSTOM_SFX_MANIFEST before fetching optional `/public/sfx/*.ogg|mp3`
 * overrides so default static servers incur zero 404 console spam.
 */

const STORAGE_KEY_MUTED = 'impuritas_audio_muted_v1';

/**
 * Populate if dropping custom .ogg/.mp3 files under /public/sfx/.
 * Example: { deepCutAnswer: '/sfx/finger-snap.ogg' }
 */
export const CUSTOM_SFX_MANIFEST = Object.freeze({});

/**
 * Official Limbus Company LCB Sinner stagger .wav clips downloaded via
 * `scripts/fetch-limbus-stagger-sfx.mjs` into `./sfx/stagger/<sinnerId>.wav`.
 */
export const LIMBUS_SINNER_STAGGER_MANIFEST = Object.freeze({
  gregor: './sfx/stagger/gregor.wav',
  rodion: './sfx/stagger/rodion.wav',
  sinclair: './sfx/stagger/sinclair.wav',
  'yi-sang': './sfx/stagger/yi-sang.wav',
  ishmael: './sfx/stagger/ishmael.wav',
  heathcliff: './sfx/stagger/heathcliff.wav',
  'don-quixote': './sfx/stagger/don-quixote.wav',
  'hong-lu': './sfx/stagger/hong-lu.wav',
  ryoshu: './sfx/stagger/ryoshu.wav',
  meursault: './sfx/stagger/meursault.wav',
  outis: './sfx/stagger/outis.wav',
  faust: './sfx/stagger/faust.wav',
});

const CANTO_FOOTSTEP_PROFILES = Object.freeze({
  'canto-1': { baseFreq: 135, q: 2.2, gain: 0.14, tail: 0.08, type: 'mud' },
  'canto-2': { baseFreq: 860, q: 5.5, gain: 0.11, tail: 0.09, type: 'ice' },
  'canto-3': { baseFreq: 260, q: 3.0, gain: 0.14, tail: 0.08, type: 'stone' },
  'canto-4': { baseFreq: 1240, q: 6.0, gain: 0.09, tail: 0.12, type: 'glass' },
  'canto-5': { baseFreq: 380, q: 2.0, gain: 0.13, tail: 0.13, type: 'water' },
  'canto-6': { baseFreq: 195, q: 2.6, gain: 0.15, tail: 0.09, type: 'wetstone' },
  'canto-7': { baseFreq: 310, q: 3.5, gain: 0.13, tail: 0.07, type: 'march' },
  'canto-8': { baseFreq: 520, q: 4.5, gain: 0.11, tail: 0.15, type: 'water' },
  'canto-9': { baseFreq: 690, q: 8.5, gain: 0.12, tail: 0.16, type: 'silk' },
  'canto-10': { baseFreq: 240, q: 4.2, gain: 0.16, tail: 0.14, type: 'marble' },
});

export class RuinaAudioEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.masterGain = null;
    this.customBuffers = new Map();
    this.localSfxEnabled = true;
    this.sinnerStaggerBuffers = new Map();
    this._staggerPreloadStarted = false;
    this.muted = this._loadMuted();
    this.lastTypeTime = 0;
  }

  _loadMuted() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(STORAGE_KEY_MUTED) === '1';
      }
    } catch {
      // ignore storage failure
    }
    return false;
  }

  _saveMuted(val) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY_MUTED, val ? '1' : '0');
      }
    } catch {
      // ignore storage failure
    }
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    this._saveMuted(this.muted);
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
      } catch {
        // ignore
      }
    }
    if (!this.muted) {
      this.playClick();
    }
    return this.muted;
  }

  _ensureContext() {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.72;
        this.masterGain.connect(this.ctx.destination);
        this.noiseBuffer = this._createNoiseBuffer(this.ctx, 1.2);
        this._preloadCustomBuffers();
        this._preloadLimbusStaggerBuffers();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  _createNoiseBuffer(ctx, durationSec) {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _createSoftClipCurve(amount = 18) {
    const samples = 256;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  _preloadCustomBuffers() {
    for (const [key, url] of Object.entries(CUSTOM_SFX_MANIFEST)) {
      if (!url || !this.ctx) continue;
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => (buf && this.ctx ? this.ctx.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) this.customBuffers.set(key, decoded);
        })
        .catch(() => {});
    }
  }

  _preloadLimbusStaggerBuffers() {
    if (!this.localSfxEnabled || this._staggerPreloadStarted || !this.ctx) return;
    this._staggerPreloadStarted = true;
    for (const [sinnerId, url] of Object.entries(LIMBUS_SINNER_STAGGER_MANIFEST)) {
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => (buf && this.ctx ? this.ctx.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) this.sinnerStaggerBuffers.set(sinnerId, decoded);
        })
        .catch(() => {});
    }
  }

  _tryPlayCustom(key, volume = 0.85) {
    const ctx = this._ensureContext();
    if (!ctx) return false;
    const buf = this.customBuffers.get(key);
    if (!buf) return false;
    try {
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      g.gain.value = volume;
      src.buffer = buf;
      src.connect(g);
      g.connect(this.masterGain);
      src.start();
      return true;
    } catch {
      return false;
    }
  }

  _playNoiseBurst(ctx, { duration = 0.08, freq = 1800, q = 2, filterType = 'bandpass', gain = 0.12, delay = 0 } = {}) {
    if (!this.noiseBuffer) return;
    const start = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, start);
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + Math.min(0.012, duration * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(start);
    src.stop(start + duration + 0.02);
  }

  _playTone(ctx, { type = 'sine', freq = 440, freqEnd = null, duration = 0.2, gain = 0.1, delay = 0 } = {}) {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + Math.min(0.015, duration * 0.18));
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  playHover() {
    if (this._tryPlayCustom('hover', 0.35)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    // Soft parchment brush + whisper brass latch tick
    this._playNoiseBurst(ctx, { duration: 0.045, freq: 3400, q: 1.6, filterType: 'bandpass', gain: 0.035 });
    this._playTone(ctx, { type: 'triangle', freq: 1120, freqEnd: 920, duration: 0.032, gain: 0.02 });
  }

  playClick() {
    if (this._tryPlayCustom('click', 0.5)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    this._playNoiseBurst(ctx, { duration: 0.055, freq: 2400, q: 2.2, gain: 0.065 });
    this._playTone(ctx, { type: 'triangle', freq: 620, freqEnd: 290, duration: 0.065, gain: 0.055 });
  }

  playType() {
    const now = performance.now();
    if (now - this.lastTypeTime < 28) return;
    this.lastTypeTime = now;
    if (this._tryPlayCustom('type', 0.3)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const jitter = 0.88 + Math.random() * 0.24;
    this._playNoiseBurst(ctx, { duration: 0.028, freq: 2900 * jitter, q: 2.8, gain: 0.032 });
    this._playTone(ctx, { type: 'sine', freq: 760 * jitter, freqEnd: 460 * jitter, duration: 0.025, gain: 0.018 });
  }

  playDiceRoll() {
    if (this._tryPlayCustom('diceRoll', 0.7)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    // Rapid metallic brass action dice tumbling before slam
    const hits = [0, 0.055, 0.115, 0.18, 0.255, 0.335, 0.42];
    hits.forEach((delay, idx) => {
      const pitch = 980 + idx * 115 + Math.random() * 180;
      this._playTone(ctx, { type: 'triangle', freq: pitch, freqEnd: pitch * 0.62, duration: 0.055, gain: 0.045 + idx * 0.004, delay });
      this._playNoiseBurst(ctx, { duration: 0.035, freq: 2600 + idx * 240, q: 3.4, gain: 0.04, delay });
    });
    // Final slam anchor
    this._playTone(ctx, { type: 'sawtooth', freq: 185, freqEnd: 78, duration: 0.11, gain: 0.06, delay: 0.46 });
  }

  playCommonAnswer() {
    if (this._tryPlayCustom('commonAnswer', 0.7)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    // Muted bronze die thud + soft page rustle
    this._playTone(ctx, { type: 'triangle', freq: 165, freqEnd: 92, duration: 0.18, gain: 0.13 });
    this._playTone(ctx, { type: 'sine', freq: 294, freqEnd: 262, duration: 0.24, gain: 0.06, delay: 0.04 });
    this._playNoiseBurst(ctx, { duration: 0.16, freq: 1200, q: 1.0, filterType: 'bandpass', gain: 0.045, delay: 0.06 });
  }

  playGoodAnswer() {
    if (this._tryPlayCustom('goodAnswer', 0.85)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    // Sword clash metallic ring + warm harmonic triad + crisp book page swoosh
    this._playNoiseBurst(ctx, { duration: 0.11, freq: 4400, q: 4.0, gain: 0.085 });
    this._playTone(ctx, { type: 'triangle', freq: 1480, freqEnd: 1120, duration: 0.34, gain: 0.095 });
    this._playTone(ctx, { type: 'sine', freq: 2960, freqEnd: 2740, duration: 0.42, gain: 0.045 });
    [392.0, 493.88, 587.33].forEach((freq, i) => {
      this._playTone(ctx, { type: 'triangle', freq, duration: 0.65, gain: 0.055, delay: 0.06 + i * 0.045 });
    });
    this._playNoiseBurst(ctx, { duration: 0.22, freq: 2100, q: 0.9, gain: 0.055, delay: 0.14 });
  }

  playDeepCutAnswer() {
    if (this._tryPlayCustom('deepCutAnswer', 0.95)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    // 1. Crisp Angela / Roland Finger-Snap transient
    this._playNoiseBurst(ctx, { duration: 0.045, freq: 3900, q: 3.8, gain: 0.22 });
    this._playTone(ctx, { type: 'triangle', freq: 2150, freqEnd: 460, duration: 0.055, gain: 0.14 });

    // 2. Heavy Clash Bell / Cymbal ring (slightly delayed for dramatic hit-stop breath)
    this._playTone(ctx, { type: 'sine', freq: 880, freqEnd: 872, duration: 1.35, gain: 0.12, delay: 0.085 });
    this._playTone(ctx, { type: 'triangle', freq: 1765, freqEnd: 1748, duration: 1.15, gain: 0.08, delay: 0.085 });
    this._playTone(ctx, { type: 'sine', freq: 2642, freqEnd: 2620, duration: 0.9, gain: 0.05, delay: 0.085 });
    this._playNoiseBurst(ctx, { duration: 0.55, freq: 6200, q: 1.1, filterType: 'highpass', gain: 0.075, delay: 0.085 });

    // 3. Golden Emotion Level-Up harp/choir arpeggio
    const arp = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0];
    arp.forEach((freq, i) => {
      this._playTone(ctx, { type: 'sine', freq, duration: 0.95, gain: 0.06, delay: 0.14 + i * 0.065 });
      this._playTone(ctx, { type: 'triangle', freq: freq * 2, duration: 0.45, gain: 0.018, delay: 0.14 + i * 0.065 });
    });
  }

  /**
   * Limbus Company 3-stage STAGGER threshold break SFX:
   * Layer A: Kinetic waveshaped sub-thud + armor/shield crack
   * Layer B: Cold metallic-glass threshold bell fracture (single / double / triple strikes for +, ++)
   * Layer C: Cascading tempered-glass shards
   * Layer D: Official Limbus Company LCB Sinner stagger .wav clip (when localSfxEnabled & preloaded)
   * @param {{ level?: number, sinnerId?: string|null }} [opts]
   */
  playLimbusStagger({ level = 1, sinnerId = null } = {}) {
    if (this._tryPlayCustom('badAnswer', 0.9)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    const stage = Math.max(1, Math.min(3, Number(level) || 1));
    const pitchMult = stage === 1 ? 1.0 : stage === 2 ? 1.12 : 1.25;
    const now = ctx.currentTime;

    // Layer A: Waveshaped sub-impact + sharp mid-high armor crack
    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(178, now);
    subOsc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    const shaper = ctx.createWaveShaper();
    shaper.curve = this._createSoftClipCurve(18);
    shaper.oversample = '2x';
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.2 + stage * 0.025, now + 0.01);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    subOsc.connect(shaper);
    shaper.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(now);
    subOsc.stop(now + 0.26);

    this._playTone(ctx, { type: 'triangle', freq: 840 * pitchMult, freqEnd: 150, duration: 0.065, gain: 0.14 });
    this._playNoiseBurst(ctx, { duration: 0.05, freq: 1650, q: 2.4, filterType: 'bandpass', gain: 0.15 });

    // Layer B: Cold metallic-glass threshold bell fracture (multi-hit for STAGGER+ / STAGGER++)
    const bellPartials = [1174.66, 1661.22, 2489.02, 3322.44, 4698.63];
    const strikeDelays = stage >= 3 ? [0, 0.045, 0.09] : stage === 2 ? [0, 0.045] : [0];
    strikeDelays.forEach((baseDelay, hitIdx) => {
      const hitGainScale = hitIdx === 0 ? 1.0 : 0.72;
      bellPartials.forEach((freq, idx) => {
        const scaledFreq = freq * pitchMult * (1 + hitIdx * 0.04);
        this._playTone(ctx, {
          type: idx % 2 === 0 ? 'sine' : 'triangle',
          freq: scaledFreq,
          freqEnd: scaledFreq * 0.96,
          duration: 0.36 - idx * 0.045,
          gain: (0.075 / (idx * 0.55 + 1)) * hitGainScale,
          delay: baseDelay,
        });
      });
    });

    // Layer C: Cascading tempered-glass shards
    [0.015, 0.045, 0.085, 0.13, 0.18, 0.24].forEach((d, idx) => {
      const shardFreq = (3600 + (idx % 4) * 1250) * (pitchMult * 0.96);
      this._playNoiseBurst(ctx, {
        duration: 0.075 + (idx % 3) * 0.025,
        freq: shardFreq,
        q: 4.5,
        filterType: idx % 2 === 0 ? 'highpass' : 'bandpass',
        gain: 0.095 - idx * 0.008,
        delay: d,
      });
      this._playTone(ctx, {
        type: 'triangle',
        freq: (3200 - idx * 340 + Math.random() * 220) * pitchMult,
        freqEnd: 1150 - idx * 80,
        duration: 0.095,
        gain: 0.036,
        delay: d,
      });
    });

    // Layer D: Official Limbus Company LCB Sinner stagger WAV clip
    if (this.localSfxEnabled && sinnerId) {
      const normalizedId = sinnerId === 'meursault-past' ? 'meursault' : sinnerId;
      const sampleBuf = this.sinnerStaggerBuffers.get(normalizedId);
      if (sampleBuf) {
        try {
          const src = ctx.createBufferSource();
          src.buffer = sampleBuf;
          const sg = ctx.createGain();
          sg.gain.value = 0.78;
          src.connect(sg);
          sg.connect(this.masterGain);
          src.start(now + 0.025);
        } catch {
          // ignore playback errors
        }
      }
    }
  }

  playBadAnswer(opts = {}) {
    this.playLimbusStagger(opts);
  }

  playFootstep(cantoId = 'canto-1') {
    if (this._tryPlayCustom(`footstep_${cantoId}`, 0.45)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const prof = CANTO_FOOTSTEP_PROFILES[cantoId] || CANTO_FOOTSTEP_PROFILES['canto-1'];
    const jitter = 0.92 + Math.random() * 0.16;

    // Step thump body
    this._playTone(ctx, {
      type: prof.type === 'silk' ? 'sine' : 'triangle',
      freq: (prof.type === 'silk' ? 620 : 128) * jitter,
      freqEnd: prof.type === 'silk' ? 380 * jitter : 58,
      duration: prof.tail,
      gain: prof.gain * (prof.type === 'silk' ? 0.52 : 0.72),
    });

    // Environmental texture resonance
    this._playNoiseBurst(ctx, {
      duration: prof.tail,
      freq: prof.baseFreq * jitter,
      q: prof.q,
      filterType: prof.type === 'ice' || prof.type === 'glass' ? 'highpass' : 'bandpass',
      gain: prof.gain * 0.55,
    });
  }

  /**
   * Ascending harmonic brass/bell chime played as the walking Sinner crosses
   * each Threat Scale gate (I..VII) during a descent dive.
   * @param {number} gateIndex 1..7
   * @param {boolean} [isFinalTarget]
   */
  playThreatGateChime(gateIndex = 1, isFinalTarget = false) {
    if (this._tryPlayCustom(`gate_${gateIndex}`, 0.55)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    const scaleHz = [329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 880.0];
    const idx = Math.max(0, Math.min(6, (Number(gateIndex) || 1) - 1));
    const freq = scaleHz[idx];

    // Subtle brass tick latch
    this._playNoiseBurst(ctx, {
      duration: isFinalTarget ? 0.065 : 0.032,
      freq: 2200 + idx * 280,
      q: 3.6,
      filterType: 'bandpass',
      gain: isFinalTarget ? 0.095 : 0.045,
    });

    // Bell harmonic ping
    this._playTone(ctx, {
      type: 'triangle',
      freq,
      freqEnd: freq * 0.996,
      duration: isFinalTarget ? 0.68 : 0.28,
      gain: isFinalTarget ? 0.11 : 0.055,
    });
    this._playTone(ctx, {
      type: 'sine',
      freq: freq * 2,
      duration: isFinalTarget ? 0.52 : 0.18,
      gain: isFinalTarget ? 0.045 : 0.02,
    });

    if (isFinalTarget) {
      // Caliper clamp lock resonance + triad bloom (extra crimson-gold shimmer on gate 7)
      this._playTone(ctx, { type: 'sawtooth', freq: freq * 0.5, freqEnd: freq * 0.49, duration: 0.16, gain: 0.045, delay: 0.03 });
      this._playTone(ctx, { type: 'sine', freq: freq * 1.5, duration: 0.72, gain: 0.042, delay: 0.04 });
      if (gateIndex >= 7) {
        this._playTone(ctx, { type: 'triangle', freq: 1174.66, duration: 1.0, gain: 0.055, delay: 0.07 });
        this._playTone(ctx, { type: 'sine', freq: 1760.0, duration: 1.2, gain: 0.038, delay: 0.11 });
      }
    }
  }

  /**
   * Soft parchment sweep + warm brass harmonic shimmer for category switches & dealt pages.
   */
  playPageVeil() {
    if (this._tryPlayCustom('pageVeil', 0.5)) return;
    const ctx = this._ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.setTargetAtTime(2800, now, 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.setTargetAtTime(0.055, now, 0.025);
    g.gain.setTargetAtTime(0.0001, now + 0.14, 0.08);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.55);

    this._playTone(ctx, { type: 'sine', freq: 523.25, freqEnd: 587.33, duration: 0.32, gain: 0.03, delay: 0.05 });
  }

  /**
   * Low-passed abyssal wind-ash swell with smooth setTargetAtTime envelope for Canto crossfades.
   */
  playCantoCurtain() {
    if (this._tryPlayCustom('cantoCurtain', 0.65)) return;
    const ctx = this._ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.8;
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.setTargetAtTime(1100, now + 0.08, 0.25);
    filter.frequency.setTargetAtTime(260, now + 0.72, 0.35);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.setTargetAtTime(0.075, now + 0.04, 0.22);
    g.gain.setTargetAtTime(0.0001, now + 0.78, 0.32);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 1.9);

    this._playTone(ctx, { type: 'triangle', freq: 196, freqEnd: 146.83, duration: 1.15, gain: 0.032, delay: 0.08 });
  }

  /**
   * Resonant double-brass archive seal chord for Prompt 7 -> End-of-Run Summary curtain sweep.
   */
  playReceptionCompleteCurtain() {
    if (this._tryPlayCustom('receptionComplete', 0.8)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const chord = [220, 293.66, 369.99, 440, 587.33];
    chord.forEach((freq, idx) => {
      this._playTone(ctx, {
        type: idx < 2 ? 'triangle' : 'sine',
        freq,
        duration: 1.35,
        gain: idx < 2 ? 0.055 : 0.04,
        delay: idx * 0.055,
      });
    });
    this._playNoiseBurst(ctx, { duration: 0.38, freq: 3200, q: 1.2, filterType: 'bandpass', gain: 0.04, delay: 0.08 });
  }
}
