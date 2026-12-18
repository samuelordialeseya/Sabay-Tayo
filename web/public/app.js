/* ==========================================================
   SABAY TAYO? — VISUAL NOVEL WEB / PWA ENGINE
   ========================================================== */

(() => {
  const D = window.SabayData;

  // ==================== STORAGE KEYS & PREFERENCES ====================
  const LEGACY_AUDIO_KEY = 'sabay_tayo_audio_prefs_v1';
  const PREFS_KEY = 'sabay_tayo_prefs_v2';
  const AUTOSAVE_KEY = 'sabay_tayo_autosave_v1';
  const PROFILE_KEY = 'sabay_tayo_profile_v1';
  const SEEN_KEY = 'sabay_tayo_seen_v1';
  const ENDINGS_KEY = 'sabay_tayo_endings_v1';

  const systemReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function getDefaultPrefs() {
    return {
      master: 1.0,
      music: 1.0,
      ambient: 1.0,
      voice: 1.0,
      sfx: 1.0,
      muted: false,
      musicMuted: false,
      voiceDucking: true,
      textSpeed: 'normal',
      autoSpeed: 'normal',
      typeBlip: false,
      showMomentum: false,
      skipUnread: false,
      textSize: 'standard',
      boxOpacity: 'translucent',
      reducedMotion: systemReducedMotion()
    };
  }

  const clamp01 = (val, fallback) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(1, n));
  };

  function loadUnifiedPrefs() {
    const defaults = getDefaultPrefs();
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          master: clamp01(p.master, defaults.master),
          music: clamp01(p.music, defaults.music),
          ambient: clamp01(p.ambient, defaults.ambient),
          voice: clamp01(p.voice, defaults.voice),
          sfx: clamp01(p.sfx, defaults.sfx),
          muted: Boolean(p.muted),
          musicMuted: Boolean(p.musicMuted),
          voiceDucking: p.voiceDucking !== undefined ? Boolean(p.voiceDucking) : true,
          textSpeed: ['slow', 'normal', 'fast', 'instant'].includes(p.textSpeed) ? p.textSpeed : 'normal',
          autoSpeed: ['relaxed', 'normal', 'brisk'].includes(p.autoSpeed) ? p.autoSpeed : 'normal',
          typeBlip: Boolean(p.typeBlip),
          showMomentum: Boolean(p.showMomentum),
          skipUnread: Boolean(p.skipUnread),
          textSize: ['standard', 'large'].includes(p.textSize) ? p.textSize : 'standard',
          boxOpacity: ['translucent', 'solid'].includes(p.boxOpacity) ? p.boxOpacity : 'translucent',
          reducedMotion: p.reducedMotion !== undefined ? Boolean(p.reducedMotion) : defaults.reducedMotion
        };
      }
      // Migrate legacy v1 audio prefs if present
      const legacy = localStorage.getItem(LEGACY_AUDIO_KEY);
      if (legacy) {
        const p = JSON.parse(legacy);
        const migrated = {
          ...defaults,
          master: clamp01(p.master, defaults.master),
          music: clamp01(p.music, defaults.music),
          ambient: clamp01(p.ambient, defaults.ambient),
          voice: clamp01(p.voice, defaults.voice),
          sfx: clamp01(p.sfx, defaults.sfx),
          muted: Boolean(p.muted),
          musicMuted: Boolean(p.musicMuted),
          voiceDucking: p.voiceDucking !== undefined ? Boolean(p.voiceDucking) : true
        };
        localStorage.setItem(PREFS_KEY, JSON.stringify(migrated));
        return migrated;
      }
    } catch {
      // Ignore storage errors
    }
    return defaults;
  }

  let prefs = loadUnifiedPrefs();

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  function isReducedMotion() {
    return Boolean(prefs.reducedMotion || systemReducedMotion());
  }

  function applyDisplayPrefs() {
    const targets = [document.documentElement, document.getElementById('app')];
    targets.forEach((el) => {
      if (!el) return;
      el.dataset.textSize = prefs.textSize;
      el.dataset.boxOpacity = prefs.boxOpacity;
      el.dataset.reducedMotion = String(Boolean(prefs.reducedMotion));
    });
    const hud = document.getElementById('hud-momentum');
    if (hud) hud.classList.toggle('hidden', !prefs.showMomentum);
  }

  // ==================== AUDIO MANAGER (WEB AUDIO MULTI-BUS MIXER) ====================
  class AudioEngine {
    constructor(getPrefs) {
      this.getPrefs = getPrefs;
      this.unlocked = false;
      this.currentBgmUrl = null;
      this.ambientActive = false;
      this.isDucking = false;
      this.bgmSwitchToken = 0;
      this.lastHoverAt = 0;

      // Base reference levels (at 100% user slider)
      this.BASE_BGM = 0.085;
      this.musicTrim = new Map([
        ['bgm_ending_lovers.mp3', 0.37],
        ['closer_acoustic.mp3', 0.74],
        ['bgm_cold_melancholy.mp3', 0.73]
      ]);
      this.voiceToken = 0;
      this.effectGeneration = 0;
      this.resumeVoice = false;
      this.BASE_AMBIENT = 0.065;
      this.BASE_VOICE = 0.95;

      this.bgm = new Audio();
      this.bgm.loop = true;
      this.bgm.preload = 'auto';

      this.ambient = new Audio(D.BGM.AMBIENT);
      this.ambient.loop = true;
      this.ambient.preload = 'auto';

      this.voice = new Audio();
      this.voice.preload = 'auto';

      this.ctx = null;
      this.masterGain = null;
      this.bgmGain = null;
      this.ambientGain = null;
      this.voiceGain = null;
      this.sfxGain = null;
      this.compressor = null;
      this.usingWebAudio = false;
      this.sfxBuffers = new Map();
      this.sfxLoading = new Map();

      this.voice.addEventListener('ended', () => this.setDucking(false));
      this.voice.addEventListener('error', () => this.setDucking(false));

      this.applyFallbackVolumes();
    }

    get prefs() {
      return this.getPrefs();
    }

    initWebAudio() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -3;
        this.compressor.knee.value = 6;
        this.compressor.ratio.value = 8;
        this.compressor.attack.value = 0.003;
        this.compressor.release.value = 0.15;

        this.masterGain = this.ctx.createGain();
        this.bgmGain = this.ctx.createGain();
        this.ambientGain = this.ctx.createGain();
        this.voiceGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.bgmGain.connect(this.masterGain);
        this.ambientGain.connect(this.masterGain);
        this.voiceGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);

        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);

        this.ctx.createMediaElementSource(this.bgm).connect(this.bgmGain);
        this.ctx.createMediaElementSource(this.ambient).connect(this.ambientGain);
        this.ctx.createMediaElementSource(this.voice).connect(this.voiceGain);

        this.bgm.volume = 1.0;
        this.ambient.volume = 1.0;
        this.voice.volume = 1.0;
        this.usingWebAudio = true;

        this.applyGains(true);
        this.preloadAllSfx();
      } catch {
        this.usingWebAudio = false;
        this.applyFallbackVolumes();
      }
    }

    unlock() {
      this.initWebAudio();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.unlocked) {
        this.unlocked = true;
        if (this.currentBgmUrl && !this.prefs.muted && !this.prefs.musicMuted && this.bgm.paused && !document.hidden) {
          this.bgm.play().catch(() => {});
        }
        if (this.ambientActive && !this.prefs.muted && this.ambient.paused && !document.hidden) {
          this.ambient.play().catch(() => {});
        }
      }
    }

    preloadAllSfx() {
      if (!this.usingWebAudio) return;
      Object.values(D.SFX).forEach((url) => this.loadSfxBuffer(url));
    }

    loadSfxBuffer(url) {
      if (!this.usingWebAudio || !url) return Promise.resolve(null);
      if (this.sfxBuffers.has(url)) return Promise.resolve(this.sfxBuffers.get(url));
      if (this.sfxLoading.has(url)) return this.sfxLoading.get(url);

      const p = fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((buf) => (buf ? this.ctx.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) this.sfxBuffers.set(url, decoded);
          this.sfxLoading.delete(url);
          return decoded;
        })
        .catch(() => {
          this.sfxLoading.delete(url);
          return null;
        });

      this.sfxLoading.set(url, p);
      return p;
    }

    getEffectiveBgmGain() {
      if (this.prefs.muted || this.prefs.musicMuted) return 0;
      const duck = (this.isDucking && this.prefs.voiceDucking) ? 0.42 : 1.0;
      const filename = (this.currentBgmUrl || '').split('/').pop();
      return (this.musicTrim.get(filename) || 1) * this.BASE_BGM * this.prefs.music * duck;
    }

    getEffectiveAmbientGain() {
      if (this.prefs.muted) return 0;
      const duck = (this.isDucking && this.prefs.voiceDucking) ? 0.60 : 1.0;
      return this.BASE_AMBIENT * this.prefs.ambient * duck;
    }

    getEffectiveVoiceGain() {
      if (this.prefs.muted) return 0;
      return this.BASE_VOICE * this.prefs.voice;
    }

    getEffectiveSfxGain() {
      if (this.prefs.muted) return 0;
      return this.prefs.sfx;
    }

    applyFallbackVolumes() {
      if (this.usingWebAudio) return;
      const m = this.prefs.muted ? 0 : this.prefs.master;
      this.bgm.muted = this.prefs.muted || this.prefs.musicMuted;
      this.ambient.muted = this.prefs.muted;
      this.voice.muted = this.prefs.muted;
      this.bgm.volume = Math.max(0, Math.min(1, this.getEffectiveBgmGain() * m));
      this.ambient.volume = Math.max(0, Math.min(1, this.getEffectiveAmbientGain() * m));
      this.voice.volume = Math.max(0, Math.min(1, this.getEffectiveVoiceGain() * m));
    }

    applyGains(immediate = false) {
      if (!this.usingWebAudio || !this.ctx) {
        this.applyFallbackVolumes();
        return;
      }
      const now = this.ctx.currentTime;
      const tau = immediate ? 0.01 : 0.06;

      this.bgm.muted = this.prefs.muted || this.prefs.musicMuted;
      this.ambient.muted = this.prefs.muted;
      this.voice.muted = this.prefs.muted;

      const masterTarget = this.prefs.muted ? 0 : this.prefs.master;
      this.masterGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.cancelScheduledValues(now);
      this.voiceGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.cancelScheduledValues(now);

      this.masterGain.gain.setTargetAtTime(masterTarget, now, tau);
      this.bgmGain.gain.setTargetAtTime(this.getEffectiveBgmGain(), now, tau);
      this.ambientGain.gain.setTargetAtTime(this.getEffectiveAmbientGain(), now, tau);
      this.voiceGain.gain.setTargetAtTime(this.getEffectiveVoiceGain(), now, tau);
      this.sfxGain.gain.setTargetAtTime(this.getEffectiveSfxGain(), now, tau);
    }

    setDucking(active) {
      if (this.isDucking === active) return;
      this.isDucking = active;
      if (!this.usingWebAudio || !this.ctx) {
        this.applyFallbackVolumes();
        return;
      }
      const now = this.ctx.currentTime;
      const tau = active ? 0.08 : 0.22;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setTargetAtTime(this.getEffectiveBgmGain(), now, tau);
      this.ambientGain.gain.setTargetAtTime(this.getEffectiveAmbientGain(), now, tau);
    }

    setChannelVolume(channel, value01) {
      if (!(channel in this.prefs)) return;
      this.prefs[channel] = clamp01(value01, 1.0);
      savePrefs();
      this.applyGains(false);
    }

    setVoiceDucking(enabled) {
      this.prefs.voiceDucking = Boolean(enabled);
      savePrefs();
      this.applyGains(false);
    }

    setMuted(m) {
      this.prefs.muted = Boolean(m);
      savePrefs();
      this.applyGains(false);
      if (!this.prefs.muted && this.unlocked && !document.hidden) {
        if (this.currentBgmUrl && !this.prefs.musicMuted && this.bgm.paused) {
          this.bgm.play().catch(() => {});
        }
        if (this.ambientActive && this.ambient.paused) {
          this.ambient.play().catch(() => {});
        }
      }
    }

    toggleMute() {
      this.setMuted(!this.prefs.muted);
    }

    switchBgm(url, fadeInMs = 500) {
      if (!url || this.currentBgmUrl === url) return;
      const token = ++this.bgmSwitchToken;
      const hadTrack = Boolean(this.currentBgmUrl && !this.bgm.paused);
      this.currentBgmUrl = url;

      const startNextTrack = () => {
        if (token !== this.bgmSwitchToken) return;
        this.bgm.pause();
        this.bgm.src = url;
        this.bgm.currentTime = 0;
        this.bgm.muted = this.prefs.muted || this.prefs.musicMuted;

        if (this.usingWebAudio && this.ctx && fadeInMs > 0) {
          const now = this.ctx.currentTime;
          this.bgmGain.gain.cancelScheduledValues(now);
          this.bgmGain.gain.setValueAtTime(0.0, now);
          this.bgmGain.gain.linearRampToValueAtTime(this.getEffectiveBgmGain(), now + fadeInMs / 1000);
        } else {
          this.applyGains(true);
        }

        if (this.unlocked && !document.hidden) {
          this.bgm.play().catch(() => {});
        }
      };

      if (hadTrack && this.usingWebAudio && this.ctx) {
        const now = this.ctx.currentTime;
        this.bgmGain.gain.cancelScheduledValues(now);
        this.bgmGain.gain.setTargetAtTime(0.0, now, 0.08);
        setTimeout(startNextTrack, 220);
      } else {
        startNextTrack();
      }
    }

    stopBgm(fadeMs = 280) {
      this.bgmSwitchToken++;
      this.currentBgmUrl = null;
      if (this.usingWebAudio && this.ctx && !this.bgm.paused && fadeMs > 0) {
        const now = this.ctx.currentTime;
        this.bgmGain.gain.cancelScheduledValues(now);
        this.bgmGain.gain.setTargetAtTime(0.0, now, fadeMs / 3000);
        const token = this.bgmSwitchToken;
        setTimeout(() => {
          if (token === this.bgmSwitchToken) this.bgm.pause();
        }, fadeMs);
      } else {
        this.bgm.pause();
      }
    }

    startAmbient() {
      this.ambientActive = true;
      this.applyGains(false);
      if (this.unlocked && !document.hidden) {
        this.ambient.play().catch(() => {});
      }
    }

    stopAmbient() {
      this.ambientActive = false;
      this.ambient.pause();
    }

    playVoice(url) {
      this.stopVoice();
      if (!url || this.prefs.muted || this.prefs.voice <= 0.001) return;
      const token = this.voiceToken;
      this.voice.src = url;
      this.voice.currentTime = 0;
      this.voice.muted = this.prefs.muted;
      this.setDucking(true);
      this.voice.play().catch(() => {
        if (this.voiceToken === token) this.setDucking(false);
      });
    }

    stopVoice() {
      this.voiceToken++;
      this.resumeVoice = false;
      this.setDucking(false);
      this.voice.pause();
      this.voice.currentTime = 0;
    }

    playSfx(url, gainScale = 0.5) {
      if (!url || this.prefs.muted || this.prefs.sfx <= 0.001 || !this.unlocked) return;

      if (this.usingWebAudio && this.ctx) {
        const generation = this.effectGeneration;
        const playBuf = (buffer) => {
          if (!buffer || this.prefs.muted || this.effectGeneration !== generation || document.hidden) return;
          const src = this.ctx.createBufferSource();
          src.buffer = buffer;
          const g = this.ctx.createGain();
          g.gain.value = Math.max(0, Math.min(1.5, gainScale));
          src.connect(g);
          g.connect(this.sfxGain);
          src.start(0);
        };
        const cached = this.sfxBuffers.get(url);
        if (cached) {
          playBuf(cached);
        } else {
          this.loadSfxBuffer(url).then(playBuf);
        }
        return;
      }

      const clip = new Audio(url);
      clip.volume = Math.max(0, Math.min(1, gainScale * this.prefs.sfx * this.prefs.master));
      clip.play().catch(() => {});
    }

    playHover() {
      const now = performance.now();
      if (now - this.lastHoverAt < 60) return;
      this.lastHoverAt = now;
      this.playSfx(D.SFX.HOVER, 0.14);
    }

    handleVisibilityHidden() {
      if (!this.bgm.paused) this.bgm.pause();
      if (!this.ambient.paused) this.ambient.pause();
      if (!this.voice.paused) {
        this.resumeVoice = true;
        this.voice.pause();
      }
    }

    handleVisibilityVisible() {
      if (!this.unlocked) return;
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.resumeVoice && !this.prefs.muted && this.prefs.voice > 0.001) {
        this.resumeVoice = false;
        const token = this.voiceToken;
        this.voice.play().catch(() => {
          if (token === this.voiceToken) this.setDucking(false);
        });
      }
      if (this.currentBgmUrl && !this.prefs.muted && !this.prefs.musicMuted) {
        this.bgm.play().catch(() => {});
      }
      if (this.ambientActive && !this.prefs.muted) {
        this.ambient.play().catch(() => {});
      }
    }
  }

  // ==================== PERSISTENT COLLECTIONS (SEEN / ENDINGS / PROFILE / AUTOSAVE) ====================
  function loadSeenSet() {
    try {
      const raw = localStorage.getItem(SEEN_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  const seenBeats = loadSeenSet();

  function markBeatSeen(key) {
    if (!key || seenBeats.has(key)) return;
    seenBeats.add(key);
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify([...seenBeats]));
    } catch {
      // Ignore storage errors
    }
  }

  function loadUnlockedEndings() {
    try {
      const raw = localStorage.getItem(ENDINGS_KEY);
      const obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === 'object' ? obj : {};
    } catch {
      return {};
    }
  }

  let unlockedEndings = loadUnlockedEndings();

  function saveUnlockedEnding(outcome) {
    const existing = unlockedEndings[outcome.id];
    unlockedEndings[outcome.id] = {
      unlockedAt: existing?.unlockedAt || new Date().toISOString(),
      playerName: state.playerName,
      bestStats: {
        trust: state.stats.trust,
        attraction: state.stats.attraction,
        respect: state.stats.respect,
        annoyance: state.stats.annoyance
      }
    };
    try {
      localStorage.setItem(ENDINGS_KEY, JSON.stringify(unlockedEndings));
    } catch {
      // Ignore storage errors
    }
    updateStampbookCounts();
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      const p = raw ? JSON.parse(raw) : null;
      if (p && typeof p === 'object') return p;
    } catch {}
    return { playerName: '', playerPronouns: 'THEY_THEM', strangerPronouns: 'SHE_HER' };
  }

  function saveProfile(playerName, playerPronouns, strangerPronouns) {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify({ playerName, playerPronouns, strangerPronouns }));
    } catch {}
  }

  function loadAutoSave() {
    try {
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !data.sceneId || !D.SCENES[data.sceneId]) return null;
      return data;
    } catch {
      return null;
    }
  }

  function writeAutoSave() {
    if (!screenEncounter.classList.contains('screen-active')) return;
    try {
      const payload = {
        playerName: state.playerName,
        playerPronouns: state.playerPronouns,
        strangerPronouns: state.strangerPronouns,
        sceneId: state.sceneId,
        beatIndex: state.beatIndex,
        stats: { ...state.stats },
        momentum: state.momentum,
        strangerNameKnown: state.strangerNameKnown,
        s08Variant: state.s08Variant,
        pendingNextSceneId: state.pendingNextSceneId,
        showingChoices: state.showingChoices,
        activeChoiceIndex: state.activeChoiceIndex,
        preChoiceMomentum: state.preChoiceMomentum,
        choiceOrders: state.choiceOrders,
        warmSmileVariant: state.warmSmileVariant,
        backlog: state.backlog.slice(-120)
      };
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(payload));
      syncContinueButton();
    } catch {
      // Ignore storage quota errors
    }
  }

  function clearAutoSave() {
    try {
      localStorage.removeItem(AUTOSAVE_KEY);
    } catch {}
    syncContinueButton();
  }

  // ==================== GAME STATE ====================
  const audio = new AudioEngine(() => prefs);
  let state = createInitialState('Sam', 'THEY_THEM', 'SHE_HER');

  function createInitialState(playerName, playerPronouns, strangerPronouns) {
    return {
      playerName,
      playerPronouns,
      strangerName: 'Amara',
      strangerPronouns,
      strangerNameKnown: false,
      stats: {
        trust: 40,
        attraction: 30,
        respect: 40,
        annoyance: 10,
        exchangedInstagram: false,
        rodeToLucena: false,
        strangerWalkedOut: false
      },
      momentum: 0,
      sceneId: 'S01',
      s08Variant: 'STANDARD',
      beats: [],
      cues: [],
      beatIndex: 0,
      pendingNextSceneId: null,
      showingChoices: false,
      activeChoiceIndex: null,
      preChoiceMomentum: 0,
      choiceOrders: {},
      autoMode: false,
      skipMode: false,
      uiHidden: false,
      warmSmileVariant: 2,
      backlog: [],
      history: []
    };
  }

  // Runtime timers & flags
  let typingTimer = null;
  let typingFullText = '';
  let typingPos = 0;
  let isTyping = false;
  let autoTimer = null;
  let skipTimer = null;
  let previewTimer = null;
  let toastTimer = null;
  let isTransitioning = false;
  let endingShowingResults = false;
  let currentOutcome = null;
  let deferredInstallPrompt = null;
  let pendingConfirmAction = null;

  // ==================== DOM REFS ====================
  const $ = (id) => document.getElementById(id);
  const screenStart = $('screen-start');
  const screenEncounter = $('screen-encounter');
  const screenEnding = $('screen-ending');
  const curtain = $('screen-curtain');

  // ==================== TOAST ====================
  function showToast(message, durationMs = 2400) {
    const pill = $('toast-pill');
    if (!pill) return;
    clearTimeout(toastTimer);
    pill.textContent = message;
    pill.classList.remove('hidden');
    toastTimer = setTimeout(() => {
      pill.classList.add('hidden');
    }, durationMs);
  }

  // ==================== TEXT & DIALOGUE HELPERS ====================
  const cap = (w) => (w ? w[0].toUpperCase() + w.slice(1) : '');

  function formatScript(raw) {
    if (!raw) return '';
    const pp = D.PRONOUNS[state.playerPronouns] || D.PRONOUNS.THEY_THEM;
    const sp = D.PRONOUNS[state.strangerPronouns] || D.PRONOUNS.SHE_HER;
    return raw
      .replaceAll('{They}', cap(pp.subject)).replaceAll('{they}', pp.subject)
      .replaceAll('{Them}', cap(pp.object)).replaceAll('{them}', pp.object)
      .replaceAll('{Their}', cap(pp.possessive)).replaceAll('{their}', pp.possessive)
      .replaceAll('{S_they}', cap(sp.subject)).replaceAll('{s_they}', sp.subject)
      .replaceAll('{S_them}', cap(sp.object)).replaceAll('{s_them}', sp.object)
      .replaceAll('{S_their}', cap(sp.possessive)).replaceAll('{s_their}', sp.possessive)
      .replaceAll('{player}', state.playerName)
      .replaceAll('{seatmate}', state.strangerName);
  }

  function strangerDisplayName() {
    return state.strangerNameKnown ? state.strangerName : 'Stranger';
  }

  function parseLineToBeat(rawLine) {
    const formatted = formatScript(rawLine.trim());
    if (formatted.startsWith('You: ')) {
      return { speaker: state.playerName || 'You', role: 'player', text: formatted.slice(5).trim() };
    }
    if (formatted.startsWith('Stranger: ')) {
      return { speaker: strangerDisplayName(), role: 'stranger', text: formatted.slice(10).trim() };
    }
    if (formatted.startsWith('Conductor: ')) {
      return { speaker: 'Conductor', role: 'conductor', text: formatted.slice(11).trim() };
    }
    return { speaker: 'Narrator', role: 'narrator', text: formatted };
  }

  function stripOuterParens(text) {
    if (text && text.length >= 2 && text.startsWith('(') && text.endsWith(')')) {
      let depth = 0;
      for (let i = 0; i < text.length; i++) {
        if (text[i] === '(') depth++;
        else if (text[i] === ')') {
          depth--;
          if (depth === 0 && i < text.length - 1) return text;
        }
      }
      return text.slice(1, -1).trim();
    }
    return text;
  }

  function splitReactionBeats(formattedReaction) {
    const beats = [];
    if (!formattedReaction || !formattedReaction.trim()) return beats;
    const text = formattedReaction.trim();
    const sName = strangerDisplayName();

    if (!text.includes('"')) {
      const isNarr = /^(You |She |He |They |\()/.test(text);
      beats.push(isNarr
        ? { speaker: 'Narrator', role: 'narrator', text: stripOuterParens(text) }
        : { speaker: sName, role: 'stranger', text }
      );
      return beats;
    }

    let pos = 0;
    while (pos < text.length) {
      const openQ = text.indexOf('"', pos);
      if (openQ === -1) {
        const tail = stripOuterParens(text.slice(pos).trim());
        if (tail) beats.push({ speaker: 'Narrator', role: 'narrator', text: tail });
        break;
      }
      if (openQ > pos) {
        const before = stripOuterParens(text.slice(pos, openQ).trim());
        if (before) beats.push({ speaker: 'Narrator', role: 'narrator', text: before });
      }
      const closeQ = text.indexOf('"', openQ + 1);
      if (closeQ === -1) {
        const rest = text.slice(openQ + 1).trim();
        if (rest) beats.push({ speaker: sName, role: 'stranger', text: rest });
        break;
      }
      const spoken = text.slice(openQ + 1, closeQ).trim();
      if (spoken) beats.push({ speaker: sName, role: 'stranger', text: spoken });
      pos = closeQ + 1;
    }
    return beats;
  }

  function buildSceneBeatsAndCues(sceneId) {
    const scene = D.SCENES[sceneId];
    const beats = scene.lines.map((line, i) => {
      const beat = parseLineToBeat(line);
      beat.voice = D.resolveSceneVoice(sceneId, i, state.s08Variant);
      return beat;
    });
    const cues = scene.lines.map((_, i) => D.getSceneBeatCue(sceneId, i, state.momentum, state.s08Variant));
    return { beats, cues };
  }

  function buildChoiceBeatsAndCues(sceneId, choice, preMomentum) {
    const newBeats = [];
    const newCues = [];

    if (choice.spoken) {
      const rawText = formatScript(choice.text).replace(/^\[[^\]]+\]\s*/, '').replace(/^"|"$/g, '');
      const speakBeat = {
        speaker: state.playerName || 'You',
        role: 'player',
        text: rawText,
        voice: D.resolveChoiceSpeakVoice(sceneId, state.s08Variant, choice),
        isChoice: true
      };
      newBeats.push(speakBeat);
      newCues.push(D.getChoiceSpeakCue(choice, sceneId));
    }

    const reactionRaw = state.momentum >= 0 ? choice.warm : choice.cold;
    const formattedReaction = formatScript(reactionRaw);
    const reactionBeats = splitReactionBeats(formattedReaction);
    const baseReactionCue = D.getChoiceReactionCue(choice, formattedReaction, preMomentum, sceneId);

    let spokenIdx = 0;
    let strangerSpoke = false;
    reactionBeats.forEach((rb, idx) => {
      const cue = idx === 0
        ? { ...baseReactionCue }
        : { ...baseReactionCue, fx: null, playBrake: false, playHeadThud: false, playPhone: false };
      if (rb.role === 'stranger') {
        rb.voice = D.resolveChoiceReactionVoice(sceneId, state.s08Variant, choice, state.momentum, spokenIdx);
        spokenIdx += 1;
        strangerSpoke = true;
      } else if (strangerSpoke) {
        rb.keepVoice = true;
      }
      if (cue.femMood) {
        const ear = cue.femMood.endsWith('_earphones') ? '_earphones' : '';
        const base = ear ? cue.femMood.slice(0, -10) : cue.femMood;
        if (base === 'flustered' && (strangerSpoke || rb.role !== 'narrator')) cue.femMood = 'flustered_laugh' + ear;
        else if (base === 'neutral_talking' && rb.role === 'narrator') cue.femMood = 'neutral' + ear;
        else if (base === 'wincing_talking' && rb.role === 'narrator') cue.femMood = 'wince' + ear;
      }
      newBeats.push(rb);
      newCues.push(cue);
    });

    return { beats: newBeats, cues: newCues };
  }

  function applyS08Variant(variant) {
    if (variant === 'BLOCKED') D.SCENES.S08 = D.buildBlockedS08();
    else if (variant === 'LOVERS') D.SCENES.S08 = D.buildLoversS08();
    else D.SCENES.S08 = D.buildStandardS08();
  }

  // ==================== STATS & MOMENTUM ====================
  const clampStat = (v) => Math.max(0, Math.min(100, v));
  const clampMomentum = (v) => Math.max(-5, Math.min(5, v));

  function getMultiplier(m = state.momentum) {
    if (m >= 3) return 1.5;
    if (m <= -3) return 0.5;
    return 1.0;
  }

  function scaleGain(base) {
    if (base <= 0) return base;
    return Math.round(base * getMultiplier());
  }

  function applyChoiceEffect(choice) {
    const s = state.stats;
    switch (choice.tone) {
      case 'Sincere':
        s.trust = clampStat(s.trust + scaleGain(8));
        s.respect = clampStat(s.respect + scaleGain(3));
        state.momentum = clampMomentum(state.momentum + 1);
        break;
      case 'Sarcastic':
        if (state.momentum >= 2) {
          s.respect = clampStat(s.respect + scaleGain(3));
          s.attraction = clampStat(s.attraction + scaleGain(3));
          state.momentum = clampMomentum(state.momentum + 1);
        } else {
          s.annoyance = clampStat(s.annoyance + 6);
          state.momentum = clampMomentum(state.momentum - 1);
        }
        break;
      case 'Blunt':
        s.respect = clampStat(s.respect + scaleGain(6));
        s.trust = clampStat(s.trust - 2);
        s.annoyance = clampStat(s.annoyance + 4);
        state.momentum = clampMomentum(state.momentum - 1);
        break;
      case 'Flirty':
        s.attraction = clampStat(s.attraction + scaleGain(10));
        s.trust = clampStat(s.trust + scaleGain(2));
        if (s.respect < 30) {
          s.annoyance = clampStat(s.annoyance + 6);
          state.momentum = clampMomentum(state.momentum - 2);
        } else {
          state.momentum = clampMomentum(state.momentum + 1);
        }
        break;
      default:
        break;
    }
    if (choice.flag === 'exchangedInstagram') s.exchangedInstagram = true;
    if (choice.flag === 'rodeToLucena') s.rodeToLucena = true;
  }

  function updateMomentumHud() {
    const badge = $('hud-momentum');
    if (!badge) return;
    const sign = state.momentum > 0 ? '+' : '';
    badge.textContent = `Momentum: ${sign}${state.momentum} (${getMultiplier().toFixed(1)}x)`;
    badge.classList.remove('hud-momentum-warm', 'hud-momentum-cold');
    if (state.momentum >= 2) badge.classList.add('hud-momentum-warm');
    else if (state.momentum <= -2) badge.classList.add('hud-momentum-cold');
  }

  // ==================== SCREEN TRANSITIONS ====================
  function switchScreen(target, onReady, delay = 320) {
    if (isTransitioning || curtain.classList.contains('visible')) return;
    isTransitioning = true;
    curtain.classList.add('visible');
    setGameMenu(false);
    setSkipMode(false);
    setUiHidden(false);
    const wait = isReducedMotion() ? 0 : delay;
    setTimeout(() => {
      [screenStart, screenEncounter, screenEnding].forEach((s) => s.classList.remove('screen-active'));
      target.classList.add('screen-active');
      if (onReady) onReady();
      requestAnimationFrame(() => {
        curtain.classList.remove('visible');
        isTransitioning = false;
      });
    }, wait);
  }

  // ==================== START & SETUP ====================
  function updateSetupPreview() {
    const enteredName = $('input-player-name').value.trim().normalize('NFC');
    const name = validateName(enteredName) ? 'Sam' : enteredName;
    const pp = D.PRONOUNS[$('select-player-pronouns').value] || D.PRONOUNS.THEY_THEM;
    const sp = D.PRONOUNS[$('select-stranger-pronouns').value] || D.PRONOUNS.SHE_HER;
    $('setup-preview').textContent =
      `Preview: "${cap(sp.subject)} smiled at ${name} as ${pp.subject} settled into ${pp.possessive} seat beside ${sp.object}."`;
  }

  function validateName(raw) {
    const name = (raw || '').trim();
    if (!name) return 'Please enter your name before boarding.';
    if (name.length > 24) return 'Name must be 24 characters or shorter.';
    if (/\p{N}/u.test(name)) return 'Names cannot contain numbers.';
    if (/\p{Default_Ignorable_Code_Point}/u.test(name) || !/^(?:\p{L}\p{M}*)+(?: +(?:\p{L}\p{M}*)+)*$/u.test(name)) {
      return 'Use letters and spaces only.';
    }
    return null;
  }

  function trackEvent(name, params) {
    if (typeof window.trackGameEvent === 'function') {
      window.trackGameEvent(name, params);
    }
  }

  function recordStat(type, payload) {
    if (typeof window.recordFirebaseStat === 'function') {
      window.recordFirebaseStat(type, payload);
    }
  }

  function syncContinueButton() {
    const btn = $('btn-continue-commute');
    if (!btn) return;
    const hasSave = Boolean(loadAutoSave());
    btn.classList.toggle('hidden', !hasSave);
    if (!hasSave && btn.classList.contains('selected')) {
      btn.classList.remove('selected');
      $('btn-start-commute')?.classList.add('selected');
    }
  }

  function startNewEncounter(playerName, playerPronouns, strangerPronouns, mode = 'custom') {
    if (inputPaused() || isTransitioning) return;
    trackEvent('game_start', {
      mode,
      player_pronouns: playerPronouns,
      stranger_pronouns: strangerPronouns
    });
    recordStat('game_start');
    saveProfile(playerName, playerPronouns, strangerPronouns);
    audio.unlock();
    audio.playSfx(D.SFX.CLICK, 0.30);
    const setup = $('setup-panel');
    const stampTicket = !setup.classList.contains('hidden');
    if (stampTicket) {
      document.activeElement?.blur();
      setup.classList.add('ticket-stamped');
    }
    state = createInitialState(playerName, playerPronouns, strangerPronouns);
    D.SCENES.S08 = D.buildStandardS08();
    syncEncounterToggles();

    showStageIllustration(null, true);
    switchScreen(screenEncounter, () => {
      audio.startAmbient();
      audio.switchBgm(D.BGM.WARM);
      updateMomentumHud();
      loadScene('S01');
      setup.classList.remove('ticket-stamped');
    }, stampTicket ? 480 : 320);
  }

  function resumeSavedEncounter() {
    if (inputPaused() || isTransitioning) return;
    const saved = loadAutoSave();
    if (!saved) {
      syncContinueButton();
      return;
    }
    audio.unlock();
    audio.playSfx(D.SFX.CLICK, 0.30);

    state = createInitialState(
      saved.playerName || 'Sam',
      saved.playerPronouns || 'THEY_THEM',
      saved.strangerPronouns || 'SHE_HER'
    );
    state.sceneId = saved.sceneId;
    state.beatIndex = Number.isFinite(saved.beatIndex) ? saved.beatIndex : 0;
    state.stats = { ...state.stats, ...(saved.stats || {}) };
    state.momentum = Number.isFinite(saved.momentum) ? saved.momentum : 0;
    state.strangerNameKnown = Boolean(saved.strangerNameKnown);
    state.s08Variant = saved.s08Variant || 'STANDARD';
    state.pendingNextSceneId = saved.pendingNextSceneId || null;
    state.showingChoices = Boolean(saved.showingChoices);
    state.activeChoiceIndex = saved.activeChoiceIndex ?? null;
    state.preChoiceMomentum = Number.isFinite(saved.preChoiceMomentum) ? saved.preChoiceMomentum : 0;
    state.choiceOrders = saved.choiceOrders && typeof saved.choiceOrders === 'object' ? saved.choiceOrders : {};
    state.warmSmileVariant = saved.warmSmileVariant || 2;
    state.backlog = Array.isArray(saved.backlog) ? saved.backlog.slice(-120) : [];

    if (state.sceneId === 'S08') applyS08Variant(state.s08Variant);
    else D.SCENES.S08 = D.buildStandardS08();

    const scene = D.SCENES[state.sceneId];
    if (state.activeChoiceIndex !== null && scene.choices?.[state.activeChoiceIndex]) {
      const rebuilt = buildChoiceBeatsAndCues(state.sceneId, scene.choices[state.activeChoiceIndex], state.preChoiceMomentum);
      state.beats = rebuilt.beats;
      state.cues = rebuilt.cues;
    } else {
      const rebuilt = buildSceneBeatsAndCues(state.sceneId);
      state.beats = rebuilt.beats;
      state.cues = rebuilt.cues;
    }
    state.beatIndex = Math.max(0, Math.min(state.beatIndex, Math.max(0, state.beats.length - 1)));
    syncEncounterToggles();

    showStageIllustration(null, true);
    switchScreen(screenEncounter, () => {
      audio.startAmbient();
      if (state.sceneId === 'S03') audio.stopBgm(0);
      else if (state.sceneId === 'S05B' || state.sceneId === 'S06B' || ((state.sceneId === 'S07' || state.sceneId === 'S08') && state.momentum < 0)) {
        audio.switchBgm(D.BGM.COLD, 400);
      } else {
        audio.switchBgm(D.BGM.WARM, 400);
      }
      updateMomentumHud();
      $('choices-overlay').classList.add('hidden');
      renderCurrentBeat(true);
      if (state.showingChoices && scene.choices) showChoices(scene.choices);
    });
  }

  // ==================== STAGE RENDERING ====================
  function resolveFemSpriteUrl(mood, commit = true) {
    if (!mood) return null;
    const isEar = mood.endsWith('_earphones');
    const base = isEar ? mood.slice(0, -10) : mood;
    if (base === 'warm_smile') {
      const variant = state.warmSmileVariant === 1 ? 2 : 1;
      if (commit) state.warmSmileVariant = variant;
      const key = `warm_smile_${variant}${isEar ? '_earphones' : ''}`;
      return D.FEM_SPRITES[key] || D.FEM_SPRITES.neutral;
    }
    return D.FEM_SPRITES[mood] || D.FEM_SPRITES.neutral;
  }

  const beatTimeouts = new Set();
  function beatTimeout(callback, delay) {
    const id = setTimeout(() => {
      beatTimeouts.delete(id);
      callback();
    }, delay);
    beatTimeouts.add(id);
  }

  function triggerFx(el, cls, ms = 600) {
    if (!el || isReducedMotion()) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    beatTimeout(() => el.classList.remove(cls), ms);
  }

  const portraitFraming = new Map([
    [D.CG.BUS_STOP_WAIT, 'left'],
    [D.CG.BUS_STOP_WAIT1, 'left'],
    [D.CG.ASK_SEAT, 'center'],
    [D.CG.TRAFFIC_WINDOW, 'window'],
    [D.CG.QUIET_WINDOW, 'window'],
    [D.CG.WARM_SMILE, 'center']
  ]);

  let requestedCg = null;
  let cgRequest = 0;
  let activeCgId = 'cg-main';

  const stagedImages = new Map();

  function prepareStageImage(url, priority = 'low') {
    let asset = stagedImages.get(url);
    if (!asset) {
      const image = new Image();
      image.fetchPriority = priority;
      image.src = url;
      asset = { image, ready: false };
      asset.decoded = image.decode().then(() => {
        asset.ready = true;
        return true;
      }, () => {
        if (stagedImages.get(url) === asset) stagedImages.delete(url);
        return false;
      });
    } else if (priority === 'high') {
      asset.image.fetchPriority = 'high';
    }
    stagedImages.delete(url);
    stagedImages.set(url, asset);
    if (stagedImages.size > 40) stagedImages.delete(stagedImages.keys().next().value);
    return asset;
  }

  function primeUpcomingCue(cue) {
    if (!cue) return;
    const urls = cue.cg ? [cue.cg] : [
      cue.wide ? D.BG.WIDE : D.BG.CLOSEUP,
      cue.showMale && (D.MALE_SPRITES[cue.maleMood] || D.MALE_SPRITES.neutral),
      cue.showFem && resolveFemSpriteUrl(cue.femMood, false)
    ];
    for (const url of urls.filter(Boolean)) prepareStageImage(url);
  }

  async function showSprite(id, url) {
    const sprite = $(id);
    if (!sprite) return;
    sprite.dataset.requestedSrc = url;
    if (sprite.getAttribute('src') === url) return;
    const asset = prepareStageImage(url, 'high');
    const ready = asset.ready || await asset.decoded;
    if (!ready || sprite.dataset.requestedSrc !== url) return;
    sprite.src = url;
  }

  // Double-buffered ping-pong CG crossfade: zero 1-frame flash, pure GPU opacity.
  async function showStageIllustration(url, immediate) {
    if (!immediate && requestedCg === url) return;
    requestedCg = url;
    const request = ++cgRequest;
    const scene = $('cg-scene');
    const motion = !immediate && !isReducedMotion();

    scene.classList.toggle('instant', !motion);
    if (!url) {
      scene.classList.remove('visible');
      $('cg-main').classList.remove('cg-active');
      $('cg-crossfade').classList.remove('cg-active');
      return;
    }

    const asset = prepareStageImage(url, 'high');
    const ready = asset.ready || await asset.decoded;
    if (request !== cgRequest) return;
    if (!ready) {
      requestedCg = null;
      scene.classList.remove('visible');
      return;
    }

    const activeEl = $(activeCgId);
    const nextId = activeCgId === 'cg-main' ? 'cg-crossfade' : 'cg-main';
    const nextEl = $(nextId);

    // Same illustration already displayed cleanly
    if (scene.classList.contains('visible') && activeEl.classList.contains('cg-active') && activeEl.dataset.cgUrl === url) {
      return;
    }

    const framing = portraitFraming.get(url) || 'full';
    nextEl.dataset.framing = framing;
    nextEl.dataset.cgUrl = url;
    if (nextEl.getAttribute('src') !== asset.image.src) {
      nextEl.src = asset.image.src;
      if (!nextEl.complete) {
        try { await nextEl.decode(); } catch {}
        if (request !== cgRequest) return;
      }
    }

    // Commit swap on next animation frame so GPU compositor crossfades cleanly
    requestAnimationFrame(() => {
      if (request !== cgRequest) return;
      nextEl.classList.add('cg-active');
      activeEl.classList.remove('cg-active');
      activeCgId = nextId;
      scene.classList.add('visible');
    });
  }

  function applyStageCue(cue, beat, restoring) {
    const rig = $('camera-rig');
    const bg = $('stage-bg');
    const spriteLayer = $('sprite-layer');
    const slotMale = $('slot-male');
    const slotFem = $('slot-fem');
    const slotConductor = $('slot-conductor');

    if (!cue.cg) {
      rig.dataset.angle = (cue.angle || 'TWO_SEAT').toLowerCase();
      rig.classList.toggle('instant', restoring || isReducedMotion());
      rig.classList.toggle('wide-shot', Boolean(cue.wide));
      const bgUrl = cue.wide ? D.BG.WIDE : D.BG.CLOSEUP;
      if (!bg.src.endsWith(bgUrl)) bg.src = bgUrl;
      slotMale.classList.toggle('hidden', !cue.showMale);
      slotFem.classList.toggle('hidden', !cue.showFem);
      slotConductor.classList.toggle('hidden', !cue.showConductor);
      spriteLayer.classList.toggle('with-conductor', !!cue.showConductor);

      if (cue.showMale && cue.maleMood) {
        showSprite('sprite-male', D.MALE_SPRITES[cue.maleMood] || D.MALE_SPRITES.neutral);
      }
      if (cue.showFem && cue.femMood) {
        showSprite('sprite-fem', resolveFemSpriteUrl(cue.femMood));
      }

      [slotMale, slotFem, slotConductor].forEach((s) => s.classList.remove('speaking', 'listening', 'narrating'));
      if (beat.role === 'player') {
        slotMale.classList.add('speaking');
        slotFem.classList.add('listening');
        slotConductor.classList.add('listening');
      } else if (beat.role === 'stranger') {
        slotFem.classList.add('speaking');
        slotMale.classList.add('listening');
        slotConductor.classList.add('listening');
      } else if (beat.role === 'conductor') {
        slotConductor.classList.add('speaking');
        slotMale.classList.add('listening');
        slotFem.classList.add('listening');
      } else {
        slotMale.classList.add('narrating');
        slotFem.classList.add('narrating');
        slotConductor.classList.add('narrating');
      }
    }

    showStageIllustration(cue.cg || null, restoring);
    if (restoring) return;

    const effects = $('camera-effects');
    if (cue.fx === 'BRAKE_JOLT') {
      triggerFx(effects, 'fx-brake-jolt', 600);
      triggerFx($('flash-overlay'), 'fx-flash', 450);
    } else if (cue.fx === 'BUS_HEADLIGHT_ARRIVAL') {
      triggerFx($('flash-overlay'), 'fx-flash', 450);
      audio.playSfx(D.SFX.HORN, 0.22);
    } else if (cue.fx === 'TRAFFIC_SWAY') {
      triggerFx(effects, 'fx-traffic-sway', 2400);
    } else if (cue.fx === 'GENTLE_NOD' || cue.fx === 'WARM_LEAN') {
      triggerFx(slotFem, 'fx-nod', 480);
    } else if (cue.fx === 'PLAYFUL_HOP') {
      triggerFx(slotFem, 'fx-hop', 500);
    } else if (cue.fx === 'AWKWARD_SLUMP') {
      triggerFx(slotFem, 'fx-slump', 520);
    }

    if (cue.playBrake) {
      if (state.sceneId === 'S03') audio.switchBgm(D.BGM.SUDDEN_BRAKE, 350);
      audio.playSfx(D.SFX.BRAKE, 0.28);
    }
    if (cue.playHeadThud) {
      audio.playSfx(D.SFX.HEAD_THUD, 0.40);
      beatTimeout(() => audio.playSfx(D.SFX.HEAD_THUD2, 0.32), 240);
    }
    if (cue.playPhone) audio.playSfx(D.SFX.PHONE, 0.34);
  }

  // ==================== SCENE & BEAT ENGINE ====================
  function currentBeatKey() {
    return `${state.sceneId}:${state.activeChoiceIndex ?? 's'}:${state.beatIndex}`;
  }

  function saveSnapshot() {
    state.history.push({
      musicUrl: audio.currentBgmUrl,
      sceneId: state.sceneId,
      s08Variant: state.s08Variant,
      stats: { ...state.stats },
      momentum: state.momentum,
      strangerNameKnown: state.strangerNameKnown,
      beatIndex: state.beatIndex,
      pendingNextSceneId: state.pendingNextSceneId,
      showingChoices: state.showingChoices,
      activeChoiceIndex: state.activeChoiceIndex,
      preChoiceMomentum: state.preChoiceMomentum,
      warmSmileVariant: state.warmSmileVariant,
      backlogLen: state.backlog.length
    });
    if (state.history.length > 60) state.history.shift();
  }

  function prepareFinalScene() {
    const s = state.stats;
    s.exchangedInstagram = false;
    s.rodeToLucena = false;
    s.strangerWalkedOut = false;

    if (s.annoyance >= 32) {
      state.s08Variant = 'BLOCKED';
      s.strangerWalkedOut = true;
      D.SCENES.S08 = D.buildBlockedS08();
    } else if (s.trust >= 58 && s.attraction >= 40 && s.annoyance < 24) {
      state.s08Variant = 'LOVERS';
      D.SCENES.S08 = D.buildLoversS08();
    } else {
      state.s08Variant = 'STANDARD';
      D.SCENES.S08 = D.buildStandardS08();
    }
  }

  function loadScene(sceneId) {
    clearTimers();
    if (sceneId === 'S04_DONE') {
      sceneId = state.momentum >= 0 ? 'S05A' : 'S05B';
    }
    if (sceneId === 'ENDING') {
      showEndingScreen();
      return;
    }
    if (sceneId === 'S08') {
      prepareFinalScene();
    }

    state.sceneId = sceneId;
    trackEvent('scene_reached', { scene_id: sceneId });
    state.pendingNextSceneId = null;
    state.showingChoices = false;
    state.activeChoiceIndex = null;
    state.preChoiceMomentum = state.momentum;
    $('choices-overlay').classList.add('hidden');

    if (sceneId === 'S03') audio.stopBgm(260);
    else if (sceneId === 'S05B' || sceneId === 'S06B' || ((sceneId === 'S07' || sceneId === 'S08') && state.momentum < 0)) {
      audio.switchBgm(D.BGM.COLD, 600);
    } else {
      audio.switchBgm(D.BGM.WARM, 600);
    }

    const built = buildSceneBeatsAndCues(sceneId);
    state.beats = built.beats;
    state.cues = built.cues;
    state.beatIndex = 0;

    renderCurrentBeat();
  }

  function clearTimers() {
    audio.effectGeneration++;
    beatTimeouts.forEach(clearTimeout);
    beatTimeouts.clear();
    document.querySelectorAll('#screen-encounter [class*="fx-"]').forEach(el => {
      for (const cls of [...el.classList]) if (cls.startsWith('fx-')) el.classList.remove(cls);
    });
    if (typingTimer) { cancelAnimationFrame(typingTimer); typingTimer = null; }
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
    if (skipTimer) { clearTimeout(skipTimer); skipTimer = null; }
    isTyping = false;
  }

  function getTypingIntervalMs() {
    if (isReducedMotion() || prefs.textSpeed === 'instant') return 0;
    if (prefs.textSpeed === 'slow') return 32;
    if (prefs.textSpeed === 'fast') return 9;
    return 18;
  }

  function recordBacklogEntry(beat, speakerName) {
    const entry = {
      speaker: beat.role === 'narrator' ? '' : speakerName,
      role: beat.role,
      text: beat.text,
      voicePath: beat.voice || null,
      isChoice: Boolean(beat.isChoice)
    };
    const last = state.backlog[state.backlog.length - 1];
    if (last && last.speaker === entry.speaker && last.text === entry.text) return;
    state.backlog.push(entry);
    if (state.backlog.length > 120) state.backlog.shift();
  }

  function renderCurrentBeat(restoring = false) {
    clearTimers();
    const beat = state.beats[state.beatIndex];
    const cue = state.cues[state.beatIndex] || {};
    if (!beat) return;

    // Reveal stranger's name at the exact moment S05A beat 2 is displayed
    if (state.sceneId === 'S05A' && state.activeChoiceIndex === null && state.beatIndex >= 2) {
      state.strangerNameKnown = true;
    }

    const beatKey = currentBeatKey();
    const alreadySeen = seenBeats.has(beatKey);
    if (state.skipMode && !prefs.skipUnread && !alreadySeen) {
      setSkipMode(false);
    }

    $('vn-reader').scrollTop = 0;
    $('btn-back').disabled = state.history.length === 0;
    applyStageCue(cue, beat, restoring);

    // Preload up to 3 beats ahead + next scene opener so CGs/sprites never stall
    for (let ahead = 1; ahead <= 3; ahead++) {
      const upcoming = state.cues[state.beatIndex + ahead];
      if (upcoming) primeUpcomingCue(upcoming);
    }
    if (state.beatIndex + 2 >= state.cues.length) {
      let nextScene = state.pendingNextSceneId || D.SCENES[state.sceneId].autoContinue;
      if (nextScene === 'S04_DONE') nextScene = state.momentum >= 0 ? 'S05A' : 'S05B';
      if (D.SCENES[nextScene]) {
        primeUpcomingCue(D.getSceneBeatCue(nextScene, 0, state.momentum, state.s08Variant));
        primeUpcomingCue(D.getSceneBeatCue(nextScene, 1, state.momentum, state.s08Variant));
      }
    }

    // Nameplate
    const nameplate = $('vn-nameplate');
    const speakerLabel = $('vn-speaker-label');
    const speakerName = beat.role === 'stranger' ? strangerDisplayName() : beat.speaker;
    nameplate.classList.remove('vn-nameplate-player', 'vn-nameplate-stranger', 'vn-nameplate-conductor');
    if (beat.role === 'narrator') {
      nameplate.classList.add('hidden');
    } else {
      nameplate.classList.remove('hidden');
      speakerLabel.textContent = speakerName;
      if (beat.role === 'player') nameplate.classList.add('vn-nameplate-player');
      else if (beat.role === 'stranger') nameplate.classList.add('vn-nameplate-stranger');
      else if (beat.role === 'conductor') nameplate.classList.add('vn-nameplate-conductor');
    }

    if (!restoring) {
      recordBacklogEntry(beat, speakerName);
      markBeatSeen(beatKey);
      writeAutoSave();
    }

    // Voiceover (skip voice during skip mode)
    if (restoring || state.skipMode) audio.stopVoice();
    else if (beat.voice) audio.playVoice(beat.voice);
    else if (!beat.keepVoice) audio.stopVoice();

    // Typewriter
    const textEl = $('vn-dialogue-text');
    const arrow = $('vn-next-arrow');
    arrow.classList.add('hidden');
    typingFullText = beat.text;
    textEl.parentElement.dataset.line = beat.text;
    typingPos = 0;
    isTyping = true;
    textEl.textContent = '';

    const intervalMs = getTypingIntervalMs();
    if (restoring || state.skipMode || intervalMs === 0) {
      finishTyping();
      return;
    }

    let lastFrameTime = performance.now();
    let elapsedMs = 0;
    const stepTypewriter = (now) => {
      if (!isTyping) return;
      if (document.hidden || inputPaused()) {
        lastFrameTime = now;
        typingTimer = requestAnimationFrame(stepTypewriter);
        return;
      }
      elapsedMs += Math.min(now - lastFrameTime, 100);
      lastFrameTime = now;
      const charsToAdd = Math.floor(elapsedMs / intervalMs);
      if (charsToAdd > 0) {
        elapsedMs -= charsToAdd * intervalMs;
        const prevPos = typingPos;
        typingPos = Math.min(typingFullText.length, typingPos + charsToAdd);
        textEl.textContent = typingFullText.slice(0, typingPos);
        if (prefs.typeBlip && Math.floor(typingPos / 3) > Math.floor(prevPos / 3)) {
          const ch = typingFullText[typingPos - 1];
          if (ch && /\S/.test(ch)) audio.playSfx(D.SFX.BLIP, 0.14);
        }
        if (typingPos >= typingFullText.length) {
          finishTyping();
          return;
        }
      }
      typingTimer = requestAnimationFrame(stepTypewriter);
    };
    typingTimer = requestAnimationFrame(stepTypewriter);
  }

  function finishTyping() {
    if (typingTimer) { cancelAnimationFrame(typingTimer); typingTimer = null; }
    isTyping = false;
    $('vn-dialogue-text').textContent = typingFullText;
    $('vn-next-arrow').classList.remove('hidden');

    if (state.skipMode) {
      scheduleSkip();
    } else {
      scheduleAuto();
    }
  }

  function scheduleAuto() {
    clearTimeout(autoTimer);
    if (!state.autoMode || state.skipMode || isTyping || state.showingChoices || document.hidden ||
        !screenEncounter.classList.contains('screen-active') || inputPaused()) return;
    const scale = prefs.autoSpeed === 'relaxed' ? 1.45 : (prefs.autoSpeed === 'brisk' ? 0.65 : 1.0);
    const base = Math.min(4200, Math.max(1400, 1100 + typingFullText.length * 20));
    autoTimer = setTimeout(advanceBeat, Math.round(base * scale));
  }

  function scheduleSkip() {
    clearTimeout(skipTimer);
    if (!state.skipMode || state.showingChoices || document.hidden ||
        !screenEncounter.classList.contains('screen-active') || inputPaused()) return;
    skipTimer = setTimeout(() => {
      if (state.skipMode) advanceBeat();
    }, 95);
  }

  function setAutoMode(enabled) {
    state.autoMode = Boolean(enabled);
    if (state.autoMode) setSkipMode(false);
    syncEncounterToggles();
    scheduleAuto();
  }

  function setSkipMode(enabled) {
    state.skipMode = Boolean(enabled);
    if (state.skipMode) {
      state.autoMode = false;
      clearTimeout(autoTimer);
    } else {
      clearTimeout(skipTimer);
    }
    syncEncounterToggles();
    if (state.skipMode && screenEncounter.classList.contains('screen-active') && !state.showingChoices) {
      if (isTyping) finishTyping();
      else scheduleSkip();
    }
  }

  function setUiHidden(hidden) {
    state.uiHidden = Boolean(hidden);
    screenEncounter.classList.toggle('ui-hidden', state.uiHidden);
    $('btn-restore-ui')?.classList.toggle('hidden', !state.uiHidden);
    if (state.uiHidden) {
      setGameMenu(false);
      setSkipMode(false);
    }
  }

  function syncEncounterToggles() {
    const autoBtn = $('btn-auto');
    if (autoBtn) {
      autoBtn.classList.toggle('vn-inline-btn-active', state.autoMode);
      autoBtn.setAttribute('aria-pressed', String(state.autoMode));
    }
    const skipBtn = $('btn-hud-skip');
    if (skipBtn) {
      skipBtn.classList.toggle('is-active', state.skipMode);
      skipBtn.setAttribute('aria-pressed', String(state.skipMode));
    }
  }

  function inputPaused() {
    return isTransitioning ||
           curtain.classList.contains('visible') ||
           Boolean(document.querySelector('dialog[open]')) ||
           !$('game-menu').classList.contains('hidden');
  }

  function setGameMenu(open) {
    $('game-menu').classList.toggle('hidden', !open);
    $('btn-game-menu').setAttribute('aria-expanded', String(open));
    scheduleAuto();
  }

  function advanceBeat() {
    audio.unlock();
    if (!screenEncounter.classList.contains('screen-active') || state.showingChoices || inputPaused()) return;
    if (state.uiHidden) {
      setUiHidden(false);
      return;
    }
    if (isTyping) {
      finishTyping();
      return;
    }

    saveSnapshot();
    if (state.beatIndex + 1 < state.beats.length) {
      state.beatIndex += 1;
      renderCurrentBeat();
      return;
    }

    if (state.pendingNextSceneId) {
      const next = state.pendingNextSceneId;
      state.pendingNextSceneId = null;
      loadScene(next);
      return;
    }

    const scene = D.SCENES[state.sceneId];
    if (scene.autoContinue) {
      loadScene(scene.autoContinue);
      return;
    }

    showChoices(scene.choices);
  }

  function getOrderedChoiceIndices(sceneId, count) {
    const existing = state.choiceOrders[sceneId];
    if (Array.isArray(existing) && existing.length === count) return existing;
    const indices = Array.from({ length: count }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    state.choiceOrders[sceneId] = indices;
    return indices;
  }

  function showChoices(choices) {
    clearTimeout(autoTimer);
    setSkipMode(false);
    audio.stopVoice();
    $('btn-back').disabled = state.history.length === 0;
    state.showingChoices = true;
    $('vn-next-arrow').classList.add('hidden');
    const overlay = $('choices-overlay');
    const container = $('choices-container');
    container.innerHTML = '';

    const order = getOrderedChoiceIndices(state.sceneId, choices.length);

    order.forEach((origIndex, displayIdx) => {
      const choice = choices[origIndex];
      const unlocked = choice.alwaysUnlocked || state.momentum >= choice.minMomentum;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vn-choice-button';
      btn.disabled = !unlocked;
      btn.dataset.choiceKey = String(displayIdx + 1);

      const rawText = formatScript(choice.text);
      const cleanLabel = rawText.replace(/^\[[^\]]+\]\s*/, '');

      const label = document.createElement('span');
      label.className = 'vn-choice-label';
      label.textContent = cleanLabel;
      btn.appendChild(label);
      if (!unlocked) {
        const lock = document.createElement('span');
        lock.className = 'lock-badge';
        lock.textContent = 'Momentum ' + choice.minMomentum;
        lock.setAttribute('aria-label', 'Requires momentum ' + choice.minMomentum);
        btn.appendChild(lock);
      }

      if (unlocked) {
        if (choice.spoken) primeUpcomingCue(D.getChoiceSpeakCue(choice, state.sceneId));
        btn.addEventListener('pointerenter', () => audio.playHover());
        btn.addEventListener('focus', () => audio.playHover());
        btn.addEventListener('click', () => handleChoiceSelected(choice, origIndex));
      }
      container.appendChild(btn);
    });

    overlay.classList.remove('hidden');
    writeAutoSave();
  }

  function handleChoiceSelected(choice, choiceIndex) {
    if (!state.showingChoices || inputPaused()) return;
    audio.unlock();
    audio.playSfx(D.SFX.CLICK, 0.30);
    saveSnapshot();

    $('choices-overlay').classList.add('hidden');
    state.showingChoices = false;

    const preMomentum = state.momentum;
    applyChoiceEffect(choice);
    updateMomentumHud();

    const built = buildChoiceBeatsAndCues(state.sceneId, choice, preMomentum);
    if (built.beats.length === 0) {
      loadScene(choice.nextSceneId);
      return;
    }

    state.activeChoiceIndex = choiceIndex;
    state.preChoiceMomentum = preMomentum;
    state.beats = built.beats;
    state.cues = built.cues;
    state.beatIndex = 0;
    state.pendingNextSceneId = choice.nextSceneId;
    renderCurrentBeat();
  }

  function handleBack() {
    if (inputPaused() || state.history.length === 0) return;
    setSkipMode(false);
    audio.playSfx(D.SFX.CLICK, 0.25);
    clearTimers();
    const { musicUrl, backlogLen, ...snap } = state.history.pop();
    if (musicUrl) audio.switchBgm(musicUrl);
    else audio.stopBgm();
    Object.assign(state, snap);
    if (Number.isFinite(backlogLen) && state.backlog.length > backlogLen) {
      state.backlog.length = backlogLen;
    }
    if (state.sceneId === 'S08') applyS08Variant(state.s08Variant);
    else D.SCENES.S08 = D.buildStandardS08();

    const scene = D.SCENES[state.sceneId];
    if (state.activeChoiceIndex !== null && scene.choices?.[state.activeChoiceIndex]) {
      const rebuilt = buildChoiceBeatsAndCues(state.sceneId, scene.choices[state.activeChoiceIndex], state.preChoiceMomentum);
      state.beats = rebuilt.beats;
      state.cues = rebuilt.cues;
    } else {
      const rebuilt = buildSceneBeatsAndCues(state.sceneId);
      state.beats = rebuilt.beats;
      state.cues = rebuilt.cues;
    }

    updateMomentumHud();
    $('choices-overlay').classList.add('hidden');
    renderCurrentBeat(true);
    if (state.showingChoices && scene.choices) showChoices(scene.choices);
    writeAutoSave();
  }

  // ==================== ENDING SCREEN & SHAREABLE TICKET ====================
  const cleanOutcomeTitle = (title) => title.replace(/^\p{Extended_Pictographic}\uFE0F?\s+/u, '');

  function showEndingScreen() {
    clearTimers();
    setSkipMode(false);
    audio.stopVoice();
    audio.stopAmbient();
    clearAutoSave();

    const outcome = D.OUTCOMES.find((o) => o.matches(state.stats)) || D.OUTCOMES[D.OUTCOMES.length - 1];
    currentOutcome = outcome;
    endingShowingResults = false;
    saveUnlockedEnding(outcome);

    const cleanTitle = cleanOutcomeTitle(outcome.title);
    trackEvent('ending_reached', {
      ending_id: outcome.id,
      ending_title: cleanTitle,
      rode_to_lucena: Boolean(state.stats.rodeToLucena),
      exchanged_instagram: Boolean(state.stats.exchangedInstagram)
    });
    recordStat('ending_reached', { endingId: outcome.id });

    switchScreen(screenEnding, () => {
      audio.switchBgm(outcome.bgm, outcome.bgmFadeInMs || 500);
      if (outcome.chime) audio.playSfx(D.SFX.PHONE, 0.34);

      screenEnding.classList.remove('artwork-only');
      $('ending-cg').src = outcome.cg;
      const endingBlur = $('ending-bg-blur');
      if (endingBlur) endingBlur.src = outcome.cg;
      $('ending-badge').src = outcome.badge;
      $('ending-title').textContent = cleanTitle;
      $('ending-desc').textContent = outcome.description;

      const unlockedCount = Object.keys(unlockedEndings).length;
      const totalCount = D.OUTCOMES.length;
      const noteEl = $('ending-collection-note');
      if (noteEl) {
        noteEl.textContent = `${unlockedCount} of ${totalCount} endings stamped`;
      }

      const wash = $('ending-tone-overlay');
      if (outcome.chime) {
        wash.style.background = 'radial-gradient(circle at 50% 45%, rgba(255,214,174,0.26) 0%, rgba(255,168,138,0.12) 65%, transparent 100%)';
      } else if (outcome.coldTone) {
        wash.style.background = 'radial-gradient(circle at 50% 50%, rgba(74,98,146,0.18) 0%, rgba(24,34,62,0.32) 100%)';
      } else {
        wash.style.background = 'radial-gradient(circle at 50% 45%, rgba(248,206,168,0.16) 0%, rgba(18,12,26,0.12) 100%)';
      }

      const grid = $('ending-stats-grid');
      const rows = [
        ['Trust', state.stats.trust, false],
        ['Attraction', state.stats.attraction, false],
        ['Respect', state.stats.respect, false],
        ['Annoyance', state.stats.annoyance, true]
      ];
      grid.innerHTML = rows.map(([label, val, danger]) => `
        <div class="stat-row">
          <span class="stat-name">${label}</span>
          <div class="stat-bar-track"><div class="stat-bar-fill ${danger ? 'danger' : ''}" style="width:${val}%"></div></div>
          <span class="stat-value">${val}</span>
        </div>
      `).join('') + `
        <div class="momentum-summary-row">
          <span class="stat-name">Final Momentum</span>
          <span class="stat-value">${state.momentum >= 0 ? '+' : ''}${state.momentum} (${getMultiplier().toFixed(1)}x)</span>
        </div>
      `;

      $('ending-dim-overlay').classList.remove('visible');
      $('ending-letterbox-top').classList.remove('retracted');
      $('ending-letterbox-bottom').classList.remove('retracted');
      $('ending-card-wrapper').classList.add('hidden');
      $('ending-cg-prompt').classList.remove('hidden');
      $('btn-ending-toggle').classList.add('hidden');
    });
  }

  function setEndingResultsVisible(show) {
    endingShowingResults = show;
    screenEnding.classList.toggle('artwork-only', !show);
    $('ending-dim-overlay').classList.toggle('visible', show);
    $('ending-letterbox-top').classList.toggle('retracted', show);
    $('ending-letterbox-bottom').classList.toggle('retracted', show);
    $('ending-card-wrapper').classList.toggle('hidden', !show);
    $('ending-cg-prompt').classList.toggle('hidden', show);
    const toggleBtn = $('btn-ending-toggle');
    toggleBtn.classList.remove('hidden');
    toggleBtn.textContent = show ? 'View artwork' : 'Results';
  }

  function loadImageEl(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function shareEndingTicket() {
    if (!currentOutcome) return;
    trackEvent('share_ending_click', { ending_id: currentOutcome.id });
    audio.playSfx(D.SFX.CLICK, 0.30);

    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dark burgundy backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#191124');
    bgGrad.addColorStop(1, '#2a1829');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Cream commuter ticket card
    const padX = 72;
    const padY = 64;
    const cardW = W - padX * 2;
    const cardH = H - padY * 2;

    ctx.fillStyle = '#f5ebd6';
    ctx.fillRect(padX, padY, cardW, cardH);
    ctx.strokeStyle = '#6f3241';
    ctx.lineWidth = 8;
    ctx.strokeRect(padX + 12, padY + 12, cardW - 24, cardH - 24);

    // Header band
    ctx.fillStyle = '#3a1d2e';
    ctx.fillRect(padX + 24, padY + 24, cardW - 48, 86);
    ctx.fillStyle = '#f5ebd6';
    ctx.font = '700 32px "Bitcount Prop Single", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SABAY TAYO? · COMMUTER TICKET', padX + 52, padY + 78);

    // CG thumbnail
    const [cgImg, badgeImg] = await Promise.all([
      loadImageEl(currentOutcome.cg),
      loadImageEl(currentOutcome.badge)
    ]);

    const cgX = padX + 44;
    const cgY = padY + 136;
    const cgW = cardW - 88;
    const cgH = 480;
    ctx.fillStyle = '#1b1325';
    ctx.fillRect(cgX, cgY, cgW, cgH);
    if (cgImg) {
      const imgRatio = cgImg.width / cgImg.height;
      const boxRatio = cgW / cgH;
      let sx = 0, sy = 0, sw = cgImg.width, sh = cgImg.height;
      if (imgRatio > boxRatio) {
        sw = cgImg.height * boxRatio;
        sx = (cgImg.width - sw) / 2;
      } else {
        sh = cgImg.width / boxRatio;
        sy = (cgImg.height - sh) / 2;
      }
      ctx.drawImage(cgImg, sx, sy, sw, sh, cgX, cgY, cgW, cgH);
    }
    ctx.strokeStyle = '#3a1d2e';
    ctx.lineWidth = 5;
    ctx.strokeRect(cgX, cgY, cgW, cgH);

    // Badge + Ending Title
    const titleY = cgY + cgH + 74;
    if (badgeImg) {
      ctx.drawImage(badgeImg, cgX, titleY - 56, 76, 76);
    }
    const cleanTitle = cleanOutcomeTitle(currentOutcome.title);
    ctx.fillStyle = '#2d1623';
    ctx.font = '700 48px "Bitcount Prop Single", Georgia, serif';
    ctx.fillText(cleanTitle.toUpperCase(), badgeImg ? cgX + 96 : cgX, titleY);

    ctx.fillStyle = '#6f3241';
    ctx.font = '600 26px system-ui, sans-serif';
    ctx.fillText(`Passenger: ${state.playerName}  ·  Manila → Lucena`, cgX, titleY + 46);

    // Dashed ticket perforation
    const perfY = titleY + 86;
    ctx.strokeStyle = '#b99c7b';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(padX + 32, perfY);
    ctx.lineTo(padX + cardW - 32, perfY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Stats bars
    const statRows = [
      ['Trust', state.stats.trust, '#538a6b'],
      ['Attraction', state.stats.attraction, '#c95c78'],
      ['Respect', state.stats.respect, '#5a78a6'],
      ['Annoyance', state.stats.annoyance, '#b84242']
    ];
    let rowY = perfY + 62;
    statRows.forEach(([label, val, color]) => {
      ctx.fillStyle = '#2d1623';
      ctx.font = '700 26px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, cgX, rowY);

      const barX = cgX + 180;
      const barW = cgW - 260;
      ctx.fillStyle = '#dfd0b5';
      ctx.fillRect(barX, rowY - 22, barW, 24);
      ctx.fillStyle = color;
      ctx.fillRect(barX, rowY - 22, Math.round((barW * val) / 100), 24);

      ctx.fillStyle = '#2d1623';
      ctx.textAlign = 'right';
      ctx.fillText(String(val), cgX + cgW, rowY);
      rowY += 56;
    });

    // Momentum & Stamp progress
    const unlockedCount = Object.keys(unlockedEndings).length;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4e2a39';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText(
      `Momentum: ${state.momentum >= 0 ? '+' : ''}${state.momentum} (${getMultiplier().toFixed(1)}x)   ·   Stamps: ${unlockedCount}/${D.OUTCOMES.length}`,
      cgX,
      rowY + 24
    );

    // Footer URL
    ctx.fillStyle = '#6f3241';
    ctx.font = '600 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('sabay-tayo-game.web.app', W / 2, padY + cardH - 46);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return;

    const fileName = `sabay-tayo-${currentOutcome.id.toLowerCase()}.png`;
    const file = new File([blob], fileName, { type: 'image/png' });

    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `Sabay Tayo? — ${cleanTitle}`,
          text: `I got the "${cleanTitle}" ending on Sabay Tayo?!`
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('Commuter ticket saved as PNG!');
  }

  // ==================== DIALOGUE BACKLOG MODAL ====================
  function openBacklogModal() {
    audio.unlock();
    audio.playSfx(D.SFX.CLICK, 0.28);
    setGameMenu(false);
    setSkipMode(false);
    clearTimeout(autoTimer);

    const list = $('backlog-list');
    const empty = $('backlog-empty');
    list.innerHTML = '';

    if (state.backlog.length === 0) {
      empty.classList.remove('hidden');
    } else {
      empty.classList.add('hidden');
      state.backlog.forEach((entry) => {
        const row = document.createElement('div');
        row.className = `backlog-entry backlog-role-${entry.role}${entry.isChoice ? ' backlog-choice' : ''}`;

        const body = document.createElement('div');
        body.className = 'backlog-entry-body';

        if (entry.speaker) {
          const spk = document.createElement('span');
          spk.className = 'backlog-speaker';
          spk.textContent = entry.speaker;
          body.appendChild(spk);
        }

        const txt = document.createElement('p');
        txt.className = 'backlog-text';
        txt.textContent = entry.text;
        body.appendChild(txt);
        row.appendChild(body);

        if (entry.voicePath) {
          const replay = document.createElement('button');
          replay.type = 'button';
          replay.className = 'hud-icon-btn backlog-voice-btn';
          replay.textContent = '▶';
          replay.title = 'Replay voice line';
          replay.setAttribute('aria-label', `Replay voice line by ${entry.speaker || 'character'}`);
          replay.addEventListener('click', () => {
            audio.unlock();
            audio.playVoice(entry.voicePath);
          });
          row.appendChild(replay);
        }

        list.appendChild(row);
      });
    }

    const modal = $('backlog-modal');
    if (!modal.open) modal.showModal();
    requestAnimationFrame(() => { list.scrollTop = list.scrollHeight; });
  }

  // ==================== COMMUTER STAMP BOOK MODAL ====================
  const ENDING_HINTS = {
    BLOCKED: 'Push too hard or dismiss their boundaries until patience runs out.',
    LOVERS: 'Build strong trust and genuine chemistry before the final stop.',
    BEST_FRIENDS: 'Keep the conversation warm and respectful, then ask to stay in touch.',
    RIVALS: 'Trade sharp banter and hold your ground without crossing into cruelty.',
    ACQUAINTANCES: 'Keep the ride polite, quiet, or guarded until your stop arrives.'
  };

  function updateStampbookCounts() {
    const count = Object.keys(unlockedEndings).length;
    const total = D.OUTCOMES.length;
    const label = `${count}/${total}`;
    const pill = $('stampbook-count-pill');
    if (pill) pill.textContent = label;
    const prog = $('stampbook-progress');
    if (prog) prog.textContent = label;
  }

  function renderStampbook() {
    updateStampbookCounts();
    const grid = $('stampbook-grid');
    if (!grid) return;
    grid.innerHTML = '';

    D.OUTCOMES.forEach((outcome) => {
      const record = unlockedEndings[outcome.id];
      const unlocked = Boolean(record);
      const card = document.createElement('div');
      card.className = `stamp-card ${unlocked ? 'stamp-unlocked' : 'stamp-locked'}`;

      const cleanTitle = cleanOutcomeTitle(outcome.title);
      if (unlocked) {
        const dateStr = record.unlockedAt
          ? new Date(record.unlockedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
          : '';
        card.innerHTML = `
          <div class="stamp-card-head">
            <img class="stamp-badge" src="${outcome.badge}" alt="" />
            <div class="stamp-meta">
              <h2 class="stamp-title">${cleanTitle}</h2>
              <span class="stamp-date">Stamped ${dateStr}</span>
            </div>
          </div>
          <p class="stamp-desc">${outcome.description}</p>
        `;
        const previewBtn = document.createElement('button');
        previewBtn.type = 'button';
        previewBtn.className = 'commute-menu-btn btn-secondary stamp-preview-btn';
        previewBtn.textContent = 'View artwork';
        previewBtn.addEventListener('click', () => {
          audio.playSfx(D.SFX.CLICK, 0.25);
          $('stampbook-preview-img').src = outcome.cg;
          $('stampbook-preview-img').alt = `${cleanTitle} ending artwork`;
          $('stampbook-preview-caption').textContent = cleanTitle;
          $('stampbook-preview').classList.remove('hidden');
          $('btn-stampbook-preview-close').focus();
        });
        card.appendChild(previewBtn);
      } else {
        card.innerHTML = `
          <div class="stamp-card-head">
            <div class="stamp-silhouette" aria-hidden="true">?</div>
            <div class="stamp-meta">
              <h2 class="stamp-title">Unstamped Route</h2>
              <span class="stamp-date">Locked</span>
            </div>
          </div>
          <p class="stamp-hint">${ENDING_HINTS[outcome.id] || 'Explore different choices on the bus.'}</p>
        `;
      }
      grid.appendChild(card);
    });
  }

  function openStampbookModal() {
    audio.unlock();
    audio.playSfx(D.SFX.CLICK, 0.28);
    $('stampbook-preview').classList.add('hidden');
    renderStampbook();
    const modal = $('stampbook-modal');
    if (!modal.open) modal.showModal();
  }

  // ==================== CONFIRM DIALOG ====================
  function openConfirm({ title, message, confirmLabel = 'Confirm', onConfirm }) {
    audio.playSfx(D.SFX.CLICK, 0.25);
    $('confirm-title').textContent = title;
    $('confirm-message').textContent = message;
    $('btn-confirm-ok').textContent = confirmLabel;
    pendingConfirmAction = onConfirm;
    const modal = $('confirm-modal');
    if (!modal.open) modal.showModal();
  }

  // ==================== SETTINGS MODAL & TABS ====================
  const PREVIEW_SAMPLE = 'Rain taps against the bus window as the city lights blur past.';

  function stopTextSpeedPreview() {
    if (previewTimer) {
      clearInterval(previewTimer);
      previewTimer = null;
    }
  }

  function runTextSpeedPreview() {
    stopTextSpeedPreview();
    const box = $('text-speed-preview');
    if (!box) return;
    const ms = getTypingIntervalMs();
    if (ms === 0) {
      box.textContent = PREVIEW_SAMPLE;
      return;
    }
    let idx = 0;
    box.textContent = '';
    previewTimer = setInterval(() => {
      idx += 1;
      box.textContent = PREVIEW_SAMPLE.slice(0, idx);
      if (idx >= PREVIEW_SAMPLE.length) {
        stopTextSpeedPreview();
      }
    }, ms);
  }

  function syncSegmentedGroup(groupId, currentValue) {
    const group = $(groupId);
    if (!group) return;
    group.querySelectorAll('.segmented-btn').forEach((btn) => {
      const active = btn.dataset.value === currentValue;
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('is-active', active);
    });
  }

  function syncFullscreenButton() {
    const btn = $('btn-toggle-fullscreen');
    if (!btn) return;
    const supported = Boolean(document.fullscreenEnabled || document.documentElement.webkitRequestFullscreen);
    btn.disabled = !supported;
    if (!supported) {
      btn.textContent = 'Fullscreen unavailable';
    } else {
      btn.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen';
    }
  }

  function syncSettingsUI() {
    const map = [
      ['master', prefs.master],
      ['music', prefs.music],
      ['ambient', prefs.ambient],
      ['voice', prefs.voice],
      ['sfx', prefs.sfx]
    ];
    map.forEach(([key, val]) => {
      const pct = Math.round(val * 100);
      const slider = $(`slider-${key}`);
      const readout = $(`val-${key}`);
      if (slider) {
        slider.value = String(pct);
        slider.style.setProperty('--val', `${pct}%`);
      }
      if (readout) readout.textContent = `${pct}%`;
    });

    const checkMap = [
      ['toggle-voice-ducking', prefs.voiceDucking],
      ['toggle-mute-all', prefs.muted],
      ['toggle-type-blip', prefs.typeBlip],
      ['toggle-show-momentum', prefs.showMomentum],
      ['toggle-skip-unread', prefs.skipUnread],
      ['toggle-reduced-motion', prefs.reducedMotion]
    ];
    checkMap.forEach(([id, val]) => {
      const el = $(id);
      if (el) el.checked = Boolean(val);
    });

    syncSegmentedGroup('text-speed-group', prefs.textSpeed);
    syncSegmentedGroup('auto-speed-group', prefs.autoSpeed);
    syncSegmentedGroup('text-size-group', prefs.textSize);
    syncSegmentedGroup('box-opacity-group', prefs.boxOpacity);
    syncFullscreenButton();

    const clearSaveBtn = $('btn-clear-save');
    if (clearSaveBtn) clearSaveBtn.disabled = !loadAutoSave();
    const resetEndingsBtn = $('btn-reset-endings');
    if (resetEndingsBtn) resetEndingsBtn.disabled = Object.keys(unlockedEndings).length === 0;
  }

  function activateSettingsTab(tabBtn, focusTab = false) {
    const tabs = [...document.querySelectorAll('.settings-tablist [role="tab"]')];
    tabs.forEach((t) => {
      const selected = t === tabBtn;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
      const panelId = t.getAttribute('aria-controls');
      const panel = panelId ? $(panelId) : null;
      if (panel) panel.hidden = !selected;
    });
    if (focusTab) tabBtn.focus();
    if (tabBtn.id === 'tab-gameplay') runTextSpeedPreview();
    else stopTextSpeedPreview();
  }

  function openSettingsModal() {
    audio.unlock();
    audio.playSfx(D.SFX.CLICK, 0.30);
    setGameMenu(false);
    setSkipMode(false);
    clearTimeout(autoTimer);
    syncSettingsUI();
    const modal = $('settings-modal');
    if (!modal.open) modal.showModal();
    const activeTab = modal.querySelector('[role="tab"][aria-selected="true"]');
    if (activeTab?.id === 'tab-gameplay') runTextSpeedPreview();
  }

  function closeSettingsModal() {
    audio.playSfx(D.SFX.CLICK, 0.25);
    stopTextSpeedPreview();
    const modal = $('settings-modal');
    if (modal.open) modal.close();
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      const req = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
      if (req) Promise.resolve(req.call(document.documentElement)).catch(() => {});
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) Promise.resolve(exit.call(document)).catch(() => {});
    }
  }

  // ==================== DIALOG SAFARI FALLBACK ====================
  function installDialogBackdropFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    document.querySelectorAll('dialog[closedby="any"]').forEach((dlg) => {
      let downOutside = false;
      const isOutside = (e) => {
        const rect = dlg.getBoundingClientRect();
        return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
      };
      dlg.addEventListener('pointerdown', (e) => {
        downOutside = e.target === dlg && isOutside(e);
      });
      dlg.addEventListener('pointerup', (e) => {
        if (downOutside && e.target === dlg && isOutside(e)) dlg.close();
        downOutside = false;
      });
    });
  }

  // ==================== WIRE UP EVENTS ====================
  function init() {
    applyDisplayPrefs();
    installDialogBackdropFallback();
    updateStampbookCounts();
    syncContinueButton();
    syncSettingsUI();
    syncEncounterToggles();

    // Prefill saved profile in setup form
    const profile = loadProfile();
    if (profile.playerName) $('input-player-name').value = profile.playerName;
    if (profile.playerPronouns && D.PRONOUNS[profile.playerPronouns]) {
      $('select-player-pronouns').value = profile.playerPronouns;
    }
    if (profile.strangerPronouns && D.PRONOUNS[profile.strangerPronouns]) {
      $('select-stranger-pronouns').value = profile.strangerPronouns;
    }

    // Destination board selection & keyboard navigation (dynamic visible buttons)
    const board = $('destination-board');
    const getVisibleDestinations = () => [...board.querySelectorAll('.destination-option:not(.hidden)')];
    const selectDestination = (selected) => {
      board.querySelectorAll('.destination-option').forEach((button) => {
        button.classList.toggle('selected', button === selected);
      });
    };
    board.querySelectorAll('.destination-option').forEach((button) => {
      button.addEventListener('focus', () => { selectDestination(button); audio.playHover(); });
      button.addEventListener('pointerenter', () => { selectDestination(button); audio.playHover(); });
    });

    // If autosave exists, highlight Continue commute by default
    if (!$('btn-continue-commute').classList.contains('hidden')) {
      selectDestination($('btn-continue-commute'));
    }

    window.addEventListener('keydown', (event) => {
      if (!screenStart.classList.contains('screen-active') || inputPaused() || !board.offsetWidth) return;
      const focused = document.activeElement;
      if (focused !== document.body && !board.contains(focused)) return;
      const visible = getVisibleDestinations();
      if (visible.length === 0) return;
      if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
        event.preventDefault();
        const current = board.querySelector('.destination-option.selected:not(.hidden)') || visible[0];
        if (focused === document.body) {
          current.focus();
          return;
        }
        const idx = visible.indexOf(current);
        const dir = event.code === 'ArrowDown' ? 1 : -1;
        const next = visible[(idx + dir + visible.length) % visible.length];
        next.focus();
      } else if (event.code === 'Enter' && focused === document.body && !event.repeat) {
        const selected = board.querySelector('.destination-option.selected:not(.hidden)') || visible[0];
        selected?.click();
      }
    });

    const dialogue = $('dialogue-wrapper');
    new ResizeObserver(([entry]) => {
      screenEncounter.style.setProperty('--dialogue-height', entry.contentRect.height + 'px');
    }).observe(dialogue);

    const fitSetup = () => {
      const viewport = window.visualViewport;
      if (!viewport) return;
      screenStart.style.setProperty('--setup-height', viewport.height + 'px');
      screenStart.style.setProperty('--setup-top', viewport.offsetTop + 'px');
    };
    window.visualViewport?.addEventListener('resize', fitSetup);
    window.visualViewport?.addEventListener('scroll', fitSetup);
    fitSetup();

    // First user gesture unlocks web audio
    const unlockOnce = () => {
      audio.unlock();
      if (!audio.currentBgmUrl && screenStart.classList.contains('screen-active')) {
        audio.switchBgm(D.BGM.MENU, 400);
      }
      window.removeEventListener('click', unlockOnce, true);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('click', unlockOnce, { capture: true, passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) audio.handleVisibilityHidden();
      else audio.handleVisibilityVisible();
      scheduleAuto();
    });
    window.addEventListener('pagehide', () => audio.handleVisibilityHidden());
    document.addEventListener('fullscreenchange', syncFullscreenButton);

    // Preload opening sequence + both bus backgrounds
    for (const illustration of [D.BG.CLOSEUP, D.BG.WIDE, D.CG.BUS_STOP_WAIT, D.CG.BUS_STOP_WAIT1, D.CG.BOARDING, D.CG.ASK_SEAT]) {
      prepareStageImage(illustration);
    }

    // Start menu actions
    $('btn-continue-commute').addEventListener('click', () => {
      selectDestination($('btn-continue-commute'));
      resumeSavedEncounter();
    });

    $('btn-start-commute').addEventListener('click', () => {
      trackEvent('start_commute_click');
      selectDestination($('btn-start-commute'));
      audio.unlock();
      audio.switchBgm(D.BGM.MENU, 400);
      audio.playSfx(D.SFX.CLICK, 0.30);
      $('start-menu-panel').classList.add('hidden');
      $('setup-panel').classList.remove('hidden');
      updateSetupPreview();
      $('input-player-name').focus();
    });

    $('btn-quick-start').addEventListener('click', () => {
      trackEvent('quick_start_click');
      selectDestination($('btn-quick-start'));
      startNewEncounter('Sam', 'THEY_THEM', 'SHE_HER', 'quick_start');
    });

    $('btn-open-stampbook').addEventListener('click', () => {
      selectDestination($('btn-open-stampbook'));
      openStampbookModal();
    });

    $('btn-open-settings-menu').addEventListener('click', () => {
      selectDestination($('btn-open-settings-menu'));
      openSettingsModal();
    });

    $('btn-setup-back').addEventListener('click', () => {
      audio.playSfx(D.SFX.CLICK, 0.25);
      $('setup-panel').classList.add('hidden');
      $('start-menu-panel').classList.remove('hidden');
      $('btn-start-commute').focus();
    });

    const nameInput = $('input-player-name');
    const nameError = $('setup-error');
    const showNameError = (error) => {
      nameError.textContent = error || '';
      nameError.classList.toggle('hidden', !error);
      nameInput.setAttribute('aria-invalid', String(Boolean(error)));
    };
    $('setup-panel').addEventListener('submit', (event) => {
      event.preventDefault();
      const name = nameInput.value.trim().normalize('NFC');
      const error = validateName(name);
      showNameError(error);
      if (error) {
        nameInput.focus();
        return;
      }
      startNewEncounter(name, $('select-player-pronouns').value, $('select-stranger-pronouns').value, 'custom');
    });

    nameInput.addEventListener('input', () => {
      const name = nameInput.value.trim().normalize('NFC');
      showNameError(name ? validateName(name) : null);
      updateSetupPreview();
    });
    $('select-player-pronouns').addEventListener('change', updateSetupPreview);
    $('select-stranger-pronouns').addEventListener('change', updateSetupPreview);

    // Encounter stage & dialogue interactions
    $('stage-layer').addEventListener('click', () => {
      if (state.uiHidden) {
        setUiHidden(false);
        return;
      }
      advanceBeat();
    });
    $('vn-dialogue-box').addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      advanceBeat();
    });
    $('btn-restore-ui').addEventListener('click', () => setUiHidden(false));

    // Encounter top HUD & inline toolbar
    $('btn-hud-log').addEventListener('click', openBacklogModal);
    $('btn-hud-skip').addEventListener('click', () => {
      audio.unlock();
      audio.playSfx(D.SFX.CLICK, 0.22);
      setSkipMode(!state.skipMode);
    });
    $('btn-hud-hide').addEventListener('click', () => {
      audio.playSfx(D.SFX.CLICK, 0.22);
      setUiHidden(true);
    });
    $('btn-hud-settings').addEventListener('click', openSettingsModal);

    $('btn-game-menu').addEventListener('click', () => setGameMenu($('game-menu').classList.contains('hidden')));
    document.addEventListener('click', (event) => {
      if (!$('game-menu').classList.contains('hidden') && !event.target.closest('#game-menu, #btn-game-menu, dialog')) {
        event.stopPropagation();
        setGameMenu(false);
      }
    }, true);

    $('btn-back').addEventListener('click', handleBack);
    $('btn-auto').addEventListener('click', () => setAutoMode(!state.autoMode));

    // Simplified game menu
    $('btn-menu-log').addEventListener('click', openBacklogModal);
    $('btn-menu-hide').addEventListener('click', () => {
      audio.playSfx(D.SFX.CLICK, 0.22);
      setUiHidden(true);
    });
    $('btn-home').addEventListener('click', () => {
      setGameMenu(false);
      openConfirm({
        title: 'Return to Title?',
        message: 'Your current bus ride is auto-saved so you can continue later.',
        confirmLabel: 'Return to title',
        onConfirm: () => {
          clearTimers();
          audio.stopVoice();
          audio.stopAmbient();
          audio.switchBgm(D.BGM.MENU);
          switchScreen(screenStart, () => {
            $('setup-panel').classList.add('hidden');
            $('start-menu-panel').classList.remove('hidden');
            syncContinueButton();
            const target = !$('btn-continue-commute').classList.contains('hidden')
              ? $('btn-continue-commute')
              : $('btn-start-commute');
            selectDestination(target);
          });
        }
      });
    });

    // About Us modal
    const openAboutModal = () => {
      audio.unlock();
      audio.playSfx(D.SFX.CLICK, 0.28);
      const modal = $('about-modal');
      if (modal && !modal.open) modal.showModal();
    };
    const closeAboutModal = () => {
      audio.playSfx(D.SFX.CLICK, 0.25);
      const modal = $('about-modal');
      if (modal && modal.open) modal.close();
    };
    $('btn-start-about')?.addEventListener('click', () => {
      selectDestination($('btn-start-about'));
      openAboutModal();
    });
    $('btn-about-close')?.addEventListener('click', closeAboutModal);
    $('btn-about-done')?.addEventListener('click', closeAboutModal);

    // Settings triggers & controls
    ['btn-start-settings', 'btn-vn-settings', 'btn-ending-settings'].forEach((id) => {
      $(id)?.addEventListener('click', openSettingsModal);
    });
    $('btn-settings-close').addEventListener('click', closeSettingsModal);
    $('btn-settings-done').addEventListener('click', closeSettingsModal);

    $('settings-modal').addEventListener('close', () => {
      stopTextSpeedPreview();
      scheduleAuto();
    });

    // Settings tablist with Left/Right/Home/End keyboard support
    const tablist = document.querySelector('.settings-tablist');
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        audio.playSfx(D.SFX.CLICK, 0.22);
        activateSettingsTab(tab, false);
      });
    });
    tablist.addEventListener('keydown', (e) => {
      const idx = tabs.indexOf(document.activeElement);
      if (idx === -1) return;
      let nextIdx = null;
      if (e.code === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (e.code === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.code === 'Home') nextIdx = 0;
      else if (e.code === 'End') nextIdx = tabs.length - 1;
      if (nextIdx !== null) {
        e.preventDefault();
        activateSettingsTab(tabs[nextIdx], true);
      }
    });

    // Audio sliders
    ['master', 'music', 'ambient', 'voice', 'sfx'].forEach((channel) => {
      const slider = $(`slider-${channel}`);
      if (!slider) return;
      slider.addEventListener('input', (e) => {
        audio.unlock();
        const pct = Number(e.target.value);
        slider.style.setProperty('--val', `${pct}%`);
        audio.setChannelVolume(channel, pct / 100);
        const readout = $(`val-${channel}`);
        if (readout) readout.textContent = `${pct}%`;
      });
      if (channel === 'sfx') {
        slider.addEventListener('change', () => {
          audio.unlock();
          audio.playSfx(D.SFX.CLICK, 0.34);
        });
      }
    });

    $('toggle-voice-ducking').addEventListener('change', (e) => {
      audio.unlock();
      audio.setVoiceDucking(e.target.checked);
    });
    $('toggle-mute-all').addEventListener('change', (e) => {
      audio.unlock();
      audio.setMuted(e.target.checked);
    });

    // Gameplay controls
    $('text-speed-group').addEventListener('click', (e) => {
      const btn = e.target.closest('.segmented-btn');
      if (!btn) return;
      audio.playSfx(D.SFX.CLICK, 0.22);
      prefs.textSpeed = btn.dataset.value;
      savePrefs();
      syncSegmentedGroup('text-speed-group', prefs.textSpeed);
      runTextSpeedPreview();
    });

    $('auto-speed-group').addEventListener('click', (e) => {
      const btn = e.target.closest('.segmented-btn');
      if (!btn) return;
      audio.playSfx(D.SFX.CLICK, 0.22);
      prefs.autoSpeed = btn.dataset.value;
      savePrefs();
      syncSegmentedGroup('auto-speed-group', prefs.autoSpeed);
    });

    $('toggle-type-blip').addEventListener('change', (e) => {
      prefs.typeBlip = e.target.checked;
      savePrefs();
    });
    $('toggle-show-momentum').addEventListener('change', (e) => {
      prefs.showMomentum = e.target.checked;
      savePrefs();
      applyDisplayPrefs();
    });
    $('toggle-skip-unread').addEventListener('change', (e) => {
      prefs.skipUnread = e.target.checked;
      savePrefs();
    });

    // Display controls
    $('text-size-group').addEventListener('click', (e) => {
      const btn = e.target.closest('.segmented-btn');
      if (!btn) return;
      audio.playSfx(D.SFX.CLICK, 0.22);
      prefs.textSize = btn.dataset.value;
      savePrefs();
      applyDisplayPrefs();
      syncSegmentedGroup('text-size-group', prefs.textSize);
    });

    $('box-opacity-group').addEventListener('click', (e) => {
      const btn = e.target.closest('.segmented-btn');
      if (!btn) return;
      audio.playSfx(D.SFX.CLICK, 0.22);
      prefs.boxOpacity = btn.dataset.value;
      savePrefs();
      applyDisplayPrefs();
      syncSegmentedGroup('box-opacity-group', prefs.boxOpacity);
    });

    $('toggle-reduced-motion').addEventListener('change', (e) => {
      prefs.reducedMotion = e.target.checked;
      savePrefs();
      applyDisplayPrefs();
    });

    $('btn-toggle-fullscreen').addEventListener('click', () => {
      audio.playSfx(D.SFX.CLICK, 0.25);
      toggleFullscreen();
    });

    // Data management buttons in Settings
    $('btn-clear-save').addEventListener('click', () => {
      openConfirm({
        title: 'Clear Saved Ride?',
        message: 'This removes your in-progress auto-save. Unlocked endings stay intact.',
        confirmLabel: 'Clear save',
        onConfirm: () => {
          clearAutoSave();
          syncSettingsUI();
          showToast('Saved ride cleared.');
        }
      });
    });

    $('btn-reset-endings').addEventListener('click', () => {
      openConfirm({
        title: 'Reset Stamp Book?',
        message: 'This clears all unlocked ending stamps from this browser.',
        confirmLabel: 'Reset stamps',
        onConfirm: () => {
          unlockedEndings = {};
          try { localStorage.removeItem(ENDINGS_KEY); } catch {}
          updateStampbookCounts();
          syncSettingsUI();
          showToast('Stamp book reset.');
        }
      });
    });

    $('btn-settings-reset').addEventListener('click', () => {
      audio.unlock();
      prefs = getDefaultPrefs();
      savePrefs();
      audio.applyGains(false);
      applyDisplayPrefs();
      syncSettingsUI();
      if ($('tab-gameplay').getAttribute('aria-selected') === 'true') runTextSpeedPreview();
      audio.playSfx(D.SFX.CLICK, 0.30);
      showToast('Settings reset to defaults.');
    });

    // Backlog, Stampbook, Confirm modal close handlers
    $('btn-backlog-close').addEventListener('click', () => {
      audio.playSfx(D.SFX.CLICK, 0.22);
      $('backlog-modal').close();
    });
    $('backlog-modal').addEventListener('close', () => scheduleAuto());

    $('btn-stampbook-close').addEventListener('click', () => {
      audio.playSfx(D.SFX.CLICK, 0.22);
      $('stampbook-modal').close();
    });
    $('btn-stampbook-preview-close').addEventListener('click', () => {
      audio.playSfx(D.SFX.CLICK, 0.22);
      $('stampbook-preview').classList.add('hidden');
    });
    $('stampbook-modal').addEventListener('close', () => {
      $('stampbook-preview').classList.add('hidden');
      scheduleAuto();
    });

    $('btn-confirm-cancel').addEventListener('click', () => {
      audio.playSfx(D.SFX.CLICK, 0.22);
      pendingConfirmAction = null;
      $('confirm-modal').close();
    });
    $('btn-confirm-ok').addEventListener('click', () => {
      audio.playSfx(D.SFX.CLICK, 0.30);
      const fn = pendingConfirmAction;
      pendingConfirmAction = null;
      $('confirm-modal').close();
      if (fn) fn();
    });
    $('confirm-modal').addEventListener('close', () => {
      pendingConfirmAction = null;
      scheduleAuto();
    });

    // Ending interactions
    screenEnding.addEventListener('click', (e) => {
      if (inputPaused() || (e.target.closest('button') && !e.target.closest('#ending-cg-prompt'))) return;
      if (!endingShowingResults) {
        audio.playSfx(D.SFX.CLICK, 0.30);
        setEndingResultsVisible(true);
        if (e.detail === 0 && e.target.id === 'ending-cg-prompt') $('btn-ending-toggle').focus();
      }
    });
    $('btn-ending-toggle').addEventListener('click', () => {
      audio.playSfx(D.SFX.CLICK, 0.25);
      setEndingResultsVisible(!endingShowingResults);
    });
    $('btn-share-ending').addEventListener('click', shareEndingTicket);
    $('btn-ride-again').addEventListener('click', () => {
      trackEvent('ride_again');
      audio.playSfx(D.SFX.CLICK, 0.30);
      audio.switchBgm(D.BGM.MENU, 500);
      switchScreen(screenStart, () => {
        $('setup-panel').classList.add('hidden');
        $('start-menu-panel').classList.remove('hidden');
        syncContinueButton();
        selectDestination($('btn-start-commute'));
      });
    });

    // Global keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (document.querySelector('dialog[open]')) return;

      if (e.code === 'Escape') {
        if (state.uiHidden && screenEncounter.classList.contains('screen-active')) {
          e.preventDefault();
          setUiHidden(false);
          return;
        }
        if (!$('game-menu').classList.contains('hidden')) {
          e.preventDefault();
          setGameMenu(false);
          $('btn-game-menu').focus();
          return;
        }
      }

      if (inputPaused() || e.repeat || e.target.closest('input,select,textarea,button')) return;

      // Global shortcuts (Mute & Fullscreen)
      if (e.code === 'KeyV') {
        e.preventDefault();
        audio.unlock();
        audio.toggleMute();
        syncSettingsUI();
        showToast(prefs.muted ? 'Audio muted' : 'Audio unmuted', 1400);
        return;
      }
      if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (screenEncounter.classList.contains('screen-active')) {
        if (e.code === 'KeyH') {
          e.preventDefault();
          setUiHidden(!state.uiHidden);
          return;
        }
        if (state.uiHidden) {
          if (e.code === 'Space' || e.code === 'Enter') {
            e.preventDefault();
            setUiHidden(false);
          }
          return;
        }
        if (e.code === 'KeyM') {
          e.preventDefault();
          prefs.showMomentum = !prefs.showMomentum;
          savePrefs();
          applyDisplayPrefs();
          return;
        }
        if (e.code === 'KeyL') {
          e.preventDefault();
          openBacklogModal();
          return;
        }
        if (e.code === 'KeyA') {
          e.preventDefault();
          setAutoMode(!state.autoMode);
          return;
        }
        if (e.code === 'KeyS') {
          e.preventDefault();
          setSkipMode(!state.skipMode);
          return;
        }
        if (e.code === 'Backspace' || e.code === 'ArrowLeft') {
          e.preventDefault();
          handleBack();
          return;
        }
        if (state.showingChoices && /^Digit[1-4]$/.test(e.code)) {
          const digit = e.code.slice(5);
          const btn = document.querySelector(`#choices-container .vn-choice-button[data-choice-key="${digit}"]`);
          if (btn && !btn.disabled) {
            e.preventDefault();
            btn.click();
          }
          return;
        }
        if ((e.code === 'Space' || e.code === 'Enter') && !state.showingChoices) {
          e.preventDefault();
          advanceBeat();
          return;
        }
      } else if (screenEnding.classList.contains('screen-active') && !endingShowingResults) {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          setEndingResultsVisible(true);
        }
      }
    });

    // PWA install prompt, iOS Safari hint & Service Worker
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    const isIosSafari = /iP(hone|ad|od)/.test(navigator.userAgent) && /WebKit/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
    if (isIosSafari && !isStandalone) {
      $('pwa-install-card')?.classList.remove('hidden');
      $('ios-install-hint')?.classList.remove('hidden');
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      $('pwa-install-card')?.classList.remove('hidden');
      $('btn-install-pwa')?.classList.remove('hidden');
    });

    $('btn-install-pwa').addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      const prompt = deferredInstallPrompt;
      deferredInstallPrompt = null;
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice?.outcome === 'accepted') {
          trackEvent('pwa_install');
        }
      } catch (error) {
        console.warn('Install prompt could not open:', error);
      } finally {
        $('btn-install-pwa').classList.add('hidden');
        if ($('ios-install-hint')?.classList.contains('hidden')) {
          $('pwa-install-card')?.classList.add('hidden');
        }
        if ($('settings-modal').open) $('btn-settings-done').focus();
      }
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }

  init();
})();
